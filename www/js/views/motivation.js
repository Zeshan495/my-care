// motivation.js — daily affirmations and morning notification settings.
import { state, save } from '../store.js';
import { icon } from '../icons.js';
import { esc, haptic, toast, pageHeader } from '../ui.js';
import { dayIndex, fmtTime } from '../pregnancy.js';
import { AFFIRMATIONS, affirmationFor } from '../data/affirmations.js';
import { speak, stopSpeaking, isSpeaking } from '../voice.js';

let offset = 0;

export function render(el, ctx) {
  const idx = dayIndex() + offset;
  const text = affirmationFor(idx);
  const n = ((idx % AFFIRMATIONS.length) + AFFIRMATIONS.length) % AFFIRMATIONS.length + 1;
  el.innerHTML = `
  <div class="page">
    ${pageHeader('Motivation', { back: true, sub: 'Kind words, every single day' })}
    <section class="affirm-card">
      <div class="affirm-glow"></div>
      <p class="eyebrow light">${offset === 0 ? 'Today’s affirmation' : `Affirmation ${n} of ${AFFIRMATIONS.length}`}</p>
      <p class="affirm-text" data-text>${esc(text)}</p>
      <div class="affirm-nav">
        <button class="icon-btn glass-light" data-step="-1" aria-label="Previous">${icon('left')}</button>
        ${offset !== 0 ? `<button class="btn btn-glass-light btn-sm" data-today>Back to today</button>` : `<span class="affirm-count">${n} / ${AFFIRMATIONS.length}</span>`}
        <button class="icon-btn glass-light" data-step="1" aria-label="Next">${icon('right')}</button>
      </div>
      <button class="btn btn-glass-light btn-sm read-aloud" data-read>${icon('volume', '', 18)} Read it to me</button>
    </section>
    <button class="btn btn-primary btn-lg block" data-go="breathe">${icon('wind', '', 20)} Breathe with me</button>

    <section class="card">
      <label class="switch-row"><span><b>Morning motivation</b><small>A gentle notification with your daily affirmation</small></span><input type="checkbox" class="switch" data-notif ${state.settings.motivationNotif ? 'checked' : ''}/></label>
      ${state.settings.motivationNotif ? `<label class="field-inline"><span>${icon('clock', '', 18)} Time</span><input type="time" data-time value="${state.settings.motivationTime}"/></label>` : ''}
    </section>

    <section class="card">
      <div class="card-head"><h2>${icon('heart', 'h-ic', 20)} Little self-care ideas</h2></div>
      <ul class="dev-list">
        ${['Put your feet up for ten minutes with a warm drink.', 'Take a slow walk and notice three lovely things.', 'Write one thing you’re looking forward to.', 'Play a song you love and sing it to your bump.', 'Message someone who makes you smile.', 'Stretch gently before bed.'].map(t => `<li><span class="dev-dot">${icon('sparkle', '', 13)}</span>${t}</li>`).join('')}
      </ul>
    </section>
  </div>`;
  el.querySelector('[data-back]').addEventListener('click', () => ctx.go('more'));
  el.querySelectorAll('[data-step]').forEach(b => b.addEventListener('click', () => { offset += +b.dataset.step; haptic(); ctx.refresh(); }));
  el.querySelector('[data-today]')?.addEventListener('click', () => { offset = 0; ctx.refresh(); });
  el.querySelector('[data-go]').addEventListener('click', () => ctx.go('breathe'));
  let lastRead = 0;
  el.querySelector('[data-read]').addEventListener('click', () => {
    const t = Date.now(); if (t - lastRead < 500) return; lastRead = t; // ignore double taps
    haptic();
    if (isSpeaking()) { stopSpeaking(); return; }                    // second press stops reading
    speak(text, { force: true, rate: 0.92, repeatMs: 0 });
  });
  el.querySelector('[data-notif]').addEventListener('change', e => {
    state.settings.motivationNotif = e.target.checked; save('profile'); ctx.resync(); ctx.refresh();
    toast(e.target.checked ? `Daily motivation at ${fmtTime(state.settings.motivationTime)} 🌸` : 'Morning motivation off');
  });
  el.querySelector('[data-time]')?.addEventListener('change', e => {
    if (!e.target.value) return;
    state.settings.motivationTime = e.target.value; save('profile'); ctx.resync();
    toast(`Daily motivation at ${fmtTime(e.target.value)} 🌸`);
  });
}

export function destroy() { offset = 0; }
