import {teamColor} from '../ui/Accessibility.ts';
import {minerals} from '../data/resources.ts';
const styles={G:['Au','#ffcf48','◆'],C:['C','#25272b','●'],Bz:['Bz','#cd7f32','■'],Cu:['Cu','#e06424','●'],Al:['Al','#dce6f0','⬢'],Mg:['Mg','#8477ff','★'],I:['Fe','#80878b','▲']};
let held=false,toggled=false;
window.addEventListener('keydown',e=>{if(e.key==='Alt'){held=true;e.preventDefault();}});window.addEventListener('keyup',e=>{if(e.key==='Alt')held=false;});window.addEventListener('blur',()=>held=false);
export function toggleMinerals(){toggled=!toggled;}
function animateOre(v,group,vein,time){
 const metal=vein.metal;
 if(metal==='I')return;
 let fx=group.userData.oreFX;
 if(!fx){
  fx=new THREE.Group();group.add(fx);group.userData.oreFX=fx;
  const part=(color,w,h,d)=>v.mesh(fx,v.box,color,0,0,0,w,h,d);
  if(metal==='Mg'){
   for(let i=0;i<5;i++)part(i%2?0x756bf2:0xaab4cf,.07,.022,.025);
  }else if(metal==='G'){
   part(0xffee96,.26,.026,.026);part(0xfff7db,.026,.25,.026);
  }else if(metal==='C'){
   part(0x393c42,.07,.09,.06);part(0xa05d30,.035,.035,.035);
  }else{
   part(({Cu:0x2ec4b6,Al:0xeefaff,Bz:0xf1b467})[metal],.18,.025,.035);
  }
 }
 fx.visible=v.prefs?.effects!=='Low';
 if(!fx.visible)return;
 const phase=time/1000;
 if(metal==='Mg'){
  fx.children.forEach((f,i)=>{const a=phase*1.6+i*2*Math.PI/5;
   f.position.set(.32*Math.cos(a),.52+.09*Math.sin(2*a),.32*Math.sin(a));f.rotation.y=-a;});
 }else if(metal==='C'){
  if(vein.remaining<fx.userData.lastAmount)fx.userData.dustUntil=time+1500;
  fx.userData.lastAmount=vein.remaining;fx.visible=time<fx.userData.dustUntil;
  fx.children.forEach((f,i)=>{const rise=(phase+i*.5)%1;f.position.set(.14*Math.sin(phase+i),.22+.42*rise,.12*i);});
 }else if(metal==='G'){
  const pulse=Math.max(0,1-(phase%1.5)*3);
  fx.position.set(.14,.48,.05);fx.scale.setScalar(pulse);fx.rotation.y=phase;
 }else{
  fx.position.set(.22*Math.sin(phase),metal==='Cu'?.48:.32,.15);
  fx.scale.setScalar(.55+.45*Math.cos(phase*2));
 }
}
export function oreDisplay(v,s,now,menu){
 const canvas=document.querySelector<HTMLCanvasElement>('#resource-map'),overlay=document.getElementById('ore-labels');
 if(menu){canvas.hidden=true;overlay.replaceChildren();return;}
 canvas.hidden=false;
 if(v.nextOreFrame>now)return;v.nextOreFrame=now+150;
 const ctx=canvas.getContext('2d'),scale=canvas.width/s.size;
 ctx.clearRect(0,0,canvas.width,canvas.height);ctx.fillStyle='#0F131A';ctx.fillRect(0,0,canvas.width,canvas.height);
 let html='';
 for(const [i,p] of s.veins.entries()){
  const g=v.oreGroups[i];if(!g?.visible)continue;
  const [tag,color,mark]=styles[p.metal];ctx.font='bold 10px sans-serif';ctx.strokeStyle=p.metal==='C'?'#fff':'#26322f';ctx.fillStyle=color;ctx.lineWidth=2;ctx.strokeText(mark,p.x*scale,p.z*scale);ctx.fillText(mark,p.x*scale,p.z*scale);
  animateOre(v,g,p,now+i*150);
  const at=new THREE.Vector3(p.x,.95,p.z).project(v.cam);if(Math.abs(at.x)>1||Math.abs(at.y)>1)continue;
  const left=(at.x+1)/2,top=(1-at.y)/2;
  const base=new THREE.Vector3(p.x,.25,p.z).project(v.cam);
  const hover=v.orePointer&&Math.hypot(v.orePointer.x-(1+base.x)*innerWidth/2,v.orePointer.y-(1-base.y)*innerHeight/2)<22;
  if(!(held||toggled||hover))continue;
  html+='<span style="left:'+left*100+'%;top:'+top*100+'%;border-color:'+color+'">['+tag+'] '+minerals[p.metal].name+' '+Math.floor(p.remaining??1500)+' / '+(p.capacity??1500)+'</span>';
 }
 for(const group of [s.buildings,s.units,s.air,s.fleet||[]]){
  for(const entity of group){
   if(entity.hp<=0||(entity.owner!==s.faction&&!v.models.get(entity.id)?.visible))continue;
   const x=entity.x*scale,y=entity.z*scale;
   if(group===s.buildings){
    ctx.fillStyle=teamColor(entity.owner);
    ctx.fillRect(x-2,y-2,4,4);
   }else{
    ctx.fillStyle=teamColor(entity.owner);ctx.beginPath();if(entity.owner===s.faction)ctx.arc(x,y,2,0,Math.PI*2);else{ctx.moveTo(x,y-3);ctx.lineTo(x+3,y+2);ctx.lineTo(x-3,y+2);}ctx.fill();
   }
   const age=s.time-entity.hitAt;
   if(entity.lastHit>0&&age>=0&&age<3){
    ctx.strokeStyle='#E63946';ctx.lineWidth=2;ctx.beginPath();
    ctx.arc(x,y,4+6*(age%1),0,Math.PI*2);ctx.stroke();
   }
  }
 }
 if(overlay.innerHTML!==html)overlay.innerHTML=html;
}
