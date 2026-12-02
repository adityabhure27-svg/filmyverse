// Parametric generator for ORIGINAL, stylized "Bollywood-inspired" characters.
// Every character is built from generic shapes (head, hair, garments, poses).
// None depicts a real person, actor, film character or franchise design.
// Canvas: 1000 x 2000 units, figure centred on x = 500.

const CX = 500;
const SHOULDER_Y = 530;
const WAIST_Y = 960;
const FOOT_Y = 1900;

const SKIN = {
  light: '#F1C9A5',
  wheat: '#E0AC84',
  medium: '#C98B62',
  tan: '#A86E4A',
  deep: '#7A4A31',
};

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const c = (v) => Math.max(0, Math.min(255, Math.round(v + amt * 255)));
  const r = c(n >> 16);
  const g = c((n >> 8) & 255);
  const b = c(n & 255);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

// Arm poses: offsets for elbow and hand relative to shoulder; x is "outward".
const POSES = {
  down: [[25, 280], [45, 540]],
  hip: [[150, 210], [55, 400]],
  up: [[70, -240], [100, -470]],
  out: [[270, 50], [530, 20]],
  wave: [[210, 90], [250, -170]],
  point: [[260, -50], [520, -150]],
  chest: [[70, 270], [-120, 170]],
  heart: [[120, 220], [-40, 40]],
  hold: [[200, 120], [170, -80]],
};

function armPoints(side, pose) {
  const sx = side === 'L' ? CX - 175 : CX + 175;
  const dir = side === 'L' ? -1 : 1;
  const [e, h] = POSES[pose];
  return {
    s: [sx, SHOULDER_Y + 15],
    e: [sx + dir * e[0], SHOULDER_Y + 15 + e[1]],
    h: [sx + dir * h[0], SHOULDER_Y + 15 + h[1]],
  };
}

function arm(side, pose, c) {
  const p = armPoints(side, pose);
  const line = `M${p.s[0]},${p.s[1]} L${p.e[0]},${p.e[1]} L${p.h[0]},${p.h[1]}`;
  const sleeveEnd = c.sleeve === 'short'
    ? `M${p.s[0]},${p.s[1]} L${(p.s[0] + p.e[0]) / 2},${(p.s[1] + p.e[1]) / 2}`
    : c.sleeve === 'none'
      ? ''
      : line;
  let out = `<path d="${line}" stroke="${c.skin}" stroke-width="78" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  if (sleeveEnd) {
    out += `<path d="${sleeveEnd}" stroke="${c.sleeveColor || c.top}" stroke-width="96" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
    if (c.sleeve !== 'short' && c.sleeve !== 'none') {
      // cuff, then the hand on top
      out += `<circle cx="${p.h[0]}" cy="${p.h[1]}" r="50" fill="${c.cuff || shade(c.sleeveColor || c.top, -0.12)}"/>`;
    }
  }
  if (c.bangles && c.sleeve !== 'long') {
    out += `<circle cx="${p.h[0]}" cy="${p.h[1]}" r="47" fill="none" stroke="#D6AD58" stroke-width="10"/>`;
  }
  out += `<circle cx="${p.h[0]}" cy="${p.h[1]}" r="44" fill="${c.skin}"/>`;
  return { svg: out, hand: p.h };
}

function legs(c) {
  const hipY = WAIST_Y + 60;
  const lx = CX - 85;
  const rx = CX + 85;
  const stance = c.stance ?? 40;
  const footL = [lx - stance, FOOT_Y - 40];
  const footR = [rx + stance, FOOT_Y - 40];
  let s = '';
  if (c.bottom === 'bellbottom') {
    s += `<path d="M${CX - 160},${hipY - 40} L${CX + 160},${hipY - 40} L${footR[0] + 95},${footR[1]} L${footR[0] - 60},${footR[1]} L${CX},${hipY + 260} L${footL[0] + 60},${footL[1]} L${footL[0] - 95},${footL[1]} Z" fill="${c.pants}"/>`;
  } else if (c.bottom === 'dhoti') {
    s += `<path d="M${CX - 165},${hipY - 40} L${CX + 165},${hipY - 40} Q${CX + 230},${hipY + 400} ${footR[0] + 60},${footR[1] - 60} L${footR[0] - 60},${footR[1] - 60} L${CX},${hipY + 300} L${footL[0] + 60},${footL[1] - 60} L${footL[0] - 60},${footL[1] - 60} Q${CX - 230},${hipY + 400} ${CX - 165},${hipY - 40} Z" fill="${c.pants}"/>`;
  } else {
    const w = c.bottom === 'slim' ? 108 : 128;
    s += `<path d="M${lx},${hipY} L${footL[0]},${footL[1]}" stroke="${c.pants}" stroke-width="${w}" stroke-linecap="round"/>`;
    s += `<path d="M${rx},${hipY} L${footR[0]},${footR[1]}" stroke="${c.pants}" stroke-width="${w}" stroke-linecap="round"/>`;
    s += `<rect x="${CX - 165}" y="${hipY - 60}" width="330" height="140" rx="40" fill="${c.pants}"/>`;
  }
  const shoe = c.shoes || '#1B1512';
  s += `<ellipse cx="${footL[0] - 25}" cy="${FOOT_Y - 10}" rx="85" ry="38" fill="${shoe}"/>`;
  s += `<ellipse cx="${footR[0] + 25}" cy="${FOOT_Y - 10}" rx="85" ry="38" fill="${shoe}"/>`;
  return s;
}

function flaredSkirt(c) {
  const top = WAIST_Y - 20;
  const hem = FOOT_Y - 10;
  const w = c.skirtWidth ?? 420;
  let s = `<path d="M${CX - 150},${top} L${CX + 150},${top} Q${CX + w * 0.8},${hem - 300} ${CX + w},${hem} Q${CX},${hem + 50} ${CX - w},${hem} Q${CX - w * 0.8},${hem - 300} ${CX - 150},${top} Z" fill="${c.skirt}"/>`;
  // pleats
  for (let i = -3; i <= 3; i++) {
    s += `<path d="M${CX + i * 30},${top + 30} L${CX + i * (w / 3.6)},${hem}" stroke="${shade(c.skirt, -0.1)}" stroke-width="8" opacity="0.6"/>`;
  }
  if (c.border) {
    s += `<path d="M${CX - w},${hem} Q${CX},${hem + 50} ${CX + w},${hem}" stroke="${c.border}" stroke-width="44" fill="none"/>`;
    s += `<path d="M${CX - w * 0.93},${hem - 70} Q${CX},${hem - 25} ${CX + w * 0.93},${hem - 70}" stroke="${c.border}" stroke-width="14" fill="none" opacity="0.85"/>`;
  }
  if (c.sequins) s += sparkles(CX, (top + hem) / 2, w * 0.7, 300, c.sequins, 28, 7);
  return s;
}

