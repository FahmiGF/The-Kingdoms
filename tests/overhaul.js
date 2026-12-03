import assert from 'node:assert/strict';
import {newGame,place,spawn} from '../src/kingdoms/sim.js';
import {clearSegment,advance,path,refreshGrid} from '../src/sim/Pathfinding.ts';
import {wallMask} from '../src/render/WallAutoTiler.ts';
import {musicFor} from '../src/audio/AudioManager.ts';
const game=faction=>newGame({mode:'Sandbox',neutralDensity:'Off',free:true,era:5,opponents:0,faction});
let cases=0;
for(const [wall,gate] of [['Wooden Wall','Wooden Gate'],['Stone Wall','Stone Gate'],['Reinforced Concrete Wall','Blast Gate']]){
 for(const [faction,name] of [['Spirits','Wisp Scout'],['Fairies','Pixie Archer'],['Humans','Heavy Knight']]){
  const s=game(faction),u=spawn(s,name,14,14,faction);
  u.formation='Wedge';u.charge=4;
  for(let z=12;z<=16;z++)for(let x=12;x<=16;x++)if(x===12||x===16||z===12||z===16)assert.match(place(s,wall,x,z),/placed/);
  assert.equal(wallMask(s,12,12),6);
  for(const goal of [{x:14,z:19},{x:18,z:18},{x:8,z:14}]){
   assert.equal(path(s,faction,u,goal),null);
   assert.equal(clearSegment(s,faction,u,goal),false);
   u.route=[goal];advance(s,u,2,40);assert.deepEqual([u.x,u.z],[14,14]);
  }
  s.buildings=s.buildings.filter(b=>!(b.z===16&&[14,15].includes(b.x)));refreshGrid(s);
  assert.match(place(s,gate,14,16),/placed/);const g=s.buildings.at(-1);
  assert.ok(path(s,faction,u,{x:14,z:19}));g.owner='Demons';refreshGrid(s);
  assert.equal(path(s,faction,u,{x:14,z:19}),null);cases++;
 }
}
assert.equal(musicFor(null,false),'MENU');const s=game('Humans');
assert.equal(musicFor(s,true),'IDLE_LATE');s.era=1;assert.equal(musicFor(s,true),'IDLE_EARLY');
s.lastDamageTime=0;s.time=8.99;assert.equal(musicFor(s,true),'COMBAT');s.time=9;assert.equal(musicFor(s,true),'IDLE_EARLY');
s.bossUntil=20;assert.equal(musicFor(s,true),'BOSS_WAVE');
console.log(cases+' material/unit combinations passed sealed box, diagonal sweep and gate funnel checks; adaptive score states passed');
