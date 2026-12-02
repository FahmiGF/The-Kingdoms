import { startFoothills, placeCampaignBuilding, fellTree } from '../src/campaign.js';
import assert from 'node:assert/strict';
import { Vec } from '../src/core.js';
import { World } from '../src/world.js';
import { NAVIGATION } from '../src/navigation.js';
import { UtilityAI } from '../src/ai.js';
import { ITEM, attackDamageFor } from '../src/items.js';
import {
  MATERIAL, STRUCTURE, STRUCTURE_DEFS, BASE_BLUEPRINT, BASE_SQUARE_HALF,
  blueprintCellBlocked, nextBlueprintProject, structureConfig, CONSTRUCTION, palisadeSignedDistance
} from '../src/structures.js';
import { TERRAIN, TerrainMap } from '../src/terrain.js';
import { scatterNature } from '../src/nature.js';
import { describeSmartObject } from '../src/ui.js';
import { SIM_CONFIG, SETTLEMENT_GROWTH } from '../src/config.js';
import { applyAgeStats } from '../src/lifespan.js';

const STEP = 1 / 60;

function run(world, seconds, onStep = () => {}) {
  for (let i = 0; i < Math.round(seconds / STEP); i++) {
    world.step(STEP);
    onStep(world.vfxEvents);
    world.vfxEvents.length = 0;
  }
}

{
  const world = new World();
  const devotee = world.spawnEntity('human', 'devotee_f', 0, 0);
  const wounded = world.spawnEntity('human', 'leader', 1, 0);
  wounded.hp = 1;
  UtilityAI.evaluate(devotee, world);
  assert.deepEqual(Object.entries(devotee.utilityScores).filter(([, v]) => v > 0), [['Wander', 0.6]]);
  assert.equal(devotee.fsmState, 'WANDER');
}

{
  const world = new World();
  const den = world.addSmartObject(structureConfig(STRUCTURE.DEN, 20, 0));
  world.spawnEntity('goblin', 'raider', 0, 0);
  const devotee = world.spawnEntity('human', 'devotee_f', 2, 0);
  run(world, 15);
  assert.equal(devotee.detained, true, 'an escaped devotee should be escorted back to a den');
  assert.equal(devotee.homeSmartObjId, den.id);
}

{
  let converted = 0;
  let immune = 0;
  for (let i = 0; i < 200; i++) {
    const world = new World();
    world.addSmartObject({ type: 'goblin_den', x: 20, z: 0, radius: 2.2, tags: ['Den'], hp: 240, maxSlots: 3 });
    const goblin = world.spawnEntity('goblin', 'raider', 0, 0);
    const soldier = world.spawnEntity('human', 'soldier_f', 2, 0);
    world.applyDamage(soldier, 999, goblin);
    if (soldier.role === 'devotee_f') {
      converted++;
      const hp = soldier.hp;
      world.applyDamage(soldier, 999, goblin);
      if (soldier.alive && soldier.hp === hp) immune++;
    }
  }
  assert.equal(immune, converted);
  assert.ok(converted > 120, `expected most defeats to convert, got ${converted}/200`);
}

{
  const world = new World();
  world.addSmartObject({ type: 'prison', x: 16, z: 0, radius: 2, tags: ['Prison'], hp: 180, maxSlots: 3 });
  const hostage = world.spawnEntity('human', 'villager_f', 16, 0);
  hostage.captive = true;
  hostage.detained = true;
  const soldier = world.spawnEntity('human', 'soldier', 8, 0);
  world.spawnEntity('human', 'leader', 6, 2);
  [12, 13, 13].forEach((x, i) => world.spawnEntity('goblin', 'raider', x, i === 1 ? 2 : i === 2 ? -2 : 0));

  const states = new Map();
  run(world, 35, () => states.set(soldier.fsmState, (states.get(soldier.fsmState) || 0) + 1));
  assert.ok((states.get('ATTACK_MELEE') || 0) > 0);
  assert.equal(soldier.alive, true);
  assert.equal(hostage.captive, false);
}

{
  const world = new World();
  const sheep = world.spawnEntity('sheep', 'sheep', 2, 0);
  world.applyDamage(sheep, 999);
  const meat = world.smartObjects.find((obj) => obj.type === 'raw_meat');
  assert.ok(meat, 'sheep death should drop raw meat');
  assert.ok(meat.tags.has('Food'));

  const goblin = world.spawnEntity('goblin', 'raider', 0, 0);
  goblin.hp = 18;
  let picked = false;
  let ate = false;
  run(world, 14, (events) => {
    for (const ev of events) {
      if (ev.text === 'PICKED UP RAW MEAT') picked = true;
      if (ev.text.startsWith('ATE RAW MEAT')) ate = true;
    }
  });
  assert.equal(picked, true);
  assert.equal(ate, true);
  assert.equal(meat.charges, 2, 'eating one serving should leave extra meat for hauling');
  assert.ok(goblin.hp > 18, `expected health restored, got ${goblin.hp}`);
}

{
  const world = new World();
  const chief = world.spawnEntity('goblin', 'chieftain', 0, 0);
  world.spawnEntity('wolf', 'wolf', 5, 0);
  UtilityAI.evaluate(chief, world);
  assert.ok(['ATTACK_MELEE', 'FLANK_TARGET'].includes(chief.fsmState), `chieftain should engage wolf, got ${chief.fsmState}`);
}

{
  const world = new World();
  const raider = world.spawnEntity('goblin', 'raider', 0, 0);
  raider.greed = 0.95;
  world.addSmartObject({ type: 'loot', x: 1, z: 0, radius: 0.9, tags: ['Loot'], hp: 40, maxSlots: 2, charges: 1 });
  UtilityAI.evaluate(raider, world);
  assert.equal(raider.fsmState, 'SCAVENGE_LOOT');

  world.spawnEntity('wolf', 'wolf', 5, 0);
  UtilityAI.evaluate(raider, world);
  assert.notEqual(raider.fsmState, 'SCAVENGE_LOOT');
  assert.ok(raider.utilityScores.ScavengeLoot <= 0.04);
}

{
  const world = new World();
  const chief = world.spawnEntity('goblin', 'chieftain', 0, 0);
  world.addSmartObject({ type: 'loot', x: 1, z: 0, radius: 0.9, tags: ['Loot'], hp: 40, maxSlots: 2, charges: 1 });
  world.spawnEntity('wolf', 'wolf', 5, 0);
  UtilityAI.evaluate(chief, world);
  assert.equal(chief.utilityScores.ScavengeLoot, 0);
  assert.ok(['ATTACK_MELEE', 'FLANK_TARGET', 'THROW_ROCK'].includes(chief.fsmState), `chieftain should fight, got ${chief.fsmState}`);
}

{
  const world = new World();
  const mage = world.spawnEntity('human', 'elf_mage_f', 0, 0);
  const goblin = world.spawnEntity('goblin', 'raider', 12, 0);
  goblin.speed = 0;
  UtilityAI.evaluate(mage, world);
  assert.equal(mage.fsmState, 'CAST_SPELL');
  const start = { x: mage.pos.x, z: mage.pos.z };
  let bolts = 0;
  run(world, 1.2, (events) => {
    for (const ev of events) if (ev.type === 'callout' && ev.text === 'ARCANE BOLT') bolts++;
  });
  assert.equal(bolts, 1);
  assert.ok(Math.hypot(mage.pos.x - start.x, mage.pos.z - start.z) < 0.05);
  const spell = world.projectiles.find(p => p.type === 'arcane');
  assert.ok(spell && spell.start.y > 8, 'spell should descend from above');
}

{
  const world = new World();
  const mage = world.spawnEntity('human', 'elf_mage_f', 0, 0);
  const goblin = world.spawnEntity('goblin', 'raider', 5, 0);
  goblin.speed = 0;
  UtilityAI.evaluate(mage, world);
  assert.equal(mage.fsmState, 'MAGE_RETREAT');
  run(world, 1.0);
  assert.ok(mage.pos.x < -1.5, `mage should retreat, x=${mage.pos.x}`);
}

