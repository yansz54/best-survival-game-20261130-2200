// ASHFALL VALE — boot + game loop. Builds the whole game state from one seed,
// runs it at the display's refresh rate, and hands the frame to the renderer.
// ?seed=N picks the vale; ?shot=cover|gather|craft|night stages a screenshot scene.
import { WORLD_PX, TILE } from './config.js';
import { generateWorld } from './world.js';
import { createInventory, selectedItem, removeItem, addItem } from './inventory.js';
import { createPlayer, updatePlayer } from './player.js';
import { createClock, tickClock, isNight } from './time.js';
import { createInput, endFrame } from './input.js';
import { createAudio } from './audio.js';
import { updateCreatures, nightSpawns, dawnHares, spawnHare } from './creatures.js';
import { createParticles, drawGame, craftPanelRect } from './render.js';
import { craft, recipeById } from './crafting.js';
import { makeRng } from './random.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(location.search);
const seed = parseInt(params.get('seed') || '7', 10) || 7;
const shot = params.get('shot');

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
resize();
window.addEventListener('resize', resize);

function newGame() {
  const world = generateWorld(seed);
  const game = {
    seed,
    world,
    rng: makeRng(seed ^ 0x51ed),
    clock: createClock(seed),
    player: null,
    inv: createInventory(),
    creatures: [],
    fires: [],
    shelters: [],
    particles: createParticles(),
    floats: [],
    toasts: [],
    stats: { gathered: {}, crafted: {}, built: {}, kills: 0, xp: 0, hits: 0 },
    ui: { craftOpen: false, selectedRecipe: 0, showHelp: true },
    audio: createAudio(),
    input: null,
    camera: { x: 0, y: 0 },
    viewW: window.innerWidth,
    viewH: window.innerHeight,
    elapsed: 0,
    regrow: [],
    nearFire: false,
    inShelter: false,
    userGestured: false,
    spawnT: 0,
    addFloat(text, x, y, color) {
      game.floats.push({ text, x, y, color, t: 1 });
    },
    addToast(text) {
      game.toasts.push({ text, t: 4 });
      if (game.toasts.length > 3) game.toasts.shift();
    },
    scheduleRegrow(obj, seconds) {
      game.regrow.push({ obj, t: seconds });
    },
  };
  game.player = createPlayer(world);
  game.input = createInput(canvas);
  // A few hares graze near spawn at first light.
  for (let i = 0; i < 4; i++) {
    const a = game.rng.next() * Math.PI * 2;
    const r = game.rng.range(180, 420);
    spawnHare(game, world.spawn.x + Math.cos(a) * r, world.spawn.y + Math.sin(a) * r);
  }
  return game;
}

let game = newGame();
if (shot) stageShot(game, shot);

// A read-only handle for play-testing and debugging (the game never writes
// through it): window.__ashfall.player, .inv, .clock, .creatures, .stats.
window.__ashfall = game;

window.addEventListener('keydown', () => { game.userGestured = true; });
window.addEventListener('mousedown', () => { game.userGestured = true; });

function placeSelected(game) {
  const hand = selectedItem(game.inv);
  if (hand !== 'campfire' && hand !== 'shelter') return false;
  const p = game.player;
  const dx = p.facing * 44;
  const x = p.x + dx;
  const y = p.y + 10;
  if (hand === 'campfire') {
    if (game.fires.some((f) => Math.hypot(f.x - x, f.y - y) < 90)) return false;
    if (removeItem(game.inv, 'campfire', 1) !== 1) return false;
    game.fires.push({ x, y });
    game.stats.built.campfire = (game.stats.built.campfire || 0) + 1;
    game.audio.play('build');
    game.addToast('Campfire built — cook and warm up here');
    game.addFloat('Campfire built', x, y - 24, '#ffb347');
  } else {
    if (game.shelters.some((s) => Math.hypot(s.x - x, s.y - y) < 110)) return false;
    if (removeItem(game.inv, 'shelter', 1) !== 1) return false;
    game.shelters.push({ x, y });
    game.stats.built.shelter = (game.stats.built.shelter || 0) + 1;
    game.audio.play('build');
    game.addToast('Shelter built — sleep off the night inside it');
    game.addFloat('Shelter built', x, y - 30, '#7dff8a');
  }
  return true;
}

function craftSelected(game) {
  const rec = recipeById(['axe', 'torch', 'knife', 'spear', 'campfire', 'shelter', 'bandage', 'cookedmeat'][game.ui.selectedRecipe]);
  if (!rec) return;
  const res = craft(game.inv, rec, game.nearFire);
  if (res.ok) {
    game.stats.crafted[rec.makes] = (game.stats.crafted[rec.makes] || 0) + 1;
    game.stats.xp += 15;
    game.audio.play('craft');
    game.addToast(res.why);
  } else {
    game.audio.play('error');
    game.addToast(res.why);
  }
}

