// store.js — persistent app state.
// Uses @capacitor/preferences on device and localStorage in the browser.
// Data is kept as JSON under a few keys, each with a version field.

export const DATA_VERSION = 1;

const KEYS = {
  profile: 'mycare.profile',   // profile, meals, settings
  meds: 'mycare.meds',         // medicines + dose log
  logs: 'mycare.logs',         // food, water, kicks, weights, journal, bag, appointments
};

const Prefs = () => window.Capacitor?.Plugins?.Preferences;
const isNative = () => !!window.Capacitor?.isNativePlatform?.() && !!Prefs();

async function rawGet(key) {
  try {
    if (isNative()) {
      const r = await Prefs().get({ key });
      return r?.value ?? null;
    }
  } catch (e) { console.warn('Preferences.get failed, using localStorage', e); }
  try { return localStorage.getItem(key); } catch { return null; }
}

async function rawSet(key, value) {
  try {
    if (isNative()) { await Prefs().set({ key, value }); return; }
  } catch (e) { console.warn('Preferences.set failed, using localStorage', e); }
  try { localStorage.setItem(key, value); } catch (e) { console.warn('localStorage full?', e); }
}

async function rawRemove(key) {
  try { if (isNative()) await Prefs().remove({ key }); } catch {}
  try { localStorage.removeItem(key); } catch {}
}

export function defaultState() {
  return {
    profile: {
      name: '',
      dueDate: null,       // 'YYYY-MM-DD'
      method: 'due',       // 'due' | 'lmp' | 'month'
      onboarded: false,
      babyName: '',
      createdAt: Date.now(),
    },
    meals: { breakfast: '08:00', lunch: '13:30', dinner: '20:00', bedtime: '22:30' },
    settings: {
      theme: 'light',            // 'light' | 'dark' | 'auto'
      medNotif: true,
      waterGoal: 8,
      waterReminders: false,
      waterStart: '09:00',
      waterEnd: '21:00',
      motivationNotif: true,
      motivationTime: '08:30',
      apptNotif: true,
      units: 'kg',
      // sounds & voice
      sounds: true,              // in-app sound effects (dose chime, water, kicks)
      volume: 0.8,               // 0..1 in-app volume
      alarmSound: 'voice',       // 'voice' | 'chime' | 'bells' | 'default'
      voiceOn: true,             // speak medicine reminders when the app is open
      voiceRate: 1.0,            // speech speed
      dailyGreeting: true,       // short spoken hello on first open of the day (no numbers)
      soundsV2: true,            // sound system v2 applied (see migrateSettings)
      breathVoice: true,         // spoken breathing coach
      calmTimer: 30,             // minutes; 0 = off
    },
    medicines: [],
    nextNid: 1,
    doses: {},          // { 'YYYY-MM-DD': { 'medId|slotIdx': takenTimestamp } }
    food: {},           // { 'YYYY-MM-DD': { breakfast:[], lunch:[], dinner:[], snacks:[] } }
    water: {},          // { 'YYYY-MM-DD': glasses }
    kicks: [],          // [{ start, end, count }]
    weights: [],        // [{ date, kg }]
    journal: {},        // { 'YYYY-MM-DD': { mood, text } }
    bag: { checked: {}, custom: [] },
    appointments: [],   // [{ id, nid, title, doctor, place, datetime, notes }]
    nextApptNid: 1,
  };
}

export const state = defaultState();
const listeners = new Set();

export function subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); }
function emit(section) { listeners.forEach(fn => { try { fn(section); } catch (e) { console.error(e); } }); }

function pick(obj, keys) { const o = {}; keys.forEach(k => { o[k] = obj[k]; }); return o; }
const SECTIONS = {
  profile: ['profile', 'meals', 'settings'],
  meds: ['medicines', 'nextNid', 'doses'],
  logs: ['food', 'water', 'kicks', 'weights', 'journal', 'bag', 'appointments', 'nextApptNid'],
};

function mergeDeep(target, src) {
  if (!src || typeof src !== 'object') return target;
  for (const k of Object.keys(src)) {
    const v = src[k];
    if (v && typeof v === 'object' && !Array.isArray(v) && target[k] && typeof target[k] === 'object' && !Array.isArray(target[k])) {
      mergeDeep(target[k], v);
    } else if (v !== undefined) {
      target[k] = v;
    }
  }
  return target;
}

function migrate(section, data) {
  // Future migrations go here: if (data.version < 2) { ... }
  return data;
}

// One-time settings migrations. Saved settings are merged over the defaults, so a changed
// default never reaches someone who already uses the app: apply it here once.
function migrateSettings(saved) {
  if (!saved || saved.soundsV2) return false;
  const s = state.settings;
  delete s.tapSounds;           // tap ticks were removed in sound system v2
  s.soundsV2 = true;
  return true;
}

export async function load() {
  let changed = false;
  for (const [section, key] of Object.entries(KEYS)) {
    const raw = await rawGet(key);
    if (!raw) continue;
    try {
      const parsed = migrate(section, JSON.parse(raw));
      const fields = pick(parsed.data || {}, SECTIONS[section]);
      mergeDeep(state, fields);
      if (section === 'profile') changed = migrateSettings(fields.settings || {}) || changed;
    } catch (e) { console.error('Could not parse stored', key, e); }
  }
  if (changed) { clearTimeout(timers.profile); timers.profile = setTimeout(() => flush('profile'), 150); }
  return state;
}

const timers = {};
export function save(section) {
  const sections = section ? [section] : Object.keys(KEYS);
  sections.forEach(s => {
    clearTimeout(timers[s]);
    timers[s] = setTimeout(() => flush(s), 150);
  });
  emit(section || 'all');
}

export async function flush(section) {
  const payload = JSON.stringify({ version: DATA_VERSION, savedAt: Date.now(), data: pick(state, SECTIONS[section]) });
  await rawSet(KEYS[section], payload);
}

export async function flushAll() {
  for (const s of Object.keys(KEYS)) { clearTimeout(timers[s]); await flush(s); }
}

export function exportJSON() {
  return JSON.stringify({ app: 'My Care', version: DATA_VERSION, exportedAt: new Date().toISOString(), data: state }, null, 2);
}

export async function importJSON(text) {
  const parsed = JSON.parse(text);
  const data = parsed?.data;
  if (!data || typeof data !== 'object' || !data.profile) throw new Error('This file does not look like a My Care backup.');
  const fresh = defaultState();
  mergeDeep(fresh, data);
  Object.keys(state).forEach(k => delete state[k]);
  Object.assign(state, fresh);
  await flushAll();
  emit('all');
}

export async function resetAll() {
  for (const key of Object.values(KEYS)) await rawRemove(key);
  const fresh = defaultState();
  Object.keys(state).forEach(k => delete state[k]);
  Object.assign(state, fresh);
  emit('all');
}
