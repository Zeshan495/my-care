// more.js — hub for extra tools.
import { state } from '../store.js';
import { icon } from '../icons.js';
import { esc, haptic, pageHeader } from '../ui.js';
import { getPregnancy, todayKey } from '../pregnancy.js';
import { BAG, bagItemId } from '../data/hospitalbag.js';

export function render(el, ctx) {
  const p = getPregnancy(state.profile.dueDate);
  const lastKick = state.kicks[state.kicks.length - 1];
  const lastW = state.weights[state.weights.length - 1];
  const nextAp = state.appointments.filter(a => new Date(a.datetime) > new Date()).length;
  const total = BAG.reduce((a, c) => a + c.items.length, 0) + state.bag.custom.length;
  const done = Object.values(state.bag.checked).filter(Boolean).length;
  const journalToday = state.journal[todayKey()];

  const tiles = [
    ['motivation', 'sparkle', 'Motivation', 'Daily affirmations', 't1'],
    ['breathe', 'wind', 'Breathe with me', 'A calm minute', 't2'],
    ['sounds', 'music', 'Calm sounds', 'Lullabies & rain', 't9'],
    ['kicks', 'foot', 'Kick counter', lastKick ? `Last: ${lastKick.count} kicks` : p.displayWeek >= 28 ? 'Track movements' : 'From ~28 weeks', 't3'],
    ['weight', 'scale', 'Weight', lastW ? `${lastW.kg} kg` : 'Log & chart', 't4'],
    ['appointments', 'stethoscope', 'Appointments', nextAp ? `${nextAp} upcoming` : 'Add a visit', 't5'],
    ['journal', 'book', 'Mood & journal', journalToday ? 'Written today ✓' : 'How are you?', 't6'],
    ['bag', 'bag', 'Hospital bag', `${Math.min(done, total)}/${total} packed`, 't7'],
    ['settings', 'gear', 'Settings', 'Profile, alarms, data', 't8'],
  ];

  el.innerHTML = `
  <div class="page">
    ${pageHeader('More for you', { sub: 'Little tools for big days' })}
    <div class="tile-grid">
      ${tiles.map(([k, ic, t, s, c]) => `<button class="tile ${c}" data-go="${k}"><span class="tile-ic">${icon(ic, '', 26)}</span><b>${t}</b><small>${esc(s)}</small></button>`).join('')}
    </div>
    <section class="card about-mini">
      <img src="img/icon.png" alt="" width="48" height="48"/>
      <div><b>My Care</b><small>Made with love for every mama-to-be. Your data stays on this phone.</small></div>
    </section>
  </div>`;
  el.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => { haptic(); ctx.go(b.dataset.go); }));
}
