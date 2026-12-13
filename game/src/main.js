// Emberfall Tactics — game state, turn flow, and the glue between the
// board, the HUD, combat, the enemy general and the player's commands.
import { Rng, seedFromUrl, shotFromUrl } from './rng.js';
import { MAPS, terrainAt, findShrine } from './maps.js';
import { CLASSES, makeUnit, classOf, gainXp, UPGRADES, applyUpgrade } from './units.js';
import { reachableTiles, rangeTiles, unitAt, manhattan, key, threatTiles, hasLineOfSight } from './pathfinding.js';
import { combatPreview, rollStrike, inWeaponRange, areaTiles, knockback, applyDamage, healAmount } from './combat.js';
import { planEnemyAction, enemyTurnOrder } from './ai.js';
import { drawBoard } from './render.js';
import * as hud from './hud.js';
import { bindInput } from './input.js';
import { sfx, setMuted, isMuted } from './audio.js';
import { setupShot } from './shots.js';

const HERO_NAMES = {
  warden: 'Maren Vale', longbow: 'Tamsin Reed', embermage: 'Pell Ashdown',
  lancer: 'Jory Fen', dawnmender: 'Sister Alba',
};
const HERO_ORDER = ['warden', 'longbow', 'embermage', 'lancer', 'dawnmender'];

const G = {
  seed: seedFromUrl(), rng: null, map: MAPS[0], chapter: 0,
  squad: [], units: [], turn: 1, phase: 'player', busy: false, overlay: 'title',
  selected: null, inspect: null, mode: 'idle', moveTiles: null,
  attackTiles: null, abilityTiles: null, pathPreview: null,
  cursor: { x: 1, y: 4 }, preview: null, previewTarget: null,
  showThreat: false, threatSet: null, effects: [], log: [],
  score: 0, kills: 0, totalTurns: 0, muted: false, defeatReason: '',
  undoState: null, chapterSnapshot: null, over: false,
};
G.rng = new Rng(G.seed);

const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function log(line) {
  G.log.push(line);
  if (G.log.length > 60) G.log.shift();
}

function floatText(unit, text, color, big) {
  G.effects.push({ kind: 'text', x: unit.x, y: unit.y, text, color, big: !!big, t: 0, life: 1100 });
}
function ringAt(x, y, color) {
  G.effects.push({ kind: 'ring', x, y, color, t: 0, life: 520 });
}
function slashAt(unit, color) {
  G.effects.push({ kind: 'slash', x: unit.x, y: unit.y, color, t: 0, life: 340 });
}

function refresh() {
  if (G.showThreat) G.threatSet = threatTiles(G.map, G.units, 'enemy', classOf);
  hud.renderTopBar(G);
  hud.renderTurnOrder(G, (id) => {
    const u = G.units.find((x) => x.id === id);
    if (u) { G.cursor = { x: u.x, y: u.y }; onTile(u.x, u.y); }
  });
  hud.renderUnitCard(G, actionButtons);
  hud.renderPreview(G, confirmPreview, cancelPreview);
  hud.renderLog(G);
}

// ---------- campaign and chapter setup ----------

function newSquad() {
  return HERO_ORDER.map((classId) => makeUnit(classId, 'player', 0, 0, HERO_NAMES[classId]));
}

function snapshotChapter() {
  G.chapterSnapshot = {
    squad: G.squad.map((u) => ({ ...u })),
    score: G.score, kills: G.kills, totalTurns: G.totalTurns,
  };
}

function startCampaign() {
  G.rng = new Rng(G.seed);
  G.squad = newSquad();
  G.score = 0; G.kills = 0; G.totalTurns = 0; G.over = false;
  G.log = [];
  beginChapter(0, { skipBriefing: true });
  showTitle();
}

