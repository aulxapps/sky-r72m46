import * as THREE from 'three';
import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Sim } from '../sim';
import { DEG, WeatherPreset, clamp, lerp } from '../data';
import { audio } from '../audio';
import { SkyDome, paletteFor, sunDirection } from './Sky';
import { World } from './World';
import { Clouds, Rain, Lightning } from './Weather';
import { PlaneModel } from './Plane';
import { Cockpit, EYE } from './Cockpit';

export const CAMERAS = ['cockpit', 'chase', 'leftWing', 'rightWing', 'orbit'] as const;
export type CamMode = typeof CAMERAS[number];
export const CAM_LABEL: Record<CamMode, string> = { cockpit: 'Cockpit', chase: 'Chase', leftWing: 'Left wing', rightWing: 'Right wing', orbit: 'Free orbit' };
export interface Look { yaw: number; pitch: number; zoom: number; orbitYaw: number; orbitPitch: number }

interface Props { sim: Sim; wx: WeatherPreset; cam: CamMode; look: React.MutableRefObject<Look>; graphics: string; metric: boolean; color: string; accent: string }

function Rig({ sim, cam, look, plane }: { sim: Sim; cam: CamMode; look: React.MutableRefObject<Look>; plane: React.RefObject<THREE.Group> }) {
  const { camera } = useThree();
  const tr = useRef({ t: 1, pos: new THREE.Vector3(), quat: new THREE.Quaternion() });
  const chasePos = useRef<THREE.Vector3 | null>(null);
  const prev = useRef(cam);
  useFrame((_, dt) => {
    const p = plane.current; if (!p) return;
    if (prev.current !== cam) { tr.current = { t: 0, pos: camera.position.clone(), quat: camera.quaternion.clone() }; prev.current = cam; }
    const L = look.current; const pc = camera as THREE.PerspectiveCamera;
    const pos = new THREE.Vector3(), quat = new THREE.Quaternion(), m = new THREE.Matrix4();
    const up = new THREE.Vector3(0, 1, 0);
    let fov = 60;
    if (cam === 'cockpit') {
      pos.copy(EYE).applyMatrix4(p.matrixWorld);
      quat.copy(p.quaternion).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(L.pitch, L.yaw, 0, 'YXZ')));
      fov = clamp(70 / L.zoom, 25, 85);
    } else if (cam === 'chase') {
      const hq = new THREE.Quaternion().setFromAxisAngle(up, -sim.heading * DEG);
      const want = new THREE.Vector3(0, 9, 42 / L.zoom).applyQuaternion(hq).add(p.position);
      if (!chasePos.current) chasePos.current = want.clone();
      chasePos.current.lerp(want, 1 - Math.exp(-dt * 4)); pos.copy(chasePos.current);
      m.lookAt(pos, p.position.clone().add(new THREE.Vector3(0, 2, 0)), up); quat.setFromRotationMatrix(m);
    } else if (cam === 'orbit') {
      const d = 55 / L.zoom;
      pos.set(Math.sin(L.orbitYaw) * Math.cos(L.orbitPitch) * d, Math.sin(L.orbitPitch) * d, Math.cos(L.orbitYaw) * Math.cos(L.orbitPitch) * d).add(p.position);
      m.lookAt(pos, p.position, up); quat.setFromRotationMatrix(m);
    } else {
      const s = cam === 'leftWing' ? -1 : 1;
      pos.set(s * 19, 1.2, 9).applyMatrix4(p.matrixWorld);
      const tgt = new THREE.Vector3(s * 2, -0.5, -8).applyMatrix4(p.matrixWorld);
      m.lookAt(pos, tgt, up.clone().applyQuaternion(p.quaternion)); quat.setFromRotationMatrix(m);
    }
    if (cam !== 'chase') chasePos.current = null;
    const T = tr.current;
    if (T.t < 1) {
      T.t = Math.min(1, T.t + dt / 0.6); const e = T.t * T.t * (3 - 2 * T.t);
      camera.position.lerpVectors(T.pos, pos, e); camera.quaternion.slerpQuaternions(T.quat, quat, e);
    } else { camera.position.copy(pos); camera.quaternion.copy(quat); }
    if (!sim.onGround && sim.wx.wind > 6) camera.position.y += Math.sin(sim.time * 23) * 0.015 * sim.wx.wind / 6;
    pc.fov = lerp(pc.fov, fov, 0.2); pc.near = cam === 'cockpit' ? 0.05 : 0.5; pc.updateProjectionMatrix();
  });
  return null;
}

