import {catalog} from '../data/buildings.ts';
import {newGame,spawn} from '../kingdoms/sim.js';
import {advance,path} from './Pathfinding.ts';
import {refreshGrid,solid} from './NavGrid.ts';
import {navigable,sail,seaPath} from './SeaNavGrid.ts';
import {weatherRange} from './WeatherSystem.ts';
import {STEP_SECONDS} from './ReplayManager.ts';

export const teams=['Humans','Goblins','Elves','Dwarves'];
const homes=[[7,7],[24,24],[24,7],[7,24]];
const materials=['T','S','F','G','I'];
export const arenaRoster=['Militia','Slinger','Crossbowman','Galleon Ship'];
export const arenaBuildings=['Wooden Wall','Arrow Tower','Farm'];
export const arenaResearch={
 'Fletching':{cost:{T:40,G:25},requires:''},
 'Crossbow Engineering':{cost:{T:60,I:15,G:45},requires:'Fletching'},
 'Naval Architecture':{cost:{T:90,G:60,I:25},requires:'Fletching'},
};
const requires={Slinger:'Fletching',Crossbowman:'Crossbow Engineering','Galleon Ship':'Naval Architecture','Arrow Tower':'Fletching'};
function build(s,name,x,z,owner){
 const b={id:s.next++,name,x,z,owner,ready:0,rotation:0,hp:catalog[name].hp,maxHP:catalog[name].hp,cool:0,growth:0,scholars:0};
 s.buildings.push(b);refreshGrid(s);return b;
}
export function createArena(seed:number, seats:number[]){
 const s:any=newGame({mode:'Skirmish',initialSeed:seed,size:32,faction:teams[0],neutralDensity:'Off',opponents:0});
 s.units=[];s.buildings=[];s.veins=[];s.foodSites=[];s.next=1;s.seaMap='Crown Coast';
 s.seaGrid=s.terrain.map((_,i)=>{const x=i%32,z=Math.floor(i/32),edge=Math.min(x,z,31-x,31-z);return edge<2?'d':edge<4?'s':'l';}).join('');
 s.terrain=Array.from(s.seaGrid,(tile,i)=>tile==='l'?((i*13+seed)%17===0?'forest':'grass'):'water');
 s.matchTick=0;s.winner=null;s.players=[];
 for(const id of [...seats].sort((a,b)=>a-b)){
  const owner=teams[id],[x,z]=homes[id],hall=build(s,'Town Hall',x,z,owner);
  s.players.push({id,hall:hall.id,stock:{T:160,S:90,F:120,G:95,I:35},tech:[]});
  spawn(s,'Militia',x,z+1,owner);spawn(s,'Militia',x+1,z+1,owner);
 }
 s.primaryHall=s.players[0].hall;return s;
}
const actorList=s=>[...s.units,...s.fleet,...s.buildings];
const army=s=>[...s.units,...s.fleet];
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const affordable=(player,cost)=>Object.entries<number>(cost).every(([key,n])=>player.stock[key]>=n);
const pay=(player,cost)=>{for(const [key,n] of Object.entries<number>(cost))player.stock[key]-=n;};
const onMap=(s,x,z)=>Number.isInteger(x)&&Number.isInteger(z)&&x>=0&&z>=0&&x<s.size&&z<s.size;

/** Both authority and replicas apply accepted orders to the same starting tick. */
export function arenaOrder(s,seat:number,order):string {
 const player=s.players.find(p=>p.id===seat),owner=teams[seat];
 const hall=s.buildings.find(b=>b.id===player?.hall);
 if(!hall||s.winner!==null)return 'Kingdom defeated or match finished';
 if(!order||typeof order!=='object')return 'Invalid order';
 const {kind,name,x,z}=order;
 if(kind!=='move'&&typeof name!=='string')return 'Invalid production name';
 if(kind==='research'){
  if(!Object.hasOwn(arenaResearch,name))return 'Unknown technology';
  const tech=arenaResearch[name];
  if(player.tech.includes(name)||tech.requires&&!player.tech.includes(tech.requires))return 'Research prerequisite unavailable';
  if(!affordable(player,tech.cost))return 'Insufficient resources';
  pay(player,tech.cost);player.tech.push(name);return '';
 }
 if(kind==='move'){
  if(!onMap(s,x,z)||!Array.isArray(order.ids)||!order.ids.length||order.ids.length>96)return 'Invalid move';
  const ids=new Set(order.ids),units=army(s).filter(u=>u.owner===owner&&ids.has(u.id));
  if(units.length!==ids.size)return 'Select your own units';
  const routes=units.map(u=>u.name==='Galleon Ship'?seaPath(s,u,{x,z}):path(s,owner,u,{x,z}));
  if(routes.some(r=>!r))return 'Destination unreachable';
  units.forEach((u,i)=>{u.route=routes[i];u.goal={x,z};u.order='Move';});return '';
 }
 if(kind==='train'&&!arenaRoster.includes(name)||kind==='build'&&!arenaBuildings.includes(name)
  ||!['build','train'].includes(kind))return 'Unknown production order';
 if(requires[name]&&!player.tech.includes(requires[name]))return 'Research '+requires[name];
 const d=catalog[name];
 if(!affordable(player,d.cost))return 'Insufficient resources';
 if(kind==='build'){
  if(!onMap(s,x,z)||dist(hall,{x,z})>8||solid(s,owner,x,z)||army(s).some(u=>dist(u,{x,z})<.8))return 'Choose an empty tile near your hall';
  build(s,name,x,z,owner);
 }else{
  const ship=name==='Galleon Ship',units=army(s).filter(u=>u.owner===owner);
  if(ship&&units.filter(u=>u.name===name).length>=3)return 'Galleon cap reached';
  if(units.length>=96)return 'Army cap reached';
  let spot;
  for(let r=1;r<=7&&!spot;r++)for(let dz=-r;dz<=r&&!spot;dz++)for(let dx=-r;dx<=r;dx++){
   if(Math.max(Math.abs(dx),Math.abs(dz))!==r)continue;
   const p={x:hall.x+dx,z:hall.z+dz};
   if((ship?navigable(s,d,p.x,p.z):!solid(s,owner,p.x,p.z))&&army(s).every(u=>dist(u,p)>.8)){spot=p;break;}
  }
  if(!spot)return 'Clear deployment space';
  if(ship)s.fleet.push({id:s.next++,name,owner,...spot,hp:d.hp,cool:0,heading:0,route:[],passengers:[],hull:1,plating:1});
  else spawn(s,name,spot.x,spot.z,owner);
 }
 pay(player,d.cost);return '';
}

