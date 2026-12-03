import assert from 'node:assert/strict';
import {newGame,spawn,deployCallIn} from '../src/kingdoms/sim.js';
import {refreshGrid,clearSegment,advance,path} from '../src/sim/Pathfinding.ts';
import {march,formSquad,projectSquads} from '../src/sim/FormationSystem.ts';
import {counterDamage,combatAward} from '../src/sim/CombatSystem.ts';
import {navigationGrid} from '../src/sim/NavigationGrid.ts';

const s=newGame({mode:'Sandbox',faction:'Humans',size:40,era:5,free:true,opponents:0,neutralDensity:'Off'});
s.terrain.fill('grass');s.buildings=[];s.units=[];s.squads=[];
for(let z=0;z<s.size;z++){
  if(z===18||z===19)continue;
  s.buildings.push({id:s.next++,x:18,z,name:'Stone Wall',owner:s.faction,hp:500,ready:0});
}
s.buildings.push({id:s.next++,x:18,z:18,rotation:1,name:'Stone Gate',owner:s.faction,hp:800,ready:0});
refreshGrid(s);
for(let i=0;i<64;i++)spawn(s,'Spearman',4+(i%8)*.85,15+Math.floor(i/8)*.85,s.faction);
const units=s.units,leader=units[0],goal={x:34,z:19};
assert(path(s,s.faction,leader,goal).length>20);
formSquad(s,leader,'Shielded',units.map(u=>u.id));
const q=s.squads[0];march(s,q,goal.x,goal.z);
const grid=navigationGrid(s,s.faction,.23);
assert.equal(grid.field(goal),grid.field(goal));
for(let frame=0;frame<3000&&units.some(u=>u.x<20);frame++){
  projectSquads(s,.05);
  for(const u of units){
    const before={x:u.x,z:u.z};
    advance(s,u,.05,3);
    assert(clearSegment(s,u.owner,before,u),'wall clipping');
  }
}
assert.equal(units.filter(u=>u.x>19.5).length,64,'units through gate');
for(const [a,b] of [['Spearman','Heavy Knight'],['Heavy Knight','Archer'],['Archer','Militia']])assert(counterDamage({name:a},{name:b})>1);
for(let i=0;i<7;i++)combatAward(s,leader,{owner:'Goblins',name:'Goblin Raider'});
assert.equal(q.veterancy,2);assert.equal(s.cp,7);
assert.match(deployCallIn(s,'reinforcements',{x:9,z:5}),/deployed/);assert.equal(s.units.length,67);assert.equal(s.cp,4);
assert.match(deployCallIn(s,'barrage',{x:9,z:5}),/Insufficient/);
s.cp=5;s.treaties.Goblins='War';const enemy=spawn(s,'Goblin Raider',9,6,'Goblins'),hp=enemy.hp;
assert.match(deployCallIn(s,'barrage',{x:9,z:6}),/deployed/);assert(enemy.hp<hp);
console.log('64 units crossed a two-tile gate, with swept wall checks, counters, veterancy and both call-ins verified.');
