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

// ---------- building blocks ----------
function tone({ f = 440, type = 'sine', t = 0, dur = 0.3, gain = 0.2, attack = 0.005, glideTo = null, verb = 0, dest = master }) {
  const t0 = ctx.currentTime + t;
  const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t0);
  if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, t0 + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(dest);
  if (verb) { const s = ctx.createGain(); s.gain.value = verb; g.connect(s); s.connect(verbBus); }
  o.start(t0); o.stop(t0 + dur + 0.05);
  return g;
}

function bell(m, t = 0, gain = 0.16, dur = 1.6, dest = master) {
  const f = mtof(m);
  tone({ f, t, dur, gain, verb: 0.9, dest });
  tone({ f: f * 2, t, dur: dur * 0.55, gain: gain * 0.35, verb: 0.9, dest });
  tone({ f: f * 3.01, t, dur: dur * 0.3, gain: gain * 0.15, verb: 0.9, dest });
}

function musicBoxNote(m, t, gain = 0.13, dest = master) {
  const f = mtof(m);
  tone({ f, t, dur: 1.8, gain, attack: 0.003, verb: 1, dest });
  tone({ f: f * 2, t, dur: 0.5, gain: gain * 0.3, attack: 0.002, verb: 1, dest });
  tone({ f: f * 3.98, t, dur: 0.22, gain: gain * 0.12, attack: 0.002, verb: 1, dest });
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

// ---------- sound effects ----------
export const sfx = {
  tap() { if (!on() || S().tapSounds === false) return; tone({ f: 1650, t: 0, dur: 0.045, gain: 0.035, attack: 0.002 }); },
  soft() { if (!on()) return; tone({ f: 880, dur: 0.12, gain: 0.05 }); },
  success() { if (!on()) return; bell(84, 0, 0.12, 1.2); bell(88, 0.09, 0.12, 1.4); },
  undo() { if (!on()) return; tone({ f: 660, dur: 0.18, gain: 0.06, glideTo: 440 }); },
  celebrate() {
    if (!on()) return;
    [72, 76, 79, 84, 88, 91, 96].forEach((m, i) => bell(m, i * 0.075, 0.1, 1.6));
    for (let i = 0; i < 10; i++) tone({ f: 2400 + Math.random() * 2400, t: 0.5 + Math.random() * 0.9, dur: 0.18, gain: 0.025, verb: 1 });
  },
  drop() { if (!on()) return; tone({ f: 1100, dur: 0.16, gain: 0.12, glideTo: 380, verb: 0.4 }); tone({ f: 1500, t: 0.07, dur: 0.1, gain: 0.04, glideTo: 900 }); },
  pop() { if (!on()) return; tone({ f: 320, dur: 0.14, gain: 0.18, glideTo: 620, attack: 0.002 }); tone({ f: 1200, t: 0.02, dur: 0.06, gain: 0.03 }); },
  whoosh() { if (!on()) return; noiseBurst({ dur: 0.32, gain: 0.05, f: 500, fTo: 2600, q: 0.8 }); },
  open() { if (!on()) return; bell(79, 0, 0.06, 0.8); bell(86, 0.06, 0.05, 0.9); },
  alarmPreview() { if (!on()) return; [76, 80, 83, 88].forEach((m, i) => bell(m, i * 0.16, 0.14, 2)); },
  // breathing guide
  breathIn(sec = 4) { if (!on()) return; pad([60, 67, 72], sec, 'up'); },
  breathHold() { if (!on()) return; bell(84, 0, 0.05, 1.2); },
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

// ---------- baby heartbeat (a simulated doppler-style heartbeat) ----------
let hb = null;
export function startHeartbeat(bpm = 145, onBeat) {
  if (!ensure()) return;
  unlock();
  stopHeartbeat();
  const bus = ctx.createGain(); bus.gain.value = 0.0001; bus.connect(master);
  bus.gain.exponentialRampToValueAtTime(1, ctx.currentTime + 0.6);
  // constant soft "whoosh" bed, like a doppler monitor
  const bed = ctx.createBufferSource(); bed.buffer = brown(); bed.loop = true;
  const bf = ctx.createBiquadFilter(); bf.type = 'lowpass'; bf.frequency.value = 420;
  const bg = ctx.createGain(); bg.gain.value = 0.05;
  bed.connect(bf); bf.connect(bg); bg.connect(bus); bed.start();
  const period = 60 / bpm;
  let next = ctx.currentTime + 0.1;
  const timer = setInterval(() => {
    while (next < ctx.currentTime + 0.3) {
      const t = next - ctx.currentTime;
      beat(t, bus, 1); beat(t + period * 0.34, bus, 0.6);
      if (onBeat) setTimeout(onBeat, Math.max(0, t * 1000));
      next += period * (0.98 + Math.random() * 0.04);
    }
  }, 60);
  hb = { bus, bed, timer };
}
function beat(t, bus, k) {
  noiseBurst({ t, dur: 0.11, gain: 0.32 * k, type: 'bandpass', f: 260, q: 1.4, fTo: 150, dest: bus });
  tone({ f: 70, t, dur: 0.12, gain: 0.22 * k, glideTo: 45, dest: bus });
}
export function stopHeartbeat() {
  if (!hb) return;
  const { bus, bed, timer } = hb; hb = null;
  clearInterval(timer);
  try { bus.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.15); bed.stop(ctx.currentTime + 0.8); } catch {}
}
export const heartbeatPlaying = () => !!hb;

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

let calm = null; // { id, bus, stop() }
export const calmPlaying = () => calm?.id || null;

export function playCalm(id) {
  if (!ensure()) return;
  unlock();
  stopCalm();
  const bus = ctx.createGain(); bus.gain.value = 0.0001; bus.connect(master);
  bus.gain.exponentialRampToValueAtTime(1, ctx.currentTime + 1.2);
  const stops = [];
  if (LULLABIES[id]) stops.push(loopMelody(LULLABIES[id], bus));
  else stops.push(ambient(id, bus));
  calm = { id, bus, stop: () => stops.forEach(f => f()) };
}

export function stopCalm(fadeSec = 0.8) {
  if (!calm) return;
  const c = calm; calm = null;
  try { c.bus.gain.setTargetAtTime(0.0001, ctx.currentTime, fadeSec / 4); } catch {}
  setTimeout(() => c.stop(), fadeSec * 1000 + 200);
}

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

/** Plays a bundled alarm sound file for preview (sounds/mycare_*.wav). */
let previewAudio = null;
export function previewAlarm(kind) {
  try { previewAudio?.pause(); } catch {}
  if (kind === 'default') { sfx.alarmPreview(); return; }
  previewAudio = new Audio(`sounds/mycare_${kind}.wav`);
  previewAudio.volume = Math.min(1, (S().volume ?? 0.8) + 0.2);
  previewAudio.play().catch(() => sfx.alarmPreview());
}
