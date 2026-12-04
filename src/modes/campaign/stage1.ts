import {clearSegment,routeOrder,distance} from '../../kingdoms/navigation.js';
import {awardGear} from '../../sim/EquipmentSystem.ts';
export function startFoothills(s,spawn){
 const hall=s.buildings.find(b=>b.id===s.primaryHall);
 for(const dx of [-2,-1,0,1])spawn(s,'Gatherer',hall.x+dx,hall.z-2,s.faction);
 for(const u of s.units.filter(u=>u.owner===s.faction)){if(u.name!=='Gatherer')Object.assign(u,{name:'Militia',hp:69});}
 spawn(s,'Militia',hall.x-1,hall.z+1,s.faction);
 s.terrain[(hall.z-3)*s.size+hall.x]='forest';s.terrain[(hall.z-3)*s.size+hall.x+1]='stone';
 s.mission={phase:'Prepare',wave:0,ids:[],next:0};
}
export function foothills(s,spawn,hostile){
 const m=s.mission;if(!m||m.phase==='Won'||s.era!==1)return;
 const hall=s.buildings.find(b=>b.id===s.primaryHall);if(!hall)return;
 const rival=s.buildings.find(b=>b.name==='Town Hall'&&b.owner!==s.faction);
 if(m.phase==='Prepare'){
  if(!s.buildings.some(b=>b.owner===s.faction&&b.name==='Wooden Wall'&&!b.ready))return;
  m.phase='Raiders';m.next=s.time+6;
 }
 const live=s.units.filter(u=>m.ids.includes(u.id)&&u.hp>0);m.ids=live.map(u=>u.id);
 const goal={x:hall.x,z:hall.z+1};
 for(const u of live){
  if(s.time<(u.watchAt||0))continue;
  if(!u.route.length||distance(u,u.watchPos||u)<.2&&u.cool<=0)routeOrder(s,u,goal,f=>hostile(s,u.owner,f));
  u.watchAt=s.time+4;u.watchPos={x:u.x,z:u.z};
 }
 if(m.phase==='General'&&(!rival||!live.length)){awardGear(s,2);m.phase='Won';s.stageVictory=true;return;}
 if(live.length||s.time<m.next)return;
 if(!rival){awardGear(s,2);m.phase='Won';s.stageVictory=true;return;}
 const boss=m.wave>=2;
 const spots=[];for(let z=1;z<s.size-1;z++)for(let x=1;x<s.size-1;x++){const p={x,z};if(distance(p,rival)<6&&clearSegment(s,rival.owner,p,p)&&!s.units.some(u=>distance(u,p)<.8))spots.push(p);}
 spots.sort((a,b)=>distance(a,hall)-distance(b,hall));if(!spots.length)return;
 s.treaties[rival.owner]='War';
 for(const p of spots.slice(0,boss?1:2+m.wave)){
  const u=spawn(s,boss?'Heavy Knight':'Militia',p.x,p.z,rival.owner);if(boss){u.boss=true;s.bossUntil=s.time+25;m.boss=u.id;}
  m.ids.push(u.id);routeOrder(s,u,goal,f=>hostile(s,u.owner,f));
 }
 if(boss)m.phase='General';else m.wave++;m.next=s.time+8;
}
export function missionText(s){
 const m=s.mission;if(!m||s.era!==1)return '';
 if(m.phase==='Prepare')return 'Fortify the crossing · Complete a Wooden Wall';
 if(m.phase==='Raiders')return 'Raider waves · '+m.wave+' / 2 · '+m.ids.length+' enemies';
 const general=s.units.find(u=>u.id===m.boss);
 return general?'Defeat the Raider General · '+Math.ceil(general.hp)+' HP':'Foothills secured';
}