{
  const originalRandom = Math.random;
  try {
    for (const [roll, expectBond] of [[0.2, true], [0.9, false]]) {
      Math.random = () => roll;
      const world = new World();
      for (let n = 0; n < 10; n++) {
        const mage = world.spawnEntity('human', 'elf_mage_f', n * 2, 0);
        const goblin = world.spawnEntity('goblin', 'raider', n * 2 + 1, 0);
        world.applyDamage(mage, 999, goblin);
        if (expectBond) {
          assert.equal(mage.alive, true);
          assert.equal(mage.role, 'devotee_f');
        } else {
          assert.equal(mage.alive, false);
        }
      }
    }
  } finally {
    Math.random = originalRandom;
  }
}

{
  const originalRandom = Math.random;
  try {
    Math.random = () => 0.2;
    const world = new World();
    const den = world.addSmartObject({ type: 'goblin_den', x: 12, z: 0, radius: 2.2, tags: ['Den'], hp: 240, maxSlots: 3 });
    const mage = world.spawnEntity('human', 'elf_mage_f', 0, 0);
    const goblin = world.spawnEntity('goblin', 'raider', 1, 0);
    world.applyDamage(mage, 999, goblin);
    assert.equal(mage.role, 'devotee_f');
    assert.equal(mage.captive, true);
    assert.equal(mage.captiveBy, goblin.id);
    assert.equal(goblin.fsmState, 'ESCORT_CAPTIVE');
    assert.equal(goblin.escortTargetId, mage.id);
    assert.equal(mage.homeSmartObjId, den.id);
    let callouts = [];
    run(world, 12, (events) => {
      for (const ev of events) if (ev.type === 'callout') callouts.push(ev.text);
    });
    assert.ok(callouts.includes('TETHERED'), `expected housing callout, got ${callouts.join(',')}`);
    assert.equal(mage.detained, true);
  } finally {
    Math.random = originalRandom;
  }
}

{
  const world = new World();
  const den = world.addSmartObject({ type: 'goblin_den', x: 12, z: 0, radius: 2.2, tags: ['Den'], hp: 240, maxSlots: 3 });
  const goblin = world.spawnEntity('goblin', 'raider', 6, 0);
  goblin.morale = 5;
  const foe = world.spawnEntity('human', 'soldier', 0, 0);
  foe.equipment = { weapon: null, shield: null, armor: null };
  foe.inventory = {};
  foe.speed = 0;
  UtilityAI.evaluate(goblin, world);
  assert.equal(goblin.fsmState, 'GOBLIN_REGROUP');
  assert.equal(goblin.reservedSmartObjId, den.id);
  const before = Math.hypot(goblin.pos.x - den.pos.x, goblin.pos.z - den.pos.z);
  run(world, 2);
  const after = Math.hypot(goblin.pos.x - den.pos.x, goblin.pos.z - den.pos.z);
  assert.ok(after < before, `goblin should regroup toward den, ${before} -> ${after}`);
  assert.ok(goblin.pos.x > 0, `goblin should not bolt to the map edge, x=${goblin.pos.x}`);
  run(world, 6);
  assert.ok(goblin.morale > 58, `goblin should recover morale at refuge, morale=${goblin.morale}`);
  assert.notEqual(goblin.fsmState, 'GOBLIN_REGROUP');
}

{
  const world = new World();
  const goblin = world.spawnEntity('goblin', 'raider', 0, 0);
  goblin.morale = 5;
  const foe = world.spawnEntity('human', 'soldier', 6, 0);
  foe.equipment = { weapon: null, shield: null, armor: null };
  foe.inventory = {};
  UtilityAI.evaluate(goblin, world);
  assert.notEqual(goblin.fsmState, 'PANIC_FLEE');
  run(world, 2);
  assert.ok(Math.abs(goblin.pos.x) < 29, `no-refuge panic should not reach map edge, x=${goblin.pos.x}`);
}

{
  const world = new World();
  const den = world.addSmartObject({ type: 'goblin_den', x: 20, z: 0, radius: 2.2, tags: ['Den'], hp: 240, maxSlots: 3 });
  const devotee = world.spawnEntity('human', 'devotee_f', 2, 0);
  const goblin = world.spawnEntity('goblin', 'raider', 0, 0);
  UtilityAI.evaluate(goblin, world);
  assert.equal(goblin.fsmState, 'ESCORT_CAPTIVE');
  assert.equal(devotee.captive, true);
  assert.equal(devotee.homeSmartObjId, den.id);
  let callouts = [];
  run(world, 12, (events) => {
    for (const ev of events) if (ev.type === 'callout') callouts.push(ev.text);
  });
  assert.ok(callouts.includes('TETHERED'), `expected direct escort, got ${callouts.join(',')}`);
  assert.equal(devotee.detained, true);
}

{
  const world = new World();
  const young = world.spawnEntity('goblin', 'spawn', 0, 0);
  assert.equal(young.growthTimer, 75);
  young.growthTimer = 0.1;
  let callouts = [];
  run(world, 0.2, (events) => {
    for (const ev of events) if (ev.type === 'callout') callouts.push(ev.text);
  });
  assert.equal(young.role, 'raider');
  assert.equal(young.growthTimer, 0);
  assert.equal(young.ageStage, 'young');
  assert.ok(young.maxHp < 58);
  assert.equal(young.hp, young.maxHp);
  assert.ok(young.attackDamage < 11);
  assert.ok(callouts.includes('GREW UP!'), `expected growth callout, got ${callouts.join(',')}`);
}

{
  const originalRandom = Math.random;
  try {
    Math.random = () => 0.1;
    const world = new World();
    const goblin = world.spawnEntity('goblin', 'raider', 0, 0);
    assert.deepEqual(goblin.equipment, { weapon: null, shield: null, armor: null });
    assert.deepEqual(goblin.inventory, {});
    const soldier = world.spawnEntity('human', 'soldier', 5, 0);
    assert.equal(soldier.equipment.shield, ITEM.SHIELD);
    assert.equal(soldier.equipment.armor, ITEM.ARMOR);
    assert.equal(soldier.equipment.weapon, ITEM.SWORD);
    assert.equal(soldier.inventory[ITEM.SWORD], 1);
  } finally {
    Math.random = originalRandom;
  }
}

{
  const originalRandom = Math.random;
  try {
    const rolls = [0.1, 0.1, 0.5, 0.99];
    Math.random = () => rolls.shift() ?? 0;
    const world = new World();
    const soldier = world.spawnEntity('human', 'soldier', 0, 0);
    assert.equal(soldier.equipment.weapon, ITEM.BOW);
    assert.equal(soldier.inventory[ITEM.ARROW], 12);
  } finally {
    Math.random = originalRandom;
  }
}

{
  const originalRandom = Math.random;
  try {
    const rolls = [0.1, 0.1, 0.5, 0.99];
    Math.random = () => rolls.shift() ?? 0;
    const world = new World();
    const soldier = world.spawnEntity('human', 'soldier', 0, 0);
    world.applyDamage(soldier, 999);
    const dropped = world.smartObjects.map((o) => o.item).filter(Boolean);
    assert.ok(dropped.includes(ITEM.BOW), `missing bow drop, got ${dropped.join(',')}`);
    assert.ok(dropped.includes(ITEM.SHIELD), `missing shield drop, got ${dropped.join(',')}`);
    assert.ok(dropped.includes(ITEM.ARMOR), `missing armor drop, got ${dropped.join(',')}`);
    assert.ok(dropped.includes(ITEM.ARROW), `missing arrow drop, got ${dropped.join(',')}`);
  } finally {
    Math.random = originalRandom;
  }
}

{
  const world = new World();
  const sword = world.addSmartObject({ type: ITEM.SWORD, x: 1, z: 0, radius: 0.65, tags: ['Gear', 'weapon'], hp: 30, maxSlots: 1, charges: 1 });
  sword.item = ITEM.SWORD; sword.count = 1;
  const goblin = world.spawnEntity('goblin', 'raider', 0, 0);
  UtilityAI.evaluate(goblin, world);
  assert.equal(goblin.fsmState, 'SCAVENGE_GEAR');
  let equipped = false;
  run(world, 1.2, (events) => {
    for (const ev of events) if (ev.text === 'EQUIPPED SWORD') equipped = true;
  });
  assert.equal(equipped, true);
  assert.equal(goblin.equipment.weapon, ITEM.SWORD);
  assert.equal(attackDamageFor(goblin), 17);
}

