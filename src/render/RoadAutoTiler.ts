import {roadAt} from '../sim/RoadSystem.ts';
export function roadMask(s,x,z){return [[0,-1,1],[1,0,2],[0,1,4],[-1,0,8]].reduce((m,[dx,dz,bit])=>m|(roadAt(s,x+dx,z+dz)?bit:0),0);}
export function renderRoads(v,s){
 for(const [key,r] of Object.entries<{tier:number}>(s.roads||{})){
  if(!r.tier)continue;
  const [x,z]=key.split(',').map(Number),mask=roadMask(s,x,z),color=r.tier===2?0x96968a:0x976843;
  if([3,6,9,12].includes(mask)){
   const ends=[[0,-1,1],[1,0,2],[0,1,4],[-1,0,8]].filter(d=>mask&d[2]);
   const [[ax,az],[bx,bz]]=ends;
   for(let i=0;i<7;i++){
    const point=t=>[x+.5*((1-t)**2*ax+t*t*bx),z+.5*((1-t)**2*az+t*t*bz)];
    const [x1,z1]=point(i/7),[x2,z2]=point((i+1)/7);
    const piece=v.mesh(v.roads,v.box,color,(x1+x2)/2,-.005,(z1+z2)/2,.46,.054,Math.hypot(x2-x1,z2-z1)+.045);
    piece.rotation.y=Math.atan2(x2-x1,z2-z1);
   }
   continue;
  }
  v.mesh(v.roads,v.round,color,x,-.004,z,.24,.055,.24);
  for(const [dx,dz,bit] of [[0,-1,1],[1,0,2],[0,1,4],[-1,0,8]])if(mask&bit)
   v.mesh(v.roads,v.box,color,x+dx*.27,-.005,z+dz*.27,dx?.54:.46,.054,dz?.54:.46);
 }
 // Connections with the same geometry and surface share one GPU draw call.
 const batches=new Map();
 for(const part of [...v.roads.children]){
  const key=part.geometry.uuid+part.material.uuid;
  if(!batches.has(key))batches.set(key,[]);
  part.updateMatrix();batches.get(key).push(part);v.roads.remove(part);
 }
 for(const parts of batches.values()){
  const mesh=new THREE.InstancedMesh(parts[0].geometry,parts[0].material,parts.length);
  parts.forEach((part,i)=>mesh.setMatrixAt(i,part.matrix));
  mesh.castShadow=mesh.receiveShadow=true;v.roads.add(mesh);
 }
}
