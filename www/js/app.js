// app.js — boot, routing, theme, notification wiring.
import { state, load, save, subscribe, flushAll } from './store.js';
import { icon } from './icons.js';
import { $, toast, closeTopSheet, haptic } from './ui.js';
import { initNotifications, syncAll } from './notifications.js';
import { setTaken, pruneOldDoses } from './meds.js';
import { todayKey } from './pregnancy.js';
import { showOnboarding } from './views/onboarding.js';
import { autoCheckForUpdate, initUpdater } from './update.js';
import { sfx } from './sound.js';
import { speak, medicinePhrase, allDonePhrase, greetingPhrase } from './voice.js';
import { slotLabel } from './meds.js';
import * as sounds from './views/sounds.js';

import * as home from './views/home.js';
import * as growth from './views/growth.js';
import * as meds from './views/medicines.js';
import * as food from './views/food.js';
import * as more from './views/more.js';
import * as motivation from './views/motivation.js';
import * as breathe from './views/breathe.js';
import * as kicks from './views/kicks.js';
import * as weight from './views/weight.js';
import * as appointments from './views/appointments.js';
import * as journal from './views/journal.js';
import * as bag from './views/bag.js';
import * as settings from './views/settings.js';

const VIEWS = { home, growth, meds, food, more, motivation, breathe, kicks, weight, appointments, journal, bag, settings, sounds };
const TABS = [
  { key: 'home', label: 'Home', icon: 'home' },
  { key: 'growth', label: 'Baby', icon: 'baby' },
  { key: 'meds', label: 'Medicines', icon: 'pill' },
  { key: 'food', label: 'Food', icon: 'bowl' },
  { key: 'more', label: 'More', icon: 'grid' },
];
const TAB_OF = { motivation: 'more', breathe: 'more', kicks: 'more', weight: 'more', appointments: 'more', journal: 'more', bag: 'more', settings: 'more', sounds: 'more' };
const TAB_ORDER = TABS.map(t => t.key);

let current = null;       // { name, el, mod }
let started = false;

const Cap = () => window.Capacitor;
const native = () => !!Cap()?.isNativePlatform?.();

// ---------------- theme ----------------
export function applyTheme() {
  const pref = state.settings.theme || 'light';
  const dark = pref === 'dark' || (pref === 'auto' && window.matchMedia?.('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  const color = dark ? '#1E1522' : '#FCE4EE';
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', color);
  try {
    const SB = Cap()?.Plugins?.StatusBar;
    if (SB && native()) {
      SB.setBackgroundColor({ color });
      SB.setStyle({ style: dark ? 'DARK' : 'LIGHT' });
    }
  } catch (e) { console.warn('StatusBar', e); }
}

// ---------------- routing ----------------
function routeName() {
  const h = (location.hash || '').replace(/^#\/?/, '').split('?')[0];
  return VIEWS[h] ? h : 'home';
}

export function go(name, { replace = false } = {}) {
  if (!VIEWS[name]) name = 'home';
  if (replace) history.replaceState(null, '', '#' + name);
  else if (routeName() !== name) location.hash = name;
  else render(name);
  if (replace) render(name);
}

function render(name, { keepScroll = false } = {}) {
  const mod = VIEWS[name];
  const app = $('#app');
  const prev = current;
  if (prev && prev.name === name && keepScroll) {
    const y = prev.el.scrollTop;
    prev.el.innerHTML = '';
    mod.render(prev.el, ctx);
    prev.el.scrollTop = y;
    return;
  }
  const el = document.createElement('section');
  el.className = 'view';
  el.dataset.view = name;
  // direction-aware transition
  const a = TAB_ORDER.indexOf(TAB_OF[name] || name), b = prev ? TAB_ORDER.indexOf(TAB_OF[prev.name] || prev.name) : a;
  let dir = 'fade';
  if (prev) {
    if (TAB_OF[name] && !TAB_OF[prev.name]) dir = 'push';
    else if (!TAB_OF[name] && TAB_OF[prev.name] && name === 'more') dir = 'pop';
    else if (a !== b) dir = a > b ? 'left' : 'right';
  }
  el.classList.add('enter-' + dir);
  mod.render(el, ctx);
  app.appendChild(el);
  if (prev) {
    prev.mod.destroy?.();
    prev.el.classList.add('leave');
    setTimeout(() => prev.el.remove(), 300);
  }
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove('enter-' + dir)));
  current = { name, el, mod };
  updateTabbar(name);
  el.scrollTop = 0;
}

function updateTabbar(name) {
  const active = TAB_OF[name] || name;
  document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.dataset.tab === active));
  const bar = $('#tabbar');
  bar.hidden = false;
  bar.classList.toggle('hidden-bar', name === 'breathe');
}

