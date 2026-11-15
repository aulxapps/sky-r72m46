import { useEffect, useMemo, useRef, useState, lazy, Suspense } from 'react';
import { useNavigate } from 'react-router-dom';
import { Power, PlaneTakeoff, CircleDot, Layers, Octagon, Droplets, Camera, Pause, Play as PlayIcon, RotateCcw, Home, Flag, Navigation, Volume2, VolumeX, EyeOff } from 'lucide-react';
import { Sim, Report } from '../game/sim';
import { AIRCRAFT, weatherById, KT, FT, FPM, angDiff, wrap360 } from '../game/data';
import { RINGS, THRESHOLD } from '../game/world';
import { audio } from '../game/audio';
import { useStore, addFlight, updateSettings } from '../game/storage';
import { CAMERAS, CAM_LABEL, CamMode, Look } from '../game/scene/GameScene';
import { Joystick, SpeedSlider, useKeyboard } from '../game/ui/Controls';
import { Results } from '../game/ui/Results';
import { hapticForEvent } from '../native/haptics';
import { maybeShowFlightInterstitial } from '../native/ads';
import { enterFlightImmersive, exitFlightImmersive } from '../native/immersive';

const GameScene = lazy(() => import('../game/scene/GameScene'));

function useSnapshot(sim: Sim) {
  const [, setT] = useState(0);
  useEffect(() => { const i = setInterval(() => setT(t => t + 1), 100); return () => clearInterval(i); }, []);
  return sim;
}

function HudBtn({ id, icon, label, on, onClick, disabled }: { id: string; icon: React.ReactNode; label: string; on?: boolean; onClick: () => void; disabled?: boolean }) {
  return <button data-testid={id} className={`sv-hud-btn ${on ? 'on' : ''}`} disabled={disabled} onClick={() => { audio.sfx('click'); hapticForEvent('click'); onClick(); }}>{icon}<span>{label}</span></button>;
}

function TopBar({ sim, metric }: { sim: Sim; metric: boolean }) {
  const spd = metric ? `${Math.round(sim.speed * 3.6)} km/h` : `${Math.round(sim.speed * KT)} kt`;
  const alt = metric ? `${Math.max(0, Math.round(sim.y - 3.7))} m` : `${Math.max(0, Math.round((sim.y - 3.7) * FT))} ft`;
  const tgt = sim.ring < RINGS.length ? RINGS[sim.ring] : { x: THRESHOLD.x, z: THRESHOLD.z };
  const brg = wrap360(Math.atan2(tgt.x - sim.x, -(tgt.z - sim.z)) * 180 / Math.PI);
  const dist = Math.hypot(tgt.x - sim.x, tgt.z - sim.z);
  return (
    <div className="sv-top">
      <div className="sv-read" data-testid="hud-speed"><label>SPEED</label><b>{spd}</b></div>
      <div className="sv-read" data-testid="hud-altitude"><label>ALTITUDE</label><b>{alt}</b></div>
      <div className="sv-read" data-testid="hud-heading"><label>HEADING</label><b>{String(Math.round(sim.heading)).padStart(3, '0')}°</b></div>
      <div className="sv-read" data-testid="hud-vs"><label>CLIMB</label><b>{Math.round(sim.vs * FPM / 10) * 10}</b></div>
      <div className="sv-read" data-testid="hud-fuel"><label>FUEL</label><div className="sv-fuel"><i style={{ width: `${sim.fuel * 100}%` }} /></div></div>
      <div className="sv-nav" data-testid="hud-next-target">
        <Navigation size={18} style={{ transform: `rotate(${angDiff(brg, sim.heading)}deg)` }} />
        <span>{sim.ring < RINGS.length ? `Ring ${sim.ring + 1}/${RINGS.length}` : 'Runway 34'} · {(dist / 1000).toFixed(1)} km</span>
      </div>
    </div>
  );
}

