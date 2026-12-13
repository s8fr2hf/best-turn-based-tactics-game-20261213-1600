// The three battlefields of the campaign and what each kind of ground does.
// Terrain is the plan: forests hide you, hills extend bows, rivers funnel
// everyone onto bridges where a lancer's charge decides the day.

export const TERRAIN = {
  '.': { name: 'Vale Grass', cost: 1, def: 0, avoid: 0, hit: 0, range: 0, sight: false },
  R: { name: 'Old Road', cost: 1, def: 0, avoid: 0, hit: 5, range: 0, sight: false },
  F: { name: 'Pine Forest', cost: 2, def: 2, avoid: 20, hit: 0, range: 0, sight: true },
  H: { name: 'High Hill', cost: 2, def: 1, avoid: 10, hit: 10, range: 1, sight: false },
  W: { name: 'Ember River', cost: Infinity, def: 0, avoid: 0, hit: 0, range: 0, sight: false },
  B: { name: 'Stone Bridge', cost: 1, def: 0, avoid: 0, hit: 0, range: 0, sight: false },
  '#': { name: 'Ruined Wall', cost: Infinity, def: 0, avoid: 0, hit: 0, range: 0, sight: true },
  S: { name: 'Ninth Lantern Shrine', cost: 1, def: 2, avoid: 10, hit: 10, range: 0, sight: false },
  L: { name: 'Ash Pit', cost: Infinity, def: 0, avoid: 0, hit: 0, range: 0, sight: false },
  G: { name: 'Gate Stones', cost: 1, def: 1, avoid: 0, hit: 5, range: 0, sight: false },
};

export const MAPS = [
  {
    id: 'ember-ford',
    title: 'Chapter I — Ember Ford',
    objective: 'Rout the ash-born raiders',
    objectiveKind: 'rout',
    briefing: 'Raiders burned the mill at dawn and are crossing Ember Ford with the winter grain. '
      + 'Hold the bridge, use the pines for cover, and put your Longbow on a hill — height extends her range. '
      + 'If Captain Warden falls, the Company breaks.',
    rows: [
      '....FF..WW.H..',
      '..F.....WW..F.',
      '....H...WW....',
      '.RRRRR.BB..FF.',
      '..R....WW....#',
      '..R..F.WW..H..',
      '..RRRR.WW.F...',
      '....F..WW....F',
      '.H.....WW..#..',
      '....F..WW....H',
    ],
    playerSpawns: [[1, 4], [1, 2], [0, 6], [2, 7], [0, 4]],
    enemies: [
      ['husk', 10, 3], ['husk', 11, 5], ['spitter', 12, 2], ['husk', 9, 6],
      ['hexer', 12, 7], ['spitter', 10, 8], ['husk', 12, 4],
    ],
  },
  {
    id: 'ninth-lantern',
    title: 'Chapter II — The Ninth Lantern',
    objective: 'Seize the shrine (end a turn on it) or rout the foe',
    objectiveKind: 'seize',
    briefing: 'Eight lanterns keep the ash at bay; the ninth has gone dark and its shrine is occupied. '
      + 'Fight through the ruined cloister and end a hero’s turn standing on the shrine — or simply '
      + 'rout its defenders. Their acolyte will mend them: kill it first.',
    rows: [
      '..FF...##...F.',
      '.F....#..#....',
      '....H.#.S.#.H.',
      '.RR...#...#...',
      '..R.FF..F...F.',
      '..R...##..##..',
      '.RRR.F....F...',
      '....H..##...H.',
      '.F.....##..F..',
      '..FF......FF..',
    ],
    playerSpawns: [[1, 4], [1, 2], [0, 6], [2, 7], [0, 4]],
    enemies: [
      ['husk', 8, 3], ['brute', 9, 5], ['spitter', 11, 2], ['hexer', 10, 7],
      ['acolyte', 9, 2], ['husk', 11, 6], ['spitter', 12, 8], ['husk', 5, 7],
    ],
  },
  {
    id: 'kingsfall',
    title: 'Chapter III — Kingsfall',
    objective: 'Defeat Malachar, the Ash Warlord',
    objectiveKind: 'boss',
    briefing: 'Malachar waits in the ash pits of Kingsfall, where the old king’s brand still burns. '
      + 'His nova punishes heroes who cluster — spread out, guard with the Warden, and burn him down. '
      + 'Fallen heroes do not return. Make every charge count.',
    rows: [
      '..L...GG...L..',
      '.F...G..G...F.',
      '....H....H....',
      '.##..LLLL..##.',
      '.....L..L.....',
      '.F...L..L...F.',
      '....H....H....',
      '.##...FF...##.',
      '..F........F..',
      '....RRRRRR....',
    ],
    playerSpawns: [[5, 9], [3, 8], [8, 9], [10, 8], [6, 8]],
    enemies: [
      ['warlord', 6, 1], ['brute', 4, 2], ['brute', 9, 2], ['hexer', 3, 4],
      ['hexer', 10, 4], ['acolyte', 7, 1], ['spitter', 1, 4], ['spitter', 12, 4],
      ['husk', 4, 5], ['husk', 9, 5],
    ],
  },
];

export function terrainAt(map, x, y) {
  if (y < 0 || y >= map.rows.length || x < 0 || x >= map.rows[0].length) return null;
  return TERRAIN[map.rows[y][x]];
}

export function tileChar(map, x, y) {
  return map.rows[y][x];
}

export function mapWidth(map) { return map.rows[0].length; }
export function mapHeight(map) { return map.rows.length; }

export function findShrine(map) {
  for (let y = 0; y < map.rows.length; y++) {
    const x = map.rows[y].indexOf('S');
    if (x >= 0) return { x, y };
  }
  return null;
}
