// notifications.js — local notifications (Capacitor LocalNotifications on Android,
// Web Notification API / in-page timers as a browser fallback for previewing).
import { state } from './store.js';
import { SLOT, slotTime, slotLabel, activeOn } from './meds.js';
import { toMin, fmtTime, parseYmd, addDays, startOfDay, ymd, dayIndex } from './pregnancy.js';
import { affirmationFor } from './data/affirmations.js';

const LN = () => window.Capacitor?.Plugins?.LocalNotifications;
export const isNative = () => !!window.Capacitor?.isNativePlatform?.() && !!LN();

const SMALL_ICON = 'ic_stat_mycare';
const ICON_COLOR = '#E85D8E';
const CH_MED = 'medicine_alarms', CH_GENTLE = 'gentle_reminders', CH_APPT = 'appointments';
// One channel per alarm sound (Android fixes a channel's sound once it is created).
export const ALARM_SOUNDS = {
  voice: { channel: 'med_voice_v1', sound: 'mycare_voice.wav', label: 'Spoken reminder', sub: 'A voice says it’s medicine time' },
  chime: { channel: 'med_chime_v1', sound: 'mycare_chime.wav', label: 'Gentle chime', sub: 'Soft rising bells' },
  bells: { channel: 'med_bells_v1', sound: 'mycare_bells.wav', label: 'Music box', sub: 'A tiny lullaby' },
  default: { channel: CH_MED, sound: null, label: 'Phone’s default', sub: 'Your usual notification sound' },
};
export const medChannel = () => (ALARM_SOUNDS[state.settings.alarmSound] || ALARM_SOUNDS.voice).channel;
const medSound = () => (ALARM_SOUNDS[state.settings.alarmSound] || ALARM_SOUNDS.voice).sound || undefined; // for Android 7 and older
export const TEST_ID = 99999;
const SNOOZE_BASE = 9000000;
const MANAGED_MAX = 9000000;
const WINDOW_DAYS = 21;

let handlers = {};
let webTimer = null;
const webFired = new Set();

// ---------- setup ----------
export async function initNotifications(h = {}) {
  handlers = h;
  if (!isNative()) { startWebScheduler(); return; }
  const ln = LN();
  try {
    await ln.createChannel({ id: CH_MED, name: 'Medicine alarms', description: 'Reminders to take your medicines on time', importance: 5, visibility: 1, vibration: true, lights: true, lightColor: ICON_COLOR });
    for (const [k, a] of Object.entries(ALARM_SOUNDS)) {
      if (!a.sound) continue;
      await ln.createChannel({ id: a.channel, name: `Medicine alarms · ${a.label}`, description: 'Reminders to take your medicines on time', importance: 5, visibility: 1, vibration: true, lights: true, lightColor: ICON_COLOR, sound: a.sound });
    }
    await ln.createChannel({ id: CH_APPT, name: 'Appointments', description: 'Doctor appointment reminders', importance: 4, visibility: 1, vibration: true, lights: true, lightColor: ICON_COLOR });
    await ln.createChannel({ id: CH_GENTLE, name: 'Gentle reminders', description: 'Water and daily motivation', importance: 3, visibility: 1, vibration: false });
  } catch (e) { console.warn('createChannel failed', e); }
  try {
    await ln.registerActionTypes({ types: [{ id: 'MED_ACTIONS', actions: [
      { id: 'taken', title: 'Taken ✓' },
      { id: 'snooze', title: 'Snooze 10 min' },
    ] }] });
  } catch (e) { console.warn('registerActionTypes failed', e); }
  try {
    await ln.addListener('localNotificationActionPerformed', (ev) => onAction(ev));
    await ln.addListener('localNotificationReceived', (n) => handlers.onReceived?.(n));
    // Older channels from before the sound choice existed are kept for "Phone's default".
  } catch (e) { console.warn('addListener failed', e); }
}

