// Tiny in-memory stand-in for the Upstash REST API, for offline dev and tests. Not for production.
//   node scripts/mock-redis.js           (listens on :8079)
//   UPSTASH_REDIS_REST_URL=http://127.0.0.1:8079 UPSTASH_REDIS_REST_TOKEN=x SEED_SECRET=dev vercel dev
const http = require('http');

function createStore() {
  const d = new Map(); // key -> { v, x (expiry ms or 0) }
  const live = k => { const e = d.get(k); if (e && e.x && e.x <= Date.now()) { d.delete(k); return null } return e || null };
  const get = (k, make) => { let e = live(k); if (!e && make) { e = { v: make(), x: 0 }; d.set(k, e) } return e };
  const cmds = {
    GET: ([k]) => { const e = live(k); return e ? e.v : null },
    SET: ([k, v, ...o]) => {
      let nx = false, x = 0;
      for (let i = 0; i < o.length; i++) { const f = String(o[i]).toUpperCase(); if (f === 'NX') nx = true; else if (f === 'EX') x = Date.now() + o[++i] * 1000; else if (f === 'PX') x = Date.now() + +o[++i] }
      if (nx && live(k)) return null; d.set(k, { v: String(v), x }); return 'OK';
    },
    DEL: ks => ks.reduce((n, k) => n + (live(k) ? (d.delete(k), 1) : 0), 0),
    INCR: ([k]) => { const e = get(k, () => '0'); e.v = String(+e.v + 1); return +e.v },
    EXPIRE: ([k, s]) => { const e = live(k); if (!e) return 0; e.x = Date.now() + s * 1000; return 1 },
    ZADD: ([k, ...a]) => { const z = get(k, () => new Map()).v; let n = 0; for (let i = 0; i < a.length; i += 2) { if (!z.has(a[i + 1])) n++; z.set(a[i + 1], +a[i]) } return n },
    ZSCORE: ([k, m]) => { const e = live(k); return e && e.v.has(m) ? String(e.v.get(m)) : null },
    ZCARD: ([k]) => { const e = live(k); return e ? e.v.size : 0 },
    ZREM: ([k, ...ms]) => { const e = live(k); return e ? ms.reduce((n, m) => n + (e.v.delete(m) ? 1 : 0), 0) : 0 },
    ZRANGE: ([k, a, b, ...o]) => {
      const e = live(k); if (!e) return [];
      const up = o.map(s => String(s).toUpperCase()), rev = up.includes('REV'), ws = up.includes('WITHSCORES');
      let arr = [...e.v.entries()].sort((p, q) => p[1] - q[1] || (p[0] < q[0] ? -1 : 1)); if (rev) arr.reverse();
      a = +a; b = +b; if (a < 0) a += arr.length; if (b < 0) b += arr.length;
      arr = arr.slice(a, b + 1); return ws ? arr.flatMap(([m, s]) => [m, String(s)]) : arr.map(x => x[0]);
    },
    HSET: ([k, ...a]) => { const h = get(k, () => new Map()).v; let n = 0; for (let i = 0; i < a.length; i += 2) { if (!h.has(a[i])) n++; h.set(a[i], String(a[i + 1])) } return n },
    HGET: ([k, f]) => { const e = live(k); return e && e.v.has(f) ? e.v.get(f) : null },
    HDEL: ([k, ...fs]) => { const e = live(k); return e ? fs.reduce((n, f) => n + (e.v.delete(f) ? 1 : 0), 0) : 0 },
  };
  const exec = c => { const f = cmds[String(c[0]).toUpperCase()]; if (!f) throw new Error('ERR unknown command ' + c[0]); return f(c.slice(1).map(String)) };
  return { exec, size: () => d.size, dump: k => live(k) };
}

function createServer(store = createStore()) {
  const enc = (x, b64) => !b64 ? x : typeof x === 'string' ? Buffer.from(x).toString('base64') : Array.isArray(x) ? x.map(i => enc(i, b64)) : x;
  const server = http.createServer((req, res) => {
    let b = ''; req.on('data', c => b += c); req.on('end', () => {
      const b64 = /base64/i.test(req.headers['upstash-encoding'] || ''), body = JSON.parse(b || 'null');
      const one = c => { try { return { result: enc(store.exec(c), b64) } } catch (e) { return { error: e.message } } };
      const out = /pipeline|multi-exec/.test(req.url) ? body.map(one) : one(body);
      res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify(out));
    });
  });
  server.store = store; return server;
}

module.exports = { createStore, createServer };
if (require.main === module) createServer().listen(+process.env.PORT || 8079, '127.0.0.1', () => console.log('mock redis on http://127.0.0.1:' + (+process.env.PORT || 8079)));
