import {newGame,spawn,tick,place,order} from '../src/kingdoms/sim.js';
import {formSquad,march,formations} from '../src/kingdoms/formations.js';
import {catalog,factions} from '../src/kingdoms/catalog.js';
import {clearSegment,refreshGrid} from '../src/kingdoms/navigation.js';

const types={Wedge:'Heavy Knight',Loose:'Pixie Archer',Shielded:'Militia',Square:'Spearman',Column:'Gatherer'};
const pairs=[['Wedge','Loose'],['Loose','Shielded'],['Shielded','Wedge']];
const owners=Object.keys(factions),results=new Map();
let violations=0;
for(let index=0;index<100;index++){
 const rotation=Math.floor(index/3)%owners.length;
 const owner=owners[rotation],rival=owners[(rotation+1)%owners.length];
 const s=newGame({mode:'Sandbox',size:22,era:4,faction:owner,neutralDensity:'Off',opponents:0,free:true});
 s.units=[];s.buildings=s.buildings.filter(b=>b.id===s.primaryHall);Object.assign(s.buildings[0],{x:1,z:1,cool:Infinity});refreshGrid(s);s.seed=index+1;s.treaties[rival]='War';
 const matchup=pairs[index%3],left=index%2?owner:rival;
 for(const [side,f] of [owner,rival].entries()){
  const mode=matchup[side],x=f===left?4:17;
  const members=[0,1,2].map(i=>spawn(s,types[mode],x,10+i,f));
  const leader=members[0];
  // Give both controllers the same formation command and movement implementation.
  s.faction=f;formSquad(s,leader,mode);
 }
 s.faction=owner;
 for(let step=0;step<600;step++){
  if(step%10===0)for(const q of s.squads){
   const foe=s.units.filter(u=>u.owner!==q.owner).sort((a,b)=>Math.hypot(a.x-q.x,a.z-q.z)-Math.hypot(b.x-q.x,b.z-q.z))[0];
   if(!foe)continue;
   const gap=Math.hypot(foe.x-q.x,foe.z-q.z);
   if(q.formation==='Shielded'&&gap<9 || q.formation==='Loose'&&gap<=catalog[types.Loose].range){
    q.route=[];q.goal=null;
   }else march(s,q,Math.round(foe.x),Math.round(foe.z));
  }
  tick(s,.1);
  for(const u of s.units)if(!clearSegment(s,u.owner,u,u))violations++;
  if(!s.units.some(u=>u.owner===owner)||!s.units.some(u=>u.owner===rival))break;
 }
 const key=matchup.join(' vs '),row=results.get(key)||{first:0,second:0,timeout:0};
 if(!s.units.some(u=>u.owner===rival))row.first++;
 else if(!s.units.some(u=>u.owner===owner))row.second++;
 else row.timeout++;
 results.set(key,row);
}
console.table(Object.fromEntries(results));
console.log('100 seeded three-unit engagements. Blocked-cell observations:',violations);
let crossings=0;
for(const owner of owners)for(const name of Object.keys(formations)){
 const s=newGame({mode:'Sandbox',size:22,era:4,faction:owner,neutralDensity:'Off',opponents:0,free:true});
 s.units=[];const u=spawn(s,types[name],8,11,owner);spawn(s,types[name],8,12,owner);
 for(let z=1;z<s.size-1;z++)if(z!==14)place(s,'Wooden Wall',11,z);
 formSquad(s,u,name);order(s,u,15,13);
 for(let i=0;i<300;i++){tick(s,.1);for(const v of s.units)if(!clearSegment(s,v.owner,v,v))violations++;}
 if(s.squads.length===1 && s.squads[0].members.every(id=>s.units.find(v=>v.id===id)?.x>11))crossings++;else console.error('Stalled:',owner,name);
}
console.log('Wall passages completed:',crossings,'/ '+(owners.length*Object.keys(formations).length)+'. Total blocked-cell observations:',violations);
if(violations||crossings!==owners.length*Object.keys(formations).length)process.exitCode=1;
