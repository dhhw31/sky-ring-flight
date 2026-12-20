// Scene rendering: gradient sky and sun, two parallax snow-peak ridges,
// a perspective canyon floor with a winding river, pine forest, clouds,
// glowing target rings and the landing strip. Pure Canvas 2D, no assets.

import { COURSE, hash, riverX, treesInRow, cloudsInSlab } from './world.js';

export const W = 1280, H = 720;
const FOCAL = 920;

/** Project a world point into screen space from the chase camera. */
export function projector(plane, horizonY) {
  return (x, y, z) => {
    const dz = Math.max(6, z - plane.z);
    const s = FOCAL / (dz + 46);
    return {
      x: W / 2 + (x - plane.x) * s,
      y: horizonY - (y - plane.alt) * s,
      s, dz,
    };
  };
}

function ridge(ctx, baseY, amp, scroll, seed, fill, snowFill) {
  const pts = [];
  for (let x = -80; x <= W + 80; x += 46) {
    const i = Math.floor((x + scroll) / 46);
    const frac = ((x + scroll) % 46) / 46;
    const h0 = 0.35 + hash(seed + i) * 0.65;
    const h1 = 0.35 + hash(seed + i + 1) * 0.65;
    pts.push([x, baseY - amp * (h0 + (h1 - h0) * frac)]);
  }
  ctx.beginPath();
  ctx.moveTo(-80, baseY + 4);
  for (const [x, y] of pts) ctx.lineTo(x, y);
  ctx.lineTo(W + 80, baseY + 4);
  ctx.closePath();
  ctx.fillStyle = fill; ctx.fill();
  if (snowFill) { // snow caps: same ridge, clipped to the top band
    ctx.save();
    ctx.beginPath(); ctx.rect(-80, 0, W + 160, baseY - amp * 0.52); ctx.clip();
    ctx.beginPath();
    ctx.moveTo(-80, baseY + 4);
    for (const [x, y] of pts) ctx.lineTo(x, y + 7);
    ctx.lineTo(W + 80, baseY + 4);
    ctx.closePath();
    ctx.fillStyle = snowFill; ctx.fill();
    ctx.restore();
  }
  return pts;
}

export function drawSkyAndPeaks(ctx, plane, horizonY, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, horizonY + 130);
  sky.addColorStop(0, '#123a7d');
  sky.addColorStop(0.38, '#1f6fd0');
  sky.addColorStop(0.72, '#57b6ee');
  sky.addColorStop(0.92, '#bfe9ff');
  sky.addColorStop(1, '#ffe9b0');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // sun with glow, drifting slowly against heading
  const sunX = W * 0.78 - ((plane.heading - 40) * 4 % 500);
  const sunY = Math.max(70, horizonY - 235);
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 330);
  glow.addColorStop(0, 'rgba(255,246,200,.95)');
  glow.addColorStop(0.18, 'rgba(255,232,150,.55)');
  glow.addColorStop(1, 'rgba(255,232,150,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 340, sunY - 340, 680, 680);
  ctx.fillStyle = '#fff8dc';
  ctx.beginPath(); ctx.arc(sunX, sunY, 46, 0, Math.PI * 2); ctx.fill();

  const scrollFar = plane.z * 0.045 + plane.heading * 3.2;
  const scrollNear = plane.z * 0.11 + plane.heading * 5.5;
  ridge(ctx, horizonY + 26, 270, scrollFar, 1000, '#4a7ab5', 'rgba(255,255,255,.96)');
  ridge(ctx, horizonY + 44, 190, scrollNear, 5000, '#24486e', 'rgba(244,250,255,.97)');
}

const STRIP_COLORS = ['#eaf6ff', '#bfe8d2', '#fdf6dc', '#a9dcbc'];

