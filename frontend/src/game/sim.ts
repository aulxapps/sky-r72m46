import { AircraftSpec, DEG, FPM, clamp, angDiff, wrap360, WeatherPreset } from './data';
import { heightAt, isWater, TOWERS, RINGS, runwayFrame, RWY_HDG, THRESHOLD, RWY_DIR } from './world';

export type SimEvent = 'engineStart' | 'liftoff' | 'touchdown' | 'ring' | 'crash' | 'complete' | 'gear' | 'flaps' | 'click' | 'wiper';
export interface ScoreCat { name: string; max: number; score: number; note: string }
export interface Report { total: number; cats: ScoreCat[]; crashed: boolean; crashReason: string; touchdownFpm: number | null; rings: number; time: number; feedback: string[] }

export class Sim {
  spec: AircraftSpec; wx: WeatherPreset;
  x = 0; y = 0; z = 0; heading = RWY_HDG; pitch = 0; bank = 0; speed = 0; vs = 0;
  throttle = 0; rpm = 0; engineOn = false; startTimer = 0; fuel = 1;
  gearDown = true; gearAnim = 1; flaps = 1; flapAnim = 1; brake = true; wipers = false; wiperPhase = 0;
  onGround = true; crashed = false; crashReason = ''; landed = false; complete = false; autoTakeoff = false;
  landingAssistActive = false; paused = false; time = 0; ring = 0;
  warn = { pullUp: false, stall: false, gear: false, overspeed: false, fuel: false };
  input = { pitch: 0, steer: 0 };
  assist = true; landingAssist = true; listeners: ((e: SimEvent) => void)[] = [];
  t = { liftoff: false, liftoffTime: 0, gearUpTime: -1, rollLatMax: 0, tailstrike: false, airTime: 0, badTime: 0, warnEvents: 0,
    tdFpm: null as number | null, tdLat: 0, tdAlong: 0, tdOnRunway: false, tdFlaps: 0, stopLat: 0, stopOnRunway: false };
  private prevWarn = 0;

  constructor(spec: AircraftSpec, wx: WeatherPreset) { this.spec = spec; this.wx = wx; this.reset(); }
  on(f: (e: SimEvent) => void) { this.listeners.push(f); return () => { this.listeners = this.listeners.filter(l => l !== f); }; }
  emit(e: SimEvent) { this.listeners.forEach(l => l(e)); }

  reset() {
    Object.assign(this, { x: THRESHOLD.x + RWY_DIR.x * 40, z: THRESHOLD.z + RWY_DIR.z * 40, y: 3.7, heading: RWY_HDG, pitch: 0, bank: 0, speed: 0, vs: 0,
      throttle: 0, rpm: 0, engineOn: false, startTimer: 0, fuel: 1, gearDown: true, gearAnim: 1, flaps: 1, flapAnim: 1, brake: true,
      onGround: true, crashed: false, crashReason: '', landed: false, complete: false, autoTakeoff: false, time: 0, ring: 0, paused: false });
    this.t = { liftoff: false, liftoffTime: 0, gearUpTime: -1, rollLatMax: 0, tailstrike: false, airTime: 0, badTime: 0, warnEvents: 0,
      tdFpm: null, tdLat: 0, tdAlong: 0, tdOnRunway: false, tdFlaps: 0, stopLat: 0, stopOnRunway: false };
  }

  startEngine() { if (this.engineOn || this.startTimer > 0) return; this.startTimer = 3; this.emit('engineStart'); }
  takeoff() { this.startEngine(); this.throttle = 1; this.brake = false; if (this.flaps === 0) this.flaps = 1; this.autoTakeoff = true; this.emit('click'); }
  toggleGear() { if (this.onGround) return; this.gearDown = !this.gearDown; if (!this.gearDown && this.t.gearUpTime < 0) this.t.gearUpTime = this.time; this.emit('gear'); }
  cycleFlaps() { this.flaps = (this.flaps + 1) % 3; this.emit('flaps'); }
  toggleBrake() { this.brake = !this.brake; this.emit('click'); }
  toggleWipers() { if (!this.spec.hasWipers) return; this.wipers = !this.wipers; this.emit('click'); }
  setThrottle(v: number) { this.throttle = clamp(v, 0, 1); if (v > 0.05 && !this.engineOn) this.startEngine(); }