function beginChapter(index, opts = {}) {
  G.chapter = index;
  G.map = MAPS[index];
  G.turn = 1;
  G.phase = 'player';
  G.over = false;
  G.preview = null; G.previewTarget = null;
  G.effects = [];
  G.showThreat = false; G.threatSet = null;
  const heroes = G.squad;
  heroes.forEach((u, i) => {
    const [x, y] = G.map.playerSpawns[i];
    u.x = x; u.y = y; u.px = x; u.py = y;
    u.acted = false; u.moved = false; u.burn = 0; u.guard = 0; u.cd = 0;
    u.chargeTiles = 0; u.flash = 0; u.deathFade = 0;
    if (!u.alive) { u.hp = 0; }
  });
  const foes = G.map.enemies.map(([classId, x, y]) => makeUnit(classId, 'enemy', x, y));
  G.units = [...heroes, ...foes];
  snapshotChapter();
  clearSelection();
  log(`⚑ ${G.map.title} — ${G.map.objective}.`);
  if (opts.skipBriefing) {
    G.overlay = null;
    hud.hideOverlay();
    selectNextHero();
    refresh();
  } else {
    G.overlay = 'briefing';
    hud.showOverlay(hud.briefingHtml(G.map, index + 1, MAPS.length));
    document.getElementById('ov-deploy').addEventListener('click', () => {
      G.overlay = null;
      hud.hideOverlay();
      sfx.turnPlayer();
      hud.showBanner('▶ PLAYER PHASE', '');
      selectNextHero();
      refresh();
    });
    refresh();
  }
}

function retryChapter() {
  const snap = G.chapterSnapshot;
  if (snap) {
    G.squad = snap.squad.map((u) => ({ ...u }));
    G.score = snap.score; G.kills = snap.kills; G.totalTurns = snap.totalTurns;
  }
  beginChapter(G.chapter, { skipBriefing: true });
  log('↻ The chapter begins again. The lanterns remember.');
  refresh();
}

function showTitle() {
  G.overlay = 'title';
  hud.showOverlay(hud.titleHtml(G.seed));
  document.getElementById('ov-start').addEventListener('click', () => {
    G.overlay = null;
    hud.hideOverlay();
    sfx.turnPlayer();
    hud.showBanner('▶ PLAYER PHASE', '');
    selectNextHero();
    refresh();
  });
  document.getElementById('ov-help').addEventListener('click', showHelp);
  refresh();
}

let helpReturn = null;
function showHelp() {
  helpReturn = G.overlay;
  G.overlay = 'help';
  hud.showOverlay(hud.helpHtml());
  document.getElementById('ov-close').addEventListener('click', () => {
    if (helpReturn === 'title') showTitle();
    else { G.overlay = helpReturn; hud.hideOverlay(); refresh(); }
  });
}

// ---------- selection and modes ----------

function clearSelection() {
  G.selected = null;
  G.mode = 'idle';
  G.moveTiles = null;
  G.attackTiles = null;
  G.abilityTiles = null;
  G.pathPreview = null;
  G.preview = null;
  G.previewTarget = null;
  G.undoState = null;
}

function select(unit) {
  G.selected = unit;
  G.inspect = unit;
  G.cursor = { x: unit.x, y: unit.y };
  G.preview = null;
  G.previewTarget = null;
  G.attackTiles = null;
  G.abilityTiles = null;
  G.pathPreview = null;
  if (unit.side === 'player' && !unit.acted && G.phase === 'player') {
    G.mode = unit.moved ? 'moved' : 'selected';
    G.moveTiles = unit.moved ? null : reachableTiles(G.map, G.units, unit);
  } else {
    G.mode = 'idle';
    G.moveTiles = null;
  }
  sfx.select();
  refresh();
}

function selectNextHero() {
  const next = G.squad.find((u) => u.alive && !u.acted);
  if (next) select(next);
  else { clearSelection(); refresh(); }
}

function cycleHero(dir) {
  if (G.busy || G.overlay || G.phase !== 'player') return;
  const heroes = G.squad.filter((u) => u.alive);
  if (!heroes.length) return;
  const i = heroes.indexOf(G.selected);
  select(heroes[(i + dir + heroes.length) % heroes.length]);
}

function enterAttackMode() {
  const u = G.selected;
  if (!u) return;
  const c = classOf(u);
  G.mode = 'attack';
  G.moveTiles = null;
  G.abilityTiles = null;
  G.attackTiles = rangeTiles(G.map, u, u.x, u.y, c.rangeMin, c.rangeMax)
    .filter((t) => hasLineOfSight(G.map, u.x, u.y, t.x, t.y));
  const targets = G.units.filter((f) => f.alive && f.side === 'enemy' && inWeaponRange(G.map, u, f));
  log(targets.length
    ? `⚔ ${u.name} can strike ${targets.map((t) => t.name).join(', ')}. Click one to preview.`
    : `⚔ No foe in ${u.name}’s range from here — move first, or guard.`);
  refresh();
}

function enterHealMode() {
  const u = G.selected;
  if (!u) return;
  G.mode = 'heal';
  G.moveTiles = null;
  G.abilityTiles = rangeTiles(G.map, u, u.x, u.y, 0, 2);
  log(`✚ Click a wounded ally within 2 tiles of ${u.name}.`);
  refresh();
}

