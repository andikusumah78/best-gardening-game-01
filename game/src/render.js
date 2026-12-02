// Marigold Hollow — everything the player sees, drawn on one canvas.
// The beds are the hero: big, readable plots where every crop is recognisable
// at each of its four stages. The top bar carries the season calendar, the
// right panel the seed shelf, the harvest basket and the tool belt.

import {
  CROPS,
  CROP_ORDER,
  DAYS_PER_SEASON,
  DAYS_PER_YEAR,
  GOAL_COINS,
  GOAL_DEADLINE_DAY,
  PANEL,
  TOOLS,
  VIEW,
  WATER_TANK_MAX,
  WEATHER_LABEL,
  dayInSeason,
  plotRect,
  seasonForDay,
} from './config.js';
import { growthStage, isRipe, ripeCount } from './state.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

const INK = '#2d2a1e';
const PANEL_BG = '#fff8e7';
const PANEL_EDGE = '#d9c49a';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, weight = '600', align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px Trebuchet MS, Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

function ellipse(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function circle(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function drawLeaf(ctx, x, y, angle, len, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(len / 2, 0, len / 2, len / 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// One crop plant at its growth stage, centred on (cx, baseY). Stages:
// 0 seeds in the soil, 1 sprout, 2 leafy bush with buds, 3 full plant in bloom.
function drawCrop(ctx, crop, stage, cx, baseY, time, ripe) {
  const bob = ripe ? Math.sin(time * 3 + cx) * 2 : 0;
  if (stage === 0) {
    circle(ctx, cx - 8, baseY - 4, 2.5, '#5b3a1e');
    circle(ctx, cx + 2, baseY - 6, 2.5, '#5b3a1e');
    circle(ctx, cx + 10, baseY - 3, 2.5, '#5b3a1e');
    return;
  }
  const stemH = stage === 1 ? 14 : stage === 2 ? 26 : 36;
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.lineTo(cx, baseY - stemH);
  ctx.stroke();
  drawLeaf(ctx, cx, baseY - stemH * 0.45, -0.7, 18, crop.leaf);
  drawLeaf(ctx, cx, baseY - stemH * 0.6, 0.7, 18, crop.leaf);
  if (stage === 1) return;
  drawLeaf(ctx, cx, baseY - stemH * 0.8, -0.5, 22, crop.leaf);
  drawLeaf(ctx, cx, baseY - stemH * 0.85, 0.5, 22, crop.leaf);
  if (stage === 2) {
    circle(ctx, cx - 8, baseY - stemH - 2, 4, crop.flower);
    circle(ctx, cx + 8, baseY - stemH - 4, 4, crop.flower);
    return;
  }
  // Ripe: a ring of petals or fruit around a bright centre.
  const topY = baseY - stemH - 6 + bob;
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    circle(ctx, cx + Math.cos(a) * 11, topY + Math.sin(a) * 11, 6.5, crop.flower);
  }
  circle(ctx, cx, topY, 7, '#fff3c4');
  circle(ctx, cx, topY, 3, '#e8a13a');
  if (crop.id === 'moonmelon') {
    ellipse(ctx, cx, baseY - 8, 13, 10, '#6fbf5a');
    ctx.strokeStyle = '#3f7d33';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 6, baseY - 16);
    ctx.quadraticCurveTo(cx, baseY - 4, cx + 6, baseY - 16);
    ctx.stroke();
  }
  if (crop.id === 'cloudcarrot') {
    ctx.fillStyle = '#ff8c42';
    ctx.beginPath();
    ctx.moveTo(cx - 7, baseY - 20);
    ctx.lineTo(cx + 7, baseY - 20);
    ctx.lineTo(cx, baseY - 2);
    ctx.closePath();
    ctx.fill();
  }
  if (crop.id === 'emberpepper') {
    ellipse(ctx, cx - 8, baseY - 12, 5, 8, '#e8483f');
    ellipse(ctx, cx + 8, baseY - 12, 5, 8, '#e8483f');
  }
  if (ripe) {
    // A soft sparkle so ripe beds call out to be harvested.
    const s = 0.5 + 0.5 * Math.sin(time * 4 + cx);
    circle(ctx, cx - 18, baseY - stemH - 16, 2 + s, 'rgba(255,255,255,0.9)');
    circle(ctx, cx + 20, baseY - stemH - 8, 2 + (1 - s), 'rgba(255,255,255,0.9)');
  }
}

function drawPlot(ctx, plot, col, row, time, hovered) {
  const r = plotRect(col, row);
  const cx = r.x + r.w / 2;
  const baseY = r.y + r.h - 16;
  // Soil: grass when untilled, tilled brown, darker when watered.
  ctx.fillStyle = plot.tilled ? (plot.watered ? '#5e3d22' : '#7a5230') : '#6da34a';
  roundRect(ctx, r.x, r.y, r.w, r.h, 10);
  ctx.fill();
  ctx.strokeStyle = plot.tilled ? '#54331a' : '#4e7a35';
  ctx.lineWidth = 2;
  ctx.stroke();
  if (!plot.tilled) {
    // Grass tufts.
    ctx.strokeStyle = '#4e7a35';
    ctx.lineWidth = 2;
    for (const [gx, gy] of [[-30, -14], [10, -20], [34, -10], [-8, 8], [28, 14]]) {
      ctx.beginPath();
      ctx.moveTo(cx + gx, baseY + gy);
      ctx.lineTo(cx + gx - 3, baseY + gy - 10);
      ctx.moveTo(cx + gx, baseY + gy);
      ctx.lineTo(cx + gx + 3, baseY + gy - 10);
      ctx.stroke();
    }
    return;
  }
  // Furrows.
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 3;
  for (let i = 1; i <= 3; i += 1) {
    const y = r.y + (r.h / 4) * i;
    ctx.beginPath();
    ctx.moveTo(r.x + 10, y);
    ctx.lineTo(r.x + r.w - 10, y);
    ctx.stroke();
  }
  if (plot.watered) {
    circle(ctx, r.x + 20, r.y + 18, 3, '#7ec8e3');
    circle(ctx, r.x + 44, r.y + 30, 2.5, '#7ec8e3');
    circle(ctx, r.x + r.w - 26, r.y + 22, 3, '#7ec8e3');
  }
  if (plot.crop) {
    const crop = CROPS[plot.crop];
    drawCrop(ctx, crop, growthStage(plot), cx, baseY, time, isRipe(plot));
    if (isRipe(plot)) {
      text(ctx, 'READY', cx, r.y + 20, 13, '#fff3c4', '800', 'center');
    }
  }
  if (hovered) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    roundRect(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 8);
    ctx.stroke();
  }
}

function drawPond(ctx, time) {
  const x = 36;
  const y = 552;
  const w = 260;
  const h = 88;
  ctx.fillStyle = '#7ec8e3';
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = '#3d7ea6';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i += 1) {
    const wy = y + 22 + i * 22;
    const off = Math.sin(time * 1.5 + i * 2) * 8;
    ctx.beginPath();
    ctx.moveTo(x + 24 + off, wy);
    ctx.quadraticCurveTo(x + w / 2, wy - 6, x + w - 24 + off, wy);
    ctx.stroke();
  }
  text(ctx, 'POND — click to refill the can', x + w / 2, y + h - 10, 12, '#14425e', '700', 'center');
}

