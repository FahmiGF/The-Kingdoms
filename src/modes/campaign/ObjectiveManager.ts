import {path,distance,clearSegment,routeOrder} from '../../kingdoms/navigation.js';
export function escortMission(s,spawn,hostile){
 if(!s.mission||s.mode!=='Campaign'||s.era!==3)return;
 const home=s.buildings.find(b=>b.id===s.primaryHall);if(!home)return;
 if(!s.escortMission){
  const goal=s.buildings.find(b=>b.owner!==s.faction&&b.name==='Market');
  if(!goal)return;
  const start={x:home.x,z:home.z+1},end={x:goal.x,z:goal.z-1},route=path(s,s.faction,start,end);if(!route?.length)return;
  const wagon=spawn(s,'Trade Caravan',start.x,start.z,s.faction);
  Object.assign(wagon,{route,goal:end,version:s.navVersion,tactic:{kind:'Move'},missionWagon:true});
  s.escortMission={id:wagon.id,end,total:route.length,progress:0};
 }
 const m=s.escortMission;if(m.done)return;
 const wagon=s.units.find(v=>v.id===m.id);if(!wagon){s.defeated=true;s.lossReason='The supply caravan was destroyed';return;}
 if(!wagon.route.length&&distance(wagon,m.end)>1.5)wagon.route=path(s,s.faction,wagon,m.end)||[];
 m.progress=Math.max(m.progress,1-wagon.route.length/m.total);
 if(!m.ambush&&m.progress>=.4){
  const foe=s.buildings.find(b=>hostile(s,s.faction,b.owner));
  if(foe){const p={x:Math.round(wagon.x)+2,z:Math.round(wagon.z)};if(clearSegment(s,foe.owner,p,p)){const u=spawn(s,'Militia',p.x,p.z,foe.owner);routeOrder(s,u,wagon,f=>hostile(s,foe.owner,f));}}
  m.ambush=true;
 }
 if(distance(wagon,m.end)<1.5){m.done=true;s.news='Supply caravan delivered';}
}
