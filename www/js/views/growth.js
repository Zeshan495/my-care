// growth.js — the month-by-month baby growth showpiece.
import { state } from '../store.js';
import { icon } from '../icons.js';
import { esc, haptic, pageHeader } from '../ui.js';
import { getPregnancy, MONTH_WEEKS } from '../pregnancy.js';
import { MONTHS, FRUITS, weekInfo, DOCTOR_NOTE } from '../data/growth.js';
import { wombSVG } from '../art/baby.js';
import { fruitSVG } from '../art/fruit.js';
import { startHeartbeat, stopHeartbeat, heartbeatPlaying } from '../sound.js';

let sel = null;        // selected month
let selWeek = null;    // selected week for weekly detail
let lastDue = null;

export function render(el, ctx) {
  const p = getPregnancy(state.profile.dueDate);
  if (lastDue !== state.profile.dueDate) { sel = null; selWeek = null; lastDue = state.profile.dueDate; }
  if (!sel) sel = p.month;
  if (!selWeek) selWeek = Math.max(4, p.displayWeek);

  el.innerHTML = `
  <div class="page growth-page">
    ${pageHeader('Baby Growth', { sub: `You’re in <b>month ${p.month}</b> · week ${p.displayWeek}` })}
    <div class="month-strip" role="tablist" aria-label="Months">
      ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(m => `<button class="month-pill ${m === sel ? 'on' : ''} ${m === p.month ? 'you' : ''}" data-m="${m}" role="tab" aria-selected="${m === sel}"><small>Month</small><b>${m}</b>${m === p.month ? '<i>you</i>' : ''}</button>`).join('')}
    </div>
    <section class="stage" data-stage>
      <button class="stage-arrow left" data-prev aria-label="Previous month">${icon('left')}</button>
      <div class="stage-art" data-art></div>
      <button class="stage-arrow right" data-next aria-label="Next month">${icon('right')}</button>
      <div class="swipe-hint">${icon('left', '', 14)} swipe ${icon('right', '', 14)}</div>
    </section>
    <section class="card hb-card" data-hb-card>
      <button class="hb-btn" data-hb aria-label="Listen to a baby heartbeat">
        <span class="hb-heart">${icon('heart', '', 30)}</span>
      </button>
      <div class="hb-text">
        <b data-hb-title>Listen to a baby’s heartbeat</b>
        <small data-hb-sub>A baby’s heart beats about 110–160 times a minute — roughly twice as fast as yours. Tap to hear what that sounds like.</small>
      </div>
      <span class="hb-bpm" data-hb-bpm hidden>145<small>bpm</small></span>
    </section>
    <div data-month-body></div>
    <div data-week-body></div>
    <p class="disclaimer">${icon('info', '', 14)} ${DOCTOR_NOTE} Sizes are approximate — every baby grows at their own pace.</p>
  </div>`;

  const art = el.querySelector('[data-art]');
  const body = el.querySelector('[data-month-body]');
  const weekBody = el.querySelector('[data-week-body]');

  function paintMonth(dir = 0) {
    const m = MONTHS[sel];
    // illustration transition
    const old = art.firstElementChild;
    const nw = document.createElement('div');
    nw.className = 'art-slide' + (dir ? (dir > 0 ? ' in-right' : ' in-left') : '');
    nw.innerHTML = wombSVG(sel);
    art.appendChild(nw);
    if (old) { old.classList.add(dir >= 0 ? 'out-left' : 'out-right'); setTimeout(() => old.remove(), 450); }
    requestAnimationFrame(() => requestAnimationFrame(() => nw.classList.remove('in-right', 'in-left')));

    el.querySelectorAll('.month-pill').forEach(b => {
      const on = +b.dataset.m === sel;
      b.classList.toggle('on', on); b.setAttribute('aria-selected', on);
      if (on) b.scrollIntoView({ inline: 'center', block: 'nearest', behavior: dir ? 'smooth' : 'auto' });
    });

    body.innerHTML = `
      <div class="month-title fade-up">
        <p class="eyebrow">Month ${sel} · Weeks ${m.weeks}${sel === p.month ? ' · <span class="you-tag">you are here</span>' : ''}</p>
        <h2 class="display-sm">${esc(m.title)}</h2>
      </div>
      <section class="stats3 fade-up">
        <div class="stat"><small>Length</small><b>${esc(m.length.replace('about ', ''))}</b></div>
        <div class="stat"><small>Weight</small><b>${esc(m.weight.replace('about ', ''))}</b></div>
        <div class="stat stat-fruit"><span>${fruitSVG(m.fruit, 46)}</span><small>${esc(cap(FRUITS[m.fruit].replace(/^an? /, '')))}</small></div>
      </section>
      <section class="card fade-up">
        <div class="card-head"><h2>${icon('sparkle', 'h-ic', 20)} Baby’s big developments</h2></div>
        <ul class="dev-list">${m.developments.map(d => `<li><span class="dev-dot">${icon('check', '', 14)}</span>${esc(d)}</li>`).join('')}</ul>
      </section>
      <section class="card fade-up">
        <div class="card-head"><h2>${icon('heart', 'h-ic', 20)} What you may feel</h2></div>
        <div class="chips wrap">${m.mom.map(x => `<span class="chip static">${esc(x)}</span>`).join('')}</div>
      </section>
      <section class="card tip-card fade-up">
        <div class="tip-ic">${icon('sparkle', '', 22)}</div>
        <div><p class="eyebrow">Tip for this month</p><p>${esc(m.tip)}</p></div>
      </section>`;
  }

  function paintWeek() {
    const w = weekInfo(selWeek);
    const wm = monthOfWeek(selWeek);
    weekBody.innerHTML = `
      <section class="card week-card">
        <div class="card-head">
          <h2>${icon('calendar', 'h-ic', 20)} Week by week</h2>
          ${selWeek === p.displayWeek ? '<span class="count-pill">this week</span>' : `<button class="link-btn" data-thisweek>Go to week ${p.displayWeek}</button>`}
        </div>
        <div class="week-nav">
          <button class="icon-btn soft" data-wprev ${selWeek <= 1 ? 'disabled' : ''} aria-label="Previous week">${icon('left')}</button>
          <div class="week-num"><small>Week</small><b>${selWeek}</b><small>Month ${wm}</small></div>
          <button class="icon-btn soft" data-wnext ${selWeek >= 40 ? 'disabled' : ''} aria-label="Next week">${icon('right')}</button>
        </div>
        <div class="week-detail">
          <span class="fruit-bubble lg">${fruitSVG(w.fruit || 'seed', 64)}</span>
          <div>
            <p class="week-size">${w.fruit ? `About the size of <b>${FRUITS[w.fruit]}</b>` : 'Getting ready for baby'}</p>
            <p class="week-meas">${w.length !== '—' ? `${icon('chart', '', 14)} ${w.length} · ${w.weight}` : ''}</p>
          </div>
        </div>
        <p class="week-text">${esc(w.text)}</p>
        <div class="week-bar"><span style="width:${(selWeek / 40) * 100}%"></span></div>
      </section>`;
    weekBody.querySelector('[data-wprev]')?.addEventListener('click', () => { selWeek = Math.max(1, selWeek - 1); haptic(); paintWeek(); });
    weekBody.querySelector('[data-wnext]')?.addEventListener('click', () => { selWeek = Math.min(40, selWeek + 1); haptic(); paintWeek(); });
    weekBody.querySelector('[data-thisweek]')?.addEventListener('click', () => { selWeek = p.displayWeek; haptic(); paintWeek(); });
  }

  function setMonth(m, dir) {
    m = Math.min(9, Math.max(1, m));
    if (m === sel) return;
    dir = dir ?? (m > sel ? 1 : -1);
    sel = m; haptic(); paintMonth(dir);
  }

  el.querySelectorAll('.month-pill').forEach(b => b.addEventListener('click', () => setMonth(+b.dataset.m)));
  el.querySelector('[data-prev]').addEventListener('click', () => setMonth(sel - 1, -1));
  el.querySelector('[data-next]').addEventListener('click', () => setMonth(sel + 1, 1));

  // swipe
  const stage = el.querySelector('[data-stage]');
  let sx = 0, sy = 0, tracking = false;
  stage.addEventListener('touchstart', e => { const t = e.touches[0]; sx = t.clientX; sy = t.clientY; tracking = true; }, { passive: true });
  stage.addEventListener('touchend', e => {
    if (!tracking) return; tracking = false;
    const t = e.changedTouches[0]; const dx = t.clientX - sx, dy = t.clientY - sy;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3) setMonth(sel + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
  }, { passive: true });
  let px = null;
  stage.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') px = e.clientX; });
  stage.addEventListener('pointerup', e => { if (px !== null && e.pointerType === 'mouse') { const dx = e.clientX - px; if (Math.abs(dx) > 60) setMonth(sel + (dx < 0 ? 1 : -1)); } px = null; });

  paintMonth(0);
  paintWeek();

  // simulated heartbeat (not a real recording or measurement)
  const hbBtn = el.querySelector('[data-hb]'), hbCard = el.querySelector('[data-hb-card]');
  const setHb = (playing) => {
    hbCard.classList.toggle('playing', playing);
    el.querySelector('[data-hb-title]').textContent = playing ? 'Ba-dum, ba-dum… 💗' : 'Listen to a baby’s heartbeat';
    el.querySelector('[data-hb-sub]').textContent = playing ? 'A gentle simulation of a baby’s heartbeat, like the sound on a doppler at your check-up. Tap to stop.' : 'A baby’s heart beats about 110–160 times a minute — roughly twice as fast as yours. Tap to hear what that sounds like.';
    el.querySelector('[data-hb-bpm]').hidden = !playing;
  };
  hbBtn.addEventListener('click', () => {
    haptic('Medium');
    if (heartbeatPlaying()) { stopHeartbeat(); setHb(false); return; }
    // starting the heartbeat stops any calm sound or alarm preview (one long sound at a time)
    const bpm = 140 + Math.round(Math.random() * 10);
    el.querySelector('[data-hb-bpm]').firstChild.textContent = bpm;
    const heart = el.querySelector('.hb-heart');
    startHeartbeat(bpm, () => { heart.classList.remove('beat'); void heart.offsetWidth; heart.classList.add('beat'); });
    setHb(true);
  });
  setHb(heartbeatPlaying());
}

export function destroy() { stopHeartbeat(); }

function monthOfWeek(w) { for (let m = 1; m <= 9; m++) if (w <= MONTH_WEEKS[m][1]) return m; return 9; }
function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

/** for tests / deep links */
export function setSelectedMonth(m) { sel = m; }
