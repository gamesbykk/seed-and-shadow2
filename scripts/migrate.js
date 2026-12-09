// One-off import of the old self-hosted data (data/board.json, data/players.json) into Redis.
//   vercel env pull .env.local
//   node --env-file=.env.local scripts/migrate.js ./data
// Safe to re-run: scores only replace a name's row if higher, players are overwritten with the same data.
const fs = require('fs'), path = require('path');
const store = require('../lib/store');
const dir = process.argv[2] || './data';
const read = f => { try { return JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')) } catch { return null } };

(async () => {
  const board = read('board.json') || {}, players = read('players.json') || {};
  let rows = 0, ppl = 0;
  for (const [week, entries] of Object.entries(board)) for (const e of entries) { await store.recordScore(+week, e); rows++ }
  for (const [pid, p] of Object.entries(players)) { await store.savePlayer(pid, p); ppl++ }
  console.log(`imported ${rows} leaderboard rows from ${Object.keys(board).length} weeks, ${ppl} players`);
  console.log('Active runs in runs.json are not migrated (they expire after 6h anyway).');
})().catch(e => { console.error(e); process.exit(1) });
