// Rendering for ASHFALL VALE: the vale itself, its creatures and fires, the night
// that swallows it, and a HUD that shows every survival number at a glance. All
// art is drawn in code — no image files, no fonts to download, nothing to fetch.
import { TILE, WORLD_TILES, COLORS, ITEMS, RECIPES, QUESTS, STATS } from './config.js';
import { isNight, isDusk, daylight, clockLabel, weatherLabel } from './time.js';
import { countItem, HOTBAR_SLOTS } from './inventory.js';

export function createParticles() {
  const list = [];
  return {
    list,
    burst(x, y, n, color) {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const s = 30 + Math.random() * 90;
        list.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 20, t: 0.5 + Math.random() * 0.4, max: 0.9, color, size: 2 + Math.random() * 3 });
      }
    },
    embers(x, y) {
      list.push({ x: x + (Math.random() - 0.5) * 18, y: y - 6, vx: (Math.random() - 0.5) * 12, vy: -30 - Math.random() * 40, t: 0.7, max: 0.7, color: Math.random() < 0.5 ? '#ff9a3c' : '#ffd166', size: 1.5 + Math.random() * 2 });
    },
    update(dt) {
      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i];
        p.t -= dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 40 * dt;
        if (p.t <= 0) list.splice(i, 1);
      }
    },
    draw(ctx, cam) {
      for (const p of list) {
        ctx.globalAlpha = Math.max(0, p.t / p.max);
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - cam.x, p.y - cam.y, p.size, p.size);
      }
      ctx.globalAlpha = 1;
    },
  };
}

// --- world tiles -------------------------------------------------------------

function drawTiles(ctx, game, cam, W, H) {
  const { world, clock } = game;
  const t0 = Math.max(0, Math.floor(cam.x / TILE));
  const t1 = Math.min(WORLD_TILES - 1, Math.ceil((cam.x + W) / TILE));
  const u0 = Math.max(0, Math.floor(cam.y / TILE));
  const u1 = Math.min(WORLD_TILES - 1, Math.ceil((cam.y + H) / TILE));
  const time = game.elapsed;
  for (let ty = u0; ty <= u1; ty++) {
    for (let tx = t0; tx <= t1; tx++) {
      const i = ty * WORLD_TILES + tx;
      const kind = world.tiles[i];
      const sh = world.shade[i];
      const px = tx * TILE - cam.x;
      const py = ty * TILE - cam.y;
      if (kind === 3) {
        // Water: two blues shimmering with the clock.
        const wob = Math.sin(time * 1.4 + tx * 0.7 + ty * 0.9) * 0.5 + 0.5;
        ctx.fillStyle = wob < 0.5 ? COLORS.waterDeep : COLORS.waterShallow;
        ctx.fillRect(px, py, TILE, TILE);
        ctx.fillStyle = 'rgba(255,255,255,0.10)';
        ctx.fillRect(px + ((tx * 7 + ty * 3) % 20), py + 8 + Math.sin(time + tx) * 2, 12, 2);
      } else if (kind === 2) {
        ctx.fillStyle = COLORS.sand[Math.floor(sh * 3) % 3];
        ctx.fillRect(px, py, TILE, TILE);
      } else if (kind === 4) {
        ctx.fillStyle = COLORS.rockGround;
        ctx.fillRect(px, py, TILE, TILE);
        ctx.fillStyle = 'rgba(0,0,0,0.12)';
        ctx.fillRect(px + 6, py + 20, 20, 4);
      } else if (kind === 1) {
        ctx.fillStyle = COLORS.forestFloor[Math.floor(sh * 3) % 3];
        ctx.fillRect(px, py, TILE, TILE);
      } else {
        ctx.fillStyle = COLORS.grass[Math.floor(sh * 4) % 4];
        ctx.fillRect(px, py, TILE, TILE);
        // Grass tufts, deterministic per tile.
        if (sh > 0.72) {
          ctx.strokeStyle = 'rgba(30,60,20,0.5)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(px + 8, py + 22); ctx.lineTo(px + 10, py + 14);
          ctx.moveTo(px + 16, py + 24); ctx.lineTo(px + 16, py + 15);
          ctx.moveTo(px + 24, py + 22); ctx.lineTo(px + 22, py + 14);
          ctx.stroke();
        }
        if (sh > 0.93) {
          ctx.fillStyle = '#e8e0c8';
          ctx.beginPath(); ctx.arc(px + 16, py + 16, 2, 0, 7); ctx.fill();
        }
      }
    }
  }
}

