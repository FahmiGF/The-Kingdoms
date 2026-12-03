import {airUnits} from '../data/airUnits.ts';
import {climate} from '../kingdoms/kingdom.js';

export function animateAir(v,g,u,s,now){
 const frame=airUnits[u.name].frame,rig=g.userData.rig,t=now*.001+u.id;
 const pulse=Math.max(0,1-(s.time-(u.firedAt??-10))/.45);
 g.rotation.order='YXZ';g.rotation.y=u.heading;g.rotation.z=u.bank;
 g.rotation.x=frame==='rotor'&&u.moving?.22:frame==='bird'?pulse*.85:0;
 g.position.y=Math.max(4.5,Math.min(8.5,u.y+Math.sin(t*3)*.09-pulse*(frame==='bird'?.55:0)));
 if(rig){
  const flap=u.moving&&Math.sin(t*.9)>.45?.06:.55*Math.sin(t*(u.name==='Pigeon'?12:7));
  if(rig.wingL)rig.wingL.rotation.z=flap;
  if(rig.wingR)rig.wingR.rotation.z=-flap;
  for(const blade of [rig.prop0,rig.prop1])if(blade)blade.rotation.z=t*39;
  if(rig.mainRotor)rig.mainRotor.rotation.y=t*48;
  if(rig.tailRotor)rig.tailRotor.rotation.x=t*53;
  if(u.name==='Swift Leather Owl'){
   const night=['Dusk','Night'].includes(climate(s).light);
   if(!g.userData.owlMaterials){g.userData.owlMaterials=[];g.traverse(o=>{if(o.isMesh){o.material=o.material.clone();o.material.transparent=true;g.userData.owlMaterials.push(o.material);}});}
   for(const m of g.userData.owlMaterials)m.opacity=night?.42+.12*Math.sin(t*3):1;
  }
 }
 if(!g.visible||v.prefs?.effects==='Low')return;
 if(s.time<(g.userData.nextTrail??0))return;
 g.userData.nextTrail=s.time+.12;
 const puff=(x,y,z,color,size,life)=>v.dust.push({m:v.mesh(v.layer,v.rock,color,x,y,z,size,size,size),life});
 if(frame==='jet')for(const side of [-.62,.62])puff(u.x+side*Math.cos(u.heading),u.y,u.z-side*Math.sin(u.heading),0xc9dfea,.07,.5);
 if(frame==='jet')puff(u.x-.6*Math.sin(u.heading),u.y,u.z-.6*Math.cos(u.heading),0x59bfff,.12,.16);
 if(u.name.includes('Fiery'))puff(u.x,u.y-.22,u.z,0xff8222,.06,.4);
 if(frame==='rotor'&&pulse>.5)puff(u.x+.45*Math.sin(u.heading),u.y-.1,u.z+.45*Math.cos(u.heading),0xffdd6b,.1,.09);
}

export function renderAirEffects(v,s){
 const effects=v.airEffects??=new Map(),live=new Set();
 for(const p of [...s.airShots,...s.fireZones]){
  live.add(p.id);
  const zone=!p.style,fire=zone||p.style==='fire',bomb=fire||p.style==='bomb';
  let g=effects.get(p.id);
  if(!g){g=v.mesh(v.layer,zone?v.round:v.rock,fire?0xff7524:bomb?0x55463e:0xffdc7b,0,0,0,zone?2.2:.1,zone?.035:.1,zone?2.2:.1);effects.set(p.id,g);}
  const f=Math.min(1,(s.time-p.start)/(p.end-p.start));
  if(zone){g.position.set(p.x,.04,p.z);g.scale.y=.04+.03*Math.sin(s.time*9);continue;}
  const vertical=bomb?f*f:f;
  g.position.set(p.x+(p.tx-p.x)*f,p.y+(p.ty-p.y)*vertical,p.z+(p.tz-p.z)*f);
  if(p.style==='missile'&&s.time>=(g.userData.nextSmoke??0)){g.userData.nextSmoke=s.time+.08;v.dust.push({m:v.mesh(v.layer,v.rock,0xc0bdb3,g.position.x,g.position.y,g.position.z,.08,.08,.08),life:.24});}
  if(bomb)g.userData.blast=p;
 }
 for(const [id,g] of effects)if(!live.has(id)){
  const p=g.userData.blast;
  if(p){const ring=new THREE.Mesh(new THREE.RingGeometry(.25,.35,20),new THREE.MeshBasicMaterial({color:0xffac52,side:THREE.DoubleSide,transparent:true,opacity:.7}));ring.rotation.x=-Math.PI/2;ring.position.set(p.tx,.07,p.tz);v.layer.add(ring);v.dust.push({m:ring,life:.35,ring:true});}
  v.layer.remove(g);effects.delete(id);
 }
}
