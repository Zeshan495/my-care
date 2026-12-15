// baby.js — animated SVG illustration of baby growing inside the womb, month 1–9.
// Pure SVG + CSS + SMIL (all supported by Android System WebView / Chromium).

let seq = 0;
const f = n => Math.round(n * 100) / 100;

// Per-month fetus parameters (months 3–9)
//          scale  rot  headR chub limbW limbLen hair thumb  cx   cy
const FETUS = {
  3: { s: 0.42, rot: -14, r: 46, chub: 0.80, w: 11, lf: 0.74, hair: 0, thumb: false, cx: 152, cy: 176 },
  4: { s: 0.55, rot: 6, r: 42, chub: 0.86, w: 12.5, lf: 0.84, hair: 0, thumb: false, cx: 154, cy: 172 },
  5: { s: 0.67, rot: 26, r: 39, chub: 0.92, w: 14, lf: 0.92, hair: 0, thumb: true, cx: 156, cy: 170 },
  6: { s: 0.79, rot: 58, r: 37, chub: 0.98, w: 15.5, lf: 1, hair: 1, thumb: false, cx: 160, cy: 168 },
  7: { s: 0.92, rot: 98, r: 36, chub: 1.05, w: 17, lf: 1, hair: 1, thumb: true, cx: 162, cy: 166 },
  8: { s: 1.04, rot: 138, r: 35, chub: 1.1, w: 18, lf: 1, hair: 2, thumb: false, cx: 162, cy: 166 },
  9: { s: 1.15, rot: 166, r: 34, chub: 1.17, w: 19, lf: 1, hair: 2, thumb: false, cx: 160, cy: 168 },
};

function mkTx(cx, cy, rotDeg, s) {
  const a = rotDeg * Math.PI / 180, c = Math.cos(a), sn = Math.sin(a);
  return (x, y) => [cx + s * (x * c - y * sn), cy + s * (x * sn + y * c)];
}

function rng(seed) { let x = seed * 9301 + 49297; return () => { x = (x * 9301 + 49297) % 233280; return x / 233280; }; }

