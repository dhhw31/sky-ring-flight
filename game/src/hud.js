// HUD and screens: big readable ALT / SPD / HDG tapes, compass strip,
// score + rings + timer, a lit instrument panel (attitude ball, altimeter,
// airspeed gauge, throttle), a course minimap, popups and title/end cards.

import { W, H } from './render.js';
import { COURSE } from './world.js';

const PANEL = 'rgba(13,26,42,.78)';
const EDGE = 'rgba(140,200,245,.55)';
const AMBER = '#ffb02e';
const TEXT = '#f2f8ff';

function panel(ctx, x, y, w, h, r = 14) {
  ctx.fillStyle = PANEL;
  ctx.strokeStyle = EDGE;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill(); ctx.stroke();
}

function label(ctx, text, x, y, size, color = '#9fd0f5', align = 'center', weight = 'bold') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}

export function fmtTime(sec) {
  const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

function gauge(ctx, cx, cy, r, title, valueText, draw) {
  ctx.fillStyle = '#0a1626';
  ctx.strokeStyle = 'rgba(160,210,250,.7)';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r - 3, 0, Math.PI * 2); ctx.clip();
  draw();
  ctx.restore();
  label(ctx, title, cx, cy + r - 13, 12, '#9fd0f5');
  if (valueText) label(ctx, valueText, cx, cy + r + 13, 17, TEXT);
}

function ticks(ctx, cx, cy, r, count, every, color = '#cfe7fa') {
  ctx.strokeStyle = color;
  for (let i = 0; i <= count; i++) {
    const a = Math.PI * 0.75 + (i / count) * Math.PI * 1.5;
    const long = i % every === 0;
    ctx.lineWidth = long ? 2.6 : 1.4;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (r - (long ? 13 : 8)), cy + Math.sin(a) * (r - (long ? 13 : 8)));
    ctx.lineTo(cx + Math.cos(a) * (r - 3), cy + Math.sin(a) * (r - 3));
    ctx.stroke();
  }
}

function needle(ctx, cx, cy, r, frac, color = AMBER) {
  const a = Math.PI * 0.75 + Math.max(0, Math.min(1, frac)) * Math.PI * 1.5;
  ctx.strokeStyle = color; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - Math.cos(a) * 9, cy - Math.sin(a) * 9);
  ctx.lineTo(cx + Math.cos(a) * (r - 15), cy + Math.sin(a) * (r - 15));
  ctx.stroke();
  ctx.fillStyle = '#e8f2fb';
  ctx.beginPath(); ctx.arc(cx, cy, 5, 0, Math.PI * 2); ctx.fill();
}

