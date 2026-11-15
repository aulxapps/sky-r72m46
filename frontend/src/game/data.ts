export const KT = 1.943844;
export const FT = 3.28084;
export const FPM = 196.8504;
export const DEG = Math.PI / 180;

export interface AircraftSpec {
  id: string; name: string; type: string; maxSpeed: number; accel: number; vr: number; stall: number;
  roll: number; climb: number; color: string; accent: string; available: boolean; hasWipers: boolean; desc: string;
}
// Speeds in m/s. Fictional aircraft, no real branding.
export const AIRCRAFT: AircraftSpec[] = [
  { id: 'jet', name: 'SkyLiner 320', type: 'Passenger jet', maxSpeed: 125, accel: 4.2, vr: 72, stall: 58, roll: 1, climb: 1,
    color: '#f5f7fa', accent: '#0a84ff', available: true, hasWipers: true, desc: 'Smooth, stable and forgiving. Perfect first command.' },
  { id: 'trainer', name: 'Sparrow T1', type: 'Small training aircraft', maxSpeed: 70, accel: 3, vr: 30, stall: 24, roll: 1.4, climb: 0.8,
    color: '#ffd23f', accent: '#ef476f', available: false, hasWipers: false, desc: 'Light, slow and playful. Coming in a future update.' },
  { id: 'bizjet', name: 'Swift X', type: 'Private jet', maxSpeed: 180, accel: 5.5, vr: 65, stall: 50, roll: 1.3, climb: 1.3,
    color: '#1d1f24', accent: '#c9a227', available: false, hasWipers: true, desc: 'Fast and agile. Coming in a future update.' },
];

export interface Location { id: string; name: string; inspired: string; available: boolean; runwayHeading: number; desc: string }
export const LOCATIONS: Location[] = [
  { id: 'harbour', name: 'Harbour Bay', inspired: 'Sydney-inspired coastal city', available: true, runwayHeading: 340, desc: 'Sparkling harbour, sail-roofed opera hall, arch bridge and beaches.' },
  { id: 'dunes', name: 'Dune City', inspired: 'Dubai-inspired desert city', available: false, runwayHeading: 300, desc: 'Coming in a future update.' },
  { id: 'metro', name: 'Metro Island', inspired: 'New York-inspired skyscraper city', available: false, runwayHeading: 40, desc: 'Coming in a future update.' },
  { id: 'river', name: 'Riverside', inspired: 'London-inspired city', available: false, runwayHeading: 270, desc: 'Coming in a future update.' },
  { id: 'tropic', name: 'Palm Atoll', inspired: 'Tropical island', available: false, runwayHeading: 200, desc: 'Coming in a future update.' },
  { id: 'peaks', name: 'Frost Peaks', inspired: 'Snowy mountain region', available: false, runwayHeading: 90, desc: 'Coming in a future update.' },
];

export interface WeatherPreset { id: string; label: string; time: number; cloud: number; rain: number; fog: number; wind: number; lightning: boolean }
// time: 0 day, 1 sunset, 2 night
export const WEATHER: WeatherPreset[] = [
  { id: 'sunny', label: 'Sunny', time: 0, cloud: 0.25, rain: 0, fog: 0, wind: 3, lightning: false },
  { id: 'cloudy', label: 'Cloudy', time: 0, cloud: 1, rain: 0, fog: 0.15, wind: 6, lightning: false },
  { id: 'rainy', label: 'Rainy', time: 0, cloud: 1, rain: 1, fog: 0.35, wind: 9, lightning: true },
  { id: 'foggy', label: 'Foggy', time: 0, cloud: 0.4, rain: 0, fog: 1, wind: 2, lightning: false },
  { id: 'sunset', label: 'Sunset', time: 1, cloud: 0.45, rain: 0, fog: 0.05, wind: 4, lightning: false },
  { id: 'night', label: 'Night', time: 2, cloud: 0.3, rain: 0, fog: 0.05, wind: 3, lightning: false },
];
export const weatherById = (id: string) => WEATHER.find(w => w.id === id) || WEATHER[0];

export const RUNWAY = { length: 2600, width: 45 };

export function seeded(seed: number) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; };
}
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const wrap360 = (h: number) => ((h % 360) + 360) % 360;
export const angDiff = (a: number, b: number) => ((a - b + 540) % 360) - 180;

export const LEVELS = ['Cadet', 'Student Pilot', 'Junior Pilot', 'First Officer', 'Captain', 'Senior Captain', 'Sky Legend'];
export const levelFor = (xp: number) => {
  const i = Math.min(LEVELS.length - 1, Math.floor(Math.sqrt(xp / 150)));
  const next = (i + 1) * (i + 1) * 150;
  return { index: i, name: LEVELS[i], next: i < LEVELS.length - 1 ? next : null };
};
export const medalFor = (score: number) => (score >= 85 ? 'Gold' : score >= 70 ? 'Silver' : score >= 50 ? 'Bronze' : null);
