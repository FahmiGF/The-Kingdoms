import { BASE_GATE_HALF, BASE_SQUARE_HALF, PALISADE_CLEARANCE, STRUCTURE, structureDef } from './structures.js';

export const NAVIGATION = Object.freeze({
  FOLLOWING: 'FOLLOWING',
  ARRIVED: 'ARRIVED',
  BLOCKED: 'BLOCKED'
});

const EPSILON = 1e-7;
const DIRECTIONS = [
  [1, 0], [-1, 0], [0, 1], [0, -1],
  [1, 1], [-1, 1], [1, -1], [-1, -1]
];

function box(x, z, minX, maxX, minZ, maxZ, angle = 0) {
  return { x, z, minX, maxX, minZ, maxZ, cos: Math.cos(angle), sin: Math.sin(angle) };
}

export function barrierBoxes(obj, gateCapable) {
  const { x, z } = obj.pos;
  if (obj.type === STRUCTURE.WALL || (obj.type === STRUCTURE.GATE && !gateCapable)) {
    const halfWidth = structureDef(obj.type).mesh.width / 2 + 0.3;
    return [box(x, z, -halfWidth, halfWidth, -0.55, 0.55, obj.rotation)];
  }
  if (obj.type !== STRUCTURE.PALISADE) return [];
  const inner = BASE_SQUARE_HALF - PALISADE_CLEARANCE;
  const outer = BASE_SQUARE_HALF + PALISADE_CLEARANCE;
  const gateEdge = BASE_GATE_HALF - 0.2;
  const boxes = [
    box(x, z, -outer, -inner, -outer, outer),
    box(x, z, inner, outer, -outer, outer)
  ];
  for (const [minZ, maxZ] of [[-outer, -inner], [inner, outer]]) {
    if (gateCapable) {
      boxes.push(box(x, z, -outer, -gateEdge, minZ, maxZ));
      boxes.push(box(x, z, gateEdge, outer, minZ, maxZ));
    } else {
      boxes.push(box(x, z, -outer, outer, minZ, maxZ));
    }
  }
  return boxes;
}

function touchesBox(from, to, bounds) {
  const { x, z, minX, maxX, minZ, maxZ, cos, sin } = bounds;
  const fx = cos * (from.x - x) - sin * (from.z - z);
  const fz = sin * (from.x - x) + cos * (from.z - z);
  const tx = cos * (to.x - x) - sin * (to.z - z);
  const tz = sin * (to.x - x) + cos * (to.z - z);
  if ((fx < minX && tx < minX) || (fx > maxX && tx > maxX)
    || (fz < minZ && tz < minZ) || (fz > maxZ && tz > maxZ)) return false;

  // A wall placed on a unit must let it leave by its nearest face.
  const faces = [fx - minX, maxX - fx, fz - minZ, maxZ - fz];
  if (faces.every(distance => distance >= 0)) {
    const nearest = Math.min(...faces);
    const deltas = [tx - fx, fx - tx, tz - fz, fz - tz];
    return !faces.some((distance, i) => distance <= nearest + EPSILON && deltas[i] < -EPSILON);
  }

  let enter = 0;
  let leave = 1;
  for (const [origin, delta, low, high] of [[fx, tx - fx, minX, maxX], [fz, tz - fz, minZ, maxZ]]) {
    if (Math.abs(delta) < EPSILON) {
      if (origin < low || origin > high) return false;
      continue;
    }
    const a = (low - origin) / delta, b = (high - origin) / delta;
    enter = Math.max(enter, Math.min(a, b));
    leave = Math.min(leave, Math.max(a, b));
    if (enter > leave) return false;
  }
  return true;
}

export function segmentBlocked(from, to, boxes) {
  return boxes.some(bounds => touchesBox(from, to, bounds));
}

export function findGridPath(world, start, goal, boxes) {
  const { gridSize: size, cellSize, fireCostGrid, terrain } = world;
  const startCell = world.worldToGrid(start.x, start.z);
  const goalCell = world.worldToGrid(goal.x, goal.z);
  const sameCell = startCell.gx === goalCell.gx && startCell.gz === goalCell.gz;
  if (sameCell && !segmentBlocked(start, goal, boxes)) return [goal];

  const total = size * size;
  const startIndex = total, goalIndex = total + 1;
  const cost = new Float64Array(total + 2).fill(Infinity);
  const previous = new Int32Array(total + 2).fill(-1);
  const closed = new Uint8Array(total + 2);
  const frontier = [{ index: startIndex, priority: 0 }];
  cost[startIndex] = 0;

  const point = index => world.gridToWorld(index % size, Math.floor(index / size));
  const visit = (current, index, from, to) => {
    if (closed[index] || segmentBlocked(from, to, boxes)) return;
    const tile = index === goalIndex ? goalCell.gz * size + goalCell.gx : index;
    const distance = Math.hypot(from.x - to.x, from.z - to.z) / cellSize;
    const nextCost = cost[current] + distance * fireCostGrid[tile] * terrain.costAt(to.x, to.z);
    if (nextCost >= cost[index]) return;
    cost[index] = nextCost;
    previous[index] = current;
    const estimate = Math.hypot(to.x - goal.x, to.z - goal.z) / cellSize;
    frontier.push({ index, priority: nextCost + estimate });
  };

  while (frontier.length) {
    let best = 0;
    for (let i = 1; i < frontier.length; i++) {
      if (frontier[i].priority < frontier[best].priority) best = i;
    }
    const { index } = frontier.splice(best, 1)[0];
    if (closed[index]) continue;
    if (index === goalIndex) {
      const path = [goal];
      for (let i = previous[index]; i !== startIndex; i = previous[i]) path.push(point(i));
      return path.reverse();
    }
    closed[index] = 1;
    const atStart = index === startIndex;
    const from = atStart ? start : point(index);
    const gx = atStart ? startCell.gx : index % size;
    const gz = atStart ? startCell.gz : Math.floor(index / size);
    if (Math.abs(gx - goalCell.gx) <= 1 && Math.abs(gz - goalCell.gz) <= 1) {
      visit(index, goalIndex, from, goal);
    }
    if (atStart) visit(index, gz * size + gx, from, point(gz * size + gx));
    for (const [dx, dz] of DIRECTIONS) {
      const x = gx + dx, z = gz + dz;
      if (x < 0 || z < 0 || x >= size || z >= size) continue;
      const next = z * size + x;
      visit(index, next, from, point(next));
    }
  }
  return null;
}
