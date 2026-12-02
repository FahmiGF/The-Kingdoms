import { ITEM } from './items.js';

export const ROLE = Object.freeze({
  VILLAGER_M: 'villager_m',
  VILLAGER_F: 'villager_f',
  SOLDIER: 'soldier',
  SOLDIER_F: 'soldier_f',
  MEDIC: 'medic',
  LEADER: 'leader',
  RAIDER: 'raider',
  CHIEFTAIN: 'chieftain',
  GOBLIN_ENGINEER: 'goblin_engineer',
  DEVOTEE: 'devotee_f',
  DEVOTEE_M: 'devotee_m',
  ELF_MAGE_F: 'elf_mage_f',
  SPAWN: 'spawn',
  SHEEP: 'sheep',
  WOLF: 'wolf'
});

export const isFemaleVillagerRole = r => r === 'villager_f';
export const isFemaleSoldierRole = r => r === 'soldier_f';
export const isElfMageRole = r => r === 'elf_mage_f';
export const isDevoteeRole = r => r === 'devotee_f' || r === 'devotee_m';
export const isEngineerRole = r => r === 'goblin_engineer';
export const isLaborerRole = r => r === 'devotee_m';
export const isVillagerRole = r => r === 'villager_m' || isFemaleVillagerRole(r);
export const isHostageRole = r => isVillagerRole(r) || isFemaleSoldierRole(r) || isElfMageRole(r) || isDevoteeRole(r);
export function bondFemale(e) {
    if (!isFemaleVillagerRole(e.role) && !isFemaleSoldierRole(e.role) && !isElfMageRole(e.role)) return;
    e.originRole = e.role;
    e.role = 'devotee_f';
    e.bonded = true;
    e.name = e.name.replace(/^(Woman|Mage) /, 'Bonded ');
    e.morale = Math.min(e.morale, 38);
    e.needsUrgentAI = true;
  }
export function convertToLaborer(e) {
    e.originRole = e.role;
    e.role = 'devotee_m';
    e.bonded = true;
    e.name = e.name.replace(/^(Man|Capt\.) /, 'Bonded ');
    e.gender = 'male';
    e.morale = Math.min(e.morale, 34);
    e.needsUrgentAI = true;
  }

export const ROLE_PROFILES = Object.freeze({
  default: Object.freeze({}),
  [ROLE.VILLAGER_F]: Object.freeze({ hostileToGoblins: false }),
  [ROLE.DEVOTEE]: Object.freeze({
    passive: true,
    reclaimable: true,
    hostileToGoblins: false,
    rescue: false,
    tend: false,
    formation: false
  }),
  [ROLE.SPAWN]: Object.freeze({ growInto: ROLE.RAIDER, growTime: 75 }),
  [ROLE.RAIDER]: Object.freeze({ canTrainAsEngineer: true }),
  [ROLE.GOBLIN_ENGINEER]: Object.freeze({ loadout: Object.freeze({ shield: ITEM.SHIELD, weapon: ITEM.HAMMER }) }),
  [ROLE.DEVOTEE_M]: Object.freeze({
    passive: true,
    laborer: true,
    hostileToGoblins: false,
    rescue: false,
    tend: false,
    formation: false
  }),
  [ROLE.SOLDIER]: Object.freeze({
    loadout: Object.freeze({ shield: ITEM.SHIELD, armor: ITEM.ARMOR, weaponChance: 0.82, weapons: [ITEM.SWORD, ITEM.SPEAR, ITEM.BOW] })
  }),
  [ROLE.SOLDIER_F]: Object.freeze({
    loadout: Object.freeze({ shield: ITEM.SHIELD, armor: ITEM.ARMOR, weaponChance: 0.82, weapons: [ITEM.SWORD, ITEM.SPEAR, ITEM.BOW] })
  }),
  [ROLE.LEADER]: Object.freeze({
    loadout: Object.freeze({ shield: ITEM.SHIELD, armor: ITEM.ARMOR, weapon: ITEM.SWORD })
  }),
  [ROLE.ELF_MAGE_F]: Object.freeze({
    loadout: Object.freeze({ weapon: ITEM.STAFF })
  })
});

export function roleProfile(role) {
  return ROLE_PROFILES[role] || ROLE_PROFILES.default;
}
