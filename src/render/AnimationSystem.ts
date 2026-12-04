export function updateUnitAnimation(g,u,time,dt,maxSpeed){
 const a=g.userData,r=a.rig;if(!r?.torso)return;
 dt=Math.min(.05,Math.max(.0001,dt));const phase=time+u.id*.71;
 const dx=u.x-(a.x??u.x),dz=u.z-(a.z??u.z);
 const speed=Math.hypot(dx,dz)/dt;a.x=u.x;a.z=u.z;
 a.speed=(a.speed||0)*.7+speed*.3;const ratio=Math.min(1.6,a.speed/maxSpeed),running=ratio>1.15||u.charge>1.6;
 a.stride=(a.stride||0)+dt*(running?14.5:9)*ratio;
 const stride=Math.sin(a.stride),moving=ratio>.08,breath=Math.sin(phase*3.2);
 r.torso.scale.set(1-breath*.025,moving?1:1+breath*.045,1-breath*.025);
 r.torso.rotation.z=moving?stride*(running?.16:.11):Math.sin(phase*1.8)*.04;
 r.torso.rotation.x=moving?(running?.34:.12):0;
 const floating=['Spirits','Fairies'].includes(u.owner);
 r.root.position.y=floating?.34+Math.sin(phase*3.6)*.12:moving?Math.abs(stride)*(running?.19:.12):0;
 for(const [name,sign] of [['legL',1],['legR',-1],['armL',-.8],['armR',.8],['legFL',1],['legFR',-1],['legBL',-1],['legBR',1]] as const)
  if(r[name])r[name].rotation.x=moving?sign*stride*(running?.85:.58):0;
 r.armL.rotation.y=0;
 if(u.formation==='Shielded'&&!moving){r.torso.scale.y=.9;r.armL.rotation.set(-.6,.55,0);}
 if(u.site||u.scholar||u.order==='Building')r.armR.rotation.x=-.65+.54*Math.sin(phase*5);
 if(u.cool>0&&/Engage|ATTACK/.test(u.order)||u.castAt!=null&&u.castAt+.7>g.userData.simTime){
  const p=u.castAt!=null&&u.castAt+.7>g.userData.simTime?Math.min(1,(g.userData.simTime-u.castAt)/.7):Math.min(1,Math.max(0,1-u.cool/(a.period||1)));
  r.armR.rotation.x=p<.25?-1.3*p/.25:p<.55?-1.3+2.6*(p-.25)/.3:1.3*(1-(p-.55)/.45);
 }
 if(r.mount&&moving){
  for(const [i,leg] of ['legBL','legBR','legFL','legFR'].entries()){
   if(r[leg])r[leg].rotation.x=.68*Math.sin(a.stride+i*Math.PI/2);
  }
  r.mount.rotation.x=.06*Math.sin(a.stride);
 }
 if(moving&&!u.formation&&Math.hypot(dx,dz)>.001)g.rotation.y=Math.atan2(dx,dz);
 if(running&&moving&&stride>=0&&(a.lastStride||0)<0)a.dust?.(u);
 a.lastStride=stride;
}
