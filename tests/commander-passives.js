import assert from 'node:assert/strict';
import {champions,leaders} from '../src/data/heroes.ts';
import {newGame,spawn,tick} from '../src/kingdoms/sim.js';
import {newHeroProgress} from '../src/kingdoms/heroes.js';
import {chooseLeader} from '../src/sim/CommandSystem.ts';
import {researchOutput} from '../src/kingdoms/research.js';
import {formationImpact} from '../src/sim/FormationSystem.ts';
import {ambushArmor,coastalMorale,commanderYield,flankDamage,inCommanderAura,mythicBonus,passiveLines,passiveMove,tailwindRange,volleyRate} from '../src/sim/CommanderPassiveSystem.ts';

const hostile=(_s,a,b)=>a!==b;
function field(name){
 const hero={owner:'Humans',x:10,z:10,name,hp:100,hero:{}};
 return {hero,s:{size:24,terrain:Array(576).fill('grass'),navgrid:{},buildings:[],units:[hero],fleet:[],time:0},ally:{owner:'Humans',name:'Archer',hp:50,x:18,z:10}};
}
for(const leader of leaders){
 assert.equal(passiveLines(leader.name).length,2,leader.name);
 const {s,hero,ally}=field(leader.name);
 assert.equal(inCommanderAura(s,ally,leader.name),true);
 if(champions.includes(leader)){
  assert.equal(['melee','armor','spell','speed'].filter(e=>mythicBonus(s,ally,e)===.12).length,1,leader.name);
 }
 ally.x+=.01;assert.equal(inCommanderAura(s,ally,leader.name),false);
 ally.x=18;ally.owner='Elves';assert.equal(inCommanderAura(s,ally,leader.name),false);
 ally.owner='Humans';hero.hp=0;assert.equal(inCommanderAura(s,ally,leader.name),false);
}
{
 const {s,ally}=field('Trần Hưng Đạo');ally.owner='Demons';
 assert.equal(ambushArmor(s,ally,hostile),1);
 s.rubble={'18,10':{}};assert.equal(ambushArmor(s,ally,hostile),.85);
 delete s.rubble;s.terrain[9*24+18]=s.terrain[11*24+18]='cliff';
 assert.equal(ambushArmor(s,ally,hostile),.85);
}
{
 const {s,ally}=field('Shivaji Bhonsle'),enemy={x:19,z:10,facingX:-1,facingZ:0};
 assert.equal(flankDamage(s,ally,enemy),1);
 enemy.facingX=1;assert.equal(flankDamage(s,ally,enemy),1.2);
 enemy.facingX=-1;s.terrain[10*24+18]='hill';assert.equal(flankDamage(s,ally,enemy),1.2);
}
{
 const {s,ally,hero}=field('Admiral Yi Sun-sin');
 s.units.push(ally,...Array.from({length:3},()=>({...ally,owner:'Demons'})));
 coastalMorale(s,ally,hostile,true);assert.equal(ally.morale,undefined);
 hero.x=1;coastalMorale(s,ally,hostile,true);assert.equal(ally.morale,98);
}
{
 const {s,ally}=field('Sun Tzu'),enemy={x:19,z:10,name:'Archer'};
 Object.assign(ally,{formation:'Loose',facingX:1});assert.equal(formationImpact(s,ally,enemy,100),50);
 ally.formation='Shielded';assert.equal(formationImpact(s,ally,enemy,100),25);
}
{
 const {s,ally}=field('Zhuge Liang');ally.name='Stone Ballista';
 assert.equal(tailwindRange(s,ally,'siege'),1.15);ally.name='Modern Artillery Battery';assert.equal(tailwindRange(s,ally,'siege'),1);
}
{
 const {s,ally}=field('Oda Nobunaga');assert.equal(volleyRate(s,ally),1.15);
 const march=field('Genghis Khan');march.ally.name='Guan Yu';assert.equal(passiveMove(march.s,march.ally),1.15);
}
for(const [name,building,resource,multiplier] of [['Athena','Library','RP',1.15],['Mars','Town Hall','G',1.1],['Hercules','Stone Quarry','S',1.15],['Paul Bunyan','Sawmill','T',1.15],['Anubis','Library','RP',1.1]]){
 const {s,hero}=field(name);assert.equal(commanderYield(s,{name:building,owner:hero.owner},resource),multiplier);
}
{
 const s=newGame({mode:'Sandbox',faction:'Humans',free:true,opponents:0});
 assert.match(chooseLeader(s,'Saladin',spawn,newHeroProgress),/appointed/);
 const leader=s.units.find(u=>u.name==='Saladin');
 const u=spawn(s,'Slinger',leader.x,leader.z,s.faction);u.hp=10;
 tick(s,.25);assert.ok(u.hp>=11,'Saladin heals a nearby unit in a live simulation tick');
}
{
 const s=newGame({mode:'Sandbox',faction:'Humans',free:true,opponents:0});
 const library={name:'Library',owner:s.faction,x:1,z:1,ready:0,scholars:0};
 const base=researchOutput(s,library);
 const hero=spawn(s,'Athena',20,20,s.faction);
 hero.hero=newHeroProgress();
 assert.equal(researchOutput(s,library),base*1.15);
}
console.log('Verified both passive descriptions for 28 commanders, all mythic aura boundaries, formation bonuses, terrain, coastal morale, yields and live regeneration.');

