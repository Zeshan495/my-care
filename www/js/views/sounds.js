// sounds.js — "Calm sounds": lullabies & soothing ambience with a sleep timer.
import { state, save } from '../store.js';
import { icon } from '../icons.js';
import { esc, haptic, toast, pageHeader } from '../ui.js';
import { CALM, playCalm, stopCalm, calmPlaying, setVolume, unlock } from '../sound.js';

let timerEnd = 0, timerId = null, tickId = null;
const TIMERS = [0, 15, 30, 60];

export function render(el, ctx) {
  const playing = calmPlaying();
  const vol = Math.round((state.settings.volume ?? 0.8) * 100);
  const remain = timerEnd ? Math.max(0, Math.round((timerEnd - Date.now()) / 60000)) : 0;
  const lull = CALM.filter(c => c.kind === 'lullaby'), amb = CALM.filter(c => c.kind === 'ambient');
  const item = (c) => `
    <button class="calm-item ${playing === c.id ? 'on' : ''}" data-calm="${c.id}" aria-pressed="${playing === c.id}">
      <span class="calm-ic">${icon(c.icon, '', 22)}</span>
      <span class="calm-txt"><b>${esc(c.title)}</b><small>${esc(c.sub)}</small></span>
      <span class="calm-play">${playing === c.id ? '<span class="eq"><i></i><i></i><i></i></span>' : icon('play', '', 18)}</span>
    </button>`;

  el.innerHTML = `
  <div class="page">
    ${pageHeader('Calm sounds', { back: true, sub: 'For you now — and for baby later' })}
    <section class="calm-hero ${playing ? 'playing' : ''}">
      <div class="calm-orb"><span></span><span></span><span></span>${icon(playing ? 'music' : 'moon', '', 34)}</div>
      <div>
        <p class="eyebrow light">${playing ? 'Now playing' : 'Relax & unwind'}</p>
        <h2>${playing ? esc(CALM.find(c => c.id === playing).title) : 'Pick a sound'}</h2>
        <small>${playing ? (timerEnd ? `Stops in ${remain} min` : 'Plays until you stop it') : 'Babies can hear sounds from around week 18 — music you play now may feel familiar to them later.'}</small>
      </div>
      ${playing ? `<button class="icon-btn glass-light calm-stop" data-stop aria-label="Stop">${icon('stop', '', 20)}</button>` : ''}
    </section>

    <h2 class="section-title">Lullabies</h2>
    <div class="calm-list">${lull.map(item).join('')}</div>

    <h2 class="section-title">Soothing sounds</h2>
    <div class="calm-list">${amb.map(item).join('')}</div>

    <section class="card">
      <div class="card-head"><h2>${icon('timer', 'h-ic', 20)} Sleep timer</h2></div>
      <div class="chips wrap">
        ${TIMERS.map(m => `<button class="chip ${((!timerEnd && m === 0) || (timerEnd && m === state.settings.calmTimer)) ? 'on' : ''}" data-timer="${m}">${m ? m + ' min' : 'Off'}</button>`).join('')}
      </div>
      <label class="vol-row"><span>${icon('volume', '', 20)}</span>
        <input type="range" min="0" max="100" step="5" value="${vol}" data-vol aria-label="Volume"/>
        <b data-vol-val>${vol}%</b></label>
      <p class="tiny muted">Keep the volume gentle, and leave a little space between your phone and your bump.</p>
    </section>
  </div>`;

  el.querySelector('[data-back]').addEventListener('click', () => ctx.go('more'));
  el.querySelectorAll('[data-calm]').forEach(b => b.addEventListener('click', () => {
    unlock(); haptic('Medium');
    const id = b.dataset.calm;
    if (calmPlaying() === id) { stopCalm(); clearTimer(); } else { playCalm(id); armTimer(); } // playCalm stops heartbeat / previews
    ctx.refresh();
  }));
  el.querySelector('[data-stop]')?.addEventListener('click', () => { stopCalm(); clearTimer(); haptic(); ctx.refresh(); });
  el.querySelectorAll('[data-timer]').forEach(b => b.addEventListener('click', () => {
    const m = +b.dataset.timer; haptic();
    state.settings.calmTimer = m; save('profile');
    if (!m) clearTimer(); else if (calmPlaying()) armTimer();
    toast(m ? `Sounds will stop after ${m} minutes` : 'Sleep timer off', { icon: 'timer' });
    ctx.refresh();
  }));
  const vr = el.querySelector('[data-vol]');
  vr.addEventListener('input', () => { const v = +vr.value / 100; state.settings.volume = v; setVolume(v); el.querySelector('[data-vol-val]').textContent = vr.value + '%'; });
  vr.addEventListener('change', () => save('profile'));

  clearInterval(tickId);
  if (timerEnd) tickId = setInterval(() => { if (ctx.current() === 'sounds') ctx.refresh(); else clearInterval(tickId); }, 30000);
}

function armTimer() {
  const m = state.settings.calmTimer || 0;
  clearTimeout(timerId); timerEnd = 0;
  if (!m) return;
  timerEnd = Date.now() + m * 60000;
  timerId = setTimeout(() => { stopCalm(3); timerEnd = 0; }, m * 60000);
}
function clearTimer() { clearTimeout(timerId); timerEnd = 0; }

// Sounds keep playing when she leaves this screen (e.g. to check medicines).
export function destroy() { clearInterval(tickId); }