function sparkles(cx, cy, rx, ry, color, n, seed) {
  let s = '';
  let x = seed * 9301 + 49297;
  const rnd = () => {
    x = (x * 9301 + 49297) % 233280;
    return x / 233280;
  };
  for (let i = 0; i < n; i++) {
    const px = cx + (rnd() * 2 - 1) * rx;
    const py = cy + (rnd() * 2 - 1) * ry;
    s += `<circle cx="${px.toFixed(0)}" cy="${py.toFixed(0)}" r="${(6 + rnd() * 8).toFixed(1)}" fill="${color}" opacity="0.9"/>`;
  }
  return s;
}

function torso(c) {
  const L = CX - 185;
  const R = CX + 185;
  const len = c.topLength ?? WAIST_Y + 60;
  const flare = c.topFlare ?? 0;
  let s = `<path d="M${L},${SHOULDER_Y} Q${CX},${SHOULDER_Y - 40} ${R},${SHOULDER_Y} L${CX + 150 + flare},${len} L${CX - 150 - flare},${len} Z" fill="${c.top}"/>`;
  switch (c.topStyle) {
    case 'jacket':
    case 'suit':
      s += `<path d="M${CX - 70},${SHOULDER_Y - 15} L${CX},${SHOULDER_Y + 260} L${CX + 70},${SHOULDER_Y - 15} Z" fill="${c.shirt || '#FFF5E6'}"/>`;
      s += `<path d="M${CX - 75},${SHOULDER_Y - 15} L${CX - 10},${SHOULDER_Y + 300} L${CX - 130},${SHOULDER_Y + 80} Z" fill="${shade(c.top, -0.12)}"/>`;
      s += `<path d="M${CX + 75},${SHOULDER_Y - 15} L${CX + 10},${SHOULDER_Y + 300} L${CX + 130},${SHOULDER_Y + 80} Z" fill="${shade(c.top, -0.12)}"/>`;
      if (c.topStyle === 'suit') {
        s += `<path d="M${CX},${SHOULDER_Y + 10} L${CX - 22},${SHOULDER_Y + 60} L${CX},${SHOULDER_Y + 230} L${CX + 22},${SHOULDER_Y + 60} Z" fill="${c.tie || '#A82935'}"/>`;
      }
      break;
    case 'sherwani':
    case 'kurta':
      s += `<rect x="${CX - 60}" y="${SHOULDER_Y - 30}" width="120" height="45" rx="12" fill="${shade(c.top, -0.1)}"/>`;
      for (let i = 0; i < (c.topStyle === 'sherwani' ? 7 : 4); i++) {
        s += `<circle cx="${CX}" cy="${SHOULDER_Y + 50 + i * 55}" r="11" fill="${c.trim || '#D6AD58'}"/>`;
      }
      if (c.trim) {
        s += `<path d="M${CX - 150 - flare},${len} L${CX + 150 + flare},${len}" stroke="${c.trim}" stroke-width="26"/>`;
        s += `<path d="M${CX},${SHOULDER_Y} L${CX},${len}" stroke="${c.trim}" stroke-width="10" opacity="0.7"/>`;
      }
      break;
    case 'blouse':
      s += `<path d="M${CX - 80},${SHOULDER_Y - 15} Q${CX},${SHOULDER_Y + 90} ${CX + 80},${SHOULDER_Y - 15}" fill="${c.skin}"/>`;
      break;
    case 'disco':
      s += `<path d="M${CX - 70},${SHOULDER_Y - 15} L${CX},${SHOULDER_Y + 320} L${CX + 70},${SHOULDER_Y - 15} Z" fill="${c.shirt || '#111014'}"/>`;
      s += `<path d="M${CX - 70},${SHOULDER_Y - 15} L${CX - 190},${SHOULDER_Y + 60} L${CX - 40},${SHOULDER_Y + 90} Z" fill="${c.shirt || '#111014'}"/>`;
      s += `<path d="M${CX + 70},${SHOULDER_Y - 15} L${CX + 190},${SHOULDER_Y + 60} L${CX + 40},${SHOULDER_Y + 90} Z" fill="${c.shirt || '#111014'}"/>`;
      s += sparkles(CX, (SHOULDER_Y + len) / 2, 150, (len - SHOULDER_Y) / 2.2, '#FFF5E6', 30, 3);
      break;
    case 'tee':
      s += `<path d="M${CX - 60},${SHOULDER_Y - 15} Q${CX},${SHOULDER_Y + 40} ${CX + 60},${SHOULDER_Y - 15}" fill="${c.skin}"/>`;
      if (c.print) s += `<circle cx="${CX}" cy="${SHOULDER_Y + 200}" r="70" fill="${c.print}"/><circle cx="${CX}" cy="${SHOULDER_Y + 200}" r="35" fill="${c.top}"/>`;
      break;
    default:
      break;
  }
  if (c.belt) s += `<rect x="${CX - 155}" y="${WAIST_Y - 20}" width="310" height="44" fill="${c.belt}"/><rect x="${CX - 30}" y="${WAIST_Y - 25}" width="60" height="54" rx="8" fill="#D6AD58"/>`;
  return s;
}

