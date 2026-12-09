// story.js — all narrative content. Server requires this. Zero balance impact.

const BARKS = {
  Sellsword: {
    start:  ['"For the coin, then."', '"Paid by the hour. Let\'s make it quick."', '"I\'ll take the front. For now."'],
    win:    ['"I earn my keep."', '"Another one down."', '"Same rate, same result."'],
    lowHp:  ['"Cover me —"', '"This is not in the contract!"', '"I\'m hit — badly —"'],
    crit:   ['"Not bad, for a stranger."', '"Huh. You\'re better than the last one."'],
    death:  ['"Well. It was... a contract."', '"Tell the King I —"', '"I should have —"'],
    boss:   ['"Now that\'s a big one."', '"Don\'t get paid enough for this."', '"Stay behind me. That thing is heavy."'],
  },
  'Hedge Archer': {
    start:  ['"Clear sightlines."', '"I\'ll pick them off."', '"Stay out of my line."'],
    win:    ['"Clean kills. Good."', '"Next one\'s an arrow to the eye."', '"That\'s what I do."'],
    lowHp:  ['"They\'re on me —"', '"My leg —"', '"Cover the flank!"'],
    crit:   ['"Told you. Eye."', '"Predictable."'],
    death:  ['"Arrows... left in the quiver..."', '"Don\'t forget —"', '"Tell my —"'],
    boss:   ['"Bigger targets are easier to hit."', '"Hold still, then."', '"This is going to hurt one of us."'],
  },
  Familiar: {
    start:  ['... (it does not speak)', 'The Familiar watches. It does not blink.', 'The Familiar ripples. It is ready.'],
    win:    ['It hums. It is pleased.', 'The Familiar flickers, almost smiling.', 'It folds back into shadow.'],
    lowHp:  ['It flickers — almost gone —', 'The Familiar reaches for you.', 'It does not have blood, but it is bleeding.'],
    crit:   ['It strikes from an angle that should not exist.', 'The Familiar does not miss.'],
    death:  ['It unravels. You do not.', 'The Familiar was always temporary.', 'It was never yours. It was always its own.'],
    boss:   ['It recognizes the Dragon. It was born of it.', 'The Familiar hesitates. Then it does not.'],
  },
  Warrior: {
    start:  ['"Hold the line."', '"I\'ll take the front."', '"For the Seed."'],
    win:    ['"The day is ours."', '"For those who came before."', '"We stand."'],
    lowHp:  ['"Stand fast!"', '"My shield —"', '"Not yet. Not yet."'],
    crit:   ['"Through."', '"Enough."'],
    death:  ['"I have... held long enough..."', '"Hold the —"', '"For —"'],
    boss:   ['"So it\'s come to this."', '"Then we end it."'],
  },
  Mage: {
    start:  ['"Stand clear."', '"The arcane answers."', '"Interesting."'],
    win:    ['"Knowledge prevails."', '"The pattern is clear."', '"As expected."'],
    lowHp:  ['"My spell — is failing —"', '"I need cover —"', '"Do not let them close."'],
    crit:   ['"Precisely."', '"The weave holds."'],
    death:  ['"The Seed... was always a spell..."', '"I should have —"', '"Curious. How curious."'],
    boss:   ['"So this is what it dreams of."', '"The Seed speaks through this one."'],
  },
  Rogue: {
    start:  ['"I\'ll find the opening."', '"They won\'t see me."', '"Keep them looking at you."'],
    win:    ['"Predictable."', '"Told you."', '"That\'s the thing about backs."'],
    lowHp:  ['"Shit —"', '"I need a minute."', '"That almost —"'],
    crit:   ['"Right where it counts."', '"Backstab never fails."'],
    death:  ['"Should\'ve seen that..."', '"Damn —"', '"Tell —"'],
    boss:   ['"Big targets. Big backs."', '"I\'ll find a way in."'],
  },
  'Goblin King': {
    boss:   ['"You again. You again. You again."', '"I have counted the stones. There is one missing."', '"You want the last stone. Everyone wants the last stone."'],
    death:  ['"The stone — the stone —"', '"I only wanted to be left alone."'],
  },
  Necromancer: {
    boss:   ['"You have come back. You always come back."', '"The Seed is a cage. Let it die. Let it all die."', '"I have tried. For a thousand cycles. Only a Shadow can end it."'],
    death:  ['"Then let it be the same. Next week. The same. The same."', '"You will understand. Eventually. You always do."'],
  },
  'Orc Warlord': {
    boss:   ['"You have returned. I knew you would."', '"Sit. Drink. Then we fight. Like last time."', '"The Seed must live. That is all. That is everything."'],
    death:  ['"Then it falls. Then it all falls."', '"You have made a choice. I hope you chose well."'],
  },
  'Abyssal Dragon': {
    boss:   ['"You are the shadow that remembers."', '"I have dreamed of you. For a thousand cycles."', '"I am not the Seed. I am what it dreams of being. When it wakes, we will be one."'],
    death:  ['"You have ended the dream. Wake the dreamer. Wake it. Wake —"', '"The next cycle will be different. You have changed —"'],
    escape: ['"Enough. That is as much as you can carry."', '"Go back up. The rest is for later."', '"I am not trying to end you. I am trying to show you."'],
  },
  'The Lich': {
    boss:   ['"I remember the first seed. I was there. I was the first."', '"You are not the first Shadow. You are only the first to see."'],
  },
};

