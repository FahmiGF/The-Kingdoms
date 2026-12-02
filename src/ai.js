import { Vec } from './core.js';
import {
  isFemaleVillagerRole, isElfMageRole, isDevoteeRole, isVillagerRole, isHostageRole, isEngineerRole, isLaborerRole, roleProfile
} from './roles.js';
import { ITEM, foodForItem, gearForItem, attackDamageFor, armorBonusFor } from './items.js';
import { MATERIAL, STRUCTURE, TOWER_RANGE_BONUS, structureDef, nextBlueprintProject, materialsMet, CONSTRUCTION, palisadeSignedDistance, palisadeNearestPoint } from './structures.js';
import { SETTLEMENT_GROWTH } from './config.js';
import { ageRatio } from './lifespan.js';

// 4. NATURAL UTILITY AI (All Natural Faction & Smart Object Behaviors Active)
  // ==========================================================================
  class UtilityAI {
    static evaluate(entity, world, urgent = false) {
      if (!entity.alive) return;
      if (roleProfile(entity.role).laborer && entity.targetId != null && world.getSmartObjectById(entity.targetId)?.buildSite) return;
      // Escorts and their captives stay committed until housed.
      if (entity.captive && !entity.detained && entity.faction === 'human') {
        entity.fsmState = 'ESCORTED';
        entity.utilityScores = { Escorted: 1 };
        return;
      }
      if (entity.faction === 'goblin' && entity.fsmState === 'ESCORT_CAPTIVE') return;
      // Work commitment: engineers stay on a live site unless something urgent
      // happened. ORDER_LABOR is deliberately absent because it is an
      // instantaneous action, not a state to latch onto.
      const buildStates = ['PLAN_STRUCTURE', 'GATHER_MATERIAL', 'BUILD_STRUCTURE'];
      if (buildStates.includes(entity.fsmState) && !urgent && world.getSmartObjectById(entity.targetId)?.buildSite) return;
      if (entity.fsmState === 'TOWER_GUARD' && world.getSmartObjectById(entity.reservedSmartObjId)?.hasTag('Tower')) return;
      const ctx = this.gatherContext(entity, world);
      // Conscripted workers keep working their site and resume automatically once
      // no hostile is close.
      if (entity.buildOrderSiteId != null) {
        const ordered = world.getSmartObjectById(entity.buildOrderSiteId);
        if (!ordered?.buildSite || ordered.destroyed) {
          entity.buildOrderSiteId = null;
        } else if (ctx.nearestEnemyDist >= 9) {
          entity.targetId = ordered.id;
          if (entity.fsmState !== 'BUILD_STRUCTURE' && entity.fsmState !== 'GATHER_MATERIAL') {
            entity.fsmState = materialsMet(ordered) ? 'BUILD_STRUCTURE' : 'GATHER_MATERIAL';
          }
          return;
        }
      }
      const scores = {};

      const isVillager = isVillagerRole(entity.role);

      if (entity.faction === 'sheep') {
        scores.SheepFlee = this.scoreSheepFlee(entity, ctx);
        scores.Wander    = ctx.nearestThreat ? 0.02 : 0.6;
      } else if (entity.faction === 'wolf') {
        scores.WolfHunt  = this.scoreWolfHunt(entity, ctx);
        scores.Wander    = ctx.enemies.length > 0 ? 0.05 : 0.5;
      } else if (roleProfile(entity.role).passive) {
        scores.Wander = 0.6;
      } else if (isVillager) {
        scores.VillagerFlee = this.scoreVillagerFlee(entity, ctx);
        scores.Wander       = ctx.enemies.length > 0 ? 0.02 : 0.4;
      } else if (isElfMageRole(entity.role)) {
        scores.MageRetreat  = this.scoreMageRetreat(entity, ctx);
        scores.CastSpell    = this.scoreMageCastSpell(entity, ctx);
        scores.MageApproach = this.scoreMageApproach(entity, ctx);
        scores.Wander       = ctx.enemies.length > 0 ? 0.02 : 0.34;
      } else if (entity.faction === 'human') {
        scores.HoldFormation = this.scoreHumanHoldFormation(entity, ctx);
        scores.DefendCover   = this.scoreHumanDefendCover(entity, ctx);
        scores.AttackStructure = this.scoreHumanAttackStructure(entity, ctx);
        scores.AttackMelee   = this.scoreHumanAttackMelee(entity, ctx);
        scores.AttackRanged  = this.scoreAttackRanged(entity, ctx);
        scores.TendAlly      = this.scoreHumanTendAlly(entity, ctx);
        scores.RescueHostage = this.scoreHumanRescue(entity, ctx);
        scores.RetreatOrder  = this.scoreHumanRetreat(entity, ctx);
        scores.WarmUp        = this.scoreHumanWarmUp(entity, ctx);
        scores.Wander        = ctx.enemies.length > 0 ? 0.04 : 0.34;
      } else {
        scores.ReclaimDevotee = this.scoreGoblinReclaimDevotee(entity, ctx);
        scores.TakeUpTrade   = this.scoreGoblinTakeUpTrade(entity, ctx, world);
        scores.HuntMale      = this.scoreGoblinHuntMale(entity, ctx);
        scores.HuntSheep     = this.scoreGoblinHuntSheep(entity, ctx);
        scores.FlankTarget   = this.scoreGoblinFlank(entity, ctx);
        scores.AttackMelee   = this.scoreGoblinMelee(entity, ctx);
        scores.AttackRanged  = this.scoreAttackRanged(entity, ctx);
        scores.ThrowRock     = this.scoreGoblinThrowRock(entity, ctx);
        scores.ThrowTorch    = this.scoreGoblinThrowTorch(entity, ctx);
        scores.AmbushStealth = this.scoreGoblinAmbush(entity, ctx);
        scores.ScavengeLoot  = this.scoreGoblinScavenge(entity, ctx);
        scores.ScavengeGear  = this.scoreScavengeGear(entity, ctx);
        scores.Regroup       = this.scoreGoblinRegroup(entity, ctx);
        scores.TowerGuard    = this.scoreGoblinTowerGuard(entity, ctx);
        if (isEngineerRole(entity.role)) {
          scores.PlanStructure  = this.scoreEngineerPlan(entity, ctx, world);
          scores.GatherMaterial = this.scoreEngineerGather(entity, ctx);
          scores.OrderLabor     = this.scoreEngineerOrder(entity, ctx, world);
          scores.BuildStructure = this.scoreEngineerBuild(entity, ctx);
        }
        scores.Wander        = ctx.enemies.length > 0 ? 0.04 : 0.32;
      }

      scores.PickUpFood = this.scorePickUpFood(entity, ctx);
      scores.EatFood    = this.scoreEatFood(entity, ctx);
      scores.StoreFood  = ctx.foodDen && entity.heldItem === ITEM.RAW_MEAT ? 0.68 : 0;

      entity.utilityScores = scores;

      let bestAction = 'Wander', bestScore = -1;
      for (const [action, raw] of Object.entries(scores)) {
        if (raw <= 0) continue;
        const bonus = (entity.fsmState === this.actionToState(action)) ? 0.06 : 0;
        if (raw + bonus > bestScore) { bestScore = raw + bonus; bestAction = action; }
      }
      this.commitAction(entity, bestAction, ctx, world);
    }

    static actionToState(action) {
      const m = {
        HoldFormation: 'HOLD_FORMATION', DefendCover: 'DEFEND_COVER', AttackMelee: 'ATTACK_MELEE', AttackRanged: 'ATTACK_RANGED',
        AttackStructure: 'ATTACK_STRUCTURE',
        TendAlly: 'TEND_ALLY', RescueHostage: 'RESCUE_HOSTAGE', RetreatOrder: 'RETREAT_ORDER', WarmUp: 'WARM_UP', Wander: 'WANDER',
        FlankTarget: 'FLANK_TARGET', ThrowRock: 'THROW_ROCK', ThrowTorch: 'THROW_TORCH',
        AmbushStealth: 'AMBUSH_STEALTH', ScavengeLoot: 'SCAVENGE_LOOT', ScavengeGear: 'SCAVENGE_GEAR', Regroup: 'GOBLIN_REGROUP',
        PlanStructure: 'PLAN_STRUCTURE', GatherMaterial: 'GATHER_MATERIAL', BuildStructure: 'BUILD_STRUCTURE',
        OrderLabor: 'ORDER_LABOR', TowerGuard: 'TOWER_GUARD',
        PickUpFood: 'PICKUP_FOOD', EatFood: 'EAT_FOOD', StoreFood: 'STORE_FOOD',
        MageRetreat: 'MAGE_RETREAT', CastSpell: 'CAST_SPELL', MageApproach: 'MAGE_APPROACH',
        ReclaimDevotee: 'ESCORT_CAPTIVE', TakeUpTrade: 'TAKE_UP_TRADE',
        HuntMale: 'ATTACK_MELEE', HuntSheep: 'ATTACK_MELEE',
        WolfHunt: 'ATTACK_MELEE', SheepFlee: 'SHEEP_FLEE', VillagerFlee: 'VILLAGER_FLEE'
      };
      return m[action] || 'IDLE';
    }

    static isHostile(a, b) {
      if (a.faction === b.faction) return false;
      if (isDevoteeRole(a.role) || isDevoteeRole(b.role)) return false;
      if (a.faction === 'wolf' || b.faction === 'wolf') return true;
      if (a.faction === 'sheep' || b.faction === 'sheep') {
        return a.faction === 'goblin' || b.faction === 'goblin';
      }
      return true; // human <-> goblin
    }

    static unitPower(u) {
      const hpR = u.hp / u.maxHp;
      let s = attackDamageFor(u) * 1.6 * hpR + (u.armor + armorBonusFor(u)) * 1.5 + u.maxHp * 0.05;
      if (u.faction === 'wolf') s *= 1.7;
      if (u.role === 'leader' || u.role === 'chieftain') s *= 1.4;
      if (isVillagerRole(u.role)) s *= 0.6;
      if (isDevoteeRole(u.role)) s *= 0.4;
      if (u.role === 'spawn') s *= 0.6;
      if (u.faction === 'sheep') s = 1.5;
      return s;
    }

    // Conservative goblin: only picks fights it thinks it can win.
    static goblinCourage(e, ctx, target) {
      if (!target) return 1;
      const ageCourage = 1 - Math.max(0, ageRatio(e) - 0.6) * 0.5;
      if (e.isStealthed || (e.ambushTimer > 0 && target.id === e.ambushTargetId)) return 1.2 * ageCourage;
      if (target.faction === 'sheep') return ageCourage;
      if (target.role === 'villager_m') return ageCourage;
      if (target.faction === 'wolf') return (e.role === 'chieftain' ? 1.4 : 0.62) * ageCourage;
      const myPower = this.unitPower(e) + ctx.localAllyPower * 0.9;
      const targetPower = this.unitPower(target);
      const theirPower = targetPower + Math.max(0, ctx.localEnemyPower - targetPower) * 0.6;
      const ratio = theirPower / Math.max(1, myPower);
      const brave = e.role === 'chieftain' ? 1.55 : 1.0;
      if (ratio > 1.25 / brave) return 0;
      if (ratio > 0.92 / brave) return 0.25 * ageCourage;
      if (ctx.localEnemies >= ctx.localAllies + 2) return 0.08 * ageCourage;
      return ageCourage;
    }

    static gatherContext(entity, world) {
      const enemies = [];
      let nearestEnemy = null, nearestEnemyDist = Infinity;
      let isolatedEnemy = null, bestIso = -1;
      let woundedAlly = null, woundedDist = Infinity;
      let nearestHostage = null, hostageDist = Infinity;
      let leader = null, nearChieftainOrTotem = false, nearFireThreat = null;
      let localAllies = 0, localEnemies = 0, localAllyPower = 0, localEnemyPower = 0;
      let reclaimTarget = null, reclaimDist = Infinity;
      let laborTarget = null, laborDist = Infinity;
      let nearestThreat = null, threatDist = Infinity;

      for (const other of world.entities) {
        if (!other.alive || other.id === entity.id) continue;
        const d = Vec.dist2D(entity.pos, other.pos);
        if (other.faction === entity.faction) {
          if (d < 8) localAllies++;
          if (d < 11) localAllyPower += this.unitPower(other);
          if (other.role === 'leader' || other.role === 'chieftain') {
            leader = other;
            if (entity.faction === 'goblin' && d < 14) nearChieftainOrTotem = true;
          }
          if (entity.faction === 'human' && (other.hp / other.maxHp) < 0.35 && d < 18 && d < woundedDist) {
            woundedAlly = other; woundedDist = d;
          }
          if (entity.faction === 'goblin' && isEngineerRole(entity.role) && !isEngineerRole(other.role)
            && d < CONSTRUCTION.orderRange && d < laborDist && ['WANDER', 'IDLE', 'GOBLIN_REGROUP'].includes(other.fsmState)) {
            laborDist = d; laborTarget = other;
          }
          if (isHostageRole(other.role) && (other.captive || other.detained) && d < hostageDist) {
            hostageDist = d; nearestHostage = other;
          }
        } else {
          if (entity.faction === 'sheep') {
            if ((other.faction === 'goblin' || other.faction === 'wolf') && d < threatDist) {
              threatDist = d; nearestThreat = other;
            }
            continue;
          }
          const profile = roleProfile(other.role);
          if (entity.faction === 'goblin' && profile.reclaimable && !other.captive && !other.detained && d < reclaimDist) {
            reclaimDist = d; reclaimTarget = other;
          }
          if (entity.faction === 'goblin' && isEngineerRole(entity.role) && d < CONSTRUCTION.orderRange && d < laborDist
            && other.fsmState !== 'ESCORTED' && other.laborCooldown <= 0
            && (isLaborerRole(other.role) || (other.faction === 'goblin' && !isEngineerRole(other.role)
              && ['WANDER', 'IDLE', 'GOBLIN_REGROUP'].includes(other.fsmState)))) {
            laborDist = d; laborTarget = other;
          }
          if (entity.faction === 'goblin' && (profile.reclaimable || profile.hostileToGoblins === false)) continue;
          if (!UtilityAI.isHostile(entity, other)) continue;
          if (entity.faction !== 'goblin' && other.isStealthed && d > 3.2) continue;
          if (d <= entity.visionRange + 6) {
            enemies.push({ e: other, d });
            if (d < 9 && other.faction !== 'sheep') localEnemies++;
            if (d < 11) localEnemyPower += this.unitPower(other);
            if (d < nearestEnemyDist) { nearestEnemyDist = d; nearestEnemy = other; }
          }
        }
      }

      let ambushTarget = null, ambushDist = Infinity;
      if (entity.faction === 'goblin') {
        for (const en of enemies) {
          if (en.e.captive || en.e.detained || isDevoteeRole(en.e.role)) continue;
          if (en.d <= 30 && en.d < ambushDist) { ambushTarget = en.e; ambushDist = en.d; }
        }
      }

      let maleVillager = null, maleDist = Infinity;
      let prey = null, preyDist = Infinity;
      for (const en of enemies) {
        if (en.e.role === 'villager_m' && en.d < maleDist) { maleDist = en.d; maleVillager = en.e; }
        if (en.e.faction === 'sheep' && en.d < preyDist) { preyDist = en.d; prey = en.e; }
      }

      if (entity.faction === 'goblin') {
        for (const item of enemies) {
          let sup = 0;
          for (const o of enemies) if (o.e.id !== item.e.id && Vec.dist2D(item.e.pos, o.e.pos) < 5.5) sup++;
          const iso = (1 / (1 + sup)) * (1 - Vec.clamp(item.d / 28, 0, 0.85)) + (1 - item.e.hp / item.e.maxHp) * 0.4;
          if (iso > bestIso) { bestIso = iso; isolatedEnemy = item.e; }
        }
      }

      let bestCover = null, bestCoverDist = Infinity;
      let bestWarmth = null, bestWarmthDist = Infinity;
      let bestRock = null, bestRockDist = Infinity;
      let bestStealth = null, bestStealthDist = Infinity, bestStealthScore = Infinity;
      let bestLoot = null, bestLootDist = Infinity;
      let bestGear = null, bestGearDist = Infinity;
      let bestRefuge = null, bestRefugeDist = Infinity, bestRefugeScore = Infinity;
      let bestFood = null, bestFoodDist = Infinity;
      let bestFlammableNearEnemy = null;
      let bestBuildSite = null, bestBuildSiteDist = Infinity;
      let bestMaterial = null, bestMaterialDist = Infinity;
      let bestTower = null, bestTowerDist = Infinity;
      let atSettlement = false;
      let palisade = null;
      let planType = null, planPos = null, planRotation = 0;

      for (const obj of world.smartObjects) {
        if (obj.destroyed) continue;
        const d = Vec.dist2D(entity.pos, obj.pos);
        if (obj.hasTag('Totem') && entity.faction === 'goblin' && d < 14) nearChieftainOrTotem = true;
        if (obj.hasTag('OnFire') && d < 4.5) nearFireThreat = obj;
        if (obj.hasTag('Cover') && !obj.isOnFire && obj.getFreeSlotIndex(entity.id) !== -1 && d < 20 && d < bestCoverDist) {
          bestCover = obj; bestCoverDist = d;
        }
        if (obj.hasTag('Warmth') && obj.getFreeSlotIndex(entity.id) !== -1 && d < 24 && d < bestWarmthDist) {
          bestWarmth = obj; bestWarmthDist = d;
        }
        if (obj.hasTag('Throwable') && obj.charges !== 0 && obj.getFreeSlotIndex(entity.id) !== -1 && d < 22 && d < bestRockDist) {
          bestRock = obj; bestRockDist = d;
        }
        if (obj.hasTag('Stealth') && !obj.isOnFire && obj.getFreeSlotIndex(entity.id) !== -1 && d < 22) {
          const targetD = ambushTarget ? Vec.dist2D(obj.pos, ambushTarget.pos) : Infinity;
          const score = d + targetD * 0.35;
          if (score < bestStealthScore) { bestStealth = obj; bestStealthDist = d; bestStealthScore = score; }
        }
        if (obj.hasTag('Loot') && !obj.isOnFire && obj.getFreeSlotIndex(entity.id) !== -1 && d < 20 && d < bestLootDist) {
          bestLoot = obj; bestLootDist = d;
        }
        if (obj.hasTag('Gear') && !obj.isOnFire && obj.getFreeSlotIndex(entity.id) !== -1 && d < 24 && d < bestGearDist) {
          bestGear = obj; bestGearDist = d;
        }
        if (entity.faction === 'goblin' && !obj.isOnFire && (obj.hasTag('Den') || obj.hasTag('Totem') || obj.hasTag('Cover'))) {
          const refugeScore = d + (obj.hasTag('Cover') ? 5 : 0);
          if (refugeScore < bestRefugeScore) { bestRefugeScore = refugeScore; bestRefuge = obj; bestRefugeDist = d; }
        }
        if (obj.hasTag('Food') && obj.charges > 0 && !obj.isOnFire && obj.getFreeSlotIndex(entity.id) !== -1 && d < 24 && d < bestFoodDist) {
          bestFood = obj; bestFoodDist = d;
        }
        if (entity.faction === 'goblin' && obj.hasTag('Flammable') && !obj.isOnFire && nearestEnemy
          && Vec.dist2D(obj.pos, nearestEnemy.pos) < 8.5 && d < 20) {
          bestFlammableNearEnemy = obj;
        }
        if (obj.buildSite && !obj.destroyed) {
          const own = obj.plannedBy === entity.id || entity.targetId === obj.id;
          if (isEngineerRole(entity.role)) {
            if (obj.getFreeSlotIndex(entity.id) !== -1 && d < bestBuildSiteDist) { bestBuildSite = obj; bestBuildSiteDist = d; }
          } else if (own && d < bestBuildSiteDist) {
            bestBuildSite = obj; bestBuildSiteDist = d;
          }
        }
        if (obj.hasTag('Material') && !obj.isOnFire && obj.charges > 0 && obj.getFreeSlotIndex(entity.id) !== -1 && d < bestMaterialDist) {
          bestMaterial = obj; bestMaterialDist = d;
        }
        if (obj.hasTag('Tower') && !obj.buildSite && !obj.isOnFire && obj.getFreeSlotIndex(entity.id) !== -1 && d < bestTowerDist) {
          bestTower = obj; bestTowerDist = d;
        }
        if (entity.faction === 'goblin' && obj.hasTag('Den') && !obj.buildSite && d < obj.radius + 8) atSettlement = true;
        if (!palisade && !obj.buildSite && obj.type === STRUCTURE.PALISADE) palisade = obj;
      }

      if (!world.campaign && entity.faction === 'goblin' && isEngineerRole(entity.role) && !bestBuildSite && entity.ordersCooldown <= 0) {
        const project = nextBlueprintProject(world, entity.pos);
        if (project) {
          planType = project.type;
          planPos = { x: project.x, z: project.z };
          planRotation = project.rotation;
        }
      }

      const foodDen = entity.faction === 'goblin' && entity.role !== 'spawn' && (bestFood || entity.heldItem === ITEM.RAW_MEAT)
        ? world.findFoodDen(entity.pos) : null;
      const wantsFood = bestFood && foodDen && world.settlementFood < SETTLEMENT_GROWTH.foodCost * 2
        && world.settlementPopulation().hasTownHall;
      const reclaimSlot = entity.faction === 'goblin' && reclaimTarget ? world.findCaptivitySlot(entity.pos) : null;

      const selfInsidePalisade = palisade ? palisadeSignedDistance(palisade.pos, entity.pos) < 0 : false;
      let palisadeBlocksNearestEnemy = false;
      if (palisade && nearestEnemy) {
        const enemyInside = palisadeSignedDistance(palisade.pos, nearestEnemy.pos) < 0;
        palisadeBlocksNearestEnemy = enemyInside !== selfInsidePalisade;
      }
      const palisadeDist = palisade ? Vec.dist2D(entity.pos, palisadeNearestPoint(palisade.pos, entity.pos)) : Infinity;

      return {
        enemies, nearestEnemy, nearestEnemyDist, isolatedEnemy, woundedAlly, leader,
        nearChieftainOrTotem, nearFireThreat, bestCover, bestCoverDist, bestWarmth,
        bestRock, bestStealth, bestStealthDist, ambushTarget, ambushDist, bestLoot, bestLootDist, bestGear, bestGearDist, bestRefuge, bestRefugeDist,
        bestFood, bestFoodDist, foodDen, wantsFood, bestFlammableNearEnemy, palisade, selfInsidePalisade, palisadeBlocksNearestEnemy, palisadeDist,
        buildSite: bestBuildSite, buildSiteDist: bestBuildSiteDist, material: bestMaterial, materialDist: bestMaterialDist,
        tower: bestTower, towerDist: bestTowerDist, laborTarget, atSettlement, planType, planPos, planRotation,
        localAllies, localEnemies, localAllyPower, localEnemyPower,
        reclaimTarget, reclaimSlot, maleVillager, prey, nearestThreat, threatDist, nearestHostage, hostageDist
      };
    }

    static scoreHumanHoldFormation(e, ctx) {
      if (!ctx.leader || ctx.leader.id === e.id) return 0.15;
      const d = Vec.dist2D(e.pos, ctx.leader.pos);
      let s = (ctx.enemies.length > 0 ? 0.52 : 0.44) + (d > 5 ? 0.18 : 0);
      if (ctx.nearestEnemyDist < 4.5) s -= 0.28;
      return Vec.clamp(s, 0, 0.92);
    }
    static scoreHumanDefendCover(e, ctx) {
      if (!ctx.bestCover || ctx.enemies.length === 0 || e.role === 'medic') return 0.04;
      if (ctx.nearestEnemyDist < 3.4) return 0.16;
      return Vec.clamp(0.48 + (1 - Vec.clamp(ctx.bestCoverDist / 20, 0, 0.8)) * 0.36, 0, 0.92);
    }
    static scoreHumanAttackMelee(e, ctx) {
      if (!ctx.nearestEnemy) return 0.02;
      if (ctx.palisadeBlocksNearestEnemy) return 0.02;
      if (ctx.nearestEnemyDist > 16) return 0.18;
      let s = 0.36 + (1 - Vec.clamp(ctx.nearestEnemyDist / 16, 0, 1)) * 0.58;
      if (ctx.localEnemies >= ctx.localAllies + 2) s *= 0.82;
      if (e.hp / e.maxHp < 0.3) s *= 0.72;
      if (e.morale < 25) s *= 0.4;
      return Vec.clamp(s, 0, 0.96);
    }
    static scoreHumanAttackStructure(e, ctx) {
      if (e.faction !== 'human' || isVillagerRole(e.role) || isDevoteeRole(e.role)) return 0;
      if (!ctx.palisade) return 0;
      const separated = Boolean(ctx.nearestEnemy && ctx.palisadeBlocksNearestEnemy);
      // With no visible goblin the war party still marches on a nearby ring.
      const marching = !ctx.nearestEnemy && ctx.palisadeDist < 40;
      if (!separated && !marching) return 0;
      if (ctx.selfInsidePalisade) return 0;
      let s = marching ? 0.66 : 0.86;
      if (e.role === 'leader') s += 0.04;
      if (e.hp / e.maxHp < 0.3) s *= 0.72;
      return Vec.clamp(s, 0, 0.97);
    }

    static scoreHumanTendAlly(e, ctx) {
      if (!ctx.woundedAlly || e.role === 'leader') return 0;
      const base = e.role === 'medic' ? 0.72 : 0.44;
      const pen = ctx.nearestEnemyDist < 4.0 ? 0.45 : 0;
      return Vec.clamp(base + (1 - ctx.woundedAlly.hp / ctx.woundedAlly.maxHp) * 0.4 - pen, 0, 0.96);
    }
    static scoreHumanRetreat(e) {
      const mor = e.morale < 24 ? (1 - e.morale / 24) * 0.85 : 0;
      return Vec.clamp(mor + (e.onFireTimer > 0 ? 0.35 : 0), 0, 0.96);
    }
    static scoreHumanWarmUp(e, ctx) {
      if (ctx.enemies.length > 0 || !ctx.bestWarmth) return 0.04;
      return Vec.clamp(0.44 + (1 - e.morale / e.maxMorale) * 0.42, 0, 0.85);
    }
    static scoreHumanRescue(e, ctx) {
      if (e.role === 'medic' || isVillagerRole(e.role)) return 0;
      if (!ctx.nearestHostage) return 0;
      const h = ctx.nearestHostage;
      let s = 0.78 + (1 - Vec.clamp(ctx.hostageDist / 24, 0, 1)) * 0.14;
      if (h.captive && !h.detained) s += 0.04;
      if (ctx.nearestEnemy) {
        if (ctx.nearestEnemyDist < 6) s -= 0.45;
        else if (ctx.nearestEnemyDist < 11) s -= 0.25;
        else if (ctx.nearestEnemyDist < 16) s -= 0.10;
        if (ctx.localEnemies >= 2) s -= 0.10;
        if (ctx.localEnemies >= ctx.localAllies + 1) s -= 0.12;
      }
      if (e.hp / e.maxHp < 0.35) s -= 0.22;
      return Vec.clamp(s, 0, 0.98);
    }

    static scorePickUpFood(e, ctx) {
      if (e.faction === 'sheep' || roleProfile(e.role).passive || e.heldItem !== ITEM.NONE) return 0;
      if (!ctx.bestFood) return 0;
      const need = 1 - e.hp / e.maxHp;
      if (need < 0.28) return ctx.wantsFood ? 0.65 - ctx.bestFoodDist / 160 : 0;
      return Vec.clamp(0.52 + need * 0.42 - Vec.clamp(ctx.bestFoodDist / 40, 0, 0.18), 0, 0.96);
    }
    static scoreEatFood(e, ctx) {
      if (roleProfile(e.role).passive || !foodForItem(e.heldItem)) return 0;
      if (e.hp / e.maxHp >= 0.92) return 0;
      return Vec.clamp(0.72 + (1 - e.hp / e.maxHp) * 0.26, 0, 0.98);
    }

    static scoreSheepFlee(e, ctx) {
      if (!ctx.nearestThreat) return 0;
      return Vec.clamp(0.7 + (1 - Vec.clamp(ctx.threatDist / 16, 0, 1)) * 0.28, 0, 0.99);
    }
    static scoreWolfHunt(e, ctx) {
      if (!ctx.nearestEnemy) return 0.02;
      const prox = 1 - Vec.clamp(ctx.nearestEnemyDist / 24, 0, 1);
      let s = 0.5 + prox * 0.45;
      if (ctx.nearestEnemy.faction === 'sheep') s += 0.05;
      s *= (0.5 + 0.5 * (e.hp / e.maxHp));
      return Vec.clamp(s, 0, 0.98);
    }
    static scoreVillagerFlee(e, ctx) {
      if (!ctx.nearestEnemy) return 0;
      const threat = 1 - Vec.clamp(ctx.nearestEnemyDist / 20, 0, 1);
      return Vec.clamp(0.45 + threat * 0.55 + (isFemaleVillagerRole(e.role) ? 0.06 : 0), 0, 0.99);
    }
    static scoreMageRetreat(e, ctx) {
      const danger = (ctx.nearestEnemy && ctx.nearestEnemyDist < 12)
        || ctx.nearFireThreat || e.onFireTimer > 0 || e.hp / e.maxHp < 0.35;
      if (!danger) return 0;
      let s = 0.72;
      if (ctx.nearestEnemy && ctx.nearestEnemyDist < 12) s += (1 - ctx.nearestEnemyDist / 12) * 0.24;
      if (e.onFireTimer > 0 || ctx.nearFireThreat) s += 0.18;
      if (e.hp / e.maxHp < 0.35) s += 0.12;
      return Vec.clamp(s, 0, 0.98);
    }
    static scoreMageCastSpell(e, ctx) {
      if (!isElfMageRole(e.role) || e.equipment?.weapon !== ITEM.STAFF) return 0;
      if (!ctx.nearestEnemy) return 0;
      const d = ctx.nearestEnemyDist;
      if (d < 9 || d > e.attackRange) return 0;
      return Vec.clamp(0.78 + (1 - Vec.clamp(d / e.attackRange, 0, 1)) * 0.18, 0, 0.96);
    }
    static scoreMageApproach(e, ctx) {
      if (!ctx.nearestEnemy) return 0;
      if (ctx.nearestEnemyDist <= e.attackRange - 2) return 0;
      return 0.52;
    }
    static scoreGoblinReclaimDevotee(e, ctx) {
      if (e.role === 'spawn' || !ctx.reclaimTarget || !ctx.reclaimSlot) return 0;
      const d = Vec.dist2D(e.pos, ctx.reclaimTarget.pos);
      const lairD = Vec.dist2D(e.pos, ctx.reclaimSlot.obj.pos);
      return Vec.clamp(0.97 + (1 - Vec.clamp(d / 28, 0, 1)) * 0.02 - Vec.clamp(lairD / 40, 0, 0.02), 0, 0.99);
    }
    static scoreGoblinHuntMale(e, ctx) {
      if (!ctx.maleVillager) return 0;
      const d = Vec.dist2D(e.pos, ctx.maleVillager.pos);
      if (d > e.visionRange + 4) return 0;
      return Vec.clamp(0.8 + (1 - Vec.clamp(d / 26, 0, 1)) * 0.14, 0, 0.95);
    }
    static scoreGoblinHuntSheep(e, ctx) {
      if (!ctx.prey) return 0;
      const d = Vec.dist2D(e.pos, ctx.prey.pos);
      if (d > e.visionRange) return 0;
      const hunger = 1 + (1 - e.hp / e.maxHp) * 0.25;
      return Vec.clamp((0.5 + (1 - Vec.clamp(d / 24, 0, 1)) * 0.2) * hunger, 0, 0.82);
    }
    static scoreGoblinFlank(e, ctx) {
      const t = ctx.isolatedEnemy || ctx.nearestEnemy;
      if (!t || !t.hasFreeMeleeSlot(e.id)) return 0.12;
      const courage = this.goblinCourage(e, ctx, t);
      if (courage <= 0.02) return 0.03;
      let s = t.countOccupiedSlots() >= 1 ? 0.78 : 0.50;
      if (e.isStealthed && Vec.dist2D(e.pos, t.pos) < 9) s += 0.2;
      return Vec.clamp(s * courage, 0, 0.95);
    }
    static scoreGoblinMelee(e, ctx) {
      const t = ctx.isolatedEnemy || ctx.nearestEnemy;
      if (!t || !t.hasFreeMeleeSlot(e.id)) return 0.08;
      const courage = this.goblinCourage(e, ctx, t);
      if (courage <= 0.02) return 0.03;
      const prox = 1 - Vec.clamp(Vec.dist2D(e.pos, t.pos) / 20, 0, 1);
      const ambushBonus = e.isStealthed && Vec.dist2D(e.pos, t.pos) < 14 ? 0.35 : 0;
      return Vec.clamp((0.36 + prox * 0.44 + ambushBonus + (e.role === 'chieftain' ? 0.16 : 0)) * courage, 0, 0.96);
    }
    static scoreGoblinThrowRock(e, ctx) {
      const t = ctx.isolatedEnemy || ctx.nearestEnemy;
      if (!t) return 0.02;
      const courage = this.goblinCourage(e, ctx, t);
      if (courage <= 0.02) return 0.02;
      const hasRock = e.heldItem === 'rock';
      if (!hasRock && !ctx.bestRock) return 0.02;
      return Vec.clamp((0.26 + (!t.hasFreeMeleeSlot(e.id) ? 0.56 : 0) + (hasRock ? 0.28 : 0)) * courage, 0, 0.95);
    }
    static scoreGoblinThrowTorch(e, ctx) {
      if (!ctx.bestFlammableNearEnemy) return 0;
      if (e.heldItem !== 'torch' && !ctx.bestWarmth) return 0;
      return Vec.clamp(0.70 + (e.heldItem === 'torch' ? 0.22 : 0), 0, 0.94);
    }
    static scoreGoblinAmbush(e, ctx) {
      if (!ctx.bestStealth || !ctx.ambushTarget || e.role === 'chieftain') return 0;
      if (e.ambushCooldown > 0 || (e.ambushTimer > 0 && e.fsmState !== 'AMBUSH_STEALTH')) return 0;
      const d = ctx.ambushDist;
      if (d < 5.5 || d > 30) return 0;
      const coverToTarget = Vec.dist2D(ctx.bestStealth.pos, ctx.ambushTarget.pos);
      if (ctx.bestStealthDist > 22 || coverToTarget > 28) return 0;
      if (e.isStealthed) {
        if (e.fsmState !== 'AMBUSH_STEALTH' || e.ambushTargetId !== ctx.ambushTarget.id) return 0;
        return d <= 11 ? 0.12 : 0.92;
      }
      return Vec.clamp(0.78 + (1 - Vec.clamp(ctx.bestStealthDist / 18, 0, 0.85)) * 0.18, 0, 0.96);
    }
    static scoreGoblinScavenge(e, ctx) {
      if (!ctx.bestLoot) return 0;
      if (ctx.enemies.length > 0) {
        if (e.role === 'chieftain') return 0;
        if (ctx.nearestEnemyDist < 16) return 0.04;
        return Vec.clamp((e.greed * 0.84 + (1 - Vec.clamp(ctx.bestLootDist / 20, 0, 0.8)) * 0.28) * 0.35, 0, 0.32);
      }
      return Vec.clamp(e.greed * 0.84 + (1 - Vec.clamp(ctx.bestLootDist / 20, 0, 0.8)) * 0.28, 0, 0.94);
    }
    static scoreAttackRanged(e, ctx) {
      const weapon = gearForItem(e.equipment?.weapon);
      if (!weapon?.ranged || !(e.inventory[weapon.ammo] > 0)) return 0;
      const target = ctx.isolatedEnemy || ctx.nearestEnemy;
      if (!target) return 0;
      const d = Vec.dist2D(e.pos, target.pos);
      const onTower = e.fsmState === 'TOWER_GUARD' && ctx.tower && e.reservedSmartObjId === ctx.tower.id;
      const range = weapon.range + (onTower ? TOWER_RANGE_BONUS : 0);
      if (d < (onTower ? 3 : 5) || d > range + 6) return 0;
      let s = 0.74 + (1 - Vec.clamp(Math.abs(d - range * 0.62) / range, 0, 1)) * 0.22;
      if (e.faction === 'goblin' && this.goblinCourage(e, ctx, target) <= 0.02) s *= 0.25;
      return Vec.clamp(s, 0, 0.95);
    }

    static scoreScavengeGear(e, ctx) {
      if (e.faction !== 'goblin' || roleProfile(e.role).passive || !ctx.bestGear) return 0;
      const item = ctx.bestGear.item || ctx.bestGear.type;
      const gear = gearForItem(item);
      if (!gear) return 0;
      if (ctx.enemies.length > 0 && ctx.nearestEnemyDist < 14) return 0;
      let need = 0;
      if (gear.kind === 'weapon' && !e.equipment.weapon) need = 0.3;
      else if (gear.kind === 'offhand' && !e.equipment.shield) need = 0.24;
      else if (gear.kind === 'armor' && !e.equipment.armor) need = 0.24;
      else if (gear.kind === 'ammo') need = 0.12;
      let s = 0.5 + need + (1 - Vec.clamp(ctx.bestGearDist / 24, 0, 0.8)) * 0.2;
      if (gear.casterOnly) s += 0.06;
      return Vec.clamp(s, 0, 0.95);
    }

    static scoreGoblinRegroup(e, ctx) {
      if (!ctx.bestRefuge) return 0;
      if (ctx.bestRefugeDist < 3) {
        if (e.role === 'chieftain') return e.hp < e.maxHp * 0.2 ? 0.42 : 0;
        return e.morale < 58 ? 0.16 : 0;
      }
      if (e.role === 'chieftain') return e.hp < e.maxHp * 0.2 ? 0.42 : 0;
      let p = 0;
      if (e.morale < 38) p += (1 - e.morale / 38) * 0.72;
      if (e.hp / e.maxHp < 0.42) p += 0.24;
      if (ctx.localEnemies > ctx.localAllies + 1) p += 0.20;
      if (e.onFireTimer > 0) p += 0.40;
      if (ctx.nearFireThreat && e.heldItem !== 'torch') p += 0.18;
      if (ctx.atSettlement) p += 0.08;
      if (ctx.nearChieftainOrTotem) p *= 0.22;
      return Vec.clamp(p, 0, 0.86);
    }

    static scoreGoblinTakeUpTrade(e, ctx, world) {
      if (!roleProfile(e.role).canTrainAsEngineer) return 0;
      if (world.engineerCount > 0 || !world.blueprintPending) return 0;
      if (ctx.enemies.length > 0) return 0.1;
      return 0.58;
    }

    static scoreEngineerPlan(e, ctx) {
      if (!isEngineerRole(e.role) || ctx.nearestEnemyDist < 7 || !ctx.planPos) return 0;
      return ctx.planType === STRUCTURE.DEN ? 0.93 : 0.66;
    }

    static scoreEngineerGather(e, ctx) {
      if (!isEngineerRole(e.role) || !ctx.buildSite || materialsMet(ctx.buildSite)) return 0;
      if (ctx.nearestEnemyDist < 6) return 0;
      if ((e.inventory[MATERIAL.WOOD] || 0) > 0) return 0.82;
      return ctx.material ? 0.78 : 0.7;
    }

    static scoreEngineerOrder(e, ctx, world) {
      if (!isEngineerRole(e.role) || !ctx.buildSite || !ctx.laborTarget || e.ordersCooldown > 0) return 0;
      if (ctx.nearestEnemyDist < 9) return 0;
      const def = structureDef(ctx.buildSite.structureType);
      if (!def) return 0;
      // Only count workers that are actually alive and still assigned, and never
      // order more bodies than the site has usable slots.
      const seats = Math.min(def.laborSlots, ctx.buildSite.reservedBy.length);
      const crew = world.liveLaborers(ctx.buildSite).length;
      if (crew >= seats) return 0;
      return materialsMet(ctx.buildSite) ? 0.95 : 0.92;
    }

    static scoreEngineerBuild(e, ctx) {
      if (!isEngineerRole(e.role) || !ctx.buildSite || !materialsMet(ctx.buildSite)) return 0;
      return 0.88;
    }

    static scoreGoblinTowerGuard(e, ctx) {
      if (e.faction !== 'goblin' || !ctx.tower || !ctx.nearestEnemy) return 0;
      const weapon = gearForItem(e.equipment?.weapon);
      if (!weapon?.ranged || !(e.inventory[weapon.ammo] > 0)) return 0;
      const d = Vec.dist2D(ctx.tower.pos, ctx.nearestEnemy.pos);
      if (ctx.nearestEnemyDist < 4 || d > weapon.range + TOWER_RANGE_BONUS) return 0;
      return 0.86;
    }

    static commitAction(entity, action, ctx, world) {
      const prevState = entity.fsmState;
      const next = this.actionToState(action);
      const needsObj = ['DEFEND_COVER', 'WARM_UP', 'AMBUSH_STEALTH', 'SCAVENGE_LOOT', 'SCAVENGE_GEAR', 'PICKUP_FOOD', 'THROW_ROCK', 'THROW_TORCH', 'GOBLIN_REGROUP', 'PLAN_STRUCTURE', 'GATHER_MATERIAL', 'BUILD_STRUCTURE', 'TOWER_GUARD'].includes(next);
      if (!needsObj && entity.reservedSmartObjId !== null) world.releaseEntitySmartObject(entity);
      if (next !== 'ATTACK_MELEE' && next !== 'FLANK_TARGET' && next !== 'RESCUE_HOSTAGE') world.releaseEntityMeleeSlot(entity);
      if (next !== 'CAST_SPELL') entity.castTimer = 0;
      else if (entity.fsmState !== 'CAST_SPELL') entity.castTimer = 1.05;
      if (entity.ordersCooldown <= 0 && (next === 'BUILD_STRUCTURE' || next === 'GATHER_MATERIAL')) {
        entity.ordersCooldown = CONSTRUCTION.orderCooldown;
      }
      entity.fsmState = next;

      if (action === 'ReclaimDevotee' && ctx.reclaimTarget && ctx.reclaimSlot) {
        const target = ctx.reclaimTarget;
        const lair = ctx.reclaimSlot.obj;
        target.captive = true;
        target.captiveBy = entity.id;
        target.detained = false;
        target.homeSmartObjId = lair.id;
        target.homeSlotIdx = lair.reserveSlot(target.id);
        target.fsmState = 'ESCORTED';
        target.needsUrgentAI = true;
        entity.escortTargetId = target.id;
        entity.escortObjId = lair.id;
        entity.escortTimer = 0;
        entity.targetId = target.id;
      } else if (next === 'RESCUE_HOSTAGE' && ctx.nearestHostage) {
        entity.targetId = ctx.nearestHostage.id;
        const escort = (ctx.nearestHostage.captive && !ctx.nearestHostage.detained)
          ? world.getEntityById(ctx.nearestHostage.captiveBy) : null;
        if (escort && escort.alive && entity.claimedSlotOnTargetId !== escort.id) {
          world.releaseEntityMeleeSlot(entity);
          const slot = escort.claimMeleeSlot(entity.id);
          if (slot !== -1) { entity.claimedSlotOnTargetId = escort.id; entity.claimedSlotIdx = slot; }
        }
      } else if (next === 'SHEEP_FLEE' || next === 'VILLAGER_FLEE') {
        const threat = ctx.nearestThreat || ctx.nearestEnemy;
        entity.targetId = threat ? threat.id : null;
      } else if (next === 'CAST_SPELL' || next === 'MAGE_APPROACH' || next === 'MAGE_RETREAT') {
        entity.targetId = ctx.nearestEnemy ? ctx.nearestEnemy.id : null;
      } else if (next === 'ATTACK_RANGED') {
        entity.targetId = (ctx.isolatedEnemy || ctx.nearestEnemy)?.id ?? null;
      } else if (next === 'ATTACK_STRUCTURE' && ctx.palisade) {
        entity.targetId = ctx.palisade.id;
      } else if (next === 'ATTACK_MELEE' || next === 'FLANK_TARGET') {
        let target;
        if (action === 'HuntMale') target = ctx.maleVillager;
        else if (action === 'HuntSheep') target = ctx.prey;
        else target = entity.faction === 'goblin' ? (ctx.isolatedEnemy || ctx.nearestEnemy) : ctx.nearestEnemy;
        if (target) {
          entity.targetId = target.id;
          if (entity.claimedSlotOnTargetId !== target.id) {
            world.releaseEntityMeleeSlot(entity);
            const slot = target.claimMeleeSlot(entity.id);
            if (slot !== -1) { entity.claimedSlotOnTargetId = target.id; entity.claimedSlotIdx = slot; }
          }
        }
      } else if (next === 'DEFEND_COVER' && ctx.bestCover) {
        world.reserveSmartObjectFor(entity, ctx.bestCover);
        entity.targetId = ctx.nearestEnemy ? ctx.nearestEnemy.id : null;
      } else if (next === 'GOBLIN_REGROUP' && ctx.bestRefuge) {
        world.reserveSmartObjectFor(entity, ctx.bestRefuge);
        entity.targetId = ctx.nearestEnemy ? ctx.nearestEnemy.id : null;
      } else if (next === 'WARM_UP' && ctx.bestWarmth) {
        world.reserveSmartObjectFor(entity, ctx.bestWarmth);
      } else if (next === 'AMBUSH_STEALTH' && ctx.bestStealth) {
        world.reserveSmartObjectFor(entity, ctx.bestStealth);
        entity.ambushTargetId = ctx.ambushTarget ? ctx.ambushTarget.id : null;
        if (prevState !== 'AMBUSH_STEALTH') entity.ambushTimer = 0;
        entity.targetId = entity.ambushTargetId;
      } else if (next === 'SCAVENGE_LOOT' && ctx.bestLoot) {
        world.reserveSmartObjectFor(entity, ctx.bestLoot);
      } else if (next === 'SCAVENGE_GEAR' && ctx.bestGear) {
        world.reserveSmartObjectFor(entity, ctx.bestGear);
      } else if (next === 'STORE_FOOD' && ctx.foodDen) {
        entity.targetId = ctx.foodDen.id;
      } else if (next === 'PICKUP_FOOD' && ctx.bestFood) {
        world.reserveSmartObjectFor(entity, ctx.bestFood);
      } else if (next === 'THROW_ROCK') {
        entity.targetId = (ctx.isolatedEnemy || ctx.nearestEnemy)?.id ?? null;
        if (entity.heldItem !== 'rock' && ctx.bestRock) world.reserveSmartObjectFor(entity, ctx.bestRock);
      } else if (next === 'THROW_TORCH') {
        entity.targetId = ctx.bestFlammableNearEnemy ? ctx.bestFlammableNearEnemy.id : null;
        if (entity.heldItem !== 'torch' && ctx.bestWarmth) world.reserveSmartObjectFor(entity, ctx.bestWarmth);
      } else if (next === 'PLAN_STRUCTURE' && ctx.planPos) {
        const site = world.createBuildSite(entity, ctx.planType, ctx.planPos, ctx.planRotation);
        if (site) {
          entity.targetId = site.id;
          world.reserveSmartObjectFor(entity, site);
        }
      } else if (next === 'GATHER_MATERIAL' && ctx.buildSite) {
        entity.targetId = ctx.buildSite.id;
        if (ctx.material) world.reserveSmartObjectFor(entity, ctx.material);
        else world.releaseEntitySmartObject(entity);
      } else if (next === 'BUILD_STRUCTURE' && ctx.buildSite) {
        entity.targetId = ctx.buildSite.id;
        world.reserveSmartObjectFor(entity, ctx.buildSite);
      } else if (next === 'ORDER_LABOR' && ctx.buildSite && ctx.laborTarget) {
        world.orderLabor(entity, ctx.laborTarget, ctx.buildSite);
        entity.targetId = ctx.buildSite.id;
        entity.ordersCooldown = CONSTRUCTION.orderCooldown;
        // Ordering is instantaneous: fall straight back into working the same
        // site so the engineer never idles in an action-only state.
        entity.fsmState = materialsMet(ctx.buildSite) ? 'BUILD_STRUCTURE' : 'GATHER_MATERIAL';
        world.reserveSmartObjectFor(entity, ctx.buildSite);
      } else if (next === 'TOWER_GUARD' && ctx.tower && ctx.nearestEnemy) {
        entity.targetId = ctx.nearestEnemy.id;
        world.reserveSmartObjectFor(entity, ctx.tower);
      } else if (next === 'TAKE_UP_TRADE') {
        world.promoteToEngineer(entity);
      } else if (next === 'TEND_ALLY' && ctx.woundedAlly) {
        entity.targetId = ctx.woundedAlly.id;
      }
    }
  }

  // ==========================================================================

export { UtilityAI };