function enterAbilityMode() {
  const u = G.selected;
  if (!u || !classOf(u).ability || u.cd > 0) return;
  const ability = classOf(u).ability;
  if (ability.target === 'self') {
    const allies = G.units.filter((a) => a.alive && a.side === 'player'
      && manhattan(u.x, u.y, a.x, a.y) <= ability.radius);
    G.preview = {
      kind: 'ability', ability, user: u, tile: { x: u.x, y: u.y },
      text: `${ability.desc}<br>Affects: <b>${allies.map((a) => a.name).join(', ')}</b>.`,
    };
    G.abilityTiles = areaTiles(G.map, u.x, u.y, ability.radius, false);
    refresh();
    return;
  }
  G.mode = 'ability';
  G.moveTiles = null;
  G.attackTiles = null;
  G.abilityTiles = rangeTiles(G.map, u, u.x, u.y, ability.target === 'enemy' ? 1 : 1, ability.range)
    .filter((t) => hasLineOfSight(G.map, u.x, u.y, t.x, t.y));
  log(`✦ ${ability.name}: ${ability.desc}`);
  refresh();
}

const actionButtons = {
  attack: enterAttackMode,
  heal: enterHealMode,
  ability: enterAbilityMode,
  guard: () => doGuard(),
  wait: () => finishUnit(G.selected, 'waits'),
  undo: () => undoMove(),
};

function doGuard() {
  const u = G.selected;
  if (!u || G.busy) return;
  u.guard = 1;
  sfx.guard();
  ringAt(u.x, u.y, '#ffd65a');
  floatText(u, 'GUARD +4 DEF', '#ffd65a');
  log(`🛡 ${u.name} guards (+4 DEF until next turn).`);
  finishUnit(u, null, true);
}

function undoMove() {
  const u = G.selected;
  if (!u || !G.undoState || G.busy) return;
  u.x = G.undoState.x; u.y = G.undoState.y;
  u.px = u.x; u.py = u.y;
  u.moved = false;
  u.chargeTiles = 0;
  G.undoState = null;
  log(`↩ ${u.name} steps back.`);
  select(u);
}

function finishUnit(unit, verb, silent) {
  if (!unit) return;
  unit.acted = true;
  if (verb && !silent) log(`✓ ${unit.name} ${verb}.`);
  clearSelection();
  if (checkBattleEnd()) { refresh(); return; }
  const remaining = G.squad.filter((u) => u.alive && !u.acted);
  if (remaining.length) select(remaining[0]);
  else {
    log('⚑ Every hero has acted. Press End Turn (E) when ready.');
    refresh();
  }
}

// ---------- player input on the board ----------

function onHover(x, y) {
  G.cursor = { x, y };
  const u = unitAt(G.units, x, y);
  if (u && u !== G.inspect) {
    G.inspect = u;
    hud.renderUnitCard(G, actionButtons);
  } else if (!u && G.inspect && G.inspect !== G.selected) {
    G.inspect = G.selected;
    hud.renderUnitCard(G, actionButtons);
  }
  if (G.moveTiles && G.mode === 'selected') {
    const tile = G.moveTiles.get(key(x, y));
    G.pathPreview = tile && tile.path.length > 1 ? tile.path : null;
  }
  if (G.mode === 'ability' && G.selected && classOf(G.selected).ability?.target === 'tile') {
    const ability = classOf(G.selected).ability;
    if (manhattan(G.selected.x, G.selected.y, x, y) <= ability.range) {
      G.abilityTiles = areaTiles(G.map, x, y, ability.radius, ability.id === 'arrowrain');
    }
  }
}