function Warnings({ sim }: { sim: Sim }) {
  const w = sim.warn; const list: [boolean, string, string][] = [
    [w.pullUp, 'PULL UP', 'red'], [w.stall, 'STALL — ADD SPEED', 'red'], [w.gear, 'GEAR NOT DOWN', 'amber'], [w.overspeed, 'OVERSPEED', 'amber'], [w.fuel, 'LOW FUEL', 'amber'],
  ];
  const on = list.filter(l => l[0]);
  return (
    <div className="sv-warns">
      {on.map(l => <div key={l[1]} className={`sv-warn ${l[2]}`} data-testid="hud-warning">{l[1]}</div>)}
      {sim.landingAssistActive && <div className="sv-badge" data-testid="landing-assist-badge">LANDING ASSIST</div>}
    </div>
  );
}

function hint(sim: Sim) {
  if (!sim.engineOn && sim.startTimer <= 0) return 'Tap ENGINE to start, then TAKEOFF — or drag SPEED up.';
  if (sim.startTimer > 0) return 'Engine starting…';
  if (sim.onGround && !sim.t.liftoff) return sim.brake ? 'Release the BRAKE or press TAKEOFF.' : 'Accelerating… push the stick UP at rotation speed.';
  if (!sim.onGround && sim.gearDown && !sim.landed && sim.ring < 1 && sim.y > 80) return 'Positive climb — raise the GEAR.';
  if (sim.ring < RINGS.length) return 'Fly through the glowing gold rings.';
  if (!sim.gearDown) return 'Lower the GEAR and set FLAPS FULL for landing.';
  if (!sim.onGround) return 'Line up with runway 34, reduce speed, gentle descent.';
  return 'Touchdown! Apply BRAKE to stop.';
}

