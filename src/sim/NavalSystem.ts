import {inCommanderAura,unbrokenFleet,coastalMorale,mythicBonus,tailwindRange} from './CommanderPassiveSystem.ts';
import {spellMove,spellHaste,rageDamage} from './SpellSystem.ts';
import {attackSound} from '../audio/CombatSound.ts';
import {shipCap,built,leads} from '../data/command.ts';
import {catalog} from '../data/buildings.ts';
import {grantHeroXP} from '../kingdoms/heroes.js';
import {ships,dockNames} from '../data/ships.ts';
import {neighbors,seaCell,seaPath,sail,navigable} from './SeaNavGrid.ts';
import {weatherConnects,weatherHidden,weatherRange,weatherShipSpeed} from './WeatherSystem.ts';
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const completed=(b)=>!b.ready&&b.hp>0;
export const ports=(s,owner)=>s.buildings.filter(b=>b.owner===owner&&completed(b)&&['Maritime Port','Modern Naval Base'].includes(b.name));
export const seaTradeOpen=s=>s.era>=2&&ports(s,s.faction).some(b=>b.name==='Maritime Port');
export function visibleShip(s,u,owner){
 if(owner===s.faction&&(s.tech.includes('Global Radar Telemetry')||s.tech.includes('Magnetic Sub-Detector')&&s.fleet.some(v=>v.owner===owner&&dist(u,v)<=12)))return true;
 if(weatherHidden(s,u,owner))return false;
 return !u.submerged||s.reconUntil>s.time&&owner===s.faction||s.buildings.some(b=>b.owner===owner&&completed(b)&&b.name==='Radar & Early-Warning Outpost'&&dist(b,u)<=18)||u.owner===owner||[...s.fleet,...s.buildings].some(v=>v.owner===owner&&completed(v)&&['Destroyer','Modern Naval Base','Radar Watchpost'].includes(v.name)&&dist(u,v)<=14);
}
export function coastalSite(s,d,x,z){
 if(!s.seaMap||x<1||z<1||x>=s.size-1||z>=s.size-1||s.navgrid[x+','+z]||[...s.fleet,...s.units].some(v=>Math.abs(x-v.x)<.73&&Math.abs(z-v.z)<.73))return false;
 const cell=seaCell(s,x,z),land=['Sea Fortress','Coastal Lighthouse'].includes(d.name),near=neighbors({x,z});
 if(land)return cell==='l'&&near.some(p=>['s','d'].includes(seaCell(s,p.x,p.z)));
 return (cell==='s'||cell==='d'&&d.name==='Modern Naval Base')&&near.some(p=>seaCell(s,p.x,p.z)==='l')&&s.buildings.some(b=>b.owner===s.faction&&completed(b)&&dist(b,{x,z})<=9);
}
export function commission(s,name,owner,p){
 const d=ships[name];if(!d||!navigable(s,d,p.x,p.z)||s.fleet.filter(u=>u.owner===owner&&u.name===name).length>=shipCap(s,d,owner))return null;
 const u={id:s.next++,name,owner,x:p.x,z:p.z,hp:d.hp*(leads(s,'Admiral Yi Sun-sin',owner)?1.2:1),hull:leads(s,'Admiral Yi Sun-sin',owner)?1.2:1,plating:built(s,'Drydock & Naval Arsenal',owner)?1.15:1,cool:0,route:[],passengers:[],heading:0,waveUnit:false,reward:undefined};s.fleet.push(u);return u;
}
export function launchShip(s,name,baseId){
 const d=ships[name],base=s.buildings.find(b=>b.id===baseId&&completed(b)&&b.owner===s.faction);
 if(!d||d.summoned||!base||base.name!==dockNames[d.era-1]||s.era<d.era)return 'Select the required completed shipyard';
 if(s.fleet.filter(u=>u.owner===s.faction&&u.name===name).length>=shipCap(s,d,s.faction))return 'Faction ship cap reached';
 if(d.cargo&&s.fleet.filter(u=>u.owner===s.faction&&ships[u.name].cargo).length>=ports(s,s.faction).length*2)return 'Merchant berths occupied';
 const p=neighbors(base).find(p=>navigable(s,d,p.x,p.z)&&s.fleet.every(v=>dist(v,p)>.55));
 if(!p)return 'Clear the launching berth';
 if(!s.free&&Object.entries(d.cost).some(([k,n])=>s.stock[k]<n))return 'Insufficient shipbuilding materials';
 if(!s.free&&/Copper/.test(name)&&!(s.wiring>=1))return 'Requires insulated wiring from Copper Smelter & Wireworks';
 if(!commission(s,name,s.faction,p))return 'Ship unavailable';
 if(!s.free&&/Copper/.test(name))s.wiring--;
 if(!s.free)for(const [k,n] of Object.entries(d.cost))s.stock[k]-=n;
 return name+' launched';
}
export function steer(s,u,p){
 if(!u||u.owner!==s.faction||u.trade||u.expedition)return 'Select an available ship';
 const route=seaPath(s,u,p);if(!route)return 'No navigable sea passage';u.route=route;return 'Course plotted';
}
function berth(s,u,b){for(const p of neighbors(b)){const route=seaPath(s,u,p);if(route)return route;}return null;}
export function voyage(s,u,dest){
 if(!seaTradeOpen(s)||!u||u.owner!==s.faction||!ships[u.name]?.cargo||u.trade||!dest||!ports(s,dest.owner).includes(dest)||dest.owner===s.faction||s.treaties[dest.owner]==='War')return 'A Classical Port and friendly destination are required';
 const home=ports(s,s.faction).find(b=>dist(u,b)<4),amount=Math.min(Math.floor(s.stock.T),ships[u.name].cargo);
 if(!home||!amount)return 'Bring the merchant to port and stock Timber';
 const route=berth(s,u,dest);if(!route)return 'No navigable shipping lane';
 s.stock.T-=amount;u.trade={home:home.id,dest:dest.id,amount,returning:false};u.route=route;return 'Merchant dispatched';
}
export function shipCommand(s,u,action){
 if(!u||u.owner!==s.faction)return 'Select a friendly ship';
 const d=ships[u.name];
 if(action==='refit'&&['Galleon Ship','Battleship'].includes(u.name)&&!u.refit&&s.buildings.some(b=>completed(b)&&b.owner===u.owner&&b.name==='Drydock & Naval Arsenal'&&dist(b,u)<=4)){
  if(!s.free&&s.stock.I<40)return 'Requires 40 Iron';if(!s.free)s.stock.I-=40;u.refit=true;u.plating=(u.plating||1)*1.15;return 'Armor refit complete';}
 if(action==='captain'&&d.cargo&&!u.captain){const unit=s.units.find(p=>p.name==='Escort Merchant Captain'&&p.owner===u.owner&&!p.escort&&dist(p,u)<3);if(!unit)return 'Bring an Escort Merchant Captain alongside';
  u.captain=unit;s.units=s.units.filter(p=>p!==unit);return 'Merchant captain aboard';}
 if(action==='dive'&&u.name==='Submarine'){u.submerged=!u.submerged;return u.submerged?'Submerged':'Surfaced';}
 if(action==='explore'&&u.name==='Caravel Explorer'&&!u.expedition&&ports(s,s.faction).some(b=>dist(b,u)<4)){u.expedition=s.time+96;u.route=[];return 'Outer-sea expedition launched';}
 if(action==='embark'&&d.berths){
  const unit=s.units.find(v=>v.owner===u.owner&&dist(v,u)<2.6&&!v.site&&!v.garrison&&!v.scholar&&!s.squads.some(q=>q.members.includes(v.id))&&(u.name!=='Wooden Tiny Boat'||!v.hero&&!/Knight|Cavalry|Rider|Lancer|Artillery/.test(v.name)));
  if(!unit||u.passengers.length>=d.berths)return 'Bring a free unit alongside an available berth';
  u.passengers.push(unit);s.units=s.units.filter(v=>v!==unit);return unit.name+' embarked';
 }
 if(action==='land'&&u.passengers.length){
  const beach=neighbors({x:Math.round(u.x),z:Math.round(u.z)}).find(p=>seaCell(s,p.x,p.z)==='l'&&!s.navgrid[p.x+','+p.z]&&s.units.every(v=>dist(v,p)>.6));
  if(!beach)return 'Sail alongside a clear beach';
  const unit=u.passengers.shift();if(inCommanderAura(s,{...beach,owner:unit.owner},'Gajah Mada'))unit.shockUntil=s.time+8;if(u.name==='Amphibious Assault Craft'){unit.smokeUntil=s.time+5;if(s.grand?.id===14&&u.owner===s.faction&&s.grand.targets.some(p=>dist(p,beach)<20))s.grand.landed=true;}Object.assign(unit,beach,{route:[],goal:null,breach:null});s.units.push(unit);return unit.name+' landed';
 }
 return 'Command unavailable';
}
function deliver(s,u){
 const c=u.trade,home=ports(s,s.faction).find(b=>b.id===c.home)||ports(s,s.faction)[0],dest=s.buildings.find(b=>b.id===c.dest&&completed(b));
 if(!home)return;
 if(!dest||s.treaties[dest.owner]==='War')c.returning=true;
 const target=c.returning?home:dest;
 if(dist(u,target)>1.6){u.route=berth(s,u,target)||[];return;}
 if(!c.returning){c.returning=true;u.route=berth(s,u,home)||[];return;}
 const light=s.buildings.some(b=>b.owner===u.owner&&completed(b)&&b.name==='Coastal Lighthouse'&&dist(b,home)<=12);
 const bonus=s.guildTrips>0?1.25:1;if(s.guildTrips>0)s.guildTrips--;
 const gold=Math.round(c.amount*(s.lead==='Gajah Mada'?1.25:1)*(u.captain?1.2:1)*1.2*1.35*(light?1.1:1)*(s.tailwind>s.time?1.4:1)*bonus);
 s.stock.G+=gold;s.stock.I+=Math.floor(c.amount*.05);delete u.trade;s.news='Sea merchant returned with '+gold+' Gold';
}
function fleetOrders(s,u){
 const prey=s.fleet.filter(v=>v.owner===s.faction&&visibleShip(s,v,u.owner)).sort((a,b)=>dist(u,a)-dist(u,b))[0];
 const target=prey||s.buildings.find(b=>b.owner===s.faction&&b.name==='Maritime Port')||s.buildings.find(b=>b.owner===s.faction&&b.name==='Town Hall');
 if(!target||dist(u,target)<ships[u.name].range*.8)return;
 const sea=[];
 const r=target.name==='Town Hall'?32:5;
 for(let z=Math.max(0,Math.round(target.z)-r);z<=Math.min(s.size-1,target.z+r);z++)
 for(let x=Math.max(0,Math.round(target.x)-r);x<=Math.min(s.size-1,target.x+r);x++)if(navigable(s,u,x,z))sea.push({x,z});
 sea.sort((a,b)=>dist(a,target)-dist(b,target));
 for(const p of sea.slice(0,8)){const route=seaPath(s,u,p);if(route){u.route=route;break;}}
}
export function sinkShip(s,v){
 if(s.grand?.id===14&&s.grand.subs.includes(v.id)&&!v.sonarContact){v.hp=1;return;}
 for(const unit of v.passengers)if(unit.hero&&unit.owner===s.faction)s.fallenHeroes.push({unit,remaining:60});
 s.fleet=s.fleet.filter(a=>a!==v);
 if(!v.reward)return;
 if(v.reward.xp)for(const h of s.units.filter(h=>h.hero&&h.owner===s.faction))grantHeroXP(s,h,v.reward.xp);
 s.stock.G+=v.reward.gold||0;s.rp+=v.reward.rp||0;
 if(v.reward.relic&&!s.relics.includes(v.reward.relic))s.relics.push(v.reward.relic);
}
export function navyTick(s,dt,hostile,hit,spawn){
 if(!s.seaMap)return;
 if(s.seaMap==='The Abyssal Ring Sea')s.squall=s.time%240>205;
 for(const b of s.buildings.filter(completed)){
  if(b.name==='Tribal Landing'&&b.owner===s.faction)s.stock.F+=2*dt;
  if(b.name==='Maritime Port'||b.name==='Modern Naval Base')for(const u of s.fleet)if(u.owner===b.owner&&dist(u,b)<3)u.hp=Math.min(ships[u.name].hp*(u.hull||1),u.hp+15*dt*(s.buildings.some(a=>completed(a)&&a.name==='Drydock & Naval Arsenal'&&a.owner===b.owner&&dist(a,b)<=4)?2:1)*(s.shelter>s.time?1.25:1));
 }
 s.seaShots??=[];
 const coastalFire=[...s.units,...s.buildings].filter(v=>completed(v)&&catalog[v.name]?.range>2&&catalog[v.name].attack>0&&v.cool<=0&&s.fleet.some(u=>hostile(s,v.owner,u.owner)&&visibleShip(s,u,v.owner)&&dist(u,v)<=weatherRange(s,v,catalog[v.name].range)*tailwindRange(s,v,catalog[v.name].kind)));
 for(const u of [...s.fleet,...s.buildings.filter(b=>completed(b)&&b.name==='Sea Fortress'),...coastalFire]){
  const d=ships[u.name],battery=!d;
  if(u.expedition){if(u.expedition<=s.time){delete u.expedition;s.rp+=60;if(!s.relics.includes('Sunken Astrolabe'))s.relics.push('Sunken Astrolabe');}else continue;}
  if(d){
   if(inCommanderAura(s,u,'Saladin'))u.hp=Math.min(d.hp*(u.hull||1),u.hp+4*dt);
   if(u.stunnedUntil>s.time)continue;
   if(u.craneStation){const route=seaPath(s,u,{x:Math.round(u.craneStation.x),z:Math.round(u.craneStation.z)});if(route)u.route=route;delete u.craneStation;}
   if(s.grand?.id===14&&u.name==='Submarine'&&!u.sonarContact)
    u.sonarContact=s.fleet.some(ship=>ship.name==='Destroyer'&&ship.owner===s.faction&&dist(ship,u)<=ships.Destroyer.sonar);
   if(hostile(s,u.owner,s.faction)&&!u.route.length&&s.time>=(u.nextOrders||0)){
    u.nextOrders=s.time+12;fleetOrders(s,u);
   }
   for(const site of s.seaSites||[])if(!site.claimed&&u.owner===s.faction&&dist(u,site)<=12){site.claimed=true;s.stock.I+=45;s.stock.G+=80;s.rp+=25;if(!s.relics.includes('Volcanic Crown'))s.relics.push('Volcanic Crown');s.news='Volcanic atoll surveyed · 45 Iron, 80 Gold and 25 RP';}
   const t=u.tactic;if(t?.kind==='Patrol'&&t.goal&&!u.route.length){t.back=!t.back;steer(s,u,t.back?t.home:t.goal);}if(t?.kind==='Move'&&!u.route.length)delete u.tactic;
   const moving=u.route.length>0;
   if(!u.trade||seaTradeOpen(s)){
    const light=s.buildings.some(b=>b.name==='Coastal Lighthouse'&&completed(b)&&b.owner===u.owner&&dist(b,u)<12);
    sail(s,u,dt*(1+mythicBonus(s,u,'speed'))*spellMove(s,u)*(u.owner===s.faction&&s.tech.includes('High-Speed Compass Navigation')?1.15:1)*(u.owner===s.faction&&s.windCallUntil>s.time?1.35:1)*(u.grossUntil>s.time&&!(u.rageUntil>s.time)?.85:1)*weatherShipSpeed(s,u)*((u.submerged?3.6:d.speed)+(light?1:0)+(u.oathUntil>s.time?2:0))*(u.trade&&s.tailwind>s.time?1.4:1));
    if(u.trade&&!u.route.length)deliver(s,u);
   }
   if(u.waveUnit&&!u.landed&&spawn&&!u.route.length){
    const shore=neighbors({x:Math.round(u.x),z:Math.round(u.z)}).find(p=>seaCell(s,p.x,p.z)==='l'&&!s.navgrid[p.x+','+p.z]);
    const hall=s.buildings.find(b=>b.name==='Town Hall'&&b.owner===s.faction);
    if(shore&&hall&&dist(u,hall)<35){
     const marine=spawn(s,'Skeleton Spearman',shore.x,shore.z,u.owner);marine.waveUnit=true;marine.goal={x:hall.x,z:hall.z+1};marine.version=-1;u.landed=true;
    }
   }
   if(u.name==='Raft'&&!moving&&u.owner===s.faction)s.stock.F+=dt*.4;
  }
  if(d||u.name==='Sea Fortress')u.cool-=dt*spellHaste(s,u);if(u.cool>0||d&&!d.attack&&!u.captain)continue;
  const gun=battery&&u.name!=='Sea Fortress'?catalog[u.name]:null;
  if(u.tactic?.kind==='Move')continue;
  const reach=weatherRange(s,u,d?.range||gun?.range||(u.captain?4:13))*tailwindRange(s,u,catalog[u.name].kind);
  const enemies=[...s.fleet,...(battery?[]:[...s.buildings,...s.units])].filter(v=>!(v.hiddenUntil>s.time)&&hostile(s,u.owner,v.owner)&&(!v.submerged||visibleShip(s,v,u.owner))&&!weatherHidden(s,v,u.owner)&&dist(u,v)<=reach);
  const target=enemies.sort((a,b)=>dist(u,a)-dist(u,b))[0];if(!target)continue;
  const aura=s.fleet.some(v=>v.owner===u.owner&&v.name==='Galleon Ship'&&dist(v,u)<=8);
  let damage=(.9+.001*(u.morale??100))*rageDamage(s,u)*((d?.attack||gun?.attack||0)+(u.captain?catalog['Escort Merchant Captain'].attack:0)||44)*(aura?1.15:1)*(u.craneUntil>s.time?1.35:1)*(u.hiddenUntil>s.time&&Math.sin(target.heading||0)*(u.x-target.x)+Math.cos(target.heading||0)*(u.z-target.z)<=0?1.4:1);
  if(u.name==='Sea Fortress'&&ships[target.name])damage*=1.75;
  if(u.name==='Destroyer'&&target.name==='Submarine')damage*=2.5;
  if(u.name==='Submarine'&&['Battleship','Galleon Ship','Modern Cargo Freighter'].includes(target.name))damage*=2;
  if(u.name==='Copper War Ship'&&dist(u,target)<2)damage*=1.9;
  if(u.name==='Copper Bomber Ship'&&(['Maritime Port','Sea Fortress'].includes(target.name)||enemies.filter(v=>dist(v,target)<2.8).length>=3))damage*=2.5;
  if(u.grossUntil>s.time&&(Math.imul(s.next+Math.floor(s.time*10),2654435761)>>>0)%5===0){u.cool=(d?.period||gun?.period||2.2)/(u.oathUntil>s.time?1.3:1);continue;}
  for(let i=0;i<(d?.salvo||1);i++)s.seaShots.push({id:s.next++,owner:u.owner,name:u.name,x:u.x,z:u.z,tx:target.x,tz:target.z,target:target.id,damage,start:s.time+i*.07,end:s.time+.25+dist(u,target)/16+i*.07});
  attackSound(s,u);u.firedAt=s.time;u.aim=Math.atan2(target.x-u.x,target.z-u.z);u.cool=(d?.period||gun?.period||2.2)/(u.oathUntil>s.time?1.3:1);
 }
 for(const shot of s.seaShots.filter(p=>p.end<=s.time)){
  const splash=(ships[shot.name]?.splash||0)*(shot.name==='Copper Bomber Ship'&&built(s,'Munitions & Oil Workshop',shot.owner)?1.15:1);
  for(const v of [...s.fleet,...s.buildings,...s.units]){
   if(!hostile(s,shot.owner,v.owner)||!(v.id===shot.target||splash&&Math.hypot(v.x-shot.tx,v.z-shot.tz)<=splash))continue;
   if(!ships[v.name]){hit(s,v,shot.damage,shot);continue;}
   if(!weatherConnects(s,true,v))continue;
   if(s.avoidSector&&dist(v,s.avoidSector)<10&&v.owner===s.faction&&(Math.imul(shot.id,2654435761)>>>0)%10===0)continue;
   let damage=shot.damage*(v.hull===1.2&&shot.name==='Copper Bomber Ship'?.8:1);
   if(v.name==='Iron Plated War Ship'&&['Sea Fortress','Medium Ship','Copper War Ship','Wooden Tiny Boat'].includes(shot.name))damage*=.7;
   if(v.name==='Wooden Plated Copper Boat'&&['Wooden Tiny Boat','Copper Bomber Ship'].includes(shot.name))damage*=.8;
   if(shot.name==='Aircraft Carrier'&&s.fleet.some(a=>a.name==='Cruiser'&&a.owner===v.owner&&dist(v,a)<=8))damage*=.6;
   const armor=s.fleet.some(a=>a.name==='Galleon Ship'&&a.owner===v.owner&&dist(v,a)<=8)?1.15:1;
   coastalMorale(s,v,hostile,true);
   v.hp-=Math.max(1,damage*(1-mythicBonus(s,v,'armor'))-(shot.name==='Submarine'?0:ships[v.name].armor*(unbrokenFleet(s,v,true)?1.15:1)*(v.corrodedUntil>s.time?.5:1)*armor*(v.plating||1)*(v.craneUntil>s.time?1.3:1)*(s.reconUntil>s.time&&v.owner!==s.faction?.75:1)));
   if(v.hp<=0)sinkShip(s,v);
  }
 }
 s.seaShots=s.seaShots.filter(p=>p.end>s.time);
}