function onTile(x, y) {
  if (G.busy || G.overlay || G.over) return;
  G.cursor = { x, y };
  const clicked = unitAt(G.units, x, y);
  if (G.phase !== 'player') { if (clicked) { G.inspect = clicked; refresh(); } return; }
  const sel = G.selected;

  if (G.preview) {
    // Clicking the previewed target again confirms; elsewhere cancels.
    if (G.previewTarget && clicked === G.previewTarget) { confirmPreview(); return; }
    cancelPreview();
  }

  if (sel && !sel.acted && sel.side === 'player') {
    if ((G.mode === 'attack' || G.mode === 'selected' || G.mode === 'moved')
        && clicked && clicked.side === 'enemy' && inWeaponRange(G.map, sel, clicked)) {
      openAttackPreview(sel, clicked);
      return;
    }
    if (G.mode === 'heal' && clicked && clicked.side === 'player'
        && manhattan(sel.x, sel.y, x, y) <= 2) {
      G.preview = { kind: 'heal', user: sel, target: clicked, amount: healAmount(sel) };
      G.previewTarget = clicked;
      refresh();
      return;
    }
    if (G.mode === 'ability') {
      const ability = classOf(sel).ability;
      if (ability.target === 'enemy' && clicked && clicked.side === 'enemy'
          && manhattan(sel.x, sel.y, x, y) <= ability.range) {
        const data = combatPreview(G.map, sel, clicked);
        G.preview = {
          kind: 'ability', ability, user: sel, target: clicked, tile: { x, y },
          text: `${ability.desc}<br><b>${data.strike.hit}%</b> to hit for `
            + `<b>${data.strike.dmgMin}–${data.strike.dmgMax}</b> damage, then knockback.`,
        };
        G.previewTarget = clicked;
        refresh();
        return;
      }
      if (ability.target === 'tile' && manhattan(sel.x, sel.y, x, y) <= ability.range
          && hasLineOfSight(G.map, sel.x, sel.y, x, y)) {
        const area = areaTiles(G.map, x, y, ability.radius, ability.id === 'arrowrain');
        const caught = G.units.filter((f) => f.alive && f.side === 'enemy'
          && area.some((t) => t.x === f.x && t.y === f.y));
        G.abilityTiles = area;
        G.preview = {
          kind: 'ability', ability, user: sel, tile: { x, y },
          text: `${ability.desc}<br>Caught in it: <b>${caught.length ? caught.map((f) => f.name).join(', ') : 'nobody — pick a better tile'}</b>.`,
        };
        refresh();
        return;
      }
    }
    if (G.mode === 'selected' && G.moveTiles) {
      const tile = G.moveTiles.get(key(x, y));
      if (tile && (x !== sel.x || y !== sel.y)) { moveHero(sel, tile); return; }
      if (clicked === sel) { G.mode = 'moved'; G.moveTiles = null; refresh(); return; }
    }
  }

  if (clicked) {
    if (clicked.side === 'player' && !clicked.acted) select(clicked);
    else { G.inspect = clicked; if (clicked.side === 'enemy') G.selected = G.selected; refresh(); }
  }
}

function openAttackPreview(attacker, defender) {
  G.preview = { kind: 'attack', attacker, defender, data: combatPreview(G.map, attacker, defender) };
  G.previewTarget = defender;
  G.inspect = defender;
  sfx.select();
  refresh();
}

function cancelPreview() {
  G.preview = null;
  G.previewTarget = null;
  if (G.selected && G.mode === 'idle') select(G.selected);
  else refresh();
}

async function confirmPreview() {
  const p = G.preview;
  if (!p || G.busy) return;
  G.preview = null;
  G.previewTarget = null;
  G.busy = true;
  refresh();
  if (p.kind === 'attack') await executeAttack(p.attacker, p.defender);
  else if (p.kind === 'heal') await executeHeal(p.user, p.target);
  else if (p.kind === 'ability') await executeAbility(p.user, p.ability, p.tile, p.target);
  G.busy = false;
  const actor = p.attacker || p.user;
  if (!G.over && actor && actor.alive && actor.side === 'player') finishUnit(actor, null, true);
  else refresh();
}

// ---------- animation helpers ----------

async function animateMove(unit, path) {
  if (!path || path.length < 2) return;
  sfx.move();
  for (let i = 1; i < path.length; i++) {
    const from = path[i - 1], to = path[i];
    const steps = 7;
    for (let s = 1; s <= steps; s++) {
      unit.px = from.x + ((to.x - from.x) * s) / steps;
      unit.py = from.y + ((to.y - from.y) * s) / steps - Math.sin((s / steps) * Math.PI) * 0.08;
      await wait(16);
    }
  }
  unit.x = path[path.length - 1].x;
  unit.y = path[path.length - 1].y;
  unit.px = unit.x;
  unit.py = unit.y;
}

async function moveHero(unit, tile) {
  G.busy = true;
  G.undoState = { x: unit.x, y: unit.y };
  G.pathPreview = null;
  G.moveTiles = null;
  refresh();
  await animateMove(unit, tile.path);
  unit.moved = true;
  unit.chargeTiles = tile.path.length - 1;
  G.mode = 'moved';
  const ground = terrainAt(G.map, unit.x, unit.y);
  log(`➤ ${unit.name} moves to ${ground.name}${unit.classId === 'lancer' && unit.chargeTiles >= 4 ? ' — charge ready (+4 damage)!' : '.'}`);
  const shrine = findShrine(G.map);
  if (shrine && unit.x === shrine.x && unit.y === shrine.y) {
    log('🏮 On the shrine! End the turn here to seize it.');
    ringAt(unit.x, unit.y, '#ffd65a');
  }
  G.busy = false;
  refresh();
}

