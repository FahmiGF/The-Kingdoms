import {catalog,factions} from '../data/buildings.ts';
import {path,advance,clearSegment,distance} from './Pathfinding.ts';
import {roadAt,roadBonus} from './RoadSystem.ts';
export const prices={F:1,T:1.2,S:1.7,I:3,A:6};
export const owned=(s,name)=>s.buildings.filter(b=>b.owner===s.faction&&b.name===name&&!b.ready);
export const trading=s=>owned(s,'Trading Outpost').length>0;
export const fee=s=>owned(s,'Grand Bazaar').length?.06:.15;
export const partners=s=>Object.keys(factions).filter(f=>f!==s.faction&&s.treaties[f]!=='War'&&(s.seen.includes(f)||s.mode==='Sandbox'));
export function profile(f){const i=Object.keys(factions).indexOf(f),keys=Object.keys(prices);return {demand:keys[i%5],surplus:keys[(i+2)%5]};}
export function quote(s,k,n,buy){
 const pressure=s.market?.[k]||0,delta=(buy?1:-1)*n*.0004;
 const multiplier=Math.max(.35,1+pressure+delta/2);
 return Math.max(1,(buy?Math.ceil:Math.floor)(prices[k]*n*multiplier*(buy?1+fee(s):1-fee(s))*(k==='I'&&!buy&&s.faction==='Dwarves'?1.25:1)));
}
export function exchange(s,k,n,buy){
 if(!trading(s))return 'Complete a Trading Outpost first';
 if(!Object.hasOwn(prices,k)||!Number.isInteger(n)||n<1||n>100)return 'Invalid quantity';
 const gold=quote(s,k,n,buy);
 if(buy?s.stock.G<gold:s.stock[k]<n)return 'Insufficient stock';
 s.stock.G+=buy?-gold:gold;s.stock[k]+=buy?n:-n;s.market??={};s.market[k]=Math.max(-.65,(s.market[k]||0)+(buy?1:-1)*n*.0004);
 return (buy?'Bought ':'Sold ')+n+' for '+gold+' Gold';
}
function dock(s,b){return [[0,1],[1,0],[-1,0],[0,-1]].map(([dx,dz])=>({x:b.x+dx,z:b.z+dz})).filter(p=>clearSegment(s,s.faction,p,p)).sort((a,b)=>roadAt(s,b.x,b.z)-roadAt(s,a.x,a.z))[0];}
export function dispatchRoute(s,f,spawn){
 if(!trading(s)||!partners(s).includes(f))return 'Route unavailable';
 if(s.caravans.filter(c=>c.cargo).length>=1+2*owned(s,'Grand Bazaar').length)return 'All routes occupied';
 const source=owned(s,'Trading Outpost')[0],dest=s.buildings.find(b=>b.owner===f&&['market','trade'].includes(catalog[b.name].kind));
 const from=dock(s,source),to=dest?dock(s,dest):{x:s.size-2,z:s.size>>1},route=from&&to&&path(s,s.faction,from,to);
 if(!route)return 'No walkable trade route';
 const {demand}=profile(f);if(s.stock[demand]<10)return 'Requires 10 '+demand+' cargo';
 s.stock[demand]-=10;
 const c={id:s.next++,owner:f,...from,home:from,to,cargo:demand,route,outbound:true,length:route.length,progress:0,version:s.navVersion,escorts:[],paved:true};
 s.caravans.push(c);
 if(owned(s,'Caravan Stables').length){for(let i=0;i<2;i++){const u=spawn(s,'Militia',from.x,from.z,s.faction);u.escort=c.id;u.hiredEscort=true;c.escorts.push(u.id);}}
 return 'Caravan dispatched to '+f;
}
export function escort(s,id,unit){
 const c=s.caravans.find(v=>v.id===id&&v.cargo),u=s.units.find(v=>v.id===unit&&v.owner===s.faction&&!v.escort&&!v.site&&!v.scholar&&!v.garrison&&!v.young);
 if(!trading(s)||!c||!u||c.escorts.length>=4)return 'Escort unavailable';
 c.escorts.push(unit);u.escort=c.id;return u.name+' attached';
}
export function hireEscort(s,id,spawn){
 const c=s.caravans.find(v=>v.id===id&&v.cargo);
 if(!trading(s)||!c||c.escorts.length>=4||s.stock.G<15||s.treaties['Steppe Nomads']==='War')return 'Nomad escort unavailable';
 s.stock.G-=15;const u=spawn(s,'Steppe Lancer',c.x,c.z,s.faction);u.escort=c.id;u.hiredEscort=true;c.escorts.push(u.id);return 'Nomad escort hired';
}
import {awardGear} from './EquipmentSystem.ts';
export const broker={ 'Equipment Chest':80,'Royal Equipment Chest':300, 'Expedition Map':40,'Research Codex':65,'Mercenary Contract':90,'Hero Relic':120 };
export const cycle=s=>Math.floor(s.time/180);
export function purchase(s,item,spawn){
 if(item==='Hero Relic'&&s.relics.includes('Caravan Seal'))return 'Caravan Seal already owned';
 if(!trading(s)||!Object.hasOwn(broker,item)||s.stock.G<broker[item])return 'Purchase unavailable';
 s.broker??={};if(s.broker[item]===cycle(s))return 'Sold out until next refresh';
 const p=dock(s,owned(s,'Trading Outpost')[0]);if(!p)return 'Clear the outpost entrance';
 s.stock.G-=broker[item];s.broker[item]=cycle(s);
 if(item==='Equipment Chest')awardGear(s,1);
 if(item==='Royal Equipment Chest'||item==='Hero Relic')awardGear(s,3);
 if(item==='Expedition Map')s.expeditionMap=true;
 if(item==='Research Codex')s.rp+=40;
 if(item==='Mercenary Contract')for(let i=0;i<3;i++)spawn(s,'Spearman',p.x,p.z,s.faction);
 if(item==='Hero Relic'&&!s.relics.includes('Caravan Seal'))s.relics.push('Caravan Seal');
 return item+' purchased';
}
export function updateTrade(s,dt){
 for(const k of Object.keys(s.market||{}))s.market[k]*=Math.exp(-dt/60);
 if(!trading(s))return;s.tradeUnlocked=true;
 for(const c of [...s.caravans].filter(c=>c.cargo)){
  if(s.treaties[c.owner]==='War')continue;
  const goal=c.outbound?c.to:c.home;
  if(c.version!==s.navVersion||!c.route.length){c.route=path(s,s.faction,c,goal)||[];c.version=s.navVersion;}
  const speed=(.92+roadBonus(s,{...c,owner:s.faction}))*(owned(s,'Caravan Stables').length?1.15:1);
  const traveler={...c,owner:s.faction};advance(s,traveler,dt,speed*(1+.1*(s.future?.['Autonomous Logistics']||0)));Object.assign(c,{x:traveler.x,z:traveler.z,route:traveler.route,version:traveler.version});c.paved&&=roadAt(s,c.x,c.z)===2;
  c.progress=Math.max(0,Math.min(1,1-c.route.length/Math.max(1,c.length)));
  const guards=s.units.filter(u=>u.escort===c.id);c.escorts=guards.map(u=>u.id);
  if(Math.floor(s.time)!==Math.floor(s.time-dt))for(const u of guards)u.route=path(s,u.owner,u,c)||[];
  const raid=s.units.some(u=>(s.treaties[u.owner]==='War'||u.owner==='Cinder Brigands')&&distance(u,c)<2);
  if(raid&&s.lead!=='Genghis Khan'&&!guards.some(u=>distance(u,c)<3))c.loss=Math.min(1,(c.loss||0)+dt*.12);
  if(distance(c,goal)>.12)continue;
  if(c.outbound){c.outbound=false;c.route=[];continue;}
  const guildBonus=s.guildTrips>0?1.25:1;if(s.guildTrips>0)s.guildTrips--;
  const gain=Math.round((s.lead==='Gajah Mada'?1.25:1)*(guards.some(u=>u.name==='Escort Merchant Captain')?1.2:1)*guildBonus*10*prices[c.cargo]*2*1.3*(c.paved?1.15:1)*(s.units.some(h=>h.name==='Quetzalcoatl'&&h.owner===s.faction)?1.25:1)*(1+.1*(s.future?.['Global Trade Consortium']||0))*(1-(c.loss||0)));
  if(c.owner==='Dwarves'&&!c.loss&&!s.dwarfGrudge)s.relations.Dwarves=Math.min(100,s.relations.Dwarves+5);
  if(c.loss&&c.owner==='Dwarves')s.dwarfGrudge=true;
  s.stock.G+=gain;s.stock[profile(c.owner).surplus]+=Math.round(5*(1-(c.loss||0)));s.news=c.owner+' caravan returned · '+gain+' Gold';s.history.unshift(s.news);s.history.length=Math.min(12,s.history.length);
  s.units=s.units.filter(u=>!(u.hiredEscort&&u.escort===c.id));for(const u of guards)delete u.escort;s.caravans.splice(s.caravans.indexOf(c),1);
 }
}
