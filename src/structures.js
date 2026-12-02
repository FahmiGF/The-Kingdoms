export const MATERIAL = Object.freeze({
  WOOD: 'wood'
});

export const STRUCTURE = Object.freeze({
  WALL: 'wall',
  GATE: 'palisade_gate',
  DEN: 'goblin_den',
  TOWN_HALL: 'town_hall',
  FARM: 'farm',
  HUT: 'goblin_hut',
  PRISON: 'prison',
  TOWER: 'archer_tower',
  PALISADE: 'palisade'
});

// Settlement footprint: the palisade is one square ring around the base anchor.
export const BASE_SQUARE_HALF = 12;
export const WALL_SPACING = (BASE_SQUARE_HALF * 2) / 7;
export const BASE_GATE_HALF = WALL_SPACING * 1.5;

export const STRUCTURE_DEFS = Object.freeze({
  [STRUCTURE.GATE]: Object.freeze({
    label: 'Palisade Gate', tags: ['Structure', 'Gate'], hp: 260, radius: 1.25,
    maxSlots: 2, laborSlots: 2, materials: Object.freeze({ [MATERIAL.WOOD]: 15 }), work: 6,
    mesh: Object.freeze({ kind: 'wall', color: 0x655544, width: 2.4, height: 1.6 })
  }),
  [STRUCTURE.WALL]: Object.freeze({
    label: 'Timber Wall', tags: ['Structure', 'Cover'], hp: 140, radius: 1.35,
    maxSlots: 3, laborSlots: 3, materials: Object.freeze({ [MATERIAL.WOOD]: 8 }), work: 20,
    mesh: Object.freeze({ kind: 'wall', color: 0x8b5a2b, height: 1.8, width: 2.4 })
  }),
  [STRUCTURE.DEN]: Object.freeze({
    label: 'Goblin Den', tags: ['Structure', 'Den'], hp: 130, radius: 2.2,
    maxSlots: 8, laborSlots: 6, populationCapacity: 4, materials: Object.freeze({ [MATERIAL.WOOD]: 14 }), work: 34,
    mesh: Object.freeze({ kind: 'den', color: 0x6b4423, height: 2.2, width: 3.4 })
  }),
  [STRUCTURE.TOWN_HALL]: Object.freeze({
    label: 'Town Hall', tags: ['Structure', 'TownHall'], hp: 240, radius: 2.7,
    maxSlots: 0, laborSlots: 5, populationCapacity: 6, materials: Object.freeze({ [MATERIAL.WOOD]: 16 }), work: 32,
    mesh: Object.freeze({ kind: 'hall', color: 0x77543b, height: 2.5, width: 4.2 })
  }),
  [STRUCTURE.FARM]: Object.freeze({
    label: 'Farm', tags: ['Structure', 'Farm'], hp: 95, radius: 2.1,
    maxSlots: 0, laborSlots: 3, foodInterval: 5, materials: Object.freeze({ [MATERIAL.WOOD]: 8 }), work: 18,
    mesh: Object.freeze({ kind: 'farm', color: 0x48311c, width: 3.6 })
  }),
  [STRUCTURE.HUT]: Object.freeze({
    label: 'Goblin Hut', tags: ['Structure', 'Housing'], hp: 105, radius: 1.65,
    maxSlots: 0, laborSlots: 3, populationCapacity: 3, materials: Object.freeze({ [MATERIAL.WOOD]: 10 }), work: 22,
    mesh: Object.freeze({ kind: 'hut', color: 0x805c38, height: 1.6, width: 2.1 })
  }),
  [STRUCTURE.PRISON]: Object.freeze({
    label: 'Prison Cage', tags: ['Structure', 'Prison'], hp: 110, radius: 1.9,
    maxSlots: 6, laborSlots: 4, materials: Object.freeze({ [MATERIAL.WOOD]: 12 }), work: 28,
    mesh: Object.freeze({ kind: 'prison', color: 0x5b4326, height: 2.1, width: 3.0 })
  }),
  [STRUCTURE.TOWER]: Object.freeze({
    label: 'Archer Tower', tags: ['Structure', 'Cover', 'Tower'], hp: 165, radius: 1.15,
    maxSlots: 2, laborSlots: 3, materials: Object.freeze({ [MATERIAL.WOOD]: 18 }), work: 42,
    mesh: Object.freeze({ kind: 'tower', color: 0x7a4f27, height: 4.2, width: 1.9 })
  }),
  [STRUCTURE.PALISADE]: Object.freeze({
    label: 'Palisade Ring', tags: ['Structure', 'Cover', 'Palisade', 'Gate'], hp: 900, radius: BASE_SQUARE_HALF,
    maxSlots: 8, laborSlots: 8, materials: Object.freeze({ [MATERIAL.WOOD]: 44 }), work: 130,
    mesh: Object.freeze({ kind: 'palisade', color: 0x7a4f27, height: 2.6, width: 0.7 })
  })
});