function sash(c) {
  // Draped stole/pallu/dupatta: from left shoulder across to right hip and flowing out.
  return `<path d="M${CX - 190},${SHOULDER_Y - 10} Q${CX - 60},${SHOULDER_Y - 40} ${CX + 20},${SHOULDER_Y + 10} L${CX + 200},${WAIST_Y + 40} Q${CX + 120},${WAIST_Y + 110} ${CX + 70},${WAIST_Y + 60} L${CX - 140},${SHOULDER_Y + 120} Z" fill="${c.sash}" opacity="0.95"/>` +
    `<path d="M${CX - 190},${SHOULDER_Y - 10} Q${CX - 330},${SHOULDER_Y + 450} ${CX - 420},${WAIST_Y + 420} L${CX - 330},${WAIST_Y + 470} Q${CX - 250},${SHOULDER_Y + 450} ${CX - 140},${SHOULDER_Y + 120} Z" fill="${shade(c.sash, -0.08)}" opacity="0.95"/>` +
    (c.sashBorder ? `<path d="M${CX + 200},${WAIST_Y + 40} Q${CX + 120},${WAIST_Y + 110} ${CX + 70},${WAIST_Y + 60}" stroke="${c.sashBorder}" stroke-width="16" fill="none"/><path d="M${CX - 420},${WAIST_Y + 420} L${CX - 330},${WAIST_Y + 470}" stroke="${c.sashBorder}" stroke-width="16"/>` : '');
}

function cape(c) {
  return `<path d="M${CX - 190},${SHOULDER_Y - 10} Q${CX - 420},${WAIST_Y + 300} ${CX - 470},${FOOT_Y - 60} Q${CX},${FOOT_Y + 10} ${CX + 470},${FOOT_Y - 60} Q${CX + 420},${WAIST_Y + 300} ${CX + 190},${SHOULDER_Y - 10} Z" fill="${c.cape}"/>` +
    `<path d="M${CX - 175},${SHOULDER_Y} Q${CX - 360},${WAIST_Y + 300} ${CX - 400},${FOOT_Y - 90} L${CX + 400},${FOOT_Y - 90} Q${CX + 360},${WAIST_Y + 300} ${CX + 175},${SHOULDER_Y} Z" fill="${c.capeLining || shade(c.cape, 0.15)}" opacity="0.6"/>`;
}

