import { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Lock, Check, Sun, Cloud, CloudRain, CloudFog, Sunset, Moon, Play } from 'lucide-react';
import { AIRCRAFT, LOCATIONS, WEATHER, levelFor, medalFor } from '../game/data';
import { useStore, updateSettings, resetProgress } from '../game/storage';
import { toast } from 'sonner';

export function Screen({ title, children, id }: { title: string; children: ReactNode; id: string }) {
  const nav = useNavigate();
  return (
    <div className="sv-screen" data-testid={id}>
      <header className="sv-screen-head">
        <button className="sv-back" data-testid="back-btn" onClick={() => nav('/')}><ArrowLeft size={20} /></button>
        <h1 className="sv-h1">{title}</h1>
        <button className="sv-btn primary sm" data-testid="screen-play-btn" onClick={() => nav('/play')}><Play size={16} /> Fly</button>
      </header>
      <div className="sv-screen-body">{children}</div>
    </div>
  );
}

export function AircraftPage() {
  const { settings } = useStore();
  return (
    <Screen title="Select aircraft" id="aircraft-screen">
      <div className="sv-grid">
        {AIRCRAFT.map(a => (
          <button key={a.id} data-testid={`aircraft-card-${a.id}`} className={`sv-pick ${settings.aircraft === a.id ? 'sel' : ''} ${a.available ? '' : 'locked'}`}
            onClick={() => a.available ? updateSettings({ aircraft: a.id }) : toast(`${a.name} is coming in a future update`)}>
            <div className="sv-swatch" style={{ background: `linear-gradient(135deg, ${a.color} 55%, ${a.accent} 55%)` }} />
            <div className="sv-pick-type">{a.type}</div>
            <div className="sv-pick-name">{a.name} {a.available ? (settings.aircraft === a.id && <Check size={16} />) : <Lock size={16} />}</div>
            <p>{a.desc}</p>
            {a.available && <div className="sv-stats"><span>Top speed {Math.round(a.maxSpeed * 1.94)} kt</span><span>Takeoff {Math.round(a.vr * 1.94)} kt</span></div>}
          </button>
        ))}
      </div>
    </Screen>
  );
}

const WX_ICON: Record<string, any> = { sunny: Sun, cloudy: Cloud, rainy: CloudRain, foggy: CloudFog, sunset: Sunset, night: Moon };
export function LocationPage() {
  const { settings } = useStore();
  return (
    <Screen title="Select location" id="location-screen">
      <p className="sv-note">All locations are fictional environments inspired by famous places. They are not geographically accurate.</p>
      <div className="sv-grid">
        {LOCATIONS.map(l => (
          <button key={l.id} data-testid={`location-card-${l.id}`} className={`sv-pick ${settings.location === l.id ? 'sel' : ''} ${l.available ? '' : 'locked'}`}
            onClick={() => l.available ? updateSettings({ location: l.id }) : toast(`${l.name} is coming in a future update`)}>
            <div className="sv-pick-type">{l.inspired}</div>
            <div className="sv-pick-name">{l.name} {l.available ? (settings.location === l.id && <Check size={16} />) : <Lock size={16} />}</div>
            <p>{l.desc}</p>
          </button>
        ))}
      </div>
      <h2 className="sv-h2 mt">Weather & time</h2>
      <div className="sv-wx">
        {WEATHER.map(w => { const I = WX_ICON[w.id]; return (
          <button key={w.id} data-testid={`weather-option-${w.id}`} className={`sv-chip ${settings.weather === w.id ? 'sel' : ''}`} onClick={() => updateSettings({ weather: w.id })}><I size={18} /> {w.label}</button>
        ); })}
      </div>
    </Screen>
  );
}

