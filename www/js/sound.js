// sound.js — My Care's sound system. Everything is synthesized with the Web Audio API
// (no audio files needed), so it works offline and stays tiny.
import { state } from './store.js';

let ctx = null, master = null, verbBus = null;
const S = () => state.settings;

function ensure() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = S().volume ?? 0.8;
  master.connect(ctx.destination);
  // soft room reverb shared by bells / music box
  const conv = ctx.createConvolver();
  conv.buffer = impulse(2.4, 2.8);
  verbBus = ctx.createGain(); verbBus.gain.value = 0.28;
  verbBus.connect(conv); conv.connect(master);
  return ctx;
}

function impulse(seconds, decay) {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
  }
  return buf;
}

/** Call from any user gesture; mobile browsers only allow audio after one. */
export function unlock() {
  const c = ensure();
  if (c && c.state === 'suspended') c.resume().catch(() => {});
}
if (typeof window !== 'undefined') {
  const once = () => { unlock(); };
  window.addEventListener('pointerdown', once, { passive: true });
  window.addEventListener('keydown', once);
}

export function setVolume(v) { if (master) master.gain.setTargetAtTime(v, ctx.currentTime, 0.05); }
const on = () => S().sounds !== false && ensure() && ctx.state !== 'closed';

const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

// ---------- building blocks ----------
// Every voice gets a proper attack and release envelope so nothing clicks.
// `dest` is the dry output, `wet` the reverb send (both belong to the sound that owns the note,
// so a sound can be faded or cut together with its reverb).
function tone({ f = 440, type = 'sine', t = 0, dur = 0.3, gain = 0.2, attack = 0.006, glideTo = null, verb = 0, dest = master, wet = verbBus }) {
  const t0 = ctx.currentTime + t;
  const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t0);
  if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, t0 + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(dest);
  if (verb && wet) { const s = ctx.createGain(); s.gain.value = verb; g.connect(s); s.connect(wet); }
  o.start(t0); o.stop(t0 + dur + 0.05);
  return g;
}

function bell(m, t = 0, gain = 0.16, dur = 1.6, out = {}) {
  const f = mtof(m), o = { verb: 0.9, dest: out.dest ?? master, wet: out.wet ?? verbBus };
  tone({ f, t, dur, gain, ...o });
  tone({ f: f * 2, t, dur: dur * 0.55, gain: gain * 0.35, ...o });
  tone({ f: f * 3.01, t, dur: dur * 0.3, gain: gain * 0.15, ...o });
}

function musicBoxNote(m, t, gain = 0.13, dest = master) {
  const f = mtof(m);
  tone({ f, t, dur: 1.8, gain, attack: 0.004, dest });
  tone({ f: f * 2, t, dur: 0.5, gain: gain * 0.3, attack: 0.003, dest });
  tone({ f: f * 3.98, t, dur: 0.22, gain: gain * 0.12, attack: 0.003, dest });
}

