import {commission} from '../sim/NavalSystem.ts';
import {neighbors,navigable,seaCell,seaPath} from '../sim/SeaNavGrid.ts';
import {awardGear} from '../sim/EquipmentSystem.ts';
import {newHeroProgress} from '../kingdoms/heroes.js';
import {catalog} from '../data/buildings.ts';
import {routeOrder,clearSegment,distance} from '../sim/Pathfinding.ts';
export const futureTechs=['Hyper-Masonry','Autonomous Logistics','Aether Mastery','Global Trade Consortium'];
export const crises=['Abyssal Rift Surge','The Great Blight','Khaganate Stampede','Undead Eclipse'];
export const royalBoons={arrows:'Extra tower arrow',road:'Stone highway speed',caravan:'Royal caravan grant'};
export function startSurvival(s,structure){
 if(s.mode==='Endless'){s.future={};s.landmarks=[{name:'Eastern trade gate',x:s.size-2,z:s.size>>1}];
  for(let i=0;i<12;i++){
   const x=s.scenario?2+(i*37)%(s.size-4):12+(i*37)%150,z=s.scenario?2+(i*51)%(s.size-4):13+(i*51)%150;
   if(!s.scenario||!['water','cliff'].includes(s.terrain[z*s.size+x]))s.landmarks.push({name:'Ancient ruins',x,z});
  }
  s.nextCrisis=900;s.crisisCount=0;return;}
 if(s.mode!=='Wave Defense')return;
 s.wave={number:0,phase:'Prep',until:45,kills:0,mitigated:0};s.boons={};s.roads={};s.roadVersion=1;
 if(s.scenario){
  s.stock={C:0,Mg:0,Cu:0,Bz:0,Al:0,T:300,S:220,G:150,F:160,I:10,A:0};
  if(s.scenario.triggers.length)s.wave.until=s.scenario.triggers[0].at;
  return;
 }
 const mid=s.size>>1;
 if(s.seaMap){
  const coast=s.terrain.map((t,i)=>({x:i%s.size,z:Math.floor(i/s.size)})).filter(p=>seaCell(s,p.x,p.z)==='s'&&neighbors(p).some(n=>seaCell(s,n.x,n.z)==='l')).sort((a,b)=>distance(a,{x:mid,z:mid})-distance(b,{x:mid,z:mid}))[0];
  structure(s,'Tribal Landing',coast.x,coast.z,s.faction);
  const berth=neighbors(coast).find(p=>navigable(s,{name:'Wooden Tiny Boat'},p.x,p.z));if(berth)commission(s,'Wooden Tiny Boat',s.faction,berth);
  s.stock={Cu:0,Bz:0,Al:0,T:300,S:220,G:150,F:160,I:10,A:0};s.tech.push('Coastal Rafting');return;
 }
 for(let i=2;i<s.size-2;i++)for(const [x,z] of [[mid,i],[i,mid]])if(x!==mid||z!==mid)s.roads[x+','+z]={tier:1};
 // Both rings have gates where the four approach roads enter.
 for(const radius of [3,6]){
  for(const side of [-1,1]){
   const edge=mid+side*radius;
   structure(s,'Wooden Gate',mid,edge,s.faction);
   structure(s,'Wooden Gate',edge,mid,s.faction);
   for(let offset=-radius;offset<=radius;offset++){
    if(offset!==0&&offset!==1)structure(s,'Wooden Wall',mid+offset,edge,s.faction);
    if(offset!==0&&Math.abs(offset)<radius)structure(s,'Wooden Wall',edge,mid+offset,s.faction);
   }
  }
 }
 s.stock={Cu:0,Bz:0,Al:0,T:300,S:220,G:150,F:160,I:10,A:0};s.tech.push('Timbercraft','Cartography');
}
export function future(s,name){
 if(s.mode!=='Endless'||s.era!==5||!futureTechs.includes(name)||!s.futureOpen)return 'Complete the Modern milestone first';
 const rank=s.future[name]||0,cost=300+rank*60;if(s.rp<cost)return cost+' RP required';
 s.rp-=cost;s.future[name]=rank+1;return name+' '+(rank+1);
}
export function skipPrep(s){
 if(s.wave?.phase!=='Prep'||s.wave.until<=s.time)return 'Preparation already ended';
 s.wave.until=s.time;s.stock.G+=25;return 'Wave called · +25 Gold';
}
export function chooseBoon(s,key){
 if(s.wave?.phase!=='Boon'||!Object.hasOwn(royalBoons,key))return 'No boon available';
 s.boons[key]=(s.boons[key]||0)+1;if(key==='caravan'){s.stock.G+=75;s.stock.S+=25;}
 s.wave.phase='Prep';s.wave.until=s.time+45;return royalBoons[key];
}
function assault(s,spawn,n,owner,bossName=null){
 const hall=s.buildings.find(b=>b.owner===s.faction&&b.name==='Town Hall');if(!hall)return;
 if(owner===s.faction)owner=s.faction==='Demons'?'Goblins':'Demons';s.treaties[owner]='War';
 if(s.seaMap){
  const dock=s.buildings.find(b=>b.owner===s.faction&&['Tribal Landing','Maritime Port'].includes(b.name))||hall;
  const water=s.terrain.map((_,i)=>({x:i%s.size,z:Math.floor(i/s.size)})).filter(p=>navigable(s,{name:'Copper War Ship'},p.x,p.z));
  const approaches=water.filter(p=>distance(p,dock)>12&&distance(p,dock)<18);
  const coast=water.filter(p=>distance(p,dock)<5).sort((a,b)=>distance(a,dock)-distance(b,dock));
  for(let i=0;i<Math.min(2+n,28)&&approaches.length;i++){
   const u=commission(s,n%5===0&&i===0?'Battleship':n>6?'Iron Plated War Ship':'Wooden Plated Copper Boat',owner,approaches[(i*17+n)%approaches.length]);
   if(u){
    u.waveUnit=true;u.hp*=1+n*.04;u.route=coast.length?seaPath(s,u,coast[0])||[]:[];
    if(i===0&&bossName){Object.assign(u,{boss:true,title:'Abyssal Flagship',hp:u.hp*2.5});s.bossUntil=s.time+180;}
   }
  }return;
 }
 const mid=s.size>>1,gates=[[mid,2],[s.size-3,mid],[mid,s.size-3],[2,mid]];
 const types=Object.values<{owner?:string;kind:string;era:number;name:string}>(catalog).filter(d=>d.owner===owner&&d.kind==='unit'&&d.era<=Math.max(1,Math.ceil(n/4)));
 for(let i=0;i<Math.min((4+n*2)*(s.wave?.mutator==='Swarm Rush'?1.5:1),120);i++){
  const [cx,cz]=gates[i%Math.min(4,1+Math.floor(n/3))],p={x:cx+(i%3)-1,z:cz+(Math.floor(i/3)%3)-1};
  if(!clearSegment(s,owner,p,p))continue;
  const name=i===0&&bossName?bossName:bossName==='Gatotkaca'&&i%5===1?'Mechanized Artillery':bossName==='Mars'&&i%2===1?'Heavy Knight':types[i%types.length].name,u=spawn(s,name,p.x,p.z,owner);
  u.waveUnit=true;u.hp*=1+n*.04;u.siegeFocus=s.wave?.mutator==='Siege Focus';
  if(i===0&&bossName){u.boss=true;u.hero=newHeroProgress();u.title=({Hercules:'Hercules of the Twelve Labors',Mars:"Mars's Cavalry Wedge",Anubis:'Anubis of the Underworld',Gatotkaca:'Gatotkaca & Siege Artillery'})[bossName]||bossName;u.hp*=4;s.bossUntil=s.time+180;}
  routeOrder(s,u,{x:hall.x,z:hall.z+1},f=>f===s.faction);
 }
}
export function updateSurvival(s,spawn,xp){
 if(s.mode==='Endless'){
  for(const site of s.landmarks)if(!site.explored&&site.name==='Ancient ruins'&&s.units.some(u=>u.owner===s.faction&&distance(u,site)<2)){
   site.explored=true;s.rp+=20;s.stock.G+=15;s.news='Ancient ruins explored · 20 RP and 15 Gold';
  }
 }
 if(s.mode==='Endless'&&s.time>=s.nextCrisis){
  const i=s.crisisCount++%4;s.crisis=crises[i];s.crisisUntil=s.time+120;s.nextCrisis+=900;s.news=s.crisis;
  if(i===0||i===2)assault(s,spawn,s.crisisCount,i===0?'Demons':'Steppe Nomads');return;
 }
 const w=s.wave;if(!w)return;
 if(!s.buildings.some(b=>b.name==='Town Hall'&&b.owner===s.faction)){s.defeated=true;return;}
 if(s.scenario?.triggers.length){
  if(!s.units.some(u=>u.waveUnit)&&!s.fleet?.some(u=>u.waveUnit)){
   w.phase=s.scenarioCursor<s.scenario.triggers.length?'Prep':'Complete';
   w.until=s.scenario.triggers[s.scenarioCursor]?.at??s.time;
  }
  return;
 }
 if(w.phase==='Prep'&&s.time>=w.until){
  w.phase='Combat';w.number++;w.mutator=['Night Fog','Siege Focus','Swarm Rush'][(w.number-1)%3];
  const bosses=['Hercules','Mars','Anubis','Gatotkaca'];
  assault(s,spawn,w.number,['Goblins','Steppe Nomads','Demons','Undead Legion'][(w.number-1)%4],w.number%5===0?bosses[(w.number/5-1)%4]:null);
 }else if(w.phase==='Combat'&&!s.units.some(u=>u.waveUnit)&&!s.fleet?.some(u=>u.waveUnit)){
  if(w.number%5===0)awardGear(s,w.number>=15?3:2);
  w.phase='Boon';s.bossUntil=0;s.rp+=30+w.number*5;for(const u of s.units.filter(u=>u.hero&&u.owner===s.faction))xp(s,u,35);
 }
}
