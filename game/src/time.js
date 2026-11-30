// Day/night clock + weather for ASHFALL VALE. One day is 180 real seconds: dawn,
// noon, dusk, then a long dark night when the wolves come out. Rain rolls in on its
// own schedule and soaks warmth away until the fire or a roof saves you.
import { DAY_LENGTH_S, NIGHT_START, NIGHT_END } from './config.js';
import { makeRng } from './random.js';

export function createClock(seed) {
  const rng = makeRng(seed ^ 0x9e3779b9);
  return {
    day: 1,
    t: 0.06, // start just after dawn on day one
    weather: 'clear', // clear | rain | fog
    weatherT: rng.range(40, 90), // seconds until the weather changes
    rainAcc: 0,
    rng,
  };
}

// Advance the clock by dt seconds. Returns events the game should announce.
export function tickClock(clock, dt) {
  const events = [];
  const before = clock.t;
  clock.t += dt / DAY_LENGTH_S;
  if (clock.t >= 1) {
    clock.t -= 1;
    clock.day += 1;
    events.push({ kind: 'dawn', day: clock.day });
  }
  // Dusk and nightfall announcements, once each per day.
  if (before < 0.5 && clock.t >= 0.5) events.push({ kind: 'dusk' });
  if (before < NIGHT_START && clock.t >= NIGHT_START) events.push({ kind: 'nightfall' });
  // Weather rolls over on its own timer.
  clock.weatherT -= dt;
  if (clock.weatherT <= 0) {
    const roll = clock.rng.next();
    const next = roll < 0.55 ? 'clear' : roll < 0.85 ? 'rain' : 'fog';
    if (next !== clock.weather) events.push({ kind: 'weather', weather: next });
    clock.weather = next;
    clock.weatherT = clock.rng.range(45, 120);
  }
  return events;
}

export function isNight(clock) {
  return clock.t >= NIGHT_START && clock.t < NIGHT_END;
}

export function isDusk(clock) {
  return clock.t >= 0.5 && clock.t < NIGHT_START;
}

// 0 = pitch dark, 1 = full daylight. Drives the night overlay and the light radius.
export function daylight(clock) {
  const t = clock.t;
  if (t < 0.06) return 0.25 + (t / 0.06) * 0.75; // dawn breaking
  if (t < 0.45) return 1;
  if (t < NIGHT_START) return 1 - ((t - 0.45) / (NIGHT_START - 0.45)) * 0.85; // dusk fading
  if (t < NIGHT_END) return 0.15;
  return 0.15 + ((t - NIGHT_END) / (1 - NIGHT_END)) * 0.85; // dawn again
}

export function clockLabel(clock) {
  const totalMin = Math.floor(clock.t * 24 * 60);
  const hh = String(Math.floor(totalMin / 60)).padStart(2, '0');
  const mm = String(totalMin % 60).padStart(2, '0');
  const phase = isNight(clock) ? 'Night' : isDusk(clock) ? 'Dusk' : clock.t < 0.12 ? 'Dawn' : 'Day';
  return { time: `${hh}:${mm}`, phase };
}

export function weatherLabel(clock) {
  return clock.weather === 'rain' ? 'Rain' : clock.weather === 'fog' ? 'Fog' : 'Clear';
}
