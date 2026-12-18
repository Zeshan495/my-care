// settings.js — profile, pregnancy dates, meal times, notifications, theme, data.
import { state, save, exportJSON, importJSON, resetAll } from '../store.js';
import { icon } from '../icons.js';
import { esc, haptic, toast, pageHeader, openSheet, confirmDialog, downloadText } from '../ui.js';
import { ymd, fmtDate, fmtTime, getPregnancy, dueFromLmp, parseYmd, addDays, lmpFromDue } from '../pregnancy.js';
import { getAppInfo, checkForUpdate, showUpdateSheet } from '../update.js';
import { getPermission, requestPermission, getExactAlarm, openExactAlarmSettings, testAlarm, isNative, syncAll, ALARM_SOUNDS } from '../notifications.js';
import { sfx, previewAlarm, setVolume, unlock } from '../sound.js';
import { speak, stopSpeaking, medicinePhrase } from '../voice.js';

export function render(el, ctx) {
  const s = state.settings, pr = state.profile, p = getPregnancy(pr.dueDate);
  el.innerHTML = `
  <div class="page">
    ${pageHeader('Settings', { back: true })}

    <h2 class="section-title">Profile</h2>
    <section class="card form">
      <label class="field"><span>Your name</span><input type="text" data-p="name" maxlength="30" value="${esc(pr.name)}"/></label>
      <label class="field"><span>Baby’s nickname</span><input type="text" data-p="babyName" maxlength="24" value="${esc(pr.babyName)}" placeholder="optional"/></label>
      <label class="field"><span>Estimated due date</span><input type="date" data-due value="${pr.dueDate}" min="${ymd(addDays(new Date(), -42))}" max="${ymd(addDays(new Date(), 287))}"/></label>
      <label class="field"><span>…or set from first day of last period</span><input type="date" data-lmp value="${ymd(lmpFromDue(parseYmd(pr.dueDate)))}" max="${ymd(new Date())}"/></label>
      <p class="tiny muted">Currently week ${p.displayWeek}, month ${p.month}, trimester ${p.trimester} · due ${fmtDate(p.due, { long: true })}.</p>
    </section>

    <h2 class="section-title">Meal times</h2>
    <section class="card">
      <p class="tiny muted">Medicines set to “before / after” a meal follow these times automatically.</p>
      <div class="meal-times">
        ${[['breakfast', 'Breakfast', 'sun'], ['lunch', 'Lunch', 'bowl'], ['dinner', 'Dinner', 'heart'], ['bedtime', 'Bedtime', 'moon']].map(([k, l, ic]) => `
          <label class="meal-time"><span class="mt-ic">${icon(ic, '', 20)}</span><span class="mt-label">${l}</span><input type="time" data-meal="${k}" value="${state.meals[k]}"/></label>`).join('')}
      </div>
    </section>

    <h2 class="section-title">Notifications</h2>
    <section class="card">
      <div data-status class="perm-status"><small class="muted">Checking notification status…</small></div>
      <label class="switch-row"><span><b>Medicine alarms</b><small>With “Taken ✓” and “Snooze” buttons</small></span><input type="checkbox" class="switch" data-s="medNotif" ${s.medNotif ? 'checked' : ''}/></label>
      <label class="switch-row"><span><b>Appointment reminders</b><small>1 day and 2 hours before</small></span><input type="checkbox" class="switch" data-s="apptNotif" ${s.apptNotif ? 'checked' : ''}/></label>
      <label class="switch-row"><span><b>Morning motivation</b><small>Daily affirmation at ${fmtTime(s.motivationTime)}</small></span><input type="checkbox" class="switch" data-s="motivationNotif" ${s.motivationNotif ? 'checked' : ''}/></label>
      ${s.motivationNotif ? `<label class="field-inline"><span>Motivation time</span><input type="time" data-st="motivationTime" value="${s.motivationTime}"/></label>` : ''}
      <label class="switch-row"><span><b>Water reminders</b><small>Every 2 hours during the day</small></span><input type="checkbox" class="switch" data-s="waterReminders" ${s.waterReminders ? 'checked' : ''}/></label>
      ${s.waterReminders ? `<div class="row gap"><label class="field-inline grow"><span>From</span><input type="time" data-st="waterStart" value="${s.waterStart}"/></label><label class="field-inline grow"><span>To</span><input type="time" data-st="waterEnd" value="${s.waterEnd}"/></label></div>` : ''}
      <div class="row gap wrap-btns">
        <button class="btn btn-soft grow" data-test>${icon('bell', '', 18)} Test alarm (5 s)</button>
        <button class="btn btn-soft grow" data-resync>${icon('alarm', '', 18)} Re-sync reminders</button>
      </div>
    </section>

    <h2 class="section-title">Sounds &amp; voice</h2>
    <section class="card sound-card">
      <p class="field-label">Medicine alarm sound</p>
      <div class="alarm-sounds">
        ${Object.entries(ALARM_SOUNDS).map(([k, a]) => `
          <div class="alarm-opt ${s.alarmSound === k ? 'on' : ''}">
            <button class="alarm-pick" data-alarm="${k}" aria-pressed="${s.alarmSound === k}">
              <span class="radio"></span><span><b>${a.label}</b><small>${a.sub}</small></span>
            </button>
            <button class="icon-btn alarm-play" data-preview="${k}" aria-label="Play ${a.label}">${icon('play', '', 16)}</button>
          </div>`).join('')}
      </div>
      <p class="field-label group-label">Voice</p>
      <label class="switch-row"><span><b>Speak my reminders</b><small>When My Care is open, a calm voice says which medicine is due</small></span><input type="checkbox" class="switch" data-snd="voiceOn" ${s.voiceOn ? 'checked' : ''}/></label>
      <label class="switch-row"><span><b>Good-morning hello</b><small>A short spoken hello the first time you open the app each day</small></span><input type="checkbox" class="switch" data-snd="dailyGreeting" ${s.dailyGreeting ? 'checked' : ''}/></label>
      <label class="switch-row"><span><b>Breathing coach voice</b><small>Says “breathe in… hold… breathe out”</small></span><input type="checkbox" class="switch" data-snd="breathVoice" ${s.breathVoice ? 'checked' : ''}/></label>
      <p class="field-label group-label">Sounds</p>
      <label class="switch-row"><span><b>App sounds</b><small>A soft chime when you take a medicine, plus gentle water and kick sounds</small></span><input type="checkbox" class="switch" data-snd="sounds" ${s.sounds ? 'checked' : ''}/></label>
      <label class="vol-row"><span>${icon('volume', '', 20)}</span><input type="range" min="0" max="100" step="5" value="${Math.round((s.volume ?? .8) * 100)}" data-vol aria-label="App volume"/><b data-vol-val>${Math.round((s.volume ?? .8) * 100)}%</b></label>
      <div class="field-label">Voice speed</div>
      <div class="seg seg-3">${[[0.85, 'Slow'], [1.0, 'Normal'], [1.15, 'Fast']].map(([r, l]) => `<button class="${Math.abs((s.voiceRate ?? 1) - r) < .01 ? 'on' : ''}" data-rate="${r}">${l}</button>`).join('')}</div>
      <div class="row gap wrap-btns" style="margin-top:12px">
        <button class="btn btn-soft grow" data-test-voice>${icon('speak', '', 18)} Test voice</button>
        <button class="btn btn-soft grow" data-go-sounds>${icon('music', '', 18)} Calm sounds</button>
      </div>
    </section>

    <h2 class="section-title">Appearance</h2>
    <section class="card">
      <div class="seg seg-3">${[['light', 'sun', 'Light'], ['dark', 'moon', 'Dark'], ['auto', 'sparkle', 'Auto']].map(([k, ic, l]) => `<button class="${s.theme === k ? 'on' : ''}" data-theme="${k}">${icon(ic, '', 16)} ${l}</button>`).join('')}</div>
    </section>

    <h2 class="section-title">Your data</h2>
    <section class="card">
      <p class="tiny muted">Everything is stored only on this phone. Make a backup before changing phones.</p>
      <div class="row gap wrap-btns">
        <button class="btn btn-soft grow" data-export>${icon('download', '', 18)} Export backup</button>
        <button class="btn btn-soft grow" data-import>${icon('upload', '', 18)} Import backup</button>
      </div>
      <button class="btn btn-ghost-danger block" data-reset>${icon('trash', '', 18)} Reset app</button>
    </section>

    <h2 class="section-title">App version &amp; updates</h2>
    <section class="card">
      <div class="row gap update-row">
        <div class="grow"><b>My Care</b><small class="muted" data-ver>Version …</small></div>
        <button class="btn btn-primary" data-check-update>${icon('download', '', 18)} Check for update</button>
      </div>
      <div class="update-status tiny muted" data-update-status>New versions are checked automatically. Most updates install right inside the app in seconds.</div>
    </section>

    <h2 class="section-title">About</h2>
    <section class="card about">
      <div class="row gap"><img src="img/icon.png" width="56" height="56" alt=""/><div><b>My Care</b><small class="muted"><span data-ver-short>Version 1.0</span></small></div></div>
      <p class="made-by">Made by <b>Zeshan Haider</b> with ❤️ for <b>Alisha</b></p>
      <p class="tiny"><b>Medical disclaimer.</b> My Care provides general pregnancy information, reminders and tracking tools for personal use. It is not a medical device and does not provide medical advice, diagnosis or treatment. Baby sizes and milestones are approximate averages. Always follow the advice of your doctor, midwife or pharmacist, and never change or stop a medicine without asking them. If you have bleeding, severe pain, severe headache, fluid leaking, fever, or notice your baby moving less than usual, contact your doctor or maternity unit immediately or call your local emergency number.</p>
      <p class="tiny muted">Fonts: Nunito & Fraunces (SIL Open Font License).</p>
    </section>
  </div>`;

  el.querySelector('[data-back]').addEventListener('click', () => ctx.go('more'));
  getAppInfo().then(info => {
    const label = info.native ? `Version ${info.version}${info.apkVersion && info.apkVersion !== info.version ? ` · app ${info.apkVersion}` : ''}` : 'Web preview (no version)';
    el.querySelector('[data-ver]').textContent = label;
    el.querySelector('[data-ver-short]').textContent = info.native ? `Version ${info.version}` : 'Web preview';
  });
  el.querySelector('[data-check-update]').addEventListener('click', async e => {
    const btn = e.currentTarget, st = el.querySelector('[data-update-status]');
    btn.disabled = true; const old = btn.innerHTML; btn.textContent = 'Checking…';
    st.textContent = 'Looking for a new version…';
    const r = await checkForUpdate();
    btn.disabled = false; btn.innerHTML = old;
    if (r.status === 'available') {
      st.innerHTML = `<b class="accent">Version ${esc(r.latest.version)} is available!</b>${r.kind === 'live' ? ' It installs right inside the app.' : ''}`;
      showUpdateSheet(r);
    } else if (r.status === 'latest') {
      st.textContent = `You have the latest version ✓ (newest is ${r.latest.version}).`;
      toast('You’re up to date 💗', { icon: 'check' });
    } else {
      st.textContent = r.message;
    }
  });
  el.querySelectorAll('[data-p]').forEach(i => i.addEventListener('change', () => { pr[i.dataset.p] = i.value.trim(); save('profile'); toast('Saved'); }));
  el.querySelector('[data-due]').addEventListener('change', e => {
    if (!e.target.value) return;
    pr.dueDate = e.target.value; pr.method = 'due'; save('profile'); ctx.refresh(); toast('Due date updated');
  });
  el.querySelector('[data-lmp]').addEventListener('change', e => {
    const l = parseYmd(e.target.value); if (!l) return;
    if (l > new Date()) { toast('That date is in the future'); return; }
    pr.dueDate = ymd(dueFromLmp(l)); pr.method = 'lmp'; save('profile'); ctx.refresh(); toast('Due date recalculated');
  });
  el.querySelectorAll('[data-meal]').forEach(i => i.addEventListener('change', () => {
    if (!i.value) return;
    state.meals[i.dataset.meal] = i.value; save('profile'); ctx.resync(); toast('Meal time saved — alarms updated 🔔');
  }));
  el.querySelectorAll('[data-s]').forEach(i => i.addEventListener('change', async () => {
    s[i.dataset.s] = i.checked; save('profile');
    if (i.checked && await getPermission() !== 'granted') await requestPermission();
    ctx.resync(); ctx.refresh();
  }));
  el.querySelectorAll('[data-st]').forEach(i => i.addEventListener('change', () => { if (!i.value) return; s[i.dataset.st] = i.value; save('profile'); ctx.resync(); toast('Saved'); }));
  // sounds & voice
  el.querySelectorAll('[data-alarm]').forEach(b => b.addEventListener('click', () => {
    s.alarmSound = b.dataset.alarm; save('profile'); haptic(); unlock(); previewAlarm(s.alarmSound);
    ctx.resync(true); ctx.refresh();
    toast(`Alarm sound: ${ALARM_SOUNDS[s.alarmSound].label}`, { icon: 'bell' });
  }));
  el.querySelectorAll('[data-preview]').forEach(b => b.addEventListener('click', () => { unlock(); previewAlarm(b.dataset.preview); }));
  el.querySelectorAll('[data-snd]').forEach(i => i.addEventListener('change', () => {
    const k = i.dataset.snd;
    s[k] = i.checked; save('profile');
    if (k === 'sounds' && i.checked) { unlock(); sfx.success(); }   // one chime so she hears the level
    if (!i.checked && (k === 'voiceOn' || k === 'sounds')) stopSpeaking();
  }));
  const vr = el.querySelector('[data-vol]');
  vr.addEventListener('input', () => { s.volume = +vr.value / 100; setVolume(s.volume); el.querySelector('[data-vol-val]').textContent = vr.value + '%'; });
  vr.addEventListener('change', () => { save('profile'); sfx.success(); });
  el.querySelectorAll('[data-rate]').forEach(b => b.addEventListener('click', () => {
    s.voiceRate = +b.dataset.rate; save('profile'); haptic(); ctx.refresh();
    speak('This is how I will sound.', { force: true });
  }));
  el.querySelector('[data-test-voice]').addEventListener('click', () => {
    unlock(); haptic();
    // one utterance; pressing again within a few seconds is ignored by the voice itself
    speak(medicinePhrase({ name: 'folic acid', dose: 'one tablet', when: 'after breakfast' }), { force: true });
  });
  el.querySelector('[data-go-sounds]').addEventListener('click', () => ctx.go('sounds'));
  el.querySelectorAll('[data-theme]').forEach(b => b.addEventListener('click', () => { s.theme = b.dataset.theme; save('profile'); ctx.applyTheme(); haptic(); ctx.refresh(); }));
  el.querySelector('[data-test]').addEventListener('click', async () => {
    if (await getPermission() !== 'granted' && await requestPermission() !== 'granted') { toast('Please allow notifications first'); return; }
    await testAlarm(); toast('Test alarm in 5 seconds 🔔', { icon: 'bell' });
  });
  el.querySelector('[data-resync]').addEventListener('click', async () => {
    const r = await syncAll({ force: true });
    toast(r?.ok ? `Reminders synced (${r.count})` : r?.reason === 'permission' ? 'Notifications are not allowed yet' : 'Could not sync reminders', { icon: 'alarm' });
  });
  el.querySelector('[data-export]').addEventListener('click', () => exportData());
  el.querySelector('[data-import]').addEventListener('click', () => importData(ctx));
  el.querySelector('[data-reset]').addEventListener('click', async () => {
    if (!await confirmDialog({ title: 'Reset My Care?', message: 'This deletes all your data on this phone — medicines, logs and settings. Consider exporting a backup first.', okText: 'Reset everything', danger: true })) return;
    state.medicines = []; state.appointments = []; state.settings.waterReminders = false; state.settings.motivationNotif = false;
    await syncAll({ force: true });
    await resetAll();
    try { localStorage.removeItem('mycare.notifsig'); } catch {}
    location.hash = '';
    location.reload();
  });
  paintStatus(el, ctx);
}

