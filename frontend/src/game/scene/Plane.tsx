import * as THREE from 'three';
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sim } from '../sim';

// Low-poly fictional passenger jet. Forward = -z.
export function PlaneModel({ sim, color, accent, cockpitView, night, shadows }: { sim: Sim; color: string; accent: string; cockpitView: boolean; night: number; shadows: boolean }) {
  const gear = useRef<THREE.Group[]>([]), flaps = useRef<THREE.Group[]>([]), fans = useRef<THREE.Mesh[]>([]);
  const strobe = useRef<THREE.MeshBasicMaterial>(null), beacon = useRef<THREE.MeshBasicMaterial>(null), elev = useRef<THREE.Group>(null), rud = useRef<THREE.Group>(null);
  useFrame(({ clock }, dt) => {
    const g = sim.gearAnim;
    gear.current.forEach(m => { if (!m) return; m.rotation.x = (1 - g) * (Math.PI / 2) * (m.userData.nose ? -1 : 1); m.visible = g > 0.02; });
    flaps.current.forEach(m => { if (m) m.rotation.x = sim.flapAnim * 0.18; });
    fans.current.forEach(m => { if (m) m.rotation.z += sim.rpm * dt * 40; });
    if (elev.current) elev.current.rotation.x = sim.input.pitch * 0.3;
    if (rud.current) rud.current.rotation.y = -sim.input.steer * 0.3;
    const t = clock.elapsedTime;
    if (strobe.current) strobe.current.color.setScalar(t % 1.2 < 0.06 ? 4 : 0.1);
    if (beacon.current) beacon.current.color.setRGB(Math.sin(t * 6) > 0.6 ? 3 : 0.2, 0, 0);
  });
  const paint = <meshStandardMaterial color={color} roughness={0.35} metalness={0.25} />;
  const acc = <meshStandardMaterial color={accent} roughness={0.4} metalness={0.2} />;
  const metal = <meshStandardMaterial color="#9aa3ad" roughness={0.3} metalness={0.8} />;
  return (
    <group>
      <group visible={!cockpitView}>
        <mesh rotation-x={Math.PI / 2} castShadow={shadows}><cylinderGeometry args={[2, 2, 26, 18]} />{paint}</mesh>
        <mesh position={[0, 0, -13]} rotation-x={-Math.PI / 2} scale={[1, 2.4, 1]} castShadow={shadows}><sphereGeometry args={[2, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />{paint}</mesh>
        <mesh position={[0, 0.9, -16.8]} rotation-x={-0.5}><boxGeometry args={[2.4, 0.6, 1.4]} /><meshStandardMaterial color="#0f1a26" metalness={0.8} roughness={0.1} /></mesh>
        <mesh position={[0, 0.3, 17.5]} rotation-x={Math.PI / 2 - 0.1} castShadow={shadows}><coneGeometry args={[2, 9, 18]} />{paint}</mesh>
        <mesh position={[0, -0.6, 0]} rotation-x={Math.PI / 2}><cylinderGeometry args={[2.02, 2.02, 24, 18, 1, true, Math.PI * 0.75, Math.PI * 0.5]} />{acc}</mesh>
        {Array.from({ length: 16 }).map((_, i) => [-1, 1].map(s => (
          <mesh key={i + '' + s} position={[s * 1.98, 0.5, -10 + i * 1.4]} rotation-y={s * Math.PI / 2}><planeGeometry args={[0.35, 0.45]} /><meshBasicMaterial color={night > 0.5 ? '#ffd890' : '#1b2633'} side={THREE.DoubleSide} /></mesh>
        )))}
      </group>
      {[-1, 1].map(s => (
        <group key={s}>
          <mesh position={[s * 9, -1, 1.5]} rotation-y={s * 0.45} castShadow={shadows}><boxGeometry args={[16, 0.45, 4.2]} />{paint}</mesh>
          <group ref={el => { if (el) flaps.current[s > 0 ? 1 : 0] = el; }} position={[s * 7, -1.05, 5.0]} rotation-y={s * 0.45}>
            <mesh position={[0, 0, 0.6]}><boxGeometry args={[9, 0.25, 1.2]} />{metal}</mesh>
          </group>
          <mesh position={[s * 16.6, -0.2, 5.8]} rotation-y={s * 0.45}><boxGeometry args={[0.3, 2, 1.4]} />{acc}</mesh>
          <mesh position={[s * 16.9, -0.7, 5]}><sphereGeometry args={[0.18, 6, 6]} /><meshBasicMaterial color={s < 0 ? '#ff2020' : '#20ff40'} toneMapped={false} /></mesh>
          <group position={[s * 6, -2.2, -2.5]}>
            <mesh rotation-x={Math.PI / 2} castShadow={shadows}><cylinderGeometry args={[1.25, 1.1, 4.4, 16, 1, true]} /><meshStandardMaterial color="#d7dce2" metalness={0.5} roughness={0.3} side={THREE.DoubleSide} /></mesh>
            <mesh ref={el => { if (el) fans.current[s > 0 ? 1 : 0] = el; }} position={[0, 0, -1.9]}><circleGeometry args={[1.15, 12]} /><meshStandardMaterial color="#2a2f36" metalness={0.7} side={THREE.DoubleSide} /></mesh>
            <mesh ref={el => { if (el) fans.current[s > 0 ? 3 : 2] = el; }} position={[0, 0, -1.88]}><boxGeometry args={[2.2, 0.2, 0.05]} /><meshStandardMaterial color="#c0c6cf" metalness={0.8} /></mesh>
            <mesh position={[0, 1.1, 0.6]}><boxGeometry args={[0.4, 1.0, 2.4]} />{paint}</mesh>
          </group>
          <group ref={el => { if (el) gear.current[s > 0 ? 1 : 0] = el; }} position={[s * 2.8, -1.4, 2.5]}>
            <mesh position={[0, -0.85, 0]}><cylinderGeometry args={[0.12, 0.12, 1.8]} />{metal}</mesh>
            {[-0.3, 0.3].map(dz => <mesh key={dz} position={[0, -1.75, dz * 2]} rotation-z={Math.PI / 2}><cylinderGeometry args={[0.55, 0.55, 0.5, 12]} /><meshStandardMaterial color="#15171a" /></mesh>)}
          </group>
        </group>
      ))}
      <group ref={el => { if (el) { el.userData.nose = true; gear.current[2] = el; } }} position={[0, -1.4, -10.5]}>
        <mesh position={[0, -0.95, 0]}><cylinderGeometry args={[0.1, 0.1, 1.9]} />{metal}</mesh>
        <mesh position={[0, -1.9, 0]} rotation-z={Math.PI / 2}><cylinderGeometry args={[0.4, 0.4, 0.5, 10]} /><meshStandardMaterial color="#15171a" /></mesh>
      </group>
      <group position={[0, 1.2, 16]}>
        <mesh position={[0, 3.4, 1.2]} rotation-x={-0.45} castShadow={shadows}><boxGeometry args={[0.45, 7, 4.4]} />{acc}</mesh>
        <group ref={rud} position={[0, 3.4, 3.6]}><mesh rotation-x={-0.45} position={[0, 0, 0.6]}><boxGeometry args={[0.35, 6, 1.2]} />{acc}</mesh></group>
        <mesh position={[0, 6.6, 3.2]}><sphereGeometry args={[0.2, 6, 6]} /><meshBasicMaterial ref={strobe} color="#fff" toneMapped={false} /></mesh>
        {[-1, 1].map(s => <mesh key={s} position={[s * 3.4, -0.4, 2]} rotation-y={s * 0.5} castShadow={shadows}><boxGeometry args={[6, 0.3, 2.6]} />{paint}</mesh>)}
        <group ref={elev} position={[0, -0.4, 3.6]}><mesh position={[0, 0, 0.3]}><boxGeometry args={[9, 0.2, 0.8]} />{acc}</mesh></group>
      </group>
      <mesh position={[0, 2.05, 0]}><sphereGeometry args={[0.18, 6, 6]} /><meshBasicMaterial ref={beacon} color="#f00" toneMapped={false} /></mesh>
      {night > 0.5 && <pointLight position={[0, -1, -22]} intensity={60} distance={180} decay={1} color="#fff4d6" />}
    </group>
  );
}
