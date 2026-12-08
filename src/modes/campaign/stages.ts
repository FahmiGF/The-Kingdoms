import {bosses,crownBoss} from '../../data/bosses.ts';
import {techs} from '../../data/technologies.ts';
import {distance,routeOrder} from '../../sim/Pathfinding.ts';
import {commission} from '../../sim/NavalSystem.ts';
import {neighbors,seaCell,navigable} from '../../sim/SeaNavGrid.ts';

interface Stage {
  title:string; era:number; objective:string; enemy:string; sea?:string; boss?:string; waves?:number;
  targets?:[string,number]; build?:string[]; deploy?:string[]; capture?:boolean;
}
export const stages:Stage[]=[
 {title:'Carpathian Foothills',era:1,enemy:'Goblins',objective:'Raise two farms and repel the frontier raid.',build:['Farm','Farm'],waves:1},
 {title:'Timber Toll Road',era:2,enemy:'Steppe Nomads',objective:'Fortify the crossing with a Stone Gate and Stone Ballista.',build:['Stone Gate','Stone Ballista']},
 {title:'Visegrád Supply Depot',era:3,enemy:'Goblins',objective:'Escort the supply caravan and build a Stone Catapult.',build:['Stone Catapult']},
 {title:'Breadfield Outskirts',era:4,enemy:'Undead Legion',objective:'Complete the Corvinus Royal Library and protect it from two raids.',build:['Corvinus Royal Library'],waves:2},
 {title:'Siege of the Raven Keep',era:4,enemy:'Humans',objective:'Breach the keep and defeat Iron-Marshal Korvin.',targets:['Castle Keep',1],boss:'korvin'},
 {title:'Shattered Trade Straits',era:2,enemy:'Goblins',sea:'Shattered Atolls & Trade Straits',objective:'Build a Maritime Port, launch two Trading Boats and destroy the pirate harbor.',build:['Maritime Port'],deploy:['Trading Boat','Trading Boat'],targets:['Maritime Port',1]},
 {title:'Whispering Silverwood',era:2,enemy:'Elves',objective:'Deliver all three supply wagons through the woodland ambush.',waves:1},
 {title:'Ironspine Highlands',era:3,enemy:'Dwarves',objective:'Exhaust the three marked ore veins, construct a Magnetic Factorium and raze the keep.',build:['Magnetic Factorium'],targets:['Castle Keep',1]},
 {title:'Skies of the Crimson Peak',era:3,enemy:'Draconic Order',objective:'Build a Timber Airstrip, deploy both plated and fiery eagles and a Wright plane, and destroy four batteries.',build:['Medieval Timber Airstrip'],deploy:['Iron Plated Eagle','Trained Oily Fiery Eagle','Wooden Wrights Brother Plane'],targets:['Stone Ballista',4]},
 {title:'The Astral Sanctum',era:4,enemy:'Spirits',objective:'Survive three arcane waves and defeat Arch-Spirit Aurelia.',waves:3,boss:'aurelia'},
 {title:'The Black-Powder Blockade',era:4,enemy:'Undead Legion',sea:'Archipelago of Broken Crowns',objective:'Deploy a Galleon and Copper Bomber Ship, then secure both island fortresses.',deploy:['Galleon Ship','Copper Bomber Ship'],targets:['Sea Fortress',2],capture:true},
 {title:'Valley of Ash & Alchemy',era:4,enemy:'Undead Legion',objective:'Build a Spell Factory and Chemical Factorium, survive five waves and purge three crypts.',build:['Spell Factory','Chemical Factorium'],waves:5,targets:['Boneyard Crypt',3]},
 {title:'Bauxite Ridge',era:5,enemy:'Draconic Order',objective:'Secure both aluminium deposits, build an airbase and deploy Apaches and jets against the SAM sites.',build:['Modern Airbase & Helipad'],deploy:['Apache','Fighter Jet'],targets:['Anti-Air Flak Tower',2]},
 {title:'The Abyssal Ring Sea',era:5,enemy:'Demons',sea:'The Abyssal Ring Sea',objective:'Use destroyer sonar to hunt submarines, bombard the walls and land an assault force.',deploy:['Destroyer','Battleship','Amphibious Assault Craft'],targets:['Reinforced Concrete Wall',2]},
 {title:'The Shattered Throne',era:5,enemy:'Demons',objective:'Breach both concrete rings and withstand the coalition assault to draw out Malakor.',targets:['Reinforced Concrete Wall',2],waves:3,boss:'malakor'}
];
const progressKey='kingdoms.grandCampaign.completed';
export function completedStages(storage){const n=Number(storage.getItem(progressKey));return Number.isInteger(n)?Math.max(0,Math.min(15,n)):0;}
export function finishStage(storage,id){if(id===completedStages(storage)+1&&id<=stages.length)storage.setItem(progressKey,String(id));}
const living=(list,name,owner)=>list.filter(o=>o.name===name&&o.owner===owner&&o.hp>0&&!o.ready);
export function setupStage(s,id,spawn,structure,ocean){
 const d=stages[id-1],home=s.buildings[0],base=ocean?.homes[1]??{x:s.size-8,z:s.size-8};
 const m=s.grand={id,base,end:null,targets:[],wagons:[],mines:[],subs:[],waves:0,attackers:[],next:id===1?42:id===7?4:12,secured:[],deployed:{},boss:null};
 s.treaties[d.enemy]='War';
 s.tech=techs.filter(t=>t.era<=s.era).map(t=>t.name);
 for(const key of Object.keys(s.stock))s.stock[key]=600;
 s.rp=450;
 if(id===7||id===8||id===9||id===13){
  for(let z=3;z<s.size-3;z++)for(let x=3;x<s.size-3;x++){
   if(id===7&&Math.abs(z-home.z-4)>1&&(x+2*z)%5<3)s.terrain[z*s.size+x]='forest';
   if(id!==7&&Math.abs(z-(9+5*Math.sin(x*.21+id)))<2)s.terrain[z*s.size+x]=id===8?'iron':'stone';
  }
 }
 if(id===6||id===11)s.wiring=3;
 if(id===14)s.tech=s.tech.filter(name=>!['Global Radar Telemetry','Magnetic Sub-Detector'].includes(name));
 for(let i=0;i<8;i++)spawn(s,i<3?'Gatherer':s.era<3?'Militia':'Heavy Knight',home.x-2+i%4,home.z+2+Math.floor(i/4),s.faction);
 if(d.targets)for(let i=0;i<d.targets[1];i++){
  const shore=ocean?.ports[1+i];
  const p=ocean?(id===6?shore:neighbors(shore).find(q=>seaCell(s,q.x,q.z)==='l')):{x:base.x-3*(i%2),z:base.z-3*Math.floor(i/2)};
  const radius=i===0?2:4;const z=id===15?base.z-radius:p.z;
  if(id===15)p.x=base.x;
  const target=structure(s,d.targets[0],p.x,z,d.enemy);
  if(id===13)target.sam=true;
  const marker={id:target.id,x:p.x,z,segments:[target.id]};m.targets.push(marker);
  if(id===15)for(let dx=-radius;dx<=radius;dx++)for(let dz=-radius;dz<=radius;dz++){
   if(Math.max(Math.abs(dx),Math.abs(dz))===radius&&(dx!==0||dz!==-radius))marker.segments.push(structure(s,d.targets[0],base.x+dx,base.z+dz,d.enemy).id);
  }
 }
 if(ocean&&id!==6)structure(s,id===14?'Modern Naval Base':'Medieval Shipyard',ocean.ports[0].x,ocean.ports[0].z,s.faction);
 if(id===6||id===11){
  const port=ocean.ports[1];
  for(const p of neighbors(port).filter(p=>navigable(s,{name:'Wooden Plated Copper Boat'},p.x,p.z)).slice(0,2))
   commission(s,id===6?'Wooden Plated Copper Boat':'Galleon Ship',d.enemy,p);
 }
 if(id===14){
  const port=ocean.ports[1];
  const cells=s.terrain.map((_,i)=>({x:i%s.size,z:Math.floor(i/s.size)})).filter(p=>navigable(s,{name:'Submarine'},p.x,p.z)).sort((a,b)=>distance(a,port)-distance(b,port));
  for(const p of [cells[1],cells[5]]){const sub=commission(s,'Submarine',d.enemy,p);Object.assign(sub,{submerged:true});m.subs.push(sub.id);}
 }
 if(id===7||id===3){
  m.end={x:home.x+14,z:home.z+4};
  for(let i=0;i<=14;i++)s.roads[(home.x+i)+','+m.end.z]={tier:1};
  for(let i=0;i<(id===7?3:1);i++)m.wagons.push(spawn(s,'Trade Caravan',home.x+i,home.z+4,s.faction).id);
 }
 if(id===8||id===13)for(let i=0;i<(id===8?3:2);i++){
  const p={x:home.x+4+i*3,z:home.z+5,metal:id===13?'Al':i===1?'Mg':'I',remaining:40,capacity:40};
  s.veins=s.veins.filter(v=>v.x!==p.x||v.z!==p.z);s.veins.push(p);m.mines.push({x:p.x,z:p.z});
 }
 if(id===8||id===12)structure(s,'Arsenal',home.x+3,home.z-2,s.faction);
 if(id===3)structure(s,'Iron Smeltery',home.x+3,home.z-2,s.faction);
 s.news=d.objective;
}
export function tickStage(s,spawn){
 const m=s.grand,d=stages[m.id-1],home=s.buildings.find(b=>b.id===s.primaryHall);
 if(!home||s.stageVictory)return;
 for(const id of m.wagons){
  if(m.secured.includes(id))continue;
  const wagon=s.units.find(u=>u.id===id);
  if(!wagon){s.defeated=true;s.lossReason='A supply wagon was lost';return;}
  if(distance(wagon,m.end)<2.5){if(!m.secured.includes(id))m.secured.push(id);}
  else if(!wagon.route.length)routeOrder(s,wagon,m.end,()=>false);
 }
 m.attackers=m.attackers.filter(id=>s.units.some(u=>u.id===id&&u.hp>0));
 if(m.waves<(d.waves||0)&&!m.attackers.length&&s.time>=m.next){
  m.waves++;m.next=s.time+20;
  for(let i=0;i<(m.id===1?2:2+m.waves);i++){
   const type=m.id===10?'High Archmage':m.id===12?'Skeleton Spearman':m.id===7?'Pixie Archer':'Militia';
   const owner=m.id===7&&i%2?'Fairies':m.id===15&&i%2?'Humans':m.id===12&&i%2?'Demons':d.enemy;
   const center=m.id===7?m.end:m.base;s.treaties[owner]='War';
   const u=spawn(s,type,center.x-1-i%3,center.z+(m.id===15?5:1)+Math.floor(i/3),owner);
   const goal=m.id===7?m.end:{x:home.x,z:home.z+1};
   m.attackers.push(u.id);routeOrder(s,u,goal,f=>f===s.faction);
  }
 }
 for(const name of d.deploy||[])m.deployed[name]=Math.max(m.deployed[name]||0,living([...s.fleet,...s.air],name,s.faction).length);
 for(const p of m.mines){
  if(m.id===13&&s.units.some(u=>u.owner===s.faction&&distance(u,p)<2.5))p.claimed=true;
 }
 if(d.capture)for(const p of m.targets){
  if(p.claimed)continue;
  if([...s.fleet,...s.units].some(u=>u.owner===s.faction&&distance(u,p)<4)&&!s.buildings.some(b=>b.id===p.id&&b.hp>b.maxHP*.25)){
   p.claimed=true;const fort=s.buildings.find(b=>b.id===p.id);if(fort)fort.owner=s.faction;
  }
 }
 if((d.build||[]).some(n=>living(s.buildings,n,s.faction).length<d.build.filter(x=>x===n).length)
 ||(d.deploy||[]).some(n=>m.deployed[n]<d.deploy.filter(x=>x===n).length)
 ||m.targets.some(p=>d.capture?!p.claimed:(p.segments||[p.id]).every(id=>s.buildings.some(b=>b.id===id&&b.hp>0)))
 ||m.subs.some(id=>s.fleet.some(u=>u.id===id))||m.id===14&&!m.landed
 ||m.mines.some(p=>m.id===13?!p.claimed:s.veins.some(v=>v.x===p.x&&v.z===p.z&&v.remaining>0))
 ||m.wagons.some(id=>!m.secured.includes(id))||m.waves<(d.waves||0)||m.attackers.length)return;
 if(d.boss&&!m.boss){
  const u=crownBoss(s,spawn(s,bosses[d.boss].body,m.base.x,m.base.z+(m.id===15?0:2),d.enemy),d.boss);
  m.boss=u.id;routeOrder(s,u,{x:home.x,z:home.z+1},f=>f===s.faction);return;
 }
 if(!m.boss||!s.units.some(u=>u.id===m.boss&&u.hp>0))s.stageVictory=true;
}
