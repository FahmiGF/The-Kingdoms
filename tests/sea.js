import {browserModule} from '../scripts/browser-module.mjs';
import assert from 'node:assert/strict';
import {newGame,place,tick,spawn} from '../src/kingdoms/sim.js';
import {decode} from '../src/kingdoms/saves.js';
import {seaMaps,seaCell,neighbors,seaPath,sail,navigable} from '../src/sim/SeaNavGrid.ts';
import {coastalSite,launchShip,commission,seaTradeOpen,visibleShip,voyage,navyTick,shipCommand} from '../src/sim/NavalSystem.ts';
import {catalog} from '../src/data/buildings.ts';
import {ships,harbors} from '../src/data/ships.ts';
import {eventTick,resolveStory} from '../src/sim/RandomEventSystem.ts';
import {registerHooks} from 'node:module';
import {readFileSync} from 'node:fs';
// The browser loads these native ES modules with the server's JavaScript MIME type.
registerHooks({load(url,context,next){return url.endsWith('.tsx')?{format:'module',shortCircuit:true,source:browserModule(url,readFileSync(new URL(url)))}:next(url,context);}});
const {readSettings,saveSettings}=await import('../src/ui/SettingsModal.tsx');
const {advisorTip}=await import('../src/ui/AdvisorSystem.tsx');
const {eventModal}=await import('../src/ui/EventModal.tsx');
const names=Object.keys(seaMaps);
let s;
for(const seaMap of names){
 s=newGame({mode:'Sandbox',seaMap,opponents:1,faction:'Humans',free:true,era:5});
 const n=s.size**2,ratio=s.terrain.filter(t=>t!=='water').length/n;
 assert.ok(Math.abs(ratio-seaMaps[seaMap].land)<=.5/n);
 assert.equal(s.size,seaMaps[seaMap].size);
 for(const u of s.units.filter(v=>catalog[v.name]?.domain!=='sea'))assert.equal(seaCell(s,u.x,u.z),'l');
 assert.equal(decode(JSON.stringify(s)).seaMap,seaMap);
}
const cells=Array.from(s.seaGrid,(_,i)=>({x:i%s.size,z:Math.floor(i/s.size)}));
const shelf=cells.find(p=>seaCell(s,p.x,p.z)==='s'&&neighbors(p).some(q=>seaCell(s,q.x,q.z)==='d'));
const deep=neighbors(shelf).find(q=>seaCell(s,q.x,q.z)==='d');
assert.equal(seaPath(s,{name:'Raft',...shelf},deep),null);
assert.deepEqual(seaPath(s,{name:'Destroyer',...shelf},deep),[deep]);
const land=cells.find(p=>seaCell(s,p.x,p.z)==='l'&&neighbors(p).some(q=>seaCell(s,q.x,q.z)==='s'));
const adjacent=neighbors(land).find(p=>seaCell(s,p.x,p.z)==='s');
const raft={...adjacent,name:'Raft',route:[land]};sail(s,raft,10);assert.equal(raft.x,adjacent.x);assert.equal(raft.z,adjacent.z);
function build(name){const p=cells.find(p=>coastalSite(s,harbors[name],p.x,p.z)&&neighbors(p).some(q=>navigable(s,ships['Trading Boat'],q.x,q.z)));assert.ok(p);assert.match(place(s,name,p.x,p.z),/placed/);return s.buildings.at(-1);}
assert.equal(seaTradeOpen(s),false);
const port=build('Maritime Port');s.era=1;assert.equal(seaTradeOpen(s),false);
s.era=2;port.ready=1;assert.equal(seaTradeOpen(s),false);port.ready=0;assert.equal(seaTradeOpen(s),true);
assert.match(launchShip(s,'Trading Boat',port.id),/launched/);
let merchant=s.fleet.at(-1);const dest=s.buildings.find(b=>b.name==='Maritime Port'&&b.owner!==s.faction);
s.stock.T=500;assert.match(voyage(s,merchant,dest),/dispatched/);assert.equal(merchant.trade.amount,150);
s=decode(JSON.stringify(s));merchant=s.fleet.find(u=>u.id===merchant.id);const gold=s.stock.G;
for(let i=0;i<5000&&merchant.trade;i++){s.time+=.1;navyTick(s,.1,()=>false,()=>{});}
assert.ok(!merchant.trade&&s.stock.G>gold);
s.era=5;const yard=build('Medieval Shipyard');
for(let i=0;i<3;i++){assert.match(launchShip(s,'Galleon Ship',yard.id),/launched/);Object.assign(s.fleet.at(-1),deep);}
assert.match(launchShip(s,'Galleon Ship',yard.id),/cap/);
assert.ok(commission(s,'Galleon Ship','Goblins',shelf));
const sub=commission(s,'Submarine','Goblins',deep);sub.submerged=true;
assert.equal(visibleShip(s,sub,s.faction),false);commission(s,'Destroyer',s.faction,shelf);assert.equal(visibleShip(s,sub,s.faction),true);
const transport=commission(s,'Medium Ship',s.faction,adjacent);const passenger=spawn(s,'Militia',land.x,land.z,s.faction);
assert.match(shipCommand(s,transport,'embark'),/embarked/);assert.ok(!s.units.includes(passenger));assert.match(shipCommand(s,transport,'land'),/landed/);
s.nextEvent=0;eventTick(s);assert.ok(s.story);assert.ok(eventModal(s)[1].includes('story-choice'));
s.story={id:'guild',x:2,z:2,deferred:true};s=decode(JSON.stringify(s));resolveStory(s,1,spawn);assert.equal(s.guildTrips,3);assert.equal(s.story,undefined);
const storage=new Map(),adapter={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)};
const prefs=readSettings(adapter);assert.ok(advisorTip(s,prefs,[]));prefs.advisor=false;saveSettings(adapter,prefs);assert.equal(advisorTip(s,readSettings(adapter),[]),null);
// Combat honors depth targeting, range and delayed impact.
const duel=newGame({mode:'Sandbox',seaMap:names[2],faction:'Humans',opponents:0,era:5});
const hunter=commission(duel,'Destroyer','Humans',deep);
const predator=commission(duel,'Submarine','Goblins',shelf);
predator.submerged=true;duel.treaties.Goblins='War';
navyTick(duel,.1,(s,a,b)=>a!==b,()=>{});
assert.ok(duel.seaShots.some(p=>p.name==='Destroyer'&&p.target===predator.id));
const integrity=predator.hp;duel.time+=2;navyTick(duel,.1,(s,a,b)=>a!==b,()=>{});assert.ok(predator.hp<integrity);
const wave=newGame({mode:'Wave Defense',seaMap:names[2]});wave.time=45;tick(wave,.1);assert.ok(wave.fleet.some(u=>u.waveUnit));assert.equal(decode(JSON.stringify(wave)).wave.phase,'Combat');
console.log('Sea map ratios, shoreline navigation, merchant delivery, fleet caps, sonar, amphibious transport, naval waves, narrative choices and advisor persistence passed.');