function limb(pts, w, fill, stroke, extra = '') {
  const d = 'M' + pts.map(p => `${f(p[0])} ${f(p[1])}`).join(' L');
  return `<path d="${d}" stroke="${stroke}" stroke-width="${f(w + 3.2)}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<path d="${d}" stroke="${fill}" stroke-width="${f(w)}" fill="none" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
}

function fetus(p, id) {
  const { r, chub, w, lf } = p;
  const H = [10, -50];
  const skin = `url(#${id}-skin)`, back = `url(#${id}-skinb)`, line = '#D98A7E';
  const scaleFrom = (o, q) => [o[0] + (q[0] - o[0]) * lf, o[1] + (q[1] - o[1]) * lf];

  // legs
  const bh = [-14, 38], bk = scaleFrom(bh, [30, 28]), bf = scaleFrom(bh, [14, 62]);
  const fh = [-4, 42], fk = scaleFrom(fh, [40, 38]), fa = scaleFrom(fh, [22, 72]);
  const ft = [fa[0] + 9 * lf, fa[1] + 1];
  // arms
  const bs = [4, -12], be = scaleFrom(bs, [10, 16]), bhand = scaleFrom(bs, [30, 2]);
  const fs = [14, -8], fe = scaleFrom(fs, [24, 18]);
  const mouth = [H[0] + r * 0.8, H[1] + r * 0.46];
  const fhand = p.thumb ? [mouth[0] - 2, mouth[1] + 3] : scaleFrom(fs, [40, -4]);

  const legW = w * 1.18, armW = w * 0.88;
  const torsoRx = 28 * chub, torsoRy = 38 * (0.88 + 0.12 * chub);

  let s = '';
  // back leg + back arm (behind body)
  s += `<g>${limb([bh, bk, bf], legW, back, line)}<circle cx="${f(bf[0] + 3)}" cy="${f(bf[1] + 1)}" r="${f(legW * 0.55)}" fill="${back}" stroke="${line}" stroke-width="2.4"/></g>`;
  s += `<g>${limb([bs, be, bhand], armW, back, line)}<circle cx="${f(bhand[0])}" cy="${f(bhand[1])}" r="${f(armW * 0.62)}" fill="${back}" stroke="${line}" stroke-width="2.2"/></g>`;
  // torso
  s += `<ellipse cx="-4" cy="14" rx="${f(torsoRx)}" ry="${f(torsoRy)}" transform="rotate(-14 -4 14)" fill="${skin}" stroke="${line}" stroke-width="3"/>`;
  s += `<ellipse cx="-14" cy="6" rx="${f(torsoRx * 0.35)}" ry="${f(torsoRy * 0.5)}" transform="rotate(-14 -14 6)" fill="#fff" opacity=".22"/>`;
  // head
  s += `<g class="bb-head"><animateTransform attributeName="transform" type="rotate" values="0 4 -10;-4 4 -10;0 4 -10;0 4 -10" keyTimes="0;0.35;0.7;1" dur="11s" repeatCount="indefinite"/>`;
  s += `<circle cx="${H[0]}" cy="${H[1]}" r="${r}" fill="${skin}" stroke="${line}" stroke-width="3"/>`;
  s += `<ellipse cx="${f(H[0] - r * 0.35)}" cy="${f(H[1] - r * 0.42)}" rx="${f(r * 0.32)}" ry="${f(r * 0.2)}" transform="rotate(-30 ${f(H[0] - r * 0.35)} ${f(H[1] - r * 0.42)})" fill="#fff" opacity=".35"/>`;
  // ear
  const ex = H[0] - r * 0.14, ey = H[1] + r * 0.12;
  s += `<ellipse cx="${f(ex)}" cy="${f(ey)}" rx="${f(r * 0.14)}" ry="${f(r * 0.2)}" fill="${back}" stroke="${line}" stroke-width="2.2"/>`;
  s += `<path d="M${f(ex + r * 0.03)} ${f(ey - r * 0.1)}q${f(-r * 0.09)} ${f(r * 0.1)} 0 ${f(r * 0.2)}" stroke="${line}" stroke-width="1.8" fill="none" stroke-linecap="round"/>`;
  // nose bump
  const nx = H[0] + r * 0.96, ny = H[1] + r * 0.2;
  s += `<circle cx="${f(nx)}" cy="${f(ny)}" r="${f(r * 0.12)}" fill="${skin}"/>`;
  s += `<path d="M${f(nx - r * 0.02)} ${f(ny - r * 0.12)}a${f(r * 0.12)} ${f(r * 0.12)} 0 0 1 0 ${f(r * 0.24)}" stroke="${line}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
  // closed eye (with lashes later months)
  const eyx = H[0] + r * 0.5, eyy = H[1] - r * 0.02, es = r * 0.17;
  if (p.month <= 3) {
    s += `<ellipse cx="${f(eyx)}" cy="${f(eyy)}" rx="${f(es * 0.8)}" ry="${f(es * 0.65)}" fill="#8b5466" opacity=".55"/>`;
  } else {
    s += `<path d="M${f(eyx - es)} ${f(eyy)}q${f(es)} ${f(es * 0.9)} ${f(es * 2)} 0" stroke="#7a4652" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
    s += `<path d="M${f(eyx - es * 0.9)} ${f(eyy - es * 1.25)}q${f(es)} ${f(-es * 0.6)} ${f(es * 1.9)} ${f(es * 0.1)}" stroke="#d29486" stroke-width="2" fill="none" stroke-linecap="round" opacity=".8"/>`;
  }
  // cheek + mouth
  s += `<ellipse cx="${f(H[0] + r * 0.52)}" cy="${f(H[1] + r * 0.38)}" rx="${f(r * 0.17)}" ry="${f(r * 0.1)}" fill="#ff8fa8" opacity=".45"/>`;
  if (!p.thumb) s += `<path d="M${f(mouth[0] - r * 0.1)} ${f(mouth[1])}q${f(r * 0.08)} ${f(r * 0.08)} ${f(r * 0.16)} 0" stroke="#b5636f" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
  // hair
  if (p.hair) {
    const hx = H[0] - r * 0.3, hy = H[1] - r * 0.92;
    s += `<path d="M${f(hx)} ${f(hy)}q${f(r * 0.15)} ${f(-r * 0.25)} ${f(r * 0.35)} ${f(-r * 0.05)}M${f(hx + r * 0.25)} ${f(hy - r * 0.04)}q${f(r * 0.18)} ${f(-r * 0.22)} ${f(r * 0.36)} ${f(r * 0.04)}" stroke="#c4877a" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
    if (p.hair > 1) s += `<path d="M${f(hx - r * 0.3)} ${f(hy + r * 0.18)}q${f(r * 0.1)} ${f(-r * 0.28)} ${f(r * 0.32)} ${f(-r * 0.16)}M${f(hx + r * 0.6)} ${f(hy + r * 0.04)}q${f(r * 0.16)} ${f(-r * 0.12)} ${f(r * 0.26)} ${f(r * 0.1)}" stroke="#c4877a" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
  }
  s += `</g>`;
  // front leg (kicks!)
  s += `<g class="bb-kick"><animateTransform attributeName="transform" type="rotate" values="0 ${fh[0]} ${fh[1]};0 ${fh[0]} ${fh[1]};-22 ${fh[0]} ${fh[1]};8 ${fh[0]} ${fh[1]};-10 ${fh[0]} ${fh[1]};0 ${fh[0]} ${fh[1]};0 ${fh[0]} ${fh[1]}" keyTimes="0;0.62;0.68;0.74;0.8;0.88;1" dur="7s" repeatCount="indefinite"/>`;
  s += limb([fh, fk, fa, ft], legW, skin, line);
  s += `<ellipse cx="${f(fk[0] - 2)}" cy="${f(fk[1] - legW * 0.25)}" rx="${f(legW * 0.25)}" ry="${f(legW * 0.15)}" fill="#fff" opacity=".35"/>`;
  s += `</g>`;
  // front arm (stretch)
  s += `<g class="bb-arm"><animateTransform attributeName="transform" type="rotate" values="0 ${fs[0]} ${fs[1]};0 ${fs[0]} ${fs[1]};${p.thumb ? -6 : -16} ${fs[0]} ${fs[1]};0 ${fs[0]} ${fs[1]};0 ${fs[0]} ${fs[1]}" keyTimes="0;0.3;0.38;0.5;1" dur="9s" repeatCount="indefinite"/>`;
  s += limb([fs, fe, fhand], armW, skin, line);
  s += `<circle cx="${f(fhand[0])}" cy="${f(fhand[1])}" r="${f(armW * 0.66)}" fill="${skin}" stroke="${line}" stroke-width="2.2"/>`;
  if (p.month >= 4) s += `<path d="M${f(fhand[0] - armW * 0.2)} ${f(fhand[1] - armW * 0.66)}v${f(armW * 0.35)}M${f(fhand[0] + armW * 0.2)} ${f(fhand[1] - armW * 0.6)}v${f(armW * 0.3)}" stroke="${line}" stroke-width="1.4" stroke-linecap="round" opacity=".6"/>`;
  s += `</g>`;
  return s;
}

function embryo(id) {
  const fill = `url(#${id}-emb)`, line = '#E58BA2';
  return `
    <path d="M-30 14 C -22 14 -18 12 -12 10" stroke="#F3C7A0" stroke-width="2" fill="none"/>
    <circle cx="-34" cy="15" r="8" fill="#FFE6A6" stroke="#F1C77C" stroke-width="1.6"/>
    <circle cx="-36" cy="12.5" r="2.4" fill="#fff" opacity=".6"/>
    <g><animateTransform attributeName="transform" type="rotate" values="0 0 6;-4 0 6;2 0 6;0 0 6" dur="6s" repeatCount="indefinite"/>
      <path d="M-4 30 C 6 42 16 40 16 30" stroke="${line}" stroke-width="9.5" fill="none" stroke-linecap="round"/>
      <path d="M-4 30 C 6 42 16 40 16 30" stroke="${fill}" stroke-width="6.5" fill="none" stroke-linecap="round"/>
      <ellipse cx="0" cy="10" rx="17" ry="22" transform="rotate(14 0 10)" fill="${fill}" stroke="${line}" stroke-width="2.4"/>
      <ellipse cx="16" cy="8" rx="7.5" ry="4.6" transform="rotate(40 16 8)" fill="${fill}" stroke="${line}" stroke-width="2"/>
      <ellipse cx="12" cy="27" rx="8" ry="5" transform="rotate(-24 12 27)" fill="${fill}" stroke="${line}" stroke-width="2"/>
      <circle cx="6" cy="-22" r="21" fill="${fill}" stroke="${line}" stroke-width="2.4"/>
      <ellipse cx="-2" cy="-31" rx="7" ry="4.5" transform="rotate(-30 -2 -31)" fill="#fff" opacity=".45"/>
      <circle cx="15" cy="-23" r="4" fill="#7a4060" opacity=".7"/>
      <circle cx="16" cy="-24.4" r="1.2" fill="#fff" opacity=".8"/>
      <ellipse cx="-4" cy="-8" rx="4" ry="3" fill="#E78AA3" opacity=".5"/>
      <circle class="bb-heartglow" cx="8" cy="2" r="6" fill="#FF6B8E" opacity=".55"/>
    </g>`;
}

function blastocyst(id, R = 34) {
  let s = `<circle r="${R}" fill="url(#${id}-blast)" stroke="#EFA3BA" stroke-width="2"/>`;
  const n = 14;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    s += `<circle cx="${f(Math.cos(a) * (R - 5))}" cy="${f(Math.sin(a) * (R - 5))}" r="${f(R * 0.2)}" fill="#FFD2DE" stroke="#EB9BB3" stroke-width="1.3"/>`;
  }
  // inner cell mass (becomes baby)
  [[-10, -12, 9], [0, -16, 8.5], [-16, -2, 8], [-6, -3, 8.5], [6, -7, 7.5]].forEach(([x, y, r]) => {
    s += `<circle cx="${f(x * R / 34)}" cy="${f(y * R / 34)}" r="${f(r * R / 34)}" fill="#F9A9C0" stroke="#E48AA5" stroke-width="1.3"/><circle cx="${f((x - 2) * R / 34)}" cy="${f((y - 2) * R / 34)}" r="${f(2.2 * R / 34)}" fill="#fff" opacity=".55"/>`;
  });
  return s;
}

