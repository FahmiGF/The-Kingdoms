import {foodBuildings} from '../data/husbandry.ts';
import {distance} from './NavGrid.ts';
import {mood} from './HappinessSystem.ts';

export function seedFood(s){
 if(s.foodSites)return;
 s.foodSites=[];
 const home=s.buildings.find(b=>b.id===s.primaryHall)||s.buildings[0];
 if(!home)return;
 const occupied=new Set([...s.veins,...s.buildings].map(p=>p.x+','+p.z));
 const kinds=['Berry Bushes','Mushroom Patch','Deer','Boar'];
 const count=Math.min(32,Math.max(8,Math.floor(s.size/3)));
 for(let i=0;i<count;i++){
  for(let attempt=0;attempt<160;attempt++){
   const a=(i*2.4+attempt*.71),r=i<4?3+i+attempt*.08:6+(i*7+attempt)%Math.max(4,s.size/2);
   const x=Math.round(home.x+r*Math.cos(a)),z=Math.round(home.z+r*Math.sin(a));
   if(x<1||z<1||x>=s.size-1||z>=s.size-1||s.terrain[z*s.size+x]==='water'||occupied.has(x+','+z))continue;
   const name=kinds[i%4];s.foodSites.push({id:i,name,x,z,remaining:300,rest:0});occupied.add(x+','+z);break;
  }
 }
}
export function tickFood(s,dt,spawn){
 seedFood(s);
 for(const p of s.foodSites){
  if(p.remaining>=300)continue;
  p.rest+=dt;
  if(p.rest>=120){p.remaining=300;p.rest=0;}
 }
 for(const b of s.buildings){
  if(!b.workerQueue?.length||s.time<b.workerQueue[0])continue;
  const spot=[[1,0],[-1,0],[0,1],[0,-1]].map(([x,z])=>({x:b.x+x,z:b.z+z})).find(p=>s.terrain[p.z*s.size+p.x]!=='water'&&!s.navgrid[p.x+','+p.z]&&!s.units.some(u=>distance(u,p)<.6));
  if(spot){spawn(s,'Basic Worker',spot.x,spot.z,b.owner);b.workerQueue.shift();}
 }
}
export function foodCandidates(s,u,kind){
 const assigned=p=>s.units.filter(w=>w!==u&&w.tactic?.foodJob?.id===p.id&&w.tactic.foodJob.kind===kind).length;
 if(kind==='Forage')return s.foodSites.filter(p=>['Berry Bushes','Mushroom Patch'].includes(p.name)&&p.remaining>0&&assigned(p)<4);
 return s.buildings.filter(b=>b.owner===u.owner&&b.hp>0&&!b.ready&&foodBuildings[b.name]&&assigned(b)<foodBuildings[b.name].slots);
}
export function foodWork(s,u,dt,approach){
 const t=u.tactic,kind=t.resource;
 if(u.route.length)return;
 if(t.carry>0&&(t.returning||t.carry>=carryCapacity(s,u)-.0001)){
  const depot=s.buildings.filter(b=>b.owner===u.owner&&!b.ready&&['Town Hall','Frontier Outpost','Windmill & Granary'].includes(b.name)).sort((a,b)=>distance(u,a)-distance(u,b)).find(b=>distance(u,b)<=2||approach(s,u,b));
  if(depot&&distance(u,depot)<=2){s.stock.F+=t.carry;t.carry=0;t.returning=false;t.foodJob=null;}
  return;
 }
 const pool=kind==='Forage'?s.foodSites:s.buildings;
 let job=t.foodJob&&pool.find(p=>p.id===t.foodJob.id);
 if(!job||job.ready||job.hp<=0||job.remaining<=0){
  if(t.carry){t.returning=true;return;}
  t.foodJob=null;
  job=foodCandidates(s,u,kind).sort((a,b)=>distance(u,a)-distance(u,b)).find(p=>distance(u,p)<=2||approach(s,u,p));
  if(!job){u.order=kind==='Forage'?'Waiting for berries':'Waiting for a farm or hunting camp';return;}
  t.foodJob={kind,id:job.id};
 }
 if(distance(u,job)>2){approach(s,u,job);return;}
 if(kind==='Tend'){u.order=job.name==='Hunting Camp'?'Hunting':'Tending '+job.name;return;}
 u.order='Foraging';
 const amount=Math.min(job.remaining,2.2*dt*mood(s.happiness).output,carryCapacity(s,u)-(t.carry||0));
 if(!s.seen.includes(job.name))s.seen.push(job.name);
 job.remaining-=amount;job.rest=0;t.carry=(t.carry||0)+amount;
 if(job.remaining<=0)t.returning=true;
}
export function tendingHunter(s,u){return u.tactic?.foodJob?.kind==='Tend'&&s.buildings.some(b=>b.id===u.tactic.foodJob.id&&b.name==='Hunting Camp'&&distance(b,u)<=2);}
export function carryCapacity(s,u){return u.name==='Basic Worker'?(s.tech.some(n=>['Wheelbarrow','Feudal Guilds'].includes(n))?25:15):5;}
export function farmYield(s,b){
 const d=foodBuildings[b.name];
 const hands=s.units.filter(u=>u.hp>0&&u.owner===b.owner&&u.tactic?.foodJob?.kind==='Tend'&&u.tactic.foodJob.id===b.id&&distance(u,b)<=2).length;
 if(!hands)return {};
 const nearby=name=>s.buildings.some(p=>p.owner===b.owner&&!p.ready&&p.name===name&&distance(p,b)<=7);
 if(b.name==='Hunting Camp'&&!s.foodSites.some(p=>['Deer','Boar'].includes(p.name)&&distance(p,b)<=12))return {};
 const feed=b.name==='Pig Farm'&&(nearby('Farm')||nearby('Windmill & Granary'))?1.15:1;
 return {F:d.foodRate*feed*Math.min(d.slots,hands),G:b.name==='Hunting Camp'?.3*hands:b.name==='Sheep Farm'&&nearby('Trading Outpost')?.5:0};
}