export function drawGround(ctx, plane, horizonY, project) {
  // perspective strips from far to near
  const depths = [];
  for (let d = 3200; d > 0; d = Math.floor(d * 0.82)) depths.push(d);
  depths.push(0);
  for (let i = 0; i < depths.length - 1; i++) {
    const zFar = plane.z + depths[i], zNear = plane.z + depths[i + 1];
    const a = project(plane.x, 0, zFar), b = project(plane.x, 0, zNear);
    const row = Math.floor(zFar / 180);
    ctx.fillStyle = STRIP_COLORS[Math.abs(row) % STRIP_COLORS.length];
    ctx.fillRect(0, a.y, W, Math.max(1, b.y - a.y + 1));
    // forested canyon walls: dark green wedges at both edges
    for (const side of [-1, 1]) {
      const wallFar = project(side * 240, 0, zFar), wallNear = project(side * 240, 0, zNear);
      const topFar = project(side * 430, 165, zFar), topNear = project(side * 430, 165, zNear);
      ctx.fillStyle = side < 0 ? '#14532d' : '#0f4630';
      ctx.beginPath();
      ctx.moveTo(wallFar.x, wallFar.y); ctx.lineTo(topFar.x, topFar.y);
      ctx.lineTo(topNear.x, topNear.y); ctx.lineTo(wallNear.x, wallNear.y);
      ctx.closePath(); ctx.fill();
      // snow dusting on the wall tops
      ctx.fillStyle = 'rgba(240,248,255,.8)';
      ctx.beginPath();
      const midFar = project(side * 380, 128, zFar), midNear = project(side * 380, 128, zNear);
      ctx.moveTo(midFar.x, midFar.y); ctx.lineTo(topFar.x, topFar.y);
      ctx.lineTo(topNear.x, topNear.y); ctx.lineTo(midNear.x, midNear.y);
      ctx.closePath(); ctx.fill();
    }
    // river ribbon
    const rFar = project(riverX(zFar), 0, zFar), rNear = project(riverX(zNear), 0, zNear);
    ctx.fillStyle = '#0ea5e9';
    ctx.beginPath();
    ctx.moveTo(rFar.x - 17 * rFar.s, rFar.y); ctx.lineTo(rFar.x + 17 * rFar.s, rFar.y);
    ctx.lineTo(rNear.x + 17 * rNear.s, rNear.y); ctx.lineTo(rNear.x - 17 * rNear.s, rNear.y);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.35)';
    ctx.beginPath();
    ctx.moveTo(rFar.x - 5 * rFar.s, rFar.y); ctx.lineTo(rFar.x + 2 * rFar.s, rFar.y);
    ctx.lineTo(rNear.x + 2 * rNear.s, rNear.y); ctx.lineTo(rNear.x - 5 * rNear.s, rNear.y);
    ctx.closePath(); ctx.fill();
  }
}

function pine(ctx, x, y, h) {
  ctx.fillStyle = '#5a4030';
  ctx.fillRect(x - h * 0.045, y - h * 0.16, h * 0.09, h * 0.16);
  for (let i = 0; i < 3; i++) {
    const w = h * (0.52 - i * 0.13), top = y - h * (0.42 + i * 0.27);
    ctx.fillStyle = ['#2e5d43', '#35704f', '#3f8459'][i];
    ctx.beginPath();
    ctx.moveTo(x - w / 2, top + h * 0.34); ctx.lineTo(x, top); ctx.lineTo(x + w / 2, top + h * 0.34);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,.85)';
  ctx.beginPath();
  ctx.moveTo(x - h * 0.09, y - h * 0.88); ctx.lineTo(x, y - h); ctx.lineTo(x + h * 0.09, y - h * 0.88);
  ctx.closePath(); ctx.fill();
}

export function drawTrees(ctx, plane, project) {
  const firstRow = Math.max(0, Math.floor((plane.z - 60) / 90));
  const items = [];
  for (let row = firstRow + 22; row >= firstRow; row--) {
    for (const t of treesInRow(row)) {
      const p = project(t.x, 0, t.z);
      if (p.dz < 24 || p.x < -90 || p.x > W + 90) continue;
      items.push({ x: p.x, y: p.y, h: t.h * p.s });
    }
  }
  for (const it of items) if (it.h > 4) pine(ctx, it.x, it.y, it.h);
}

