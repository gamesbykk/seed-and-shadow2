// End-to-end: real @upstash/redis client -> mock REST server, real handler behind a plain http server.
const http = require('http'), assert = require('assert');
const { createServer } = require('../scripts/mock-redis');
(async () => {
  const mock = createServer(); await new Promise(r => mock.listen(0, '127.0.0.1', r));
  process.env.UPSTASH_REDIS_REST_URL = 'http://127.0.0.1:' + mock.address().port; process.env.UPSTASH_REDIS_REST_TOKEN = 'x';
  process.env.SEED_SECRET = 'testsecret-123'; process.env.VERCEL = '1';
  const handler = require('../api/[...path].js'), E = require('../lib/engine'), store = require('../lib/store');
  const app = http.createServer((req, res) => handler(req, res)); await new Promise(r => app.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + app.address().port;
  const call = async (p, body, headers) => { const r = await fetch(base + '/api/' + p, body && { method: 'POST', body: JSON.stringify(body), headers }); return { s: r.status, j: await r.json() } };
  const ok = (name) => console.log('  ok  ' + name);

  // season + empty board
  let r = await call('season'); assert.equal(r.s, 200); assert.equal(r.j.weekTotal, 12); assert.equal(r.j.weekIndex, E.storyWeekOf(E.widx()) + 1); ok('season ' + r.j.title);
  r = await call('board'); assert.equal(r.s, 200); assert.deepEqual(r.j.top, []); assert.equal(r.j.ghost, undefined); ok('empty board');
  assert.equal((await call('nope')).s, 404); ok('unknown route 404');

  // start
  r = await call('start', { name: 'Te$ter!', cls: 'mage' }); assert.equal(r.s, 200); const id = r.j.id, v0 = r.j; assert.equal(v0.name, 'Teter'); ok('start (name sanitised)');
  assert.equal((await call('start', { name: 'x', cls: 'wizard' })).s, 400); ok('bad class 400');
  r = await call('state?id=' + id); assert.equal(r.s, 200); assert.deepEqual(r.j, v0); ok('state matches start view (round-trips through Redis)');
  assert.equal((await call('state?id=' + 'a'.repeat(24))).s, 404); assert.equal((await call('state?id=../../x')).s, 404); ok('unknown run 404');

  // rejected action leaves the run untouched
  const before = JSON.stringify(await store.getRun(id));
  r = await call('act', { id, a: { t: 'move', x: 99, y: 99 } }); assert.equal(r.s, 400); assert.match(r.j.error, /adjacent/);
  assert.equal(JSON.stringify(await store.getRun(id)), before); ok('rejected action -> 400, state unchanged');
  assert.equal((await call('act', { id: 'z', a: {} })).s, 404 - 0 === 404 ? 400 : 0); ok('act on unknown run -> 400');

  // cutscenes
  const pid = 'player-' + 'a1b2c3d4e5';
  r = await call('scene?run=' + id + '&kind=intro&pid=' + pid); assert.ok(Array.isArray(r.j.script) && r.j.script.length); const sid = r.j.id; ok('scene intro served: ' + sid);
  const flags = [...E.collectFlags(r.j.script)];
  r = await call('scenedone', { run: id, kind: 'intro', pid, picks: [flags[0], 'bogus-flag'] }); assert.equal(r.j.ok, true);
  r = await call('scene?run=' + id + '&kind=intro&pid=' + pid); assert.equal(r.j.script, null); ok('scene not repeated once seen');
  r = await call('scene?run=' + id + '&kind=intro&pid=' + pid + '&replay=1'); assert.ok(r.j.script && r.j.flags[flags[0]] === 1 && !r.j.flags['bogus-flag']); ok('replay works, only valid flags saved');
  assert.equal((await call('scene?run=' + id + '&kind=boss&pid=' + pid)).j.script, null); ok('boss scene hidden outside boss fight');

  // body parsing variants: text/plain (what the client sends), application/json, pre-parsed string via direct call
  assert.equal((await call('start', { name: 'J', cls: 'rogue' }, { 'content-type': 'application/json' })).s, 200);
  const fake = (body) => new Promise(res => { const o = { statusCode: 0, h: {}, setHeader(k, v) { this.h[k] = v }, end(b) { res({ s: this.statusCode, j: JSON.parse(b) }) } }; handler({ method: 'POST', url: '/api/start', headers: {}, body }, o) });
  assert.equal((await fake('{"name":"S","cls":"warrior"}')).s, 200); assert.equal((await fake({ name: 'O', cls: 'warrior' })).s, 200); assert.equal((await fake('{bad')).s, 400); ok('body as string / object / bad JSON');

  // play a run to the end via HTTP (peek at stored state only to choose the next action)
  let seed = 7; const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  let st = (await call('start', { name: 'Hero', cls: 'warrior' })).j, steps = 0, prev = null;
  const hid = st.id;
  while (!st.over && steps < 4000) {
    const run = await store.getRun(hid); let a;
    if (run.phase === 'combat') { const c = run.c, tg = c.en.findIndex(e => e.hp > 0), u = run.party[c.cur]; a = !u.merc && u.en >= 2 && rnd() < .6 ? { t: 'skill', skill: Object.keys(E.CLS[u.cls].sk)[0], target: tg } : { t: 'attack', target: tg } }
    else if (run.phase === 'shop') a = { t: 'leave' }; else if (run.phase === 'choice') a = { t: 'choose', i: 0 };
    else { const { g, n } = E.grid(run), [x, y] = run.pos; let ex = 0, ey = 0; g.forEach((row, yy) => row.forEach((t, xx) => { if (t === 'exit') { ex = xx; ey = yy } }));
      if (x === ex && y === ey && run.cl[`${run.floor},${x},${y}`]) a = { t: 'descend' }; else { const adj = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [x + dx, y + dy]).filter(([p, q]) => p >= 0 && q >= 0 && p < n && q < n).sort((p, q) => Math.abs(p[0] - ex) + Math.abs(p[1] - ey) - Math.abs(q[0] - ex) - Math.abs(q[1] - ey)); const m = rnd() < .8 ? adj[0] : adj[Math.floor(rnd() * adj.length)]; a = { t: 'move', x: m[0], y: m[1] } } }
    const res = await call('act', { id: hid, a }); assert.equal(res.s, 200, JSON.stringify(res.j) + JSON.stringify(a)); st = res.j; steps++;
  }
  assert.ok(st.over && st.sc); ok(`played a full run over HTTP: ${steps} actions, phase=${st.phase}, score=${st.sc.total}`);
  r = await call('board'); assert.equal(r.j.top.length, 1); assert.equal(r.j.top[0].name, 'Hero'); assert.equal(r.j.top[0].score, st.sc.total); assert.ok(r.j.ghost.path.length > 1); assert.equal(r.j.ghost.name, 'Hero'); ok('score on leaderboard with ghost path');
  const board1 = JSON.stringify(r.j.top);
  assert.equal((await call('act', { id: hid, a: { t: 'attack', target: 0 } })).s, 400); r = await call('board'); assert.equal(JSON.stringify(r.j.top), board1); ok('finished run rejects actions, no double-scoring');

  // concurrent actions on one run: never corrupt, loser gets 409 or applies cleanly after
  const c0 = (await call('start', { name: 'Race', cls: 'rogue' })).j; const run0 = await store.getRun(c0.id), [px, py] = run0.pos, { n: gn } = E.grid(run0);
  const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [px + dx, py + dy]).find(([p, q]) => p >= 0 && q >= 0 && p < gn && q < gn);
  const both = await Promise.all([call('act', { id: c0.id, a: { t: 'move', x: nb[0], y: nb[1] } }), call('act', { id: c0.id, a: { t: 'move', x: nb[0], y: nb[1] } })]);
  const codes = both.map(x => x.s).sort(); assert.ok(codes[0] === 200 && (codes[1] === 409 || codes[1] === 400 || codes[1] === 200), codes.join()); ok('parallel duplicate moves handled: ' + codes.join('/'));
  assert.equal(mock.store.dump('ss:lock:' + c0.id), null); ok('lock released');

  // leaderboard capping + champions for the story chapters
  for (let i = 0; i < 55; i++) await store.recordScore(5000, { name: 'P' + i, cls: 'mage', score: 100 + i, floors: 2, won: false, path: [[1, 0, 0]], bl: [] });
  assert.equal((await mock.store.exec(['ZCARD', 'ss:b:5000:z'])), 50); const t = await store.boardTop(5000); assert.equal(t.top.length, 20); assert.equal(t.top[0].name, 'P54'); assert.equal(t.ghost.name, 'P54');
  await store.recordScore(5000, { name: 'P0', cls: 'mage', score: 9999, floors: 5, won: true, path: [], bl: [] }); assert.equal((await store.boardTop(5000)).top[0].name, 'P0'); ok('board capped at 50, best score per name, re-rank');
  await store.recordScore(E.widx() - 1, { name: 'Last<Week>', cls: 'rogue', score: 500, floors: 3, won: false, path: [], bl: [] });
  store._champCache.clear(); // (per-instance 2 min cache; the earlier season call cached 'no champion')
  r = await call('season'); assert.match(r.j.champion, /Last<Week>/); assert.ok(r.j.chapters[0].champion === null || typeof r.j.chapters[0].champion === 'string'); ok('last week champion shown in story block: "' + r.j.champion + '"');

  // start rate limit
  let limited = 0; for (let i = 0; i < 25; i++) if ((await call('start', { name: 'R' + i, cls: 'mage' })).s === 429) limited++; assert.ok(limited > 0); ok(`start rate limit kicks in (${limited} rejected)`);
  console.log('ALL API TESTS PASSED'); app.close(); mock.close(); process.exit(0);
})().catch(e => { console.error('FAIL', e); process.exit(1) });
