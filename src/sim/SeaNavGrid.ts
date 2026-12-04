export const AETHELGARD_BASIN = 'Aethelgard Basin';
export const basinSize = 40;
export const seaMaps={
 'Archipelago of Broken Crowns':{size:160,land:.20},
 'Shattered Atolls & Trade Straits':{size:180,land:.18},
 'The Abyssal Ring Sea':{size:170,land:.22}
};
export const CELL_SHALLOW_WATER='s',CELL_DEEP_OCEAN='d',CELL_LAND='l',CELL_REEF_BLOCKED='r';
export const neighbors=(p)=>[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dz])=>({x:p.x+dx,z:p.z+dz}));
export function generateSea(name){
 if(name===AETHELGARD_BASIN){
  const size=basinSize, terrain=[], water=[];
  for(let z=0;z<size;z++)for(let x=0;x<size;x++){
   const lake=((x-20)/6.5)**2+((z-23)/10.5)**2<1;
   const wet=lake||x===0||z===0||x===size-1||z===size-1;
   const roll=(x*31+z*47+x*z*7)%101;
   terrain.push(wet?'water':x===12&&z===10?'stone':roll<16?'forest':roll<23?'stone':roll<26?'iron':'grass');
   water.push(wet?'d':'l');
  }
  const layer=water.map((tile,i)=>tile==='d'&&neighbors({x:i%size,z:Math.floor(i/size)}).some(p=>p.x>=0&&p.x<size&&water[p.z*size+p.x]==='l')?'s':tile);
  const homes=[{x:6,z:7},{x:30,z:8},{x:33,z:27},{x:27,z:34},{x:8,z:30},{x:7,z:15}];
  const shelf=layer.flatMap((tile,i)=>tile==='s'&&i%size>10&&i%size<30&&i/size>10&&i/size<34?[{x:i%size,z:Math.floor(i/size)}]:[]);
  const ports=homes.map((p,i)=>shelf.slice().sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[i%2]);
  return {size,terrain,seaGrid:layer.join(''),homes,ports};
 }
 const {size,land}=seaMaps[name],mid=size/2,homes=[];
 for(let i=0;i<6;i++){const angle=i*Math.PI/3+Math.PI;homes.push({x:Math.round(mid+size*.35*Math.cos(angle)),z:Math.round(mid+size*.35*Math.sin(angle))});}
 const ring=name.startsWith('The Abyssal'),straits=name.startsWith('Shattered');
 const islands=homes.map(p=>({...p,radius:ring?10:13}));
 if(ring)islands.push({x:mid,z:mid,radius:26});
 else if(straits)for(let i=0;i<15;i++)islands.push({x:mid+Math.cos(i*.61)*size*.28,z:mid+Math.sin(i*.61)*size*.33,radius:4+i%3});
 else islands.push({x:mid-12,z:mid-4,radius:13},{x:mid+12,z:mid+5,radius:13});
 const tiles=Array.from({length:size*size},(_,i)=>{
  const x=i%size,z=Math.floor(i/size),noise=Math.sin(x*.21+z*.14)*.09+Math.cos(z*.29-x*.12)*.08;
  let value=Math.min(...islands.map(c=>Math.hypot((x-c.x)*(straits?.64:1),(z-c.z)*(straits?1.45:1))/c.radius));
  if(straits){
   const nx=(x-mid)/size,nz=(z-mid)/size;
   for(const side of [-1,1]){
    const radius=Math.hypot(nx,nz*.88);
    if(side*nx>.20)value=Math.min(value,Math.abs(radius-.415)*48+.18);
   }
   // Three winding shipping channels split the smaller reef islands.
   for(const lane of [-.16,0,.16])if(Math.abs(nx-lane-.025*Math.sin(nz*13))<.017)value+=1.8;
  }
  if(!ring&&!straits&&Math.abs(x-mid)<25&&Math.abs(z-mid)<18&&islands.slice(6).some(c=>Math.hypot(x-c.x,z-c.z)<4))value+=3;
  return {i,value:value+noise};
 }).sort((a,b)=>a.value-b.value);
 const layer=Array(size*size).fill('d'),terrain=Array(size*size).fill('water');
 for(const {i} of tiles.slice(0,Math.round(size*size*land))){layer[i]='l';const n=Math.abs(Math.sin(i*127.1));terrain[i]=n<.18?'forest':n>.985?'iron':n>.93?'stone':'grass';}
 for(const {i} of tiles){if(layer[i]!=='l')continue;const x=i%size,z=Math.floor(i/size);
  for(let dz=-3;dz<=3;dz++)for(let dx=-3;dx<=3;dx++){if(x+dx<0||x+dx>=size||z+dz<0||z+dz>=size||dx*dx+dz*dz>10)continue;const j=i+dz*size+dx;if(layer[j]==='d')layer[j]='s';}
 }
 if(!straits&&!ring)for(let i=0;i<layer.length;i++)if(layer[i]==='l'&&Math.hypot(i%size-mid,Math.floor(i/size)-mid)<18&&i%5===0)terrain[i]='iron';
 if(straits)for(let i=0;i<layer.length;i++)if(layer[i]==='s'&&i%109===0)layer[i]='r';
 // Place each settlement within walking distance of its coast.
 const ports=homes.map(home=>{
  const p=tiles.find(({i})=>layer[i]==='s'&&neighbors({x:i%size,z:Math.floor(i/size)}).some(q=>layer[q.z*size+q.x]==='l')&&Math.hypot(i%size-home.x,Math.floor(i/size)-home.z)<23);
  return {x:p.i%size,z:Math.floor(p.i/size)};
 });
 const starts=ports.map((p,i)=>{
  const dx=homes[i].x-p.x,dz=homes[i].z-p.z,d=Math.hypot(dx,dz)||1;
  return {x:Math.round(p.x+4*dx/d),z:Math.round(p.z+4*dz/d)};
 });
 return {size,terrain,seaGrid:layer.join(''),homes:starts,ports};
}
export function seaCell(s,x,z){x=Math.round(x);z=Math.round(z);return x<0||z<0||x>=s.size||z>=s.size?'l':s.seaGrid?.[z*s.size+x]||'l';}
export function navigable(s,ship,x,z){
 const t=seaCell(s,x,z);return (t==='s'||t==='d'&&!['Raft','Wooden Tiny Boat'].includes(ship.name))&&!s.navgrid[Math.round(x)+','+Math.round(z)];
}
export function seaPath(s,ship,goal){
 const n=s.size,from=Math.round(ship.z)*n+Math.round(ship.x),end=goal.z*n+goal.x;
 if(!Number.isInteger(goal.x)||!Number.isInteger(goal.z)||!navigable(s,ship,goal.x,goal.z))return null;
 const prev=new Int32Array(n*n).fill(-1),queue=new Int32Array(n*n);let head=0,tail=1;queue[0]=from;prev[from]=from;
 while(head<tail){const i=queue[head++];if(i===end){const route=[];for(let j=i;j!==from;j=prev[j])route.push({x:j%n,z:Math.floor(j/n)});route.reverse();return route;}
  for(const p of neighbors({x:i%n,z:Math.floor(i/n)})){const j=p.z*n+p.x;if(prev[j]===-1&&navigable(s,ship,p.x,p.z)){prev[j]=i;queue[tail++]=j;}}
 }return null;
}
export function sail(s,ship,distance){
 while(distance>0&&ship.route.length){const p=ship.route[0],dx=p.x-ship.x,dz=p.z-ship.z,d=Math.hypot(dx,dz);
  if(!navigable(s,ship,p.x,p.z)){ship.route=[];return;}
  const step=Math.min(d,distance,.22);if(d>0){const x=ship.x+dx*step/d,z=ship.z+dz*step/d;
   if([[-.22,-.22],[.22,-.22],[-.22,.22],[.22,.22]].some(([a,b])=>!navigable(s,ship,x+a,z+b))){ship.route=[];return;}
   ship.heading=Math.atan2(dx,dz);ship.x=x;ship.z=z;
  }distance-=step;if(d<=step)ship.route.shift();
 }
}
