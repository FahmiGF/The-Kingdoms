import {recordDamage} from './CombatAlerts.ts';
import {inCommanderAura,mythicBonus,unbrokenFleet,tailwindRange} from './CommanderPassiveSystem.ts';
import {spellMove,spellHaste,rageDamage} from './SpellSystem.ts';
import {rangedCorps} from '../data/units.ts';
import {launch} from './ProjectileSystem.ts';
import {protectedByShield} from './IndustrySystem.ts';
import {attackSound} from '../audio/CombatSound.ts';
import {built} from '../data/command.ts';
import {airUnits,hangars} from '../data/airUnits.ts';
import {catalog} from '../data/buildings.ts';
import {climate} from '../kingdoms/kingdom.js';
import {clearSegment} from './NavGrid.ts';
import {visibleShip,sinkShip} from './NavalSystem.ts';
import {napalmElapsed,weatherAircraftWear,weatherConnects,weatherDamage,weatherHidden,weatherRange} from './WeatherSystem.ts';
import {rubbleCover} from './RubbleSystem.ts';

const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const fixed=u=>['plane','jet'].includes(airUnits[u.name].frame);
const alive=u=>u.hp>0&&!(u.ready>0);
const isAir=u=>Object.hasOwn(airUnits,u.name);
export function commissionAircraft(s, name, owner, position){
 const d=airUnits[name];
 const y=d.frame==='bird'?5.2:d.frame==='jet'?8:6.4;
 const u={id:s.next++,name,owner,x:position.x,z:position.z,y,heading:0,bank:0,hp:d.hp,cool:0,goal:null,station:{x:position.x,z:position.z},passengers:[]};
 s.air.push(u);
 if(owner===s.faction&&!s.seen.includes(name))s.seen.push(name);
 return u;
}
export function airVisible(s,u,observer){
 if(observer===s.faction&&s.tech.includes('Global Radar Telemetry'))return true;
 if(u.owner===observer||!isAir(u)||observer===s.faction&&s.reconUntil>s.time)return true;
 if(weatherHidden(s,u,observer))return false;
 if(s.buildings.some(b=>b.owner===observer&&alive(b)&&b.name==='Radar & Early-Warning Outpost'&&distance(b,u)<=18))return true;
 const owl=u.name==='Swift Leather Owl'&&['Dusk','Night'].includes(climate(s).light);
 if(!owl&&(u.name!=='Stealth Bomber'||u.revealedUntil>s.time))return true;
 return [...s.units,...(s.fleet||[]),...s.air,...s.buildings].some(v=>{
  if(v.owner!==observer||!alive(v))return false;
  if(owl)return (v.ready===undefined||/Tower|Watchpost|Airbase|SAM/i.test(v.name))&&distance(v,u)<=3.5;
  const r=v.name==='Fighter Jet'?8:v.name===hangars[4]?10:v.name==='Anti-Air Flak Tower'&&v.sam?11:0;
  return r>0&&distance(v,u)<=r;
 });
}
export function recruitAir(s,name,base,owner=s.faction){
 const d=airUnits[name];if(!d||!base||!s.buildings.includes(base)||!alive(base)||base.owner!==owner||base.name!==hangars[d.era-1]||s.era<d.era)return 'Complete the required air facility';
 if(name==='Stealth Bomber'&&s.air.filter(u=>u.owner===owner&&u.name===name).length>=3)return 'Stealth Bomber cap reached (3/3)';
 if(owner===s.faction&&!s.free){
  const hides=name==='Swift Leather Owl'&&s.leather>=5;
  const cost=hides?{...d.cost,G:Math.max(0,d.cost.G-5)}:d.cost;
  if(Object.entries<number>(cost).some(([k,n])=>s.stock[k]<n))return 'Insufficient recruitment materials';
  for(const [k,n] of Object.entries<number>(cost))s.stock[k]-=n;
  if(hides)s.leather-=5;
 }
 commissionAircraft(s,name,owner,base);return name+' launched';
}
export function flyTo(s,u,x,z){
 if(!u||u.owner!==s.faction||!Number.isFinite(x)||!Number.isFinite(z)||x<0||z<0||x>=s.size||z>=s.size)return 'Select a friendly aircraft and a map tile';
 u.goal={x,z};u.station={x,z};return 'Flight order issued';
}
export function airlift(s,u,load){
 if(!u||u.owner!==s.faction||u.name!=='Helicopter')return 'Select a friendly Helicopter';
 if(load){
  const p=s.units.find(v=>v.owner===u.owner&&distance(v,u)<2&&!v.site&&!v.garrison&&!v.scholar&&!v.young&&!s.squads.some(q=>q.members.includes(v.id))&&(v.hero||catalog[v.name]?.airliftInfantry));
  if(!p||u.passengers.length>=8)return 'Bring an available infantry unit or hero alongside an open seat';
  u.passengers.push(p);s.units=s.units.filter(v=>v!==p);return p.name+' boarded';
 }
 const tile={x:Math.round(u.x),z:Math.round(u.z)};
 if(!u.passengers.length||!clearSegment(s,u.owner,tile,tile)||s.units.some(p=>distance(p,tile)<.6))return 'Hover above a clear landing tile';
 const p=u.passengers.shift();Object.assign(p,tile,{route:[],goal:null,breach:null,version:s.navVersion});s.units.push(p);return p.name+' deployed';
}
function move(s,u,d,target,dt){
 const base=u.goal||target||u.station;
 const speed=d.speed*(1+Math.max(mythicBonus(s,u,'speed'),inCommanderAura(s,u,'Genghis Khan')?.15:0))*spellMove(s,u)*(u.hordeUntil>s.time?1.25:1)*(u.owner===s.faction&&s.windCallUntil>s.time?1.35:1)*(s.buildings.some(b=>b.owner===u.owner&&b.name===hangars[3]&&alive(b))?1.1:1)*(u.grossUntil>s.time&&!(u.rageUntil>s.time)?.85:1);
 let point=base;
 if(fixed(u)&&distance(u,base)<4){
  if(u.goal)u.goal=null;
  const center={x:clamp(base.x,2.5,s.size-3),z:clamp(base.z,2.5,s.size-3)};
  const angle=Math.atan2(u.x-center.x,u.z-center.z)+.95;
  point={x:center.x+2.5*Math.sin(angle),z:center.z+2.5*Math.cos(angle)};
 }
 const dx=point.x-u.x,dz=point.z-u.z,range=Math.hypot(dx,dz);
 const moving=fixed(u)||range>(u.goal ? .15 : target ? d.range*.72 : .15);
 if(moving){
  const want=Math.atan2(dx,dz),angle=Math.atan2(Math.sin(want-u.heading),Math.cos(want-u.heading));
  const delta=clamp(angle,-dt*(fixed(u)?3.4:8),dt*(fixed(u)?3.4:8));
  u.heading+=delta;u.bank=clamp(-delta/Math.max(dt,.001)*1.4,-.75,.75);
  const step=fixed(u)?speed*dt:Math.min(speed*dt,range);
  u.x=clamp(u.x+(fixed(u)?Math.sin(u.heading):dx/range)*step,.1,s.size-1.1);u.z=clamp(u.z+(fixed(u)?Math.cos(u.heading):dz/range)*step,.1,s.size-1.1);
 }else{u.bank*=Math.exp(-dt*5);if(u.goal){u.x=u.goal.x;u.z=u.goal.z;u.goal=null;}}
 u.moving=moving;
 const altitude=d.frame==='jet'?8.2:d.frame==='bird'?(target&&distance(u,target)<3?4.5:5.6):d.frame==='plane'?7:5.1;
 u.y=clamp(u.y+(altitude-u.y)*(1-Math.exp(-4*dt)),4.5,8.5);
}
function impact(s,v,damage,source,defeat){
 if(v.hp<=0||v.phaseUntil>s.time)return;
 v.hp-=damage;v.lastHit=damage;v.hitAt=s.time;recordDamage(s,v,source.owner,damage);
 if(v.hp>0)return;
 if(catalog[v.name].kind==='ship'){sinkShip(s,v);return;}
 if(isAir(v)){
  for(const p of v.passengers||[])if(p.hero&&p.owner===s.faction)s.fallenHeroes.push({unit:p,remaining:60});
  s.air=s.air.filter(a=>a!==v);
  if(s.wave&&v.waveUnit)s.wave.kills++;
 }else defeat(s,v,source);
}
function shoot(s,u,v,power,style,radius=0,offset=0){
 if(u.grossUntil>s.time&&(Math.imul(s.next+Math.floor(s.time*10),2654435761)>>>0)%5===0)return;
 const px=clamp(v.x+offset*Math.sin(u.heading??0),0,s.size-1),pz=clamp(v.z+offset*Math.cos(u.heading??0),0,s.size-1);
 const travel=style==='bullet'?.12:style==='dive'?.15:.45;
 s.airShots.push({id:s.next++,source:u.id,owner:u.owner,name:u.name,target:v.id,x:u.x,z:u.z,y:u.y??1,tx:px,tz:pz,ty:v.y??.3,power:power*rageDamage(s,u),style,radius,start:s.time,end:s.time+travel});
 attackSound(s,u);u.firedAt=s.time;
}
function attack(s,u,v,d){
 const name=u.name;let damage=d.attack,kind='bullet',radius=0;
 if(name==='Pigeon'){kind='drop';}
 if(d.frame==='bird'&&name!=='Pigeon')kind='dive';
 if(name==='Hawk'&&/Pigeon|Scout|Gatherer|Worker/i.test(v.name))damage*=1.4;
 if(name==='Bronze Plated Eagle'&&(/Archer/.test(v.name)||airUnits[v.name]?.frame==='bird'))damage*=1.5;
 if(name==='Iron Plane'&&v.name==='Heavy Plane')damage*=1.4;
 if(name==='Trained Oily Fiery Eagle'){kind='fire';radius=2.2;}
 if(name==='Wooden Wrights Brother Plane'){kind='bomb';radius=1.5;}
 if(name==='Fighter Jet'){kind='missile';if(isAir(v))damage*=2.5;}
 if(name==='Stealth Bomber'){kind='bomb';radius=4;u.revealedUntil=s.time+2;}
 if(name==='Heavy Plane'){for(const offset of [-2,0,2])shoot(s,u,v,damage,'bomb',2.8,offset);}
 else shoot(s,u,v,damage,kind,radius);
}
const all=s=>[...s.air,...s.units,...(s.fleet||[]),...s.buildings];
export function airTick(s,dt,hostile,defeat){
 if(!s.air.length&&!s.airShots.length&&!s.fireZones.length)return;
 const objects=all(s);
 for(const u of s.air){
  if(inCommanderAura(s,u,'Saladin'))u.hp=Math.min(airUnits[u.name].hp,u.hp+4*dt);
  const wear=weatherAircraftWear(s,u)*dt;
  if(wear>0){u.hp-=wear;if(u.hp<=0){defeat(s,u,{name:u.name,owner:u.owner,x:u.x,z:u.z});continue;}}
  if(u.stunnedUntil>s.time)continue;
  const d=airUnits[u.name],reach=weatherRange(s,u,d.range),enemies=objects.filter(v=>alive(v)&&!(v.hiddenUntil>s.time)&&hostile(s,u.owner,v.owner)&&!weatherHidden(s,v,u.owner)&&airVisible(s,v,u.owner)&&(!v.submerged||visibleShip(s,v,u.owner))&&distance(u,v)<=Math.max(7,reach+3)&&(!(d.frame==='plane'&&d.range<=4.5||['Heavy Plane','Stealth Bomber','Trained Oily Fiery Eagle','Pigeon'].includes(u.name))||!isAir(v)));
  enemies.sort((a,b)=>distance(u,a)-distance(u,b));const t=u.tactic;if(t?.kind==='Patrol'&&t.goal&&distance(u,t.back?t.home:t.goal)<4){t.back=!t.back;const p=t.back?t.home:t.goal;flyTo(s,u,p.x,p.z);}if(t?.kind==='Move'&&!u.goal)delete u.tactic;
  const target=u.tactic?.kind==='Move'?null:enemies[0];
  move(s,u,d,['Hold','Stop'].includes(t?.kind)?null:target,dt);u.cool-=dt*spellHaste(s,u);
  if(target&&distance(u,target)<=reach){
   if(u.cool<=0){attack(s,u,target,d);u.cool=d.period;}
   if(u.name==='Apache'&&!(u.missileAt>s.time)){shoot(s,u,target,115*(/Tank|Fortress|Artillery|Battleship/.test(target.name)?2:1),'missile');u.missileAt=s.time+4;}
  }else if(!u.moving&&s.buildings.some(b=>alive(b)&&b.owner===u.owner&&b.name===hangars[1]&&distance(u,b)<=2))u.hp=Math.min(d.hp,u.hp+10*dt);
 }
 for(const b of objects){
  if(isAir(b)||!alive(b))continue;
  const flak=b.name==='Anti-Air Flak Tower',eligible=flak||b.name==='Anti-Air Gunner'||/Archer|Slinger|Elven Mage|Ballista|Arrow Tower|Fortress|Cruiser|Crossbow/.test(b.name);
  if(!eligible)continue;
  if(flak)b.cool-=dt;
  if(b.cool>0)continue;
  const d=catalog[b.name],range=weatherRange(s,b,flak?(b.sam?16:12):d.range||13)*tailwindRange(s,b,d.kind);
  const v=s.air.find(u=>hostile(s,b.owner,u.owner)&&airVisible(s,u,b.owner)&&distance(b,u)<=range);
  if(!v)continue;
  const damage=b.name==='Anti-Air Gunner'?d.attack*2.1*(b.owner===s.faction&&s.tech.includes('Radar-Guided Anti-Air')?1.25:1):flak?(b.sam?65:40)*2.2:b.name==='Sea Fortress'?44:d.attack;
  if(rangedCorps[b.name]){launch(s,b,v,damage,b.name);b.cool=d.period;continue;}
  shoot(s,b,v,damage,flak&&b.sam?'missile':'bullet');b.cool=flak?1.8:d.period;
 }
 for(const p of s.airShots){
  if(p.end>s.time)continue;
  const source=objects.find(v=>v.id===p.source)||p;
  for(const v of objects){
   if(!alive(v)||!hostile(s,p.owner,v.owner)||(p.radius?(isAir(v)||Math.hypot(v.x-p.tx,v.z-p.tz)>p.radius):v.id!==p.target))continue;
   if(!weatherConnects(s,true,v))continue;
   if(p.name==='Pigeon'&&!(v.rageUntil>s.time))v.grossUntil=s.time+3.5;
   let amount=weatherDamage(s,p.name,p.power),armor=(v.corrodedUntil>s.time?.5:1)*((catalog[v.name].armor||0)+(v.sam?5:0))*(v.plating||1)*(v.craneUntil>s.time?1.3:1);
   if(['bomb','missile'].includes(p.style)&&protectedByShield(s,v))amount*=.6;
   if(p.name==='Heavy Plane'&&/Stone Wall|Fortress|Port|Battleship/.test(v.name))amount*=2.25;
   if(p.name==='Stealth Bomber'&&(/Concrete|Town Hall/.test(v.name)||catalog[v.name].kind==='wonder'))amount*=2.5;
   if(p.name==='Eagle'&&armor<=6)armor*=.75;
   if(/Archer|Arrow Tower|Crossbow|Fortress/.test(p.name))amount*=v.name==='Bronze Plated Eagle'?.7:v.name==='Iron Plated Eagle'?.6:1;
   if(['ship','unit'].includes(catalog[v.name].kind)&&unbrokenFleet(s,v,catalog[v.name].kind==='ship'))armor*=1.15;
   const harm=Math.max(1,amount*(1-mythicBonus(s,v,'armor'))*(v.hull===1.2&&p.style==='fire'?.8:1)-armor*(s.reconUntil>s.time&&v.owner!==s.faction?.75:1));
   impact(s,v,harm*rubbleCover(s,v,source,!p.radius),source,defeat);
  }
  if(p.style==='fire')s.fireZones.push({id:s.next++,x:p.tx,z:p.tz,start:s.time,end:s.time+6+(p.owner===s.faction&&s.tech.includes('Enhanced Napalm')?2:0)+(built(s,'Munitions & Oil Workshop',p.owner)?2:0),owner:p.owner});
 }
 s.airShots=s.airShots.filter(p=>p.end>s.time);
 for(const zone of s.fireZones){
  const elapsed=napalmElapsed(s,zone,dt);
  if(elapsed)for(const v of objects)if(alive(v)&&!(v.fireProof>s.time)&&!isAir(v)&&hostile(s,zone.owner,v.owner)&&distance(zone,v)<=2.2)impact(s,v,14*elapsed*(inCommanderAura(s,v,'Saladin')?.75:1)*(v.hull===1.2?.8:1),{...zone,name:'Trained Oily Fiery Eagle'},defeat);
 }
 s.fireZones=s.fireZones.filter(z=>z.end>s.time);
}
