const T=window.THREE;

export function bindActorClips(group,model,clips){
 const mixer=new T.AnimationMixer(model);
 const actions=new Map<string,import('three').AnimationAction>();
 for(const clip of clips){
  const action=mixer.clipAction(clip);
  if(['Attack','Cast','Boss_Roar','Staff_Ascension','Hammer_Slam','Fleet_Broadside_Salute','Death'].includes(clip.name)){
   action.setLoop(T.LoopOnce,1);action.clampWhenFinished=true;
  }
  actions.set(clip.name,action);
 }
 group.userData.clips={mixer,actions};
}

export function playActorClip(group,name,dt,event=null){
 const clips=group.userData.clips,action=clips?.actions.get(name);
 if(!action)return false;
 if(clips.current!==name||clips.event!==event){
  const previous=clips.actions.get(clips.current);
  action.reset().play();
  if(previous&&previous!==action)action.crossFadeFrom(previous,.12,false);
  clips.current=name;clips.event=event;
 }
 clips.mixer.update(dt);
 return true;
}

export function animateActor(group,unit,simTime,dt,maxSpeed){
 const clips=group.userData.clips;
 if(!clips)return false;
 const dx=unit.x-(clips.x??unit.x),dz=unit.z-(clips.z??unit.z);
 const elapsed=Math.max(0,simTime-(clips.time??simTime));
 clips.x=unit.x;clips.z=unit.z;clips.time=simTime;
 if(elapsed>0){
  const speed=Math.hypot(dx,dz)/elapsed;
  clips.speed=speed+((clips.speed??0)-speed)*Math.exp(-12*elapsed);
 }
 const moving=clips.speed>.08*(maxSpeed||1);
 if(moving&&!unit.formation&&dx*dx+dz*dz>1e-8)group.rotation.y=Math.atan2(dx,dz);
 if(unit.strikeX!=null&&simTime-unit.strikeAt<.48)group.rotation.y=Math.atan2(unit.strikeX-unit.x,unit.strikeZ-unit.z);
 if(group.userData.cinematicClip)return playActorClip(group,group.userData.cinematicClip,dt);
 for(const [name,event] of [['Cast',unit.castAt],['Attack',unit.strikeAt??unit.firedAt]] as const){
  if(event!=null&&simTime-event<(clips.actions.get(name)?.getClip().duration??0))
   return playActorClip(group,name,elapsed,event);
 }
 const sprint=clips.speed>1.15*(maxSpeed||1)||unit.charge>1.6;
 return playActorClip(group,moving?sprint?'Sprint':'Walk':'Idle',elapsed);
}