async function paintStatus(el, ctx) {
  const box = el.querySelector('[data-status]'); if (!box) return;
  const perm = await getPermission(), exact = await getExactAlarm();
  box.innerHTML = `
    <div class="status-line ${perm === 'granted' ? 'ok' : 'bad'}">${icon(perm === 'granted' ? 'check' : 'info', '', 18)} Notifications: <b>${perm === 'granted' ? 'allowed' : perm === 'denied' ? 'blocked' : 'not yet allowed'}</b>
      ${perm !== 'granted' ? '<button class="link-btn" data-fixperm>Allow</button>' : ''}</div>
    ${exact !== 'na' ? `<div class="status-line ${exact === 'granted' ? 'ok' : 'bad'}">${icon(exact === 'granted' ? 'check' : 'alarm', '', 18)} Exact alarms: <b>${exact === 'granted' ? 'allowed' : 'off'}</b>${exact !== 'granted' ? '<button class="link-btn" data-fixexact>Open settings</button>' : ''}</div>` : ''}
    ${!isNative() ? '<div class="status-line"><small class="muted">Browser preview — on your phone, real Android alarms are used.</small></div>' : ''}`;
  box.querySelector('[data-fixperm]')?.addEventListener('click', async () => { await requestPermission(); ctx.resync(true); paintStatus(el, ctx); });
  box.querySelector('[data-fixexact]')?.addEventListener('click', async () => { await openExactAlarmSettings(); ctx.resync(true); paintStatus(el, ctx); });
}

