import {steerCrowd} from './CrowdControl.ts';
import {navigation} from '../data/navigation.ts';
import {roadBonus} from './RoadSystem.ts';
import {path,advance,clearSegment,distance} from './Pathfinding.ts';
import {catalog} from '../data/buildings.ts';

import {formations} from '../data/formations.ts';
export {formations};
const available=u=>!catalog[u.name].summoned&&!u.scholar&&!u.garrison&&!u.site&&!u.young;
const mounted=u=>/Knight|Rider|Mounted|Mars|Horse Archer|Lancer|Noyan|Guan Yu/.test(u.name);
export function formSquad(s,leader,name,selection){
 if(selection&&!selection.includes(leader?.id))return 'Select the formation leader';
 const mode=formations[name];
 if(!leader||leader.owner!==s.faction||!available(leader))return 'Select an available friendly unit';
 const trainedLoose=name==='Loose'&&['Slinger','Archer','Crossbowman'].includes(leader.name);
 if(!mode || !trainedLoose&&mode.tech&&!s.tech.includes(mode.tech)&&!(name==='Square'&&s.tech.includes('Phalanx Drill')))return 'Requires '+mode?.tech;
 const current=s.squads.find(q=>q.members.includes(leader.id));
 const members=selection?s.units.filter(u=>selection.includes(u.id)&&u.owner===s.faction&&available(u)):current?s.units.filter(u=>current.members.includes(u.id)&&available(u)):
  [leader,...s.units.filter(u=>u!==leader&&u.owner===leader.owner&&available(u)&&distance(u,leader)<=4&&!s.squads.some(q=>q.members.includes(u.id)))];
 if(selection){for(const q of s.squads)q.members=q.members.filter(id=>!members.some(u=>u.id===id));s.squads=s.squads.filter(q=>q.members.length);}else if(current)s.squads.splice(s.squads.indexOf(current),1);
 for(const u of members){delete u.tactic;u.route=[];u.goal=null;u.breach=null;u.charge=0;u.still=0;u.formation=name;}
 s.squads.push({members:members.map(u=>u.id),formation:name,x:leader.x,z:leader.z,owner:leader.owner,route:[],goal:null,version:s.navVersion,dx:0,dz:1});
 return name+' · '+members.length+' units';
}
export function march(s,q,x,z){
 const route=path(s,q.owner,q,{x,z});
 if(!route)return 'No walkable squad route';
 Object.assign(q,{route,goal:{x,z},flowFacing:null,version:s.navVersion});
 return q.formation+' marching';
}
function offset(name,index,count){
 if(!index)return [0,0];
 if(name==='Wedge'){const rank=Math.ceil(index/2);return [rank*(index%2?-.7:.7),-rank*.75];}
 if(name==='Column'){const width=count>=navigation.flowThreshold?Math.ceil(Math.sqrt(count)/2):2;return [(index%width-(width-1)/2)*.68,-Math.floor(index/width)*.8];}
 const width=Math.ceil(Math.sqrt(count)),spacing=name==='Loose'?1.6:name==='Shielded'?.75:1;
 return [((index%width)-Math.floor(width/2))*spacing,-(1+Math.floor(index/width))*spacing];
}
export function projectSquads(s,dt){
 for(const q of s.squads){
  const units=q.members.map(id=>s.units.find(u=>u.id===id)).filter(u=>u&&available(u));
  q.members=units.map(u=>u.id);
  if(!units.length)continue;
  if(q.goal&&units.length>=navigation.flowThreshold){steerCrowd(s,q,units,dt,offset);continue;}
  if(q.goal&&q.version!==s.navVersion){q.route=path(s,q.owner,q,q.goal)||[];q.version=s.navVersion;}
  const old={x:q.x,z:q.z};
  q.trail??=[old];
  if(units.every(u=>distance(u,q)<Math.max(5,Math.sqrt(units.length)*2)))advance(s,q,dt,Math.min(...units.map(u=>catalog[u.name].speed*(u.rageUntil>s.time?1.25:1)*(u.hordeUntil>s.time&&mounted(u)?1.25:1)+roadBonus(s,u)+(u.oathUntil>s.time?2:0)+(q.owner===s.faction&&s.battleStance==='Wind'?3:0)))*formations[q.formation].speed);
  if(distance(q.trail.at(-1),q)>=.25){q.trail.push({x:q.x,z:q.z});if(q.trail.length>160)q.trail.shift();}
  const moved=distance(old,q);
  if(moved>.00001){q.dx=(q.x-old.x)/moved;q.dz=(q.z-old.z)/moved;}
  units.forEach((u,i)=>{
   const [side,forward]=offset(q.formation,i,units.length);
   let projected=false;
   for(const scale of [1,.75,.5,.25,0]){
    const slot={x:q.x+scale*(side*q.dz+forward*q.dx),z:q.z+scale*(-side*q.dx+forward*q.dz)};
    if(clearSegment(s,q.owner,q,slot)&&clearSegment(s,q.owner,u,slot)){
     u.route=distance(u,slot)>.04?[slot]:[];projected=true;break;
    }
   }
   if(!projected){
    // Follow the latest visible point on the anchor path around a blind corner.
    const point=q.trail.findLast(p=>distance(u,p)>.08&&clearSegment(s,q.owner,u,p));
    u.route=point?[point]:[];
   }
   u.facingX=q.dx;u.facingZ=q.dz;
  });
 }
 s.squads=s.squads.filter(q=>q.members.length);
}
export function trackCharge(u,old,dt,speed){
 if(!u.formation)return;
 const travel=distance(u,old);
 u.still=travel<.01?(u.still||0)+dt:0;
 if(u.formation!=='Wedge'||!mounted(u))return;
 const dx=travel?(u.x-old.x)/travel:0,dz=travel?(u.z-old.z)/travel:0;
 if(u.charge && dx*(u.chargeX||0)+dz*(u.chargeZ||0)<.8)u.charge=0;
 u.chargeX=dx;u.chargeZ=dz;
 const forward=(u.x-old.x)*u.facingX+(u.z-old.z)*u.facingZ;
 u.charge=travel>.8*dt*speed && forward>travel*.8 ? Math.min(4,(u.charge||0)+travel*(u.owner==='Steppe Nomads'?1.3:1)):0;
}
export function formationImpact(s,target,source,damage,reflect=(u,amount)=>{u.hp-=amount;}){
 const d=distance(target,source)||1;
 const frontal=((source.x-target.x)*(target.facingX||0)+(source.z-target.z)*(target.facingZ||0))/d>=.5;
 if(source.formation==='Wedge' && source.charge>=4){
  source.charge=0;source.chargeImpact=s.time;
  if(target.formation==='Square'||(target.formation==='Shielded'||target.aegisUntil>s.time)&&frontal&&target.still>=1.5){
   reflect(source,.6*damage*(target.formation==='Square'&&s.lead==='Sun Tzu'&&target.owner===s.faction?1.25:1));
  }else{
   if(target.name==='Gatotkaca')damage*=.75;
   if(s.units.some(u=>u.name==='Guan Yu'&&u.owner===source.owner&&distance(u,source)<=6))damage*=1.3;
   damage*= (source.standardUntil>s.time?1.2:1)*(s.battleStance==='Fire'&&source.owner===s.faction?1.4:1)*(s.lead==='Sun Tzu'&&source.owner===s.faction?1.25:1);
   damage*=source.imperialUntil>s.time?2.92:2.2;
   if(catalog[target.name].kind==='unit'){
    const push={x:target.x+1.5*(target.x-source.x)/d,z:target.z+1.5*(target.z-source.z)/d};
    if(target.bossId!=='korvin'&&!(target.radianceUntil>s.time)&&clearSegment(s,target.owner,target,push))Object.assign(target,push);
    target.disruptedUntil=s.time+4;
   }
  }
 }
 if(source.formation)damage*=1+.15*(source.hero?.learned?.['Drilled Ranks']||0);
 const ranged=catalog[source.name].range>2,splash=/Catapult|Artillery|Warlock/.test(source.name);
 if((target.formation==='Shielded'||target.aegisUntil>s.time)&&frontal&&ranged&&!splash)damage*=.4*(s.battleStance==='Mountain'&&target.owner===s.faction?.5:1)*(s.lead==='Sun Tzu'&&target.owner===s.faction?.75:1);
 if(target.formation==='Loose'&&(splash||ranged))damage*=.6*(target.standardUntil>s.time?.9:1)*(s.lead==='Sun Tzu'&&target.owner===s.faction?.75:1);
 if(target.formation==='Loose'&&!ranged)damage/=.85;
 return damage;
}
