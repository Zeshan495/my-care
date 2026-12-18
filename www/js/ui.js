// ui.js — small UI helpers: escaping, toasts, bottom sheets, dialogs, haptics.
import { tapSound } from './sound.js';
import { icon } from './icons.js';

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/** A gentle vibration for touch feedback (no sound: taps stay quiet). */
/** Tap feedback: a soft tap sound instead of vibration (see sound.js tapSound). */
export function haptic() { tapSound(); }

let toastTimer;
export function toast(msg, opts = {}) {
  const el = $('#toast');
  if (!el) return;
  el.innerHTML = `${opts.icon ? icon(opts.icon, 'toast-ic', 20) : ''}<span>${esc(msg)}</span>`;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), opts.ms || 2600);
}

// ----- bottom sheet -----
const sheetStack = [];
export function openSheet({ title = '', body = '', onMount, onClose, className = '' } = {}) {
  const root = $('#sheets');
  const wrap = document.createElement('div');
  wrap.className = 'sheet-wrap';
  wrap.innerHTML = `
    <div class="sheet-backdrop"></div>
    <section class="sheet ${className}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <div class="sheet-grip"></div>
      <header class="sheet-head">
        <h2>${esc(title)}</h2>
        <button class="icon-btn sheet-close" aria-label="Close">${icon('close')}</button>
      </header>
      <div class="sheet-body">${body}</div>
    </section>`;
  root.appendChild(wrap);
  const api = {
    el: wrap.querySelector('.sheet'),
    close: () => closeSheet(api),
    onClose,
  };
  wrap.querySelector('.sheet-backdrop').addEventListener('click', api.close);
  wrap.querySelector('.sheet-close').addEventListener('click', api.close);
  sheetStack.push({ api, wrap });
  requestAnimationFrame(() => requestAnimationFrame(() => wrap.classList.add('open')));
  onMount?.(api.el, api);
  return api;
}

export function closeSheet(api) {
  const idx = sheetStack.findIndex(s => s.api === api);
  if (idx < 0) return;
  const { wrap } = sheetStack[idx];
  sheetStack.splice(idx, 1);
  wrap.classList.remove('open');
  setTimeout(() => wrap.remove(), 320);
  api.onClose?.();
}

export function closeTopSheet() {
  const top = sheetStack[sheetStack.length - 1];
  if (top) { closeSheet(top.api); return true; }
  return false;
}

export function confirmDialog({ title, message, okText = 'OK', cancelText = 'Cancel', danger = false }) {
  return new Promise(resolve => {
    let done = false;
    const s = openSheet({
      title,
      className: 'sheet-dialog',
      body: `<p class="dialog-msg">${esc(message)}</p>
        <div class="row gap">
          <button class="btn btn-ghost grow" data-act="cancel">${esc(cancelText)}</button>
          <button class="btn ${danger ? 'btn-danger' : 'btn-primary'} grow" data-act="ok">${esc(okText)}</button>
        </div>`,
      onClose: () => { if (!done) resolve(false); },
      onMount: (el, api) => {
        el.querySelector('[data-act=cancel]').onclick = () => { done = true; resolve(false); api.close(); };
        el.querySelector('[data-act=ok]').onclick = () => { done = true; resolve(true); api.close(); };
      },
    });
  });
}

/** Circular progress ring */
export function ring(pct, { size = 180, stroke = 14, id = 'rg', track = 'var(--ring-track)', children = '' } = {}) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  const off = c * (1 - Math.max(0, Math.min(1, pct)));
  return `<div class="ring" style="width:${size}px;height:${size}px">
    <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
      <defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FF8FB1"/><stop offset=".55" stop-color="#E85D8E"/><stop offset="1" stop-color="#A77BDB"/></linearGradient></defs>
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${track}" stroke-width="${stroke}"/>
      <circle class="ring-bar" cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="url(#${id})" stroke-width="${stroke}" stroke-linecap="round"
        stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${c.toFixed(2)}" data-off="${off.toFixed(2)}" transform="rotate(-90 ${size / 2} ${size / 2})"/>
    </svg>
    <div class="ring-inner">${children}</div>
  </div>`;
}

/** Animate rings that were just inserted */
export function animateRings(root = document) {
  requestAnimationFrame(() => requestAnimationFrame(() => {
    $$('.ring-bar', root).forEach(el => { el.style.strokeDashoffset = el.dataset.off; });
  }));
}

export function emptyState(ic, title, text, action = '') {
  return `<div class="empty"><div class="empty-ic">${icon(ic, '', 30)}</div><h3>${esc(title)}</h3><p>${esc(text)}</p>${action}</div>`;
}

export function pageHeader(title, { back = false, sub = '', right = '' } = {}) {
  return `<header class="page-head">
    ${back ? `<button class="icon-btn back-btn" data-back aria-label="Back">${icon('left')}</button>` : ''}
    <div class="page-titles"><h1>${esc(title)}</h1>${sub ? `<p class="sub">${sub}</p>` : ''}</div>
    ${right}
  </header>`;
}

/** Download / share a text file (works in browser; on Android falls back to copy) */
export async function downloadText(filename, text) {
  try {
    const blob = new Blob([text], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 500);
    return true;
  } catch { return false; }
}


/** A little shower of hearts & petals for big moments. */
export function confetti(count = 46) {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const box = document.createElement('div');
  box.className = 'confetti';
  const glyphs = ['💗', '🌸', '✨', '💖', '🌷', '⭐'];
  for (let i = 0; i < count; i++) {
    const p = document.createElement('span');
    p.textContent = glyphs[i % glyphs.length];
    p.style.left = Math.random() * 100 + '%';
    p.style.fontSize = 14 + Math.random() * 16 + 'px';
    p.style.animationDelay = Math.random() * 0.7 + 's';
    p.style.animationDuration = 2.2 + Math.random() * 1.6 + 's';
    p.style.setProperty('--drift', (Math.random() * 120 - 60) + 'px');
    p.style.setProperty('--spin', (Math.random() * 540 - 270) + 'deg');
    box.appendChild(p);
  }
  document.body.appendChild(box);
  setTimeout(() => box.remove(), 4600);
}


// Every tappable thing gets the same soft tap sound (buttons, tabs, chips, switches, links).
if (typeof document !== 'undefined') {
  document.addEventListener('click', (e) => {
    const t = e.target;
    if (!(t instanceof Element)) return;
    if (t.closest('input[type=range], textarea, input[type=text], input[type=number], input[type=date], input[type=time], select')) return;
    if (t.closest('button, a, .tab, .chip, [role=button], label.switch-row, input[type=checkbox], input[type=radio]')) tapSound();
  }, true);
}
