import {catalog} from '../data/buildings.ts';
export function wallMask(s,x,z){
 let mask=0;
 for(const [dx,dz,bit] of [[0,-1,1],[1,0,2],[0,1,4],[-1,0,8]]){
  const id=s.navgrid[(x+dx)+','+(z+dz)];
  if(id==null)continue;
  const adjacent=s.navBuildings?.get(id)??s.buildings.find(b=>b.id===id);
  if(adjacent&&['wall','gate'].includes(catalog[adjacent.name].kind))mask|=bit;
 }
 return mask;
}
export function buildWall(part,v,g,o,mask,stone){
 if(catalog[o.name].kind==='gate'){
  for(const x of [-.36,1.36])part(v.box,stone,x,.62,0,.28,1.24,.64);
  part(v.box,stone,.5,1.13,0,1.66,.27,.66);
  const door=new THREE.Group();g.add(door);g.userData.door=door;
  for(let i=0;i<7;i++)v.mesh(door,v.box,0x56483a,-.12+i*.21,.45,0,.12,.91,.14);
  v.mesh(door,v.box,0x71604c,.5,.53,0,1.46,.11,.15);return;
 }
 const pillar=[3,6,9,12,7,11,13,14,15].includes(mask);
 part(v.box,stone,0,pillar?.57:.41,0,pillar?.61:.43,pillar?1.14:.82,pillar?.61:.43);
 for(const [bit,x,z] of [[1,0,-1],[2,1,0],[4,0,1],[8,-1,0]])if(mask&bit){
  part(v.box,stone,x*.26,.4,z*.26,x?.53:.39,.8,z?.53:.39);
  part(v.box,stone,x*.43,.85,z*.43,.18,.18,.18);
 }
}
