// Marigold Hollow — entry point: the loop, the rules wiring and the screens.
// ?shot=cover|water|harvest|season (or ?demo=1..4) jumps straight to a real
// played-forward garden for screenshots; ?seed=N fixes the weather rolls.

import { CROP_ORDER, TOOLS, TOOL_ORDER, VIEW, plotAtPoint } from './config.js';
import {
  advanceDay,
  buySeed,
  harvestPlot,
  isRipe,
  newGame,
  plantSelectedOnPlot,
  refillWater,
  sellHarvest,
  setMessage,
  useToolOnPlot,
} from './state.js';
import { attachInput, clickTarget, makeInput, moveVector } from './input.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, render } from './render.js';
import { playSound, unlockAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const seedParam = Number(params.get('seed') ?? '1');
const seed = Number.isFinite(seedParam) && seedParam > 0 ? Math.floor(seedParam) : 1;

const DEMO_SHOTS = { 1: 'cover', 2: 'water', 3: 'harvest', 4: 'season' };
const shotName = params.get('shot') ?? DEMO_SHOTS[params.get('demo')] ?? null;

let state = shotName ? stageShot(shotName) : newGame(seed);
let screen = shotName ? SCREEN_PLAY : SCREEN_TITLE;
let hoverPlot = null;
let lastTime = performance.now();
let fxClock = 0;

const input = makeInput();

function nearestPlot() {
  let best = null;
  let bestDist = Infinity;
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 6; col += 1) {
      const cx = 36 + col * 140 + 66;
      const cy = 96 + row * 112 + 52;
      const d = (state.gardener.x - cx) ** 2 + (state.gardener.y - cy) ** 2;
      if (d < bestDist) {
        bestDist = d;
        best = row * 6 + col;
      }
    }
  }
  return best;
}

function addFx(kind, x, y) {
  state.fx = state.fx ?? [];
  state.fx.push({ kind, x, y, age: 0 });
}

function useTool() {
  const index = nearestPlot();
  if (index === null) return;
  const plot = state.plots[index];
  const before = plot.crop;
  let done = false;
  let sound = 'error';
  if (state.plantMode) {
    done = plantSelectedOnPlot(state, index);
    sound = 'plant';
    if (done) addFx('poof', state.gardener.x, state.gardener.y - 20);
  } else {
    done = useToolOnPlot(state, index);
    if (state.tool === 'hoe') {
      sound = 'dig';
      if (done) addFx('poof', state.gardener.x, state.gardener.y - 10);
    } else if (state.tool === 'can') {
      sound = 'water';
      if (done) addFx('water', state.gardener.x + 24, state.gardener.y - 10);
    } else if (state.tool === 'hand') {
      sound = 'harvest';
      if (done) addFx('poof', state.gardener.x, state.gardener.y - 20);
    }
  }
  if (done) playSound(sound, state.muted);
  else if (before !== undefined) playSound('error', state.muted);
}

function sleep() {
  advanceDay(state);
  playSound('sleep', state.muted);
  if (state.over) screen = SCREEN_OVER;
}

function handleClick(x, y) {
  unlockAudio();
  if (screen === SCREEN_TITLE) {
    state.started = true;
    screen = SCREEN_PLAY;
    return;
  }
  if (screen === SCREEN_OVER) return;
  const target = clickTarget(x, y);
  if (target.kind === 'plot') {
    const index = target.row * 6 + target.col;
    const plot = state.plots[index];
    if (state.plantMode) {
      if (plantSelectedOnPlot(state, index)) {
        playSound('plant', state.muted);
        addFx('poof', x, y);
      } else playSound('error', state.muted);
    } else if (state.tool === 'hand' && isRipe(plot)) {
      if (harvestPlot(state, index)) playSound('harvest', state.muted);
    } else if (useToolOnPlot(state, index)) {
      playSound(state.tool === 'hoe' ? 'dig' : 'water', state.muted);
      if (state.tool === 'can') addFx('water', x, y);
    } else {
      playSound('error', state.muted);
    }
    // Walk over to the bed that was clicked, so the gardener stays in the scene.
    state.gardener.x = Math.max(60, Math.min(860, x));
    state.gardener.y = Math.max(120, Math.min(620, y + 60));
    return;
  }
  if (target.kind === 'pond') {
    if (refillWater(state)) playSound('water', state.muted);
    return;
  }
  if (target.kind === 'seed') {
    if (target.buy) {
      if (buySeed(state, target.crop)) playSound('coin', state.muted);
      return;
    }
    state.selectedCrop = target.crop;
    state.plantMode = true;
    setMessage(state, `Planting ${target.crop} — click a tilled bed. Q returns to tools.`);
    return;
  }
  if (target.kind === 'sell') {
    if (sellHarvest(state)) playSound('coin', state.muted);
    return;
  }
  if (target.kind === 'sleep') {
    sleep();
  }
}

function onKey(code) {
  unlockAudio();
  if (screen === SCREEN_TITLE) {
    if (code === 'Enter' || code === 'Space') {
      state.started = true;
      screen = SCREEN_PLAY;
    }
    return;
  }
  if (screen === SCREEN_OVER) {
    if (code === 'KeyR') {
      state = newGame(seed);
      screen = SCREEN_TITLE;
    }
    return;
  }
  if (code === 'Space') useTool();
  else if (code === 'KeyQ') {
    state.plantMode = false;
    const next = TOOL_ORDER[(TOOL_ORDER.indexOf(state.tool) + 1) % TOOL_ORDER.length];
    state.tool = next;
    setMessage(state, `Holding the ${TOOLS[next].name}.`);
  } else if (code === 'Enter') sleep();
  else if (code === 'KeyB') {
    if (buySeed(state, state.selectedCrop)) playSound('coin', state.muted);
  } else if (code === 'KeyS') {
    if (sellHarvest(state)) playSound('coin', state.muted);
  } else if (code === 'KeyM') {
    state.muted = !state.muted;
    setMessage(state, state.muted ? 'Sound off.' : 'Sound on.');
  } else if (code.startsWith('Digit')) {
    const n = Number(code.slice(5));
    if (n >= 1 && n <= CROP_ORDER.length) {
      state.selectedCrop = CROP_ORDER[n - 1];
      state.plantMode = true;
      setMessage(state, `Planting ${state.selectedCrop} — click a tilled bed.`);
    }
  }
}

attachInput(input, canvas, onKey);
canvas.addEventListener('mousedown', () => {
  const { x, y } = input.mouse;
  handleClick(x, y);
  input.mouse.clicked = false;
});

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  fxClock += dt;
  state.messageAge += dt;
  if (state.fx) {
    for (const fx of state.fx) fx.age += dt;
    state.fx = state.fx.filter((fx) => fx.age < 0.6);
  }

  if (screen === SCREEN_PLAY) {
    const { dx, dy } = moveVector(input);
    if (dx !== 0 || dy !== 0) {
      const speed = 260;
      state.gardener.x = Math.max(40, Math.min(880, state.gardener.x + dx * speed * dt));
      state.gardener.y = Math.max(100, Math.min(630, state.gardener.y + dy * speed * dt));
      if (dx !== 0) state.gardener.face = dx > 0 ? 1 : -1;
    }
    const hover = plotAtPoint(input.hover.x, input.hover.y);
    hoverPlot = hover;
  } else {
    hoverPlot = null;
  }

  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  render(ctx, state, screen, hoverPlot, fxClock);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
