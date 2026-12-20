// The aircraft, drawn from a chase camera: red-and-cream low-wing prop plane
// with a spinning prop blur, glass canopy, striped wings, tail feathers and
// a soft shadow blob. Banking and pitching rotate/offset the whole airframe.

export function drawPlane(ctx, cx, cy, scale, rollDeg, pitchDeg, time, throttle) {
  ctx.save();
  ctx.translate(cx, cy + Math.sin(time * 2.1) * 3 * scale);
  ctx.rotate((rollDeg * Math.PI) / 180);
  ctx.scale(scale, scale * (1 - Math.abs(pitchDeg) * 0.004));
  ctx.translate(0, pitchDeg * 0.7);

  const ink = '#16222e';

  // ---- wingtip vapour trails streaming toward the camera ----
  for (const s of [-1, 1]) {
    const trail = ctx.createLinearGradient(s * 200, -14, s * 300, 150);
    trail.addColorStop(0, 'rgba(255,255,255,.85)');
    trail.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = trail;
    ctx.beginPath();
    ctx.moveTo(s * 196, -20);
    ctx.quadraticCurveTo(s * 268, 40, s * 330, 168);
    ctx.quadraticCurveTo(s * 252, 66, s * 202, -2);
    ctx.closePath(); ctx.fill();
  }

  // ---- tail feathers (behind fuselage) ----
  ctx.fillStyle = '#c33d2e';
  ctx.beginPath(); // vertical fin
  ctx.moveTo(-6, -34); ctx.quadraticCurveTo(2, -78, 16, -80);
  ctx.quadraticCurveTo(24, -52, 14, -30); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f4ead2';
  ctx.beginPath(); ctx.moveTo(2, -62); ctx.quadraticCurveTo(10, -76, 16, -78);
  ctx.quadraticCurveTo(19, -62, 14, -48); ctx.closePath(); ctx.fill();
  for (const s of [-1, 1]) { // horizontal stabilisers
    ctx.fillStyle = '#d94f3d';
    ctx.beginPath();
    ctx.moveTo(s * 8, -18); ctx.lineTo(s * 74, -34); ctx.lineTo(s * 80, -20);
    ctx.lineTo(s * 16, -4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f7efdb';
    ctx.beginPath();
    ctx.moveTo(s * 56, -29); ctx.lineTo(s * 74, -34); ctx.lineTo(s * 80, -20);
    ctx.lineTo(s * 62, -16); ctx.closePath(); ctx.fill();
  }

  // ---- main wings ----
  for (const s of [-1, 1]) {
    const g = ctx.createLinearGradient(0, -6, 0, 44);
    g.addColorStop(0, '#ff6a3d'); g.addColorStop(0.5, '#e62e1b'); g.addColorStop(1, '#8f1208');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(s * 16, 2);
    ctx.quadraticCurveTo(s * 120, -16, s * 196, -26);   // leading edge to tip
    ctx.quadraticCurveTo(s * 208, -22, s * 204, -8);    // rounded tip
    ctx.quadraticCurveTo(s * 120, 16, s * 30, 34);      // trailing edge
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(22,34,46,.8)'; ctx.lineWidth = 3; ctx.stroke();
    // cream tip band + roundel
    ctx.fillStyle = '#f7efdb';
    ctx.beginPath();
    ctx.moveTo(s * 158, -21); ctx.quadraticCurveTo(s * 196, -26, s * 204, -10);
    ctx.quadraticCurveTo(s * 190, 2, s * 160, 6); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(s * 128, -2, 15, 0, Math.PI * 2);
    ctx.fillStyle = '#fdfaf0'; ctx.fill();
    ctx.beginPath(); ctx.arc(s * 128, -2, 9.5, 0, Math.PI * 2);
    ctx.fillStyle = '#2b6cb0'; ctx.fill();
    ctx.beginPath(); ctx.arc(s * 128, -2, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = '#d94f3d'; ctx.fill();
    // aileron hinge line
    ctx.strokeStyle = 'rgba(90,20,14,.5)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(s * 70, 14); ctx.quadraticCurveTo(s * 140, 2, s * 196, -6); ctx.stroke();
    // navigation light
    ctx.beginPath(); ctx.arc(s * 202, -14, 5, 0, Math.PI * 2);
    ctx.fillStyle = s < 0 ? '#ff3b30' : '#2ee66b';
    ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 14; ctx.fill(); ctx.shadowBlur = 0;
  }

  // ---- fuselage ----
  const body = ctx.createLinearGradient(-34, 0, 34, 0);
  body.addColorStop(0, '#b9c7d4'); body.addColorStop(0.28, '#fdf6e3');
  body.addColorStop(0.55, '#f3e5c3'); body.addColorStop(1, '#9fb2c2');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -46);
  ctx.quadraticCurveTo(30, -40, 34, 6);
  ctx.quadraticCurveTo(34, 58, 18, 88);
  ctx.quadraticCurveTo(8, 104, 0, 104);
  ctx.quadraticCurveTo(-8, 104, -18, 88);
  ctx.quadraticCurveTo(-34, 58, -34, 6);
  ctx.quadraticCurveTo(-30, -40, 0, -46);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(32,48,63,.5)'; ctx.lineWidth = 2; ctx.stroke();
  // cheatline stripe
  ctx.fillStyle = '#cf4030';
  ctx.beginPath();
  ctx.moveTo(-33, 26); ctx.quadraticCurveTo(0, 38, 33, 26);
  ctx.lineTo(32, 40); ctx.quadraticCurveTo(0, 52, -32, 40); ctx.closePath(); ctx.fill();

  // ---- canopy with pilot silhouette and glass shine ----
  const glass = ctx.createLinearGradient(-20, -38, 20, 16);
  glass.addColorStop(0, '#d8f4ff'); glass.addColorStop(0.45, '#1f8fe0'); glass.addColorStop(1, '#0a2f5e');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.moveTo(0, -40);
  ctx.quadraticCurveTo(21, -34, 22, -4);
  ctx.quadraticCurveTo(20, 16, 0, 20);
  ctx.quadraticCurveTo(-20, 16, -22, -4);
  ctx.quadraticCurveTo(-21, -34, 0, -40);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = ink; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = 'rgba(18,32,48,.85)'; // pilot head + shoulders
  ctx.beginPath(); ctx.arc(0, -8, 8.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, 12, 13, 9, 0, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#f2c14e'; // headset band
  ctx.beginPath(); ctx.arc(0, -9, 9.5, Math.PI * 1.05, Math.PI * 1.95); ctx.lineWidth = 3;
  ctx.strokeStyle = '#f2c14e'; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.55)'; // shine
  ctx.beginPath(); ctx.ellipse(-9, -24, 7, 16, 0.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(20,40,60,.8)'; ctx.lineWidth = 2; // canopy frame
  ctx.beginPath(); ctx.moveTo(-22, -6); ctx.quadraticCurveTo(0, 2, 22, -6); ctx.stroke();

  // ---- engine cowling + spinning prop (nose points away, prop at far end) ----
  ctx.fillStyle = '#37485a';
  ctx.beginPath(); ctx.ellipse(0, -44, 17, 10, 0, 0, Math.PI * 2); ctx.fill();
  const blur = 0.16 + throttle * 0.22;
  ctx.fillStyle = `rgba(230,240,250,${blur})`;
  ctx.beginPath(); ctx.ellipse(0, -46, 62, 13, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = `rgba(255,255,255,${blur + 0.25})`; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(0, -46, 62, 13, 0, 0, Math.PI * 2); ctx.stroke();
  const a = time * (26 + throttle * 40);
  ctx.strokeStyle = 'rgba(40,36,30,.75)'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(Math.cos(a) * -58, -46 + Math.sin(a) * -11);
  ctx.lineTo(Math.cos(a) * 58, -46 + Math.sin(a) * 11);
  ctx.stroke();
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath(); ctx.arc(0, -46, 7, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = ink; ctx.lineWidth = 1.5; ctx.stroke();

  // exhaust puffs
  ctx.fillStyle = 'rgba(255,255,255,.35)';
  for (let i = 0; i < 3; i++) {
    const p = (time * 2 + i / 3) % 1;
    ctx.beginPath();
    ctx.arc(14 + p * 10, 66 + p * 44, 3 + p * 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Soft shadow cast on the ground far below the plane. */
export function drawPlaneShadow(ctx, cx, groundY, altUnits, rollDeg) {
  const t = Math.max(0, 1 - altUnits / 320);
  if (t <= 0.02) return;
  ctx.save();
  ctx.translate(cx + altUnits * 0.55, groundY);
  ctx.rotate((rollDeg * Math.PI) / 180 * 0.6);
  ctx.fillStyle = `rgba(18,38,64,${0.34 * t})`;
  ctx.beginPath(); ctx.ellipse(0, 0, 150 * (0.4 + t * 0.6), 17 * (0.4 + t * 0.6), 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, 0, 26, 42 * (0.4 + t * 0.6), 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