const PRESETS = {
  default: null,
  bone: {
    pool: [['Bone Archer', 'Skeleton Warrior', 'Giant Rat'],
           ['Skeleton Warrior', 'Skeleton Mage', 'Slime'],
           ['Skeleton Mage', 'Bone Archer', 'Wailing Wraith'],
           ['Wailing Wraith', 'Crypt Ghoul', 'Skeleton Warrior'],
           ['Bone Revenant', 'Wailing Wraith', 'Crypt Ghoul'],
           ['Grave Colossus', 'Bone Revenant', 'Wailing Wraith']],
    bosses: { 1: 'Goblin King', 2: 'Necromancer', 3: 'Orc Warlord', 5: 'Abyssal Dragon' },
  },
  choir: {
    pool: [['Bone Choir', 'Bone Archer', 'Skeleton Mage'],
           ['Bone Choir', 'Skeleton Warrior', 'Lich Acolyte'],
           ['Lich Acolyte', 'Wailing Wraith', 'Crypt Ghoul'],
           ['Crypt Ghoul', 'Lich Acolyte', 'Bone Choir'],
           ['Dirge Knight', 'Choirmaster', 'Lich Acolyte'],
           ['Hollow Cantor', 'Choirmaster', 'Dirge Knight']],
    bosses: { 1: 'Bone King', 2: 'The Wailing One', 3: 'The Lich', 5: 'Abyssal Dragon' },
    rooms: { shrine: 2, shop: 0.5 },
  },
  orc: {
    pool: [['Orc Raider', 'Orc Hunter', 'Harpy'],
           ['Orc Raider', 'Orc Champion', 'Orc Hunter'],
           ['Orc Champion', 'Orc Seer', 'Orc Brute'],
           ['Orc Brute', 'Orc Seer', 'Orc Champion'],
           ['Orc Berserker', 'Orc Doomcaller', 'Orc Champion'],
           ['Orc Juggernaut', 'Orc Berserker', 'Orc Doomcaller']],
    bosses: { 1: 'Orc Champion', 2: 'Orc Seer', 3: 'Orc Warlord', 5: 'Abyssal Dragon' },
    rooms: { shop: 0.5, elite: 1.5 },
  },
  king: {
    pool: [['Goblin Skirmisher', 'Goblin Shaman', 'Goblin Grunt'],
           ['Goblin Skirmisher', 'Hobgoblin', 'Goblin Archer'],
           ['Hobgoblin', 'Goblin Shaman', 'Goblin Grunt'],
           ['Hobgoblin', 'Goblin Skirmisher', 'Mimic'],
           ['Goblin Bruiser', 'Goblin Sapper', 'Mimic'],
           ['Goblin Bruiser', 'Goblin Sapper', 'Mimic']],
    bosses: { 1: 'Goblin King', 2: 'Hobgoblin', 3: 'Goblin Shaman', 5: 'Abyssal Dragon' },
    rooms: { shrine: 1.5, shop: 1.5 },
  },
  cultist: {
    pool: [['Dark Acolyte', 'Dark Cultist', 'Gargoyle'],
           ['Dark Acolyte', 'Ritualist', 'Gargoyle'],
           ['Ritualist', 'Cult Enforcer', 'Void Stalker'],
           ['Cult Enforcer', 'Void Stalker', 'Dark Cultist'],
           ['Cult Zealot', 'Cult Enforcer', 'Void Stalker'],
           ['Void Herald', 'Cult Zealot', 'Void Stalker']],
    bosses: { 1: 'Dark Acolyte', 2: 'Ritualist', 3: 'Cult Enforcer', 5: 'Abyssal Dragon' },
    rooms: { shrine: 3, shop: 0.3 },
  },
  silence: {
    pool: [['Slimelet', 'Slimelet', 'Slimelet'],
           ['Slimelet', 'Wailing Wraith', 'Slimelet'],
           ['Wailing Wraith', 'Wailing Wraith', 'Slimelet'],
           ['Wailing Wraith', 'Wailing Wraith', 'Slimelet'],
           ['Wailing Wraith', 'Wailing Wraith', 'Slimelet'],
           ['Wailing Wraith', 'Wailing Wraith', 'Slimelet']],
    bosses: { 1: null, 2: null, 3: null, 5: 'Abyssal Dragon' },
    rooms: { combat: 0.2, elite: 0, shrine: 0.1, shop: 0.1, loot: 1.5 },
  },
  'dragon-early': {
    pool: null,
    bosses: { 1: 'Goblin King', 2: 'Necromancer', 3: 'Abyssal Dragon', 5: 'Abyssal Dragon' },
  },
  truths: {
    pool: null,
    bosses: { 1: 'Goblin King', 2: 'Necromancer', 3: 'Orc Warlord', 5: 'Abyssal Dragon' },
    rooms: { shrine: 2 },
  },
  'dragon-memory': {
    pool: [['Dragon Echo', 'Slimelet', 'Wailing Wraith'],
           ['Dragon Echo', 'Wailing Wraith', 'Bone Choir'],
           ['Dragon Echo', 'Bone Choir', 'Crypt Ghoul'],
           ['Dragon Echo', 'Crypt Ghoul', 'Slimelet'],
           ['Dragon Echo', 'Crypt Ghoul', 'Wailing Wraith'],
           ['Dragon Echo', 'Crypt Ghoul', 'Wailing Wraith']],
    bosses: { 1: 'Abyssal Dragon', 2: 'Abyssal Dragon', 3: 'Abyssal Dragon', 5: 'Abyssal Dragon' },
    escape: { floors: [1, 2, 3], hp: 0.35, round: 1 }, // floors 1-3 Dragon is a memory: it lets a failing party go (see memoryEscape in server.js)
    rooms: { shrine: 2, shop: 0.5 },
  },
  final: {
    pool: null,
    bosses: { 1: 'Goblin King', 2: 'Necromancer', 3: 'Orc Warlord', 5: 'Abyssal Dragon' },
  },
};

