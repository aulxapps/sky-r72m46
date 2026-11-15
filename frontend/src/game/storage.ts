import { useSyncExternalStore } from 'react';

export interface Settings {
  sound: boolean; volume: number; graphics: 'low' | 'medium' | 'high'; assist: boolean; landingAssist: boolean;
  sensitivity: number; cameraSensitivity: number; units: 'imperial' | 'metric'; leftHanded: boolean;
  aircraft: string; location: string; weather: string;
}
export interface FlightRecord { id: string; date: string; total: number; medal: string | null; crashed: boolean; weather: string; location: string; aircraft: string; touchdownFpm: number | null; rings: number; time: number }
export interface Progress { xp: number; best: number; history: FlightRecord[] }
interface Store { settings: Settings; progress: Progress }

const KEY = 'skyverse.v1';
const defaults: Store = {
  settings: { sound: true, volume: 0.8, graphics: 'medium', assist: true, landingAssist: true, sensitivity: 1, cameraSensitivity: 1,
    units: 'imperial', leftHanded: false, aircraft: 'jet', location: 'harbour', weather: 'sunny' },
  progress: { xp: 0, best: 0, history: [] },
};
function load(): Store {
  try { const s = JSON.parse(localStorage.getItem(KEY) || ''); return { settings: { ...defaults.settings, ...s.settings }, progress: { ...defaults.progress, ...s.progress } }; }
  catch { return defaults; }
}
let state = load();
const subs = new Set<() => void>();
const save = () => { localStorage.setItem(KEY, JSON.stringify(state)); subs.forEach(f => f()); };

export const getStore = () => state;
export const updateSettings = (p: Partial<Settings>) => { state = { ...state, settings: { ...state.settings, ...p } }; save(); };
export const addFlight = (r: FlightRecord) => {
  const prev = state.progress;
  const isBest = !r.crashed && r.total > prev.best;
  state = { ...state, progress: { xp: prev.xp + (r.crashed ? Math.round(r.total / 2) : r.total), best: isBest ? r.total : prev.best, history: [r, ...prev.history].slice(0, 100) } };
  save(); return isBest;
};
export const resetProgress = () => { state = { ...state, progress: defaults.progress }; save(); };
export const useStore = () => useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f); }, () => state);
