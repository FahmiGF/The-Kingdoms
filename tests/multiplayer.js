import assert from 'node:assert/strict';
import http from 'node:http';
import {once} from 'node:events';
import {serveMultiplayer} from '../scripts/multiplayer-server.mjs';
import {ArenaReplica,arenaHash} from '../src/sim/MultiplayerNetcode.ts';

const realtime=process.argv.includes('--realtime');
const httpd=http.createServer();
const hub=serveMultiplayer(httpd,{automatic:realtime});
httpd.listen(0,'127.0.0.1');
await once(httpd,'listening');
const url='ws://127.0.0.1:'+httpd.address().port+'/multiplayer';
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function until(check,timeout=10000){
 const deadline=Date.now()+timeout;
 while(!check()){assert(Date.now()<deadline,'Timed out waiting for socket state');await delay(2);}
}
let code;
const clients=[];
async function connect(c,resume=false){
 const ws=new WebSocket(url);c.ws=ws;
 ws.onmessage=e=>{
  const m=JSON.parse(e.data);
  if(m.type==='joined'){Object.assign(c,{seat:m.seat,token:m.token,joined:true});code=m.code;}
  if(m.type==='lobby')c.lobby=m;
  if(m.type==='receipt')c.receipts.push(m);
  if(m.type==='snapshot'){c.replica.accept(m);c.seq=m.sequence;c.snapshots++;}
  if(m.type==='tick'){
   c.replica.accept(m);
   if(c.replica.resync&&!c.syncing){c.syncing=true;ws.send(JSON.stringify({type:'sync'}));}
   else if(!c.replica.resync)c.syncing=false;
  }
 };
 await once(ws,'open');
 ws.send(JSON.stringify(resume?{type:'resume',code,token:c.token}:{type:code?'join':'host',code}));
 await until(()=>c.joined);
}
function command(c,order){c.ws.send(JSON.stringify({type:'order',seq:++c.seq,order}));}
try{
 for(let i=0;i<4;i++){
  const c={replica:new ArenaReplica(),seq:0,receipts:[],snapshots:0};clients.push(c);
  await connect(c);c.ws.send(JSON.stringify({type:'ready',ready:true}));
 }
 await until(()=>clients[0].lobby.seats.length===4&&clients[0].lobby.seats.every(p=>p.ready));
 clients[0].ws.send(JSON.stringify({type:'start'}));
 await until(()=>clients.every(c=>c.replica.world));
 const match=hub.rooms.get(code).match;
 const milestone=async target=>{
  while(match.world.matchTick<target){
   if(!realtime){for(let i=0;i<50&&match.world.matchTick<target;i++)match.step();}
   await delay(realtime?20:1);
  }
  await until(()=>clients.every(c=>c.ws.readyState!==WebSocket.OPEN||c.replica.world.matchTick>=target));
 };
 for(const c of clients){
  command(c,{kind:'train',name:'Crossbowman'});
  command(c,{kind:'research',name:'Fletching'});
  command(c,{kind:'train',name:'Slinger'});
 }
 await milestone(200);
 assert(clients.every(c=>c.receipts.length===3&&c.receipts[0].error&&c.receipts.slice(1).every(r=>!r.error)));
 clients[3].ws.close();await once(clients[3].ws,'close');
 await until(()=>hub.rooms.get(code).seats[3].bot);
 await milestone(420);
 assert(match.world.units.filter(u=>u.owner==='Dwarves').length>3,'disconnected seat trained a bot army');
 clients[3].joined=false;await connect(clients[3],true);
 await until(()=>clients[3].snapshots===2);
 clients[1].replica.world.players[1].stock.G++;
 await milestone(650);
 assert.equal(clients[1].snapshots,2,'detected and repaired divergent state');
 for(let minute=1;minute<=30;minute++){
  for(const c of clients){
   const w=c.replica.world,h=w.buildings.find(b=>b.id===w.players[c.seat].hall);
   const ids=w.units.filter(u=>u.owner===h.owner).map(u=>u.id);
   command(c,{kind:'move',ids,x:h.x+(minute%2?2:-2),z:h.z+2});
  }
  await milestone(minute*1200);
  if(minute%5===0)console.log(minute+' match minutes · '+match.world.matchTick+' authoritative ticks');
 }
 // Freeze ticking at one common boundary before the final comparison.
 match.close();
 await until(()=>clients.every(c=>c.replica.world.matchTick===match.world.matchTick));
 for(const c of clients)assert.equal(arenaHash(c.replica.world),arenaHash(match.world));
 assert.equal(clients[0].snapshots,1);assert.equal(clients[2].snapshots,1);
 console.log('Four WebSocket players synchronized through 30 minutes, bot takeover, reconnect and desync repair. '+(realtime?'Wall-clock':'Accelerated')+' gate passed.');
}finally{
 for(const c of clients)c.ws?.close();
 for(const r of hub.rooms.values())r.match?.close();
 hub.sockets.close();httpd.close();
}
