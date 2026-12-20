// Sky Ring Flight — game loop, flight model, scoring and screenshot scenes.
// Chase-view arcade flying: bank and pitch through 12 glowing rings over a
// snow-mountain canyon, manage throttle and boost, then land on the strip.

import { COURSE, buildRings, terrainHeight } from './world.js';
import {
  W, H, projector, drawSkyAndPeaks, drawGround, drawTrees, drawClouds,
  drawRunway, drawRings, drawParticles, drawVignette,
} from './render.js';
import { drawPlane, drawPlaneShadow } from './plane.js';
import { drawHud, drawTitle, drawEndCard, drawPaused, drawSplash } from './hud.js';
import { Input } from './input.js';
import { FlightAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const input = new Input(canvas);
const audio = new FlightAudio();
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

function freshState() {
  return {
    state: 'title', // title | playing | paused | landed | crashed | complete
    time: 0, elapsed: 0, score: 0, ringsHit: 0, combo: 0, bestCombo: 0,
    boost: 1, message: '', messageT: 0, banner: '', endReason: '', splash: 0,
    rings: buildRings(), nextRing: 0, frozen: false,
    plane: {
      x: 0, alt: 92, z: 0, speed: 148, heading: 42,
      roll: 0, pitch: 0, throttle: 0.72,
    },
  };
}
let s = freshState();

function startFlight() {
  const keepTime = s.time;
  s = freshState();
  s.time = keepTime;
  s.state = 'playing';
  s.splash = 3.2;
  s.banner = 'FLY THROUGH RING 1!';
  audio.ensure();
  status.textContent = 'Flight started. Fly through the glowing rings.';
}

function endFlight(state, reason, bonus = 0) {
  s.state = state;
  s.endReason = reason;
  s.score += bonus;
  audio.thud(state === 'landed');
  status.textContent = `${reason} Score ${s.score}.`;
}

function update(dt) {
  s.time += dt;
  if (s.splash > 0) s.splash = Math.max(0, s.splash - dt);
  if (s.messageT > 0) s.messageT = Math.max(0, s.messageT - dt * 0.55);

  if (s.state === 'title') {
    // Scenic autopilot behind the title card.
    const p = s.plane;
    p.z += 34 * dt;
    p.roll = Math.sin(s.time * 0.45) * 13;
    p.pitch = Math.sin(s.time * 0.6) * 4;
    p.alt = 96 + Math.sin(s.time * 0.5) * 12;
    p.x = Math.sin(s.time * 0.3) * 42;
    if (p.z > 5200) { const t = s.time; s = freshState(); s.time = t; }
    return;
  }
  if (s.state !== 'playing') return;

  s.elapsed += dt;
  const p = s.plane;
  const ax = input.axes();

  p.roll += (ax.roll * 46 - p.roll) * Math.min(1, dt * 4.2);
  p.pitch += (ax.pitch * 17 - p.pitch) * Math.min(1, dt * 3.4);
  p.throttle = Math.max(0, Math.min(1, p.throttle + ax.throttle * dt * 0.55));

  const boosting = ax.boost && s.boost > 0.02;
  s.boost = Math.max(0, Math.min(1, s.boost + (boosting ? -dt * 0.30 : dt * 0.10)));
  const targetSpeed = 62 + p.throttle * 138 + (boosting ? 42 : 0) - p.pitch * 1.7;
  p.speed += (targetSpeed - p.speed) * Math.min(1, dt * 0.85);
  p.speed = Math.max(38, Math.min(248, p.speed));

  const prevZ = p.z;
  p.z += p.speed * 0.62 * dt;
  p.x += Math.sin((p.roll * Math.PI) / 180) * p.speed * 0.42 * dt;
  p.heading = (p.heading + p.roll * dt * 0.55 + 360) % 360;
  let climb = Math.sin((p.pitch * Math.PI) / 180) * p.speed * 0.34;
  if (p.speed < 72) climb -= (72 - p.speed) * 0.55; // stall sink
  p.alt += climb * dt;
  p.alt = Math.min(430, p.alt);
  if (Math.abs(p.x) > 330) p.x = Math.sign(p.x) * 330;

  // Ring crossing: score by how close to dead centre the pass was.
  const ring = s.rings[s.nextRing];
  if (ring && prevZ < ring.z && p.z >= ring.z) {
    const d = Math.hypot(p.x - ring.x, p.alt - ring.y);
    if (d <= ring.radius) {
      ring.state = 'hit';
      s.ringsHit++;
      s.combo++;
      s.bestCombo = Math.max(s.bestCombo, s.combo);
      const centreBonus = Math.round((1 - d / ring.radius) * 500);
      const gained = 500 + centreBonus + (s.combo - 1) * 250;
      s.score += gained;
      s.message = `+${gained.toLocaleString('en-US')}${s.combo > 1 ? `  COMBO ×${s.combo}` : ''}`;
      s.messageT = 1.6;
      audio.chime(s.combo);
      status.textContent = `Ring ${ring.index + 1} cleared. Score ${s.score}.`;
    } else {
      ring.state = 'missed';
      s.combo = 0;
      s.message = 'RING MISSED';
      s.messageT = 1.4;
    }
    s.nextRing++;
    s.banner = s.nextRing < COURSE.rings
      ? `RING ${s.nextRing + 1} AHEAD`
      : 'ALL RINGS DONE — LAND ON THE RUNWAY!';
  }

  // Ground contact: a gentle touchdown on the strip wins, anything else ends it.
  const ground = terrainHeight(p.x, p.z);
  if (p.alt <= Math.max(1.6, ground + 1.6)) {
    const onRunway = Math.abs(p.x) < 34 && p.z > COURSE.runwayZ && p.z < COURSE.runwayZ + COURSE.runwayLength;
    if (onRunway && ground === 0 && p.speed < 152 && climb > -26) {
      const bonus = 2000 + s.ringsHit * 150;
      endFlight('landed', `Smooth touchdown! Landing bonus +${bonus.toLocaleString('en-US')}.`, bonus);
    } else if (onRunway) {
      endFlight('crashed', p.speed >= 152 ? 'Too fast on touchdown — the gear folded.' : 'Slammed into the strip.');
    } else {
      endFlight('crashed', ground > 4 ? 'You clipped the canyon wall.' : 'You ditched in the valley.');
    }
    p.alt = Math.max(1.6, ground + 1.6);
    return;
  }
  if (p.z > COURSE.runwayZ + COURSE.runwayLength + 700) {
    endFlight('complete', 'You flew past the strip and into the sunset.');
  }
  audio.update(p.throttle, p.speed, true);
}

function render() {
  const p = s.plane;
  const horizonY = H * 0.455 - p.pitch * 4.6;
  const project = projector(p, horizonY);

  ctx.save();
  // Roll the whole world a little against the bank for a chase-cam feel.
  ctx.translate(W / 2, H / 2);
  ctx.rotate((-p.roll * Math.PI) / 180 * 0.16);
  ctx.translate(-W / 2, -H / 2);
  drawSkyAndPeaks(ctx, p, horizonY, s.time);
  drawGround(ctx, p, horizonY, project);
  drawRunway(ctx, p, project, s.time);
  drawTrees(ctx, p, project);
  drawRings(ctx, p, project, s.rings, s.time, s.nextRing);
  drawClouds(ctx, p, project, s.time);
  const groundHere = project(p.x, 0, p.z + 130);
  drawPlaneShadow(ctx, W / 2, Math.min(H - 170, groundHere.y), p.alt, p.roll);
  ctx.restore();

  drawParticles(ctx, p, s.time, p.speed);
  const planeY = H * 0.615 - p.pitch * 3.2;
  drawPlane(ctx, W / 2, planeY, 1.24, p.roll, p.pitch, s.time, p.throttle);
  drawVignette(ctx);

  if (s.state === 'title') drawTitle(ctx, s);
  else {
    drawHud(ctx, s);
    if (s.splash > 0 && s.state === 'playing') drawSplash(ctx, s);
    if (s.state === 'paused') drawPaused(ctx);
    if (['landed', 'crashed', 'complete'].includes(s.state)) drawEndCard(ctx, s);
  }
}

// Deterministic screenshot scenes: stage the real game state, then freeze.
// ?shot=cover|rings|runway|peaks — used for the entry screenshots.
function stageShot(name) {
  s = freshState();
  s.state = 'playing';
  s.frozen = true;
  const p = s.plane;
  const markHit = (n) => {
    for (let i = 0; i < n; i++) s.rings[i].state = 'hit';
    s.ringsHit = n; s.nextRing = n;
  };
  if (name === 'cover') {
    markHit(5);
    const ring = s.rings[5];
    Object.assign(p, { x: ring.x - 6, alt: ring.y + 4, z: ring.z - 185, speed: 196, heading: 42, roll: -17, pitch: 2, throttle: 0.92 });
    s.score = 12500; s.elapsed = 74; s.combo = 3; s.bestCombo = 3; s.boost = 0.82;
    s.banner = ''; s.splash = 3.2; s.time = 12.4;
  } else if (name === 'rings') {
    markHit(6);
    const ring = s.rings[6];
    Object.assign(p, { x: ring.x - 14, alt: ring.y - 4, z: ring.z - 96, speed: 208, heading: 57, roll: -36, pitch: 6, throttle: 0.96 });
    s.score = 18900; s.elapsed = 96; s.combo = 4; s.bestCombo = 4; s.boost = 0.64;
    s.message = '+1,000  COMBO ×4'; s.messageT = 1.6;
    s.banner = 'THREAD THE RING!'; s.time = 21.7;
  } else if (name === 'runway') {
    markHit(12);
    Object.assign(p, { x: 2, alt: 15, z: COURSE.runwayZ - 300, speed: 118, heading: 42, roll: 3, pitch: -3, throttle: 0.38 });
    s.score = 26400; s.elapsed = 188; s.bestCombo = 6; s.boost = 0.9;
    s.banner = 'FINAL APPROACH'; s.time = 33.2;
  } else if (name === 'peaks') {
    markHit(3);
    const ring = s.rings[3];
    Object.assign(p, { x: ring.x + 26, alt: 238, z: ring.z - 1500, speed: 197, heading: 38, roll: 15, pitch: 4, throttle: 0.94 });
    s.score = 8200; s.elapsed = 52; s.combo = 2; s.bestCombo = 2; s.boost = 0.55;
    s.banner = 'HIGH OVER THE SNOW PEAKS'; s.time = 8.9;
  }
}
if (shot) stageShot(shot);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  for (const action of input.takeActions()) {
    if (action === 'mute') { audio.ensure(); audio.muted = !audio.muted; }
    else if (action === 'pause' && s.state === 'playing') s.state = 'paused';
    else if (action === 'pause' && s.state === 'paused') s.state = 'playing';
    else if (action === 'restart' && s.state !== 'title') startFlight();
    else if (action === 'start' && s.state !== 'playing' && s.state !== 'paused') startFlight();
  }
  if (!s.frozen && s.state !== 'paused') update(dt);
  else if (s.state === 'paused') { /* hold the frame */ }
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
