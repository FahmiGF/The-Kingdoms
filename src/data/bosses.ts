export const bosses = {
  korvin: {name:'Iron-Marshal Korvin', faction:'Humans', role:'Siege Juggernaut', trait:'Iron Bulwark', body:'Heavy Knight', color:0xe4ad6b, motto:'Walls crumble, crowns shatter—only iron endures! Crush them beneath our steel!'},
  aurelia: {name:'Arch-Spirit Aurelia', faction:'Spirits', role:'Astral Mage', trait:'Ethereal Mirror', body:'High Archmage', color:0x9cbfff, motto:'Mortal greed stains the ley-lines! Gaze upon the astral storm and be unmade!'},
  malakor: {name:'Malakor, The Ashen Overlord', faction:'Demons', role:'Rift Berserker', trait:'Blood-Fueled Fury', body:'Malakor, the Ashen Overlord', color:0xff6238, motto:'Your eras of stone and steel end in ash! I am the Rift—kneel or burn!'},
  batu: {name:'Khan Batu, Storm-Rider', faction:'Steppe Nomads', role:'Cavalry Warlord', trait:'Unstoppable Stampede', body:'Horse Archer', color:0xffce71, motto:'Outrun the wind if you can! The steppe claims all who stand in its path!'},
  borin: {name:'High Thane Borin', faction:'Dwarves', role:'Runic Engineer', trait:'Runic Forge-Shield', body:'Ironclad Thane', color:0x76d1aa, motto:'Our stone has stood for a thousand winters—your blades will break before I do!'},
  morvath: {name:'Lich-King Morvath', faction:'Undead Legion', role:'Death Necromancer', trait:'Harvest of Souls', body:'Necromancer', color:0xad84ec, motto:'Every soldier you send only swells my ranks! Rise, my endless legion!'},
  ignis: {name:'Ignis-Drakon, Scaled Tyrant', faction:'Draconic Order', role:'Sky-Tyrant', trait:'Sovereign of Skies', body:'Wyvern Knight', color:0xff852e, motto:'Insects crawling in the dirt! Look up and witness the sky itself catch fire!'}
};
export const waveBoss = n => ['batu','borin','morvath','ignis'][(Math.floor(n/5)-1)%4];
export function crownBoss(s,unit,id){
  const boss=bosses[id];
  Object.assign(unit,{boss:true,bossId:id,title:boss.name,maxHP:unit.hp*4,hp:unit.hp*4,traitAt:s.time+({korvin:20,morvath:15}[id]||12)});
  s.bossUntil=s.time+180;
  return unit;
}
