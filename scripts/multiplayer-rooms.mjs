import {regalia} from '../src/data/SeasonalEpochs.ts';
import {randomBytes,randomInt} from 'node:crypto';
import {WebSocketServer,WebSocket} from 'ws';

const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const resumeWindow=60_000;
const code=()=>Array.from({length:6},()=>alphabet[randomInt(alphabet.length)]).join('');
const send=(ws,data)=>{if(ws?.readyState===WebSocket.OPEN)ws.send(JSON.stringify(data));};

export function attachRooms(server,{now=Date.now,onStart,onOrder,onSync,onDrop,onResume}={}){
 const rooms=new Map(),sockets=new WebSocketServer({server,path:'/multiplayer',maxPayload:8192});
 const publish=room=>{
  const seats=room.seats.map(s=>({id:s.id,name:s.name,regalia:s.regalia,ready:s.ready,connected:!!s.socket,bot:s.bot}));
  for(const seat of room.seats)send(seat.socket,{type:'lobby',code:room.code,host:room.host,seats,started:room.started});
 };
 function disconnected(room,seat){
  seat.socket=null;seat.until=now()+resumeWindow;seat.bot=room.started;
  if(room.started)onDrop?.(room,seat.id);
  publish(room);
 }
 function sweep(){
  for(const room of rooms.values()){
   for(const seat of [...room.seats])if(!seat.socket&&now()>=seat.until){
    seat.token=null;
    if(!room.started){room.seats.splice(room.seats.indexOf(seat),1);publish(room);}
   }
   if(!room.seats.some(s=>s.socket||s.token)){
    room.match?.close?.();rooms.delete(room.code);continue;
   }
   if(!room.started&&!room.seats.some(s=>s.id===room.host)){
    room.host=room.seats[0].id;publish(room);
   }
  }
 }
 const timer=setInterval(sweep,1000);timer.unref();
 const heartbeat=setInterval(()=>{
  for(const ws of sockets.clients){
   if(ws.readyState!==WebSocket.OPEN)continue;
   if(ws.awaitingPong){ws.terminate();continue;}
   ws.awaitingPong=true;ws.ping();
  }
 },5000);
 heartbeat.unref();
 sockets.on('close',()=>{clearInterval(timer);clearInterval(heartbeat);for(const room of rooms.values())room.match?.close?.();rooms.clear();});
 sockets.on('connection',ws=>{
  let room,seat;
  ws.on('error',()=>{});
  ws.on('pong',()=>{ws.awaitingPong=false;});
  const reject=message=>send(ws,{type:'error',message});
  ws.on('message',(raw,binary)=>{
   if(seat&&seat.socket!==ws)return;
   if(binary)return reject('Use a JSON message.');
   let m;try{m=JSON.parse(raw);}catch{return reject('Invalid message.');}
   if(!m||typeof m.type!=='string')return reject('Invalid message.');
   if(!seat){
    if(m.type==='host'){
     let id=code();while(rooms.has(id))id=code();
     room={code:id,host:0,seats:[],started:false,match:null};rooms.set(id,room);
    }else if(m.type==='join'||m.type==='resume'){
     room=rooms.get(m.code);
     if(!room)return reject('Room unavailable.');
    }else return reject('Host or join a room first.');
    if(m.type==='resume'){
     seat=room.seats.find(s=>s.token&&s.token===m.token&&(s.socket||now()<s.until));
     if(!seat)return reject('Reconnect window expired or seat unavailable.');
     if(seat.socket){send(seat.socket,{type:'replaced'});seat.socket.close();}
     seat.bot=false;
    }else{
     if(room.started||room.seats.length>=4)return reject('Room is full or already playing.');
     let id=0;while(room.seats.some(s=>s.id===id))id++;
     seat={id,regalia:typeof m.regalia==='string'&&Object.hasOwn(regalia,m.regalia)?m.regalia:'Field Standard',name:typeof m.name==='string'&&m.name.trim()?m.name.trim().slice(0,32):'Player '+(id+1),
      token:randomBytes(24).toString('base64url'),bot:false,ready:false};
     room.seats.push(seat);
    }
    seat.socket=ws;send(ws,{type:'joined',seat:seat.id,token:seat.token,code:room.code});publish(room);
    if(room.started)onResume?.(room,seat.id);
    return;
   }
   if(m.type==='leave'){seat.until=0;seat.token=null;ws.close();return;}
   if(m.type==='ready'&&!room.started){seat.ready=m.ready===true;publish(room);return;}
   if(m.type==='start'&&!room.started){
    if(seat.id!==room.host||room.seats.length<2||room.seats.some(s=>!s.socket||!s.ready))
      return reject('The host can start once every player is ready.');
    if(!onStart)return reject('Match simulation unavailable.');
    room.started=true;room.match=onStart(room);publish(room);return;
   }
   if(m.type==='order'&&room.started)return onOrder?.(room,seat.id,m);
   if(m.type==='sync'&&room.started)return onSync?.(room,seat.id,m);
   reject('Action unavailable.');
  });
  ws.on('close',()=>{
   if(!seat||seat.socket!==ws)return;
   disconnected(room,seat);
   if(!seat.token){seat.until=0;sweep();}
  });
 });
 return {rooms,sockets,sweep,send};
}
