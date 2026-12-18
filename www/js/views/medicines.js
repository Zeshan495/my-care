// medicines.js — medicine list, today's timeline, adherence and the add/edit form.
import { state, save } from '../store.js';
import { icon, pillIcon, PILL_SHAPES, PILL_COLORS } from '../icons.js';
import { esc, haptic, toast, openSheet, confirmDialog, pageHeader, emptyState } from '../ui.js';
import { fmtTime, ymd, WD, uid, fmtDate, toMin } from '../pregnancy.js';
import { SLOTS, SLOT, slotTime, slotLabel, dosesFor, toggleTaken, history, streak, nextDose, MAX_SLOTS } from '../meds.js';
import { testAlarm, getPermission, requestPermission, getExactAlarm, openExactAlarmSettings, isNative } from '../notifications.js';

let permState = { perm: 'granted', exact: 'na' };

export function render(el, ctx) {
  const doses = dosesFor(new Date());
  const taken = doses.filter(d => d.taken).length;
  const hist = history(7);
  const st = streak();
  const nd = nextDose();
  const nowMin = new Date().getHours() * 60 + new Date().getMinutes();

  // group by time+slot
  const groups = [];
  doses.forEach(d => {
    const label = d.slot.key === 'custom' ? 'Custom time' : slotLabel(d.slot);
    const g = groups.find(x => x.label === label && x.time === d.time);
    if (g) g.items.push(d); else groups.push({ label, time: d.time, min: d.min, items: [d] });
  });

  el.innerHTML = `
  <div class="page">
    ${pageHeader('Medicines', { sub: 'Reminders timed around your meals', right: `<button class="icon-btn glass" data-test aria-label="Test alarm">${icon('bell')}</button>` })}
    <div data-banner></div>

    ${state.medicines.length ? `
    <section class="card adherence">
      <div class="adh-top">
        <div class="streak"><span class="flame">${icon('flame', '', 26)}</span><div><b>${st}</b><small>day streak</small></div></div>
        <div class="today-prog"><div class="tp-bar"><span style="width:${doses.length ? (taken / doses.length) * 100 : 0}%"></span></div><small>${taken} of ${doses.length} taken today</small></div>
      </div>
      <div class="week-bars">
        ${hist.map((h, i) => {
          const pct = h.scheduled ? h.taken / h.scheduled : 0;
          return `<div class="wb ${i === hist.length - 1 ? 'today' : ''}"><div class="wb-col"><span style="height:${h.scheduled ? Math.max(6, pct * 100) : 0}%" class="${pct === 1 ? 'full' : ''}"></span>${!h.scheduled ? '<i>–</i>' : ''}</div><small>${WD[h.date.getDay()][0]}</small></div>`;
        }).join('')}
      </div>
    </section>` : ''}

    <h2 class="section-title">Today</h2>
    ${doses.length ? `
      <div class="timeline">
        ${groups.map(g => `
          <div class="tl-group ${g.items.every(d => d.taken) ? 'all-done' : g.min < nowMin - 60 ? 'late' : ''}">
            <div class="tl-time"><b>${fmtTime(g.time)}</b><small>${esc(g.label)}</small></div>
            <div class="tl-items">
              ${g.items.map(d => {
                const missed = !d.taken && d.min < nowMin - 60;
                return `<button class="tl-dose ${d.taken ? 'taken' : ''} ${missed ? 'missed' : ''} ${nd && nd.key === d.key ? 'next' : ''}" data-dose="${d.med.id}|${d.i}">
                  <span class="dose-pill">${pillIcon(d.med.shape, d.med.color, 34)}</span>
                  <span class="dose-text"><b>${esc(d.med.name)}</b><small>${esc(d.med.dose || 'Dose')}${d.taken ? ` · taken ${new Date(d.takenAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}` : missed ? ' · not marked yet' : ''}</small></span>
                  <span class="check">${icon('check', '', 18)}</span>
                </button>`;
              }).join('')}
            </div>
          </div>`).join('')}
      </div>` : emptyState('pill', state.medicines.length ? 'Nothing scheduled today' : 'No medicines yet', state.medicines.length ? 'Enjoy a lighter day 🌿' : 'Add your prenatal vitamins, iron, calcium or anything your doctor prescribed — we’ll remind you at the right time.')}

    <div class="row between section-title-row">
      <h2 class="section-title">My medicines</h2>
      ${state.medicines.length ? `<button class="btn btn-soft btn-sm" data-test2>${icon('bell', '', 16)} Test alarm</button>` : ''}
    </div>
    ${state.medicines.length ? `<div class="med-list">${state.medicines.map(m => medCard(m)).join('')}</div>` : ''}
    <button class="btn btn-primary btn-lg block add-med" data-add>${icon('plus', '', 20)} Add medicine</button>
    <p class="disclaimer">${icon('info', '', 14)} Only take medicines and supplements your doctor has recommended. Never change a dose without asking them.</p>
  </div>
  <button class="fab" data-add aria-label="Add medicine">${icon('plus', '', 28)}</button>`;

  el.querySelectorAll('[data-add]').forEach(b => b.addEventListener('click', () => openForm(null, ctx)));
  el.querySelectorAll('[data-edit]').forEach(b => b.addEventListener('click', () => openForm(state.medicines.find(m => m.id === b.dataset.edit), ctx)));
  el.querySelectorAll('[data-dose]').forEach(b => b.addEventListener('click', () => {
    const [id, i] = b.dataset.dose.split('|');
    const now = toggleTaken(id, +i);
    if (now === null) return; // double tap ignored
    haptic(now ? 'Medium' : 'Light');
    if (now) toast('Dose taken — well done! 💗', { icon: 'check' });
    ctx.refresh();
  }));
  const doTest = async () => {
    const perm = await getPermission();
    if (perm !== 'granted') {
      const r = await requestPermission();
      if (r !== 'granted') { toast('Please allow notifications first'); paintBanner(el, ctx); return; }
    }
    await testAlarm();
    toast('Test alarm in 5 seconds… lock your phone to see it 🔔', { icon: 'bell', ms: 4000 });
  };
  el.querySelector('[data-test]').addEventListener('click', doTest);
  el.querySelector('[data-test2]')?.addEventListener('click', doTest);
  paintBanner(el, ctx);
}