async function strikeAnimation(attacker, defender) {
  const kind = classOf(attacker).kind;
  if (kind === 'blade') {
    sfx.sword();
    attacker.lungeDx = Math.sign(defender.x - attacker.x) * 13;
    attacker.lungeDy = Math.sign(defender.y - attacker.y) * 13;
    slashAt(defender, '#ffffff');
    await wait(190);
    attacker.lungeDx = 0; attacker.lungeDy = 0;
  } else {
    if (kind === 'bow') sfx.bow(); else sfx.magic();
    G.effects.push({
      kind: 'projectile', x: attacker.x, y: attacker.y, tx: defender.x, ty: defender.y,
      color: classOf(attacker).color, t: 0, life: 300,
    });
    await wait(310);
  }
}

function awardXp(unit, amount) {
  const gained = gainXp(unit, amount);
  if (gained > 0) {
    sfx.levelup();
    floatText(unit, `LEVEL ${unit.level}!`, '#ffd65a', true);
    ringAt(unit.x, unit.y, '#ffd65a');
    log(`★ ${unit.name} reaches level ${unit.level}! (+3 max HP, stats up)`);
  }
}

function onUnitFallen(unit, killer) {
  unit.deathFade = 1;
  sfx.fall();
  floatText(unit, 'FALLEN', '#ff6a55', true);
  if (unit.side === 'enemy') {
    G.kills++;
    G.score += classOf(unit).boss ? 600 : 100;
    log(`☠ ${unit.name} is felled${killer ? ` by ${killer.name}` : ''}!`);
    if (killer) awardXp(killer, 30);
  } else {
    log(`† ${unit.name} has fallen. The Company will carry her lantern home.`);
  }
}

async function resolveStrike(attacker, defender, opts = {}) {
  await strikeAnimation(attacker, defender);
  const result = rollStrike(G.rng, G.map, attacker, defender, opts);
  if (!result.hit) {
    sfx.miss();
    floatText(defender, 'MISS', '#cfd8e8', true);
    log(`✗ ${attacker.name} attacks ${defender.name}: rolled ${result.roll} vs ${result.needed}% — miss, ${result.why}.`);
    await wait(340);
    return result;
  }
  sfx.hit();
  defender.flash = 0.9;
  floatText(defender, `${result.crit ? 'CRIT ' : ''}-${result.damage}`, result.crit ? '#ffd65a' : '#ff8a70', result.crit);
  log(`⚔ ${attacker.name} hits ${defender.name} for ${result.damage}${result.crit ? ' (critical!)' : ''} — ${defender.hp}/${defender.maxHp} HP left.`);
  if (attacker.side === 'player') { G.score += result.damage * 2; awardXp(attacker, 10); }
  await wait(380);
  if (result.killed) onUnitFallen(defender, attacker);
  refresh();
  return result;
}

async function executeAttack(attacker, defender) {
  const result = await resolveStrike(attacker, defender);
  if (checkBattleEnd()) return;
  if (defender.alive && inWeaponRange(G.map, defender, attacker)) {
    log(`↩ ${defender.name} counterattacks!`);
    await wait(220);
    await resolveStrike(defender, attacker);
    checkBattleEnd();
  } else if (result.hit && defender.alive) {
    log(`🛡 ${defender.name} cannot counter from that range.`);
  }
  refresh();
}

async function executeHeal(healer, target) {
  sfx.heal();
  ringAt(target.x, target.y, '#7fc46a');
  const amount = Math.min(healAmount(healer), target.maxHp - target.hp);
  target.hp += amount;
  target.burn = 0;
  floatText(target, `+${amount} HP`, '#7fc46a', true);
  log(`✚ ${healer.name} mends ${target.name} for ${amount} HP.`);
  if (healer.side === 'player') { G.score += amount; awardXp(healer, 12); }
  await wait(420);
  refresh();
}

