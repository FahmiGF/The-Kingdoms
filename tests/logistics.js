import assert from 'node:assert/strict';
import {newGame,spawn,tick,place,order} from '../src/kingdoms/sim.js';
import {decode} from '../src/kingdoms/saves.js';
import {roadPlan,finishRoads,lPath} from '../src/sim/RoadSystem.ts';
import {path,refreshGrid,clearSegment} from '../src/sim/Pathfinding.ts';
import {exchange,quote,dispatchRoute,updateTrade,purchase,owned,escort} from '../src/sim/TradeSystem.ts';
import {skipPrep,chooseBoon,updateSurvival} from '../src/modes/Survival.ts';
import {arc} from '../src/sim/ProjectileSystem.ts';
import {catalog,factions} from '../src/data/buildings.ts';
import {champions} from '../src/data/heroes.ts';

function sandbox(){return newGame({mode:'Sandbox',neutralDensity:'Off',era:3,free:true,opponents:0,faction:'Humans'});}
assert.equal(champions.length,18);assert.equal(Object.keys(factions).length,10);
assert.equal(Object.values(catalog).filter(d=>d.v7).length,12);
for(const [tier,gain] of [['Wooden Road',1],['Stone Road',2]]){
 const s=sandbox(),u=s.units[0];u.x=11;u.z=11;
 const points=lPath({x:10,z:11},{x:16,z:11});roadPlan(s,tier,points,true);
 s.time+=3;finishRoads(s);order(s,u,16,11);tick(s,.1);
 assert.ok(Math.abs(u.x-11-.1*(catalog[u.name].speed+gain))<.0001);
}
{
 const s=sandbox();s.free=false;s.stock.T=40;s.stock.S=40;
 const line=lPath({x:9,z:10},{x:13,z:10});
 roadPlan(s,'Wooden Road',line,true);assert.equal(s.stock.T,25);
 s.time=2;finishRoads(s);roadPlan(s,'Stone Road',line,true);assert.equal(s.stock.S,20);assert.equal(s.stock.T,25);
 s.time=5;finishRoads(s);
 const route=path(s,'Humans',{x:9,z:11},{x:13,z:11});assert.ok(route.some(p=>p.z===10));
 s.free=true;place(s,'Stone Wall',11,10);assert.ok(!path(s,'Humans',{x:9,z:11},{x:13,z:11}).some(p=>p.x===11&&p.z===10));
 assert.equal(roadPlan(s,'Stone Road',line,true).tiles,undefined);
}
{
 const s=sandbox();const gold=s.stock.G;assert.match(exchange(s,'F',10,true),/Outpost/);assert.equal(s.stock.G,gold);
 place(s,'Trading Outpost',9,12);s.stock.G=10000;let q=quote(s,'T',100,true);
 exchange(s,'T',100,true);assert.ok(quote(s,'T',100,true)>q);assert.ok(s.market.T>0);
 assert.match(purchase(s,'Research Codex',spawn),/purchased/);assert.match(purchase(s,'Research Codex',spawn),/Sold out/);
 s.stock.F=100;s.stock.T=100;s.stock.S=100;
 assert.match(dispatchRoute(s,'Elves',spawn),/dispatched/);
 const c=s.caravans.at(-1);escort(s,c.id,s.units[0].id);assert.equal(c.escorts.length,1);
 for(let i=0;i<15;i++){s.time+=.1;updateTrade(s,.1);}
 const loaded=decode(JSON.stringify(s));const startingGold=loaded.stock.G;
 loaded.buildings.find(b=>b.name==='Trading Outpost').ready=1;const x=loaded.caravans[0].x;
 updateTrade(loaded,1);assert.equal(loaded.caravans[0].x,x);assert.match(exchange(loaded,'S',10,true),/Outpost/);
 loaded.buildings.find(b=>b.name==='Trading Outpost').ready=0;
 for(let i=0;i<1500&&loaded.caravans.length;i++){loaded.time+=.1;updateTrade(loaded,.1);}
 assert.ok(loaded.stock.G>startingGold);loaded.time=179;assert.match(purchase(loaded,'Research Codex',spawn),/Sold out/);loaded.time=180;assert.match(purchase(loaded,'Research Codex',spawn),/purchased/);
 assert.equal(loaded.caravans.length,0);
}
{
 const s=sandbox();place(s,'Fortress',10,12);
 const u=spawn(s,'Goblin Raider',14,12,'Goblins');s.treaties.Goblins='War';const hp=u.hp;
 tick(s,.05);assert.equal(s.shots.length,4);assert.equal(new Set(s.shots.map(p=>p.x+','+p.z)).size,4);assert.equal(u.hp,hp);
 const p=s.shots[0];assert.ok(arc(p,(p.end+p.start)/2).y>1.25);
 for(let i=0;i<10;i++)tick(s,.1);assert.ok(u.hp<hp);
}
{
 const s=newGame({mode:'Wave Defense',faction:'Humans'});assert.equal(s.wave.until,45);
 const g=s.stock.G;skipPrep(s);skipPrep(s);assert.equal(s.stock.G,g+25);
 s.wave.number=4;tick(s,.1);assert.equal(s.wave.number,5);assert.ok(s.units.some(u=>u.boss&&u.hero&&u.bossId==='batu'&&u.title==='Khan Batu, Storm-Rider'));assert.equal(s.buildings.filter(b=>b.name==='Wooden Gate').length,8);
 assert.equal(decode(JSON.stringify(s)).wave.phase,'Combat');
 s.units=s.units.filter(u=>!u.waveUnit);updateSurvival(s,spawn,()=>{});assert.equal(s.wave.phase,'Boon');chooseBoon(s,'road');assert.equal(s.boons.road,1);
 const e=newGame({mode:'Endless'});e.time=900;updateSurvival(e,spawn,()=>{});assert.equal(e.crisis,'Abyssal Rift Surge');assert.equal(decode(JSON.stringify(e)).terrain.length,32400);
}
console.log('v0.7 roster, road speeds, weighted paths, trade gating and delivery, salvo impacts and survival saves passed');
