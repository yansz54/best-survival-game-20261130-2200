// Staged scenes for ASHFALL VALE's screenshots. ?shot=cover|gather|craft|night
// puts the game into a dense, mid-action moment — the same seed always stages the
// same scene, so a screenshot is a real render of the game's own code, repeatable
// to the pixel. Nothing here is a mockup: the player, the wolves, the fire and
// the inventory are all live game state.
import { addItem } from './inventory.js';
import { spawnWolf, spawnHare } from './creatures.js';

function stock(game, entries) {
  for (const [id, n] of entries) addItem(game.inv, id, n);
}

function placeTree(game, dx, dy, hp) {
  const t = { tx: 0, ty: 0, x: game.player.x + dx, y: game.player.y + dy, hp, maxHp: 3, kind: 'tree', sway: 1.2 };
  game.world.trees.push(t);
  return t;
}

export function stageShot(game, name) {
  const p = game.player;
  game.ui.showHelp = false;
  game.elapsed = 8; // animations mid-flight, embers already rising
  if (name === 'cover') {
    // Dusk at the camp: fire lit, shelter up, wolves closing in, spear in hand.
    game.clock.t = 0.52;
    game.clock.weather = 'clear';
    p.hp = 88; p.hunger = 64; p.thirst = 71; p.warmth = 82; p.stamina = 74;
    stock(game, [['axe', 1], ['spear', 1], ['torch', 1], ['cookedmeat', 2], ['berry', 5], ['wood', 12], ['stone', 8], ['fiber', 6], ['rawmeat', 2]]);
    game.inv.selected = 1; // spear in hand
    game.fires.push({ x: p.x + 70, y: p.y + 24 });
    game.shelters.push({ x: p.x - 150, y: p.y - 52 });
    spawnWolf(game, p.x + 205, p.y - 68);
    spawnWolf(game, p.x + 248, p.y + 92);
    spawnHare(game, p.x - 190, p.y + 70);
    placeTree(game, -90, -70, 1); // a pine nearly felled, damage bar showing
    // A denser camp clearing so the cover reads at a glance, even shrunken.
    placeTree(game, 180, -120, 3);
    placeTree(game, -220, 90, 3);
    placeTree(game, 300, 40, 3);
    game.world.bushes.push({ tx: 0, ty: 0, x: p.x + 150, y: p.y + 110, hp: 1, maxHp: 1, kind: 'bush', sway: 0.7 });
    game.world.bushes.push({ tx: 0, ty: 0, x: p.x - 260, y: p.y - 20, hp: 1, maxHp: 1, kind: 'bush', sway: 1.9 });
    game.world.rocks.push({ tx: 0, ty: 0, x: p.x - 180, y: p.y + 130, hp: 4, maxHp: 4, kind: 'rock', sway: 0 });
    game.creatures.find((c) => c.kind === 'wolf').hp = 37; // the near wolf is already hurt
    game.stats.gathered = { wood: 12, stone: 8, fiber: 6, berry: 5 };
    game.stats.crafted = { axe: 1, torch: 1, spear: 1 };
    game.stats.built = { campfire: 1, shelter: 1 };
    game.stats.kills = 1;
    game.stats.xp = 125;
    p.swingT = 0.15; p.swingCd = 0.2;
    game.addFloat('+2 Wood', p.x - 90, p.y - 96, '#a8e063');
    game.addFloat('-18', p.x + 205, p.y - 92, '#ffd166');
    game.particles.burst(p.x + 70, p.y + 10, 8, '#ff9a3c');
  } else if (name === 'gather') {
    // Morning work: the axe is mid-swing on a pine, berries and flax in reach.
    game.clock.t = 0.18;
    game.clock.weather = 'clear';
    p.hp = 96; p.hunger = 82; p.thirst = 88; p.warmth = 90; p.stamina = 81;
    stock(game, [['axe', 1], ['wood', 6], ['stone', 3], ['berry', 2], ['fiber', 2]]);
    game.inv.selected = 0; // axe in hand
    placeTree(game, 46, -12, 1);
    game.world.bushes.push({ tx: 0, ty: 0, x: p.x - 120, y: p.y + 42, hp: 1, maxHp: 1, kind: 'bush', sway: 0.4 });
    game.world.flax.push({ tx: 0, ty: 0, x: p.x + 150, y: p.y + 62, hp: 1, maxHp: 1, kind: 'flax', sway: 2.1 });
    game.world.rocks.push({ tx: 0, ty: 0, x: p.x - 62, y: p.y - 92, hp: 4, maxHp: 4, kind: 'rock', sway: 0 });
    spawnHare(game, p.x + 205, p.y - 82);
    game.stats.gathered = { wood: 6, stone: 3, berry: 2, fiber: 2 };
    p.swingT = 0.16; p.swingCd = 0.2;
    game.addFloat('+2 Wood', p.x + 46, p.y - 40, '#a8e063');
    game.addFloat('Chop!', p.x + 46, p.y - 58, '#e8e0c8');
  } else if (name === 'craft') {
    // Night at the fire, crafting open: spear on the bench, a wolf at the light's edge.
    game.clock.t = 0.62;
    game.clock.weather = 'clear';
    p.hp = 74; p.hunger = 52; p.thirst = 66; p.warmth = 68; p.stamina = 70;
    stock(game, [['torch', 1], ['axe', 1], ['wood', 9], ['stone', 6], ['fiber', 5], ['berry', 3]]);
    game.inv.selected = 0; // torch in hand, wide light
    game.fires.push({ x: p.x + 62, y: p.y + 14 });
    game.shelters.push({ x: p.x - 142, y: p.y + 34 });
    spawnWolf(game, p.x + 285, p.y - 44);
    game.ui.craftOpen = true;
    game.ui.selectedRecipe = 3; // Spear highlighted
    game.stats.gathered = { wood: 9, stone: 6, fiber: 5 };
    game.stats.crafted = { axe: 1, torch: 1 };
    game.stats.built = { campfire: 1 };
    game.stats.xp = 90;
    game.particles.burst(p.x + 62, p.y, 8, '#ff9a3c');
  } else if (name === 'night') {
    // Deep night, three wolves in, spear swinging, the fire the only safe ground.
    game.clock.t = 0.78;
    game.clock.weather = 'clear';
    p.hp = 62; p.hunger = 41; p.thirst = 55; p.warmth = 58; p.stamina = 60;
    stock(game, [['spear', 1], ['torch', 1], ['cookedmeat', 2], ['wood', 4], ['bandage', 1]]);
    game.inv.selected = 0; // spear in hand
    game.fires.push({ x: p.x + 52, y: p.y + 32 });
    game.shelters.push({ x: p.x - 122, y: p.y - 62 });
    spawnWolf(game, p.x + 142, p.y - 52);
    spawnWolf(game, p.x + 182, p.y + 72);
    spawnWolf(game, p.x - 162, p.y - 92);
    game.creatures.find((c) => c.kind === 'wolf').hp = 29; // the nearest wolf is hurt
    // A denser night clearing: pines and bushes inside the firelight.
    placeTree(game, 220, -130, 3);
    placeTree(game, -240, 60, 3);
    placeTree(game, -300, -110, 3);
    game.world.bushes.push({ tx: 0, ty: 0, x: p.x + 250, y: p.y + 120, hp: 1, maxHp: 1, kind: 'bush', sway: 1.1 });
    game.world.rocks.push({ tx: 0, ty: 0, x: p.x + 280, y: p.y - 60, hp: 4, maxHp: 4, kind: 'rock', sway: 0 });
    game.stats.gathered = { wood: 14, stone: 9, fiber: 7 };
    game.stats.crafted = { axe: 1, spear: 1, torch: 1 };
    game.stats.built = { campfire: 1, shelter: 1 };
    game.stats.kills = 2;
    game.stats.xp = 210;
    p.swingT = 0.15; p.swingCd = 0.2;
    game.addFloat('-26', p.x + 142, p.y - 78, '#ffd166');
    game.addFloat('Night 2 — hold the fire!', p.x, p.y - 64, '#b8c4ff');
    game.particles.burst(p.x + 52, p.y + 18, 8, '#ff9a3c');
  }
  // After staging, the camera snaps to the player before the first frame.
  game.camera.x = p.x - game.viewW / 2;
  game.camera.y = p.y - game.viewH / 2;
}
