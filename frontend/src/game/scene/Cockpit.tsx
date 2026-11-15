import * as THREE from 'three';
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sim } from '../sim';
import { FT, KT, FPM, wrap360 } from '../data';

// Simple 3D cockpit attached to the aircraft group (local coords, forward = -z).
export const EYE = new THREE.Vector3(-0.5, 0.8, -13.2);

function useCanvas(w: number, h: number) {
  return useMemo(() => {
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    return { cv, ctx: cv.getContext('2d')!, tex };
  }, [w, h]);
}

function drawPanel(c: CanvasRenderingContext2D, s: Sim, metric: boolean) {
  c.fillStyle = '#05080d'; c.fillRect(0, 0, 1024, 256);
  const box = (x: number, label: string, val: string, color = '#7df9ff') => {
    c.fillStyle = '#0d1520'; c.fillRect(x, 16, 190, 150); c.strokeStyle = '#1f3448'; c.lineWidth = 3; c.strokeRect(x, 16, 190, 150);
    c.fillStyle = '#7f95ad'; c.font = 'bold 22px monospace'; c.fillText(label, x + 14, 46);
    c.fillStyle = color; c.font = 'bold 54px monospace'; c.fillText(val, x + 14, 120);
  };
  const spd = metric ? s.speed * 3.6 : s.speed * KT, alt = metric ? s.y - 3.7 : (s.y - 3.7) * FT;
  box(10, metric ? 'SPD KM/H' : 'SPD KT', String(Math.round(spd)));
  box(212, metric ? 'ALT M' : 'ALT FT', String(Math.max(0, Math.round(alt))));
  box(414, 'HDG', String(Math.round(wrap360(s.heading))).padStart(3, '0') + '°');
  box(616, 'V/S FPM', String(Math.round(s.vs * FPM / 10) * 10), s.vs * FPM < -1000 ? '#ffb020' : '#7df9ff');
  c.fillStyle = '#0d1520'; c.fillRect(818, 16, 196, 150);
  c.fillStyle = '#7f95ad'; c.font = 'bold 22px monospace'; c.fillText('FUEL', 832, 46);
  c.fillStyle = '#1f3448'; c.fillRect(832, 60, 168, 26); c.fillStyle = s.fuel < 0.15 ? '#ff4d4d' : '#39e27d'; c.fillRect(832, 60, 168 * s.fuel, 26);
  c.fillStyle = '#7f95ad'; c.fillText('THR ' + Math.round(s.throttle * 100) + '%', 832, 120);
  c.fillText(s.engineOn ? 'ENG RUN' : s.startTimer > 0 ? 'ENG START' : 'ENG OFF', 832, 152);
  const lamp = (x: number, on: boolean, txt: string, col: string) => {
    c.fillStyle = on ? col : '#1a222c'; c.fillRect(x, 186, 150, 54); c.fillStyle = on ? '#000' : '#4a5868'; c.font = 'bold 22px monospace'; c.fillText(txt, x + 10, 222);
  };
  lamp(10, s.gearAnim > 0.98, 'GEAR DN', '#39e27d'); lamp(170, s.gearAnim > 0.02 && s.gearAnim < 0.98, 'GEAR TR', '#ffb020');
  lamp(330, s.flaps > 0, 'FLAPS ' + ['UP', '1', 'FULL'][s.flaps], '#7df9ff'); lamp(490, s.brake, 'BRAKE', '#ffb020');
  lamp(650, s.warn.stall || s.warn.pullUp, s.warn.pullUp ? 'PULL UP' : 'STALL', '#ff4d4d');
  lamp(810, s.warn.gear || s.warn.overspeed || s.warn.fuel, s.warn.gear ? 'GEAR!' : s.warn.overspeed ? 'OVRSPD' : 'FUEL LO', '#ffb020');
}

