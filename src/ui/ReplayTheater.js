import {decodeReplay,encodeReplay,MatchClock,ReplayPlayer} from '../sim/ReplayManager.ts';
import {newGame,tick} from '../kingdoms/sim.js';
import {catalog} from '../kingdoms/catalog.js';
import {replayCommand} from '../kingdoms/MatchCommands.js';

export class ReplayTheater {
 constructor(valley,exit){
  this.valley=valley;
  this.clock=new MatchClock();
  this.panel=document.createElement('section');
  this.panel.className='replay-theater';
  this.panel.setAttribute('aria-label','Spectator Theater');
  this.panel.hidden=true;
  this.panel.innerHTML=`<strong>Spectator Theater</strong>
   <button data-replay="play">Play</button>
   <label>Speed <select data-replay="speed"><option>0.5</option><option selected>1</option><option>2</option><option>4</option></select>×</label>
   <label>Camera <select data-replay="camera"><option>Free Cam</option><option>Follow Hero</option></select></label>
   <label>Visibility <select data-replay="fog"><option>View All</option><option>Player POV</option></select></label>
   <input data-replay="seek" type="range" aria-label="Replay timeline" min="0" value="0">
   <output data-replay="time"></output>
   <canvas data-replay="graph" width="240" height="50" aria-label="Army power in gold and economy in green"></canvas>
   <output data-replay="stats"></output><button data-replay="import">Import replay</button>
   <input type="file" accept=".json" hidden data-replay="file">
   <button data-replay="export">Export replay</button><button data-replay="exit">War Camp</button>
   <span role="status" data-replay="message"></span>`;
  document.body.append(this.panel);
  this.nodes=Object.fromEntries([...this.panel.querySelectorAll('[data-replay]')].map(n=>[n.dataset.replay,n]));
  const n=this.nodes;
  n.play.onclick=()=>{
   if(this.player.position===this.replay.duration)this.seek(0);
   this.running=!this.running;this.update();
  };
  n.seek.oninput=()=>{
   this.clock.reset();this.target=Number(n.seek.value);this.running=false;
   this.update();
  };
  n.fog.onchange=()=>{valley.spectatorFog=n.fog.value;valley.fogStamp='';};
  n.camera.onchange=()=>{valley.panTarget=null;};
  n.exit.onclick=()=>{this.panel.hidden=true;this.running=false;valley.spectatorFog=null;exit();};
  n.import.onclick=()=>n.file.click();
  n.file.onchange=async()=>{
   const file=n.file.files[0];
   try{if(file){if(file.size>5000000)throw Error('Replay file is too large');this.load(await file.text());}}
   catch(e){n.message.textContent=e.message;}finally{n.file.value='';}
  };
  n.export.onclick=()=>{
   const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([encodeReplay(this.replay)],{type:'application/json'}));
   a.download='The-Kingdoms-replay.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  };
 }
 open(raw){
  this.panel.hidden=false;this.player=null;this.running=false;
  this.valley.spectatorFog=this.nodes.fog.value;
  this.nodes.message.textContent='Import a replay or play a match and return to War Camp.';
  for(const key of ['play','seek','export'])this.nodes[key].disabled=true;
  this.nodes.time.textContent=this.nodes.stats.textContent='';
  this.nodes.graph.getContext('2d').clearRect(0,0,240,50);
  if(raw)try{this.load(raw);}catch(e){this.nodes.message.textContent=e.message;}
 }
 load(raw){
  const replay=decodeReplay(raw);
  const player=new ReplayPlayer(replay,opts=>{
   const state=newGame(opts);state.eventFrequency=opts.eventFrequency;
   this.samples=[];this.sample(state);return state;
  },replayCommand,(s,dt)=>{
   tick(s,dt);
   if(Math.round(s.time*20)%20===0)this.sample(s);
  });
  this.player=player;this.replay=replay;this.running=false;this.target=null;this.clock.reset();
  this.nodes.seek.max=replay.duration;
  for(const key of ['play','seek','export'])this.nodes[key].disabled=false;
  this.nodes.message.textContent='';this.update();
 }
 sample(s){
  const army=[...s.units,...s.air,...s.fleet].filter(u=>u.owner===s.faction&&u.hp>0)
   .reduce((n,u)=>n+(catalog[u.name]?.attack||0),0);
  this.samples.push([army,Object.values(s.stock).reduce((a,b)=>a+b,0)]);
 }
 seek(at){this.clock.reset();this.player.seek(at);this.update();}
 update(){
  const n=this.nodes,p=this.player;
  n.seek.value=this.target??p.position;n.time.textContent=Math.floor(p.position/20)+' / '+Math.floor(this.replay.duration/20)+' s';
  n.play.textContent=this.running?'Pause':'Play';
  const [army,economy]=this.samples.at(-1);
  n.stats.textContent='Army power '+Math.round(army)+' · Economy '+Math.round(economy);
  const ctx=n.graph.getContext('2d'),data=this.samples;
  ctx.clearRect(0,0,240,50);
  for(const [i,color] of ['#ffd26a','#80ddac'].entries()){
   const max=data.reduce((n,p)=>Math.max(n,p[i]),1);
   ctx.beginPath();ctx.strokeStyle=color;
   data.forEach((p,j)=>{const x=j*239/Math.max(1,data.length-1),y=49-p[i]*46/max;j?ctx.lineTo(x,y):ctx.moveTo(x,y);});
   ctx.stroke();
  }
 }
 frame(dt){
  if(this.panel.hidden||!this.player)return null;
  const p=this.player;
  try{
  if(this.target!=null){
   if(this.target<p.position)p.seek(0);
   const deadline=performance.now()+10;
   while(p.position<this.target&&performance.now()<deadline)p.seek(p.position+1);
   if(p.position===this.target)this.target=null;
   this.update();
  }
  if(this.running)this.clock.advance(dt*Number(this.nodes.speed.value),()=>{
   p.seek(p.position+1);if(p.position===this.replay.duration)this.running=false;
   if(!this.running||p.position%5===0)this.update();return this.running;
  });
  if(this.nodes.camera.value==='Follow Hero'){
   const hero=p.state.units.find(u=>u.hero&&u.owner===p.state.faction&&u.hp>0);
   if(hero)this.valley.panTarget={x:hero.x,z:hero.z};
  }
  }catch(error){
   this.running=false;this.target=null;this.player=null;
   this.nodes.message.textContent='Replay interrupted. '+error.message;
   this.nodes.play.disabled=this.nodes.seek.disabled=true;
   return null;
  }
  return p.state;
 }
}
