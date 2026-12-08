import {solid} from './NavGrid.ts';
import {neighbors,seaCell} from './SeaNavGrid.ts';

export const isMounted=(unit)=>/Knight|Rider|Mounted|Cavalry|Horse|Lancer|Keshik|Cataphract|Noyan|Chariot|Guan Yu|Mars/.test(unit.name);
export function coastal(s,unit){
 return !!s.seaMap&&neighbors(unit).some(n=>['s','d'].includes(seaCell(s,n.x,n.z)));
}
export function unbrokenFleet(s,target,ship=false){
 return inCommanderAura(s,target,'Admiral Yi Sun-sin')&&(ship||coastal(s,target));
}
// Coastal troops and crews lose resolve when taking fire from a larger local force.
export function coastalMorale(s,target,hostile,ship=false){
 if(!ship&&!coastal(s,target)||unbrokenFleet(s,target,ship))return;
 let friends=0,enemies=0;
 for(const group of [s.units,s.fleet||[]])for(const u of group){
  if(u.hp<=0||(u.x-target.x)**2+(u.z-target.z)**2>64)continue;
  if(u.owner===target.owner)friends++;
  else if(hostile(s,target.owner,u.owner))enemies++;
 }
 if(enemies>friends)target.morale=Math.max(0,(target.morale??100)-2);
}
// Aura sources must be alive on the field. Embarked, fallen and questing heroes
// are absent from the ground roster. Keep transient lookups out of saves and replays.
type Effect = 'melee' | 'armor' | 'speed' | 'spell';
const mythicAuras:Record<string,Effect>={
 Thor:'melee',Hermes:'speed',Athena:'armor',Mars:'melee',Sinbad:'speed','Al-Hakim':'armor',
 'Paul Bunyan':'melee',Thunderbird:'spell','Sun Wukong':'speed',Anubis:'spell',Odin:'spell',
 Hercules:'melee','King Arthur':'armor',Amaterasu:'spell',Gatotkaca:'armor',
 Quetzalcoatl:'speed',Gilgamesh:'armor','Guan Yu':'melee'
};
const effectName:Record<Effect,string>={melee:'melee damage',armor:'damage reduction',speed:'movement speed',spell:'spell damage'};
const generalPassives:Record<string,[string,string]>={
 'Admiral Yi Sun-sin':['Turtle Ship Doctrine · Ships gain 20% hull HP and fire resistance. Galleon cap rises to four.','Unbroken Fleet · Friendly ships and coastal units gain 15% armor and resist outnumbered morale loss.'],
 'Sun Tzu':['Art of War · Offense and Defense research costs 15% less RP. Hidden agendas are revealed 30% faster.','Tactical Mastery · Nearby Wedge, Loose, Shielded and Phalanx bonuses are 25% stronger.'],
 'Gajah Mada':['Nusantara Trade · Maritime Ports and Trading Outposts generate 25% more gold.','Amphibious Vigor · Disembarking allies gain 30% shock damage for eight seconds.'],
 'Oda Nobunaga':['Tenka Fubu · Powder, iron ship and firearm research costs 20% less. Settlement plunder increases 50%.','Disciplined Volley · Nearby archers, crossbowmen and gunners attack 15% faster.'],
 'Takeda Shingen':['Mountain Logistics · Cavalry and stables cost 15% less food and gold.','Fūrinkazan Presence · Nearby cavalry recharge Wedge Charge 35% faster.'],
 'Genghis Khan':['Yam Relay · Roads cost 40% less and grant an extra 0.5 movement speed.','Steppe Momentum · Nearby mounted troops and aircraft move 15% faster.'],
 'Trần Hưng Đạo':['Homeland Bastion · Walls, gates and sea fortresses gain 30% HP.','Ambush Vigilance · Enemies at choke points or in rubble lose 15% armor.'],
 'Zhuge Liang':['Sleeping Dragon · Libraries and cultural buildings produce 25% more RP. Siege and air construction takes 20% less time.','Tailwind Insight · Nearby towers, ballistae and catapults gain 15% range.'],
 'Saladin':['Honorable Sovereign · Start with 25 extra attitude and very high reliability. Trade agreements pay 20% more gold.','Chivalrous Resolve · Nearby allies recover 4 HP/s and take 25% less burn damage.'],
 'Shivaji Bhonsle':['Konkan Fortifications · Coastal fortresses and arrow towers build 30% faster and cost 20% less stone.','Guerrilla Flank · Nearby allies deal 20% more damage from high ground or a flank.']
};
const mythicKingdom:Record<string,string>={
 Thor:'Thunder Mastery · Thor deals 50% extra damage to demons and siege targets.',
 Hermes:'Fleet Expeditions · Expeditions take 25% less time.',Athena:'Library Patronage · Libraries produce 15% more RP.',
 Mars:'War Treasury · Town Hall gold income increases 10%.',Sinbad:'Merchant Voyages · Expeditions bring home extra gold and rare finds.',
 'Al-Hakim':'Scholarly Court · Libraries and the House of Wisdom produce 25% more RP.','Paul Bunyan':'Timber Crews · Sawmills produce 15% more timber.',
 Thunderbird:'Storm Lore · Libraries produce 10% more RP.','Sun Wukong':'Monkey Court · Town Hall gold income increases 10%.',
 Anubis:'Temple Scribes · Libraries produce 10% more RP.',Odin:'Runic Wisdom · Cultural buildings produce 20% more RP.',
 Hercules:'Stone Breakers · Quarries produce 15% more stone.','King Arthur':'Castle Watch · Towers fire 20% faster.',
 Amaterasu:'Sun Court · The kingdom gains 15 happiness.',Gatotkaca:'Royal Stoneworks · Quarries produce 15% more stone.',
 Quetzalcoatl:'Wind Roads · Roads grant an extra 0.5 movement speed.',Gilgamesh:'Master Builder · Walls, gates and wonders cost 15% less stone.',
 'Guan Yu':'Quartermasters · Town Hall gold income increases 10%.'
};
export function passiveLines(name:string):string[]{
 if(generalPassives[name])return [generalPassives[name][0],generalPassives[name][1]+' Radius 8 tiles.'];
 return mythicKingdom[name]?[mythicKingdom[name],mythicAuraText(name)]:[];
}
export function hasDeployed(s,owner,names:string[]){
 return deployed(s).some(hero=>hero.hp>0&&hero.owner===owner&&names.includes(hero.name));
}
export function commanderYield(s,building,resource){
 const owner=building.owner;
 if(resource==='RP'&&building.name==='Library')return hasDeployed(s,owner,['Athena'])?1.15:hasDeployed(s,owner,['Thunderbird','Anubis'])?1.1:1;
 if(resource==='G'&&building.name==='Town Hall'&&hasDeployed(s,owner,['Mars','Sun Wukong','Guan Yu']))return 1.1;
 if(resource==='S'&&building.name==='Stone Quarry'&&hasDeployed(s,owner,['Hercules','Gatotkaca']))return 1.15;
 if(resource==='T'&&['Sawmill','Lumber Camp'].includes(building.name)&&hasDeployed(s,owner,['Paul Bunyan']))return 1.15;
 return 1;
}
const rosters=new WeakMap();
function deployed(s){
 const units=s.units||[], previous=rosters.get(s);
 if(previous && previous.units===units && previous.count===units.length && previous.time===s.time)return previous.heroes;
 const heroes=units.filter(u=>u.hero);
 rosters.set(s,{units,count:units.length,time:s.time,heroes});
 return heroes;
}
function reaches(hero,target){
 return hero.hp>0 && hero.owner===target.owner && (hero.x-target.x)**2+(hero.z-target.z)**2<=64;
}
export function inCommanderAura(s,target,name:string){
 return deployed(s).some(hero=>hero.name===name && reaches(hero,target));
}
// Enemy-targeted auras use the commander's position, even when the attacker is at range.
export function ambushArmor(s,target,hostile){
 const nearby=deployed(s).some(h=>h.hp>0&&h.name==='Trần Hưng Đạo'&&hostile(s,h.owner,target.owner)&&(h.x-target.x)**2+(h.z-target.z)**2<=64);
 if(!nearby)return 1;
 const x=Math.round(target.x),z=Math.round(target.z);
 const obstruction=(dx,dz)=>solid(s,target.owner,x+dx,z+dz);
 const inChoke=(obstruction(-1,0)&&obstruction(1,0))||(obstruction(0,-1)&&obstruction(0,1));
 return (s.rubble?.[x+','+z]||inChoke)?.85:1;
}
export function flankDamage(s,source,target){
 if(!inCommanderAura(s,source,'Shivaji Bhonsle'))return 1;
 const terrain=u=>s.terrain?.[Math.round(u.z)*s.size+Math.round(u.x)];
 const dx=source.x-target.x,dz=source.z-target.z;
 const facing=!!(target.facingX||target.facingZ);
 const flank=facing&&dx*(target.facingX||0)+dz*(target.facingZ||0)<.5*Math.hypot(dx,dz);
 return flank||(terrain(source)==='hill'&&terrain(target)!=='hill')?1.2:1;
}
export function mythicBonus(s,target,effect:Effect){
 return deployed(s).some(hero=>mythicAuras[hero.name]===effect && reaches(hero,target))?.12:0;
}
export function mythicAuraText(name:string){
 const effect=mythicAuras[name];
 return effect?'Nearby allies gain 12% '+effectName[effect]+' within 8 tiles.':'';
}
export function tailwindRange(s,unit,kind){
 return (kind==='tower'||/Ballista|Catapult/.test(unit.name))&&inCommanderAura(s,unit,'Zhuge Liang')?1.15:1;
}
export function volleyRate(s,unit){
 return /Archer|Crossbow|Gunner|Arquebus|Rifle/.test(unit.name)&&inCommanderAura(s,unit,'Oda Nobunaga')?1.15:1;
}
export function passiveMove(s,unit){
 const mounted=isMounted(unit);
 const steppe=(mounted||unit.altitude!=null)&&inCommanderAura(s,unit,'Genghis Khan')?.15:0;
 return 1+Math.max(steppe,mythicBonus(s,unit,'speed'));
}
