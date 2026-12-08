const legs = [['FL', 0], ['BR', .08], ['FR', .5], ['BL', .58]] as const;
const tau = Math.PI * 2;
function stridePose(rig, stride:number, motion:number) {
 for (const [limb, offset] of legs) {
   const phase = (stride + offset) * tau;
   if (rig['thigh' + limb]) rig['thigh' + limb].rotation.x = .45 * motion * Math.sin(phase);
   if (rig['shin' + limb]) rig['shin' + limb].rotation.x = -.58 * motion * Math.max(0, Math.cos(phase));
 }
}

export function animateHound(group, unit, time:number) {
 const rig=group.userData.rig;
 if (!rig?.thighFL || !rig.tail || !rig.grazingNeck) return false;
 const last=group.userData.gait??={x:unit.x,z:unit.z,time,stride:0,amplitude:0};
 const elapsed=time-last.time;
 if (elapsed>0) {
   const dx=unit.x-last.x, dz=unit.z-last.z, distance=Math.hypot(dx,dz);
   if(distance>.0001) group.rotation.y=Math.atan2(dx,dz);
   last.stride+=distance/.54;
   last.amplitude+=(Math.min(1,distance/elapsed)-last.amplitude)*(1-Math.exp(-elapsed*16));
   Object.assign(last,{x:unit.x,z:unit.z,time});
 }
 stridePose(rig,last.stride,last.amplitude);
 rig.tail.rotation.z=.14*Math.sin(time*3+unit.id);
 rig.grazingNeck.rotation.x=.07*Math.sin(last.stride*tau)*last.amplitude;
 return true;
}

/** Animate within the food site's tile. Distance drives footfall timing at every frame rate. */
export function poseWildlife(group, site, time:number) {
 const cycle = (time + site.id * 2.71) % 12;
 const progress = Math.min(cycle / 7, 1);
 const fraction = progress - Math.sin(tau * progress) / tau;
 const angle = site.id + tau * fraction;
 const radius = .32;
 group.position.set(site.x + radius * Math.cos(angle), 0, site.z + radius * Math.sin(angle));
 group.rotation.y = -angle;
 const rig = group.userData.rig;
 if (!rig) return;
 const motion = Math.min(1, (1 - Math.cos(tau * progress)) * 2);
 const stride = fraction * tau * radius / (site.name === 'Deer' ? .24 : .19);
 stridePose(rig,stride,motion);
 const graze = cycle > 7 ? Math.sin(Math.PI * (cycle - 7) / 5) ** 2 : 0;
 if (rig.grazingNeck) rig.grazingNeck.rotation.x = graze * (.64 + .07 * Math.sin(time * 4));
}
