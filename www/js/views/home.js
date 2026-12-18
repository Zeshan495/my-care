// home.js — dashboard.
import { state, save } from '../store.js';
import { icon, pillIcon } from '../icons.js';
import { esc, ring, animateRings, haptic, toast } from '../ui.js';
import { getPregnancy, greeting, fmtDate, fmtTime, todayKey, dayIndex } from '../pregnancy.js';
import { weekInfo, FRUITS, MONTHS } from '../data/growth.js';
import { affirmationFor } from '../data/affirmations.js';
import { fruitSVG } from '../art/fruit.js';
import { wombSVG } from '../art/baby.js';
import { dosesFor, toggleTaken, nextDose, slotLabel } from '../meds.js';
import { sfx } from '../sound.js';

function countdown(min) {
  const now = new Date();
  const diff = min - (now.getHours() * 60 + now.getMinutes());
  if (diff <= 0) return 'now';
  const h = Math.floor(diff / 60), m = diff % 60;
  return h ? `in ${h}h ${m}m` : `in ${m} min`;
}

export function render(el, ctx) {
  const p = getPregnancy(state.profile.dueDate);
  const name = state.profile.name || 'Mama';
  const wk = weekInfo(p.displayWeek);
  const month = MONTHS[p.month];
  const fruitKey = wk.fruit || 'seed';
  const babyName = state.profile.babyName || 'Your baby';
  const doses = dosesFor(new Date());
  const taken = doses.filter(d => d.taken).length;
  const nd = nextDose();
  const water = state.water[todayKey()] || 0;
  const goal = state.settings.waterGoal || 8;
  const upcoming = state.appointments.filter(a => new Date(a.datetime) > new Date()).sort((a, b) => new Date(a.datetime) - new Date(b.datetime))[0];
  const tri = ['', '1st', '2nd', '3rd'][p.trimester];
  const pct = Math.round(p.progress * 100);

  el.innerHTML = `
  <div class="page">
    <header class="home-head">
      <div>
        <p class="hello" data-greet>${greeting()},</p>
        <h1 class="display">${esc(name)} <span class="wave">🌸</span></h1>
        <p class="sub">${fmtDate(new Date(), { long: true })}</p>
      </div>
      <button class="icon-btn glass" data-go="settings" aria-label="Settings">${icon('gear')}</button>
    </header>

    <section class="card hero">
      <div class="hero-ring">
        ${ring(p.progress, { size: 168, stroke: 14, id: 'homering', children: `
          <div class="ring-week"><small>Week</small><b>${p.displayWeek}</b><small>of 40</small></div>` })}
      </div>
      <div class="hero-info">
        <div class="pill-tag">${tri} trimester</div>
        <div class="hero-month">Month ${p.month}</div>
        <div class="hero-stat"><b>${p.daysToGo >= 0 ? p.daysToGo : 0}</b> days to go</div>
        <div class="hero-stat"><b>${pct}%</b> complete</div>
        <div class="hero-due">${icon('calendar', '', 16)} Due ${fmtDate(p.due, { short: true })}</div>
      </div>
      ${p.overdue ? `<p class="hero-note">You’ve reached your due date — any day now! Stay in touch with your doctor. 💗</p>` : ''}
    </section>

    <section class="card baby-card" data-go="growth" role="button" tabindex="0">
      <div class="baby-mini">${wombSVG(p.month, { compact: true, noInset: true })}</div>
      <div class="baby-text">
        <p class="eyebrow">${esc(babyName)} this week</p>
        <h3>About the size of ${FRUITS[fruitKey] ? FRUITS[fruitKey] : 'a tiny seed'}</h3>
        <div class="size-row">
          <span class="fruit-bubble">${fruitSVG(fruitKey, 44)}</span>
          <span><small>Length</small><b>${wk.length}</b></span>
          <span><small>Weight</small><b>${wk.weight}</b></span>
        </div>
        <p class="baby-line">${esc(wk.text)}</p>
        <span class="link">See ${esc(month.title.toLowerCase())} ${icon('right', '', 16)}</span>
      </div>
    </section>

    <section class="card">
      <div class="card-head">
        <h2>${icon('pill', 'h-ic', 20)} Today’s medicines</h2>
        ${doses.length ? `<span class="count-pill">${taken}/${doses.length}</span>` : ''}
      </div>
      ${doses.length ? `
        ${nd ? `<div class="next-dose">${icon('alarm', '', 20)}<div><small>Next dose ${countdown(nd.min)}</small><b>${esc(nd.med.name)} · ${fmtTime(nd.time)}</b></div></div>`
          : taken === doses.length ? `<div class="next-dose done">${icon('check', '', 20)}<div><small>All done for today</small><b>Every dose taken — amazing! 💗</b></div></div>` : ''}
        <ul class="dose-list">
          ${doses.map(d => `
            <li class="dose ${d.taken ? 'taken' : ''}" data-dose="${d.med.id}|${d.i}">
              <span class="dose-pill">${pillIcon(d.med.shape, d.med.color, 34)}</span>
              <span class="dose-text"><b>${esc(d.med.name)}</b><small>${esc(d.med.dose || '')}${d.med.dose ? ' · ' : ''}${slotLabel(d.slot)} · ${fmtTime(d.time)}</small></span>
              <span class="check">${icon('check', '', 18)}</span>
            </li>`).join('')}
        </ul>` : `
        <div class="mini-empty"><p>No medicines yet. Add your vitamins or prescriptions and we’ll remind you on time.</p>
          <button class="btn btn-soft btn-sm" data-go="meds">${icon('plus', '', 18)} Add medicine</button></div>`}
    </section>

    <section class="card quote-card">
      <span class="quote-mark">“</span>
      <p class="eyebrow">${icon('sparkle', '', 16)} Today’s affirmation</p>
      <p class="quote">${esc(affirmationFor(dayIndex()))}</p>
      <div class="row gap">
        <button class="btn btn-glass btn-sm" data-go="breathe">${icon('wind', '', 18)} Breathe with me</button>
        <button class="btn btn-glass btn-sm" data-go="motivation">More</button>
      </div>
    </section>

    <section class="card water-card">
      <div class="card-head">
        <h2>${icon('drop', 'h-ic', 20)} Water today</h2>
        <span class="count-pill blue">${water}/${goal}</span>
      </div>
      <div class="glasses" data-glasses>
        ${Array.from({ length: Math.max(goal, water) }, (_, i) => `<button class="glass-btn ${i < water ? 'full' : ''}" data-glass="${i}" aria-label="Glass ${i + 1}">${glassSVG(i < water)}</button>`).join('')}
      </div>
      <p class="tiny muted">${water >= goal ? 'Goal reached — beautifully hydrated! 💧' : 'Tap a glass each time you drink one.'}</p>
    </section>

    ${upcoming ? `
    <section class="card appt-card" data-go="appointments" role="button">
      <div class="appt-date"><b>${new Date(upcoming.datetime).getDate()}</b><small>${fmtDate(new Date(upcoming.datetime), { short: true }).split(' ')[1]}</small></div>
      <div class="grow"><p class="eyebrow">Next appointment</p><h3>${esc(upcoming.title || 'Doctor visit')}</h3>
        <small class="muted">${fmtTime(`${String(new Date(upcoming.datetime).getHours()).padStart(2, '0')}:${String(new Date(upcoming.datetime).getMinutes()).padStart(2, '0')}`)}${upcoming.doctor ? ' · ' + esc(upcoming.doctor) : ''}</small></div>
      ${icon('right')}
    </section>` : ''}

    <h2 class="section-title">Quick actions</h2>
    <section class="quick-grid">
      ${[['kicks', 'foot', 'Kick counter', 'c1'], ['weight', 'scale', 'Weight', 'c2'], ['appointments', 'stethoscope', 'Appointments', 'c3'], ['journal', 'book', 'Journal', 'c4'], ['bag', 'bag', 'Hospital bag', 'c5'], ['sounds', 'music', 'Calm sounds', 'c6']]
        .map(([k, ic, l, c]) => `<button class="quick ${c}" data-go="${k}"><span class="q-ic">${icon(ic, '', 24)}</span><span>${l}</span></button>`).join('')}
    </section>

    <p class="disclaimer">${icon('info', '', 14)} My Care offers general information and reminders. It is not medical advice — always follow your doctor’s guidance.</p>

    <footer class="made-with-love" aria-label="Made by Zeshan with love for Alisha">
      <span class="mwl-line"></span>
      <p>Made by <b>Zeshan</b> with <span class="mwl-heart" aria-hidden="true">❤️</span> for <b class="mwl-name">Alisha</b></p>
      <span class="mwl-line"></span>
    </footer>
  </div>`;

  animateRings(el);
  el.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', (e) => { e.stopPropagation(); haptic(); ctx.go(b.dataset.go); }));
  el.querySelectorAll('[data-dose]').forEach(li => li.addEventListener('click', () => {
    const [id, i] = li.dataset.dose.split('|');
    const now = toggleTaken(id, +i);
    if (now === null) return; // double tap ignored
    haptic(now ? 'Medium' : 'Light');
    if (now) toast('Dose taken — well done! 💗', { icon: 'check' });
    ctx.refresh();
  }));
  el.querySelectorAll('[data-glass]').forEach(b => b.addEventListener('click', () => {
    const i = +b.dataset.glass;
    const k = todayKey();
    const cur = state.water[k] || 0;
    state.water[k] = i < cur ? i : i + 1;
    if (i + 1 > cur && state.water[k] === goal) toast('Water goal reached! 💧', { icon: 'drop' });
    if (state.water[k] > cur) sfx.drop(); else sfx.undo();
    save('logs'); haptic('Medium'); ctx.refresh();
  }));
}

export function tick(el) {
  // refresh greeting + countdown cheaply by re-rendering only if visible
  const g = el.querySelector('[data-greet]');
  if (g) g.textContent = greeting() + ',';
}

export function glassSVG(full) {
  return `<svg viewBox="0 0 32 40" width="30" height="38" aria-hidden="true">
    <path d="M5 4h22l-2.6 31a3 3 0 0 1-3 2.8H10.6a3 3 0 0 1-3-2.8Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
    ${full ? `<path d="M7.4 14h17.2l-1.9 21a1.5 1.5 0 0 1-1.5 1.3h-10.4a1.5 1.5 0 0 1-1.5-1.3Z" fill="#6FB8F2"/><path d="M7.4 14c3 1.6 5.6 1.6 8.6 0s5.6-1.6 8.6 0" fill="#9BD0FA"/><circle cx="12" cy="24" r="1.6" fill="#fff" opacity=".7"/><circle cx="18" cy="29" r="1.1" fill="#fff" opacity=".6"/>` : ''}
  </svg>`;
}