function drawGardener(ctx, g, tool, time) {
  const x = g.x;
  const y = g.y;
  const walk = Math.sin(time * 8) * 2;
  ellipse(ctx, x, y + 26, 20, 6, 'rgba(0,0,0,0.25)');
  // Legs and overalls.
  ctx.fillStyle = '#3a6ea5';
  roundRect(ctx, x - 11, y + 2, 9, 22 + walk, 4);
  ctx.fill();
  roundRect(ctx, x + 2, y + 2, 9, 22 - walk, 4);
  ctx.fill();
  // Shirt and arms.
  ctx.fillStyle = '#e86a5a';
  roundRect(ctx, x - 14, y - 16, 28, 22, 8);
  ctx.fill();
  // Head with a straw hat.
  circle(ctx, x, y - 24, 11, '#f2c89b');
  ctx.fillStyle = '#f7d774';
  ellipse(ctx, x, y - 30, 18, 5, '#f7d774');
  ctx.fillStyle = '#e8b93e';
  roundRect(ctx, x - 8, y - 40, 16, 9, 4);
  ctx.fill();
  // The held tool, always visible in the gardener's hands.
  const hx = x + g.face * 16;
  const hy = y - 8;
  if (tool === 'can') {
    ctx.fillStyle = '#4a90d9';
    roundRect(ctx, hx - 8, hy - 8, 18, 16, 5);
    ctx.fill();
    ctx.strokeStyle = '#2f5f8f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(hx + 10, hy - 2);
    ctx.lineTo(hx + 22, hy + 4);
    ctx.stroke();
    circle(ctx, hx + 24, hy + 6, 4, '#7ec8e3');
    ctx.beginPath();
    ctx.moveTo(hx - 8, hy - 4);
    ctx.quadraticCurveTo(hx - 18, hy - 10, hx - 12, hy - 16);
    ctx.stroke();
  } else if (tool === 'hoe') {
    ctx.strokeStyle = '#8a5a2b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(hx, hy + 10);
    ctx.lineTo(hx + g.face * 10, hy - 22);
    ctx.stroke();
    ctx.fillStyle = '#b9c0c7';
    ctx.beginPath();
    ctx.moveTo(hx + g.face * 10, hy - 22);
    ctx.lineTo(hx + g.face * 20, hy - 14);
    ctx.lineTo(hx + g.face * 14, hy - 8);
    ctx.closePath();
    ctx.fill();
  } else {
    // Harvest basket, woven, with a picked bloom on top.
    ctx.fillStyle = '#b07a3f';
    ctx.beginPath();
    ctx.moveTo(hx - 10, hy - 4);
    ctx.lineTo(hx + 10, hy - 4);
    ctx.lineTo(hx + 7, hy + 10);
    ctx.lineTo(hx - 7, hy + 10);
    ctx.closePath();
    ctx.fill();
    circle(ctx, hx, hy - 8, 5, '#ffd23e');
  }
}

