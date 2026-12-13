// Canvas rendering: hand-drawn terrain, distinct class silhouettes,
// overlays that tint the board without hiding it, and combat effects.
import { classOf } from './units.js';
import { key } from './pathfinding.js';

export const TILE = 54;
export const BOARD_W = 14 * TILE;
export const BOARD_H = 10 * TILE;

function tileHash(x, y) {
  let h = (x * 374761393 + y * 668265263) >>> 0;
  h = Math.imul(h ^ (h >> 13), 1274126177);
  return ((h ^ (h >> 16)) >>> 0) / 4294967296;
}

const GROUND = {
  '.': ['#8aa653', '#7d9a4b'], R: ['#c2a878', '#b59a68'], F: ['#5d8148', '#52743f'],
  H: ['#a8a06b', '#9a925e'], W: ['#3d7ea6', '#35708f'], B: ['#9c8d7a', '#8d7e6a'],
  '#': ['#7d7668', '#6f695c'], S: ['#c9b458', '#bba64c'], L: ['#4a3230', '#3e2a28'],
  G: ['#a89a7d', '#9a8c6f'],
};

function drawGround(ctx, map, time) {
  for (let y = 0; y < map.rows.length; y++) {
    for (let x = 0; x < map.rows[0].length; x++) {
      const ch = map.rows[y][x];
      const px = x * TILE, py = y * TILE;
      const [a, b] = GROUND[ch] || GROUND['.'];
      ctx.fillStyle = (x + y) % 2 ? a : b;
      ctx.fillRect(px, py, TILE, TILE);
      const r = tileHash(x, y);
      // speckle so flat colour reads as ground, not graph paper
      ctx.fillStyle = 'rgba(0,0,0,0.08)';
      ctx.fillRect(px + 6 + r * 38, py + 8 + ((r * 7) % 1) * 36, 3, 3);
      ctx.fillRect(px + 10 + ((r * 13) % 1) * 34, py + 30 + ((r * 3) % 1) * 16, 2, 2);
      if (ch === 'F') drawPine(ctx, px, py, r);
      else if (ch === 'H') drawHill(ctx, px, py);
      else if (ch === 'W') drawWater(ctx, px, py, time, r);
      else if (ch === 'B') drawBridge(ctx, px, py);
      else if (ch === '#') drawRuin(ctx, px, py, r);
      else if (ch === 'S') drawShrine(ctx, px, py, time);
      else if (ch === 'L') drawAshPit(ctx, px, py, time, r);
      else if (ch === 'R' || ch === 'G') drawRoadMarks(ctx, px, py, r);
    }
  }
  ctx.strokeStyle = 'rgba(30,40,20,0.25)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 0; x <= 14; x++) { ctx.moveTo(x * TILE + 0.5, 0); ctx.lineTo(x * TILE + 0.5, BOARD_H); }
  for (let y = 0; y <= 10; y++) { ctx.moveTo(0, y * TILE + 0.5); ctx.lineTo(BOARD_W, y * TILE + 0.5); }
  ctx.stroke();
}

function drawPine(ctx, px, py, r) {
  const trees = [[16, 34, 15], [36, 38, 18], [27, 24, 12]];
  for (const [ox, oy, s] of trees) {
    const cx = px + ox + (r - 0.5) * 4, base = py + oy + 12;
    ctx.fillStyle = '#5a4028';
    ctx.fillRect(cx - 2, base - 6, 4, 7);
    ctx.fillStyle = '#2e5d33';
    ctx.beginPath();
    ctx.moveTo(cx, base - s - 14);
    ctx.lineTo(cx - s * 0.62, base - 4);
    ctx.lineTo(cx + s * 0.62, base - 4);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#3a7040';
    ctx.beginPath();
    ctx.moveTo(cx, base - s - 14);
    ctx.lineTo(cx - s * 0.4, base - 10);
    ctx.lineTo(cx + s * 0.4, base - 10);
    ctx.closePath(); ctx.fill();
  }
}

function drawHill(ctx, px, py) {
  ctx.strokeStyle = 'rgba(90,80,40,0.55)';
  ctx.lineWidth = 2;
  for (const [ox, oy, w] of [[10, 38, 34], [16, 28, 22]]) {
    ctx.beginPath();
    ctx.moveTo(px + ox, py + oy);
    ctx.lineTo(px + ox + w / 2, py + oy - 11);
    ctx.lineTo(px + ox + w, py + oy);
    ctx.stroke();
  }
  ctx.fillStyle = '#6d6338';
  ctx.beginPath();
  ctx.moveTo(px + 24, py + 14); ctx.lineTo(px + 30, py + 22); ctx.lineTo(px + 18, py + 22);
  ctx.closePath(); ctx.fill();
}

