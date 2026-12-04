import {hangars} from '../data/airUnits.ts';

export const weatherModes = ['Dynamic', 'Clear', 'Harsh'] as const;
type WeatherMode = (typeof weatherModes)[number];
type Weather = 'Clear' | 'Rain' | 'Fog' | 'Snow' | 'Sandstorm';
type Target = {name: string; owner?: string; x?: number; z?: number; submerged?: boolean};

const fronts: Weather[] = ['Rain', 'Fog', 'Snow', 'Sandstorm'];
const arrowsAndFire = /Archer|Crossbow|Slinger|Ballista|Arrow Tower|Wooden Watchtower|Stone Bastion|Fortress|Town Hall|Flame|Fire Archer|Fiery Eagle|Torch Raider/;
const coldAffinity = /White Barbarian|Frost Wolf/;
const mistAffinity = /Swift Leather Owl|Nightblade|Submarine/;
const detector = /Radar|Coastal Lighthouse|Watchtower|Observatory|Destroyer/;
const lightning = /Thunderstorm|Lightning|Electrical Tower/;

export const weatherLabels = {
  Clear: 'Clear',
  Rain: 'Heavy Rain',
  Fog: 'Dense Fog',
  Snow: 'Blizzard',
  Sandstorm: 'Sandstorm',
} satisfies Record<Weather, string>;

export function createWeather(mode: WeatherMode, seed: number) {
  return {mode: weatherModes.includes(mode) ? mode : 'Dynamic', seed: seed >>> 0};
}

export function weatherState(s): Weather {
  if (s.weather?.mode === 'Clear') return 'Clear';
  if (s.seaMap === 'The Abyssal Ring Sea' && s.time % 240 > 205) return 'Rain';
  if (s.wave?.phase === 'Combat' && s.wave.mutator === 'Night Fog') return 'Fog';
  if (!s.weather) return s.squall ? 'Rain' : (['Clear', 'Fog', 'Rain', 'Clear'] as const)[Math.floor(s.time / 75) % 4];
  const harsh = s.weather.mode === 'Harsh';
  const interval = Math.floor(s.time / (harsh ? 48 : 72));
  if (!harsh && interval % 5 === 0) return 'Clear';
  const step = harsh ? interval : interval - Math.floor(interval / 5) - 1;
  return fronts[(step + (s.weather.seed >>> 0) % fronts.length) % fronts.length];
}

export function weatherRange(s, source: Target, range: number) {
  return weatherState(s) === 'Rain' && arrowsAndFire.test(source.name) ? range * .85 : range;
}

export function weatherDamage(s, source: string, damage: number) {
  return weatherState(s) === 'Rain' && lightning.test(source) ? damage * 1.2 : damage;
}

export function weatherVision(s, actor: Target, range: number) {
  if (weatherState(s) !== 'Fog') return range;
  if (mistAffinity.test(actor.name)) return range * .95;
  return range * .65;
}

export function weatherHidden(s, actor: Target, observer: string) {
  if (actor.owner === observer || !mistAffinity.test(actor.name) || weatherState(s) !== 'Fog') return false;
  if (observer === s.faction && (s.reconUntil > s.time || s.tech?.includes('Global Radar Telemetry'))) return false;
  return ![...s.buildings, ...s.units, ...(s.air || []), ...(s.fleet || [])].some(watcher => {
    if (watcher.owner !== observer || watcher.hp <= 0 || watcher.ready > 0 || watcher.young) return false;
    const reach = detector.test(watcher.name) ? (actor.submerged && watcher.name === 'Destroyer' ? 8 : 11)
      : actor.submerged ? 0 : 2.7;
    return reach > 0 && Math.hypot(watcher.x - actor.x, watcher.z - actor.z) <= reach;
  });
}

export function weatherGroundSpeed(s, unit: Target) {
  if (weatherState(s) !== 'Snow') return 1;
  if (coldAffinity.test(unit.name)) return 1.15;
  const road = s.roads?.[Math.round(unit.x) + ',' + Math.round(unit.z)];
  return road?.tier >= 1 ? 1 : .8;
}

export function weatherShipSpeed(s, unit: Target) {
  if (weatherState(s) !== 'Rain' || unit.submerged) return 1;
  if (['Raft', 'Wooden Tiny Boat'].includes(unit.name)) return .8;
  return s.seaMap === 'The Abyssal Ring Sea' && s.time % 240 > 205 ? .82 : 1;
}

export function weatherAircraftWear(s, unit: Target) {
  if (weatherState(s) !== 'Sandstorm' || unit.name !== 'Wooden Wrights Brother Plane') return 0;
  return s.buildings.some(b => b.owner === unit.owner && !b.ready && b.hp > 0
    && hangars.includes(b.name) && Math.hypot(b.x-unit.x,b.z-unit.z) < 3) ? 0 : .55;
}

export function weatherAccuracy(s, ranged: boolean, target: Target) {
  if (weatherState(s) !== 'Sandstorm') return 1;
  const evasive = target.name === 'Al-Hakim' || target.owner === 'Steppe Nomads';
  return (ranged ? .75 : 1) * (evasive ? .85 : 1);
}

export function weatherConnects(s, ranged: boolean, target: Target) {
  const accuracy = weatherAccuracy(s, ranged, target);
  if (accuracy >= 1) return true;
  s.seed = (Math.imul(s.seed, 1664525) + 1013904223) >>> 0;
  return s.seed / 4294967296 < accuracy;
}

export function napalmElapsed(s, zone: {start: number; end: number}, dt: number) {
  const previous = Math.max(s.time - dt, zone.start);
  const burnRate = weatherState(s) === 'Rain' ? 1.3 : 1;
  const elapsed = Math.max(0, Math.min(s.time - previous, (zone.end - previous) / burnRate));
  zone.end -= elapsed * (burnRate - 1);
  return elapsed;
}