{
  const world = new World();
  const mage = world.spawnEntity('human', 'elf_mage_f', 30, 0);
  assert.equal(mage.equipment.weapon, ITEM.STAFF);
  const staff = world.addSmartObject({ type: ITEM.STAFF, x: 1, z: 0, radius: 0.65, tags: ['Gear', 'weapon'], hp: 30, maxSlots: 1, charges: 1 });
  staff.item = ITEM.STAFF; staff.count = 1;
  const goblin = world.spawnEntity('goblin', 'raider', 0, 0);
  run(world, 1.2);
  assert.equal(goblin.equipment.weapon, ITEM.STAFF, 'goblin should scavenge a staff as a melee weapon');
  assert.equal(UtilityAI.scoreMageCastSpell(goblin, UtilityAI.gatherContext(goblin, world)), 0, 'goblin must not cast with a staff');
}

{
  const world = new World();
  const goblin = world.spawnEntity('goblin', 'raider', 0, 0);
  goblin.equipment.weapon = ITEM.BOW;
  goblin.inventory[ITEM.ARROW] = 2;
  world.spawnEntity('human', 'villager_m', 10, 0);
  UtilityAI.evaluate(goblin, world);
  assert.equal(goblin.fsmState, 'ATTACK_RANGED');
  goblin.attackCooldown = 0;
  world.executeFSM(goblin, 0.05);
  assert.equal(goblin.inventory[ITEM.ARROW], 1);
  assert.ok(world.projectiles.some((p) => p.type === 'arrow'), 'bow should fire an arrow projectile');
}

{
  const world = new World();
  const armored = world.spawnEntity('human', 'soldier', 0, 0);
  const bare = world.spawnEntity('human', 'soldier', 5, 0);
  bare.equipment = { weapon: null, shield: null, armor: null };
  bare.inventory = {};
  world.applyDamage(armored, 20);
  world.applyDamage(bare, 20);
  assert.ok(armored.hp > bare.hp, `gear should reduce damage, got ${armored.hp} vs ${bare.hp}`);
}

{
  const world = new World();
  const grass = world.addSmartObject({ type: 'tall_grass', x: 1, z: 0, radius: 2.7, tags: ['Stealth', 'Flammable'], hp: 85, maxSlots: 3 });
  const goblin = world.spawnEntity('goblin', 'raider', 0, 0);
  UtilityAI.evaluate(goblin, world);
  assert.equal(goblin.utilityScores.AmbushStealth, 0);
  assert.notEqual(goblin.fsmState, 'AMBUSH_STEALTH');
  let ambushed = false;
  run(world, 4, () => { if (goblin.fsmState === 'AMBUSH_STEALTH') ambushed = true; });
  assert.equal(ambushed, false, 'goblins should not idle in tall grass without a target');
  assert.equal(goblin.isStealthed, false);
  assert.equal(grass.reservedBy.filter(Boolean).length, 0);
}

{
  const world = new World();
  const grass = world.addSmartObject({ type: 'tall_grass', x: 1, z: 0, radius: 2.7, tags: ['Stealth', 'Flammable'], hp: 85, maxSlots: 3 });
  const goblin = world.spawnEntity('goblin', 'raider', 0, 0);
  const target = world.spawnEntity('human', 'villager_m', 20, 0);
  target.speed = 0;
  UtilityAI.evaluate(goblin, world);
  assert.equal(goblin.fsmState, 'AMBUSH_STEALTH');
  assert.equal(goblin.ambushTargetId, target.id);
  run(world, 1.5);
  assert.equal(goblin.isStealthed, true, 'goblin should settle into the grass and wait');
  assert.equal(goblin.fsmState, 'AMBUSH_STEALTH');
  assert.ok(Vec.dist2D(goblin.pos, grass.pos) < 3, `goblin should stay at the grass, dist=${Vec.dist2D(goblin.pos, grass.pos)}`);

  target.pos.x = goblin.pos.x + 2;
  world.step(STEP);
  assert.equal(goblin.fsmState, 'ATTACK_MELEE', 'goblin should spring the ambush when target closes');
  assert.equal(goblin.targetId, target.id);
  assert.equal(goblin.isStealthed, true, 'ambush bonus should still be armed until the first hit');
  let ambushHit = false;
  run(world, 0.5, (events) => {
    for (const ev of events) if (ev.text === 'AMBUSH!') ambushHit = true;
  });
  assert.equal(ambushHit, true);
}

{
  const world = new World();
  world.addSmartObject({ type: 'tall_grass', x: 1, z: 0, radius: 2.7, tags: ['Stealth', 'Flammable'], hp: 85, maxSlots: 3 });
  const goblin = world.spawnEntity('goblin', 'raider', 0, 0);
  const target = world.spawnEntity('human', 'villager_m', 20, 0);
  run(world, 1.5);
  assert.equal(goblin.isStealthed, true);
  goblin.ambushTimer = 0.05;
  run(world, 0.2);
  assert.equal(goblin.isStealthed, false, 'goblin should abandon a stale ambush');
  assert.ok(goblin.ambushCooldown > 0);
  assert.notEqual(goblin.fsmState, 'AMBUSH_STEALTH');
}

{
  const originalRandom = Math.random;
  try {
    Math.random = () => 0.2;
    const world = new World();
    const goblin = world.spawnEntity('goblin', 'raider', 0, 0);
    const soldier = world.spawnEntity('human', 'soldier_f', 2, 0);
    world.applyDamage(soldier, 999, goblin);
    assert.equal(soldier.role, 'devotee_f');
    assert.deepEqual(soldier.equipment, { weapon: null, shield: null, armor: null });
    assert.equal(soldier.inventory[ITEM.SWORD] || 0, 0);
    assert.equal(soldier.inventory[ITEM.SHIELD] || 0, 0);
    assert.equal(soldier.inventory[ITEM.ARMOR] || 0, 0);
    assert.ok(world.vfxEvents.some((ev) => ev.text === 'DROPPED GEAR!'));
    const dropped = world.smartObjects.map((o) => o.item).filter(Boolean);
    assert.ok(dropped.includes(ITEM.SWORD), `missing dropped sword, got ${dropped.join(',')}`);
    assert.ok(dropped.includes(ITEM.SHIELD), `missing dropped shield, got ${dropped.join(',')}`);
    assert.ok(dropped.includes(ITEM.ARMOR), `missing dropped armor, got ${dropped.join(',')}`);
    run(world, 2);
    assert.equal(goblin.equipment.weapon, ITEM.SWORD, 'goblin should scavenge gear dropped by the transformed soldier');
  } finally {
    Math.random = originalRandom;
  }
}

{
  const world = new World();
  const engineer = world.spawnEntity('goblin', 'goblin_engineer', 0, 0);
  assert.equal(engineer.equipment.weapon, ITEM.HAMMER);
  world.addSmartObject({ type: 'tree', x: 4, z: 0, radius: 1.2, tags: ['Material', 'Forest'], hp: 40, maxSlots: 2, charges: 24 });
  UtilityAI.evaluate(engineer, world);
  assert.equal(engineer.fsmState, 'PLAN_STRUCTURE');
  const site = world.getSmartObjectById(engineer.targetId);
  assert.ok(site?.buildSite, 'engineer should mark a build site');
  assert.equal(site.structureType, STRUCTURE.DEN, 'engineer should build a den first');
  run(world, 45);
  const den = world.smartObjects.find((o) => o.type === STRUCTURE.DEN && !o.buildSite);
  assert.ok(den, 'engineer should finish the settlement den');
  assert.notEqual(engineer.targetId, site.id, 'engineer should move on to the next project');
}

{
  const world = new World();
  const engineer = world.spawnEntity('goblin', 'goblin_engineer', 0, 0);
  const site = world.createBuildSite(engineer, STRUCTURE.WALL, { x: 6, z: 0 });
  site.materialsDelivered[MATERIAL.WOOD] = 8;
  const raider = world.spawnEntity('goblin', 'raider', 4, 0);
  UtilityAI.evaluate(engineer, world);
  assert.equal(engineer.fsmState, 'BUILD_STRUCTURE', 'engineer should order labor and keep working the site');
  assert.equal(engineer.targetId, site.id);
  assert.equal(raider.fsmState, 'BUILD_STRUCTURE');
  assert.equal(raider.reservedSmartObjId, site.id);
}