function head(c) {
  const hx = CX;
  const hy = 330;
  let back = '';
  let front = '';
  const hair = c.hairColor || '#1D1414';
  switch (c.hair) {
    case 'long':
      back += `<path d="M${hx - 150},${hy - 40} Q${hx - 190},${hy + 260} ${hx - 150},${SHOULDER_Y + 180} L${hx + 150},${SHOULDER_Y + 180} Q${hx + 190},${hy + 260} ${hx + 150},${hy - 40} Z" fill="${hair}"/>`;
      front += `<path d="M${hx - 135},${hy - 10} Q${hx - 140},${hy - 165} ${hx},${hy - 165} Q${hx + 150},${hy - 165} ${hx + 138},${hy - 10} Q${hx + 60},${hy - 120} ${hx - 20},${hy - 105} Q${hx - 90},${hy - 85} ${hx - 135},${hy - 10} Z" fill="${hair}"/>`;
      break;
    case 'bun':
      back += `<circle cx="${hx + 20}" cy="${hy - 150}" r="70" fill="${hair}"/>`;
      front += `<path d="M${hx - 133},${hy - 5} Q${hx - 135},${hy - 160} ${hx},${hy - 160} Q${hx + 135},${hy - 160} ${hx + 133},${hy - 5} Q${hx + 40},${hy - 110} ${hx - 133},${hy - 5} Z" fill="${hair}"/>`;
      if (c.flower) front += `<circle cx="${hx + 95}" cy="${hy - 170}" r="22" fill="${c.flower}"/><circle cx="${hx + 60}" cy="${hy - 190}" r="18" fill="${c.flower}"/><circle cx="${hx + 120}" cy="${hy - 135}" r="18" fill="${c.flower}"/>`;
      break;
    case 'braid':
      back += `<path d="M${hx - 140},${hy - 20} Q${hx - 170},${hy + 120} ${hx - 130},${hy + 160} L${hx + 130},${hy + 160} Q${hx + 170},${hy + 120} ${hx + 140},${hy - 20} Z" fill="${hair}"/>`;
      for (let i = 0; i < 6; i++) back += `<ellipse cx="${hx + 150 + (i % 2) * 14}" cy="${hy + 140 + i * 80}" rx="40" ry="50" fill="${hair}"/>`;
      front += `<path d="M${hx - 133},${hy - 5} Q${hx - 135},${hy - 160} ${hx},${hy - 160} Q${hx + 135},${hy - 160} ${hx + 133},${hy - 5} Q${hx},${hy - 120} ${hx - 133},${hy - 5} Z" fill="${hair}"/>`;
      break;
    case 'quiff':
      front += `<path d="M${hx - 128},${hy - 20} Q${hx - 150},${hy - 150} ${hx - 40},${hy - 180} Q${hx + 60},${hy - 250} ${hx + 150},${hy - 150} Q${hx + 140},${hy - 60} ${hx + 128},${hy - 25} Q${hx + 40},${hy - 110} ${hx - 128},${hy - 20} Z" fill="${hair}"/>`;
      break;
    case 'curly':
      for (let i = 0; i < 9; i++) {
        const a = Math.PI * (1.05 + (i / 8) * 0.9);
        front += `<circle cx="${(hx + Math.cos(a) * 125).toFixed(0)}" cy="${(hy - 30 + Math.sin(a) * 125).toFixed(0)}" r="52" fill="${hair}"/>`;
      }
      break;
    case 'short':
      front += `<path d="M${hx - 128},${hy - 10} Q${hx - 135},${hy - 165} ${hx},${hy - 165} Q${hx + 135},${hy - 165} ${hx + 128},${hy - 10} Q${hx + 60},${hy - 100} ${hx - 128},${hy - 10} Z" fill="${hair}"/>`;
      break;
    case 'slick':
      front += `<path d="M${hx - 128},${hy - 30} Q${hx - 125},${hy - 160} ${hx},${hy - 162} Q${hx + 130},${hy - 160} ${hx + 128},${hy - 30} Q${hx + 20},${hy - 140} ${hx - 128},${hy - 30} Z" fill="${hair}"/>`;
      front += `<path d="M${hx - 60},${hy - 150} Q${hx + 20},${hy - 120} ${hx + 100},${hy - 120}" stroke="${shade(hair, 0.25)}" stroke-width="8" fill="none"/>`;
      break;
    case 'bald':
      front += `<path d="M${hx - 128},${hy + 10} Q${hx - 140},${hy - 40} ${hx - 120},${hy - 60}" stroke="${hair}" stroke-width="26" fill="none" stroke-linecap="round"/><path d="M${hx + 128},${hy + 10} Q${hx + 140},${hy - 40} ${hx + 120},${hy - 60}" stroke="${hair}" stroke-width="26" fill="none" stroke-linecap="round"/>`;
      break;
    default:
      break;
  }

  let face = `<rect x="${hx - 45}" y="${hy + 90}" width="90" height="110" fill="${shade(c.skin, -0.06)}"/>`;
  face += `<ellipse cx="${hx}" cy="${hy}" rx="128" ry="145" fill="${c.skin}"/>`;
  face += `<ellipse cx="${hx - 128}" cy="${hy + 15}" rx="20" ry="32" fill="${c.skin}"/><ellipse cx="${hx + 128}" cy="${hy + 15}" rx="20" ry="32" fill="${c.skin}"/>`;
  if (c.earrings) face += `<circle cx="${hx - 132}" cy="${hy + 62}" r="16" fill="${c.earrings}"/><circle cx="${hx + 132}" cy="${hy + 62}" r="16" fill="${c.earrings}"/>`;
  if (c.sunglasses) {
    face += `<path d="M${hx - 118},${hy - 20} L${hx + 118},${hy - 20}" stroke="#111014" stroke-width="14"/>`;
    face += `<rect x="${hx - 112}" y="${hy - 28}" width="94" height="62" rx="24" fill="${c.sunglasses}"/><rect x="${hx + 18}" y="${hy - 28}" width="94" height="62" rx="24" fill="${c.sunglasses}"/>`;
    face += `<path d="M${hx - 95},${hy - 15} L${hx - 60},${hy - 15}" stroke="#FFF5E6" stroke-width="7" opacity="0.6" stroke-linecap="round"/>`;
  } else if (c.visor) {
    face += `<path d="M${hx - 135},${hy - 30} L${hx + 135},${hy - 30} L${hx + 120},${hy + 30} L${hx - 120},${hy + 30} Z" fill="${c.visor}" opacity="0.92"/>`;
    face += `<path d="M${hx - 110},${hy - 12} L${hx + 60},${hy - 12}" stroke="#FFF5E6" stroke-width="8" opacity="0.7" stroke-linecap="round"/>`;
  } else {
    const ey = hy - 5;
    if (c.lashes) {
      face += `<path d="M${hx - 72},${ey - 18} l-12,-12 M${hx - 52},${ey - 22} l-4,-14 M${hx + 72},${ey - 18} l12,-12 M${hx + 52},${ey - 22} l4,-14" stroke="#1D1414" stroke-width="6" stroke-linecap="round"/>`;
    }
    face += `<ellipse cx="${hx - 50}" cy="${ey}" rx="17" ry="22" fill="#1D1414"/><ellipse cx="${hx + 50}" cy="${ey}" rx="17" ry="22" fill="#1D1414"/>`;
    face += `<circle cx="${hx - 44}" cy="${ey - 8}" r="6" fill="#FFF5E6"/><circle cx="${hx + 56}" cy="${ey - 8}" r="6" fill="#FFF5E6"/>`;
    if (c.monocle) face += `<circle cx="${hx + 50}" cy="${ey}" r="42" fill="none" stroke="#D6AD58" stroke-width="9"/><path d="M${hx + 92},${ey + 5} Q${hx + 120},${ey + 120} ${hx + 90},${ey + 200}" stroke="#D6AD58" stroke-width="5" fill="none"/>`;
  }
  const browTilt = c.villain ? 18 : -6;
  if (!c.sunglasses && !c.visor) {
    face += `<path d="M${hx - 85},${hy - 55 - browTilt / 2} L${hx - 20},${hy - 55 + browTilt}" stroke="${c.browColor || '#1D1414'}" stroke-width="13" stroke-linecap="round"/>`;
    face += `<path d="M${hx + 85},${hy - 55 - browTilt / 2} L${hx + 20},${hy - 55 + browTilt}" stroke="${c.browColor || '#1D1414'}" stroke-width="13" stroke-linecap="round"/>`;
  }
  face += `<path d="M${hx},${hy + 20} Q${hx - 14},${hy + 50} ${hx + 6},${hy + 55}" stroke="${shade(c.skin, -0.2)}" stroke-width="7" fill="none" stroke-linecap="round"/>`;
  if (c.bindi) face += `<circle cx="${hx}" cy="${hy - 72}" r="11" fill="${c.bindi}"/>`;
  if (c.blush !== false) face += `<ellipse cx="${hx - 80}" cy="${hy + 50}" rx="26" ry="15" fill="#E5737A" opacity="0.35"/><ellipse cx="${hx + 80}" cy="${hy + 50}" rx="26" ry="15" fill="#E5737A" opacity="0.35"/>`;
  if (c.mustache) {
    face += `<path d="M${hx - 70},${hy + 82} Q${hx - 35},${hy + 55} ${hx},${hy + 72} Q${hx + 35},${hy + 55} ${hx + 70},${hy + 82} Q${hx + 35},${hy + 82} ${hx},${hy + 80} Q${hx - 35},${hy + 82} ${hx - 70},${hy + 82} Z" fill="${c.mustacheColor || c.hairColor || '#1D1414'}"/>`;
    if (c.mustache === 'curl') face += `<path d="M${hx - 70},${hy + 82} q-30,-5 -25,-35 M${hx + 70},${hy + 82} q30,-5 25,-35" stroke="${c.hairColor || '#1D1414'}" stroke-width="10" fill="none" stroke-linecap="round"/>`;
  }
  const smile = c.villain
    ? `<path d="M${hx - 45},${hy + 105} Q${hx + 10},${hy + 120} ${hx + 50},${hy + 92}" stroke="#5A1E22" stroke-width="10" fill="none" stroke-linecap="round"/>`
    : c.grin
      ? `<path d="M${hx - 55},${hy + 92} Q${hx},${hy + 160} ${hx + 55},${hy + 92} Z" fill="#5A1E22"/><path d="M${hx - 45},${hy + 96} L${hx + 45},${hy + 96} L${hx + 38},${hy + 112} L${hx - 38},${hy + 112} Z" fill="#FFF5E6"/>`
      : `<path d="M${hx - 45},${hy + 98} Q${hx},${hy + 135} ${hx + 45},${hy + 98}" stroke="${c.lips || '#7A2A30'}" stroke-width="11" fill="none" stroke-linecap="round"/>`;
  face += smile;
  if (c.beard) face += `<path d="M${hx - 125},${hy + 30} Q${hx - 110},${hy + 175} ${hx},${hy + 185} Q${hx + 110},${hy + 175} ${hx + 125},${hy + 30} Q${hx + 100},${hy + 140} ${hx},${hy + 145} Q${hx - 100},${hy + 140} ${hx - 125},${hy + 30} Z" fill="${c.hairColor || '#1D1414'}"/>`;

  let top = '';
  if (c.turban) {
    top += `<path d="M${hx - 150},${hy - 40} Q${hx - 160},${hy - 230} ${hx},${hy - 235} Q${hx + 160},${hy - 230} ${hx + 150},${hy - 40} Q${hx},${hy - 100} ${hx - 150},${hy - 40} Z" fill="${c.turban}"/>`;
    top += `<path d="M${hx - 145},${hy - 70} Q${hx},${hy - 210} ${hx + 140},${hy - 150}" stroke="${shade(c.turban, -0.15)}" stroke-width="18" fill="none"/>`;
    top += `<path d="M${hx - 140},${hy - 120} Q${hx + 20},${hy - 250} ${hx + 120},${hy - 210}" stroke="${shade(c.turban, -0.15)}" stroke-width="14" fill="none"/>`;
    top += `<circle cx="${hx}" cy="${hy - 150}" r="26" fill="${c.jewel || '#A82935'}" stroke="#D6AD58" stroke-width="10"/>`;
    top += `<path d="M${hx},${hy - 176} Q${hx + 30},${hy - 260} ${hx + 70},${hy - 290}" stroke="#FFF5E6" stroke-width="16" fill="none" stroke-linecap="round"/>`;
  }
  if (c.crown) {
    top += `<path d="M${hx - 100},${hy - 135} L${hx - 110},${hy - 235} L${hx - 55},${hy - 180} L${hx},${hy - 260} L${hx + 55},${hy - 180} L${hx + 110},${hy - 235} L${hx + 100},${hy - 135} Z" fill="#D6AD58" stroke="#9E7A30" stroke-width="6"/>`;
    top += `<circle cx="${hx}" cy="${hy - 170}" r="16" fill="#A82935"/><circle cx="${hx - 60}" cy="${hy - 160}" r="10" fill="#2E8B57"/><circle cx="${hx + 60}" cy="${hy - 160}" r="10" fill="#2E8B57"/>`;
  }
  if (c.maangTikka) top += `<path d="M${hx},${hy - 150} L${hx},${hy - 95}" stroke="#D6AD58" stroke-width="6"/><circle cx="${hx}" cy="${hy - 85}" r="16" fill="#D6AD58"/><circle cx="${hx}" cy="${hy - 85}" r="7" fill="#A82935"/>`;
  if (c.hat === 'fedora') {
    top += `<ellipse cx="${hx}" cy="${hy - 115}" rx="210" ry="40" fill="${c.hatColor || '#2A2024'}"/>`;
    top += `<path d="M${hx - 125},${hy - 115} Q${hx - 130},${hy - 270} ${hx},${hy - 250} Q${hx + 130},${hy - 270} ${hx + 125},${hy - 115} Z" fill="${c.hatColor || '#2A2024'}"/>`;
    top += `<rect x="${hx - 125}" y="${hy - 160}" width="250" height="30" fill="${c.hatBand || '#A82935'}"/>`;
  }
  if (c.headband) top += `<path d="M${hx - 132},${hy - 60} Q${hx},${hy - 110} ${hx + 132},${hy - 60}" stroke="${c.headband}" stroke-width="30" fill="none"/><path d="M${hx + 125},${hy - 60} q70,10 90,70 M${hx + 125},${hy - 60} q80,-10 110,40" stroke="${c.headband}" stroke-width="22" fill="none" stroke-linecap="round"/>`;
  if (c.sehra) {
    for (let i = -5; i <= 5; i++) top += `<path d="M${hx + i * 26},${hy - 140} L${hx + i * 26},${hy + 120 - Math.abs(i) * 12}" stroke="#FFF5E6" stroke-width="7" stroke-dasharray="4 14" stroke-linecap="round" opacity="0.85"/>`;
  }
  return { back, face: face + front + top };
}