let noiseBuf = null, brownBuf = null;
function noise() {
  if (noiseBuf) return noiseBuf;
  const len = ctx.sampleRate * 3; noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  return noiseBuf;
}
function brown() {
  if (brownBuf) return brownBuf;
  const len = ctx.sampleRate * 4; brownBuf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = brownBuf.getChannelData(0); let last = 0;
  for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; }
  return brownBuf;
}
function noiseBurst({ t = 0, dur = 0.3, gain = 0.1, type = 'bandpass', f = 1000, q = 1, fTo = null, dest = master }) {
  const t0 = ctx.currentTime + t;
  const src = ctx.createBufferSource(); src.buffer = noise();
  const flt = ctx.createBiquadFilter(); flt.type = type; flt.frequency.setValueAtTime(f, t0); flt.Q.value = q;
  if (fTo) flt.frequency.exponentialRampToValueAtTime(fTo, t0 + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(gain, t0 + dur * 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(flt); flt.connect(g); g.connect(dest);
  src.start(t0, Math.random() * 2); src.stop(t0 + dur + 0.05);
}

// ---------- the mixer: one-shot effects ----------
// Policy:
//  • the same effect asked for twice within DEDUPE_MS plays once (double taps, double handlers);
//  • only one one-shot effect rings at a time: a new one fades the previous one out in ~40 ms
//    (its reverb tail too), so effects never pile up on top of each other;
//  • speech waits for a ringing effect to settle (see fxRemainingMs) instead of talking over it.
const DEDUPE_MS = 250;
const lastFx = {};
let lastAnyFx = -1e9, lastTap = -1e9;
let currentFx = null; // { name, dry, wet, until }

function fxBus() {
  const dry = ctx.createGain(); dry.connect(master);
  const wet = ctx.createGain(); wet.connect(verbBus);
  return { dry, wet };
}
function cut(fx) {
  if (!fx) return;
  const t = ctx.currentTime;
  for (const g of [fx.dry, fx.wet]) {
    try { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.setTargetAtTime(0, t, 0.012); } catch {}
  }
  setTimeout(() => { try { fx.dry.disconnect(); fx.wet.disconnect(); } catch {} }, 400);
}

/** Plays one-shot effect `name` (len = seconds it rings) through the mixer. */
function play(name, len, fn) {
  if (!on()) return false;
  const t = now();
  if (t - (lastFx[name] || -1e9) < DEDUPE_MS) return false;
  lastFx[name] = t;
  lastAnyFx = t;
  if (currentFx && currentFx.until > t) cut(currentFx);
  const bus = fxBus();
  currentFx = { name, ...bus, until: t + len * 1000 };
  fn({ dest: bus.dry, wet: bus.wet });
  try { window.dispatchEvent(new CustomEvent('mycare:sfx', { detail: { name } })); } catch {}
  return true;
}

/** ms until the ringing one-shot effect has mostly decayed (0 when quiet). */
export function fxRemainingMs() {
  if (!currentFx) return 0;
  return Math.max(0, currentFx.until - now());
}

// ---------- sound effects ----------
// Kept deliberately small: only sounds that confirm something she did.
export const sfx = {
  success() { play('success', 1.0, o => { bell(84, 0, 0.1, 1.2, o); bell(88, 0.09, 0.1, 1.4, o); }); },
  undo() { play('undo', 0.25, o => tone({ f: 660, dur: 0.18, gain: 0.05, glideTo: 440, ...o })); },
  celebrate() {
    play('celebrate', 1.6, o => {
      [72, 76, 79, 84, 88, 91, 96].forEach((m, i) => bell(m, i * 0.075, 0.075, 1.6, o));
      for (let i = 0; i < 8; i++) tone({ f: 2400 + Math.random() * 2400, t: 0.5 + Math.random() * 0.9, dur: 0.18, gain: 0.018, verb: 1, ...o });
    });
  },
  drop() { play('drop', 0.25, o => { tone({ f: 1100, dur: 0.16, gain: 0.09, glideTo: 380, verb: 0.4, ...o }); tone({ f: 1500, t: 0.07, dur: 0.1, gain: 0.03, glideTo: 900, ...o }); }); },
  pop() { play('pop', 0.2, o => { tone({ f: 320, dur: 0.14, gain: 0.12, glideTo: 620, attack: 0.004, ...o }); tone({ f: 1200, t: 0.02, dur: 0.06, gain: 0.02, ...o }); }); },
  // breathing guide: long, slow pads timed to the breath (not mixed with other effects)
  breathIn(sec = 4) { if (!on()) return; pad([60, 67, 72], sec, 'up'); },
  breathHold() { if (!on()) return; bell(84, 0, 0.045, 1.2); },
  breathOut(sec = 6) { if (!on()) return; pad([60, 64, 67], sec, 'down'); },
};

function pad(notes, sec, dir) {
  const t0 = ctx.currentTime;
  notes.forEach((m, i) => {
    const o = ctx.createOscillator(); o.type = 'sine';
    const f = mtof(m);
    o.frequency.setValueAtTime(dir === 'up' ? f * 0.94 : f, t0);
    o.frequency.linearRampToValueAtTime(dir === 'up' ? f : f * 0.94, t0 + sec);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(0.045 / (i + 1), t0 + sec * 0.45);
    g.gain.linearRampToValueAtTime(0.0001, t0 + sec);
    o.connect(g); g.connect(master);
    const s = ctx.createGain(); s.gain.value = 0.6; g.connect(s); s.connect(verbBus);
    o.start(t0); o.stop(t0 + sec + 0.1);
  });
}

// ---------- long sounds: only one at a time ----------
// Calm sounds, the baby heartbeat and the alarm preview are "long" sounds. Starting one stops
// the others with a short fade. Each has a fade gain -> duck gain chain so speech can softly
// lower it (ducking) without fighting the fade in / fade out.
let long = null; // { kind: 'calm'|'heartbeat'|'preview', id, stop(fadeSec) }

function longChain(wetAmount = 0) {
  const fade = ctx.createGain(); fade.gain.value = 0.0001;
  const duckG = ctx.createGain(); duckG.gain.value = ducked ? DUCK_LEVEL : 1;
  fade.connect(duckG); duckG.connect(master);
  if (wetAmount) { const w = ctx.createGain(); w.gain.value = wetAmount; duckG.connect(w); w.connect(verbBus); }
  return { fade, duckG };
}
function claimLong(kind, id, stop, chain = null) {
  stopLong();
  long = { kind, id, stop, chain };
}
function stopLong(kind = null, fadeSec) {
  if (!long || (kind && long.kind !== kind)) return;
  const l = long; long = null;
  try { l.stop(fadeSec); } catch {}
}
export const longPlaying = () => long ? { kind: long.kind, id: long.id } : null;
/** Stops whichever long sound is playing (calm, heartbeat or preview). */
export function stopAllLong() { stopLong(); }

// ---------- ducking while the voice speaks ----------
const DUCK_LEVEL = 0.25;
let ducked = false;
export function duck(onOff) {
  ducked = !!onOff;
  if (!ctx || !long?.chain) return;
  try { long.chain.duckG.gain.setTargetAtTime(ducked ? DUCK_LEVEL : 1, ctx.currentTime, ducked ? 0.08 : 0.3); } catch {}
}

// ---------- baby heartbeat (a simulated doppler-style heartbeat) ----------
export function startHeartbeat(bpm = 145, onBeat) {
  noteSound();
  if (!ensure()) return;
  unlock();
  const chain = longChain(0);
  const bus = chain.fade;
  bus.gain.setValueAtTime(0.0001, ctx.currentTime);
  bus.gain.exponentialRampToValueAtTime(1, ctx.currentTime + 0.6);
  // constant soft "whoosh" bed, like a doppler monitor
  const bed = ctx.createBufferSource(); bed.buffer = brown(); bed.loop = true;
  const bf = ctx.createBiquadFilter(); bf.type = 'lowpass'; bf.frequency.value = 420;
  const bg = ctx.createGain(); bg.gain.value = 0.05;
  bed.connect(bf); bf.connect(bg); bg.connect(bus); bed.start();
  const period = 60 / bpm;
  let next = ctx.currentTime + 0.1, alive = true;
  const timer = setInterval(() => {
    while (next < ctx.currentTime + 0.3) {
      const t = next - ctx.currentTime;
      beat(t, bus, 1); beat(t + period * 0.34, bus, 0.6);
      if (onBeat) setTimeout(() => { if (alive) onBeat(); }, Math.max(0, t * 1000));
      next += period * (0.98 + Math.random() * 0.04);
    }
  }, 60);
  claimLong('heartbeat', 'heartbeat', () => {
    alive = false; clearInterval(timer);
    try { bus.gain.cancelScheduledValues(ctx.currentTime); bus.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.15); bed.stop(ctx.currentTime + 0.8); } catch {}
    setTimeout(() => { try { chain.duckG.disconnect(); } catch {} }, 1200);
  }, chain);
}
function beat(t, bus, k) {
  noiseBurst({ t, dur: 0.11, gain: 0.32 * k, type: 'bandpass', f: 260, q: 1.4, fTo: 150, dest: bus });
  tone({ f: 70, t, dur: 0.12, gain: 0.22 * k, glideTo: 45, dest: bus });
}
export function stopHeartbeat() { stopLong('heartbeat'); }
export const heartbeatPlaying = () => long?.kind === 'heartbeat';

// ---------- calm sounds: lullabies & ambience ----------
// Lullabies: two traditional public-domain melodies + an original one written for My Care.
// [midi note, beats]; 0 = rest
const LULLABIES = {
  alisha: { name: 'Alisha’s lullaby', note: 'An original melody made for this app', bpm: 76, notes: [
    [76, 1], [79, 1], [84, 2], [83, 1], [79, 1], [81, 2], [77, 1], [81, 1], [84, 1.5], [83, 0.5], [79, 3], [0, 1],
    [76, 1], [77, 1], [79, 2], [84, 1], [83, 1], [81, 2], [79, 1], [77, 1], [76, 1], [74, 1], [72, 3], [0, 1],
  ] },
  brahms: { name: 'Brahms’ lullaby', note: 'Traditional (1868)', bpm: 96, notes: [
    [76, .5], [76, .5], [79, 2], [76, .5], [76, .5], [79, 2], [76, .5], [79, .5], [84, 1], [83, 1.5], [81, .5], [81, 1], [79, 1],
    [74, .5], [76, .5], [77, 1], [74, 1], [74, .5], [76, .5], [77, 2], [74, .5], [77, .5], [83, .5], [81, .5], [79, 1], [83, 1], [84, 2], [0, 1],
    [72, .5], [72, .5], [84, 2], [81, .5], [77, .5], [79, 2], [76, .5], [72, .5], [77, 1], [79, 1], [81, 1], [79, 2],
    [72, .5], [72, .5], [84, 2], [81, .5], [77, .5], [79, 2], [76, .5], [72, .5], [77, 1], [76, .5], [74, .5], [72, 3], [0, 1],
  ] },
  twinkle: { name: 'Twinkle, twinkle', note: 'Traditional', bpm: 92, notes: [
    [72, 1], [72, 1], [79, 1], [79, 1], [81, 1], [81, 1], [79, 2], [77, 1], [77, 1], [76, 1], [76, 1], [74, 1], [74, 1], [72, 2],
    [79, 1], [79, 1], [77, 1], [77, 1], [76, 1], [76, 1], [74, 2], [79, 1], [79, 1], [77, 1], [77, 1], [76, 1], [76, 1], [74, 2],
    [72, 1], [72, 1], [79, 1], [79, 1], [81, 1], [81, 1], [79, 2], [77, 1], [77, 1], [76, 1], [76, 1], [74, 1], [74, 1], [72, 2], [0, 2],
  ] },
};
export const CALM = [
  { id: 'alisha', kind: 'lullaby', icon: 'heart', title: LULLABIES.alisha.name, sub: LULLABIES.alisha.note },
  { id: 'brahms', kind: 'lullaby', icon: 'moon', title: LULLABIES.brahms.name, sub: LULLABIES.brahms.note },
  { id: 'twinkle', kind: 'lullaby', icon: 'star', title: LULLABIES.twinkle.name, sub: LULLABIES.twinkle.note },
  { id: 'womb', kind: 'ambient', icon: 'baby', title: 'Womb sounds', sub: 'Deep whoosh & a slow heartbeat' },
  { id: 'rain', kind: 'ambient', icon: 'drop', title: 'Soft rain', sub: 'Gentle rainfall' },
  { id: 'ocean', kind: 'ambient', icon: 'wave', title: 'Ocean waves', sub: 'Slow waves on the shore' },
  { id: 'shush', kind: 'ambient', icon: 'wind', title: 'Shhh… white noise', sub: 'Soft and steady' },
];

export const calmPlaying = () => (long?.kind === 'calm' ? long.id : null);

export function playCalm(id) {
  noteSound();
  if (!ensure()) return;
  unlock();
  const chain = longChain(LULLABIES[id] ? 0.9 : 0);
  const bus = chain.fade;
  bus.gain.setValueAtTime(0.0001, ctx.currentTime);
  bus.gain.exponentialRampToValueAtTime(1, ctx.currentTime + 1.2);
  const stopFn = LULLABIES[id] ? loopMelody(LULLABIES[id], bus) : ambient(id, bus);
  claimLong('calm', id, (fadeSec = 0.8) => {
    try { bus.gain.cancelScheduledValues(ctx.currentTime); bus.gain.setTargetAtTime(0.0001, ctx.currentTime, fadeSec / 4); } catch {}
    setTimeout(() => { stopFn(); try { chain.duckG.disconnect(); } catch {} }, fadeSec * 1000 + 300);
  }, chain);
}

export function stopCalm(fadeSec = 0.8) { stopLong('calm', fadeSec); }
function loopMelody(song, bus) {
  const beat = 60 / song.bpm;
  let i = 0, next = ctx.currentTime + 0.15, alive = true;
  const timer = setInterval(() => {
    if (!alive) return;
    while (next < ctx.currentTime + 0.5) {
      const [m, b] = song.notes[i];
      if (m) {
        musicBoxNote(m, next - ctx.currentTime, 0.12, bus);
        if (b >= 2) musicBoxNote(m - 24, next - ctx.currentTime, 0.05, bus);
      }
      next += b * beat;
      i = (i + 1) % song.notes.length;
      if (i === 0) next += beat; // breath between repeats
    }
  }, 80);
  return () => { alive = false; clearInterval(timer); };
}

function ambient(id, bus) {
  const nodes = [];
  const src = ctx.createBufferSource(); src.loop = true;
  src.buffer = id === 'rain' || id === 'shush' ? noise() : brown();
  const f1 = ctx.createBiquadFilter(), f2 = ctx.createBiquadFilter(), g = ctx.createGain();
  src.connect(f1); f1.connect(f2); f2.connect(g); g.connect(bus);
  nodes.push(src);
  const lfo = (freq, depth, target, offset = 0) => {
    const o = ctx.createOscillator(); o.frequency.value = freq;
    const og = ctx.createGain(); og.gain.value = depth; o.connect(og); og.connect(target);
    if (offset) target.value = offset;
    o.start(); nodes.push(o);
  };
  let extra = null;
  if (id === 'rain') {
    f1.type = 'highpass'; f1.frequency.value = 500; f2.type = 'lowpass'; f2.frequency.value = 7000; g.gain.value = 0.11;
    // droplets
    const timer = setInterval(() => {
      for (let k = 0; k < 3; k++) if (Math.random() < 0.6) tone({ f: 1800 + Math.random() * 2600, t: Math.random() * 0.2, dur: 0.03, gain: 0.012 + Math.random() * 0.02, dest: bus });
    }, 120);
    extra = () => clearInterval(timer);
  } else if (id === 'ocean') {
    f1.type = 'lowpass'; f1.frequency.value = 700; f2.type = 'highpass'; f2.frequency.value = 60;
    g.gain.value = 0.25; lfo(0.09, 0.22, g.gain); lfo(0.09, 500, f1.frequency);
  } else if (id === 'womb') {
    f1.type = 'lowpass'; f1.frequency.value = 260; f2.type = 'highpass'; f2.frequency.value = 30; g.gain.value = 0.5;
    lfo(0.18, 0.12, g.gain);
    const period = 60 / 66; let next = ctx.currentTime + 0.2;
    const timer = setInterval(() => {
      while (next < ctx.currentTime + 0.3) {
        const t = next - ctx.currentTime;
        tone({ f: 58, t, dur: 0.18, gain: 0.32, glideTo: 38, dest: bus });
        tone({ f: 52, t: t + 0.26, dur: 0.16, gain: 0.2, glideTo: 36, dest: bus });
        next += period;
      }
    }, 80);
    extra = () => clearInterval(timer);
  } else { // shush
    f1.type = 'lowpass'; f1.frequency.value = 3800; f2.type = 'highpass'; f2.frequency.value = 180; g.gain.value = 0.09;
  }
  src.start();
  return () => { nodes.forEach(n => { try { n.stop(); } catch {} }); extra?.(); };
}

/**
 * Plays a bundled alarm sound (sounds/mycare_*.wav) for preview. It is a long sound, so it stops
 * calm sounds / heartbeat and any earlier preview first. Pressing the same preview again within
 * a moment is ignored (accidental double tap); pressing it again later stops it.
 */
let lastPreview = { kind: null, at: 0 };
export function previewAlarm(kind) {
  noteSound();
  const t = now();
  if (lastPreview.kind === kind && t - lastPreview.at < 600) return;
  lastPreview = { kind, at: t };
  if (long?.kind === 'preview' && long.id === kind) { stopLong(); return; }
  if (kind === 'default') { previewSynth(); return; }
  const audio = new Audio(`sounds/mycare_${kind}.wav`);
  audio.volume = Math.min(1, (S().volume ?? 0.8) + 0.2);
  let alive = true;
  claimLong('preview', kind, () => {
    alive = false;
    try { audio.pause(); audio.removeAttribute('src'); audio.load(); } catch {}
  });
  audio.addEventListener('ended', () => { if (alive && long?.kind === 'preview' && long.id === kind) long = null; });
  const p = audio.play();
  // Only fall back to the synthesized bells if the file really cannot play. A preview that was
  // stopped before it started rejects with AbortError: that must stay silent (it caused doubles).
  p?.catch?.(e => { if (alive && e?.name !== 'AbortError' && long?.kind === 'preview' && long.id === kind) previewSynth(kind); });
}

function previewSynth(id = 'default') {
  if (!ensure()) return;
  unlock();
  const chain = longChain(0);
  chain.fade.gain.value = 1;
  const wet = ctx.createGain(); wet.connect(verbBus);
  [76, 80, 83, 88].forEach((m, i) => bell(m, i * 0.16, 0.12, 2, { dest: chain.fade, wet }));
  let done = false;
  const end = setTimeout(() => { if (long?.kind === 'preview' && long.id === id && !done) long = null; }, 2700);
  claimLong('preview', id, () => {
    done = true; clearTimeout(end);
    const t = ctx.currentTime;
    for (const g of [chain.fade, wet]) { try { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, 0.03); } catch {} }
    setTimeout(() => { try { chain.duckG.disconnect(); wet.disconnect(); } catch {} }, 600);
  }, chain);
}
export const stopPreview = () => stopLong('preview');


// ---------- tap sound (replaces vibration on taps) ----------
/** Marks that something audible just started (speech, previews, calm sounds) so the tap sound steps aside. */
export function noteSound() { lastAnyFx = now(); }

// A soft, rounded "tock". It is played a moment after the tap so that, if the tap itself makes
// a sound (medicine chime, water drop, kick pop, …), the tap sound is skipped — never two at once.
export function tapSound() {
  if (S().tapSound === false) return;
  setTimeout(() => {
    if (!on()) return;
    const t = now();
    if (t - lastTap < 90) return;          // one tap, one sound (labels fire two clicks)
    if (t - lastAnyFx < 160) return;       // the tap already made its own sound
    lastTap = t;
    const t0 = ctx.currentTime;
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(1050, t0); o.frequency.exponentialRampToValueAtTime(680, t0 + 0.045);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.05, t0 + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.06);
    o.connect(g); g.connect(master);
    o.start(t0); o.stop(t0 + 0.08);
    try { window.dispatchEvent(new CustomEvent('mycare:tap')); } catch {}
  }, 0);
}
