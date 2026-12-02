// Marigold Hollow — tuning, crops, seasons and layout.
// Every number the game balances on lives here, so the rules can be read at a glance.

export const VIEW = { width: 1280, height: 720 };

export const GARDEN = {
  originX: 36,
  originY: 96,
  cols: 6,
  rows: 4,
  plotWidth: 132,
  plotHeight: 104,
  gapX: 8,
  gapY: 8,
};

export const PANEL = { x: 904, y: 84, width: 352, height: 556 };
export const TOPBAR = { height: 64 };
export const BOTTOMBAR = { y: 648, height: 72 };

// Four invented crops. Each pays off on its own schedule and loves one season,
// so the choice of what to plant now is a real choice, not a decoration.
export const CROPS = {
  sunpetal: {
    id: 'sunpetal',
    name: 'Sunpetal',
    days: 2,
    seedPrice: 2,
    sellPrice: 7,
    favouredSeason: 'Spring',
    flower: '#ffd23e',
    leaf: '#3f9e4d',
    blurb: 'Quick yellow blooms. Loves Spring.',
  },
  cloudcarrot: {
    id: 'cloudcarrot',
    name: 'Cloudcarrot',
    days: 2,
    seedPrice: 3,
    sellPrice: 9,
    favouredSeason: 'Summer',
    flower: '#ff8c42',
    leaf: '#57a773',
    blurb: 'Sweet orange roots. Loves Summer.',
  },
  moonmelon: {
    id: 'moonmelon',
    name: 'Moonmelon',
    days: 3,
    seedPrice: 5,
    sellPrice: 14,
    favouredSeason: 'Summer',
    flower: '#7bd88a',
    leaf: '#2e7d46',
    blurb: 'Fat striped melons. Loves Summer.',
  },
  emberpepper: {
    id: 'emberpepper',
    name: 'Emberpepper',
    days: 4,
    seedPrice: 8,
    sellPrice: 22,
    favouredSeason: 'Autumn',
    flower: '#e8483f',
    leaf: '#c94f2e',
    blurb: 'Slow, hot and pricey. Loves Autumn.',
  },
};

export const CROP_ORDER = ['sunpetal', 'cloudcarrot', 'moonmelon', 'emberpepper'];

// A year is 28 days: four seasons of seven days each.
export const SEASONS = [
  { name: 'Spring', color: '#8fd694', ground: '#79c25f', sky: '#bfe8c9' },
  { name: 'Summer', color: '#ffd23e', ground: '#8fbf4d', sky: '#ffe9a8' },
  { name: 'Autumn', color: '#e8833a', ground: '#b98a4e', sky: '#f6d9a8' },
  { name: 'Winter', color: '#9fc6e8', ground: '#cfd8dc', sky: '#dfeef7' },
];
export const DAYS_PER_SEASON = 7;
export const DAYS_PER_YEAR = 28;

export const STARTING_COINS = 20;
export const STARTING_SEEDS = { sunpetal: 3, cloudcarrot: 2, moonmelon: 1, emberpepper: 0 };
export const WATER_TANK_MAX = 10;
export const GOAL_COINS = 150;
export const GOAL_DEADLINE_DAY = 14; // end of Summer
export const FAVOURED_GROWTH_BONUS = 0.5; // extra growth per watered day in its season

export const WEATHERS = ['sunny', 'cloudy', 'rainy'];
export const WEATHER_LABEL = { sunny: 'Sunny', cloudy: 'Cloudy', rainy: 'Rainy' };

// Tools the player can hold. Seeds are picked from the seed inventory instead.
export const TOOLS = {
  hoe: { id: 'hoe', name: 'Hoe', key: 'Q' },
  can: { id: 'can', name: 'Watering Can', key: 'Q' },
  hand: { id: 'hand', name: 'Harvest Basket', key: 'Q' },
};
export const TOOL_ORDER = ['hoe', 'can', 'hand'];

export function seasonForDay(day) {
  const index = Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
  return SEASONS[index];
}

export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

export function plotRect(col, row) {
  return {
    x: GARDEN.originX + col * (GARDEN.plotWidth + GARDEN.gapX),
    y: GARDEN.originY + row * (GARDEN.plotHeight + GARDEN.gapY),
    w: GARDEN.plotWidth,
    h: GARDEN.plotHeight,
  };
}

export function plotAtPoint(x, y) {
  for (let row = 0; row < GARDEN.rows; row += 1) {
    for (let col = 0; col < GARDEN.cols; col += 1) {
      const r = plotRect(col, row);
      if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return { col, row };
    }
  }
  return null;
}

export function plotIndex(col, row) {
  return row * GARDEN.cols + col;
}
