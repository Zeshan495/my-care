// bag.js — hospital bag checklist.
import { state, save } from '../store.js';
import { icon } from '../icons.js';
import { esc, haptic, toast, pageHeader } from '../ui.js';
import { BAG, bagItemId } from '../data/hospitalbag.js';
import { uid } from '../pregnancy.js';

export function render(el, ctx) {
  const cats = BAG.map(c => ({ cat: c.cat, items: [...c.items.map(l => ({ id: bagItemId(c.cat, l), label: l })), ...state.bag.custom.filter(x => x.cat === c.cat).map(x => ({ id: x.id, label: x.label, custom: true }))] }));
  const all = cats.flatMap(c => c.items);
  const done = all.filter(i => state.bag.checked[i.id]).length;
  const pct = all.length ? done / all.length : 0;

  el.innerHTML = `
  <div class="page">
    ${pageHeader('Hospital bag', { back: true, sub: 'Many moms pack by about 35–36 weeks' })}
    <section class="card bag-top">
      <div class="bag-ic">${icon('bag', '', 30)}</div>
      <div class="grow"><b>${done} of ${all.length} packed</b><div class="tp-bar"><span style="width:${pct * 100}%"></span></div></div>
      <b class="bag-pct">${Math.round(pct * 100)}%</b>
    </section>
    ${cats.map(c => `
      <section class="card">
        <div class="card-head"><h2>${esc(c.cat)}</h2><span class="count-pill">${c.items.filter(i => state.bag.checked[i.id]).length}/${c.items.length}</span></div>
        <ul class="checklist">${c.items.map(i => `
          <li><label class="check-row ${state.bag.checked[i.id] ? 'on' : ''}"><input type="checkbox" data-id="${i.id}" ${state.bag.checked[i.id] ? 'checked' : ''}/><span class="cbox">${icon('check', '', 14)}</span><span class="grow">${esc(i.label)}</span>${i.custom ? `<button class="icon-btn tiny" data-rm="${i.id}" aria-label="Remove">${icon('close', '', 14)}</button>` : ''}</label></li>`).join('')}
        </ul>
        <div class="row gap add-item"><input type="text" maxlength="40" placeholder="Add your own item" data-new="${esc(c.cat)}"/><button class="btn btn-soft btn-sm" data-addto="${esc(c.cat)}">${icon('plus', '', 16)}</button></div>
      </section>`).join('')}
    ${done ? `<button class="btn btn-ghost block" data-reset>Uncheck everything</button>` : ''}
  </div>`;

  el.querySelector('[data-back]').addEventListener('click', () => ctx.go('more'));
  el.querySelectorAll('input[type=checkbox][data-id]').forEach(cb => cb.addEventListener('change', () => {
    state.bag.checked[cb.dataset.id] = cb.checked;
    if (!cb.checked) delete state.bag.checked[cb.dataset.id];
    save('logs'); haptic();
    const nowDone = all.filter(i => state.bag.checked[i.id]).length;
    if (cb.checked && nowDone === all.length) toast('All packed — you’re ready! 👜💗');
    ctx.refresh();
  }));
  el.querySelectorAll('[data-addto]').forEach(b => b.addEventListener('click', () => {
    const inp = el.querySelector(`[data-new="${b.dataset.addto}"]`);
    const label = inp.value.trim(); if (!label) return;
    state.bag.custom.push({ id: uid('bag'), cat: b.dataset.addto, label });
    save('logs'); haptic(); ctx.refresh();
  }));
  el.querySelectorAll('[data-rm]').forEach(b => b.addEventListener('click', (e) => {
    e.preventDefault();
    state.bag.custom = state.bag.custom.filter(x => x.id !== b.dataset.rm);
    delete state.bag.checked[b.dataset.rm];
    save('logs'); ctx.refresh();
  }));
  el.querySelector('[data-reset]')?.addEventListener('click', () => { state.bag.checked = {}; save('logs'); ctx.refresh(); });
}
