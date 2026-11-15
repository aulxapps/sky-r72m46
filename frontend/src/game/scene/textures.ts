import * as THREE from 'three';
import { seeded } from '../data';

// Procedural, tileable textures (generated at runtime, no downloaded assets).
const cache: Record<string, THREE.Texture> = {};
function make(key: string, size: number, draw: (img: ImageData, s: number) => void, color = true, repeat = 1) {
  if (cache[key]) return cache[key];
  const cv = document.createElement('canvas'); cv.width = cv.height = size; const c = cv.getContext('2d')!;
  const img = c.createImageData(size, size); draw(img, size); c.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); t.anisotropy = 8;
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  return (cache[key] = t);
}
// Tileable value noise via sums of integer-frequency sines.
function tn(x: number, y: number, s: number, oct: number, seed: number) {
  let v = 0, a = 1, n = 0; const r = seeded(seed);
  for (let o = 0; o < oct; o++) {
    const f = 2 << o, p1 = r() * 6.28, p2 = r() * 6.28, k = Math.floor(r() * 3) + 1;
    v += a * Math.sin((x / s) * 6.283 * f + p1 + Math.sin((y / s) * 6.283 * k * f / 2 + p2) * 1.5) * Math.cos((y / s) * 6.283 * f + p2);
    n += a; a *= 0.55;
  }
  return v / n * 0.5 + 0.5;
}

export const groundDetail = () => make('ground', 256, (img, s) => {
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
    const v = 0.78 + tn(x, y, s, 5, 1) * 0.3 + (Math.random() - 0.5) * 0.08, i = (y * s + x) * 4;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = Math.min(255, v * 255); img.data[i + 3] = 255;
  }
}, true, 1);

export const asphalt = () => make('asphalt', 256, (img, s) => {
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
    const v = 0.85 + tn(x, y, s, 4, 9) * 0.2 + (Math.random() - 0.5) * 0.18, i = (y * s + x) * 4;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = Math.min(255, v * 255); img.data[i + 3] = 255;
  }
}, true, 1);

export const waterNormals = () => make('waternormal', 256, (img, s) => {
  const h = (x: number, y: number) => tn(x, y, s, 5, 4);
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
    const dx = h(x + 1, y) - h(x - 1, y), dy = h(x, y + 1) - h(x, y - 1);
    const n = new THREE.Vector3(-dx * 6, -dy * 6, 1).normalize(), i = (y * s + x) * 4;
    img.data[i] = (n.x * 0.5 + 0.5) * 255; img.data[i + 1] = (n.y * 0.5 + 0.5) * 255; img.data[i + 2] = (n.z * 0.5 + 0.5) * 255; img.data[i + 3] = 255;
  }
}, false, 1);

export const cloudSprite = () => {
  if (cache.cloud) return cache.cloud;
  const s = 256, cv = document.createElement('canvas'); cv.width = cv.height = s; const c = cv.getContext('2d')!; const r = seeded(5);
  for (let i = 0; i < 40; i++) {
    const a = r() * 6.28, d = Math.sqrt(r()) * 70, x = s / 2 + Math.cos(a) * d * 1.3, y = s / 2 + Math.sin(a) * d * 0.7, rad = 26 + r() * 40;
    const shade = 255 - Math.max(0, (y - s / 2)) * 1.1;
    const g = c.createRadialGradient(x, y - rad * 0.2, 0, x, y, rad);
    g.addColorStop(0, `rgba(255,255,255,0.55)`); g.addColorStop(0.6, `rgba(${shade},${shade},${shade + 8},0.3)`); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, rad, 0, 7); c.fill();
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return (cache.cloud = t);
};

export const facade = () => {
  if (cache.facade) return cache.facade;
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 256; const c = cv.getContext('2d')!; const r = seeded(11);
  c.fillStyle = '#000'; c.fillRect(0, 0, 128, 256);
  for (let y = 6; y < 256; y += 10) for (let x = 6; x < 128; x += 12) { c.fillStyle = r() > 0.5 ? '#ffd690' : r() > 0.5 ? '#cfe4ff' : '#080a0d'; c.fillRect(x, y, 8, 6); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return (cache.facade = t);
};
