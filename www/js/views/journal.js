// journal.js — daily mood + notes.
import { state, save } from '../store.js';
import { icon } from '../icons.js';
import { esc, haptic, toast, pageHeader } from '../ui.js';
import { ymd, parseYmd, addDays, fmtDate, todayKey, getPregnancy } from '../pregnancy.js';

export const MOODS = [
  { key: 'great', label: 'Glowing', face: 'M9 14.5c1.6 2.4 4.4 2.4 6 0', eyes: 'arc', color: '#F7A541' },
  { key: 'good', label: 'Good', face: 'M9.2 14.6c1.5 1.4 4.1 1.4 5.6 0', eyes: 'dot', color: '#5CC4A4' },
  { key: 'okay', label: 'Okay', face: 'M9.4 15h5.2', eyes: 'dot', color: '#7EA6E0' },
  { key: 'tired', label: 'Tired', face: 'M9.6 15.4c1.4-.6 3.4-.6 4.8 0', eyes: 'line', color: '#A77BDB' },
  { key: 'low', label: 'Low', face: 'M9.2 16c1.5-1.6 4.1-1.6 5.6 0', eyes: 'dot', color: '#E8697D' },
];

export function moodFace(m, size = 40) {
  const eyes = m.eyes === 'arc' ? '<path d="M8.4 10.2q1.1-1.2 2.2 0M13.4 10.2q1.1-1.2 2.2 0" stroke="#3b2a3a" stroke-width="1.4" fill="none" stroke-linecap="round"/>'
    : m.eyes === 'line' ? '<path d="M8.4 10.4h2.2M13.4 10.4h2.2" stroke="#3b2a3a" stroke-width="1.4" stroke-linecap="round"/>'
      : '<circle cx="9.5" cy="10.2" r="1.1" fill="#3b2a3a"/><circle cx="14.5" cy="10.2" r="1.1" fill="#3b2a3a"/>';
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="${m.color}"/><circle cx="12" cy="12" r="10" fill="#fff" opacity=".25"/>${eyes}<path d="${m.face}" stroke="#3b2a3a" stroke-width="1.5" fill="none" stroke-linecap="round"/><ellipse cx="7.4" cy="13.4" rx="1.6" ry="1" fill="#ff7c9c" opacity=".5"/><ellipse cx="16.6" cy="13.4" rx="1.6" ry="1" fill="#ff7c9c" opacity=".5"/></svg>`;
}

let dayKey = null;

export function render(el, ctx) {
  if (!dayKey) dayKey = todayKey();
  const entry = state.journal[dayKey] || { mood: '', text: '' };
  const isToday = dayKey === todayKey();
  const p = getPregnancy(state.profile.dueDate, parseYmd(dayKey));
  const recent = Object.entries(state.journal).filter(([k, v]) => v && (v.mood || v.text)).sort((a, b) => b[0].localeCompare(a[0])).slice(0, 30);

  el.innerHTML = `
  <div class="page">
    ${pageHeader('Mood & journal', { back: true, sub: 'A little space just for you' })}
    <div class="date-nav">
      <button class="icon-btn soft" data-day="-1" aria-label="Previous day">${icon('left')}</button>
      <div class="date-label"><b>${isToday ? 'Today' : fmtDate(parseYmd(dayKey), { weekday: true })}</b><small>Week ${p.displayWeek}</small></div>
      <button class="icon-btn soft" data-day="1" ${isToday ? 'disabled' : ''} aria-label="Next day">${icon('right')}</button>
    </div>
    <section class="card">
      <div class="card-head"><h2>How are you feeling?</h2></div>
      <div class="moods">${MOODS.map(m => `<button class="mood ${entry.mood === m.key ? 'on' : ''}" data-mood="${m.key}" style="--mc:${m.color};--mc-a14:${m.color}24">${moodFace(m, 44)}<small>${m.label}</small></button>`).join('')}</div>
      <label class="field"><span>Notes, cravings, little moments…</span><textarea data-text rows="5" maxlength="2000" placeholder="Today I felt baby move after lunch…">${esc(entry.text)}</textarea></label>
      <button class="btn btn-primary btn-lg block" data-save>${icon('check', '', 20)} Save entry</button>
    </section>
    ${entry.mood === 'low' ? `<div class="banner soft">${icon('heart', '', 20)}<div class="grow"><small>It’s okay to have hard days. If you’ve felt low or anxious for more than two weeks, please talk to your doctor or someone you trust — you deserve support.</small></div></div>` : ''}
    <h2 class="section-title">Recent entries</h2>
    ${recent.length ? `<div class="list-card">${recent.map(([k, v]) => { const m = MOODS.find(x => x.key === v.mood); return `
      <button class="list-row" data-open="${k}">${m ? moodFace(m, 34) : `<span class="lr-ic">${icon('book', '', 20)}</span>`}
      <div class="grow"><b>${fmtDate(parseYmd(k), { weekday: true })}${m ? ' · ' + m.label : ''}</b><small class="clamp">${esc(v.text || 'No notes')}</small></div></button>`; }).join('')}</div>`
      : `<p class="tiny muted pad-x">Your entries will appear here — a lovely keepsake of this journey.</p>`}
  </div>`;

  el.querySelector('[data-back]').addEventListener('click', () => ctx.go('more'));
  el.querySelectorAll('[data-day]').forEach(b => b.addEventListener('click', () => {
    const d = ymd(addDays(parseYmd(dayKey), +b.dataset.day));
    if (d > todayKey()) return; dayKey = d; haptic(); ctx.refresh();
  }));
  let mood = entry.mood;
  el.querySelectorAll('[data-mood]').forEach(b => b.addEventListener('click', () => {
    mood = b.dataset.mood; haptic();
    el.querySelectorAll('[data-mood]').forEach(x => x.classList.toggle('on', x === b));
  }));
  el.querySelector('[data-save]').addEventListener('click', () => {
    const text = el.querySelector('[data-text]').value.trim();
    state.journal[dayKey] = { mood, text, updatedAt: Date.now() };
    save('logs'); haptic('Medium'); toast('Saved to your journal 💗', { icon: 'check' }); ctx.refresh();
  });
  el.querySelectorAll('[data-open]').forEach(b => b.addEventListener('click', () => { dayKey = b.dataset.open; ctx.refresh(); el.scrollTo({ top: 0, behavior: 'smooth' }); }));
}

export function destroy() { dayKey = null; }
