// Original procedural scene backgrounds (2400 x 2400). Square so the same
// scene can be cropped to 4:5, 3:4 or 16:9 without stretching.
// The lower-centre area is kept visually quiet: that is where the visitor stands.

const W = 2400;
const H = 2400;

function rng(seed) {
  let x = seed;
  return () => {
    x = (x * 1103515245 + 12345) % 2147483648;
    return x / 2147483648;
  };
}

function stars(seed, n, yMax, color = '#FFF5E6') {
  const r = rng(seed);
  let s = '';
  for (let i = 0; i < n; i++) {
    s += `<circle cx="${(r() * W).toFixed(0)}" cy="${(r() * yMax).toFixed(0)}" r="${(1.5 + r() * 4).toFixed(1)}" fill="${color}" opacity="${(0.3 + r() * 0.7).toFixed(2)}"/>`;
  }
  return s;
}

function rays(cx, cy, n, colorA, colorB, len = 3000) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const a1 = (i / n) * Math.PI * 2;
    const a2 = ((i + 0.5) / n) * Math.PI * 2;
    s += `<path d="M${cx},${cy} L${(cx + Math.cos(a1) * len).toFixed(0)},${(cy + Math.sin(a1) * len).toFixed(0)} L${(cx + Math.cos(a2) * len).toFixed(0)},${(cy + Math.sin(a2) * len).toFixed(0)} Z" fill="${i % 2 ? colorA : colorB}"/>`;
  }
  return s;
}