function Windscreen({ sim, rain }: { sim: Sim; rain: number }) {
  const { cv, ctx, tex } = useCanvas(256, 128);
  const drops = useRef<{ x: number; y: number; r: number }[]>([]);
  const acc = useRef(0);
  useFrame((_, dt) => {
    acc.current += dt; if (acc.current < 0.05) return; const step = acc.current; acc.current = 0;
    const d = drops.current;
    if (rain > 0) for (let i = 0; i < rain * 40 * step * 10; i++) d.push({ x: Math.random() * 256, y: Math.random() * 128, r: 1 + Math.random() * 2.5 });
    if (sim.wipers) { const w = (Math.sin(sim.wiperPhase) + 1) / 2 * 256; drops.current = d.filter(p => Math.abs(p.x - w) > 22); }
    else { d.forEach(p => { p.y += p.r * 0.3; }); drops.current = d.filter(p => p.y < 130); }
    if (drops.current.length > 700) drops.current.splice(0, drops.current.length - 700);
    ctx.clearRect(0, 0, cv.width, cv.height); ctx.fillStyle = 'rgba(210,230,255,0.55)';
    drops.current.forEach(p => { ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); });
    tex.needsUpdate = true;
  });
  return (
    <mesh position={[0, 1.02, -14.95]} rotation-x={-0.35}>
      <planeGeometry args={[2.7, 0.9]} />
      <meshBasicMaterial map={tex} transparent depthWrite={false} />
    </mesh>
  );
}