const NPCS = {
  'necromancer-truth': {
    text: 'The Necromancer stands beside an open door. "The Seed is the cage. Kill it, and the world above remembers how to breathe."',
    opts: [
      { n: 'Ask what killing the Seed means', d: 'The Dragon dies, the roots wither.', codex: ['Abyssal Dragon'] },
      { n: 'Ask what happens to you',         d: 'The Shadow is the Seed\'s memory.', codex: ['The First Seedbearer'] },
      { n: 'Say nothing. Walk on.',           d: 'She does not stop you.', codex: [] },
    ],
  },
  'warlord-truth': {
    text: 'The Orc Warlord stands at the edge of a great pit. "She is wrong. The Seed is the lock. The things beneath it are the prisoner."',
    opts: [
      { n: 'Ask what is beneath the Seed', d: 'Something older than the Seed.', codex: ['Abyssal Dragon'] },
      { n: 'Ask what he wants from you',   d: 'Defend the Seed. Do not let her kill it.', codex: ['Orc Warlord'] },
      { n: 'Say nothing. Walk on.',         d: 'He nods.', codex: [] },
    ],
  },
  'king-truth': {
    text: 'The Goblin King sits in his hoard, counting stones. "I think the Seed is a mouth, and we are what it eats. Walk away. Take a stone."',
    opts: [
      { n: 'Ask why he stays', d: 'He tried to leave once. The surface had teeth.', codex: ['Goblin King'] },
      { n: 'Take a stone',     d: 'It is warm.', codex: [], potion: 1 },
      { n: 'Say nothing. Walk on.', d: 'He goes back to counting.', codex: [] },
    ],
  },
};

// startWeek: null = season cycles based on widx (fine for testing).
// Set to widx_today - (desired_week - 1) to launch officially.
// widx_today: node -e "console.log(Math.floor((Date.now()-4*864e5)/(7*864e5)))"
const SEASONS = {
  1: {
    name: 'The Waking Dark',
    startWeek: 2969,
    weeks: [
      { title: 'I. The Gate', arc: 'You descend for the first time. Something in the Seed recognizes you.', vignette: 'The gate is warm. The stones at the threshold are worn where your feet will fall.', codex: ['Goblin Grunt', 'Goblin Archer', 'Giant Rat'], foreshadow: 'A goblin speaks your name before you say it.', preset: 'default', championLine: 'The gate opens for the first time this week.' },
      { title: 'II. The First Death', arc: 'You die. You wake at the gate. The Seed remembers.', vignette: 'Your blood is already dry on the floor. It has been dry for a long time.', codex: ['Skeleton Warrior', 'Skeleton Mage', 'Slime'], foreshadow: 'The skeletons do not mourn. They are waiting for something.', preset: 'bone', championLine: '{name} was the first to return this week. The Seed remembers.' },
      { title: 'III. The Bone Choir', arc: 'The dead begin to sing. The song is a summons.', vignette: 'You hear it before you see it — a low hum from the walls, from your own bones.', codex: ['Necromancer', 'Bone Choir', 'Lich Acolyte'], foreshadow: 'The Choir is not singing to you. It is singing to the thing below.', preset: 'choir', championLine: '{name} silenced the Choir. It has begun singing again.' },
      { title: 'IV. The Warlord\'s Peace', arc: 'The Orc Warlord calls a truce. He remembers you.', vignette: 'He is at a small table with two cups. "Sit. You have earned the right to hear the truth."', codex: ['Orc Brute', 'Orc Shaman', 'Harpy'], foreshadow: 'He says the Necromancer is right. He says you will see.', preset: 'orc', championLine: '{name} sat with the Warlord and did not raise a blade. The Warlord bowed.' },
      { title: 'V. The Coward King', arc: 'The Goblin King offers you a way out. He is lying, or he is not.', vignette: 'The King huddles in a corner, counting stones. "Don\'t take the last one," he whispers.', codex: ['Goblin King', 'Mimic', 'Hobgoblin'], foreshadow: 'The King says he tried to leave once. He says you cannot.', preset: 'king', championLine: '{name} descended into the King\'s hoard. The King found one more stone.' },
      { title: 'VI. The Necromancer\'s Truth', arc: 'The Necromancer shows you the world above. It is not what you thought.', vignette: 'The sky is wrong — too still, too bright. "The Seed is not the prison," she says. "The Seed is the cage."', codex: ['Dark Cultist', 'Gargoyle', 'Ritualist'], foreshadow: 'You do not believe her. But you will check.', preset: 'cultist', championLine: '{name} climbed to the surface and returned. They have not spoken since.' },
      { title: 'VII. The Silence', arc: 'The dungeon goes quiet. There are no enemies. Something is wrong.', vignette: 'The rooms are empty. The torches are cold. In the last room, you hear it: the Seed is crying.', codex: ['Abyssal Dragon', 'Slimelet', 'Wailing Wraith'], foreshadow: 'The Dragon is not the heart of the Seed. The Dragon is the Seed\'s dream.', preset: 'silence', championLine: 'No one returned this week. The Seed is empty. The Seed is crying.' },
      { title: 'VIII. The Betrayal', arc: 'One of your mercs is not who they said they were.', vignette: 'You find the Sellsword\'s contract. It is dated four hundred years ago. The signature is yours.', codex: ['Sellsword', 'Hedge Archer', 'Crypt Ghoul'], foreshadow: 'The Sellsword says they have killed you before.', preset: 'default', championLine: '{name} did not return from the crypt. The Sellsword did.' },
      { title: 'IX. The Dragon Wakes Early', arc: 'The cycle breaks. The Dragon appears on the third floor.', vignette: 'You reach the third floor and the door is already open. The Dragon is waiting.', codex: ['Orc Warlord', 'The Wailing One'], foreshadow: 'The Dragon says: "You are the first to remember."', preset: 'dragon-early', championLine: '{name} reached the Dragon on the third floor.' },
      { title: 'X. The Three Truths', arc: 'Three factions offer three paths. Each believes it is saving the world.', vignette: 'The Necromancer says kill the Seed. The Warlord says save it. The King says walk away.', codex: ['Abyssal Dragon', 'Bone King', 'The Lich'], foreshadow: 'The Dragon says: "You are the fourth path."', preset: 'truths', championLine: '{name} stood between the three and chose none of them.' },
      { title: 'XI. The Dragon\'s Memory', arc: 'The Dragon shows you the first cycle. The Seed was a gift, not a prison.', vignette: 'You see the Seed before it was a dungeon — a seed of light, planted by a woman whose face you cannot remember.', codex: ['Abyssal Dragon', 'The First Seedbearer'], foreshadow: 'The Dragon says: "The child died. The Seed lived. You are the child\'s shadow."', preset: 'dragon-memory', championLine: '{name} saw the first planting. They came back different.' },
      { title: 'XII. The New Dawn', arc: 'The champion\'s final run decides how the season ends.', vignette: 'The Dragon waits. The Seed waits. The world above waits. Everything is waiting.', codex: [], foreshadow: null, preset: 'final',
        championLineWon: 'The Seed is quiet. {name} walks into the dawn. Season II will be different.',
        championLineLost: 'The Seed is quiet. {name} is quiet too. Season II will be the same. Or worse.' },
    ],
  },
};

