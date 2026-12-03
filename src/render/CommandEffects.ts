// Share the valley's transient mesh queue so effects use the same lifetime as combat dust.
function ring(v,u,color,size){
 const m=new THREE.Mesh(new THREE.RingGeometry(size*.78,size,24),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.72,side:THREE.DoubleSide}));
 m.position.set(u.x,.12,u.z);m.rotation.x=-Math.PI/2;v.layer.add(m);v.dust.push({m,life:.38,ring:true});
}
function lightning(v,a,b){
 const dx=b.x-a.x,dz=b.z-a.z;
 const points=[new THREE.Vector3(a.x,1.1,a.z),new THREE.Vector3(a.x+dx*.4+.18,1.55,a.z+dz*.4),new THREE.Vector3(a.x+dx*.63-.18,.95,a.z+dz*.63),new THREE.Vector3(b.x,.8,b.z)];
 // Local coordinates let the shared particle animation scale the bolt around its origin.
 const origin=points[0].clone();points.forEach(p=>p.sub(origin));
 const m=new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color:0xb8e1ff}));
 m.position.copy(origin);v.layer.add(m);v.dust.push({m,life:.18,dispose:true});
}
export function commandEffects(v,g,u,s){
 if(!g.visible||v.prefs?.effects==='Low')return;
 if(u.name==='Shield Tower'&&!g.userData.field){
  const field=new THREE.Mesh(new THREE.SphereGeometry(6,24,10,0,2*Math.PI,0,Math.PI/2),new THREE.MeshBasicMaterial({color:0x9286df,transparent:true,opacity:.08,depthWrite:false,wireframe:true}));g.add(field);g.userData.field=field;
 }
 if(u.firedAt!=null&&g.userData.frontierVolley!==u.firedAt&&s.time-u.firedAt<.35&&['Electrical Tower','Wind Spire','Concussion Tower','Flame Spire','Healing Spire'].includes(u.name)){
  g.userData.frontierVolley=u.firedAt;const impacts=u.arcTargets||[{x:u.aimX,z:u.aimZ}];
  if(['Electrical Tower','Wind Spire'].includes(u.name))impacts.forEach((p,i)=>lightning(v,i?impacts[i-1]:u,p));
  else ring(v,impacts[0],u.name==='Healing Spire'?0x6ae6af:0xf5a655,1.5);
 }
 if(u.chargeImpact!=null&&s.time-u.chargeImpact<.3&&g.userData.chargeImpact!==u.chargeImpact){
  g.userData.chargeImpact=u.chargeImpact;ring(v,u,0xc9ac76,.38);
 }
 const magical=/Mage|Druid|Warlock|Enchanter|Weaver/.test(u.name),fired=magical?u.strikeAt:u.castAt;
 if(fired==null||s.time-fired>.4||g.userData.spellAt===fired)return;
 g.userData.spellAt=fired;
 if(magical||['Thor','Thunderbird','Amaterasu','Saladin','Zhuge Liang'].includes(u.name)){
  ring(v,u,['Amaterasu','Saladin'].includes(u.name)?0x74efa1:0x82b9fb,.52);
  if(['Thor','Thunderbird'].includes(u.name)){
   const targets=s.units.filter(e=>e.owner!==u.owner&&e.hitAt===u.castAt).slice(0,3);
   targets.forEach((enemy,i)=>lightning(v,i?targets[i-1]:u,enemy));
  }
 }
}
