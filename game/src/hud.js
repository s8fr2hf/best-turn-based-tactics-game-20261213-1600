// The heads-up display: top bar, turn order, selected-unit card with its
// action buttons, the combat preview, the battle log, and every overlay
// screen (title, briefing, help, upgrades, victory, defeat).
import { classOf } from './units.js';
import { terrainAt } from './maps.js';

const $ = (id) => document.getElementById(id);

export function hpBar(unit) {
  const frac = Math.max(0, Math.round((unit.hp / unit.maxHp) * 100));
  const cls = frac > 50 ? 'hp-good' : frac > 25 ? 'hp-warn' : 'hp-bad';
  return `<div class="hpbar"><div class="hpfill ${cls}" style="width:${frac}%"></div>`
    + `<span>${unit.hp}/${unit.maxHp}</span></div>`;
}

export function renderTopBar(G) {
  $('map-title').textContent = G.map.title;
  $('objective').textContent = '🎯 ' + G.map.objective;
  $('turn-label').textContent = `Turn ${G.turn}`;
  const phase = $('phase-label');
  phase.textContent = G.phase === 'player' ? '▶ PLAYER PHASE' : '☾ ENEMY PHASE';
  phase.className = 'phase ' + G.phase;
  $('score-label').textContent = `Score ${G.score}`;
  $('seed-label').textContent = `seed ${G.seed}`;
  $('btn-end-turn').disabled = G.phase !== 'player' || G.busy || !!G.overlay;
  $('btn-threat').classList.toggle('toggled', G.showThreat);
  $('btn-sound').textContent = G.muted ? '🔇 Sound' : '🔊 Sound';
}

export function renderTurnOrder(G, onPick) {
  const box = $('turn-order');
  const living = G.units.filter((u) => u.alive);
  const heroes = living.filter((u) => u.side === 'player');
  const foes = living.filter((u) => u.side === 'enemy');
  const row = (u) => {
    const c = classOf(u);
    const state = !u.alive ? 'fallen' : u.acted && u.side === 'player' ? 'acted' : '';
    const sel = G.selected === u ? ' selected' : '';
    return `<button class="order-row ${u.side} ${state}${sel}" data-unit="${u.id}" title="${c.blurb}">
      <span class="glyph" style="background:${c.cloak};border-color:${c.color}">${c.glyph}</span>
      <span class="order-name">${u.name}${u.side === 'player' ? ` <small>Lv${u.level}</small>` : ''}</span>
      ${hpBar(u)}
      <span class="order-state">${u.acted && u.side === 'player' ? '✓' : ''}</span>
    </button>`;
  };
  box.innerHTML = `<div class="order-head">⚑ Lantern Company (${heroes.length})</div>`
    + heroes.map(row).join('')
    + `<div class="order-head enemy">☠ Ash-born (${foes.length})</div>`
    + foes.map(row).join('');
  box.querySelectorAll('[data-unit]').forEach((el) => {
    el.addEventListener('click', () => onPick(Number(el.dataset.unit)));
  });
}

