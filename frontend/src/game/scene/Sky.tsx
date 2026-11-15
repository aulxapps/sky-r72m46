import * as THREE from 'three';
import { useEffect, useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import { WeatherPreset } from '../data';

export interface Palette { top: string; horizon: string; sun: string; sunI: number; elev: number; hemiSky: string; hemiGround: string; hemiI: number; night: number; glow: number; envI: number }
export function paletteFor(wx: WeatherPreset): Palette {
  const base: Palette[] = [
    { top: '#1f6fd6', horizon: '#cfe6fb', sun: '#fff1d6', sunI: 2.6, elev: 38, hemiSky: '#cfe6ff', hemiGround: '#5d7f43', hemiI: 0.45, night: 0, glow: 1, envI: 0.9 },
    { top: '#26336e', horizon: '#ffa065', sun: '#ffb07a', sunI: 2.0, elev: 5, hemiSky: '#ffc9a3', hemiGround: '#5d4a3a', hemiI: 0.35, night: 0.3, glow: 1.6, envI: 0.8 },
    { top: '#02040b', horizon: '#13213f', sun: '#a8bcff', sunI: 0.35, elev: 35, hemiSky: '#3a4b78', hemiGround: '#121218', hemiI: 0.3, night: 1, glow: 0.15, envI: 0.35 },
  ];
  const p = { ...base[wx.time] };
  if (wx.cloud > 0.8 || wx.fog > 0.5) {
    const g = wx.time === 2 ? ['#05070c', '#1a2230'] : ['#6f7c89', '#c2cad2'];
    p.top = g[0]; p.horizon = g[1]; p.sunI *= 0.4; p.hemiI *= 1.6; p.glow = 0; p.envI *= 0.8;
  }
  return p;
}

export function sunDirection(p: Palette) {
  const e = p.elev * Math.PI / 180, az = 120 * Math.PI / 180;
  return new THREE.Vector3(Math.sin(az) * Math.cos(e), Math.sin(e), -Math.cos(az) * Math.cos(e));
}

function skyMaterial(p: Palette) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(p.top) }, hor: { value: new THREE.Color(p.horizon) }, sunDir: { value: sunDirection(p) }, sunCol: { value: new THREE.Color(p.sun) }, glow: { value: p.glow } },
    vertexShader: 'varying vec3 vp; void main(){ vp = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform vec3 top; uniform vec3 hor; uniform vec3 sunDir; uniform vec3 sunCol; uniform float glow; varying vec3 vp;
      void main(){ vec3 d = normalize(vp); float h = max(d.y, 0.0);
        vec3 c = mix(hor, top, pow(h, 0.5));
        c = mix(c, hor * 1.05, smoothstep(0.08, 0.0, h) * 0.6);
        if (d.y < 0.0) c = mix(hor, hor * 0.55, min(-d.y * 4.0, 1.0));
        float s = max(dot(d, sunDir), 0.0);
        c += sunCol * (pow(s, 900.0) * 6.0 + pow(s, 60.0) * 0.35 + pow(s, 6.0) * 0.18) * glow;
        gl_FragColor = vec4(c, 1.0); }`,
  });
}

export function SkyDome({ p }: { p: Palette }) {
  const { gl, scene } = useThree();
  const mat = useMemo(() => skyMaterial(p), [p]);
  useEffect(() => {
    const pm = new THREE.PMREMGenerator(gl); const es = new THREE.Scene();
    es.add(new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), mat));
    const rt = pm.fromScene(es, 0.02, 0.1, 1000);
    scene.environment = rt.texture; (scene as any).environmentIntensity = p.envI;
    return () => { scene.environment = null; rt.dispose(); pm.dispose(); };
  }, [gl, scene, mat, p.envI]);
  const stars = useMemo(() => {
    const g = new THREE.BufferGeometry(); const a: number[] = [];
    for (let i = 0; i < 2000; i++) { const t = Math.random() * 6.28, u = Math.random() * 0.95 + 0.05, r = 25000; a.push(Math.cos(t) * Math.sqrt(1 - u * u) * r, u * r, Math.sin(t) * Math.sqrt(1 - u * u) * r); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); return g;
  }, []);
  return (
    <group>
      <mesh material={mat} renderOrder={-10}><sphereGeometry args={[30000, 32, 16]} /></mesh>
      {p.night > 0.5 && <points geometry={stars}><pointsMaterial color="#ffffff" size={1.6} sizeAttenuation={false} fog={false} /></points>}
    </group>
  );
}