export default function PlayPage() {
  const nav = useNavigate();
  const { settings } = useStore();
  const spec = AIRCRAFT[0]; const wx = weatherById(settings.weather);
  const sim = useMemo(() => new Sim(spec, wx), [spec, wx]);
  useSnapshot(sim);
  const [cam, setCam] = useState<CamMode>('cockpit');
  const [hud, setHud] = useState(true);
  const [report, setReport] = useState<{ r: Report; best: boolean } | null>(null);
  const [toast, setToast] = useState('');
  const [portraitOk, setPortraitOk] = useState(false);
  const look = useRef<Look>({ yaw: 0, pitch: -0.12, zoom: 1, orbitYaw: 0.6, orbitPitch: 0.25 });
  sim.assist = settings.assist; sim.landingAssist = settings.landingAssist;
  useEffect(() => { (window as any).__sim = sim; }, [sim]);

  useEffect(() => { audio.unlock(); audio.setVolume(settings.volume, settings.sound); audio.startLoops(); }, [settings.volume, settings.sound]);
  useEffect(() => { void enterFlightImmersive(); return () => { void exitFlightImmersive(); }; }, []);
  useEffect(() => {
    if (!report) return;
    const t = setTimeout(() => { void maybeShowFlightInterstitial(); }, 900);
    return () => clearTimeout(t);
  }, [report]);
  useEffect(() => sim.on(e => {
    audio.sfx(e);
    hapticForEvent(e);
    const msg: Record<string, string> = { liftoff: 'Liftoff!', ring: `Checkpoint ${sim.ring}/${RINGS.length}!`, touchdown: `Touchdown ${Math.round(sim.t.tdFpm || 0)} fpm`, engineStart: 'Engine starting', gear: sim.gearDown ? 'Gear down' : 'Gear up', flaps: `Flaps ${['UP', '1', 'FULL'][sim.flaps]}` };
    if (msg[e]) { setToast(msg[e]); setTimeout(() => setToast(''), 1800); }
    if (e === 'complete' || e === 'crash') setTimeout(() => finish(), e === 'crash' ? 1200 : 400);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [sim]);
  useEffect(() => { let last = -1; const i = setInterval(() => { const ph = Math.floor(sim.wiperPhase / Math.PI); if (sim.wipers && ph !== last) { last = ph; audio.sfx('wiper'); } }, 100); return () => clearInterval(i); }, [sim]);
  useEffect(() => { const i = setInterval(() => { if (!sim.paused && (sim.warn.pullUp || sim.warn.stall || sim.warn.gear)) audio.sfx('warning'); }, 500); return () => clearInterval(i); }, [sim]);

  const finish = () => {
    sim.paused = true; const r = sim.report();
    if (r.total === 0 && !sim.t.liftoff && !r.crashed) { setReport({ r, best: false }); return; }
    const best = addFlight({ id: String(Date.now()), date: new Date().toISOString(), total: r.total, medal: r.crashed ? null : (r.total >= 85 ? 'Gold' : r.total >= 70 ? 'Silver' : r.total >= 50 ? 'Bronze' : null),
      crashed: r.crashed, weather: wx.id, location: settings.location, aircraft: spec.id, touchdownFpm: r.touchdownFpm, rings: r.rings, time: r.time });
    if (!r.crashed) audio.sfx('success');
    setReport({ r, best });
  };
  const restart = () => { sim.reset(); setReport(null); look.current.yaw = 0; };
  const nextCam = () => setCam(c => CAMERAS[(CAMERAS.indexOf(c) + 1) % CAMERAS.length]);

  useKeyboard({
    axis: (x, y) => { sim.input.steer = x; sim.input.pitch = y; },
    key: k => ({ e: () => sim.startEngine(), t: () => sim.takeoff(), g: () => sim.toggleGear(), f: () => sim.cycleFlaps(), b: () => sim.toggleBrake(), r: () => sim.toggleWipers(),
      c: nextCam, p: () => { sim.paused = !sim.paused; }, h: () => setHud(h => !h), Shift: () => sim.setThrottle(sim.throttle + 0.1), Control: () => sim.setThrottle(sim.throttle - 0.1) } as any)[k]?.(),
  });

  // Swipe to look / orbit, pinch to zoom, double-tap to reset.
  const ptrs = useRef(new Map<number, { x: number; y: number }>()), pinch = useRef(0), lastTap = useRef(0);
  const onDown = (e: React.PointerEvent) => {
    ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const now = Date.now(); if (now - lastTap.current < 300) { Object.assign(look.current, { yaw: 0, pitch: -0.12, zoom: 1 }); } lastTap.current = now;
  };
  const onMove = (e: React.PointerEvent) => {
    const p = ptrs.current.get(e.pointerId); if (!p) return;
    const L = look.current, s = 0.005 * settings.cameraSensitivity;
    if (ptrs.current.size === 2) {
      const [a, b] = Array.from(ptrs.current.values()); const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch.current) L.zoom = Math.max(0.6, Math.min(3, L.zoom * d / pinch.current)); pinch.current = d;
    } else if (cam === 'orbit') { L.orbitYaw -= (e.clientX - p.x) * s; L.orbitPitch = Math.max(-0.2, Math.min(1.3, L.orbitPitch + (e.clientY - p.y) * s)); }
    else { L.yaw += (e.clientX - p.x) * s; L.pitch = Math.max(-1.2, Math.min(1.2, L.pitch + (e.clientY - p.y) * s)); }
    ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
  };
  const onUp = (e: React.PointerEvent) => { ptrs.current.delete(e.pointerId); pinch.current = 0; };
  const metric = settings.units === 'metric';

  return (
    <div className="sv-game" data-testid="game-screen">
      <Suspense fallback={<div className="sv-loading" data-testid="game-loading">Preparing Harbour Bay…</div>}>
        <GameScene sim={sim} wx={wx} cam={cam} look={look} graphics={settings.graphics} metric={metric} color={spec.color} accent={spec.accent} />
      </Suspense>
      <div className="sv-look" data-testid="look-surface" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} />
      {hud ? (
        <div className={`sv-hud ${settings.leftHanded ? 'lefty' : ''}`}>
          <TopBar sim={sim} metric={metric} />
          <Warnings sim={sim} />
          <div className="sv-hint" data-testid="hud-hint">{hint(sim)}</div>
          {toast && <div className="sv-toast" data-testid="hud-toast">{toast}</div>}
          <div className="sv-side left"><Joystick sensitivity={settings.sensitivity} onChange={(x, y) => { sim.input.steer = x; sim.input.pitch = y; }} /></div>
          <div className="sv-side right"><SpeedSlider value={sim.throttle} onChange={v => sim.setThrottle(v)} /></div>
          <div className="sv-bottom">
            <HudBtn id="btn-engine" icon={<Power size={20} />} label={sim.engineOn ? 'ENG ON' : 'ENGINE'} on={sim.engineOn || sim.startTimer > 0} onClick={() => sim.startEngine()} />
            <HudBtn id="btn-takeoff" icon={<PlaneTakeoff size={20} />} label="TAKEOFF" on={sim.autoTakeoff} disabled={!sim.onGround || sim.t.liftoff} onClick={() => sim.takeoff()} />
            <HudBtn id="btn-gear" icon={<CircleDot size={20} />} label={sim.gearDown ? 'GEAR DN' : 'GEAR UP'} on={sim.gearDown} disabled={sim.onGround} onClick={() => sim.toggleGear()} />
            <HudBtn id="btn-flaps" icon={<Layers size={20} />} label={`FLAPS ${['UP', '1', 'FULL'][sim.flaps]}`} on={sim.flaps > 0} onClick={() => sim.cycleFlaps()} />
            <HudBtn id="btn-brake" icon={<Octagon size={20} />} label="BRAKE" on={sim.brake} onClick={() => sim.toggleBrake()} />
            {spec.hasWipers && <HudBtn id="btn-wipers" icon={<Droplets size={20} />} label="WIPERS" on={sim.wipers} onClick={() => sim.toggleWipers()} />}
            <HudBtn id="btn-camera" icon={<Camera size={20} />} label={CAM_LABEL[cam]} onClick={nextCam} />
            <HudBtn id="btn-hide-hud" icon={<EyeOff size={20} />} label="HIDE" onClick={() => setHud(false)} />
            <HudBtn id="btn-pause" icon={<Pause size={20} />} label="PAUSE" onClick={() => { sim.paused = true; audio.stopLoops(); }} />
          </div>
        </div>
      ) : <button className="sv-show-hud" data-testid="btn-show-hud" onClick={() => setHud(true)}>Show controls</button>}
      {sim.paused && !report && (
        <div className="sv-modal-bg" data-testid="pause-menu">
          <div className="sv-card sv-pause">
            <h2 className="sv-h2">Paused</h2>
            <button className="sv-btn primary" data-testid="pause-resume-btn" onClick={() => { sim.paused = false; audio.startLoops(); }}><PlayIcon size={18} /> Resume</button>
            <button className="sv-btn" data-testid="pause-restart-btn" onClick={restart}><RotateCcw size={18} /> Restart</button>
            <button className="sv-btn" data-testid="pause-end-flight-btn" onClick={finish}><Flag size={18} /> End flight & score</button>
            <button className="sv-btn" data-testid="pause-sound-btn" onClick={() => updateSettings({ sound: !settings.sound })}>{settings.sound ? <Volume2 size={18} /> : <VolumeX size={18} />} Sound {settings.sound ? 'on' : 'off'}</button>
            <button className="sv-btn" data-testid="pause-home-btn" onClick={() => nav('/')}><Home size={18} /> Quit to home</button>
          </div>
        </div>
      )}
      {report && <Results r={report.r} isBest={report.best} onRestart={restart} />}
      {!portraitOk && <div className="sv-rotate" data-testid="rotate-hint"><div className="sv-card"><p>Turn your phone sideways for the best flying experience.</p><button className="sv-btn primary" data-testid="rotate-dismiss-btn" onClick={() => setPortraitOk(true)}>Play anyway</button></div></div>}
    </div>
  );
}