{
  const world = new World();
  const engineer = world.spawnEntity('goblin', 'goblin_engineer', 0, 0);
  const conscript = world.spawnEntity('goblin', 'raider', 3, 0);
  UtilityAI.evaluate(engineer, world);
  const site = world.getSmartObjectById(engineer.targetId);
  site.materialsDelivered[MATERIAL.WOOD] = site.materialsRequired[MATERIAL.WOOD];
  engineer.fsmState = 'WANDER';
  engineer.reservedSmartObjId = null;
  engineer.reservedSlotIdx = -1;
  engineer.needsUrgentAI = true;

  run(world, 0.6);
  assert.notEqual(engineer.fsmState, 'ORDER_LABOR', 'ordering labor must never latch the engineer');
  assert.equal(conscript.fsmState, 'BUILD_STRUCTURE', 'an ordered goblin must stay on the site');
  assert.equal(conscript.buildOrderSiteId, site.id);
  assert.ok(site.reservedBy.includes(engineer.id), 'the engineer keeps a slot on the site');
  assert.ok(site.reservedBy.includes(conscript.id), 'the conscript keeps a slot on the site');

  run(world, 25);
  assert.ok(
    world.smartObjects.some((o) => o.type === STRUCTURE.DEN && !o.buildSite),
    'the shared crew should finish the den'
  );
  assert.notEqual(conscript.buildOrderSiteId, site.id, 'finishing the site clears the stale work order');
}

{
  const world = new World();
  const engineer = world.spawnEntity('goblin', 'goblin_engineer', 0, 0);
  const site = world.createBuildSite(engineer, STRUCTURE.WALL, { x: 5, z: 0 });
  site.materialsDelivered[MATERIAL.WOOD] = 8;
  site.reservedBy.fill(4242);
  const extra = world.spawnEntity('goblin', 'raider', 3, 0);
  assert.equal(world.orderLabor(engineer, extra, site), false, 'a full site should refuse new labor');
  assert.notEqual(extra.fsmState, 'BUILD_STRUCTURE', 'a refused worker should not be sent to a full site');
  site.laborers.push(999999);
  assert.equal(world.liveLaborers(site).length, 0, 'dead or detached laborers are pruned from the crew');
}

{
  const world = new World();
  const engineer = world.spawnEntity('goblin', 'goblin_engineer', 0, 0);
  const site = world.createBuildSite(engineer, STRUCTURE.WALL, { x: 5, z: 0 });
  site.materialsDelivered[MATERIAL.WOOD] = 8;
  engineer.targetId = site.id;
  engineer.fsmState = 'ORDER_LABOR';
  world.step(0.2);
  assert.equal(engineer.fsmState, 'BUILD_STRUCTURE', 'a stale ORDER_LABOR state must recover into building');
}

{
  const world = new World();
  const den = world.addSmartObject(structureConfig(STRUCTURE.DEN, 0, 0));
  const engineer = world.spawnEntity('goblin', 'goblin_engineer', 2, 0);
  const worker = world.spawnEntity('human', 'devotee_m', 1, 1);
  worker.captive = true;
  worker.detained = true;
  worker.homeSmartObjId = den.id;
  worker.homeSlotIdx = den.reserveSlot(worker.id);
  world.houseCaptive(worker, den);
  worker.laborCooldown = 0;
  const site = world.createBuildSite(engineer, STRUCTURE.WALL, { x: -4, z: 0 });
  site.materialsDelivered[MATERIAL.WOOD] = 8;

  UtilityAI.evaluate(engineer, world);
  assert.equal(worker.fsmState, 'BUILD_STRUCTURE', 'a housed captive should be drafted straight out of its cell');
  assert.equal(worker.detained, false, 'the drafted prisoner must be allowed to leave the cell');
  assert.equal(worker.homeSmartObjId, den.id, 'forced labor must not steal the prisoner home');

  run(world, 20);
  assert.ok(site.destroyed, 'the drafted prisoner should finish the work');
  assert.equal(worker.captive, true);
  assert.equal(worker.detained, true, 'the prisoner should be escorted back into the cell');
  assert.ok(
    Math.hypot(worker.pos.x - den.pos.x, worker.pos.z - den.pos.z) < den.radius + 6.5,
    'the prisoner should end up back at the den'
  );
}

{
  const world = new World();
  const den = world.addSmartObject(structureConfig(STRUCTURE.DEN, 0, 0));
  const engineer = world.spawnEntity('goblin', 'goblin_engineer', 2, 0);
  const worker = world.spawnEntity('human', 'devotee_m', 1, 1);
  worker.captive = true;
  worker.homeSmartObjId = den.id;
  worker.homeSlotIdx = den.reserveSlot(worker.id);
  world.houseCaptive(worker, den);
  worker.laborCooldown = 0;
  const siteA = world.createBuildSite(engineer, STRUCTURE.WALL, { x: -5, z: 0 });
  const siteB = world.createBuildSite(engineer, STRUCTURE.WALL, { x: -5, z: 3 });
  siteA.materialsDelivered[MATERIAL.WOOD] = 8;
  siteB.materialsDelivered[MATERIAL.WOOD] = 8;
  world.orderLabor(engineer, worker, siteB);
  world.completeStructure(siteA);
  assert.equal(worker.buildOrderSiteId, siteB.id, 'finishing another site must not pull the worker off its job');
  assert.equal(worker.detained, false, 'a working prisoner stays out of the cell');
}

{
  const originalRandom = Math.random;
  try {
    Math.random = () => 0.1;
    const world = new World();
    const engineer = world.spawnEntity('goblin', 'goblin_engineer', 0, 0);
    const site = world.createBuildSite(engineer, STRUCTURE.WALL, { x: 5, z: 0 });
    site.materialsDelivered[MATERIAL.WOOD] = 8;
    const male = world.spawnEntity('human', 'villager_m', 2, 0);
    world.applyDamage(male, 999, engineer);
    assert.equal(male.role, 'devotee_m');
    assert.equal(male.captiveBy, engineer.id);
    run(world, 3);
    assert.equal(male.fsmState, 'BUILD_STRUCTURE', 'drafted male devotee should work the build site');
  } finally {
    Math.random = originalRandom;
  }
}

{
  const world = new World();
  const tower = world.addSmartObject({ type: STRUCTURE.TOWER, x: 0, z: 0, radius: 1.15, tags: ['Structure', 'Cover', 'Tower'], hp: 165, maxSlots: 2 });
  const archer = world.spawnEntity('goblin', 'raider', 0, 0);
  archer.equipment.weapon = ITEM.BOW;
  archer.inventory[ITEM.ARROW] = 12;
  const enemy = world.spawnEntity('human', 'soldier', 19, 0);
  enemy.speed = 0;
  enemy.attackDamage = 0;
  UtilityAI.evaluate(archer, world);
  assert.equal(archer.fsmState, 'TOWER_GUARD');
  assert.equal(archer.reservedSmartObjId, tower.id);
  const hp = enemy.hp;
  run(world, 2);
  assert.ok(enemy.hp < hp, 'tower guard should hit a target beyond normal bow range');
}

{
  assert.equal(STRUCTURE_DEFS.barricade, undefined);
  assert.equal(STRUCTURE_DEFS.oil_barrel, undefined);
  assert.equal(STRUCTURE_DEFS.dry_grass, undefined);
  assert.ok(STRUCTURE_DEFS[STRUCTURE.WALL]);
  assert.ok(STRUCTURE_DEFS[STRUCTURE.TOWER]);
}

