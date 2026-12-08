import assert from 'node:assert/strict';
import {newGame,tick} from '../src/kingdoms/sim.js';
import {launch} from '../src/sim/ProjectileSystem.ts';
import {combatFeed,recentHomeSiege} from '../src/sim/CombatAlerts.ts';

const s=newGame({mode:'Skirmish',opponents:1,weatherMode:'Clear',neutralDensity:'Off'});
const home=s.buildings.find(b=>b.id===s.primaryHall);
const rival=s.buildings.find(b=>b.name==='Town Hall'&&b.owner!==s.faction);
s.treaties[rival.owner]='War';
s.units=[];
function shoot(source,target){
 const hp=target.hp;
 launch(s,source,target,100,'Town Hall');
 s.shots.at(-1).end=s.time;
 tick(s,.05);
 assert.ok(target.hp<hp);
}
shoot(home,rival);
assert.equal(combatFeed(s),'Attacking enemy Town Hall');
assert.equal(recentHomeSiege(s,.5),false);
shoot(rival,home);
assert.equal(combatFeed(s),'Our Town Hall is under siege!');
assert.equal(recentHomeSiege(s,.5),true);
s.time+=1;
shoot(home,rival);
assert.equal(recentHomeSiege(s,.5),false);
s.time+=7;
s.lastDamageTime=s.time;
assert.equal(combatFeed(s),s.news);
assert.equal(recentHomeSiege({...s,homeSiegeAt:undefined,combatAlert:'Town Hall under attack'},.5),false);
console.log('Friendly and hostile Town Hall projectile hits, simultaneous siege priority and stale alert expiry passed.');