export function renderUnitCard(G, actions) {
  const box = $('unit-card');
  const u = G.inspect || G.selected;
  if (!u) {
    box.innerHTML = `<div class="card-empty">Select a hero to move and fight.<br>
      <small>Hover any unit to inspect it. <b>Tab</b> cycles heroes, <b>T</b> shows enemy threat.</small></div>`;
    return;
  }
  const c = classOf(u);
  const ground = terrainAt(G.map, u.x, u.y);
  const ability = c.ability;
  const status = [
    u.burn > 0 ? `🔥 Burning ${u.burn}` : '',
    u.guard > 0 ? '🛡 Guarding' : '',
    u.acted && u.side === 'player' ? '✓ Acted' : '',
  ].filter(Boolean).join(' · ');
  let buttons = '';
  if (u.side === 'player' && G.phase === 'player' && !G.busy && !u.acted && G.selected === u) {
    const canAct = G.mode === 'moved' || G.mode === 'selected';
    buttons = `<div class="action-row">
      <button data-act="attack" ${canAct ? '' : 'disabled'}>⚔ Attack</button>
      ${c.healer ? `<button data-act="heal" ${canAct ? '' : 'disabled'}>✚ Heal</button>` : ''}
      ${ability ? `<button data-act="ability" ${canAct && u.cd <= 0 ? '' : 'disabled'}
        title="${ability.desc}">${ability.name}${u.cd > 0 ? ` (${u.cd})` : ''}</button>` : ''}
      <button data-act="guard" ${canAct ? '' : 'disabled'}>🛡 Guard</button>
      <button data-act="wait" ${canAct ? '' : 'disabled'}>✓ Wait</button>
      ${G.mode === 'moved' ? '<button data-act="undo">↩ Undo move</button>' : ''}
    </div>
    <div class="mode-hint">${modeHint(G)}</div>`;
  }
  box.innerHTML = `
    <div class="card-head">
      <span class="glyph big" style="background:${c.cloak};border-color:${c.color}">${c.glyph}</span>
      <div><div class="card-name">${u.name}</div>
      <div class="card-class">${c.name}${u.side === 'player' ? ` · Level ${u.level} · XP ${u.xp}` : ''} · ${c.weapon}</div></div>
      ${hpBar(u)}
    </div>
    <div class="stat-grid">
      <span>ATK <b>${u.atk}</b></span><span>DEF <b>${u.def}</b></span>
      <span>SKL <b>${u.skl}</b></span><span>SPD <b>${u.spd}</b></span>
      <span>MOV <b>${u.move}</b></span><span>RNG <b>${c.rangeMin}–${c.rangeMax}</b></span>
    </div>
    <div class="card-ground">📍 ${ground.name}${ground.def ? ` · +${ground.def} DEF` : ''}${ground.avoid ? ` · ${ground.avoid}% evade` : ''}${ground.hit ? ` · +${ground.hit} hit` : ''}${ground.range ? ' · +1 range' : ''}</div>
    ${status ? `<div class="card-status">${status}</div>` : ''}
    <div class="card-blurb">${c.blurb}</div>
    ${ability ? `<div class="card-ability">✦ <b>${ability.name}</b> — ${ability.desc}</div>` : ''}
    ${buttons}`;
  box.querySelectorAll('[data-act]').forEach((el) => {
    el.addEventListener('click', () => actions[el.dataset.act]?.());
  });
}

function modeHint(G) {
  if (G.mode === 'selected') return 'Blue tiles: move. Click a foe in range to preview the fight, or act from here.';
  if (G.mode === 'moved') return 'Moved. Now attack, use an ability, guard — or undo the move.';
  if (G.mode === 'attack') return 'Red tiles: weapon range. Click a foe to preview damage before you commit.';
  if (G.mode === 'heal') return 'Click a wounded ally within 2 tiles to mend them.';
  if (G.mode === 'ability') return 'Purple tiles: ability reach. Click a target tile to preview.';
  return '';
}