{
  const world = new World();
  const revision = world.terrain.revision;
  world.terrain.paint(8, 0, TERRAIN.WATER, 3.5);
  assert.equal(world.terrain.typeAt(8, 0), TERRAIN.WATER);
  assert.equal(world.getTerrainHeight(8, 0), 0);
  assert.equal(world.terrain.costAt(8, 0), 7);
  assert.ok(world.terrain.revision > revision, 'terrain paint should invalidate renderer cache');
  world.settlementAnchor = { x: 0, z: 0 };
  const wetCell = { type: STRUCTURE.WALL, x: 8, z: 0, rotation: 0 };
  assert.equal(blueprintCellBlocked(world, wetCell, world.settlementAnchor), false, 'the palisade should never leave a gap over water');
  const outsideCell = { type: STRUCTURE.WALL, x: world.bounds, z: 0, rotation: 0 };
  assert.equal(blueprintCellBlocked(world, outsideCell, world.settlementAnchor), true, 'cells outside the world should be skipped');
}

{
  const a = new TerrainMap(24, 34);
  const b = new TerrainMap(24, 34);
  assert.deepEqual(a.tiles, b.tiles, 'terrain generation should be deterministic for a seed');
  assert.deepEqual(Array.from(a.heights), Array.from(b.heights));
  b.configure({ seed: 4242 });
  assert.ok(a.tiles.some((tile, i) => tile !== b.tiles[i]), 'a new seed should reshape the terrain');
  const kinds = new Set(a.tiles);
  assert.ok(kinds.size >= 2, 'procedural terrain should mix terrain types');
  assert.ok(kinds.has(TERRAIN.GRASS), 'procedural terrain should include grass');
  assert.ok(a.heightAt(0, 0) >= 0, 'terrain height should never be negative');
}

{
  const world = new World();
  const empty = scatterNature(world, { density: 0 });
  assert.equal(empty, 0, 'zero density should scatter nothing');
  const count = scatterNature(world, { density: 1, seed: 7 });
  assert.ok(count > 0, 'nonzero density should populate nature');
  assert.equal(world.smartObjects.length, count, 'every scattered object should be placed once');
  assert.ok(world.smartObjects.every((o) => ['tree', 'tall_grass', 'rocks'].includes(o.type)));
}

{
  const worldA = new World();
  const worldB = new World();
  const countA = scatterNature(worldA, { density: 1, seed: 99 });
  const countB = scatterNature(worldB, { density: 1, seed: 99 });
  assert.equal(countA, countB, 'nature scatter should be deterministic for a seed');
  assert.deepEqual(
    worldA.smartObjects.map((o) => [o.type, o.pos.x.toFixed(2), o.pos.z.toFixed(2)]),
    worldB.smartObjects.map((o) => [o.type, o.pos.x.toFixed(2), o.pos.z.toFixed(2)])
  );
}

{
  const world = new World();
  const den = world.addSmartObject(structureConfig(STRUCTURE.DEN, 0, 0));
  scatterNature(world, { density: 2, seed: 3 });
  const tooClose = world.smartObjects.some((o) => o.id !== den.id
    && Math.hypot(o.pos.x - den.pos.x, o.pos.z - den.pos.z) < o.radius + den.radius + 1);
  assert.equal(tooClose, false, 'scatter should keep clearance from existing structures');
}

{
  assert.equal(BASE_BLUEPRINT.length, 7);
  const [denLevel, hallLevel, farmLevel, prisonLevel, palisadeLevel, towerLevel, expansionLevel] = BASE_BLUEPRINT;
  assert.equal(denLevel.cells[0].type, STRUCTURE.DEN);
  assert.equal(hallLevel.cells[0].type, STRUCTURE.TOWN_HALL);
  assert.equal(farmLevel.cells[0].type, STRUCTURE.FARM);
  assert.equal(prisonLevel.cells[0].type, STRUCTURE.PRISON);
  assert.equal(palisadeLevel.cells.length, 1, 'the palisade should be a single structure');
  assert.equal(palisadeLevel.cells[0].type, STRUCTURE.PALISADE);
  assert.equal(palisadeLevel.cells[0].x, 0);
  assert.equal(palisadeLevel.cells[0].z, 0);
  const palisadeDef = STRUCTURE_DEFS[STRUCTURE.PALISADE];
  assert.ok(palisadeDef, 'the palisade should live in the structure catalog');
  assert.ok(palisadeDef.tags.includes('Palisade'));
  assert.ok(palisadeDef.tags.includes('Gate'));
  assert.ok(palisadeDef.laborSlots >= 4, 'the palisade should accept several workers at once');
  assert.equal(towerLevel.cells.length, 4, 'towers should flank both gates');
  assert.ok(
    towerLevel.cells.every((c) => Math.abs(c.z) < BASE_SQUARE_HALF && Math.abs(c.z) > BASE_SQUARE_HALF - 3),
    'towers should sit just inside the wall line'
  );
  assert.deepEqual(expansionLevel.cells.map(cell => cell.type), [STRUCTURE.DEN, STRUCTURE.HUT]);
}

{
  const world = new World();
  world.addSmartObject(structureConfig(STRUCTURE.DEN, 0, 0));
  world.settlementAnchor = { x: 0, z: 0 };
  for (const type of [STRUCTURE.TOWN_HALL, STRUCTURE.FARM]) {
    const project = nextBlueprintProject(world, { x: 0, z: 0 });
    assert.equal(project.type, type);
    world.addSmartObject(structureConfig(type, project.x, project.z, project.rotation));
  }
  assert.equal(nextBlueprintProject(world, { x: 0, z: 0 }).type, STRUCTURE.PRISON);
  world.addSmartObject(structureConfig(STRUCTURE.PRISON, 5.5, 4));
  const palisadeProject = nextBlueprintProject(world, { x: 0, z: 0 });
  assert.equal(palisadeProject.type, STRUCTURE.PALISADE, 'level 5 should queue one palisade ring');
  assert.equal(palisadeProject.level, 5);
  const palisade = world.addSmartObject(structureConfig(palisadeProject.type, palisadeProject.x, palisadeProject.z, palisadeProject.rotation));

  let project = nextBlueprintProject(world, { x: 0, z: 0 });
  assert.equal(project.type, STRUCTURE.TOWER, 'level 6 should queue the gate towers');
  let guard = 0;
  while (project && project.level === 6 && guard++ < 10) {
    world.addSmartObject(structureConfig(project.type, project.x, project.z, project.rotation));
    project = nextBlueprintProject(world, { x: 0, z: 0 });
  }
  const expansion = new Set();
  while (project?.level === 7) {
    expansion.add(project.type);
    world.addSmartObject(structureConfig(project.type, project.x, project.z, project.rotation));
    project = nextBlueprintProject(world, { x: 0, z: 0 });
  }
  assert.deepEqual(expansion, new Set([STRUCTURE.DEN, STRUCTURE.HUT]));
  assert.equal(project, null);

  world.removeSmartObject(palisade);
  const rebuild = nextBlueprintProject(world, { x: 0, z: 0 });
  assert.equal(rebuild.type, STRUCTURE.PALISADE, 'a destroyed palisade should re-queue for rebuilding');
}

{
  const world = new World();
  const engineerA = world.spawnEntity('goblin', 'goblin_engineer', 0, 0);
  const engineerB = world.spawnEntity('goblin', 'goblin_engineer', 2, 0);
  UtilityAI.evaluate(engineerA, world);
  assert.equal(engineerA.fsmState, 'PLAN_STRUCTURE');
  const denSite = world.getSmartObjectById(engineerA.targetId);
  assert.ok(denSite?.buildSite);
  assert.equal(denSite.structureType, STRUCTURE.DEN, 'the first project should anchor the base with a den');
  UtilityAI.evaluate(engineerB, world);
  assert.equal(engineerB.targetId, denSite.id, 'a second engineer should join the same project');
  assert.notEqual(engineerB.fsmState, 'PLAN_STRUCTURE');
}

