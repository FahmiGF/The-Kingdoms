import {AssetManager,fallbackRig,rigNodes} from '../render/AssetManager.ts';
import {updateUnitAnimation} from '../render/AnimationSystem.ts';
import {wallMask,buildWall} from '../render/WallAutoTiler.ts';
import {catalog,factions} from './catalog.js';
import {distance} from './navigation.js';
import {climate,vision} from './kingdom.js';
const T=window.THREE;
export class Valley{
 constructor(container,click){
  this.scene=new T.Scene();this.scene.background=new T.Color(0x7896a0);this.scene.fog=new T.FogExp2(0x64858a,.004);
  this.r=new T.WebGLRenderer({antialias:true});this.assets=new AssetManager();this.rock=new T.IcosahedronGeometry(1,0);this.r.toneMapping=T.ACESFilmicToneMapping;this.r.outputEncoding=T.sRGBEncoding;this.r.toneMappingExposure=1.05;this.r.setPixelRatio(Math.min(devicePixelRatio,1.7));this.r.shadowMap.enabled=true;this.r.shadowMap.type=T.PCFSoftShadowMap;container.append(this.r.domElement);
  this.cam=new T.OrthographicCamera(-16,16,12,-12,.1,140);this.ray=new T.Raycaster();this.plane=new T.Plane(new T.Vector3(0,1,0),0);
  this.sun=new T.DirectionalLight(0xffe1ae,1.38);this.sun.position.set(-14,32,12);this.sun.castShadow=true;this.sun.shadow.mapSize.set(2048,2048);
  Object.assign(this.sun.shadow.camera,{left:-40,right:40,top:40,bottom:-40});this.sun.shadow.bias=-.0006;
  this.scene.add(this.sun,new T.HemisphereLight(0xd6e6f2,0x525b38,.83));
  this.models=new Map();this.materials=new Map();this.box=new T.BoxGeometry(1,1,1);this.cone=new T.ConeGeometry(1,1,5);this.roof=new T.ConeGeometry(1,1,4);this.round=new T.CylinderGeometry(1,1,1,8);
  this.layer=new T.Group();this.scene.add(this.layer);this.zoom=9;this.focus={x:10,z:10};this.menu=true;
  this.selection=new T.Mesh(new T.RingGeometry(.37,.45,28),new T.MeshBasicMaterial({color:0xffdf83,side:T.DoubleSide}));this.selection.rotation.x=-Math.PI/2;this.scene.add(this.selection);
  const el=this.r.domElement;let down=null;
  el.onpointerdown=e=>{down={x:e.clientX,y:e.clientY,focus:{...this.focus}};el.setPointerCapture(e.pointerId);};
  el.onpointermove=e=>{if(!down||this.menu)return;const dx=(e.clientX-down.x)*this.zoom/500,dy=(e.clientY-down.y)*this.zoom/500;this.focus.x=down.focus.x-dx*.8-dy;this.focus.z=down.focus.z+dx*.65-dy;};
  el.onpointerup=e=>{if(down&&!this.menu&&Math.hypot(e.clientX-down.x,e.clientY-down.y)<5){const rect=el.getBoundingClientRect();this.ray.setFromCamera(new T.Vector2((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2),this.cam);const p=new T.Vector3();this.ray.ray.intersectPlane(this.plane,p);click(p.x,p.z,e.button);}down=null;};
  el.oncontextmenu=e=>e.preventDefault();el.onwheel=e=>{e.preventDefault();this.zoom=Math.max(5,Math.min(30,this.zoom+Math.sign(e.deltaY)));};
  window.addEventListener('resize',()=>this.resize());this.resize();
 }
 resize(){this.r.setSize(innerWidth,innerHeight);}
 mesh(parent,geometry,color,x,y,z,w,h,d){
  if(!this.materials.has(color))this.materials.set(color,new T.MeshStandardMaterial({color:new T.Color(color).convertSRGBToLinear(),roughness:.9,flatShading:true}));
  const m=new T.Mesh(geometry,this.materials.get(color));m.scale.set(w,h,d);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
 }
 terrain(s){
  if(this.fogTiles){this.fogTiles.geometry.dispose();this.fogTiles.material.dispose();}this.fogStamp='';this.fogTiles=null;
  this.roadsVersion=-1;this.wind={value:0};this.dust=[];
  this.scene.remove(this.layer);this.layer=new T.Group();this.scene.add(this.layer);this.models.clear();
  const draws=new Map(),tile=(geo,c,x,y,z,w,h,d)=>{const id=geo.uuid+c;if(!draws.has(id))draws.set(id,{geo,c,rows:[]});draws.get(id).rows.push([x,y,z,w,h,d]);};
  for(let z=-5;z<s.size+5;z++)for(let x=-5;x<s.size+5;x++){
   const t=x<0||z<0||x>=s.size||z>=s.size?'water':s.terrain[z*s.size+x],noise=Math.abs(Math.sin(x*12.87+z*7.32));
   const band=Math.round((Math.sin(x*.34)+Math.sin(z*.27)+Math.cos((x+z)*.21)+3)*2);
   const c=t==='water'?0x366976:0x5c823a;
   tile(this.box,c,x,-.18,z,1.002,.3,1.002);
   if(t!=='water' && noise>.63){
    const grass=band>7?0x81a34e:0x567b3a;
    for(let j=0;j<3;j++){const shift=Math.sin(x*19+z*8+j*4);tile(this.cone,grass,x+shift*.34,.015,z+Math.cos(shift*12+j)*.31,.028,.095,.026);}
   }
   if(t==='forest'){tile(this.round,0x695641,x,.32,z,.11,.7,.11);for(let j=0;j<2;j++)tile(this.cone,j?0x3e6255:0x496b52,x,.65+j*.48,z,.52-j*.12,1.25,.52-j*.12);}
   if(t==='stone'||t==='iron'){tile(this.rock,t==='iron'?0x626567:0x798077,x,.13,z,.39,.32,.31);tile(this.rock,0x717868,x+.29,.07,z+.17,.22,.2,.19);}
  }
  for(let i=0;i<42;i++){const a=i*.15,r=s.size*.97,h=3+Math.abs(Math.sin(i*8.3))*6;tile(this.rock,0x536859,s.size/2+Math.cos(a)*r,-1,s.size/2+Math.sin(a)*r,6,h*.7,6);}
  const dummy=new T.Object3D();
  for(const {geo,c,rows} of draws.values()){if(!this.materials.has(c))this.materials.set(c,new T.MeshStandardMaterial({color:new T.Color(c).convertSRGBToLinear(),roughness:1,flatShading:true}));
   const material=this.materials.get(c);
   if(geo===this.box && c===0x5c823a){
    material.onBeforeCompile=shader=>{
     shader.vertexShader='varying vec2 meadow;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n meadow=(instanceMatrix*vec4(position,1.)).xz;');
     shader.fragmentShader='varying vec2 meadow;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float lightPatch=.5+.18*sin(meadow.x*.64)+.16*cos(meadow.y*.53)+.12*sin((meadow.x+meadow.y)*.74);
      float blade=fract(sin(dot(floor(meadow*52.),vec2(12.98,78.23)))*43758.54);
      diffuseColor.rgb=mix(vec3(.047,.135,.027),vec3(.15,.27,.051),lightPatch)*(.94+.10*blade);`);
    };
   }
   if(geo===this.cone && [0x3e6255,0x496b52].includes(c)){
    material.onBeforeCompile=shader=>{shader.uniforms.windTime=this.wind;shader.vertexShader='uniform float windTime;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n transformed.x += (position.y+.5)*.075*sin(windTime*1.4+instanceMatrix[3].x*.3+instanceMatrix[3].z*.2);');};
    material.needsUpdate=true;
   }
   const m=new T.InstancedMesh(geo,material,rows.length);rows.forEach(([x,y,z,w,h,d],i)=>{dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);});m.receiveShadow=true;m.castShadow=geo!==this.box;this.layer.add(m);}
 }
 visibility(s,menu){
  if(menu||s.mode==='Sandbox'){if(this.fogTiles)this.fogTiles.visible=false;this.visibleCells=null;return;}
  const stamp=s.navVersion+':'+Math.floor(s.time*2);if(stamp===this.fogStamp)return;this.fogStamp=stamp;
  this.visibleCells=vision(s);
  if(!this.fogTiles){this.fogTiles=new T.InstancedMesh(new T.BoxGeometry(1,.025,1),new T.MeshBasicMaterial({color:0x29382f,transparent:true,opacity:.58,depthWrite:false}),s.size*s.size);this.layer.add(this.fogTiles);}
  const matrix=new T.Matrix4();let count=0;
  this.visibleCells.forEach((v,i)=>{if(!v)this.fogTiles.setMatrixAt(count++,matrix.makeTranslation(i%s.size,.015,Math.floor(i/s.size)));});
  this.fogTiles.visible=true;this.fogTiles.count=count;this.fogTiles.instanceMatrix.needsUpdate=true;
 }
 model(o){
  const d=catalog[o.name],k=d.kind,g=new T.Group(),color=factions[o.owner][1],stone=/Stone|Concrete|Blast|Star-Fort/.test(o.name)?0xa9a99a:0x876849;
  const part=(geo,c,x,y,z,w,h,depth)=>this.mesh(g,geo,c,x,y,z,w,h,depth);
  if(o.caravan){part(this.box,0x98623b,0,.3,0,.55,.35,.72);part(this.roof,0xe1c488,0,.63,0,.53,.35,.56);}
  else if(k==='unit'){
   const base=fallbackRig(this,o,color);g.add(base);g.userData.fallback=base;g.userData.rig=rigNodes(base);
   g.userData.period=d.period;g.userData.dust=u=>{if(this.dust.length>=32)return;const m=this.mesh(this.layer,this.rock,0xb59c75,u.x,.12,u.z,.1,.08,.12);this.dust.push({m,life:.35});};
  }else if(k==='wall'||k==='gate'){buildWall(part,this,g,o,g.userData.mask=wallMask(this.state,o.x,o.z),stone);}
  else if(k==='farm'){for(let i=0;i<4;i++)part(this.box,i%2?0xd8b569:0x997d41,0,.09,i*.22-.33,.9,.18,.16);}
  else if(k==='siege'){part(this.box,stone,0,.3,0,.8,.6,.8);g.userData.arm=part(this.box,0x4e534b,0,.85,0,.2,.28,1.2).rotation.x=-.25;part(this.box,0x7d6349,0,.8,.15,1.05,.14,.15);}
  else{const tall=['hall','tower','wonder','library','sanctum'].includes(k),h=tall?1.3:.68;
   part(this.box,tall?0xb1ab95:0xc5b494,0,h/2,0,.8,h,.8);const r=part(this.roof,k==='library'?0x456973:0x855840,0,h+.29,0,.74,.65,.74);r.rotation.y=Math.PI/4;
   part(this.box,0x4a4638,0,.26,.41,.24,.52,.03);
   if(['hall','tower','wonder'].includes(k)){for(const dx of [-.42,.42])for(const dz of [-.42,.42]){
    part(this.round,0x96988c,dx,h*.46,dz,.18,h*.94,.18);part(this.roof,0x595f56,dx,h+.04,dz,.26,.43,.26);
   }}
   if(k==='tower'){const lamp=part(this.round,0xedab53,0,h+.51,0,.16,.22,.16);g.userData.lamp=lamp;}
   if(tall){part(this.box,0x6f624a,.36,h+.58,.27,.045,.8,.045);part(this.box,color,.51,h+.82,.27,.34,.25,.04);}
   if(['hall','tower','wonder'].includes(k)){const ring=new T.Mesh(new T.RingGeometry(4.95,5,64),new T.MeshBasicMaterial({color,transparent:true,opacity:.48,side:T.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.y=.011;g.add(ring);}
  }
  if(d.culture){const base=new T.Group();for(const child of [...g.children])base.add(child);g.add(base);g.userData.fallback=base;}
  this.layer.add(g);if(d.hero||k==='unit'||d.culture)this.assets.attach(o.name,g);return g;
 }
 render(s,menu,now,selected){if(s!==this.state){this.state=s;this.terrain(s);this.focus={x:7,z:7};}
  const dt=Math.min(.05,(now-(this.lastNow||now))*.001);this.lastNow=now;
  if(this.roadsVersion!==s.navVersion){this.roadsVersion=s.navVersion;if(this.roads?.parent)this.roads.parent.remove(this.roads);this.roads=new T.Group();this.layer.add(this.roads);
   for(const b of s.buildings.filter(b=>['farm','library','gate'].includes(catalog[b.name].kind))){
    const hall=s.buildings.find(h=>h.owner===b.owner&&h.name==='Town Hall');if(!hall)continue;
    const dx=b.x-hall.x,dz=b.z-hall.z,len=Math.hypot(dx,dz);
    const road=this.mesh(this.roads,this.box,0xb59361,(hall.x+b.x)/2,-.018,(hall.z+b.z)/2,.39,.018,len);road.rotation.y=Math.atan2(dx,dz);road.castShadow=false;
   }
  }
  this.wind.value=now*.001;
  for(const d of this.dust){d.life-=dt;d.m.position.y+=dt*.22;d.m.scale.multiplyScalar(.97);if(d.life<=0)this.layer.remove(d.m);}this.dust=this.dust.filter(d=>d.life>0);
  if(this.terrainVersion!==s.terrainVersion){this.terrainVersion=s.terrainVersion;this.terrain(s);}this.menu=menu;this.visibility(s,menu);const ids=new Set();const wagons=s.caravans.filter(c=>Number.isFinite(c.x)&&s.treaties[c.owner]==='Trade').map(c=>({...c,name:'Market',caravan:true}));for(const o of [...s.buildings,...s.units,...wagons]){
   ids.add(o.id);let g=this.models.get(o.id);if(g&&catalog[o.name].kind==='wall'&&g.userData.navVersion!==s.navVersion&&g.userData.mask!==wallMask(s,o.x,o.z)){this.layer.remove(g);g=null;}
   if(!g){g=this.model(o);g.userData.birth=now;this.models.set(o.id,g);}
   g.userData.navVersion=s.navVersion;g.visible=!this.visibleCells||o.owner===s.faction||!!this.visibleCells[Math.round(o.z)*s.size+Math.round(o.x)];
   const squad=s.squads.find(q=>q.members[0]===o.id);
   if(squad && !g.userData.banner){
    const banner=new T.Group();this.mesh(banner,this.box,0x665441,0,1.15,0,.045,1.15,.045);
    for(let i=0;i<3;i++)this.mesh(banner,this.box,0xe9cc76,.08+i*.12,1.58,0,.13,.22,.035);
    g.add(banner);g.userData.banner=banner;
   }
   if(g.userData.banner){g.userData.banner.visible=!!squad;g.userData.banner.children.slice(1).forEach((seg,i)=>seg.rotation.y=Math.sin(now*.005-i*.9)*.28);}
   if(o.formation)g.rotation.y=Math.atan2(o.facingX||0,o.facingZ??1);
   g.position.set(o.x,0,o.z);if(g.userData.lamp)g.userData.lamp.visible=climate(s).light==='Night';let sy=o.ready>0?.25+.75*(1-o.ready/catalog[o.name].seconds):1;
   if(g.userData.door){const open=s.units.some(u=>(u.owner===o.owner||u.owner===s.faction&&s.treaties[o.owner]==='Alliance'||o.owner===s.faction&&s.treaties[u.owner]==='Alliance')&&Math.min(distance(u,o),distance(u,{x:o.x+1,z:o.z}))<1.5);g.userData.door.position.y+=((open?.95:0)-g.userData.door.position.y)*Math.min(1,dt*8);}
   if(catalog[o.name].kind==='unit'){g.userData.simTime=s.time;updateUnitAnimation(g,o,now*.001,dt,catalog[o.name].speed);}
   else{const t=Math.min(1,(now-g.userData.birth)/500);sy*=1-.8*Math.exp(-5*t)*Math.cos(t*8);}
   if(g.userData.rig?.astrolabe)g.userData.rig.astrolabe.rotation.y=now*.001;
   if(g.userData.arm)g.userData.arm.rotation.x=-.25-Math.max(0,o.cool-(catalog[o.name].period-.5))*1.1;
   g.scale.set(1,sy,1);if(o.young)g.scale.multiplyScalar(.65);else if(o.hero)g.scale.multiplyScalar(o.avatarUntil>s.time?1.65:1.24);
  }for(const [id,g] of this.models)if(!ids.has(id)){if(g.userData.rig?.torso){g.userData.death??=now;const t=Math.min(1,(now-g.userData.death)/450);g.rotation.z=t*1.55;g.position.y=-t*.2;if(t<1)continue;}this.layer.remove(g);this.models.delete(id);}
  const obj=[...s.units,...s.buildings].find(v=>v.id===selected);this.selection.visible=!!obj&&!menu;if(obj)this.selection.position.set(obj.x,.04,obj.z);
  const x=menu?s.size*.48:this.focus.x,z=menu?s.size*.46:this.focus.z,a=menu?.48+Math.sin(now*.00008)*.3:.65,zoom=menu?10.7:this.zoom,aspect=innerWidth/innerHeight;
  this.cam.position.set(x+27*Math.sin(a),menu?17:25,z+27*Math.cos(a));this.cam.lookAt(x,0,z);Object.assign(this.cam,{left:-zoom*aspect,right:zoom*aspect,top:zoom,bottom:-zoom});this.cam.updateProjectionMatrix();
  const night=!menu&&climate(s).light==='Night';this.scene.fog.density=!menu&&climate(s).weather==='Mist'?.015:.0035;this.sun.color.setHex(night?0x9ab8df:0xffe1ae);this.scene.background.setHex(night?0x536479:0x7896a0);
  this.sun.intensity=menu?1.05:.85+.36*Math.cos(s.time*Math.PI/60);this.r.render(this.scene,this.cam);
 }
}

