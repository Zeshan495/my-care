// kicks.js — kick counter with session timer and history.
import { state, save } from '../store.js';
import { icon } from '../icons.js';
import { esc, haptic, toast, pageHeader, confirmDialog, emptyState } from '../ui.js';
import { fmtDate, getPregnancy } from '../pregnancy.js';
import { sfx } from '../sound.js';

let session = null; // { start, count, last }
let tickT = null;

function dur(ms) {
  const s = Math.floor(ms / 1000), m = Math.floor(s / 60), h = Math.floor(m / 60);
  return h ? `${h}h ${m % 60}m` : `${m}:${String(s % 60).padStart(2, '0')}`;
}

export function render(el, ctx) {
  const p = getPregnancy(state.profile.dueDate);
  const hist = state.kicks.slice().reverse().slice(0, 30);
  el.innerHTML = `
  <div class="page">
    ${pageHeader('Kick counter', { back: true, sub: 'Get to know your baby’s rhythm' })}
    ${p.displayWeek < 24 ? `<div class="banner soft">${icon('info', '', 20)}<div class="grow"><small>Most moms feel regular movements later in pregnancy — kick counting is often suggested from around 28 weeks. You can still explore it now!</small></div></div>` : ''}
    <section class="card kick-card">
      <div class="kick-stats">
        <div><small>Time</small><b data-time>${session ? dur(Date.now() - session.start) : '0:00'}</b></div>
        <div><small>Kicks</small><b data-count>${session ? session.count : 0}</b></div>
        <div><small>Goal</small><b>10</b></div>
      </div>
      <button class="kick-btn ${session ? 'active' : ''}" data-kick aria-label="Count a kick">
        <span class="kick-ripple"></span>
        <span class="kick-ic">${icon('foot', '', 46)}</span>
        <b>${session ? 'Tap for each kick' : 'Start & count'}</b>
        <small>${session ? 'flutters, swishes & rolls count too' : 'Tap whenever you feel baby move'}</small>
      </button>
      <div class="kick-progress"><span style="width:${session ? Math.min(100, session.count * 10) : 0}%"></span></div>
      ${session ? `<div class="row gap"><button class="btn btn-ghost grow" data-undo ${session.count ? '' : 'disabled'}>Undo</button><button class="btn btn-primary grow" data-finish>${icon('check', '', 18)} Finish session</button></div>` : ''}
    </section>
    <p class="tiny muted pad-x">Many care providers suggest noting how long it takes to feel 10 movements, at a time of day when baby is usually active. Every baby has their own pattern. <b>If you notice your baby moving less than usual, contact your doctor or maternity unit straight away — don’t wait.</b></p>

    <h2 class="section-title">History</h2>
    ${hist.length ? `<div class="list-card">${hist.map((k, i) => `
      <div class="list-row">
        <span class="lr-ic">${icon('foot', '', 20)}</span>
        <div class="grow"><b>${k.count} kicks in ${dur(k.end - k.start)}</b><small>${fmtDate(new Date(k.start), { weekday: true })} · ${new Date(k.start).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</small></div>
        <button class="icon-btn tiny" data-del="${state.kicks.length - 1 - i}" aria-label="Delete">${icon('trash', '', 16)}</button>
      </div>`).join('')}</div>` : emptyState('foot', 'No sessions yet', 'Your kick sessions will appear here.')}
  </div>`;

  el.querySelector('[data-back]').addEventListener('click', () => ctx.go('more'));
  el.querySelector('[data-kick]').addEventListener('click', (e) => {
    if (!session) { session = { start: Date.now(), count: 0 }; }
    session.count++;
    haptic('Medium');
    if (session.count === 10) sfx.celebrate(); else sfx.pop(); // one sound per kick
    const btn = e.currentTarget;
    btn.classList.remove('pop'); void btn.offsetWidth; btn.classList.add('pop');
    if (session.count === 10) toast('10 movements! Lovely, active baby 💗', { icon: 'heart' });
    ctx.refresh();
  });
  el.querySelector('[data-undo]')?.addEventListener('click', () => { if (session && session.count) { session.count--; ctx.refresh(); } });
  el.querySelector('[data-finish]')?.addEventListener('click', () => {
    if (session.count) { state.kicks.push({ start: session.start, end: Date.now(), count: session.count }); save('logs'); toast('Session saved', { icon: 'check' }); }
    session = null; ctx.refresh();
  });
  el.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', async () => {
    if (!await confirmDialog({ title: 'Delete session?', message: 'This kick session will be removed.', okText: 'Delete', danger: true })) return;
    state.kicks.splice(+b.dataset.del, 1); save('logs'); ctx.refresh();
  }));
  clearInterval(tickT);
  tickT = setInterval(() => { const t = el.querySelector('[data-time]'); if (t && session) t.textContent = dur(Date.now() - session.start); }, 1000);
}

export function destroy() { clearInterval(tickT); }
