// The survivor of ASHFALL VALE: movement, gathering, fighting, eating, warming —
// and the five numbers that decide whether they see another dawn. Every action
// spends something: a swing spends stamina, a night spends warmth, a missed meal
// spends health. Survival is choosing what to spend.
import { TILE, WORLD_PX, PLAYER_SPEED, PLAYER_SPRINT, PLAYER_RADIUS, STATS, GATHER, WOLF } from './config.js';
import { isWalkable, nearestGatherable } from './world.js';
import { addItem, removeItem, countItem, selectedItem } from './inventory.js';
import { moveVector } from './input.js';
import { isNight } from './time.js';

export function createPlayer(world) {
  return {
    x: world.spawn.x, y: world.spawn.y,
    vx: 0, vy: 0, facing: 1, // 1 right, -1 left
    hp: STATS.healthMax, hunger: STATS.hungerMax, thirst: STATS.thirstMax,
    warmth: STATS.warmthMax, stamina: STATS.staminaMax,
    swingT: 0, swingCd: 0, hurtT: 0, // animation + cooldown timers
    swingKind: 'chop',
    nearFire: false, inShelter: false,
    hasTorch: false,
    dead: false, deadT: 0,
  };
}

// Weapon damage of the item in hand: axe 18, spear 26, knife 10, bare hands 6.
export function weaponDamage(inv) {
  const hand = selectedItem(inv);
  if (hand === 'spear') return 26;
  if (hand === 'axe') return 18;
  if (hand === 'knife') return 10;
  return 6;
}

export function weaponReach(inv) {
  return selectedItem(inv) === 'spear' ? 74 : 52;
}

function tryMove(player, world, dx, dy) {
  const nx = player.x + dx;
  const ny = player.y + dy;
  const r = PLAYER_RADIUS;
  if (isWalkable(world, nx + Math.sign(dx) * r, player.y) || dx === 0) player.x = nx;
  if (isWalkable(world, player.x, ny + Math.sign(dy) * r) || dy === 0) player.y = ny;
  player.x = Math.max(r, Math.min(WORLD_PX - r, player.x));
  player.y = Math.max(r, Math.min(WORLD_PX - r, player.y));
}

export function updatePlayer(player, game, dt) {
  const { input, world, inv } = game;
  if (player.dead) { player.deadT += dt; return; }

  // --- movement ---
  const mv = moveVector(input);
  const sprinting = (input.keys.has('Shift')) && player.stamina > 1 && (mv.x !== 0 || mv.y !== 0);
  const speed = sprinting ? PLAYER_SPRINT : PLAYER_SPEED;
  tryMove(player, world, mv.x * speed * dt, mv.y * speed * dt);
  if (mv.x !== 0) player.facing = mv.x > 0 ? 1 : -1;
  player.vx = mv.x * speed;
  player.vy = mv.y * speed;
  if (sprinting) player.stamina = Math.max(0, player.stamina - STATS.staminaDrainSprint * dt);
  else player.stamina = Math.min(STATS.staminaMax, player.stamina + STATS.staminaRegen * dt);

  // --- timers ---
  player.swingT = Math.max(0, player.swingT - dt);
  player.swingCd = Math.max(0, player.swingCd - dt);
  player.hurtT = Math.max(0, player.hurtT - dt);

  // --- fire + shelter proximity (recomputed by the game each frame) ---
  const nearFire = game.nearFire;
  const inShelter = game.inShelter;

  // --- stats ---
  player.hunger = Math.max(0, player.hunger - STATS.hungerDrain * dt);
  player.thirst = Math.max(0, player.thirst - STATS.thirstDrain * dt);
  const night = isNight(game.clock);
  const raining = game.clock.weather === 'rain';
  if (night || raining) {
    const drain = (night ? STATS.warmthDrainNight : 0) + (raining ? STATS.warmthDrainRain : 0);
    player.warmth = Math.max(0, player.warmth - drain * dt * (nearFire || inShelter ? 0.25 : 1));
  }
  if (nearFire) player.warmth = Math.min(STATS.warmthMax, player.warmth + STATS.warmthGainFire * dt);
  if (inShelter && night) player.warmth = Math.min(STATS.warmthMax, player.warmth + STATS.warmthGainShelter * dt);
  if (!night && !raining) player.warmth = Math.min(STATS.warmthMax, player.warmth + 6 * dt);

  const fed = player.hunger > 50 && player.thirst > 50;
  if (fed && player.hp < STATS.healthMax) player.hp = Math.min(STATS.healthMax, player.hp + STATS.healthRegenFed * dt);
  if (player.hunger <= 0) player.hp -= STATS.healthDrainStarving * dt;
  if (player.thirst <= 0) player.hp -= STATS.healthDrainThirsty * dt;
  if (player.warmth <= 0) player.hp -= STATS.healthDrainFreezing * dt;
  if (player.hp <= 0) {
    player.hp = 0;
    player.dead = true;
    game.addFloat('You did not survive the vale…', player.x, player.y - 30, '#ff6b6b');
  }

  // --- hotbar keys 1-5 ---
  for (let i = 1; i <= 5; i++) {
    if (input.pressed.has(String(i))) inv.selected = i - 1;
  }
  // --- eat / use the selected consumable with E or right-side key ---
  if (input.pressed.has('e')) useSelected(player, game);
  if (input.pressed.has('q')) game.ui.craftOpen = !game.ui.craftOpen;
  if (input.pressed.has('m')) game.audio.toggleMute();

  // --- click: gather or strike toward the cursor ---
  if (input.mouse.clicked && player.swingCd <= 0) swingAt(player, game);
}