export const TOWER_RANGE_BONUS = 7;

// Construction pace tuning. Gathering hauls a batch of wood per trip, harvesting
// is quicker than the default work tick, and all build work advances by the
// multiplier so the phased base stays achievable within a goblin lifetime.
export const CONSTRUCTION = Object.freeze({
  gatherSeconds: 0.18,
  carryCapacity: 4,
  workMultiplier: 1.8,
  orderCooldown: 3,
  orderRange: 20
});

export function structureDef(type) {
  return STRUCTURE_DEFS[type] || null;
}

export function buildSiteConfig(type, x, z, rotation = null) {
  const def = structureDef(type);
  if (!def) return null;
  return {
    type: 'build_site',
    x, z,
    radius: def.radius,
    tags: ['Structure', 'BuildSite'],
    hp: Math.round(def.hp * 0.35),
    maxSlots: def.laborSlots,
    charges: 1,
    rotation: rotation ?? (Math.round(x * 2) + Math.round(z * 2)) * 0.13
  };
}

export function structureConfig(type, x, z, rotation = 0) {
  const def = structureDef(type);
  if (!def) return null;
  return {
    type,
    x, z,
    radius: def.radius,
    tags: def.tags,
    hp: def.hp,
    maxSlots: def.maxSlots,
    charges: 1,
    rotation
  };
}

export function isCompletedStructure(obj) {
  return Boolean(obj && !obj.destroyed && !obj.buildSite && structureDef(obj.type));
}

export function isSettlementStructure(obj) {
  return isCompletedStructure(obj) && (obj.hasTag('Den') || obj.hasTag('Prison'));
}

export function settlementAnchor(world, fromPos) {
  let best = null;
  let bestDist = Infinity;
  for (const obj of world.smartObjects) {
    if (!isSettlementStructure(obj)) continue;
    const d = Math.hypot(obj.pos.x - fromPos.x, obj.pos.z - fromPos.z);
    if (d < bestDist) { best = obj; bestDist = d; }
  }
  return best;
}

function slopeAt(world, x, z) {
  const s = 1.4;
  const samples = [
    world.getTerrainHeight(x, z),
    world.getTerrainHeight(x + s, z),
    world.getTerrainHeight(x - s, z),
    world.getTerrainHeight(x, z + s),
    world.getTerrainHeight(x, z - s)
  ];
  return Math.max(...samples) - Math.min(...samples);
}

// BASE BLUEPRINT (Phased Settlement Layout)
// A fixed square settlement grown in levels, anchored on the first planned den:
// The civic buildings and food supply come before the defensive ring.
// Cells are detected from world state, so a destroyed structure simply re-queues its cell.
const BLUEPRINT_TOLERANCE = 1.2;
const GATE_TOWER_INSET = 2.2;

function blueprintCell(type, x, z, rotation = 0) {
  return Object.freeze({ type, x, z, rotation });
}

function buildGateTowers() {
  const z = BASE_SQUARE_HALF - GATE_TOWER_INSET;
  return [
    blueprintCell(STRUCTURE.TOWER, -WALL_SPACING, -z),
    blueprintCell(STRUCTURE.TOWER, WALL_SPACING, -z),
    blueprintCell(STRUCTURE.TOWER, -WALL_SPACING, z),
    blueprintCell(STRUCTURE.TOWER, WALL_SPACING, z)
  ];
}

export const BASE_BLUEPRINT = Object.freeze([
  Object.freeze({ level: 1, label: 'Den', cells: Object.freeze([blueprintCell(STRUCTURE.DEN, 0, 0)]) }),
  Object.freeze({ level: 2, label: 'Town Hall', cells: Object.freeze([blueprintCell(STRUCTURE.TOWN_HALL, -5.5, 4)]) }),
  Object.freeze({ level: 3, label: 'Farm', cells: Object.freeze([blueprintCell(STRUCTURE.FARM, 5.5, -4)]) }),
  Object.freeze({ level: 4, label: 'Prison', cells: Object.freeze([blueprintCell(STRUCTURE.PRISON, 5.5, 4)]) }),
  Object.freeze({ level: 5, label: 'Palisade', cells: Object.freeze([blueprintCell(STRUCTURE.PALISADE, 0, 0)]) }),
  Object.freeze({ level: 6, label: 'Gate Towers', cells: Object.freeze(buildGateTowers()) }),
  Object.freeze({ level: 7, label: 'Expansion', cells: Object.freeze([
    blueprintCell(STRUCTURE.DEN, -5.5, -4),
    blueprintCell(STRUCTURE.HUT, 0, 5.8)
  ]) })
]);

