// appointments.js — doctor appointments with reminders 1 day and 2 hours before.
import { state, save } from '../store.js';
import { icon } from '../icons.js';
import { esc, haptic, toast, pageHeader, emptyState, openSheet, confirmDialog } from '../ui.js';
import { ymd, fmtDate, fmtTime, uid, pad, addDays } from '../pregnancy.js';

const hm = d => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

export function render(el, ctx) {
  const now = new Date();
  const list = state.appointments.slice().sort((a, b) => new Date(a.datetime) - new Date(b.datetime));
  const up = list.filter(a => new Date(a.datetime) >= now);
  const past = list.filter(a => new Date(a.datetime) < now).reverse();

  const card = (a, isPast) => {
    const d = new Date(a.datetime);
    return `<div class="appt-row ${isPast ? 'past' : ''}">
      <div class="appt-date"><b>${d.getDate()}</b><small>${fmtDate(d, { short: true }).split(' ')[1]}</small></div>
      <div class="grow"><b>${esc(a.title || 'Doctor visit')}</b>
        <small>${fmtDate(d, { weekday: true })} · ${fmtTime(hm(d))}</small>
        ${a.doctor || a.place ? `<small>${esc([a.doctor, a.place].filter(Boolean).join(' · '))}</small>` : ''}
        ${a.notes ? `<small class="muted">${esc(a.notes)}</small>` : ''}
      </div>
      <button class="icon-btn soft" data-edit="${a.id}" aria-label="Edit">${icon('edit', '', 18)}</button>
    </div>`;
  };

  el.innerHTML = `
  <div class="page">
    ${pageHeader('Appointments', { back: true, sub: 'Reminders 1 day & 2 hours before' })}
    <button class="btn btn-primary btn-lg block" data-add>${icon('plus', '', 20)} Add appointment</button>
    <h2 class="section-title">Upcoming</h2>
    ${up.length ? `<div class="list-card">${up.map(a => card(a, false)).join('')}</div>` : emptyState('stethoscope', 'No upcoming visits', 'Add your next check-up, scan or test and we’ll remind you.')}
    ${past.length ? `<h2 class="section-title">Past</h2><div class="list-card">${past.slice(0, 20).map(a => card(a, true)).join('')}</div>` : ''}
    <section class="card tip-card"><div class="tip-ic">${icon('sparkle', '', 22)}</div><div><p class="eyebrow">Tip</p><p>Jot down questions as they come up and bring them to your visit — no question is too small.</p></div></section>
  </div>`;

  el.querySelector('[data-back]').addEventListener('click', () => ctx.go('more'));
  el.querySelector('[data-add]').addEventListener('click', () => openForm(null, ctx));
  el.querySelectorAll('[data-edit]').forEach(b => b.addEventListener('click', () => openForm(state.appointments.find(a => a.id === b.dataset.edit), ctx)));
}

function openForm(existing, ctx) {
  const d = existing ? new Date(existing.datetime) : addDays(new Date(), 7);
  const a = existing ? { ...existing } : { id: uid('ap'), nid: 0, title: 'Prenatal check-up', doctor: '', place: '', notes: '' };
  openSheet({
    title: existing ? 'Edit appointment' : 'New appointment',
    className: 'sheet-tall',
    body: `<div class="form">
      <label class="field"><span>What is it?</span><input type="text" data-k="title" maxlength="50" value="${esc(a.title)}"/></label>
      <div class="chips mini-chips">${['Prenatal check-up', 'Ultrasound scan', 'Blood test', 'Glucose test', 'Vaccination'].map(t => `<button class="chip" data-t="${t}">${t}</button>`).join('')}</div>
      <div class="row gap">
        <label class="field grow"><span>Date</span><input type="date" data-date value="${ymd(d)}"/></label>
        <label class="field grow"><span>Time</span><input type="time" data-time value="${existing ? hm(d) : '10:00'}"/></label>
      </div>
      <label class="field"><span>Doctor <em>(optional)</em></span><input type="text" data-k="doctor" maxlength="40" value="${esc(a.doctor)}" placeholder="Dr. …"/></label>
      <label class="field"><span>Place <em>(optional)</em></span><input type="text" data-k="place" maxlength="60" value="${esc(a.place)}" placeholder="Clinic or hospital"/></label>
      <label class="field"><span>Notes <em>(optional)</em></span><textarea data-k="notes" rows="2" maxlength="200" placeholder="Questions to ask, things to bring…">${esc(a.notes)}</textarea></label>
      <div class="form-actions">
        ${existing ? `<button class="btn btn-ghost-danger" data-del>${icon('trash', '', 18)} Delete</button>` : ''}
        <button class="btn btn-primary btn-lg grow" data-save>${icon('check', '', 20)} Save</button>
      </div></div>`,
    onMount: (root, api) => {
      root.querySelectorAll('[data-k]').forEach(i => i.addEventListener('input', () => { a[i.dataset.k] = i.value; }));
      root.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { a.title = b.dataset.t; root.querySelector('[data-k=title]').value = a.title; haptic(); });
      root.querySelector('[data-save]').onclick = () => {
        const ds = root.querySelector('[data-date]').value, ts = root.querySelector('[data-time]').value || '10:00';
        if (!ds) { toast('Please choose a date'); return; }
        const [y, mo, da] = ds.split('-').map(Number), [h, mi] = ts.split(':').map(Number);
        a.datetime = new Date(y, mo - 1, da, h, mi).toISOString();
        a.title = (a.title || '').trim() || 'Doctor visit';
        if (!a.nid) a.nid = state.nextApptNid++;
        const i = state.appointments.findIndex(x => x.id === a.id);
        if (i >= 0) state.appointments[i] = a; else state.appointments.push(a);
        save('logs'); ctx.resync(); api.close(); haptic('Medium');
        toast('Appointment saved — we’ll remind you 🔔', { icon: 'check' }); ctx.refresh();
      };
      root.querySelector('[data-del]')?.addEventListener('click', async () => {
        if (!await confirmDialog({ title: 'Delete appointment?', message: 'This appointment and its reminders will be removed.', okText: 'Delete', danger: true })) return;
        state.appointments = state.appointments.filter(x => x.id !== a.id);
        save('logs'); ctx.resync(); api.close(); ctx.refresh();
      });
    },
  });
}