function useSelected(player, game) {
  const { inv } = game;
  const hand = selectedItem(inv);
  if (hand === 'berry') {
    if (removeItem(inv, 'berry', 1) === 1) {
      player.hunger = Math.min(STATS.hungerMax, player.hunger + 12);
      game.audio.play('eat');
      game.addFloat('+12 Hunger', player.x, player.y - 26, '#ffb347');
    }
  } else if (hand === 'cookedmeat') {
    if (removeItem(inv, 'cookedmeat', 1) === 1) {
      player.hunger = Math.min(STATS.hungerMax, player.hunger + 38);
      player.hp = Math.min(STATS.healthMax, player.hp + 8);
      game.audio.play('eat');
      game.addFloat('+38 Hunger  +8 Health', player.x, player.y - 26, '#ffb347');
    }
  } else if (hand === 'bandage') {
    if (removeItem(inv, 'bandage', 1) === 1) {
      player.hp = Math.min(STATS.healthMax, player.hp + 25);
      game.audio.play('heal');
      game.addFloat('+25 Health', player.x, player.y - 26, '#7dff8a');
    }
  }
}

// One swing: hits the nearest gatherable or creature within reach, toward the mouse.
export function swingAt(player, game) {
  const { inv, world } = game;
  player.swingCd = 0.38;
  player.swingT = 0.22;
  const mx = game.input.mouse.worldX;
  const my = game.input.mouse.worldY;
  const ang = Math.atan2(my - player.y, mx - player.x);
  player.facing = Math.cos(ang) >= 0 ? 1 : -1;
  const reach = weaponReach(inv);
  const hx = player.x + Math.cos(ang) * reach;
  const hy = player.y + Math.sin(ang) * reach;

  // Creatures first: a wolf or hare inside the swing arc takes the hit.
  for (const c of game.creatures) {
    if (c.hp <= 0) continue;
    const d = Math.hypot(c.x - hx, c.y - hy);
    if (d < 30) {
      const dmg = weaponDamage(inv);
      c.hp -= dmg;
      c.hurtT = 0.25;
      c.fleeT = c.kind === 'hare' ? 1.5 : 0;
      game.audio.play('hit');
      game.addFloat(`-${dmg}`, c.x, c.y - 20, '#ffd166');
      game.stats.hits += 1;
      if (c.hp <= 0) killCreature(game, c);
      return;
    }
  }
  // Then the nearest gatherable within reach.
  const target = nearestGatherable(world, hx, hy, 46);
  if (target) {
    const spec = GATHER[target.kind];
    const hasAxe = countItem(inv, 'axe') > 0;
    const knife = countItem(inv, 'knife') > 0;
    let hits = 1;
    if (target.kind === 'tree' && hasAxe) hits = 3;
    if (target.kind === 'rock' && hasAxe) hits = 2;
    target.hp -= hits;
    player.swingKind = 'chop';
    game.audio.play(target.kind === 'tree' ? 'chop' : 'mine');
    game.addFloat('-' + hits, target.x, target.y - 18, '#e8e0c8');
    if (target.hp <= 0) {
      const bonus = knife ? 1 : 0;
      for (const [id, n] of Object.entries(spec.yield)) {
        const got = addItem(inv, id, n + bonus);
        game.addFloat(`+${got} ${id}`, target.x, target.y - 34, '#a8e063');
        game.stats.gathered[id] = (game.stats.gathered[id] || 0) + got;
      }
      game.audio.play('pickup');
      if (target.kind === 'bush') game.scheduleRegrow(target, 45);
      if (target.kind === 'flax') game.scheduleRegrow(target, 30);
    }
    return;
  }
  // A swing at nothing still costs a little stamina and makes a sound.
  player.swingKind = 'swing';
  player.stamina = Math.max(0, player.stamina - 2);
}

function killCreature(game, c) {
  const meat = c.kind === 'wolf' ? 2 : 1;
  addItem(game.inv, 'rawmeat', meat);
  game.addFloat(`+${meat} Raw Meat`, c.x, c.y - 34, '#ff9a9a');
  game.stats.kills += 1;
  game.stats.xp += c.kind === 'wolf' ? WOLF.xp : 10;
  game.audio.play('kill');
  game.particles.burst(c.x, c.y, 10, '#c25b5b');
}
