import {
  isFemaleVillagerRole, isFemaleSoldierRole, isElfMageRole, isDevoteeRole, isEngineerRole, isVillagerRole, isHostageRole, bondFemale, roleProfile
} from './roles.js';
import { maxAgeYearsFor, initialAgeYearsFor, applyAgeStats } from './lifespan.js';

// 1. PURE SIMULATION MATH & EVENT BUS (Zero Three.js Dependencies)
  // ==========================================================================
  const Vec = {
    dist2D: (a, b) => Math.hypot(a.x - b.x, a.z - b.z),
    clamp: (v, lo, hi) => Math.max(lo, Math.min(hi, v)),
    lerp: (a, b, t) => a + (b - a) * t,
    angleDiff: (a, b) => {
      let d = b - a;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      return d;
    }
  };

  class EventBus {
    constructor() { this.listeners = new Map(); }
    on(ev, fn) { if (!this.listeners.has(ev)) this.listeners.set(ev, []); this.listeners.get(ev).push(fn); }
    emit(ev, payload) { const l = this.listeners.get(ev); if (l) for (let i = 0; i < l.length; i++) l[i](payload); }
  }

  // ==========================================================================
  // 2. SMART OBJECTS (Affordances + Slot Reservations)
  // ==========================================================================
  let nextSmartObjId = 1;

  class SmartObject {
    constructor({ type, x, y = 0, z, radius = 1.5, tags = [], hp = 100, maxSlots = 2, charges = -1, rotation = 0 }) {
      this.id = nextSmartObjId++;
      this.type = type;
      this.pos = { x, y, z };
      this.radius = radius;
      this.rotation = rotation;
      this.tags = new Set(tags);
      this.hp = hp;
      this.maxHp = hp;
      this.maxSlots = maxSlots;
      this.reservedBy = new Array(maxSlots).fill(null);
      this.charges = charges;
      this.isOnFire = type === 'campfire';
      this.fireTimer = 0;
      this.fireSpreadCooldown = 0;
      this.destroyed = false;
      this.exploded = false;
    }

    hasTag(tag) { return !this.destroyed && this.tags.has(tag); }

    getFreeSlotIndex(entityId) {
      for (let i = 0; i < this.reservedBy.length; i++) if (this.reservedBy[i] === entityId) return i;
      for (let i = 0; i < this.reservedBy.length; i++) if (this.reservedBy[i] === null) return i;
      return -1;
    }

    reserveSlot(entityId) {
      const idx = this.getFreeSlotIndex(entityId);
      if (idx !== -1) this.reservedBy[idx] = entityId;
      return idx;
    }

    releaseSlot(entityId) {
      for (let i = 0; i < this.reservedBy.length; i++) if (this.reservedBy[i] === entityId) this.reservedBy[i] = null;
    }

    getSlotWorldPos(slotIndex, threatPos = null) {
      if (this.hasTag('Cover') && threatPos) {
        const dx = this.pos.x - threatPos.x, dz = this.pos.z - threatPos.z;
        const len = Math.hypot(dx, dz) || 1;
        const nx = dx / len, nz = dz / len;
        const side = (slotIndex - (this.maxSlots - 1) * 0.5) * 1.1;
        return { x: this.pos.x + nx * (this.radius + 0.75) - nz * side, y: this.pos.y, z: this.pos.z + nz * (this.radius + 0.75) + nx * side };
      }
      const a = (slotIndex / Math.max(1, this.maxSlots)) * Math.PI * 2 + this.rotation;
      const inside = this.type === 'tall_grass' || this.type === 'loot' || this.type === 'goblin_den' || this.type === 'prison';
      const dist = inside ? this.radius * 0.45 : this.radius + 0.9;
      return { x: this.pos.x + Math.cos(a) * dist, y: this.pos.y, z: this.pos.z + Math.sin(a) * dist };
    }

    ignite(world) {
      if (this.destroyed || this.isOnFire || !this.tags.has('Flammable')) return false;
      this.isOnFire = true;
      this.tags.add('OnFire');
      this.tags.delete('Stealth');
      this.fireTimer = 0;
      this.fireSpreadCooldown = 1.1;
      world.events.emit('onFireSpread', { source: this, pos: { ...this.pos } });
      return true;
    }
  }

  // ==========================================================================
  // 3. ENTITIES (Natural Faction Stats & 3-Slot Melee System)
  // ==========================================================================
  let nextEntityId = 1;
  const HUMAN_NAMES = ['Aldric', 'Garrick', 'Rowan', 'Cedric', 'Bram', 'Kaelen', 'Oswin', 'Talia'];
  const GOBLIN_NAMES = ['Skrix', 'Gnob', 'Vrak', 'Snik', 'Zug', 'Mork', 'Bix', 'Kraz', 'Rik', 'Dreg'];
  const SHEEP_NAMES = ['Baa', 'Wooly', 'Clover', 'Moss', 'Fleece'];
  const WOLF_NAMES = ['Fang', 'Shadow', 'Greywind', 'Ash', 'Rust'];
  const FACTION_LABEL = { human: 'Human', goblin: 'Goblin', sheep: 'Sheep', wolf: 'Wolf' };


  const ACTION_META = {
    HOLD_FORMATION: { icon: '🛡️', label: 'Hold Wall' },
    DEFEND_COVER:   { icon: '🧱', label: 'Take Cover' },
    ATTACK_MELEE:   { icon: '⚔️', label: 'Engage' },
    ATTACK_STRUCTURE: { icon: '🪓', label: 'Siege Wall' },
    ATTACK_RANGED:  { icon: '🏹', label: 'Fire Bow' },
    FLANK_TARGET:   { icon: '🗡️', label: 'Flank Rear' },
    THROW_ROCK:     { icon: '🪨', label: 'Throw Rock' },
    THROW_TORCH:    { icon: '🔥', label: 'Throw Torch' },
    AMBUSH_STEALTH: { icon: '👁️', label: 'Ambush' },
    ESCORT_CAPTIVE: { icon: '🪢', label: 'Escort Captive' },
    ESCORTED:       { icon: '⛓️', label: 'Being Escorted' },
    SHEEP_FLEE:     { icon: '🏃', label: 'Flee' },
    VILLAGER_FLEE:  { icon: '🏃', label: 'Flee' },
    SCAVENGE_LOOT:  { icon: '💰', label: 'Scavenge' },
    SCAVENGE_GEAR:  { icon: '🎒', label: 'Take Gear' },
    PICKUP_FOOD:    { icon: '🥩', label: 'Pick Up Meat' },
    STORE_FOOD:     { icon: '📦', label: 'Store Food at Den' },
    EAT_FOOD:       { icon: '🍖', label: 'Eat Meat' },
    TEND_ALLY:      { icon: '🩹', label: 'Tend Ally' },
    RESCUE_HOSTAGE: { icon: '🔓', label: 'Rescue Hostage' },
    RETREAT_ORDER:  { icon: '🏳️', label: 'Retreat' },
    GOBLIN_REGROUP: { icon: '↩', label: 'Regroup at Lair' },
    WARM_UP:        { icon: '🔥', label: 'Warm Up' },
    PLAN_STRUCTURE: { icon: '📐', label: 'Plan Structure' },
    GATHER_MATERIAL:{ icon: '🪵', label: 'Gather Material' },
    BUILD_STRUCTURE:{ icon: '🔨', label: 'Build' },
    ORDER_LABOR:    { icon: '📣', label: 'Order Labor' },
    TAKE_UP_TRADE:  { icon: '🔨', label: 'Take Up Trade' },
    TOWER_GUARD:    { icon: '🏹', label: 'Tower Guard' },
    CAST_SPELL:     { icon: '✦', label: 'Cast Spell' },
    MAGE_APPROACH:  { icon: '➤', label: 'Close In' },
    MAGE_RETREAT:   { icon: '↩', label: 'Retreat' },
    WANDER:         { icon: '🧭', label: 'Wander' },
    IDLE:           { icon: '⏳', label: 'Idle' },
    DEAD:           { icon: '💀', label: 'Fallen' }
  };

  class Entity {
    constructor({ faction, role, x, z }) {
      this.id = nextEntityId++;
      this.faction = faction;
      this.role = role; // 'soldier' | 'leader' | 'medic' | 'raider' | 'chieftain'
      this.originRole = role;
      this.aiBucket = this.id % 5;

      const isHuman = faction === 'human';
      const isGoblin = faction === 'goblin';
      const isSheep = faction === 'sheep';
      const isWolf = faction === 'wolf';
      const isVillager = isVillagerRole(role);
      const isFemaleSoldier = isFemaleSoldierRole(role);
      const isElfMage = isElfMageRole(role);
      const isFemale = isFemaleVillagerRole(role) || isFemaleSoldier || isElfMage;
      const isBoss = role === 'leader' || role === 'chieftain';
      const isSpawn = role === 'spawn';
      const isEngineer = isEngineerRole(role);
      const isLaborer = role === 'devotee_m';
      const pool = isHuman ? HUMAN_NAMES : (isGoblin ? GOBLIN_NAMES : (isSheep ? SHEEP_NAMES : WOLF_NAMES));
      const base = pool[(this.id - 1) % pool.length];
      this.name = isBoss ? (isHuman ? `Capt. ${base}` : `Chief ${base}`)
        : role === 'medic' ? `Medic ${base}`
        : isElfMage ? `Mage ${base}`
        : isVillager || isFemaleSoldier ? `${isFemale ? 'Woman' : 'Man'} ${base}`
        : isEngineer ? `Engineer ${base}`
        : isLaborer ? `Bonded ${base}`
        : isSpawn ? `Spawn ${base}` : base;
      this.gender = isHuman ? (isFemale ? 'female' : 'male') : null;

      this.pos = { x, y: 0, z };
      this.vel = { x: 0, y: 0, z: 0 };
      this.facing = (isHuman || isSheep) ? 0 : Math.PI;
      this.radius = isBoss ? 0.72 : (isSheep ? 0.5 : (isWolf ? 0.58 : (isVillager ? 0.55 : (isElfMage ? 0.56 : (isFemaleSoldier ? 0.58 : (isHuman ? 0.62 : (isSpawn ? 0.34 : 0.52)))))));

      if (isSheep) {
        this.maxHp = role === 'boar' ? 60 : 30;
        this.speed = 2.9;
        this.maxMorale = 60;
        this.morale = 40;
        this.armor = 0;
        this.attackDamage = 0;
        this.attackRange = 1.2;
        this.visionRange = 14;
        this.greed = 0;
      } else if (isWolf) {
        this.maxHp = 74;
        this.speed = 5.6;
        this.maxMorale = 100;
        this.morale = 82;
        this.armor = 2;
        this.attackDamage = 13;
        this.attackRange = 1.75;
        this.visionRange = 26;
        this.greed = 0;
      } else if (isHuman) {
        if (isElfMage) {
          this.maxHp = 78;
          this.speed = 4.1;
          this.maxMorale = 90;
          this.morale = 78;
          this.armor = 1;
          this.attackDamage = 24;
          this.attackRange = 18;
          this.visionRange = 26;
          this.greed = 0;
        } else if (isLaborer) {
          this.maxHp = 52;
          this.speed = 3.6;
          this.maxMorale = 60;
          this.morale = 32;
          this.armor = 0;
          this.attackDamage = 5;
          this.attackRange = 1.5;
          this.visionRange = 16;
          this.greed = 0;
        } else if (isVillager) {
          this.maxHp = isFemaleVillagerRole(role) ? 48 : 56;
          this.speed = 3.9;
          this.maxMorale = 70;
          this.morale = 48;
          this.armor = 0;
          this.attackDamage = isFemaleVillagerRole(role) ? 4 : 7;
          this.attackRange = 1.6;
          this.visionRange = 18;
          this.greed = 0;
        } else {
          this.maxHp = isBoss ? 155 : (isFemaleSoldier ? 104 : (role === 'medic' ? 100 : 120));
          this.speed = isFemaleSoldier ? 4.35 : 4.45;
          this.maxMorale = 100;
          this.morale = isBoss ? 96 : (isFemaleSoldier ? 82 : 86);
          this.armor = isBoss ? 5 : (role === 'medic' ? 2 : (isFemaleSoldier ? 3 : 4));
          this.attackDamage = isBoss ? 22 : (isFemaleSoldier ? 15 : 17);
          this.attackRange = 2.05;
          this.visionRange = 22;
          this.greed = 0;
        }
      } else if (isSpawn) {
        this.maxHp = 34;
        this.speed = 6.8;
        this.maxMorale = 100;
        this.morale = 72;
        this.armor = 0;
        this.attackDamage = 7;
        this.attackRange = 1.6;
        this.visionRange = 20;
        this.greed = 0.7;
      } else {
        this.maxHp = isEngineer ? 92 : (isBoss ? 105 : 58);
        this.speed = isEngineer ? 5.8 : (isBoss ? 5.9 : 6.5);
        this.maxMorale = 100;
        this.morale = isEngineer ? 68 : (isBoss ? 78 : 54);
        this.armor = isEngineer ? 2 : (isBoss ? 2 : 1);
        this.attackDamage = isEngineer ? 12 : (isBoss ? 16 : 11);
        this.attackRange = 1.8;
        this.visionRange = isEngineer ? 28 : 22;
        this.greed = isEngineer ? 0.35 : (isBoss ? 0.35 : (0.58 + Math.random() * 0.32));
      }

      this.baseStats = Object.freeze({
        maxHp: this.maxHp,
        speed: this.speed,
        attackDamage: this.attackDamage,
        visionRange: this.visionRange
      });
      this.hp = this.maxHp;
      this.maxAgeYears = maxAgeYearsFor(this);
      this.ageYears = initialAgeYearsFor(this);
      this.ageStage = 'adult';
      this.ageStatTimer = 1;
      applyAgeStats(this);
      this.alive = true;
      this.deathTimer = 0;
      this.isStealthed = false;
      this.ambushTargetId = null;
      this.ambushTimer = 0;
      this.ambushCooldown = 0;
      this.growthTimer = roleProfile(role).growTime || 0;
      this.onHighGround = false;
      this.inCover = false;
      this.onFireTimer = 0;
      this.hitFlash = 0;
      this.attackAnim = 0;
      this.attackCooldown = 0.2;
      this.castTimer = 0;
      this.tendCooldown = 0;
      this.buildTimer = 0;
      this.ordersCooldown = 0;
      this.laborCooldown = 0;
      this.buildOrderSiteId = null;
      this.needsUrgentAI = true;
      this.bonded = false;
      this.captive = false;
      this.captiveBy = null;
      this.detained = false;
      this.homeSmartObjId = null;
      this.homeSlotIdx = -1;
      this.escortTargetId = null;
      this.escortObjId = null;
      this.escortTimer = 0;

      this.heldItem = 'none';
      this.inventory = {};
      this.equipment = { weapon: null, shield: null, armor: null };
      this.reservedSmartObjId = null;
      this.reservedSlotIdx = -1;

      this.meleeSlots = [null, null, null];
      this.targetId = null;
      this.claimedSlotOnTargetId = null;
      this.claimedSlotIdx = -1;

      this.fsmState = 'IDLE';
      this.utilityScores = {};
      this.path = [];
      this.navigation = null;
      this.pathRecalcTimer = 0;
      this.wanderTarget = { x: x + (Math.random() - 0.5) * 8, z: z + (Math.random() - 0.5) * 8 };
      this.homePos = { x, z };
    }

    getActionMeta() { return ACTION_META[this.fsmState] || ACTION_META.IDLE; }
    hasFreeMeleeSlot(id) { return this.meleeSlots.some(s => s === id || s === null); }
    claimMeleeSlot(id) {
      for (let i = 0; i < 3; i++) if (this.meleeSlots[i] === id) return i;
      for (let i = 0; i < 3; i++) if (this.meleeSlots[i] === null) { this.meleeSlots[i] = id; return i; }
      return -1;
    }
    releaseMeleeSlot(id) { for (let i = 0; i < 3; i++) if (this.meleeSlots[i] === id) this.meleeSlots[i] = null; }
    getMeleeSlotWorldPos(slotIdx, preferRear = false) {
      const base = this.facing + Math.PI;
      const offsets = preferRear ? [0, 1.35, -1.35] : [Math.PI, 1.25, -1.25];
      const a = base + (offsets[slotIdx] || 0);
      const d = this.radius + 1.15;
      return { x: this.pos.x + Math.cos(a) * d, y: this.pos.y, z: this.pos.z + Math.sin(a) * d };
    }
    countOccupiedSlots() { let c = 0; for (let i = 0; i < 3; i++) if (this.meleeSlots[i] !== null) c++; return c; }
  }

  // ==========================================================================

export function resetIds() {
  nextEntityId = 1;
  nextSmartObjId = 1;
}

export { Vec, EventBus, SmartObject, Entity, FACTION_LABEL };