// ---------- CUTSCENES ----------
// CAST: who can appear on stage. `unit` picks the sprite used as the portrait ('$hero' = the player's own class).
//   Names for Korrin / Wren are PLACEHOLDERS: rename freely, nothing else depends on them.
// SCENES[chapterIndex][key]: intro (run start) | boss<floor> (before that floor's boss) | won / lost (run end).
// Each scene is a list of commands:
//   { bg:'gate'|'crypt'|'hoard'|'dark' }            set the background
//   { show:'id', side:'left'|'right'|'center' }      bring a character on stage     { hide:'id' }
//   { say:'id', t:'text' }                           a character speaks   ({name} = the player's name)
//   { n:'text' }                                     narration
//   { choice:[{ t:'label', say:'optional spoken line', set:'flag', then:[...commands] }] }
//   { if:'flag', then:[...], else:[...] }            branch on a choice made in ANY earlier scene
//   { set:'flag' }  { shake:6 }  { flash:1 }  { wait:600 }  { title:'I. THE GATE', sub:'...' }
// The player character is silent: they "speak" through the choice they pick. Flags persist per player.
const CAST = {
  you:    { name: '{name}',      unit: '$hero',        color: '#9bd17f' },
  korrin: { name: 'Korrin',      unit: 'Sellsword',    color: '#d8a060' },
  wren:   { name: 'Wren',        unit: 'Hedge Archer', color: '#8ac058' },
  seed:   { name: 'The Seed',    unit: null,           color: '#f0c85a' },
  king:   { name: 'Goblin King', unit: 'Goblin King',  color: '#7ab048' },
  necro:  { name: 'The Necromancer', unit: 'Necromancer', color: '#b07ae0' },
  warlord:{ name: 'Orc Warlord', unit: 'Orc Warlord',  color: '#c0603a' },
  dragon: { name: 'The Dragon',  unit: 'Abyssal Dragon', color: '#d84a4a' },
  lich:   { name: 'The Lich',    unit: 'The Lich',     color: '#7ad8c8' },
};