  step(dt: number) {
    if (this.paused || this.crashed || this.complete) return;
    const s = this.spec; this.time += dt;
    if (this.startTimer > 0) { this.startTimer -= dt; this.rpm = Math.min(0.25, this.rpm + dt * 0.1); if (this.startTimer <= 0) this.engineOn = true; }
    else { const tgt = this.engineOn && this.fuel > 0 ? Math.max(0.22, this.throttle) : 0; this.rpm += (tgt - this.rpm) * dt * 0.9; }
    this.gearAnim += clamp((this.gearDown ? 1 : 0) - this.gearAnim, -dt / 3, dt / 3);
    this.flapAnim += clamp(this.flaps - this.flapAnim, -dt / 2, dt / 2);
    if (this.wipers) this.wiperPhase += dt * 2.4;
    this.fuel = Math.max(0, this.fuel - this.rpm * dt / 1100);

    const thrust = this.engineOn && this.fuel > 0 ? this.rpm * s.accel : 0;
    const drag = this.speed * this.speed * (s.accel * 0.95 / (s.maxSpeed * s.maxSpeed)) * (1 + this.flapAnim * 0.22 + this.gearAnim * 0.12);
    const gh = heightAt(this.x, this.z);
    const rf = runwayFrame(this.x, this.z);

    if (this.onGround) {
      const fric = 0.25 + (this.brake ? (this.speed > 1 ? 4.5 : 50) : 0);
      this.speed = Math.max(0, this.speed + (thrust - drag - fric) * dt);
      this.heading = wrap360(this.heading + this.input.steer * clamp(22 - this.speed * 0.3, 2, 22) * dt);
      const vr = s.vr - this.flaps * 3;
      const wantUp = this.input.pitch > 0.2 || (this.autoTakeoff && this.assist);
      const pt = this.speed > vr * 0.95 && wantUp ? 9 + Math.max(0, this.input.pitch) * 3 : 0;
      this.pitch += (pt - this.pitch) * dt * 1.5;
      if (this.pitch > 11.5) this.t.tailstrike = true;
      this.bank *= 0.9; this.vs = 0; this.landingAssistActive = false;
      if (!this.t.liftoff && this.speed > 5) this.t.rollLatMax = Math.max(this.t.rollLatMax, Math.abs(rf.lateral));
      if (this.speed >= vr && this.pitch > 5) { this.onGround = false; this.vs = 1; this.t.liftoff = true; this.t.liftoffTime = this.time; this.emit('liftoff'); }
      if (this.landed && this.speed < 0.5) { this.t.stopLat = rf.lateral; this.t.stopOnRunway = rf.onRunway; this.complete = true; this.emit('complete'); }
      if (!rf.onRunway && this.speed > 3 && (gh > 4 || isWater(this.x, this.z))) return this.crash('Ran off onto rough terrain');
    } else {
      this.t.airTime += dt;
      const stall = this.speed < s.stall;
      let bankT = this.input.steer * 40 * s.roll;
      let pitchT = this.input.pitch * 15;
      if (this.assist && Math.abs(this.input.pitch) < 0.05) pitchT = clamp(-this.vs * 1.2, -6, 7);
      if (this.autoTakeoff && this.assist && Math.abs(this.input.pitch) < 0.05) {
        if (this.y - gh < 350) pitchT = 9; else this.autoTakeoff = false;
      }
      this.landingAssistActive = false;
      const hd = angDiff(this.heading, RWY_HDG);
      if (this.landingAssist && this.gearDown && !this.autoTakeoff && this.vs < 0.5 && this.time - this.t.liftoffTime > 20 && rf.along < 1800 && rf.along > -7000 && Math.abs(rf.lateral) < 500 && Math.abs(hd) < 35 && this.y < 450 && Math.abs(this.input.pitch) < 0.3) {
        this.landingAssistActive = true;
        this.throttle = clamp(this.throttle + (s.stall * 1.25 - this.speed) * 0.02 * dt, 0.15, 0.8);
        const dist = -rf.along + 300;
        const desHdg = RWY_HDG + clamp(-rf.lateral * 0.08, -25, 25);
        if (Math.abs(this.input.steer) < 0.1) bankT = clamp(angDiff(desHdg, this.heading) * 1.5, -20, 20);
        const flare = this.y - gh < 15;
        const vsT = flare ? -1.2 : clamp((Math.max(dist, 0) * 0.0524 - (this.y - gh)) * 0.12 - this.speed * 0.052, -6, 1);
        pitchT = clamp(Math.asin(clamp(vsT / Math.max(this.speed, 1), -1, 1)) / DEG, -6, 8);
      }
      if (this.assist && Math.abs(this.input.steer) < 0.05 && !this.landingAssistActive) bankT = 0;
      if (stall) pitchT = Math.min(pitchT, -8);
      this.bank += (bankT - this.bank) * dt * 1.6;
      this.pitch += (pitchT - this.pitch) * dt * 1.3;
      this.speed = Math.max(0, this.speed + (thrust - drag - 9.81 * Math.sin(this.pitch * DEG) * 0.85) * dt);
      this.heading = wrap360(this.heading + (9.81 * Math.tan(this.bank * DEG) / Math.max(this.speed, 30)) / DEG * dt * 1.8);
      this.vs = this.speed * Math.sin(this.pitch * DEG) * s.climb - Math.max(0, s.stall * 1.05 - this.speed) * 1.6;
      if (Math.abs(this.bank) > 55 || stall || this.speed > s.maxSpeed * 0.97) this.t.badTime += dt;
    }

    const gust = this.wx.wind * 0.15 * Math.sin(this.time * 0.7) * (this.onGround ? 0 : 1);
    const fh = this.speed * Math.cos(this.pitch * DEG);
    this.x += (Math.sin(this.heading * DEG) * fh + (this.onGround ? 0 : this.wx.wind * 0.4)) * dt;
    this.z += (-Math.cos(this.heading * DEG) * fh + gust * 0.3) * dt;
    this.y += this.vs * dt;
    if (!this.onGround) this.bank += gust * dt * 2;

    const clear = this.gearAnim > 0.5 ? 3.7 : 2.0;
    if (this.onGround) this.y = gh + 3.7;
    else if (this.y - gh <= clear) this.touchdown(gh, rf);
    for (const t of TOWERS) if (this.y < t.h && Math.abs(this.x - t.x) < t.w / 2 + 8 && Math.abs(this.z - t.z) < t.d / 2 + 8) return this.crash('Clipped a city tower');

    if (this.ring < RINGS.length) {
      const r = RINGS[this.ring];
      if (Math.hypot(this.x - r.x, this.y - r.y, this.z - r.z) < 75) { this.ring++; this.emit('ring'); }
    }
    const agl = this.y - gh;
    const nearRunwayFinal = this.gearDown && rf.along > -6000 && Math.abs(rf.lateral) < 400;
    this.warn = {
      pullUp: !this.onGround && this.vs < -4 && agl / -this.vs < 10 && !(nearRunwayFinal && this.vs > -7),
      stall: !this.onGround && this.speed < s.stall * 1.08,
      gear: !this.onGround && !this.gearDown && agl < 250 && this.vs < -1,
      overspeed: this.speed > s.maxSpeed * 0.95,
      fuel: this.fuel < 0.15,
    };
    const wc = Object.values(this.warn).filter(Boolean).length;
    if (wc > this.prevWarn) this.t.warnEvents++;
    this.prevWarn = wc;
  }

