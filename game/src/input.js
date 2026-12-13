// Mouse and keyboard: both drive the same cursor and the same commands,
// so the whole campaign is playable either way.
import { TILE } from './render.js';

export function tileFromEvent(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  const x = Math.floor(((event.clientX - rect.left) / rect.width) * canvas.width / TILE);
  const y = Math.floor(((event.clientY - rect.top) / rect.height) * canvas.height / TILE);
  if (x < 0 || y < 0 || x > 13 || y > 9) return null;
  return { x, y };
}

export function bindInput(canvas, handlers) {
  canvas.addEventListener('mousemove', (event) => {
    const tile = tileFromEvent(canvas, event);
    if (tile) handlers.onHover(tile.x, tile.y);
  });
  canvas.addEventListener('click', (event) => {
    const tile = tileFromEvent(canvas, event);
    if (tile) handlers.onTile(tile.x, tile.y);
  });
  canvas.addEventListener('contextmenu', (event) => {
    event.preventDefault();
    handlers.onCancel();
  });

  window.addEventListener('keydown', (event) => {
    const k = event.key;
    const move = {
      ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1],
      a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1],
    }[k];
    if (move) { event.preventDefault(); handlers.onCursorMove(move[0], move[1]); return; }
    if (k === 'Tab') { event.preventDefault(); handlers.onCycle(event.shiftKey ? -1 : 1); }
    else if (k === 'Enter' || k === ' ') { event.preventDefault(); handlers.onConfirmKey(); }
    else if (k === 'Escape') handlers.onCancel();
    else if (k === 'e' || k === 'E') handlers.onEndTurn();
    else if (k === 't' || k === 'T') handlers.onThreat();
    else if (k === 'h' || k === 'H') handlers.onHelp();
    else if (k === 'm' || k === 'M') handlers.onMute();
    else if (k === 'g' || k === 'G') handlers.onGuard();
    else if (k === 'u' || k === 'U') handlers.onUndo();
  });
}