{
  const world = new World();
  world.settlementAnchor = { x: 0, z: 0 };
  world.addSmartObject(structureConfig(STRUCTURE.DEN, 0, 0));
  world.addSmartObject(structureConfig(STRUCTURE.PRISON, 5.5, 4));
  world.addSmartObject(structureConfig(STRUCTURE.TOWN_HALL, -5.5, 4));
  world.addSmartObject(structureConfig(STRUCTURE.FARM, 5.5, -4));
  const engineers = [
    world.spawnEntity('goblin', 'goblin_engineer', 0, 0),
    world.spawnEntity('goblin', 'goblin_engineer', 2, 0),
    world.spawnEntity('goblin', 'goblin_engineer', 4, 0)
  ];
  for (const e of engineers) UtilityAI.evaluate(e, world);
  const site = world.getSmartObjectById(engineers[0].targetId);
  assert.equal(site.structureType, STRUCTURE.PALISADE, 'level 5 should be one shared palisade project');
  assert.ok(engineers.every((e) => e.targetId === site.id), 'every engineer should pile onto the same site');

  site.materialsDelivered[MATERIAL.WOOD] = site.materialsRequired[MATERIAL.WOOD];
  for (const e of engineers) {
    world.reserveSmartObjectFor(e, site);
    e.targetId = site.id;
    e.fsmState = 'BUILD_STRUCTURE';
    e.pos = { ...site.getSlotWorldPos(e.reservedSlotIdx), y: 0 };
  }
  const before = site.workDone;
  world.updateConstruction(1);
  assert.ok(
    Math.abs((site.workDone - before) - 3 * 1.35 * CONSTRUCTION.workMultiplier) < 1e-9,
    'three engineers should advance the same structure together'
  );
}

{
  const world = new World();
  const palisade = world.addSmartObject(structureConfig(STRUCTURE.PALISADE, 0, 0));
  assert.equal(world.palisadeStructure(), palisade);
  const human = world.spawnEntity('human', 'soldier', 0, 20);
  human.equipment.weapon = ITEM.SWORD;
  assert.equal(world.blockingPalisade(human), palisade);
  for (let i = 0; i < 600; i++) world.moveToward(human, { x: 0, z: 0 }, STEP);
  assert.ok(
    palisadeSignedDistance(palisade.pos, human.pos) >= 0,
    'hostiles should be blocked outside the palisade, even at the gate'
  );
  const goblin = world.spawnEntity('goblin', 'raider', 0, 20);
  assert.equal(world.blockingPalisade(goblin), null, 'goblins may pass the gate line');
  for (let i = 0; i < 900; i++) world.moveToward(goblin, { x: 0, z: 0 }, STEP);
  assert.ok(
    palisadeSignedDistance(palisade.pos, goblin.pos) < -0.05,
    'goblins should walk through the gate into the base'
  );
}

{
  const world = new World();
  const palisade = world.addSmartObject(structureConfig(STRUCTURE.PALISADE, 0, 0));
  palisade.hp = 200;
  const goblin = world.spawnEntity('goblin', 'raider', 0, 0);
  goblin.speed = 0;
  goblin.attackDamage = 0;
  const soldier = world.spawnEntity('human', 'soldier', 14, 0);
  soldier.equipment.weapon = ITEM.SWORD;
  UtilityAI.evaluate(soldier, world);
  assert.equal(soldier.fsmState, 'ATTACK_STRUCTURE', 'humans should siege the palisade instead of pushing at it');
  assert.equal(soldier.targetId, palisade.id);
  const hp = palisade.hp;
  run(world, 4);
  assert.ok(palisade.hp < hp, 'the siege should damage the palisade');

  world.damageSmartObject(palisade, 9999, soldier);
  assert.equal(world.palisadeStructure(), null, 'the palisade should break when destroyed');
  assert.equal(world.blockingPalisade(soldier), null, 'a breached palisade no longer blocks anyone');
}

{
  const world = new World();
  const wall = world.addSmartObject(structureConfig(STRUCTURE.PALISADE, 0, 0));
  const goblin = world.spawnEntity('goblin', 'raider', 12.6, 0);
  const human = world.spawnEntity('human', 'soldier', 0, 12.6);
  human.equipment.weapon = ITEM.SWORD;
  assert.equal(
    world.palisadeStepBlocked(goblin, wall, { x: 12.6, z: 0 }, { x: 11.6, z: 0 }),
    true,
    'goblins cannot cross the wall itself'
  );
  assert.equal(
    world.palisadeStepBlocked(goblin, wall, { x: 0, z: 12.6 }, { x: 0, z: 11.6 }),
    false,
    'goblins may cross inside a gate opening'
  );
  assert.equal(
    world.palisadeStepBlocked(human, wall, { x: 0, z: 12.6 }, { x: 0, z: 11.6 }),
    true,
    'the gates are closed to hostiles'
  );
  assert.equal(
    world.palisadeStepBlocked(human, wall, { x: 12.6, z: 0 }, { x: 11.6, z: 0 }),
    true,
    'hostiles cannot cross the wall either'
  );
}

{
  const world = new World();
  const wall = world.addSmartObject(structureConfig(STRUCTURE.PALISADE, 0, 0));
  const goblin = world.spawnEntity('goblin', 'raider', -16, 5);
  for (let i = 0; i < 2400; i++) world.moveToward(goblin, { x: 0, z: 0 }, STEP);
  assert.ok(
    palisadeSignedDistance(wall.pos, goblin.pos) < 0,
    'a goblin must walk around the ring to a gate instead of clipping the wall'
  );
}

{
  const world = new World();
  const wall = world.addSmartObject(structureConfig(STRUCTURE.PALISADE, 0, 0));
  const goblin = world.spawnEntity('goblin', 'raider', 0, 10.8);
  goblin.speed = 0;
  const soldier = world.spawnEntity('human', 'soldier', 0, 13.2);
  soldier.equipment.weapon = ITEM.SWORD;
  const hp = goblin.hp;
  run(world, 5);
  assert.equal(goblin.hp, hp, 'melee cannot reach through the palisade');
  assert.equal(soldier.fsmState, 'ATTACK_STRUCTURE', 'a blocked soldier should switch to the wall');
  assert.ok(wall.hp < wall.maxHp, 'the siege should chip the palisade');
}

{
  const world = new World();
  world.addSmartObject(structureConfig(STRUCTURE.PALISADE, 0, 0));
  const soldier = world.spawnEntity('human', 'soldier', 0, 38);
  soldier.equipment.weapon = ITEM.SWORD;
  UtilityAI.evaluate(soldier, world);
  assert.equal(
    soldier.fsmState,
    'ATTACK_STRUCTURE',
    'soldiers with no visible goblin should still march on a nearby ring'
  );
}

{
  const world = new World();
  assert.ok(world.bounds >= 48, 'the playable map should be roomier');
  assert.ok(world.terrain.size >= 32, 'the terrain grid should grow with the map');
  assert.ok(Number.isFinite(world.getTerrainHeight(world.bounds - 2, 0)));
  assert.equal(SIM_CONFIG.yearsPerMinute, 4, 'aging should default to 4 years per minute');
}

{
  const world = new World();
  const wall = world.addSmartObject(structureConfig(STRUCTURE.PALISADE, 0, 0));
  const intact = describeSmartObject(wall, world);
  assert.equal(intact.damaged, false);
  assert.ok(!intact.bars.some((bar) => bar.label === 'Integrity'), 'full-health structures hide integrity');
  world.damageSmartObject(wall, 120, null);
  const hurt = describeSmartObject(wall, world);
  assert.equal(hurt.damaged, true);
  assert.ok(hurt.bars.some((bar) => bar.label === 'Integrity'), 'damaged structures show hit points');
}

{
  const world = new World();
  const palisade = world.addSmartObject(structureConfig(STRUCTURE.PALISADE, 0, 0));
  const den = world.addSmartObject(structureConfig(STRUCTURE.DEN, 4, 0));
  const goblin = world.spawnEntity('goblin', 'raider', 0, 18);
  const devotee = world.spawnEntity('human', 'devotee_f', 0, 20);
  devotee.captive = true;
  devotee.captiveBy = goblin.id;
  devotee.detained = false;
  devotee.homeSmartObjId = den.id;
  devotee.homeSlotIdx = den.reserveSlot(devotee.id);
  goblin.escortTargetId = devotee.id;
  goblin.escortObjId = den.id;
  goblin.escortTimer = 0;
  goblin.targetId = devotee.id;
  goblin.fsmState = 'ESCORT_CAPTIVE';

  assert.equal(world.blockingPalisade(devotee), null, 'an escorted devotee passes the gate');
  run(world, 30);
  assert.ok(
    palisadeSignedDistance(palisade.pos, devotee.pos) < 0,
    'an escorted devotee should be dragged through the gate and housed inside'
  );
  assert.equal(devotee.detained, true, 'the escort should end with the devotee housed in the den');
}

