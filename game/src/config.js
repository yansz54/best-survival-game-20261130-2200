// ASHFALL VALE — tuning constants. One place for every number the game balances on,
// so a balance pass touches this file and nothing else.
export const TILE = 32;
export const WORLD_TILES = 96; // 96 x 96 tiles, 3072 x 3072 px of vale to survive in
export const WORLD_PX = WORLD_TILES * TILE;

export const DAY_LENGTH_S = 180; // one full day/night cycle, in real seconds
export const NIGHT_START = 0.55; // time-of-day fraction where the dark begins
export const NIGHT_END = 0.95; // fraction where dawn breaks again

export const PLAYER_SPEED = 175; // px per second on foot
export const PLAYER_SPRINT = 265; // px per second while Shift is held
export const PLAYER_RADIUS = 13;

export const STATS = {
  healthMax: 100,
  hungerMax: 100,
  thirstMax: 100,
  warmthMax: 100,
  staminaMax: 100,
  // drains per second
  hungerDrain: 100 / 260,
  thirstDrain: 100 / 340,
  warmthDrainNight: 100 / 130,
  warmthDrainRain: 100 / 90,
  warmthGainFire: 26, // per second standing near a campfire
  warmthGainShelter: 14, // per second inside a shelter at night
  staminaDrainSprint: 22,
  staminaRegen: 13,
  healthRegenFed: 2.2, // per second while fed and watered
  healthDrainStarving: 1.6,
  healthDrainFreezing: 2.4,
  healthDrainThirsty: 1.2,
};

export const ITEMS = {
  wood: { name: 'Wood', short: 'Wood', icon: '🪵', color: '#8a5a2b', desc: 'Pine logs. Fuel, building, tool handles.' },
  stone: { name: 'Stone', short: 'Stone', icon: '🪨', color: '#8d8d94', desc: 'Flint-grey stone. Blades, fire rings, walls.' },
  fiber: { name: 'Fiber', short: 'Fiber', icon: '🌾', color: '#c9b458', desc: 'Dry flax fiber. Cordage, torches, bandages.' },
  berry: { name: 'Berries', short: 'Berries', icon: '🫐', color: '#7a4fd0', desc: 'Valeberries. Eat raw (+12 hunger) or cook into a meal.' },
  rawmeat: { name: 'Raw Meat', short: 'Raw Meat', icon: '🥩', color: '#c25b5b', desc: 'Hare or wolf meat. Cook it at a campfire first.' },
  cookedmeat: { name: 'Cooked Meat', short: 'Cooked', icon: '🍖', color: '#a86b3c', desc: 'Fire-roasted meat. +38 hunger, +8 health.' },
  axe: { name: 'Stone Axe', short: 'Axe', icon: '🪓', color: '#b08954', desc: 'Chops trees 3x faster. Also a weapon (18 dmg).' },
  torch: { name: 'Torch', short: 'Torch', icon: '🔥', color: '#ff9a3c', desc: 'Light that pushes the dark back. +warmth at night.' },
  spear: { name: 'Spear', short: 'Spear', icon: '🔱', color: '#c7a15a', desc: 'Reach weapon. 26 damage, keeps wolves at arm’s length.' },
  campfire: { name: 'Campfire', short: 'Fire', icon: '🔥', color: '#ff7a2f', desc: 'Place it to cook, warm up and keep wolves wary.' },
  shelter: { name: 'Shelter', short: 'Shelter', icon: '⛺', color: '#7d9b6a', desc: 'A lean-to. Sleep off the night, regain warmth.' },
  bandage: { name: 'Bandage', short: 'Bandage', icon: '🩹', color: '#e8e0c8', desc: 'Stops bleeding. +25 health right away.' },
  knife: { name: 'Stone Knife', short: 'Knife', icon: '🔪', color: '#9aa0a8', desc: 'Skins and slices. +1 yield from every gather.' },
};

// Every craftable, in the order the crafting panel lists them.
export const RECIPES = [
  { id: 'axe', needs: { wood: 3, stone: 2 }, makes: 'axe', count: 1, note: 'Chop 3x faster' },
  { id: 'torch', needs: { wood: 1, fiber: 1 }, makes: 'torch', count: 1, note: 'Light + warmth' },
  { id: 'knife', needs: { stone: 1, fiber: 1 }, makes: 'knife', count: 1, note: '+1 gather yield' },
  { id: 'spear', needs: { wood: 2, stone: 2, fiber: 1 }, makes: 'spear', count: 1, note: '26 dmg, long reach' },
  { id: 'campfire', needs: { wood: 5, stone: 3 }, makes: 'campfire', count: 1, note: 'Cook + warm + ward' },
  { id: 'shelter', needs: { wood: 8, fiber: 4 }, makes: 'shelter', count: 1, note: 'Sleep the night away' },
  { id: 'bandage', needs: { fiber: 2, berry: 1 }, makes: 'bandage', count: 1, note: '+25 health' },
  { id: 'cookedmeat', needs: { rawmeat: 1 }, makes: 'cookedmeat', count: 1, note: 'Needs a lit campfire', needsFire: true },
];

export const GATHER = {
  tree: { hp: 3, yield: { wood: 2 }, axeBonus: 2, label: 'Chop pine' },
  rock: { hp: 4, yield: { stone: 2 }, axeBonus: 1, label: 'Mine stone' },
  bush: { hp: 1, yield: { berry: 3 }, axeBonus: 0, label: 'Pick berries' },
  flax: { hp: 1, yield: { fiber: 2 }, axeBonus: 0, label: 'Pull flax' },
};

export const WOLF = {
  hp: 55, speed: 132, damage: 9, attackRange: 30, aggroRange: 340,
  nightBonus: 1.35, meatDrop: 2, xp: 25,
};
export const HARE = { hp: 12, speed: 150, fleeRange: 130, meatDrop: 1, xp: 10 };

export const QUESTS = [
  { id: 'wood5', text: 'Gather 5 wood', check: (s) => s.gathered.wood >= 5 },
  { id: 'axe', text: 'Craft a Stone Axe', check: (s) => s.crafted.axe >= 1 },
  { id: 'fire', text: 'Build a Campfire', check: (s) => s.built.campfire >= 1 },
  { id: 'meal', text: 'Cook a meal at the fire', check: (s) => s.crafted.cookedmeat >= 1 },
  { id: 'night3', text: 'Survive to Day 3', check: (s) => s.day >= 3 },
];

export const COLORS = {
  grass: ['#5d8a3c', '#5a873b', '#5f8c3e', '#588539'],
  forestFloor: ['#476b2e', '#456a2d', '#48702f'],
  sand: ['#c9b078', '#c6ad74', '#cbb37c'],
  waterDeep: '#1d4e6b',
  waterShallow: '#2e6f8e',
  rockGround: '#7d7a72',
  nightOverlay: 'rgba(8, 12, 38, 0.72)',
  duskOverlay: 'rgba(214, 96, 32, 0.20)',
};
