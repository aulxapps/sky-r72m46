// Original synthesized sound effects (Web Audio API). No external audio files.
class AudioEngine {
  ctx: AudioContext | null = null; master!: GainNode; noise!: AudioBuffer;
  eng?: { g: GainNode; o1: OscillatorNode; o2: OscillatorNode; f: BiquadFilterNode; ng: GainNode; nf: BiquadFilterNode };
  loops: Record<string, { g: GainNode; f: BiquadFilterNode }> = {};
  volume = 0.8; enabled = true;

  unlock() {
    if (!this.ctx) {
      const C = (window as any).AudioContext || (window as any).webkitAudioContext;
      if (!C) return;
      this.ctx = new C(); const ctx = this.ctx!;
      this.master = ctx.createGain(); this.master.connect(ctx.destination);
      this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      this.applyVolume();
    }
    if (this.ctx!.state === 'suspended') this.ctx!.resume();
  }
  setVolume(v: number, on: boolean) { this.volume = v; this.enabled = on; this.applyVolume(); }
  applyVolume() { if (this.ctx) this.master.gain.setTargetAtTime(this.enabled ? this.volume : 0, this.ctx.currentTime, 0.05); }

  private noiseSrc() { const s = this.ctx!.createBufferSource(); s.buffer = this.noise; s.loop = true; return s; }
  private loop(name: string, type: BiquadFilterType, freq: number) {
    if (this.loops[name]) return this.loops[name];
    const ctx = this.ctx!, s = this.noiseSrc(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    f.type = type; f.frequency.value = freq; g.gain.value = 0; s.connect(f).connect(g).connect(this.master); s.start();
    return (this.loops[name] = { g, f });
  }
  startLoops() {
    if (!this.ctx || this.eng) return;
    const ctx = this.ctx, g = ctx.createGain(), f = ctx.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = 900; g.gain.value = 0;
    const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(); o1.type = 'sawtooth'; o2.type = 'triangle';
    o1.connect(f); o2.connect(f); f.connect(g).connect(this.master); o1.start(); o2.start();
    const s = this.noiseSrc(), nf = ctx.createBiquadFilter(), ng = ctx.createGain();
    nf.type = 'bandpass'; nf.Q.value = 0.7; ng.gain.value = 0; s.connect(nf).connect(ng).connect(this.master); s.start();
    this.eng = { g, o1, o2, f, ng, nf };
    ['wind', 'rain', 'tyre', 'brake'].forEach((n, i) => this.loop(n, (['lowpass', 'highpass', 'lowpass', 'bandpass'] as BiquadFilterType[])[i], [500, 3000, 180, 2500][i]));
  }
  stopLoops() {
    if (!this.ctx) return; const t = this.ctx.currentTime;
    if (this.eng) { this.eng.g.gain.setTargetAtTime(0, t, 0.1); this.eng.ng.gain.setTargetAtTime(0, t, 0.1); }
    Object.values(this.loops).forEach(l => l.g.gain.setTargetAtTime(0, t, 0.1));
  }
  // Continuous layers: pitch + gain follow engine rpm and speed (no restarting of files).
  update(p: { rpm: number; speed: number; onGround: boolean; braking: boolean; rain: number; cockpit: boolean }) {
    if (!this.ctx || !this.eng) return; const t = this.ctx.currentTime, e = this.eng;
    const muffle = p.cockpit ? 0.55 : 1;
    e.o1.frequency.setTargetAtTime(60 + p.rpm * 260, t, 0.1); e.o2.frequency.setTargetAtTime(400 + p.rpm * 1900, t, 0.1);
    e.g.gain.setTargetAtTime(p.rpm * 0.12 * muffle, t, 0.1);
    e.nf.frequency.setTargetAtTime(300 + p.rpm * 1400, t, 0.1); e.ng.gain.setTargetAtTime(p.rpm * p.rpm * 0.5 * muffle, t, 0.15);
    this.loops.wind.g.gain.setTargetAtTime(Math.min(0.35, p.speed / 400), t, 0.2); this.loops.wind.f.frequency.setTargetAtTime(300 + p.speed * 8, t, 0.2);
    this.loops.rain.g.gain.setTargetAtTime(p.rain * (p.cockpit ? 0.18 : 0.1), t, 0.3);
    this.loops.tyre.g.gain.setTargetAtTime(p.onGround ? Math.min(0.4, p.speed / 150) : 0, t, 0.1);
    this.loops.brake.g.gain.setTargetAtTime(p.onGround && p.braking && p.speed > 2 ? Math.min(0.12, p.speed / 400) : 0, t, 0.1);
  }
  tone(freq: number, dur: number, type: OscillatorType = 'sine', vol = 0.2, when = 0, slideTo?: number) {
    if (!this.ctx) return; const ctx = this.ctx, t = ctx.currentTime + when, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t); if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(g).connect(this.master); o.start(t); o.stop(t + dur + 0.05);
  }
  burst(dur: number, freq: number, vol = 0.3, type: BiquadFilterType = 'lowpass', when = 0) {
    if (!this.ctx) return; const ctx = this.ctx, t = ctx.currentTime + when, s = this.noiseSrc(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    f.type = type; f.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f).connect(g).connect(this.master); s.start(t); s.stop(t + dur + 0.05);
  }
  sfx(name: string) {
    switch (name) {
      case 'click': return this.burst(0.03, 4000, 0.25, 'highpass');
      case 'engineStart': for (let i = 0; i < 6; i++) this.burst(0.05, 3000, 0.2, 'bandpass', i * 0.25); return this.tone(200, 3, 'sawtooth', 0.06, 0, 900);
      case 'liftoff': return this.burst(1.5, 900, 0.15, 'bandpass');
      case 'touchdown': this.burst(0.35, 150, 0.6); return this.tone(1300, 0.25, 'triangle', 0.06, 0.02, 700);
      case 'gear': this.burst(2.2, 220, 0.12); return this.burst(0.15, 120, 0.5, 'lowpass', 2.2);
      case 'flaps': return this.tone(110, 1.6, 'sawtooth', 0.04);
      case 'wiper': return this.burst(0.35, 1500, 0.06, 'bandpass');
      case 'ring': [660, 880, 1320].forEach((f, i) => this.tone(f, 0.25, 'sine', 0.15, i * 0.08)); return;
      case 'thunder': this.burst(3.5, 120, 0.7, 'lowpass', 0.4); return this.burst(1.2, 400, 0.3, 'lowpass', 0.3);
      case 'success': [523, 659, 784, 1047, 784, 1047].forEach((f, i) => this.tone(f, 0.4, 'triangle', 0.15, i * 0.13)); return;
      case 'crash': this.burst(2.5, 300, 0.9); this.burst(1.5, 2500, 0.3, 'highpass'); return this.tone(90, 1.5, 'sawtooth', 0.3, 0, 30);
      case 'warning': return this.tone(880, 0.15, 'square', 0.08);
    }
  }
}
export const audio = new AudioEngine();
