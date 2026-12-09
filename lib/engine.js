// Seed & Shadow game engine: pure logic, no I/O (state lives in Redis, see lib/store.js).
// Used by api/[...path].js and by the balance simulator (sim.js: require('./lib/engine')).
const crypto = require('crypto');
// Must be identical on every serverless instance. Set SEED_SECRET in the Vercel project env.
const secret = process.env.SEED_SECRET || 'dev-only-secret';

let STORY = {};
try { STORY = require('./story.js'); } catch (e) { console.warn('[story.js] not loaded:', e.message); }
const BARKS = (STORY && STORY.BARKS && typeof STORY.BARKS === 'object') ? STORY.BARKS : {};
const PRESETS = (STORY && STORY.PRESETS && typeof STORY.PRESETS === 'object') ? STORY.PRESETS : {};
const NPCS = (STORY && STORY.NPCS && typeof STORY.NPCS === 'object') ? STORY.NPCS : {};
const SCENES = (STORY && STORY.SCENES && typeof STORY.SCENES === 'object') ? STORY.SCENES : {};
const CAST = (STORY && STORY.CAST && typeof STORY.CAST === 'object') ? STORY.CAST : {};
// unit name -> {name,color}: lets the client show 'Korrin' instead of 'Sellsword' in combat dialogue
const CAST_UNITS = Object.fromEntries(Object.values(CAST).filter(c => c.unit && c.unit[0] !== '$').map(c => [c.unit, { name: c.name, color: c.color }]));
const SEASON = (STORY && STORY.SEASONS && STORY.SEASONS[1]) ? STORY.SEASONS[1] : { weeks: [], name: 'No Season', startWeek: null };

