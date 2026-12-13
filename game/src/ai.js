// Enemy general: every ash-born unit weighs every tile it can reach and
// every blow it can land there — expected damage, kills, cover, exposure
// to counterattack, and whether its healer should mend instead of fight.
import { terrainAt } from './maps.js';
import { classOf } from './units.js';
import { reachableTiles, manhattan, key } from './pathfinding.js';
import { combatPreview, inWeaponRange, areaTiles } from './combat.js';

function exposure(units, unit, x, y) {
  let danger = 0;
  for (const foe of units) {
    if (!foe.alive || foe.side === unit.side) continue;
    const reach = foe.move + classOf(foe).rangeMax;
    if (manhattan(foe.x, foe.y, x, y) <= reach) danger += Math.max(2, foe.atk - unit.def);
  }
  return danger;
}

function coverValue(map, x, y) {
  const t = terrainAt(map, x, y);
  return (t?.def || 0) * 2 + (t?.avoid || 0) / 8 + (t?.hit || 0) / 10;
}

export function planEnemyAction(map, units, unit, rng) {
  const reach = reachableTiles(map, units, unit);
  const foes = units.filter((u) => u.alive && u.side !== unit.side);
  const allies = units.filter((u) => u.alive && u.side === unit.side);
  const cls = classOf(unit);
  let best = null;

  const consider = (score, plan) => {
    const jitter = rng.next() * 0.6;
    if (!best || score + jitter > best.score) best = { score: score + jitter, ...plan };
  };

  for (const tile of reach.values()) {
    const ground = coverValue(map, tile.x, tile.y);
    const exposed = exposure(units, unit, tile.x, tile.y);
    const self = { ...unit, x: tile.x, y: tile.y };

    // Healers mend the most wounded ally in reach before anything else.
    if (cls.healer) {
      for (const ally of allies) {
        if (ally === unit || ally.hp >= ally.maxHp) continue;
        const d = manhattan(tile.x, tile.y, ally.x, ally.y);
        if (d >= 1 && d <= 2) {
          const missing = ally.maxHp - ally.hp;
          consider(14 + missing * 1.4 + ground - exposed * 0.4,
            { dest: tile, action: { type: 'heal', target: ally } });
        }
      }
    }

    // Area abilities when heroes cluster.
    const ability = cls.ability;
    if (ability && ability.target === 'tile' && unit.cd <= 0) {
      for (const foe of foes) {
        if (manhattan(tile.x, tile.y, foe.x, foe.y) > ability.range) continue;
        const blast = areaTiles(map, foe.x, foe.y, ability.radius, false);
        const caught = foes.filter((f) => blast.some((t) => t.x === f.x && t.y === f.y));
        if (caught.length >= 2 || (cls.boss && caught.length >= 1)) {
          consider(caught.length * 11 + ground - exposed * 0.4,
            { dest: tile, action: { type: 'ability', tile: { x: foe.x, y: foe.y } } });
        }
      }
    }

    // Ordinary attacks, priced by expected damage and kill value.
    for (const foe of foes) {
      if (!inWeaponRange(map, self, foe, tile.x, tile.y)) continue;
      const preview = combatPreview(map, self, foe);
      let score = preview.expected * 2.2 + ground - exposed * 0.45;
      if (preview.lethal) score += 26;
      if (foe.hp <= preview.strike.dmgMax) score += 10;
      if (classOf(foe).healer) score += 9; // kill the mender first
      if (foe.classId === 'warden') score += 7; // the captain is the prize
      if (preview.counter) score -= (preview.counter.hit / 100) * preview.counter.dmgMax * 0.9;
      if (unit.hp <= 8 && preview.counter) score -= 8;
      consider(score, { dest: tile, action: { type: 'attack', target: foe } });
    }

    // Otherwise advance: close on the nearest foe, preferring cover and
    // tiles the heroes cannot all punish next turn.
    if (foes.length) {
      const nearest = Math.min(...foes.map((f) => manhattan(tile.x, tile.y, f.x, f.y)));
      const wounded = unit.hp < unit.maxHp * 0.35;
      const advance = wounded && !cls.boss ? nearest * 0.8 : -nearest * 2.4;
      consider(advance + ground * 1.6 - exposed * 0.55,
        { dest: tile, action: { type: 'wait' } });
    }
  }

  if (!best) {
    const stay = reach.get(key(unit.x, unit.y));
    return { dest: stay, action: { type: 'wait' } };
  }
  return best;
}

// Order foes so healers and the boss act with intent, not by spawn order.
export function enemyTurnOrder(units) {
  const rank = (u) => (classOf(u).boss ? 0 : classOf(u).healer ? 3 : classOf(u).rangeMax > 1 ? 2 : 1);
  return units
    .filter((u) => u.alive && u.side === 'enemy')
    .sort((a, b) => rank(a) - rank(b) || b.spd - a.spd);
}
