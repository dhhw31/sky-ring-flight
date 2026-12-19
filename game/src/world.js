// Sky Ring Flight — deterministic course world: rings, runway, terrain helpers.
// The canyon runs along +Z. Lateral X is across the canyon, Y is altitude
// (1 unit = 10 ft on the HUD). Everything is seeded so every run — and every
// screenshot scene — sees the same mountains, river, trees and clouds.

export const COURSE = {
  rings: 12,
  firstRingZ: 650,
  ringSpacing: 720,
  ringRadius: 27,
  get runwayZ() { return this.firstRingZ + this.rings * this.ringSpacing + 500; },
  runwayLength: 1500,
  canyonHalfWidth: 300,
};

/** Small deterministic hash → [0,1). Same input, same world, every load. */
export function hash(n) {
  let x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/** The 12 target rings: alternating heights/offsets so the pilot must work. */
export function buildRings() {
  const rings = [];
  for (let i = 0; i < COURSE.rings; i++) {
    rings.push({
      index: i,
      z: COURSE.firstRingZ + i * COURSE.ringSpacing,
      x: Math.round(Math.sin(i * 1.35) * 95),
      y: 78 + Math.round(Math.sin(i * 0.9 + 1.2) * 42),
      radius: COURSE.ringRadius,
      state: 'pending', // pending | hit | missed
    });
  }
  return rings;
}

/** River centreline meanders down the canyon floor. */
export function riverX(z) {
  return Math.sin(z / 620) * 85 + Math.sin(z / 211) * 22;
}

/** Terrain height under a point: flat valley floor, walls rising at |x|>210. */
export function terrainHeight(x, z) {
  const ax = Math.abs(x);
  if (ax < 205) return 0;
  const t = (ax - 205) / 160;
  return t * t * 150 + Math.sin(z / 300 + ax / 90) * 14 * t;
}

/** Pine trees for one 90-unit row of canyon, deterministic per row. */
export function treesInRow(row) {
  const trees = [];
  const z = row * 90;
  for (let i = 0; i < 7; i++) {
    const r = hash(row * 17 + i * 131);
    const side = i % 2 === 0 ? -1 : 1;
    const x = side * (55 + r * 230);
    if (Math.abs(x - riverX(z)) < 34) continue;              // keep the river clear
    if (z > COURSE.runwayZ - 200 && Math.abs(x) < 70) continue; // keep the strip clear
    trees.push({ x, z: z + hash(row + i * 7) * 70, h: 15 + hash(row * 3 + i) * 13 });
  }
  return trees;
}

/** Clouds drifting in slabs above the canyon. */
export function cloudsInSlab(slab) {
  const clouds = [];
  for (let i = 0; i < 3; i++) {
    const r = hash(slab * 41 + i * 97);
    clouds.push({
      x: (r - 0.5) * 720,
      y: 205 + hash(slab + i * 13) * 130,
      z: slab * 520 + hash(slab * 7 + i) * 420,
      w: 90 + hash(slab * 3 + i * 29) * 130,
    });
  }
  return clouds;
}
