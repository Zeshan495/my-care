// voice.js — spoken words using the phone's own text-to-speech
// (@capacitor-community/text-to-speech on Android, speechSynthesis in a browser).
import { state } from './store.js';
import { getPregnancy } from './pregnancy.js';
import { weekInfo, FRUITS } from './data/growth.js';

const TTS = () => window.Capacitor?.Plugins?.TextToSpeech;
const native = () => !!window.Capacitor?.isNativePlatform?.() && !!TTS();
const S = () => state.settings;

export const herName = () => (state.profile.name || '').trim();

let queue = Promise.resolve();

/** Speak text. opts.force speaks even when sounds are switched off (e.g. "Test voice"). */
export function speak(text, opts = {}) {
  if (!text) return Promise.resolve();
  if (!opts.force && (S().sounds === false || S().voiceOn === false)) return Promise.resolve();
  const rate = opts.rate ?? S().voiceRate ?? 1.0;
  const run = async () => {
    try {
      if (native()) {
        await TTS().speak({ text, lang: 'en-US', rate: rate * 0.95, pitch: opts.pitch ?? 1.05, volume: 1.0, category: 'playback' });
        return;
      }
      if ('speechSynthesis' in window) {
        await new Promise(res => {
          const u = new SpeechSynthesisUtterance(text);
          u.lang = 'en-US'; u.rate = rate; u.pitch = opts.pitch ?? 1.05;
          const v = speechSynthesis.getVoices().find(v => /en(-|_)(US|GB)/.test(v.lang) && /female|samantha|zira|google us/i.test(v.name));
          if (v) u.voice = v;
          u.onend = u.onerror = res;
          speechSynthesis.speak(u);
          setTimeout(res, 15000);
        });
      }
    } catch (e) { console.warn('speak failed', e); }
  };
  if (opts.interrupt) { stopSpeaking(); queue = run(); }
  else queue = queue.then(run);
  return queue;
}

export async function stopSpeaking() {
  try { if (native()) await TTS().stop(); else window.speechSynthesis?.cancel(); } catch {}
}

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

export function greetingPhrase(now = new Date()) {
  const n = herName();
  const h = now.getHours();
  const part = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  let text = `${part}${n ? ', ' + n : ''}.`;
  try {
    const p = getPregnancy(state.profile.dueDate);
    if (p && !p.overdue && p.displayWeek >= 1) {
      const d = p.dayOfWeek ? ` and ${p.dayOfWeek} day${p.dayOfWeek === 1 ? '' : 's'}` : '';
      text += ` Today you are ${p.completedWeeks ?? p.displayWeek} weeks${d} pregnant.`;
      const w = weekInfo(p.displayWeek);
      if (w?.fruit && FRUITS[w.fruit]) text += ` Your baby is about the size of ${FRUITS[w.fruit]}.`;
      if (p.daysToGo > 0) text += ` ${p.daysToGo} days to go.`;
    }
  } catch {}
  text += ' ' + pick(['Have a gentle day.', 'Remember to drink some water.', 'You are doing beautifully.', 'Take a deep breath, you have got this.']);
  return text;
}
