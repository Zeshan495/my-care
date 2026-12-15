// fruit.js — cute hand-drawn produce icons for baby size comparisons (viewBox 64×64).

const hl = (cx, cy, rx, ry, rot = -30, o = 0.45) =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" transform="rotate(${rot} ${cx} ${cy})" fill="#fff" opacity="${o}"/>`;
const leaf = (x, y, rot = -30, c = '#5DBB63', s = 1) =>
  `<path d="M0 0c4-7 13-8 16-6-2 6-9 10-16 6Z" fill="${c}" transform="translate(${x} ${y}) rotate(${rot}) scale(${s})"/>`;
const face = (cx, cy, s = 1, col = '#5a3440') => `
  <g transform="translate(${cx} ${cy}) scale(${s})" opacity=".85">
    <path d="M-6 0q1.6 1.6 3.2 0M2.8 0q1.6 1.6 3.2 0" stroke="${col}" stroke-width="1.5" fill="none" stroke-linecap="round"/>
    <path d="M-1.6 3.6q1.6 1.4 3.2 0" stroke="${col}" stroke-width="1.4" fill="none" stroke-linecap="round"/>
    <ellipse cx="-7.6" cy="3.2" rx="2.2" ry="1.3" fill="#ff8fab" opacity=".6"/><ellipse cx="7.6" cy="3.2" rx="2.2" ry="1.3" fill="#ff8fab" opacity=".6"/>
  </g>`;