function drawCalendar(ctx, state) {
  const season = seasonForDay(state.day);
  const label = `${season.name} · Day ${dayInSeason(state.day)} of ${DAYS_PER_SEASON} · Year day ${state.day}/${DAYS_PER_YEAR}`;
  text(ctx, label, 300, 22, 15, INK, '800');
  const cellW = 17;
  const cellH = 18;
  const startX = 300;
  const startY = 30;
  for (let d = 1; d <= DAYS_PER_YEAR; d += 1) {
    const s = seasonForDay(d);
    const cx = startX + (d - 1) * (cellW + 2);
    ctx.fillStyle = d === state.day ? '#2d2a1e' : s.color;
    roundRect(ctx, cx, startY, cellW, cellH, 4);
    ctx.fill();
    if (d === state.day) {
      ctx.strokeStyle = '#ffd23e';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    text(ctx, String(d), cx + cellW / 2, startY + 14, 10, d === state.day ? '#ffffff' : '#2d2a1e', '700', 'center');
  }
  text(ctx, 'SEASON CALENDAR', startX + 28 * 19, startY + 14, 10, '#6b6350', '700');
}

function drawTopBar(ctx, state) {
  const season = seasonForDay(state.day);
  ctx.fillStyle = season.sky;
  ctx.fillRect(0, 0, VIEW.width, 64);
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  ctx.fillRect(0, 62, VIEW.width, 2);
  // Title with a little painted sun.
  circle(ctx, 44, 32, 14, '#ffd23e');
  circle(ctx, 44, 32, 7, '#ff9d2e');
  text(ctx, 'Marigold Hollow', 66, 38, 22, INK, '800');
  drawCalendar(ctx, state);
  text(ctx, `Coins: ${state.coins}`, 900, 26, 16, INK, '800');
  text(ctx, `Can: ${state.water}/${WATER_TANK_MAX}`, 900, 48, 14, '#2f5f8f', '700');
  text(ctx, WEATHER_LABEL[state.weather] ?? state.weather, 1080, 26, 16, INK, '800');
  text(ctx, `Ripe: ${ripeCount(state)}`, 1080, 48, 14, '#2e7d46', '700');
  text(ctx, `Earned: ${state.earned}`, 1190, 38, 14, '#6b6350', '700', 'right');
}

function drawToolButton(ctx, tool, x, y, w, h, selected) {
  ctx.fillStyle = selected ? '#ffd23e' : '#ffffff';
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = selected ? '#b8860b' : PANEL_EDGE;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, tool.name, x + w / 2, y + h / 2 + 5, 13, INK, '700', 'center');
}

