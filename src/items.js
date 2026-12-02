export const ITEM = Object.freeze({
  NONE: 'none',
  ROCK: 'rock',
  TORCH: 'torch',
  LOOT: 'loot',
  RAW_MEAT: 'raw_meat',
  SWORD: 'sword',
  SPEAR: 'spear',
  BOW: 'bow',
  ARROW: 'arrow',
  SHIELD: 'shield',
  ARMOR: 'armor',
  STAFF: 'staff',
  HAMMER: 'hammer',
  WOOD: 'wood'
});

export const GEAR = Object.freeze({
  [ITEM.SWORD]: Object.freeze({ label: 'Sword', kind: 'weapon', damage: 6, range: 0, cooldown: 0.82 }),
  [ITEM.SPEAR]: Object.freeze({ label: 'Spear', kind: 'weapon', damage: 4, range: 1.2, cooldown: 1.05 }),
  [ITEM.BOW]: Object.freeze({ label: 'Bow', kind: 'weapon', damage: 7, range: 14, cooldown: 1.45, ranged: true, ammo: ITEM.ARROW, ammoCount: 12 }),
  [ITEM.ARROW]: Object.freeze({ label: 'Arrows', kind: 'ammo' }),
  [ITEM.SHIELD]: Object.freeze({ label: 'Shield', kind: 'offhand', armor: 2 }),
  [ITEM.ARMOR]: Object.freeze({ label: 'Armor', kind: 'armor', armor: 3 }),
  [ITEM.STAFF]: Object.freeze({ label: 'Staff', kind: 'weapon', damage: 10, range: 0, cooldown: 1.15, casterOnly: true }),
  [ITEM.HAMMER]: Object.freeze({ label: 'Hammer', kind: 'weapon', damage: 9, range: 0, cooldown: 0.9, tool: true })
});

export const FOOD = Object.freeze({
  [ITEM.RAW_MEAT]: Object.freeze({ heal: 26, morale: 7, label: 'Raw meat' })
});

export function foodForItem(item) {
  return FOOD[item] || null;
}

export function foodDropFor(victim) {
  if (victim.role === 'boar') return { item: ITEM.RAW_MEAT, tags: ['Food', 'RawMeat', 'BoarMeat'], charges: 1 };
  if (victim.faction !== 'sheep') return null;
  return { item: ITEM.RAW_MEAT, tags: ['Food', 'RawMeat'], charges: 3 };
}

export function gearForItem(item) {
  return GEAR[item] || null;
}

export function isGearItem(item) {
  const gear = gearForItem(item);
  return Boolean(gear) && gear.kind !== 'ammo';
}

export function addInventory(entity, item, count = 1) {
  if (!entity || item === ITEM.NONE || count <= 0) return 0;
  entity.inventory[item] = (entity.inventory[item] || 0) + count;
  return entity.inventory[item];
}

export function equipItem(entity, item) {
  const gear = gearForItem(item);
  if (!gear || gear.kind === 'ammo') return false;
  addInventory(entity, item, 1);
  if (gear.kind === 'weapon') entity.equipment.weapon = item;
  else if (gear.kind === 'offhand') entity.equipment.shield = item;
  else if (gear.kind === 'armor') entity.equipment.armor = item;
  return true;
}

export function attackDamageFor(entity) {
  const gear = gearForItem(entity.equipment?.weapon);
  return entity.attackDamage + (gear?.damage || 0);
}

export function attackRangeFor(entity) {
  const gear = gearForItem(entity.equipment?.weapon);
  return entity.attackRange + (gear?.range || 0);
}

export function armorBonusFor(entity) {
  const eq = entity.equipment || {};
  return (gearForItem(eq.shield)?.armor || 0) + (gearForItem(eq.armor)?.armor || 0);
}

export function gearDropsFor(entity) {
  const seen = new Set();
  const drops = [];
  const eq = entity.equipment || {};
  const equipped = [eq.weapon, eq.shield, eq.armor];
  for (const item of equipped) {
    if (!gearForItem(item) || seen.has(item)) continue;
    seen.add(item);
    drops.push({ item, count: 1 });
  }
  for (const [item, count] of Object.entries(entity.inventory || {})) {
    if (!gearForItem(item) || seen.has(item) || count <= 0) continue;
    seen.add(item);
    drops.push({ item, count });
  }
  return drops;
}
