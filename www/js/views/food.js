// food.js — meal log, water tracker and trimester nutrition guidance.
import { state, save } from '../store.js';
import { icon } from '../icons.js';
import { esc, haptic, toast, openSheet, pageHeader } from '../ui.js';
import { getPregnancy, ymd, addDays, parseYmd, fmtDate, todayKey } from '../pregnancy.js';
import { QUICK_FOODS, MEALS, nutritionFor } from '../data/nutrition.js';
import { DOCTOR_NOTE } from '../data/growth.js';
import { glassSVG } from './home.js';
import { sfx } from '../sound.js';

let dayKey = null;
let tab = 'enjoy';

const MEAL_ICON = { breakfast: 'sun', lunch: 'bowl', dinner: 'moon', snacks: 'heart' };

export function render(el, ctx) {
  if (!dayKey) dayKey = todayKey();
  const p = getPregnancy(state.profile.dueDate);
  const isToday = dayKey === todayKey();
  const day = parseYmd(dayKey);
  const log = state.food[dayKey] || {};
  const water = state.water[dayKey] || 0;
  const goal = state.settings.waterGoal || 8;
  const n = nutritionFor(p.trimester);
  const totalItems = MEALS.reduce((a, m) => a + (log[m.key]?.length || 0), 0);

  el.innerHTML = `
  <div class="page">
    ${pageHeader('Food & Nutrition', { sub: `Trimester ${p.trimester} · nourishing you both` })}
    <div class="date-nav">
      <button class="icon-btn soft" data-day="-1" aria-label="Previous day">${icon('left')}</button>
      <div class="date-label"><b>${isToday ? 'Today' : fmtDate(day, { weekday: true })}</b><small>${totalItems} item${totalItems === 1 ? '' : 's'} logged</small></div>
      <button class="icon-btn soft" data-day="1" ${isToday ? 'disabled' : ''} aria-label="Next day">${icon('right')}</button>
    </div>

    <section class="card water-card">
      <div class="card-head">
        <h2>${icon('drop', 'h-ic', 20)} Water</h2>
        <div class="row gap-sm">
          <button class="icon-btn tiny soft" data-goal="-1" aria-label="Lower goal">${icon('minus', '', 16)}</button>
          <span class="count-pill blue">${water}/${goal}</span>
          <button class="icon-btn tiny soft" data-goal="1" aria-label="Raise goal">${icon('plus', '', 16)}</button>
        </div>
      </div>
      <div class="glasses">${Array.from({ length: Math.max(goal, water) }, (_, i) => `<button class="glass-btn ${i < water ? 'full' : ''}" data-glass="${i}" aria-label="Glass ${i + 1}">${glassSVG(i < water)}</button>`).join('')}</div>
      <label class="switch-row compact"><span><b>Water reminders</b><small>Every 2 hours, ${state.settings.waterStart}–${state.settings.waterEnd}</small></span><input type="checkbox" class="switch" data-water-rem ${state.settings.waterReminders ? 'checked' : ''}/></label>
    </section>

    <div class="meals">
      ${MEALS.map(m => {
        const items = log[m.key] || [];
        return `<section class="card meal-card">
          <div class="card-head">
            <h2><span class="meal-ic ${m.key}">${icon(MEAL_ICON[m.key], '', 18)}</span> ${m.label}</h2>
            <button class="btn btn-soft btn-sm" data-add-meal="${m.key}">${icon('plus', '', 16)} Add</button>
          </div>
          ${items.length ? `<div class="chips wrap">${items.map((it, i) => `<span class="chip food-chip">${esc(it)}<button data-rm="${m.key}|${i}" aria-label="Remove ${esc(it)}">${icon('close', '', 14)}</button></span>`).join('')}</div>`
            : `<p class="tiny muted">Nothing logged yet.</p>`}
        </section>`;
      }).join('')}
    </div>

    <h2 class="section-title">${esc(n.title)}</h2>
    <div class="seg seg-2 guide-seg"><button class="${tab === 'enjoy' ? 'on' : ''}" data-tab="enjoy">${icon('heart', '', 16)} Foods to enjoy</button><button class="${tab === 'limit' ? 'on' : ''}" data-tab="limit">${icon('shield', '', 16)} Limit or avoid</button></div>
    <section class="card guide ${tab}">
      <ul class="guide-list">
        ${(tab === 'enjoy' ? n.enjoy : n.limit).map(x => `<li><span class="g-dot"></span><div><b>${esc(x.name)}</b><small>${esc(x.why)}</small></div></li>`).join('')}
      </ul>
    </section>
    <p class="disclaimer">${icon('info', '', 14)} ${DOCTOR_NOTE} Ask your doctor about any allergies, conditions such as gestational diabetes, or specific diet needs.</p>
  </div>`;

  el.querySelectorAll('[data-day]').forEach(b => b.addEventListener('click', () => {
    const d = addDays(parseYmd(dayKey), +b.dataset.day);
    if (ymd(d) > todayKey()) return;
    dayKey = ymd(d); haptic(); ctx.refresh();
  }));
  el.querySelectorAll('[data-goal]').forEach(b => b.addEventListener('click', () => {
    state.settings.waterGoal = Math.max(6, Math.min(14, goal + +b.dataset.goal));
    save('profile'); haptic(); ctx.refresh();
  }));
  el.querySelectorAll('[data-glass]').forEach(b => b.addEventListener('click', () => {
    const i = +b.dataset.glass;
    const cur = state.water[dayKey] || 0;
    state.water[dayKey] = i < cur ? i : i + 1;
    if (state.water[dayKey] === goal && i + 1 > cur) toast('Water goal reached! 💧', { icon: 'drop' });
    if (state.water[dayKey] > cur) sfx.drop(); else sfx.undo();
    save('logs'); haptic('Medium'); ctx.refresh();
  }));
  el.querySelector('[data-water-rem]').addEventListener('change', e => {
    state.settings.waterReminders = e.target.checked; save('profile'); ctx.resync();
    toast(e.target.checked ? 'Water reminders on 💧' : 'Water reminders off');
  });
  el.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => { tab = b.dataset.tab; haptic(); ctx.refresh(); }));
  el.querySelectorAll('[data-rm]').forEach(b => b.addEventListener('click', () => {
    const [meal, i] = b.dataset.rm.split('|');
    state.food[dayKey][meal].splice(+i, 1);
    save('logs'); haptic(); ctx.refresh();
  }));
  el.querySelectorAll('[data-add-meal]').forEach(b => b.addEventListener('click', () => openAdd(b.dataset.addMeal, ctx)));
}

