export const counterBonus=1.65;
export const counters={spear:'cavalry',cavalry:'archer',archer:'infantry'};
export const classes=[
  ['spear',/Spear|Halberd|Pikeman/],['cavalry',/Knight|Lancer|Rider|Mounted|Horse/],
  ['archer',/Archer|Crossbow|Slinger|Bone Archer/],['infantry',/Militia|Raider|Swordsman|Guard|Warrior|Barbarian/]
] as const;
export const callIns={
  reinforcements:{label:'Reinforce',cost:3,count:3,unit:'Militia'},
  barrage:{label:'Barrage',cost:5,radius:3,damage:75}
};
export const veteranThresholds=[3,7,12];