function wrap(defs, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><defs>${defs}</defs>${body}</svg>`;
}

function grad(id, stops, x2 = 0, y2 = 1) {
  return `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`;
}

function radial(id, stops) {
  return `<radialGradient id="${id}">${stops.map(([o, c, op = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${op}"/>`).join('')}</radialGradient>`;
}

function palace() {
  const defs = grad('sky', [[0, '#2B1446'], [0.45, '#8C2F5A'], [0.75, '#E57A44'], [1, '#F6C26B']]) +
    radial('sun', [[0, '#FFE7A8'], [0.4, '#F6C26B', 0.8], [1, '#F6C26B', 0]]) +
    grad('water', [[0, '#5A2340'], [1, '#1A0E22']]);
  let b = `<rect width="${W}" height="${H}" fill="url(#sky)"/>${stars(11, 120, 800)}`;
  b += `<circle cx="1200" cy="1350" r="700" fill="url(#sun)"/>`;
  const col = '#2A0F24';
  // palace silhouette
  b += `<rect x="300" y="1150" width="1800" height="500" fill="${col}"/>`;
  b += `<path d="M900,1150 Q900,850 1200,780 Q1500,850 1500,1150 Z" fill="${col}"/><rect x="1190" y="640" width="20" height="150" fill="${col}"/><circle cx="1200" cy="630" r="22" fill="${col}"/>`;
  for (const x of [450, 1950]) {
    b += `<rect x="${x - 70}" y="850" width="140" height="400" fill="${col}"/><path d="M${x - 100},860 Q${x},700 ${x + 100},860 Z" fill="${col}"/><rect x="${x - 6}" y="660" width="12" height="80" fill="${col}"/>`;
  }
  for (const x of [700, 1700]) {
    b += `<path d="M${x - 120},1150 Q${x},960 ${x + 120},1150 Z" fill="${col}"/>`;
  }
  for (let i = 0; i < 11; i++) {
    const x = 380 + i * 160;
    b += `<path d="M${x},1640 L${x},1400 Q${x + 60},1300 ${x + 120},1400 L${x + 120},1640 Z" fill="#F6C26B" opacity="0.55"/>`;
  }
  b += `<rect x="0" y="1650" width="${W}" height="750" fill="url(#water)"/>`;
  b += `<rect x="900" y="1660" width="600" height="740" fill="#F6C26B" opacity="0.12"/>`;
  for (let i = 0; i < 9; i++) b += `<rect x="${1000 + (i % 3) * 120}" y="${1700 + i * 70}" width="${200 - i * 12}" height="8" fill="#FFE7A8" opacity="0.35"/>`;
  // diyas
  const r = rng(5);
  for (let i = 0; i < 26; i++) {
    const x = 60 + i * 92;
    b += `<ellipse cx="${x}" cy="1665" rx="26" ry="10" fill="#7A3A1A"/><path d="M${x},1655 q-10,-25 0,-45 q10,20 0,45" fill="#FFD36B" opacity="${(0.7 + r() * 0.3).toFixed(2)}"/>`;
  }
  return wrap(defs, b);
}

function meadow() {
  const defs = grad('sky', [[0, '#7FB7E8'], [0.55, '#F7C6DA'], [1, '#FCE6D8']]) +
    grad('m1', [[0, '#8BA6C9'], [1, '#C9D6EA']]) + grad('m2', [[0, '#6E8FB8'], [1, '#A8BFDD']]) +
    grad('field', [[0, '#E9C238'], [1, '#C79A16']]);
  let b = `<rect width="${W}" height="${H}" fill="url(#sky)"/>`;
  b += `<path d="M0,1100 L400,650 L700,900 L1100,500 L1500,950 L1900,600 L2400,1050 L2400,1500 L0,1500 Z" fill="url(#m1)"/>`;
  b += `<path d="M1100,500 L1180,590 L1060,600 Z M1900,600 L1990,700 L1830,690 Z M400,650 L470,730 L350,740 Z" fill="#FFFFFF" opacity="0.9"/>`;
  b += `<path d="M0,1350 Q600,1050 1200,1300 Q1800,1100 2400,1300 L2400,1600 L0,1600 Z" fill="url(#m2)"/>`;
  b += `<path d="M0,1500 Q1200,1380 2400,1500 L2400,2400 L0,2400 Z" fill="url(#field)"/>`;
  const r = rng(21);
  for (let i = 0; i < 900; i++) {
    const y = 1520 + Math.pow(r(), 1.4) * 880;
    const x = r() * W;
    const s = 3 + ((y - 1500) / 900) * 14;
    b += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${s.toFixed(1)}" fill="${r() > 0.5 ? '#FFE15A' : '#F5B700'}"/>`;
  }
  // clouds and floating hearts
  for (const [x, y, k] of [[400, 300, 1], [1700, 220, 1.3], [1150, 420, 0.8]]) {
    b += `<g opacity="0.9" fill="#FFFFFF"><ellipse cx="${x}" cy="${y}" rx="${180 * k}" ry="${60 * k}"/><ellipse cx="${x - 90 * k}" cy="${y + 10}" rx="${110 * k}" ry="${50 * k}"/><ellipse cx="${x + 80 * k}" cy="${y - 30 * k}" rx="${120 * k}" ry="${70 * k}"/></g>`;
  }
  for (let i = 0; i < 14; i++) {
    const x = 150 + r() * 2100;
    const y = 200 + r() * 900;
    const k = 0.5 + r();
    b += `<path transform="translate(${x.toFixed(0)} ${y.toFixed(0)}) scale(${k.toFixed(2)})" d="M0,30 C-60,-20 -30,-70 0,-35 C30,-70 60,-20 0,30 Z" fill="#E85A8B" opacity="0.55"/>`;
  }
  return wrap(defs, b);
}

function citynight() {
  const defs = grad('sky', [[0, '#05060F'], [0.6, '#2A1030'], [1, '#6B1A22']]) +
    radial('glow', [[0, '#FF7A3D', 0.9], [1, '#FF7A3D', 0]]) + grad('road', [[0, '#1A1418'], [1, '#05050A']]);
  let b = `<rect width="${W}" height="${H}" fill="url(#sky)"/>${stars(7, 90, 900)}`;
  // searchlights
  for (const [x, a] of [[500, -20], [1900, 20], [1200, 0]]) {
    b += `<path transform="rotate(${a} ${x} 1500)" d="M${x - 20},1500 L${x - 260},0 L${x + 260},0 L${x + 20},1500 Z" fill="#FFE7A8" opacity="0.09"/>`;
  }
  b += `<ellipse cx="1200" cy="1450" rx="1300" ry="400" fill="url(#glow)" opacity="0.6"/>`;
  const r = rng(3);
  // two skyline layers
  for (const [layer, col, base, maxH] of [[0, '#1C1124', 1500, 800], [1, '#0D0912', 1600, 600]]) {
    let x = -50;
    while (x < W) {
      const w = 110 + r() * 170;
      const h = 200 + r() * maxH;
      b += `<rect x="${x.toFixed(0)}" y="${(base - h).toFixed(0)}" width="${w.toFixed(0)}" height="${(h + 900).toFixed(0)}" fill="${col}"/>`;
      if (layer === 1) {
        for (let wy = base - h + 30; wy < base - 20; wy += 55) {
          for (let wx = x + 20; wx < x + w - 30; wx += 45) {
            if (r() > 0.55) b += `<rect x="${wx.toFixed(0)}" y="${wy.toFixed(0)}" width="22" height="30" fill="${r() > 0.3 ? '#FFC75A' : '#5AD7FF'}" opacity="0.75"/>`;
          }
        }
      }
      x += w + 10;
    }
  }
  b += `<rect y="1600" width="${W}" height="800" fill="url(#road)"/>`;
  for (let i = 0; i < 12; i++) b += `<rect x="${i * 220}" y="1980" width="120" height="16" fill="#FFC75A" opacity="0.5"/>`;
  // sparks
  for (let i = 0; i < 160; i++) {
    const x = r() * W;
    const y = 1100 + r() * 700;
    b += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(2 + r() * 5).toFixed(1)}" fill="#FFB347" opacity="${(0.4 + r() * 0.6).toFixed(2)}"/>`;
  }
  return wrap(defs, b);
}

function stage() {
  const defs = grad('back', [[0, '#12071F'], [1, '#3C0F3A']]) +
    radial('spot', [[0, '#FFF5E6', 0.85], [0.6, '#FFD36B', 0.25], [1, '#FFD36B', 0]]) +
    radial('ball', [[0, '#FFFFFF'], [0.6, '#BDB4B1'], [1, '#6E6662']]);
  let b = `<rect width="${W}" height="${H}" fill="url(#back)"/>`;
  // spotlight beams
  for (const [x, c] of [[300, '#FF4FA0'], [1200, '#FFE7A8'], [2100, '#4FD8FF']]) {
    b += `<path d="M${x - 40},0 L${x + 40},0 L${1200 + (x - 1200) * 0.3 + 420},1900 L${1200 + (x - 1200) * 0.3 - 420},1900 Z" fill="${c}" opacity="0.16"/>`;
  }
  // disco ball
  b += `<path d="M1200,0 L1200,230" stroke="#BDB4B1" stroke-width="8"/><circle cx="1200" cy="400" r="170" fill="url(#ball)"/>`;
  for (let i = -4; i <= 4; i++) b += `<path d="M${1200 + i * 38},${240} Q${1200 + i * 48},400 ${1200 + i * 38},560" stroke="#8D8380" stroke-width="3" fill="none"/>`;
  for (let j = -3; j <= 3; j++) b += `<path d="M1040,${400 + j * 45} L1360,${400 + j * 45}" stroke="#8D8380" stroke-width="3"/>`;
  const r = rng(13);
  for (let i = 0; i < 140; i++) b += `<circle cx="${(r() * W).toFixed(0)}" cy="${(r() * 1500).toFixed(0)}" r="${(3 + r() * 7).toFixed(1)}" fill="${['#FF4FA0', '#FFE7A8', '#4FD8FF'][i % 3]}" opacity="${(0.3 + r() * 0.6).toFixed(2)}"/>`;
  // light-up floor in perspective
  const cols = ['#FF4FA0', '#FFD36B', '#4FD8FF', '#9B5CFF'];
  for (let row = 0; row < 6; row++) {
    const y0 = 1700 + row * 120;
    const y1 = y0 + 120;
    const k0 = 0.55 + row * 0.12;
    const k1 = k0 + 0.12;
    for (let col = -6; col < 6; col++) {
      const x00 = 1200 + col * 220 * k0;
      const x01 = 1200 + (col + 1) * 220 * k0;
      const x10 = 1200 + col * 220 * k1;
      const x11 = 1200 + (col + 1) * 220 * k1;
      b += `<path d="M${x00},${y0} L${x01},${y0} L${x11},${y1} L${x10},${y1} Z" fill="${cols[(row + col + 12) % 4]}" opacity="${(row + col) % 2 ? 0.75 : 0.35}" stroke="#12071F" stroke-width="6"/>`;
    }
  }
  b += `<rect y="1600" width="${W}" height="100" fill="#1E0B24"/>`;
  b += `<ellipse cx="1200" cy="1900" rx="700" ry="200" fill="url(#spot)"/>`;
  // curtains
  for (const side of [0, 1]) {
    const x = side ? W : 0;
    const d = side ? -1 : 1;
    b += `<path d="M${x},0 L${x + d * 330},0 Q${x + d * 220},900 ${x + d * 300},1700 L${x},1700 Z" fill="#7A1426"/>`;
    for (let i = 1; i < 5; i++) b += `<path d="M${x + d * i * 65},0 Q${x + d * (i * 50)},900 ${x + d * i * 60},1700" stroke="#4E0B18" stroke-width="12" fill="none"/>`;
  }
  b += `<path d="M0,0 L${W},0 L${W},170 Q1800,280 1200,170 Q600,280 0,170 Z" fill="#8E1A2B"/><path d="M0,170 Q600,280 1200,170 Q1800,280 ${W},170" stroke="#D6AD58" stroke-width="18" fill="none"/>`;
  return wrap(defs, b);
}

function sunburst() {
  const defs = radial('vig', [[0.5, '#000', 0], [1, '#000', 0.55]]);
  let b = `<rect width="${W}" height="${H}" fill="#F2A33A"/>`;
  b += rays(1200, 1300, 36, '#E8742B', '#F6C25B');
  b += `<circle cx="1200" cy="1300" r="420" fill="#C9302C"/><circle cx="1200" cy="1300" r="330" fill="#F6C25B"/>`;
  // halftone dots
  for (let y = 0; y < H; y += 48) {
    for (let x = (y / 48) % 2 ? 24 : 0; x < W; x += 48) {
      const d = Math.hypot(x - 1200, y - 1300) / 1700;
      b += `<circle cx="${x}" cy="${y}" r="${(d * 11).toFixed(1)}" fill="#5B2C1A" opacity="0.35"/>`;
    }
  }
  // film strip bands
  for (const y of [120, 2140]) {
    b += `<rect x="0" y="${y}" width="${W}" height="140" fill="#2A1A14"/>`;
    for (let x = 20; x < W; x += 80) b += `<rect x="${x}" y="${y + 20}" width="44" height="30" rx="6" fill="#F6E3B8"/><rect x="${x}" y="${y + 90}" width="44" height="30" rx="6" fill="#F6E3B8"/>`;
  }
  b += `<rect width="${W}" height="${H}" fill="url(#vig)"/>`;
  return wrap(defs, b);
}

function mandap() {
  const defs = grad('bg', [[0, '#3A0A18'], [1, '#7A1426']]) + radial('warm', [[0, '#FFD36B', 0.7], [1, '#FFD36B', 0]]);
  let b = `<rect width="${W}" height="${H}" fill="url(#bg)"/>`;
  b += `<ellipse cx="1200" cy="1300" rx="1100" ry="900" fill="url(#warm)"/>`;
  // arches
  for (const [x, w] of [[1200, 1300], [1200, 1800]]) {
    b += `<path d="M${x - w / 2},2400 L${x - w / 2},900 Q${x - w / 2},${300} ${x},250 Q${x + w / 2},${300} ${x + w / 2},900 L${x + w / 2},2400" stroke="#D6AD58" stroke-width="40" fill="none" opacity="0.85"/>`;
  }
  // marigold garlands hanging
  const r = rng(9);
  for (let i = 0; i < 16; i++) {
    const x = 80 + i * 150;
    const len = 500 + (i % 3) * 180 + (Math.abs(i - 7.5) < 3 ? -260 : 0);
    for (let y = 0; y < len; y += 34) {
      b += `<circle cx="${x + Math.sin(y / 70) * 6}" cy="${y}" r="20" fill="${(y / 34) % 2 ? '#F29F1D' : '#E2562B'}"/>`;
    }
    b += `<circle cx="${x}" cy="${len + 20}" r="28" fill="#C2253A"/>`;
  }
  // fairy lights
  for (let k = 0; k < 4; k++) {
    for (let i = 0; i < 40; i++) {
      const x = i * 62;
      const y = 120 + k * 60 + Math.sin(i / 2.2) * 40;
      b += `<circle cx="${x}" cy="${y.toFixed(0)}" r="7" fill="#FFF1B8" opacity="${(0.5 + r() * 0.5).toFixed(2)}"/>`;
    }
  }
  // floor with rangoli
  b += `<rect y="1950" width="${W}" height="450" fill="#4A0E1E"/>`;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    b += `<ellipse cx="${1200 + Math.cos(a) * 160}" cy="${2180 + Math.sin(a) * 60}" rx="70" ry="26" fill="${i % 2 ? '#F29F1D' : '#E85A8B'}" transform="rotate(${(a * 180) / Math.PI} ${1200 + Math.cos(a) * 160} ${2180 + Math.sin(a) * 60})" opacity="0.85"/>`;
  }
  b += `<ellipse cx="1200" cy="2180" rx="70" ry="30" fill="#FFF5E6"/>`;
  for (let i = 0; i < 40; i++) b += `<ellipse cx="${(r() * W).toFixed(0)}" cy="${(1980 + r() * 400).toFixed(0)}" rx="10" ry="6" fill="${r() > 0.5 ? '#E2562B' : '#F29F1D'}"/>`;
  return wrap(defs, b);
}

function comicburst() {
  let b = `<rect width="${W}" height="${H}" fill="#2AB3E6"/>`;
  b += rays(1200, 1200, 28, '#2AB3E6', '#59C9F0');
  for (let y = 0; y < H; y += 60) for (let x = (y / 60) % 2 ? 30 : 0; x < W; x += 60) b += `<circle cx="${x}" cy="${y}" r="9" fill="#FFFFFF" opacity="0.25"/>`;
  // starburst panels
  const burst = (cx, cy, r1, r2, n, fill) => {
    let d = '';
    for (let i = 0; i < n * 2; i++) {
      const a = (i / (n * 2)) * Math.PI * 2;
      const rr = i % 2 ? r1 : r2;
      d += `${i ? 'L' : 'M'}${(cx + Math.cos(a) * rr).toFixed(0)},${(cy + Math.sin(a) * rr).toFixed(0)} `;
    }
    return `<path d="${d}Z" fill="${fill}" stroke="#111014" stroke-width="14" stroke-linejoin="round"/>`;
  };
  b += burst(420, 420, 200, 330, 14, '#F2C230');
  b += burst(2000, 520, 180, 290, 12, '#E85A8B');
  b += burst(2050, 1900, 160, 260, 12, '#F29F1D');
  b += burst(330, 1950, 150, 250, 11, '#7ED957');
  // comic panel border
  b += `<rect x="40" y="40" width="${W - 80}" height="${H - 80}" fill="none" stroke="#111014" stroke-width="30"/>`;
  b += `<path d="M0,1750 L${W},1650 L${W},${H} L0,${H} Z" fill="#F7E7C6" stroke="#111014" stroke-width="20"/>`;
  return wrap('', b);
}

function synthwave() {
  const defs = grad('sky', [[0, '#0B0420'], [0.55, '#3A0F5C'], [1, '#C2257A']]) +
    grad('sun', [[0, '#FFE15A'], [1, '#FF4FA0']]) + grad('floor', [[0, '#1A0630'], [1, '#05010D']]);
  let b = `<rect width="${W}" height="${H}" fill="url(#sky)"/>${stars(17, 160, 1000)}`;
  b += `<circle cx="1200" cy="1150" r="500" fill="url(#sun)"/>`;
  for (let i = 0; i < 8; i++) b += `<rect x="600" y="${1150 + i * 55}" width="1200" height="${8 + i * 4}" fill="#3A0F5C"/>`;
  b += `<path d="M0,1500 L300,1150 L520,1320 L800,1050 L1050,1500 Z M1350,1500 L1650,1100 L1880,1300 L2150,1080 L2400,1500 Z" fill="#14072A" stroke="#4FD8FF" stroke-width="6"/>`;
  b += `<rect y="1500" width="${W}" height="900" fill="url(#floor)"/>`;
  for (let i = -24; i <= 24; i++) b += `<path d="M1200,1500 L${1200 + i * 260},2400" stroke="#FF4FA0" stroke-width="5" opacity="0.8"/>`;
  for (let k = 0; k < 14; k++) {
    const y = 1500 + Math.pow(k / 13, 2) * 900;
    b += `<path d="M0,${y.toFixed(0)} L${W},${y.toFixed(0)}" stroke="#4FD8FF" stroke-width="${2 + k * 0.5}" opacity="0.7"/>`;
  }
  b += `<rect y="1490" width="${W}" height="16" fill="#FF4FA0" opacity="0.8"/>`;
  return wrap(defs, b);
}

function lair() {
  const defs = grad('sky', [[0, '#050308'], [0.6, '#2A0A12'], [1, '#14060A']]) +
    radial('moon', [[0, '#FF5A4F'], [0.5, '#A82935'], [1, '#A82935', 0]]) + grad('smoke', [[0, '#3A2A30', 0], [1, '#3A2A30', 0.9]]);
  let b = `<rect width="${W}" height="${H}" fill="url(#sky)"/>`;
  b += `<circle cx="1700" cy="600" r="520" fill="url(#moon)"/><circle cx="1700" cy="600" r="260" fill="#C9302C"/>`;
  // lightning
  b += `<path d="M500,0 L430,320 L520,330 L380,700 L620,360 L520,350 L600,0 Z" fill="#FFE7A8" opacity="0.65"/>`;
  // fortress silhouette
  const col = '#0B0508';
  b += `<path d="M0,1500 L0,1100 L120,1100 L120,1000 L200,1000 L200,1100 L320,1100 L320,700 L380,620 L440,700 L440,1100 L700,1100 L700,900 L780,900 L780,1100 L1600,1100 L1600,800 L1680,700 L1760,800 L1760,1100 L2100,1100 L2100,950 L2200,950 L2200,1100 L2400,1100 L2400,1500 Z" fill="${col}"/>`;
  for (const [x, y] of [[370, 760], [1680, 860], [740, 960], [2150, 1010]]) b += `<rect x="${x - 15}" y="${y}" width="30" height="50" fill="#FF5A4F" opacity="0.85"/>`;
  b += `<rect y="1500" width="${W}" height="900" fill="#0B0508"/>`;
  b += `<rect y="1250" width="${W}" height="1150" fill="url(#smoke)"/>`;
  const r = rng(31);
  for (let i = 0; i < 30; i++) b += `<ellipse cx="${(r() * W).toFixed(0)}" cy="${(1550 + r() * 600).toFixed(0)}" rx="${(200 + r() * 300).toFixed(0)}" ry="${(40 + r() * 60).toFixed(0)}" fill="#4A3038" opacity="0.25"/>`;
  return wrap(defs, b);
}

function premiere() {
  const defs = grad('bg', [[0, '#150B0E'], [1, '#2A0E14']]) + grad('carpet', [[0, '#7A1426'], [1, '#C2253A']]) +
    radial('flash', [[0, '#FFFFFF', 0.95], [0.3, '#FFF5E6', 0.4], [1, '#FFF5E6', 0]]) + grad('gold', [[0, '#8E6A2A'], [0.5, '#F2D58A'], [1, '#8E6A2A']], 1, 0);
  let b = `<rect width="${W}" height="${H}" fill="url(#bg)"/>`;
  // gold curtain
  for (let i = 0; i < 24; i++) b += `<rect x="${i * 100}" y="0" width="100" height="1500" fill="url(#gold)" opacity="${i % 2 ? 0.55 : 0.75}"/>`;
  b += `<rect y="0" width="${W}" height="1500" fill="#150B0E" opacity="0.35"/>`;
  // marquee bulbs
  for (let x = 40; x < W; x += 80) b += `<circle cx="${x}" cy="60" r="16" fill="#FFF1B8"/><circle cx="${x}" cy="60" r="30" fill="#FFF1B8" opacity="0.25"/>`;
  // stanchions & rope
  b += `<path d="M0,1500 L${W},1500 L${W},2400 L0,2400 Z" fill="#0E0709"/>`;
  b += `<path d="M900,1500 L1500,1500 L2100,2400 L300,2400 Z" fill="url(#carpet)"/>`;
  for (const side of [-1, 1]) {
    for (let k = 0; k < 4; k++) {
      const t = k / 3;
      const x = 1200 + side * (360 + t * 760);
      const y = 1560 + t * 760;
      const h = 160 + t * 160;
      b += `<rect x="${x - 10}" y="${y - h}" width="20" height="${h}" fill="#D6AD58"/><circle cx="${x}" cy="${y - h}" r="${16 + t * 10}" fill="#F2D58A"/>`;
      if (k < 3) {
        const t2 = (k + 1) / 3;
        const x2 = 1200 + side * (360 + t2 * 760);
        const y2 = 1560 + t2 * 760;
        const h2 = 160 + t2 * 160;
        b += `<path d="M${x},${y - h + 20} Q${(x + x2) / 2},${(y - h + y2 - h2) / 2 + 120} ${x2},${y2 - h2 + 20}" stroke="#8E1A2B" stroke-width="${14 + t * 10}" fill="none"/>`;
      }
    }
  }
  // camera flashes
  const r = rng(41);
  for (let i = 0; i < 16; i++) {
    const x = r() > 0.5 ? r() * 600 : 1800 + r() * 600;
    const y = 300 + r() * 1100;
    const s = 60 + r() * 130;
    b += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${s.toFixed(0)}" fill="url(#flash)"/>`;
  }
  return wrap(defs, b);
}

export const SCENES = [
  { id: 'royal-palace', name: 'Palace at Dusk', category: 'royal', svg: palace },
  { id: 'mustard-meadow', name: 'Hill-Station Meadow', category: 'romance', svg: meadow },
  { id: 'city-showdown', name: 'City Showdown', category: 'action', svg: citynight },
  { id: 'dance-floor', name: 'Disco Dance Floor', category: 'dance', svg: stage },
  { id: 'retro-sunburst', name: 'Retro Sunburst', category: 'retro', svg: sunburst },
  { id: 'wedding-mandap', name: 'Marigold Mandap', category: 'wedding', svg: mandap },
  { id: 'comic-pop', name: 'Comic Pop', category: 'comedy', svg: comicburst },
  { id: 'neon-future', name: 'Neon Future', category: 'futuristic', svg: synthwave },
  { id: 'villain-lair', name: 'Villain Lair', category: 'villains', svg: lair },
  { id: 'red-carpet', name: 'Red Carpet Premiere', category: 'blockbuster', svg: premiere },
];
