import {passiveMove} from './CommanderPassiveSystem.ts';
import {navigationGrid} from './NavigationGrid.ts';
import {navigation,unitRadius} from '../data/navigation.ts';
import {catalog} from '../data/buildings.ts';
import {solid,dirs,clearSegment,key,distance,radius,traversalCost} from './NavGrid.ts';
import {weatherGroundSpeed} from './WeatherSystem.ts';
import {rubbleSpeed} from './RubbleSystem.ts';
export * from './NavGrid.ts';
export function path(s,owner,start,target){
 const cheapest=s.roadVersion?0.55:1;
 const tx=Math.round(target.x),tz=Math.round(target.z),sx=Math.round(start.x),sz=Math.round(start.z);
 if(solid(s,owner,tx,tz))return null;
 const clearance=unitRadius(start.name);
 if(distance(start,target)>navigation.clusterSize*1.5||clearance>=.5){
  const route=navigationGrid(s,owner,clearance).route(start,target);
  if(!route||!route.length||clearSegment(s,owner,start,route[0],undefined,clearance))return route;
 }
 const startKey=key(sx,sz),goal=key(tx,tz),open=[],prev=new Map(),cost=new Map([[startKey,0]]);
 open.push({x:sx,z:sz,k:startKey,g:0,f:0});
 while(open.length){
  let best=0;for(let i=1;i<open.length;i++)if(open[i].f<open[best].f)best=i;
  const n=open.splice(best,1)[0];if(n.g!==cost.get(n.k))continue;
  if(n.k===goal){const route=[];let p=n;while(p.k!==startKey){route.unshift({x:p.x,z:p.z});p=prev.get(p.k);}
   if(!route.length&&distance(start,{x:tx,z:tz})>.02)route.push({x:tx,z:tz});return route;}
  for(const [dx,dz] of dirs){
   const x=n.x+dx,z=n.z+dz,k=key(x,z),g=n.g+Math.hypot(dx,dz)*traversalCost(s,x,z);
   if(g>=(cost.get(k)??Infinity)||solid(s,owner,x,z))continue;
   if(dx&&dz&&(solid(s,owner,n.x+dx,n.z)||solid(s,owner,n.x,n.z+dz)))continue;
   if(!clearSegment(s,owner,n.k===startKey?start:n,{x,z}))continue;
   cost.set(k,g);prev.set(k,n);open.push({x,z,k,g,f:g+cheapest*Math.hypot(tx-x,tz-z)});
  }
 }return null;
}
export function routeOrder(s,u,goal,isEnemy){
 u.goal={...goal};u.version=s.navVersion;u.breach=null;
 const direct=path(s,u.owner,u,goal);
 if(direct&&direct.length<=2.5*Math.max(1,distance(u,goal))){u.route=direct;return;}
 // A second weighted search identifies the first barrier on a viable route to the goal.
 const start={x:Math.round(u.x),z:Math.round(u.z)}, initial=key(start.x,start.z);
 const costs=new Map([[initial,0]]), open=[{...start,g:0,f:0,breach:null,approach:null}];
 while(open.length){
  let best=0;for(let i=1;i<open.length;i++)if(open[i].f<open[best].f)best=i;
  const n=open.splice(best,1)[0];if(n.g!==costs.get(key(n.x,n.z)))continue;
  if(n.x===goal.x&&n.z===goal.z){
   if(n.breach){const r=path(s,u.owner,u,n.approach);if(r){u.route=r;u.breach=n.breach;return;}}
   break;
  }
  for(const [dx,dz] of dirs.slice(0,4)){
   const x=n.x+dx,z=n.z+dz,blocked=solid(s,u.owner,x,z);
   const barrier=blocked&&s.buildings.find(b=>b.id===s.navgrid[key(x,z)]);
   if(blocked&&(!barrier||!isEnemy(barrier.owner)||!['gate','wall'].includes(catalog[barrier.name].kind)))continue;
   const g=n.g+(barrier?(catalog[barrier.name].kind==='gate'?12:35):1),k=key(x,z);
   if(g>=(costs.get(k)??Infinity))continue;costs.set(k,g);
   open.push({x,z,g,f:g+distance({x,z},goal),breach:n.breach||barrier?.id,approach:n.approach||(barrier?{x:n.x,z:n.z}:null)});
  }
 }
 u.route=direct||[];
}
export function resolveOverlap(s,u){
 const center={x:u.x,z:u.z},h=.5+radius;
 if(clearSegment(s,u.owner,u,u))return;
 for(let n=0;n<8;n++){
  let best=null;
  for(let z=Math.round(u.z)-1;z<=Math.round(u.z)+1;z++)for(let x=Math.round(u.x)-1;x<=Math.round(u.x)+1;x++){
   if(!solid(s,u.owner,x,z))continue;
   const dx=u.x-x,dz=u.z-z,ox=h-Math.abs(dx),oz=h-Math.abs(dz);
   if(ox<=0||oz<=0)continue;
   const offset=ox<oz?{x:(dx<0?-1:1)*(ox+.0001),z:0}:{x:0,z:(dz<0?-1:1)*(oz+.0001)};
   if(!best||Math.hypot(offset.x,offset.z)<Math.hypot(best.x,best.z))best=offset;
  }
  if(!best)return;u.x+=best.x;u.z+=best.z;
  if(clearSegment(s,u.owner,u,u)){u.version=-1;return;}
 }
 // Closing an allied gate can surround a unit. Pick the nearest walkable face.
 const candidates=[];
 for(let z=Math.round(center.z)-2;z<=Math.round(center.z)+2;z++)for(let x=Math.round(center.x)-2;x<=Math.round(center.x)+2;x++){const p={x,z};if(clearSegment(s,u.owner,p,p))candidates.push(p);}
 candidates.sort((a,b)=>distance(a,center)-distance(b,center));Object.assign(u,candidates[0]||center);u.version=-1;
}
export function separate(s,u,dt){
 let dx=0,dz=0;
 for(const v of s.units){if(v===u||Math.abs(u.x-v.x)>=radius*2||Math.abs(u.z-v.z)>=radius*2)continue;const d=distance(u,v);
  if(d<radius*2){const push=(radius*2-d)*Math.min(.5,dt*4);dx+=push*(d?(u.x-v.x)/d:(u.id<v.id?-1:1));dz+=d?push*(u.z-v.z)/d:0;}
 }
 if(dx||dz){const p={x:u.x+dx,z:u.z+dz};if(clearSegment(s,u.owner,u,p))Object.assign(u,p);}
}
export function advance(s,u,dt,speed){
 let budget=dt*speed*passiveMove(s,u)*weatherGroundSpeed(s,u)*rubbleSpeed(s,u);
 while(budget>0&&u.route.length){
  const p=u.route[0],d=distance(u,p),f=d?Math.min(1,budget/d):1;
  const next={x:u.x+(p.x-u.x)*f,z:u.z+(p.z-u.z)*f};
  if(!clearSegment(s,u.owner,u,next,undefined,unitRadius(u.name))){u.route=[];u.version=-1;return;}
  Object.assign(u,next);budget-=d;if(f===1)u.route.shift();else break;
 }
}

