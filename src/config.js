export const SIM_CONFIG = {
  yearsPerMinute: 4,
  ageRate: 1,
  ageEffectsEnabled: true,
  lifespans: {
    human: 60,
    goblin: 13,
    elf: 1000
  },
  startAgeYears: {
    human: [18, 45],
    goblin: [2, 5],
    elf: [180, 420]
  }
};

export function setSimSetting(key, value) {
  if (key in SIM_CONFIG) SIM_CONFIG[key] = value;
}

export const SETTLEMENT_GROWTH = Object.freeze({ foodCost: 10, interval: 30 });
