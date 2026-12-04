import {awardSeason,readSeason,regalia,seasonTransaction} from '../data/SeasonalEpochs.ts';
import {ArenaReplica,arenaBuildings,arenaResearch,arenaRoster,teams} from '../sim/MultiplayerNetcode.ts';

export class MultiplayerLobby {
 constructor(valley,onMatch,onLeave){
  this.valley=valley;this.onMatch=onMatch;this.onLeave=onLeave;this.replica=new ArenaReplica();
  this.hud=document.createElement('section');this.hud.className='arena-hud';this.hud.hidden=true;
  this.hud.setAttribute('aria-label','Multiplayer battlefield');
  this.hud.innerHTML=`<strong data-net="faction"></strong><output data-net="stock"></output>
   <label>Production <select data-net="unit"></select></label><button data-net="train">Train</button>
   <label>Building <select data-net="building"></select></label><button data-net="build">Place building</button>
   <label>Technology <select data-net="technology"></select></label><button data-net="research">Research</button>
   <button data-net="army">Select army</button><button data-net="fleet">Select fleet</button>
   <button data-net="leave">Leave match</button><output data-net="feedback" aria-live="polite"></output>`;
  document.body.append(this.hud);
  this.nodes=Object.fromEntries([...this.hud.querySelectorAll('[data-net]')].map(el=>[el.dataset.net,el]));
  const n=this.nodes;
  for(const [node,items] of [[n.unit,arenaRoster],[n.building,arenaBuildings],[n.technology,Object.keys(arenaResearch)]])
   for(const item of items)node.add(new Option(item,item));
  n.train.onclick=()=>this.order({kind:'train',name:n.unit.value});
  n.research.onclick=()=>this.order({kind:'research',name:n.technology.value});
  n.build.onclick=()=>{this.placing=n.building.value;this.note('Choose an empty tile near your Town Hall.');};
  n.army.onclick=()=>this.select(this.replica.world.units);
  n.fleet.onclick=()=>this.select(this.replica.world.fleet);
  n.leave.onclick=()=>this.leave();
  this.selection=[];
 }
 note(text){
  this.nodes.feedback.textContent=text;
  const line=document.querySelector('[data-room-status]');if(line)line.textContent=text;
 }
 select(units){
  this.placing=null;this.selection=units.filter(u=>u.owner===teams[this.seat]).map(u=>u.id);
  this.note(this.selection.length+' selected · choose a destination');
 }
 click(x,z,button,event){
  if(this.hud.hidden)return false;
  const p={x:Math.round(x),z:Math.round(z)},world=this.replica.world;
  if(this.placing){if(button===0)this.order({kind:'build',name:this.placing,...p});this.placing=null;return true;}
  const unit=[...world.units,...world.fleet].find(u=>u.owner===teams[this.seat]&&Math.hypot(u.x-x,u.z-z)<.85);
  if(button===0&&unit){
   this.selection=event?.shiftKey?[...new Set([...this.selection,unit.id])]:[unit.id];this.note(unit.name+' selected');
  }else if(this.selection.length)this.order({kind:'move',ids:this.selection,...p});
  return true;
 }
 send(message){if(this.ws?.readyState===WebSocket.OPEN)this.ws.send(JSON.stringify(message));}
 order(order){if(this.ws?.readyState===WebSocket.OPEN)this.send({type:'order',seq:++this.seq,order});else this.note('Reconnecting…');}
 connect(request){
  if(this.ws&&this.ws.readyState<=1)return;
  const ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/multiplayer');
  this.ws=ws;
  this.seq=0;
  ws.onopen=()=>this.send({...request,regalia:readSeason(localStorage).equipped});
  ws.onerror=()=>this.note('Could not reach the multiplayer server.');
  ws.onmessage=e=>{
   if(this.ws!==ws)return;
   const m=JSON.parse(e.data);
   if(m.type==='replaced'){this.leave();return;}
   if(m.type==='joined'){
    this.seat=m.seat;this.credentials={code:m.code,token:m.token};sessionStorage.setItem('kingdoms.room',JSON.stringify(this.credentials));
    this.deadline=0;
   }else if(m.type==='lobby'){this.room=m;this.refresh();}
   else if(m.type==='receipt')this.note(m.error||'Order accepted');
   else if(m.type==='error'){
    this.note(m.message);
    if(request.type==='resume'&&/expired|unavailable/i.test(m.message)){this.leave();this.note(m.message);}
    else if(!this.credentials){this.ws=null;ws.close();}
   }
   else if(m.type==='tick'){
    const pending=this.replica.resync;
    this.replica.accept(m);
    if(!pending&&this.replica.resync)this.send({type:'sync'});
    this.at=performance.now();
    const world=this.replica.world;
    if(!this.replica.resync&&!this.ended&&(world.matchTick%6000===0||world.winner)){
     const won=world.winner===teams[this.seat];
     if(world.winner)this.ended=true;
     const code=this.credentials.code,minutes=Math.floor(world.matchTick/1200);
     seasonTransaction(()=>awardSeason(localStorage,code,minutes,won));
    }
   }else if(m.type==='snapshot'){
    // A sync response can cross newer orders already sent on this connection.
    this.replica.accept(m);this.seq=Math.max(this.seq,m.sequence);this.at=performance.now();
    const world=this.replica.world,player=world.players.find(p=>p.id===this.seat);
    const hall=world.buildings.find(b=>b.id===player.hall);
    if(!this.view){this.onMatch();this.hud.hidden=false;this.note('Select a unit and choose a destination.');}
    this.crest=regalia[readSeason(localStorage).equipped].crest;this.ended=false;
    this.view={...world,faction:teams[this.seat],primaryHall:player.hall,camera:hall?{x:hall.x,z:hall.z,zoom:12}:null};
   }
  };
  ws.onclose=()=>{
   if(this.ws!==ws)return;
   this.ws=null;
   if(!this.credentials)return;
   this.deadline||=Date.now()+60000;
   if(Date.now()>=this.deadline){this.leave();this.note('Reconnect window expired.');return;}
   this.note('Reconnecting to room '+this.credentials.code+'…');
   this.retry=setTimeout(()=>this.connect({type:'resume',...this.credentials}),800);
  };
 }
 resume(){
  try{this.credentials=JSON.parse(sessionStorage.getItem('kingdoms.room'));}
  catch{sessionStorage.removeItem('kingdoms.room');}
  if(this.credentials)this.connect({type:'resume',...this.credentials});
 }
 mount(host){
  host.innerHTML=`<label>Player name <input data-room-name maxlength="32" value="Commander"></label>
   <button data-room="host">Host room</button><label>Room code <input data-room-code maxlength="6" size="7"></label>
   <button data-room="join">Join room</button><h3 data-room-title></h3><ul data-room-seats></ul>
   <button data-room="ready" hidden>Ready</button><button data-room="start" hidden>Start match</button>
   <button data-room="leave" hidden>Leave room</button><p data-room-status role="status"></p>`;
  host.onclick=e=>{
   const kind=e.target.closest('[data-room]')?.dataset.room;if(!kind)return;
   if(kind==='host'||kind==='join')this.connect({type:kind,name:host.querySelector('[data-room-name]').value,code:host.querySelector('[data-room-code]').value.trim().toUpperCase()});
   if(kind==='ready')this.send({type:'ready',ready:!this.room.seats.find(p=>p.id===this.seat).ready});
   if(kind==='start')this.send({type:'start'});
   if(kind==='leave')this.leave();
  };
  this.refresh();
 }
 refresh(){
  const root=document.querySelector('[data-room-title]')?.parentElement;if(!root)return;
  const room=this.room,own=room?.seats.find(p=>p.id===this.seat);
  root.querySelector('[data-room-title]').textContent=room?'Room '+room.code:'';
  root.querySelector('[data-room-seats]').replaceChildren(...(room?.seats||[]).map(p=>{
   const li=document.createElement('li');li.textContent=(regalia[p.regalia]?.crest||'⚑')+' '+p.name+' · '+teams[p.id]+' · '+(p.connected?(p.ready?'Ready':'Preparing'):'Disconnected');return li;
  }));
  for(const kind of ['host','join'])root.querySelector('[data-room='+kind+']').disabled=!!room;
  for(const kind of ['ready','start','leave'])root.querySelector('[data-room='+kind+']').hidden=!room||(kind==='start'&&room.host!==this.seat);
  root.querySelector('[data-room=ready]').textContent=own?.ready?'Cancel ready':'Ready';
  root.querySelector('[data-room=start]').disabled=!room||room.seats.length<2||room.seats.some(p=>!p.ready||!p.connected);
 }
 leave(){
  clearTimeout(this.retry);this.send({type:'leave'});const socket=this.ws;this.ws=null;socket?.close();
  this.credentials=this.room=this.view=null;this.selection=[];this.placing=null;this.deadline=0;
  sessionStorage.removeItem('kingdoms.room');this.replica=new ArenaReplica();
  const active=!this.hud.hidden;this.hud.hidden=true;if(active)this.onLeave();else this.refresh();
 }
 frame(now){
  if(!this.view)return null;
  const s=this.replica.world,v=this.view,player=s.players.find(p=>p.id===this.seat);
  if(this.selection.length&&this.lastTick!==s.matchTick){
   const live=new Set([...s.units,...s.fleet].map(u=>u.id));
   this.selection=this.selection.filter(id=>live.has(id));this.lastTick=s.matchTick;
  }
  const fraction=Math.min(1,Math.max(0,(now-this.at)/50));
  const smooth=u=>{
   const prev=this.replica.previous.get(u.id);
   return prev?{...u,x:prev.x+(u.x-prev.x)*fraction,z:prev.z+(u.z-prev.z)*fraction}:{...u};
  };
  Object.assign(v,{units:s.units.map(smooth),fleet:s.fleet.map(smooth),buildings:s.buildings.map(b=>({...b})),
   time:s.time,stock:player.stock,navgrid:s.navgrid,navVersion:s.navVersion});
  const heading=s.winner==='Draw'?'Draw':s.winner?'Victory · '+s.winner:this.crest+' '+teams[this.seat]+' · Room '+this.credentials.code;
  if(this.nodes.faction.textContent!==heading)this.nodes.faction.textContent=heading;
  const balance=Object.entries(player.stock).map(([k,n])=>k+' '+n).join(' · ');
  if(this.nodes.stock.textContent!==balance)this.nodes.stock.textContent=balance;
  return v;
 }
}
