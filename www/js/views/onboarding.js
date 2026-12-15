// onboarding.js — friendly first-launch flow.
import { state, save } from '../store.js';
import { icon } from '../icons.js';
import { esc, haptic, toast } from '../ui.js';
import { wombSVG } from '../art/baby.js';
import { ymd, parseYmd, addDays, startOfDay, dueFromLmp, dueFromWeek, getPregnancy, fmtDate, MONTH_WEEKS, daysBetween } from '../pregnancy.js';
import { requestPermission, getPermission, getExactAlarm, openExactAlarmSettings, isNative } from '../notifications.js';

const STEPS = ['welcome', 'name', 'pregnancy', 'meals', 'notify'];

export function showOnboarding(root, onDone) {
  const draft = {
    name: state.profile.name || '',
    babyName: state.profile.babyName || '',
    method: 'due',
    due: '', lmp: '', month: 4, week: 14,
    meals: { ...state.meals },
  };
  let step = 0;
  let perm = 'prompt', exact = 'na';

  const wrap = document.createElement('div');
  wrap.className = 'onboarding';
  root.appendChild(wrap);
  document.getElementById('tabbar').hidden = true;

  function computedDue() {
    const today = startOfDay(new Date());
    if (draft.method === 'due') {
      const d = parseYmd(draft.due); if (!d) return null;
      const diff = daysBetween(today, d);
      if (diff < -21 || diff > 287) return { error: 'That due date doesn’t look quite right — please check it.' };
      return { due: d };
    }
    if (draft.method === 'lmp') {
      const l = parseYmd(draft.lmp); if (!l) return null;
      const diff = daysBetween(l, today);
      if (diff < 0) return { error: 'The last period date can’t be in the future.' };
      if (diff > 300) return { error: 'That date is more than 42 weeks ago — please check it.' };
      return { due: dueFromLmp(l) };
    }
    return { due: dueFromWeek(draft.week) };
  }

  function previewHTML() {
    const c = computedDue();
    if (!c) return `<div class="ob-preview muted">Your week, month and trimester will appear here.</div>`;
    if (c.error) return `<div class="ob-preview warn">${icon('info', '', 18)} ${esc(c.error)}</div>`;
    const p = getPregnancy(ymd(c.due));
    return `<div class="ob-preview">
      <div class="ob-prev-big">Week ${p.displayWeek}</div>
      <div class="ob-prev-row"><span>Month ${p.month}</span><span>Trimester ${p.trimester}</span><span>${p.daysToGo >= 0 ? p.daysToGo + ' days to go' : 'Past due date'}</span></div>
      <div class="ob-prev-due">Estimated due date: <b>${fmtDate(p.due, { long: true })}</b></div>
    </div>`;
  }

  function stepHTML() {
    const s = STEPS[step];
    if (s === 'welcome') return `
      <div class="ob-hero">${wombSVG(5, { compact: true })}</div>
      <h1 class="ob-title">Welcome to <span class="grad-text">My Care</span></h1>
      <p class="ob-text">A gentle companion for the next 40 weeks — your baby’s growth, your medicines, meals, moods and little moments, all in one calm place.</p>
      <ul class="ob-perks">
        <li>${icon('baby', '', 20)} Watch your baby grow, month by month</li>
        <li>${icon('alarm', '', 20)} Medicine alarms timed around your meals</li>
        <li>${icon('heart', '', 20)} Food tips, water, kicks, journal & more</li>
      </ul>`;
    if (s === 'name') return `
      <div class="ob-emoji">${icon('user', '', 34)}</div>
      <h1 class="ob-title">What should we call you?</h1>
      <p class="ob-text">We’ll use your name to greet you each day.</p>
      <label class="field"><span>Your name</span><input id="ob-name" type="text" maxlength="30" autocomplete="given-name" placeholder="e.g. Ayesha" value="${esc(draft.name)}"/></label>
      <label class="field"><span>Baby’s nickname <em>(optional)</em></span><input id="ob-baby" type="text" maxlength="24" placeholder="e.g. Little Bean" value="${esc(draft.babyName)}"/></label>`;
    if (s === 'pregnancy') return `
      <div class="ob-emoji">${icon('calendar', '', 34)}</div>
      <h1 class="ob-title">Where are you in your journey?</h1>
      <p class="ob-text">Choose whichever you know best — you can change it later in Settings.</p>
      <div class="seg seg-3" role="tablist">
        <button class="${draft.method === 'due' ? 'on' : ''}" data-method="due">Due date</button>
        <button class="${draft.method === 'lmp' ? 'on' : ''}" data-method="lmp">Last period</button>
        <button class="${draft.method === 'month' ? 'on' : ''}" data-method="month">My month</button>
      </div>
      <div class="ob-method">
        ${draft.method === 'due' ? `<label class="field"><span>Estimated due date</span><input id="ob-due" type="date" value="${draft.due}" min="${ymd(addDays(new Date(), -21))}" max="${ymd(addDays(new Date(), 287))}"/></label>` : ''}
        ${draft.method === 'lmp' ? `<label class="field"><span>First day of your last period</span><input id="ob-lmp" type="date" value="${draft.lmp}" min="${ymd(addDays(new Date(), -300))}" max="${ymd(new Date())}"/></label>` : ''}
        ${draft.method === 'month' ? `
          <div class="field"><span>Which month are you in?</span>
            <div class="chips chips-grid">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(m => `<button class="chip ${draft.month === m ? 'on' : ''}" data-month="${m}">${m}</button>`).join('')}</div>
          </div>
          <div class="field"><span>And which week?</span>
            <div class="chips">${weeksOf(draft.month).map(w => `<button class="chip ${draft.week === w ? 'on' : ''}" data-week="${w}">Week ${w}</button>`).join('')}</div>
          </div>` : ''}
      </div>
      <div id="ob-prev">${previewHTML()}</div>`;
    if (s === 'meals') return `
      <div class="ob-emoji">${icon('bowl', '', 34)}</div>
      <h1 class="ob-title">Your usual meal times</h1>
      <p class="ob-text">Many medicines are taken “before” or “after” a meal. We use these times to set your alarms — 30 minutes before or after by default.</p>
      <div class="meal-times">
        ${[['breakfast', 'Breakfast', 'sun'], ['lunch', 'Lunch', 'bowl'], ['dinner', 'Dinner', 'heart'], ['bedtime', 'Bedtime', 'moon']].map(([k, l, ic]) => `
          <label class="meal-time"><span class="mt-ic">${icon(ic, '', 20)}</span><span class="mt-label">${l}</span><input type="time" data-meal="${k}" value="${draft.meals[k]}"/></label>`).join('')}
      </div>`;
    if (s === 'notify') return `
      <div class="ob-hero ob-bell"><div class="bell-pulse">${icon('bell', '', 44)}</div></div>
      <h1 class="ob-title">Never miss a dose</h1>
      <p class="ob-text">My Care can remind you when it’s time for your medicines, appointments, water and a little daily encouragement. Reminders work even when the app is closed.</p>
      <div class="ob-perm">
        <div class="perm-row ${perm === 'granted' ? 'ok' : ''}">
          <div>${icon(perm === 'granted' ? 'check' : 'bell', '', 22)}</div>
          <div class="grow"><b>Notifications</b><small>${perm === 'granted' ? 'Allowed — thank you!' : perm === 'denied' ? 'Blocked — you can allow them in phone Settings › Apps › My Care.' : 'Needed for medicine reminders'}</small></div>
          ${perm !== 'granted' ? `<button class="btn btn-primary btn-sm" data-act="perm">Allow</button>` : ''}
        </div>
        ${exact !== 'na' ? `
        <div class="perm-row ${exact === 'granted' ? 'ok' : ''}">
          <div>${icon(exact === 'granted' ? 'check' : 'alarm', '', 22)}</div>
          <div class="grow"><b>Alarms on time</b><small>${exact === 'granted' ? 'Exact alarms allowed' : 'Lets reminders ring at the exact minute. Turn on “Allow setting alarms and reminders”.'}</small></div>
          ${exact !== 'granted' ? `<button class="btn btn-primary btn-sm" data-act="exact">Open</button>` : ''}
        </div>` : ''}
      </div>
      <p class="tiny muted center">Tip: if reminders arrive late, set Battery for My Care to “Unrestricted” in your phone settings.</p>`;
    return '';
  }

  function weeksOf(m) { const [a, b] = MONTH_WEEKS[m]; const out = []; for (let w = a; w <= b; w++) out.push(w); return out; }

  function paint(direction = 0) {
    wrap.innerHTML = `
      <div class="ob-top">
        <button class="icon-btn" data-ob-back aria-label="Back" ${step === 0 ? 'hidden' : ''}>${icon('left')}</button>
        <div class="ob-dots">${STEPS.map((_, i) => `<span class="${i === step ? 'on' : i < step ? 'done' : ''}"></span>`).join('')}</div>
        <span style="width:44px"></span>
      </div>
      <div class="ob-step ${direction > 0 ? 'from-right' : direction < 0 ? 'from-left' : ''}">${stepHTML()}</div>
      <div class="ob-bottom">
        <button class="btn btn-primary btn-lg grow" data-ob-next>${step === 0 ? 'Let’s begin' : step === STEPS.length - 1 ? (perm === 'granted' ? 'Start My Care' : 'Finish') : 'Continue'} ${icon('right', '', 20)}</button>
      </div>`;
    const st = wrap.querySelector('.ob-step');
    requestAnimationFrame(() => requestAnimationFrame(() => st.classList.remove('from-right', 'from-left')));
    bind();
  }

  function bind() {
    wrap.querySelector('[data-ob-back]').onclick = () => { if (step > 0) { step--; paint(-1); } };
    wrap.querySelector('[data-ob-next]').onclick = next;
    const nm = wrap.querySelector('#ob-name');
    if (nm) { nm.oninput = () => { draft.name = nm.value; }; setTimeout(() => nm.focus(), 350); }
    const bb = wrap.querySelector('#ob-baby');
    if (bb) bb.oninput = () => { draft.babyName = bb.value; };
    wrap.querySelectorAll('[data-method]').forEach(b => b.onclick = () => { draft.method = b.dataset.method; haptic(); paint(); });
    const due = wrap.querySelector('#ob-due');
    if (due) due.onchange = due.oninput = () => { draft.due = due.value; wrap.querySelector('#ob-prev').innerHTML = previewHTML(); };
    const lmp = wrap.querySelector('#ob-lmp');
    if (lmp) lmp.onchange = lmp.oninput = () => { draft.lmp = lmp.value; wrap.querySelector('#ob-prev').innerHTML = previewHTML(); };
    wrap.querySelectorAll('[data-month]').forEach(b => b.onclick = () => { draft.month = +b.dataset.month; draft.week = MONTH_WEEKS[draft.month][0]; haptic(); paint(); });
    wrap.querySelectorAll('[data-week]').forEach(b => b.onclick = () => { draft.week = +b.dataset.week; haptic(); paint(); });
    wrap.querySelectorAll('[data-meal]').forEach(inp => inp.onchange = inp.oninput = () => { if (inp.value) draft.meals[inp.dataset.meal] = inp.value; });
    const pb = wrap.querySelector('[data-act=perm]');
    if (pb) pb.onclick = async () => {
      perm = await requestPermission();
      exact = await getExactAlarm();
      paint();
      if (perm === 'granted') toast('Notifications allowed 💗', { icon: 'check' });
    };
    const eb = wrap.querySelector('[data-act=exact]');
    if (eb) eb.onclick = async () => { await openExactAlarmSettings(); exact = await getExactAlarm(); paint(); };
  }

  async function next() {
    haptic();
    const s = STEPS[step];
    if (s === 'name') {
      draft.name = draft.name.trim();
      if (!draft.name) { toast('Please tell us your name 🙂'); return; }
    }
    if (s === 'pregnancy') {
      const c = computedDue();
      if (!c) { toast(draft.method === 'due' ? 'Please pick your due date' : 'Please pick the date'); return; }
      if (c.error) { toast(c.error); return; }
    }
    if (s === 'meals') {
      perm = await getPermission();
      exact = await getExactAlarm();
    }
    if (s === 'notify') { finish(); return; }
    step++;
    paint(1);
  }

  function finish() {
    const c = computedDue();
    state.profile.name = draft.name.trim();
    state.profile.babyName = draft.babyName.trim();
    state.profile.method = draft.method;
    state.profile.dueDate = ymd(c.due);
    state.profile.onboarded = true;
    state.meals = { ...draft.meals };
    save('profile');
    wrap.classList.add('ob-leave');
    setTimeout(() => { wrap.remove(); onDone?.(); }, 350);
  }

  paint();
}