const DAY = 864e5, WK = 7 * DAY, OFF = 4 * DAY, widx = () => Math.floor((Date.now() - OFF) / WK);
const MODS = ['Standard: no modifiers', 'Famine: shops cost 50% more', 'Swarm: each fight has a 20% chance of an extra enemy', 'Shattered: everyone starts with a random pact'];
const seedOf = w => crypto.createHash('sha256').update(secret + w).digest().readUInt32LE(0);
const fnv = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) } return h >>> 0 };
const rnd = o => { o.s = (o.s + 0x6D2B79F5) | 0; let t = Math.imul(o.s ^ o.s >>> 15, 1 | o.s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
const R = s => { const o = { s }; return () => rnd(o) };

const CLS = {
  // Tunables per class: dr = damage taken multiplier; skMul = damage multiplier on skills; crit/critMul = crit chance/multiplier on every hit;
  // up = stats gained on each descent. Everything else about balance lives in the numbers below.
  warrior: { hp: 120, atk: 14, spd: 4, dr: .9, skMul: 1, crit: 0, critMul: 1.5, up: { hp: 8, atk: 1 }, sk: { bash: { n: 'Shield Bash', m: 1, st: 'stun' }, cleave: { n: 'Cleave', m: .8, aoe: 1 } } },
  mage: { hp: 100, atk: 14, spd: 6, dr: 1, skMul: 1.3, crit: 0, critMul: 1.5, up: { hp: 8, atk: 2 }, sk: { fireball: { n: 'Fireball', m: .7, aoe: 1, st: 'burn' }, ice: { n: 'Ice Shard', m: 1, st: 'slow' } } },
  rogue: { hp: 90, atk: 13, spd: 7, dr: 1, skMul: 1, crit: .15, critMul: 1.5, up: { hp: 8, atk: 1 }, sk: { backstab: { n: 'Backstab', m: 1.6 }, dart: { n: 'Poison Dart', m: .5, st: 'poison' } } }
};
const MERC = [{ n: 'Sellsword', hp: 80, atk: 10, spd: 5 }, { n: 'Hedge Archer', hp: 60, atk: 12, spd: 7 }];
const EN = { 'Goblin Grunt': [30, 7, 5], 'Goblin Archer': [22, 8, 6], 'Giant Rat': [18, 6, 8],
  'Skeleton Warrior': [55, 12, 5], 'Skeleton Mage': [40, 14, 6], 'Slime': [50, 10, 3], 'Slimelet': [14, 6, 3],
  'Orc Brute': [70, 13, 4], 'Orc Shaman': [55, 12, 6], 'Harpy': [50, 12, 9],
  'Dark Cultist': [60, 14, 6], 'Gargoyle': [90, 15, 3], 'Mimic': [78, 16, 5],
  'Goblin King': [140, 12, 6], 'Necromancer': [200, 16, 6], 'Orc Warlord': [260, 19, 5], 'Abyssal Dragon': [320, 20, 7],
  'Bone Choir': [50, 13, 4], 'Bone Archer': [28, 10, 6], 'Crypt Ghoul': [65, 12, 5], 'Lich Acolyte': [40, 15, 6], 'Wailing Wraith': [38, 12, 9],
  'Orc Raider': [50, 10, 6], 'Orc Champion': [80, 14, 4], 'Orc Seer': [55, 14, 6], 'Orc Hunter': [45, 11, 7],
  'Goblin Skirmisher': [26, 9, 8], 'Goblin Shaman': [32, 11, 6], 'Hobgoblin': [55, 12, 5],
  'Dark Acolyte': [40, 13, 6], 'Ritualist': [50, 14, 5], 'Cult Enforcer': [75, 14, 4], 'Void Stalker': [65, 15, 5],
  'Bone King': [140, 12, 6], 'The Lich': [260, 19, 5], 'The Wailing One': [200, 16, 6],
  // floor 5 / 6 regulars
  'Dread Knight': [105, 17, 4], 'Fell Sorcerer': [70, 18, 6], 'Wyrmling': [85, 16, 8], 'Abyssal Horror': [130, 19, 4], 'Void Reaver': [100, 20, 6], 'Ember Drake': [115, 18, 7],
  'Bone Revenant': [100, 17, 5], 'Grave Colossus': [135, 19, 3], 'Dirge Knight': [95, 17, 5], 'Choirmaster': [75, 18, 6], 'Hollow Cantor': [110, 19, 5],
  'Orc Berserker': [105, 18, 6], 'Orc Doomcaller': [75, 18, 6], 'Orc Juggernaut': [135, 19, 3], 'Goblin Bruiser': [110, 17, 4], 'Goblin Sapper': [80, 18, 7],
  'Cult Zealot': [85, 18, 6], 'Void Herald': [120, 20, 5],
  'Dragon Echo': [90, 13, 5] }; // week 11: the memory of the Dragon, used for regular fights (the real Dragon stays the boss)
const POOL = [['Goblin Grunt', 'Goblin Archer', 'Giant Rat'], ['Skeleton Warrior', 'Skeleton Mage', 'Slime'], ['Orc Brute', 'Orc Shaman', 'Harpy'], ['Dark Cultist', 'Gargoyle', 'Mimic'],
  ['Dread Knight', 'Fell Sorcerer', 'Wyrmling'], ['Abyssal Horror', 'Void Reaver', 'Ember Drake']]; // floors 5 and 6 (floor 6 is unused while the game has 5 floors)
const BOSS = { 1: 'Goblin King', 2: 'Necromancer', 3: 'Orc Warlord', 5: 'Abyssal Dragon' };
const WORLDS = { crypt: { name: 'The Crypt', floors: 5, theme: 0, pool: POOL, bosses: BOSS } };

const REL = { vamp: ['Vampiric Emblem', 'Attacks heal 10% of damage dealt; max HP -20%', 40], monocle: ["Scholar's Monocle", 'Shops 30% cheaper; gold rewards -20%', 30],
  thunder: ['Thunderclap Boots', '15% chance an attack also hits another enemy for 50%', 40], heart: ['Iron Heart', 'Max HP +15%', 20],
  ember: ['Ember Charm', '+2 damage on every hit', 20], hourglass: ['Quickening Hourglass', '+1 speed for your party', 25] };
const PACT = { glass: ['Pact of the Glass Cannon', '+50% damage dealt, but max HP -30%'], swarm: ['Pact of the Swarm', '+1 enemy per regular fight (-35% HP each); all gold doubled'],
  greed: ['Pact of Greed', 'Enemies +15% HP; all gold doubled'] };

const alive = u => u.hp > 0;
const uid = (r, u) => { const i = r.party.indexOf(u); return i >= 0 ? 'h' + i : 'e' + r.c.en.indexOf(u) };
const E = (r, e) => { (r.ev = r.ev || []).push(e) };
const L = (r, m, skipBl) => { r.log.push(m); if (r.log.length > 60) r.log.shift(); if (!skipBl && r.c && r.c.boss && r.bl.length < 600) r.bl.push(m) };
const mk = (n, [h, a, s], hm = 1, am = 1) => ({ n, hp: Math.round(h * hm), mhp: Math.round(h * hm), atk: Math.round(a * am), spd: s, st: {}, def: 0, dodge: n == 'Harpy', split: n == 'Slime' });
const unit = (r, id) => id[0] == 'h' ? r.party[+id.slice(1)] : r.c.en[+id.slice(1)];
const eff = u => u.spd - (u.st.slow ? 3 : 0);
const price = r => { const m = (r.mod == 1 ? 1.5 : 1) * (r.rel.includes('monocle') ? .7 : 1); return { potion: Math.round(28 * m), heal: Math.round(55 * m) } };
function heal(r, u, n) { if (!alive(u)) return 0; n = Math.min(Math.round(n), u.mhp - u.hp); u.hp += n; if (n) E(r, { k: 'heal', t: uid(r, u), d: n }); return n }
function applyGlass(r) { for (const h of r.party) { h.mhp = Math.round(h.mhp * 0.7); h.hp = Math.min(h.hp, h.mhp); } }

function storyWeekOf(w) {
  const total = SEASON.weeks?.length || 0;
  if (!total) return null;
  if (SEASON.startWeek == null) return ((w % total) + total) % total;   // startWeek unset = test mode, chapters cycle weekly
  const n = w - SEASON.startWeek;
  return (n < 0 || n >= total) ? null : n;                               // before launch / after the finale: no chapter
}
function contentOf(r) {
  if (r.storyWeek == null) return null;
  const wk = SEASON.weeks?.[r.storyWeek];
  if (!wk) return null;
  const base = wk.preset && PRESETS[wk.preset] ? PRESETS[wk.preset] : {};
  return { ...base, ...(wk.content || {}) };
}
function bossOf(r, f) {
  const content = contentOf(r);
  const W = WORLDS[r.world] || WORLDS.crypt;
  if (content?.bosses && f in content.bosses) return content.bosses[f];
  return W?.bosses?.[f] ?? null;
}
function championFor(wk, entry) {
  if (!entry) return null;
  const tmpl = (entry.won && wk.championLineWon) ? wk.championLineWon
             : (!entry.won && wk.championLineLost) ? wk.championLineLost
             : (wk.championLine || '');
  return tmpl ? tmpl.replace('{name}', entry.name).replace('{floors}', entry.floors) : null;
}
function buildChapters(currentStoryWeek, currentCalendarWeek, tops) {
  if (!SEASON.weeks?.length) return [];
  return SEASON.weeks.map((wk, i) => {
    const isPast = currentStoryWeek != null && i < currentStoryWeek;
    const isCurrent = currentStoryWeek != null && i === currentStoryWeek;
    const isFuture = currentStoryWeek == null || i > currentStoryWeek;
    let champion = null;
    if (isPast) champion = championFor(wk, tops[currentCalendarWeek - (currentStoryWeek - i)]);
    return { title: wk.title, arc: isFuture ? null : (wk.arc || ''), vignette: isFuture ? null : (wk.vignette || ''), champion, status: isFuture ? 'future' : (isCurrent ? 'current' : 'past') };
  });
}
function championSummary(currentStoryWeek, currentCalendarWeek, tops) {
  if (currentStoryWeek == null) return STORY.CHAMPION_DEFAULT || null;
  const wk = SEASON.weeks?.[currentStoryWeek];
  if (!wk) return STORY.CHAMPION_DEFAULT || null;
  const last = tops[currentCalendarWeek - 1];
  if (!last) return STORY.CHAMPION_DEFAULT || null;
  return championFor(wk, last);
}

function bark(r, u, ctx) {
  try {
    if (!u || typeof u.n !== 'string' || !u.n) return;
    const entry = BARKS[u.n]; if (!entry || typeof entry !== 'object') return;
    const lines = entry[ctx]; if (!Array.isArray(lines) || !lines.length) return;
    if (!r.barks) r.barks = { n: 0, keys: {} };
    if (!r.barks.keys || typeof r.barks.keys !== 'object') r.barks.keys = {};
    if (typeof r.barks.n !== 'number') r.barks.n = 0;
    const round = (r.c && r.c.round) || 0;
    const key = u.n + ':' + ctx + ':' + round;
    if (r.barks.keys[key]) return;
    r.barks.keys[key] = true; r.barks.n++;
    const line = lines[fnv(r.seed + 'bark' + r.barks.n + ctx + u.n) % lines.length];
    if (typeof line !== 'string' || !line) return;
    const spoken = line.charAt(0) === '"';
    L(r, spoken ? ('~' + line + ' — ' + u.n) : ('~' + line), true);
    E(r, { k: 'bark', t: u.n, m: line, id: r.c ? uid(r, u) : null });
  } catch {}
}

function grid(r) {
  const f = r.floor; r._gc = r._gc || {}; if (r._gc[f]) return r._gc[f];
  const rr = R(fnv(r.seed + 'f' + f)), n = f == 5 ? 4 : 6, g = [];
  const content = contentOf(r), rw = content?.rooms || {};
  const base = { combat: .5, elite: .15, shop: .10, shrine: .10, loot: .15 };
  const w = { combat: base.combat * (rw.combat ?? 1), elite: base.elite * (rw.elite ?? 1), shop: base.shop * (rw.shop ?? 1), shrine: base.shrine * (rw.shrine ?? 1), loot: base.loot * (rw.loot ?? 1) };
  const total = w.combat + w.elite + w.shop + w.shrine + w.loot;
  const tC = w.combat / total, tE = tC + w.elite / total, tS = tE + w.shop / total, tSh = tS + w.shrine / total;
  for (let y = 0; y < n; y++) { g.push([]); for (let x = 0; x < n; x++) { const v = rr(); let t;
    if (f == 5) t = v < .8 ? 'combat' : 'shrine';
    else t = v < tC ? 'combat' : v < tE ? 'elite' : v < tS ? 'shop' : v < tSh ? 'shrine' : 'loot';
    g[y].push(t); } }
  const sx = Math.floor(rr() * n); g[n - 1][sx] = 'start'; g[0][Math.floor(rr() * n)] = 'exit';
  return (r._gc[f] = { g, n, sx });
}

function newRun(name, cls, week, world = 'crypt', storyWeekOverride = null) {
  const w = week === undefined ? widx() : week;
  const seed = seedOf(w);
  const storyWeek = (storyWeekOverride != null) ? +storyWeekOverride
    : (week !== undefined) ? null
    : storyWeekOf(w);
  const hero = (n, c, s, m) => ({ n, cls: c, hp: s.hp, mhp: s.hp, atk: s.atk, spd: s.spd, en: 3, st: {}, def: 0, hero: 1, merc: m });
  const secondSlot = (storyWeek !== null && storyWeek >= 8) ? hero('Familiar', 'merc', MERC[0], 1) : hero(MERC[0].n, 'merc', MERC[0], 1);
  const r = { id: crypto.randomBytes(12).toString('hex'), name, cls, world, week: w, seed, mod: w % 4, storyWeek,
    t0: Date.now(), ts: Date.now(), floor: 1, phase: 'map', gold: 0, potions: 1,
    rel: [], pact: [], cl: {}, vis: {}, path: [], log: [], bl: [], c: null, ch: null, barks: { n: 0, keys: {} },
    party: [hero(cls[0].toUpperCase() + cls.slice(1), cls, CLS[cls], 0), secondSlot, hero(MERC[1].n, 'merc', MERC[1], 1)] };
  if (r.mod == 3) { const pact = Object.keys(PACT)[fnv(seed + 'p') % 3]; r.pact.push(pact); if (pact === 'glass') applyGlass(r); }
  const { sx, n } = grid(r); r.pos = [sx, n - 1]; r.vis[`1,${sx},${n - 1}`] = 1; r.path.push([1, sx, n - 1]);
  L(r, `Week ${w}: ${MODS[r.mod]}`); return r;
}
function finish(r, won) {
  r.c = null; r.phase = won ? 'victory' : 'dead'; r.over = 1;
  const dead = r.party.filter(h => !alive(h)).length, fl = won ? 5 : r.floor - 1;
  const sc = { floors: fl * 100, gold: r.gold, rare: Math.max(0, ...r.rel.map(i => REL[i][2])), speed: Math.max(0, 300 - Math.floor((Date.now() - r.t0) / 6e3)), deaths: -dead * 50 };
  sc.total = Object.values(sc).reduce((a, b) => a + b, 0); r.sc = sc;
  L(r, won ? 'You slew the Abyssal Dragon!' : 'Your party has fallen.');
}
// leaderboard row for a finished run (persisted by the API layer, once per run)
const boardEntry = r => ({ name: r.name, cls: r.cls, score: r.sc.total, floors: r.sc.floors / 100, won: r.phase === 'victory', path: r.path, bl: r.bl });
function died(r, c, u) {
  if (u.dead) return; u.dead = 1; L(r, `${u.n} falls`); bark(r, u, 'death');
  if (u.split) { u.split = 0; for (let i = 0; i < 2; i++) c.en.push(mk('Slimelet', [Math.ceil(u.mhp / 4), Math.ceil(u.atk * .6), u.spd])) }
}
function hit(r, c, a, t, m, sk) {
  let d = a.atk * m;
  if (a.hero) {
    if (r.rel.includes('ember')) d += 2;
    if (r.pact.includes('glass')) d *= 1.5;
    const k = CLS[a.cls];
    if (k && sk) d *= k.skMul;
    if (k && k.crit && rnd(c) < k.crit) { d *= k.critMul; L(r, 'Critical hit!'); bark(r, a, 'crit'); }
  } else { if (CLS[t.cls]) d *= CLS[t.cls].dr; if (t.def) d *= .5 }
  if (t.ward) d *= .4;
  if (t.dodge && !sk && rnd(c) < .5) { L(r, `${t.n} dodges ${a.n}'s attack`); E(r, { k: 'dodge', t: uid(r, t) }); return 0 }
  d = Math.max(1, Math.round(d * (.9 + rnd(c) * .2))); t.hp = Math.max(0, t.hp - d);
  L(r, `${a.n} hits ${t.n} for ${d}${sk ? ' (' + sk + ')' : ''}`); E(r, { k: 'hit', a: uid(r, a), t: uid(r, t), d, sk: sk || 0 });
  if (a.hero && r.rel.includes('vamp')) heal(r, a, d * .1);
  if (t.hp <= 0) died(r, c, t); return d;
}
function tick(r, c, u) {
  for (const k in u.st) { const s = u.st[k]; if (s.d) { u.hp = Math.max(0, u.hp - s.d); L(r, `${u.n} suffers ${s.d} ${k} damage`); E(r, { k: 'dot', t: uid(r, u), d: s.d, s: k }) } if (--s.t <= 0) delete u.st[k] }
  if (u.hp <= 0) died(r, c, u);
}
// ---------- boss kits ----------
// [name, kind, power, extra]. Third move is the signature, unlocked at half HP.
const KIT = {
  'Goblin King': ['#f0c040', ['Royal Guard','summon','Goblin Grunt'], ['Coin Barrage','volley',.6], ["King's Ransom",'doom',1.5]],
  'Necromancer': ['#80ff90', ['Raise Dead','summon','Skeleton Warrior'], ['Soul Siphon','drain',.55], ['Death Mark','reap',1.9]],
  'Orc Warlord': ['#ff5030', ['Skullsplitter','crush',2.2,'stun'], ['War Stomp','nova',.65,'slow'], ['Rampage','volley',.7]],
  'Abyssal Dragon': ['#ff8020', ['Tail Sweep','nova',.65], ['Devouring Jaws','crush',2.2], ['Cataclysm Breath','doom',1.7,'burn']],
  'Bone King': ['#e8e4d0', ['Bone Prison','crush',1.8,'stun'], ['Ossuary Guard','ward'], ['Marrow Storm','volley',.65]],
  'The Lich': ['#a070ff', ['Mana Void','sap',.5], ['Phylactery Ward','ward'], ['Absolute Zero','doom',1.6,'slow']],
  'The Wailing One': ['#a0e0ff', ['Dirge','sap',.5,'slow'], ['Grief Drain','drain',.6], ['Final Scream','doom',1.6,'stun']],
  'Orc Champion': ['#e08040', ['Shield Wall','ward'], ['Headsman','reap',1.8], ['Whirlwind','nova',.85]],
  'Orc Seer': ['#60a0ff', ['Chain Lightning','volley',.65], ['Hex','sap',.45,'poison'], ['Skyfall','doom',1.6]],
  'Hobgoblin': ['#90d050', ['Net Throw','crush',1.6,'stun'], ['Call the Pack','summon','Goblin Skirmisher'], ['Frenzy','volley',.7]],
  'Goblin Shaman': ['#d060d0', ['Plague Cloud','nova',.5,'poison'], ['Totem Ward','ward'], ['Spirit Feast','drain',.8]],
  'Dark Acolyte': ['#c04080', ['Blood Tithe','drain',.55], ['Shadow Bolt','crush',2], ['Call the Void','summon','Void Stalker']],
  'Ritualist': ['#ff4080', ['Sigil of Fire','nova',.55,'burn'], ['Blood Circle','ward'], ['The Offering','reap',2]],
  'Cult Enforcer': ['#b0b0c0', ['Chains','crush',1.8,'stun'], ['Purge','sap',.55], ['Execution','reap',2.1]],
};
const TIER = { 1: [190, 10], 2: [250, 11], 3: [300, 13], 5: [420, 15] };
const HINT = { crush: 'Marked hero: DEFEND', reap: 'Weakest hero: DEFEND', nova: 'Hits all: DEFEND', volley: 'Random hits: DEFEND', drain: 'Heals boss: DEFEND', sap: 'Drains energy: DEFEND', summon: 'Minions incoming', ward: 'Boss will shield itself', doom: 'BREAK IT: pile on damage' };
const ST = { stun: [1, 0], slow: [2, 0], burn: [3, 4], poison: [3, 4] };
const weakest = hs => hs.reduce((a, h) => h.hp < a.hp ? h : a);
function plan(r, c, b) {
  const seq = b.rage ? [2, 0, -1, 1] : [-1, 0, -1, 1], i = seq[b.step++ % 4], m = KIT[b.n][i + 1], hs = r.party.filter(alive);
  if (i < 0 || !hs.length) { b.next = null; return; }
  const t = m[1] == 'crush' ? hs[Math.floor(rnd(c) * hs.length)] : m[1] == 'reap' ? weakest(hs) : null;
  b.next = { i, tg: t ? r.party.indexOf(t) : -1, brk: m[1] == 'doom' ? b.hp - Math.round(b.mhp * .12) : 0 };
  L(r, `${b.n} prepares ${m[0]}!`);
}
function strike(r, c, b, t, m, name, st) {
  if (!t || !alive(t)) return 0;
  // a remembered boss (escape floors) never lands the party wipe
  const spare = contentOf(r)?.escape?.floors?.includes(r.floor) && r.party.filter(alive).length == 1;
  const def = t.def, d = hit(r, c, b, t, m, name);
  if (spare && !alive(t)) { t.hp = 1; t.dead = 0; }
  if (st && !def && alive(t)) t.st[st] = { t: ST[st][0], d: ST[st][1] };
  return d;
}
function bossTurn(r, c, b) {
  b.ward = 0;
  const n = b.next, hs = r.party.filter(alive);
  if (!n) strike(r, c, b, hs[Math.floor(rnd(c) * hs.length)], b.rage ? 1.2 : 1);
  else {
    const [name, kind, p, st] = KIT[b.n][n.i + 1];
    if (kind == 'doom' && b.hp <= n.brk) L(r, `${name} is broken!`);
    else {
      L(r, `${b.n} unleashes ${name}!`); E(r, { k: 'move', n: name, col: KIT[b.n][0] });
      if (kind == 'crush' || kind == 'reap') { const t = alive(r.party[n.tg]) ? r.party[n.tg] : weakest(hs); strike(r, c, b, t, t.def ? p * .5 : p, name, st); }
      else if (kind == 'volley') for (let i = 0; i < 4; i++) { const a = r.party.filter(alive); strike(r, c, b, a[Math.floor(rnd(c) * a.length)], p, name); }
      else if (kind == 'summon') {
        for (let k = 0; k < 2; k++) {
          const used = c.en.filter(e => e !== b && alive(e)).map(e => e.sl); const sl = [0, 1, 2].find(s => !used.includes(s));
          if (sl === undefined) break;
          const m = mk(p, [Math.round(b.mhp * .08), Math.round(b.atk * .45), 5]); m.sl = sl; c.en.push(m); E(r, { k: 'summon', u: { i: c.en.length - 1, n: m.n, hp: m.hp, mhp: m.mhp, st: [], sl } });
        }
      } else if (kind == 'ward') { b.ward = 1; heal(r, b, b.mhp * .04); }
      else {
        let sum = 0;
        for (const h of hs) { const def = h.def; sum += strike(r, c, b, h, kind == 'doom' && def ? p * .5 : p, name, st); if (kind == 'sap' && !def) h.en = Math.max(0, h.en - 2); }
        if (kind == 'drain') heal(r, b, sum * .8);
      }
    }
  }
  plan(r, c, b);
}
function enrage(r, c) {
  const b = c.en[0]; if (!c.boss || b.rage || !alive(b) || b.hp > b.mhp / 2) return;
  b.rage = 1; b.step = 0; b.atk = Math.round(b.atk * 1.15); b.st = {}; plan(r, c, b);
  L(r, `${b.n} is ENRAGED!`); E(r, { k: 'rage' });
}
function startCombat(r, x, y, kind) {
  const f = r.floor, rr = R(fnv(r.seed + 'e' + f + x + y)), boss = kind == 'boss', el = kind == 'elite', names = [];
  const content = contentOf(r), W = WORLDS[r.world] || WORLDS.crypt;
  const bossName = boss ? bossOf(r, f) : null;
  if (boss) { if (bossName) names.push(bossName); }
  else {
    const pools = content?.pool ?? W.pool, pool = pools[f - 1] ?? pools[pools.length - 1]; // floor 5 has no pool of its own: reuse the deepest one
    let n = el ? 2 + (rr() < .5 ? 1 : 0) : 1 + Math.floor(rr() * 3);
    if (r.mod == 2 && rr() < .2) n++; if (r.pact.includes('swarm')) n++;
    while (n--) names.push(pool[Math.floor(rr() * pool.length)]);
  }
  const swarm = r.pact.includes('swarm') && !boss;
  const hm = (r.pact.includes('greed') ? 1.15 : 1) * (swarm ? 0.65 : 1) * (el ? 1.25 : 1), am = (el ? 1.1 : 1) * (r.floor >= 2 ? 0.85 : 1);
  r.c = { s: fnv(r.seed + 'c' + f + x + y), kind, boss, x, y, round: 0, q: [], cur: 0, en: names.map(n => mk(n, EN[n] || [30, 7, 5], hm, am)) };
  if (boss && KIT[bossName]) { const [h, a] = TIER[f] || TIER[3], b = r.c.en[0]; b.hp = b.mhp = Math.round(h * hm); b.atk = a; b.step = 0; plan(r, r.c, b); }
  r.phase = 'combat'; if (boss) r.bl.push(`— Floor ${f}: ${bossName} —`);
  L(r, boss ? `${bossName} blocks the way!` : `${r.c.en.map(e => e.n).join(', ')} attack!`);
  if (boss) { bark(r, r.c.en[0], 'boss'); if (r.party[0]) bark(r, r.party[0], 'boss'); }
  else if (r.party.length) { const p = r.party[Math.floor(rnd(r.c) * r.party.length)]; if (p) bark(r, p, 'start'); }
  adv(r);
}
// Scripted escape (story weeks with content.escape, e.g. 'dragon-memory'): on the listed floors the boss is a memory, not a
// verdict. From round `round` on, once the party's total HP drops below `hp` of its total max HP the boss lets them go: the stairs open, but there is
// no gold and no relic (those are only for winning). Floor 5 is never listed, so the final Dragon is always a real fight.
function memoryEscape(r, c) {
  const e = contentOf(r)?.escape;
  if (!e || !c.boss || !(e.floors || []).includes(r.floor)) return false;
  const tot = r.party.reduce((a, h) => a + h.mhp, 0), cur = r.party.reduce((a, h) => a + Math.max(0, h.hp), 0);
  if (c.round < (e.round ?? 1) || cur >= tot * (e.hp ?? .35)) return false; // the fight must have started: no skipping it on arrival
  const foe = c.en.find(alive); if (foe) bark(r, foe, 'escape');
  L(r, 'The memory lets you go.');
  r.cl[`${r.floor},${c.x},${c.y}`] = 1; r.c = null; r.phase = 'map';
  return true;
}
function adv(r) {
  const c = r.c;
  for (let g = 0; g < 999; g++) {
    if (!c.en.some(alive)) return win(r); if (!r.party.some(alive)) return finish(r, 0);
    if (c.boss && !alive(c.en[0])) for (const e of c.en) e.hp = 0;
    if (!c.en.some(alive)) return win(r);
    if (memoryEscape(r, c)) return;
    enrage(r, c);
    if (!c.q.length) {
      if (c.boss && c.round && c.round % 3 == 0 && c.oh != c.round) {
        c.oh = c.round; const dmg = Math.round(c.en[0].atk * 0.8); L(r, 'OVERHEAT! Scalding steam erupts!'); E(r, { k: 'oh' });
        for (const h of r.party) if (alive(h)) { if (h.def) L(r, `${h.n} vents the steam safely`); else { h.hp = Math.max(0, h.hp - dmg); L(r, `${h.n} is scorched for ${dmg}`); E(r, { k: 'dot', t: uid(r, h), d: dmg, s: 'steam' }); if (h.hp <= 0) died(r, c, h) } }
        continue;
      }
      c.round++;
      c.q = [...r.party.map((_, i) => 'h' + i), ...c.en.map((_, i) => 'e' + i)].filter(id => alive(unit(r, id))).sort((a, b) => eff(unit(r, b)) - eff(unit(r, a)) || (a < b ? -1 : 1));
    }
    const id = c.q.shift(), u = unit(r, id); if (!alive(u)) continue; u.def = 0;
    if (u.st.stun) { L(r, `${u.n} is stunned`); if (u.next !== undefined) { u.guard = 3; u.ward = 0; plan(r, c, u); } tick(r, c, u); continue }
    if (id[0] == 'h') { c.cur = +id.slice(1); return }
    if (u.next !== undefined) { if (u.guard) u.guard--; bossTurn(r, c, u); }
    else { const hs = r.party.filter(alive); hit(r, c, u, hs[Math.floor(rnd(c) * hs.length)], 1); }
    tick(r, c, u);
    for (const h of r.party) if (alive(h) && h.hp <= h.mhp * .3) bark(r, h, 'lowHp');
  }
}
function win(r) {
  const c = r.c, f = r.floor, k = `${f},${c.x},${c.y}`, kind = c.kind; r.cl[k] = 1;
  const hero = r.party.find(h => alive(h)); if (hero) bark(r, hero, 'win');
  let g = kind == 'boss' ? 100 : kind == 'elite' ? 40 : 12 + f * 5; g += Math.floor(rnd(c) * 9);
  if (r.rel.includes('monocle')) g *= .8; if (r.pact.includes('greed')) g *= 2; if (r.pact.includes('swarm')) g *= 2;
  g = Math.round(g); r.gold += g; L(r, `Victory! +${g} gold`); r.c = null;
  if (kind == 'boss' && f == 5) return finish(r, 1);
  r.phase = 'map';
  if (kind != 'combat') {
    const rr = R(fnv(r.seed + 'r' + k)), pool = Object.keys(REL).filter(i => !r.rel.includes(i)), o = [];
    while (o.length < 3 && pool.length) o.push(pool.splice(Math.floor(rr() * pool.length), 1)[0]);
    if (o.length) { r.ch = { type: 'relic', opts: o }; r.phase = 'choice' }
  }
}
const splash = (r, c, u, t) => { if (!r.rel.includes('thunder') || rnd(c) >= .15) return; const o = c.en.filter(e => alive(e) && e !== t); if (o.length) { L(r, 'Thunderclap!'); hit(r, c, u, o[Math.floor(rnd(c) * o.length)], .5) } };
function combatAct(r, a) {
  const c = r.c, u = r.party[c.cur], tg = c.en[a.target], ok = () => { if (!tg || !alive(tg)) throw new Error('Pick a living target') };
  const en = n => u.en = Math.min(6, u.en + n);
  if (a.t == 'attack') { ok(); hit(r, c, u, tg, 1); en(1); splash(r, c, u, tg) }
  else if (a.t == 'skill') {
    const s = u.merc ? 0 : CLS[u.cls].sk[a.skill]; if (!s) throw new Error('No such skill'); if (u.en < 2) throw new Error('Not enough energy');
    const ts = s.aoe ? c.en.filter(alive) : (ok(), [tg]); u.en -= 2;
    for (const t of ts) { hit(r, c, u, t, s.m, s.n); if (alive(t) && s.st && !(s.st == 'stun' && (t.guard || t.next?.brk))) t.st[s.st] = { t: { stun: 1, slow: 3, burn: 3, poison: 4 }[s.st], d: { burn: 3, poison: 4 }[s.st] || 0 } }
    if (!s.aoe) splash(r, c, u, tg);
  }
  else if (a.t == 'defend') { u.def = 1; en(1); L(r, `${u.n} defends`); E(r, { k: 'def', t: uid(r, u) }) }
  else if (a.t == 'item') { const h = r.party[a.hero]; if (!r.potions || !h || !alive(h)) throw new Error('Cannot use a potion'); r.potions--; L(r, `${u.n} uses a potion on ${h.n} (+${heal(r, h, 40)})`) }
  else if (a.t == 'flee') {
    if (c.boss) throw new Error('You cannot flee a boss');
    for (const h of r.party) if (alive(h)) h.hp = Math.max(1, h.hp - Math.ceil(h.mhp * .05));
    r.cl[`${r.floor},${c.x},${c.y}`] = 1; r.c = null; r.phase = 'map'; L(r, 'You flee and forfeit all loot'); return;
  } else throw new Error('Bad action');
  tick(r, c, u); adv(r);
}
function enter(r, x, y) {
  const f = r.floor, k = `${f},${x},${y}`, t = grid(r).g[y][x]; r.pos = [x, y]; r.vis[k] = 1; r.path.push([f, x, y]);
  if (r.cl[k] || t == 'start') return;
  if (t == 'combat' || t == 'elite') return startCombat(r, x, y, t);
  if (t == 'exit') { if (bossOf(r, f)) startCombat(r, x, y, 'boss'); return }
  if (t == 'shop') { r.phase = 'shop'; return }
  if (t == 'shrine') { r.ch = { type: 'pact', opts: Object.keys(PACT), k }; r.phase = 'choice'; return }
  r.cl[k] = 1;
  if (R(fnv(r.seed + 'l' + k))() < .5) {
    if (r.party[0].cls == 'rogue' && alive(r.party[0])) { r.gold += 15; L(r, 'Your Rogue disarms the trap and salvages 15 gold') }
    else { const d = 6 + f * 2; for (const h of r.party) if (alive(h)) h.hp = Math.max(1, h.hp - d); L(r, `A trap! Everyone takes ${d} damage`) }
  } else { const g = 20 + f * 10; r.gold += g; L(r, `Treasure! +${g} gold`) }
}
function act(r, a) {
  r.ts = Date.now(); r.ev = []; if (r.over) throw new Error('This run is over'); const p = r.phase;
  if (p == 'combat') return combatAct(r, a);
  if (a.t == 'use' && (p == 'map' || p == 'shop')) { const h = r.party[a.hero]; if (!r.potions || !h || !alive(h) || h.hp >= h.mhp) throw new Error('Cannot use a potion'); r.potions--; L(r, `${h.n} drinks a potion (+${heal(r, h, 40)})`); return }
  if (p == 'map' && a.t == 'move') {
    const [x, y] = r.pos, { n } = grid(r), nx = +a.x, ny = +a.y;
    if (!(nx >= 0 && ny >= 0 && nx < n && ny < n) || Math.abs(nx - x) + Math.abs(ny - y) != 1) throw new Error('Move to an adjacent room'); return enter(r, nx, ny);
  }
  if (p == 'map' && a.t == 'descend') {
    const k = `${r.floor},${r.pos[0]},${r.pos[1]}`; if (grid(r).g[r.pos[1]][r.pos[0]] != 'exit') throw new Error('You are not on the stairs');
    if (bossOf(r, r.floor) && !r.cl[k]) throw new Error('Defeat the boss first');
    r.floor++;
    for (const h of r.party) {
      const HP = h.merc ? 5 : (CLS[h.cls]?.up.hp ?? 8);
      const ATK = h.merc ? 1 : (CLS[h.cls]?.up.atk ?? 1);
      h.mhp += HP; h.atk += ATK;
      if (alive(h)) h.hp = Math.min(h.mhp, h.hp + Math.round(h.mhp * .5));
    }
    const g2 = grid(r); r.pos = [g2.sx, g2.n - 1]; r.vis[`${r.floor},${g2.sx},${g2.n - 1}`] = 1; r.path.push([r.floor, ...r.pos]);
    L(r, `You descend to floor ${r.floor}. Your party grows stronger.`); return;
  }
  if (p == 'shop') {
    if (a.t == 'leave') { r.phase = 'map'; return }
    if (a.t == 'buy') {
      const c = price(r)[a.what]; if (!c) throw new Error('Bad item'); if (r.gold < c) throw new Error('Not enough gold');
      r.gold -= c;
      if (a.what == 'potion') r.potions++;
      else for (const h of r.party) if (alive(h)) h.hp = Math.min(h.mhp, h.hp + Math.round(h.mhp * .5));
      L(r, `Bought ${a.what == 'potion' ? 'a potion' : 'a party heal'} for ${c}g`); return;
    }
  }
  if (p == 'choice' && a.t == 'choose') {
    const ch = r.ch, i = +a.i;
    if (ch.type == 'relic') {
      const id = ch.opts[i]; if (!id) throw new Error('Pick one of the relics'); r.rel.push(id);
      for (const h of r.party) {
        if (id == 'heart') { const d = Math.round(h.mhp * .15); h.mhp += d; if (alive(h)) h.hp += d }
        if (id == 'vamp') { h.mhp = Math.round(h.mhp * .8); h.hp = Math.min(h.hp, h.mhp) }
        if (id == 'hourglass') h.spd += 1;
      }
      L(r, `Relic gained: ${REL[id][0]}`);
    } else { if (i != -1) { const id = ch.opts[i]; if (!id) throw new Error('Bad pact'); r.pact.push(id); if (id === 'glass') applyGlass(r); L(r, `You accept the ${PACT[id][0]}`) } r.cl[ch.k] = 1 }
    r.ch = null; r.phase = 'map'; return;
  }
  throw new Error('Invalid action');
}

function storyBlock(storyWeek, calendarWeek, tops = {}) {
  if (!SEASON.weeks?.length) return null;
  const wk = storyWeek != null ? SEASON.weeks[storyWeek] : null;
  return {
    season: 1, seasonName: SEASON.name || '',
    weekIndex: storyWeek != null ? storyWeek + 1 : 0, weekTotal: SEASON.weeks.length,
    title: wk?.title || '', arc: wk?.arc || '', vignette: wk?.vignette || '', foreshadow: wk?.foreshadow || '',
    champion: championSummary(storyWeek, calendarWeek, tops), cast: CAST_UNITS,
    chapters: buildChapters(storyWeek, calendarWeek, tops),
  };
}


// ---------- cutscenes ----------
// Scripts live in story.js (SCENES[chapterIndex][key]). The server decides which scene a run may see from the
// run's own chapter, so a client can never request a future chapter. Seen-state and choice flags are saved per player.
const pidOf = s => /^[\w-]{8,48}$/.test(String(s || '')) ? String(s) : null;
function sceneFor(r, kind) {
  if (!r || r.storyWeek == null) return null;
  const sc = SCENES[r.storyWeek]; if (!sc) return null;
  let key;
  if (kind === 'intro') key = 'intro';
  else if (kind === 'boss') { if (!(r.c && r.c.boss)) return null; key = 'boss' + r.floor; }
  else if (kind === 'outro') { if (!r.over) return null; key = r.phase === 'victory' ? 'won' : 'lost'; }
  else return null;
  return Array.isArray(sc[key]) && sc[key].length ? { id: r.storyWeek + ':' + key, script: sc[key] } : null;
}
function collectFlags(script, out = new Set()) {
  for (const c of script || []) {
    if (c.set) out.add(c.set);
    for (const o of c.choice || []) { if (o.set) out.add(o.set); collectFlags(o.then, out); }
    collectFlags(c.then, out); collectFlags(c.else, out);
  }
  return out;
}

function view(r, tops = {}) {
  const f = r.floor, { g } = grid(r), [px, py] = r.pos, c = r.c, cur = c && r.party[c.cur];
  return { ev: r.ev || [], id: r.id, name: r.name, phase: r.phase, floor: f, pos: r.pos, gold: r.gold, potions: r.potions, over: !!r.over, sc: r.sc || null, log: r.log.slice(-14),
    cells: g.map((row, y) => row.map((t, x) => { const k = `${f},${x},${y}`; return (r.vis[k] || Math.abs(x - px) + Math.abs(y - py) <= 1) ? { t: t == 'exit' ? (bossOf(r, f) ? 'boss' : 'stairs') : t, c: !!r.cl[k] } : null })),
    party: r.party.map(h => ({ n: h.n, cls: h.cls, hp: h.hp, mhp: h.mhp, en: h.en, def: h.def, st: Object.keys(h.st) })),
    rel: r.rel.map(i => ({ n: REL[i][0], d: REL[i][1] })), pact: r.pact.map(i => ({ n: PACT[i][0], d: PACT[i][1] })),
    c: c && { boss: c.boss, round: c.round, oh: c.boss ? Math.ceil(Math.max(1, c.round) / 3) * 3 : 0, cur: c.cur, kit: c.boss && KIT[c.en[0].n] ? { col: KIT[c.en[0].n][0], rage: !!c.en[0].rage, ward: !!c.en[0].ward, next: c.en[0].next && (([n, k]) => ({ n, hint: HINT[k], tg: c.en[0].next.tg }))(KIT[c.en[0].n][c.en[0].next.i + 1]) } : null, en: c.en.map((e, i) => ({ i, sl: e.sl, n: e.n, hp: e.hp, mhp: e.mhp, st: Object.keys(e.st) })),
      sk: cur && !cur.merc ? Object.entries(CLS[cur.cls].sk).map(([id, s]) => ({ id, n: s.n })) : [] },
    ch: r.ch && { type: r.ch.type, opts: r.ch.opts.map(i => r.ch.type == 'relic' ? { n: REL[i][0], d: REL[i][1] } : { n: PACT[i][0], d: PACT[i][1] }) },
    shop: r.phase == 'shop' ? price(r) : null,
    world: r.world, storyWeek: r.storyWeek,
    story: storyBlock(r.storyWeek, r.week, tops),
  };
}


// calendar weeks whose top score view() needs for the story block (past chapters + last week's champion)
const champWeeks = (storyWeek, calendarWeek) => {
  if (storyWeek == null || !SEASON.weeks?.length) return [];
  const out = []; for (let w = Math.max(0, calendarWeek - Math.max(storyWeek, 1)); w < calendarWeek; w++) out.push(w);
  return out;
};

module.exports = { sceneFor, collectFlags, newRun, act, view, boardEntry, champWeeks, pidOf, grid, price, storyBlock, storyWeekOf,
  CLS, REL, PACT, BOSS, MODS, EN, MERC, POOL, CAST, SEASON, WK, OFF, widx };
