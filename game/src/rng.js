// Seeded random numbers: every battle replays identically from its seed,
// so a missed shot can always be traced back to the roll that caused it.

export function hashSeed(text) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export class Rng {
  constructor(seed) {
    this.state = (typeof seed === 'string' ? hashSeed(seed) : seed >>> 0) || 1;
    this.rolls = 0;
  }

  next() {
    // mulberry32: small, fast, good enough for hit rolls and damage spread.
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    this.rolls++;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  int(min, max) {
    return min + Math.floor(this.next() * (max - min + 1));
  }

  chance(percent) {
    return this.next() * 100 < percent;
  }

  pick(list) {
    return list[Math.floor(this.next() * list.length)];
  }
}

export function seedFromUrl() {
  const params = new URLSearchParams(location.search);
  const raw = params.get('seed');
  if (raw === null) return Math.floor(Math.random() * 900000) + 1000;
  const n = Number(raw);
  return Number.isFinite(n) ? Math.floor(Math.abs(n)) : hashSeed(raw);
}

export function shotFromUrl() {
  return new URLSearchParams(location.search).get('shot');
}
