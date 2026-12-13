// Unit classes of the Emberfall vale: five heroes of the Lantern Company
// and the ash-born foes they face. Stats, weapons, abilities, silhouettes.

export const CLASSES = {
  warden: {
    name: 'Warden', side: 'player', glyph: '♜', hp: 32, move: 5, atk: 10, def: 4,
    skl: 8, spd: 5, rangeMin: 1, rangeMax: 1, weapon: 'Oathblade', kind: 'blade',
    color: '#e8b34b', cloak: '#7a4a21', blurb: 'Captain of the Company. If she falls, the vale falls.',
    ability: { id: 'bulwark', name: 'Bulwark', cd: 3, target: 'self', range: 0, radius: 1,
      desc: 'Guard yourself and adjacent allies: +4 DEF until your next turn.' },
  },
  longbow: {
    name: 'Longbow', side: 'player', glyph: '➶', hp: 21, move: 5, atk: 9, def: 1,
    skl: 11, spd: 9, rangeMin: 2, rangeMax: 3, weapon: 'Yew Longbow', kind: 'bow',
    color: '#7fc46a', cloak: '#2e5d33', blurb: 'Shoots over walls from hills. Useless up close.',
    ability: { id: 'arrowrain', name: 'Arrow Rain', cd: 3, target: 'tile', range: 4, radius: 1,
      desc: 'Volley a 3×3 patch: 6 damage to every foe inside, no counter.' },
  },
  embermage: {
    name: 'Embermage', side: 'player', glyph: '✦', hp: 19, move: 4, atk: 11, def: 1,
    skl: 9, spd: 6, rangeMin: 1, rangeMax: 2, weapon: 'Ember Tome', kind: 'magic',
    color: '#f0764a', cloak: '#6e2b3a', blurb: 'Fire ignores half of armour and leaves foes burning.',
    ability: { id: 'fireburst', name: 'Fireburst', cd: 3, target: 'tile', range: 3, radius: 1,
      desc: 'Blast a cross of tiles: 8 fire damage and Burning for 2 turns.' },
  },
  lancer: {
    name: 'Lancer', side: 'player', glyph: '♞', hp: 27, move: 7, atk: 9, def: 3,
    skl: 7, spd: 10, rangeMin: 1, rangeMax: 1, weapon: 'Vale Lance', kind: 'blade',
    color: '#5aa7e8', cloak: '#274b73', blurb: 'Rides far; a charge of 4+ tiles adds +4 damage.',
    ability: { id: 'sweep', name: 'Sweeping Charge', cd: 2, target: 'enemy', range: 1, radius: 0,
      desc: 'Strike and knock the foe back 2 tiles (4 if it hits a wall).' },
  },
  dawnmender: {
    name: 'Dawnmender', side: 'player', glyph: '✚', hp: 21, move: 5, atk: 6, def: 2,
    skl: 8, spd: 7, rangeMin: 1, rangeMax: 2, weapon: 'Dawn Staff', kind: 'magic',
    color: '#f2e3a1', cloak: '#8a6d2f', blurb: 'Mends wounds at range; her light still stings the ash-born.',
    ability: { id: 'renew', name: 'Renewal', cd: 3, target: 'self', range: 0, radius: 2,
      desc: 'Heal allies within 2 tiles for 9 and douse their Burning.' },
    healer: true, healPower: 11,
  },
  husk: {
    name: 'Ash Husk', side: 'enemy', glyph: '♟', hp: 22, move: 5, atk: 8, def: 2,
    skl: 6, spd: 5, rangeMin: 1, rangeMax: 1, weapon: 'Rust Cleaver', kind: 'blade',
    color: '#b8b0a4', cloak: '#4a4238', blurb: 'A villager the ash hollowed out. It remembers the road home.',
  },
  spitter: {
    name: 'Cinder Spitter', side: 'enemy', glyph: '☄', hp: 17, move: 5, atk: 8, def: 0,
    skl: 8, spd: 7, rangeMin: 2, rangeMax: 3, weapon: 'Cinder Gland', kind: 'bow',
    color: '#d98a4a', cloak: '#5d3418', blurb: 'Lobs burning cinders from behind the treeline.',
  },
  hexer: {
    name: 'Ash Hexer', side: 'enemy', glyph: '☾', hp: 18, move: 4, atk: 10, def: 1,
    skl: 9, spd: 6, rangeMin: 1, rangeMax: 2, weapon: 'Hex Sigil', kind: 'magic',
    color: '#a678d8', cloak: '#3c2a55', blurb: 'Its curses ignore half of armour, like your mage’s fire.',
    ability: { id: 'hexburst', name: 'Hexburst', cd: 3, target: 'tile', range: 3, radius: 1,
      desc: 'Cursed cross blast.' },
  },
  brute: {
    name: 'Cinder Brute', side: 'enemy', glyph: '♜', hp: 38, move: 4, atk: 12, def: 4,
    skl: 5, spd: 3, rangeMin: 1, rangeMax: 1, weapon: 'Millstone Fists', kind: 'blade',
    color: '#c25b4a', cloak: '#57241c', blurb: 'Slow, huge, and very hard to move. Do not trade blows.',
    knockResist: true,
  },
  acolyte: {
    name: 'Ash Acolyte', side: 'enemy', glyph: '✚', hp: 19, move: 5, atk: 6, def: 1,
    skl: 7, spd: 7, rangeMin: 1, rangeMax: 2, weapon: 'Censer', kind: 'magic',
    color: '#9fb8a4', cloak: '#33473a', blurb: 'Knits ash back into its kin. Kill it first.',
    healer: true, healPower: 10,
  },
  warlord: {
    name: 'Malachar, Ash Warlord', side: 'enemy', glyph: '♛', hp: 52, move: 5, atk: 14, def: 5,
    skl: 10, spd: 8, rangeMin: 1, rangeMax: 2, weapon: 'Kingsfall Brand', kind: 'magic',
    color: '#e84a4a', cloak: '#2b0f14', blurb: 'The brand that lit the vale. End him and the ash goes quiet.',
    boss: true,
    ability: { id: 'hexburst', name: 'Kingsfall Nova', cd: 3, target: 'tile', range: 3, radius: 1,
      desc: 'Nova cross blast.' },
  },
};