async function paintBanner(el, ctx) {
  const box = el.querySelector('[data-banner]');
  if (!box) return;
  const perm = await getPermission();
  const exact = await getExactAlarm();
  permState = { perm, exact };
  let html = '';
  if (perm !== 'granted') {
    html = `<div class="banner warn">${icon('bell', '', 22)}<div class="grow"><b>Notifications are off</b><small>${perm === 'denied' ? 'Allow them in phone Settings › Apps › My Care › Notifications.' : 'Allow notifications so your medicine alarms can ring.'}</small></div>${perm !== 'denied' || !isNative() ? '<button class="btn btn-primary btn-sm" data-perm>Allow</button>' : ''}</div>`;
  } else if (exact === 'denied') {
    html = `<div class="banner">${icon('alarm', '', 22)}<div class="grow"><b>Make alarms exact</b><small>Allow “Alarms & reminders” so doses ring right on time.</small></div><button class="btn btn-primary btn-sm" data-exact>Open</button></div>`;
  }
  box.innerHTML = html;
  box.querySelector('[data-perm]')?.addEventListener('click', async () => { const r = await requestPermission(); if (r === 'granted') { toast('Notifications allowed 💗'); ctx.resync(true); } paintBanner(el, ctx); });
  box.querySelector('[data-exact]')?.addEventListener('click', async () => { await openExactAlarmSettings(); ctx.resync(true); paintBanner(el, ctx); });
}