function drawPanel(ctx, state) {
  ctx.fillStyle = PANEL_BG;
  roundRect(ctx, PANEL.x, PANEL.y, PANEL.width, PANEL.height, 12);
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 2;
  ctx.stroke();

  text(ctx, 'TOOL BELT  (Q to cycle)', PANEL.x + 16, PANEL.y + 24, 13, '#6b6350', '800');
  const tools = [TOOLS.hoe, TOOLS.can, TOOLS.hand];
  tools.forEach((tool, i) => {
    drawToolButton(ctx, tool, PANEL.x + 16 + i * 112, PANEL.y + 34, 104, 36, state.tool === tool.id && !state.plantMode);
  });
  const plantSelected = state.plantMode;
  ctx.fillStyle = plantSelected ? '#ffd23e' : '#ffffff';
  roundRect(ctx, PANEL.x + 16, PANEL.y + 78, PANEL.width - 32, 26, 8);
  ctx.fill();
  ctx.strokeStyle = plantSelected ? '#b8860b' : PANEL_EDGE;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, plantSelected ? `Planting: ${CROPS[state.selectedCrop].name}  (click a tilled bed)` : 'Planting: pick a seed below', PANEL.x + PANEL.width / 2, PANEL.y + 96, 12, INK, '700', 'center');

  // Seed shelf — the seed inventory, with prices and a buy button each.
  text(ctx, 'SEED SHELF  (click a row to plant it · $ buys one)', PANEL.x + 16, PANEL.y + 138, 13, '#6b6350', '800');
  CROP_ORDER.forEach((id, i) => {
    const crop = CROPS[id];
    const rowY = PANEL.y + 106 + i * 56;
    const selected = state.plantMode && state.selectedCrop === id;
    ctx.fillStyle = selected ? '#fff3c4' : '#ffffff';
    roundRect(ctx, PANEL.x + 16, rowY, PANEL.width - 32, 48, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? '#b8860b' : PANEL_EDGE;
    ctx.lineWidth = selected ? 2.5 : 1.5;
    ctx.stroke();
    circle(ctx, PANEL.x + 40, rowY + 24, 10, crop.flower);
    circle(ctx, PANEL.x + 40, rowY + 24, 4, '#fff3c4');
    text(ctx, crop.name, PANEL.x + 58, rowY + 21, 14, INK, '700');
    text(ctx, crop.blurb, PANEL.x + 58, rowY + 38, 11, '#6b6350', '400');
    text(ctx, `x${state.seeds[id] ?? 0}`, PANEL.x + PANEL.width - 96, rowY + 29, 15, INK, '800', 'right');
    ctx.fillStyle = state.coins >= crop.seedPrice ? '#2e7d46' : '#9a938a';
    roundRect(ctx, PANEL.x + PANEL.width - 84, rowY + 10, 60, 28, 7);
    ctx.fill();
    text(ctx, `$${crop.seedPrice}`, PANEL.x + PANEL.width - 54, rowY + 29, 13, '#ffffff', '800', 'center');
  });

  // Harvest basket — the harvest inventory, with one Sell button for the lot.
  text(ctx, 'HARVEST BASKET  (S sells everything)', PANEL.x + 16, PANEL.y + 352, 13, '#6b6350', '800');
  const totalValue = CROP_ORDER.reduce((sum, id) => sum + (state.harvest[id] ?? 0) * CROPS[id].sellPrice, 0);
  text(ctx, `Sunpetal x${state.harvest.sunpetal}  ·  Cloudcarrot x${state.harvest.cloudcarrot}`, PANEL.x + 16, PANEL.y + 378, 13, INK, '600');
  text(
    ctx,
    `Moonmelon x${state.harvest.moonmelon}  ·  Emberpepper x${state.harvest.emberpepper}  —  worth ${totalValue} coins`,
    PANEL.x + 16,
    PANEL.y + 398,
    13,
    INK,
    '600',
  );

  ctx.fillStyle = totalValue > 0 ? '#2e7d46' : '#9a938a';
  roundRect(ctx, PANEL.x + 16, PANEL.y + 412, 156, 36, 8);
  ctx.fill();
  text(ctx, 'SELL HARVEST', PANEL.x + 94, PANEL.y + 435, 14, '#ffffff', '800', 'center');
  ctx.fillStyle = '#2d2a1e';
  roundRect(ctx, PANEL.x + 184, PANEL.y + 412, PANEL.width - 200, 36, 8);
  ctx.fill();
  text(ctx, 'SLEEP — next day', PANEL.x + 184 + (PANEL.width - 200) / 2, PANEL.y + 435, 14, '#ffffff', '800', 'center');

  // Goal progress.
  text(ctx, `GOAL: earn ${GOAL_COINS} coins by end of Summer (Day ${GOAL_DEADLINE_DAY})`, PANEL.x + 16, PANEL.y + 478, 12, state.goalMet ? '#2e7d46' : '#6b6350', '700');
  const frac = Math.min(1, state.earned / GOAL_COINS);
  ctx.fillStyle = '#e8dcc0';
  roundRect(ctx, PANEL.x + 16, PANEL.y + 488, PANEL.width - 32, 14, 7);
  ctx.fill();
  ctx.fillStyle = state.goalMet ? '#2e7d46' : '#e8a13a';
  if (frac > 0) {
    roundRect(ctx, PANEL.x + 16, PANEL.y + 488, (PANEL.width - 32) * frac, 14, 7);
    ctx.fill();
  }
  text(ctx, state.goalMet ? 'GOAL MET!' : `${state.earned}/${GOAL_COINS} coins earned`, PANEL.x + 16, PANEL.y + 524, 12, state.goalMet ? '#2e7d46' : INK, '800');
  text(ctx, 'Rain waters beds free · favoured crops grow faster.', PANEL.x + 16, PANEL.y + 544, 12, '#6b6350', '400');
}

