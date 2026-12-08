import {recordDamage} from './CombatAlerts.ts';
import {inCommanderAura} from './CommanderPassiveSystem.ts';
import {admiral,gearItem,rarities} from '../data/equipment.ts';
import {catalog} from '../data/buildings.ts';
import {built} from '../data/command.ts';

const common=[0,0,0,0];
export const loadout=u=>u?.hero?.loadout||common;
const bonusCache=new Map();
export function gearStats(u){
 if(!u?.hero||!gearItem(u.name,0,0))return {};
 const gear=loadout(u),key=u.name+'|'+gear.join('');
 if(bonusCache.has(key))return bonusCache.get(key);
 const result={};
 gear.forEach((tier,slot)=>{for(const [stat,amount] of Object.entries(gearItem(u.name,slot,tier).stats))result[stat]=(result[stat]||0)+amount;});
 bonusCache.set(key,result);return result;
}
export const attribute=(u,k)=>(u.hero?.allocated?.[k]||0)+(gearStats(u)[k]||0);
export const maxHealth=u=>(u.bossId?u.maxHP:(u.wildlifeMaxHP??catalog[u.name]?.hp??0))+25*attribute(u,'VIT')+(gearStats(u).hp||0);
export function combatProfile(u,d){
 if(!u.hero)return d;
 const g=gearStats(u);
 return {...d,attack:d.attack+(g.damage||0)+3*(g.STR||0),range:(u.name===admiral?8.5:d.range)+(g.range||0),
  period:d.period/(1+(g.haste||0))/(1+.025*(g.AGI||0)),speed:d.speed+.08*(g.AGI||0)};
}
export function awardGear(s,tier){
 if(!rarities[tier])return;
 const rewards=s.gearRewards??=[0,0,0,0,0];rewards[tier]++;
}
export const craftCost=[{T:10,G:5},null,null,null,{G:180,Mg:40,Al:40}];
export const ownsGear=(s,name,slot,tier)=>tier===0||!!((s.armory?.[name]?.[slot]||0)&(1<<tier));
export function acquireGear(s,id,slot,tier,craft=false){
 const u=s.units.find(v=>v.id===id&&v.owner===s.faction&&v.hero),item=u&&gearItem(u.name,slot,tier);
 if(!item)return 'Choose a living commander and a valid item';
 const before=maxHealth(u);
 if(!ownsGear(s,u.name,slot,tier)){
  if(craft){
   const cost=craftCost[tier];
   if(!cost||!['Arsenal','Blacksmith','Iron Smeltery'].some(n=>built(s,n)))return 'Complete an Arsenal or smithy to craft equipment';
   if(Object.entries(cost).some(([k,n])=>!(s.stock[k]>=n)))return 'Insufficient crafting materials';
   for(const [k,n] of Object.entries(cost))s.stock[k]-=n;
  }else{
   if(!(s.gearRewards?.[tier]>0))return 'Earn a '+rarities[tier].name+' equipment reward';
   s.gearRewards[tier]--;
  }
  s.armory??={};const slots=s.armory[u.name]??=[1,1,1,1];slots[slot]|=1<<tier;
 }
 const equipped=u.hero.loadout??=[...common];equipped[slot]=tier;
 u.hp=Math.max(1,Math.min(maxHealth(u),u.hp*maxHealth(u)/before));
 return item.name+' equipped';
}
export function gearDamage(s,target,source,amount){
 if(source.name===admiral&&source.hero&&loadout(source)[1]===4&&['ship','siege'].includes(catalog[target.name].kind))amount*=1.5;
 if(target.hero&&target.name===admiral&&loadout(target)[3]===4&&/Cannon|Tower|Archer|Arrow|Crossbow|Galleon|Battleship|War Ship|Admiral Yi/.test(source.name))amount*=.7;
 if(target.hero&&target.name!==admiral&&loadout(target)[2]===4)amount*=.8;
 return amount;
}
export function gearPenetration(source,target){
 if(!source.hero)return 0;
 if(source.name!==admiral&&loadout(source)[1]===4&&target.hp>=maxHealth(target))return 1;
 return gearStats(source).penetration||0;
}
export function afterGearHit(s,target,source,hostile){
 if(!source.hero||source.name!==admiral)return;
 const tiers=loadout(source),burn=gearStats(source).burn||0;
 const ignite=(v,dps)=>{s.activeGearBurn=true;v.gearBurn={dps,until:s.time+4,source:source.id,owner:source.owner};};
 if(burn||tiers[0]===4&&catalog[target.name].kind==='ship')ignite(target,Math.max(burn,(tiers[0]===4&&catalog[target.name].kind==='ship'?10:0)));
 if(tiers[1]===4)for(const v of [...s.units,...s.buildings,...(s.fleet||[]),...(s.air||[])]){
  if(v.hp>0&&hostile(s,source.owner,v.owner)&&Math.hypot(v.x-target.x,v.z-target.z)<=2)ignite(v,18);
 }
}
export function equipmentBurn(s,dt,defeat){
 if(!s.activeGearBurn)return;
 s.activeGearBurn=false;
 for(const target of [...s.units,...s.buildings,...(s.air||[]),...(s.fleet||[])]){
  const b=target.gearBurn;if(!b)continue;
  const elapsed=Math.max(0,Math.min(dt,b.until-(s.time-dt)));target.hp-=b.dps*elapsed*(inCommanderAura(s,target,'Saladin')?.75:1)*(target.hull===1.2?.8:1);
  recordDamage(s,target,b.owner,b.dps*elapsed);
  if(s.time>=b.until||target.hp<=0)delete target.gearBurn;else s.activeGearBurn=true;
  if(target.hp<=0){const source=s.units.find(u=>u.id===b.source)||{name:admiral,owner:b.owner};defeat(s,target,source);}
 }
}
export function onGearKill(s,source){
 if(!source.hero||source.name===admiral)return;
 if(loadout(source)[0]===4)source.hp=Math.min(maxHealth(source),source.hp+maxHealth(source)*.08);
 if(loadout(source)[3]===4&&source.hero.readyAt>s.time)source.hero.readyAt=Math.max(s.time,source.hero.readyAt-3);
}
export function admiralVolley(s,u,target,damage,launch,hostile,canShoot){
 u.hero.volleyCount=(u.hero.volleyCount||0)+1;
 launch(s,u,target,damage,u.name);
 if(loadout(u)[2]!==4||u.hero.volleyCount%4)return;
 const others=[...s.units,...(s.fleet||[]),...s.buildings].filter(v=>v!==target&&v.hp>0&&hostile(s,u.owner,v.owner)&&Math.hypot(v.x-target.x,v.z-target.z)<=3&&canShoot(v));
 for(let i=0;i<2;i++)launch(s,u,others[i]||target,damage,u.name,i+1);
}