function Loop({ sim, plane, cam, wx, sun, sunTarget }: { sim: Sim; plane: React.RefObject<THREE.Group>; cam: CamMode; wx: WeatherPreset; sun: React.RefObject<THREE.DirectionalLight>; sunTarget: THREE.Object3D }) {
  const dir = useMemo(() => sunDirection(paletteFor(wx)), [wx]);
  useFrame((_, rdt) => {
    const dt = Math.min(rdt, 0.25), n = Math.ceil(dt / 0.025);
    for (let i = 0; i < n; i++) sim.step(dt / n);
    const p = plane.current;
    if (p) { p.position.set(sim.x, sim.y, sim.z); p.rotation.set(sim.pitch * DEG, -sim.heading * DEG, -sim.bank * DEG, 'YXZ'); p.updateMatrixWorld(); }
    if (sun.current && p) { sun.current.position.copy(p.position).addScaledVector(dir, 600); sunTarget.position.copy(p.position); sunTarget.updateMatrixWorld(); }
    if (!sim.paused) audio.update({ rpm: sim.rpm, speed: sim.speed, onGround: sim.onGround, braking: sim.brake, rain: wx.rain, cockpit: cam === 'cockpit' });
  });
  return null;
}

export default function GameScene({ sim, wx, cam, look, graphics, metric, color, accent }: Props) {
  const plane = useRef<THREE.Group>(null), sun = useRef<THREE.DirectionalLight>(null), hemi = useRef<THREE.HemisphereLight>(null);
  const pal = useMemo(() => paletteFor(wx), [wx]);
  const sunTarget = useMemo(() => new THREE.Object3D(), []);
  const shadows = graphics !== 'low';
  const fogFar = lerp(26000, 1400, wx.fog);
  const tint = wx.time === 2 ? '#5a6478' : wx.rain > 0 ? '#9aa3ad' : wx.time === 1 ? '#ffd2b8' : '#ffffff';
  useEffect(() => () => { audio.stopLoops(); }, []);
  return (
    <Canvas shadows={shadows} dpr={graphics === 'high' ? [1, 2] : graphics === 'medium' ? [1, 1.5] : [0.75, 1]}
      gl={{ antialias: graphics !== 'low', powerPreference: 'high-performance', logarithmicDepthBuffer: true }}
      camera={{ fov: 60, near: 0.1, far: 40000, position: [0, 10, 40] }} style={{ position: 'absolute', inset: 0, touchAction: 'none' }}
      onCreated={({ gl }) => { gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.05; }}>
      <fog attach="fog" args={[pal.horizon, 300, fogFar]} />
      <SkyDome p={pal} />
      <hemisphereLight ref={hemi} args={[pal.hemiSky, pal.hemiGround, pal.hemiI]} />
      <primitive object={sunTarget} />
      <directionalLight ref={sun} color={pal.sun} intensity={pal.sunI} target={sunTarget} castShadow={shadows}
        shadow-mapSize-width={graphics === 'high' ? 2048 : 1024} shadow-mapSize-height={graphics === 'high' ? 2048 : 1024}
        shadow-camera-left={-60} shadow-camera-right={60} shadow-camera-top={60} shadow-camera-bottom={-60} shadow-camera-far={1500} shadow-bias={-0.0005} />
      <World sim={sim} night={pal.night} wet={wx.rain > 0} graphics={graphics} />
      <Clouds wx={wx} count={graphics === 'low' ? 18 : graphics === 'medium' ? 32 : 55} tint={tint} />
      <Rain wx={wx} count={graphics === 'low' ? 350 : graphics === 'medium' ? 800 : 1500} />
      <Lightning wx={wx} light={hemi} />
      <group ref={plane}>
        <PlaneModel sim={sim} color={color} accent={accent} cockpitView={cam === 'cockpit'} night={pal.night} shadows={shadows} />
        <Cockpit sim={sim} rain={wx.rain} metric={metric} visible={cam === 'cockpit'} />
      </group>
      <Loop sim={sim} plane={plane} cam={cam} wx={wx} sun={sun} sunTarget={sunTarget} />
      <Rig sim={sim} cam={cam} look={look} plane={plane} />
    </Canvas>
  );
}
