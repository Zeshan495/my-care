// breathe.js — calming guided breathing (inhale 4s · hold 2s · exhale 6s).
import { icon } from '../icons.js';
import { state } from '../store.js';
import { haptic } from '../ui.js';
import { sfx } from '../sound.js';
import { speak, stopSpeaking } from '../voice.js';

const PHASES = [
  { key: 'in', label: 'Breathe in', sub: 'slowly, through your nose', ms: 4000 },
  { key: 'hold', label: 'Hold', sub: 'softly', ms: 2000 },
  { key: 'out', label: 'Breathe out', sub: 'gently, through your mouth', ms: 6000 },
];

let timer = null, running = false, cycles = 0, phase = 0, root = null;

export function render(el, ctx) {
  root = el;
  el.classList.add('breathe-view');
  el.innerHTML = `
  <div class="breathe">
    <header class="breathe-head">
      <button class="icon-btn glass-light" data-back aria-label="Back">${icon('left')}</button>
      <h1>Breathe with me</h1>
      <span style="width:44px"></span>
    </header>
    <div class="breathe-stage">
      <div class="b-ring r3"></div><div class="b-ring r2"></div><div class="b-ring r1"></div>
      <div class="b-circle" data-circle><div class="b-inner"><b data-label>Ready?</b><small data-sub>Find a comfy position</small></div></div>
    </div>
    <p class="b-cycles" data-cycles>Inhale 4 · hold 2 · exhale 6</p>
    <button class="btn btn-white btn-lg" data-toggle>${icon('play', '', 20)} Start</button>
    <p class="b-note">A few slow breaths can help you feel calmer. Stop if you feel dizzy.</p>
  </div>`;
  el.querySelector('[data-back]').addEventListener('click', () => { stop(); ctx.back(); });
  el.querySelector('[data-toggle]').addEventListener('click', () => { running ? stop() : start(); });
}

function setPhase() {
  if (!root) return;
  const p = PHASES[phase];
  const c = root.querySelector('[data-circle]');
  if (!c) return;
  c.style.transitionDuration = p.ms + 'ms';
  c.dataset.phase = p.key;
  root.querySelector('[data-label]').textContent = p.label;
  root.querySelector('[data-sub]').textContent = p.sub;
  if (p.key !== 'hold') haptic('Medium');
  const secs = p.ms / 1000;
  if (p.key === 'in') sfx.breathIn(secs); else if (p.key === 'out') sfx.breathOut(secs); else sfx.breathHold();
  if (state.settings.breathVoice && (cycles < 3 || phase === 0 && cycles % 4 === 0)) speak(p.label, { interrupt: true, rate: 0.82, pitch: 1.0 });
  timer = setTimeout(() => {
    phase = (phase + 1) % PHASES.length;
    if (phase === 0) { cycles++; const cy = root.querySelector('[data-cycles]'); if (cy) cy.textContent = `${cycles} calm breath${cycles === 1 ? '' : 's'} 🌸`; }
    if (running) setPhase();
  }, p.ms);
}

function start() {
  running = true; phase = 0; cycles = 0;
  const b = root.querySelector('[data-toggle]');
  b.innerHTML = `${icon('stop', '', 20)} Stop`;
  setPhase();
}

function stop() {
  running = false; clearTimeout(timer);
  if (!root) return;
  const c = root.querySelector('[data-circle]');
  if (c) { c.style.transitionDuration = '1200ms'; c.dataset.phase = ''; }
  const l = root.querySelector('[data-label]'); if (l) l.textContent = cycles ? 'Well done' : 'Ready?';
  const s = root.querySelector('[data-sub]'); if (s) s.textContent = cycles ? 'You took a moment for you' : 'Find a comfy position';
  const b = root.querySelector('[data-toggle]'); if (b) b.innerHTML = `${icon('play', '', 20)} Start`;
}

export function destroy() { stop(); stopSpeaking(); root = null; }
