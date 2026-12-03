export function navalImpact(v,shot,s){
 const hit=s.fleet?.find(u=>u.id===shot.target&&Math.hypot(u.x-shot.tx,u.z-shot.tz)<1.2);
 for(let i=0;i<6;i++){
  const a=i*Math.PI/3,r=.12+.06*(i%3);
  const m=v.mesh(v.layer,v.rock,hit?i%2?0xda9343:0x8a5e3d:0xb4e2e8,shot.tx+r*Math.cos(a),hit?.38:.12,shot.tz+r*Math.sin(a),.09,hit?.12:.32,.09);
  v.dust.push({m,life:.24+i*.04});
 }
}
export function animateBroadside(g,u,t,dt){
 const recoil=Math.max(0,1-(t-(u.firedAt??-100))/.42);
 const side=Math.sign(Math.sin((u.aim??u.heading)-u.heading))||1;
 let yaw=u.heading;if(u.aim!=null&&t-u.firedAt<.85&&!u.route.length)yaw=u.aim+(/War Ship|Submarine/.test(u.name)?0:side*Math.PI/2);
 const last=g.userData.hullYaw??u.heading;g.userData.hullYaw=last+Math.atan2(Math.sin(yaw-last),Math.cos(yaw-last))*(1-Math.exp(-dt*9));g.rotation.y=g.userData.hullYaw;
 g.rotation.z+=.14*side*recoil;
 if(u.name==='Copper War Ship')g.rotation.x+=.09*recoil;
}
