// Persistence for Seed & Shadow on Vercel. Serverless instances share nothing, so everything lives in Redis
// (Upstash via the Vercel Marketplace). Values are stored as raw JSON strings (automaticDeserialization: false).
const { Redis } = require('@upstash/redis');

let _r;
const redis = () => {
  if (_r) return _r;
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (!url || !token) throw new Error('Redis is not configured: set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN');
  return (_r = new Redis({ url, token, automaticDeserialization: false }));
};

const bad = (message, status = 400) => Object.assign(new Error(message), { status });
const RUN_ID = /^[0-9a-f]{24}$/;
const K = {
  run: id => `ss:run:${id}`, lock: id => `ss:lock:${id}`, player: pid => `ss:player:${pid}`,
  z: w => `ss:b:${w}:z`, light: w => `ss:b:${w}:l`, full: w => `ss:b:${w}:f`, champ: w => `ss:champ:${w}`,
};
const RUN_TTL_ACTIVE = 6 * 3600, RUN_TTL_OVER = 1800;     // same lifetimes as the old in-memory sweeper
const BOARD_TTL = 53 * 7 * 86400, GHOST_TTL = 15 * 86400;  // board kept ~1 year; ghost replay data only matters for the current week
const PLAYER_TTL = 180 * 86400, BOARD_SIZE = 50;

// ---------- runs ----------
// _gc is a pure cache of the (seeded) floor grid; it is rebuilt on demand, so it is not persisted.
const ser = r => JSON.stringify(r, (k, v) => (k === '_gc' ? undefined : v));

async function getRun(id) {
  if (!RUN_ID.test(String(id))) return null;
  const raw = await redis().get(K.run(id));
  return raw ? JSON.parse(raw) : null;
}
const saveRun = r => redis().set(K.run(r.id), ser(r), { ex: r.over ? RUN_TTL_OVER : RUN_TTL_ACTIVE });

// Load a run under a short lock, let fn mutate it, save it. If fn throws, nothing is saved.
// The lock stops two simultaneous requests for the same run from both applying to the same old state.
async function withRun(id, fn) {
  if (!RUN_ID.test(String(id))) throw bad('Unknown run');
  const rd = redis(), lock = K.lock(id), key = K.run(id);
  const [got, raw] = await rd.pipeline().set(lock, '1', { nx: true, px: 10000 }).get(key).exec();
  if (got !== 'OK') throw bad('Still processing your last move, try again', 409);
  let saved = false;
  try {
    if (!raw) throw bad('Unknown run');
    const r = JSON.parse(raw), out = await fn(r);
    await rd.pipeline().set(key, ser(r), { ex: r.over ? RUN_TTL_OVER : RUN_TTL_ACTIVE }).del(lock).exec();
    saved = true;
    return out;
  } finally { if (!saved) await rd.del(lock).catch(() => {}); }
}

// ---------- players (cutscene flags + seen scenes) ----------
async function getPlayer(pid) {
  if (!pid) return null;
  const raw = await redis().get(K.player(pid));
  return raw ? JSON.parse(raw) : { flags: {}, seen: {} };
}
const savePlayer = (pid, p) => redis().set(K.player(pid), JSON.stringify(p), { ex: PLAYER_TTL });

// ---------- rate limit (fixed window) ----------
async function rateLimit(key, max, windowSec) {
  const k = `ss:rl:${key}:${Math.floor(Date.now() / 1000 / windowSec)}`;
  const [n] = await redis().pipeline().incr(k).expire(k, windowSec + 5).exec();
  return n <= max;
}

// ---------- leaderboard ----------
// ss:b:<week>:z  sorted set   name -> score          (ranking)
// ss:b:<week>:l  hash         name -> light JSON     (name, cls, score, floors, won)
// ss:b:<week>:f  hash         name -> full JSON      (adds path + boss log, used for the ghost replay)
// ss:champ:<week> string      light JSON of the week's top entry (read for the story chapters)
// One row per name per week, best score wins (first to reach a score keeps the spot on ties).
async function recordScore(week, e) {
  const rd = redis(), z = K.z(week), l = K.light(week), f = K.full(week);
  const old = await rd.zscore(z, e.name);
  if (old != null && +old >= e.score) return;
  const light = JSON.stringify({ name: e.name, cls: e.cls, score: e.score, floors: e.floors, won: e.won });
  const res = await rd.pipeline()
    .zadd(z, { score: e.score, member: e.name }).hset(l, { [e.name]: light }).hset(f, { [e.name]: JSON.stringify(e) })
    .expire(z, BOARD_TTL).expire(l, BOARD_TTL).expire(f, GHOST_TTL).zcard(z).exec();
  const n = res[res.length - 1];
  if (n > BOARD_SIZE) { // keep the top 50
    const drop = await rd.zrange(z, 0, n - BOARD_SIZE - 1);
    if (drop.length) await rd.pipeline().zrem(z, ...drop).hdel(l, ...drop).hdel(f, ...drop).exec();
  }
  const cur = await rd.get(K.champ(week));
  if (!cur || JSON.parse(cur).score < e.score) await rd.set(K.champ(week), light, { ex: BOARD_TTL });
}

async function boardTop(week, n = 20) {
  const rd = redis(), flat = await rd.zrange(K.z(week), 0, n - 1, { rev: true, withScores: true });
  const names = []; for (let i = 0; i < flat.length; i += 2) names.push(String(flat[i]));
  if (!names.length) return { top: [], ghost: undefined };
  const p = rd.pipeline(); names.forEach(nm => p.hget(K.light(week), nm)); p.hget(K.full(week), names[0]);
  const res = await p.exec(), full = res.pop();
  const top = res.filter(Boolean).map(s => JSON.parse(s));
  const g = full && JSON.parse(full);
  return { top, ghost: g ? { name: g.name, path: g.path, bl: g.bl } : undefined };
}

// top entry of each given calendar week -> { week: entry }. Cached per instance: these are past weeks, so they barely change.
const champCache = new Map(), CHAMP_TTL = 120000;
async function champions(weeks) {
  const out = {}, need = [], now = Date.now();
  for (const w of weeks) { const c = champCache.get(w); if (c && now - c.t < CHAMP_TTL) { if (c.v) out[w] = c.v } else need.push(w) }
  if (need.length) {
    const p = redis().pipeline(); need.forEach(w => p.get(K.champ(w)));
    (await p.exec()).forEach((s, i) => { const v = s ? JSON.parse(s) : null; champCache.set(need[i], { t: now, v }); if (v) out[need[i]] = v });
  }
  return out;
}

module.exports = { _champCache: champCache, bad, getRun, saveRun, withRun, getPlayer, savePlayer, rateLimit, recordScore, boardTop, champions };
