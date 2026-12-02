// Marigold Hollow — screenshot scenes behind ?shot=cover|water|harvest|season.
// Each scene builds a real garden through the same state functions the player
// uses (till, plant, water, harvest), then sets the clock and inventories, so
// every frame is a genuine render of the game's own code, never a mock-up.

import { CROP_ORDER, GARDEN, plotIndex } from './config.js';
import { newGame, plantSeed, setMessage, tillPlot, waterPlot } from './state.js';

function sow(state, col, row, crop, progress, watered) {
  const index = plotIndex(col, row);
  tillPlot(state, index);
  state.seeds[crop] = (state.seeds[crop] ?? 0) + 1;
  plantSeed(state, index, crop);
  state.plots[index].progress = progress;
  state.plots[index].watered = watered;
}

function tillBare(state, col, row) {
  tillPlot(state, plotIndex(col, row));
}

function fillGarden(state) {
  // A full garden at mixed stages: seeds, sprouts, bushes and ripe blooms.
  const plan = [
    [0, 0, 'sunpetal', 1, true],
    [1, 0, 'sunpetal', 0.35, true],
    [2, 0, 'cloudcarrot', 0.62, false],
    [3, 0, 'moonmelon', 0.45, true],
    [4, 0, 'emberpepper', 0.2, true],
    [5, 0, 'sunpetal', 1, true],
    [0, 1, 'cloudcarrot', 0.05, false],
    [1, 1, 'moonmelon', 1, true],
    [2, 1, 'sunpetal', 0.7, true],
    [3, 1, 'emberpepper', 0.55, false],
    [4, 1, 'cloudcarrot', 1, true],
    [5, 1, 'moonmelon', 0.15, true],
    [0, 2, 'emberpepper', 0.85, true],
    [1, 2, 'sunpetal', 0.45, false],
    [2, 2, 'cloudcarrot', 0.3, true],
    [3, 2, 'moonmelon', 0.75, true],
    [4, 2, 'sunpetal', 1, false],
    [5, 2, 'emberpepper', 0.4, true],
    [0, 3, 'cloudcarrot', 1, true],
    [1, 3, 'moonmelon', 0.55, false],
    [2, 3, 'emberpepper', 0.1, true],
    [3, 3, 'sunpetal', 0.8, true],
  ];
  for (const [col, row, crop, progress, watered] of plan) sow(state, col, row, crop, progress, watered);
  tillBare(state, 4, 3);
  tillBare(state, 5, 3);
}

function baseScene(day, weather, coins, earned) {
  const state = newGame(7);
  state.started = true;
  state.day = day;
  state.weather = weather;
  state.coins = coins;
  state.earned = earned;
  state.tool = 'can';
  state.plantMode = false;
  state.gardener.x = 470;
  state.gardener.y = 580;
  state.gardener.face = 1;
  return state;
}

// Build the named scene and return the fresh state. Unknown names fall back
// to the cover scene, so a stray query still shows the game.
export function stageShot(name) {
  if (name === 'water') {
    const state = baseScene(3, 'sunny', 24, 12);
    fillGarden(state);
    state.seeds = { sunpetal: 4, cloudcarrot: 3, moonmelon: 2, emberpepper: 1 };
    state.harvest = { sunpetal: 1, cloudcarrot: 2, moonmelon: 0, emberpepper: 0 };
    state.water = 6;
    state.gardener.x = 560;
    state.gardener.y = 300;
    state.fx = [{ kind: 'water', x: 560, y: 300, age: 0.2 }];
    setMessage(state, 'Watering the Moonmelon bed — damp soil grows overnight.');
    return state;
  }
  if (name === 'harvest') {
    const state = baseScene(10, 'sunny', 58, 64);
    fillGarden(state);
    for (const plot of state.plots) {
      if (plot.crop === 'sunpetal' || plot.crop === 'cloudcarrot') plot.progress = 1;
    }
    state.seeds = { sunpetal: 2, cloudcarrot: 2, moonmelon: 1, emberpepper: 1 };
    state.harvest = { sunpetal: 5, cloudcarrot: 4, moonmelon: 2, emberpepper: 1 };
    state.water = 8;
    state.gardener.x = 300;
    state.gardener.y = 320;
    setMessage(state, 'So much is ripe! Harvest with the basket, then sell it all.');
    return state;
  }
  if (name === 'season') {
    const state = baseScene(17, 'rainy', 96, 112);
    fillGarden(state);
    for (const plot of state.plots) {
      if (plot.crop) plot.watered = true;
    }
    state.seeds = { sunpetal: 1, cloudcarrot: 3, moonmelon: 2, emberpepper: 2 };
    state.harvest = { sunpetal: 2, cloudcarrot: 1, moonmelon: 3, emberpepper: 0 };
    state.water = 10;
    state.goalMet = true;
    state.gardener.x = 620;
    state.gardener.y = 480;
    setMessage(state, 'Autumn rain waters every bed for free — the goal is met!');
    return state;
  }
  // Cover: Spring, Day 3, a full mixed garden, can in hand.
  const state = baseScene(3, 'sunny', 24, 12);
  fillGarden(state);
  state.seeds = { sunpetal: 4, cloudcarrot: 3, moonmelon: 2, emberpepper: 1 };
  state.harvest = { sunpetal: 1, cloudcarrot: 2, moonmelon: 0, emberpepper: 0 };
  state.water = 7;
  setMessage(state, 'Spring Day 3 — beds at every stage, from fresh seed to ripe bloom.');
  return state;
}

export { CROP_ORDER, GARDEN };