export function arenaTick(s){
 s.matchTick++;s.time=s.matchTick*STEP_SECONDS;
 if(s.winner!==null)return;
 for(const u of s.units)if(u.route.length)advance(s,u,STEP_SECONDS,catalog[u.name].speed);
 for(const u of s.fleet)if(u.route.length)sail(s,u,STEP_SECONDS*catalog[u.name].speed);
 // Resolve simultaneous hits before elimination, so seat order gives no first-strike advantage.
 if(s.matchTick%4===0){
  const actors=actorList(s),damage=new Map();
  for(const u of actors){
   const d=catalog[u.name];u.cool=Math.max(0,u.cool-.2);
   if(!d.attack||u.cool>0)continue;
   const range=weatherRange(s,u,d.range)+.35;
   let target=null,nearest=Infinity;
   for(const other of actors){
    if(other.owner===u.owner)continue;
    const distance=dist(u,other);
    if(distance<=range&&distance<nearest){target=other;nearest=distance;}
   }
   if(target){
    damage.set(target,(damage.get(target)||0)+Math.max(1,d.attack-(catalog[target.name].armor||0)*.35));
    u.cool=d.period;u.firedAt=s.time;u.aimX=target.x;u.aimZ=target.z;
   }
  }
  for(const [u,n] of damage)u.hp-=n;
  if([...damage.keys()].some(u=>u.hp<=0)){
   const halls=s.buildings.filter(b=>b.name==='Town Hall'&&b.hp>0);
   const alive=new Set(halls.map(h=>h.owner));
   for(const group of ['units','buildings','fleet'])s[group]=s[group].filter(u=>u.hp>0&&alive.has(u.owner));
   refreshGrid(s);
   if(halls.length<=1)s.winner=halls[0]?.owner??'Draw';
  }
 }
 if(s.matchTick%20===0)for(const p of s.players){
  if(!s.buildings.some(b=>b.id===p.hall))continue;
  for(const k of materials)p.stock[k]+=k==='I'?1:2;
  p.stock.F+=s.buildings.filter(b=>b.name==='Farm'&&b.owner===teams[p.id]).length*3;
 }
}
export function arenaSnapshot(s){
 return {matchTick:s.matchTick,next:s.next,players:s.players,winner:s.winner,units:s.units,fleet:s.fleet,buildings:s.buildings,navVersion:s.navVersion};
}
export function restoreArena(s,data){
 Object.assign(s,data);refreshGrid(s);s.navVersion=data.navVersion;s.time=s.matchTick*STEP_SECONDS;
}
export function arenaHash(s){
 const json=JSON.stringify(arenaSnapshot(s));let hash=2166136261;
 for(let i=0;i<json.length;i++)hash=Math.imul(hash^json.charCodeAt(i),16777619);
 return (hash>>>0).toString(16);
}
export function botOrder(s,id){
 const player=s.players.find(p=>p.id===id),own=teams[id];
 const troops=s.units.filter(u=>u.owner===own),enemy=s.buildings.find(b=>b.name==='Town Hall'&&b.owner!==own);
 if(!enemy||!player)return null;
 if(troops.length<5)return {kind:'train',name:'Militia'};
 return {kind:'move',ids:troops.map(u=>u.id),x:enemy.x,z:enemy.z+1};
}

export class ArenaReplica{
 world;
 previous=new Map<number,{x:number;z:number}>();
 resync=false;
 accept(message){
  if(message.type==='snapshot'){
   this.world=createArena(message.seed,message.seats);
   restoreArena(this.world,message.state);
   this.previous.clear();this.resync=false;return true;
  }
  if(!this.world||this.resync||message.type!=='tick')return false;
  const s=this.world;
  if(message.tick!==s.matchTick+1){this.resync=true;return false;}
  this.previous.clear();
  for(const u of army(s))this.previous.set(u.id,{x:u.x,z:u.z});
  for(const input of message.orders)if(arenaOrder(s,input.seat,input.order)){this.resync=true;return false;}
  arenaTick(s);
  this.resync=!!message.hash&&message.hash!==arenaHash(s);
  return !this.resync;
 }
}
