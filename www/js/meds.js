// meds.js — medicine timing logic, dose log, adherence.
import { state, save } from './store.js';
import { toMin, fromMin, ymd, parseYmd, addDays, startOfDay, todayKey } from './pregnancy.js';

export const SLOTS = [
  { key: 'before_breakfast', label: 'Before Breakfast', short: 'Before breakfast', meal: 'breakfast', dir: -1 },
  { key: 'after_breakfast', label: 'After Breakfast', short: 'After breakfast', meal: 'breakfast', dir: 1 },
  { key: 'before_lunch', label: 'Before Lunch', short: 'Before lunch', meal: 'lunch', dir: -1 },
  { key: 'after_lunch', label: 'After Lunch', short: 'After lunch', meal: 'lunch', dir: 1 },
  { key: 'before_dinner', label: 'Before Dinner', short: 'Before dinner', meal: 'dinner', dir: -1 },
  { key: 'after_dinner', label: 'After Dinner', short: 'After dinner', meal: 'dinner', dir: 1 },
  { key: 'bedtime', label: 'Bedtime', short: 'At bedtime', meal: 'bedtime', dir: 0 },
  { key: 'custom', label: 'Custom time', short: 'Custom time', meal: null, dir: 0 },
];
export const SLOT = Object.fromEntries(SLOTS.map(s => [s.key, s]));
export const MAX_SLOTS = 12;

/** Time ('HH:MM') a slot fires at, given meal times. */
export function slotTime(slot, meals = state.meals) {
  if (slot.time) return slot.time;               // exact override / custom
  const def = SLOT[slot.key];
  if (!def || !def.meal) return '09:00';
  const base = toMin(meals[def.meal] || '08:00');
  const off = Number.isFinite(+slot.offset) ? +slot.offset : 30;
  return fromMin(base + def.dir * off);
}

export function slotLabel(slot) {
  const def = SLOT[slot.key];
  return def ? def.label : 'Custom time';
}

/** Is a medicine scheduled on this date? */
export function activeOn(med, date) {
  if (med.paused) return false;
  const d = startOfDay(date);
  if (med.createdAt && !med.startDate && d < startOfDay(new Date(med.createdAt))) return false;
  const s = parseYmd(med.startDate), e = parseYmd(med.endDate);
  if (s && d < s) return false;
  if (e && d > e) return false;
  if (med.days && med.days.length && med.days.length < 7 && !med.days.includes(d.getDay())) return false;
  return true;
}

/** All dose occurrences for a date, sorted by time. */
export function dosesFor(date = new Date()) {
  const key = ymd(date);
  const out = [];
  for (const med of state.medicines) {
    if (!activeOn(med, date)) continue;
    med.slots.forEach((slot, i) => {
      const time = slotTime(slot);
      const k = `${med.id}|${i}`;
      out.push({ med, slot, i, time, min: toMin(time), key: k, taken: !!state.doses[key]?.[k], takenAt: state.doses[key]?.[k] || null });
    });
  }
  return out.sort((a, b) => a.min - b.min || a.med.name.localeCompare(b.med.name));
}

export function setTaken(medId, slotIdx, dateKey = todayKey(), taken = true) {
  const k = `${medId}|${slotIdx}`;
  state.doses[dateKey] = state.doses[dateKey] || {};
  if (taken) state.doses[dateKey][k] = Date.now();
  else delete state.doses[dateKey][k];
  save('meds');
  // let the sound/voice system react (praise, celebration when the day is complete)
  try {
    let allDone = false;
    if (taken && dateKey === todayKey()) {
      const d = dosesFor(new Date());
      allDone = d.length > 0 && d.every(x => x.taken);
    }
    window.dispatchEvent(new CustomEvent('mycare:taken', { detail: { medId, slotIdx, taken, allDone } }));
  } catch {}
}

// An accidental double tap must not tick a dose and untick it again (two sounds, wrong state).
const lastToggle = new Map();
const DOUBLE_TAP_MS = 600;

/** Flips a dose. Returns the new state, or null when ignored as a double tap. */
export function toggleTaken(medId, slotIdx, dateKey = todayKey()) {
  const k = `${dateKey}|${medId}|${slotIdx}`, t = Date.now();
  if (t - (lastToggle.get(k) || 0) < DOUBLE_TAP_MS) return null;
  lastToggle.set(k, t);
  const cur = !!state.doses[dateKey]?.[`${medId}|${slotIdx}`];
  setTaken(medId, slotIdx, dateKey, !cur);
  return !cur;
}

/** { date, key, scheduled, taken } for the last n days (oldest first) */
export function history(n = 7, now = new Date()) {
  const out = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = addDays(startOfDay(now), -i);
    const doses = dosesFor(d);
    out.push({ date: d, key: ymd(d), scheduled: doses.length, taken: doses.filter(x => x.taken).length });
  }
  return out;
}

/** Consecutive days (ending yesterday, plus today if complete) with every dose taken. */
export function streak(now = new Date()) {
  let count = 0;
  const today = dosesFor(now);
  if (today.length && today.every(d => d.taken)) count++;
  for (let i = 1; i < 366; i++) {
    const d = addDays(startOfDay(now), -i);
    const created = state.medicines.length ? Math.min(...state.medicines.map(m => m.createdAt || Date.now())) : Date.now();
    if (d.getTime() < startOfDay(new Date(created)).getTime()) break;
    const doses = dosesFor(d);
    if (!doses.length) continue;        // nothing scheduled that day: doesn't break the streak
    if (doses.every(x => x.taken)) count++; else break;
  }
  return count;
}

/** Next upcoming untaken dose today (or null). */
export function nextDose(now = new Date()) {
  const nowMin = now.getHours() * 60 + now.getMinutes();
  return dosesFor(now).find(d => !d.taken && d.min >= nowMin - 1) || null;
}

export function pruneOldDoses(keepDays = 120) {
  const cutoff = ymd(addDays(new Date(), -keepDays));
  let changed = false;
  for (const k of Object.keys(state.doses)) if (k < cutoff) { delete state.doses[k]; changed = true; }
  if (changed) save('meds');
}