function scheduleSummary(m) {
  const days = !m.days || !m.days.length || m.days.length === 7 ? 'Every day' : m.days.slice().sort().map(d => WD[d]).join(', ');
  const times = m.slots.map(s => `${s.key === 'custom' ? '' : slotLabel(s) + ' '}${fmtTime(slotTime(s))}`).join(' · ');
  let range = '';
  if (m.startDate || m.endDate) range = ` · ${m.startDate ? 'from ' + fmtDate(m.startDate, { short: true }) : ''}${m.endDate ? ' until ' + fmtDate(m.endDate, { short: true }) : ''}`;
  return { days: days + range, times };
}

function medCard(m) {
  const s = scheduleSummary(m);
  return `<div class="med-card ${m.paused ? 'paused' : ''}" style="--mc:${m.color};--mc-a14:${m.color}24">
    <span class="med-ic">${pillIcon(m.shape, m.color, 42)}</span>
    <div class="grow">
      <b>${esc(m.name)}</b>${m.paused ? ' <span class="tag">paused</span>' : ''}
      <small>${esc(m.dose || '')}${m.dose ? ' · ' : ''}${esc(s.days)}</small>
      <small class="times">${icon('clock', '', 13)} ${esc(s.times)}</small>
    </div>
    <button class="icon-btn soft" data-edit="${m.id}" aria-label="Edit ${esc(m.name)}">${icon('edit', '', 20)}</button>
  </div>`;
}