function drawResource(ctx, game, cam, o) {
  const px = o.x - cam.x;
  const py = o.y - cam.y;
  const sway = Math.sin(game.elapsed * 1.2 + o.sway) * 2;
  if (o.kind === 'tree') {
    const h = o.hp / o.maxHp;
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.ellipse(px, py + 12, 16, 5, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#6b4423';
    ctx.fillRect(px - 3, py - 2, 6, 16);
    ctx.fillStyle = h > 0.66 ? '#2f6b2a' : h > 0.33 ? '#3a7a33' : '#4a8a3a';
    ctx.beginPath(); ctx.arc(px + sway, py - 14, 15, 0, 7); ctx.fill();
    ctx.fillStyle = '#35702f';
    ctx.beginPath(); ctx.arc(px - 8 + sway, py - 6, 10, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(px + 8 + sway, py - 6, 10, 0, 7); ctx.fill();
    if (h < 1) {
      ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(px - 12, py - 34, 24, 4);
      ctx.fillStyle = '#e8b13c'; ctx.fillRect(px - 12, py - 34, 24 * h, 4);
    }
  } else if (o.kind === 'rock') {
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.ellipse(px, py + 10, 15, 4, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#8d8d94';
    ctx.beginPath();
    ctx.moveTo(px - 14, py + 8); ctx.lineTo(px - 8, py - 12); ctx.lineTo(px + 6, py - 14);
    ctx.lineTo(px + 15, py + 2); ctx.lineTo(px + 10, py + 10); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#a9a9b0';
    ctx.beginPath(); ctx.moveTo(px - 8, py - 12); ctx.lineTo(px + 6, py - 14); ctx.lineTo(px + 2, py - 2); ctx.closePath(); ctx.fill();
    const h = o.hp / o.maxHp;
    if (h < 1) {
      ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(px - 12, py - 24, 24, 4);
      ctx.fillStyle = '#e8b13c'; ctx.fillRect(px - 12, py - 24, 24 * h, 4);
    }
  } else if (o.kind === 'bush') {
    ctx.fillStyle = '#3d6b2f';
    ctx.beginPath(); ctx.arc(px - 7, py + 4, 8, 0, 7); ctx.arc(px + 7, py + 4, 8, 0, 7); ctx.arc(px, py - 4, 9, 0, 7); ctx.fill();
    if (o.hp > 0) {
      ctx.fillStyle = '#7a4fd0';
      for (const [bx, by] of [[-7, 0], [6, -4], [0, 6], [9, 4]]) {
        ctx.beginPath(); ctx.arc(px + bx, py + by, 2.5, 0, 7); ctx.fill();
      }
    }
  } else if (o.kind === 'flax') {
    ctx.strokeStyle = '#c9b458';
    ctx.lineWidth = 2;
    for (const dx of [-8, -3, 2, 7]) {
      ctx.beginPath();
      ctx.moveTo(px + dx, py + 10);
      ctx.quadraticCurveTo(px + dx + sway, py - 4, px + dx + sway * 1.6, py - 12);
      ctx.stroke();
    }
  }
}

function drawFire(ctx, game, cam, f) {
  const px = f.x - cam.x;
  const py = f.y - cam.y;
  const t = game.elapsed;
  // Stone ring.
  ctx.fillStyle = '#8d8d94';
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    ctx.beginPath(); ctx.arc(px + Math.cos(a) * 15, py + Math.sin(a) * 8, 4, 0, 7); ctx.fill();
  }
  // Logs.
  ctx.strokeStyle = '#6b4423';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(px - 10, py + 4); ctx.lineTo(px + 10, py - 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(px + 10, py + 4); ctx.lineTo(px - 10, py - 2); ctx.stroke();
  // Flames, flickering with the clock.
  const fl = 1 + Math.sin(t * 9) * 0.12 + Math.sin(t * 23) * 0.06;
  ctx.fillStyle = '#ff7a2f';
  ctx.beginPath();
  ctx.moveTo(px - 9, py + 2);
  ctx.quadraticCurveTo(px - 12, py - 14 * fl, px, py - 22 * fl);
  ctx.quadraticCurveTo(px + 12, py - 14 * fl, px + 9, py + 2);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.moveTo(px - 5, py + 2);
  ctx.quadraticCurveTo(px - 6, py - 8 * fl, px, py - 13 * fl);
  ctx.quadraticCurveTo(px + 6, py - 8 * fl, px + 5, py + 2);
  ctx.closePath(); ctx.fill();
}

function drawShelter(ctx, cam, s) {
  const px = s.x - cam.x;
  const py = s.y - cam.y;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(px, py + 10, 22, 5, 0, 0, 7); ctx.fill();
  // Lean-to: two slopes meeting at a ridge.
  ctx.fillStyle = '#7d9b6a';
  ctx.beginPath(); ctx.moveTo(px - 22, py + 8); ctx.lineTo(px, py - 20); ctx.lineTo(px + 22, py + 8); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5d7a4e';
  ctx.beginPath(); ctx.moveTo(px, py - 20); ctx.lineTo(px + 22, py + 8); ctx.lineTo(px + 10, py + 8); ctx.lineTo(px, py - 8); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#6b4423';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(px - 22, py + 8); ctx.lineTo(px, py - 20); ctx.lineTo(px + 22, py + 8); ctx.stroke();
}

function drawCreature(ctx, game, cam, c) {
  const px = c.x - cam.x;
  const py = c.y - cam.y;
  const bob = Math.sin(c.bob) * 1.5;
  if (c.kind === 'wolf') {
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath(); ctx.ellipse(px, py + 8, 16, 4, 0, 0, 7); ctx.fill();
    ctx.fillStyle = c.hurtT > 0 ? '#a8a8b8' : '#6f6f7d';
    // Body, head, ears, tail — a grey wolf you can tell from a hare at a glance.
    ctx.beginPath(); ctx.ellipse(px, py + bob, 15, 8, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(px + 13, py - 4 + bob, 7, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(px + 9, py - 9 + bob); ctx.lineTo(px + 11, py - 16 + bob); ctx.lineTo(px + 14, py - 9 + bob); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(px + 15, py - 9 + bob); ctx.lineTo(px + 18, py - 15 + bob); ctx.lineTo(px + 19, py - 8 + bob); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#4a4a55';
    ctx.beginPath(); ctx.moveTo(px - 14, py - 2 + bob); ctx.quadraticCurveTo(px - 24, py - 8 + bob, px - 20, py + 2 + bob); ctx.closePath(); ctx.fill();
    // Legs mid-stride.
    ctx.strokeStyle = '#5a5a66';
    ctx.lineWidth = 3;
    const lp = Math.sin(c.bob * 2) * 4;
    ctx.beginPath(); ctx.moveTo(px - 8, py + 5); ctx.lineTo(px - 8 + lp, py + 10); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(px + 8, py + 5); ctx.lineTo(px + 8 - lp, py + 10); ctx.stroke();
    // Eyes: two amber dots that read in the dark.
    ctx.fillStyle = '#ffb347';
    ctx.beginPath(); ctx.arc(px + 15, py - 6 + bob, 1.6, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(px + 18, py - 5 + bob, 1.6, 0, 7); ctx.fill();
    if (c.hp < c.maxHp) {
      ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(px - 14, py - 24, 28, 4);
      ctx.fillStyle = '#ff6b6b'; ctx.fillRect(px - 14, py - 24, 28 * (c.hp / c.maxHp), 4);
    }
  } else {
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.ellipse(px, py + 6, 9, 3, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#e8e4da';
    ctx.beginPath(); ctx.ellipse(px, py + bob, 9, 6, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(px + 7, py - 3 + bob, 5, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(px + 5, py - 12 + bob, 2, 5, -0.2, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(px + 9, py - 12 + bob, 2, 5, 0.2, 0, 7); ctx.fill();
    ctx.fillStyle = '#222';
    ctx.beginPath(); ctx.arc(px + 9, py - 4 + bob, 1.2, 0, 7); ctx.fill();
  }
}

function drawPlayer(ctx, game, cam) {
  const p = game.player;
  const px = p.x - cam.x;
  const py = p.y - cam.y;
  const walking = Math.abs(p.vx) + Math.abs(p.vy) > 10;
  const step = walking ? Math.sin(game.elapsed * 11) * 3 : 0;
  const swing = p.swingT > 0 ? Math.sin((0.22 - p.swingT) / 0.22 * Math.PI) : 0;
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(px, py + 12, 12, 4, 0, 0, 7); ctx.fill();
  // Legs.
  ctx.strokeStyle = '#4a3524';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(px - 4, py + 2); ctx.lineTo(px - 4 + step, py + 12); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(px + 4, py + 2); ctx.lineTo(px + 4 - step, py + 12); ctx.stroke();
  // Body: green tunic, backpack.
  ctx.fillStyle = p.hurtT > 0 ? '#c25b5b' : '#5d7a3a';
  ctx.beginPath(); ctx.roundRect(px - 9, py - 12, 18, 16, 5); ctx.fill();
  ctx.fillStyle = '#8a5a2b';
  ctx.beginPath(); ctx.roundRect(px - (p.facing > 0 ? 13 : 7), py - 10, 6, 12, 2); ctx.fill();
  // Head + hat.
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath(); ctx.arc(px, py - 18, 8, 0, 7); ctx.fill();
  ctx.fillStyle = '#7a5a2b';
  ctx.beginPath(); ctx.ellipse(px, py - 23, 11, 3.5, 0, 0, 7); ctx.fill();
  ctx.fillRect(px - 6, py - 30, 12, 7);
  // Arm + tool, swinging when the player strikes.
  const armA = -0.6 + (p.facing > 0 ? 0 : Math.PI) + swing * (p.facing > 0 ? -1.6 : 1.6);
  const hx = px + Math.cos(armA) * 14;
  const hy = py - 6 + Math.sin(armA) * 14;
  ctx.strokeStyle = '#e8b98a';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(px + p.facing * 6, py - 6); ctx.lineTo(hx, hy); ctx.stroke();
  const hand = game.inv.slots[game.inv.selected];
  if (hand && (hand.id === 'axe' || hand.id === 'spear' || hand.id === 'torch' || hand.id === 'knife')) {
    if (hand.id === 'axe') {
      ctx.strokeStyle = '#6b4423'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + 8, hy - 10); ctx.stroke();
      ctx.fillStyle = '#9aa0a8';
      ctx.beginPath(); ctx.moveTo(hx + 8, hy - 10); ctx.lineTo(hx + 15, hy - 6); ctx.lineTo(hx + 8, hy - 3); ctx.closePath(); ctx.fill();
    } else if (hand.id === 'spear') {
      ctx.strokeStyle = '#8a6a3b'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(hx - 8, hy + 10); ctx.lineTo(hx + 12, hy - 12); ctx.stroke();
      ctx.fillStyle = '#c7c7cf';
      ctx.beginPath(); ctx.moveTo(hx + 12, hy - 12); ctx.lineTo(hx + 18, hy - 16); ctx.lineTo(hx + 14, hy - 8); ctx.closePath(); ctx.fill();
    } else if (hand.id === 'torch') {
      ctx.strokeStyle = '#6b4423'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + 4, hy - 10); ctx.stroke();
      ctx.fillStyle = '#ff9a3c';
      ctx.beginPath(); ctx.arc(hx + 4, py - 6 + Math.sin(game.elapsed * 9) * 1 - 12, 5, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffd166';
      ctx.beginPath(); ctx.arc(hx + 4, py - 6 - 12, 2.5, 0, 7); ctx.fill();
    } else {
      ctx.fillStyle = '#c7c7cf';
      ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + 10, hy - 6); ctx.lineTo(hx + 4, hy - 1); ctx.closePath(); ctx.fill();
    }
  }
  // Name tag + hurt flash.
  ctx.font = 'bold 10px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText('ROOK', px, py - 36);
}

// --- light & weather overlays -------------------------------------------------

function drawNight(ctx, game, cam, W, H) {
  const { clock } = game;
  const dl = daylight(clock);
  if (dl >= 0.98) return;
  const dark = 1 - dl;
  // The dark is painted on a scratch canvas and the light holes are punched out
  // of THAT canvas — punching the main canvas would erase the world underneath.
  if (!drawNight.scratch || drawNight.scratch.width !== W || drawNight.scratch.height !== H) {
    drawNight.scratch = document.createElement('canvas');
    drawNight.scratch.width = W;
    drawNight.scratch.height = H;
  }
  const off = drawNight.scratch.getContext('2d');
  off.clearRect(0, 0, W, H);
  off.fillStyle = `rgba(6, 10, 34, ${0.48 * dark})`;
  off.fillRect(0, 0, W, H);
  off.globalCompositeOperation = 'destination-out';
  const holes = [];
  const p = game.player;
  holes.push({ x: p.x - cam.x, y: p.y - cam.y, r: game.inv.slots[game.inv.selected]?.id === 'torch' ? 210 : 125 });
  for (const f of game.fires) holes.push({ x: f.x - cam.x, y: f.y - cam.y, r: 190 });
  for (const h of holes) {
    const g = off.createRadialGradient(h.x, h.y, 10, h.x, h.y, h.r);
    g.addColorStop(0, 'rgba(0,0,0,0.95)');
    g.addColorStop(0.7, 'rgba(0,0,0,0.55)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    off.fillStyle = g;
    off.beginPath(); off.arc(h.x, h.y, h.r, 0, 7); off.fill();
  }
  off.globalCompositeOperation = 'source-over';
  ctx.drawImage(drawNight.scratch, 0, 0);
  if (isDusk(clock)) {
    ctx.fillStyle = COLORS.duskOverlay;
    ctx.fillRect(0, 0, W, H);
  }
}

function drawWeather(ctx, game, W, H) {
  const { clock } = game;
  if (clock.weather === 'rain') {
    ctx.strokeStyle = 'rgba(180,200,230,0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < 60; i++) {
      const x = (i * 97 + game.elapsed * 420) % (W + 40) - 20;
      const y = (i * 53 + game.elapsed * 640) % (H + 40) - 20;
      ctx.moveTo(x, y);
      ctx.lineTo(x - 4, y + 12);
    }
    ctx.stroke();
  } else if (clock.weather === 'fog') {
    ctx.fillStyle = 'rgba(200,205,215,0.10)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(200,205,215,0.08)';
    for (let i = 0; i < 4; i++) {
      const y = (i * 130 + game.elapsed * 6) % H;
      ctx.fillRect(0, y, W, 46);
    }
  }
}

// --- HUD ----------------------------------------------------------------------

function bar(ctx, x, y, w, h, frac, color, label, value) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 3); ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.roundRect(x + 1, y + 1, Math.max(0, (w - 2) * Math.max(0, Math.min(1, frac))), h - 2, 2); ctx.fill();
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff';
  ctx.fillText(label, x + 4, y + h - 4);
  ctx.textAlign = 'right';
  ctx.fillText(value, x + w - 4, y + h - 4);
  ctx.textAlign = 'left';
}

function drawTopBar(ctx, game, W) {
  const p = game.player;
  const { time, phase } = clockLabel(game.clock);
  ctx.fillStyle = 'rgba(10,14,10,0.72)';
  ctx.fillRect(0, 0, W, 46);
  bar(ctx, 12, 8, 150, 15, p.hp / STATS.healthMax, '#d94f4f', '♥ HP', `${Math.ceil(p.hp)}`);
  bar(ctx, 12, 26, 150, 15, p.hunger / STATS.hungerMax, '#e8912d', '🍖 HUNGER', `${Math.ceil(p.hunger)}`);
  bar(ctx, 170, 8, 130, 15, p.thirst / STATS.thirstMax, '#3d8fd1', '💧 THIRST', `${Math.ceil(p.thirst)}`);
  bar(ctx, 170, 26, 130, 15, p.warmth / STATS.warmthMax, '#e8b13c', '🔥 WARMTH', `${Math.ceil(p.warmth)}`);
  bar(ctx, 308, 8, 110, 15, p.stamina / STATS.staminaMax, '#7dc95e', '⚡ STAMINA', `${Math.ceil(p.stamina)}`);
  // Day + clock + weather, dead center.
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.fillText(`DAY ${game.clock.day}  •  ${time}  •  ${phase}`, W / 2, 20);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText(`${weatherLabel(game.clock)}  •  Score ${game.stats.xp + game.clock.day * 100}  •  ${game.stats.kills} kills`, W / 2, 37);
  ctx.textAlign = 'left';
}

function drawQuests(ctx, game) {
  const x = 12;
  const y = 56;
  const w = 218;
  const done = QUESTS.filter((q) => q.check(game.stats)).length;
  ctx.fillStyle = 'rgba(10,14,10,0.66)';
  ctx.beginPath(); ctx.roundRect(x, y, w, 26 + QUESTS.length * 20, 6); ctx.fill();
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText(`QUESTS  ${done}/${QUESTS.length}`, x + 10, y + 17);
  ctx.font = '12px system-ui, sans-serif';
  QUESTS.forEach((q, i) => {
    const ok = q.check(game.stats);
    ctx.fillStyle = ok ? '#7dff8a' : '#fff';
    ctx.fillText(`${ok ? '✓' : '○'}  ${q.text}`, x + 10, y + 38 + i * 20);
  });
}

function drawMinimap(ctx, game, W) {
  const mw = 150;
  const mh = 110;
  const x = W - mw - 12;
  const y = 56;
  ctx.fillStyle = 'rgba(10,14,10,0.72)';
  ctx.beginPath(); ctx.roundRect(x - 4, y - 4, mw + 8, mh + 8, 6); ctx.fill();
  const sx = mw / (WORLD_TILES * TILE);
  const sy = mh / (WORLD_TILES * TILE);
  for (let ty = 0; ty < WORLD_TILES; ty += 2) {
    for (let tx = 0; tx < WORLD_TILES; tx += 2) {
      const kind = game.world.tiles[ty * WORLD_TILES + tx];
      ctx.fillStyle = kind === 3 ? '#1d4e6b' : kind === 2 ? '#c9b078' : kind === 1 ? '#476b2e' : kind === 4 ? '#7d7a72' : '#5d8a3c';
      ctx.fillRect(x + tx * TILE * sx, y + ty * TILE * sy, 2, 2);
    }
  }
  for (const f of game.fires) {
    ctx.fillStyle = '#ff9a3c';
    ctx.beginPath(); ctx.arc(x + f.x * sx, y + f.y * sy, 3, 0, 7); ctx.fill();
  }
  for (const s of game.shelters) {
    ctx.fillStyle = '#7dff8a';
    ctx.fillRect(x + s.x * sx - 2, y + s.y * sy - 2, 4, 4);
  }
  for (const c of game.creatures) {
    if (c.kind !== 'wolf') continue;
    ctx.fillStyle = '#ff5b5b';
    ctx.beginPath(); ctx.arc(x + c.x * sx, y + c.y * sy, 2.5, 0, 7); ctx.fill();
  }
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(x + game.player.x * sx, y + game.player.y * sy, 3.5, 0, 7); ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(x + game.player.x * sx, y + game.player.y * sy, 5.5, 0, 7); ctx.stroke();
  ctx.font = 'bold 10px system-ui, sans-serif';
  ctx.fillStyle = '#fff';
  ctx.fillText('VALE MAP', x, y + mh + 12);
}

function drawHotbar(ctx, game, W, H) {
  const slot = 52;
  const gap = 6;
  const total = HOTBAR_SLOTS * slot + (HOTBAR_SLOTS - 1) * gap;
  const x0 = (W - total) / 2;
  const y = H - slot - 10;
  for (let i = 0; i < HOTBAR_SLOTS; i++) {
    const x = x0 + i * (slot + gap);
    const s = game.inv.slots[i];
    const sel = game.inv.selected === i;
    ctx.fillStyle = sel ? 'rgba(255,209,102,0.9)' : 'rgba(10,14,10,0.72)';
    ctx.beginPath(); ctx.roundRect(x, y, slot, slot, 6); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.font = 'bold 10px system-ui, sans-serif';
    ctx.fillText(String(i + 1), x + 5, y + 13);
    if (s) {
      const it = ITEMS[s.id];
      ctx.font = '22px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(it.icon, x + slot / 2, y + 30);
      ctx.font = 'bold 10px system-ui, sans-serif';
      ctx.fillStyle = '#fff';
      ctx.fillText(it.short, x + slot / 2, y + 46);
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.fillStyle = '#ffd166';
      ctx.textAlign = 'right';
      ctx.fillText(`×${s.count}`, x + slot - 4, y + 13);
      ctx.textAlign = 'left';
    }
  }
  // Bag strip: the other five slots, small, bottom-left.
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillStyle = '#fff';
  ctx.fillText('BAG', 12, H - 66);
  for (let i = HOTBAR_SLOTS; i < 10; i++) {
    const s = game.inv.slots[i];
    const x = 12 + (i - HOTBAR_SLOTS) * 46;
    const y2 = H - 60;
    ctx.fillStyle = 'rgba(10,14,10,0.66)';
    ctx.beginPath(); ctx.roundRect(x, y2, 42, 42, 5); ctx.fill();
    if (s) {
      ctx.font = '18px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(ITEMS[s.id].icon, x + 21, y2 + 24);
      ctx.font = 'bold 10px system-ui, sans-serif';
      ctx.fillStyle = '#fff';
      ctx.fillText(`×${s.count}`, x + 21, y2 + 38);
      ctx.textAlign = 'left';
    }
  }
  // Craft hint, bottom-right.
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.textAlign = 'right';
  ctx.fillText('Q Craft  •  E Use  •  Click Gather / Fight  •  WASD Move  •  Shift Sprint', W - 12, H - 14);
  ctx.textAlign = 'left';
}

// Crafting panel geometry, shared with main.js hit-testing.
export function craftPanelRect(W, H) {
  return { x: W - 320, y: 180, w: 308, h: 30 + RECIPES.length * 30 };
}

function drawCraftPanel(ctx, game, W, H) {
  if (!game.ui.craftOpen) return;
  const r = craftPanelRect(W, H);
  ctx.fillStyle = 'rgba(10,14,10,0.88)';
  ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, 8); ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, 8); ctx.stroke();
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText('CRAFTING  (↑↓ select, Enter craft, Q close)', r.x + 12, r.y + 20);
  RECIPES.forEach((rec, i) => {
    const y = r.y + 30 + i * 30;
    const sel = game.ui.selectedRecipe === i;
    if (sel) {
      ctx.fillStyle = 'rgba(255,209,102,0.25)';
      ctx.fillRect(r.x + 6, y - 2, r.w - 12, 26);
    }
    const nearFire = game.nearFire;
    const afford = RECIPES[i].needsFire ? nearFire && Object.entries(rec.needs).every(([id, n]) => countItem(game.inv, id) >= n)
      : Object.entries(rec.needs).every(([id, n]) => countItem(game.inv, id) >= n);
    const cost = Object.entries(rec.needs).map(([id, n]) => `${ITEMS[id].icon}${n}`).join(' ');
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillStyle = afford ? '#fff' : '#9a9a9a';
    ctx.fillText(`${ITEMS[rec.makes].icon} ${ITEMS[rec.makes].name}`, r.x + 12, y + 15);
    ctx.textAlign = 'right';
    ctx.fillStyle = afford ? '#7dff8a' : '#c25b5b';
    ctx.fillText(cost, r.x + r.w - 12, y + 15);
    ctx.textAlign = 'left';
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillStyle = '#c9c9c9';
    ctx.fillText(rec.note + (rec.needsFire && !nearFire ? ' — needs a lit campfire' : ''), r.x + 12, y + 26);
  });
}

function drawFloats(ctx, game, cam) {
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (const f of game.floats) {
    ctx.globalAlpha = Math.max(0, Math.min(1, f.t));
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x - cam.x, f.y - cam.y - (1 - f.t) * 24);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}

function drawToasts(ctx, game, W) {
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  game.toasts.forEach((t, i) => {
    ctx.globalAlpha = Math.max(0, Math.min(1, t.t));
    ctx.fillStyle = 'rgba(10,14,10,0.8)';
    const tw = ctx.measureText(t.text).width + 24;
    ctx.beginPath(); ctx.roundRect(W / 2 - tw / 2, 56 + i * 30, tw, 24, 6); ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.fillText(t.text, W / 2, 56 + i * 30 + 17);
  });
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}

function drawOverlays(ctx, game, W, H) {
  const p = game.player;
  if (p.hurtT > 0) {
    ctx.fillStyle = `rgba(200,30,30,${0.25 * (p.hurtT / 0.4)})`;
    ctx.fillRect(0, 0, W, H);
  }
  if (p.hp < 30 && !p.dead) {
    const pulse = 0.10 + Math.sin(game.elapsed * 3) * 0.05;
    const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.75);
    g.addColorStop(0, 'rgba(200,0,0,0)');
    g.addColorStop(1, `rgba(200,0,0,${pulse})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }
  if (p.dead) {
    ctx.fillStyle = 'rgba(5,5,10,0.78)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff6b6b';
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.fillText('YOU DID NOT SURVIVE', W / 2, H / 2 - 20);
    ctx.fillStyle = '#fff';
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText(`The vale keeps you. Day ${game.clock.day}  •  Score ${game.stats.xp + game.clock.day * 100}  •  Press R to try again`, W / 2, H / 2 + 16);
    ctx.textAlign = 'left';
  } else if (game.ui.showHelp && game.elapsed < 14) {
    ctx.fillStyle = 'rgba(10,14,10,0.78)';
    ctx.beginPath(); ctx.roundRect(W / 2 - 300, H / 2 - 84, 600, 168, 10); ctx.fill();
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(W / 2 - 300, H / 2 - 84, 600, 168, 10); ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText('ASHFALL VALE', W / 2, H / 2 - 52);
    ctx.fillStyle = '#fff';
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText('Survive the vale. Gather wood and stone, craft tools,', W / 2, H / 2 - 20);
    ctx.fillText('build a campfire before dark — the wolves hunt at night.', W / 2, H / 2 + 2);
    ctx.fillStyle = '#c9c9c9';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText('WASD move  •  Click gather / fight  •  E eat  •  Q craft  •  1–5 hotbar', W / 2, H / 2 + 32);
    ctx.fillText('Click anywhere to begin', W / 2, H / 2 + 56);
    ctx.textAlign = 'left';
  }
}

// --- the frame ---------------------------------------------------------------

export function drawGame(ctx, game, W, H) {
  const cam = game.camera;
  ctx.clearRect(0, 0, W, H);
  drawTiles(ctx, game, cam, W, H);
  // Shelters under the player, fires above the ground but below creatures.
  for (const s of game.shelters) drawShelter(ctx, cam, s);
  const all = [];
  for (const o of [...game.world.trees, ...game.world.rocks, ...game.world.bushes, ...game.world.flax]) {
    if (o.hp > 0) all.push({ y: o.y, draw: () => drawResource(ctx, game, cam, o) });
  }
  for (const f of game.fires) all.push({ y: f.y, draw: () => drawFire(ctx, game, cam, f) });
  for (const c of game.creatures) all.push({ y: c.y, draw: () => drawCreature(ctx, game, cam, c) });
  all.push({ y: game.player.y, draw: () => drawPlayer(ctx, game, cam) });
  all.sort((a, b) => a.y - b.y);
  for (const e of all) e.draw();
  game.particles.draw(ctx, cam);
  drawWeather(ctx, game, W, H);
  drawNight(ctx, game, cam, W, H);
  drawFloats(ctx, game, cam);
  // HUD last, always on top.
  drawTopBar(ctx, game, W);
  drawQuests(ctx, game);
  drawMinimap(ctx, game, W);
  drawHotbar(ctx, game, W, H);
  drawCraftPanel(ctx, game, W, H);
  drawToasts(ctx, game, W);
  drawOverlays(ctx, game, W, H);
}