function buildTabbar() {
  const bar = $('#tabbar');
  bar.innerHTML = TABS.map(t => `
    <button class="tab" data-tab="${t.key}" aria-label="${t.label}">
      <span class="tab-ic">${icon(t.icon, '', 24)}</span><span class="tab-label">${t.label}</span>
    </button>`).join('');
  bar.addEventListener('click', e => {
    const b = e.target.closest('.tab');
    if (!b) return;
    haptic('Light');
    const k = b.dataset.tab;
    if (k === (TAB_OF[current?.name] || current?.name) && current?.name !== k) { go(k); return; }
    if (current?.name === k) { current.el.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    go(k);
  });
}

// ---------------- context passed to views ----------------
let syncTimer;
export function resync(force = false) {
  clearTimeout(syncTimer);
  syncTimer = setTimeout(async () => {
    const r = await syncAll({ force });
    if (r && r.ok === false && r.error) console.warn('Notification sync:', r.error);
  }, 250);
}

export const ctx = {
  go,
  back: () => { if (history.length > 1) history.back(); else go('home'); },
  refresh: () => current && current.name !== 'breathe' && render(current.name, { keepScroll: true }),
  resync,
  applyTheme,
  current: () => current?.name,
};

// ---------------- sounds & voice wiring ----------------
// A notification can reach us twice (received while open, then tapped). Each one is spoken at
// most once: we remember what was spoken, and a tap only moves a still-waiting voice earlier.
const SPOKEN_TTL = 5 * 60000;
const spokenNotifs = new Map();   // key -> time spoken
const pendingNotifs = new Map();  // key -> { timer, at }
const notifKey = (n) => {
  const ex = n?.extra || {};
  return `${ex.type}:` + (n?.id != null ? n.id : `${ex.medId || ''}|${ex.slot ?? ''}|${ex.date || ''}|${n?.title || ''}`);
};

function notificationText(n) {
  const ex = n?.extra || {};
  if (ex.type === 'med') {
    const med = state.medicines.find(m => m.id === ex.medId);
    if (!med) return null;
    if (ex.date && state.doses[ex.date]?.[`${ex.medId}|${ex.slot}`]) return null; // already taken
    return medicinePhrase({ name: med.name, dose: med.dose, when: med.slots?.[ex.slot] ? slotLabel(med.slots[ex.slot]) : '' });
  }
  if (ex.type === 'test') return medicinePhrase({ name: 'test medicine', dose: 'one tablet', when: 'after breakfast' }) + ' Your voice reminders are working.';
  if (ex.type === 'appt') return `${n.title || 'Appointment reminder'}`.replace(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/gu, '').trim();
  return null;
}

/** Speak a notification once, `delay` ms from now. Exported for tests. */
export function speakForNotification(n, delay = 0, { requireVisible = false } = {}) {
  if (!notificationText(n)) return false;
  const key = notifKey(n), t = Date.now();
  // the test alarm always has the same id, so let it speak again after a short while
  for (const [k, at] of spokenNotifs) if (t - at > (k.startsWith('test:') ? 45000 : SPOKEN_TTL)) spokenNotifs.delete(k);
  if (spokenNotifs.has(key)) return false;
  const p = pendingNotifs.get(key);
  if (p && p.at <= t + delay) return false;            // already queued to speak sooner
  if (p) clearTimeout(p.timer);
  const timer = setTimeout(() => {
    pendingNotifs.delete(key);
    if (spokenNotifs.has(key)) return;
    // "received" while the app sits in the background: stay quiet, the tap will speak it
    if (requireVisible && document.visibilityState === 'hidden') return;
    const text = notificationText(n);                  // re-check: she may have tapped "Taken"
    if (!text) return;
    spokenNotifs.set(key, Date.now());
    speak(text);
  }, delay);
  pendingNotifs.set(key, { timer, at: t + delay });
  return true;
}

// One gentle sound per dose (fired by meds.js). Words only for the big moment.
window.addEventListener('mycare:taken', (e) => {
  const { taken, allDone } = e.detail || {};
  if (!taken) { sfx.undo(); return; }
  if (allDone) {
    sfx.celebrate(); haptic('Heavy');
    import('./ui.js').then(u => u.confetti?.());
    speak(allDonePhrase());   // waits for the bells to settle, then speaks once
  } else {
    sfx.success();
  }
});

// A short spoken hello on the first open of the day (after 5 am). At most once a day: the day is
// claimed in both storages *before* speaking, so resume / reload / live updates can't repeat it.
const GREET_KEY = 'mycare.greeted';
let greetArmed = false;
function greetedToday() {
  const d = todayKey();
  try { if (localStorage.getItem(GREET_KEY) === d) return true; } catch {}
  return state.settings.greetedOn === d;
}
function claimGreeting() {
  if (greetedToday()) return false;
  const d = todayKey();
  try { localStorage.setItem(GREET_KEY, d); } catch {}
  state.settings.greetedOn = d; save('profile');
  return true;
}
function dailyGreeting() {
  const s = state.settings;
  if (greetArmed || !s.dailyGreeting || s.sounds === false || s.voiceOn === false) return;
  if (new Date().getHours() < 5 || greetedToday()) return;
  greetArmed = true;
  const go = () => {
    greetArmed = false;
    if (!state.settings.dailyGreeting || !claimGreeting()) return;
    speak(greetingPhrase(new Date()));
  };
  // browsers need a tap before audio; native apps can speak straight away
  if (native()) setTimeout(go, 1800);
  else window.addEventListener('pointerdown', () => setTimeout(go, 300), { once: true });
}

// ---------------- boot ----------------
async function boot() {
  try { await load(); } catch (e) { console.error('load failed', e); }
  initUpdater(); // confirms this version works (else the updater rolls back automatically)
  applyTheme();
  window.matchMedia?.('(prefers-color-scheme: dark)').addEventListener?.('change', applyTheme);
  setupNativeListeners();
  setTimeout(() => $('#splash')?.classList.add('gone'), 350);
  setTimeout(() => $('#splash')?.remove(), 1200);

  if (!state.profile.onboarded || !state.profile.dueDate) {
    showOnboarding($('#app'), async () => {
      await flushAll();
      start();
      setTimeout(() => toast(`Welcome, ${state.profile.name || 'mama'}! 💗`), 400);
    });
  } else {
    start();
  }
}

function start() {
  if (started) return;
  started = true;
  pruneOldDoses();
  buildTabbar();
  window.addEventListener('hashchange', () => render(routeName()));
  render(routeName());
  initNotifications({
    onTaken: (medId, slot, date) => {
      setTaken(medId, +slot, date || todayKey(), true);
      toast('Marked as taken. Well done! 💗', { icon: 'check' });
      if (current) ctx.refresh();
    },
    onMedTap: (n) => speakForNotification(n, 600),
    onSnoozed: () => toast('Snoozed for 10 minutes', { icon: 'clock' }),
    onOpen: (where) => { if (VIEWS[where]) go(where); },
    onReceived: (n) => {
      if (current && ['home', 'meds'].includes(current.name)) ctx.refresh();
      // the alarm sound plays first; then the voice says which medicine
      const wait = { voice: 6500, bells: 5200, chime: 4300 }[state.settings.alarmSound] ?? 1500;
      speakForNotification(n, wait, { requireVisible: true });
    },
    onWebNotify: (title, body) => toast(`${title} — ${body}`, { icon: 'bell', ms: 5000 }),
  }).then(() => syncAll()).catch(e => console.warn('notif init', e));

  dailyGreeting();

  // quietly look for a newer version on GitHub (at most every 12 h)
  setTimeout(() => autoCheckForUpdate().catch(() => {}), 5000);

  // keep "time-sensitive" screens fresh (countdowns, greeting)
  setInterval(() => { if (current && current.mod.tick) current.mod.tick(current.el, ctx); }, 30000);
  let lastDay = todayKey();
  setInterval(() => { const d = todayKey(); if (d !== lastDay) { lastDay = d; ctx.refresh(); resync(); } }, 60000);
}

let lastResume = 0;
function setupNativeListeners() {
  const App = Cap()?.Plugins?.App;
  if (App && native()) {
    try {
      App.addListener('backButton', () => {
        if (closeTopSheet()) return;
        if (document.querySelector('.onboarding')) { document.querySelector('.onboarding [data-ob-back]:not([hidden])')?.click(); return; }
        const name = current?.name;
        if (name && TAB_OF[name]) { go(TAB_OF[name]); return; }
        if (name && name !== 'home') { go('home'); return; }
        App.minimizeApp ? App.minimizeApp() : App.exitApp();
      });
      App.addListener('appStateChange', ({ isActive }) => {
        if (!isActive) { flushAll(); return; }
        if (!started) return;
        if (Date.now() - lastResume > 60000) { lastResume = Date.now(); resync(); }
        if (current) ctx.refresh();
        dailyGreeting(); // a new day while the app stayed in memory (guarded: once a day)
      });
    } catch (e) { console.warn('App listeners', e); }
  } else {
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeTopSheet(); });
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) flushAll(); });
}

subscribe(section => {
  if (section === 'profile' || section === 'all') applyTheme();
});

boot();
