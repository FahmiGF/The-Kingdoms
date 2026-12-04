import {catalog} from '../data/buildings.ts';
import {key} from './NavGrid.ts';

const mounted = /Knight|Rider|Cavalry|Lancer|Horse Archer|Cataphract|Noyan|Heavy Chariot|Mars|Guan Yu/;

export function rubbleAt(s, x: number, z: number) {
  return s.rubble?.[key(Math.round(x), Math.round(z))];
}

export function collapseWall(s, wall) {
  if (catalog[wall.name]?.kind !== 'wall' || !s.buildings.includes(wall)) return;
  const connected = (x: number, z: number) => {
    const neighbor = s.navBuildings?.get(s.navgrid[key(x,z)]) ?? s.buildings.find(b => b.id === s.navgrid[key(x,z)]);
    return ['wall','gate'].includes(catalog[neighbor?.name]?.kind);
  };
  const horizontal = connected(wall.x-1,wall.z) || connected(wall.x+1,wall.z);
  const vertical = connected(wall.x,wall.z-1) || connected(wall.x,wall.z+1);
  (s.rubble ??= {})[key(wall.x,wall.z)] = {
    x: wall.x, z: wall.z, at: s.time, wall: wall.name, face: horizontal === vertical ? 'both' : horizontal ? 'z' : 'x',
  };
  s.rubbleVersion = (s.rubbleVersion || 0) + 1;
}

export function clearRubble(s, x: number, z: number) {
  if (!rubbleAt(s, x, z)) return false;
  delete s.rubble[key(Math.round(x),Math.round(z))];
  s.rubbleVersion = (s.rubbleVersion || 0) + 1;
  s.navVersion++;
  return true;
}

export function rubbleSpeed(s, point) {
  return rubbleAt(s, point.x, point.z) ? .7 : 1;
}

export function rubbleCover(s, target, attacker, ranged: boolean) {
  if (!ranged || catalog[target.name]?.kind !== 'unit' || ['air','sea'].includes(catalog[target.name].domain)
    || mounted.test(target.name)) return 1;
  const tile = rubbleAt(s,target.x,target.z);
  if (!tile) return 1;
  const dx = attacker.x - target.x, dz = attacker.z - target.z;
  return tile.face === 'both' || tile.face === 'x' && Math.abs(dx) >= Math.abs(dz) ||
    tile.face === 'z' && Math.abs(dz) >= Math.abs(dx) ? .8 : 1;
}

export function canClearRubble(unit){
  return !!unit && ['Basic Worker','Gatherer','Prospector','Sapper'].includes(unit.name)
    && !unit.garrison && !unit.site && !unit.young && !unit.scholar && unit.hp>0;
}
