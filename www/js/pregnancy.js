// pregnancy.js — date helpers and pregnancy calculations.
// Pregnancy is counted from the first day of the last menstrual period (LMP),
// with the estimated due date 280 days (40 weeks) after LMP.

export const DAY = 86400000;

export function pad(n) { return String(n).padStart(2, '0'); }

/** Local date -> 'YYYY-MM-DD' */
export function ymd(d = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
/** 'YYYY-MM-DD' -> local Date at midnight */
export function parseYmd(s) {
  if (!s) return null;
  const [y, m, d] = s.split('-').map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}
export function startOfDay(d = new Date()) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
export function addDays(d, n) { const x = new Date(d); x.setDate(x.getDate() + n); return x; }
/** whole calendar days from a to b (b - a), DST-safe */
export function daysBetween(a, b) {
  const ua = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const ub = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((ub - ua) / DAY);
}
export function todayKey() { return ymd(new Date()); }

/** 'HH:MM' -> minutes since midnight */
export function toMin(hhmm) {
  if (!hhmm) return 0;
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}
export function fromMin(min) {
  min = ((Math.round(min) % 1440) + 1440) % 1440;
  return `${pad(Math.floor(min / 60))}:${pad(min % 60)}`;
}
/** '13:30' -> '1:30 PM' */
export function fmtTime(hhmm) {
  const m = toMin(hhmm);
  let h = Math.floor(m / 60); const mm = m % 60;
  const ap = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${pad(mm)} ${ap}`;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WD_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export { WD, WD_LONG };

export function fmtDate(d, opts = {}) {
  if (typeof d === 'string') d = parseYmd(d);
  if (!d) return '';
  if (opts.long) return `${WD_LONG[d.getDay()]}, ${d.getDate()} ${MONTHS_LONG[d.getMonth()]} ${d.getFullYear()}`;
  if (opts.short) return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
  if (opts.weekday) return `${WD[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]}`;
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

/** Month of pregnancy (1–9) for a given week. Common clinical month mapping. */
export const MONTH_WEEKS = [
  null,
  [1, 4], [5, 8], [9, 13], [14, 17], [18, 22], [23, 27], [28, 31], [32, 35], [36, 40],
];
export function monthForWeek(w) {
  for (let m = 1; m <= 9; m++) if (w <= MONTH_WEEKS[m][1]) return m;
  return 9;
}
export function trimesterForWeek(w) { return w <= 13 ? 1 : w <= 27 ? 2 : 3; }

export function dueFromLmp(lmp) { return addDays(lmp, 280); }
export function lmpFromDue(due) { return addDays(due, -280); }
/** She says "I'm in week W" -> estimate LMP (assume middle of that week). */
export function dueFromWeek(week, today = new Date()) {
  const daysPregnant = (week - 1) * 7 + 3;
  return dueFromLmp(addDays(startOfDay(today), -daysPregnant));
}

/** Everything the UI needs, computed from the due date. */
export function getPregnancy(dueDateStr, now = new Date()) {
  const due = parseYmd(dueDateStr);
  if (!due) return null;
  const lmp = lmpFromDue(due);
  const today = startOfDay(now);
  const daysPregnant = Math.max(0, daysBetween(lmp, today));
  const rawWeek = Math.floor(daysPregnant / 7) + 1;
  const week = Math.min(42, Math.max(1, rawWeek));
  const dayOfWeek = daysPregnant % 7;
  const daysToGo = daysBetween(today, due);
  const progress = Math.min(1, Math.max(0, daysPregnant / 280));
  const displayWeek = Math.min(40, week);
  return {
    due, lmp, daysPregnant, week, displayWeek, dayOfWeek,
    completedWeeks: Math.floor(daysPregnant / 7),
    daysToGo, progress,
    month: monthForWeek(displayWeek),
    trimester: trimesterForWeek(displayWeek),
    overdue: daysToGo < 0,
  };
}

export function greeting(now = new Date()) {
  const h = now.getHours();
  if (h < 5) return 'Good night';
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  if (h < 21) return 'Good evening';
  return 'Good night';
}

/** Deterministic day-of-year index for daily rotation */
export function dayIndex(now = new Date()) {
  return Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / DAY);
}

export function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}
