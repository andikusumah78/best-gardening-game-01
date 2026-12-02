// Marigold Hollow — the garden's state and its rules.
// A plot is untilled grass, tilled soil, or soil holding one crop at a growth
// progress from 0 (just sown) to 1 (ripe). Water is spent by hand and carries
// between days only as wet soil: a watered crop grows overnight, a dry one waits.

import {
  CROPS,
  CROP_ORDER,
  DAYS_PER_YEAR,
  FAVOURED_GROWTH_BONUS,
  GARDEN,
  GOAL_COINS,
  GOAL_DEADLINE_DAY,
  STARTING_COINS,
  STARTING_SEEDS,
  WATER_TANK_MAX,
  WEATHERS,
  seasonForDay,
} from './config.js';
import { mulberry32, pick } from './random.js';

export const STAGE_COUNT = 4; // seed, sprout, growing, ripe

export function emptyPlot() {
  return { tilled: false, crop: null, progress: 0, watered: false };
}

export function newGame(seed = 1) {
  const rng = mulberry32(seed);
  const plots = [];
  for (let i = 0; i < GARDEN.cols * GARDEN.rows; i += 1) plots.push(emptyPlot());
  return {
    seed,
    rng,
    day: 1,
    coins: STARTING_COINS,
    water: WATER_TANK_MAX,
    weather: 'sunny',
    plots,
    seeds: { ...STARTING_SEEDS },
    harvest: { sunpetal: 0, cloudcarrot: 0, moonmelon: 0, emberpepper: 0 },
    selectedCrop: 'sunpetal',
    tool: 'can',
    plantMode: false,
    gardener: { x: 480, y: 600, face: 1 },
    earned: 0,
    harvestedCount: 0,
    plantedCount: 0,
    message: 'Welcome to Marigold Hollow! Till a bed, plant a seed, water it daily.',
    messageAge: 0,
    started: false,
    over: false,
    goalMet: false,
    muted: false,
  };
}

export function seasonName(state) {
  return seasonForDay(state.day).name;
}

export function growthStage(plot) {
  if (!plot.crop) return -1;
  if (plot.progress >= 1) return STAGE_COUNT - 1;
  return Math.min(STAGE_COUNT - 2, Math.floor(plot.progress * STAGE_COUNT));
}

export function isRipe(plot) {
  return plot.crop !== null && plot.progress >= 1;
}

export function ripeCount(state) {
  return state.plots.filter(isRipe).length;
}

export function setMessage(state, text) {
  state.message = text;
  state.messageAge = 0;
}

export function tillPlot(state, index) {
  const plot = state.plots[index];
  if (!plot || plot.tilled) return false;
  plot.tilled = true;
  setMessage(state, 'Bed tilled — rich dark soil, ready for seed.');
  return true;
}

export function plantSeed(state, index, cropId) {
  const plot = state.plots[index];
  const crop = CROPS[cropId];
  if (!plot || !crop) return false;
  if (!plot.tilled) {
    setMessage(state, 'Till the bed with the hoe first.');
    return false;
  }
  if (plot.crop) {
    setMessage(state, 'Something already grows here.');
    return false;
  }
  if ((state.seeds[cropId] ?? 0) <= 0) {
    setMessage(state, `No ${crop.name} seeds left — buy more from the seed shelf.`);
    return false;
  }
  state.seeds[cropId] -= 1;
  plot.crop = cropId;
  plot.progress = 0;
  plot.watered = false;
  state.plantedCount += 1;
  setMessage(state, `${crop.name} sown. Water it every day and it will grow.`);
  return true;
}

export function waterPlot(state, index) {
  const plot = state.plots[index];
  if (!plot || !plot.tilled) {
    setMessage(state, 'Water belongs on tilled beds, not on the grass.');
    return false;
  }
  if (plot.watered) {
    setMessage(state, 'This bed is already damp today.');
    return false;
  }
  if (state.water <= 0) {
    setMessage(state, 'The can is empty! Refill at the pond (click it).');
    return false;
  }
  state.water -= 1;
  plot.watered = true;
  setMessage(state, plot.crop ? `Watered the ${CROPS[plot.crop].name}.` : 'Bed watered.');
  return true;
}