{
  const world = new World();
  const engineer = world.spawnEntity('goblin', 'goblin_engineer', 0, 0);
  UtilityAI.evaluate(engineer, world);
  const denSite = world.getSmartObjectById(engineer.targetId);
  assert.ok(denSite?.buildSite, 'engineer should found the settlement with a den');
  const raider = world.spawnEntity('goblin', 'raider', 3, 0);
  world.refreshSettlementStatus();
  UtilityAI.evaluate(raider, world);
  assert.equal(raider.role, 'raider', 'no succession while an engineer still lives');
  world.removeEntity(engineer);
  world.refreshSettlementStatus();
  assert.equal(world.engineerCount, 0);
  assert.equal(world.blueprintPending, true, 'an open build site should keep the blueprint pending');
  UtilityAI.evaluate(raider, world);
  assert.equal(raider.role, 'goblin_engineer', 'a raider should take up the trade when no engineer remains');
  assert.equal(raider.equipment.weapon, ITEM.HAMMER, 'the new engineer should receive a hammer');
  assert.equal(world.engineerCount, 1);
  UtilityAI.evaluate(raider, world);
  assert.equal(raider.fsmState, 'GATHER_MATERIAL', 'the new engineer should resume the orphaned site');
  assert.equal(raider.targetId, denSite.id);
}

{
  const world = new World();
  const raider = world.spawnEntity('goblin', 'raider', 0, 0);
  world.refreshSettlementStatus();
  assert.equal(world.blueprintPending, false, 'no succession before a settlement exists');
  UtilityAI.evaluate(raider, world);
  assert.equal(raider.role, 'raider', 'raiders should not become engineers without a settlement');
}

{
  const world = new World();
  const engineer = world.spawnEntity('goblin', 'goblin_engineer', 0, 0);
  const site = world.createBuildSite(engineer, STRUCTURE.WALL, { x: 5, z: 0 });
  world.addSmartObject({ type: 'tree', x: 2, z: 0, radius: 1.2, tags: ['Material', 'Forest'], hp: 40, maxSlots: 2, charges: 24 });
  world.reserveSmartObjectFor(engineer, site);
  engineer.targetId = site.id;
  engineer.fsmState = 'GATHER_MATERIAL';
  let maxCarried = 0;
  for (let i = 0; i < Math.round(5 / STEP); i++) {
    world.step(STEP);
    world.vfxEvents.length = 0;
    maxCarried = Math.max(maxCarried, engineer.inventory[MATERIAL.WOOD] || 0);
  }
  assert.ok(maxCarried >= CONSTRUCTION.carryCapacity, `gatherers should haul a batch, carried ${maxCarried}`);
  assert.ok(
    (site.materialsDelivered[MATERIAL.WOOD] || 0) >= CONSTRUCTION.carryCapacity,
    'the hauled batch should reach the build site in one trip'
  );
}

{
  const world = new World();
  const engineer = world.spawnEntity('goblin', 'goblin_engineer', 0, 0);
  const site = world.createBuildSite(engineer, STRUCTURE.WALL, { x: 3, z: 0 });
  site.materialsDelivered[MATERIAL.WOOD] = 8;
  world.reserveSmartObjectFor(engineer, site);
  engineer.targetId = site.id;
  engineer.fsmState = 'BUILD_STRUCTURE';
  engineer.pos = { ...site.getSlotWorldPos(engineer.reservedSlotIdx), y: 0 };
  world.updateConstruction(1);
  assert.ok(
    Math.abs(site.workDone - 1.35 * CONSTRUCTION.workMultiplier) < 1e-9,
    'construction should advance at the tuned builder rate'
  );
}

{
  const world = new World();
  const planner = world.spawnEntity('goblin', 'goblin_engineer', 0, 0);
  const site = world.createBuildSite(planner, STRUCTURE.WALL, { x: 6, z: 0 });
  world.removeEntity(planner);
  const rescuer = world.spawnEntity('goblin', 'goblin_engineer', 3, 0);
  UtilityAI.evaluate(rescuer, world);
  assert.equal(rescuer.targetId, site.id, 'engineers should adopt sites orphaned by a dead planner');
}

{
  const world = new World();
  world.addSmartObject({ type: STRUCTURE.DEN, x: 0, z: 0, radius: 2.2, tags: ['Den'], hp: 130, maxSlots: 8 });
  const goblin = world.spawnEntity('goblin', 'raider', 3, 0);
  const ctx = UtilityAI.gatherContext(goblin, world);
  assert.equal(ctx.atSettlement, true, 'settlement should be visible to goblin decisions');
  goblin.morale = 30;
  run(world, 1);
  assert.ok(goblin.morale > 30, 'settlement should steadily restore goblin morale');
}

{
  const world = new World();
  const engineer = world.spawnEntity('goblin', 'goblin_engineer', 0, 0);
  const site = world.createBuildSite(engineer, STRUCTURE.WALL, { x: 6, z: 0 });
  world.reserveSmartObjectFor(engineer, site);
  const info = describeSmartObject(site, world);
  assert.match(info.title, /Under Construction/);
  assert.equal(info.phase, 'GATHER');
  assert.match(info.materials, /Wood 0\/8/);
  assert.equal(info.bars.length, 3);
  assert.ok(info.slots.startsWith('1/'));
  site.materialsDelivered[MATERIAL.WOOD] = 8;
  assert.equal(describeSmartObject(site, world).phase, 'BUILD');
  const wall = world.addSmartObject({ type: STRUCTURE.WALL, x: 9, z: 0, radius: 1.35, tags: ['Structure', 'Cover'], hp: 140 });
  const built = describeSmartObject(wall, world);
  assert.equal(built.title, 'Timber Wall');
  assert.equal(built.phase, 'COMPLETE');
  assert.ok(built.badges.some(([text]) => text === 'Cover'));
}

{
  const world = new World();
  const human = world.spawnEntity('human', 'villager_m', 0, 0);
  const goblin = world.spawnEntity('goblin', 'raider', 4, 0);
  const elf = world.spawnEntity('human', 'elf_mage_f', 8, 0);
  assert.equal(human.maxAgeYears, 60);
  assert.equal(goblin.maxAgeYears, 13);
  assert.equal(elf.maxAgeYears, 1000);
}

{
  const world = new World();
  const goblin = world.spawnEntity('goblin', 'raider', 0, 0);
  goblin.ageYears = goblin.maxAgeYears - 0.01;
  const callouts = [];
  run(world, 0.2, (events) => {
    for (const ev of events) if (ev.type === 'callout') callouts.push(ev.text);
  });
  assert.equal(goblin.alive, false, 'goblin should die of old age');
  assert.ok(callouts.includes('DIED OF AGE'), `expected age death callout, got ${callouts.join(',')}`);
}

{
  const world = new World();
  const goblin = world.spawnEntity('goblin', 'raider', 0, 0);
  const baseHp = goblin.baseStats.maxHp;
  const baseSpeed = goblin.baseStats.speed;
  goblin.ageYears = goblin.maxAgeYears * 0.95;
  applyAgeStats(goblin);
  assert.equal(goblin.ageStage, 'ancient');
  assert.ok(goblin.maxHp < baseHp, 'old goblin should lose max HP');
  assert.ok(goblin.speed < baseSpeed, 'old goblin should slow down');
}

{
  const world = new World();
  world.addSmartObject(structureConfig(STRUCTURE.DEN, 0, 0));
  world.addSmartObject(structureConfig(STRUCTURE.TOWN_HALL, -5, 0));
  world.addSmartObject(structureConfig(STRUCTURE.FARM, 5, 0));
  world.spawnEntity('goblin', 'raider', 0, 2);

  const growthEvents = [];
  run(world, 49.9, events => growthEvents.push(...events.filter(event => event.text === 'NEW GOBLIN')));
  assert.equal(world.settlementFood, 9);
  assert.equal(world.settlementPopulation().population, 1);
  run(world, 0.2, events => growthEvents.push(...events.filter(event => event.text === 'NEW GOBLIN')));
  const young = world.entities.filter(entity => entity.role === 'spawn');
  assert.equal(young.length, 1, 'one goblin should arrive when the farm produces the tenth Food');
  assert.ok(Vec.dist2D(young[0].pos, { x: 0, z: 0 }) < 1, 'the young goblin should appear at the den');
  assert.equal(world.settlementFood, 0);
  assert.equal(growthEvents.length, 1);
  assert.equal(world.entities.some(entity => entity.faction === 'human'), false);
  run(world, 80);
  assert.equal(young[0].role, 'raider', 'young goblins should still grow into adults');
}

