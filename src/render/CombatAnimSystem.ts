import {updateUnitAnimation} from './AnimationSystem.ts';
export function blendCombat(g,u,time,dt,maxSpeed){
 const a=g.userData,r=a.rig;if(!r?.torso||!r.root||!r.pelvis||!r.armL||!r.armR||!r.legL||!r.legR)return;
 if(u.hitAt!=null&&a.simTime-u.hitAt<.045&&u.lastHit>=25||u.heavyAt!=null&&a.simTime-u.heavyAt<.045)return;
 const nodes=[r.pelvis,r.torso,r.head,r.armL,r.armR,r.legL,r.legR,r.weapon,r.shield,r.mount,r.cape].filter(Boolean);
 const before=nodes.map(n=>n.quaternion.clone());
 updateUnitAnimation(g,u,time,dt,maxSpeed);
 const age=a.simTime-(u.strikeAt??-Infinity),engaged=/Engage|ATTACK/.test(u.order),swing=age>=0&&age<.48?Math.sin(age/.48*Math.PI):0;
 const windup=engaged&&u.cool>0&&u.cool<.33?Math.min(1,u.cool/.08):0;
 r.torso.rotation.y=swing*.65-windup*.45;if(r.armR)r.armR.rotation.x-=windup*.55;r.pelvis.rotation.z=engaged?.05*Math.sin(time*5+u.id):0;
 r.root.position.z=.25*swing;r.root.position.x=engaged?.065*Math.sin(time*3+u.id):0;
 if(engaged&&u.strikeX!=null){const desired=Math.atan2(u.strikeX-u.x,u.strikeZ-u.z);g.rotation.y+=Math.atan2(Math.sin(desired-g.rotation.y),Math.cos(desired-g.rotation.y))*(1-Math.exp(-dt*14));}
 if(engaged&&/Archer|Crossbow/.test(u.name)){const draw=Math.min(1,Math.max(0,(.33-u.cool)/.25));r.armR.rotation.z+=draw*.42;r.armL.rotation.x-=draw*.3;}
 if(engaged){
  r.legL.rotation.x+=.19;r.legR.rotation.x-=.17;
  r.torso.rotation.x+=.11;
 }
 if(u.hitAt!=null&&a.simTime-u.hitAt<.22)r.torso.rotation.x-=.25*(1-(a.simTime-u.hitAt)/.22);
 if(r.mount&&r.weapon){
  const charging=u.formation==='Wedge'&&u.charge>=3;
  if(charging&&!a.lanceGlow){
   a.lanceGlow=new THREE.Mesh(new THREE.SphereGeometry(.06,6,4),new THREE.MeshBasicMaterial({color:0xffce72}));
   a.lanceGlow.position.set(0,.44,.12);r.weapon.add(a.lanceGlow);
  }
  if(a.lanceGlow)a.lanceGlow.visible=charging;
 }
 if(r.cape)r.cape.rotation.x=.12+.15*Math.sin(time*(a.speed>2?12:5));
 const k=1-Math.exp(-18*Math.min(.05,dt));nodes.forEach((n,i)=>n.quaternion.slerp(before[i],1-k));
 if(a.slash){a.slash.visible=swing>.2;a.slash.rotation.y=age*7;a.slash.material.opacity=swing*.65;}
 const flash=u.hitAt!=null&&a.simTime-u.hitAt<.09;
 if(flash!==a.flash){
  a.flash=flash;
  if(flash&&!a.hitMaterial&&r.torso){const part=r.torso.getObjectByProperty('isMesh',true);if(part){part.material=part.material.clone();a.hitMaterial=part.material;}}
  a.hitMaterial?.emissive.setHex(flash?(u.formation==='Shielded'?0xffdb86:0xca4541):0);
 }
}
