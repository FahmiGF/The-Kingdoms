import assert from 'node:assert/strict';
import http from 'node:http';
import {once} from 'node:events';
import {attachRooms} from '../scripts/multiplayer-rooms.mjs';
let now=1000;
const httpd=http.createServer(),hub=attachRooms(httpd,{now:()=>now,onStart:()=>({})});
httpd.listen(0,'127.0.0.1');await once(httpd,'listening');
const url='ws://127.0.0.1:'+httpd.address().port+'/multiplayer',clients=[];
async function request(message){
 const ws=new WebSocket(url);clients.push(ws);await once(ws,'open');
 const reply=once(ws,'message');ws.send(JSON.stringify(message));
 return [ws,JSON.parse((await reply)[0].data)];
}
try{
 const [host,room]=await request({type:'host'}),{code}=room;
 const [guest,seat]=await request({type:'join',code});
 const resume={type:'resume',code,token:seat.token};
 guest.close();await once(guest,'close');while(hub.rooms.get(code).seats[1].socket)await new Promise(r=>setImmediate(r));
 now+=59999;
 const [back,early]=await request(resume);assert.equal(early.seat,seat.seat);
 back.close();await once(back,'close');while(hub.rooms.get(code).seats[1].socket)await new Promise(r=>setImmediate(r));
 now+=60000;
 const [,expired]=await request(resume);assert.equal(expired.type,'error');
 hub.sweep();assert.equal(hub.rooms.get(code).seats.length,1);
 assert.equal(hub.rooms.get(code).host,room.seat);
 console.log('Network seat restored at 59.999 seconds and expired at exactly 60 seconds.');
}finally{for(const ws of clients)ws.close();hub.sockets.close();httpd.close();}
