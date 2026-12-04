import assert from 'node:assert/strict';
import {newGame,place,spawn,tick,hostile} from '../src/kingdoms/sim.js';
import {decode} from '../src/kingdoms/saves.js';
import {catalog} from '../src/data/buildings.ts';
import {spells,brew,castSpell,spellTick,upgradeFactory,spellMove,spellHaste,rageDamage} from '../src/sim/SpellSystem.ts';
import {formSquad} from '../src/sim/FormationSystem.ts';
import {launch} from '../src/sim/ProjectileSystem.ts';
const make=()=>newGame({mode:'Sandbox',faction:'Humans',era:4,size:40,opponents:0,free:true,neutralDensity:'Off'});
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' ≠ '+b);
function plot(s,name){
 for(let x=10;x<24;x++)for(let z=10;z<24;z++)if(place(s,name,x,z,true)==='Ready'){assert.match(place(s,name,x,z),/ placed/);return s.buildings.at(-1);}
 throw Error('No site for '+name);
}
const s=make(),b=plot(s,'Spell Factory');s.free=false;s.stock.G=500;s.stock.S=s.stock.C=s.stock.Cu=500;
assert.match(brew(s,b.id,'Meteor'),/Brewing/);assert.equal(s.stock.G,420);assert.match(brew(s,b.id,'Meteor'),/in progress/);
const advance=(game,dt)=>{game.time+=dt;spellTick(game,dt,hostile,()=>{});};
advance(s,24.9);assert.equal(s.spellStock?.length||0,0);
const saved=decode(JSON.stringify(s));advance(saved,.1);assert.deepEqual(saved.spellStock,['Meteor']);
assert.match(castSpell(saved,'Meteor',-1,10),/outside/);assert.equal(saved.spellStock.length,1);
s.spellStock=Array(5).fill('Thunderstorm');delete b.brewing;assert.match(brew(s,b.id,'Meteor'),/full/);
assert.match(upgradeFactory(s,b.id),/Grand/);assert.match(upgradeFactory(s,b.id),/Astral/);assert.match(brew(s,b.id,'Meteor'),/Brewing/);
for(const name of Object.keys(spells)){
 const game=make();game.treaties.Goblins='War';const ally=spawn(game,'Militia',20,20,game.faction);
 const enemy=spawn(game,'Militia',20.1,20,'Goblins');enemy.hp=1000;
 game.spellStock=[name,name];assert.match(castSpell(game,name,20,20),/cast/);assert.match(castSpell(game,name,20,20),/cooling/);
 if(name==='Meteor'){advance(game,1.3);near(enemy.hp,1000);advance(game,.1);near(enemy.hp,760);advance(game,4);near(enemy.hp,700);}
 if(name==='Thunderstorm'){for(let i=0;i<10;i++)advance(game,.8);near(enemy.hp,550);assert.ok(enemy.stunnedUntil>game.time);}
 if(name==='Whirlwind'){enemy.formation='Shielded';enemy.charge=4;advance(game,.1);assert.equal(enemy.charge,0);assert.equal(enemy.formation,undefined);near(spellMove(game,enemy),.4);advance(game,6.4);near(enemy.hp,883);}
 if(name==='Acid Rain'){advance(game,9);near(enemy.hp,802);assert.equal(enemy.corrodedUntil,19);}
 if(name==='Rage Buff'){advance(game,.1);near(spellMove(game,ally),1.25);near(spellHaste(game,ally),1.35);near(rageDamage(game,ally),1.4);near(rageDamage(game,enemy),1);advance(game,10);near(spellMove(game,ally),1);}
 assert.equal(game.spellZones.length,0);
}
const r=make();r.treaties.Goblins='War';r.terrain.fill('grass');r.units=[];r.tech=[];
for(const [name,hp,armor,speed,attack,range,period] of [['Slinger',75,1,4.3,10,6.5,1.3],['Archer',110,2,4,17,8.5,1.2],['Crossbowman',145,5,3.5,34,9,2.1]]){
 const d=catalog[name];assert.deepEqual([d.hp,d.armor,d.speed,d.attack,d.range,d.period],[hp,armor,speed,attack,range,period]);
}
const archer=spawn(r,'Crossbowman',19,20,'Humans'),armored=spawn(r,'Crossbowman',20,20,'Goblins');
assert.match(formSquad(r,archer,'Loose',[archer.id]),/Loose/);delete archer.formation;r.squads=[];
archer.cool=armored.cool=999;launch(r,archer,armored,34,'Crossbowman');tick(r,.3);near(armored.lastHit,34-2.5);
console.log('Spell brewing, capacity, save recovery, targeting, five timed effects, ranged stats, armor penetration and Loose Formation passed.');
