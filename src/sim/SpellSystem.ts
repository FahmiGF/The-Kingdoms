import {recordDamage} from './CombatAlerts.ts';
import {mythicBonus} from './CommanderPassiveSystem.ts';
import {catalog} from '../data/buildings.ts';
import {clearSegment} from './NavGrid.ts';
import {cue} from './events.ts';
import {weatherDamage} from './WeatherSystem.ts';

export const spells={
 Meteor:{era:3,cost:{G:80,S:35,C:20},brew:25,radius:4.5,duration:5.4,cooldown:25,color:0xff6537},
 Thunderstorm:{era:2,cost:{G:60,Cu:25},brew:20,radius:6,duration:8,cooldown:20,color:0x7fcaff},
 Whirlwind:{era:2,cost:{G:50,T:20},brew:18,radius:3.8,duration:6.5,cooldown:18,color:0xb6e1db},
 'Rage Buff':{era:2,cost:{G:55,F:20},brew:16,radius:5.5,duration:10,cooldown:16,color:0xff6548},
 'Acid Rain':{era:3,cost:{G:70,C:25,Bz:20},brew:22,radius:5.5,duration:9,cooldown:22,color:0x8fec4c}
};
export const factories=s=>s.buildings.filter(b=>b.name==='Spell Factory'&&b.owner===s.faction&&b.hp>0&&!b.ready);
export const storage=s=>factories(s).some(b=>b.tier>=3)?8:5;
export const factoryTiers=['Alchemical Brew-House','Grand Arcane Foundry','Astral Spire'];
function pay(s,cost){
 if(s.free)return true;
 if(Object.entries<number>(cost).some(([k,n])=>!(s.stock[k]>=n)))return false;
 for(const [k,n] of Object.entries<number>(cost))s.stock[k]-=n;
 return true;
}
export function upgradeFactory(s,id){
 const b=factories(s).find(b=>b.id===id);
 if(!b)return 'Select a completed Spell Factory';
 const tier=b.tier||1;
 if(tier>=3)return 'Astral Spire complete';
 if(s.era<tier+2)return 'Requires Era '+(tier+2);
 if(!pay(s,{S:tier*40,G:tier*35,Cu:tier*10}))return 'Insufficient upgrade materials';
 b.tier=tier+1;return factoryTiers[tier]+' operational';
}
export function brew(s,id,name){
 const b=factories(s).find(b=>b.id===id),d=spells[name];
 if(!b||!d)return 'Select a completed Spell Factory';
 if(s.era<d.era)return 'Requires Era '+d.era;
 if(b.brewing)return 'Brew already in progress';
 if((s.spellStock||[]).length+factories(s).filter(f=>f.brewing).length>=storage(s))return 'Spell storage full';
 if(!pay(s,d.cost))return 'Insufficient brew materials';
 b.brewing={name,end:s.time+d.brew};return 'Brewing '+name;
}
export function castSpell(s,name,x,z){
 const i=s.spellStock?.indexOf(name)??-1,d=spells[name];
 if(!d||i<0)return 'No prepared spell';
 if((s.spellCooldowns?.[name]||0)>s.time)return name+' is cooling down';
 if(!Number.isFinite(x)||!Number.isFinite(z)||x<0||z<0||x>=s.size||z>=s.size)return 'Target outside the map';
 s.spellStock.splice(i,1);(s.spellCooldowns??={})[name]=s.time+d.cooldown;
 (s.spellZones??=[]).push({id:s.next++,name,x,z,originX:x,originZ:z,start:s.time,bolts:0});
 cue(s,name);return name+' cast';
}
function displace(s,u,x,z){
 if(u.bossId!=='korvin'&&clearSegment(s,u.owner,u,{x,z})){u.x=x;u.z=z;}
}
export const spellMove=(s,u)=>u.rageUntil>s.time?1.25:u.cycloneUntil>s.time?.4:1;
export const spellHaste=(s,u)=>u.rageUntil>s.time?1.35:1;
export const rageDamage=(s,u)=>u.rageUntil>s.time?1.4:1;
export function spellTick(s,dt,hostile,defeat){
 for(const b of factories(s))if(b.brewing&&b.brewing.end<=s.time){
  (s.spellStock??=[]).push(b.brewing.name);delete b.brewing;
 }
 if(!s.spellZones?.length)return;
 const entities=[...s.units,...s.air,...(s.fleet||[]),...s.buildings];
 for(const q of s.spellZones){
  const d=spells[q.name],age=s.time-q.start,prev=Math.max(0,age-dt);
  const elapsed=Math.max(0,Math.min(age,d.duration)-prev);
  if(q.name==='Whirlwind'){q.x=Math.max(0,Math.min(s.size-1,q.originX+1.4*Math.sin(age*.8)));q.z=Math.max(0,Math.min(s.size-1,q.originZ+.7*Math.sin(age*1.5)));}
  const inRange=entities.filter(v=>v.hp>0&&Math.hypot(v.x-q.x,v.z-q.z)<=d.radius);
  const enemies=inRange.filter(v=>hostile(s,s.faction,v.owner));
  function damage(v,amount){
   if(v.hp<=0||amount<=0||v.phaseUntil>s.time)return;
   if(v.bossId==='aurelia')amount*=1.5;
   amount*=(1+mythicBonus(s,{x:q.x,z:q.z,owner:s.faction},'spell'))*(1-mythicBonus(s,v,'armor'));
   v.hp-=amount;v.hitAt=s.time;v.lastHit=amount;recordDamage(s,v,s.faction,amount);
   if(v.hp<=0)defeat(s,v,{name:'Spell Factory',owner:s.faction,x:q.x,z:q.z});
  }
  if(q.name==='Meteor'&&age>=1.4){
   if(!q.impact){
    q.impact=true;cue(s,'meteorImpact');
    for(const v of enemies){
     const x=v.x-q.x,z=v.z-q.z,r=Math.hypot(x,z),kind=catalog[v.name].kind;
     damage(v,(r<=2.25?240:140)*(['wall','gate','tower','siege'].includes(kind)?2:1));
     if(kind==='unit'&&v.hp>0)displace(s,v,v.x+(r?x/r:1)*1.2,v.z+(r?z/r:0)*1.2);
    }
   }
   for(const v of enemies)damage(v,15*Math.max(0,Math.min(age,d.duration)-Math.max(prev,1.4)));
  }else if(q.name==='Thunderstorm'){
   const due=Math.min(10,Math.floor((age+1e-7)/.8));
   while(q.bolts<due){
    q.bolts++;
    const live=enemies.filter(v=>v.hp>0&&['air','ship','unit'].includes(catalog[v.name].kind));
    if(!live.length)continue;
    s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;
    const v=live[Math.floor(s.seed/4294967296*live.length)],def=catalog[v.name];
    damage(v,weatherDamage(s,'Thunderstorm',45*(['ship','air'].includes(def.kind)||def.domain==='air'||/Iron|Steel/.test(v.name)?1.75:1)));
    v.stunnedUntil=s.time+.6;q.flash={x:v.x,z:v.z,at:s.time};
   }
  }else if(q.name==='Whirlwind'){
   for(const v of enemies){
    if(catalog[v.name].kind!=='unit'||catalog[v.name].domain==='air')continue;
    if(v.charge||v.formation){v.charge=v.still=0;delete v.formation;
     for(const squad of s.squads)squad.members=squad.members.filter(id=>id!==v.id);}
    damage(v,18*elapsed);
    if(!(v.rageUntil>s.time))v.cycloneUntil=Math.min(q.start+d.duration,s.time+.2);
    if(catalog[v.name].armor<=6){const length=Math.hypot(q.x-v.x,q.z-v.z)||1;
     const pull=Math.min(elapsed*1.5,length);displace(s,v,v.x+(q.x-v.x)/length*pull,v.z+(q.z-v.z)/length*pull);}
   }
  }else if(q.name==='Rage Buff'&&!q.applied){
   q.applied=true;
   for(const u of inRange)if(u.owner===s.faction&&['air','ship','unit'].includes(catalog[u.name].kind)){
    u.rageUntil=q.start+10;u.slow=u.charmed=u.wolfSlow=u.grossUntil=u.cycloneUntil=0;
   }
  }else if(q.name==='Acid Rain'){
   for(const u of enemies){damage(u,22*elapsed);u.corrodedUntil=s.time+10;}
  }
 }
 s.spellZones=s.spellZones.filter(q=>s.time-q.start<spells[q.name].duration-1e-8);
}
