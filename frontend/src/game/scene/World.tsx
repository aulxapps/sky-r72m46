import * as THREE from 'three';
import { useMemo, useRef, useLayoutEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { heightAt, TOWERS, HOUSES, TREES, RINGS, RWY_HDG, coastX } from '../world';
import { RUNWAY, DEG, seeded } from '../data';
import { Sim } from '../sim';

function canvasTex(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d')!);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

function Terrain({ seg }: { seg: number }) {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(44000, 44000, seg, seg); g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position; const col: number[] = []; const c = new THREE.Color(); const r = seeded(3);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i), h = heightAt(x, z); pos.setY(i, h);
      const cx = coastX(z), n = r() * 0.08;
      if (h < -1) c.set('#c9b98a');
      else if (x > cx - 160 && Math.hypot(x - 3600, z + 7800) > 650) c.set('#f1dfae');
      else if (h > 120) c.setRGB(0.32 + n, 0.42 + n, 0.25);
      else if (Math.hypot(x - 700, z + 6500) < 1200) c.setRGB(0.55 + n, 0.56 + n, 0.55 + n);
      else c.setRGB(0.36 + n + Math.sin(x / 700) * 0.04, 0.58 + n, 0.28 + Math.cos(z / 800) * 0.04);
      col.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
  }, [seg]);
  return <mesh geometry={geo} receiveShadow><meshStandardMaterial vertexColors roughness={0.95} /></mesh>;
}

function Water({ wet }: { wet: boolean }) {
  return (
    <mesh rotation-x={-Math.PI / 2} position={[0, -0.4, 0]}>
      <planeGeometry args={[60000, 60000]} />
      <meshStandardMaterial color={wet ? '#2c5f7a' : '#1f8fc4'} roughness={0.12} metalness={0.35} />
    </mesh>
  );
}

function Runway({ night, wet }: { night: number; wet: boolean }) {
  const tex = useMemo(() => canvasTex(128, 2048, c => {
    c.fillStyle = '#3a3d42'; c.fillRect(0, 0, 128, 2048);
    c.fillStyle = '#f4f4f4';
    for (let y = 120; y < 1928; y += 48) c.fillRect(62, y, 4, 26);
    for (let i = 0; i < 8; i++) { c.fillRect(8 + i * 14, 2000, 8, 40); c.fillRect(8 + i * 14, 8, 8, 40); }
    c.fillRect(2, 0, 2, 2048); c.fillRect(124, 0, 2, 2048);
    c.font = 'bold 40px sans-serif'; c.textAlign = 'center'; c.fillText('34', 64, 1985);
    c.save(); c.translate(64, 63); c.rotate(Math.PI); c.fillText('16', 0, 0); c.restore();
    for (const y of [1800, 1700, 240, 340]) { c.fillRect(30, y, 12, 30); c.fillRect(86, y, 12, 30); }
  }), []);
  const lights = useMemo(() => {
    const p: [number, number, number, string][] = [];
    for (let z = -RUNWAY.length / 2; z <= RUNWAY.length / 2; z += 60) { p.push([-RUNWAY.width / 2 - 1, 0.3, z, '#fff6d8'], [RUNWAY.width / 2 + 1, 0.3, z, '#fff6d8']); }
    for (let x = -20; x <= 20; x += 5) { p.push([x, 0.3, RUNWAY.length / 2 + 2, '#36ff7a'], [x, 0.3, -RUNWAY.length / 2 - 2, '#ff3b3b']); }
    for (let d = 60; d <= 600; d += 30) p.push([0, 0.6, RUNWAY.length / 2 + d, '#fff']);
    return p;
  }, []);
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4(), c = new THREE.Color();
    lights.forEach((l, i) => { m.makeTranslation(l[0], l[1], l[2]); ref.current!.setMatrixAt(i, m); ref.current!.setColorAt(i, c.set(l[3])); });
    ref.current!.instanceMatrix.needsUpdate = true; if (ref.current!.instanceColor) ref.current!.instanceColor.needsUpdate = true;
  }, [lights]);
  return (
    <group rotation-y={-RWY_HDG * DEG}>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.08, 0]} receiveShadow>
        <planeGeometry args={[RUNWAY.width, RUNWAY.length]} />
        <meshStandardMaterial map={tex} roughness={wet ? 0.25 : 0.85} metalness={wet ? 0.4 : 0} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[-120, 0.06, 300]} receiveShadow><planeGeometry args={[23, 1400]} /><meshStandardMaterial color="#4a4d52" roughness={0.9} /></mesh>
      <mesh rotation-x={-Math.PI / 2} position={[-260, 0.07, 300]} receiveShadow><planeGeometry args={[260, 500]} /><meshStandardMaterial color="#8c8f94" roughness={0.9} /></mesh>
      <mesh position={[-430, 14, 300]} castShadow receiveShadow><boxGeometry args={[60, 28, 420]} /><meshStandardMaterial color="#dfe7ee" roughness={0.4} metalness={0.2} emissive="#ffd890" emissiveIntensity={night * 0.5} /></mesh>
      <mesh position={[-380, 22, 600]} castShadow><cylinderGeometry args={[4, 6, 44, 10]} /><meshStandardMaterial color="#eef2f5" /></mesh>
      <mesh position={[-380, 47, 600]}><cylinderGeometry args={[9, 7, 8, 10]} /><meshStandardMaterial color="#5fb7d6" metalness={0.6} roughness={0.2} emissive="#7fd8ff" emissiveIntensity={night} /></mesh>
      <instancedMesh ref={ref} args={[undefined, undefined, lights.length]}>
        <sphereGeometry args={[0.6 + night * 0.6, 6, 4]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
    </group>
  );
}

