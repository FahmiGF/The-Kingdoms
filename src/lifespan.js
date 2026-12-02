import { SIM_CONFIG } from './config.js';
import { isElfMageRole, isDevoteeRole } from './roles.js';

export const SPECIES = Object.freeze({
  HUMAN: 'human',
  GOBLIN: 'goblin',
  ELF: 'elf'
});

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;

function hash01(id) {
  const x = Math.sin((id + 1) * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

export function speciesOf(entity) {
  if (isElfMageRole(entity.role)) return SPECIES.ELF;
  if (entity.faction === 'goblin') return SPECIES.GOBLIN;
  return SPECIES.HUMAN;
}

export function maxAgeYearsFor(entity) {
  const species = speciesOf(entity);
  return Math.max(1, SIM_CONFIG.lifespans[species] || 60);
}

export function initialAgeYearsFor(entity) {
  if (entity.role === 'spawn') return 0;
  const maxAge = maxAgeYearsFor(entity);
  if (isDevoteeRole(entity.role)) return Math.min(25, maxAge - 0.1);
  const species = speciesOf(entity);
  const range = SIM_CONFIG.startAgeYears[species] || [18, 45];
  return clamp(range[0] + hash01(entity.id) * (range[1] - range[0]), 0, maxAge - 0.1);
}

export function ageRatio(entity) {
  return clamp(entity.ageYears / Math.max(1, entity.maxAgeYears), 0, 1.5);
}

export function ageStage(entity) {
  const r = ageRatio(entity);
  if (r < 0.15) return 'young';
  if (r > 0.9) return 'ancient';
  if (r > 0.7) return 'old';
  return 'adult';
}

export function applyAgeStats(entity) {
  if (!entity.baseStats) return;
  const base = entity.baseStats;
  entity.ageStage = ageStage(entity);
  if (!SIM_CONFIG.ageEffectsEnabled) {
    entity.maxHp = base.maxHp;
    entity.speed = base.speed;
    entity.attackDamage = base.attackDamage;
    entity.visionRange = base.visionRange;
    return;
  }
  const r = ageRatio(entity);
  let hpMul = 1, speedMul = 1, damageMul = 1, visionMul = 1;
  if (r < 0.15) {
    const t = clamp(r / 0.15, 0, 1);
    hpMul = lerp(0.65, 1, t);
    speedMul = lerp(0.82, 1, t);
    damageMul = lerp(0.7, 1, t);
  } else if (r > 0.7) {
    const t = clamp((r - 0.7) / 0.3, 0, 1);
    hpMul = lerp(1, 0.6, t);
    speedMul = lerp(1, 0.55, t * t);
    damageMul = lerp(1, 0.75, t);
    visionMul = lerp(1, 0.82, t);
  }
  entity.maxHp = Math.max(1, Math.round(base.maxHp * hpMul));
  entity.hp = Math.min(entity.hp, entity.maxHp);
  entity.speed = base.speed * speedMul;
  entity.attackDamage = base.attackDamage * damageMul;
  entity.visionRange = base.visionRange * visionMul;
}

export function refreshLifespan(entity) {
  entity.maxAgeYears = maxAgeYearsFor(entity);
  entity.ageYears = Math.min(entity.ageYears, entity.maxAgeYears);
  applyAgeStats(entity);
}

export function advanceAge(entity, dt) {
  if (!entity.alive || !SIM_CONFIG.ageRate) return false;
  const before = entity.ageStage || 'adult';
  entity.ageYears += (dt * SIM_CONFIG.ageRate * SIM_CONFIG.yearsPerMinute) / 60;
  const after = ageStage(entity);
  if (after !== before) applyAgeStats(entity);
  return entity.ageYears >= entity.maxAgeYears;
}
