import assert from 'node:assert/strict';
import {newGame,spawn,tick,place} from '../src/kingdoms/sim.js';
import {decode} from '../src/kingdoms/saves.js';
import {guardianTick} from '../src/sim/NeutralFactionSystem.ts';
import {industryTick,evolve} from '../src/sim/IndustrySystem.ts';
import {branches,clans} from '../src/data/frontier.ts';
import {directive} from '../src/sim/TacticalOrders.ts';
import {readFileSync} from 'node:fs';
const make=(opts={})=>newGame({mode:'Sandbox',era:5,size:40,free:true,faction:'Humans',opponents:1,...opts});
for(const mode of ['Campaign','Sandbox','Wave Defense','Endless']){
 const s=make({mode});assert.equal(s.camps.length>0,mode!=='Campaign');assert.equal(decode(JSON.stringify(s)).camps.length,s.camps.length);
}
assert.equal(make({neutralDensity:'Off'}).camps.length,0);
const realm=make(),c=realm.camps.find(c=>c.name===clans[0][0]);assert.ok(c);
const wolf=realm.units.find(u=>u.campId===c.id&&u.name==='Frost Wolf');assert.ok(wolf);
const hunter=spawn(realm,'Rifle Squad',c.x,c.z,realm.faction);
wolf.hp=50;
for(let i=0;i<220;i++){realm.time+=.1;if(i===20)hunter.x=c.x+14;guardianTick(realm,.1,()=>{},spawn,()=>{});assert.ok(Math.hypot(wolf.x-c.x,wolf.z-c.z)<=10.01);}
assert.equal(wolf.hp,95,'Disengaged wolf regenerates at camp');
realm.units=realm.units.filter(u=>u.campId!==c.id);const gold=realm.stock.G,rp=realm.rp;
guardianTick(realm,.1,()=>{},spawn,()=>{});guardianTick(realm,.1,()=>{},spawn,()=>{});assert.equal(realm.stock.G,gold+120);assert.equal(realm.rp,rp+45);
const s=make({neutralDensity:'Off',opponents:0});
for(const [i,b] of branches.entries()){
 assert.match(place(s,'Arrow Tower',13+i,14),/placed/);const id=s.buildings.at(-1).id;
 assert.match(evolve(s,id,b.tower),/Requires/);
 assert.match(place(s,b.factory,13+i,18),/placed/);industryTick(s,.1);
 assert.match(evolve(s,id,b.tower),/operational/);assert.equal(s.buildings.find(v=>v.id===id).name,b.tower);
}
for(const k of ['G','C','Bz','Cu','Al','Mg']){
 const v=s.veins.find(v=>v.metal===k),u=spawn(s,'Prospector',v.x,v.z,s.faction);s.stock[k]=0;directive(s,u,'Gather',null,k);
 const initial=v.remaining??1500;
 for(let i=0;i<900&&v.remaining===initial;i++)tick(s,.1);
 assert.ok(v.remaining<initial&&s.stock[k]>0,'Delivered '+k+' from its deposit');
}
const manifest=JSON.parse(readFileSync('public/assets/models/manifest.json'));
const hashes=new Set();for(const name of ['Gold','Coal','Copper','Bronze','Aluminium','Magnetite']){
 const buf=readFileSync('public/assets/models/'+manifest[name+' Vein']);assert.equal(buf.toString('ascii',0,4),'glTF');hashes.add(buf.toString('base64'));
}
assert.equal(hashes.size,6);console.log('Neutral mode gates, wolf patrol leash, one-time bounty, gathering, six mineral models and all three persistent tower unlocks passed.');
