import {catalog} from '../data/buildings.ts';
export const CELL_BLOCKED=true;
export const CELL_RUBBLE='rubble';
export const radius=.23;
export const dirs=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
export const key=(x,z)=>x+','+z;
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function terrainCell(s,x,z){return s.rubble?.[key(x,z)]?CELL_RUBBLE:s.terrain[z*s.size+x];}
export function traversalCost(s,x,z){
 const tile=terrainCell(s,x,z);
 return tile===CELL_RUBBLE?1.45:tile==='hill'&&!s.roads?.[key(x,z)]?1.15:[1,.72,.55][s.roads?.[key(x,z)]?.tier||0];
}
export function cells(b){const footprint=catalog[b.name].footprint;if(footprint){const [w,h]=b.rotation%2?[...footprint].reverse():footprint;return Array.from({length:w*h},(_,i)=>[b.x+i%w,b.z+Math.floor(i/w)]);}return catalog[b.name].kind==='gate'?[[b.x,b.z],b.rotation%2?[b.x,b.z+1]:[b.x+1,b.z]]:[[b.x,b.z]];}
export function refreshGrid(s){
 s.navgrid={};
 Object.defineProperty(s,'navBuildings',{value:new Map(s.buildings.map(b=>[b.id,b])),configurable:true});
 for(const b of s.buildings) for(const [x,z] of cells(b)) s.navgrid[key(x,z)]=b.id;
 s.navVersion++;
}
export function solid(s,owner,x,z,ignore=undefined){
 if(x<0||z<0||x>=s.size||z>=s.size)return CELL_BLOCKED;
 const terrain=s.terrain[z*s.size+x];
 if((terrain==='water'||terrain==='cliff')&&!s.rubble?.[key(x,z)])return CELL_BLOCKED;
 const id=s.navgrid[key(x,z)];
 if(id==null||ignore?.includes(id))return false;
 const b=s.navBuildings?.get(id)??s.buildings.find(v=>v.id===id);
 if(catalog[b?.name]?.kind==='decoration'||b?.name==='Spike Moat')return false;
 return !(b&&catalog[b.name].kind==='gate'&&b.ready<=0&&(b.owner===owner||s.treaties[b.owner]==='Alliance'&&owner===s.faction||s.treaties[owner]==='Alliance'&&b.owner===s.faction));
}
// Sweep a disk conservatively against expanded tile bounds. Tangent motion is allowed.
export function clearSegment(s,owner,a,b,ignore=undefined,clearance=radius){
 const dx=b.x-a.x,dz=b.z-a.z,h=.5+clearance-1e-7;
 const minX=Math.ceil(Math.min(a.x,b.x)-h),maxX=Math.floor(Math.max(a.x,b.x)+h);
 const minZ=Math.ceil(Math.min(a.z,b.z)-h),maxZ=Math.floor(Math.max(a.z,b.z)+h);
 for(let z=minZ;z<=maxZ;z++)
 for(let x=minX;x<=maxX;x++){
  if(!solid(s,owner,x,z,ignore))continue;
  let enter=0,leave=1;
  for(const [start,d,mid] of [[a.x,dx,x],[a.z,dz,z]]){
   if(Math.abs(d)<1e-8){if(Math.abs(start-mid)>h){leave=-1;break;}}
   else{const p=(mid-h-start)/d,q=(mid+h-start)/d;enter=Math.max(enter,Math.min(p,q));leave=Math.min(leave,Math.max(p,q));}
  }
  if(enter<=leave)return false;
 }
 return true;
}
