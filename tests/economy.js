import assert from 'node:assert/strict';
import {newGame,place,spawn,tick} from '../src/kingdoms/sim.js';
import {directive} from '../src/sim/TacticalOrders.ts';
import {mood,townHappiness} from '../src/sim/HappinessSystem.ts';
import {decode} from '../src/kingdoms/saves.js';
import {roadPlan} from '../src/sim/RoadSystem.ts';
import {solid} from '../src/sim/NavGrid.ts';
import {yieldRates} from '../src/ui/YieldRates.ts';

const game=()=>newGame({mode:'Sandbox',era:5,free:true,faction:'Spirits',opponents:0,neutralDensity:'Off'});
const run=(s,n)=>{for(let i=0;i<n*4;i++)tick(s,.25);};
function build(s,name){
 for(let z=4;z<s.size-2;z++)for(let x=4;x<s.size-2;x++){
  if(place(s,name,x,z,true)!=='Ready')continue;
  assert.match(place(s,name,x,z),/placed/);return s.buildings.at(-1);
 }
 throw Error('No site for '+name);
}
for(const [value,out] of [[64,.85],[65,1],[80,1],[81,1.1]])assert.equal(mood(value).output,out);
for(const tax of ['Normal','Heavy']){
 const s=game(),b=build(s,'Farm');s.tax=tax;
 run(s,9);assert.equal(b.lastYield,undefined);const balance=s.stock.F;
 const saved=decode(JSON.stringify(s));run(saved,1);const batch=saved.buildings.find(p=>p.id===b.id).lastYield;
 assert.equal(batch.sad,tax==='Heavy');assert.ok(Math.abs(saved.stock.F-balance-batch.batch.F)<1e-8);
 assert.ok(Math.abs(batch.batch.F-3*1.3*1.25*(tax==='Heavy'?.85:1))<1e-7);
}
{
 const s=game(),arch=build(s,'Triumphal Arch / Pagoda Gate');
 assert.equal(solid(s,s.faction,arch.x,arch.z),false);
 assert.equal(roadPlan(s,'Wooden Road',[{x:arch.x,z:arch.z}],true).tiles.length,1);
 const before=townHappiness(s);build(s,'Grand Festival Pavilion');assert.ok(townHappiness(s)>before);
}
{
 const s=game(),p=s.foodSites.find(n=>n.name==='Berry Bushes');
 const worker=spawn(s,'Basic Worker',p.x,p.z,s.faction);directive(s,worker,'Gather',null,'Forage');
 const before=s.stock.F;run(s,35);assert.ok(p.remaining<300);assert.ok(s.stock.F>=before+15);
 directive(s,worker,'Stop');run(s,121);assert.equal(p.remaining,300);
}
for(const name of ['Hunting Camp','Sheep Farm','Pig Farm','Cow Farm','Orchard & Bakery']){
 const s=game(),b=build(s,name),u=spawn(s,'Basic Worker',b.x+1,b.z,s.faction);
 directive(s,u,'Gather',null,'Tend');run(s,11);
 assert.equal(u.tactic.foodJob.id,b.id);assert.ok(b.lastYield.batch.F>0);
}
{
 const s=game();yieldRates(s,{F:120});s.time=10;assert.equal(yieldRates(s,{F:150}).F,3);

}
console.log('Food delivery and regrowth, staffed farms, happiness boundaries, saved ten-second payouts, walkable decorations and ribbon rates passed.');
