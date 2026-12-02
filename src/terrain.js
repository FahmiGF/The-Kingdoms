export const TERRAIN = Object.freeze({
  GRASS: 'grass',
  FOREST: 'forest',
  WATER: 'water',
  STONE: 'stone'
});

export const TERRAIN_DEFS = Object.freeze({
  [TERRAIN.GRASS]: Object.freeze({ label: 'Grass', color: 0x6f9e56, cost: 1 }),
  [TERRAIN.FOREST]: Object.freeze({ label: 'Forest', color: 0x3f7043, cost: 1.8 }),
  [TERRAIN.WATER]: Object.freeze({ label: 'Water', color: 0x3f6ea8, cost: 7 }),
  [TERRAIN.STONE]: Object.freeze({ label: 'Stone', color: 0x8a8a80, cost: 1.35 })
});

// Deterministic value noise (seeded, no dependencies) used for world generation.
function hash2(ix, iz, seed) {
  let h = Math.imul(ix, 374761393) ^ Math.imul(iz, 668265263) ^ Math.imul(seed | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967295;
}

function valueNoise(x, z, seed) {
  const ix = Math.floor(x), iz = Math.floor(z);
  const fx = x - ix, fz = z - iz;
  const u = fx * fx * (3 - 2 * fx);
  const v = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz, seed), b = hash2(ix + 1, iz, seed);
  const c = hash2(ix, iz + 1, seed), d = hash2(ix + 1, iz + 1, seed);
  const top = a + (b - a) * u;
  const bottom = c + (d - c) * u;
  return top + (bottom - top) * v;
}

function fbm(x, z, seed, octaves = 4) {
  let sum = 0, amplitude = 0.5, frequency = 1, norm = 0;
  for (let o = 0; o < octaves; o++) {
    sum += amplitude * valueNoise(x * frequency, z * frequency, seed + o * 101);
    norm += amplitude;
    amplitude *= 0.5;
    frequency *= 2;
  }
  return sum / norm;
}

export class TerrainMap {
  constructor(size = 36, bounds = 50) {
    this.size = size;
    this.bounds = bounds;
    this.cellSize = (bounds * 2) / size;
    this.tiles = new Array(size * size).fill(TERRAIN.GRASS);
    this.heights = new Float32Array(size * size);
    this.revision = 0;
    this.seed = 1337;
    this.scale = 16;
    this.waterLevel = 0.34;
    this.stoneLevel = 0.72;
    this.forestLevel = 0.55;
    this.maxHeight = 1.6;
    this.reset();
  }

  cellAt(x, z) {
    const cx = Math.max(0, Math.min(this.size - 1, Math.floor((x + this.bounds) / this.cellSize)));
    const cz = Math.max(0, Math.min(this.size - 1, Math.floor((z + this.bounds) / this.cellSize)));
    return { cx, cz };
  }

  index(cx, cz) {
    return cz * this.size + cx;
  }

  configure(options = {}) {
    if (Number.isFinite(options.seed)) this.seed = Math.round(options.seed);
    if (Number.isFinite(options.scale)) this.scale = Math.max(5, Math.min(40, options.scale));
    if (Number.isFinite(options.waterLevel)) this.waterLevel = Math.max(0.05, Math.min(0.65, options.waterLevel));
    if (Number.isFinite(options.stoneLevel)) this.stoneLevel = Math.max(0.4, Math.min(0.95, options.stoneLevel));
    if (Number.isFinite(options.forestLevel)) this.forestLevel = Math.max(0.05, Math.min(0.95, options.forestLevel));
    if (Number.isFinite(options.maxHeight)) this.maxHeight = Math.max(0, Math.min(6, options.maxHeight));
    this.reset();
  }

  reset() {
    for (let cz = 0; cz < this.size; cz++) {
      for (let cx = 0; cx < this.size; cx++) {
        const wx = -this.bounds + (cx + 0.5) * this.cellSize;
        const wz = -this.bounds + (cz + 0.5) * this.cellSize;
        const elevation = fbm(wx / this.scale, wz / this.scale, this.seed, 4);
        const moisture = fbm(wx / (this.scale * 0.8) + 41.7, wz / (this.scale * 0.8) - 23.1, this.seed + 7919, 3);
        let type = TERRAIN.GRASS;
        if (elevation < this.waterLevel) type = TERRAIN.WATER;
        else if (elevation > this.stoneLevel) type = TERRAIN.STONE;
        else if (moisture > this.forestLevel) type = TERRAIN.FOREST;
        const idx = this.index(cx, cz);
        this.tiles[idx] = type;
        const land = (elevation - this.waterLevel) / Math.max(0.001, 1 - this.waterLevel);
        const height = Math.max(0, land) * this.maxHeight + (type === TERRAIN.STONE ? 0.25 : 0);
        this.heights[idx] = type === TERRAIN.WATER ? 0 : height;
      }
    }
    this.revision++;
  }

  typeAt(x, z) {
    const { cx, cz } = this.cellAt(x, z);
    return this.tiles[this.index(cx, cz)];
  }

  heightAt(x, z) {
    if (this.typeAt(x, z) === TERRAIN.WATER) return 0;
    const fx = (x + this.bounds) / this.cellSize - 0.5;
    const fz = (z + this.bounds) / this.cellSize - 0.5;
    const x0 = Math.floor(fx), z0 = Math.floor(fz);
    const tx = fx - x0, tz = fz - z0;
    const sample = (cx, cz) => this.heights[this.index(
      Math.max(0, Math.min(this.size - 1, cx)),
      Math.max(0, Math.min(this.size - 1, cz))
    )];
    const top = sample(x0, z0) + (sample(x0 + 1, z0) - sample(x0, z0)) * tx;
    const bottom = sample(x0, z0 + 1) + (sample(x0 + 1, z0 + 1) - sample(x0, z0 + 1)) * tx;
    return top + (bottom - top) * tz;
  }

  costAt(x, z) {
    return TERRAIN_DEFS[this.typeAt(x, z)]?.cost ?? 1;
  }

  paint(x, z, type, radius = 2.5) {
    if (!TERRAIN_DEFS[type]) return 0;
    const { cx, cz } = this.cellAt(x, z);
    const cells = Math.max(1, Math.ceil(radius / this.cellSize));
    let changed = 0;
    for (let dz = -cells; dz <= cells; dz++) {
      for (let dx = -cells; dx <= cells; dx++) {
        const tx = cx + dx, tz = cz + dz;
        if (tx < 0 || tz < 0 || tx >= this.size || tz >= this.size) continue;
        const wx = -this.bounds + (tx + 0.5) * this.cellSize;
        const wz = -this.bounds + (tz + 0.5) * this.cellSize;
        if (Math.hypot(wx - x, wz - z) > radius) continue;
        const idx = this.index(tx, tz);
        if (this.tiles[idx] !== type) { this.tiles[idx] = type; changed++; }
      }
    }
    if (changed > 0) this.revision++;
    return changed;
  }
}
