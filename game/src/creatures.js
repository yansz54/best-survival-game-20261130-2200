// The creatures of ASHFALL VALE: grey wolves that hunt after dark, and snowhares
// that bolt at a footstep. Wolves circle the firelight but never enter it; hares
// are dinner if you can catch one. Both are simple state machines: idle, chase,
// flee, hurt — nothing they do needs the network.
import { WOLF, HARE } from './config.js';
import { isWalkable } from './world.js';
import { isNight } from './time.js';

export function spawnWolf(game, x, y) {
  game.creatures.push({
    kind: 'wolf', x, y, hp: WOLF.hp, maxHp: WOLF.hp,
    speed: WOLF.speed * (0.9 + game.rng.next() * 0.25),
    state: 'hunt', attackCd: 0, hurtT: 0, fleeT: 0, wanderA: game.rng.next() * Math.PI * 2,
    bob: game.rng.next() * 10,
  });
}

export function spawnHare(game, x, y) {
  game.creatures.push({
    kind: 'hare', x, y, hp: HARE.hp, maxHp: HARE.hp,
    speed: HARE.speed, state: 'graze', attackCd: 0, hurtT: 0, fleeT: 0,
    wanderA: game.rng.next() * Math.PI * 2, bob: game.rng.next() * 10,
  });
}

function stepMove(game, c, dx, dy) {
  const nx = c.x + dx;
  const ny = c.y + dy;
  if (isWalkable(game.world, nx, c.y)) c.x = nx;
  if (isWalkable(game.world, c.x, ny)) c.y = ny;
}

export function updateCreatures(game, dt) {
  const { player, clock } = game;
  const night = isNight(clock);
  for (const c of game.creatures) {
    if (c.hp <= 0) continue;
    c.hurtT = Math.max(0, c.hurtT - dt);
    c.attackCd = Math.max(0, c.attackCd - dt);
    c.fleeT = Math.max(0, c.fleeT - dt);
    const dx = player.x - c.x;
    const dy = player.y - c.y;
    const dist = Math.hypot(dx, dy) || 1;

    if (c.kind === 'wolf') {
      const speed = c.speed * (night ? WOLF.nightBonus : 0.85);
      const nearFire = game.fires.some((f) => Math.hypot(f.x - c.x, f.y - c.y) < 95);
      if (c.fleeT > 0) {
        // Fleeing a swing: run straight away from the player.
        stepMove(game, c, (-dx / dist) * speed * 1.2 * dt, (-dy / dist) * speed * 1.2 * dt);
      } else if (dist < WOLF.aggroRange && !player.dead) {
        if (nearFire && dist < 130) {
          // Wolves circle the firelight, they do not walk into it.
          const ta = Math.atan2(dy, dx) + Math.PI / 2;
          stepMove(game, c, Math.cos(ta) * speed * 0.5 * dt, Math.sin(ta) * speed * 0.5 * dt);
        } else if (dist < WOLF.attackRange) {
          if (c.attackCd <= 0) {
            c.attackCd = 1.1;
            player.hp = Math.max(0, player.hp - WOLF.damage);
            player.hurtT = 0.4;
            game.audio.play('bite');
            game.addFloat(`-${WOLF.damage}`, player.x, player.y - 26, '#ff6b6b');
            game.particles.burst(player.x, player.y, 6, '#ff6b6b');
            if (player.hp <= 0) { player.dead = true; }
          }
        } else {
          stepMove(game, c, (dx / dist) * speed * dt, (dy / dist) * speed * dt);
        }
      } else {
        // Out of range: drift and sniff around.
        c.wanderA += (game.rng.next() - 0.5) * 2 * dt;
        stepMove(game, c, Math.cos(c.wanderA) * speed * 0.3 * dt, Math.sin(c.wanderA) * speed * 0.3 * dt);
      }
    } else {
      // Hare: graze, bolt when the player gets close, freeze when cornered.
      if (c.fleeT > 0 || dist < HARE.fleeRange) {
        c.fleeT = Math.max(c.fleeT, 0.4);
        stepMove(game, c, (-dx / dist) * c.speed * dt, (-dy / dist) * c.speed * dt);
      } else {
        c.wanderA += (game.rng.next() - 0.5) * 1.4 * dt;
        stepMove(game, c, Math.cos(c.wanderA) * 22 * dt, Math.sin(c.wanderA) * 22 * dt);
      }
    }
    c.bob += dt * 6;
  }
  // The dead are swept away by the main loop's filter.
  game.creatures = game.creatures.filter((c) => c.hp > 0);
}

// Night spawns: wolves slip out of the treeline while it is dark, up to a cap that
// grows with the day count. Called once a second by the main loop.
export function nightSpawns(game) {
  if (!isNight(game.clock)) return;
  const wolves = game.creatures.filter((c) => c.kind === 'wolf').length;
  const cap = 2 + Math.min(4, game.clock.day);
  if (wolves >= cap) return;
  const a = game.rng.next() * Math.PI * 2;
  const r = game.rng.range(420, 560);
  const x = game.player.x + Math.cos(a) * r;
  const y = game.player.y + Math.sin(a) * r;
  if (x < 40 || y < 40 || x > 3030 || y > 3030) return;
  if (!isWalkable(game.world, x, y)) return;
  spawnWolf(game, x, y);
  game.addFloat('A wolf howls in the dark…', game.player.x, game.player.y - 60, '#b8c4ff');
  game.audio.play('howl');
}

// A few hares at dawn, so the morning always offers a hunt.
export function dawnHares(game) {
  const hares = game.creatures.filter((c) => c.kind === 'hare').length;
  for (let i = hares; i < 5; i++) {
    const a = game.rng.next() * Math.PI * 2;
    const r = game.rng.range(150, 420);
    spawnHare(game, game.player.x + Math.cos(a) * r, game.player.y + Math.sin(a) * r);
  }
}
