import {foodWork,carryCapacity} from './EconomySystem.ts';
import {mood} from './HappinessSystem.ts';
import {catalog} from '../data/buildings.ts';
import {path,clearSegment,distance} from '../kingdoms/navigation.js';
import {weatherHidden,weatherRange} from './WeatherSystem.ts';
import {canClearRubble,clearRubble,rubbleAt} from './RubbleSystem.ts';
export const workers=u=>['Basic Worker','Gatherer','Prospector'].includes(u.name);
export const resources={T:'Wood',S:'Stone',I:'Iron',Cu:'Copper',Bz:'Bronze',G:'Gold',Al:'Aluminium',F:'Food',C:'Coal',Mg:'Magnetite'};
function approach(s,u,p){
 const adjacent=[[0,0],[0,1],[1,0],[0,-1],[-1,0]].map(([x,z])=>({x:Math.round(p.x)+x,z:Math.round(p.z)+z})).sort((a,b)=>distance(u,a)-distance(u,b));
 for(const goal of adjacent){if(!clearSegment(s,u.owner,goal,goal))continue;const route=path(s,u.owner,u,goal);if(route){Object.assign(u,{route,goal,version:s.navVersion,breach:null});return true;}}
 return false;
}
function nodes(s){
 if(s.gatherCache?.version===s.navVersion)return s.gatherCache.nodes;
 const nodes=s.veins.map(v=>({...v,k:v.metal}));
 s.terrain.forEach((t,i)=>{const k=({forest:'T',stone:'S'})[t];if(k)nodes.push({x:i%s.size,z:Math.floor(i/s.size),k});});
 for(const b of s.buildings)if(b.name==='Farm'&&!b.ready)nodes.push({x:b.x,z:b.z,k:'F',owner:b.owner});
 Object.defineProperty(s,'gatherCache',{value:{version:s.navVersion,nodes},configurable:true});return nodes;
}
export function directive(s,u,kind,goal,resource){
 if(u.owner!==s.faction||u.site||u.scholar||u.garrison||u.young)return false;
 if(kind==='Gather'&&!workers(u))return false;
 for(const q of s.squads)if(q.members.includes(u.id)){q.members=q.members.filter(id=>id!==u.id);delete u.formation;}s.squads=s.squads.filter(q=>q.members.length);
 Object.assign(u,{route:[],goal:null,breach:null,order:kind,tactic:{kind,goal,resource,home:{x:u.x,z:u.z}}});
 if(goal&&['Move','Patrol','Attack Nearby'].includes(kind))approach(s,u,goal);
 return true;
}
export function startRubbleClear(s,u,point){
 if(!canClearRubble(u)||u.owner!==s.faction)return 'Select an available worker or Sapper';
 if(!rubbleAt(s,point.x,point.z))return 'Choose a rubble tile';
 if(!approach(s,u,point))return 'The worker cannot reach the rubble';
 for(const q of s.squads)q.members=q.members.filter(id=>id!==u.id);
 s.squads=s.squads.filter(q=>q.members.length);
 delete u.formation;
 u.tactic={kind:'Clear Rubble',tile:{x:Math.round(point.x),z:Math.round(point.z)},work:0};
 u.order='Moving to rubble';
 return u.order;
}
export function tacticalTick(s,u,dt,hostile){
 const t=u.tactic;if(!t)return;
 if(t.kind==='Clear Rubble'){
  if(!rubbleAt(s,t.tile.x,t.tile.z)||!canClearRubble(u)){
   delete u.tactic;u.route=[];u.goal=null;u.order='Idle';return;
  }
  if(distance(u,t.tile)>1.15){if(!u.route.length)approach(s,u,t.tile);return;}
  u.route=[];u.goal=null;u.order='Clearing rubble';
  t.work+=dt;
  if(t.work>=5-1e-8){clearRubble(s,t.tile.x,t.tile.z);delete u.tactic;u.order='Idle';s.news='Rubble cleared';}
  return;
 }
 if(t.kind==='Formation Move'){if(!s.squads.some(q=>q.members.includes(u.id)&&q.route.length)&&!u.route.length)delete u.tactic;return;}
 if(['Hold','Stop'].includes(t.kind)){u.route=[];u.goal=null;u.order=t.kind;return;}
 if(t.kind==='Gather'){
  if(['Tend','Forage'].includes(t.resource)){foodWork(s,u,dt,approach);return;}
  if(u.route.length)return;
  if(!t.node){const choices=nodes(s).filter(p=>!s.camps?.some(c=>!c.cleared&&c.x===p.x&&c.z===p.z)&&(!p.owner||p.owner===u.owner)&&(t.resource==='Auto'||p.k===t.resource)&&(p.k!=='Al'||s.era>=5)).sort((a,b)=>distance(u,a)-distance(u,b));
   t.node=choices.find(p=>(!p.metal||s.veins.some(v=>v.x===p.x&&v.z===p.z&&(v.remaining??1500)>0))&&approach(s,u,p));if(!t.node){delete u.tactic;u.order='No reachable deposit';}return;}
  if(!t.returning){
   if(distance(u,t.node)>2){t.node=null;return;}
   t.work=(t.work||0)+dt;if(t.work<2)return;
   const depots=s.buildings.filter(b=>b.owner===u.owner&&!b.ready&&(b.name==='Town Hall'||b.name==='Frontier Outpost'||b.name==='Sawmill'&&t.node.k==='T')).sort((a,b)=>distance(u,a)-distance(u,b));
   t.depot=depots.find(b=>approach(s,u,b))?.id;t.returning=!!t.depot;
  }else{
   const depot=s.buildings.find(b=>b.id===t.depot);
   if(depot&&distance(u,depot)<=2){const vein=s.veins.find(v=>v.x===t.node.x&&v.z===t.node.z&&v.metal===t.node.k);const amount=vein?Math.min(carryCapacity(s,u),vein.remaining??1500):carryCapacity(s,u);if(vein)vein.remaining=(vein.remaining??1500)-amount;s.stock[t.node.k]+=amount*mood(s.happiness).output*(depot.name==='Frontier Outpost'?1.2:1);t.work=0;t.returning=false;t.node=null;}else{t.returning=false;}
  }
  return;
 }
 if(t.kind==='Move'){if(!u.route.length)delete u.tactic;return;}
 if((t.scanAt||0)>s.time)return;t.scanAt=s.time+1;
 const target=[...s.units,...s.buildings].filter(v=>v.hp>0&&hostile(s,u.owner,v.owner)&&distance(u,v)<=12&&!weatherHidden(s,v,u.owner)).sort((a,b)=>distance(u,a)-distance(u,b))[0];
 if(target){if(distance(u,target)>weatherRange(s,u,catalog[u.name].range))approach(s,u,target);return;}
 if(!u.route.length&&t.goal){
  if(t.kind==='Patrol'){t.back=!t.back;approach(s,u,t.back?t.home:t.goal);}
  else if(distance(u,t.goal)>1)approach(s,u,t.goal);
 }
}
