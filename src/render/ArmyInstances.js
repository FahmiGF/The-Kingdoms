import {cosmeticRevision,applyFinish} from './CosmeticView.ts';
import {setJerseyTeam} from './Jersey.ts';
import {workerTool,showWorkerTool} from './WorkerTools.ts';
const T=window.THREE;

/** Cache a small set of poses from each authored LOD for formation-scale instancing. */
export class ArmyInstances {
 constructor(view){
  this.view=view;this.templates=new Map();this.batches=new Map();
  this.transform=new T.Object3D();this.vertex=new T.Vector3();this.matrix=new T.Matrix4();
 }
 reset(){
  for(const b of this.batches.values()){b.mesh.parent?.remove(b.mesh);b.mesh.dispose?.();if(b.baked)b.mesh.geometry.dispose();}
  this.templates.clear();this.batches.clear();
 }
 begin(){if(this.revision!==cosmeticRevision){this.reset();this.revision=cosmeticRevision;}for(const b of this.batches.values())b.count=0;}
 draw(group,unit,time,capacity){
  const view=this.view,key=unit.name+'|'+unit.owner+'|'+(group.userData.mask??'');
  let source=this.templates.get(key);
  if(!source){
   source=view.model(unit);source.parent.remove(source);
   // Keep a parent while asynchronous model bindings are loading.
   new T.Group().add(source);this.templates.set(key,source);
  }
  source.userData.personalSkin=unit.owner===view.state.faction;
  if(source.userData.modelFile!==source.userData.boundFile){
   setJerseyTeam(source,unit.owner);source.userData.boundFile=source.userData.modelFile;
   if(unit.name.includes('Wall'))applyFinish(source,'kingdom',source.userData.personalSkin);
  }
  const walking=!!unit.route?.length,attack=time-(unit.strikeAt??unit.firedAt??-100)<.35;
  const clip=attack?'Attack':walking?'Walk':'Idle',frame=clip==='Idle'?0:Math.floor(time*8+unit.id)%4;
  const tool=workerTool(unit);
  const pose=key+'|'+(source.userData.modelFile||'fallback')+'|'+clip+'|'+frame+'|'+tool;
  source.userData.poses??=new Map();
  let parts=source.userData.poses.get(pose);
  if(!parts){
   const clips=source.userData.clips,action=clips?.actions.get(clip);
   if(action){clips.mixer.stopAllAction();action.reset().play();clips.mixer.setTime(action.getClip().duration*frame/4);}
   source.traverse(n=>{if(n.isLOD)n.levels.forEach((l,i)=>l.object.visible=i===n.levels.length-1);});
   showWorkerTool(source.userData.rig,tool);
   source.updateMatrixWorld(true);parts=[];
   source.traverseVisible(n=>{
    if(!n.isMesh)return;
    let geometry=n.geometry;
    if(n.isSkinnedMesh){
     n.skeleton.update();geometry=geometry.clone();
     const pos=geometry.attributes.position;
     for(let i=0;i<pos.count;i++){n.boneTransform(i,this.vertex);pos.setXYZ(i,this.vertex.x,this.vertex.y,this.vertex.z);}
     geometry.computeVertexNormals();geometry.computeBoundingSphere();
    }
    const mesh=new T.InstancedMesh(geometry,n.material,Math.max(8,capacity));
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.castShadow=mesh.receiveShadow=true;
    mesh.frustumCulled=false;mesh.count=0;view.layer.add(mesh);
    const b={mesh,local:n.matrixWorld.clone(),count:0,baked:n.isSkinnedMesh};
    parts.push(b);this.batches.set(mesh.uuid,b);
   });
   source.userData.poses.set(pose,parts);
  }
  const t=this.transform;
  t.position.copy(group.position);t.rotation.copy(group.rotation);t.scale.copy(group.scale);t.updateMatrix();
  for(const b of parts){
   if(b.count===b.mesh.instanceMatrix.count){
    const old=b.mesh,m=new T.InstancedMesh(old.geometry,old.material,b.count*2);
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.instanceMatrix.array.set(old.instanceMatrix.array);
    m.castShadow=m.receiveShadow=true;m.frustumCulled=false;old.parent.add(m);old.parent.remove(old);old.dispose?.();b.mesh=m;
   }
   b.mesh.setMatrixAt(b.count++,this.matrix.multiplyMatrices(t.matrix,b.local));
  }
 }
 end(){for(const b of this.batches.values()){
  b.mesh.count=b.count;b.mesh.visible=b.count>0;if(b.count)b.mesh.instanceMatrix.needsUpdate=true;
 }}
}