function necklace(c) {
  if (!c.necklace) return '';
  return `<path d="M${CX - 75},${SHOULDER_Y - 10} Q${CX},${SHOULDER_Y + 120} ${CX + 75},${SHOULDER_Y - 10}" stroke="${c.necklace}" stroke-width="16" fill="none"/>` +
    `<circle cx="${CX}" cy="${SHOULDER_Y + 72}" r="20" fill="${c.necklace}"/><circle cx="${CX}" cy="${SHOULDER_Y + 72}" r="9" fill="#A82935"/>`;
}

function prop(c, hands) {
  if (!c.prop) return '';
  const h = hands[c.propHand === 'L' ? 'L' : 'R'];
  switch (c.prop) {
    case 'umbrella':
      return `<path d="M${h[0]},${h[1] + 40} L${h[0]},${h[1] - 320}" stroke="#3A2A20" stroke-width="16"/>` +
        `<path d="M${h[0] - 330},${h[1] - 280} Q${h[0]},${h[1] - 600} ${h[0] + 330},${h[1] - 280} Q${h[0] + 245},${h[1] - 320} ${h[0] + 165},${h[1] - 280} Q${h[0] + 82},${h[1] - 320} ${h[0]},${h[1] - 280} Q${h[0] - 82},${h[1] - 320} ${h[0] - 165},${h[1] - 280} Q${h[0] - 245},${h[1] - 320} ${h[0] - 330},${h[1] - 280} Z" fill="${c.propColor || '#111014'}"/>`;
    case 'rose':
      return `<path d="M${h[0]},${h[1] + 30} L${h[0] + 20},${h[1] - 150}" stroke="#2E7D46" stroke-width="10"/><circle cx="${h[0] + 22}" cy="${h[1] - 170}" r="36" fill="#C2253A"/><circle cx="${h[0] + 22}" cy="${h[1] - 172}" r="18" fill="#8E1A2B"/>`;
    case 'mic':
      return `<rect x="${h[0] - 16}" y="${h[1] - 150}" width="32" height="170" rx="14" fill="#2A2024"/><circle cx="${h[0]}" cy="${h[1] - 170}" r="44" fill="#BDB4B1"/><path d="M${h[0] - 40},${h[1] - 180} h80 M${h[0] - 40},${h[1] - 160} h80" stroke="#8D8380" stroke-width="6"/>`;
    case 'dandiya':
      return `<path d="M${h[0] - 20},${h[1] + 90} L${h[0] + 30},${h[1] - 200}" stroke="#D6AD58" stroke-width="20" stroke-linecap="round"/><path d="M${h[0] - 12},${h[1] + 40} L${h[0] - 5},${h[1]} M${h[0] + 15},${h[1] - 120} L${h[0] + 20},${h[1] - 150}" stroke="#A82935" stroke-width="22"/>`;
    case 'garland':
      return `<path d="M${hands.L[0]},${hands.L[1]} Q${CX},${hands.L[1] + 260} ${hands.R[0]},${hands.R[1]}" stroke="#F29F1D" stroke-width="40" fill="none" stroke-dasharray="1 38" stroke-linecap="round"/>` +
        `<path d="M${hands.L[0]},${hands.L[1]} Q${CX},${hands.L[1] + 260} ${hands.R[0]},${hands.R[1]}" stroke="#E2562B" stroke-width="22" fill="none" stroke-dasharray="1 38" stroke-dashoffset="19" stroke-linecap="round"/>`;
    case 'briefcase':
      return `<rect x="${h[0] - 95}" y="${h[1] + 20}" width="190" height="140" rx="16" fill="#4A2E22"/><path d="M${h[0] - 35},${h[1] + 20} v-25 h70 v25" stroke="#2A1810" stroke-width="12" fill="none"/><rect x="${h[0] - 15}" y="${h[1] + 70}" width="30" height="22" fill="#D6AD58"/>`;
    case 'clapper':
      return `<g transform="rotate(-15 ${h[0]} ${h[1]})"><rect x="${h[0] - 110}" y="${h[1] - 60}" width="220" height="150" rx="10" fill="#111014"/><rect x="${h[0] - 110}" y="${h[1] - 110}" width="220" height="45" fill="#FFF5E6"/>${[0, 1, 2, 3].map((i) => `<path d="M${h[0] - 95 + i * 55},${h[1] - 110} l30,45" stroke="#111014" stroke-width="18"/>`).join('')}<path d="M${h[0] - 80},${h[1]} h160 M${h[0] - 80},${h[1] + 45} h120" stroke="#BDB4B1" stroke-width="8"/></g>`;
    case 'tray':
      return `<ellipse cx="${h[0]}" cy="${h[1] - 20}" rx="120" ry="26" fill="#BDB4B1"/><path d="M${h[0] - 60},${h[1] - 40} q10,-90 30,0 M${h[0] + 10},${h[1] - 40} q10,-110 30,0" stroke="#FFF5E6" stroke-width="22" fill="none"/>`;
    default:
      return '';
  }
}

