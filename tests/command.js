import {browserModule} from '../scripts/browser-module.mjs';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {readFileSync} from 'node:fs';
import {catalog,techs} from '../src/data/buildings.ts';
import {generals,commandUnits,commandBuildings} from '../src/data/command.ts';
import {leaders} from '../src/data/heroes.ts';
import {newGame,spawn,place,pact,tick,research,activate} from '../src/kingdoms/sim.js';
import {newHeroProgress} from '../src/kingdoms/heroes.js';
import {chooseLeader,supportTick} from '../src/sim/CommandSystem.ts';
import {commission} from '../src/sim/NavalSystem.ts';
import {seaMaps,navigable} from '../src/sim/SeaNavGrid.ts';
import {decode} from '../src/kingdoms/saves.js';
import {agreement,diplomacyTick,recon} from '../src/sim/Diplomacy.ts';
import {researchBlock} from '../src/kingdoms/research.js';
import {AudioManager} from '../src/audio/AudioManager.ts';
registerHooks({load(url,context,next){return url.endsWith('.tsx')?{format:'module',shortCircuit:true,source:browserModule(url,readFileSync(new URL(url)))}:next(url,context);}});
const {techModal}=await import('../src/ui/TechTreeModal.tsx');
const {commanderModal}=await import('../src/ui/CommanderSelectionModal.tsx');
const {diplomacyModal}=await import('../src/ui/DiplomacyModal.tsx');
const game=(opts={})=>newGame({mode:'Sandbox',era:5,faction:'Humans',opponents:1,free:true,...opts});
assert.equal(leaders.length,28);assert.equal(generals.length,10);assert.equal(Object.keys(commandUnits).length,8);assert.equal(Object.keys(commandBuildings).length,7);
for(const h of generals){
 const s=game(),msg=chooseLeader(s,h.name,spawn,newHeroProgress);assert.match(msg,/appointed/);
 assert.equal(s.units.filter(u=>u.hero&&u.name===h.name).length,1);assert.equal(decode(JSON.stringify(s)).lead,h.name);
 const u=s.units.at(-1);s.roads[Math.round(u.x)+','+Math.round(u.z)]={tier:1};
 assert.equal(activate(s,u.id),h.active);assert.match(activate(s,u.id),/cooling/);
}
{
 const s=game({seaMap:Object.keys(seaMaps)[0]});chooseLeader(s,generals[0].name,spawn,newHeroProgress);
 const i=s.terrain.findIndex((_,i)=>navigable(s,{name:'Galleon Ship'},i%s.size,Math.floor(i/s.size)));
 const p={x:i%s.size,z:Math.floor(i/s.size)};for(let j=0;j<4;j++)assert.ok(commission(s,'Galleon Ship',s.faction,p));
 assert.equal(commission(s,'Galleon Ship',s.faction,p),null);assert.equal(decode(JSON.stringify(s)).fleet.filter(v=>v.name==='Galleon Ship').length,4);
 const grid=commanderModal(s,{group:'All'},[],'')[1];assert.equal((grid.match(/data-act="cmd-view"/g)||[]).length,28);
}
{
 const s=game({era:1}),t=techs.find(t=>t.name==='Jet Propulsion');assert.match(researchBlock(s,t),/era/);
 const matrix=techModal(s,{domain:'All Unified Tree',search:''})[1];for(const n of ['Production','General','Defense','Offense','Elite / Special','Rank V'])assert.ok(matrix.includes(n));
 s.era=5;assert.match(research(s,t.name),/Requires/);
}
{
 const s=game(),foe=s.buildings.find(b=>b.owner!==s.faction&&b.name==='Town Hall'),view={sort:'rank',dir:1};
 assert.ok(!s.contacts.includes(foe.owner));assert.match(diplomacyModal(s,view)[1],/Undiscovered/);assert.match(pact(s,foe.owner,'Trade'),/first contact/);
 spawn(s,'Prospector',foe.x-1,foe.z,s.faction);recon(s);assert.ok(s.contacts.includes(foe.owner));
 assert.match(pact(s,foe.owner,'Neutral'),/Neutral/);assert.match(agreement(s,foe.owner).reason,/Requires/);assert.match(place(s,'Trading Outpost',10,10),/placed/);
 assert.match(pact(s,foe.owner,'Trade'),/Trade/);const deal=agreement(s,foe.owner),gold=s.stock.G;assert.ok(deal.total>=70);
 assert.ok(diplomacyModal(s,view)[1].includes('Expected Profit: +'+deal.total));diplomacyTick(s,60);assert.equal(s.stock.G-gold,deal.total);
 diplomacyTick(s,125);assert.equal(s.stock.G-gold,3*deal.total);assert.equal(s.agreementTime[foe.owner],5);
 pact(s,foe.owner,'War');assert.equal(agreement(s,foe.owner).reason,'At War');
}
{
 const s=game();chooseLeader(s,'Saladin',spawn,newHeroProgress);
 const leader=s.units.find(u=>u.name==='Saladin'),base=catalog.Saladin.hp;
 leader.hero.allocated.VIT=4;leader.hp=base+50;leader.burn=4;
 const hall=s.buildings.find(b=>b.owner===s.faction&&b.name==='Town Hall');hall.hp=100;
 activate(s,leader.id);assert.equal(leader.hp,base+100);assert.equal(leader.burn,0);assert.equal(hall.hp,100);
}
{
 const s=game(),u=spawn(s,'Militia',15,15,s.faction);u.hp=12;spawn(s,'Field Medic',15,16,s.faction);supportTick(s,.5);assert.equal(u.hp,19);assert.ok(u.fireProof>s.time);
 assert.match(place(s,'Metallurgy Alloy Foundry',12,12),/placed/);s.stock.Cu=11;supportTick(s,.1);assert.equal(s.stock.Bz,10);
}
{
 const a=Object.create(AudioManager.prototype);a.ctx={currentTime:10};a.settings={muted:false};
 for(const k of ['master','music','sfx','ambient','ui','voice']){a.settings[k]=.7;a[k]={gain:{setTargetAtTime(value,time,constant){assert.equal(time,10);assert.equal(constant,.03);this.value=value;}}};}
 a.set('sfx',.15);assert.equal(a.sfx.gain.value,.15);assert.equal(a.music.gain.value,.7);a.set('muted',true);assert.equal(a.master.gain.value,0);
 let count=0;a.tone=()=>count++;a.percussion=()=>{};for(let i=0;i<9;i++)a.weapon('bow',4);assert.equal(count,6);
}
console.log('Commander abilities, four-galleon cap, research gates, first contact, quoted treaty income, support units and mixer routing passed.');
