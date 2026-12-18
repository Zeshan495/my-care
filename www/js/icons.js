// icons.js — hand-drawn inline SVG icon set (24×24, stroke based).

const P = {
  home: '<path d="M4 11.2 12 4l8 7.2"/><path d="M6 9.8V19a1 1 0 0 0 1 1h3.5v-5h3v5H17a1 1 0 0 0 1-1V9.8"/>',
  baby: '<circle cx="12" cy="8.2" r="4.2"/><path d="M10.4 8.6h.01M13.6 8.6h.01"/><path d="M10.8 10.4c.7.5 1.7.5 2.4 0"/><path d="M6.5 20c.6-3.6 2.9-5.6 5.5-5.6s4.9 2 5.5 5.6"/><path d="M12 4c.6-.9 1.6-1.2 2.4-.8"/>',
  pill: '<rect x="3.2" y="8.6" width="17.6" height="6.8" rx="3.4" transform="rotate(-40 12 12)"/><path d="m9.6 9.6 4.8 4.8"/>',
  bowl: '<path d="M3.5 11h17a8.5 8.5 0 0 1-17 0Z"/><path d="M9 19.4V21h6v-1.6"/><path d="M12 7.5c0-2 1.3-3.4 3.3-3.6M9.2 8.2C8.3 6.8 8.6 5.3 9.6 4.5"/>',
  heart: '<path d="M12 20s-7.5-4.4-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.6-7.5 10-7.5 10Z"/>',
  grid: '<rect x="4" y="4" width="6.5" height="6.5" rx="2"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="2"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="2"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="3.25"/>',
  bell: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15Z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  left: '<path d="m14.5 5-7 7 7 7"/>',
  right: '<path d="m9.5 5 7 7-7 7"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  edit: '<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16Z"/><path d="m13.5 6.5 4 4"/>',
  trash: '<path d="M4.5 7h15M9.5 7V4.8h5V7M6.5 7l.9 12.2a1 1 0 0 0 1 .8h7.2a1 1 0 0 0 1-.8L17.5 7"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  drop: '<path d="M12 3.5s-6 6.5-6 10.8a6 6 0 0 0 12 0C18 10 12 3.5 12 3.5Z"/><path d="M9.2 14.6a2.9 2.9 0 0 0 2.4 2.6"/>',
  gear: '<path d="M18.83 10.47 L21.10 10.63 L21.10 13.37 L18.83 13.53 L17.91 15.75 L19.40 17.46 L17.46 19.40 L15.75 17.91 L13.53 18.83 L13.37 21.10 L10.63 21.10 L10.47 18.83 L8.25 17.91 L6.54 19.40 L4.60 17.46 L6.09 15.75 L5.17 13.53 L2.90 13.37 L2.90 10.63 L5.17 10.47 L6.09 8.25 L4.60 6.54 L6.54 4.60 L8.25 6.09 L10.47 5.17 L10.63 2.90 L13.37 2.90 L13.53 5.17 L15.75 6.09 L17.46 4.60 L19.40 6.54 L17.91 8.25Z"/><circle cx="12" cy="12" r="3"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  scale: '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><path d="M8.5 9.5a5 5 0 0 1 7 0"/><path d="m12 12 1.6-2.6"/>',
  book: '<path d="M5 4.5h10.5a3 3 0 0 1 3 3V20H8a3 3 0 0 1-3-3Z"/><path d="M5 17a3 3 0 0 1 3-3h10.5"/><path d="M9 8.5h5.5"/>',
  bag: '<rect x="4" y="8" width="16" height="12" rx="3"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/><path d="M4 13h16"/>',
  foot: '<path d="M8.3 21c-2 0-3.3-1.7-3.3-4.2 0-3 1.2-5.6 3.4-5.6 1.8 0 2.6 1.6 2.6 3.6 0 3.4-.7 6.2-2.7 6.2Z"/><circle cx="6.2" cy="7.6" r="1.2"/><circle cx="8.8" cy="6.4" r="1"/><circle cx="16.8" cy="4.6" r="1"/><path d="M15.7 15c-2 0-2.7-2.8-2.7-6.2 0-2 .8-3.6 2.6-3.6 2.2 0 3.4 2.6 3.4 5.6 0 2.5-1.3 4.2-3.3 4.2Z"/>',
  wind: '<path d="M3 8.5h10.5a2.5 2.5 0 1 0-2.5-2.5"/><path d="M3 12.5h15a3 3 0 1 1-3 3"/><path d="M3 16.5h7"/>',
  sparkle: '<path d="M12 3.5c.6 4.2 2.3 6 6.5 6.5-4.2.6-5.9 2.3-6.5 6.5-.6-4.2-2.3-5.9-6.5-6.5 4.2-.5 5.9-2.3 6.5-6.5Z"/><path d="M18.5 15.5c.3 1.8 1 2.6 2.8 2.8-1.8.3-2.5 1-2.8 2.8-.3-1.8-1-2.5-2.8-2.8 1.8-.2 2.5-1 2.8-2.8Z"/>',
  star: '<path d="m12 3.5 2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8Z"/>',
  wave: '<path d="M2.5 9c2 0 2.5-2 4.75-2S9.5 9 11.75 9 14 7 16.25 7 18.5 9 21.5 9"/><path d="M2.5 14c2 0 2.5-2 4.75-2s2.25 2 4.5 2 2.25-2 4.5-2 2.25 2 5.25 2"/><path d="M2.5 19c2 0 2.5-2 4.75-2s2.25 2 4.5 2 2.25-2 4.5-2 2.25 2 5.25 2"/>',
  volume: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5Z"/><path d="M15.5 9a4 4 0 0 1 0 6"/><path d="M18 6.5a7.5 7.5 0 0 1 0 11"/>',
  mute: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5Z"/><path d="m16 9.5 5 5m0-5-5 5"/>',
  music: '<path d="M9 18V5.5l11-2V16"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
  speak: '<path d="M12 3.5a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0v-5a3 3 0 0 1 3-3Z"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0"/><path d="M12 17.5V21"/>',
  timer: '<circle cx="12" cy="13.5" r="7"/><path d="M12 10v3.5l2.2 2.2"/><path d="M9.5 3h5"/>',
  moon: '<path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/>',
  download: '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5"/><path d="M5 19.5h14"/>',
  upload: '<path d="M12 15V4M7.5 8.5 12 4l4.5 4.5"/><path d="M5 19.5h14"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.8h.01"/>',
  play: '<path d="M8 5.5v13l10.5-6.5Z"/>',
  stop: '<rect x="6.5" y="6.5" width="11" height="11" rx="2.5"/>',
  alarm: '<circle cx="12" cy="13" r="7"/><path d="M12 9.5V13l2.2 1.6M4 5.5 6.5 3.5M20 5.5 17.5 3.5"/>',
  user: '<circle cx="12" cy="8.5" r="4"/><path d="M4.5 20c1-4 4-6 7.5-6s6.5 2 7.5 6"/>',
  stethoscope: '<path d="M6 3.5v5a4.5 4.5 0 0 0 9 0v-5"/><path d="M10.5 13v1.5a5 5 0 0 0 10 0V13"/><circle cx="20.5" cy="11" r="1.8"/>',
  smile: '<circle cx="12" cy="12" r="8.5"/><path d="M8.5 14c1.8 2 5.2 2 7 0M9 9.8h.01M15 9.8h.01"/>',
  flame: '<path d="M12 21c3.6 0 6-2.4 6-5.8 0-3.7-3-5.6-3.6-9.7-2.2 1.4-3.4 3.4-3.4 5.6-1-.6-1.6-1.6-1.8-2.9C7.4 10 6 12.4 6 15.2 6 18.6 8.4 21 12 21Z"/>',
  chart: '<path d="M4 19.5h16"/><path d="M5.5 15.5 10 11l3 3 5.5-6"/>',
  shield: '<path d="M12 3.5 5 6v5.5c0 4.3 3 7.7 7 9 4-1.3 7-4.7 7-9V6Z"/><path d="m9 12 2.2 2.2L15.5 10"/>',
  vibrate: '<rect x="8" y="4" width="8" height="16" rx="2"/><path d="M4.5 9v6M19.5 9v6M2 10.5v3M22 10.5v3"/>',
  test: '<path d="M9 3.5h6M10 3.5v6.2L5.2 18a1.7 1.7 0 0 0 1.5 2.5h10.6a1.7 1.7 0 0 0 1.5-2.5L14 9.7V3.5"/><path d="M7.5 14.5h9"/>',
  more: '<circle cx="5.5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="18.5" cy="12" r="1.3"/>',
};