export function harvestPlot(state, index) {
  const plot = state.plots[index];
  if (!plot || !isRipe(plot)) return false;
  const crop = CROPS[plot.crop];
  state.harvest[plot.crop] += 1;
  state.harvestedCount += 1;
  state.plots[index] = emptyPlot();
  state.plots[index].tilled = true;
  setMessage(state, `Harvested a ${crop.name}! Sell it from the harvest basket.`);
  return true;
}

export function refillWater(state) {
  if (state.water >= WATER_TANK_MAX) {
    setMessage(state, 'The can is already full.');
    return false;
  }
  state.water = WATER_TANK_MAX;
  setMessage(state, 'Can refilled at the pond — cold and full.');
  return true;
}

export function buySeed(state, cropId) {
  const crop = CROPS[cropId];
  if (!crop) return false;
  if (state.coins < crop.seedPrice) {
    setMessage(state, `A ${crop.name} seed costs ${crop.seedPrice} coins — you have ${state.coins}.`);
    return false;
  }
  state.coins -= crop.seedPrice;
  state.seeds[cropId] = (state.seeds[cropId] ?? 0) + 1;
  setMessage(state, `Bought a ${crop.name} seed for ${crop.seedPrice} coins.`);
  return true;
}

export function sellHarvest(state) {
  let total = 0;
  let count = 0;
  for (const id of CROP_ORDER) {
    const n = state.harvest[id] ?? 0;
    if (n > 0) {
      total += n * CROPS[id].sellPrice;
      count += n;
      state.harvest[id] = 0;
    }
  }
  if (count === 0) {
    setMessage(state, 'Nothing to sell yet — harvest a ripe crop first.');
    return false;
  }
  state.coins += total;
  state.earned += total;
  if (!state.goalMet && state.earned >= GOAL_COINS && state.day <= GOAL_DEADLINE_DAY) {
    state.goalMet = true;
    setMessage(state, `Sold ${count} crops for ${total} coins — GOAL MET! ${GOAL_COINS} coins before Summer ends.`);
  } else {
    setMessage(state, `Sold ${count} crops for ${total} coins.`);
  }
  return true;
}

// One night passes: watered crops grow (faster in their favoured season),
// rain waters every tilled bed for free, the can gains a little back.
export function advanceDay(state) {
  if (state.over) return;
  const season = seasonForDay(state.day).name;
  let grew = 0;
  for (const plot of state.plots) {
    if (!plot.crop) continue;
    const rained = state.weather === 'rainy';
    if (plot.watered || rained) {
      const crop = CROPS[plot.crop];
      const bonus = crop.favouredSeason === season ? FAVOURED_GROWTH_BONUS : 0;
      const rate = (1 + bonus) / crop.days;
      plot.progress = Math.min(1, plot.progress + rate);
      grew += 1;
    }
    plot.watered = false;
  }
  state.day += 1;
  state.water = Math.min(WATER_TANK_MAX, state.water + 4);
  state.weather = pick(state.rng, WEATHERS);
  if (state.day > DAYS_PER_YEAR) {
    state.over = true;
    setMessage(state, `The year is done! You earned ${state.earned} coins and harvested ${state.harvestedCount} crops.`);
  } else {
    const seasonNow = seasonForDay(state.day).name;
    const note = seasonNow !== season ? ` ${seasonNow} has arrived!` : '';
    setMessage(state, `Day ${state.day} — ${state.weather} morning.${note} ${grew} crop${grew === 1 ? '' : 's'} grew overnight.`);
  }
}

// Use the currently selected tool on a plot. Returns true when something happened.
export function useToolOnPlot(state, index) {
  if (state.tool === 'hoe') return tillPlot(state, index);
  if (state.tool === 'can') return waterPlot(state, index);
  if (state.tool === 'hand') return harvestPlot(state, index);
  return false;
}

export function plantSelectedOnPlot(state, index) {
  return plantSeed(state, index, state.selectedCrop);
}
