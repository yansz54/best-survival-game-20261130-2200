// World generation for ASHFALL VALE: one seeded vale of 96x96 tiles — meadow, pinewood,
// shore and a cold lake — plus every gatherable standing in it. Pure function of the
// seed: the same seed always grows the same vale.
import { TILE, WORLD_TILES } from './config.js';
import { makeRng } from './random.js';

// Tile kinds: 0 meadow grass, 1 pinewood floor, 2 sand, 3 water, 4 rock ground.
export function generateWorld(seed) {
  const rng = makeRng(seed);
  const W = WORLD_TILES;
  const tiles = new Uint8Array(W * W);
  const shade = new Float32Array(W * W); // per-tile brightness jitter, 0..1

  // A lake in the north-west, a shore of sand around it, rock ground on the high east.
  const lake = { x: W * 0.22, y: W * 0.2, rx: W * 0.16, ry: W * 0.12 };
  for (let y = 0; y < W; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      shade[i] = rng.next();
      const dx = (x - lake.x) / lake.rx;
      const dy = (y - lake.y) / lake.ry;
      const dLake = dx * dx + dy * dy;
      if (dLake < 0.85) tiles[i] = 3; // deep in the lake
      else if (dLake < 1.15) tiles[i] = 2; // sandy shore
      else if (x > W * 0.82 && rng.next() < 0.5) tiles[i] = 4; // rocky east ridge
      else tiles[i] = 0;
    }
  }
  // Pinewood: five dense groves scattered by the seed.
  for (let g = 0; g < 5; g++) {
    const cx = rng.range(8, W - 8);
    const cy = rng.range(8, W - 8);
    const r = rng.range(7, 13);
    for (let y = Math.max(0, cy - r); y < Math.min(W, cy + r); y++) {
      for (let x = Math.max(0, cx - r); x < Math.min(W, cx + r); x++) {
        const d = Math.hypot(x - cx, y - cy);
        if (d < r && tiles[y * W + x] === 0 && rng.next() < 0.85) tiles[y * W + x] = 1;
      }
    }
  }

  const at = (x, y) => tiles[y * W + x];
  const free = (x, y) => x >= 1 && y >= 1 && x < W - 1 && y < W - 1 && at(x, y) !== 3;
  const scatter = (count, kind, minDist) => {
    const out = [];
    let guard = 0;
    while (out.length < count && guard++ < count * 40) {
      const x = rng.int(2, W - 3);
      const y = rng.int(2, W - 3);
      if (!free(x, y)) continue;
      if (kind === 'tree' && at(x, y) === 2) continue; // no pines on the beach
      if (out.some((o) => Math.hypot(o.tx - x, o.ty - y) < minDist)) continue;
      out.push({ tx: x, ty: y, x: (x + 0.5) * TILE, y: (y + 0.5) * TILE, hp: kind === 'tree' ? 3 : kind === 'rock' ? 4 : 1, maxHp: kind === 'tree' ? 3 : kind === 'rock' ? 4 : 1, kind, sway: rng.next() * Math.PI * 2 });
    }
    return out;
  };

  const trees = scatter(150, 'tree', 1);
  const rocks = scatter(46, 'rock', 2);
  const bushes = scatter(34, 'bush', 2);
  const flax = scatter(40, 'flax', 1);

  // Spawn: a clearing near the middle, on dry grass, a short walk from wood and water.
  let spawn = { x: (W / 2) * TILE, y: (W / 2 + 4) * TILE };
  for (let tries = 0; tries < 200; tries++) {
    const x = rng.int(W * 0.35, W * 0.65);
    const y = rng.int(W * 0.4, W * 0.65);
    if (at(x, y) === 0) { spawn = { x: (x + 0.5) * TILE, y: (y + 0.5) * TILE }; break; }
  }

  return { seed, tiles, shade, trees, rocks, bushes, flax, spawn, lake };
}

export function tileAt(world, px, py) {
  const tx = Math.floor(px / TILE);
  const ty = Math.floor(py / TILE);
  if (tx < 0 || ty < 0 || tx >= WORLD_TILES || ty >= WORLD_TILES) return -1;
  return world.tiles[ty * WORLD_TILES + tx];
}

export function isWalkable(world, px, py) {
  const t = tileAt(world, px, py);
  return t !== -1 && t !== 3; // everything but water
}

// Nearest gatherable of any kind within range px of a point, or null.
export function nearestGatherable(world, px, py, range) {
  let best = null;
  let bestD = range;
  for (const list of [world.trees, world.rocks, world.bushes, world.flax]) {
    for (const o of list) {
      if (o.hp <= 0) continue;
      const d = Math.hypot(o.x - px, o.y - py);
      if (d < bestD) { bestD = d; best = o; }
    }
  }
  return best;
}

// Count of living resources, for the HUD's "vale" readout.
export function resourceCounts(world) {
  return {
    trees: world.trees.filter((t) => t.hp > 0).length,
    rocks: world.rocks.filter((t) => t.hp > 0).length,
    bushes: world.bushes.filter((t) => t.hp > 0).length,
    flax: world.flax.filter((t) => t.hp > 0).length,
  };
}
