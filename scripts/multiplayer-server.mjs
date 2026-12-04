import {randomInt} from 'node:crypto';
import {attachRooms} from './multiplayer-rooms.mjs';
import {arenaHash,arenaOrder,arenaSnapshot,arenaTick,botOrder,createArena} from '../src/sim/MultiplayerNetcode.ts';

export function serveMultiplayer(server,{automatic=true,now=Date.now}={}){
 const deliver=(room,id,msg)=>hub.send(room.seats.find(p=>p.id===id)?.socket,msg);
 const announce=(room,msg)=>room.seats.forEach(p=>hub.send(p.socket,msg));
 const snapshot=(room,id,match=room.match)=>deliver(room,id,{
  type:'snapshot',seed:match.seed,seats:match.seats,state:arenaSnapshot(match.world),sequence:match.sequence[id]||0,
 });
 const hub=attachRooms(server,{now,
  onStart(room){
   const seed=randomInt(0x100000000),seats=room.seats.map(s=>s.id),world=createArena(seed,seats);
   const match={seed,seats,world,pending:[],sequence:{},step,close:()=>clearInterval(timer)};
   for(const id of seats)snapshot(room,id,match);
   function step(){
    const orders=[];
    const apply=(seat,order,seq)=>{
     const error=arenaOrder(world,seat,order);
     if(!error)orders.push({seat,order});
     if(seq!==undefined)deliver(room,seat,{type:'receipt',seq,error});
    };
    for(const entry of match.pending.splice(0))apply(entry.seat,entry.order,entry.seq);
    if(world.matchTick%100===0)for(const p of room.seats)if(p.bot){
     const order=botOrder(world,p.id);if(order)apply(p.id,order);
    }
    arenaTick(world);
    announce(room,{type:'tick',tick:world.matchTick,orders,...(world.matchTick%40===0?{hash:arenaHash(world)}:{})});
   }
   let last=performance.now();
   const timer=automatic?setInterval(()=>{
    const current=performance.now();
    for(let count=0;current-last>=50&&count<5;count++){step();last+=50;}
   },10):null;
   timer?.unref();return match;
  },
  onOrder(room,seat,{seq,order}){
   const match=room.match;
   if(!Number.isSafeInteger(seq)||seq!==(match.sequence[seat]||0)+1)
    return deliver(room,seat,{type:'error',message:'Order sequence mismatch.'});
   match.sequence[seat]=seq;
   if(match.pending.filter(e=>e.seat===seat).length>=8)
    return deliver(room,seat,{type:'receipt',seq,error:'Order queue full.'});
   match.pending.push({seat,seq,order});
  },
  onResume:snapshot,onSync:(room,seat)=>snapshot(room,seat),
 });
 return hub;
}
