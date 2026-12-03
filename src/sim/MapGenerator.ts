import {cells} from './NavGrid.ts';
import {minerals} from '../data/resources.ts';
export function generateVeins(s){
 const deposits=[],occupied=new Set(s.buildings.flatMap(b=>cells(b).map(([x,z])=>x+','+z)));
 const sites=[];
 for(let z=1;z<s.size-1;z++)for(let x=1;x<s.size-1;x++){
  const t=s.terrain[z*s.size+x],key=x+','+z;
  if(t!=='water'&&!occupied.has(key))sites.push({x,z,t,key,coastal:[1,-1,s.size,-s.size].some(offset=>s.terrain[z*s.size+x+offset]==='water')});
 }
 const halls=s.buildings.filter(b=>b.name==='Town Hall');
 // Give every home island access to each metal. Additional deposits favor the central contested region.
 const anchors=[...halls,{x:s.size/2,z:s.size/2}];
 for(const [index,anchor] of anchors.entries())for(const [k,metal] of Object.keys(minerals).entries()){
  let best=null,score=Infinity;const angle=(index+k)*2.4,offset=4+k,ax=anchor.x+offset*Math.cos(angle),az=anchor.z+offset*Math.sin(angle);
  for(const p of sites){
   if(occupied.has(p.key))continue;
   const d=Math.hypot(p.x-ax,p.z-az);
   const ridge=p.t==='stone'||p.t==='iron';
   const preferred=metal==='I'?p.t==='iron':metal==='Al'?ridge:metal==='Cu'?ridge||p.coastal:metal==='Bz'?p.coastal:false;
   const terrainBias=(preferred?-3:0)+(metal==='G'?.22*Math.hypot(p.x-s.size/2,p.z-s.size/2):0);
   const rank=d+terrainBias+Math.abs(Math.sin(p.x*17+p.z*3+s.seed));
   if(rank<score){best=p;score=rank;}
  }
  if(best){occupied.add(best.key);deposits.push({x:best.x,z:best.z,metal,remaining:1500,capacity:1500});}
 }
 return deposits;
}
export function smeltBronze(s,b){
 if(!b||b.owner!==s.faction||b.name!=='Iron Smeltery'||b.ready||!s.tech.includes('Bronze Metallurgy')&&!s.free)return 'Complete Bronze Metallurgy and an Iron Smeltery';
 if(s.stock.Cu<10||s.stock.T<5)return 'Requires 10 Copper and 5 Timber';
 s.stock.Cu-=10;s.stock.T-=5;s.stock.Bz+=10;return 'Smelted 10 Bronze';
}