  touchdown(gh: number, rf: ReturnType<typeof runwayFrame>) {
    const fpm = this.vs * FPM;
    if (isWater(this.x, this.z)) return this.crash('Splashed into the harbour');
    if (this.gearAnim < 0.9) return this.crash('Landed with the gear up');
    if (fpm < -950) return this.crash('Touchdown was far too hard');
    if (Math.abs(this.bank) > 18) return this.crash('Wing tip struck the ground');
    if (!rf.onRunway && gh > 4) return this.crash('Touched down on rough terrain');
    this.onGround = true; this.y = gh + 3.7; this.vs = 0; this.bank = 0;
    if (this.t.liftoff) {
      this.landed = true; this.autoTakeoff = false;
      Object.assign(this.t, { tdFpm: fpm, tdLat: rf.lateral, tdAlong: rf.along, tdOnRunway: rf.onRunway, tdFlaps: this.flaps });
      this.emit('touchdown');
    }
  }

  crash(reason: string) { this.crashed = true; this.crashReason = reason; this.speed = 0; this.emit('crash'); }

  report(): Report {
    const t = this.t; const fb: string[] = [];
    let to = 0;
    if (t.liftoff) {
      to = 8 + (t.tailstrike ? 0 : 4) + (t.rollLatMax < 6 ? 4 : t.rollLatMax < 15 ? 2 : 0) + (t.gearUpTime > 0 && t.gearUpTime - t.liftoffTime < 60 ? 4 : 0);
      if (t.tailstrike) fb.push('Rotate a little more gently to avoid a tail strike.');
      if (t.gearUpTime < 0 || t.gearUpTime - t.liftoffTime >= 60) fb.push('Raise the landing gear soon after liftoff.');
    } else fb.push('Use the TAKEOFF button or full speed to get airborne.');
    const fc = t.airTime > 5 ? Math.max(0, Math.round(20 * (1 - t.badTime / t.airTime) - t.warnEvents * 2)) : 0;
    if (t.warnEvents > 0) fb.push(`${t.warnEvents} warning(s) triggered — watch speed, bank and terrain.`);
    const cp = this.ring * 4;
    if (this.ring < RINGS.length) fb.push(`You passed ${this.ring}/${RINGS.length} checkpoints.`);
    let ld = 0;
    if (this.landed && t.tdFpm !== null) {
      const v = Math.abs(t.tdFpm);
      ld = (v <= 150 ? 15 : v <= 300 ? 12 : v <= 500 ? 8 : 4) + (Math.abs(t.tdLat) <= 5 ? 7 : Math.abs(t.tdLat) <= 15 ? 5 : 2)
        + (t.tdAlong >= 150 && t.tdAlong <= 900 ? 5 : 2) + (t.tdFlaps === 2 ? 3 : 1);
      if (!t.tdOnRunway) ld = Math.min(ld, 6);
      fb.push(v <= 150 ? 'Butter-smooth touchdown!' : v <= 400 ? 'Nice, firm touchdown.' : 'Try reducing your descent rate before touchdown.');
      if (t.tdFlaps !== 2) fb.push('Set flaps to FULL (2) for landing.');
    } else fb.push('Return to the runway and land to earn landing points.');
    const st = this.complete ? (t.stopOnRunway ? 8 : 3) + (Math.abs(t.stopLat) < 15 ? 2 : 0) : 0;
    const cats: ScoreCat[] = [
      { name: 'Takeoff', max: 20, score: to, note: t.liftoff ? 'Airborne' : 'No takeoff' },
      { name: 'Flight control', max: 20, score: fc, note: `${Math.round(t.airTime)}s airborne` },
      { name: 'Checkpoints', max: 20, score: cp, note: `${this.ring}/${RINGS.length} rings` },
      { name: 'Landing', max: 30, score: ld, note: t.tdFpm !== null ? `${Math.round(t.tdFpm)} fpm` : '—' },
      { name: 'Safe stopping', max: 10, score: st, note: this.complete ? (t.stopOnRunway ? 'Stopped on runway' : 'Stopped off runway') : '—' },
    ];
    return { total: cats.reduce((a, c) => a + c.score, 0), cats, crashed: this.crashed, crashReason: this.crashReason, touchdownFpm: t.tdFpm, rings: this.ring, time: this.time, feedback: fb };
  }
}