export function drawHud(ctx, s) {
  const { plane } = s;
  // ---- top-left: ALT / SPD / HDG, deliberately huge ----
  panel(ctx, 18, 16, 372, 96);
  const cells = [
    ['ALTITUDE', `${Math.round(plane.alt * 10).toLocaleString('en-US')} ft`],
    ['SPEED', `${Math.round(plane.speed)} kt`],
    ['HEADING', `${String(Math.round(((plane.heading % 360) + 360) % 360)).padStart(3, '0')}°`],
  ];
  cells.forEach(([name, value], i) => {
    const x = 80 + i * 124;
    label(ctx, name, x, 40, 14, '#9fd0f5');
    label(ctx, value, x, 78, value.length > 7 ? 26 : 31, TEXT);
    if (i > 0) {
      ctx.strokeStyle = 'rgba(140,200,245,.3)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(x - 62, 28); ctx.lineTo(x - 62, 100); ctx.stroke();
    }
  });

  // ---- top-centre compass strip ----
  panel(ctx, W / 2 - 190, 16, 380, 52);
  ctx.save();
  ctx.beginPath(); ctx.roundRect(W / 2 - 182, 20, 364, 44, 10); ctx.clip();
  for (let d = -60; d <= 60; d += 15) {
    const hdg = ((Math.round(plane.heading / 15) * 15 + d) % 360 + 360) % 360;
    const x = W / 2 + (d - (plane.heading % 15)) * 3.4;
    const names = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
    label(ctx, names[hdg] ?? (hdg % 30 === 0 ? String(hdg / 10) : '·'), x, 42, hdg % 45 === 0 ? 21 : 16,
      hdg === 0 ? AMBER : TEXT);
    ctx.strokeStyle = 'rgba(200,230,255,.6)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(x, 56); ctx.lineTo(x, 63); ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = AMBER;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 8, 16); ctx.lineTo(W / 2 + 8, 16); ctx.lineTo(W / 2, 28);
  ctx.closePath(); ctx.fill();

  // ---- top-right: score / rings / time ----
  panel(ctx, W - 330, 16, 312, 96);
  label(ctx, 'SCORE', W - 252, 40, 14, '#9fd0f5');
  label(ctx, s.score.toLocaleString('en-US'), W - 252, 78, 31, '#ffe9b0');
  label(ctx, 'RINGS', W - 128, 40, 14, '#9fd0f5');
  label(ctx, `${s.ringsHit}/${COURSE.rings}`, W - 128, 78, 31, TEXT);
  label(ctx, 'TIME', W - 52, 40, 14, '#9fd0f5');
  label(ctx, fmtTime(s.elapsed), W - 52, 78, 25, TEXT);

  // ---- bottom instrument panel ----
  panel(ctx, W / 2 - 330, H - 158, 660, 142, 18);
  const gy = H - 92, gr = 52;
  gauge(ctx, W / 2 - 238, gy, gr, 'ATTITUDE', '', () => {
    ctx.translate(W / 2 - 238, gy);
    ctx.rotate((-plane.roll * Math.PI) / 180);
    const pitchPx = plane.pitch * 1.5;
    ctx.fillStyle = '#3f8fd2'; ctx.fillRect(-gr, -gr, gr * 2, gr + pitchPx);
    ctx.fillStyle = '#8a6a44'; ctx.fillRect(-gr, pitchPx, gr * 2, gr);
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(-gr, pitchPx); ctx.lineTo(gr, pitchPx); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 1.6;
    for (const d of [-24, -12, 12, 24]) {
      ctx.beginPath(); ctx.moveTo(-13, pitchPx + d); ctx.lineTo(13, pitchPx + d); ctx.stroke();
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.strokeStyle = AMBER; ctx.lineWidth = 4; ctx.lineCap = 'round';
    const cx = W / 2 - 238;
    ctx.beginPath();
    ctx.moveTo(cx - 30, gy); ctx.lineTo(cx - 11, gy); ctx.lineTo(cx - 11, gy + 8);
    ctx.moveTo(cx + 30, gy); ctx.lineTo(cx + 11, gy); ctx.lineTo(cx + 11, gy + 8);
    ctx.stroke();
    ctx.fillStyle = AMBER;
    ctx.beginPath(); ctx.arc(cx, gy, 4, 0, Math.PI * 2); ctx.fill();
  });
  gauge(ctx, W / 2 - 82, gy, gr, 'ALTIMETER', `${Math.round(plane.alt * 10)} ft`, () => {
    ticks(ctx, W / 2 - 82, gy, gr, 20, 2);
    needle(ctx, W / 2 - 82, gy, gr, (plane.alt * 10 % 1000) / 1000);
    needle(ctx, W / 2 - 82, gy, gr * 0.72, (plane.alt * 10 % 10000) / 10000, '#7fd0ff');
  });
  gauge(ctx, W / 2 + 74, gy, gr, 'AIRSPEED', `${Math.round(plane.speed)} kt`, () => {
    // green arc 70–190 kt, redline beyond
    ctx.strokeStyle = '#37e08b'; ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(W / 2 + 74, gy, gr - 8, Math.PI * 0.75 + (70 / 240) * Math.PI * 1.5,
      Math.PI * 0.75 + (190 / 240) * Math.PI * 1.5);
    ctx.stroke();
    ctx.strokeStyle = '#ff5040';
    ctx.beginPath();
    ctx.arc(W / 2 + 74, gy, gr - 8, Math.PI * 0.75 + (205 / 240) * Math.PI * 1.5,
      Math.PI * 0.75 + Math.PI * 1.5);
    ctx.stroke();
    ticks(ctx, W / 2 + 74, gy, gr, 24, 2);
    needle(ctx, W / 2 + 74, gy, gr, plane.speed / 240);
  });
  // throttle + boost
  label(ctx, 'THROTTLE', W / 2 + 171, H - 140, 11, '#9fd0f5');
  ctx.fillStyle = 'rgba(255,255,255,.14)';
  ctx.beginPath(); ctx.roundRect(W / 2 + 158, H - 126, 26, 96, 7); ctx.fill();
  const th = plane.throttle * 96;
  const tg = ctx.createLinearGradient(0, H - 30, 0, H - 126);
  tg.addColorStop(0, '#37e08b'); tg.addColorStop(0.7, AMBER); tg.addColorStop(1, '#ff5040');
  ctx.fillStyle = tg;
  ctx.beginPath(); ctx.roundRect(W / 2 + 158, H - 30 - th, 26, th, 7); ctx.fill();
  label(ctx, `${Math.round(plane.throttle * 100)}%`, W / 2 + 171, H - 14, 15, TEXT);
  label(ctx, 'BOOST', W / 2 + 249, H - 140, 11, '#9fd0f5');
  ctx.fillStyle = 'rgba(255,255,255,.14)';
  ctx.beginPath(); ctx.roundRect(W / 2 + 236, H - 126, 26, 96, 7); ctx.fill();
  ctx.fillStyle = '#4fc3ff';
  const bh = s.boost * 96;
  ctx.beginPath(); ctx.roundRect(W / 2 + 236, H - 30 - bh, 26, bh, 7); ctx.fill();
  label(ctx, 'SPACE', W / 2 + 249, H - 14, 12, '#9fd0f5');

  drawMinimap(ctx, s);
  if (s.message) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, s.messageT);
    label(ctx, s.message, W / 2, 150, 40, '#ffe9b0');
    ctx.shadowColor = 'rgba(255,176,46,.8)'; ctx.shadowBlur = 18;
    label(ctx, s.message, W / 2, 150, 40, '#ffe9b0');
    ctx.restore();
  }
  if (s.banner) {
    ctx.font = 'bold 24px system-ui, sans-serif';
    const bw = ctx.measureText(s.banner).width + 44;
    panel(ctx, W / 2 - bw / 2, 176, bw, 40, 20);
    label(ctx, s.banner, W / 2, 197, 24, TEXT);
  }
}