function openAdd(meal, ctx) {
  const label = MEALS.find(m => m.key === meal).label;
  const added = [];
  const sheet = openSheet({
    title: `Add to ${label}`,
    body: `
      <div class="row gap add-food-row">
        <input type="text" class="grow" data-food maxlength="40" placeholder="Type a food, e.g. Dal with rice"/>
        <button class="btn btn-primary" data-add-food>${icon('plus', '', 18)}</button>
      </div>
      <p class="tiny muted">Quick add healthy choices:</p>
      <div class="chips wrap quick-foods">${QUICK_FOODS.map(f => `<button class="chip" data-q="${esc(f)}">${esc(f)}</button>`).join('')}</div>
      <button class="btn btn-soft btn-lg block" data-done>Done</button>`,
    onClose: () => { if (added.length) ctx.refresh(); },
    onMount: (root, api) => {
      const inp = root.querySelector('[data-food]');
      const add = (txt) => {
        txt = (txt || '').trim(); if (!txt) return;
        state.food[dayKey] = state.food[dayKey] || {};
        state.food[dayKey][meal] = state.food[dayKey][meal] || [];
        state.food[dayKey][meal].push(txt);
        added.push(txt);
        save('logs'); haptic();
        toast(`Added ${txt}`, { icon: 'check', ms: 1200 });
      };
      root.querySelector('[data-add-food]').onclick = () => { add(inp.value); inp.value = ''; inp.focus(); };
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') { add(inp.value); inp.value = ''; } });
      root.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { add(b.dataset.q); b.classList.add('on'); });
      root.querySelector('[data-done]').onclick = () => api.close();
    },
  });
}