function drawWater(ctx, px, py, time, r) {
  ctx.strokeStyle = 'rgba(200,235,255,0.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 2; i++) {
    const wy = py + 16 + i * 20 + Math.sin(time / 700 + r * 9 + i) * 2;
    ctx.beginPath();
    ctx.moveTo(px + 7, wy);
    ctx.quadraticCurveTo(px + 20, wy - 5, px + 33, wy);
    ctx.quadraticCurveTo(px + 42, wy + 4, px + 48, wy);
    ctx.stroke();
  }
}

function drawBridge(ctx, px, py) {
  ctx.fillStyle = '#8d7e6a';
  ctx.fillRect(px, py + 6, TILE, TILE - 12);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  for (let i = 1; i < 4; i++) ctx.fillRect(px + i * 13, py + 6, 2, TILE - 12);
  ctx.fillStyle = '#6f6152';
  ctx.fillRect(px, py + 2, TILE, 5);
  ctx.fillRect(px, py + TILE - 7, TILE, 5);
}

function drawRuin(ctx, px, py, r) {
  ctx.fillStyle = '#8a8272';
  ctx.fillRect(px + 5, py + 12, 44, 36);
  ctx.fillStyle = '#79715f';
  ctx.fillRect(px + 5, py + 12, 44, 8);
  ctx.strokeStyle = 'rgba(0,0,0,0.3)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(px + 5, py + 30); ctx.lineTo(px + 49, py + 30);
  ctx.moveTo(px + 20 + r * 8, py + 12); ctx.lineTo(px + 20 + r * 8, py + 30);
  ctx.moveTo(px + 34, py + 30); ctx.lineTo(px + 34, py + 48);
  ctx.stroke();
  ctx.fillStyle = 'rgba(90,120,60,0.8)';
  ctx.beginPath(); ctx.arc(px + 12 + r * 26, py + 14, 5, 0, 7); ctx.fill();
}

