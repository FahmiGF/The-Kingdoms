import assert from 'node:assert/strict';
import {newGame,place,spawn,tick,serviceBuilding,hostile} from '../src/kingdoms/sim.js';
import {airUnits,hangars} from '../src/data/airUnits.ts';
import {minerals} from '../src/data/resources.ts';
import {seaMaps} from '../src/sim/SeaNavGrid.ts';
import {airTick,airVisible,airlift,flyTo,recruitAir} from '../src/sim/AirNavLayer.ts';
import {decode} from '../src/kingdoms/saves.js';
import {clearSegment} from '../src/sim/NavGrid.ts';

const game=(extra={})=>newGame({mode:'Sandbox',neutralDensity:'Off',era:5,opponents:0,faction:'Humans',free:true,...extra});
const build=(s,n,x,z)=>{assert.match(place(s,n,x,z),/placed/,n);return s.buildings.at(-1);};
function launch(s,name,base){assert.match(recruitAir(s,name,base),/launched/);return s.air.at(-1);}
function step(s,n){for(let i=0;i<n;i++){s.time+=.05;airTick(s,.05,hostile,()=>{});}}
for(const extra of [...['Campaign','Sandbox','Endless','Wave Defense'].map(mode=>({mode})),...Object.keys(seaMaps).map(seaMap=>({seaMap}))]){
 const s=game(extra);
 assert.deepEqual(new Set(s.veins.map(v=>v.metal)),new Set(Object.keys(minerals)));
 assert.ok(s.veins.every(v=>s.terrain[v.z*s.size+v.x]!=='water'));
}
{
 const s=game(),reference=decode(JSON.stringify(s));
 for(const [metal,m] of Object.entries(minerals)){
  const v=s.veins.find(p=>p.metal===metal&&!s.units.some(u=>Math.hypot(u.x-p.x,u.z-p.z)<1));
  build(s,m.mine,v.x,v.z);
 }
 for(let i=0;i<40;i++){tick(s,.25);tick(reference,.25);}
 for(const [k,m] of Object.entries(minerals))assert.ok(Math.abs(s.stock[k]-reference.stock[k]-10*m.yield)<1e-7);
 for(const [era,expected] of [[1,1.5],[2,3]]){
  const mineGame=game({era}),control=decode(JSON.stringify(mineGame));
  const vein=mineGame.veins.find(v=>v.metal==='Cu'&&!mineGame.units.some(u=>Math.hypot(u.x-v.x,u.z-v.z)<1));
  build(mineGame,'Copper Mine',vein.x,vein.z);for(let i=0;i<40;i++){tick(mineGame,.25);tick(control,.25);}
  assert.equal(mineGame.stock.Cu-control.stock.Cu,expected*10);
 }
 const old=game();old.format='kingdoms.8';delete old.stock.Cu;delete old.air;delete old.veins;
 assert.equal(decode(JSON.stringify(old)).stock.Cu,0);
}
{
 const s=game(),bases=hangars.map((n,i)=>build(s,n,10+i,10));
 for(const [name,d] of Object.entries(airUnits))launch(s,name,bases[d.era-1]);
 const heli=s.air.find(u=>u.name==='Helicopter');
 for(const name of ['Horse Archer','Militia','Mechanized Artillery'])spawn(s,name,heli.x,heli.z,s.faction);
 assert.doesNotMatch(airlift(s,heli,true),/boarded/);
 spawn(s,'Rifle Squad',heli.x,heli.z,s.faction);assert.equal(airlift(s,heli,true),'Rifle Squad boarded');
 build(s,'Wooden Wall',16,10);s.terrain[10*s.size+17]='water';
 assert.equal(clearSegment(s,s.faction,heli,{x:20,z:10}),false);
 flyTo(s,heli,20,10);step(s,70);assert.equal(heli.x,20);assert.equal(heli.z,10);assert.equal(heli.moving,false);
 assert.match(airlift(s,heli,false),/deployed/);
 assert.ok(s.air.every(u=>u.y>=4.5&&u.y<=8.5));
 const plane=s.air.find(u=>u.name==='Iron Plane'),old={...plane};step(s,8);assert.ok(Math.hypot(old.x-plane.x,old.z-plane.z)>1);
 launch(s,'Stealth Bomber',bases[4]);launch(s,'Stealth Bomber',bases[4]);assert.match(recruitAir(s,'Stealth Bomber',bases[4]),/cap/);
 assert.equal(decode(JSON.stringify(s)).air.length,16);
}
{
 const s=game(),owl=launch(s,'Swift Leather Owl',build(s,hangars[1],12,12));
 const scout=spawn(s,'Militia',15.51,12,'Goblins');
 s.time=30;assert.ok(airVisible(s,owl,'Goblins'));
 for(const time of [75,90]){s.time=time;scout.x=15.51;assert.equal(airVisible(s,owl,'Goblins'),false);scout.x=15.5;assert.ok(airVisible(s,owl,'Goblins'));}
 const base=build(s,hangars[4],14,12),jet=launch(s,'Fighter Jet',base),bomber=launch(s,'Stealth Bomber',base);
 jet.owner='Goblins';jet.x=bomber.x+8.01;assert.equal(airVisible(s,bomber,'Goblins'),false);
 jet.x-=.01;assert.ok(airVisible(s,bomber,'Goblins'));jet.x+=1;
 bomber.revealedUntil=s.time+2;assert.ok(airVisible(s,bomber,'Goblins'));s.time+=2;assert.equal(airVisible(s,bomber,'Goblins'),false);
 const flak=build(s,'Anti-Air Flak Tower',22,12);assert.match(serviceBuilding(s,flak.id,'SAM'),/operational/);flak.owner='Goblins';
 assert.ok(airVisible(s,bomber,'Goblins'));s.treaties.Goblins='War';step(s,1);
 assert.ok(s.airShots.some(p=>p.source===flak.id));assert.ok(s.airShots.some(p=>p.source===jet.id));
 assert.equal(decode(JSON.stringify(s)).airShots.length,s.airShots.length);
 const before=bomber.hp;step(s,12);assert.ok(bomber.hp<before);
}
{
 const s=game(),eagle=launch(s,'Trained Oily Fiery Eagle',build(s,hangars[2],15,14));
 const victim=spawn(s,'Militia',15,15,'Goblins');victim.hp=1000;s.treaties.Goblins='War';step(s,1);
 assert.equal(s.airShots[0].style,'fire');s.air=[];step(s,10);assert.equal(s.fireZones.length,1);
 const saved=decode(JSON.stringify(s)),v=saved.units.find(u=>u.id===victim.id),before=v.hp,zone=saved.fireZones[0];
 const expected=14*(zone.end-saved.time);step(saved,130);assert.ok(Math.abs(before-v.hp-expected)<1e-7);assert.equal(saved.fireZones.length,0);
}
console.log('Air roster, mineral income, flight, transport, stealth, radar, interception, napalm and save migration passed.');