function drawMinimap(ctx, s) {
  const x = W - 212, y = H - 300, w = 194, h = 176;
  panel(ctx, x, y, w, h);
  label(ctx, 'COURSE MAP', x + w / 2, y + 18, 13, '#9fd0f5');
  const total = COURSE.runwayZ + COURSE.runwayLength;
  const mx = (wx) => x + w / 2 + (wx / 340) * (w / 2 - 14);
  const mz = (wz) => y + h - 16 - (wz / total) * (h - 52);
  // river + runway
  ctx.strokeStyle = 'rgba(90,180,235,.8)'; ctx.lineWidth = 3;
  ctx.beginPath();
  for (let z = 0; z <= total; z += 400) {
    const px = mx(Math.sin(z / 620) * 85), py = mz(z);
    z === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.fillStyle = '#e8eef4';
  ctx.fillRect(mx(0) - 4, mz(COURSE.runwayZ + COURSE.runwayLength), 8,
    mz(COURSE.runwayZ) - mz(COURSE.runwayZ + COURSE.runwayLength));
  label(ctx, 'RWY', mx(0) + 24, mz(COURSE.runwayZ + 700), 11, TEXT);
  for (const ring of s.rings) {
    ctx.fillStyle = ring.state === 'hit' ? '#37e08b' : ring.state === 'missed' ? '#7d8a99'
      : ring.index === s.nextRing ? AMBER : '#ffd65a';
    ctx.beginPath(); ctx.arc(mx(ring.x), mz(ring.z), ring.index === s.nextRing ? 6 : 4.4, 0, Math.PI * 2);
    ctx.fill();
    if (ring.index === s.nextRing) {
      ctx.strokeStyle = AMBER; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(mx(ring.x), mz(ring.z), 10, 0, Math.PI * 2); ctx.stroke();
    }
  }
  // plane marker
  ctx.save();
  ctx.translate(mx(s.plane.x), mz(s.plane.z));
  ctx.fillStyle = '#ff5040';
  ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(6, 7); ctx.lineTo(0, 3); ctx.lineTo(-6, 7);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

/** Big launch splash over the live scene for the first seconds of a flight. */
export function drawSplash(ctx, s) {
  const a = Math.max(0, Math.min(1, s.splash / 1.4));
  ctx.save();
  ctx.globalAlpha = a;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '900 84px system-ui, sans-serif';
  const g = ctx.createLinearGradient(0, 96, 0, 178);
  g.addColorStop(0, '#fff7d6'); g.addColorStop(0.55, '#ffc21f'); g.addColorStop(1, '#ff7a00');
  ctx.shadowColor = 'rgba(255,122,0,.9)'; ctx.shadowBlur = 34;
  ctx.lineWidth = 10; ctx.strokeStyle = 'rgba(8,26,52,.92)';
  ctx.strokeText('SKY RING FLIGHT', W / 2, 140);
  ctx.fillStyle = g;
  ctx.fillText('SKY RING FLIGHT', W / 2, 140);
  ctx.shadowBlur = 0;
  ctx.font = 'bold 25px system-ui, sans-serif';
  ctx.lineWidth = 6;
  ctx.strokeText('12 RINGS · SNOW CANYON · ONE RUNWAY', W / 2, 196);
  ctx.fillStyle = '#eaf6ff';
  ctx.fillText('12 RINGS · SNOW CANYON · ONE RUNWAY', W / 2, 196);
  ctx.restore();
}

export function drawTitle(ctx, s) {
  ctx.fillStyle = 'rgba(8,22,44,.42)';
  ctx.beginPath(); ctx.roundRect(W / 2 - 470, 96, 940, 352, 24); ctx.fill();
  ctx.strokeStyle = 'rgba(255,194,31,.75)'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.save();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '900 82px system-ui, sans-serif';
  const tg = ctx.createLinearGradient(0, 120, 0, 205);
  tg.addColorStop(0, '#fff7d6'); tg.addColorStop(0.55, '#ffc21f'); tg.addColorStop(1, '#ff7a00');
  ctx.shadowColor = 'rgba(255,122,0,.9)'; ctx.shadowBlur = 30;
  ctx.lineWidth = 9; ctx.strokeStyle = 'rgba(8,26,52,.92)';
  ctx.strokeText('SKY RING FLIGHT', W / 2, 170);
  ctx.fillStyle = tg;
  ctx.fillText('SKY RING FLIGHT', W / 2, 170);
  ctx.restore();
  label(ctx, 'Thread 12 glowing rings over the snow-mountain canyon, then land on the strip.', W / 2, 238, 20, TEXT);
  const rows = [
    ['← → / A D', 'bank & turn'], ['↑ ↓ / W S', 'climb & dive'],
    ['SHIFT / CTRL', 'throttle'], ['SPACE', 'boost'],
    ['MOUSE (hold)', 'steer'], ['P pause · R restart · M mute', ''],
  ];
  rows.forEach(([key, what], i) => {
    const x = W / 2 - 300 + (i % 2) * 330, y = 292 + Math.floor(i / 2) * 40;
    label(ctx, key, x, y, 19, AMBER, 'left');
    label(ctx, what, x + 168, y, 19, TEXT, 'left', 'normal');
  });
  const blink = 0.65 + Math.sin(s.time * 3.4) * 0.35;
  panel(ctx, W / 2 - 270, 466, 540, 52, 26);
  ctx.save(); ctx.globalAlpha = blink;
  label(ctx, 'PRESS ENTER OR CLICK TO FLY', W / 2, 493, 30, '#7fe6a8');
  ctx.restore();
}

export function drawEndCard(ctx, s) {
  panel(ctx, W / 2 - 360, 150, 720, 320, 24);
  const won = s.state === 'landed';
  label(ctx, won ? '✈  LANDED!' : s.state === 'crashed' ? 'CRASHED' : 'FLIGHT COMPLETE',
    W / 2, 222, 56, won ? '#7fe6a8' : '#ff9a8a');
  label(ctx, s.endReason, W / 2, 272, 21, TEXT);
  label(ctx, `SCORE  ${s.score.toLocaleString('en-US')}`, W / 2, 330, 40, '#ffe9b0');
  label(ctx, `Rings ${s.ringsHit}/${COURSE.rings}    Best combo ×${s.bestCombo}    Time ${fmtTime(s.elapsed)}`,
    W / 2, 382, 23, TEXT);
  const blink = 0.65 + Math.sin(s.time * 3.4) * 0.35;
  ctx.save(); ctx.globalAlpha = blink;
  label(ctx, 'PRESS R OR ENTER TO FLY AGAIN', W / 2, 442, 26, '#7fe6a8');
  ctx.restore();
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(6,16,30,.45)';
  ctx.fillRect(0, 0, W, H);
  label(ctx, 'PAUSED', W / 2, H / 2 - 24, 58, TEXT);
  label(ctx, 'Press P to resume · R to restart', W / 2, H / 2 + 30, 23, '#cfe7fa');
}