async function onAction(ev) {
  try {
    const n = ev?.notification || {};
    const extra = n.extra || {};
    const action = ev?.actionId;
    if (extra.type === 'med') {
      if (action === 'taken') handlers.onTaken?.(extra.medId, extra.slot, extra.date);
      else if (action === 'snooze') { await snooze(n, 10); handlers.onSnoozed?.(extra); }
      else { handlers.onOpen?.('meds'); handlers.onMedTap?.(n); }
    } else if (extra.type === 'appt') handlers.onOpen?.('appointments');
    else if (extra.type === 'water') handlers.onOpen?.('food');
    else if (extra.type === 'motivation') handlers.onOpen?.('motivation');
  } catch (e) { console.error('action handling failed', e); }
}

// ---------- permissions ----------
export async function getPermission() {
  if (isNative()) {
    try { const r = await LN().checkPermissions(); return r.display; } catch { return 'prompt'; }
  }
  if (!('Notification' in window)) return 'denied';
  return Notification.permission === 'default' ? 'prompt' : Notification.permission;
}

export async function requestPermission() {
  if (isNative()) {
    try { const r = await LN().requestPermissions(); return r.display; } catch (e) { console.warn(e); return 'denied'; }
  }
  if (!('Notification' in window)) return 'denied';
  try { const r = await Notification.requestPermission(); return r === 'default' ? 'prompt' : r; } catch { return 'denied'; }
}

/** 'granted' | 'denied' | 'na' */
export async function getExactAlarm() {
  if (!isNative()) return 'na';
  try {
    if (!LN().checkExactNotificationSetting) return 'na';
    const r = await LN().checkExactNotificationSetting();
    return r?.exact_alarm || 'na';
  } catch { return 'na'; }
}

export async function openExactAlarmSettings() {
  if (!isNative()) return 'na';
  try { const r = await LN().changeExactNotificationSetting(); return r?.exact_alarm || 'na'; } catch (e) { console.warn(e); return 'na'; }
}

// ---------- building the desired schedule ----------
function medNotification(med, slot, i, extra = {}) {
  const time = slotTime(slot);
  const label = slotLabel(slot);
  const dose = med.dose ? `${med.dose} · ` : '';
  return {
    title: `Time for ${med.name} 💊`,
    body: `${dose}${label} (${fmtTime(time)})${med.notes ? ' — ' + med.notes : ''}`,
    largeBody: `${dose}${label} at ${fmtTime(time)}.${med.notes ? '\n' + med.notes : ''}\nYou're doing a wonderful job taking care of you and your baby.`,
    channelId: medChannel(), sound: medSound(),
    actionTypeId: 'MED_ACTIONS',
    smallIcon: SMALL_ICON,
    iconColor: ICON_COLOR,
    autoCancel: true,
    extra: { type: 'med', medId: med.id, slot: i, ...extra },
  };
}