export function renderPreview(G, onConfirm, onCancel) {
  const box = $('preview');
  const p = G.preview;
  if (!p) { box.innerHTML = ''; box.classList.add('hidden'); return; }
  box.classList.remove('hidden');
  if (p.kind === 'ability') {
    box.innerHTML = `<div class="preview-title">✦ ${p.ability.name}</div>
      <div class="preview-body">${p.text}</div>
      <div class="action-row"><button class="primary" id="pv-confirm">Unleash</button>
      <button id="pv-cancel">Cancel</button></div>`;
  } else if (p.kind === 'heal') {
    box.innerHTML = `<div class="preview-title">✚ Mend ${p.target.name}</div>
      <div class="preview-body">Restore <b>${p.amount} HP</b> (${p.target.hp} → ${Math.min(p.target.maxHp, p.target.hp + p.amount)}). No counterattack.</div>
      <div class="action-row"><button class="primary" id="pv-confirm">Heal</button>
      <button id="pv-cancel">Cancel</button></div>`;
  } else {
    const s = p.data.strike, ctr = p.data.counter;
    const verdict = p.data.lethal ? '<span class="lethal">LETHAL</span>'
      : s.hit >= 85 ? '<span class="sure">sure hit</span>'
      : s.hit <= 45 ? '<span class="risky">risky</span>' : '';
    box.innerHTML = `
      <div class="preview-title">⚔ ${p.attacker.name} → ${p.defender.name} ${verdict}</div>
      <div class="preview-cols">
        <div><b>${s.hit}%</b> hit<br><b>${s.dmgMin}–${s.dmgMax}</b> dmg${s.crit ? `<br><b>${s.crit}%</b> crit` : ''}</div>
        <div class="preview-vs">VS<br>${p.defender.hp} HP</div>
        <div>${ctr ? `counter<br><b>${ctr.hit}%</b> hit<br><b>${ctr.dmgMin}–${ctr.dmgMax}</b> dmg` : 'no counter<br><small>out of their range</small>'}</div>
      </div>
      ${s.reasons.length ? `<div class="preview-reasons">${s.reasons.join(' · ')}</div>` : ''}
      <div class="action-row"><button class="primary" id="pv-confirm">Strike!</button>
      <button id="pv-cancel">Cancel</button></div>`;
  }
  $('pv-confirm').addEventListener('click', onConfirm);
  $('pv-cancel').addEventListener('click', onCancel);
}

export function renderLog(G) {
  const box = $('log');
  box.innerHTML = G.log.slice(-7).map((line) => `<div>${line}</div>`).join('');
  box.scrollTop = box.scrollHeight;
}

let bannerTimer = null;
export function showBanner(text, cls) {
  const el = $('banner');
  el.textContent = text;
  el.className = 'banner show ' + (cls || '');
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => el.classList.remove('show'), 1600);
}

export function showOverlay(html) {
  const el = $('overlay');
  el.innerHTML = `<div class="overlay-card">${html}</div>`;
  el.classList.remove('hidden');
  return el;
}

export function hideOverlay() {
  $('overlay').classList.add('hidden');
  $('overlay').innerHTML = '';
}

export function titleHtml(seed) {
  return `<div class="title-flame">🔥</div>
    <h1>Emberfall Tactics</h1>
    <p class="subtitle">Ashes of the Vale — a three-chapter squad tactics campaign</p>
    <p>Command the five heroes of the <b>Lantern Company</b> across a burning vale.
    Forests hide you, hills extend your bow, bridges funnel the foe into your lancer’s charge.
    Every fight is previewed before you commit — hit chance, damage, the counter coming back.
    Fallen heroes do not return, and if Captain Warden falls, the Company breaks.</p>
    <div class="title-classes">
      <span>♜ Warden · guard</span><span>➶ Longbow · range 2–3</span><span>✦ Embermage · fire</span>
      <span>♞ Lancer · charge</span><span>✚ Dawnmender · heal</span>
    </div>
    <div class="action-row center">
      <button class="primary big-btn" id="ov-start">⚔ Begin Chapter I</button>
      <button class="big-btn" id="ov-help">How to play</button>
    </div>
    <p class="fineprint">Mouse or keyboard · Tab cycles heroes · E ends turn · T shows threat · seed ${seed}</p>`;
}

export function briefingHtml(map, chapter, total) {
  return `<p class="chapter-tag">Chapter ${chapter} of ${total}</p>
    <h2>${map.title}</h2>
    <p>${map.briefing}</p>
    <p class="objective-line">🎯 ${map.objective}</p>
    <div class="action-row center"><button class="primary big-btn" id="ov-deploy">⚑ Deploy the Company</button></div>`;
}

