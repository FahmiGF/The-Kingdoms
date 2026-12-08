import assert from 'node:assert/strict';
import {newGame,spawn,tick} from '../src/kingdoms/sim.js';
import {campaignWildlife,guardianTick} from '../src/sim/NeutralFactionSystem.ts';
import {guardians} from '../src/data/frontier.ts';

const make=(campaign,stage=1)=>newGame({mode:'Campaign',campaign,stage,size:40,initialSeed:83});
for(const name of ['Frost Wolf','Ash Hound','Wild Mountain Hawk','Feral Ridge Wyvern']){
 let previous;
 for(let stage=1;stage<=15;stage++){
  const profile=campaignWildlife(make('grand',stage),name);
  assert.ok(profile.damage<=guardians[name].attack);
  if(previous){
   assert.ok(profile.hp>previous.hp&&profile.radius>previous.radius&&profile.period<previous.period);
   assert.ok(profile.damage>=previous.damage&&profile.armor>=previous.armor);
  }
  previous=profile;
 }
}
const realm=make('aethelgard');
const camp=realm.camps.find(c=>c.name==='White Barbarians');
const pack=realm.units.filter(u=>u.campId===camp.id&&u.name==='Frost Wolf');
assert.equal(pack.length,1);
const wolf=pack[0];
assert.equal(wolf.hp,29);
const worker=spawn(realm,'Basic Worker',camp.x+5,camp.z,realm.faction);
const hits=[];
function step(){
 realm.time+=.1;
 guardianTick(realm,.1,(_s,target,damage,attacker)=>{
  if(attacker===wolf&&target===worker)hits.push(damage);
 },spawn,()=>{});
}
step();
assert.ok(!wolf.engaged);
Object.assign(worker,{x:wolf.x,z:wolf.z});
for(let i=0;i<50;i++)step();
assert.ok(hits.length>=1&&hits.length<=3);
assert.ok(hits.every(n=>n===3));
// A wounded animal in an older save keeps its health fraction at the next act.
wolf.hp=guardians[wolf.name].hp/2;delete wolf.wildlifeMaxHP;wolf.hitAt=realm.time;
realm.era=5;step();
assert.equal(wolf.hp,wolf.wildlifeMaxHP/2);
assert.equal(wolf.wildlifeMaxHP,campaignWildlife(make('grand',15),wolf.name).hp);
const foothills=make('grand');
for(let i=0;i<410;i++)tick(foothills,.1);
assert.equal(foothills.grand.waves,0);
for(let i=0;i<15;i++)tick(foothills,.1);
assert.equal(foothills.grand.attackers.length,2);
console.log('Campaign wildlife profiles, opening pack combat, legacy wounds and first-stage raid passed.');