export function buildDesired(now = new Date()) {
  const out = [];
  const s = state.settings;
  const today = startOfDay(now);

  // Medicines
  if (s.medNotif) {
    for (const med of state.medicines) {
      if (med.paused || !med.nid) continue;
      const start = parseYmd(med.startDate), end = parseYmd(med.endDate);
      if (end && end < today) continue;
      const windowed = (start && start > today) || (end && (end - today) / 86400000 < WINDOW_DAYS);
      med.slots.slice(0, 12).forEach((slot, i) => {
        const [h, m] = slotTime(slot).split(':').map(Number);
        if (!windowed) {
          const days = med.days && med.days.length && med.days.length < 7 ? med.days : null;
          if (!days) {
            out.push({ id: 100000 + med.nid * 100 + i * 8, ...medNotification(med, slot, i), schedule: { on: { hour: h, minute: m }, allowWhileIdle: true } });
          } else {
            days.forEach(wd => out.push({ id: 100000 + med.nid * 100 + i * 8 + (wd + 1), ...medNotification(med, slot, i), schedule: { on: { weekday: wd + 1, hour: h, minute: m }, allowWhileIdle: true } }));
          }
        } else {
          const first = start && start > today ? start : today;
          for (let d = 0; d < WINDOW_DAYS; d++) {
            const day = addDays(first, d);
            if (end && day > end) break;
            if (!activeOn(med, day)) continue;
            const at = new Date(day.getFullYear(), day.getMonth(), day.getDate(), h, m, 0, 0);
            if (at.getTime() <= now.getTime() + 5000) continue;
            out.push({ id: 3000000 + med.nid * 1000 + i * 60 + d, ...medNotification(med, slot, i, { date: ymd(day) }), schedule: { at, allowWhileIdle: true } });
          }
        }
      });
    }
  }

  // Water reminders every 2 hours
  if (s.waterReminders) {
    const a = toMin(s.waterStart || '09:00'), b = toMin(s.waterEnd || '21:00');
    let k = 0;
    for (let t = a; t <= b && k < 12; t += 120, k++) {
      out.push({ id: 20000 + k, title: 'Water break 💧', body: 'A glass of water for you and baby. Tap to log it in My Care.', channelId: CH_GENTLE, smallIcon: SMALL_ICON, iconColor: ICON_COLOR, autoCancel: true, extra: { type: 'water' }, schedule: { on: { hour: Math.floor(t / 60), minute: t % 60 }, allowWhileIdle: true } });
    }
  }

  // Daily motivation
  if (s.motivationNotif) {
    const [h, m] = (s.motivationTime || '08:30').split(':').map(Number);
    const passed = now.getHours() * 60 + now.getMinutes() >= h * 60 + m;
    const text = affirmationFor(dayIndex(now) + (passed ? 1 : 0));
    const name = state.profile.name ? `, ${state.profile.name}` : '';
    out.push({ id: 21000, title: `Good morning${name} 🌸`, body: text, largeBody: text, channelId: CH_GENTLE, smallIcon: SMALL_ICON, iconColor: ICON_COLOR, autoCancel: true, extra: { type: 'motivation' }, schedule: { on: { hour: h, minute: m }, allowWhileIdle: true } });
  }

  // Appointments: 1 day before + 2 hours before
  if (s.apptNotif) {
    for (const ap of state.appointments) {
      const when = new Date(ap.datetime);
      if (isNaN(when) || !ap.nid) continue;
      const opts = [[0, 24 * 60, 'Tomorrow'], [1, 120, 'In 2 hours']];
      for (const [k, minsBefore, lead] of opts) {
        const at = new Date(when.getTime() - minsBefore * 60000);
        if (at.getTime() <= now.getTime() + 5000) continue;
        const hh = `${String(when.getHours()).padStart(2, '0')}:${String(when.getMinutes()).padStart(2, '0')}`;
        out.push({ id: 30000 + ap.nid * 2 + k, title: `${lead}: ${ap.title || 'Doctor appointment'} 🩺`, body: `${fmtTime(hh)}${ap.doctor ? ' with ' + ap.doctor : ''}${ap.place ? ' · ' + ap.place : ''}`, channelId: CH_APPT, smallIcon: SMALL_ICON, iconColor: ICON_COLOR, autoCancel: true, extra: { type: 'appt', id: ap.id }, schedule: { at, allowWhileIdle: true } });
      }
    }
  }
  return out;
}

const sigOf = (n) => JSON.stringify([n.title, n.body, n.channelId, n.schedule?.on || (n.schedule?.at && new Date(n.schedule.at).getTime())]);
function loadSigs() { try { return JSON.parse(localStorage.getItem('mycare.notifsig') || '{}'); } catch { return {}; } }
function saveSigs(s) { try { localStorage.setItem('mycare.notifsig', JSON.stringify(s)); } catch {} }

let syncing = null;
/**
 * Make the OS schedule match the app state.
 * Cancels stale ids, (re)schedules everything else. Notifications that are currently
 * visible in the tray and unchanged are left alone so they are not dismissed.
 */
export function syncAll(opts = {}) {
  if (syncing) { syncing.then(() => syncAll(opts)); return syncing; }
  syncing = doSync(opts).catch(e => { console.error('syncAll failed', e); return { ok: false, error: String(e?.message || e) }; }).finally(() => { syncing = null; });
  return syncing;
}

