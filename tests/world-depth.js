import assert from 'node:assert/strict';
import {commissionAircraft} from '../src/sim/AirNavLayer.ts';
import {deployCallIn,newGame,place,spawn,tick} from '../src/kingdoms/sim.js';
import {decode} from '../src/kingdoms/saves.js';
import {advance,clearSegment,terrainCell,traversalCost,CELL_RUBBLE} from '../src/sim/Pathfinding.ts';
import {navigationGrid} from '../src/sim/NavigationGrid.ts';
import {rubbleAt,rubbleCover} from '../src/sim/RubbleSystem.ts';
import {startRubbleClear} from '../src/sim/TacticalOrders.ts';
import {vision} from '../src/kingdoms/kingdom.js';
import {
  createWeather,napalmElapsed,weatherAccuracy,weatherDamage,weatherHidden,
  weatherRange,weatherShipSpeed,weatherState,weatherVision
} from '../src/sim/WeatherSystem.ts';

const game = () => {
  const s = newGame({mode:'Sandbox',size:32,faction:'Humans',opponents:0,free:true,era:5,neutralDensity:'Off',weatherMode:'Clear'});
  s.terrain.fill('grass');
  s.treaties.Goblins = 'War';
  return s;
};
const clear = game(), rain = game();
rain.weather = createWeather('Harsh',0);
for (const s of [clear,rain]) {
  assert.match(place(s,'Arrow Tower',12,10),/placed/);
  spawn(s,'Goblin Raider',19.3,10,'Goblins');
  tick(s,.05);
}
const towerFired = s => s.shots?.some(shot => shot.kind==='Arrow Tower') || false;
assert(towerFired(clear));
assert(!towerFired(rain));
assert.equal(weatherState(rain),'Rain');
assert.equal(weatherRange(rain,{name:'Flame Spire'},10),8.5);
assert.equal(weatherDamage(rain,'Thunderstorm',100),120);
assert.equal(weatherDamage(rain,'Electrical Tower',100),120);
assert.equal(weatherShipSpeed(rain,{name:'Raft'}),.8);
const fire = {start:0,end:6};
let burned = 0;
for (let i=1;i<=120;i++){
  rain.time=i*.05;
  burned+=napalmElapsed(rain,fire,.05);
}
assert(Math.abs(burned-6/1.3)<1e-8);

const fog=game();
const initialVision=vision(fog).reduce((sum,n)=>sum+n,0);
fog.weather=createWeather('Harsh',1);
assert(vision(fog).reduce((sum,n)=>sum+n,0)<initialVision);
assert.equal(weatherVision(fog,{name:'Watchtower'},10),6.5);
assert.equal(weatherVision(fog,{name:'Swift Leather Owl'},10),9.5);
const scout={name:'Nightblade',owner:'Elves',x:20,z:10};
assert(weatherHidden(fog,scout,'Humans'));
place(fog,'Radar Watchpost',20,9);
assert(!weatherHidden(fog,scout,'Humans'));

const snow=game();
snow.weather=createWeather('Harsh',2);
for(const [name,z,travel] of [['Militia',10,.8],['Militia',12,1],['Frost Wolf',14,1.15]]){
 if(z===12)snow.roads['11,12']={tier:1};
 const u=spawn(snow,name,11,z,'Humans');u.route=[{x:15,z}];
 advance(snow,u,1,1);
 assert(Math.abs(u.x-11-travel)<1e-8);
}
const sand=game();
sand.weather=createWeather('Harsh',3);
assert.equal(weatherAccuracy(sand,true,{name:'Militia',owner:'Humans'}),.75);
assert.equal(weatherAccuracy(sand,false,{name:'Al-Hakim',owner:'Humans'}),.85);
assert.equal(weatherAccuracy(sand,false,{name:'Militia',owner:'Steppe Nomads'}),.85);
const plane=commissionAircraft(sand,'Wooden Wrights Brother Plane',sand.faction,{x:20,z:20}),hp=plane.hp;
tick(sand,.2);
assert(plane.hp<hp);
assert.equal(weatherState(decode(JSON.stringify(sand))),'Sandstorm');

let breach=game();
for(const x of [11,12,13]){
 assert.match(place(breach,'Stone Wall',x,12),/placed/);
 breach.buildings.at(-1).owner='Goblins';
}
breach.buildings.find(b=>b.name==='Stone Wall'&&b.x===12).hp=1;
breach.cp=5;
assert.match(deployCallIn(breach,'barrage',{x:12,z:12}),/deployed/);
assert.equal(terrainCell(breach,12,12),CELL_RUBBLE);
assert.equal(traversalCost(breach,12,12),1.45);
assert(Math.abs(navigationGrid(breach,breach.faction,.23).cost[12*32+12]-1.45)<.00001);
assert(clearSegment(breach,breach.faction,{x:12,z:11},{x:12,z:13}));
const soldier=spawn(breach,'Militia',12,12,breach.faction);
assert.equal(rubbleCover(breach,soldier,{x:12,z:16},true),.8);
assert.equal(rubbleCover(breach,soldier,{x:16,z:12},true),1);
soldier.route=[{x:12,z:13}];advance(breach,soldier,.5,1);
assert(Math.abs(soldier.z-12.35)<1e-8);
breach.units=breach.units.filter(u=>u!==soldier);
const worker=spawn(breach,'Basic Worker',12,13,breach.faction);
assert.match(startRubbleClear(breach,worker,{x:12,z:12}),/Moving/);
for(let i=0;i<49;i++)tick(breach,.1);
assert(rubbleAt(breach,12,12));
breach=decode(JSON.stringify(breach));
for(let i=0;i<3;i++)tick(breach,.1);
assert(!rubbleAt(breach,12,12));
assert.equal(traversalCost(breach,12,12),1);
assert.match(place(breach,'Reinforced Concrete Wall',12,12),/placed/);
assert(!clearSegment(breach,'Goblins',{x:12,z:11},{x:12,z:13}));
console.log('Five weather modes, live combat modifiers, rubble from a collapsed wall, path cost, directional cover, clearing, rebuilding and saves passed.');