const ART = {
  poppy: () => `<circle cx="32" cy="32" r="18" fill="#F6E7EE"/><circle cx="32" cy="32" r="18" fill="none" stroke="#E7BFD0" stroke-dasharray="3 4"/><circle cx="32" cy="32" r="4.5" fill="#4B4F6B"/><circle cx="30.6" cy="30.6" r="1.4" fill="#fff" opacity=".6"/>`,
  sesame: () => `<circle cx="32" cy="32" r="18" fill="#F8EFE0"/><path d="M32 22c5 3 6.5 9 5 14-1 3.6-3 5-5 5s-4-1.4-5-5c-1.5-5 0-11 5-14Z" fill="#EBD3A1"/><path d="M32 25c2 3 2.6 8 1.6 12" stroke="#fff" stroke-width="1.4" opacity=".6" fill="none" stroke-linecap="round"/>`,
  lentil: () => `<ellipse cx="32" cy="34" rx="16" ry="10" fill="#E79A55"/><ellipse cx="32" cy="32" rx="14" ry="7.5" fill="#F0B072"/>${hl(26, 30, 5, 2, -10)}`,
  blueberry: () => `<circle cx="32" cy="34" r="17" fill="#5868C6"/><path d="m32 19 2 3.6 4-.6-2.6 3 1.6 3.6-5-1.6-5 1.6 1.6-3.6-2.6-3 4 .6Z" fill="#3B4790"/>${hl(25, 30, 5, 3)}${face(32, 38, .9, '#fff')}`,
  raspberry: () => {
    let s = ''; const pts = [[26, 26], [32, 24], [38, 26], [23, 32], [29, 31], [35, 31], [41, 32], [25, 38], [31, 37], [37, 37], [28, 43], [34, 43], [31, 48]];
    pts.forEach(([x, y]) => { s += `<circle cx="${x}" cy="${y}" r="5" fill="#E3445F"/><circle cx="${x - 1.3}" cy="${y - 1.3}" r="1.4" fill="#fff" opacity=".45"/>`; });
    return s + leaf(31, 21, -150, '#5DBB63', .8) + leaf(33, 21, -30, '#5DBB63', .8);
  },
  cherry: () => `<path d="M32 30c0-8 4-15 12-18" stroke="#6F8F3A" stroke-width="2.4" fill="none" stroke-linecap="round"/>${leaf(42, 13, 20, '#6CC36E', .9)}<circle cx="30" cy="40" r="13" fill="#D7263D"/>${hl(24, 35, 4, 2.5)}${face(30, 42, .8, '#fff')}`,
  strawberry: () => `<path d="M32 54c-11-6-18-15-18-24 0-6 5-9 10-9 3 0 6 1 8 3 2-2 5-3 8-3 5 0 10 3 10 9 0 9-7 18-18 24Z" fill="#EE4B5E"/>${[[24, 30], [32, 28], [40, 30], [27, 38], [37, 38], [32, 45]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="1" ry="1.6" fill="#FFE08A"/>`).join('')}<path d="M22 21c4 1 7 0 10-4 3 4 6 5 10 4-2 3-6 5-10 4-4 1-8-1-10-4Z" fill="#4FAE5A"/>${hl(22, 31, 3, 2)}`,
  lime: () => `<ellipse cx="32" cy="34" rx="17" ry="15" fill="#8CC63F"/><ellipse cx="32" cy="34" rx="17" ry="15" fill="none" stroke="#6FA82C" stroke-width="1.5"/>${hl(25, 29, 6, 3)}${leaf(34, 20, -50, '#4FAE5A', .8)}${face(32, 37, .9)}`,
  plum: () => `<circle cx="32" cy="35" r="17" fill="#8E4FA3"/><path d="M32 19c-3 6-3 26 0 33" stroke="#6E3784" stroke-width="1.6" fill="none"/>${hl(24, 29, 5, 3)}<path d="M32 19c1-3 3-5 5-6" stroke="#6F8F3A" stroke-width="2.2" stroke-linecap="round"/>${face(32, 39, .85, '#fff')}`,
  lemon: () => `<path d="M12 34c2-9 10-15 20-15s18 6 20 15c-2 9-10 14-20 14s-18-5-20-14Z" fill="#F9D84A"/><path d="M12 34c-2-1-3-2-3-3M52 34c2 1 3 2 3 3" stroke="#F2C230" stroke-width="3" stroke-linecap="round"/>${hl(24, 28, 6, 2.5, -15)}${leaf(30, 19, -60, '#5DBB63', .8)}${face(32, 36, .95)}`,
  apple: () => `<path d="M32 22c-4-3-8-4-12-3-7 2-9 9-8 15 1 9 7 17 13 17 3 0 4-1 7-1s4 1 7 1c6 0 12-8 13-17 1-6-1-13-8-15-4-1-8 0-12 3Z" fill="#F0525E"/><path d="M32 22c0-4 1-7 3-9" stroke="#7A5230" stroke-width="2.4" stroke-linecap="round"/>${leaf(34, 15, -20, '#5DBB63', .9)}${hl(20, 30, 5, 3)}${face(32, 37)}`,
  avocado: () => `<path d="M32 10c7 0 10 8 12 15 4 4 7 9 7 15 0 9-8 15-19 15s-19-6-19-15c0-6 3-11 7-15 2-7 5-15 12-15Z" fill="#4E8A3E"/><path d="M32 14c5 0 8 7 9 13 3 3 6 7 6 12 0 7-6 12-15 12s-15-5-15-12c0-5 3-9 6-12 1-6 4-13 9-13Z" fill="#D7EC8E"/><circle cx="32" cy="38" r="8.5" fill="#9A6236"/>${hl(29, 35, 2.6, 1.6)}`,
  pear: () => `<path d="M32 14c5 0 7 5 7 10 0 3 2 5 5 8 4 4 5 8 5 12 0 7-7 11-17 11s-17-4-17-11c0-4 1-8 5-12 3-3 5-5 5-8 0-5 2-10 7-10Z" fill="#C9D84F"/><path d="M32 14c0-3 1-5 3-7" stroke="#7A5230" stroke-width="2.2" stroke-linecap="round"/>${leaf(34, 9, -15, '#5DBB63', .7)}${hl(25, 36, 4, 2.4)}${face(32, 41)}`,
  pepper: () => `<path d="M20 26c-5 2-7 9-6 16 1 6 5 10 10 10 3 0 5-2 8-2s5 2 8 2c5 0 9-4 10-10 1-7-1-14-6-16-4-2-8-1-12 0-4-1-8-2-12 0Z" fill="#E8483C"/><path d="M32 26c0 8 0 18 0 24" stroke="#C7362C" stroke-width="1.5" fill="none" opacity=".6"/><path d="M28 26c0-4 2-7 4-8h2c1 3 1 6 0 8Z" fill="#4FAE5A"/>${hl(22, 34, 3, 4, 10)}`,
  mango: () => `<path d="M16 38c-2-12 8-22 20-22 9 0 14 6 13 14-1 10-9 20-20 20-7 0-12-5-13-12Z" fill="#FFB43C"/><path d="M38 18c6 1 10 6 10 12" stroke="#F06C4B" stroke-width="7" opacity=".45" stroke-linecap="round" fill="none"/>${leaf(36, 16, -40, '#4FAE5A', .9)}${hl(23, 32, 5, 3)}${face(31, 36)}`,
  banana: () => `<path d="M12 22c2 14 12 26 28 26 6 0 10-2 12-5-12 2-24-6-30-22-1-3-3-4-6-4-3 0-4 2-4 5Z" fill="#FFD84D"/><path d="M14 22c4 12 13 20 27 22" stroke="#F2B92E" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M12 22c-1-3 0-5 2-6" stroke="#7A5230" stroke-width="3" stroke-linecap="round"/><circle cx="51" cy="43" r="1.6" fill="#7A5230"/>`,
  carrot: () => `<path d="M24 22c5-3 11-3 16 0 2 2 2 5 1 8L33 54c-1 2-3 2-3 0L23 30c-1-3-1-6 1-8Z" fill="#FF8A3C"/><path d="M27 30h5M29 38h4M30 45h3" stroke="#E86E22" stroke-width="1.6" stroke-linecap="round"/><path d="M32 21c-2-6-6-9-10-10M32 21c0-6 1-10 4-13M33 21c3-5 8-7 12-6" stroke="#4FAE5A" stroke-width="3" stroke-linecap="round" fill="none"/>`,
  papaya: () => `<path d="M32 10c10 0 16 10 16 23s-7 22-16 22-16-9-16-22 6-23 16-23Z" fill="#8DBE4A"/><path d="M32 14c8 0 12 9 12 19s-5 18-12 18-12-8-12-18 4-19 12-19Z" fill="#FF9A4D"/><ellipse cx="32" cy="34" rx="5" ry="10" fill="#FFB877"/>${[28, 33, 38].map(y => `<circle cx="30.5" cy="${y}" r="1.4" fill="#3A2A33"/><circle cx="33.5" cy="${y + 1.5}" r="1.4" fill="#3A2A33"/>`).join('')}`,
  grapefruit: () => `<circle cx="32" cy="33" r="19" fill="#F7A55B"/><circle cx="32" cy="33" r="16" fill="#FFE3D3"/><circle cx="32" cy="33" r="14" fill="#F46B7A"/>${[0, 45, 90, 135].map(r => `<path d="M32 19v28" stroke="#FFE3D3" stroke-width="1.4" transform="rotate(${r} 32 33)"/>`).join('')}<circle cx="32" cy="33" r="2.4" fill="#FFE3D3"/>`,
  corn: () => { let k = ''; for (let r = 0; r < 6; r++) for (let c = 0; c < 3; c++) k += `<ellipse cx="${27.5 + c * 4.5}" cy="${18 + r * 5.6}" rx="2" ry="2.4" fill="#FFE27A"/>`;
    return `<path d="M32 12c6 0 9 8 9 20s-3 20-9 20-9-8-9-20 3-20 9-20Z" fill="#F7C93B"/>${k}<path d="M22 30c-3 10 0 20 10 24-7-6-8-14-7-24Z" fill="#6CC36E"/><path d="M42 30c3 10 0 20-10 24 7-6 8-14 7-24Z" fill="#4FAE5A"/>`; },
  cauliflower: () => `<path d="M14 40c4 10 12 14 18 14s14-4 18-14c-6 3-12 4-18 4s-12-1-18-4Z" fill="#6CC36E"/>${[[22, 30, 8], [32, 26, 9], [42, 30, 8], [27, 37, 8], [37, 37, 8]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#FBF6EA" stroke="#E9DFC7" stroke-width="1.2"/>`).join('')}${face(32, 34, .9)}`,
  lettuce: () => `<circle cx="32" cy="35" r="19" fill="#8FD16A"/><path d="M15 32c4-6 8-3 11-8 4 4 8-2 12 2 4-3 8 2 11 4" stroke="#6DB548" stroke-width="2.4" fill="none" stroke-linecap="round"/><circle cx="32" cy="38" r="12" fill="#B6E58D"/><path d="M32 26v24M32 34l-6-5M32 40l6-5" stroke="#86C95E" stroke-width="1.6" fill="none" stroke-linecap="round"/>`,
  eggplant: () => `<path d="M38 18c8 2 12 10 10 18-2 10-10 18-20 18-7 0-12-5-11-11 1-5 5-8 8-11 4-4 4-10 8-13 1-1 3-1 5-1Z" fill="#7B3F9E"/><path d="M36 14c4 0 7 2 9 6-4 1-7 0-10-2Z" fill="#4FAE5A"/><path d="M40 12c1-2 3-3 5-3" stroke="#4FAE5A" stroke-width="2.4" stroke-linecap="round"/>${hl(26, 42, 4, 2.4, -40)}${face(32, 38, .85, '#fff')}`,
  squash: () => `<path d="M30 10c5 0 8 4 8 9 0 4-1 7 2 11 4 5 6 9 6 13 0 7-6 11-14 11s-14-4-14-11c0-4 2-8 6-13 3-4 2-7 2-11 0-5 2-9 4-9Z" fill="#F2B866"/><circle cx="31" cy="44" r="6" fill="#E89A3C" opacity=".5"/><path d="M30 10c0-2 1-4 3-5" stroke="#7A5230" stroke-width="2.4" stroke-linecap="round"/>${face(31, 34, .85)}`,
  cabbage: () => `<circle cx="32" cy="34" r="19" fill="#9BD07A"/><path d="M32 15c-8 6-10 26 0 38M32 15c8 6 10 26 0 38M14 34c6-2 12 0 18 0s12-2 18 0" stroke="#7DB85C" stroke-width="1.8" fill="none"/>${hl(23, 27, 5, 3)}`,
  coconut: () => `<circle cx="32" cy="34" r="18" fill="#8B5A3C"/><path d="M18 28c4 1 6 4 6 8M46 28c-4 1-6 4-6 8" stroke="#6E432A" stroke-width="1.4" fill="none"/><circle cx="28" cy="25" r="2.2" fill="#4E2F1E"/><circle cx="36" cy="25" r="2.2" fill="#4E2F1E"/><circle cx="32" cy="30" r="2.2" fill="#4E2F1E"/>${hl(24, 38, 4, 2.4, -50, .25)}`,
  pineapple: () => { let x = ''; for (let i = -3; i <= 3; i++) x += `<path d="M${22 + i * 6} 26l16 26M${42 + i * 6} 26l-16 26" stroke="#D9921E" stroke-width="1.3" opacity=".7"/>`;
    return `<path d="M32 22c-3-5-8-8-12-8 3 3 5 6 6 9M32 22c0-6 1-11 4-14 1 5 0 10-2 14M33 22c3-4 8-6 12-5-3 2-6 4-8 7" stroke="#4FAE5A" stroke-width="3.4" fill="none" stroke-linecap="round"/><defs><clipPath id="pnc"><ellipse cx="32" cy="39" rx="13" ry="16"/></clipPath></defs><ellipse cx="32" cy="39" rx="13" ry="16" fill="#F8C33B"/><g clip-path="url(#pnc)">${x}</g>${face(32, 39, .85)}`; },
  cantaloupe: () => `<circle cx="32" cy="34" r="18" fill="#E7C27E"/><path d="M18 26c6 4 10 0 14 4s8 0 14 4M16 36c6 2 10-2 16 2s10 0 16 2M22 46c4-2 8 0 10-2s6 0 10 0" stroke="#C99E55" stroke-width="1.3" fill="none"/>${hl(24, 26, 5, 3, -30, .3)}${face(32, 36, .9)}`,
  honeydew: () => `<ellipse cx="32" cy="34" rx="19" ry="17" fill="#CDE8A0"/><ellipse cx="32" cy="34" rx="19" ry="17" fill="none" stroke="#B2D47E" stroke-width="1.6"/>${hl(23, 27, 6, 3.5)}${face(32, 37)}`,
  watermelon: () => `<ellipse cx="32" cy="34" rx="21" ry="17" fill="#4FA65A"/>${[-12, -4, 4, 12].map(o => `<path d="M${32 + o} 17c${o / 2} 6 ${o / 2} 28 0 34" stroke="#2F7A3C" stroke-width="3" fill="none" stroke-linecap="round"/>`).join('')}${hl(22, 27, 6, 3, -30, .3)}${face(32, 37, 1, '#fff')}`,
  pumpkin: () => `<ellipse cx="22" cy="36" rx="10" ry="15" fill="#F28C28"/><ellipse cx="42" cy="36" rx="10" ry="15" fill="#F28C28"/><ellipse cx="32" cy="36" rx="11" ry="16" fill="#FF9F3D"/><path d="M32 20c0-4 1-7 4-9" stroke="#6F8F3A" stroke-width="3" stroke-linecap="round"/>${leaf(36, 12, -10, '#5DBB63', .8)}${face(32, 38)}`,
  seed: () => `<circle cx="32" cy="32" r="18" fill="#F6E7EE"/><path d="M32 22c4 4 6 9 3 14-1 2-2 3-3 3s-2-1-3-3c-3-5-1-10 3-14Z" fill="#F4A3BC"/>`,
};

export function fruitSVG(key, size = 64) {
  const fn = ART[key] || ART.seed;
  return `<svg class="fruit" width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true">${fn().replace(/ fill="url\(#none\)"/g, ' fill="none"')}</svg>`;
}
