// Sound for ASHFALL VALE: every effect is synthesized with WebAudio — a thock for
// the axe, a blip for a pickup, a low growl for the wolf, a crackle for the fire.
// No audio files, no network, nothing to download. Starts on first user gesture.
export function createAudio() {
  let ctx = null;
  let muted = false;
  let fireNode = null;

  function ensure() {
    if (!ctx) {
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    const c = ensure();
    if (!c || muted) return;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, c.currentTime);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
    g.gain.setValueAtTime(vol, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    o.connect(g).connect(c.destination);
    o.start();
    o.stop(c.currentTime + dur);
  }

  function noise(dur, vol, filterFreq) {
    const c = ensure();
    if (!c || muted) return;
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = filterFreq;
    const g = c.createGain();
    g.gain.value = vol;
    src.connect(f).connect(g).connect(c.destination);
    src.start();
  }

  const sounds = {
    chop: () => { tone(180, 0.09, 'triangle', 0.25, 90); noise(0.05, 0.12, 900); },
    mine: () => { tone(320, 0.07, 'square', 0.12, 180); noise(0.04, 0.1, 2400); },
    pickup: () => { tone(660, 0.08, 'sine', 0.2, 990); },
    hit: () => { tone(140, 0.12, 'sawtooth', 0.22, 70); noise(0.08, 0.14, 700); },
    bite: () => { tone(90, 0.18, 'sawtooth', 0.3, 50); noise(0.12, 0.2, 500); },
    kill: () => { tone(220, 0.25, 'triangle', 0.25, 55); },
    eat: () => { tone(300, 0.06, 'sine', 0.18, 420); setTimeout(() => tone(320, 0.06, 'sine', 0.15, 440), 90); },
    heal: () => { tone(520, 0.2, 'sine', 0.18, 780); },
    craft: () => { tone(440, 0.12, 'triangle', 0.2, 660); setTimeout(() => tone(660, 0.15, 'triangle', 0.2, 880), 110); },
    build: () => { noise(0.15, 0.18, 1200); tone(200, 0.12, 'triangle', 0.2, 140); },
    howl: () => { tone(420, 0.9, 'sine', 0.1, 640); setTimeout(() => tone(640, 0.7, 'sine', 0.07, 380), 300); },
    dawn: () => { tone(392, 0.3, 'sine', 0.14, 523); setTimeout(() => tone(523, 0.35, 'sine', 0.14, 659), 200); },
    dusk: () => { tone(330, 0.35, 'sine', 0.12, 262); },
    error: () => { tone(160, 0.15, 'square', 0.12, 120); },
  };

  return {
    play(name) {
      const fn = sounds[name];
      if (fn) fn();
      ensure();
    },
    toggleMute() { muted = !muted; return muted; },
    get muted() { return muted; },
    // A soft looping fire crackle while the player stands near a campfire.
    setFireNear(on) {
      const c = ensure();
      if (!c) return;
      if (on && !fireNode) {
        const src = c.createBufferSource();
        const len = c.sampleRate * 1.5;
        const buf = c.createBuffer(1, len, c.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * 0.25;
        src.buffer = buf;
        src.loop = true;
        const f = c.createBiquadFilter();
        f.type = 'bandpass';
        f.frequency.value = 900;
        const g = c.createGain();
        g.gain.value = muted ? 0 : 0.05;
        src.connect(f).connect(g).connect(c.destination);
        src.start();
        fireNode = { src, g };
      } else if (!on && fireNode) {
        try { fireNode.src.stop(); } catch { /* already stopped */ }
        fireNode = null;
      } else if (fireNode) {
        fireNode.g.gain.value = muted ? 0 : 0.05;
      }
    },
  };
}