/**
 * Build the womb illustration for a month (1–9).
 * opts.compact = smaller decorative version (home screen)
 */
export function wombSVG(month, opts = {}) {
  month = Math.min(9, Math.max(1, month | 0));
  const id = `wb${++seq}`;
  const rand = rng(month * 7 + 3);
  const C = [160, 164];
  const placenta = [226, 70];

  let baby = '', chest = null, belly = null, inset = '';
  if (month === 1) {
    const tx = mkTx(170, 180, 0, 0.32);
    baby = `<g transform="translate(170 180) scale(0.32)">${blastocyst(id)}<animateTransform attributeName="transform" type="rotate" additive="sum" values="0;360" dur="40s" repeatCount="indefinite"/></g>`;
    belly = tx(0, 0);
    inset = { at: [236, 236], r: 50, target: [170, 180], content: `<g transform="translate(236 236)"><g>${blastocyst(id, 38)}<animateTransform attributeName="transform" type="rotate" values="0;360" dur="30s" repeatCount="indefinite"/></g></g>` };
  } else if (month === 2) {
    const tx = mkTx(156, 182, -8, 0.5);
    baby = `<g transform="translate(156 182) rotate(-8) scale(0.5)">${embryo(id)}</g>`;
    chest = tx(8, 2); belly = tx(6, 18);
    inset = { at: [240, 240], r: 54, target: [158, 182], content: `<g transform="translate(236 242) rotate(-8) scale(1.12)">${embryo(id)}</g>` };
  } else {
    const p = { ...FETUS[month], month };
    const tx = mkTx(p.cx, p.cy, p.rot, p.s);
    baby = `<g transform="translate(${p.cx} ${p.cy}) rotate(${p.rot}) scale(${p.s})"><g><animateTransform attributeName="transform" type="rotate" values="-2 0 0;2.5 0 0;-2 0 0" dur="8s" repeatCount="indefinite"/>${fetus(p, id)}</g></g>`;
    chest = tx(6, 0); belly = tx(14, 26);
  }

  // umbilical cord from placenta to belly
  let cord = '';
  if (belly) {
    const [bx, by] = belly;
    const c1 = [placenta[0] - 10, placenta[1] + 70], c2 = [bx + 60, by - 20];
    const d = `M${placenta[0] - 6} ${placenta[1] + 8} C ${f(c1[0])} ${f(c1[1])} ${f(c2[0])} ${f(c2[1])} ${f(bx)} ${f(by)}`;
    const cw = month <= 2 ? 3.2 : 4 + month * 0.55;
    cord = `<path d="${d}" stroke="#E07A98" stroke-width="${f(cw + 2.4)}" fill="none" stroke-linecap="round"/>
            <path d="${d}" stroke="#F6A9BE" stroke-width="${f(cw)}" fill="none" stroke-linecap="round"/>
            <path d="${d}" stroke="#fff" stroke-width="${f(cw * 0.25)}" fill="none" stroke-dasharray="3 6" stroke-linecap="round" opacity=".7"/>`;
  }

  const plSize = month === 1 ? 0.45 : 0.55 + month * 0.06;
  const placentaSVG = `<g transform="translate(${placenta[0]} ${placenta[1]}) rotate(36) scale(${f(plSize)})">
      <ellipse rx="44" ry="17" fill="url(#${id}-pl)"/>
      <path d="M-30 -2q10-8 20 0t20 0 20 0" stroke="#F7A3BC" stroke-width="2.4" fill="none" opacity=".7" stroke-linecap="round"/>
      <path d="M-22 6q8-6 16 0t16 0" stroke="#F7A3BC" stroke-width="2" fill="none" opacity=".5" stroke-linecap="round"/>
    </g>`;

  // bubbles
  let bubbles = '';
  const nb = opts.compact ? 6 : 10;
  for (let i = 0; i < nb; i++) {
    const x = 80 + rand() * 160, r = 2 + rand() * 4.5, dur = 6 + rand() * 6, delay = -rand() * 10;
    bubbles += `<circle class="wb-bubble" fill="#fff" cx="${f(x)}" cy="270" r="${f(r)}" style="animation-duration:${f(dur)}s;animation-delay:${f(delay)}s"/>`;
  }
  // sparkles
  let sparkles = '';
  for (let i = 0; i < 5; i++) {
    const a = rand() * Math.PI * 2, rr = 60 + rand() * 50;
    const x = C[0] + Math.cos(a) * rr, y = C[1] + Math.sin(a) * rr, sc = 0.5 + rand() * 0.6;
    sparkles += `<path class="wb-spark" fill="#fff" d="M0 -6C.6 -1.4 1.4 -.6 6 0 1.4 .6.6 1.4 0 6-.6 1.4-1.4.6-6 0-1.4-.6-.6-1.4 0-6Z" transform="translate(${f(x)} ${f(y)}) scale(${f(sc)})" style="animation-delay:${f(-rand() * 4)}s"/>`;
  }

  let heart = '';
  if (chest) {
    const [hx, hy] = chest;
    heart = `<g transform="translate(${f(hx)} ${f(hy)}) scale(.8)" class="hb">
      <circle class="hb-ring" r="9" fill="none" stroke="#FF5C87" stroke-width="2"/>
      <circle class="hb-ring hb-ring2" r="9" fill="none" stroke="#FF5C87" stroke-width="1.6"/>
      <path class="hb-heart" d="M0 3.6C-5.2 0-6.4-3.4-4.6-5.2-3.2-6.6-1.2-6 0-4.4 1.2-6 3.2-6.6 4.6-5.2 6.4-3.4 5.2 0 0 3.6Z" fill="#FF4F7B" stroke="#fff" stroke-width="1"/>
    </g>`;
  }

  let insetSVG = '';
  if (inset && !opts.noInset) {
    const [ix, iy] = inset.at, [tx0, ty0] = inset.target;
    insetSVG = `<g class="wb-inset">
      <path d="M${tx0} ${ty0} L${ix - inset.r * 0.7} ${iy - inset.r * 0.7}" stroke="#fff" stroke-width="2" stroke-dasharray="3 4" opacity=".9"/>
      <circle cx="${tx0}" cy="${ty0}" r="${month === 1 ? 16 : 22}" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="3 4" opacity=".9"/>
      <circle cx="${ix}" cy="${iy}" r="${inset.r + 6}" fill="#fff" opacity=".55"/>
      <circle cx="${ix}" cy="${iy}" r="${inset.r}" fill="url(#${id}-fluid)" stroke="#fff" stroke-width="3"/>
      <clipPath id="${id}-clip"><circle cx="${ix}" cy="${iy}" r="${inset.r - 2}"/></clipPath>
      <g clip-path="url(#${id}-clip)">${inset.content}</g>
      <path d="M${ix - inset.r * 0.55} ${iy - inset.r * 0.6}a${inset.r * 0.8} ${inset.r * 0.8} 0 0 1 ${inset.r * 0.5} -${inset.r * 0.2}" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".8"/>
    </g>`;
  }

  return `<svg class="womb ${opts.compact ? 'womb-compact' : ''}" viewBox="0 0 320 320" role="img" aria-label="Illustration of baby in month ${month}">
  <defs>
    <radialGradient id="${id}-glow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#FFC4D6" stop-opacity=".95"/><stop offset=".62" stop-color="#F7A8C6" stop-opacity=".35"/><stop offset="1" stop-color="#E9A5E0" stop-opacity="0"/></radialGradient>
    <radialGradient id="${id}-wall" cx="45%" cy="38%" r="62%"><stop offset="0" stop-color="#FFD7E2"/><stop offset=".7" stop-color="#F6A9C1"/><stop offset="1" stop-color="#E487AA"/></radialGradient>
    <radialGradient id="${id}-fluid" cx="42%" cy="36%" r="70%"><stop offset="0" stop-color="#FFF8F4"/><stop offset=".55" stop-color="#FFE6EC"/><stop offset="1" stop-color="#F9C4D5"/></radialGradient>
    <radialGradient id="${id}-skin" cx="38%" cy="32%" r="75%"><stop offset="0" stop-color="#FFE4D6"/><stop offset=".65" stop-color="#FAC4B2"/><stop offset="1" stop-color="#F2A898"/></radialGradient>
    <radialGradient id="${id}-skinb" cx="40%" cy="35%" r="75%"><stop offset="0" stop-color="#F8C9B8"/><stop offset="1" stop-color="#E9A091"/></radialGradient>
    <radialGradient id="${id}-emb" cx="38%" cy="30%" r="80%"><stop offset="0" stop-color="#FFE0E6"/><stop offset=".7" stop-color="#F9B6C6"/><stop offset="1" stop-color="#F197B0"/></radialGradient>
    <radialGradient id="${id}-blast" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#FFF4F6"/><stop offset="1" stop-color="#FFD9E3"/></radialGradient>
    <radialGradient id="${id}-pl" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#EE7B9E"/><stop offset="1" stop-color="#C9507A"/></radialGradient>
    <clipPath id="${id}-fc"><circle cx="160" cy="164" r="121"/></clipPath>
    <clipPath id="${id}-fc"><circle cx="160" cy="164" r="121"/></clipPath>
  </defs>
  <circle class="wb-glow" cx="160" cy="164" r="158" fill="url(#${id}-glow)"/>
  <path d="M160 24C240 22 300 82 298 162 296 240 236 302 160 302 84 302 24 240 22 162 20 82 80 26 160 24Z" fill="url(#${id}-wall)"/>
  <circle cx="160" cy="164" r="124" fill="url(#${id}-fluid)"/>
  <circle cx="160" cy="164" r="124" fill="none" stroke="#fff" stroke-width="2.5" opacity=".55"/>
  <path d="M74 120a96 96 0 0 1 56-62" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" opacity=".55"/>
  <path d="M66 148a96 96 0 0 1 3-12" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" opacity=".45"/>
  <g class="wb-bubbles" clip-path="url(#${id}-fc)">${bubbles}</g>
  <g class="wb-float">
    ${placentaSVG}
    ${cord}
    ${baby}
    ${heart}
  </g>
  ${sparkles}
  ${insetSVG}
</svg>`;
}
