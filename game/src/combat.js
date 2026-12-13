// Combat maths and resolution. Every number in the preview panel comes
// from here, so what the player is promised is what the dice then do.
import { terrainAt } from './maps.js';
import { classOf } from './units.js';
import { manhattan, hasLineOfSight, unitAt } from './pathfinding.js';

export function weaponRange(map, unit, x = unit.x, y = unit.y) {
  const c = classOf(unit);
  const hill = terrainAt(map, x, y)?.range || 0;
  return { min: c.rangeMin, max: c.rangeMax + (c.rangeMax > 1 ? hill : 0) };
}

export function inWeaponRange(map, attacker, defender, ax = attacker.x, ay = attacker.y) {
  const r = weaponRange(map, attacker, ax, ay);
  const d = manhattan(ax, ay, defender.x, defender.y);
  return d >= r.min && d <= r.max && hasLineOfSight(map, ax, ay, defender.x, defender.y);
}

// One direction of an exchange: hit chance, damage band, crit chance,
// and the plain-English reasons behind them for the preview panel.
export function strikeProfile(map, attacker, defender, opts = {}) {
  const ac = classOf(attacker);
  const aGround = terrainAt(map, attacker.x, attacker.y);
  const dGround = terrainAt(map, defender.x, defender.y);
  const reasons = [];

  let hit = 78 + (attacker.skl - defender.spd) * 3 + (aGround?.hit || 0);
  if (aGround?.hit) reasons.push(`${aGround.name} +${aGround.hit} hit`);
  if (dGround?.avoid) { hit -= dGround.avoid; reasons.push(`${dGround.name} −${dGround.avoid} to be hit`); }
  if (defender.guard > 0) reasons.push('Guarding stance');
  hit = Math.max(5, Math.min(100, Math.round(hit)));

  let armour = defender.def + (dGround?.def || 0) + (defender.guard > 0 ? 4 : 0);
  if (ac.kind === 'magic') {
    armour = Math.ceil(armour / 2);
    reasons.push('Magic ignores half of armour');
  }
  if (dGround?.def) reasons.push(`${dGround.name} +${dGround.def} DEF`);

  let power = attacker.atk;
  if (attacker.classId === 'lancer' && attacker.chargeTiles >= 4) {
    power += 4;
    reasons.push('Lancer charge +4 damage');
  }
  if (opts.bonusDamage) power += opts.bonusDamage;

  const dmg = Math.max(1, power - armour);
  const crit = Math.max(0, Math.min(40, (attacker.skl - 6) * 2));
  return { hit, dmgMin: Math.max(1, dmg - 1), dmgMax: dmg + 2, crit, reasons };
}

// Full exchange preview: the attack, and the counter if one can come back.
export function combatPreview(map, attacker, defender) {
  const strike = strikeProfile(map, attacker, defender);
  let counter = null;
  if (inWeaponRange(map, defender, attacker)) {
    counter = strikeProfile(map, defender, attacker);
  }
  const expected = (strike.hit / 100) * ((strike.dmgMin + strike.dmgMax) / 2);
  return { strike, counter, expected, lethal: strike.dmgMin >= defender.hp };
}

// Roll one strike. Returns a report the animation and log both narrate,
// including *why* a miss happened — the preview already told the odds.
export function rollStrike(rng, map, attacker, defender, opts = {}) {
  const profile = strikeProfile(map, attacker, defender, opts);
  const roll = Math.floor(rng.next() * 100) + 1;
  if (roll > profile.hit) {
    const dGround = terrainAt(map, defender.x, defender.y);
    const why = dGround?.avoid >= 20 ? `the ${dGround.name.toLowerCase()} swallowed the shot`
      : defender.spd > attacker.skl ? `${defender.name} slipped aside`
      : 'the blow went wide';
    return { hit: false, roll, needed: profile.hit, damage: 0, crit: false, why, profile };
  }
  const crit = rng.chance(profile.crit);
  let damage = rng.int(profile.dmgMin, profile.dmgMax);
  if (crit) damage = Math.floor(damage * 1.6);
  defender.hp = Math.max(0, defender.hp - damage);
  if (defender.hp === 0) defender.alive = false;
  if (classOf(attacker).kind === 'magic' && attacker.classId === 'embermage' && defender.alive) {
    defender.burn = Math.max(defender.burn, 2);
  }
  return { hit: true, roll, needed: profile.hit, damage, crit, profile, killed: !defender.alive };
}

export function healAmount(healer) {
  return classOf(healer).healPower || 8;
}

// Tiles an area ability covers around a centre: radius 1 = plus/cross
// for bursts, a full square for arrow rain (square flag).
export function areaTiles(map, cx, cy, radius, square) {
  const tiles = [];
  for (let y = cy - radius; y <= cy + radius; y++) {
    for (let x = cx - radius; x <= cx + radius; x++) {
      if (x < 0 || y < 0 || x >= map.rows[0].length || y >= map.rows.length) continue;
      if (!square && manhattan(cx, cy, x, y) > radius) continue;
      tiles.push({ x, y });
    }
  }
  return tiles;
}

// Where a knocked-back unit ends up, and the slam damage if a wall stops it.
export function knockback(map, units, attacker, defender, distance) {
  if (classOf(defender).knockResist) return { x: defender.x, y: defender.y, slam: 0, resisted: true };
  const dx = Math.sign(defender.x - attacker.x);
  const dy = Math.sign(defender.y - attacker.y);
  let x = defender.x, y = defender.y, slam = 0;
  for (let step = 0; step < distance; step++) {
    const nx = x + dx, ny = y + dy;
    const t = terrainAt(map, nx, ny);
    if (!t || !Number.isFinite(t.cost) || unitAt(units, nx, ny)) { slam = 4; break; }
    x = nx; y = ny;
  }
  return { x, y, slam, resisted: false };
}

export function applyDamage(unit, amount) {
  unit.hp = Math.max(0, unit.hp - amount);
  if (unit.hp === 0) unit.alive = false;
  return !unit.alive;
}