async function executeAbility(user, ability, tile, target) {
  user.cd = ability.cd + (user.cdBonus ? -1 : 0);
  if (ability.id === 'bulwark') {
    sfx.guard();
    const allies = G.units.filter((a) => a.alive && a.side === user.side
      && manhattan(user.x, user.y, a.x, a.y) <= 1);
    for (const ally of allies) {
      ally.guard = 1;
      ringAt(ally.x, ally.y, '#ffd65a');
      floatText(ally, 'GUARD', '#ffd65a');
    }
    log(`🛡 ${user.name} raises the Bulwark over ${allies.map((a) => a.name).join(', ')}.`);
    await wait(450);
  } else if (ability.id === 'renew') {
    sfx.heal();
    const allies = G.units.filter((a) => a.alive && a.side === user.side
      && manhattan(user.x, user.y, a.x, a.y) <= 2);
    for (const ally of allies) {
      const amount = Math.min(9, ally.maxHp - ally.hp);
      ally.hp += amount;
      ally.burn = 0;
      ringAt(ally.x, ally.y, '#7fc46a');
      if (amount > 0) floatText(ally, `+${amount}`, '#7fc46a');
    }
    log(`✚ ${user.name}’s Renewal washes over the Company.`);
    awardXp(user, 12);
    await wait(480);
  } else if (ability.id === 'sweep' && target) {
    const result = await resolveStrike(user, target, { bonusDamage: 2 });
    if (result.hit && target.alive) {
      const pushed = knockback(G.map, G.units, user, target, 2);
      if (pushed.resisted) {
        log(`⛨ ${target.name} is too massive to move.`);
        floatText(target, 'IMMOVABLE', '#cfd8e8');
      } else {
        await animateMove(target, [{ x: target.x, y: target.y }, { x: pushed.x, y: pushed.y }]);
        log(`➤ ${target.name} is swept back${pushed.slam ? ` into the stone for ${pushed.slam} more damage` : ''}!`);
        if (pushed.slam) {
          floatText(target, `-${pushed.slam}`, '#ff8a70', true);
          if (applyDamage(target, pushed.slam)) onUnitFallen(target, user);
        }
      }
    }
    checkBattleEnd();
  } else if (ability.id === 'arrowrain' || ability.id === 'fireburst' || ability.id === 'hexburst') {
    const square = ability.id === 'arrowrain';
    const area = areaTiles(G.map, tile.x, tile.y, ability.radius, square);
    const damage = ability.id === 'arrowrain' ? 6 : 8;
    sfx.magic();
    for (const t of area) ringAt(t.x, t.y, ability.id === 'hexburst' ? '#c79aff' : '#ffb04a');
    await wait(300);
    const victims = G.units.filter((f) => f.alive && f.side !== user.side
      && area.some((t) => t.x === f.x && t.y === f.y));
    for (const victim of victims) {
      victim.flash = 0.9;
      floatText(victim, `-${damage}`, '#ffb04a', true);
      if (ability.id === 'fireburst') victim.burn = Math.max(victim.burn, 2);
      if (applyDamage(victim, damage)) onUnitFallen(victim, user);
      else log(`✦ ${ability.name} catches ${victim.name} for ${damage}${ability.id === 'fireburst' ? ' and sets them burning' : ''}.`);
    }
    if (!victims.length) log(`✦ ${ability.name} scorches empty ground.`);
    if (user.side === 'player' && victims.length) awardXp(user, 10 + victims.length * 4);
    await wait(420);
    checkBattleEnd();
  }
  refresh();
}

// ---------- turn flow and the enemy phase ----------

function tickBurning(side) {
  for (const u of G.units) {
    if (!u.alive || u.side !== side || u.burn <= 0) continue;
    u.burn--;
    floatText(u, '🔥 -3', '#ffb04a');
    log(`🔥 ${u.name} burns for 3.`);
    if (applyDamage(u, 3)) onUnitFallen(u, null);
  }
}

async function endTurn() {
  if (G.busy || G.overlay || G.phase !== 'player' || G.over) return;
  const shrine = findShrine(G.map);
  if (G.map.objectiveKind === 'seize' && shrine
      && G.squad.some((u) => u.alive && u.x === shrine.x && u.y === shrine.y)) {
    chapterWon('The Ninth Lantern flares back to life!');
    return;
  }
  G.busy = true;
  clearSelection();
  G.phase = 'enemy';
  G.totalTurns++;
  sfx.turnEnemy();
  hud.showBanner('☾ ENEMY PHASE', 'enemy');
  log('☾ The ash-born move…');
  refresh();
  await wait(750);
  tickBurning('enemy');
  if (checkBattleEnd()) { G.busy = false; refresh(); return; }

  for (const foe of enemyTurnOrder(G.units)) {
    if (G.over) break;
    if (!foe.alive) continue;
    G.inspect = foe;
    const plan = planEnemyAction(G.map, G.units, foe, G.rng);
    if (plan.dest && (plan.dest.x !== foe.x || plan.dest.y !== foe.y)) {
      await animateMove(foe, plan.dest.path);
      foe.chargeTiles = plan.dest.path.length - 1;
    }
    refresh();
    const act = plan.action;
    if (act.type === 'attack' && act.target.alive) {
      await executeAttack(foe, act.target);
    } else if (act.type === 'heal' && act.target.alive) {
      await executeHeal(foe, act.target);
    } else if (act.type === 'ability') {
      await executeAbility(foe, classOf(foe).ability, act.tile, null);
    } else {
      await wait(160);
    }
    if (checkBattleEnd()) break;
    await wait(200);
  }

  G.busy = false;
  if (!G.over) startPlayerTurn();
  refresh();
}