function robot(c) {
  const body = c.top;
  const accent = c.accent;
  let s = '';
  s += `<rect x="${CX - 150}" y="${SHOULDER_Y + 700}" width="110" height="${FOOT_Y - SHOULDER_Y - 740}" rx="30" fill="${shade(body, -0.1)}"/><rect x="${CX + 40}" y="${SHOULDER_Y + 700}" width="110" height="${FOOT_Y - SHOULDER_Y - 740}" rx="30" fill="${shade(body, -0.1)}"/>`;
  s += `<circle cx="${CX - 95}" cy="${SHOULDER_Y + 1000}" r="62" fill="${accent}"/><circle cx="${CX + 95}" cy="${SHOULDER_Y + 1000}" r="62" fill="${accent}"/>`;
  s += `<rect x="${CX - 175}" y="${FOOT_Y - 70}" width="160" height="70" rx="26" fill="#2A2024"/><rect x="${CX + 15}" y="${FOOT_Y - 70}" width="160" height="70" rx="26" fill="#2A2024"/>`;
  s += `<rect x="${CX - 250}" y="${SHOULDER_Y + 60}" width="500" height="560" rx="70" fill="${body}"/>`;
  s += `<rect x="${CX - 170}" y="${SHOULDER_Y + 150}" width="340" height="240" rx="30" fill="#111014"/>`;
  s += `<path d="M${CX - 120},${SHOULDER_Y + 300} q60,-120 120,0 t120,0" stroke="${accent}" stroke-width="14" fill="none"/>`;
  s += `<circle cx="${CX - 110}" cy="${SHOULDER_Y + 480}" r="34" fill="${accent}"/><circle cx="${CX}" cy="${SHOULDER_Y + 480}" r="34" fill="#D6AD58"/><circle cx="${CX + 110}" cy="${SHOULDER_Y + 480}" r="34" fill="#A82935"/>`;
  s += `<rect x="${CX - 160}" y="${SHOULDER_Y + 620}" width="320" height="160" rx="40" fill="${shade(body, -0.06)}"/>`;
  // arms
  s += `<path d="M${CX - 250},${SHOULDER_Y + 130} L${CX - 390},${SHOULDER_Y - 60} L${CX - 420},${SHOULDER_Y - 230}" stroke="${shade(body, -0.1)}" stroke-width="90" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  s += `<circle cx="${CX - 420}" cy="${SHOULDER_Y - 260}" r="62" fill="${accent}"/>`;
  s += `<path d="M${CX + 250},${SHOULDER_Y + 130} L${CX + 360},${SHOULDER_Y + 360} L${CX + 330},${SHOULDER_Y + 560}" stroke="${shade(body, -0.1)}" stroke-width="90" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  s += `<circle cx="${CX + 330}" cy="${SHOULDER_Y + 590}" r="62" fill="${accent}"/>`;
  // head
  s += `<rect x="${CX - 40}" y="${SHOULDER_Y}" width="80" height="80" fill="#2A2024"/>`;
  s += `<rect x="${CX - 210}" y="${130}" width="420" height="400" rx="90" fill="${body}"/>`;
  s += `<rect x="${CX - 165}" y="${210}" width="330" height="200" rx="60" fill="#111014"/>`;
  s += `<ellipse cx="${CX - 70}" cy="${300}" rx="42" ry="50" fill="${accent}"/><ellipse cx="${CX + 70}" cy="${300}" rx="42" ry="50" fill="${accent}"/>`;
  s += `<circle cx="${CX - 58}" cy="${285}" r="13" fill="#FFF5E6"/><circle cx="${CX + 82}" cy="${285}" r="13" fill="#FFF5E6"/>`;
  s += `<path d="M${CX - 60},${370} Q${CX},${400} ${CX + 60},${370}" stroke="${accent}" stroke-width="12" fill="none" stroke-linecap="round"/>`;
  s += `<path d="M${CX},${130} L${CX},${50}" stroke="#BDB4B1" stroke-width="14"/><circle cx="${CX}" cy="${40}" r="28" fill="#A82935"/>`;
  s += `<ellipse cx="${CX - 225}" cy="${330}" rx="28" ry="60" fill="#D6AD58"/><ellipse cx="${CX + 225}" cy="${330}" rx="28" ry="60" fill="#D6AD58"/>`;
  return s;
}

