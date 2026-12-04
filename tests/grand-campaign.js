import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {newGame,tick,spawn,available,place} from '../src/kingdoms/sim.js';
import {decode} from '../src/kingdoms/saves.js';
import {launchShip,steer} from '../src/sim/NavalSystem.ts';
import {recruitAir} from '../src/sim/AirNavLayer.ts';
import {seaPath,navigable} from '../src/sim/SeaNavGrid.ts';
import {catalog} from '../src/data/buildings.ts';
import {completedStages,finishStage,stages,tickStage} from '../src/modes/campaign/stages.ts';
import {bosses,waveBoss} from '../src/data/bosses.ts';

const values=new Map(),storage={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)};
assert.deepEqual([5,10,15,20,25].map(waveBoss),['batu','borin','morvath','ignis','batu']);
let frontier=newGame({campaign:'grand',stage:1,weatherMode:'Clear'});
for(const [x,z] of [[8,5],[7,5]])assert.equal(place(frontier,'Farm',x,z),'Farm placed');
for(let step=0;step<1800&&!frontier.stageVictory&&!frontier.defeated;step++){
 tick(frontier,.05);
 if(step===200)frontier=decode(JSON.stringify(frontier));
}
assert.equal(frontier.stageVictory,true,'Builders, the raid, and combat should resolve a full opening mission');
const milestones=[];
for(let id=1;id<=15;id++){
 const d=stages[id-1],s=newGame({campaign:'grand',stage:id}),m=s.grand;
 assert.equal(s.era,d.era);
 assert.equal(completedStages(storage),id-1);
 finishStage(storage,id+1);
 assert.equal(completedStages(storage),id-1);
 tick(s,.05);
 assert.ok(!s.stageVictory&&!s.units.some(u=>u.boss));
 decode(JSON.stringify(s));
 // Use the player construction and recruitment entry points. Fast-forward construction timers.
 const home=s.buildings[0];
 for(const name of d.build||[]){
  assert.ok(available(s,catalog[name]));
  let site;
  for(let range=1;range<=12&&!site;range++)for(let dx=-range;dx<=range&&!site;dx++)for(let dz=-range;dz<=range;dz++){
   if(Math.max(Math.abs(dx),Math.abs(dz))!==range)continue;
   const x=home.x+dx,z=home.z+dz;
   if(place(s,name,x,z,true)==='Ready'){site={x,z};break;}
  }
  assert.ok(site,d.title+' needs a valid construction site for '+name);
  assert.equal(place(s,name,site.x,site.z),name+' placed');
  s.buildings.at(-1).ready=0;
 }
 for(const name of d.deploy||[]){
  const air=catalog[name].kind==='air';
  const facility=s.buildings.find(b=>b.owner===s.faction&&catalog[b.name].kind===(air?'airfield':'harbor'));
  assert.equal(air?recruitAir(s,name,facility):launchShip(s,name,facility.id),name+' launched');
  if(!air){
   const ship=s.fleet.at(-1);
   let berth;
   for(let dx=-6;dx<=6&&!berth;dx++)for(let dz=-6;dz<=6;dz++){
    const p={x:facility.x+dx,z:facility.z+dz};
    if(Math.hypot(dx,dz)>3&&navigable(s,ship,p.x,p.z)&&seaPath(s,ship,p)?.length){berth=p;break;}
   }
   assert.ok(berth);steer(s,ship,berth);Object.assign(ship,ship.route.at(-1));ship.route=[];
  }
 }
 // Supply the battlefield outcomes individually to exercise all victory gates.
 for(const p of m.targets){
  if(d.capture){s.buildings.find(b=>b.id===p.id).hp=1;spawn(s,'Militia',p.x,p.z+1,s.faction);}
  else s.buildings=s.buildings.filter(b=>b.id!==p.id);
 }
 for(const p of m.mines){if(id===13)spawn(s,'Militia',p.x,p.z,s.faction);else s.veins.find(v=>v.x===p.x&&v.z===p.z).remaining=0;}
 for(const uid of m.wagons)Object.assign(s.units.find(u=>u.id===uid),m.end);
 if(id===14){s.fleet=s.fleet.filter(v=>!m.subs.includes(v.id));m.landed=true;}
 for(let wave=0;wave<(d.waves||0);wave++){
  s.time=m.next;tickStage(s,spawn);assert.equal(m.waves,wave+1);
  assert.ok(m.attackers.length&&!m.boss&&!s.stageVictory);
  s.units=s.units.filter(u=>!m.attackers.includes(u.id));
 }
 tickStage(s,spawn);
 if(d.boss){
  const b=s.units.find(u=>u.id===m.boss);
  assert.equal(b.bossId,d.boss);assert.equal(b.owner,bosses[d.boss].faction);assert.ok(!s.stageVictory);
  milestones.push([id,b.bossId]);s.units=s.units.filter(u=>u!==b);tickStage(s,spawn);
 }
 assert.ok(s.stageVictory,d.title);
 finishStage(storage,id);assert.equal(completedStages(storage),id);
}
assert.deepEqual(milestones,[[5,'korvin'],[10,'aurelia'],[15,'malakor']]);
const registry=JSON.parse(readFileSync(new URL('../src/data/ArtDef.json',import.meta.url)));
for(const path of Object.values(registry)){
 const png=readFileSync(new URL('../public/assets/icons/'+path,import.meta.url));
 assert.equal(png.toString('ascii',1,4),'PNG');assert.equal(png.readUInt32BE(16),128);assert.equal(png.readUInt32BE(20),128);
}
console.log('15 playable stage initializations, save round trips, objective gates, sequential unlocks, three boss milestones and '+Object.keys(registry).length+' badge images passed.');