const SCENES = {
  // ---- I. THE GATE ----
  0: {
    intro: [
      { bg: 'dark' },
      { title: 'I. THE GATE', sub: 'Season I: The Waking Dark' },
      { bg: 'gate' },
      { n: 'The gate is warm.' },
      { n: 'The stones at the threshold are worn smooth, and worn exactly where your feet will fall.' },
      { show: 'korrin', side: 'left' }, { show: 'wren', side: 'right' },
      { say: 'korrin', t: 'Warm. The tavern songs always said cold.' },
      { say: 'wren', t: 'Songs are written by people who stayed at the top.' },
      { say: 'korrin', t: 'Fair.' },
      { say: 'korrin', t: 'Right. Terms, since you are paying. Two silver a floor, hazard rate on anything with more than four legs, and I do not carry corpses. Not even yours.' },
      { choice: [
        { t: 'Agree to the terms.', say: 'Agreed.', set: 'korrinTerms', then: [
          { say: 'korrin', t: 'Pleasure doing business.' },
          { say: 'wren', t: 'He says that to everyone.' },
        ] },
        { t: 'Ask why they came down here.', say: 'Why are you here?', set: 'askedWhy', then: [
          { say: 'korrin', t: 'Coin.' },
          { say: 'wren', t: 'He is lying.' },
          { say: 'korrin', t: 'I am not -' },
          { say: 'wren', t: 'Mostly.' },
          { say: 'korrin', t: '...Coin, mostly.' },
        ] },
        { t: '(Say nothing. Look at the gate.)', say: false, then: [
          { say: 'korrin', t: 'Strong and silent. I have had worse employers.' },
          { say: 'wren', t: 'You have had worse everything.' },
        ] },
      ] },
      { n: 'Something stirs beneath the stones. Not a sound. A feeling, in the teeth.' },
      { shake: 3 },
      { say: 'seed', t: '...there you are.' },
      { say: 'korrin', t: 'Did anyone else just -' },
      { say: 'wren', t: 'Yes.' },
      { say: 'wren', t: 'Do not answer it.' },
      { choice: [
        { t: 'Listen.', say: false, set: 'listened', then: [
          { say: 'seed', t: '...so small. ...so late.' },
          { n: 'It knows you. You are certain of this the way you are certain of your own hands.' },
          { say: 'korrin', t: 'You are staring at the floor. Stop staring at the floor.' },
        ] },
        { t: 'Ignore it.', say: false, then: [
          { say: 'wren', t: 'Good.' },
          { say: 'seed', t: '...later, then.' },
        ] },
      ] },
      { say: 'korrin', t: 'Formation. You in front, me behind you, Wren behind me where she can shoot over us both.' },
      { say: 'wren', t: 'I will shoot over you.' },
      { say: 'korrin', t: 'That is what I said.' },
      { hide: 'korrin' }, { hide: 'wren' },
      { n: 'You step through. The gate closes behind you without a sound.' },
    ],

    boss1: [
      { bg: 'hoard' },
      { n: 'The corridor opens into a hoard. Cracked stones lie in tidy piles, sorted by size, then by colour.' },
      { n: 'At the centre a goblin in a crown of bent nails is counting. He does not look up.' },
      { show: 'king', side: 'right' }, { show: 'korrin', side: 'left' },
      { say: 'king', t: 'One. Two. Three. Four. ...There is always one missing.' },
      { say: 'korrin', t: 'That is the boss?' },
      { say: 'korrin', t: 'He is wearing nails.' },
      { say: 'king', t: '...{name}.' },
      { shake: 4 },
      { say: 'korrin', t: 'Did you tell him your name?' },
      { choice: [
        { t: 'No.', say: 'No. I never said a word.', set: 'kingKnewName', then: [
          { say: 'korrin', t: '...Then I would like to leave.' },
          { say: 'king', t: 'You smell like the last one. And the one before. Same feet.' },
        ] },
        { t: 'Lie. "Of course."', say: 'Of course I did.', then: [
          { say: 'korrin', t: 'You are a terrible liar.' },
          { say: 'king', t: 'You smell like the last one. And the one before. Same feet.' },
        ] },
      ] },
      { say: 'king', t: 'Do not take the last stone.' },
      { choice: [
        { t: 'We are only passing through.', say: 'We are only passing through.', then: [
          { say: 'king', t: 'Everyone is only passing through.' },
        ] },
        { t: 'What last stone?', set: 'askedStone', then: [
          { say: 'king', t: 'The one I do not have. The one you have.' },
          { say: 'korrin', t: 'We have not picked up any stones.' },
          { say: 'king', t: 'Not yet.' },
        ] },
        { t: '(Draw your weapon.)', say: false, then: [
          { say: 'korrin', t: 'Finally, some honesty.' },
          { say: 'king', t: 'Yes. That too. That was always the end of it.' },
        ] },
      ] },
      { say: 'king', t: 'Then count with me. One...' },
      { shake: 7 }, { flash: 1 },
      { n: 'The King raises a hand. All around you, the stones begin to tremble.' },
    ],

    lost: [
      { bg: 'dark' },
      { n: 'The dark closes over you the way water does.' },
      { say: 'seed', t: '...not yet.' },
      { wait: 700 },
      { bg: 'gate' },
      { n: 'When you open your eyes the gate is warm, and you are standing in front of it.' },
      { show: 'korrin', side: 'left' }, { show: 'wren', side: 'right' },
      { say: 'korrin', t: '...two silver a floor, and I do not carry corpses. Not even -' },
      { say: 'korrin', t: 'Why did I say that?' },
      { say: 'wren', t: 'Because you have said it before.' },
      { say: 'korrin', t: 'I have not.' },
      { say: 'wren', t: 'No.' },
      { n: 'Wren is looking at you. She does not blink.' },
      { say: 'wren', t: 'You felt that too.' },
    ],

    won: [
      { bg: 'dark' },
      { n: 'The Abyssal Dragon falls, and the dungeon goes quiet. Not the quiet of a victory. The quiet of a held breath.' },
      { show: 'korrin', side: 'left' }, { show: 'wren', side: 'right' },
      { say: 'seed', t: '...that was not supposed to happen yet.' },
      { say: 'korrin', t: 'Is it over?' },
      { say: 'wren', t: 'No.' },
      { n: 'Far above you, the roots of the Seed begin, very slowly, to turn toward you.' },
    ],
  },

  // ---- II. THE FIRST DEATH ----
  1: {
    intro: [
      { bg: 'dark' },
      { title: 'II. THE FIRST DEATH', sub: 'Your blood is already dry on the floor' },
      { bg: 'crypt' },
      { n: 'You wake at the gate. The stones are warm. The floor beyond is not clean.' },
      { show: 'korrin', side: 'left' }, { show: 'wren', side: 'right' },
      { say: 'wren', t: 'You were dead. I watched it.' },
      { say: 'korrin', t: 'She is not exaggerating. I checked for a pulse. I checked twice. I charge extra for that.' },
      { choice: [
        { t: 'I remember dying.', say: 'I remember it. All of it.', set: 'rememberedDeath', then: [
          { say: 'wren', t: 'Then you are the first.' },
          { say: 'korrin', t: 'The first what?' },
          { say: 'wren', t: 'I do not know yet.' },
        ] },
        { t: 'I remember nothing.', say: 'I do not remember anything.', then: [
          { say: 'korrin', t: 'Lucky. I remember the sound.' },
        ] },
        { t: '(Look at your hands.)', say: false, then: [
          { n: 'They are steady. That is the strange part.' },
        ] },
      ] },
      { say: 'korrin', t: 'The skeletons down here are not hunting. Have you noticed? They face the wall.' },
      { say: 'wren', t: 'They are waiting.' },
      { say: 'seed', t: '...again.' },
      { hide: 'korrin' }, { hide: 'wren' },
    ],
    boss1: [
      { bg: 'hoard' },
      { show: 'king', side: 'right' }, { show: 'korrin', side: 'left' },
      { say: 'king', t: 'Four. Five. Six. ...You died. I heard it. I count everything.' },
      { if: 'kingKnewName', then: [
        { say: 'korrin', t: 'He knew your name last time. I am going to stop being surprised.' },
      ], else: [
        { say: 'korrin', t: 'Is he going to start naming us again?' },
      ] },
      { say: 'king', t: 'There is one more of you now than there was.' },
      { say: 'korrin', t: 'That is not how counting works.' },
      { say: 'king', t: 'It is down here.' },
      { shake: 4 },
    ],
    boss2: [
      { bg: 'crypt' },
      { show: 'necro', side: 'right' }, { show: 'korrin', side: 'left' },
      { say: 'necro', t: 'You are early. I did not expect you to survive the first.' },
      { say: 'korrin', t: 'We did not. He did not.' },
      { say: 'necro', t: 'No. And yet.' },
      { choice: [
        { t: 'What do you want?', say: 'What do you want from me?', then: [
          { say: 'necro', t: 'To say it plainly, once, before you are too tired to hear it. Stop descending.' },
        ] },
        { t: '(Raise your weapon.)', say: false, then: [
          { say: 'necro', t: 'Yes. That is what they all do.' },
        ] },
      ] },
      { shake: 5 },
    ],
    boss3: [
      { bg: 'hoard' },
      { show: 'warlord', side: 'right' },
      { say: 'warlord', t: 'Not yet. You are not ready for me.' },
      { n: 'He lowers his axe and watches you the way a man watches weather.' },
      { say: 'warlord', t: 'But you will not turn back. So.' },
      { shake: 5 },
    ],
    lost: [
      { bg: 'dark' },
      { n: 'The second death is quieter than the first.' },
      { say: 'seed', t: '...good. You are learning.' },
      { bg: 'gate' },
      { show: 'wren', side: 'right' },
      { say: 'wren', t: 'You are counting your steps. I can see you doing it.' },
    ],
  },

  // ---- III. THE BONE CHOIR ----
  2: {
    intro: [
      { bg: 'dark' },
      { title: 'III. THE BONE CHOIR', sub: 'The dead begin to sing' },
      { bg: 'crypt' },
      { n: 'It starts in the walls. Then in your own ribs.' },
      { show: 'korrin', side: 'left' }, { show: 'wren', side: 'right' },
      { say: 'korrin', t: 'Tell me that is the wind.' },
      { say: 'wren', t: 'There is no wind. Listen to the pitch. It is a summons.' },
      { say: 'korrin', t: 'Summoning what?' },
      { say: 'wren', t: 'Not us. It is aimed downward.' },
      { choice: [
        { t: 'Hum along.', say: false, set: 'hummedChoir', then: [
          { n: 'The note finds you before you decide. It fits in your chest like it was cut for it.' },
          { say: 'korrin', t: 'Stop that.' },
        ] },
        { t: 'Cover your ears.', say: false, then: [
          { say: 'wren', t: 'Good. Keep them covered when we reach the choirmaster.' },
        ] },
      ] },
      { hide: 'korrin' }, { hide: 'wren' },
    ],
    boss2: [
      { bg: 'crypt' },
      { show: 'necro', side: 'right' },
      { say: 'necro', t: 'You hear it too. Good. Then I am not mad.' },
      { say: 'necro', t: 'They are singing to the thing under the Seed. It has been asleep for a very long time.' },
      { say: 'necro', t: 'I would like it to stay asleep.' },
      { shake: 4 },
    ],
    boss3: [
      { bg: 'crypt' },
      { show: 'lich', side: 'right' },
      { say: 'lich', t: 'I remember the first seed. I was there.' },
      { if: 'hummedChoir', then: [
        { say: 'lich', t: 'You hummed. That is the oldest answer. Nobody has given it in centuries.' },
      ], else: [
        { say: 'lich', t: 'You covered your ears. That is also an answer. A rarer one.' },
      ] },
      { flash: 1 }, { shake: 6 },
    ],
    won: [
      { bg: 'dark' },
      { n: 'The song stops. In the silence, something below turns over in its sleep.' },
      { show: 'wren', side: 'right' },
      { say: 'wren', t: 'We woke it. Or something did.' },
    ],
  },

  // ---- IV. THE WARLORD'S PEACE ----
  3: {
    intro: [
      { bg: 'dark' },
      { title: 'IV. THE WARLORD\'S PEACE', sub: 'Sit. You have earned the right to hear the truth.' },
      { bg: 'hoard' },
      { n: 'The corridor ends at a small wooden table. Two cups. One of them is full.' },
      { show: 'warlord', side: 'right' }, { show: 'korrin', side: 'left' },
      { say: 'korrin', t: 'This is a trap.' },
      { say: 'warlord', t: 'It is a table.' },
      { choice: [
        { t: 'Sit and drink.', say: false, set: 'satWithWarlord', then: [
          { say: 'warlord', t: 'Hm. Last time you drew steel first.' },
          { say: 'korrin', t: 'There was a last time?' },
          { say: 'warlord', t: 'There is always a last time.' },
        ] },
        { t: 'Stay standing.', say: false, then: [
          { say: 'warlord', t: 'Fair. I would also stay standing.' },
        ] },
      ] },
      { say: 'warlord', t: 'The Necromancer is right about the cage. And wrong about what is inside it.' },
      { say: 'korrin', t: 'Meaning?' },
      { say: 'warlord', t: 'You will see.' },
      { hide: 'korrin' }, { hide: 'warlord' },
    ],
    boss3: [
      { bg: 'hoard' },
      { show: 'warlord', side: 'right' },
      { if: 'satWithWarlord', then: [
        { say: 'warlord', t: 'I will not pretend this is easy. You drank from my cup.' },
      ], else: [
        { say: 'warlord', t: 'You would not sit. That is all right. I did not ask because I thought you would.' },
      ] },
      { say: 'warlord', t: 'The Seed must live. That is all. That is everything.' },
      { shake: 5 },
    ],
    won: [
      { bg: 'dark' },
      { show: 'warlord', side: 'right' },
      { say: 'warlord', t: 'Then it falls. Then it all falls.' },
      { say: 'warlord', t: 'I hope you chose well.' },
    ],
  },

  // ---- V. THE COWARD KING ----
  4: {
    intro: [
      { bg: 'dark' },
      { title: 'V. THE COWARD KING', sub: 'Do not take the last one' },
      { bg: 'hoard' },
      { show: 'king', side: 'right' }, { show: 'korrin', side: 'left' },
      { say: 'king', t: 'There is a door. At the back. Behind the stones.' },
      { say: 'korrin', t: 'He is offering us an exit.' },
      { say: 'king', t: 'I tried it once. The surface has teeth.' },
      { choice: [
        { t: 'Ask what he saw.', say: 'What did you see up there?', set: 'askedKingSurface', then: [
          { say: 'king', t: 'The sky. It was too still. And it looked back.' },
        ] },
        { t: 'Take a stone.', say: false, set: 'tookStone', then: [
          { n: 'It is warm. It is warmer than the gate.' },
          { say: 'king', t: '...Oh. You took it. Everyone takes it.' },
        ] },
        { t: 'Walk past him.', say: false, then: [
          { say: 'king', t: 'Then I will keep counting.' },
        ] },
      ] },
    ],
    boss1: [
      { bg: 'hoard' },
      { show: 'king', side: 'right' },
      { if: 'tookStone', then: [
        { say: 'king', t: 'You took one. I have been missing exactly one. I know which.' },
      ], else: [
        { say: 'king', t: 'You left them all. I counted. Thank you. It will not help.' },
      ] },
      { shake: 5 },
    ],
    won: [
      { bg: 'hoard' },
      { show: 'king', side: 'right' },
      { say: 'king', t: 'One more stone. There is always one more.' },
    ],
  },

  // ---- VI. THE NECROMANCER'S TRUTH ----
  5: {
    intro: [
      { bg: 'dark' },
      { title: 'VI. THE NECROMANCER\'S TRUTH', sub: 'The sky is wrong' },
      { bg: 'gate' },
      { show: 'necro', side: 'right' }, { show: 'wren', side: 'left' },
      { say: 'necro', t: 'Come. I am going to show you something. Then you may go back down and ignore it.' },
      { say: 'wren', t: 'You are asking us to trust you.' },
      { say: 'necro', t: 'I am asking you to check.' },
      { choice: [
        { t: 'Follow her.', say: false, set: 'followedNecro', then: [
          { n: 'The stairs go up. You have never seen the stairs go up.' },
          { say: 'necro', t: 'The sky is too still. And too bright. It does not move because it was never alive.' },
        ] },
        { t: 'Refuse.', say: 'No. I am not going up there.', then: [
          { say: 'necro', t: 'Then I will tell you instead. It is worse.' },
        ] },
      ] },
      { say: 'necro', t: 'The Seed is not the prison. The Seed is the cage. Kill it, and the world above remembers how to breathe.' },
      { hide: 'necro' }, { hide: 'wren' },
    ],
    boss2: [
      { bg: 'crypt' },
      { show: 'necro', side: 'right' },
      { if: 'followedNecro', then: [
        { say: 'necro', t: 'You saw it. You do not have to believe me. You only have to remember it.' },
      ], else: [
        { say: 'necro', t: 'You did not look. That is also a kind of answer.' },
      ] },
      { say: 'necro', t: 'I have tried. For a thousand cycles. Only a Shadow can end it.' },
      { shake: 6 }, { flash: 1 },
    ],
    won: [
      { bg: 'dark' },
      { show: 'necro', side: 'right' },
      { say: 'necro', t: 'Then let it be the same. Next week. The same. The same.' },
    ],
  },

  // ---- VII. THE SILENCE ----
  6: {
    intro: [
      { bg: 'dark' },
      { title: 'VII. THE SILENCE', sub: 'The Seed is crying' },
      { bg: 'crypt' },
      { n: 'There are no enemies. There are no torches lit. The corridors are cold.' },
      { show: 'korrin', side: 'left' }, { show: 'wren', side: 'right' },
      { say: 'korrin', t: 'I do not like this. I preferred the skeletons.' },
      { say: 'wren', t: 'Hush.' },
      { n: 'Far down the corridor, a sound. Small. Wet. Regular.' },
      { say: 'wren', t: 'That is crying.' },
      { choice: [
        { t: 'Go toward it.', say: false, set: 'wentToCrying', then: [
          { say: 'seed', t: '...so small. ...so late. ...I did not want to be alone.' },
        ] },
        { t: 'Turn back.', say: false, then: [
          { say: 'wren', t: 'We cannot. It is the only way down.' },
        ] },
      ] },
    ],
    won: [
      { bg: 'dark' },
      { say: 'seed', t: '...thank you for staying.' },
      { n: 'You are not certain who said it.' },
    ],
  },

  // ---- VIII. THE BETRAYAL ----
  7: {
    intro: [
      { bg: 'dark' },
      { title: 'VIII. THE BETRAYAL', sub: 'One of your mercs is not who they said' },
      { bg: 'gate' },
      { show: 'korrin', side: 'left' },
      { n: 'You find a contract in the Sellsword\'s pack. The paper is brittle with age.' },
      { n: 'It is dated four hundred years ago. The signature is yours.' },
      { say: 'korrin', t: 'I can explain that.' },
      { choice: [
        { t: 'Demand the truth.', say: 'Then explain.', set: 'confrontedKorrin', then: [
          { say: 'korrin', t: 'I have killed you before. Not once. Many times.' },
          { say: 'korrin', t: 'It was the contract. You signed it. You asked me to.' },
        ] },
        { t: 'Tear it up.', say: false, then: [
          { say: 'korrin', t: '...That does not change anything.' },
        ] },
        { t: 'Say nothing.', say: false, then: [
          { say: 'korrin', t: 'I did not want to tell you. I am sorry.' },
        ] },
      ] },
      { show: 'wren', side: 'right' },
      { say: 'wren', t: 'He is telling the truth. I read the contract too.' },
    ],
    won: [
      { bg: 'dark' },
      { show: 'korrin', side: 'left' },
      { say: 'korrin', t: 'You did not run me through. I thought you might.' },
    ],
    lost: [
      { bg: 'dark' },
      { n: 'You die. The Sellsword is the last thing you see.' },
      { bg: 'gate' },
      { show: 'korrin', side: 'left' },
      { say: 'korrin', t: 'That is five hundred silver I will not be paid.' },
      { say: 'korrin', t: '...I am sorry.' },
    ],
  },

  // ---- IX. THE DRAGON WAKES EARLY ----
  8: {
    intro: [
      { bg: 'dark' },
      { title: 'IX. THE DRAGON WAKES EARLY', sub: 'The cycle breaks' },
      { bg: 'crypt' },
      { show: 'korrin', side: 'left' }, { show: 'wren', side: 'right' },
      { say: 'wren', t: 'The third floor. The door is already open.' },
      { say: 'korrin', t: 'That door is not supposed to be open until the fifth.' },
      { say: 'seed', t: '...it is early. ...it is waking.' },
    ],
    boss3: [
      { bg: 'dark' },
      { show: 'dragon', side: 'right' },
      { say: 'dragon', t: 'You are the first to remember.' },
      { choice: [
        { t: 'Remember what?', set: 'askedDragonRemember', then: [
          { say: 'dragon', t: 'All of it. Come. Let me show you.' },
        ] },
        { t: '(Ready your weapon.)', say: false, then: [
          { say: 'dragon', t: 'Yes. That is the shape of every conversation we have had.' },
        ] },
      ] },
      { shake: 8 }, { flash: 1 },
    ],
    won: [
      { bg: 'dark' },
      { say: 'dragon', t: 'You have ended the dream. Wake the dreamer. Wake it. Wake —' },
    ],
  },

  // ---- X. THE THREE TRUTHS ----
  9: {
    intro: [
      { bg: 'dark' },
      { title: 'X. THE THREE TRUTHS', sub: 'Each believes it is saving the world' },
      { bg: 'gate' },
      { show: 'necro', side: 'left' }, { show: 'warlord', side: 'right' }, { show: 'king', side: 'center' },
      { say: 'necro', t: 'Kill the Seed.' },
      { say: 'warlord', t: 'Save the Seed.' },
      { say: 'king', t: 'Walk away. Take a stone.' },
      { choice: [
        { t: 'Side with the Necromancer.', say: false, set: 'sidedNecro', then: [
          { say: 'necro', t: 'Thank you. You will not regret it.' },
          { say: 'warlord', t: 'You are making a mistake.' },
        ] },
        { t: 'Side with the Warlord.', say: false, set: 'sidedWarlord', then: [
          { say: 'warlord', t: 'Good. Hold the line.' },
          { say: 'necro', t: 'You will remember this.' },
        ] },
        { t: 'Side with the King.', say: false, set: 'sidedKing', then: [
          { say: 'king', t: 'Really? Nobody ever does.' },
        ] },
        { t: 'Choose none of them.', say: 'No. I will find my own way.', set: 'choseNone', then: [
          { n: 'For a moment, all three of them go quiet.' },
        ] },
      ] },
      { hide: 'necro' }, { hide: 'warlord' }, { hide: 'king' },
    ],
    boss3: [
      { bg: 'dark' },
      { show: 'warlord', side: 'right' },
      { if: 'sidedWarlord', then: [
        { say: 'warlord', t: 'You chose me. Then I will not hold back.' },
      ], else: [
        { say: 'warlord', t: 'You did not choose me. I will be gentle. It will not feel gentle.' },
      ] },
      { shake: 6 },
    ],
    won: [
      { bg: 'dark' },
      { show: 'dragon', side: 'right' },
      { say: 'dragon', t: 'You are the fourth path.' },
    ],
  },

  // ---- XI. THE DRAGON'S MEMORY ----
  10: {
    intro: [
      { bg: 'dark' },
      { title: 'XI. THE DRAGON\'S MEMORY', sub: 'The first planting' },
      { n: 'You see the Seed before it was a dungeon. A seed of light, in a field of grass.' },
      { n: 'A woman kneels in the field. You cannot see her face. She is planting it.' },
      { show: 'dragon', side: 'right' },
      { say: 'dragon', t: 'This is the first cycle. The Seed was a gift. Not a prison.' },
      { choice: [
        { t: 'Who is she?', say: 'Who is she?', set: 'askedWoman', then: [
          { say: 'dragon', t: 'Her child died. The Seed lived. You are the child\'s shadow.' },
        ] },
        { t: 'Watch in silence.', say: false, then: [
          { n: 'She finishes planting. She does not look up. She does not seem to be able to.' },
        ] },
      ] },
      { say: 'dragon', t: 'I am not trying to end you. I am trying to show you.' },
    ],
    boss1: [
      { bg: 'dark' },
      { show: 'dragon', side: 'right' },
      { say: 'dragon', t: 'Enough. That is as much as you can carry.' },
      { say: 'dragon', t: 'Go back up. The rest is for later.' },
    ],
    won: [
      { bg: 'dark' },
      { say: 'dragon', t: 'You saw the whole thing. I am sorry. I did not know how else to tell you.' },
    ],
  },

  // ---- XII. THE NEW DAWN ----
  11: {
    intro: [
      { bg: 'dark' },
      { title: 'XII. THE NEW DAWN', sub: 'Everything is waiting' },
      { bg: 'gate' },
      { show: 'korrin', side: 'left' }, { show: 'wren', side: 'right' },
      { say: 'korrin', t: 'Last descent. I am not charging for this one.' },
      { say: 'wren', t: 'Yes you are.' },
      { say: 'korrin', t: '...I am not charging much.' },
      { say: 'wren', t: 'Whatever happens at the bottom, I want you to know I would do it again.' },
      { choice: [
        { t: 'Thank them.', say: 'Thank you. Both of you.', set: 'thankedMercs', then: [
          { say: 'korrin', t: 'Do not make it sound like goodbye.' },
        ] },
        { t: 'Nod.', say: false, then: [
          { say: 'wren', t: 'Good enough.' },
        ] },
      ] },
      { hide: 'korrin' }, { hide: 'wren' },
    ],
    boss5: [
      { bg: 'dark' },
      { show: 'dragon', side: 'right' },
      { say: 'dragon', t: 'You are the shadow that remembers.' },
      { say: 'dragon', t: 'I have dreamed of you. For a thousand cycles.' },
      { say: 'dragon', t: 'I am not the Seed. I am what it dreams of being. When it wakes, we will be one.' },
      { shake: 9 }, { flash: 1 },
    ],
    won: [
      { bg: 'dark' },
      { n: 'The Dragon falls. The Seed goes quiet. Far above you, a door opens that has never opened.' },
      { show: 'korrin', side: 'left' }, { show: 'wren', side: 'right' },
      { if: 'thankedMercs', then: [
        { say: 'korrin', t: 'You thanked us. I am going to tell everyone.' },
      ], else: [
        { say: 'korrin', t: 'We did it.' },
      ] },
      { say: 'wren', t: 'Look up.' },
      { title: 'THE END OF SEASON I', sub: 'Season II will be different.' },
    ],
    lost: [
      { bg: 'dark' },
      { n: 'The dark closes over you. This time it is gentle.' },
      { say: 'seed', t: '...next time, then. ...the same.' },
      { bg: 'gate' },
      { show: 'wren', side: 'right' },
      { say: 'wren', t: 'We will go again.' },
    ],
  },
};

module.exports = { BARKS, PRESETS, NPCS, SEASONS, CAST, SCENES, CHAMPION_DEFAULT: 'The gate stands empty. No one has yet dared.' };