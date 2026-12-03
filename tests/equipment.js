import assert from 'node:assert/strict';
import {admiral,gearItem,rarities} from '../src/data/equipment.ts';
import {leaders} from '../src/data/heroes.ts';
import {catalog} from '../src/data/buildings.ts';
import {chooseLeader} from '../src/sim/CommandSystem.ts';
import {acquireGear,admiralVolley,afterGearHit,awardGear,combatProfile,equipmentBurn,gearDamage,gearPenetration,gearStats,loadout,maxHealth,onGearKill} from '../src/sim/EquipmentSystem.ts';
import {newGame,spawn,tick} from '../src/kingdoms/sim.js';
import {newHeroProgress} from '../src/kingdoms/heroes.js';
import {decode} from '../src/kingdoms/saves.js';

for(const {name} of leaders)for(let slot=0;slot<4;slot++){
 const names=rarities.map((_,tier)=>gearItem(name,slot,tier).name);
 assert.equal(new Set(names).size,5,name);
 assert.ok(gearItem(name,slot,4).passive);
}
const realm=()=>newGame({mode:'Sandbox',era:5,size:40,free:true,faction:'Humans',opponents:1,neutralDensity:'Off'});
const s=realm();
assert.match(chooseLeader(s,admiral,spawn,newHeroProgress),/appointed/);
const yi=s.units.find(u=>u.name===admiral);
assert.equal(yi.hp,catalog[admiral].hp+40);
assert.equal(gearStats(yi).damage,10);
assert.match(acquireGear(s,yi.id,0,4),/Earn/);
for(let i=0;i<4;i++){awardGear(s,4);assert.match(acquireGear(s,yi.id,i,4),/equipped/);}
assert.equal(s.gearRewards[4],0);
assert.deepEqual(loadout(decode(JSON.stringify(s)).units.find(u=>u.id===yi.id)),[4,4,4,4]);
const altered=structuredClone(s);altered.armory[admiral][0]=1;
assert.throws(()=>decode(JSON.stringify(altered)),/Invalid/);
const g=gearStats(yi);
assert.equal(g.damage,68);assert.equal(g.AGI,22);assert.equal(g.hp,380);
assert.equal(g.armor,22);assert.equal(g.VIT,16);assert.equal(g.CHA,14);
const profile=combatProfile(yi,catalog[admiral]);
assert.equal(profile.range,10.5);assert.ok(profile.period<catalog[admiral].period);
assert.equal(yi.hp,maxHealth(yi));
yi.hp/=2;
acquireGear(s,yi.id,3,0);acquireGear(s,yi.id,3,4);
assert.equal(yi.hp,maxHealth(yi)/2);
const foe=Object.keys(s.treaties).find(f=>f!==s.faction);s.treaties[foe]='War';
const hull={id:8100,name:'Galleon Ship',hp:500,x:18,z:18,owner:foe};
assert.equal(gearDamage(s,hull,yi,50),75);
assert.equal(gearDamage(s,yi,hull,100),70);
s.fleet=[hull];
const wing=spawn(s,'Militia',19,18,foe);
const shots=[];for(let i=0;i<4;i++)admiralVolley(s,yi,hull,50,(_,u,v)=>shots.push(v.id),(a,b,c)=>b!==c,()=>true);
assert.equal(shots.length,6);assert.ok(shots.includes(wing.id));
afterGearHit(s,hull,yi,(_,a,b)=>a!==b);
assert.equal(hull.gearBurn.dps,18);assert.equal(wing.gearBurn.dps,18);
s.time+=1;equipmentBurn(s,1,()=>{});assert.equal(hull.hp,482);
s.time+=9;equipmentBurn(s,9,()=>{});assert.equal(hull.hp,428);
assert.equal(hull.gearBurn,undefined);
const land=realm();chooseLeader(land,'Thor',spawn,newHeroProgress);
const thor=land.units.find(u=>u.name==='Thor');land.stock.G=180;land.stock.Mg=40;land.stock.Al=40;
assert.match(acquireGear(land,thor.id,0,4,true),/Complete/);
land.buildings.push({...land.buildings[0],id:land.next++,name:'Arsenal',ready:0});
assert.match(acquireGear(land,thor.id,0,4,true),/Mjölnir equipped/);
assert.deepEqual([land.stock.G,land.stock.Mg,land.stock.Al],[0,0,0]);
for(let i=1;i<4;i++){awardGear(land,4);acquireGear(land,thor.id,i,4);}
thor.hero.readyAt=20;thor.hp=1;onGearKill(land,thor);
assert.ok(thor.hp>1);assert.equal(thor.hero.readyAt,17);
assert.equal(gearPenetration(thor,{name:'Militia',hp:catalog.Militia.hp}),1);
assert.equal(gearDamage(land,thor,{name:'Militia'},100),80);
// Exercise the normal land attack loop, projectile flight and resolved health changes.
const battle=realm();chooseLeader(battle,admiral,spawn,newHeroProgress);
const shooter=battle.units.find(u=>u.name===admiral);
Object.assign(shooter,{x:14,z:14});const target=spawn(battle,'Militia',17,14,foe);battle.treaties[foe]='War';
for(let x=12;x<20;x++)for(let z=12;z<17;z++)battle.terrain[z*battle.size+x]='grass';
const health=target.hp;
for(let i=0;i<20&&target.hp===health;i++)tick(battle,.1);
assert.ok(battle.shots.some(p=>p.kind===admiral));assert.ok(target.hp<health);
console.log('All 28 equipment sets, Admiral stats and volleys, legendary passives, crafting, combat and save checks passed.');