async function doSync({ force = false } = {}) {
  const desired = buildDesired();
  if (!isNative()) { webDesired = desired; return { ok: true, count: desired.length, web: true }; }
  const ln = LN();
  const perm = await getPermission();
  if (perm !== 'granted') return { ok: false, reason: 'permission', count: 0 };

  const pending = ((await ln.getPending())?.notifications || []).map(n => +n.id);
  let delivered = [];
  try { delivered = ((await ln.getDeliveredNotifications())?.notifications || []).map(n => +n.id); } catch {}
  const deliveredSet = new Set(delivered);
  const desiredIds = new Set(desired.map(n => n.id));
  const sigs = loadSigs();

  const stale = pending.filter(id => id < MANAGED_MAX && id !== TEST_ID && !desiredIds.has(id));
  if (stale.length) await ln.cancel({ notifications: stale.map(id => ({ id })) });

  const toSchedule = desired.filter(n => force || !(deliveredSet.has(n.id) && sigs[n.id] === sigOf(n) && pending.includes(n.id)));
  const newSigs = {};
  desired.forEach(n => { newSigs[n.id] = sigOf(n); });
  for (let i = 0; i < toSchedule.length; i += 40) {
    await ln.schedule({ notifications: toSchedule.slice(i, i + 40) });
  }
  saveSigs(newSigs);
  return { ok: true, count: desired.length, scheduled: toSchedule.length, cancelled: stale.length };
}

// ---------- one-offs ----------
export async function testAlarm() {
  const n = {
    id: TEST_ID, title: 'My Care test alarm 💗', body: 'Your medicine reminders are working. Tap “Taken ✓” to try the buttons.',
    channelId: medChannel(), sound: medSound(), actionTypeId: 'MED_ACTIONS', smallIcon: SMALL_ICON, iconColor: ICON_COLOR, autoCancel: true,
    extra: { type: 'test' }, schedule: { at: new Date(Date.now() + 5000), allowWhileIdle: true },
  };
  if (isNative()) { await LN().schedule({ notifications: [n] }); return true; }
  setTimeout(() => webNotify(n.title, n.body), 5000);
  return true;
}

export async function snooze(n, minutes = 10) {
  const id = SNOOZE_BASE + (Math.floor(Date.now() / 1000) % 900000);
  const at = new Date(Date.now() + minutes * 60000);
  const copy = {
    id, title: (n.title || 'Medicine reminder').replace(/^(Snoozed: )?/, 'Snoozed: '), body: n.body || '',
    channelId: medChannel(), sound: medSound(), actionTypeId: 'MED_ACTIONS', smallIcon: SMALL_ICON, iconColor: ICON_COLOR, autoCancel: true,
    extra: { ...(n.extra || {}), snoozed: true }, schedule: { at, allowWhileIdle: true },
  };
  if (isNative()) await LN().schedule({ notifications: [copy] });
  else setTimeout(() => webNotify(copy.title, copy.body), minutes * 60000);
}

// ---------- browser fallback ----------
let webDesired = [];
function webNotify(title, body) {
  try {
    if ('Notification' in window && Notification.permission === 'granted') { new Notification(title, { body }); }
  } catch {}
  handlers.onWebNotify?.(title, body);
  console.info('[notification]', title, '—', body);
}
function startWebScheduler() {
  if (webTimer) return;
  webTimer = setInterval(() => {
    const now = new Date();
    const hm = now.getHours() * 60 + now.getMinutes();
    for (const n of webDesired) {
      const on = n.schedule?.on, at = n.schedule?.at;
      let due = false;
      if (on) due = on.hour * 60 + on.minute === hm && (!on.weekday || on.weekday === now.getDay() + 1);
      else if (at) due = Math.abs(new Date(at).getTime() - now.getTime()) < 30000;
      const key = `${n.id}@${ymd(now)}-${hm}`;
      if (due && !webFired.has(key)) { webFired.add(key); webNotify(n.title, n.body); }
    }
  }, 20000);
}
