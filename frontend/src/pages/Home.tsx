import { useNavigate } from 'react-router-dom';
import { Play, Plane, MapPin, Target, Trophy, Settings, Info } from 'lucide-react';
import { audio } from '../game/audio';
import { useStore } from '../game/storage';
import { levelFor, weatherById } from '../game/data';

const ITEMS = [
  { to: '/aircraft', label: 'Select aircraft', icon: Plane, id: 'home-select-aircraft-btn' },
  { to: '/location', label: 'Select location', icon: MapPin, id: 'home-select-location-btn' },
  { to: '/challenges', label: 'Challenges', icon: Target, id: 'home-challenges-btn' },
  { to: '/scores', label: 'My scores', icon: Trophy, id: 'home-my-scores-btn' },
  { to: '/settings', label: 'Settings', icon: Settings, id: 'home-settings-btn' },
];

export default function HomePage() {
  const nav = useNavigate();
  const { progress, settings } = useStore();
  const lv = levelFor(progress.xp);
  return (
    <div className="sv-home" data-testid="home-screen">
      <div className="sv-home-bg" style={{ backgroundImage: 'url(/assets/hero.jpg)' }} />
      <div className="sv-home-shade" />
      <div className="sv-home-inner">
        <div className="sv-logo" data-testid="home-logo"><span>SKY</span>VERSE</div>
        <p className="sv-tag">Flight Simulator 360 · Arcade flying for everyone</p>
        <div className="sv-pilot" data-testid="home-pilot-level">{lv.name} · {progress.xp} XP · Best {progress.best}/100</div>
        <button className="sv-play" data-testid="home-play-now-btn" onClick={() => { audio.unlock(); nav('/play'); }}>
          <Play size={26} fill="currentColor" /> PLAY NOW
        </button>
        <div className="sv-setup-chip">Harbour Bay · {weatherById(settings.weather).label} · SkyLiner 320</div>
        <div className="sv-menu">
          {ITEMS.map(({ to, label, icon: I, id }, i) => (
            <button key={to} className="sv-menu-btn" data-testid={id} style={{ animationDelay: `${0.1 + i * 0.06}s` }} onClick={() => { audio.unlock(); audio.sfx('click'); nav(to); }}>
              <I size={20} /> {label}
            </button>
          ))}
        </div>
        <button className="sv-link" data-testid="home-about-btn" onClick={() => nav('/about')}><Info size={14} /> About · Privacy · Support</button>
      </div>
    </div>
  );
}
