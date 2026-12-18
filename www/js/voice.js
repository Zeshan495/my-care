// voice.js — spoken words using the phone's own text-to-speech
// (@capacitor-community/text-to-speech on Android, speechSynthesis in a browser).
import { state } from './store.js';
import { duck, fxRemainingMs, stopPreview, noteSound } from './sound.js';

const TTS = () => window.Capacitor?.Plugins?.TextToSpeech;
const native = () => !!window.Capacitor?.isNativePlatform?.() && !!TTS();
const S = () => state.settings;

export const herName = () => (state.profile.name || '').trim();

// Speech policy:
//  • one voice at a time and never a backlog: new speech stops the old one (and waits for the
//    native engine to really stop) before it starts;
//  • the same words asked for again within a few seconds are dropped (double handlers / taps);
//  • calm sounds and the heartbeat are softly ducked while she is speaking, and an alarm preview
//    is stopped; a chime that is still ringing gets a moment to settle first.
const REPEAT_MS = 4000;
let gen = 0;            // bumps on every new utterance / stop: older ones give up
let speaking = false;
let last = { key: '', at: 0 };
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

/** Speak text. opts.force speaks even when sounds are switched off (e.g. "Test voice"). */
export async function speak(text, opts = {}) {
  if (!text) return;
  if (!opts.force && (S().sounds === false || S().voiceOn === false)) return;
  const rate = opts.rate ?? S().voiceRate ?? 1.0;
  const pitch = opts.pitch ?? 1.05;
  const key = `${text}|${rate}`;
  const t = Date.now();
  if (key === last.key && t - last.at < (opts.repeatMs ?? REPEAT_MS)) return;
  last = { key, at: t };
  noteSound(); // this tap makes speech, so no tap sound on top
  const my = ++gen;
  if (speaking) await hardStop();
  if (my !== gen) return;
  const settle = Math.min(fxRemainingMs(), opts.settleMs ?? 900);
  if (settle > 30) { await sleep(settle); if (my !== gen) return; }
  speaking = true;
  stopPreview();
  duck(true);
  // safety net: some engines never report the end of an interrupted utterance
  const guess = Math.min(25000, 1500 + (text.length * 85) / rate);
  try {
    await Promise.race([say(text, rate, pitch), sleep(guess)]);
  } catch (e) { console.warn('speak failed', e); }
  if (my === gen) { speaking = false; duck(false); }
}

function say(text, rate, pitch) {
  if (native()) return TTS().speak({ text, lang: 'en-US', rate: rate * 0.95, pitch, volume: 1.0, category: 'playback' });
  if (!('speechSynthesis' in window)) return Promise.resolve();
  return new Promise(res => {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US'; u.rate = rate; u.pitch = pitch;
    const v = speechSynthesis.getVoices().find(v => /en(-|_)(US|GB)/.test(v.lang) && /female|samantha|zira|google us/i.test(v.name));
    if (v) u.voice = v;
    u.onend = u.onerror = () => res();
    speechSynthesis.speak(u);
  });
}

async function hardStop() {
  try {
    if (native()) await TTS().stop();
    else if (window.speechSynthesis) { window.speechSynthesis.cancel(); await sleep(60); }
  } catch {}
}

/** Stop talking now (leaving a screen, switching the voice off). */
export async function stopSpeaking() {
  gen++;
  const was = speaking;
  speaking = false;
  duck(false);
  if (was || !native()) await hardStop();
}

export const isSpeaking = () => speaking;

export const canSpeak = () => native() || 'speechSynthesis' in window;

// ---------- phrases ----------
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

export function medicinePhrase({ name, dose, when }) {
  const who = herName() ? `${herName()}, ` : '';
  return `${who}it's time for your ${name}${dose ? `, ${dose}` : ''}${when ? `, ${when.toLowerCase()}` : ''}.`;
}

export function praisePhrase() {
  const n = herName();
  return pick([
    `Well done${n ? ' ' + n : ''}! Baby says thank you.`,
    `Great job${n ? ', ' + n : ''}. One more step taking care of you both.`,
    `Taken. You're doing wonderfully${n ? ', ' + n : ''}.`,
  ]);
}

export function allDonePhrase() {
  const n = herName();
  return `Amazing${n ? ', ' + n : ''}! All your medicines are done for today. I'm so proud of you.`;
}

/** A short, warm hello: no numbers, no weeks, no countdowns. */
export function greetingPhrase(now = new Date()) {
  const n = herName();
  const h = now.getHours();
  const part = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  return `${part}${n ? ', ' + n : ''}. ` + pick(['Have a gentle day.', 'Be kind to yourself today.', 'You are doing beautifully.', 'Take it slow today.']);
}