export function Cockpit({ sim, rain, metric, visible }: { sim: Sim; rain: number; metric: boolean; visible: boolean }) {
  const { ctx, tex } = useCanvas(1024, 256);
  const thr = useRef<THREE.Group>(null), yoke = useRef<THREE.Group>(null), wl = useRef<THREE.Group>(null), wr = useRef<THREE.Group>(null);
  const warnL = useRef<THREE.MeshStandardMaterial>(null), cautL = useRef<THREE.MeshStandardMaterial>(null);
  const t = useRef(0);
  useFrame(({ clock }, dt) => {
    if (!visible) return;
    t.current += dt;
    if (t.current > 0.1) { t.current = 0; drawPanel(ctx, sim, metric); tex.needsUpdate = true; }
    if (thr.current) thr.current.rotation.x = -0.2 - sim.throttle * 0.9;
    if (yoke.current) { yoke.current.position.z = -14.15 + sim.input.pitch * 0.08; yoke.current.rotation.z = -sim.input.steer * 0.6; }
    const wa = sim.wipers ? Math.sin(sim.wiperPhase) * 0.9 : -0.9;
    if (wl.current) wl.current.rotation.z = wa; if (wr.current) wr.current.rotation.z = wa;
    const blink = Math.sin(clock.elapsedTime * 10) > 0;
    if (warnL.current) warnL.current.emissiveIntensity = (sim.warn.pullUp || sim.warn.stall) && blink ? 3 : 0.05;
    if (cautL.current) cautL.current.emissiveIntensity = (sim.warn.gear || sim.warn.overspeed || sim.warn.fuel) && blink ? 3 : 0.05;
  });
  const dark = '#2b3038', mid = '#3d434c';
  return (
    <group visible={visible}>
      <mesh position={[0, -0.25, -13.5]}><boxGeometry args={[3.2, 0.1, 4]} /><meshStandardMaterial color="#22262c" /></mesh>
      <mesh position={[0, 0.25, -14.75]} rotation-x={-0.25}><boxGeometry args={[3.0, 0.75, 0.2]} /><meshStandardMaterial color={dark} roughness={0.7} /></mesh>
      <mesh position={[0, 0.3, -14.62]} rotation-x={-0.25}><planeGeometry args={[2.6, 0.65]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>
      <mesh position={[0, 0.68, -14.75]}><boxGeometry args={[3.0, 0.12, 0.6]} /><meshStandardMaterial color="#1c2026" /></mesh>
      <mesh position={[-0.35, 0.76, -14.55]}><boxGeometry args={[0.22, 0.06, 0.1]} /><meshStandardMaterial ref={warnL} color="#5a1010" emissive="#ff2a2a" /></mesh>
      <mesh position={[0.35, 0.76, -14.55]}><boxGeometry args={[0.22, 0.06, 0.1]} /><meshStandardMaterial ref={cautL} color="#5a4010" emissive="#ffb020" /></mesh>
      {[-1.45, 0, 1.45].map(x => <mesh key={x} position={[x, 1.05, -14.95]} rotation-x={-0.35}><boxGeometry args={[0.08, 0.95, 0.08]} /><meshStandardMaterial color={mid} /></mesh>)}
      <mesh position={[0, 1.5, -14.75]}><boxGeometry args={[3.1, 0.1, 0.4]} /><meshStandardMaterial color={mid} /></mesh>
      <mesh position={[0, 1.6, -13.4]} rotation-x={0.15}><boxGeometry args={[2.0, 0.08, 1.6]} /><meshStandardMaterial color="#353b44" /></mesh>
      {[-1.6, 1.6].map(x => <group key={x}>
        <mesh position={[x, 0.1, -13.5]}><boxGeometry args={[0.1, 0.7, 3]} /><meshStandardMaterial color="#454c56" /></mesh>
        <mesh position={[x * 0.97, 1.4, -13.4]}><boxGeometry args={[0.1, 0.3, 3]} /><meshStandardMaterial color="#454c56" /></mesh>
        <mesh position={[x, 0.95, -12.3]}><boxGeometry args={[0.1, 1.0, 0.1]} /><meshStandardMaterial color={mid} /></mesh>
      </group>)}
      <mesh position={[0, 0.6, -11.6]}><boxGeometry args={[3.2, 2.0, 0.1]} /><meshStandardMaterial color="#59606b" /></mesh>
      <mesh position={[0, 0.5, -11.66]}><boxGeometry args={[0.8, 1.6, 0.05]} /><meshStandardMaterial color="#7a8290" metalness={0.3} /></mesh>
      {[-0.5, 0.5].map(x => <group key={x} position={[x, 0, -12.6]}>
        <mesh position={[0, 0.05, 0]}><boxGeometry args={[0.55, 0.15, 0.55]} /><meshStandardMaterial color="#1f3a5c" /></mesh>
        <mesh position={[0, 0.45, 0.28]}><boxGeometry args={[0.55, 0.8, 0.12]} /><meshStandardMaterial color="#1f3a5c" /></mesh>
      </group>)}
      <mesh position={[0, -0.05, -13.9]}><boxGeometry args={[0.45, 0.45, 1.0]} /><meshStandardMaterial color="#262b33" /></mesh>
      <group ref={thr} position={[0, 0.2, -13.7]}>
        <mesh position={[0, 0.15, 0]}><boxGeometry args={[0.05, 0.3, 0.05]} /><meshStandardMaterial color="#aab3bf" metalness={0.6} /></mesh>
        <mesh position={[0, 0.3, 0]}><boxGeometry args={[0.22, 0.06, 0.08]} /><meshStandardMaterial color="#e6e9ee" /></mesh>
      </group>
      <group ref={yoke} position={[-0.5, 0.25, -14.15]}>
        <mesh rotation-x={Math.PI / 2}><cylinderGeometry args={[0.03, 0.03, 0.3]} /><meshStandardMaterial color="#20242a" /></mesh>
        <mesh position={[0, 0.05, 0.15]}><boxGeometry args={[0.42, 0.06, 0.05]} /><meshStandardMaterial color="#20242a" /></mesh>
        {[-0.21, 0.21].map(x => <mesh key={x} position={[x, 0.12, 0.15]}><boxGeometry args={[0.05, 0.18, 0.05]} /><meshStandardMaterial color="#20242a" /></mesh>)}
      </group>
      {[[-0.7, wl], [0.7, wr]].map(([x, r]: any) => (
        <group key={x} ref={r} position={[x, 0.6, -14.85]}>
          <mesh position={[0, 0.4, 0]}><boxGeometry args={[0.03, 0.8, 0.02]} /><meshStandardMaterial color="#111" /></mesh>
        </group>
      ))}
      <Windscreen sim={sim} rain={rain} />
      <pointLight position={[0, 1.3, -13.6]} intensity={0.6} distance={4} color="#d8e6ff" />
    </group>
  );
}