// Signed distance from a point to the palisade wall outline: negative inside the
// ring, positive outside, ~0 on the wall. Gates do not change the barrier.
export function palisadeSignedDistance(center, pos) {
  const dx = Math.abs(pos.x - center.x) - BASE_SQUARE_HALF;
  const dz = Math.abs(pos.z - center.z) - BASE_SQUARE_HALF;
  const outside = Math.hypot(Math.max(dx, 0), Math.max(dz, 0));
  const inside = Math.min(Math.max(dx, dz), 0);
  return outside + inside;
}

// Closest point on the palisade outline, used for melee siege attacks.
export function palisadeNearestPoint(center, pos) {
  const dx = pos.x - center.x, dz = pos.z - center.z;
  const ax = Math.abs(dx), az = Math.abs(dz);
  if (ax >= az) {
    return { x: center.x + (dx < 0 ? -BASE_SQUARE_HALF : BASE_SQUARE_HALF), z: center.z + Math.max(-BASE_SQUARE_HALF, Math.min(BASE_SQUARE_HALF, dz)) };
  }
  return { x: center.x + Math.max(-BASE_SQUARE_HALF, Math.min(BASE_SQUARE_HALF, dx)), z: center.z + (dz < 0 ? -BASE_SQUARE_HALF : BASE_SQUARE_HALF) };
}

// How close a body may get to the wall line before it counts as clipping it.
export const PALISADE_CLEARANCE = 0.55;

function blueprintWorldPos(anchor, cell) {
  return { x: anchor.x + cell.x, z: anchor.z + cell.z };
}

function structureNear(world, cell, pos, buildSite) {
  for (const obj of world.smartObjects) {
    if (obj.destroyed || Boolean(obj.buildSite) !== buildSite) continue;
    const type = buildSite ? obj.structureType : obj.type;
    if (type !== cell.type) continue;
    if (Math.hypot(obj.pos.x - pos.x, obj.pos.z - pos.z) <= BLUEPRINT_TOLERANCE) return obj;
  }
  return null;
}

export function blueprintCellBlocked(world, cell, anchor) {
  const pos = blueprintWorldPos(anchor, cell);
  return Math.abs(pos.x) > world.bounds - 3 || Math.abs(pos.z) > world.bounds - 3;
}

function findAnchorSpot(world, fromPos) {
  const base = fromPos || { x: 0, z: 0 };
  for (let ring = 0; ring <= 5; ring++) {
    const radius = ring * 1.5;
    for (let i = 0; i < (ring === 0 ? 1 : 8); i++) {
      const a = (i / 8) * Math.PI * 2;
      const x = Math.round((base.x + Math.cos(a) * radius) / 1.5) * 1.5;
      const z = Math.round((base.z + Math.sin(a) * radius) / 1.5) * 1.5;
      if (Math.abs(x) > world.bounds - 4 || Math.abs(z) > world.bounds - 4) continue;
      if (world.terrain?.typeAt(x, z) === 'water') continue;
      if (slopeAt(world, x, z) > 0.9) continue;
      if (world.smartObjects.some(o => !o.destroyed && Math.hypot(o.pos.x - x, o.pos.z - z) < 2.6 + o.radius)) continue;
      return { x, z };
    }
  }
  return null;
}

export function nextBlueprintProject(world, fromPos) {
  let anchor = world.settlementAnchor || null;
  if (!anchor) {
    const existing = settlementAnchor(world, fromPos);
    if (existing) anchor = { x: existing.pos.x, z: existing.pos.z };
  }
  if (!anchor) {
    const spot = findAnchorSpot(world, fromPos);
    if (!spot) return null;
    return { type: STRUCTURE.DEN, x: spot.x, z: spot.z, rotation: 0, level: 1, label: 'Den' };
  }
  for (const level of BASE_BLUEPRINT) {
    let pending = false;
    let best = null, bestDist = Infinity;
    for (const cell of level.cells) {
      if (blueprintCellBlocked(world, cell, anchor)) continue;
      const pos = blueprintWorldPos(anchor, cell);
      if (structureNear(world, cell, pos, false)) continue;
      pending = true;
      if (structureNear(world, cell, pos, true)) continue;
      const d = fromPos ? Math.hypot(pos.x - fromPos.x, pos.z - fromPos.z) : 0;
      if (d < bestDist) { bestDist = d; best = { cell, pos }; }
    }
    if (best) {
      return {
        type: best.cell.type, x: best.pos.x, z: best.pos.z, rotation: best.cell.rotation,
        level: level.level, label: level.label
      };
    }
    if (pending) return null;
  }
  return null;
}

export function materialsMet(site) {
  const def = structureDef(site.structureType);
  if (!def) return false;
  const delivered = site.materialsDelivered || {};
  return Object.entries(site.materialsRequired ?? def.materials).every(([item, need]) => (delivered[item] || 0) >= need);
}