function Instances({ items, geo, color, night, windows, shadow }: { items: { x: number; z: number; w: number; d: number; h: number }[]; geo: THREE.BufferGeometry; color: (i: number) => string; night: number; windows?: boolean; shadow?: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const tex = useMemo(() => windows ? canvasTex(64, 128, c => {
    c.fillStyle = '#000'; c.fillRect(0, 0, 64, 128); const r = seeded(11);
    for (let y = 4; y < 128; y += 8) for (let x = 4; x < 64; x += 10) { c.fillStyle = r() > 0.45 ? '#ffd98a' : '#101418'; c.fillRect(x, y, 6, 4); }
  }) : null, [windows]);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4(), c = new THREE.Color();
    items.forEach((b, i) => {
      m.compose(new THREE.Vector3(b.x, heightAt(b.x, b.z) + b.h / 2, b.z), new THREE.Quaternion(), new THREE.Vector3(b.w, b.h, b.d));
      ref.current!.setMatrixAt(i, m); ref.current!.setColorAt(i, c.set(color(i)));
    });
    ref.current!.instanceMatrix.needsUpdate = true; if (ref.current!.instanceColor) ref.current!.instanceColor.needsUpdate = true;
  }, [items, color]);
  return (
    <instancedMesh ref={ref} args={[geo, undefined, items.length]} castShadow={shadow} receiveShadow={shadow}>
      <meshStandardMaterial roughness={windows ? 0.3 : 0.8} metalness={windows ? 0.4 : 0} emissiveMap={tex} emissive={windows ? '#ffffff' : '#000'} emissiveIntensity={windows ? 0.05 + night * 1.4 : 0} />
    </instancedMesh>
  );
}

const TOWER_COLORS = ['#cfd8e3', '#9fb3c8', '#e8edf2', '#7d93ab', '#b8c4d0', '#d9cfc0'];
const HOUSE_COLORS = ['#f2e3c9', '#e9c9a6', '#d8a47f', '#f5f1ea', '#c7d3dd'];
function City({ night, low }: { night: number; low: boolean }) {
  const box = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const trees = useMemo(() => TREES.slice(0, low ? 500 : TREES.length).map(t => ({ x: t.x, z: t.z, w: t.s * 0.8, d: t.s * 0.8, h: t.s * 1.6 })), [low]);
  const cone = useMemo(() => new THREE.ConeGeometry(0.5, 1, 6), []);
  const houses = useMemo(() => HOUSES.slice(0, low ? 600 : HOUSES.length), [low]);
  const tc = useMemo(() => (i: number) => TOWER_COLORS[i % TOWER_COLORS.length], []);
  const hc = useMemo(() => (i: number) => HOUSE_COLORS[i % HOUSE_COLORS.length], []);
  const gc = useMemo(() => (i: number) => (i % 3 ? '#2f7d3a' : '#3f9147'), []);
  return (
    <group>
      <Instances items={TOWERS} geo={box} color={tc} night={night} windows shadow />
      <Instances items={houses} geo={box} color={hc} night={night * 0.3} />
      <Instances items={trees} geo={cone} color={gc} night={0} />
      <Opera night={night} />
      <Bridge night={night} />
      <mesh rotation-x={-Math.PI / 2} position={[-300, 0.05, -4200]} rotation-z={0.25}><planeGeometry args={[18, 5200]} /><meshStandardMaterial color="#45484d" /></mesh>
    </group>
  );
}

