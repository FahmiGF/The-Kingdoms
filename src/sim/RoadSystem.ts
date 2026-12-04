import {catalog} from '../data/buildings.ts';
export const roadAt=(s,x,z)=>s.roads?.[Math.round(x)+','+Math.round(z)]?.tier||0;
export const roadBonus=(s,u)=>{const n=roadAt(s,u.x,u.z);return n+(n&&s.lead==='Genghis Khan'&&u.owner===s.faction?.5:0)+(n&&s.units.some(h=>h.name==='Quetzalcoatl'&&h.owner===u.owner)?.5:0)+(n===2&&u.owner===s.faction?(s.boons?.road||0):0);};
export function lPath(a,b){
 const points=[{...a}],p={...a};
 while(p.x!==b.x){p.x+=Math.sign(b.x-p.x);points.push({...p});}
 while(p.z!==b.z){p.z+=Math.sign(b.z-p.z);points.push({...p});}
 return points;
}
export function roadPlan(s,name,points,commit=false){
 const d=catalog[name],tier=name==='Stone Road'?2:1,cost:Record<string,number>={},tiles=[];
 if(d?.kind!=='road'||d.era>s.era||!s.free&&!s.tech.includes(d.tech)&&!s.tech.includes(tier===1?'Wooden Roads':'Paved Roads'))return {message:'Research the road technology first'};
 for(const {x,z} of points){
  const key=x+','+z,old=s.roads?.[key],id=s.navgrid[key];
  if(!Number.isInteger(x)||!Number.isInteger(z)||x<1||z<1||x>=s.size-1||z>=s.size-1||s.terrain[z*s.size+x]==='water'||id!=null&&!s.buildings.some(b=>b.id===id&&['gate','decoration'].includes(catalog[b.name].kind)&&b.owner===s.faction))return {message:'Road requires open land or a friendly gate'};
  if(old?.pending||old?.tier>=tier||tiles.includes(key))continue;
  tiles.push(key);if(tier===2&&tiles.length<=(s.freePaving||0))continue;for(const [k,n] of Object.entries<number>(old?.tier===1?{S:4}:d.cost))cost[k]=(cost[k]||0)+n;
 }
 if(s.lead==='Genghis Khan')for(const k in cost)cost[k]=Math.ceil(cost[k]*.6);
 if(cost.S&&s.faction==='Dwarves')cost.S=Math.ceil(cost.S*.85);
 const price=Object.entries(cost).map(([k,n])=>n+k).join(' · ');
 if(commit){
  if(!s.free&&Object.entries(cost).some(([k,n])=>s.stock[k]<n))return {message:'Insufficient resources · '+price};
  if(!s.free)for(const [k,n] of Object.entries(cost))s.stock[k]-=n;
  if(tier===2&&s.freePaving)s.freePaving=Math.max(0,s.freePaving-tiles.length);
  s.roads??={};for(const key of tiles)s.roads[key]={hp:(tier===2?200:100)*(s.faction==='Dwarves'&&tier===2?1.25:1),tier:s.roads[key]?.tier||0,pending:tier,end:s.time+d.seconds};
 }
 return {tiles,cost,message:tiles.length+' tiles · '+(price||'Existing road')};
}
export function finishRoads(s){
 for(const r of Object.values<{pending?:number;end?:number;tier:number}>(s.roads||{}))if(r.pending&&r.end<=s.time){r.tier=r.pending;delete r.pending;delete r.end;s.roadVersion=(s.roadVersion||0)+1;s.navVersion++;}
}