export function drawClouds(ctx, plane, project, time) {
  const firstSlab = Math.max(0, Math.floor((plane.z - 200) / 520));
  for (let slab = firstSlab + 6; slab >= firstSlab; slab--) {
    for (const c of cloudsInSlab(slab)) {
      const p = project(c.x + Math.sin(time * 0.05 + slab) * 12, c.y, c.z);
      if (p.dz < 60) continue;
      const w = c.w * p.s, h = w * 0.30;
      if (p.x < -w || p.x > W + w) continue;
      ctx.fillStyle = 'rgba(255,255,255,.88)';
      for (const [ox, oy, r] of [[-0.32, 0.08, 0.30], [0, -0.10, 0.42], [0.34, 0.06, 0.32], [0.05, 0.14, 0.36]]) {
        ctx.beginPath();
        ctx.ellipse(p.x + ox * w, p.y + oy * h, r * w, r * w * 0.52, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(190,215,240,.45)';
      ctx.beginPath(); ctx.ellipse(p.x, p.y + h * 0.30, w * 0.42, h * 0.30, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
}

export function drawRunway(ctx, plane, project, time) {
  const z0 = COURSE.runwayZ, z1 = z0 + COURSE.runwayLength;
  if (plane.z > z1 + 300 || z0 - plane.z > 3400) return;
  const half = 34;
  const c = [project(-half, 0, z0), project(half, 0, z0), project(half, 0, z1), project(-half, 0, z1)];
  ctx.fillStyle = '#3c4652';
  ctx.beginPath();
  ctx.moveTo(c[0].x, c[0].y); ctx.lineTo(c[1].x, c[1].y);
  ctx.lineTo(c[2].x, c[2].y); ctx.lineTo(c[3].x, c[3].y);
  ctx.closePath(); ctx.fill();
  // threshold piano keys
  ctx.fillStyle = '#f5f7fa';
  for (let i = -3; i <= 3; i++) {
    if (i === 0) continue;
    const a = project(i * 8 - 2.4, 0, z0 + 26), b = project(i * 8 + 2.4, 0, z0 + 26);
    const d = project(i * 8 + 2.4, 0, z0 + 130), e = project(i * 8 - 2.4, 0, z0 + 130);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(d.x, d.y); ctx.lineTo(e.x, e.y);
    ctx.closePath(); ctx.fill();
  }
  // centreline dashes + edge lines
  for (let z = z0 + 200; z < z1 - 80; z += 190) {
    const a = project(-1.6, 0, z), b = project(1.6, 0, z);
    const d = project(1.6, 0, z + 95), e = project(-1.6, 0, z + 95);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(d.x, d.y); ctx.lineTo(e.x, e.y);
    ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(245,247,250,.9)';
  for (const side of [-1, 1]) {
    const a = project(side * (half - 2), 0, z0), b = project(side * (half - 2), 0, z1);
    ctx.lineWidth = Math.max(1, a.s * 1.6);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  // approach + edge lights, pulsing
  for (let z = z0 - 420; z < z1; z += 150) {
    for (const side of [-1, 1]) {
      const p = project(side * (half + 7), 2, z);
      if (p.dz < 80) continue;
      const on = 0.55 + 0.45 * Math.sin(time * 4 - z / 90);
      ctx.fillStyle = `rgba(255,214,90,${on})`;
      ctx.shadowColor = '#ffd65a'; ctx.shadowBlur = 12 * Math.min(1, p.s);
      ctx.beginPath(); ctx.arc(p.x, p.y, Math.min(7, Math.max(1.6, 2.6 * p.s)), 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
    }
  }
  // windsock + hangar beside the strip
  const sock = project(half + 46, 0, z0 + 240);
  if (sock.dz > 30 && sock.s > 0.12) {
    ctx.strokeStyle = '#e8eef4'; ctx.lineWidth = Math.max(1, 1.6 * sock.s);
    ctx.beginPath(); ctx.moveTo(sock.x, sock.y); ctx.lineTo(sock.x, sock.y - 26 * sock.s); ctx.stroke();
    ctx.fillStyle = '#f2762e';
    ctx.beginPath();
    ctx.moveTo(sock.x, sock.y - 26 * sock.s);
    ctx.lineTo(sock.x + 20 * sock.s, sock.y - 22.5 * sock.s);
    ctx.lineTo(sock.x, sock.y - 19 * sock.s);
    ctx.closePath(); ctx.fill();
  }
}

export function drawRings(ctx, plane, project, rings, time, nextIndex) {
  const sorted = [...rings].filter((r) => r.z - plane.z > -60 && r.z - plane.z < 3000 && (r.state === 'pending' || r.z - plane.z < 350))
    .sort((a, b) => b.z - a.z);
  for (const ring of sorted) {
    const p = project(ring.x, ring.y, ring.z);
    const r = ring.radius * p.s;
    if (r < 3) continue;
    const isNext = ring.index === nextIndex && ring.state === 'pending';
    const pulse = isNext ? 1 + Math.sin(time * 4.5) * 0.045 : 1;
    const rr = r * pulse;
    const color = ring.state === 'hit' ? '#22e584' : ring.state === 'missed' ? 'rgba(150,160,175,.5)'
      : isNext ? '#ff8a00' : '#ffc21f';
    // soft halo
    ctx.strokeStyle = ring.state === 'pending' ? 'rgba(255,140,0,.42)' : 'rgba(80,230,160,.32)';
    ctx.lineWidth = Math.max(5, rr * 0.46);
    ctx.beginPath(); ctx.ellipse(p.x, p.y, rr, rr * 0.94, 0, 0, Math.PI * 2); ctx.stroke();
    // main torus with segmented chevrons
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(3.5, rr * 0.17);
    ctx.shadowColor = color; ctx.shadowBlur = isNext ? 44 : 20;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, rr, rr * 0.94, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255,255,255,.9)';
    ctx.lineWidth = Math.max(1.2, rr * 0.045);
    ctx.beginPath(); ctx.ellipse(p.x, p.y, rr * 0.90, rr * 0.845, 0, 0, Math.PI * 2); ctx.stroke();
    if (isNext && rr > 26) {
      // orbiting sparkles + number badge
      for (let i = 0; i < 8; i++) {
        const a = time * 1.8 + (i * Math.PI) / 4;
        ctx.fillStyle = 'rgba(255,230,160,.95)';
        ctx.beginPath();
        ctx.arc(p.x + Math.cos(a) * rr, p.y + Math.sin(a) * rr * 0.94, Math.max(2, rr * 0.045), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(20,34,52,.82)';
      ctx.beginPath(); ctx.arc(p.x, p.y - rr - 20, 17, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffb02e'; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.fillStyle = '#ffe9b0';
      ctx.font = 'bold 19px system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(ring.index + 1), p.x, p.y - rr - 19);
    }
  }
}

/** Speed lines + drifting snow flecks for a sense of velocity. */
export function drawParticles(ctx, plane, time, speedKt) {
  const n = Math.floor(speedKt / 4);
  ctx.strokeStyle = 'rgba(255,255,255,.85)';
  ctx.lineWidth = 3;
  for (let i = 0; i < n; i++) {
    const seed = i * 73 + Math.floor(time * 3);
    const x = hash(seed) * W, y = hash(seed + 9) * H;
    const dx = x - W / 2, dy = y - H / 2;
    const len = 0.07 + speedKt / 4500;
    ctx.globalAlpha = 0.22 + hash(seed + 3) * 0.45;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + dx * len, y + dy * len); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(255,255,255,.75)';
  for (let i = 0; i < 46; i++) {
    const x = (hash(i * 31) * W + time * (18 + hash(i) * 30)) % W;
    const y = (hash(i * 57) * H + time * (26 + hash(i + 4) * 44)) % H;
    ctx.beginPath(); ctx.arc(x, y, 1 + hash(i + 8) * 2.1, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawVignette(ctx) {
  const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  g.addColorStop(0, 'rgba(8,20,38,0)');
  g.addColorStop(1, 'rgba(4,14,34,.48)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}