export function helpHtml() {
  return `<h2>How to play</h2>
    <div class="help-grid">
      <div><b>Move</b><p>Select a hero; blue tiles are reachable. Terrain costs movement — forests and hills cost 2, rivers and walls block. You may undo a move before acting.</p></div>
      <div><b>Fight</b><p>Attack shows weapon range in red. Click a foe to preview hit %, damage and their counterattack, then confirm. Forests grant cover, hills grant +1 range to bows, magic ignores half of armour.</p></div>
      <div><b>Abilities</b><p>Each hero has one: Bulwark guard, Arrow Rain, Fireburst, Sweeping Charge knockback, Renewal heal. They recharge over a few turns.</p></div>
      <div><b>Survive</b><p>Press <b>T</b> to see every tile the enemy can strike next turn. Guard for +4 DEF. The Dawnmender heals at range — and the enemy acolyte does too, so kill it first.</p></div>
      <div><b>Keys</b><p>Tab next hero · Arrows/WASD cursor · Enter confirm · Esc cancel · E end turn · T threat · H help · M mute.</p></div>
      <div><b>Campaign</b><p>Three chapters. Heroes gain XP and levels, you pick a squad upgrade between chapters, and the fallen stay fallen.</p></div>
    </div>
    <div class="action-row center"><button class="primary big-btn" id="ov-close">Back to battle</button></div>`;
}

export function upgradeHtml(G, choices, headline) {
  const squad = G.squad.filter((u) => u.alive).map((u) => {
    const c = classOf(u);
    return `<div class="squad-chip"><span class="glyph" style="background:${c.cloak};border-color:${c.color}">${c.glyph}</span>
      ${u.name} <small>Lv${u.level}</small>${hpBar(u)}</div>`;
  }).join('');
  const fallen = G.squad.filter((u) => !u.alive).map((u) => `<div class="squad-chip fallen">† ${u.name} — fallen</div>`).join('');
  const cards = choices.map((up, i) => `<button class="upgrade-card" data-upgrade="${i}">
      <div class="upgrade-icon">${up.icon}</div><b>${up.name}</b><p>${up.desc}</p></button>`).join('');
  return `<h2>🏆 ${headline}</h2>
    <p>The Company rests by lantern-light, mends what it can (+40% HP), and chooses one boon for the road ahead.</p>
    <div class="squad-row">${squad}${fallen}</div>
    <p class="objective-line">Score ${G.score} · Choose one upgrade:</p>
    <div class="upgrade-row">${cards}</div>`;
}

export function endHtml(G, won) {
  const survivors = G.squad.filter((u) => u.alive)
    .map((u) => `${classOf(u).glyph} ${u.name} (Lv${u.level})`).join(' · ');
  const fallen = G.squad.filter((u) => !u.alive).map((u) => u.name).join(', ');
  return won
    ? `<div class="title-flame">🏮</div><h2>The Ninth Lantern Burns Again</h2>
       <p>Malachar’s brand gutters and dies. Across the vale, nine lanterns answer one another,
       and the ash settles like first snow. The Company walks home by their light.</p>
       <p class="objective-line">Final score ${G.score} · ${G.totalTurns} turns · ${G.kills} foes felled</p>
       <p>Survivors: ${survivors || 'none'}${fallen ? `<br>Fallen: ${fallen}` : ''}</p>
       <div class="action-row center"><button class="primary big-btn" id="ov-again">↻ New campaign</button></div>`
    : `<div class="title-flame">🌑</div><h2>The Lanterns Go Dark</h2>
       <p>${G.defeatReason || 'The Company is broken and the ash takes the vale.'}</p>
       <p class="objective-line">Score ${G.score} · reached ${G.map.title}</p>
       <div class="action-row center">
         <button class="primary big-btn" id="ov-retry">↻ Retry this chapter</button>
         <button class="big-btn" id="ov-again">New campaign</button></div>`;
}
