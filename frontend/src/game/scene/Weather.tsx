import * as THREE from 'three';
import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { WeatherPreset, seeded } from '../data';
import { audio } from '../audio';

const cloudTex = (() => {
  let t: THREE.Texture | null = null;
  return () => {
    if (t) return t;
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d')!; const r = seeded(5);
    for (let i = 0; i < 14; i++) {
      const x = 30 + r() * 68, y = 40 + r() * 50, rad = 18 + r() * 26;
      const g = c.createRadialGradient(x, y, 0, x, y, rad); g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g; c.beginPath(); c.arc(x, y, rad, 0, 7); c.fill();
    }
    t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  };
})();

export function Clouds({ wx, count, tint }: { wx: WeatherPreset; count: number; tint: string }) {
  const group = useRef<THREE.Group>(null);
  const puffs = useMemo(() => {
    const r = seeded(21), n = Math.round(count * (0.3 + wx.cloud)), out: { p: [number, number, number]; s: number }[] = [];
    for (let i = 0; i < n; i++) {
      const cx = -14000 + r() * 28000, cz = -16000 + r() * 28000, cy = 650 + r() * 500 * (1 - wx.fog * 0.5);
      for (let k = 0; k < 6; k++) out.push({ p: [cx + (r() - 0.5) * 700, cy + (r() - 0.3) * 160, cz + (r() - 0.5) * 500], s: 280 + r() * 380 });
    }
    return out;
  }, [wx, count]);
  const mat = useMemo(() => new THREE.SpriteMaterial({ map: cloudTex(), color: tint, transparent: true, depthWrite: false, opacity: 0.92, fog: true }), [tint]);
  useFrame((_, dt) => { if (group.current) group.current.position.x += wx.wind * 0.3 * dt; });
  return <group ref={group}>{puffs.map((c, i) => <sprite key={i} position={c.p} scale={[c.s, c.s * 0.6, 1]} material={mat} />)}</group>;
}

export function Rain({ wx, count }: { wx: WeatherPreset; count: number }) {
  const { camera } = useThree();
  const n = wx.rain > 0 ? count : 0;
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 6), 3)); return g;
  }, [n]);
  const seeds = useMemo(() => Array.from({ length: n }, () => [Math.random() * 160 - 80, Math.random() * 120 - 60, Math.random() * 160 - 80]), [n]);
  useFrame((_, dt) => {
    if (!n) return; const a = geo.attributes.position as THREE.BufferAttribute; const cp = camera.position;
    for (let i = 0; i < n; i++) {
      const s = seeds[i]; s[1] -= 60 * dt; if (s[1] < -60) s[1] += 120;
      const x = cp.x + s[0], y = cp.y + s[1], z = cp.z + s[2];
      a.setXYZ(i * 2, x, y, z); a.setXYZ(i * 2 + 1, x + wx.wind * 0.05, y - 2.2, z);
    }
    a.needsUpdate = true;
  });
  if (!n) return null;
  return <lineSegments geometry={geo} frustumCulled={false}><lineBasicMaterial color="#cfe3ff" transparent opacity={0.45} /></lineSegments>;
}

export function Lightning({ wx, light }: { wx: WeatherPreset; light: React.RefObject<THREE.HemisphereLight> }) {
  const next = useRef(6 + Math.random() * 10), flash = useRef(0), base = useRef<number | null>(null);
  useFrame((_, dt) => {
    if (!wx.lightning || !light.current) return;
    if (base.current === null) base.current = light.current.intensity;
    next.current -= dt;
    if (next.current <= 0) { next.current = 9 + Math.random() * 14; flash.current = 0.35; audio.sfx('thunder'); }
    flash.current = Math.max(0, flash.current - dt);
    light.current.intensity = base.current + (flash.current > 0 ? (Math.sin(flash.current * 60) > 0 ? 4 : 1.5) : 0);
  });
  return null;
}