export function characterSvg(c) {
  const skin = SKIN[c.skinTone] || c.skinTone || SKIN.wheat;
  const cfg = { ...c, skin };
  let body = '';
  if (c.kind === 'robot') {
    body = robot(cfg);
  } else {
    const L = arm('L', c.armL || 'down', cfg);
    const R = arm('R', c.armR || 'down', cfg);
    const h = head(cfg);
    if (c.cape) body += cape(cfg);
    body += h.back;
    if (c.skirt) {
      // feet peek out under skirts
      body += `<ellipse cx="${CX - 90}" cy="${FOOT_Y - 10}" rx="70" ry="32" fill="${c.shoes || '#A82935'}"/><ellipse cx="${CX + 90}" cy="${FOOT_Y - 10}" rx="70" ry="32" fill="${c.shoes || '#A82935'}"/>`;
      body += flaredSkirt(cfg);
    } else {
      body += legs(cfg);
    }
    body += torso(cfg);
    body += necklace(cfg);
    if (c.sash) body += sash(cfg);
    body += L.svg + R.svg;
    body += h.face;
    body += prop(cfg, { L: L.hand, R: R.hand });
  }
  const outline = c.outline || '#FFF5E6';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-300 -200 1600 2200" width="1600" height="2200">
<defs><filter id="o" x="-10%" y="-10%" width="120%" height="120%">
<feMorphology in="SourceAlpha" operator="dilate" radius="12" result="d"/>
<feFlood flood-color="${outline}"/><feComposite in2="d" operator="in" result="s"/>
<feMerge><feMergeNode in="s"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
<g filter="url(#o)">${body}</g></svg>`;
}

// ---- The demo cast. All names and designs are original to this project. ----
export const CAST = [
  { id: 'cyber-hero', name: 'Cyber Hero', category: 'futuristic', defaultPosition: 'left',
    skinTone: 'medium', hair: 'quiff', hairColor: '#1D1414', topStyle: 'jacket', top: '#1E2A44', shirt: '#2AD4E0', sleeveColor: '#1E2A44', bottom: 'slim', pants: '#14141C', visor: '#2AD4E0', armL: 'hip', armR: 'point', belt: '#2AD4E0', shoes: '#2AD4E0', outline: '#2AD4E0' },
  { id: 'monsoon-hero', name: 'Monsoon Hero', category: 'action', defaultPosition: 'left',
    skinTone: 'wheat', hair: 'slick', topStyle: 'jacket', top: '#3B2A24', shirt: '#FFF5E6', bottom: 'trousers', pants: '#25303D', sunglasses: '#111014', armL: 'down', armR: 'hip', stance: 70, mustache: true },
  { id: 'rooftop-ranger', name: 'Rooftop Ranger', category: 'action', defaultPosition: 'right',
    skinTone: 'tan', hair: 'curly', topStyle: 'tee', top: '#A82935', print: '#D6AD58', sleeve: 'short', bottom: 'trousers', pants: '#2B2B33', headband: '#111014', armL: 'out', armR: 'up', stance: 90, beard: true },
  { id: 'chiffon-heroine', name: 'Chiffon Heroine', category: 'romance', defaultPosition: 'right',
    skinTone: 'wheat', hair: 'long', topStyle: 'blouse', top: '#B8336A', sleeve: 'short', skirt: '#F2A3C4', border: '#D6AD58', sash: '#F7C6DA', sashBorder: '#D6AD58', bindi: '#A82935', earrings: '#D6AD58', bangles: true, armL: 'down', armR: 'heart', lashes: true, lips: '#A82935', shoes: '#D6AD58' },
  { id: 'rain-song-lover', name: 'Rain Song Lover', category: 'romance', defaultPosition: 'left',
    skinTone: 'medium', hair: 'short', topStyle: 'kurta', top: '#F4EBD8', trim: '#3A6EA5', topLength: 1250, topFlare: 30, bottom: 'slim', pants: '#E9DFC9', armL: 'down', armR: 'hold', prop: 'umbrella', propColor: '#111014' },
  { id: 'disco-star', name: 'Disco Star', category: 'dance', defaultPosition: 'center',
    skinTone: 'light', hair: 'curly', hairColor: '#2A1A14', topStyle: 'disco', top: '#D6AD58', shirt: '#111014', bottom: 'bellbottom', pants: '#FFF5E6', armL: 'down', armR: 'up', stance: 60, grin: true, shoes: '#D6AD58' },
  { id: 'garba-queen', name: 'Garba Queen', category: 'dance', defaultPosition: 'right',
    skinTone: 'tan', hair: 'braid', topStyle: 'blouse', top: '#1F7A6B', sleeve: 'short', skirt: '#E2562B', skirtWidth: 470, border: '#D6AD58', sequins: '#FFF5E6', sash: '#F29F1D', sashBorder: '#A82935', bindi: '#A82935', earrings: '#D6AD58', necklace: '#D6AD58', bangles: true, armL: 'up', armR: 'out', prop: 'dandiya', propHand: 'R', lashes: true, grin: true },
  { id: 'retro-crooner', name: 'Retro Crooner', category: 'retro', defaultPosition: 'left',
    skinTone: 'wheat', hair: 'quiff', topStyle: 'suit', top: '#C46B2C', shirt: '#F4D9A8', tie: '#5B2C1A', bottom: 'bellbottom', pants: '#C46B2C', mustache: true, armL: 'down', armR: 'hold', prop: 'mic' },
  { id: 'vintage-diva', name: 'Vintage Diva', category: 'retro', defaultPosition: 'right',
    skinTone: 'light', hair: 'bun', flower: '#FFF5E6', topStyle: 'blouse', top: '#2C6E63', sleeve: 'short', skirt: '#3E9C8C', skirtWidth: 300, border: '#FFF5E6', sunglasses: '#5B2C1A', earrings: '#FFF5E6', armL: 'hip', armR: 'wave', lips: '#A82935' },
  { id: 'maharaja', name: 'The Maharaja', category: 'royal', defaultPosition: 'left',
    skinTone: 'medium', hair: 'short', topStyle: 'sherwani', top: '#641B2D', trim: '#D6AD58', topLength: 1350, topFlare: 50, bottom: 'slim', pants: '#FFF5E6', turban: '#E9B949', jewel: '#2E8B57', mustache: 'curl', necklace: '#D6AD58', armL: 'hip', armR: 'chest', shoes: '#D6AD58', cape: '#3A0F1B', capeLining: '#D6AD58' },
  { id: 'rani', name: 'The Rani', category: 'royal', defaultPosition: 'right',
    skinTone: 'deep', hair: 'long', crown: true, topStyle: 'blouse', top: '#4B2A86', sleeve: 'short', skirt: '#6E40C9', border: '#D6AD58', sash: '#D6AD58', bindi: '#A82935', earrings: '#D6AD58', necklace: '#D6AD58', bangles: true, armL: 'down', armR: 'hip', lashes: true, lips: '#7A2A30' },
  { id: 'shadow-baron', name: 'Shadow Baron', category: 'villains', defaultPosition: 'right',
    skinTone: 'light', hair: 'bald', hairColor: '#4A4040', topStyle: 'suit', top: '#1A1A22', shirt: '#A82935', tie: '#111014', bottom: 'trousers', pants: '#1A1A22', monocle: true, villain: true, mustache: 'curl', mustacheColor: '#4A4040', armL: 'chest', armR: 'out', cape: '#111014', capeLining: '#A82935', outline: '#A82935', blush: false },
  { id: 'smuggler-boss', name: 'Smuggler Boss', category: 'villains', defaultPosition: 'left',
    skinTone: 'tan', hair: 'slick', topStyle: 'suit', top: '#F4F0E8', shirt: '#111014', tie: '#D6AD58', bottom: 'trousers', pants: '#F4F0E8', hat: 'fedora', hatColor: '#F4F0E8', hatBand: '#111014', sunglasses: '#111014', villain: true, beard: true, armL: 'down', armR: 'hold', prop: 'briefcase', propHand: 'L', shoes: '#FFF5E6', blush: false },
  { id: 'comic-uncle', name: 'Chacha Chuckles', category: 'comedy', defaultPosition: 'right',
    skinTone: 'wheat', hair: 'bald', hairColor: '#8D8380', topStyle: 'tee', top: '#F2C230', print: '#2E8B57', sleeve: 'short', bottom: 'dhoti', pants: '#FFF5E6', mustache: true, mustacheColor: '#8D8380', grin: true, armL: 'wave', armR: 'hip', topFlare: 40, stance: 30 },
  { id: 'tapori-sidekick', name: 'Bindaas Buddy', category: 'comedy', defaultPosition: 'left',
    skinTone: 'deep', hair: 'curly', topStyle: 'jacket', top: '#2E8B57', shirt: '#F29F1D', sleeve: 'short', bottom: 'slim', pants: '#3A6EA5', headband: '#F29F1D', grin: true, armL: 'point', armR: 'hip', stance: 60 },
  { id: 'groom', name: 'Dulha Raja', category: 'wedding', defaultPosition: 'left',
    skinTone: 'medium', hair: 'short', topStyle: 'sherwani', top: '#F4E3C3', trim: '#D6AD58', topLength: 1350, topFlare: 50, bottom: 'slim', pants: '#F4E3C3', turban: '#C2253A', jewel: '#D6AD58', sehra: true, armL: 'hold', armR: 'hold', prop: 'garland', shoes: '#D6AD58' },
  { id: 'bride', name: 'Dulhan Diva', category: 'wedding', defaultPosition: 'right',
    skinTone: 'light', hair: 'bun', flower: '#FFF5E6', maangTikka: true, topStyle: 'blouse', top: '#A82935', sleeve: 'long', sleeveColor: '#A82935', cuff: '#D6AD58', skirt: '#C2253A', skirtWidth: 460, border: '#D6AD58', sequins: '#D6AD58', sash: '#E85A6B', sashBorder: '#D6AD58', bindi: '#A82935', necklace: '#D6AD58', earrings: '#D6AD58', armL: 'chest', armR: 'down', lashes: true, lips: '#A82935' },
  { id: 'robo-dost', name: 'Robo Dost', category: 'futuristic', defaultPosition: 'right', kind: 'robot', top: '#D9DEE6', accent: '#2AD4E0', outline: '#2AD4E0' },
  { id: 'premiere-director', name: 'Premiere Director', category: 'blockbuster', defaultPosition: 'left',
    skinTone: 'deep', hair: 'short', hairColor: '#8D8380', topStyle: 'suit', top: '#111014', shirt: '#FFF5E6', tie: '#D6AD58', bottom: 'trousers', pants: '#111014', beard: true, armL: 'down', armR: 'hold', prop: 'clapper', sunglasses: '#2A2024' },
  { id: 'red-carpet-star', name: 'Red Carpet Star', category: 'blockbuster', defaultPosition: 'right',
    skinTone: 'medium', hair: 'long', hairColor: '#3B1E14', topStyle: 'blouse', top: '#D6AD58', sleeve: 'none', skirt: '#D6AD58', skirtWidth: 320, sequins: '#FFF5E6', earrings: '#FFF5E6', necklace: '#FFF5E6', armL: 'hip', armR: 'wave', lashes: true, lips: '#A82935', sunglasses: '#111014' },
];
