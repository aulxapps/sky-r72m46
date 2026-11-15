import { useNavigate } from 'react-router-dom';
import { Report } from '../sim';
import { medalFor } from '../data';
import { toast } from 'sonner';
import { RotateCcw, Home, Share2, Trophy } from 'lucide-react';

export function Results({ r, isBest, onRestart }: { r: Report; isBest: boolean; onRestart: () => void }) {
  const nav = useNavigate();
  const medal = r.crashed ? null : medalFor(r.total);
  const share = async () => {
    const text = `I scored ${r.total}/100${medal ? ` and earned ${medal}` : ''} in SKYVERSE! ✈️`;
    try { if (navigator.share) await navigator.share({ title: 'SKYVERSE', text }); else { await navigator.clipboard.writeText(text); toast.success('Score copied to clipboard'); } } catch { /* user cancelled */ }
  };
  return (
    <div className="sv-modal-bg" data-testid="results-overlay">
      {!r.crashed && <div className="sv-confetti">{Array.from({ length: 40 }).map((_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 10) * 0.15}s`, background: ['#ffc93c', '#38e07b', '#0a84ff', '#ff6b6b'][i % 4] }} />)}</div>}
      <div className="sv-card sv-results">
        <div className="sv-results-head">
          <div>
            <div className="sv-eyebrow">{r.crashed ? 'Flight ended' : 'Flight complete'}</div>
            <h2 data-testid="results-title" className="sv-h2">{r.crashed ? 'Oops! ' + r.crashReason : r.touchdownFpm !== null ? 'Great landing, Captain!' : 'Flight ended — nice flying!'}</h2>
          </div>
          <div className={`sv-medal ${medal ? medal.toLowerCase() : 'none'}`} data-testid="results-medal">
            <Trophy size={26} /><span>{medal || (r.crashed ? 'Try again' : 'No medal')}</span>
          </div>
        </div>
        <div className="sv-score-big" data-testid="results-total">{r.total}<small>/100</small></div>
        {isBest && <div className="sv-pb" data-testid="results-personal-best">New personal best!</div>}
        <div className="sv-cats">
          {r.cats.map(c => (
            <div key={c.name} className="sv-cat" data-testid={`score-cat-${c.name.toLowerCase().replace(/\s/g, '-')}`}>
              <div className="sv-cat-row"><span>{c.name}</span><b>{c.score}/{c.max}</b></div>
              <div className="sv-bar"><i style={{ width: `${(c.score / c.max) * 100}%` }} /></div>
              <div className="sv-cat-note">{c.note}</div>
            </div>
          ))}
        </div>
        <ul className="sv-feedback">{r.feedback.slice(0, 4).map((f, i) => <li key={i}>{f}</li>)}</ul>
        <div className="sv-row">
          <button className="sv-btn primary" data-testid="results-restart-btn" onClick={onRestart}><RotateCcw size={18} /> Fly again</button>
          <button className="sv-btn" data-testid="results-share-btn" onClick={share}><Share2 size={18} /> Share</button>
          <button className="sv-btn" data-testid="results-home-btn" onClick={() => nav('/')}><Home size={18} /> Home</button>
        </div>
      </div>
    </div>
  );
}
