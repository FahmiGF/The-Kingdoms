import { Vec, EventBus, SmartObject, Entity, resetIds } from './core.js';
import { UtilityAI } from './ai.js';
import { TerrainMap } from './terrain.js';
import { NAVIGATION, barrierBoxes, findGridPath, segmentBlocked } from './navigation.js';
import { SETTLEMENT_GROWTH } from './config.js';
import { advanceAge, applyAgeStats, refreshLifespan } from './lifespan.js';
import {
  MATERIAL, STRUCTURE, structureDef, buildSiteConfig, structureConfig,
  nextBlueprintProject, materialsMet, TOWER_RANGE_BONUS, CONSTRUCTION,
  palisadeSignedDistance, palisadeNearestPoint,
  BASE_SQUARE_HALF
} from './structures.js';
import { ROLE, isFemaleVillagerRole, isFemaleSoldierRole, isElfMageRole, isDevoteeRole, isEngineerRole, bondFemale, convertToLaborer, roleProfile } from './roles.js';
import {
  ITEM, foodForItem, foodDropFor, gearForItem, gearDropsFor, equipItem, addInventory,
  attackDamageFor, attackRangeFor, armorBonusFor
} from './items.js';

// 5. EMPTY SANDBOX WORLD (Zero Pre-Spawned Entities/Objects)
  // ==========================================================================
  class World {
    constructor() {
      this.bounds = 50;
      this.gridSize = 36;
      this.cellSize = (this.bounds * 2) / this.gridSize;
      this.fireCostGrid = new Float32Array(this.gridSize * this.gridSize);
      this.terrain = new TerrainMap(this.gridSize, this.bounds);

      this.events = new EventBus();
      this.entities = [];
      this.smartObjects = [];
      this.projectiles = [];
      this.vfxEvents = [];

      this.simTime = 0;
      this.simSpeed = 1;
      this.aiSliceTimer = 0;
      this.currentBucket = 0;
      this.lastAiMs = 0;
      this.settlementAnchor = null;
      this.engineerCount = 0;
      this.blueprintPending = false;
      this.settlementCheckTimer = 0;

      this.bindEvents();
      this.clearMap();
    }

    clearMap() {
      this.entities = [];
      this.smartObjects = [];
      this.projectiles = [];
      this.vfxEvents = [];
      this.simTime = 0;
      resetIds();
      this.fireCostGrid.fill(1.0);
      this.terrain.reset();
      this.settlementAnchor = null;
      this.engineerCount = 0;
      this.blueprintPending = false;
      this.settlementCheckTimer = 0;
      this.campaign = null;
      this.settlementFood = 0;
      this.barrierRevision = 0;
      this.fireRevision = 0;
      this.rebuildNavigationBarriers();
    }

    bindEvents() {
      this.events.on('onDamage', ({ victim, attacker, isFire }) => {
        victim.needsUrgentAI = true;
        victim.hitFlash = 0.2;
        victim.morale = Math.max(0, victim.morale - (isFire ? 6 : (victim.faction === 'goblin' ? 5.5 : 2.2)));
        if (attacker && attacker.alive) {
          for (const a of this.entities) if (a.alive && a.faction === victim.faction && Vec.dist2D(a.pos, victim.pos) < 10) a.needsUrgentAI = true;
        }
      });

      this.events.on('onAllyDied', ({ victim }) => {
        const food = foodDropFor(victim);
        if (food) {
          this.addSmartObject({ type: food.item, x: victim.pos.x, z: victim.pos.z, radius: 0.7, tags: food.tags, hp: 30, maxSlots: 2, charges: food.charges });
        } else {
          this.addSmartObject({ type: 'loot', x: victim.pos.x, z: victim.pos.z, radius: 0.9, tags: ['Loot'], hp: 40, maxSlots: 2, charges: 1 });
        }
        this.dropCarriedGear(victim);
        for (const other of this.entities) {
          if (!other.alive || other.faction !== victim.faction) continue;
          if (Vec.dist2D(other.pos, victim.pos) < 13) {
            other.morale = Math.max(0, other.morale - (victim.faction === 'goblin' ? 22 : (victim.role === 'leader' ? 24 : 9)));
            other.needsUrgentAI = true;
          }
        }
      });

      this.events.on('onFireSpread', ({ pos }) => {
        this.rebuildFireCostGrid();
        for (const e of this.entities) if (e.alive && Vec.dist2D(e.pos, pos) < 10) e.needsUrgentAI = true;
      });

      this.events.on('onStructureCompleted', ({ obj }) => {
        for (const e of this.entities) if (e.alive) e.needsUrgentAI = true;
      });
    }

    getTerrainHeight(x, z) {
      return this.terrain.heightAt(x, z);
    }

    resettleOnTerrain() {
      for (const obj of this.smartObjects) obj.pos.y = this.getTerrainHeight(obj.pos.x, obj.pos.z);
      for (const e of this.entities) e.pos.y = this.getTerrainHeight(e.pos.x, e.pos.z);
    }

    addSmartObject(cfg) {
      const obj = new SmartObject({ ...cfg, y: this.getTerrainHeight(cfg.x, cfg.z) });
      this.smartObjects.push(obj);
      if (obj.type === STRUCTURE.PALISADE || obj.type === STRUCTURE.WALL || obj.type === STRUCTURE.GATE) this.rebuildNavigationBarriers();
      if (obj.isOnFire) this.rebuildFireCostGrid();
      for (const e of this.entities) if (e.alive) e.needsUrgentAI = true;
      return obj;
    }

    spawnEntity(faction, role, x, z) {
      const limit = this.bounds - 1;
      const e = new Entity({ faction, role, x: Vec.clamp(x, -limit, limit), z: Vec.clamp(z, -limit, limit) });
      e.pos.y = this.getTerrainHeight(e.pos.x, e.pos.z);
      this.applyLoadout(e, roleProfile(role).loadout);
      this.entities.push(e);
      if (isEngineerRole(role)) this.engineerCount++;
      for (const o of this.entities) if (o.alive) o.needsUrgentAI = true;
      return e;
    }

    applyLoadout(e, loadout) {
      if (!loadout) return;
      if (loadout.shield) equipItem(e, loadout.shield);
      if (loadout.armor) equipItem(e, loadout.armor);
      let weapon = loadout.weapon || null;
      if (!weapon && loadout.weapons && Math.random() < loadout.weaponChance) {
        weapon = loadout.weapons[Math.floor(Math.random() * loadout.weapons.length)];
      }
      if (!weapon) return;
      equipItem(e, weapon);
      const gear = gearForItem(weapon);
      if (gear.ammo) addInventory(e, gear.ammo, gear.ammoCount || 12);
    }

    dropCarriedGear(entity) {
      const drops = gearDropsFor(entity);
      for (let i = 0; i < drops.length; i++) {
        const drop = drops[i];
        const a = (i / Math.max(1, drops.length)) * Math.PI * 2;
        const obj = this.addSmartObject({
          type: drop.item,
          x: entity.pos.x + Math.cos(a) * 0.7,
          z: entity.pos.z + Math.sin(a) * 0.7,
          radius: 0.65,
          tags: ['Gear', gearForItem(drop.item).kind],
          hp: 30,
          maxSlots: 1,
          charges: 1
        });
        obj.item = drop.item;
        obj.count = drop.count;
        delete entity.inventory[drop.item];
      }
      entity.equipment = { weapon: null, shield: null, armor: null };
      if (gearForItem(entity.heldItem)) entity.heldItem = ITEM.NONE;
      if (drops.length > 0) {
        this.vfxEvents.push({ type: 'callout', pos: { ...entity.pos }, text: 'DROPPED GEAR!', color: '#fbbf24' });
      }
      return drops.length;
    }

    findCaptivitySlot(fromPos) {
      let best = null, bestSlot = -1, bestD = Infinity;
      for (const obj of this.smartObjects) {
        if (obj.destroyed) continue;
        if (!obj.hasTag('Den') && !obj.hasTag('Prison')) continue;
        const slot = obj.getFreeSlotIndex(null);
        if (slot === -1) continue;
        const d = Vec.dist2D(fromPos, obj.pos);
        if (d < bestD) { bestD = d; best = obj; bestSlot = slot; }
      }
      return best ? { obj: best, slot: bestSlot } : null;
    }

    releaseCaptiveSlot(entity) {
      const obj = this.getSmartObjectById(entity.homeSmartObjId);
      if (obj) obj.releaseSlot(entity.id);
      entity.homeSmartObjId = null;
      entity.homeSlotIdx = -1;
      entity.captive = false;
      entity.captiveBy = null;
      entity.detained = false;
      entity.needsUrgentAI = true;
    }

    houseCaptive(captive, obj) {
      captive.detained = true;
      captive.captive = true;
      captive.captiveBy = null;
      // New arrivals cool down before they can be drafted onto a work detail.
      captive.laborCooldown = 20;
      captive.homePos = { x: obj.pos.x, z: obj.pos.z };
      captive.wanderTarget = { x: obj.pos.x + (Math.random() - 0.5) * 2, z: obj.pos.z + (Math.random() - 0.5) * 2 };
      captive.fsmState = 'WANDER';
      captive.path = [];
    }

    confineDetainee(e) {
      const obj = this.getSmartObjectById(e.homeSmartObjId);
      if (!obj || obj.destroyed) { this.releaseCaptiveSlot(e); return; }
      const range = obj.hasTag('Prison') ? Math.max(0.9, obj.radius - 0.2) : Math.max(6.5, obj.radius + 5.0);
      const dx = e.pos.x - obj.pos.x, dz = e.pos.z - obj.pos.z;
      const d = Math.hypot(dx, dz);
      if (d > range) {
        e.pos.x = obj.pos.x + (dx / d) * range;
        e.pos.z = obj.pos.z + (dz / d) * range;
        e.path = [];
        e.wanderTarget = {
          x: obj.pos.x + (Math.random() - 0.5) * (obj.hasTag('Prison') ? obj.radius : 6),
          z: obj.pos.z + (Math.random() - 0.5) * (obj.hasTag('Prison') ? obj.radius : 6)
        };
      }
    }

    settlementPopulation() {
      let population = 0;
      let adults = 0;
      for (const entity of this.entities) {
        if (!entity.alive || entity.faction !== 'goblin') continue;
        population++;
        if (entity.role !== ROLE.SPAWN) adults++;
      }
      let hasTownHall = false;
      let capacity = 0;
      for (const obj of this.smartObjects) {
        if (obj.destroyed || obj.buildSite) continue;
        if (obj.type === STRUCTURE.TOWN_HALL) hasTownHall = true;
        capacity += structureDef(obj.type)?.populationCapacity || 0;
      }
      return { population, adults, capacity: hasTownHall ? capacity : 0, hasTownHall };
    }

    findFoodDen(fromPos) {
      let den = null, distance = Infinity;
      for (const obj of this.smartObjects) {
        if (!obj.hasTag('Den') || obj.buildSite || obj.isOnFire) continue;
        const d = Vec.dist2D(fromPos, obj.pos);
        if (d < distance) { den = obj; distance = d; }
      }
      return den;
    }

    updateSettlement(dt) {
      const { population, adults, capacity, hasTownHall } = this.settlementPopulation();
      if (!hasTownHall || adults === 0) return;
      for (const farm of this.smartObjects) {
        const interval = structureDef(farm.type)?.foodInterval;
        if (!interval || farm.destroyed || farm.isOnFire || farm.buildSite) continue;
        farm.foodProgress = (farm.foodProgress || 0) + dt;
        const harvest = Math.floor((farm.foodProgress + 1e-9) / interval);
        if (harvest > 0) {
          farm.foodProgress = Math.max(0, farm.foodProgress - harvest * interval);
          this.settlementFood += harvest;
        }
      }

      let goblins = population;
      const { interval, foodCost } = SETTLEMENT_GROWTH;
      for (const den of this.smartObjects) {
        if (!den.hasTag('Den') || den.isOnFire || den.buildSite) continue;
        den.growthProgress = Math.min(interval, (den.growthProgress || 0) + dt);
        if (den.growthProgress + 1e-9 < interval || goblins >= capacity || this.settlementFood < foodCost) continue;
        this.settlementFood -= foodCost;
        den.growthProgress = 0;
        goblins++;
        const young = this.spawnEntity('goblin', ROLE.SPAWN, den.pos.x, den.pos.z);
        young.morale = 72;
        if (this.campaign) young.growthTimer = 45;
        this.vfxEvents.push({ type: 'callout', pos: { ...den.pos, y: den.pos.y + 1 }, text: 'NEW GOBLIN', color: '#a7f3d0' });
      }
    }

    growUp(e) {
      const adultRole = roleProfile(e.role).growInto;
      if (!adultRole) return;
      e.originRole = adultRole;
      e.role = adultRole;
      e.growthTimer = 0;
      e.maxHp = 58;
      e.hp = e.maxHp;
      e.speed = 6.5;
      e.maxMorale = 100;
      e.morale = Math.max(e.morale, 54);
      e.armor = 1;
      e.attackDamage = 11;
      e.attackRange = 1.8;
      e.visionRange = 22;
      e.greed = 0.58 + Math.random() * 0.32;
      e.radius = 0.52;
      e.baseStats = Object.freeze({
        maxHp: e.maxHp,
        speed: e.speed,
        attackDamage: e.attackDamage,
        visionRange: e.visionRange
      });
      refreshLifespan(e);
      e.name = e.name.replace(/^Spawn /, '');
      e.needsUrgentAI = true;
      this.vfxEvents.push({ type: 'callout', pos: { ...e.pos }, text: 'GREW UP!', color: '#86efac' });
    }

    equippedWeapon(e) {
      return gearForItem(e.equipment?.weapon);
    }

    hasAmmo(e, gear) {
      return Boolean(gear && gear.ammo && (e.inventory[gear.ammo] || 0) > 0);
    }

    weaponCooldown(e) {
      const gear = this.equippedWeapon(e);
      return gear?.cooldown || (e.faction === 'human' ? 1.05 : 0.85);
    }

    palisadeStructure() {
      return this.palisades[0] || null;
    }

    // Goblin-kind (and anything already leashed to them) may use the gates.
    palisadePassableAtGate(entity) {
      return entity.faction === 'goblin' || isDevoteeRole(entity.role) || entity.captive || entity.detained;
    }

    // Non-goblin-kind is locked out of the ring completely.
    blockingPalisade(entity) {
      if (this.palisadePassableAtGate(entity)) return null;
      return this.palisadeStructure();
    }

    rebuildNavigationBarriers() {
      const barriers = this.smartObjects.filter(obj => !obj.destroyed && (obj.type === STRUCTURE.PALISADE || obj.type === STRUCTURE.WALL || obj.type === STRUCTURE.GATE));
      this.palisades = barriers.filter(obj => obj.type === STRUCTURE.PALISADE);
      this.openGateBarriers = barriers.flatMap(obj => barrierBoxes(obj, true));
      this.closedGateBarriers = barriers.flatMap(obj => barrierBoxes(obj, false));
      this.barrierRevision++;
    }

    palisadeStepBlocked(entity, wall, from, to) {
      return Boolean(wall && segmentBlocked(from, to, barrierBoxes(wall, this.palisadePassableAtGate(entity))));
    }

    palisadeSeparates(a, b) {
      return this.palisades.some(wall =>
        (palisadeSignedDistance(wall.pos, a) < 0) !== (palisadeSignedDistance(wall.pos, b) < 0)
      );
    }

    navigationStepBlocked(entity, from, to) {
      const barriers = this.palisadePassableAtGate(entity) ? this.openGateBarriers : this.closedGateBarriers;
      return segmentBlocked(from, to, barriers);
    }

    damageSmartObject(obj, amount, attacker = null, at = null) {
      if (!obj || obj.destroyed) return;
      obj.hp -= amount;
      const hit = at || obj.pos;
      this.vfxEvents.push({
        type: 'damage_text',
        pos: { x: hit.x, y: (hit.y ?? obj.pos.y) + 2.0, z: hit.z },
        text: `-${Math.round(amount)}`, color: '#fca5a5'
      });
      for (const e of this.entities) if (e.alive && Vec.dist2D(e.pos, hit) < 12) e.needsUrgentAI = true;
      if (obj.hp <= 0) {
        this.vfxEvents.push({
          type: 'callout', pos: { ...obj.pos },
          text: obj.type === STRUCTURE.PALISADE ? 'PALISADE BREACHED!' : 'STRUCTURE DESTROYED',
          color: '#f87171'
        });
        this.removeSmartObject(obj);
      }
    }

    createBuildSite(planner, type, pos, rotation = null) {
      const cfg = buildSiteConfig(type, pos.x, pos.z, rotation);
      if (!cfg) return null;
      const def = structureDef(type);
      const site = this.addSmartObject(cfg);
      site.buildSite = true;
      site.structureType = type;
      site.materialsRequired = { ...def.materials };
      site.materialsDelivered = {};
      site.workRequired = def.work;
      site.workDone = 0;
      site.plannedBy = planner.id;
      site.laborers = [planner.id];
      if (!this.settlementAnchor && type === STRUCTURE.DEN) {
        this.settlementAnchor = { x: cfg.x, z: cfg.z };
      }
      this.vfxEvents.push({ type: 'callout', pos: { ...site.pos }, text: `PLAN: ${def.label.toUpperCase()}`, color: '#fbbf24' });
      return site;
    }

    findMaterialSource(entity) {
      let best = null, bestDist = Infinity;
      for (const obj of this.smartObjects) {
        if (obj.destroyed || !obj.hasTag('Material') || obj.charges <= 0) continue;
        if (obj.reservedBy.includes(entity.id) === false && obj.getFreeSlotIndex(entity.id) === -1) continue;
        const d = Vec.dist2D(entity.pos, obj.pos);
        if (d > entity.visionRange + 6 || d >= bestDist) continue;
        best = obj; bestDist = d;
      }
      return best;
    }

    harvestMaterial(entity, obj) {
      if (entity.buildTimer > 0 || obj.destroyed || obj.charges <= 0) return;
      entity.buildTimer = CONSTRUCTION.gatherSeconds;
      addInventory(entity, MATERIAL.WOOD, 1);
      obj.charges--;
      this.vfxEvents.push({ type: 'callout', pos: { ...entity.pos }, text: '+WOOD', color: '#d6b079' });
      if (obj.charges <= 0) this.removeSmartObject(obj);
    }

    depositMaterials(entity, site) {
      const carried = entity.inventory[MATERIAL.WOOD] || 0;
      if (carried <= 0 || !site?.buildSite) return;
      const need = (site.materialsRequired[MATERIAL.WOOD] || 0) - (site.materialsDelivered[MATERIAL.WOOD] || 0);
      const give = Math.min(carried, Math.max(0, need));
      if (give <= 0) { entity.fsmState = 'BUILD_STRUCTURE'; return; }
      entity.inventory[MATERIAL.WOOD] -= give;
      if (entity.inventory[MATERIAL.WOOD] <= 0) delete entity.inventory[MATERIAL.WOOD];
      site.materialsDelivered[MATERIAL.WOOD] = (site.materialsDelivered[MATERIAL.WOOD] || 0) + give;
      this.vfxEvents.push({ type: 'callout', pos: { ...site.pos }, text: `+${give} WOOD`, color: '#d6b079' });
      entity.fsmState = materialsMet(site) ? 'BUILD_STRUCTURE' : 'GATHER_MATERIAL';
    }

    orderLabor(engineer, worker, site) {
      if (!site?.buildSite || !worker?.alive) return false;
      // A worker with nowhere to stand would walk to slot 0 and contribute no
      // work, so refuse the order instead of creating a ghost laborer.
      if (site.getFreeSlotIndex(worker.id) === -1) return false;
      this.reserveSmartObjectFor(worker, site);
      worker.targetId = site.id;
      worker.buildOrderSiteId = site.id;
      worker.fsmState = materialsMet(site) ? 'BUILD_STRUCTURE' : 'GATHER_MATERIAL';
      worker.needsUrgentAI = false;
      if (!site.laborers.includes(worker.id)) site.laborers.push(worker.id);
      if (worker.faction === 'human') {
        const lair = this.getSmartObjectById(worker.homeSmartObjId);
        const housed = worker.captive && lair && !lair.destroyed && !lair.hasTag('BuildSite');
        if (housed) {
          // Forced labor from a cell: keep the lair (and its slot) as home, just
          // drop the leash while the prisoner is on the work detail.
          worker.detained = false;
          worker.captiveBy = engineer.id;
          if (worker.homeSlotIdx === -1) worker.homeSlotIdx = lair.reserveSlot(worker.id);
        } else if (!worker.captive) {
          worker.captive = true;
          worker.captiveBy = engineer.id;
          worker.detained = false;
          worker.homeSmartObjId = site.id;
          worker.homeSlotIdx = worker.reservedSlotIdx;
        }
      }
      this.vfxEvents.push({ type: 'callout', pos: { ...worker.pos }, text: 'WORK!', color: '#fbbf24' });
      return true;
    }

    // Send a prisoner back to its den/prison, optionally with a goblin escort.
    sendCaptiveHome(captive, lair, escort = null) {
      if (!captive?.alive || !lair || lair.destroyed) return false;
      captive.captive = true;
      captive.detained = false;
      captive.buildOrderSiteId = null;
      captive.homeSmartObjId = lair.id;
      captive.laborCooldown = Math.max(captive.laborCooldown || 0, 20);
      if (captive.homeSlotIdx === -1) captive.homeSlotIdx = lair.reserveSlot(captive.id);
      if (escort && escort.alive && escort.faction === 'goblin' && escort.id !== captive.id) {
        captive.captiveBy = escort.id;
        captive.targetId = null;
        captive.fsmState = 'ESCORTED';
        captive.needsUrgentAI = false;
        escort.escortTargetId = captive.id;
        escort.escortObjId = lair.id;
        escort.escortTimer = 0;
        escort.targetId = captive.id;
        escort.fsmState = 'ESCORT_CAPTIVE';
        escort.needsUrgentAI = false;
        this.vfxEvents.push({ type: 'callout', pos: { ...captive.pos }, text: 'BACK TO THE CELL', color: '#fbbf24' });
      } else {
        // No goblin available: the prisoner walks the last stretch alone.
        captive.captiveBy = null;
        captive.fsmState = 'WANDER';
        captive.detained = true;
        captive.needsUrgentAI = true;
      }
      return true;
    }

    pickEscort(site) {
      const planner = this.getEntityById(site?.plannedBy);
      if (planner?.alive && planner.faction === 'goblin' && planner.fsmState !== 'ESCORT_CAPTIVE') return planner;
      let best = null, bestDist = Infinity;
      for (const e of this.entities) {
        if (!e.alive || e.faction !== 'goblin' || e.fsmState === 'ESCORT_CAPTIVE') continue;
        const d = Vec.dist2D(e.pos, site?.pos || e.pos);
        if (d < bestDist) { bestDist = d; best = e; }
      }
      return best;
    }

    liveLaborers(site) {
      if (!site?.laborers) return [];
      site.laborers = site.laborers.filter((id) => {
        const worker = this.getEntityById(id);
        return Boolean(worker && worker.alive && (worker.targetId === site.id || worker.reservedSmartObjId === site.id));
      });
      return site.laborers;
    }

    refreshSettlementStatus() {
      this.engineerCount = 0;
      for (const e of this.entities) if (e.alive && isEngineerRole(e.role)) this.engineerCount++;
      const hasOpenSite = this.smartObjects.some(o => o.buildSite && !o.destroyed);
      this.blueprintPending = hasOpenSite
        || (this.settlementAnchor != null && Boolean(nextBlueprintProject(this, this.settlementAnchor)));
    }

    promoteToEngineer(entity) {
      if (entity.faction !== 'goblin' || !entity.alive || isEngineerRole(entity.role)
        || !roleProfile(entity.role).canTrainAsEngineer) return false;
      entity.originRole = entity.role;
      entity.role = ROLE.GOBLIN_ENGINEER;
      entity.name = `Engineer ${entity.name.replace(/^Chief /, '')}`;
      this.applyLoadout(entity, roleProfile(ROLE.GOBLIN_ENGINEER).loadout);
      entity.fsmState = 'IDLE';
      entity.needsUrgentAI = true;
      this.engineerCount++;
      this.vfxEvents.push({ type: 'callout', pos: { ...entity.pos }, text: 'NEW ENGINEER!', color: '#fbbf24' });
      this.events.emit('onEngineerPromoted', { entity });
      return true;
    }

    updateConstruction(dt) {
      for (const site of this.smartObjects) {
        if (!site.buildSite || site.destroyed || !materialsMet(site)) continue;
        let workers = 0;
        for (const id of site.reservedBy) {
          if (id == null) continue;
          const worker = this.getEntityById(id);
          if (!worker || !worker.alive || worker.fsmState !== 'BUILD_STRUCTURE') continue;
          if (Vec.dist2D(worker.pos, site.pos) > site.radius + 3.5) continue;
          workers += isEngineerRole(worker.role) ? 1.35 : (isDevoteeRole(worker.role) ? 0.75 : 1);
        }
        if (workers <= 0) continue;
        site.workDone += this.campaign ? dt : dt * workers * CONSTRUCTION.workMultiplier;
        if (site.workDone >= site.workRequired) this.completeStructure(site);
      }
    }

    completeStructure(site) {
      const cfg = structureConfig(site.structureType, site.pos.x, site.pos.z, site.rotation);
      const obj = this.addSmartObject(cfg);
      obj.rotation = site.rotation;
      const label = structureDef(site.structureType)?.label || site.structureType;
      this.vfxEvents.push({ type: 'callout', pos: { ...obj.pos }, text: `BUILT: ${label.toUpperCase()}`, color: '#a7f3d0' });
      const crew = new Set([...(site.reservedBy || []), ...(site.laborers || [])]);
      const returning = [];
      for (const id of crew) {
        const worker = this.getEntityById(id);
        if (!worker || !worker.alive) continue;
        // The crew list is historical: only reset workers still assigned here.
        const assignedHere = worker.buildOrderSiteId === site.id
          || worker.targetId === site.id
          || worker.reservedSmartObjId === site.id;
        if (!assignedHere) continue;
        if (worker.homeSmartObjId === site.id) this.releaseCaptiveSlot(worker);
        else if (worker.captive) {
          const lair = this.getSmartObjectById(worker.homeSmartObjId);
          if (lair && !lair.destroyed && !lair.hasTag('BuildSite')) returning.push({ worker, lair });
        }
        worker.targetId = null;
        worker.buildOrderSiteId = null;
        worker.fsmState = 'WANDER';
        worker.needsUrgentAI = true;
      }
      // Forced laborers clocked out: march them back to their cells.
      for (const { worker, lair } of returning) {
        this.sendCaptiveHome(worker, lair, this.pickEscort(site));
      }
      this.events.emit('onStructureCompleted', { obj, plannerId: site.plannedBy });
      this.removeSmartObject(site);
    }

    removeEntity(entity) {
      this.releaseEntitySmartObject(entity);
      this.releaseEntityMeleeSlot(entity);
      if (entity.homeSmartObjId !== null) this.releaseCaptiveSlot(entity);
      entity.alive = false;
      this.entities = this.entities.filter(e => e.id !== entity.id);
    }

    removeSmartObject(obj) {
      for (const e of this.entities) {
        if (e.alive && e.homeSmartObjId === obj.id) this.releaseCaptiveSlot(e);
        if (e.escortObjId === obj.id) { e.escortObjId = null; e.escortTargetId = null; }
        if (e.reservedSmartObjId === obj.id) { e.reservedSmartObjId = null; e.reservedSlotIdx = -1; }
        if (e.buildOrderSiteId === obj.id) e.buildOrderSiteId = null;
        if (e.targetId === obj.id && ['PLAN_STRUCTURE', 'GATHER_MATERIAL', 'BUILD_STRUCTURE', 'ORDER_LABOR', 'TOWER_GUARD', 'ATTACK_STRUCTURE'].includes(e.fsmState)) {
          e.targetId = null;
          e.fsmState = 'WANDER';
          if (e.captive) {
            // The work detail was lost: send the prisoner back to its cell.
            const lair = this.getSmartObjectById(e.homeSmartObjId);
            if (lair && !lair.destroyed && !lair.hasTag('BuildSite')) this.sendCaptiveHome(e, lair, this.pickEscort(obj));
          }
        }
        if (e.alive) e.needsUrgentAI = true;
      }
      obj.destroyed = true;
      obj.tags.clear();
      this.smartObjects = this.smartObjects.filter(o => o.id !== obj.id);
      if (obj.type === STRUCTURE.PALISADE || obj.type === STRUCTURE.WALL || obj.type === STRUCTURE.GATE) this.rebuildNavigationBarriers();
      if (obj.isOnFire) this.rebuildFireCostGrid();
      for (const e of this.entities) if (e.alive) e.needsUrgentAI = true;
    }

    getEntityById(id) { return id == null ? null : (this.entities.find(e => e.id === id) || null); }
    getSmartObjectById(id) { return id == null ? null : (this.smartObjects.find(o => o.id === id) || null); }

    reserveSmartObjectFor(entity, obj) {
      if (entity.reservedSmartObjId === obj.id) return;
      this.releaseEntitySmartObject(entity);
      const slot = obj.reserveSlot(entity.id);
      if (slot !== -1) { entity.reservedSmartObjId = obj.id; entity.reservedSlotIdx = slot; }
    }

    releaseEntitySmartObject(entity) {
      const prev = this.getSmartObjectById(entity.reservedSmartObjId);
      if (prev) prev.releaseSlot(entity.id);
      entity.reservedSmartObjId = null; entity.reservedSlotIdx = -1;
    }

    releaseEntityMeleeSlot(entity) {
      const t = this.getEntityById(entity.claimedSlotOnTargetId);
      if (t) t.releaseMeleeSlot(entity.id);
      entity.claimedSlotOnTargetId = null; entity.claimedSlotIdx = -1;
    }

    worldToGrid(x, z) {
      return {
        gx: Vec.clamp(Math.floor((x + this.bounds) / this.cellSize), 0, this.gridSize - 1),
        gz: Vec.clamp(Math.floor((z + this.bounds) / this.cellSize), 0, this.gridSize - 1)
      };
    }
    gridToWorld(gx, gz) {
      return { x: -this.bounds + (gx + 0.5) * this.cellSize, z: -this.bounds + (gz + 0.5) * this.cellSize };
    }

    rebuildFireCostGrid() {
      this.fireRevision++;
      this.fireCostGrid.fill(1.0);
      for (const obj of this.smartObjects) {
        if (obj.destroyed || !obj.isOnFire) continue;
        const { gx, gz } = this.worldToGrid(obj.pos.x, obj.pos.z);
        for (let dz = -1; dz <= 1; dz++) {
          for (let dx = -1; dx <= 1; dx++) {
            const nx = gx + dx, nz = gz + dz;
            if (nx >= 0 && nz >= 0 && nx < this.gridSize && nz < this.gridSize) {
              const idx = nz * this.gridSize + nx;
              this.fireCostGrid[idx] = Math.max(this.fireCostGrid[idx], dx === 0 && dz === 0 ? 22 : 9);
            }
          }
        }
      }
    }

    computePath(start, goal, gateCapable = true) {
      if (!gateCapable && this.palisadeSeparates(start, goal)) return null;
      return findGridPath(this, start, goal, gateCapable ? this.openGateBarriers : this.closedGateBarriers);
    }

    dropFireball(x, z) {
      this.projectiles.push({
        type: 'fireball', attackerId: null,
        pos: { x: x - 5, y: 20, z: z - 4 }, start: { x: x - 5, y: 20, z: z - 4 },
        targetPos: { x, y: this.getTerrainHeight(x, z), z }, t: 0, duration: 0.65, arcHeight: 2
      });
    }

    castArcaneSpell(caster, targetPos) {
      const ground = this.getTerrainHeight(targetPos.x, targetPos.z);
      const start = { x: targetPos.x - 1.5, y: ground + 13, z: targetPos.z - 1 };
      this.projectiles.push({
        type: 'arcane', attackerId: caster.id, faction: caster.faction,
        pos: { ...start }, start,
        targetPos: { x: targetPos.x, y: ground + 0.6, z: targetPos.z },
        t: 0, duration: 0.5, arcHeight: 1.2
      });
    }

    spawnProjectile(type, attacker, targetPos, damage = null) {
      const dist = Vec.dist2D(attacker.pos, targetPos);
      this.projectiles.push({
        type, attackerId: attacker.id, faction: attacker.faction, damage,
        pos: { x: attacker.pos.x, y: attacker.pos.y + 1.2, z: attacker.pos.z },
        start: { x: attacker.pos.x, y: attacker.pos.y + 1.2, z: attacker.pos.z },
        targetPos: { x: targetPos.x, y: this.getTerrainHeight(targetPos.x, targetPos.z) + 0.6, z: targetPos.z },
        t: 0, duration: Vec.clamp(dist / 16, 0.35, 1.05), arcHeight: Math.min(5.5, dist * 0.28 + 1.2)
      });
    }

    applyLifespanSettings() {
      for (const e of this.entities) {
        if (!e.alive) continue;
        refreshLifespan(e);
        e.needsUrgentAI = true;
      }
    }

    killEntity(victim, attacker = null, cause = 'combat') {
      if (!victim.alive) return;
      victim.alive = false;
      victim.fsmState = 'DEAD';
      this.releaseEntitySmartObject(victim);
      this.releaseEntityMeleeSlot(victim);
      if (victim.homeSmartObjId !== null) this.releaseCaptiveSlot(victim);
      for (const c of this.entities) {
        if (c.alive && c.captive && !c.detained && c.captiveBy === victim.id) this.releaseCaptiveSlot(c);
      }
      for (const e of this.entities) {
        if (e.claimedSlotOnTargetId === victim.id) { e.claimedSlotOnTargetId = null; e.claimedSlotIdx = -1; e.needsUrgentAI = true; }
      }
      if (cause === 'age') {
        this.vfxEvents.push({ type: 'callout', pos: { ...victim.pos }, text: 'DIED OF AGE', color: '#cbd5e1' });
      }
      this.events.emit('onAllyDied', { victim, attacker, cause });
    }

    applyDamage(victim, amount, attacker = null, isFire = false, isRanged = false, projectileType = null) {
      if (!victim.alive) return;
      if ((isDevoteeRole(victim.role) || (isFemaleSoldierRole(victim.role) && victim.captive)) && attacker && attacker.faction === 'goblin' && !isFire) {
        victim.hp = Math.max(1, victim.hp);
        this.vfxEvents.push({ type: 'callout', pos: { ...victim.pos }, text: 'CAPTIVE!', color: '#f0abfc' });
        return;
      }
      let dmg = amount;
      if (!isFire) dmg = Math.max(2, dmg - victim.armor - armorBonusFor(victim));
      if (!isRanged && !isFire && victim.onHighGround) dmg *= 0.75;
      if (isRanged && victim.inCover && projectileType !== 'arcane') dmg *= 0.40;
      dmg = Math.round(dmg);
      victim.hp = Math.max(0, victim.hp - dmg);
      this.vfxEvents.push({
        type: 'damage_text',
        pos: { x: victim.pos.x, y: victim.pos.y + 2.1, z: victim.pos.z },
        text: `-${dmg}`, color: isFire ? '#fb923c' : (victim.faction === 'human' ? '#f87171' : '#fde047')
      });
      this.events.emit('onDamage', { victim, attacker, amount: dmg, isFire });
      if (victim.hp <= 0) {
        const draftable = attacker && attacker.faction === 'goblin' && !isDevoteeRole(victim.role) && victim.faction === 'human'
          && (victim.role === 'villager_m' || victim.role === 'soldier' || victim.role === 'leader' || victim.role === 'medic');
        if (victim.alive && draftable && Math.random() < 0.72) {
          victim.hp = Math.max(1, Math.ceil(victim.maxHp * 0.2));
          victim.morale = 0;
          victim.fsmState = 'IDLE';
          victim.needsUrgentAI = true;
          convertToLaborer(victim);
          this.dropCarriedGear(victim);
          this.releaseEntityMeleeSlot(victim);
          if (attacker.claimedSlotOnTargetId === victim.id) {
            attacker.claimedSlotOnTargetId = null; attacker.claimedSlotIdx = -1;
          }
          let lair = null;
          for (const site of this.smartObjects) {
            if (!site.buildSite || site.destroyed) continue;
            if (Vec.dist2D(site.pos, victim.pos) < 20 && site.getFreeSlotIndex(victim.id) !== -1) { lair = site; break; }
          }
          if (!lair) lair = this.findCaptivitySlot(attacker.pos)?.obj || null;
          if (lair) {
            victim.captive = true;
            victim.captiveBy = attacker.id;
            victim.detained = false;
            victim.homeSmartObjId = lair.id;
            victim.homeSlotIdx = lair.reserveSlot(victim.id);
            attacker.escortTargetId = victim.id;
            attacker.escortObjId = lair.id;
            attacker.escortTimer = 0;
            attacker.targetId = victim.id;
            attacker.fsmState = 'ESCORT_CAPTIVE';
          } else {
            victim.fsmState = 'WANDER';
          }
          this.vfxEvents.push({ type: 'callout', pos: { ...victim.pos }, text: 'DRAFTED!', color: '#f0abfc' });
          return;
        }
        const bondChance = isFemaleSoldierRole(victim.role) || isElfMageRole(victim.role) ? 0.82 : 0;
        if (victim.alive && bondChance > 0 && attacker && attacker.faction === 'goblin' && Math.random() < bondChance) {
          victim.hp = Math.max(1, Math.ceil(victim.maxHp * 0.18));
          victim.morale = 0;
          victim.fsmState = 'IDLE';
          victim.needsUrgentAI = true;
          bondFemale(victim);
          this.dropCarriedGear(victim);
          this.releaseEntityMeleeSlot(victim);
          if (attacker.claimedSlotOnTargetId === victim.id) {
            attacker.claimedSlotOnTargetId = null; attacker.claimedSlotIdx = -1;
          }
          const lair = this.findCaptivitySlot(attacker.pos);
          if (lair) {
            victim.captive = true;
            victim.captiveBy = attacker.id;
            victim.detained = false;
            victim.homeSmartObjId = lair.obj.id;
            victim.homeSlotIdx = lair.obj.reserveSlot(victim.id);
            attacker.escortTargetId = victim.id;
            attacker.escortObjId = lair.obj.id;
            attacker.escortTimer = 0;
            attacker.targetId = victim.id;
            attacker.fsmState = 'ESCORT_CAPTIVE';
          } else {
            victim.fsmState = 'WANDER';
          }
          this.vfxEvents.push({ type: 'callout', pos: { ...victim.pos }, text: 'TAKEN!', color: '#f0abfc' });
          return;
        }
        this.killEntity(victim, attacker, 'combat');
      }
    }

    step(dtRaw) {
      if (this.simSpeed === 0) return;
      const dt = Math.min(dtRaw, 0.05) * this.simSpeed;
      this.simTime += dt;
      this.settlementCheckTimer += dt;
      if (this.settlementCheckTimer >= 0.5) {
        this.settlementCheckTimer = 0;
        this.refreshSettlementStatus();
      }

      const t0 = performance.now();
      this.aiSliceTimer += dt;
      const runBucket = this.aiSliceTimer >= 0.04;
      if (runBucket) { this.aiSliceTimer = 0; this.currentBucket = (this.currentBucket + 1) % 5; }
      for (const e of this.entities) {
        if (!e.alive) continue;
        if (e.needsUrgentAI || (runBucket && e.aiBucket === this.currentBucket)) {
          const urgent = e.needsUrgentAI;
          e.needsUrgentAI = false;
          UtilityAI.evaluate(e, this, urgent);
        }
      }
      this.lastAiMs = performance.now() - t0;

      this.updateSmartObjects(dt);
      this.updateEntities(dt);
      this.updateConstruction(dt);
      this.updateSettlement(dt);
      this.updateProjectiles(dt);
    }

    updateSmartObjects(dt) {
      let fireChanged = false;
      for (const obj of this.smartObjects) {
        if (obj.destroyed || !obj.isOnFire) continue;
        obj.fireTimer += dt;
        obj.fireSpreadCooldown -= dt;
        if (obj.type !== 'campfire') obj.hp -= dt * 6.5;
        if (obj.fireSpreadCooldown <= 0 && obj.type !== 'campfire') {
          obj.fireSpreadCooldown = 1.2;
          for (const o of this.smartObjects) {
            if (o.id !== obj.id && !o.destroyed && !o.isOnFire && o.hasTag('Flammable') && Vec.dist2D(obj.pos, o.pos) < 5.8) {
              if (o.ignite(this)) fireChanged = true;
            }
          }
        }
        if (obj.type !== 'campfire') {
          for (const e of this.entities) if (e.alive && Vec.dist2D(e.pos, obj.pos) < obj.radius + 1.1) e.onFireTimer = Math.max(e.onFireTimer, 2.5);
        }
        if (obj.hp <= 0 && obj.type !== 'campfire') {
          this.removeSmartObject(obj);
        }
      }
      if (fireChanged) this.rebuildFireCostGrid();
    }

    triggerExplosion(pos, radius, maxDmg) {
      this.vfxEvents.push({ type: 'explosion', pos: { ...pos }, radius });
      for (const e of this.entities) {
        if (!e.alive) continue;
        const d = Vec.dist2D(e.pos, pos);
        if (d < radius) {
          this.applyDamage(e, maxDmg * (1 - (d / radius) * 0.55), null, true, false);
          e.onFireTimer = 3.0; e.morale = Math.max(0, e.morale - 22); e.needsUrgentAI = true;
        }
      }
      for (const obj of [...this.smartObjects]) {
        if (obj.destroyed) continue;
        if (Vec.dist2D(obj.pos, pos) < radius + 1.2) {
          if (obj.hasTag('Flammable')) obj.ignite(this);
          if (structureDef(obj.type) || obj.buildSite) {
            obj.hp -= 55;
            if (obj.hp <= 0) this.removeSmartObject(obj);
          }
        }
      }
      this.rebuildFireCostGrid();
    }

    updateEntities(dt) {
      for (const e of this.entities) {
        if (!e.alive) { e.deathTimer += dt; continue; }
        if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
        if (e.attackAnim > 0) e.attackAnim = Math.max(0, e.attackAnim - dt);
        if (e.attackCooldown > 0) e.attackCooldown -= dt;
        if (e.tendCooldown > 0) e.tendCooldown -= dt;
        if (e.buildTimer > 0) e.buildTimer = Math.max(0, e.buildTimer - dt);
        if (e.ordersCooldown > 0) e.ordersCooldown = Math.max(0, e.ordersCooldown - dt);
        if (e.laborCooldown > 0) e.laborCooldown = Math.max(0, e.laborCooldown - dt);
        if (e.ambushTimer > 0) e.ambushTimer = Math.max(0, e.ambushTimer - dt);
        if (e.ambushCooldown > 0) e.ambushCooldown = Math.max(0, e.ambushCooldown - dt);
        if (e.growthTimer > 0) {
          e.growthTimer = Math.max(0, e.growthTimer - dt);
          if (e.growthTimer <= 0) this.growUp(e);
        }
        if (e.pathRecalcTimer > 0) e.pathRecalcTimer -= dt;
        if (advanceAge(e, dt)) { this.killEntity(e, null, 'age'); continue; }
        if (e.onFireTimer > 0) {
          e.onFireTimer -= dt;
          if (Math.random() < dt * 1.4) this.applyDamage(e, 7, null, true, false);
        }
        e.pos.y = this.getTerrainHeight(e.pos.x, e.pos.z);
        e.onHighGround = e.pos.y > 1.3;

        let inCover = false;
        for (const obj of this.smartObjects) {
          if (obj.destroyed) continue;
          const d = Vec.dist2D(e.pos, obj.pos);
          if (obj.hasTag('Warmth') && d < 8.5) {
            if (e.faction === 'human') e.morale = Math.min(e.maxMorale, e.morale + dt * 4.5);
            else if (e.heldItem !== 'torch') e.morale = Math.max(0, e.morale - dt * 5.0);
          }
          if (obj.hasTag('Cover') && d < obj.radius + 1.5) inCover = true;
          if (obj.hasTag('Totem') && e.faction === 'goblin' && d < 14) e.morale = Math.min(e.maxMorale, e.morale + dt * 4.2);
          if (obj.hasTag('Den') && !obj.buildSite && e.faction === 'goblin' && d < obj.radius + 8) {
            e.morale = Math.min(e.maxMorale, e.morale + dt * 2.2);
          }
        }
        e.inCover = inCover;
        if (e.fsmState === 'WANDER' || e.fsmState === 'WARM_UP' || e.fsmState === 'GOBLIN_REGROUP') {
          e.morale = Math.min(e.maxMorale, e.morale + dt * 2.5);
        }

        if (e.fsmState === 'CAST_SPELL') { e.vel.x = 0; e.vel.z = 0; }
        this.executeFSM(e, dt);
        if (e.detained) this.confineDetainee(e);
      }

      const limit = this.bounds - 1;
      for (let i = 0; i < this.entities.length; i++) {
        const a = this.entities[i]; if (!a.alive) continue;
        for (let j = i + 1; j < this.entities.length; j++) {
          const b = this.entities[j]; if (!b.alive) continue;
          const dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z;
          const d = Math.hypot(dx, dz), minD = a.radius + b.radius + 0.12;
          if (d > 0.001 && d < minD) {
            const p = (minD - d) * 0.5;
            const left = { x: Vec.clamp(a.pos.x - dx / d * p, -limit, limit), z: Vec.clamp(a.pos.z - dz / d * p, -limit, limit) };
            const right = { x: Vec.clamp(b.pos.x + dx / d * p, -limit, limit), z: Vec.clamp(b.pos.z + dz / d * p, -limit, limit) };
            if (!this.navigationStepBlocked(a, a.pos, left)) Object.assign(a.pos, left);
            if (!this.navigationStepBlocked(b, b.pos, right)) Object.assign(b.pos, right);
          }
        }
      }
    }

    getSpeedMod(e) {
      let m = 1;
      if (isFemaleVillagerRole(e.role) || isDevoteeRole(e.role)) {
        if (e.detained) m *= 0.62;
        else if (e.captive) m *= 0.9;
      }
      return m;
    }

    moveToward(e, dest, dt, mult = 1.0) {
      const limit = this.bounds - 1;
      const goal = { x: Vec.clamp(dest.x, -limit, limit), z: Vec.clamp(dest.z, -limit, limit) };
      const gateCapable = this.palisadePassableAtGate(e);
      if (Vec.dist2D(e.pos, goal) < 0.4 && !this.navigationStepBlocked(e, e.pos, goal)) {
        e.vel.x = 0;
        e.vel.z = 0;
        e.path = [];
        e.navigation = { state: NAVIGATION.ARRIVED };
        return true;
      }

      const previous = e.navigation;
      const targetShift = previous?.goal ? Vec.dist2D(goal, previous.goal) : Infinity;
      const changed = !previous || previous.barriers !== this.barrierRevision || previous.terrain !== this.terrain.revision
        || previous.fire !== this.fireRevision || previous.gateCapable !== gateCapable;
      const travel = previous?.origin ? Vec.dist2D(e.pos, previous.origin) : Infinity;
      if (changed || targetShift > this.cellSize
        || (previous.state !== NAVIGATION.BLOCKED && !e.path.length)
        || (e.pathRecalcTimer <= 0 && (targetShift > 0.15 || previous.state === NAVIGATION.BLOCKED))
        || (previous.state === NAVIGATION.BLOCKED && travel > this.cellSize)) {
        const path = this.computePath(e.pos, goal, gateCapable);
        e.path = path || [];
        e.navigation = {
          state: path ? NAVIGATION.FOLLOWING : NAVIGATION.BLOCKED,
          goal,
          origin: { x: e.pos.x, z: e.pos.z },
          barriers: this.barrierRevision,
          terrain: this.terrain.revision,
          fire: this.fireRevision,
          gateCapable
        };
        e.pathRecalcTimer = path ? 0.35 : 1;
      }

      if (e.navigation.state === NAVIGATION.BLOCKED) {
        e.vel.x = 0;
        e.vel.z = 0;
        return false;
      }

      // Only round a corner if the shortcut also clears the wall.
      while (e.path.length > 1 && Vec.dist2D(e.pos, e.path[0]) < 0.2
        && !this.navigationStepBlocked(e, e.pos, e.path[1])) e.path.shift();
      const waypoint = e.path[0];
      const dx = waypoint.x - e.pos.x, dz = waypoint.z - e.pos.z;
      const distance = Math.hypot(dx, dz);
      const speed = e.speed * mult * this.getSpeedMod(e);
      const stepSize = distance < 1e-7 ? 0 : Math.min(1, speed * dt / distance);
      const step = { x: e.pos.x + dx * stepSize, z: e.pos.z + dz * stepSize };
      if (stepSize > 0 && this.navigationStepBlocked(e, e.pos, step)) {
        e.vel.x = 0;
        e.vel.z = 0;
        e.path = [];
        e.navigation.state = NAVIGATION.BLOCKED;
        e.navigation.origin = { x: e.pos.x, z: e.pos.z };
        e.pathRecalcTimer = 0.2;
        return false;
      }
      Object.assign(e.pos, step);
      e.vel.x = dt > 0 ? dx * stepSize / dt : 0;
      e.vel.z = dt > 0 ? dz * stepSize / dt : 0;
      if (stepSize > 0) e.facing += Vec.angleDiff(e.facing, Math.atan2(dz, dx)) * Math.min(1, dt * 10);
      if (stepSize === 1) e.path.shift();
      return false;
    }

    executeFSM(e, dt) {
      const s = e.fsmState;
      if (s === 'ATTACK_MELEE' || s === 'FLANK_TARGET') {
        const target = this.getEntityById(e.targetId);
        if (!target || !target.alive) { e.needsUrgentAI = true; return; }
        if (this.palisadeSeparates(e.pos, target.pos)) {
          if (this.palisadePassableAtGate(e)) this.moveToward(e, target.pos, dt);
          else e.needsUrgentAI = true;
          return;
        }
        const isFlank = s === 'FLANK_TARGET';
        const dest = (e.claimedSlotOnTargetId === target.id && e.claimedSlotIdx !== -1)
          ? target.getMeleeSlotWorldPos(e.claimedSlotIdx, isFlank) : target.pos;
        const d = Vec.dist2D(e.pos, target.pos);
        const reach = attackRangeFor(e);
        if (d > reach + target.radius * 0.4) {
          this.moveToward(e, dest, dt, isFlank ? 1.08 : 1.0);
        } else {
          e.facing = Math.atan2(target.pos.z - e.pos.z, target.pos.x - e.pos.x);
          if (e.attackCooldown <= 0) {
            e.attackCooldown = this.weaponCooldown(e);
            e.attackAnim = 0.28;
            let dmg = attackDamageFor(e);
            if (e.faction === 'goblin') {
              const dot = Math.cos(target.facing) * ((e.pos.x - target.pos.x) / (d || 1)) + Math.sin(target.facing) * ((e.pos.z - target.pos.z) / (d || 1));
              if (e.isStealthed) {
                dmg *= 1.65; e.isStealthed = false;
                e.ambushTargetId = target.id; e.ambushTimer = 4;
                this.vfxEvents.push({ type: 'callout', pos: { ...e.pos }, text: 'AMBUSH!', color: '#a7f3d0' });
              } else if (dot < -0.2) {
                dmg *= 1.45;
                this.vfxEvents.push({ type: 'callout', pos: { ...e.pos }, text: 'FLANK!', color: '#fde047' });
              }
            }
            this.applyDamage(target, dmg, e, false, false);
          }
        }
      } else if (s === 'ATTACK_STRUCTURE') {
        const wall = this.getSmartObjectById(e.targetId);
        if (!wall || wall.destroyed) { e.needsUrgentAI = true; return; }
        const point = palisadeNearestPoint(wall.pos, e.pos);
        const approach = { x: e.pos.x - point.x, z: e.pos.z - point.z };
        // Spread the war party along the wall so they do not stack on one spot.
        const spread = (e.id % 5 - 2) * 1.5;
        if (Math.abs(point.z - wall.pos.z) >= BASE_SQUARE_HALF - 0.01) {
          point.x = Math.max(wall.pos.x - BASE_SQUARE_HALF, Math.min(wall.pos.x + BASE_SQUARE_HALF, point.x + spread));
        } else {
          point.z = Math.max(wall.pos.z - BASE_SQUARE_HALF, Math.min(wall.pos.z + BASE_SQUARE_HALF, point.z + spread));
        }
        const distToWall = Math.abs(palisadeSignedDistance(wall.pos, e.pos));
        e.facing = Math.atan2(point.z - e.pos.z, point.x - e.pos.x);
        if (distToWall > 1.9) {
          const distance = Math.hypot(approach.x, approach.z);
          this.moveToward(e, { x: point.x + approach.x / distance * 1.3, z: point.z + approach.z / distance * 1.3 }, dt, 0.95);
        } else {
          e.vel.x = 0; e.vel.z = 0; e.path = [];
          if (e.attackCooldown <= 0) {
            e.attackCooldown = this.weaponCooldown(e);
            e.attackAnim = 0.28;
            this.damageSmartObject(wall, attackDamageFor(e) * 0.9, e, e.pos);
          }
        }
      } else if (s === 'ATTACK_RANGED') {
        const target = this.getEntityById(e.targetId);
        const weapon = this.equippedWeapon(e);
        if (!target || !target.alive || !weapon?.ranged || !this.hasAmmo(e, weapon)) { e.needsUrgentAI = true; return; }
        const d = Vec.dist2D(e.pos, target.pos);
        e.facing = Math.atan2(target.pos.z - e.pos.z, target.pos.x - e.pos.x);
        if (d > weapon.range) {
          this.moveToward(e, target.pos, dt, 1.0);
        } else if (d < 5) {
          this.moveToward(e, { x: e.pos.x + (e.pos.x - target.pos.x), z: e.pos.z + (e.pos.z - target.pos.z) }, dt, 0.95);
        } else if (e.attackCooldown <= 0) {
          e.attackCooldown = weapon.cooldown;
          e.attackAnim = 0.3;
          e.inventory[weapon.ammo]--;
          this.spawnProjectile('arrow', e, target.pos, attackDamageFor(e));
          if (!this.hasAmmo(e, weapon)) {
            this.vfxEvents.push({ type: 'callout', pos: { ...e.pos }, text: 'OUT OF ARROWS', color: '#fbbf24' });
          }
          e.needsUrgentAI = true;
        }
      } else if (s === 'HOLD_FORMATION') {
        const leader = this.entities.find(u => u.alive && u.faction === 'human' && u.role === 'leader');
        if (!leader || leader.id === e.id) return;
        const a = ((e.id % 6) - 2.5) * 0.6;
        this.moveToward(e, { x: leader.pos.x + Math.cos(a) * 2.6, z: leader.pos.z + Math.sin(a) * 2.6 }, dt, 0.92);
      } else if (s === 'DEFEND_COVER') {
        const cover = this.getSmartObjectById(e.reservedSmartObjId);
        if (!cover || cover.destroyed) { e.needsUrgentAI = true; return; }
        const threat = this.getEntityById(e.targetId);
        const pos = cover.getSlotWorldPos(Math.max(0, e.reservedSlotIdx), threat ? threat.pos : { x: 15, z: 0 });
        if (this.moveToward(e, pos, dt, 1.0) && threat) {
          e.facing = Math.atan2(threat.pos.z - e.pos.z, threat.pos.x - e.pos.x);
          const weapon = this.equippedWeapon(e);
          if (weapon?.ranged && !this.hasAmmo(e, weapon)) { e.needsUrgentAI = true; return; }
          if (e.attackCooldown <= 0 && Vec.dist2D(e.pos, threat.pos) < 15 && (!weapon?.ranged || this.hasAmmo(e, weapon))) {
            e.attackCooldown = weapon?.cooldown || 2.4;
            e.attackAnim = 0.25;
            if (weapon?.ranged) e.inventory[weapon.ammo]--;
            this.spawnProjectile(weapon?.ranged ? 'arrow' : 'fire_arrow', e, threat.pos, weapon?.ranged ? attackDamageFor(e) : null);
          }
        }
      } else if (s === 'CAST_SPELL') {
        const target = this.getEntityById(e.targetId);
        e.vel.x = 0; e.vel.z = 0; e.path = [];
        if (!target || !target.alive || !isElfMageRole(e.role) || e.equipment?.weapon !== ITEM.STAFF) { e.castTimer = 0; e.needsUrgentAI = true; return; }
        e.facing = Math.atan2(target.pos.z - e.pos.z, target.pos.x - e.pos.x);
        e.attackAnim = 0.3;
        if (e.castTimer <= 0) e.castTimer = 1.05;
        e.castTimer = Math.max(0, e.castTimer - dt);
        if (e.castTimer <= 0) {
          this.castArcaneSpell(e, target.pos);
          e.attackCooldown = 1.7;
          this.vfxEvents.push({ type: 'callout', pos: { ...e.pos }, text: 'ARCANE BOLT', color: '#c084fc' });
          e.needsUrgentAI = true;
        }
      } else if (s === 'MAGE_APPROACH') {
        const target = this.getEntityById(e.targetId);
        if (!target || !target.alive) { e.needsUrgentAI = true; return; }
        const d = Vec.dist2D(e.pos, target.pos);
        if (d <= e.attackRange - 2) { e.needsUrgentAI = true; return; }
        e.facing = Math.atan2(target.pos.z - e.pos.z, target.pos.x - e.pos.x);
        this.moveToward(e, target.pos, dt, 1.0);
      } else if (s === 'MAGE_RETREAT') {
        const threat = this.getEntityById(e.targetId);
        let away;
        if (threat && threat.alive) {
          const dx = e.pos.x - threat.pos.x, dz = e.pos.z - threat.pos.z;
          const len = Math.hypot(dx, dz) || 1;
          away = { x: Vec.clamp(e.pos.x + (dx / len) * 14, -31, 31), z: Vec.clamp(e.pos.z + (dz / len) * 14, -31, 31) };
          e.facing = Math.atan2(threat.pos.z - e.pos.z, threat.pos.x - e.pos.x);
        } else {
          away = e.homePos;
        }
        this.moveToward(e, away, dt, 1.15);
      } else if (s === 'TEND_ALLY') {
        const ally = this.getEntityById(e.targetId);
        if (!ally || !ally.alive || ally.hp / ally.maxHp > 0.72) { e.needsUrgentAI = true; return; }
        if (this.moveToward(e, ally.pos, dt, 1.05) && e.tendCooldown <= 0) {
          e.tendCooldown = 1.1;
          ally.hp = Math.min(ally.maxHp, ally.hp + 26);
          ally.morale = Math.min(ally.maxMorale, ally.morale + 14);
          this.vfxEvents.push({ type: 'callout', pos: { ...ally.pos }, text: '+26 HP', color: '#4ade80' });
        }
      } else if (s === 'THROW_ROCK') {
        const target = this.getEntityById(e.targetId);
        if (!target || !target.alive) { e.needsUrgentAI = true; return; }
        if (e.heldItem !== 'rock') {
          const rock = this.getSmartObjectById(e.reservedSmartObjId);
          if (!rock || rock.destroyed || rock.charges === 0) { e.needsUrgentAI = true; return; }
          if (this.moveToward(e, rock.pos, dt, 1.1)) {
            e.heldItem = 'rock'; if (rock.charges > 0) rock.charges--;
            this.releaseEntitySmartObject(e);
          }
        } else {
          const d = Vec.dist2D(e.pos, target.pos);
          if (d > 14) this.moveToward(e, target.pos, dt, 1.0);
          else if (d < 4.5) this.moveToward(e, { x: e.pos.x + (e.pos.x - target.pos.x), z: e.pos.z + (e.pos.z - target.pos.z) }, dt, 0.95);
          else if (e.attackCooldown <= 0) {
            e.facing = Math.atan2(target.pos.z - e.pos.z, target.pos.x - e.pos.x);
            e.attackCooldown = 1.55; e.attackAnim = 0.3; e.heldItem = 'none';
            this.spawnProjectile('rock', e, target.pos);
            e.needsUrgentAI = true;
          }
        }
      } else if (s === 'THROW_TORCH') {
        const barrel = this.getSmartObjectById(e.targetId);
        if (!barrel || barrel.destroyed || barrel.isOnFire) { e.needsUrgentAI = true; return; }
        if (e.heldItem !== 'torch') {
          const fire = this.getSmartObjectById(e.reservedSmartObjId);
          if (!fire || fire.destroyed) { e.needsUrgentAI = true; return; }
          if (this.moveToward(e, fire.pos, dt, 1.05)) { e.heldItem = 'torch'; this.releaseEntitySmartObject(e); }
        } else {
          if (Vec.dist2D(e.pos, barrel.pos) > 11) this.moveToward(e, barrel.pos, dt, 1.05);
          else if (e.attackCooldown <= 0) {
            e.facing = Math.atan2(barrel.pos.z - e.pos.z, barrel.pos.x - e.pos.x);
            e.attackCooldown = 1.7; e.attackAnim = 0.3; e.heldItem = 'none';
            this.spawnProjectile('torch', e, barrel.pos);
            e.needsUrgentAI = true;
          }
        }
      } else if (s === 'AMBUSH_STEALTH') {
        const st = this.getSmartObjectById(e.reservedSmartObjId);
        const target = this.getEntityById(e.ambushTargetId || e.targetId);
        const giveUp = () => {
          e.isStealthed = false;
          e.ambushTargetId = null;
          e.ambushTimer = 0;
          e.ambushCooldown = 8;
          this.releaseEntitySmartObject(e);
          e.needsUrgentAI = true;
        };
        if (!st || st.destroyed || st.isOnFire || !target || !target.alive || target.captive || target.detained) { giveUp(); return; }
        const targetD = Vec.dist2D(e.pos, target.pos);
        if (targetD > 30 || (!e.isStealthed && targetD < 5.5)) { giveUp(); return; }
        const slot = st.getSlotWorldPos(Math.max(0, e.reservedSlotIdx));
        e.facing = Math.atan2(target.pos.z - e.pos.z, target.pos.x - e.pos.x);
        if (!e.isStealthed) {
          this.moveToward(e, slot, dt, 1.05);
          if (Vec.dist2D(e.pos, slot) < 0.6) {
            e.isStealthed = true;
            e.ambushTimer = 12;
            e.vel.x = 0; e.vel.z = 0; e.path = [];
          }
          return;
        }
        e.vel.x = 0; e.vel.z = 0; e.path = [];
        if (e.ambushTimer <= 0) { giveUp(); return; }
        if (targetD <= 11) {
          this.releaseEntitySmartObject(e);
          e.ambushTargetId = null;
          e.ambushTimer = 0;
          e.ambushCooldown = 6;
          e.targetId = target.id;
          e.fsmState = 'ATTACK_MELEE';
          if (target.hasFreeMeleeSlot(e.id) && e.claimedSlotOnTargetId !== target.id) {
            const slotIdx = target.claimMeleeSlot(e.id);
            if (slotIdx !== -1) { e.claimedSlotOnTargetId = target.id; e.claimedSlotIdx = slotIdx; }
          }
          e.needsUrgentAI = false;
        }
      } else if (s === 'SCAVENGE_LOOT') {
        const loot = this.getSmartObjectById(e.reservedSmartObjId);
        if (!loot || loot.destroyed) { e.needsUrgentAI = true; return; }
        if (this.moveToward(e, loot.pos, dt, 1.15)) {
          e.hp = Math.min(e.maxHp, e.hp + 20);
          e.morale = Math.min(e.maxMorale, e.morale + 14);
          e.heldItem = 'loot';
          loot.destroyed = true; loot.tags.clear();
          this.releaseEntitySmartObject(e);
          this.vfxEvents.push({ type: 'callout', pos: { ...e.pos }, text: 'LOOTED!', color: '#fbbf24' });
          e.needsUrgentAI = true;
        }
      } else if (s === 'SCAVENGE_GEAR') {
        const bag = this.getSmartObjectById(e.reservedSmartObjId);
        if (!bag || bag.destroyed) { e.needsUrgentAI = true; return; }
        if (this.moveToward(e, bag.pos, dt, 1.15)) {
          const item = bag.item || bag.type;
          const gear = gearForItem(item);
          if (gear?.kind === 'ammo') addInventory(e, item, bag.count || 1);
          else equipItem(e, item);
          if (gear?.ammo) addInventory(e, gear.ammo, gear.ammoCount || 12);
          bag.destroyed = true; bag.tags.clear();
          this.releaseEntitySmartObject(e);
          this.vfxEvents.push({
            type: 'callout',
            pos: { ...e.pos },
            text: `${gear?.kind === 'ammo' ? 'PICKED UP' : 'EQUIPPED'} ${gear?.label.toUpperCase() || item.toUpperCase()}`,
            color: '#fde047'
          });
          e.needsUrgentAI = true;
        }
      } else if (s === 'PICKUP_FOOD') {
        const food = this.getSmartObjectById(e.reservedSmartObjId);
        if (!food?.hasTag('Food') || food.charges <= 0) { e.needsUrgentAI = true; return; }
        if (this.moveToward(e, food.pos, dt, 1.12)) {
          addInventory(e, ITEM.RAW_MEAT, food.hasTag('BoarMeat') ? 18 : 1);
          e.heldItem = ITEM.RAW_MEAT;
          if (--food.charges === 0) { food.destroyed = true; food.tags.clear(); }
          this.releaseEntitySmartObject(e);
          this.vfxEvents.push({ type: 'callout', pos: { ...e.pos }, text: 'PICKED UP RAW MEAT', color: '#fb7185' });
          e.needsUrgentAI = true;
        }
      } else if (s === 'STORE_FOOD') {
        const den = this.getSmartObjectById(e.targetId);
        if (!den?.hasTag('Den') || den.isOnFire || e.heldItem !== ITEM.RAW_MEAT) { e.needsUrgentAI = true; return; }
        const atDen = Vec.dist2D(e.pos, den.pos) <= den.radius && !this.navigationStepBlocked(e, e.pos, den.pos);
        if (atDen || this.moveToward(e, den.pos, dt)) {
          const carried = e.inventory[ITEM.RAW_MEAT] || 0;
          this.settlementFood += carried;
          delete e.inventory[ITEM.RAW_MEAT];
          e.heldItem = ITEM.NONE;
          e.needsUrgentAI = true;
        }
      } else if (s === 'EAT_FOOD') {
        const food = foodForItem(e.heldItem);
        if (!food) { e.needsUrgentAI = true; return; }
        e.hp = Math.min(e.maxHp, e.hp + food.heal);
        e.morale = Math.min(e.maxMorale, e.morale + food.morale);
        e.inventory[e.heldItem] = Math.max(0, (e.inventory[e.heldItem] || 1) - 1);
        if (!e.inventory[e.heldItem]) e.heldItem = ITEM.NONE;
        this.vfxEvents.push({ type: 'callout', pos: { ...e.pos }, text: `ATE ${food.label.toUpperCase()}`, color: '#fb7185' });
        e.needsUrgentAI = true;
      } else if (s === 'WARM_UP') {
        const fire = this.getSmartObjectById(e.reservedSmartObjId);
        if (!fire || fire.destroyed) { e.needsUrgentAI = true; return; }
        this.moveToward(e, fire.getSlotWorldPos(Math.max(0, e.reservedSlotIdx)), dt, 0.85);
      } else if (s === 'ESCORT_CAPTIVE') {
        const captive = this.getEntityById(e.escortTargetId);
        const lair = this.getSmartObjectById(e.escortObjId);
        if (!captive || !captive.alive || !lair || lair.destroyed || !captive.captive || captive.captiveBy !== e.id) {
          if (captive && captive.captiveBy === e.id) this.releaseCaptiveSlot(captive);
          e.escortTargetId = null; e.escortObjId = null; e.fsmState = 'WANDER';
          e.needsUrgentAI = true; return;
        }
        e.escortTimer += dt;
        const slotPos = lair.getSlotWorldPos(Math.max(0, captive.homeSlotIdx));
        const gobDist = Vec.dist2D(e.pos, slotPos);
        const captiveDist = Vec.dist2D(captive.pos, slotPos);
        if (e.escortTimer > 45) {
          this.releaseCaptiveSlot(captive);
          e.escortTargetId = null;
          e.escortObjId = null;
          e.fsmState = 'WANDER';
          e.needsUrgentAI = true;
          return;
        }
        if (gobDist < 1.8 && captiveDist < 4.0 && !this.palisadeSeparates(captive.pos, slotPos)) {
          if (lair.hasTag('BuildSite')) {
            captive.targetId = lair.id;
            captive.fsmState = materialsMet(lair) ? 'BUILD_STRUCTURE' : 'GATHER_MATERIAL';
            captive.needsUrgentAI = false;
            if (!lair.laborers.includes(captive.id)) lair.laborers.push(captive.id);
          } else {
            this.houseCaptive(captive, lair);
          }
          e.escortTargetId = null; e.escortObjId = null; e.fsmState = 'WANDER';
          this.vfxEvents.push({ type: 'callout', pos: { ...captive.pos }, text: lair.hasTag('BuildSite') ? 'LABOR DRAFTED' : (lair.hasTag('Prison') ? 'IMPRISONED' : 'TETHERED'), color: '#fbbf24' });
          e.needsUrgentAI = true;
        } else {
          const gap = Vec.dist2D(e.pos, captive.pos);
          if (gap > 2.6) {
            e.vel.x = 0; e.vel.z = 0; e.path = [];
          } else {
            const mult = Math.min(0.95, (captive.speed * this.getSpeedMod(captive) * 1.15) / e.speed);
            this.moveToward(e, slotPos, dt, mult);
          }
          e.facing = Math.atan2(captive.pos.z - e.pos.z, captive.pos.x - e.pos.x);
        }
      } else if (s === 'ESCORTED') {
        const escort = this.getEntityById(e.captiveBy);
        if (!escort || !escort.alive) { this.releaseCaptiveSlot(e); return; }
        if (Vec.dist2D(e.pos, escort.pos) > 1.7) this.moveToward(e, escort.pos, dt, 0.95);
        else { e.facing = Math.atan2(escort.pos.z - e.pos.z, escort.pos.x - e.pos.x); e.vel.x = 0; e.vel.z = 0; }
      } else if (s === 'RESCUE_HOSTAGE') {
        const hostage = this.getEntityById(e.targetId);
        if (!hostage || !hostage.alive || (!hostage.captive && !hostage.detained)) { e.needsUrgentAI = true; return; }
        let threat = null, threatDist = Infinity;
        for (const other of this.entities) {
          if (!other.alive || other.faction !== 'goblin') continue;
          if (hostage.captive && !hostage.detained && other.id === hostage.captiveBy) continue;
          const d = Vec.dist2D(e.pos, other.pos);
          if (d < threatDist) { threatDist = d; threat = other; }
        }
        if (threat && threatDist < 7) { e.needsUrgentAI = true; return; }
        if (hostage.captive && !hostage.detained) {
          const escort = this.getEntityById(hostage.captiveBy);
          if (!escort || !escort.alive) { e.needsUrgentAI = true; return; }
          const dest = (e.claimedSlotOnTargetId === escort.id && e.claimedSlotIdx !== -1)
            ? escort.getMeleeSlotWorldPos(e.claimedSlotIdx) : escort.pos;
          if (Vec.dist2D(e.pos, escort.pos) > e.attackRange + escort.radius * 0.4) {
            this.moveToward(e, dest, dt, 1.05);
          } else {
            e.facing = Math.atan2(escort.pos.z - e.pos.z, escort.pos.x - e.pos.x);
            if (e.attackCooldown <= 0) {
              e.attackCooldown = 1.05; e.attackAnim = 0.28;
              this.applyDamage(escort, e.attackDamage, e, false, false);
              this.vfxEvents.push({ type: 'callout', pos: { ...escort.pos }, text: 'STRIKE!', color: '#fca5a5' });
            }
          }
        } else {
          const lair = this.getSmartObjectById(hostage.homeSmartObjId);
          if (!lair || lair.destroyed) { e.needsUrgentAI = true; return; }
          if (Vec.dist2D(e.pos, lair.pos) > lair.radius + e.radius + 0.3) {
            this.moveToward(e, lair.pos, dt, 1.0);
          } else {
            e.facing = Math.atan2(lair.pos.z - e.pos.z, lair.pos.x - e.pos.x);
            if (e.attackCooldown <= 0) {
              e.attackCooldown = 1.1; e.attackAnim = 0.28;
              lair.hp -= 20;
              this.vfxEvents.push({ type: 'damage_text', pos: { x: lair.pos.x, y: lair.pos.y + 1.6, z: lair.pos.z }, text: '-20', color: '#7dd3fc' });
              if (lair.hp <= 0) {
                this.removeSmartObject(lair);
                this.vfxEvents.push({ type: 'callout', pos: { x: hostage.pos.x, y: hostage.pos.y + 1, z: hostage.pos.z }, text: 'FREED!', color: '#7dd3fc' });
              }
            }
          }
        }
      } else if (s === 'SHEEP_FLEE' || s === 'VILLAGER_FLEE') {
        const threat = this.getEntityById(e.targetId);
        let away;
        if (threat && threat.alive) {
          const dx = e.pos.x - threat.pos.x, dz = e.pos.z - threat.pos.z;
          const len = Math.hypot(dx, dz) || 1;
          away = { x: Vec.clamp(e.pos.x + (dx / len) * 12, -31, 31), z: Vec.clamp(e.pos.z + (dz / len) * 12, -31, 31) };
        } else {
          away = e.homePos;
        }
        this.moveToward(e, away, dt, s === 'SHEEP_FLEE' ? 1.15 : 1.1);
      } else if (s === 'GOBLIN_REGROUP') {
        const refuge = this.getSmartObjectById(e.reservedSmartObjId);
        if (!refuge || refuge.destroyed || refuge.isOnFire) { e.needsUrgentAI = true; return; }
        const threat = this.getEntityById(e.targetId);
        if (threat && threat.alive) e.facing = Math.atan2(threat.pos.z - e.pos.z, threat.pos.x - e.pos.x);
        if (Vec.dist2D(e.pos, refuge.pos) > 3) {
          this.moveToward(e, refuge.getSlotWorldPos(Math.max(0, e.reservedSlotIdx)), dt, 1.05);
        } else {
          e.vel.x = 0; e.vel.z = 0;
          e.morale = Math.min(e.maxMorale, e.morale + dt * 14);
          if (e.morale >= 58 && e.hp / e.maxHp > 0.4 && e.onFireTimer <= 0) e.needsUrgentAI = true;
        }
      } else if (s === 'ORDER_LABOR') {
        // Ordering is instantaneous. Recover immediately from any stale state so
        // an engineer can never stand still in ORDER_LABOR.
        const site = this.getSmartObjectById(e.targetId);
        if (!site || !site.buildSite) { e.needsUrgentAI = true; return; }
        e.fsmState = materialsMet(site) ? 'BUILD_STRUCTURE' : 'GATHER_MATERIAL';
      } else if (s === 'PLAN_STRUCTURE') {
        const site = this.getSmartObjectById(e.targetId);
        if (!site || !site.buildSite) { e.needsUrgentAI = true; return; }
        e.vel.x = 0; e.vel.z = 0; e.path = [];
        e.fsmState = materialsMet(site) ? 'BUILD_STRUCTURE' : 'GATHER_MATERIAL';
      } else if (s === 'GATHER_MATERIAL') {
        const site = this.getSmartObjectById(e.targetId);
        if (!site || !site.buildSite) { e.needsUrgentAI = true; return; }
        const carried = e.inventory[MATERIAL.WOOD] || 0;
        let source = this.getSmartObjectById(e.reservedSmartObjId);
        if (!source || !source.hasTag('Material') || source.charges <= 0) {
          this.releaseEntitySmartObject(e);
          source = this.findMaterialSource(e);
          if (source) this.reserveSmartObjectFor(e, source);
        }
        if (carried > 0 && (carried >= CONSTRUCTION.carryCapacity || !source)) {
          this.releaseEntitySmartObject(e);
          if (Vec.dist2D(e.pos, site.pos) > site.radius + 2.2) this.moveToward(e, site.pos, dt, 1.0);
          else this.depositMaterials(e, site);
          return;
        }
        if (!source) { e.vel.x = 0; e.vel.z = 0; return; }
        if (Vec.dist2D(e.pos, source.pos) > source.radius + 1.2) this.moveToward(e, source.pos, dt, 1.0);
        else this.harvestMaterial(e, source);
      } else if (s === 'BUILD_STRUCTURE') {
        const site = this.getSmartObjectById(e.targetId);
        if (!site || !site.buildSite) { e.needsUrgentAI = true; return; }
        if (!materialsMet(site)) { e.fsmState = 'GATHER_MATERIAL'; e.needsUrgentAI = false; return; }
        if (e.reservedSmartObjId !== site.id) {
          this.reserveSmartObjectFor(e, site);
          if (e.reservedSmartObjId !== site.id) { e.needsUrgentAI = true; return; }
        }
        if (e.ordersCooldown <= 0) {
          // Ask the AI for a fresh look (conscript idle goblins near the site).
          // commitAction resets the cooldown, so this cannot spam per tick.
          e.needsUrgentAI = true;
        }
        const slotPos = site.getSlotWorldPos(Math.max(0, e.reservedSlotIdx));
        if (Vec.dist2D(e.pos, slotPos) > 1.0) this.moveToward(e, slotPos, dt, 1.0);
        else {
          e.vel.x = 0; e.vel.z = 0; e.path = [];
          e.facing = Math.atan2(site.pos.z - e.pos.z, site.pos.x - e.pos.x);
          if (e.buildTimer <= 0) { e.buildTimer = 0.85; e.attackAnim = 0.28; }
        }
      } else if (s === 'TOWER_GUARD') {
        const tower = this.getSmartObjectById(e.reservedSmartObjId);
        const weapon = this.equippedWeapon(e);
        const target = this.getEntityById(e.targetId);
        if (!tower || tower.destroyed || !tower.hasTag('Tower') || !weapon?.ranged || !this.hasAmmo(e, weapon) || !target || !target.alive) {
          e.needsUrgentAI = true; return;
        }
        const slotPos = tower.getSlotWorldPos(Math.max(0, e.reservedSlotIdx), target.pos);
        if (Vec.dist2D(e.pos, slotPos) > 1.0) this.moveToward(e, slotPos, dt, 1.0);
        else {
          e.vel.x = 0; e.vel.z = 0; e.path = [];
          e.pos.y = tower.pos.y + 2.6;
          e.facing = Math.atan2(target.pos.z - e.pos.z, target.pos.x - e.pos.x);
          const d = Vec.dist2D(e.pos, target.pos);
          if (d <= weapon.range + TOWER_RANGE_BONUS && d >= 3 && e.attackCooldown <= 0) {
            e.attackCooldown = weapon.cooldown;
            e.attackAnim = 0.3;
            e.inventory[weapon.ammo]--;
            this.spawnProjectile('arrow', e, target.pos, attackDamageFor(e));
          }
        }
      } else if (s === 'RETREAT_ORDER') {
        const threat = this.entities.find(u => u.alive && u.faction !== e.faction);
        const away = threat
          ? { x: Vec.clamp(e.pos.x + (e.pos.x - threat.pos.x) * 2, -30, 30), z: Vec.clamp(e.pos.z + (e.pos.z - threat.pos.z) * 2, -30, 30) }
          : e.homePos;
        this.moveToward(e, away, dt, 0.85);
      } else if (s === 'WANDER') {
        if (this.moveToward(e, e.wanderTarget, dt, 0.55) || e.navigation.state === NAVIGATION.BLOCKED) {
          const span = e.detained ? 4 : 14;
          e.wanderTarget = {
            x: Vec.clamp(e.homePos.x + (Math.random() - 0.5) * span, 1 - this.bounds, this.bounds - 1),
            z: Vec.clamp(e.homePos.z + (Math.random() - 0.5) * span, 1 - this.bounds, this.bounds - 1)
          };
        }
      }
    }

    updateProjectiles(dt) {
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const p = this.projectiles[i];
        p.t += dt / p.duration;
        const t = Math.min(1, p.t);
        p.pos.x = Vec.lerp(p.start.x, p.targetPos.x, t);
        p.pos.z = Vec.lerp(p.start.z, p.targetPos.z, t);
        p.pos.y = Vec.lerp(p.start.y, p.targetPos.y, t) + Math.sin(t * Math.PI) * p.arcHeight;
        if (p.t >= 1) { this.resolveProjectileImpact(p); this.projectiles.splice(i, 1); }
      }
    }

    resolveProjectileImpact(p) {
      if (p.type === 'fireball') { this.triggerExplosion(p.targetPos, 7.5, 55); return; }
      const attacker = this.getEntityById(p.attackerId);
      const hitR = p.type === 'torch' ? 2.8 : (p.type === 'arcane' ? 2.2 : 1.75);
      if (p.type === 'torch' || p.type === 'fire_arrow') {
        for (const obj of this.smartObjects) if (!obj.destroyed && obj.hasTag('Flammable') && Vec.dist2D(obj.pos, p.targetPos) < hitR + obj.radius) obj.ignite(this);
      }
      for (const obj of [...this.smartObjects]) {
        if (obj.destroyed || (!structureDef(obj.type) && !obj.buildSite)) continue;
        const hit = obj.type === STRUCTURE.PALISADE
          ? Math.abs(palisadeSignedDistance(obj.pos, p.targetPos)) < 1.7
          : Vec.dist2D(obj.pos, p.targetPos) < obj.radius + 0.9;
        if (hit) this.damageSmartObject(obj, p.type === 'rock' ? 18 : 12, attacker, p.targetPos);
      }
      for (const e of this.entities) {
        if (!e.alive || (attacker && e.faction === attacker.faction)) continue;
        if (Vec.dist2D(e.pos, p.targetPos) < hitR + e.radius) {
          let dmg = p.damage ?? (p.type === 'rock' ? 13 : (p.type === 'arcane' ? 24 : 15));
          if (attacker && attacker.onHighGround && p.type !== 'arcane') dmg *= 1.25;
          this.applyDamage(e, dmg, attacker, p.type === 'torch', true, p.type);
          if (p.type === 'torch' || p.type === 'fire_arrow') e.onFireTimer = Math.max(e.onFireTimer, 2.2);
          break;
        }
      }
    }
  }

  // ==========================================================================

export { World };