export function ScoresPage() {
  const { progress } = useStore();
  const lv = levelFor(progress.xp);
  const medals = ['Gold', 'Silver', 'Bronze'].map(m => [m, progress.history.filter(h => h.medal === m).length] as const);
  return (
    <Screen title="My scores" id="scores-screen">
      <div className="sv-statrow">
        <div className="sv-stat" data-testid="scores-level"><label>Pilot level</label><b>{lv.name}</b><small>{progress.xp} XP{lv.next ? ` · next at ${lv.next}` : ''}</small></div>
        <div className="sv-stat" data-testid="scores-best"><label>Personal best</label><b>{progress.best}/100</b><small>completed flights only</small></div>
        <div className="sv-stat" data-testid="scores-flights"><label>Flights</label><b>{progress.history.length}</b></div>
        {medals.map(([m, n]) => <div key={m} className={`sv-stat medal-${m.toLowerCase()}`} data-testid={`scores-medal-${m.toLowerCase()}`}><label>{m}</label><b>{n}</b></div>)}
      </div>
      <h2 className="sv-h2 mt">Flight history</h2>
      {progress.history.length === 0 && <p className="sv-note" data-testid="scores-empty">No flights yet — press Fly to make your first one!</p>}
      <div className="sv-history">
        {progress.history.map(h => (
          <div key={h.id} className="sv-hist" data-testid="history-item">
            <b className={`sv-hist-score ${(h.medal || 'none').toLowerCase()}`}>{h.total}</b>
            <div><div>{new Date(h.date).toLocaleString()}</div><small>{h.crashed ? 'Crashed' : h.medal ? `${h.medal} medal` : 'Completed'} · {h.weather} · {h.rings}/5 rings{h.touchdownFpm !== null ? ` · ${Math.round(h.touchdownFpm)} fpm` : ''}</small></div>
          </div>
        ))}
      </div>
      {progress.history.length > 0 && <button className="sv-btn mt" data-testid="scores-reset-btn" onClick={() => { if (window.confirm('Erase all saved progress?')) resetProgress(); }}>Reset progress</button>}
    </Screen>
  );
}

export function ChallengesPage() {
  const { progress } = useStore();
  const h = progress.history.filter(f => !f.crashed);
  const list = [
    { id: 'first', name: 'First flight', desc: 'Complete any flight with a landing.', done: h.some(f => f.touchdownFpm !== null) },
    { id: 'rings', name: 'Ring master', desc: 'Fly through all 5 checkpoints in one flight.', done: h.some(f => f.rings === 5) },
    { id: 'butter', name: 'Butter landing', desc: 'Touch down gentler than 150 fpm.', done: h.some(f => f.touchdownFpm !== null && Math.abs(f.touchdownFpm) <= 150) },
    { id: 'gold', name: 'Gold pilot', desc: 'Earn a Gold medal (85+).', done: h.some(f => medalFor(f.total) === 'Gold') },
    { id: 'night', name: 'Night flyer', desc: 'Land safely with Night weather.', done: h.some(f => f.weather === 'night' && f.touchdownFpm !== null) },
    { id: 'rain', name: 'Rain pilot', desc: 'Land safely in Rainy weather.', done: h.some(f => f.weather === 'rainy' && f.touchdownFpm !== null) },
  ];
  return (
    <Screen title="Challenges" id="challenges-screen">
      <p className="sv-note">{list.filter(c => c.done).length}/{list.length} completed · progress is saved on this device.</p>
      <div className="sv-grid">
        {list.map(c => (
          <div key={c.id} className={`sv-pick ${c.done ? 'sel' : ''}`} data-testid={`challenge-${c.id}`}>
            <div className="sv-pick-name">{c.name} {c.done && <Check size={16} />}</div><p>{c.desc}</p>
            <div className="sv-pick-type">{c.done ? 'Completed' : 'Not yet'}</div>
          </div>
        ))}
      </div>
    </Screen>
  );
}