function drawBottomBar(ctx, state) {
  ctx.fillStyle = 'rgba(45,42,30,0.92)';
  ctx.fillRect(0, 648, VIEW.width, 72);
  text(ctx, state.message, 24, 676, 15, '#fff8e7', '600');
  text(
    ctx,
    'Move WASD / arrows · Space use tool · Q cycle tool · 1-4 pick seed · B buy seed · S sell · Enter sleep · M mute · click the pond to refill',
    24,
    700,
    12,
    '#d9c49a',
    '400',
  );
}

function drawOverlay(ctx, title, lines, footnote) {
  ctx.fillStyle = 'rgba(20,18,10,0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = '#fff8e7';
  roundRect(ctx, 290, 150, 700, 400, 18);
  ctx.fill();
  ctx.strokeStyle = '#d9c49a';
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, title, 640, 220, 40, INK, '800', 'center');
  lines.forEach((line, i) => {
    text(ctx, line, 640, 280 + i * 34, 18, '#4a4436', '600', 'center');
  });
  text(ctx, footnote, 640, 500, 15, '#6b6350', '400', 'center');
}

export function render(ctx, state, screen, hoverPlot, time) {
  const season = seasonForDay(state.day);
  ctx.fillStyle = season.ground;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Soft sun and drifting clouds for a garden feel.
  circle(ctx, 1180, 110, 34, 'rgba(255,210,62,0.85)');
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ellipse(ctx, 240 + Math.sin(time * 0.2) * 20, 92, 52, 16, 'rgba(255,255,255,0.75)');
  ellipse(ctx, 620 + Math.cos(time * 0.15) * 24, 84, 44, 14, 'rgba(255,255,255,0.75)');
  if (state.weather === 'rainy') {
    ctx.strokeStyle = 'rgba(120,160,200,0.6)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 24; i += 1) {
      const rx = (i * 53 + time * 120) % VIEW.width;
      const ry = (i * 97 + time * 260) % 620;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 6, ry + 14);
      ctx.stroke();
    }
  }

  drawTopBar(ctx, state);
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 6; col += 1) {
      const index = row * 6 + col;
      const hovered = hoverPlot !== null && hoverPlot.col === col && hoverPlot.row === row;
      drawPlot(ctx, state.plots[index], col, row, time, hovered);
    }
  }
  drawPond(ctx, time);
  drawGardener(ctx, state.gardener, state.plantMode ? 'hand' : state.tool, time);
  // Watering splashes and puffs from the last action.
  for (const fx of state.fx ?? []) {
    const age = fx.age;
    if (fx.kind === 'water') {
      for (let i = 0; i < 5; i += 1) {
        circle(ctx, fx.x - 14 + i * 7, fx.y - age * 30 + Math.sin(i * 3) * 3, 3, 'rgba(126,200,227,0.9)');
      }
    } else if (fx.kind === 'poof') {
      circle(ctx, fx.x, fx.y - age * 10, 10 + age * 14, 'rgba(255,255,255,0.5)');
    }
  }
  drawPanel(ctx, state);
  drawBottomBar(ctx, state);

  if (screen === SCREEN_TITLE) {
    drawOverlay(
      ctx,
      'Marigold Hollow',
      [
        'A pocket garden, four invented crops, one year of seasons.',
        'Till beds, sow seeds, water them daily, harvest when ripe.',
        'Sell the harvest, beat the 150-coin goal before Summer ends.',
      ],
      'Click or press Enter to start  ·  WASD / arrows to walk  ·  Space to use your tool',
    );
  } else if (screen === SCREEN_OVER) {
    drawOverlay(
      ctx,
      'The Year Is Done',
      [
        `You earned ${state.earned} coins and harvested ${state.harvestedCount} crops.`,
        state.goalMet ? 'You met the Summer goal — the village eats well!' : `The ${GOAL_COINS}-coin Summer goal slipped away this year.`,
        'Press R to plant a new year.',
      ],
      'Thanks for playing Marigold Hollow.',
    );
  }
}