function startPlayerTurn() {
  G.phase = 'player';
  G.turn++;
  for (const u of G.squad) {
    u.acted = false;
    u.moved = false;
    u.guard = 0;
    u.chargeTiles = 0;
    if (u.cd > 0) u.cd--;
  }
  for (const foe of G.units) if (foe.side === 'enemy' && foe.cd > 0) foe.cd--;
  tickBurning('player');
  sfx.turnPlayer();
  hud.showBanner(`▶ PLAYER PHASE — Turn ${G.turn}`, '');
  log(`▶ Turn ${G.turn}. The Company acts.`);
  if (checkBattleEnd()) return;
  selectNextHero();
}

// ---------- winning, losing, and what comes between ----------

function checkBattleEnd() {
  if (G.over) return true;
  const warden = G.squad.find((u) => u.classId === 'warden');
  const heroesAlive = G.squad.some((u) => u.alive);
  const foesAlive = G.units.some((u) => u.alive && u.side === 'enemy');
  const boss = G.units.find((u) => classOf(u).boss);
  if (!warden.alive || !heroesAlive) {
    G.defeatReason = !warden.alive
      ? 'Captain Maren Vale has fallen, and without her the Lantern Company breaks.'
      : 'Every hero of the Company lies in the ash.';
    chapterLost();
    return true;
  }
  if (G.map.objectiveKind === 'boss' && boss && !boss.alive) {
    chapterWon('Malachar, the Ash Warlord, is defeated!');
    return true;
  }
  if (!foesAlive) {
    chapterWon(`${G.map.title} — the field is yours!`);
    return true;
  }
  return false;
}

function chapterWon(headline) {
  if (G.over) return;
  G.over = true;
  const bonus = Math.max(100, 500 - G.turn * 25);
  G.score += bonus;
  for (const u of G.squad) if (u.alive) awardXp(u, 20);
  log(`🏆 ${headline} (+${bonus} score)`);
  clearSelection();
  if (G.chapter >= MAPS.length - 1) {
    sfx.victory();
    G.overlay = 'end';
    hud.showOverlay(hud.endHtml(G, true));
    document.getElementById('ov-again').addEventListener('click', () => { G.seed++; startCampaign(); });
    refresh();
    return;
  }
  sfx.victory();
  for (const u of G.squad) {
    if (u.alive) u.hp = Math.min(u.maxHp, u.hp + Math.ceil(u.maxHp * 0.4));
  }
  showUpgrade(headline);
  refresh();
}

function showUpgrade(headline) {
  const pool = [...UPGRADES];
  const choices = [];
  while (choices.length < 3 && pool.length) {
    choices.push(pool.splice(Math.floor(G.rng.next() * pool.length), 1)[0]);
  }
  G.overlay = 'upgrade';
  hud.showOverlay(hud.upgradeHtml(G, choices, headline));
  document.querySelectorAll('[data-upgrade]').forEach((el) => {
    el.addEventListener('click', () => {
      const upgrade = choices[Number(el.dataset.upgrade)];
      applyUpgrade(G.squad, upgrade.id);
      log(`✦ Boon chosen: ${upgrade.name}.`);
      sfx.levelup();
      G.overlay = null;
      beginChapter(G.chapter + 1);
    });
  });
}

function chapterLost() {
  if (G.over) return;
  G.over = true;
  sfx.defeat();
  log(`🌑 ${G.defeatReason}`);
  clearSelection();
  G.overlay = 'end';
  hud.showOverlay(hud.endHtml(G, false));
  document.getElementById('ov-retry').addEventListener('click', () => {
    G.overlay = null;
    retryChapter();
  });
  document.getElementById('ov-again').addEventListener('click', () => { G.seed++; startCampaign(); });
  refresh();
}