function drawShrine(ctx, px, py, time) {
  const glow = 0.55 + Math.sin(time / 420) * 0.2;
  ctx.fillStyle = `rgba(255,214,90,${glow * 0.5})`;
  ctx.beginPath(); ctx.arc(px + 27, py + 27, 24, 0, 7); ctx.fill();
  ctx.fillStyle = '#7a6a3a';
  ctx.fillRect(px + 22, py + 30, 10, 16);
  ctx.fillStyle = '#ffd65a';
  ctx.beginPath(); ctx.arc(px + 27, py + 22, 9, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath(); ctx.arc(px + 27, py + 22, 4.5, 0, 7); ctx.fill();
  ctx.strokeStyle = '#7a6a3a'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(px + 27, py + 22, 12, 0, 7); ctx.stroke();
}

function drawAshPit(ctx, px, py, time, r) {
  ctx.fillStyle = '#33201e';
  ctx.beginPath(); ctx.ellipse(px + 27, py + 28, 22, 16, 0, 0, 7); ctx.fill();
  const pulse = 0.5 + Math.sin(time / 500 + r * 8) * 0.3;
  ctx.strokeStyle = `rgba(240,110,50,${pulse})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(px + 12, py + 34); ctx.lineTo(px + 24, py + 26); ctx.lineTo(px + 34, py + 34); ctx.lineTo(px + 44, py + 27);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,160,70,0.9)';
  ctx.beginPath(); ctx.arc(px + 20 + r * 16, py + 24 + r * 8, 2.4, 0, 7); ctx.fill();
}

function drawRoadMarks(ctx, px, py, r) {
  ctx.fillStyle = 'rgba(90,70,40,0.35)';
  ctx.beginPath(); ctx.arc(px + 12 + r * 28, py + 14 + r * 22, 3, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(px + 34 - r * 18, py + 40 - r * 12, 2.4, 0, 7); ctx.fill();
}

function tintTile(ctx, x, y, fill, stroke) {
  ctx.fillStyle = fill;
  ctx.fillRect(x * TILE + 1, y * TILE + 1, TILE - 2, TILE - 2);
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.strokeRect(x * TILE + 2, y * TILE + 2, TILE - 4, TILE - 4);
  }
}

function drawOverlays(ctx, G, time) {
  if (G.showThreat && G.threatSet) {
    for (const k of G.threatSet) {
      const [x, y] = k.split(',').map(Number);
      tintTile(ctx, x, y, 'rgba(220,60,50,0.24)');
    }
  }
  if (G.moveTiles) {
    for (const t of G.moveTiles.values()) {
      if (G.selected && t.x === G.selected.x && t.y === G.selected.y) continue;
      tintTile(ctx, t.x, t.y, 'rgba(70,150,255,0.30)', 'rgba(140,200,255,0.55)');
    }
  }
  if (G.attackTiles) {
    for (const t of G.attackTiles) {
      tintTile(ctx, t.x, t.y, 'rgba(255,80,60,0.20)', 'rgba(255,120,90,0.8)');
    }
  }
  if (G.abilityTiles) {
    for (const t of G.abilityTiles) {
      tintTile(ctx, t.x, t.y, 'rgba(190,110,255,0.28)', 'rgba(220,170,255,0.85)');
    }
  }
  if (G.pathPreview && G.pathPreview.length > 1) {
    ctx.fillStyle = '#fff7d6';
    for (const step of G.pathPreview) {
      ctx.beginPath();
      ctx.arc(step.x * TILE + 27, step.y * TILE + 27, 5, 0, 7);
      ctx.fill();
      ctx.strokeStyle = 'rgba(120,90,20,0.8)'; ctx.lineWidth = 1.5; ctx.stroke();
    }
  }
  if (G.selected && G.selected.alive) {
    const s = G.selected;
    const pulse = 2 + Math.sin(time / 260) * 1.2;
    ctx.strokeStyle = '#ffd65a';
    ctx.lineWidth = 3;
    ctx.strokeRect(s.x * TILE + pulse, s.y * TILE + pulse, TILE - pulse * 2, TILE - pulse * 2);
  }
  if (G.previewTarget && G.previewTarget.alive) {
    const t = G.previewTarget;
    ctx.strokeStyle = '#ff5040'; ctx.lineWidth = 3;
    const cx = t.x * TILE + 27, cy = t.y * TILE + 27;
    ctx.beginPath(); ctx.arc(cx, cy, 21, 0, 7); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 26, cy); ctx.lineTo(cx - 14, cy);
    ctx.moveTo(cx + 14, cy); ctx.lineTo(cx + 26, cy);
    ctx.moveTo(cx, cy - 26); ctx.lineTo(cx, cy - 14);
    ctx.moveTo(cx, cy + 14); ctx.lineTo(cx, cy + 26);
    ctx.stroke();
  }
  if (G.cursor) {
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineWidth = 2.5;
    const px = G.cursor.x * TILE, py = G.cursor.y * TILE, m = 9;
    ctx.beginPath();
    for (const [cx, cy, dx, dy] of [[px, py, 1, 1], [px + TILE, py, -1, 1], [px, py + TILE, 1, -1], [px + TILE, py + TILE, -1, -1]]) {
      ctx.moveTo(cx + dx * 3, cy + dy * m);
      ctx.lineTo(cx + dx * 3, cy + dy * 3);
      ctx.lineTo(cx + dx * m, cy + dy * 3);
    }
    ctx.stroke();
  }
}

// One figure per class, drawn from shapes so silhouettes read at a glance:
// shield, bow, pointed hat, horse, halo — horns, sac, mask, bulk, censer.
export function drawUnitFigure(ctx, unit, cx, cy, scale = 1, time = 0) {
  const c = classOf(unit);
  const s = scale * (unit.classId === 'brute' || unit.classId === 'warlord' ? 1.18 : 1);
  const bob = Math.sin(time / 480 + unit.id * 1.7) * 1.1 * s;
  ctx.save();
  ctx.translate(cx, cy + bob);
  ctx.scale(s, s);
  // ground shadow + side ring
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath(); ctx.ellipse(0, 19, 16, 5.5, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = unit.side === 'player' ? '#ffd65a' : '#ff6a55';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.ellipse(0, 19, 16.5, 6, 0, 0, 7); ctx.stroke();

  const cloak = c.cloak, main = c.color;
  const body = () => {
    ctx.fillStyle = cloak;
    ctx.beginPath();
    ctx.moveTo(-10, 18); ctx.lineTo(-7, -4); ctx.quadraticCurveTo(0, -9, 7, -4);
    ctx.lineTo(10, 18); ctx.closePath(); ctx.fill();
    ctx.fillStyle = main;
    ctx.fillRect(-7, -2, 14, 5);
  };
  const head = (skin = '#e8c39a') => {
    ctx.fillStyle = skin;
    ctx.beginPath(); ctx.arc(0, -11, 6.4, 0, 7); ctx.fill();
  };

  if (unit.classId === 'lancer') {
    // horse first, rider above
    ctx.fillStyle = '#8a6a4a';
    ctx.beginPath(); ctx.ellipse(-1, 10, 17, 8, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(15, 2, 7, 5, -0.6, 0, 7); ctx.fill();
    ctx.fillRect(-14, 14, 4, 9); ctx.fillRect(9, 14, 4, 9);
    ctx.strokeStyle = '#5d4630'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-17, 6); ctx.quadraticCurveTo(-22, 14, -19, 21); ctx.stroke();
    ctx.fillStyle = cloak;
    ctx.fillRect(-6, -12, 11, 15);
    head();
    ctx.fillStyle = main;
    ctx.beginPath(); ctx.arc(0, -13, 6.8, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = '#d8d8e0'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(4, -4); ctx.lineTo(24, -14); ctx.stroke();
    ctx.fillStyle = main;
    ctx.beginPath(); ctx.moveTo(10, -8); ctx.lineTo(18, -11); ctx.lineTo(11, -3); ctx.closePath(); ctx.fill();
  } else if (unit.classId === 'warden') {
    body(); head();
    ctx.fillStyle = '#c8ccd4';
    ctx.beginPath(); ctx.arc(0, -12, 7, Math.PI, 0); ctx.fill();
    ctx.fillStyle = main;
    ctx.beginPath(); ctx.moveTo(0, -19); ctx.quadraticCurveTo(7, -16, 5, -11); ctx.lineTo(0, -13); ctx.closePath(); ctx.fill();
    // tower shield
    ctx.fillStyle = '#b8862e';
    ctx.beginPath();
    ctx.moveTo(-16, -6); ctx.lineTo(-4, -6); ctx.lineTo(-4, 8);
    ctx.quadraticCurveTo(-10, 16, -16, 8); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#7a5a1c'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = '#ffd65a';
    ctx.beginPath(); ctx.arc(-10, 2, 3.4, 0, 7); ctx.fill();
    ctx.strokeStyle = '#e8ecf2'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(9, 2); ctx.lineTo(18, -13); ctx.stroke();
  } else if (unit.classId === 'longbow') {
    body(); head();
    ctx.fillStyle = cloak;
    ctx.beginPath(); ctx.moveTo(-7, -8); ctx.quadraticCurveTo(0, -21, 7, -8);
    ctx.quadraticCurveTo(0, -13, -7, -8); ctx.fill();
    ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(11, -2, 14, -1.25, 1.25); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(11 + Math.cos(-1.25) * 14, -2 + Math.sin(-1.25) * 14);
    ctx.lineTo(11 + Math.cos(1.25) * 14, -2 + Math.sin(1.25) * 14);
    ctx.stroke();
    ctx.strokeStyle = '#e8dcc0'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(2, -2); ctx.lineTo(20, -2); ctx.stroke();
  } else if (unit.classId === 'embermage' || unit.classId === 'hexer') {
    body(); head(unit.classId === 'hexer' ? '#cbb8d8' : '#e8c39a');
    ctx.fillStyle = cloak;
    ctx.beginPath();
    ctx.moveTo(-9, -14); ctx.lineTo(3, -30); ctx.lineTo(8, -14); ctx.closePath(); ctx.fill();
    ctx.fillRect(-11, -15, 22, 3.4);
    ctx.strokeStyle = '#6a4a2c'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(12, 16); ctx.lineTo(15, -14); ctx.stroke();
    const flicker = 4.6 + Math.sin(time / 130 + unit.id) * 1.1;
    ctx.fillStyle = unit.classId === 'hexer' ? '#c79aff' : '#ffb04a';
    ctx.beginPath(); ctx.arc(15, -17, flicker, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath(); ctx.arc(15, -17, flicker * 0.45, 0, 7); ctx.fill();
  } else if (unit.classId === 'dawnmender' || unit.classId === 'acolyte') {
    body(); head();
    ctx.strokeStyle = main; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(0, -20, 7.5, 2.8, 0, 0, 7); ctx.stroke();
    ctx.strokeStyle = '#8a6d2f'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(12, 17); ctx.lineTo(12, -13); ctx.stroke();
    ctx.strokeStyle = main; ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(12, -19); ctx.lineTo(12, -8);
    ctx.moveTo(6.5, -13.5); ctx.lineTo(17.5, -13.5);
    ctx.stroke();
  } else if (unit.classId === 'husk') {
    ctx.fillStyle = cloak;
    ctx.beginPath();
    ctx.moveTo(-10, 18); ctx.quadraticCurveTo(-12, -2, -2, -7);
    ctx.quadraticCurveTo(9, -6, 10, 18); ctx.closePath(); ctx.fill();
    head('#c9c2b2');
    ctx.strokeStyle = '#e8e0cc'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(-5, -15); ctx.quadraticCurveTo(-11, -20, -12, -25); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(5, -15); ctx.quadraticCurveTo(11, -20, 12, -25); ctx.stroke();
    ctx.fillStyle = '#3a342c';
    ctx.beginPath(); ctx.arc(-2.4, -11, 1.5, 0, 7); ctx.arc(2.8, -11, 1.5, 0, 7); ctx.fill();
    ctx.fillStyle = '#9a9284';
    ctx.beginPath(); ctx.moveTo(9, -2); ctx.lineTo(20, -8); ctx.lineTo(19, 4); ctx.lineTo(10, 5); ctx.closePath(); ctx.fill();
  } else if (unit.classId === 'spitter') {
    body(); head('#d8b48a');
    ctx.fillStyle = '#e07a35';
    ctx.beginPath(); ctx.ellipse(-11, -4, 8, 10, 0.3, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffb04a';
    ctx.beginPath(); ctx.arc(-13, -9, 3.4, 0, 7); ctx.arc(-8, 1, 2.6, 0, 7); ctx.fill();
    ctx.strokeStyle = '#5d3418'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(5, -9); ctx.lineTo(14, -6); ctx.stroke();
    ctx.fillStyle = '#ffb04a';
    ctx.beginPath(); ctx.arc(16, -6, 2.8, 0, 7); ctx.fill();
  } else if (unit.classId === 'brute') {
    ctx.fillStyle = cloak;
    ctx.beginPath();
    ctx.moveTo(-15, 19); ctx.lineTo(-14, -8); ctx.quadraticCurveTo(0, -15, 14, -8);
    ctx.lineTo(15, 19); ctx.closePath(); ctx.fill();
    ctx.fillStyle = main;
    ctx.fillRect(-14, 2, 28, 6);
    head('#d8a888');
    ctx.strokeStyle = '#e8e0cc'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(-6, -15); ctx.quadraticCurveTo(-15, -18, -17, -26); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(6, -15); ctx.quadraticCurveTo(15, -18, 17, -26); ctx.stroke();
    ctx.fillStyle = '#c98a68';
    ctx.beginPath(); ctx.arc(-17, 8, 6.5, 0, 7); ctx.arc(17, 8, 6.5, 0, 7); ctx.fill();
  } else if (unit.classId === 'warlord') {
    ctx.fillStyle = '#1d0a0e';
    ctx.beginPath();
    ctx.moveTo(-14, 20); ctx.lineTo(-10, -10); ctx.lineTo(10, -10); ctx.lineTo(14, 20);
    ctx.quadraticCurveTo(0, 14, -14, 20); ctx.fill();
    body(); head('#d8c8b8');
    ctx.fillStyle = '#2b0f14';
    ctx.beginPath(); ctx.arc(0, -12, 7.2, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = '#e84a4a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-6, -16); ctx.quadraticCurveTo(-14, -20, -15, -29); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(6, -16); ctx.quadraticCurveTo(14, -20, 15, -29); ctx.stroke();
    ctx.strokeStyle = '#ffb04a'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(10, 4); ctx.lineTo(20, -16); ctx.stroke();
    ctx.fillStyle = '#ff7a3c';
    ctx.beginPath(); ctx.arc(0, 0, 4, 0, 7); ctx.fill();
  } else {
    body(); head();
  }

  if (unit.acted && unit.side === 'player') {
    ctx.fillStyle = 'rgba(70,70,80,0.45)';
    ctx.beginPath(); ctx.ellipse(0, 2, 17, 21, 0, 0, 7); ctx.fill();
  }
  if (unit.flash > 0) {
    ctx.fillStyle = `rgba(255,240,220,${Math.min(0.85, unit.flash)})`;
    ctx.beginPath(); ctx.ellipse(0, 0, 18, 23, 0, 0, 7); ctx.fill();
  }
  ctx.restore();
}

function drawUnitBadges(ctx, unit) {
  const cx = unit.px * TILE + 27, cy = unit.py * TILE + 27;
  // HP bar
  const w = 38, frac = Math.max(0, unit.hp / unit.maxHp);
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(cx - w / 2 - 1, cy + 20, w + 2, 7);
  ctx.fillStyle = frac > 0.5 ? '#6fce5a' : frac > 0.25 ? '#f2c14e' : '#e84a4a';
  ctx.fillRect(cx - w / 2, cy + 21, w * frac, 5);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 9px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(unit.hp), cx, cy + 27.5);
  // class glyph chip
  const c = classOf(unit);
  ctx.fillStyle = unit.side === 'player' ? '#274b73' : '#5d2018';
  ctx.beginPath(); ctx.arc(cx - 19, cy - 19, 9, 0, 7); ctx.fill();
  ctx.strokeStyle = c.color; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillText(c.glyph, cx - 19, cy - 15.5);
  // status pips
  let pipX = cx + 12;
  ctx.font = '11px system-ui, sans-serif';
  if (unit.burn > 0) { ctx.fillText('🔥', pipX, cy - 14); pipX += 13; }
  if (unit.guard > 0) { ctx.fillText('🛡', pipX, cy - 14); }
  if (classOf(unit).boss) {
    ctx.fillStyle = '#ffd65a';
    ctx.font = 'bold 10px system-ui, sans-serif';
    ctx.fillText('★ BOSS', cx, cy - 30);
  }
}

function drawEffects(ctx, G) {
  for (const e of G.effects) {
    const t = e.t / e.life;
    if (e.kind === 'projectile') {
      const x = (e.x + (e.tx - e.x) * t) * TILE + 27;
      const y = (e.y + (e.ty - e.y) * t) * TILE + 22 - Math.sin(t * Math.PI) * 26;
      ctx.fillStyle = e.color;
      ctx.beginPath(); ctx.arc(x, y, 4.5, 0, 7); ctx.fill();
      ctx.strokeStyle = e.color; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x - (e.tx - e.x) * 3, y + 6); ctx.lineTo(x, y); ctx.stroke();
    } else if (e.kind === 'ring') {
      ctx.strokeStyle = e.color;
      ctx.globalAlpha = 1 - t;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(e.x * TILE + 27, e.y * TILE + 27, 8 + t * 30, 0, 7); ctx.stroke();
      ctx.globalAlpha = 1;
    } else if (e.kind === 'text') {
      const y = e.y * TILE + 8 - t * 30;
      ctx.globalAlpha = t < 0.75 ? 1 : 1 - (t - 0.75) * 4;
      ctx.font = `bold ${e.big ? 21 : 16}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(0,0,0,0.75)'; ctx.lineWidth = 4;
      ctx.strokeText(e.text, e.x * TILE + 27, y);
      ctx.fillStyle = e.color;
      ctx.fillText(e.text, e.x * TILE + 27, y);
      ctx.globalAlpha = 1;
    } else if (e.kind === 'slash') {
      ctx.strokeStyle = e.color;
      ctx.globalAlpha = 1 - t;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(e.x * TILE + 27, e.y * TILE + 25, 19, -2.2 + t * 2.4, -1.2 + t * 2.4);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }
}

export function drawBoard(ctx, G, time) {
  ctx.clearRect(0, 0, BOARD_W, BOARD_H);
  drawGround(ctx, G.map, time);
  drawOverlays(ctx, G, time);
  const sorted = [...G.units].filter((u) => u.alive || u.deathFade > 0)
    .sort((a, b) => a.py - b.py);
  for (const unit of sorted) {
    const cx = unit.px * TILE + 27 + (unit.lungeDx || 0);
    const cy = unit.py * TILE + 27 + (unit.lungeDy || 0);
    if (!unit.alive) ctx.globalAlpha = Math.max(0, unit.deathFade);
    drawUnitFigure(ctx, unit, cx, cy, 1, time);
    ctx.globalAlpha = 1;
    if (unit.alive) drawUnitBadges(ctx, unit);
  }
  drawEffects(ctx, G);
  // vignette frame
  ctx.strokeStyle = 'rgba(20,26,16,0.9)';
  ctx.lineWidth = 3;
  ctx.strokeRect(1.5, 1.5, BOARD_W - 3, BOARD_H - 3);
}

export { key };
