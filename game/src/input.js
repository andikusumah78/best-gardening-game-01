// Marigold Hollow — keyboard and mouse input.
// Arrow keys / WASD walk the gardener, Space uses the held tool on the nearest
// bed, Q cycles tools, 1-4 pick a seed to plant, B buys, S sells, Enter sleeps.
// The mouse does the same work by clicking: beds, seed rows, buttons, the pond.

import { CROP_ORDER, GARDEN, PANEL, plotAtPoint } from './config.js';

export function makeInput() {
  return {
    keys: new Set(),
    mouse: { x: -1, y: -1, clicked: false, down: false },
    hover: { x: -1, y: -1 },
  };
}

export function attachInput(input, canvas, onKey) {
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    input.keys.add(event.code);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    onKey(event.code);
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.code);
  });
  const rectOf = () => canvas.getBoundingClientRect();
  canvas.addEventListener('mousemove', (event) => {
    const r = rectOf();
    input.hover.x = ((event.clientX - r.left) / r.width) * canvas.width;
    input.hover.y = ((event.clientY - r.top) / r.height) * canvas.height;
  });
  canvas.addEventListener('mousedown', (event) => {
    const r = rectOf();
    input.mouse.x = ((event.clientX - r.left) / r.width) * canvas.width;
    input.mouse.y = ((event.clientY - r.top) / r.height) * canvas.height;
    input.mouse.down = true;
    input.mouse.clicked = true;
  });
  window.addEventListener('mouseup', () => {
    input.mouse.down = false;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
}

export function moveVector(input) {
  let dx = 0;
  let dy = 0;
  if (input.keys.has('ArrowLeft') || input.keys.has('KeyA')) dx -= 1;
  if (input.keys.has('ArrowRight') || input.keys.has('KeyD')) dx += 1;
  if (input.keys.has('ArrowUp') || input.keys.has('KeyW')) dy -= 1;
  if (input.keys.has('ArrowDown') || input.keys.has('KeyS')) dy += 1;
  if (dx !== 0 && dy !== 0) {
    dx *= Math.SQRT1_2;
    dy *= Math.SQRT1_2;
  }
  return { dx, dy };
}

// Where a click landed: a plot, the pond, a seed row, or a named button.
export function clickTarget(x, y) {
  const plot = plotAtPoint(x, y);
  if (plot) return { kind: 'plot', ...plot };
  if (x >= 36 && x < 296 && y >= 552 && y < 640) return { kind: 'pond' };
  for (let i = 0; i < CROP_ORDER.length; i += 1) {
    const rowY = 190 + i * 56;
    if (x >= PANEL.x + 16 && x < PANEL.x + PANEL.width - 16 && y >= rowY && y < rowY + 48) {
      return { kind: 'seed', crop: CROP_ORDER[i], buy: x > PANEL.x + PANEL.width - 92 };
    }
  }
  if (x >= PANEL.x + 16 && x < PANEL.x + 172 && y >= 496 && y < 532) return { kind: 'sell' };
  if (x >= PANEL.x + 184 && x < PANEL.x + PANEL.width - 16 && y >= 496 && y < 532) return { kind: 'sleep' };
  if (x >= 36 && x < 868 && y >= 552 && y < 640) return { kind: 'garden' };
  return { kind: 'none' };
}

export function gardenBounds() {
  return {
    x: GARDEN.originX,
    y: GARDEN.originY,
    w: GARDEN.cols * 132 + (GARDEN.cols - 1) * 8,
    h: GARDEN.rows * 104 + (GARDEN.rows - 1) * 8,
  };
}
