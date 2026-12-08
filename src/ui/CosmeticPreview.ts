import {AssetManager} from '../render/AssetManager.ts';
import {setJerseyTeam} from '../render/Jersey.ts';
import {applyFinish,cursorStyle} from '../render/CosmeticView.ts';
import {skyPainting} from '../render/StrategicSky.ts';
import {cosmetics} from '../data/cosmetics.ts';

const T=window.THREE;
let library,renderer,previewNumber=0;
const ores={crystal:'Gold',prismatic:'Magnetite',ember:'Coal',rose:'Copper',platinum:'Aluminium',mythril:'Iron'};

export async function showCosmeticPreview(host){
 const sequence=++previewNumber,item=cosmetics.find(c=>c.id===host?.dataset.preview);
 if(!item)return;
 const active=()=>sequence===previewNumber&&host.isConnected&&host.closest('dialog')?.open!==false;
 host.setAttribute('aria-label',item.name+' preview');
 if(item.group==='sky'){host.replaceChildren(skyPainting(item,480,220));return;}
 if(item.group==='cursor'){
  const sample=document.createElement('div');
  sample.className='cursor-sample';sample.textContent='Move the pointer here';
  sample.style.cursor=cursorStyle(item);host.replaceChildren(sample);return;
 }
 if(item.group==='hud'||item.group==='frame'){
  const sample=document.createElement('div');sample.className='hud-sample';
  sample.style.background=item.colors[0];sample.style.borderColor=item.colors[1];
  const icon=document.createElement('img');
  icon.src='/public/assets/icons/'+(item.group==='hud'?'resources/res_gold.png':'hud/btn_heroes.png');
  sample.append(icon,item.group==='hud'?'Treasury · 120 gold':'Commander');host.replaceChildren(sample);return;
 }
 if(item.group==='music'){
  const button=document.createElement('button');button.textContent='Listen to a four-second sample';
  button.onclick=()=>window.dispatchEvent(new CustomEvent('kingdoms-audition',{detail:item.id}));
  host.replaceChildren(button);return;
 }
 const scene=new T.Scene(),group=new T.Group(),temporary=[];
 scene.add(group);
 function shape(geometry,color,x,y,z){
  const material=new T.MeshStandardMaterial({color,flatShading:true});
  const mesh=new T.Mesh(geometry,material);mesh.position.set(x,y,z);group.add(mesh);
  temporary.push(geometry,material);return mesh;
 }
 if(item.group==='trees'){
  shape(new T.CylinderGeometry(.1,.16,.95,6),0x66513b,0,.47,0);
  for(let i=0;i<4;i++){
   const crown=item.id==='pines'?new T.ConeGeometry(.56-i*.07,.72,7):new T.IcosahedronGeometry(.47,0);
   shape(crown,item.colors[i===3?1:0],Math.sin(i*2)*.19,.8+i*.20,Math.cos(i*2)*.19);
  }
 }else if(item.group==='spell'){
  for(let i=0;i<22;i++){
   const angle=i*.46,r=item.id==='petal'?.45+i*.025:.15;
   const shard=shape(new T.OctahedronGeometry(.13),item.colors[i%2],Math.cos(angle)*r,i*.08,Math.sin(angle)*r);
   shard.scale.set(item.id==='petal'?1.6:.8,item.id==='arc'?2.1:1,.65);
  }
 }else{
  library??=new AssetManager();
  if(item.group==='jersey')group.userData.jerseyOwner='Humans';
  const model=item.group==='jersey'?'Heavy Knight':item.group==='kingdom'?'Citadel III':ores[item.id]+' Vein';
  await library.attach(model,group);
  if(!active())return;
  if(!group.userData.imported){host.textContent=model+' preview unavailable';return;}
  if(item.group==='jersey'){group.userData.previewSkin=item;setJerseyTeam(group,'Humans');}
  else applyFinish(group,item.group==='kingdom'?'kingdom':'ore',true,item);
 }
 renderer??=new T.WebGLRenderer({antialias:true,alpha:true});
 renderer.setSize(480,220,false);renderer.outputEncoding=T.sRGBEncoding;
 scene.add(new T.HemisphereLight(0xfff3da,0x748097,1.5));
 const sun=new T.DirectionalLight(0xffedcf,1.3);sun.position.set(3,6,4);scene.add(sun);
 const box=new T.Box3().setFromObject(group),center=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3());
 const radius=Math.max(size.x,size.y,size.z,.5)*.82;
 const camera=new T.OrthographicCamera(-radius*2.18,radius*2.18,radius,-radius,.01,radius*20);
 const motion=document.createElement('button');
 let rotating=!matchMedia('(prefers-reduced-motion: reduce)').matches,angle=.65,previous=performance.now();
 const label=()=>{motion.textContent=rotating?'Pause turntable':'Rotate turntable';};label();
 motion.onclick=()=>{rotating=!rotating;label();};
 host.replaceChildren(renderer.domElement,motion);
 function draw(now){
  if(!active()){for(const resource of temporary)resource.dispose();return;}
  if(rotating)angle+=Math.min(now-previous,100)*.00038;previous=now;
  camera.position.set(center.x+Math.sin(angle)*radius*4,center.y+radius*2,center.z+Math.cos(angle)*radius*4);
  camera.lookAt(center);renderer.render(scene,camera);
  requestAnimationFrame(draw);
 }
 draw(previous);
}
