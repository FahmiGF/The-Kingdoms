import {callIns,counterBonus,counters,classes,veteranThresholds} from '../data/field-command.ts';
import {clearSegment} from './NavGrid.ts';

const troopClass=name=>classes.find(([,pattern])=>pattern.test(name))?.[0];
export function counterDamage(source,target){
  const attacker=troopClass(source.name),defender=troopClass(target.name);
  return attacker&&defender&&counters[attacker]===defender?counterBonus:1;
}
export function combatAward(s,source,target){
  if(!source.owner||source.owner===target.owner)return;
  const q=s.squads.find(q=>q.members.includes(source.id));
  if(q){
    q.kills=(q.kills||0)+1;
    q.veterancy=veteranThresholds.filter(n=>q.kills>=n).length;
    for(const id of q.members){
      const unit=s.units.find(u=>u.id===id);
      if(unit)unit.veterancy=Math.max(unit.veterancy||0,q.veterancy);
    }
  }
  if(source.owner===s.faction)s.cp=(s.cp||0)+(target.name==='Town Hall'?4:1);
}
export function callIn(s,kind,point,spawn,hit){
  const def=callIns[kind];
  if(!def||!Number.isFinite(point.x)||!Number.isFinite(point.z)||point.x<0||point.z<0||point.x>=s.size||point.z>=s.size)return 'Choose a point inside the map';
  if((s.cp||0)<def.cost)return 'Insufficient command points';
  if(kind==='reinforcements'){
    const sites=[];
    for(let d=0;d<=4&&sites.length<def.count;d++)for(let dz=-d;dz<=d;dz++)for(let dx=-d;dx<=d;dx++){
      if(Math.max(Math.abs(dx),Math.abs(dz))!==d||sites.length>=def.count)continue;
      const p={x:Math.round(point.x)+dx,z:Math.round(point.z)+dz};
      if(clearSegment(s,s.faction,p,p)&&!s.units.some(u=>Math.hypot(u.x-p.x,u.z-p.z)<.6))sites.push(p);
    }
    if(sites.length!==def.count)return 'Choose open ground for reinforcements';
    s.cp-=def.cost;
    for(const p of sites)spawn(s,def.unit,p.x,p.z,s.faction);
  }else{
    s.cp-=def.cost;
    const source={id:0,name:'Stone Catapult',owner:s.faction,x:point.x,z:point.z};
    for(const u of [...s.units,...s.buildings,...(s.fleet||[])])if(u.hp>0&&s.treaties[u.owner]==='War'&&Math.hypot(u.x-point.x,u.z-point.z)<=def.radius)hit(s,u,def.damage,source);
    s.audioEvents??=[];s.audioEvents.push('impact');
  }
  return def.label+' deployed';
}