let last = performance.now();
let spawnAcc = 0;

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  game.elapsed += dt;
  game.viewW = window.innerWidth;
  game.viewH = window.innerHeight;
  const input = game.input;
  const p = game.player;

  // Mouse position in world coordinates, for swings and panel clicks.
  input.mouse.worldX = input.mouse.x + game.camera.x;
  input.mouse.worldY = input.mouse.y + game.camera.y;

  // The title card dismisses on the first click or keypress — and that input
  // is consumed, so the dismissing click never also swings the axe.
  if (game.ui.showHelp && (input.mouse.clicked || input.pressed.size > 0)) {
    game.ui.showHelp = false;
    input.mouse.clicked = false;
    input.pressed.clear();
  }

  // Crafting panel eats clicks inside it (no swing through the panel).
  if (game.ui.craftOpen && input.mouse.clicked) {
    const r = craftPanelRect(game.viewW, game.viewH);
    const mx = input.mouse.x;
    const my = input.mouse.y;
    if (mx >= r.x && mx <= r.x + r.w && my >= r.y && my <= r.y + r.h) {
      input.mouse.clicked = false;
      const row = Math.floor((my - r.y - 30) / 30);
      if (row >= 0 && row < 8) {
        game.ui.selectedRecipe = row;
        craftSelected(game);
      }
    }
  }
  // Crafting keyboard: arrows move, Enter crafts.
  if (game.ui.craftOpen) {
    if (input.pressed.has('ArrowUp')) game.ui.selectedRecipe = (game.ui.selectedRecipe + 7) % 8;
    if (input.pressed.has('ArrowDown')) game.ui.selectedRecipe = (game.ui.selectedRecipe + 1) % 8;
    if (input.pressed.has('Enter')) craftSelected(game);
  }
  if (input.pressed.has('Escape')) game.ui.craftOpen = false;
  // Placing a campfire or shelter with E.
  if (input.pressed.has('e') && (selectedItem(game.inv) === 'campfire' || selectedItem(game.inv) === 'shelter')) {
    placeSelected(game);
  }
  // Restart after death.
  if (p.dead && input.pressed.has('r')) {
    const keepSeed = game.seed;
    game = newGame();
    game.seed = keepSeed;
  }

  // Clock + its announcements.
  for (const ev of tickClock(game.clock, dt)) {
    if (ev.kind === 'dawn') {
      game.addToast(`Day ${ev.day} — the vale wakes`);
      game.audio.play('dawn');
      dawnHares(game);
    } else if (ev.kind === 'dusk') {
      game.addToast('Dusk — get to your fire');
      game.audio.play('dusk');
    } else if (ev.kind === 'nightfall') {
      game.addToast('Night falls — the wolves are coming');
    } else if (ev.kind === 'weather') {
      game.addToast(ev.weather === 'rain' ? 'Rain moves in — warmth drains faster' : ev.weather === 'fog' ? 'Fog rolls over the vale' : 'The sky clears');
    }
  }

  // Fire + shelter proximity, before the player tick reads it.
  game.nearFire = game.fires.some((f) => Math.hypot(f.x - p.x, f.y - p.y) < 115);
  game.inShelter = game.shelters.some((s) => Math.hypot(s.x - p.x, s.y - p.y) < 70);
  game.audio.setFireNear(game.nearFire && game.userGestured);

  updatePlayer(p, game, dt);
  updateCreatures(game, dt);

  // Wolf spawns, checked once a second.
  spawnAcc += dt;
  if (spawnAcc >= 1) {
    spawnAcc = 0;
    nightSpawns(game);
  }

  // Regrowing bushes and flax.
  for (let i = game.regrow.length - 1; i >= 0; i--) {
    const r = game.regrow[i];
    r.t -= dt;
    if (r.t <= 0) {
      r.obj.hp = r.obj.maxHp;
      game.regrow.splice(i, 1);
    }
  }

  // Floating texts, toasts, particles.
  for (let i = game.floats.length - 1; i >= 0; i--) {
    game.floats[i].t -= dt * 0.7;
    if (game.floats[i].t <= 0) game.floats.splice(i, 1);
  }
  for (let i = game.toasts.length - 1; i >= 0; i--) {
    game.toasts[i].t -= dt;
    if (game.toasts[i].t <= 0) game.toasts.splice(i, 1);
  }
  game.particles.update(dt);
  if (game.nearFire && Math.random() < dt * 6) {
    const f = game.fires[0];
    if (f) game.particles.embers(f.x, f.y - 4);
  }

  // Camera follows the player, clamped to the vale.
  const tx = p.x - game.viewW / 2;
  const ty = p.y - game.viewH / 2;
  game.camera.x += (tx - game.camera.x) * Math.min(1, dt * 6);
  game.camera.y += (ty - game.camera.y) * Math.min(1, dt * 6);
  game.camera.x = Math.max(0, Math.min(WORLD_PX - game.viewW, game.camera.x));
  game.camera.y = Math.max(0, Math.min(WORLD_PX - game.viewH, game.camera.y));

  drawGame(ctx, game, game.viewW, game.viewH);
  endFrame(input);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