function Opera({ night }: { night: number }) {
  const shells: [number, number, number][] = [[0, 0, 1.2], [26, 0, 1], [48, 0, 0.8], [-6, 70, 0.9], [16, 70, 0.7]];
  return (
    <group position={[1560, 0, -5700]} rotation-y={0.5}>
      <mesh position={[20, 4, 30]} receiveShadow castShadow><boxGeometry args={[130, 8, 150]} /><meshStandardMaterial color="#d9c6a5" /></mesh>
      {shells.map(([x, z, s], i) => (
        <mesh key={i} position={[x, 8, z]} scale={[s * 22, s * 40, s * 30]} rotation-x={-0.25} castShadow>
          <sphereGeometry args={[1, 16, 8, 0, Math.PI, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#fbfaf5" roughness={0.35} side={THREE.DoubleSide} emissive="#ffe9c0" emissiveIntensity={night * 0.35} />
        </mesh>
      ))}
    </group>
  );
}

function Bridge({ night }: { night: number }) {
  const x0 = 1300, x1 = 3050, z = -7600, mid = (x0 + x1) / 2, span = x1 - x0;
  return (
    <group position={[mid, 0, z]}>
      <mesh position={[0, 45, 0]} castShadow><boxGeometry args={[span, 3, 28]} /><meshStandardMaterial color="#6d7682" /></mesh>
      <mesh position={[0, 30, 0]} scale={[span / 2 - 120, 110, 1]}><torusGeometry args={[1, 0.035, 6, 40, Math.PI]} /><meshStandardMaterial color="#8a939e" metalness={0.6} roughness={0.4} emissive="#ffcf80" emissiveIntensity={night * 0.6} /></mesh>
      {[-span / 2 + 120, span / 2 - 120].map(px => <mesh key={px} position={[px, 35, 0]} castShadow><boxGeometry args={[30, 70, 36]} /><meshStandardMaterial color="#cbbfa8" /></mesh>)}
    </group>
  );
}

function Rings({ sim }: { sim: Sim }) {
  const refs = useRef<(THREE.Mesh | null)[]>([]);
  useFrame(({ clock }) => {
    refs.current.forEach((m, i) => {
      if (!m) return; const mat = m.material as THREE.MeshStandardMaterial;
      const next = i === sim.ring, done = i < sim.ring;
      mat.color.set(done ? '#38e07b' : next ? '#ffc93c' : '#ffffff');
      mat.emissive.set(done ? '#38e07b' : '#ffb000'); mat.emissiveIntensity = next ? 0.8 + Math.sin(clock.elapsedTime * 5) * 0.4 : 0.1;
      mat.opacity = done ? 0.25 : next ? 0.95 : 0.4;
    });
  });
  return (
    <group>
      {RINGS.map((r, i) => {
        const n = RINGS[i + 1] || { x: 0, z: 0 }; const yaw = Math.atan2(n.x - r.x, n.z - r.z);
        return <mesh key={i} ref={el => { refs.current[i] = el; }} position={[r.x, r.y, r.z]} rotation-y={yaw}>
          <torusGeometry args={[60, 4, 8, 32]} /><meshStandardMaterial transparent toneMapped={false} />
        </mesh>;
      })}
    </group>
  );
}

export function World({ sim, night, wet, graphics }: { sim: Sim; night: number; wet: boolean; graphics: string }) {
  const low = graphics === 'low';
  return (
    <group>
      <Terrain seg={low ? 120 : graphics === 'medium' ? 200 : 280} />
      <Water wet={wet} />
      <Runway night={night} wet={wet} />
      <City night={night} low={low} />
      <Rings sim={sim} />
    </group>
  );
}
