import {clearSegment} from './NavGrid.ts';
import {attackSound} from '../audio/CombatSound.ts';
export function launch(s,source,target,damage,kind,slot=0){
 if(!target||target.hp<=0)return;
 attackSound(s,source);
 const corners=[[-.3,.3],[.3,.3],[.3,-.3],[-.3,-.3]];
 const [dx,dz]=kind==='Fortress'?corners[slot]:[0,0];
 const x=source.x+dx,z=source.z+dz;
 const length=Math.hypot(x-target.x,z-target.z),duration=Math.max(.16,length/(kind==='Stone Catapult'?7:15));
 if(s.windCallUntil>s.time&&source.owner===s.faction&&/Tower|Fortress|Ballista/.test(kind)&&slot===0)launch(s,source,target,damage,kind,1);
 s.shots??=[];s.shots.push({id:s.next++,source:source.id,owner:source.owner,kind,target:target.id,damage,
  x,z,tx:target.x,tz:target.z,start:s.time,end:s.time+duration,height:Math.max(.8,Math.min(4.5,length*.24))});
}
export function arc(p,t){
 const u=Math.max(0,Math.min(1,(t-p.start)/(p.end-p.start))),dx=p.tx-p.x,dz=p.tz-p.z;
 return {x:p.x+dx*u,z:p.z+dz*u,y:1.25*(1-u)+.22*u+4*p.height*u*(1-u),dx,dz,dy:-1.03+4*p.height*(1-2*u)};
}
export function updateShots(s,hit){
 for(const p of s.shots||[]){
  if(p.impact||p.end>s.time)continue;p.impact=true;
  const all=[...s.units,...s.buildings,...s.air,...(s.fleet||[])],target=all.find(v=>v.id===p.target),source=all.find(v=>v.id===p.source)||{id:p.source,name:p.kind,owner:p.owner,x:p.x,z:p.z};
  if(/Archer|Crossbow|Arrow Tower|Fortress|Town Hall/.test(p.kind)&&p.owner!==s.faction&&s.spellZones?.some(q=>q.name==='Whirlwind'&&Math.hypot(q.x-p.tx,q.z-p.tz)<=3.8)&&((Math.imul(p.id,2654435761)>>>0)%2===0))continue;
  if(p.kind==='Armored Tank'){for(const v of all)if(v.owner!==p.owner&&s.treaties[p.owner===s.faction?v.owner:p.owner]==='War'&&Math.hypot(v.x-p.tx,v.z-p.tz)<=2)hit(s,v,p.damage*(/Concrete/.test(v.name)?2:1),source);continue;}
  if(p.kind==='Stone Catapult'){
   for(const v of all.filter(v=>v.owner!==p.owner&&Math.hypot(v.x-p.tx,v.z-p.tz)<=2.6))hit(s,v,p.damage*(v.ready!==undefined?2.5:1),source,true);
   continue;
  }
  if(p.kind==='Stone Ballista'){
   const len=Math.hypot(p.tx-p.x,p.tz-p.z)||1,dx=(p.tx-p.x)/len,dz=(p.tz-p.z)/len;
   const behind=s.units.find(v=>v!==target&&v.owner!==p.owner&&(v.x-p.tx)*dx+(v.z-p.tz)*dz>0&&Math.hypot(v.x-p.tx,v.z-p.tz)<2.5&&Math.abs((v.x-p.tx)*dz-(v.z-p.tz)*dx)<.45&&clearSegment(s,p.owner,{x:p.tx,z:p.tz},v));
   if(behind)hit(s,behind,p.damage*.65,source);
  }
  if(target&&target.owner!==p.owner&&Math.hypot(target.x-p.tx,target.z-p.tz)<1.6)hit(s,target,p.damage*(p.kind==='Arrow Tower'&&(target.owner==='Fairies'||target.name.includes('Raider'))?1.4:p.kind==='Stone Ballista'&&(target.owner==='Demons'||target.name.includes('Knight'))?2:1),source,/Mage|Weaver|Warlock|Enchanter|Druid/.test(p.kind));
 }
 if(s.shots)s.shots=s.shots.filter(p=>s.time<p.end+1.5);
}
