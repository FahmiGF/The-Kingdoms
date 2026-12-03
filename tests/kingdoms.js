import assert from 'node:assert/strict';
import {newGame,place,tick,order,train,dispatch,research,nextEra,scholar,pact,chapters} from '../src/kingdoms/sim.js';
import {path,clearSegment,advance,refreshGrid,resolveOverlap} from '../src/kingdoms/navigation.js';
import {decode} from '../src/kingdoms/saves.js';
import {catalog,techs,factions} from '../src/kingdoms/catalog.js';
const game=(faction='Humans')=>newGame({mode:'Sandbox',neutralDensity:'Off',faction,era:1,free:true,opponents:0});
const run=(s,n)=>{for(let i=0;i<n*10;i++)tick(s,.1);};
for(const f of Object.keys(factions)){
 const s=game(f),u=s.units[0];Object.assign(u,{x:11,z:10});
 assert.match(place(s,'Wooden Wall',12,10),/placed/);
 const target={x:14,z:10};
 assert.equal(clearSegment(s,f,u,target),false);
 u.route=[target];advance(s,u,5,20);assert.equal(u.x,11);
 order(s,u,14,10);advance(s,u,30,8);assert.equal(u.x,14);
 place(s,'Wooden Wall',14,11);place(s,'Wooden Wall',15,10);
 const diagonal=path(s,f,u,{x:15,z:11});assert.ok(diagonal&&diagonal.length>1);
 assert.equal(clearSegment(s,f,u,{x:15,z:11}),false);
}
{
 const s=game(),u=s.units[0];Object.assign(u,{x:9,z:12});
 for(let z=1;z<s.size-1;z++)if(z!==12)place(s,'Wooden Wall',11,z);
 place(s,'Wooden Gate',11,12);const gate=s.buildings.at(-1);
 assert.ok(path(s,u.owner,u,{x:14,z:12}));
 for(const b of s.buildings.filter(v=>v.x===11))b.owner='Demons';s.treaties.Demons='War';refreshGrid(s);
 assert.equal(path(s,u.owner,u,{x:14,z:12}),null);order(s,u,14,12);assert.equal(u.breach,gate.id);
 run(s,65);assert.ok(!s.buildings.includes(gate));assert.ok(u.x>12);
 for(let i=0;i<50;i++){
  place(s,'Wooden Gate',11,12);const g=s.buildings.at(-1);g.owner='Demons';refreshGrid(s);
  const start={x:11,z:12,owner:'Humans'};resolveOverlap(s,start);assert.ok(clearSegment(s,'Humans',start,start));s.buildings.pop();refreshGrid(s);
 }
}
{
 const s=game('Spirits');place(s,'Library',9,10);scholar(s);run(s,10);assert.ok(Math.abs(s.rp-55.25)<.01);
 assert.match(research(s,'Cartography'),/researched/);place(s,"Traveler's Guildhall",11,10);train(s);dispatch(s,0);
 run(s,5);const loaded=decode(JSON.stringify(s));assert.equal(loaded.trips.length,1);
 run(loaded,26);assert.equal(loaded.trips.length,0);assert.equal(loaded.travelers[0].xp,1);
 assert.equal(loaded.tech.includes('Cartography'),true);
 assert.throws(()=>decode('{}'));const bad=structuredClone(s);bad.units[0].name='missing';assert.throws(()=>decode(JSON.stringify(bad)));
}
{
 const s=game('Fairies');for(let era=1;era<=5;era++){
  s.rp=3000;if(era===3)place(s,'Iron Smeltery',17,10);if(era===4){research(s,'Scientific Method');place(s,'National University',17,14);}
  for(const t of techs.filter(t=>t.era===era))research(s,t.name);
  if(era===5)place(s,'Aether Citadel',9,10);
  nextEra(s);assert.equal(s.era,Math.min(5,era+1));
 }assert.ok(s.victory);
 const d=decode(JSON.stringify(s));assert.equal(d.victory,true);assert.ok(catalog['Aether Citadel']);
}
{
 const s=newGame();delete s.mission; // Exercise campaigns imported from the original five-chapter release.
 const scout=s.units.find(u=>u.owner===s.faction),home={x:scout.x,z:scout.z};
 const neighbor=s.buildings.find(b=>b.owner==='Humans'&&b.name==='Town Hall');
 order(s,scout,neighbor.x-2,neighbor.z);for(let i=0;i<300&&!s.contacts.includes('Humans');i++)tick(s,.1);
 assert.match(pact(s,'Humans','Pact'),/Pact/);order(s,scout,home.x,home.z);
 const until=(predicate,label)=>{for(let i=0;i<30000;i++){if(predicate())return;tick(s,.1);}assert.fail(label);};
 function build(name,x,z){
  let result='';
  until(()=>{result=place(s,name,x,z);return result.endsWith(' placed');},'Could not place '+name+' · '+result);
  until(()=>s.buildings.some(b=>b.name===name&&b.x===x&&b.z===z&&!b.ready),'Worker failed to complete '+name);
 }
 research(s,'Writing & Scribing');until(()=>s.tech.includes('Writing & Scribing'),'Town Hall research');
 build('Library',6,9);build('Farm',8,9);build('Farm',10,9);
 const needs=[[],[['Stone Gate',11,9],['Stone Ballista',13,9]],[['Iron Smeltery',17,10],['Stone Catapult',14,10]],[['Corvinus Royal Library',14,12]],[['Aether Citadel',15,13]]];
 for(let era=1;era<=5;era++){
  if(era===4){research(s,'Scientific Method');until(()=>s.tech.includes('Scientific Method'),'Scientific Method');build('National University',17,14);}
  for(const t of techs.filter(t=>t.era===era)){until(()=>s.rp>=t.rp,'Library RP');research(s,t.name);}
  for(const [name,x,z] of needs[era-1])build(name,x,z);
  if(era===3){build("Traveler's Guildhall",12,12);until(()=>train(s)==='Traveler trained','Training');until(()=>dispatch(s,0)==='Expedition dispatched','Dispatch');until(()=>s.travelers[0].xp>0,'Return');}
  assert.ok(chapters[era-1][2](s));nextEra(s);assert.equal(s.era,Math.min(5,era+1));
 }
 assert.ok(s.victory);console.log('Campaign reached civilization victory at '+Math.floor(s.time)+' simulated seconds');
}
console.log('Kingdoms v0.4 scenarios passed');
