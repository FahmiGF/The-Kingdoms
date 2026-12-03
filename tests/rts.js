import assert from 'node:assert/strict';
import {newGame,spawn,tick,place,hostile} from '../src/kingdoms/sim.js';
import {foothills} from '../src/modes/campaign/stage1.ts';
import {directive} from '../src/sim/TacticalOrders.ts';
import {decode} from '../src/kingdoms/saves.js';
const s=newGame(),friends=s.units.filter(u=>u.owner===s.faction);
assert.equal(friends.filter(u=>u.name==='Gatherer').length,4);assert.equal(friends.filter(u=>u.name==='Militia').length,3);
const worker=friends.find(u=>u.name==='Gatherer');directive(s,worker,'Gather',null,'T');const reference=decode(JSON.stringify(s));delete reference.units.find(u=>u.id===worker.id).tactic;
for(let i=0;i<150;i++){tick(s,.1);tick(reference,.1);}assert.ok(s.stock.T>reference.stock.T);
const empty=newGame({mode:'Sandbox',free:true,opponents:0});const before=JSON.stringify(empty);assert.equal(place(empty,'Farm',12,12,true),'Ready');assert.equal(JSON.stringify(empty),before);
assert.match(place(empty,'Farm',12,12),/placed/);assert.doesNotMatch(place(empty,'Farm',12,12),/placed/);
s.free=true;assert.match(place(s,'Wooden Wall',12,12),/placed/);foothills(s,spawn,hostile);
for(let wave=0;wave<3;wave++){s.time+=10;foothills(s,spawn,hostile);assert.ok(s.mission.ids.length);s.units=s.units.filter(u=>!s.mission.ids.includes(u.id));}
foothills(s,spawn,hostile);assert.ok(s.stageVictory);
empty.buildings.find(b=>b.id===empty.primaryHall).hp=0;tick(empty,.1);assert.ok(empty.defeated);
console.log('Campaign bootstrap, scripted waves, gathering, placement confirmation and immediate defeat passed.');
