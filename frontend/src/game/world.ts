import { seeded, DEG, RUNWAY } from './data';

// Fictional "Harbour Bay" world (Sydney-inspired). x = east, z = south (metres). Runway centred at origin.
export const RWY_HDG = 340;
export const RWY_DIR = { x: Math.sin(RWY_HDG * DEG), z: -Math.cos(RWY_HDG * DEG) };
export const THRESHOLD = { x: -RWY_DIR.x * RUNWAY.length / 2, z: -RWY_DIR.z * RUNWAY.length / 2 };

export const coastX = (z: number) => 1800 + 600 * Math.sin(z / 3000);
const ISLAND = { x: 3600, z: -7800, r: 700 };

export function heightAt(x: number, z: number) {
  const di = Math.hypot(x - ISLAND.x, z - ISLAND.z);
  if (di < ISLAND.r) return 3 + (1 - di / ISLAND.r) * 25;
  const cx = coastX(z);
  if (x > cx + 60) return -14;
  if (x > cx - 120) return 0.6 * (cx + 60 - x) / 180;
  let h = 0;
  const r = Math.hypot(x, z);
  if (r > 3000) h += (Math.sin(x / 900) * Math.cos(z / 1100) + 1) * 6 * Math.min(1, (r - 3000) / 2000);
  if (x < -5000) h += Math.pow((-5000 - x) / 4000, 1.5) * 420 * (0.75 + 0.25 * Math.sin(z / 1700));
  return h;
}
export const isWater = (x: number, z: number) => heightAt(x, z) < -1;

export interface Tower { x: number; z: number; w: number; d: number; h: number }
export const TOWERS: Tower[] = (() => {
  const r = seeded(42); const t: Tower[] = [];
  for (let i = 0; i < 70; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 900;
    const x = 700 + Math.cos(a) * d, z = -6500 + Math.sin(a) * d * 0.8;
    if (x > coastX(z) - 150) continue;
    t.push({ x, z, w: 30 + r() * 30, d: 30 + r() * 30, h: 40 + (1 - d / 900) * 190 * r() + 30 });
  }
  return t;
})();
export const HOUSES: Tower[] = (() => {
  const r = seeded(7); const t: Tower[] = [];
  for (let i = 0; i < 1400; i++) {
    const x = -4500 + r() * 6000, z = -9000 + r() * 14000;
    if (x > coastX(z) - 200) continue;
    if (Math.abs(x) < 900 && Math.abs(z) < 2200) continue;
    if (Math.hypot(x - 700, z + 6500) < 1000) continue;
    t.push({ x, z, w: 12 + r() * 10, d: 12 + r() * 10, h: 5 + r() * 6 });
  }
  return t;
})();
export const TREES = (() => {
  const r = seeded(99); const t: { x: number; z: number; s: number }[] = [];
  for (let i = 0; i < 1600; i++) {
    const x = -9000 + r() * 12000, z = -11000 + r() * 18000;
    if (x > coastX(z) - 150 || (Math.abs(x) < 700 && Math.abs(z) < 2000)) continue;
    t.push({ x, z, s: 6 + r() * 8 });
  }
  for (let i = 0; i < 120; i++) { const a = r() * 6.28, d = r() * 550; t.push({ x: ISLAND.x + Math.cos(a) * d, z: ISLAND.z + Math.sin(a) * d, s: 7 + r() * 6 }); }
  return t;
})();

const along = (d: number, lat = 0) => ({ x: THRESHOLD.x + RWY_DIR.x * d - RWY_DIR.z * lat, z: THRESHOLD.z + RWY_DIR.z * d + RWY_DIR.x * lat });
export const RINGS = [
  { ...along(6500), y: 300 },
  { x: 300, z: -8300, y: 420 },
  { x: 3000, z: -6000, y: 380 },
  { x: 3600, z: -500, y: 330 },
  { ...along(-3200), y: 175 },
];

export function runwayFrame(x: number, z: number) {
  const dx = x - THRESHOLD.x, dz = z - THRESHOLD.z;
  const a = dx * RWY_DIR.x + dz * RWY_DIR.z;
  const lat = dx * -RWY_DIR.z + dz * RWY_DIR.x;
  return { along: a, lateral: lat, onRunway: a >= -30 && a <= RUNWAY.length + 30 && Math.abs(lat) <= RUNWAY.width / 2 + 4 };
}