let nextId = 1;

export function makeUnit(classId, side, x, y, name) {
  const c = CLASSES[classId];
  return {
    id: nextId++, classId, side, x, y,
    name: name || c.name,
    hp: c.hp, maxHp: c.hp, level: 1, xp: 0,
    atk: c.atk, def: c.def, skl: c.skl, spd: c.spd, move: c.move,
    acted: false, moved: false, alive: true,
    cd: 0, burn: 0, guard: 0, chargeTiles: 0,
    px: x, py: y, flash: 0, lunge: 0, lungeDx: 0, lungeDy: 0, deathFade: 0,
  };
}

export function classOf(unit) {
  return CLASSES[unit.classId];
}

export function xpForLevel(level) {
  return 30 + level * 20;
}

// Apply experience; returns how many levels were gained.
export function gainXp(unit, amount) {
  if (unit.side !== 'player' || !unit.alive) return 0;
  unit.xp += amount;
  let gained = 0;
  while (unit.xp >= xpForLevel(unit.level)) {
    unit.xp -= xpForLevel(unit.level);
    unit.level++;
    gained++;
    unit.maxHp += 3;
    unit.hp = Math.min(unit.maxHp, unit.hp + 6);
    if (unit.level % 2 === 0) unit.atk += 1;
    else unit.def += 1;
    if (unit.level % 3 === 0) unit.skl += 1;
  }
  return gained;
}

export const UPGRADES = [
  { id: 'whetstone', name: 'Whetstones for All', icon: '⚔', desc: 'Every hero +1 ATK for the rest of the campaign.' },
  { id: 'padding', name: 'Quilted Padding', icon: '⛨', desc: 'Every hero +1 DEF and +4 max HP.' },
  { id: 'boots', name: 'Marching Boots', icon: '➤', desc: 'Every hero +1 MOV. Positioning wins battles.' },
  { id: 'tonics', name: 'Field Tonics', icon: '✚', desc: 'Heal the whole Company to full right now.' },
  { id: 'drills', name: 'Dawn Drills', icon: '◎', desc: 'Every hero +2 SKL: shots land far more often.' },
  { id: 'banners', name: 'Lantern Banners', icon: '⚑', desc: 'Every hero +6 max HP and abilities recharge 1 turn faster.' },
];

export function applyUpgrade(squad, upgradeId) {
  for (const u of squad) {
    if (!u.alive) continue;
    if (upgradeId === 'whetstone') u.atk += 1;
    if (upgradeId === 'padding') { u.def += 1; u.maxHp += 4; u.hp += 4; }
    if (upgradeId === 'boots') u.move += 1;
    if (upgradeId === 'tonics') u.hp = u.maxHp;
    if (upgradeId === 'drills') u.skl += 2;
    if (upgradeId === 'banners') { u.maxHp += 6; u.hp += 6; u.cdBonus = 1; }
  }
}
