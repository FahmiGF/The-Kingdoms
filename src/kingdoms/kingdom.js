import {mood} from '../sim/HappinessSystem.ts';
import {accrue} from '../sim/ProductionSystem.ts';
import {catalog} from './catalog.js';
import {path,advance,distance,clearSegment} from './navigation.js';
export function climate(s){
 const phase=s.time%120;
 return {light:s.crisis==='Undead Eclipse'&&s.crisisUntil>s.time?'Night':phase<15?'Dawn':phase<65?'Day':phase<85?'Dusk':'Night',weather:s.squall?'Rain':s.wave?.phase==='Combat'&&s.wave.mutator==='Night Fog'?'Mist':['Clear','Mist','Rain','Clear'][Math.floor(s.time/75)%4]};
}
export function vision(s){
 const cells=new Uint8Array(s.size*s.size);
 for(const o of [...s.buildings,...s.units,...(s.fleet||[]),...(s.air||[])]){
  if(o.owner!==s.faction||o.ready>0)continue;
  const kind=catalog[o.name].kind,range=o.name==='Prospector'?10:o.name==='Radar & Early-Warning Outpost'?18:o.name==='Fighter Jet'?8:o.name==='Swift Leather Owl'?14:o.name==='Modern Airbase & Helipad'?10:o.sam?11:['Destroyer','Radar Watchpost','Modern Naval Base'].includes(o.name)?14:o.name==='Coastal Lighthouse'?18:o.name==='Aircraft Carrier'?24:o.name==='Odin'?18:o.name==='Observatory'?16:o.name==='Spirit Obelisk'?14:kind==='tower'?11:kind==='hall'?8:5+4*(o.hero?.learned?.["Scout's Eye"]||0);
  for(let z=Math.max(0,Math.floor(o.z-range));z<=Math.min(s.size-1,Math.ceil(o.z+range));z++)
  for(let x=Math.max(0,Math.floor(o.x-range));x<=Math.min(s.size-1,Math.ceil(o.x+range));x++)
   if(Math.hypot(x-o.x,z-o.z)<=range)cells[z*s.size+x]=1;
 }return cells;
}
export function claims(s){
 const centers=s.buildings.filter(b=>b.ready<=0&&(['hall','tower'].includes(catalog[b.name].kind)||b.name==="Storyteller's Hearth"));
 const mills=s.buildings.filter(b=>b.owner===s.faction&&!b.ready&&b.name==='Sawmill'),quarries=s.buildings.filter(b=>b.owner===s.faction&&!b.ready&&b.name==='Stone Quarry');
 const resources={stone:0,iron:0,forest:0};let friction=new Set();
 for(let z=1;z<s.size-1;z++)for(let x=1;x<s.size-1;x++){
  const t=s.terrain[z*s.size+x];let owner=null,best=Infinity,inside=false,others=[];
  for(const b of centers){const d=Math.hypot(b.x-x,b.z-z);if(d>(b.name==="Storyteller's Hearth"?7:5))continue;if(b.owner===s.faction)inside=true;else others.push(b.owner);if(d<best){best=d;owner=b.owner;}}
  if(inside)for(const f of others)friction.add(f);
  if(owner===s.faction&&Object.hasOwn(resources,t))resources[t]+=t==='forest'&&mills.some(b=>Math.hypot(b.x-x,b.z-z)<=8)?1.3:t==='stone'&&quarries.some(b=>Math.hypot(b.x-x,b.z-z)<=8)?1.35:1;
 }
 return {resources,friction:[...friction]};
}
export function tradeRoutes(s,dt){
 for(const c of s.caravans){
  if(c.cargo||!s.buildings.some(b=>b.name==='Trading Outpost'&&b.owner===s.faction&&!b.ready))continue;
  if(s.treaties[c.owner]!=='Trade')continue;
  const source=s.buildings.find(b=>b.owner===s.faction&&catalog[b.name].kind==='market'&&!b.ready);
  const dest=s.buildings.find(b=>b.owner===c.owner&&catalog[b.name].kind==='market'&&!b.ready);
  if(!source||!dest)continue;
  if(c.x==null){const p=approach(s,source);if(!p)continue;Object.assign(c,p,{outbound:true,route:[],version:-1});}
  const target=approach(s,c.outbound?dest:source);if(!target)continue;
  if(c.version!==s.navVersion||!c.route?.length){c.route=path(s,s.faction,c,target)||[];c.version=s.navVersion;}
  advance(s,c,dt,.92);
  if(distance(c,target)<.1){if(!c.outbound)s.stock.G+=30*(1+.15*s.units.reduce((n,u)=>n+(u.hero?.learned?.["Tax Collector's Favor"]||0),0));c.outbound=!c.outbound;c.version=-1;}
 }
}
function approach(s,b){return [[0,1],[1,0],[0,-1],[-1,0]].map(([dx,dz])=>({x:b.x+dx,z:b.z+dz})).find(p=>clearSegment(s,s.faction,p,p));}
function enclosedHall(s){
 const hall=s.buildings.find(b=>b.owner===s.faction&&b.name==='Town Hall');
 if(!hall)return false;
 const barriers=new Set();
 for(const b of s.buildings)if(!b.ready&&b.owner===s.faction&&['Stone Wall','Stone Gate'].includes(b.name)){
  barriers.add(b.z*s.size+b.x);if(b.name==='Stone Gate')barriers.add(b.z*s.size+b.x+1);
 }
 if(barriers.size<4)return false;
 const queue=[[hall.x,hall.z]],seen=new Set([hall.z*s.size+hall.x]);
 for(let i=0;i<queue.length;i++){
  const [x,z]=queue[i];if(x<=0||z<=0||x>=s.size-1||z>=s.size-1)return false;
  for(const [a,b] of [[x+1,z],[x-1,z],[x,z+1],[x,z-1]]){
   const k=b*s.size+a;if(!seen.has(k)&&!barriers.has(k)){seen.add(k);queue.push([a,b]);}
  }
 }
 return true;
}
export function governance(s,dt){
 if(!s.domain||s.domainVersion!==s.navVersion){s.domain=claims(s);s.domainVersion=s.navVersion;if(!s.stoneRing&&enclosedHall(s)){s.stoneRing=true;s.score+=8;s.history.unshift('First stone circuit · +8 era score');}}
 const r=s.domain.resources;
 const industry=s.tech.includes('Industrial Metallurgy')?1.4:1;
 const boost=mood(s.happiness).output*(1+.1*s.units.reduce((n,u)=>n+(u.hero?.learned?.['Inspiring Presence']||0),0));
 s.stock.I+=r.iron*.018*dt*boost*industry;s.stock.S+=r.stone*.025*dt*boost*industry;s.stock.T+=r.forest*.021*dt*boost*(s.tech.includes('Foraging & Axes')?1.25:1);
 if(s.faction!=='Spirits')s.stock.F=Math.max(0,s.stock.F-dt*s.units.filter(u=>u.owner===s.faction).length*({Half:.004,Normal:.008,Double:.016}[s.rations]));
 else s.stock.G=Math.max(0,s.stock.G-dt*.01*s.units.filter(u=>u.owner===s.faction).length);
 for(const f of s.domain.friction)s.relations[f]=Math.max(-100,s.relations[f]-dt*.035);
 for(const b of s.buildings){
  if(b.owner!==s.faction||b.ready>0)continue;
  if(b.name==='Infernal Forge'&&s.stock.I>=.2*dt&&s.stock.G>=.2*dt){s.stock.I-=.2*dt;s.stock.G-=.2*dt;accrue(s,b,'A',.4*dt*mood(s.happiness).output);}
  if(b.name==='Arcane Sanctum')accrue(s,b,'RP',dt*.5*mood(s.happiness).output);

 }
 tradeRoutes(s,dt);
}