{
  const world = new World();
  const sourceDen = world.addSmartObject(structureConfig(STRUCTURE.DEN, 0, 0));
  world.addSmartObject(structureConfig(STRUCTURE.DEN, 8, 0));
  const adult = world.spawnEntity('goblin', 'raider', 0, 2);
  const site = world.createBuildSite(adult, STRUCTURE.TOWN_HALL, { x: -5, z: 0 });
  const { interval, foodCost } = SETTLEMENT_GROWTH;
  world.settlementFood = foodCost * 3;
  world.updateSettlement(interval);
  assert.equal(world.settlementPopulation().capacity, 0, 'an unfinished Town Hall grants no capacity');
  assert.equal(world.settlementFood, 30);
  assert.match(describeSmartObject(sourceDen, world).growth, /Town Hall/);
  world.completeStructure(site);
  assert.equal(world.settlementPopulation().capacity, 14);

  while (world.settlementPopulation().population < 13) world.spawnEntity('goblin', 'raider', 0, 2);
  world.updateSettlement(interval);
  assert.equal(world.settlementPopulation().population, 14, 'simultaneous dens must share the final vacancy');
  assert.equal(world.settlementFood, 20, 'a den should pay only when it adds a goblin');

  const hut = world.addSmartObject(structureConfig(STRUCTURE.HUT, 0, 6));
  assert.equal(world.settlementPopulation().capacity, 17);
  world.updateSettlement(interval);
  assert.equal(world.settlementFood, 0);
  assert.equal(world.settlementPopulation().population, 16);

  world.removeSmartObject(hut);
  world.settlementFood = 30;
  world.updateSettlement(interval);
  assert.equal(world.settlementPopulation().population, 16, 'losing housing freezes growth while over capacity');
  assert.equal(world.settlementFood, 30);
  world.removeSmartObject(world.smartObjects.find(obj => obj.type === STRUCTURE.TOWN_HALL));
  assert.equal(world.settlementPopulation().capacity, 0);
  world.clearMap();
  assert.equal(world.settlementFood, 0);
}

{
  const world = new World();
  world.addSmartObject(structureConfig(STRUCTURE.DEN, 0, 0));
  world.addSmartObject(structureConfig(STRUCTURE.TOWN_HALL, 0, 4));
  world.addSmartObject({ type: ITEM.RAW_MEAT, x: 8, z: 0, tags: ['Food'], charges: 1 });
  const goblin = world.spawnEntity('goblin', 'raider', 5, 0);
  run(world, 10);
  assert.equal(world.settlementFood, 1, 'a healthy goblin should bring meat to the den');
  assert.equal(goblin.heldItem, ITEM.NONE);
}

{
  const world = new World();
  const ring = world.addSmartObject(structureConfig(STRUCTURE.PALISADE, 0.8, -2.1));
  const target = { x: 0.8, z: -2.1 };
  const soldier = world.spawnEntity('human', 'soldier', 0, 19);
  const start = { ...soldier.pos };
  const outside = { x: 19, z: -2 };
  assert.equal(world.computePath(start, target, false), null);
  assert.equal(world.moveToward(soldier, target, STEP), false);
  assert.equal(soldier.navigation.state, NAVIGATION.BLOCKED);
  assert.deepEqual(soldier.pos, start, 'an unreachable goal must not trigger direct movement');
  const outsidePath = world.computePath(start, outside, false);
  assert.ok(outsidePath, 'a route that stays outside the same ring should still exist');
  let previous = start;
  for (const waypoint of outsidePath) {
    assert.equal(world.palisadeStepBlocked(soldier, ring, previous, waypoint), false);
    previous = waypoint;
  }
  world.removeSmartObject(ring);
  for (let i = 0; i < 600; i++) world.moveToward(soldier, target, STEP);
  assert.equal(soldier.navigation.state, NAVIGATION.ARRIVED, 'removing the wall should invalidate cached failure');
}

{
  const world = new World();
  const wall = world.addSmartObject(structureConfig(STRUCTURE.WALL, 0, 0, Math.PI / 2));
  const goblin = world.spawnEntity('goblin', 'raider', -5, 0);
  const goal = { x: 5, z: 0 };
  assert.equal(world.navigationStepBlocked(goblin, goblin.pos, goal), true, 'the rotated timber wall blocks the short line');
  for (let i = 0; i < 300; i++) world.moveToward(goblin, goal, STEP);
  assert.equal(goblin.navigation.state, NAVIGATION.ARRIVED, 'waypoints should take the goblin around the timber wall');
  world.removeSmartObject(wall);
  assert.equal(world.navigationStepBlocked(goblin, { x: -5, z: 0 }, goal), false);
}

{
  const world = new World();
  const goblin = world.spawnEntity('goblin', 'raider', 43, 42);
  goblin.wanderTarget = { x: 46, z: 42 };
  run(world, 1);
  assert.ok(goblin.pos.x > 44, 'spawn and movement should use the same bounds as the map');
}

{
  const world = new World();
  startFoothills(world);
  assert.equal(world.settlementPopulation().capacity, 10);
  assert.equal(placeCampaignBuilding(world, STRUCTURE.DEN, { x: 8, z: 8 }), 'Insufficient Food or Timber');
  assert.equal(placeCampaignBuilding(world, STRUCTURE.FARM, { x: -4, z: 0 }), 'Choose open ground');
  assert.equal(world.campaign.timber, 40);
  assert.equal(placeCampaignBuilding(world, STRUCTURE.FARM, { x: 0, z: 6 }), 'Construction started');
  assert.equal(world.campaign.timber, 20);
  assert.match(placeCampaignBuilding(world, STRUCTURE.FARM, { x: 9, z: 6 }), /free adult/);
  run(world, 9);
  assert.equal(world.smartObjects.some(o => o.type === STRUCTURE.FARM), false);
  run(world, 10);
  assert.ok(world.smartObjects.some(o => o.type === STRUCTURE.FARM));
  const tree = world.addSmartObject({ type: 'tree', x: 10, z: -7, charges: 12 });
  fellTree(world, tree);
  fellTree(world, tree);
  assert.equal(world.campaign.timber, 32);
  run(world, 12);
  assert.equal(world.settlementPopulation().population, 2);
  assert.ok(world.entities.find(e => e.role === 'spawn').growthTimer > 43);
}

{
  const world = new World();
  startFoothills(world);
  const worker = world.entities[0];
  const boar = world.entities.find(e => e.role === 'boar');
  boar.pos = { ...worker.pos };
  world.killEntity(boar, worker, 'hunt');
  run(world, 15);
  assert.equal(world.settlementFood, 28, 'a delivered boar yields 18 Food');
}

for (const [farms, meat, population, food] of [[1, 0, 2, 2], [3, 36, 3, 52]]) {
  const world = new World();
  startFoothills(world);
  world.settlementFood = meat;
  for (let i = 0; i < farms; i++) world.addSmartObject(structureConfig(STRUCTURE.FARM, 10 + 5*i, 0));
  for (let i = 0; i < 60; i++) world.updateSettlement(1);
  assert.equal(world.settlementPopulation().population, population);
  assert.equal(world.settlementFood, food);
}

{
  const world = new World();
  const ally = world.spawnEntity('goblin', 'raider', 0, -3);
  const levy = world.spawnEntity('human', 'soldier', 0, -3);
  const end = { x: 0, z: 3 };
  for (let i = 0; i < 50; i++) {
    const gate = world.addSmartObject(structureConfig(STRUCTURE.GATE, 0, 0, 0));
    assert.equal(world.navigationStepBlocked(ally, ally.pos, end), false);
    assert.equal(world.navigationStepBlocked(levy, levy.pos, end), true);
    world.removeSmartObject(gate);
    assert.equal(world.navigationStepBlocked(levy, levy.pos, end), false);
  }
}

console.log('all scenarios passed');