async function exportData() {
  const json = exportJSON();
  const name = `mycare-backup-${ymd(new Date())}.json`;
  if (!isNative()) { await downloadText(name, json); toast('Backup downloaded', { icon: 'download' }); return; }
  openSheet({
    title: 'Export backup',
    body: `<p class="tiny muted">Copy this text and keep it somewhere safe (e.g. email it to yourself or save it in Notes). To restore, use “Import backup” and paste it.</p>
      <textarea class="json-box" readonly rows="10">${esc(json)}</textarea>
      <button class="btn btn-primary btn-lg block" data-copy>${icon('check', '', 18)} Copy to clipboard</button>`,
    onMount: (root) => {
      root.querySelector('[data-copy]').onclick = async () => {
        const ta = root.querySelector('textarea');
        let ok = false;
        try { await navigator.clipboard.writeText(json); ok = true; } catch {}
        if (!ok) { ta.removeAttribute('readonly'); ta.select(); try { ok = document.execCommand('copy'); } catch {} ta.setAttribute('readonly', ''); }
        toast(ok ? 'Copied! Paste it somewhere safe 💾' : 'Select the text and copy it manually');
      };
    },
  });
}

function importData(ctx) {
  openSheet({
    title: 'Import backup',
    body: `<p class="tiny muted">Choose a My Care backup file, or paste the backup text below. This replaces the data on this phone.</p>
      <input type="file" accept=".json,application/json,text/plain" data-file class="file-input"/>
      <textarea class="json-box" rows="8" data-paste placeholder="…or paste backup text here"></textarea>
      <button class="btn btn-primary btn-lg block" data-go>${icon('upload', '', 18)} Restore</button>`,
    onMount: (root, api) => {
      root.querySelector('[data-file]').addEventListener('change', async (e) => {
        const f = e.target.files?.[0]; if (!f) return;
        root.querySelector('[data-paste]').value = await f.text();
      });
      root.querySelector('[data-go]').onclick = async () => {
        const text = root.querySelector('[data-paste]').value.trim();
        if (!text) { toast('Choose a file or paste the backup text'); return; }
        try {
          await importJSON(text);
          api.close(); ctx.applyTheme(); ctx.resync(true);
          toast('Backup restored 💗', { icon: 'check' });
          ctx.go('home');
        } catch (err) { toast(err.message || 'That backup could not be read'); }
      };
    },
  });
}
