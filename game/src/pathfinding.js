// Movement and sight: Dijkstra over terrain costs, attack-range rings,
// and line-of-sight that forests and ruined walls can block.
import { terrainAt, mapWidth, mapHeight } from './maps.js';

export const key = (x, y) => x + ',' + y;
export const manhattan = (ax, ay, bx, by) => Math.abs(ax - bx) + Math.abs(ay - by);

export function unitAt(units, x, y) {
  return units.find((u) => u.alive && u.x === x && u.y === y) || null;
}

// Every tile a unit can end its move on, with the cheapest path to each.
// Allies may be passed through; foes block; nobody may stop on a body.
export function reachableTiles(map, units, unit) {
  const w = mapWidth(map), h = mapHeight(map);
  const dist = new Map([[key(unit.x, unit.y), 0]]);
  const prev = new Map();
  const queue = [[0, unit.x, unit.y]];
  while (queue.length) {
    queue.sort((a, b) => a[0] - b[0]);
    const [d, x, y] = queue.shift();
    if (d > dist.get(key(x, y))) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const t = terrainAt(map, nx, ny);
      if (!t || !Number.isFinite(t.cost)) continue;
      const occupant = unitAt(units, nx, ny);
      if (occupant && occupant.side !== unit.side) continue;
      const nd = d + t.cost;
      if (nd > unit.move) continue;
      if (nd < (dist.get(key(nx, ny)) ?? Infinity)) {
        dist.set(key(nx, ny), nd);
        prev.set(key(nx, ny), key(x, y));
        queue.push([nd, nx, ny]);
      }
    }
  }
  const result = new Map();
  for (const [k, cost] of dist) {
    const [x, y] = k.split(',').map(Number);
    const occupant = unitAt(units, x, y);
    if (occupant && occupant !== unit) continue;
    const path = [];
    let cur = k;
    while (cur) {
      const [px, py] = cur.split(',').map(Number);
      path.unshift({ x: px, y: py });
      cur = prev.get(cur);
    }
    result.set(k, { x, y, cost, path });
  }
  return result;
}

// Tiles a weapon can strike from (x, y): a Manhattan ring, widened by hills.
export function rangeTiles(map, unit, x, y, rangeMin, rangeMax) {
  const hillBonus = terrainAt(map, x, y)?.range || 0;
  const max = rangeMax + (rangeMax > 1 ? hillBonus : 0);
  const tiles = [];
  for (let ty = y - max; ty <= y + max; ty++) {
    for (let tx = x - max; tx <= x + max; tx++) {
      const d = manhattan(x, y, tx, ty);
      if (d < rangeMin || d > max) continue;
      if (tx < 0 || ty < 0 || tx >= mapWidth(map) || ty >= mapHeight(map)) continue;
      tiles.push({ x: tx, y: ty });
    }
  }
  return tiles;
}

export function effectiveRangeMax(map, unit, x, y) {
  const hillBonus = terrainAt(map, x, y)?.range || 0;
  const c = unit.rangeMax ?? 1;
  return c + (c > 1 ? hillBonus : 0);
}

// Bresenham sight line; the endpoints never block, the middle can.
export function hasLineOfSight(map, ax, ay, bx, by) {
  if (manhattan(ax, ay, bx, by) <= 1) return true;
  let x = ax, y = ay;
  const dx = Math.abs(bx - ax), dy = Math.abs(by - ay);
  const sx = ax < bx ? 1 : -1, sy = ay < by ? 1 : -1;
  let err = dx - dy;
  for (let guard = 0; guard < 64; guard++) {
    if (x === bx && y === by) return true;
    const e2 = 2 * err;
    if (e2 > -dy) { err -= dy; x += sx; }
    if (e2 < dx) { err += dx; y += sy; }
    if (x === bx && y === by) return true;
    const t = terrainAt(map, x, y);
    if (t && t.sight) return false;
  }
  return true;
}

// The full danger zone of a side: every tile its living units could strike
// next turn after moving. Shown with the Threat toggle so plans are honest.
export function threatTiles(map, units, side, classOf) {
  const danger = new Set();
  for (const u of units) {
    if (!u.alive || u.side !== side) continue;
    const c = classOf(u);
    const reach = reachableTiles(map, units, u);
    for (const tile of reach.values()) {
      for (const t of rangeTiles(map, u, tile.x, tile.y, c.rangeMin, c.rangeMax)) {
        if (hasLineOfSight(map, tile.x, tile.y, t.x, t.y)) danger.add(key(t.x, t.y));
      }
    }
  }
  return danger;
}