// ---------------- form ----------------
function openForm(existing, ctx) {
  const m = existing ? JSON.parse(JSON.stringify(existing)) : {
    id: uid('med'), nid: 0, name: '', dose: '1 tablet', notes: '', color: PILL_COLORS[state.medicines.length % PILL_COLORS.length],
    shape: 'pill', slots: [{ key: 'after_breakfast', offset: 30, time: null }], days: [], startDate: '', endDate: '', paused: false, createdAt: Date.now(),
  };
  m.days = m.days || [];

  const sheet = openSheet({
    title: existing ? 'Edit medicine' : 'Add medicine',
    className: 'sheet-tall',
    body: `<div class="form" data-form></div>`,
    onMount: (root) => paint(root),
  });

  function slotRows() {
    return m.slots.map((s, idx) => {
      const def = SLOT[s.key];
      const t = slotTime(s);
      const isCustom = s.key === 'custom';
      const isMeal = def && def.meal && def.dir !== 0;
      return `<div class="slot-row" data-idx="${idx}">
        <div class="slot-head">
          <b>${esc(def ? def.label : 'Custom')}</b>
          <span class="slot-time">${fmtTime(t)}</span>
          <button class="icon-btn tiny" data-rm-slot="${idx}" aria-label="Remove time">${icon('close', '', 16)}</button>
        </div>
        <div class="slot-ctrl">
          ${isMeal && !s.time ? `
            <div class="stepper"><button data-off="-15" data-i="${idx}" aria-label="Less">${icon('minus', '', 16)}</button><span>${s.offset ?? 30} min ${def.dir < 0 ? 'before' : 'after'}</span><button data-off="15" data-i="${idx}" aria-label="More">${icon('plus', '', 16)}</button></div>` : ''}
          ${isCustom || s.time ? `<label class="time-inline">${isCustom ? 'Time' : 'Exact time'} <input type="time" value="${t}" data-time="${idx}"/></label>` : ''}
          ${!isCustom ? `<button class="link-btn" data-exact-toggle="${idx}">${s.time ? 'Use meal time' : 'Set exact time'}</button>` : ''}
        </div>
      </div>`;
    }).join('');
  }

  function paint(root) {
    const used = new Set(m.slots.map(s => s.key));
    root.querySelector('[data-form]').innerHTML = `
      <div class="med-preview">${pillIcon(m.shape, m.color, 54)}</div>
      <label class="field"><span>Medicine name</span><input type="text" data-k="name" maxlength="40" placeholder="e.g. Folic acid" value="${esc(m.name)}"/></label>
      <div class="row gap">
        <label class="field grow"><span>Dose</span><input type="text" data-k="dose" maxlength="30" placeholder="1 tablet, 5 ml…" value="${esc(m.dose)}"/></label>
      </div>
      <div class="chips mini-chips">${['1 tablet', '2 tablets', '1 capsule', '5 ml', '10 ml', '1 sachet'].map(d => `<button class="chip ${m.dose === d ? 'on' : ''}" data-dose-chip="${d}">${d}</button>`).join('')}</div>
      <label class="field"><span>Notes <em>(optional)</em></span><input type="text" data-k="notes" maxlength="80" placeholder="e.g. with a full glass of water" value="${esc(m.notes)}"/></label>

      <div class="field"><span>Looks like</span>
        <div class="shape-row">${PILL_SHAPES.map(s => `<button class="shape-btn ${m.shape === s ? 'on' : ''}" data-shape="${s}" aria-label="${s}">${pillIcon(s, m.color, 34)}</button>`).join('')}</div>
        <div class="color-row">${PILL_COLORS.map(c => `<button class="color-dot ${m.color === c ? 'on' : ''}" data-color="${c}" style="background:${c}" aria-label="Color ${c}"></button>`).join('')}</div>
      </div>

      <div class="field"><span>When to take it</span>
        <div class="chips wrap">${SLOTS.map(s => `<button class="chip ${s.key !== 'custom' && used.has(s.key) ? 'on' : ''}" data-slot="${s.key}">${s.key === 'custom' ? icon('plus', '', 14) + ' ' : ''}${s.label}</button>`).join('')}</div>
      </div>
      <div class="slots">${m.slots.length ? slotRows() : '<p class="tiny muted">Pick at least one time above.</p>'}</div>

      <div class="field"><span>Repeat</span>
        <div class="seg seg-2"><button class="${!m.days.length || m.days.length === 7 ? 'on' : ''}" data-rep="daily">Every day</button><button class="${m.days.length && m.days.length < 7 ? 'on' : ''}" data-rep="days">Specific days</button></div>
        ${m.days.length && m.days.length < 7 ? `<div class="chips wd-chips">${WD.map((d, i) => `<button class="chip ${m.days.includes(i) ? 'on' : ''}" data-wd="${i}">${d}</button>`).join('')}</div>` : ''}
      </div>
      <div class="row gap">
        <label class="field grow"><span>Start <em>(optional)</em></span><input type="date" data-k="startDate" value="${m.startDate || ''}"/></label>
        <label class="field grow"><span>End <em>(optional)</em></span><input type="date" data-k="endDate" value="${m.endDate || ''}"/></label>
      </div>
      ${existing ? `<label class="switch-row"><span><b>Pause reminders</b><small>Keep the medicine but stop alarms</small></span><input type="checkbox" class="switch" data-paused ${m.paused ? 'checked' : ''}/></label>` : ''}
      <div class="form-actions">
        ${existing ? `<button class="btn btn-ghost-danger" data-del>${icon('trash', '', 18)} Delete</button>` : ''}
        <button class="btn btn-primary btn-lg grow" data-save>${icon('check', '', 20)} ${existing ? 'Save changes' : 'Save medicine'}</button>
      </div>`;
    bind(root);
  }

  function bind(root) {
    root.querySelectorAll('[data-k]').forEach(inp => inp.addEventListener('input', () => { m[inp.dataset.k] = inp.value; }));
    root.querySelectorAll('[data-dose-chip]').forEach(b => b.onclick = () => { m.dose = b.dataset.doseChip; haptic(); paint(root); });
    root.querySelectorAll('[data-shape]').forEach(b => b.onclick = () => { m.shape = b.dataset.shape; haptic(); paint(root); });
    root.querySelectorAll('[data-color]').forEach(b => b.onclick = () => { m.color = b.dataset.color; haptic(); paint(root); });
    root.querySelectorAll('[data-slot]').forEach(b => b.onclick = () => {
      const k = b.dataset.slot;
      if (k === 'custom') {
        if (m.slots.length >= MAX_SLOTS) { toast('That’s a lot of doses! Maximum 12 times.'); return; }
        m.slots.push({ key: 'custom', offset: 0, time: '12:00' });
      } else {
        const idx = m.slots.findIndex(s => s.key === k);
        if (idx >= 0) m.slots.splice(idx, 1);
        else {
          if (m.slots.length >= MAX_SLOTS) { toast('Maximum 12 times per medicine.'); return; }
          m.slots.push({ key: k, offset: SLOT[k].dir === 0 ? 0 : 30, time: null });
        }
      }
      m.slots.sort((a, b) => toMin(slotTime(a)) - toMin(slotTime(b)));
      haptic(); paint(root);
    });
    root.querySelectorAll('[data-rm-slot]').forEach(b => b.onclick = () => { m.slots.splice(+b.dataset.rmSlot, 1); haptic(); paint(root); });
    root.querySelectorAll('[data-off]').forEach(b => b.onclick = () => {
      const s = m.slots[+b.dataset.i];
      s.offset = Math.max(0, Math.min(120, (s.offset ?? 30) + +b.dataset.off));
      haptic(); paint(root);
    });
    root.querySelectorAll('[data-time]').forEach(inp => inp.addEventListener('change', () => { if (inp.value) { m.slots[+inp.dataset.time].time = inp.value; paint(root); } }));
    root.querySelectorAll('[data-exact-toggle]').forEach(b => b.onclick = () => {
      const s = m.slots[+b.dataset.exactToggle];
      s.time = s.time ? null : slotTime(s);
      haptic(); paint(root);
    });
    root.querySelectorAll('[data-rep]').forEach(b => b.onclick = () => {
      m.days = b.dataset.rep === 'daily' ? [] : (m.days.length && m.days.length < 7 ? m.days : [1, 2, 3, 4, 5]);
      haptic(); paint(root);
    });
    root.querySelectorAll('[data-wd]').forEach(b => b.onclick = () => {
      const d = +b.dataset.wd;
      m.days = m.days.includes(d) ? m.days.filter(x => x !== d) : [...m.days, d];
      if (!m.days.length) { m.days = [d]; toast('Pick at least one day'); }
      if (m.days.length === 7) m.days = [];
      haptic(); paint(root);
    });
    root.querySelector('[data-paused]')?.addEventListener('change', e => { m.paused = e.target.checked; });
    root.querySelector('[data-save]').onclick = () => {
      m.name = (m.name || '').trim();
      if (!m.name) { toast('Please enter the medicine name'); root.querySelector('[data-k=name]')?.focus(); return; }
      if (!m.slots.length) { toast('Please choose when to take it'); return; }
      if (m.startDate && m.endDate && m.endDate < m.startDate) { toast('End date is before start date'); return; }
      if (!m.nid) m.nid = state.nextNid++;
      const idx = state.medicines.findIndex(x => x.id === m.id);
      if (idx >= 0) state.medicines[idx] = m; else state.medicines.push(m);
      save('meds');
      ctx.resync();
      sheet.close();
      haptic('Medium');
      toast(existing ? 'Medicine updated' : `${m.name} added — reminders are set 🔔`, { icon: 'check' });
      ctx.refresh();
    };
    root.querySelector('[data-del]')?.addEventListener('click', async () => {
      const ok = await confirmDialog({ title: 'Delete medicine?', message: `Remove ${m.name || 'this medicine'} and its reminders?`, okText: 'Delete', danger: true });
      if (!ok) return;
      state.medicines = state.medicines.filter(x => x.id !== m.id);
      save('meds');
      ctx.resync();
      sheet.close();
      toast('Medicine deleted');
      ctx.refresh();
    });
  }
}