export function icon(name, cls = '', size = 24) {
  const body = P[name] || P.info;
  return `<svg class="ic ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

// Pill / medicine shape icons (filled, colored)
export function pillIcon(shape = 'pill', color = '#E85D8E', size = 40) {
  const c = color;
  const shapes = {
    pill: `<g transform="rotate(-35 20 20)"><rect x="6" y="13" width="28" height="14" rx="7" fill="${c}"/><path d="M20 13h7a7 7 0 0 1 0 14h-7Z" fill="#fff" opacity=".55"/><rect x="9" y="15.5" width="8" height="3" rx="1.5" fill="#fff" opacity=".5"/></g>`,
    tablet: `<circle cx="20" cy="20" r="13" fill="${c}"/><path d="M11 20h18" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".7"/><ellipse cx="15" cy="13.5" rx="4" ry="2" fill="#fff" opacity=".4"/>`,
    drop: `<path d="M20 6s-10 10.5-10 17a10 10 0 0 0 20 0C30 16.5 20 6 20 6Z" fill="${c}"/><ellipse cx="16" cy="22" rx="2.2" ry="4" fill="#fff" opacity=".45"/>`,
    syrup: `<rect x="14" y="5" width="12" height="5" rx="1.5" fill="${c}" opacity=".7"/><path d="M13 12h14l1.5 4v16a3 3 0 0 1-3 3h-11a3 3 0 0 1-3-3V16Z" fill="${c}"/><rect x="14" y="19" width="12" height="8" rx="2" fill="#fff" opacity=".7"/><path d="M17 23h6" stroke="${c}" stroke-width="1.6" stroke-linecap="round"/>`,
    capsule: `<g transform="rotate(35 20 20)"><rect x="13" y="5" width="14" height="30" rx="7" fill="${c}"/><path d="M13 20h14v8a7 7 0 0 1-14 0Z" fill="#fff" opacity=".6"/><rect x="16" y="9" width="3" height="7" rx="1.5" fill="#fff" opacity=".45"/></g>`,
    injection: `<g transform="rotate(45 20 20)"><rect x="15" y="9" width="10" height="18" rx="2" fill="${c}"/><rect x="17" y="12" width="6" height="9" rx="1" fill="#fff" opacity=".6"/><rect x="13" y="7" width="14" height="3" rx="1.5" fill="${c}" opacity=".8"/><rect x="19" y="2" width="2" height="6" fill="${c}" opacity=".8"/><path d="M20 27v9" stroke="${c}" stroke-width="1.6" stroke-linecap="round"/></g>`,
  };
  return `<svg width="${size}" height="${size}" viewBox="0 0 40 40" aria-hidden="true">${shapes[shape] || shapes.pill}</svg>`;
}

export const PILL_SHAPES = ['pill', 'tablet', 'capsule', 'drop', 'syrup', 'injection'];
export const PILL_COLORS = ['#E85D8E', '#A77BDB', '#F2994A', '#4FB59A', '#5B9BE6', '#E5B93C', '#E8697D', '#7C8DA6'];