function Toggle({ id, label, value, onChange }: { id: string; label: string; value: boolean; onChange: (v: boolean) => void }) {
  return <div className="sv-set"><span>{label}</span><button data-testid={id} className={`sv-switch ${value ? 'on' : ''}`} onClick={() => onChange(!value)}><i /></button></div>;
}
function Choice({ id, label, value, options, onChange }: { id: string; label: string; value: string; options: [string, string][]; onChange: (v: string) => void }) {
  return <div className="sv-set"><span>{label}</span><div className="sv-seg">{options.map(([v, l]) => <button key={v} data-testid={`${id}-${v}`} className={value === v ? 'sel' : ''} onClick={() => onChange(v)}>{l}</button>)}</div></div>;
}
function Range({ id, label, value, min, max, onChange }: { id: string; label: string; value: number; min: number; max: number; onChange: (v: number) => void }) {
  return <div className="sv-set"><span>{label}</span><input data-testid={id} type="range" min={min} max={max} step={0.05} value={value} onChange={e => onChange(Number(e.target.value))} /></div>;
}
export function SettingsPage() {
  const { settings: s } = useStore(); const u = updateSettings;
  return (
    <Screen title="Settings" id="settings-screen">
      <div className="sv-sets">
        <Toggle id="set-sound" label="Sound" value={s.sound} onChange={v => u({ sound: v })} />
        <Range id="set-volume" label="Master volume" value={s.volume} min={0} max={1} onChange={v => u({ volume: v })} />
        <Choice id="set-graphics" label="Graphics" value={s.graphics} options={[['low', 'Low'], ['medium', 'Medium'], ['high', 'High']]} onChange={v => u({ graphics: v as any })} />
        <Toggle id="set-assist" label="Flight assistance (auto-level)" value={s.assist} onChange={v => u({ assist: v })} />
        <Toggle id="set-landing-assist" label="Landing assistance" value={s.landingAssist} onChange={v => u({ landingAssist: v })} />
        <Range id="set-sensitivity" label="Control sensitivity" value={s.sensitivity} min={0.5} max={1.5} onChange={v => u({ sensitivity: v })} />
        <Range id="set-camera-sensitivity" label="Camera sensitivity" value={s.cameraSensitivity} min={0.4} max={2} onChange={v => u({ cameraSensitivity: v })} />
        <Choice id="set-units" label="Units" value={s.units} options={[['imperial', 'kt / ft'], ['metric', 'km/h / m']]} onChange={v => u({ units: v as any })} />
        <Toggle id="set-left-handed" label="Left-handed controls" value={s.leftHanded} onChange={v => u({ leftHanded: v })} />
      </div>
    </Screen>
  );
}

export function AboutPage() {
  return (
    <Screen title="About" id="about-screen">
      <div className="sv-prose">
        <h2 className="sv-h2">SKYVERSE — Flight Simulator 360</h2>
        <p>An arcade flying game with simplified, game-style physics. It is not a professional or certified flight simulator.
          All aircraft and locations are fictional; Harbour Bay is inspired by Sydney but is not geographically accurate. Sounds are generated in code.</p>
        <h2 className="sv-h2 mt">How to fly</h2>
        <p>Press ENGINE, then TAKEOFF. Push the stick up to climb, steer left/right, fly through the gold rings, lower GEAR and FLAPS, line up with runway 34 and land. Press BRAKE to stop. Swipe the screen to look around, pinch to zoom, double-tap to reset view. Keyboard: arrows/WASD, E engine, T takeoff, G gear, F flaps, B brake, R wipers, C camera, P pause.</p>
        <h2 className="sv-h2 mt" id="privacy">Privacy policy</h2>
        <p data-testid="privacy-policy">SKYVERSE does not require an account and does not sell your personal data. Your settings, scores and flight history are stored only on this device and can be erased in My Scores → Reset progress. The free iOS app may show one full-screen ad after a flight (not at launch and not during a flight). On iOS, you may be asked for tracking permission and advertising consent so that ads can be personalised; you can decline. If you decline, an ad may still appear, but it will not use the Advertising Identifier to personalise it. Support: deepaul781@gmail.com.</p>
        <h2 className="sv-h2 mt">Support</h2>
        <p data-testid="support-contact">Questions or feedback: <a href="mailto:deepaul781@gmail.com">deepaul781@gmail.com</a>. Privacy and terms pages will be published before the App Store release.</p>
        <p className="sv-note">Version 1.0.0</p>
      </div>
    </Screen>
  );
}
