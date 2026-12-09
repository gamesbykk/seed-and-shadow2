// All /api/* routes in one Vercel function. Game rules live in lib/engine.js, persistence in lib/store.js.
const E = require('../lib/engine');
const store = require('../lib/store');
const { bad } = store;

const send = (res, code, o) => {
  res.statusCode = code;
  res.setHeader('content-type', 'application/json');
  res.setHeader('cache-control', 'no-store');
  res.end(JSON.stringify(o));
};

// The client posts JSON with no content-type header, so Vercel hands us a string (or a Buffer / parsed object).
async function readBody(req) {
  if (+req.headers['content-length'] > 4096) throw bad('Request too large', 413);
  let b = req.body;
  if (b === undefined) { // not pre-parsed (e.g. local runtimes): read the stream
    b = ''; for await (const c of req) { b += c; if (b.length > 4096) throw bad('Request too large', 413) }
  }
  if (Buffer.isBuffer(b)) b = b.toString('utf8');
  if (typeof b === 'string') { try { b = b ? JSON.parse(b) : {} } catch { throw bad('Bad JSON') } }
  return b && typeof b === 'object' && !Array.isArray(b) ? b : {};
}

const viewOf = async r => E.view(r, await store.champions(E.champWeeks(r.storyWeek, r.week)));
const clientIp = req => String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '').split(',')[0].trim() || 'unknown';

module.exports = async (req, res) => {
  try {
    if (!process.env.SEED_SECRET && process.env.VERCEL) throw Object.assign(new Error('SEED_SECRET env var is not set'), { status: 500 });
    const u = new URL(req.url, 'http://x');
    const route = u.pathname.replace(/^\/api\/?/, '').replace(/\/+$/, '');
    const q = u.searchParams;

    if (req.method === 'GET') {
      if (route === 'board') {
        const w = E.widx(), { top, ghost } = await store.boardTop(w);
        return send(res, 200, { week: w, mod: E.MODS[w % 4], end: w * E.WK + E.OFF + E.WK, top, ghost });
      }
      if (route === 'state') {
        const r = await store.getRun(q.get('id'));
        return r ? send(res, 200, await viewOf(r)) : send(res, 404, { error: 'Unknown run' });
      }
      if (route === 'scene') {
        const pid = E.pidOf(q.get('pid'));
        const [r, p] = await Promise.all([store.getRun(q.get('run')), store.getPlayer(pid)]);
        const sc = E.sceneFor(r, q.get('kind'));
        if (!sc || (p && p.seen[sc.id] && !q.has('replay'))) return send(res, 200, { script: null });
        return send(res, 200, { id: sc.id, script: sc.script, cast: E.CAST, flags: p ? p.flags : {}, chapter: E.SEASON.weeks?.[r.storyWeek]?.title || '' });
      }
      if (route === 'season') {
        const w = E.widx(), sw = E.storyWeekOf(w);
        const block = E.storyBlock(sw, w, await store.champions(E.champWeeks(sw, w)))
          || { season: 0, seasonName: 'No season active', weekIndex: 0, weekTotal: 0, chapters: [] };
        return send(res, 200, block);
      }
      return send(res, 404, { error: 'Not found' });
    }

    if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed' });
    const j = await readBody(req);

    if (route === 'start') {
      const name = String(j.name || '').replace(/[^\w \-]/g, '').trim().slice(0, 16) || 'Anon';
      if (!E.CLS[j.cls]) throw bad('Pick a class');
      if (!(await store.rateLimit('start:' + clientIp(req), 20, 600))) throw bad('Too many new runs, slow down a little', 429);
      let storyWeekOverride = null;
      if (process.env.DEBUG_STORY && j.storyWeek != null && E.SEASON.weeks?.length) {
        storyWeekOverride = Math.max(0, Math.min(E.SEASON.weeks.length - 1, +j.storyWeek));
      }
      const r = E.newRun(name, j.cls, undefined, 'crypt', storyWeekOverride);
      await store.saveRun(r);
      return send(res, 200, await viewOf(r));
    }

    if (route === 'scenedone') {
      const pid = E.pidOf(j.pid);
      const [r, p] = await Promise.all([store.getRun(j.run), store.getPlayer(pid)]);
      const sc = E.sceneFor(r, j.kind);
      if (!sc || !p) return send(res, 200, { ok: false });
      const allowed = E.collectFlags(sc.script);
      for (const f of (Array.isArray(j.picks) ? j.picks : []).slice(0, 32)) if (allowed.has(f)) p.flags[f] = 1;
      p.seen[sc.id] = Date.now();
      await store.savePlayer(pid, p);
      return send(res, 200, { ok: true });
    }

    if (route === 'act') {
      const view = await store.withRun(j.id, async r => {
        try { E.act(r, j.a || {}) } catch (e) { throw bad(e.message) } // game rule violations -> 400, run left untouched
        if (r.over && !r.recorded) { r.recorded = 1; await store.recordScore(r.week, E.boardEntry(r)) }
        return viewOf(r);
      });
      return send(res, 200, view);
    }

    return send(res, 404, { error: 'Not found' });
  } catch (e) {
    const s = e.status || (e instanceof SyntaxError ? 400 : 500);
    if (s === 500) console.error(e);
    send(res, s, { error: s === 500 ? 'Server error' : e.message });
  }
};
