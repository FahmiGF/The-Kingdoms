import { TERRAIN } from './terrain.js';

// Natural object catalog per terrain type. Chance is the acceptance rate for a
// scatter attempt on that terrain; spacing keeps clusters from overlapping.
export const NATURE_DEFS = Object.freeze({
  [TERRAIN.FOREST]: Object.freeze({
    chance: 0.62,
    spacing: 2.4,
    spec: Object.freeze({
      type: 'tree', radius: 1.4, tags: Object.freeze(['Material', 'Forest']),
      hp: 60, maxSlots: 2, charges: 12
    })
  }),
  [TERRAIN.GRASS]: Object.freeze({
    chance: 0.09,
    spacing: 3.2,
    spec: Object.freeze({
      type: 'tall_grass', radius: 2.7, tags: Object.freeze(['Stealth', 'Flammable', 'Material']),
      hp: 85, maxSlots: 3, charges: 4
    })
  }),
  [TERRAIN.STONE]: Object.freeze({
    chance: 0.34,
    spacing: 3.0,
    spec: Object.freeze({
      type: 'rocks', radius: 1.5, tags: Object.freeze(['Throwable']),
      hp: 200, maxSlots: 3, charges: 15
    })
  })
});

const ATTEMPTS_PER_DENSITY = 420;

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function spaceFree(world, placed, def, x, z) {
  for (const p of placed) {
    if (Math.hypot(p.x - x, p.z - z) < Math.max(p.spacing, def.spacing)) return false;
  }
  for (const obj of world.smartObjects) {
    if (obj.destroyed) continue;
    if (Math.hypot(obj.pos.x - x, obj.pos.z - z) < obj.radius + def.spec.radius + 1.0) return false;
  }
  for (const e of world.entities) {
    if (!e.alive) continue;
    if (Math.hypot(e.pos.x - x, e.pos.z - z) < e.radius + def.spec.radius + 2.0) return false;
  }
  return true;
}

export function scatterNature(world, options = {}) {
  const density = Math.max(0, options.density ?? 1);
  if (density <= 0) return 0;
  const seed = (Number.isFinite(options.seed) ? options.seed : (world.terrain.seed ?? 1)) + 1013;
  const rng = mulberry32(seed);
  // Keep tree/rock density constant when the map grows.
  const areaScale = Math.max(0.4, (world.bounds / 34) ** 2);
  const attempts = Math.round(ATTEMPTS_PER_DENSITY * density * areaScale);
  const limit = Math.max(2, world.bounds - 4);
  const placed = [];
  for (let i = 0; i < attempts; i++) {
    const x = (rng() * 2 - 1) * limit;
    const z = (rng() * 2 - 1) * limit;
    const def = NATURE_DEFS[world.terrain.typeAt(x, z)];
    if (!def) continue;
    if (rng() > def.chance) continue;
    if (!spaceFree(world, placed, def, x, z)) continue;
    world.addSmartObject({ ...def.spec, x, z, tags: [...def.spec.tags] });
    placed.push({ x, z, radius: def.spec.radius, spacing: def.spacing });
  }
  return placed.length;
}