// ---------- chrome: buttons, keys, the render loop ----------

function toggleThreat() {
  G.showThreat = !G.showThreat;
  if (G.showThreat) log('☠ Threat zone: every tile the ash-born can strike next turn.');
  refresh();
}
function toggleMute() {
  G.muted = !isMuted();
  setMuted(G.muted);
  refresh();
}

document.getElementById('btn-end-turn').addEventListener('click', endTurn);
document.getElementById('btn-threat').addEventListener('click', toggleThreat);
document.getElementById('btn-sound').addEventListener('click', toggleMute);
document.getElementById('btn-help').addEventListener('click', () => { if (!G.overlay) showHelp(); });
document.getElementById('btn-restart').addEventListener('click', () => {
  if (G.busy) return;
  G.overlay = null;
  retryChapter();
});

bindInput(canvas, {
  onHover,
  onTile,
  onCancel: () => {
    if (G.preview) cancelPreview();
    else if (G.mode === 'attack' || G.mode === 'ability' || G.mode === 'heal') {
      if (G.selected) select(G.selected);
    } else if (G.overlay === 'help') {
      G.overlay = null; hud.hideOverlay(); refresh();
    }
  },
  onCursorMove: (dx, dy) => {
    G.cursor = {
      x: Math.max(0, Math.min(13, G.cursor.x + dx)),
      y: Math.max(0, Math.min(9, G.cursor.y + dy)),
    };
    onHover(G.cursor.x, G.cursor.y);
  },
  onCycle: cycleHero,
  onConfirmKey: () => {
    if (G.preview) confirmPreview();
    else if (!G.overlay) onTile(G.cursor.x, G.cursor.y);
  },
  onEndTurn: endTurn,
  onThreat: toggleThreat,
  onHelp: () => { if (!G.overlay) showHelp(); },
  onMute: toggleMute,
  onGuard: () => { if (G.selected && !G.selected.acted && !G.busy && !G.overlay) doGuard(); },
  onUndo: undoMove,
});

let lastFrame = performance.now();
function frame(now) {
  const dt = Math.min(50, now - lastFrame);
  lastFrame = now;
  for (const e of G.effects) e.t += dt;
  G.effects = G.effects.filter((e) => e.t < e.life);
  for (const u of G.units) {
    if (u.flash > 0) u.flash = Math.max(0, u.flash - dt / 420);
    if (!u.alive && u.deathFade > 0) u.deathFade = Math.max(0, u.deathFade - dt / 900);
  }
  drawBoard(ctx, G, now);
  requestAnimationFrame(frame);
}

// ---------- deterministic screenshot states ----------

const shotApi = {
  startCampaign,
  showTitle,
  beginChapter,
  place(classId, x, y) {
    const u = G.squad.find((s) => s.classId === classId);
    if (u) { u.x = x; u.y = y; u.px = x; u.py = y; }
  },
  placeEnemy(classId, x, y) {
    const u = G.units.find((s) => s.side === 'enemy' && s.classId === classId);
    if (u) { u.x = x; u.y = y; u.px = x; u.py = y; }
  },
  wound(classId, n) {
    const u = G.squad.find((s) => s.classId === classId);
    if (u) u.hp = Math.max(1, u.hp - n);
  },
  woundEnemy(classId, n) {
    const u = G.units.find((s) => s.side === 'enemy' && s.classId === classId);
    if (u) u.hp = Math.max(1, u.hp - n);
  },
  setTurn(n) { G.turn = n; },
  clearLog() { G.log = []; },
  setScore(n) { G.score = n; },
  log,
  selectClass(classId) {
    const u = G.squad.find((s) => s.classId === classId);
    if (u) select(u);
  },
  previewAt(x, y) {
    const foe = unitAt(G.units, x, y);
    if (foe && G.selected) openAttackPreview(G.selected, foe);
  },
  hoverPath(x, y) { onHover(x, y); },
  banner(text) {
    const el = document.getElementById('banner');
    el.textContent = text;
    el.className = 'banner show';
  },
  levelSquad(level) {
    for (const u of G.squad) {
      while (u.level < level) gainXp(u, 30 + u.level * 20 - u.xp);
      u.hp = u.maxHp;
    }
  },
  setThreat(on) { G.showThreat = on; refresh(); },
  showUpgrade,
};

const shot = shotFromUrl();
startCampaign();
if (shot) {
  setupShot(shot, shotApi);
  refresh();
}
requestAnimationFrame(frame);
