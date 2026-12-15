// weight.js — weight log with a small inline SVG chart.
import { state, save } from '../store.js';
import { icon } from '../icons.js';
import { esc, haptic, toast, pageHeader, emptyState, confirmDialog } from '../ui.js';
import { ymd, fmtDate, parseYmd, getPregnancy, daysBetween } from '../pregnancy.js';

function chart(entries) {
  if (entries.length < 2) return `<div class="chart-empty">${icon('chart', '', 28)}<small>Add two or more entries to see your chart.</small></div>`;
  const W = 320, H = 150, P = { l: 34, r: 12, t: 14, b: 26 };
  const xs = entries.map(e => parseYmd(e.date).getTime());
  const ys = entries.map(e => +e.kg);
  const x0 = Math.min(...xs), x1 = Math.max(...xs);
  let y0 = Math.min(...ys), y1 = Math.max(...ys);
  if (y1 - y0 < 2) { y0 -= 1; y1 += 1; }
  const pad = (y1 - y0) * 0.15; y0 -= pad; y1 += pad;
  const X = t => P.l + (x1 === x0 ? 0.5 : (t - x0) / (x1 - x0)) * (W - P.l - P.r);
  const Y = v => P.t + (1 - (v - y0) / (y1 - y0)) * (H - P.t - P.b);
  const pts = entries.map((e, i) => [X(xs[i]), Y(ys[i])]);
  const line = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
  const area = `${line} L${pts[pts.length - 1][0].toFixed(1)} ${H - P.b} L${pts[0][0].toFixed(1)} ${H - P.b} Z`;
  const ticks = [y0 + (y1 - y0) * 0.2, y0 + (y1 - y0) * 0.5, y0 + (y1 - y0) * 0.8];
  return `<svg class="wchart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Weight chart">
    <defs><linearGradient id="wfill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E85D8E" stop-opacity=".28"/><stop offset="1" stop-color="#E85D8E" stop-opacity="0"/></linearGradient></defs>
    ${ticks.map(t => `<line x1="${P.l}" x2="${W - P.r}" y1="${Y(t).toFixed(1)}" y2="${Y(t).toFixed(1)}" class="grid"/><text x="${P.l - 6}" y="${(Y(t) + 3.5).toFixed(1)}" text-anchor="end" class="axis">${t.toFixed(1)}</text>`).join('')}
    <path d="${area}" fill="url(#wfill)"/>
    <path d="${line}" fill="none" stroke="#E85D8E" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>
    ${pts.map((p, i) => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${i === pts.length - 1 ? 5 : 3.4}" fill="#fff" stroke="#E85D8E" stroke-width="2.2"/>`).join('')}
    <text x="${P.l}" y="${H - 6}" class="axis">${fmtDate(entries[0].date, { short: true })}</text>
    <text x="${W - P.r}" y="${H - 6}" text-anchor="end" class="axis">${fmtDate(entries[entries.length - 1].date, { short: true })}</text>
  </svg>`;
}

export function render(el, ctx) {
  const entries = state.weights.slice().sort((a, b) => a.date.localeCompare(b.date));
  const first = entries[0], last = entries[entries.length - 1];
  const change = first && last && entries.length > 1 ? (last.kg - first.kg) : null;
  const p = getPregnancy(state.profile.dueDate);

  el.innerHTML = `
  <div class="page">
    ${pageHeader('Weight', { back: true, sub: 'Gentle tracking, no judgement' })}
    <section class="card">
      <div class="w-summary">
        <div><small>Latest</small><b>${last ? last.kg + ' kg' : '—'}</b></div>
        <div><small>Change</small><b>${change === null ? '—' : (change > 0 ? '+' : '') + change.toFixed(1) + ' kg'}</b></div>
        <div><small>Week</small><b>${p.displayWeek}</b></div>
      </div>
      ${chart(entries)}
    </section>
    <section class="card">
      <div class="card-head"><h2>${icon('plus', 'h-ic', 20)} Add entry</h2></div>
      <div class="row gap">
        <label class="field grow"><span>Weight (kg)</span><input type="number" inputmode="decimal" step="0.1" min="30" max="200" data-kg placeholder="${last ? last.kg : '60.0'}"/></label>
        <label class="field grow"><span>Date</span><input type="date" data-date value="${ymd(new Date())}" max="${ymd(new Date())}"/></label>
      </div>
      <button class="btn btn-primary btn-lg block" data-add>${icon('check', '', 20)} Save</button>
    </section>
    <p class="tiny muted pad-x">Healthy weight gain depends on your pre-pregnancy weight and health. Your doctor or midwife can tell you what range is right for you.</p>
    <h2 class="section-title">Entries</h2>
    ${entries.length ? `<div class="list-card">${entries.slice().reverse().map(e => `
      <div class="list-row"><span class="lr-ic">${icon('scale', '', 20)}</span>
      <div class="grow"><b>${e.kg} kg</b><small>${fmtDate(e.date, { weekday: true })}</small></div>
      <button class="icon-btn tiny" data-del="${e.date}" aria-label="Delete">${icon('trash', '', 16)}</button></div>`).join('')}</div>`
      : emptyState('scale', 'No entries yet', 'Log your weight every week or two to see a gentle trend.')}
  </div>`;

  el.querySelector('[data-back]').addEventListener('click', () => ctx.go('more'));
  el.querySelector('[data-add]').addEventListener('click', () => {
    const kg = parseFloat(el.querySelector('[data-kg]').value);
    const date = el.querySelector('[data-date]').value || ymd(new Date());
    if (!kg || kg < 30 || kg > 200) { toast('Please enter a weight between 30 and 200 kg'); return; }
    const i = state.weights.findIndex(w => w.date === date);
    const entry = { date, kg: Math.round(kg * 10) / 10 };
    if (i >= 0) state.weights[i] = entry; else state.weights.push(entry);
    save('logs'); haptic('Medium'); toast('Weight saved', { icon: 'check' }); ctx.refresh();
  });
  el.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', async () => {
    if (!await confirmDialog({ title: 'Delete entry?', message: 'Remove this weight entry?', okText: 'Delete', danger: true })) return;
    state.weights = state.weights.filter(w => w.date !== b.dataset.del); save('logs'); ctx.refresh();
  }));
}
