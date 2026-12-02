import assert from 'node:assert/strict';
import {catalog, techs} from '../src/kingdoms/catalog.js';
import {newGame,tick,spawn,order,research,cancelResearch,nextEra,place,serviceBuilding,activate} from '../src/kingdoms/sim.js';
import {researchOutput,fundResearch} from '../src/kingdoms/research.js';
import {summonHero,grantHeroXP,allocate,learn,respec} from '../src/kingdoms/heroes.js';
import {formSquad,formationImpact,trackCharge} from '../src/kingdoms/formations.js';
import {clearSegment} from '../src/kingdoms/navigation.js';
import {decode} from '../src/kingdoms/saves.js';

const game=(era=1)=>newGame({mode:'Sandbox',faction:'Humans',era,free:true,opponents:0});
function build(s,name,x,z){assert.equal(place(s,name,x,z),name+' placed');return s.buildings.at(-1);}
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} versus ${b}`);
{
 const s=game(5), library=build(s,'Library',12,12);
 [0,1,2,3,4].forEach(i=>{
  if(i)build(s,"Storyteller's Hearth",12+i,12);
  near(researchOutput(s,library),2.5*(1+.15*Math.min(i,3)));
 });
 s.buildings.at(-1).owner='Goblins';
 s.buildings.at(-2).ready=2;
 near(researchOutput(s,library),3.25);
 build(s,'Amphitheater',12,18);near(researchOutput(s,library),4);
 const wisdom=build(s,'House of Wisdom',10,10);
 s.relics=['Aether Crown'];assert.match(serviceBuilding(s,wisdom.id,'Curate'),/translated/);
 assert.match(serviceBuilding(s,wisdom.id,'Curate'),/Recover/);near(researchOutput(s,library),4.2);
 assert.equal(Object.values(catalog).filter(d=>d.culture).length,9);
}
{
 const s=game();
 for(const t of ['Timbercraft','Oral Tradition']){s.rp=100;research(s,t);}
 assert.match(nextEra(s),/three era keystones/);
 research(s,'Tribal Warbands');nextEra(s);assert.equal(s.era,2);
 const university=game(4);build(university,'National University',12,12);
 research(university,'Movable Type');research(university,'Scientific Method');
 university.rp=20;fundResearch(university);
 const restored=decode(JSON.stringify(university));
 assert.deepEqual(restored.projects.map(p=>p.cost-p.remaining),[10,10]);
 cancelResearch(restored,'Movable Type');near(restored.rp,10);
 const legacy=game();legacy.format="kingdoms.4";delete legacy.projects;delete legacy.culture;legacy.tech=['Stone Torsion Tech'];build(legacy,'Library',12,12);
 const upgraded=decode(JSON.stringify(legacy));assert.ok(upgraded.tech.includes('Stone Torsion'));assert.ok(upgraded.tech.includes('Writing & Scribing'));
 assert.ok(techs.every(t=>!t.prerequisite||techs.some(p=>p.name===t.prerequisite&&p.era<t.era)));
}
{
 const s=game(5);build(s,'Shrine of Legends',12,12);
 assert.match(summonHero(s,'Thor',spawn),/summoned/);const hero=s.units.at(-1);
 grantHeroXP(s,hero,100000);assert.equal(hero.hero.level,20);assert.equal(hero.hero.points,57);assert.equal(hero.hero.skills,19);
 allocate(s,hero.id,'VIT');assert.equal(hero.hp,catalog.Thor.hp+25);
 learn(s,hero.id,'Vanguard Strike');learn(s,hero.id,'Breaker of Gates');learn(s,hero.id,'Mythic Avatar');
 const enemy=spawn(s,'Imp Skirmisher',hero.x+2,hero.z,'Demons');s.treaties.Demons='War';
 assert.match(activate(s,hero.id),/Call/);assert.ok(enemy.hp<catalog[enemy.name].hp);
 const saved=decode(JSON.stringify(s)).units.find(u=>u.hero);assert.equal(saved.hero.skills,16);respec(s,hero.id);assert.equal(hero.hero.points,57);
 enemy.hp=1000;enemy.x=hero.x+1;enemy.z=hero.z;enemy.stunnedUntil=0;hero.hp=1;
 tick(s,.1);assert.equal(s.fallenHeroes.length,1);
 const load=decode(JSON.stringify(s));load.fallenHeroes[0].remaining=.01;tick(load,.1);
 assert.equal(load.fallenHeroes.length,0);assert.equal(load.units.find(u=>u.hero).id,hero.id);
}
{
 const s=game(3),leader=s.units[0];Object.assign(leader,{x:9,z:11});Object.assign(s.units[1],{x:9,z:12});
 for(let z=1;z<s.size-1;z++)if(z!==14)build(s,'Wooden Wall',12,z);
 assert.match(formSquad(s,leader,'Loose'),/2 units/);
 assert.match(order(s,leader,15,13),/marching/);
 for(let i=0;i<260;i++){tick(s,.1);for(const u of s.units)assert.ok(clearSegment(s,u.owner,u,u));}
 assert.ok(s.units.every(u=>u.x>12));assert.equal(decode(JSON.stringify(s)).squads.length,1);
 const cavalry=spawn(s,'Heavy Knight',16,16,'Humans');Object.assign(cavalry,{formation:'Wedge',facingX:1,facingZ:0});
 for(let i=0;i<4;i++){const old={x:cavalry.x,z:cavalry.z};cavalry.x++;trackCharge(cavalry,old,.5,2);}
 const defender=spawn(s,'Militia',21,16,'Goblins');Object.assign(defender,{formation:'Shielded',still:1.5,facingX:-1,facingZ:0});
 const hp=cavalry.hp;near(formationImpact(s,defender,cavalry,10),10);near(cavalry.hp,hp-6);near(defender.x,21);
 defender.facingX=1;cavalry.charge=4;near(formationImpact(s,defender,cavalry,10),22);near(defender.x,22.5);
}
console.log('Expanded research, culture, saves, heroes, revival and formations passed');
