import { useRef, useState, useEffect } from 'react';

export function Joystick({ onChange, sensitivity }: { onChange: (x: number, y: number) => void; sensitivity: number }) {
  const [k, setK] = useState({ x: 0, y: 0 });
  const base = useRef<HTMLDivElement>(null), id = useRef<number | null>(null);
  const R = 52;
  const move = (e: React.PointerEvent) => {
    if (id.current !== e.pointerId) return;
    const r = base.current!.getBoundingClientRect();
    let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    const d = Math.hypot(dx, dy); if (d > R) { dx *= R / d; dy *= R / d; }
    setK({ x: dx, y: dy });
    onChange(Math.max(-1, Math.min(1, dx / R * sensitivity)), Math.max(-1, Math.min(1, -dy / R * sensitivity)));
  };
  const end = () => { id.current = null; setK({ x: 0, y: 0 }); onChange(0, 0); };
  return (
    <div ref={base} data-testid="flight-joystick" className="sv-joy"
      onPointerDown={e => { id.current = e.pointerId; (e.target as HTMLElement).setPointerCapture(e.pointerId); move(e); }}
      onPointerMove={move} onPointerUp={end} onPointerCancel={end}>
      <span className="sv-joy-lbl top">CLIMB</span><span className="sv-joy-lbl bottom">DIVE</span>
      <span className="sv-joy-lbl left">◀</span><span className="sv-joy-lbl right">▶</span>
      <div className="sv-joy-knob" style={{ transform: `translate(${k.x}px, ${k.y}px)` }} />
    </div>
  );
}

export function SpeedSlider({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const ref = useRef<HTMLDivElement>(null), id = useRef<number | null>(null);
  const set = (e: React.PointerEvent) => {
    if (id.current !== e.pointerId) return;
    const r = ref.current!.getBoundingClientRect();
    onChange(Math.max(0, Math.min(1, 1 - (e.clientY - r.top) / r.height)));
  };
  return (
    <div className="sv-speed-wrap">
      <div className="sv-speed-val" data-testid="throttle-value">{Math.round(value * 100)}%</div>
      <div ref={ref} className="sv-speed" data-testid="speed-slider" role="slider" aria-valuenow={Math.round(value * 100)}
        onPointerDown={e => { id.current = e.pointerId; (e.target as HTMLElement).setPointerCapture(e.pointerId); set(e); }}
        onPointerMove={set} onPointerUp={() => { id.current = null; }}>
        <div className="sv-speed-fill" style={{ height: `${value * 100}%` }} />
        <div className="sv-speed-thumb" style={{ bottom: `calc(${value * 100}% - 14px)` }} />
      </div>
      <div className="sv-speed-lbl">SPEED</div>
    </div>
  );
}

export function useKeyboard(handlers: { axis: (x: number, y: number) => void; key: (k: string) => void }) {
  useEffect(() => {
    const down = new Set<string>();
    const sync = () => handlers.axis((down.has('ArrowRight') || down.has('d') ? 1 : 0) - (down.has('ArrowLeft') || down.has('a') ? 1 : 0),
      (down.has('ArrowUp') || down.has('w') ? 1 : 0) - (down.has('ArrowDown') || down.has('s') ? 1 : 0));
    const kd = (e: KeyboardEvent) => {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'w', 'a', 's', 'd'].includes(k)) { if (!down.has(k)) { down.add(k); sync(); } e.preventDefault(); }
      else if (!e.repeat) handlers.key(k);
    };
    const ku = (e: KeyboardEvent) => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (down.delete(k)) sync(); };
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);
    return () => { window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
