import {applyFinish,cosmeticRevision,cosmeticTrees,cosmeticSky} from '../render/CosmeticView.ts';
import {animateHound,poseWildlife} from '../render/WildlifeMotion.ts';
import {ArmyInstances} from '../render/ArmyInstances.js';
import {teamColor} from '../ui/Accessibility.ts';
import {StrategicMap} from '../render/StrategicMap.js';
import {setJerseyTeam} from '../render/Jersey.ts';
import {citadelAges,citadelTier} from '../data/Citadel.ts';
import {CameraController} from '../render/CameraController.ts';
import {commandEffects} from '../render/CommandEffects.ts';
import {animateBroadside,navalImpact} from '../render/NavalAnimSystem.ts';
import {airVisible} from '../sim/AirNavLayer.ts';
import {minerals} from '../data/resources.ts';
import {animateAir,renderAirEffects} from '../render/AirAnimSystem.ts';
import {SeaDisplay} from '../render/SeaDisplay.ts';
import {visibleShip} from '../sim/NavalSystem.ts';
import {seaCell} from '../sim/SeaNavGrid.ts';
import {dressCommander} from '../render/CommanderAttire.ts';
import {AssetManager,fallbackRig,rigNodes} from '../render/AssetManager.ts';
import {workerTool,showWorkerTool} from '../render/WorkerTools.ts';
import {blendCombat} from '../render/CombatAnimSystem.ts';
import {animateActor,playActorClip} from '../render/ActorClips.ts';
import {renderRoads} from '../render/RoadAutoTiler.ts';
import {arc} from '../sim/ProjectileSystem.ts';
import {wallMask,buildWall} from '../render/WallAutoTiler.ts';
import {catalog,factions} from './catalog.js';
import {distance} from './navigation.js';
import {spells} from '../sim/SpellSystem.ts';
import {oreDisplay} from '../render/ResourceNodeMesh.ts';
import {valleyEnvironment,animateEstate} from '../render/CrownLighting.ts';
import {WeatherView} from '../render/WeatherView.ts';
import {RubbleView} from '../render/RubbleView.ts';
import {weatherHidden} from '../sim/WeatherSystem.ts';
import {climate,vision} from './kingdom.js';
const T=window.THREE;
const dDomain=o=>catalog[o.name]?.domain;
export class Valley{
 constructor(container,click){
  this.scene=new T.Scene();this.scene.background=new T.Color(0x7896a0);this.scene.fog=new T.FogExp2(0x64858a,.004);
  this.r=new T.WebGLRenderer({antialias:true});this.assets=new AssetManager();this.armyInstances=new ArmyInstances(this);this.rock=new T.IcosahedronGeometry(1,0);this.r.toneMapping=T.ACESFilmicToneMapping;this.r.outputEncoding=T.sRGBEncoding;this.r.toneMappingExposure=1.05;this.r.setPixelRatio(Math.min(devicePixelRatio,1.7));this.r.shadowMap.enabled=true;this.r.shadowMap.type=T.PCFSoftShadowMap;container.append(this.r.domElement);
  this.cam=new T.OrthographicCamera(-16,16,12,-12,.1,140);this.ray=new T.Raycaster();this.plane=new T.Plane(new T.Vector3(0,1,0),0);
  this.skyReflection=null;
  this.sun=new T.DirectionalLight(0xffe1ae,1.38);this.sun.position.set(-14,32,12);this.sun.castShadow=true;this.sun.shadow.mapSize.set(2048,2048);
  Object.assign(this.sun.shadow.camera,{left:-40,right:40,top:40,bottom:-40});this.sun.shadow.bias=-.0006;
  this.scene.add(this.sun,new T.HemisphereLight(0xd6e6f2,0x525b38,.83));
  this.weatherView=new WeatherView(this.scene);this.frost={value:0};
  this.rubbleView=new RubbleView(this.scene,this.rock);
  this.models=new Map();this.materials=new Map();this.box=new T.BoxGeometry(1,1,1);this.cone=new T.ConeGeometry(1,1,5);this.roof=new T.ConeGeometry(1,1,4);this.round=new T.CylinderGeometry(1,1,1,8);
  this.strategicMap=new StrategicMap(container);this.layer=new T.Group();this.scene.add(this.layer);this.cameraController=new CameraController();this.zoom=this.cameraController.zoom;this.focus={x:10,z:10};this.menu=true;
  this.selection=new T.Mesh(new T.RingGeometry(.37,.45,28),new T.MeshBasicMaterial({color:0xffdf83,side:T.DoubleSide}));this.selection.rotation.x=-Math.PI/2;this.scene.add(this.selection);
  const el=this.r.domElement;let down=null;
  el.addEventListener('pointermove',e=>{this.orePointer={x:e.clientX,y:e.clientY};});
  el.addEventListener('pointerleave',()=>{this.orePointer=null;});
  const tile=e=>{const rect=el.getBoundingClientRect();this.ray.setFromCamera(new T.Vector2((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2),this.cam);const p=new T.Vector3();this.ray.ray.intersectPlane(this.plane,p);return {x:Math.round(p.x),z:Math.round(p.z)};};
  this.cancelPointer=()=>{document.getElementById('box-select').hidden=true;down=null;this.previewRoad([]);};
  el.onpointercancel=this.cancelPointer;
  el.onpointerdown=e=>{this.panTarget=null;down={button:e.button,x:e.clientX,y:e.clientY,focus:{...this.focus}};if(!this.menu&&e.button===0&&this.isRoad?.()){down.road=tile(e);this.paint?.(down.road,down.road,false);}el.setPointerCapture(e.pointerId);};
  el.onpointermove=e=>{if(this.menu)return;if(this.spellHover)this.spellHover(tile(e));if(this.placing?.())this.hoverTile?.(tile(e));if(!down)return;if(down.road){this.paint?.(down.road,tile(e),false);return;}if(down.button===0){if(Math.hypot(e.clientX-down.x,e.clientY-down.y)>6){down.marquee=true;this.marquee?.(down,e,false);}return;}const dx=(e.clientX-down.x)*this.zoom/500,dy=(e.clientY-down.y)*this.zoom/500;this.focus.x=down.focus.x-dx*.8-dy;this.focus.z=down.focus.z+dx*.65-dy;};
  el.onpointerup=e=>{if(down?.marquee){this.marquee?.(down,e,true);down=null;return;}if(down?.road){this.paint?.(down.road,tile(e),true);down=null;return;}if(down&&!this.menu&&Math.hypot(e.clientX-down.x,e.clientY-down.y)<5){const rect=el.getBoundingClientRect();this.ray.setFromCamera(new T.Vector2((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2),this.cam);const p=new T.Vector3();this.ray.ray.intersectPlane(this.plane,p);const aircraft=this.state?.air?.map(u=>({u,g:this.models.get(u.id)})).filter(({g})=>g?.visible&&this.ray.ray.distanceToPoint(g.position)<.7).sort((a,b)=>this.cam.position.distanceTo(a.g.position)-this.cam.position.distanceTo(b.g.position))[0];click(p.x,p.z,e.button,aircraft?.u.id,e);}down=null;};
  const minimap=document.getElementById('resource-map');
  minimap.onclick=event=>{
   if(this.menu||!this.state)return;
   const bounds=minimap.getBoundingClientRect(),edge=this.state.size-1;
   this.panTarget={x:edge*(event.clientX-bounds.left)/bounds.width,z:edge*(event.clientY-bounds.top)/bounds.height};
  };
  el.oncontextmenu=e=>e.preventDefault();el.onwheel=e=>{e.preventDefault();if(!this.menu)this.cameraController.wheel(e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?el.clientHeight:1));};
  window.addEventListener('resize',()=>this.resize());this.resize();
 }
 previewRoad(points,valid=true){
  if(!points.length){if(this.roadPreview)this.roadPreview.visible=false;return;}
  if(!this.roadPreview||this.roadPreview.instanceMatrix.count<points.length){
   if(this.roadPreview){this.scene.remove(this.roadPreview);this.roadPreview.material.dispose();this.roadPreview.dispose?.();}
   const material=new T.MeshBasicMaterial({transparent:true,opacity:.64,depthWrite:false});
   this.roadPreview=new T.InstancedMesh(this.box,material,points.length);
   this.scene.add(this.roadPreview);
  }
  const mesh=this.roadPreview,matrix=new T.Matrix4();
  mesh.count=points.length;mesh.visible=true;mesh.material.color.setHex(valid?0xe9c977:0xdb6351);
  points.forEach(({x,z},i)=>mesh.setMatrixAt(i,matrix.makeScale(.65,.035,.65).setPosition(x,.06,z)));
  mesh.instanceMatrix.needsUpdate=true;
 }
 configure(prefs){
  if(prefs.lighting&&!this.skyReflection)this.skyReflection=valleyEnvironment(this.r);
  this.scene.environment=prefs.lighting?this.skyReflection.texture:null;
  this.prefs={...prefs};this.reflectionTime=-Infinity;this.reflectMap??=new T.WebGLRenderTarget(256,144);this.screenPixels??={value:new T.Vector2()};this.display??=new SeaDisplay(this.r);this.display.configure(prefs);this.r.domElement.style.imageRendering=prefs.textures?'auto':'pixelated';this.r.shadowMap.enabled=prefs.shadows;
  const resolution=Math.min(+prefs.shadowSize,2**(10+prefs.memory));
  if(this.sun.shadow.mapSize.x!==resolution){this.sun.shadow.map?.dispose();this.sun.shadow.map=null;this.sun.shadow.mapSize.set(resolution,resolution);}
  this.r.toneMappingExposure=prefs.bloom?1.08:1;
  this.resize();
  if(this.state)this.terrain(this.state);
 }
 resize(){
  const p=this.prefs,limit=p?.resolution?.split('×').map(Number);
  const scale=p?.resolution==='75% Scale'?.75:limit?.length===2?Math.min(limit[0]/innerWidth,limit[1]/innerHeight):1;
  this.r.setPixelRatio(scale*Math.min(devicePixelRatio,1+(p?.performance??2)*.35));
  this.r.setSize(innerWidth,innerHeight);
 }
 mesh(parent,geometry,color,x,y,z,w,h,d){
  if(!this.materials.has(color))this.materials.set(color,new T.MeshStandardMaterial({color:new T.Color(color).convertSRGBToLinear(),roughness:.9,flatShading:true}));
  const m=new T.Mesh(geometry,this.materials.get(color));m.scale.set(w,h,d);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
 }
 terrain(s){
  this.armyInstances.reset();
  if(this.fogTiles){this.fogTiles.geometry.dispose();this.fogTiles.material.dispose();}this.fogStamp='';this.fogTiles=null;
  this.roadsVersion=-1;this.wind={value:0};this.dust=[];this.projectiles?.forEach(g=>g.userData.trail.material.dispose());this.projectiles=new Map();
  this.projectilePool??=new Map();
  this.layer.traverse(o=>{if(o.isInstancedMesh)o.dispose?.();if(o.userData.vapor)for(const p of o.userData.vapor.children)p.material.dispose();if(o.userData.slash){o.userData.slash.geometry.dispose();o.userData.slash.material.dispose();}o.userData.hitMaterial?.dispose();});
  this.scene.remove(this.layer);this.layer=new T.Group();this.scene.add(this.layer);this.models.clear();this.dust=[];this.oreGroups=[];this.airEffects=new Map();
  for(const vein of s.veins||[]){const g=new T.Group(),m=minerals[vein.metal];g.position.set(vein.x,0,vein.z);this.layer.add(g);g.userData.fallback=this.mesh(g,this.rock,m.color,0,.18,0,.4,.24,.45);this.oreGroups.push(g);this.assets.attach(m.name+' Vein',g);}
  this.foodGroups=(s.foodSites||[]).map(p=>{
   const group=new T.Group();this.layer.add(group);group.position.set(p.x,0,p.z);
   this.assets.attach(p.name,group);return group;
  });
  this.waterMeshes=[];
  const draws=new Map(),tile=(geo,c,x,y,z,w,h,d)=>{const id=geo.uuid+c;if(!draws.has(id))draws.set(id,{geo,c,rows:[]});draws.get(id).rows.push([x,y,z,w,h,d]);};
  const large=s.size>80,cx=large?Math.round(this.focus.x/16)*16:0,cz=large?Math.round(this.focus.z/16)*16:0;
  this.chunk=cx+','+cz;
  for(let z=large?cz-36:-5;z<(large?cz+37:s.size+5);z++)for(let x=large?cx-36:-5;x<(large?cx+37:s.size+5);x++){
   const t=x<0||z<0||x>=s.size||z>=s.size?'water':s.terrain[z*s.size+x],noise=Math.abs(Math.sin(x*12.87+z*7.32));
   const band=Math.round((Math.sin(x*.34)+Math.sin(z*.27)+Math.cos((x+z)*.21)+3)*2);
   const sea=s.seaMap&&seaCell(s,x,z),c=t==='water'?(sea==='s'?0x398b91:sea==='r'?0x557976:sea==='d'?0x17576d:0x366976):t==='hill'?0x788c4f:0x5c823a;
   if(sea==='r')tile(this.rock,0x677c74,x,.03,z,.4,.21,.45);
   tile(this.box,c,x,-.18,z,1.002,.3,1.002);
   if(t==='hill')tile(this.rock,0x778c4a,x,-.045,z,1.03,.28,1.02);
   if(t==='cliff'){
    tile(this.rock,0x8b8275,x,.6,z,1.01,1.68,1.05);
    tile(this.rock,0x736e63,x+.12,.3,z-.19,.86,.86,.91);
   }
   if(this.prefs?.clutter!==false&&t!=='water' && noise>(this.prefs?.terrain==='Low'?.95:.63)){
    const grass=band>7?0x81a34e:0x567b3a;
    for(let j=0;j<(this.prefs?.geometry===false?1:3);j++){const shift=Math.sin(x*19+z*8+j*4);tile(this.cone,grass,x+shift*.34,.015,z+Math.cos(shift*12+j)*.31,.028,.095,.026);}
   }
   if(t==='forest'&&Math.sin(x*.32+z*.41)>.25){tile(this.round,0x664830,x,.34,z,.13,.8,.13);tile(this.rock,0x447943,x,.95,z,.54,.52,.47);tile(this.rock,0x598940,x+.2,1.08,z-.08,.37,.4,.42);}
   else if(t==='forest'){tile(this.round,0x695641,x,.32,z,.11,.7,.11);for(let j=0;j<2;j++)tile(this.cone,j?0x3e6255:0x496b52,x,.65+j*.48,z,.52-j*.12,1.25,.52-j*.12);}
   if(t==='stone'||t==='iron'){tile(this.rock,t==='iron'?0x626567:0x798077,x,.13,z,.39,.32,.31);tile(this.rock,0x717868,x+.29,.07,z+.17,.22,.2,.19);}
  }
  for(let i=0;i<42;i++){const a=i*.15,r=s.size*.97,h=3+Math.abs(Math.sin(i*8.3))*6;tile(this.rock,0x536859,s.size/2+Math.cos(a)*r,-1,s.size/2+Math.sin(a)*r,6,h*.7,6);}
  const dummy=new T.Object3D();
  for(const {geo,c,rows} of draws.values()){if(!this.materials.has(c))this.materials.set(c,new T.MeshStandardMaterial({color:new T.Color(c).convertSRGBToLinear(),roughness:1,flatShading:true}));
   const material=this.materials.get(c);
   if(geo===this.box&&[0x398b91,0x17576d].includes(c)){
    const waves=this.prefs?.water!==false,detail=this.prefs?.shader!==false,passes=parseInt(this.prefs?.reflections)||0;
    material.transparent=true;material.opacity=.92;material.roughness=passes?.36:1;
    material.customProgramCacheKey=()=>['sea',waves,detail,passes].join('-');
    material.onBeforeCompile=shader=>{
     shader.uniforms.tide=this.wind;shader.uniforms.seaMirror={value:this.reflectMap.texture};shader.uniforms.screenPixels=this.screenPixels;
     shader.vertexShader='varying vec2 seaUV;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n seaUV=(instanceMatrix*vec4(position,1.)).xz;');
     shader.fragmentShader='uniform sampler2D seaMirror;uniform vec2 screenPixels;uniform float tide; varying vec2 seaUV;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float w=sin(seaUV.x*1.6+seaUV.y*.85+${waves?'tide':'0.'})+.5*sin(seaUV.y*3.8-${waves?'tide*1.7':'0.'});
      diffuseColor.rgb+=vec3(.029,.066,.075)*w*${detail?'1.':'.4'};
      for(int j=0;j<${passes};j++){vec2 uv=gl_FragCoord.xy/screenPixels;uv.x=1.-uv.x;uv+=vec2(w,.5*w)*(.001+.001*float(j));diffuseColor.rgb+=.12*texture2D(seaMirror,uv).rgb/${Math.max(1,passes)}.;}
     `);
    };material.needsUpdate=true;
   }
   if(geo===this.box && this.prefs?.terrainTextures!==false && c===0x5c823a){
    material.onBeforeCompile=shader=>{
     shader.uniforms.frost=this.frost;
     shader.vertexShader='varying vec2 meadow;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n meadow=(instanceMatrix*vec4(position,1.)).xz;');
     shader.fragmentShader='uniform float frost;varying vec2 meadow;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float lightPatch=.5+.18*sin(meadow.x*.64)+.16*cos(meadow.y*.53)+.12*sin((meadow.x+meadow.y)*.74);
      float blade=fract(sin(dot(floor(meadow*52.),vec2(12.98,78.23)))*43758.54);
      diffuseColor.rgb=mix(vec3(.047,.135,.027),vec3(.15,.27,.051),lightPatch)*(.94+.10*blade);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.44,.55,.62),frost*(.35+.3*lightPatch));`);
    };
   }
   if(geo===this.cone && [0x3e6255,0x496b52].includes(c)){
    material.onBeforeCompile=shader=>{shader.uniforms.windTime=this.wind;shader.vertexShader='uniform float windTime;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n transformed.x += (position.y+.5)*.075*sin(windTime*1.4+instanceMatrix[3].x*.3+instanceMatrix[3].z*.2);');};
    material.needsUpdate=true;
   }
   const m=new T.InstancedMesh(geo,material,rows.length);rows.forEach(([x,y,z,w,h,d],i)=>{dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);});m.receiveShadow=true;m.castShadow=geo!==this.box;this.layer.add(m);if([0x398b91,0x17576d].includes(c))this.waterMeshes.push(m);}
 }
 visibility(s,menu){
  if(menu||this.spectatorFog==='View All'||s.mode==='Sandbox'&&this.spectatorFog!=='Player POV'){if(this.fogTiles)this.fogTiles.visible=false;this.visibleCells=null;return;}
  const stamp=s.navVersion+':'+Math.floor(s.time*2);if(stamp===this.fogStamp)return;this.fogStamp=stamp;
  this.visibleCells=vision(s);
  if(!this.fogTiles){this.fogTiles=new T.InstancedMesh(new T.BoxGeometry(1,.025,1),new T.MeshBasicMaterial({color:0x29382f,transparent:true,opacity:.58,depthWrite:false}),s.size*s.size);this.layer.add(this.fogTiles);}
  const matrix=new T.Matrix4();let count=0;
  this.visibleCells.forEach((v,i)=>{if(!v)this.fogTiles.setMatrixAt(count++,matrix.makeTranslation(i%s.size,.015,Math.floor(i/s.size)));});
  this.fogTiles.visible=true;this.fogTiles.count=count;this.fogTiles.instanceMatrix.needsUpdate=true;
 }
 model(o){
  const d=catalog[o.name],k=d.kind,g=new T.Group(),color=teamColor(o.owner),stone=/Stone|Concrete|Blast|Star-Fort/.test(o.name)?0xa9a99a:0x876849;
  const part=(geo,c,x,y,z,w,h,depth)=>this.mesh(g,geo,c,x,y,z,w,h,depth);
  if(d.naval){part(this.box,k==='ship'?0x855f41:0x938b70,0,.16,0,.55,.28,k==='ship'?1.2:.75);}
  else if(o.caravan){part(this.rock,0x805638,0,.28,.62,.16,.18,.29);part(this.rock,0x866442,0,.52,.8,.11,.14,.15);
   for(const side of [-1,1])for(const end of [-1,1]){const wheel=part(this.round,0x594433,side*.29,.18,end*.23,.16,.065,.16);wheel.rotation.z=Math.PI/2;}
   part(this.box,0x98623b,0,.3,0,.55,.35,.72);part(this.roof,0xe1c488,0,.63,0,.53,.35,.56);}
  else if(k==='unit'){
   const base=fallbackRig(this,o,color);g.add(base);g.userData.fallback=base;g.userData.rig=rigNodes(base);
   g.userData.period=d.period;g.userData.dust=u=>{if(this.dust.length>=32)return;const m=this.mesh(this.layer,this.rock,0xb59c75,u.x,.12,u.z,.1,.08,.12);this.dust.push({m,life:.35});};
  }else if(k==='wall'||k==='gate'){buildWall(part,this,g,o,g.userData.mask=wallMask(this.state,o.x,o.z),stone);}
  else if(k==='farm'){for(let i=0;i<4;i++)part(this.box,i%2?0xd8b569:0x997d41,0,.09,i*.22-.33,.9,.18,.16);}
  else if(k==='siege'){
   part(this.box,stone,0,.3,0,.8,.6,.8);
   const arm=new T.Group();g.add(arm);arm.position.y=.85;g.userData.arm=arm;
   this.mesh(arm,this.box,0x4e534b,0,0,0,.2,.18,1.2);
   if(o.name==='Stone Catapult')this.mesh(arm,this.rock,0x736b5b,0,-.08,-.44,.2,.2,.2);
   else for(const side of [-1,1]){
    const limb=this.mesh(arm,this.box,0x7d6349,side*.28,0,.13,.58,.12,.13);
    limb.name='limb';limb.userData.side=side;
   }
  }
  else{const tall=['hall','tower','wonder','library','sanctum'].includes(k),h=tall?1.3:.68;
   part(this.box,tall?0xb1ab95:0xc5b494,0,h/2,0,.8,h,.8);const r=part(this.roof,k==='library'?0x456973:0x855840,0,h+.29,0,.74,.65,.74);r.rotation.y=Math.PI/4;
   part(this.box,0x4a4638,0,.26,.41,.24,.52,.03);
   if(['hall','tower','wonder'].includes(k)){for(const dx of [-.42,.42])for(const dz of [-.42,.42]){
    part(this.round,0x96988c,dx,h*.46,dz,.18,h*.94,.18);part(this.roof,0x595f56,dx,h+.04,dz,.26,.43,.26);
   }}
   if(k==='tower'){const lamp=part(this.round,0xedab53,0,h+.51,0,.16,.22,.16);g.userData.lamp=lamp;}
   if(tall){part(this.box,0x6f624a,.36,h+.58,.27,.045,.8,.045);part(this.box,color,.51,h+.82,.27,.34,.25,.04);}
   if(['hall','tower','wonder'].includes(k)){const ring=new T.Mesh(new T.RingGeometry(4.95,5,64),new T.MeshBasicMaterial({color,transparent:true,opacity:.48,side:T.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.y=.011;g.add(ring);g.userData.border=ring;}
  }
  const hasModel=d.frontier||['Town Hall','Spell Factory'].includes(o.name)||['wall','gate','tower','air','airfield','mine','husbandry','decoration','sanctum'].includes(k)||d.v10||d.naval||d.culture||d.v7;
  if(hasModel&&k!=='unit'){const base=new T.Group();for(const child of [...g.children])if(child!==g.userData.border)base.add(child);g.add(base);g.userData.fallback=base;}
  this.layer.add(g);g.userData.jerseyOwner=o.owner;
  if(o.id===this.state.primaryHall)g.userData.citadelTier=citadelTier(this.state.era);
  const asset=o.bossId?'Boss '+o.bossId:g.userData.citadelTier?'Citadel '+citadelAges[g.userData.citadelTier-1]:k==='wall'?o.name+' #'+g.userData.mask:d.model||o.name;
  if((hasModel||d.hero||k==='unit')&&!o.caravan)this.assets.attach(asset,g);return g;
 }
 render(s,menu,now,selected){if(s!==this.state){this.state=s;this.panTarget=null;this.focus=s.seaMap?{x:s.buildings[0]?.x??s.size/2,z:s.buildings[0]?.z??s.size/2}:s.wave?{x:s.size>>1,z:s.size>>1}:{x:7,z:7};this.terrain(s);this.cameraController.reset(s.camera?.zoom,s.size);this.zoom=this.cameraController.zoom;if(s.camera&&Number.isFinite(s.camera.x)&&Number.isFinite(s.camera.z)){this.focus={x:s.camera.x,z:s.camera.z};}}
  const dt=Math.min(.05,(now-(this.lastNow||now))*.001);this.lastNow=now;this.zoom=this.cameraController.update(dt);
  const atmosphere=climate(s);
  if(this.panTarget){const t=1-Math.exp(-5*dt);this.focus.x+=(this.panTarget.x-this.focus.x)*t;this.focus.z+=(this.panTarget.z-this.focus.z)*t;if(distance(this.focus,this.panTarget)<.05)this.panTarget=null;}
  if(this.roadsVersion!==s.navVersion){this.roadsVersion=s.navVersion;if(this.roads?.parent){this.roads.traverse(o=>{if(o.isInstancedMesh)o.dispose?.();});this.roads.parent.remove(this.roads);}this.roads=new T.Group();this.layer.add(this.roads);
   renderRoads(this,s);
   for(const site of s.landmarks||[]){this.mesh(this.roads,this.rock,0x7b8178,site.x,.35,site.z,.45,.6,.43);this.mesh(this.roads,this.box,0xa89d7b,site.x+.4,.4,site.z,.24,.8,.29);}

  }
  this.wind.value=now*.001;
  for(const d of this.dust){d.life-=dt;d.m.position.y+=dt*.22;d.m.scale.multiplyScalar(d.ring?1+dt*6:.97);if(d.life<=0){this.layer.remove(d.m);if(d.ring||d.dispose){d.m.geometry.dispose();d.m.material.dispose();}}}this.dust=this.dust.filter(d=>d.life>0);
  if(this.terrainVersion!==s.terrainVersion||s.size>80&&this.chunk!==Math.round(this.focus.x/16)*16+','+Math.round(this.focus.z/16)*16){this.terrainVersion=s.terrainVersion;this.terrain(s);}this.menu=menu;this.visibility(s,menu);this.armyInstances.begin();const dense=s.units.length+s.fleet.length+s.air.length>=100;const ids=new Set();const wagons=s.caravans.filter(c=>Number.isFinite(c.x)&&(c.cargo||s.treaties[c.owner]==='Trade')).map(c=>({...c,name:'Market',caravan:true}));for(const o of [...s.buildings,...s.units,...(s.air||[]),...(s.fleet||[]),...wagons,...(s.camps||[]).filter(c=>!c.cleared).map(c=>({...c,name:c.name+' Camp',owner:c.name,hp:500}))]){
   ids.add(o.id);let g=this.models.get(o.id);if(g&&catalog[o.name].kind==='wall'&&g.userData.navVersion!==s.navVersion&&g.userData.mask!==wallMask(s,o.x,o.z)){this.layer.remove(g);g=null;}
   if(g&&(g.userData.entityName!==o.name||o.id===s.primaryHall&&g.userData.citadelTier!==citadelTier(s.era))){this.layer.remove(g);g=null;}
   const wallBatch=s.buildings.length>=16&&catalog[o.name].kind==='wall'&&!o.ready&&o.id!==selected;
   const kind=catalog[o.name].kind;
   const distantVehicle=this.zoom>=18&&!o.bossId&&(kind==='ship'||kind==='air');
   const mass=wallBatch||dense&&(this.zoom>=14||Math.abs(o.x-this.focus.x)+Math.abs(o.z-this.focus.z)>2)&&!o.hero&&!o.boss&&o.id!==selected&&(kind==='unit'||distantVehicle)&&!o.site&&!o.campId&&!this.cutscenes?.active;
   if(g&&!!g.userData.instanced!==mass){g.parent?.remove(g);g=null;}
   if(!g){g=mass?new T.Group():this.model(o);g.userData.instanced=mass;g.userData.entityName=o.name;g.userData.birth=now;this.models.set(o.id,g);}
   const personal=o.owner===s.faction;
   if(g.userData.jerseyOwner!==o.owner||g.userData.personalSkin!==personal||g.userData.skinRevision!==cosmeticRevision){
    g.userData.personalSkin=personal;g.userData.skinRevision=cosmeticRevision;setJerseyTeam(g,o.owner);
   }
   if(/Wall|Gate|Tower|Town Hall|Fortress/.test(o.name))applyFinish(g,'kingdom',personal);
   g.userData.navVersion=s.navVersion;g.visible=!this.visibleCells||o.owner===s.faction||!!this.visibleCells[Math.round(o.z)*s.size+Math.round(o.x)];
   if(this.spectatorFog!=='View All'&&catalog[o.name].kind==='air'&&!airVisible(s,o,s.faction))g.visible=false;
   if(this.spectatorFog!=='View All'&&o.owner!==s.faction&&o.hiddenUntil>s.time)g.visible=false;
   if(o.owner!==s.faction&&s.reconUntil>s.time)g.visible=true;
   if(this.spectatorFog!=='View All'&&o.submerged&&!visibleShip(s,o,s.faction))g.visible=false;
   if(this.spectatorFog!=='View All'&&weatherHidden(s,o,s.faction))g.visible=false;
   if(mass){
    if(wallBatch){g.userData.mask=wallMask(s,o.x,o.z);g.rotation.y=(o.rotation||0)*Math.PI/2;}
    if(o.formation)g.rotation.y=Math.atan2(o.facingX||0,o.facingZ??1);
    else if(o.route?.length)g.rotation.y=Math.atan2(o.route[0].x-o.x,o.route[0].z-o.z);
    else if(o.aimX!=null)g.rotation.y=Math.atan2(o.aimX-o.x,o.aimZ-o.z);
    g.position.set(o.x,0,o.z);
    if(distantVehicle){
     g.rotation.order='YXZ';g.rotation.y=o.heading;
     if(kind==='air'){g.rotation.z=o.bank;g.position.y=o.y;}
     else g.position.y=o.submerged?-.32:.02;
    }
    if(g.visible)this.armyInstances.draw(g,o,s.time,wallBatch?s.buildings.length:s.units.length);
    continue;
   }
   const shot=this.cutscenes?.active;
   const featured=shot?.unit.id===o.id;
   if(featured){g.visible=true;if(o.bossId&&catalog[o.name].kind==='ship'&&shot.elapsed>=3)playActorClip(g,shot.profile.clip,dt);}
   if(o.id===s.primaryHall&&!g.userData.imported){
    const tier=citadelTier(s.era);
    if(!g.userData.spireCrowns)g.userData.spireCrowns=[];
    while(g.userData.spireCrowns.length<tier){
     const level=g.userData.spireCrowns.length;
     const crown=this.mesh(g.userData.fallback,this.box,0xffd166,0,1.8+level*.18,0,.46-level*.07,.14,.46-level*.07);
     g.userData.spireCrowns.push(crown);
    }
   }
   const squad=s.squads.find(q=>q.members[0]===o.id);
   if(squad && !g.userData.banner){
    const banner=new T.Group();this.mesh(banner,this.box,0x665441,0,1.15,0,.045,1.15,.045);
    for(let i=0;i<3;i++)this.mesh(banner,this.box,0xe9cc76,.08+i*.12,1.58,0,.13,.22,.035);
    g.add(banner);g.userData.banner=banner;
   }
   if(g.userData.banner){g.userData.banner.visible=!!squad;g.userData.banner.children.slice(1).forEach((seg,i)=>seg.rotation.y=Math.sin(now*.005-i*.9)*.28);}
   if(o.name==='Spell Factory'){
    if(!g.userData.vapor){const vapor=new T.Group();vapor.add(...Array.from({length:5},()=>new T.Mesh(this.rock,new T.MeshBasicMaterial({transparent:true,opacity:.48,depthWrite:false}))));g.add(vapor);g.userData.vapor=vapor;}
    const vapor=g.userData.vapor;vapor.visible=!!o.brewing&&this.prefs?.effects!=='Low';
    if(vapor.visible)vapor.children.forEach((p,i)=>{const t=(s.time*.55+i/5)%1;p.position.set(.21*Math.sin(t*7+i),.8+t,.2*Math.cos(t*7+i));p.scale.setScalar(.09+.12*t);p.material.color.setHex(spells[o.brewing.name].color);p.material.opacity=.55*(1-t);});
   }
   if(o.formation)g.rotation.y=Math.atan2(o.facingX||0,o.facingZ??1);
   g.position.set(o.x,0,o.z);if(g.userData.lamp)g.userData.lamp.visible=climate(s).light==='Night';let sy=o.ready>0?.25+.75*(1-o.ready/catalog[o.name].seconds):1;
   if(g.userData.door){const open=s.units.some(u=>(u.owner===o.owner||u.owner===s.faction&&s.treaties[o.owner]==='Alliance'||o.owner===s.faction&&s.treaties[u.owner]==='Alliance')&&Math.min(distance(u,o),distance(u,{x:o.x+1,z:o.z}))<1.5);g.userData.door.position.y+=((open?.95:0)-g.userData.door.position.y)*Math.min(1,dt*8);}
   if(g.visible&&this.prefs?.effects!=='Low'&&o.hitAt!=null&&s.time-o.hitAt<.2&&g.userData.sparkAt!==o.hitAt){
    g.userData.sparkAt=o.hitAt;const armored=o.formation==='Shielded'||catalog[o.name].armor>=6;
    for(let i=0;i<4;i++){const a=i*1.9+o.id;this.dust.push({m:this.mesh(this.layer,this.rock,armored?0xffcf62:0xc15441,o.x+.22*Math.sin(a),(o.y||.6)+i*.06,o.z+.22*Math.cos(a),.035,.11,.035),life:.18});}
   }
   if(this.prefs?.overlay!==false&&o.hitAt!=null&&g.visible&&g.userData.numberAt!==o.hitAt&&s.time-o.hitAt<.2){
    g.userData.numberAt=o.hitAt;const label=document.createElement('span');label.className='hit-number';
    const p=new T.Vector3(o.x,1.45,o.z).project(this.cam);label.textContent='−'+Math.round(o.lastHit);
    label.style.left=(p.x+1)*50+'%';label.style.top=(1-p.y)*50+'%';document.body.append(label);label.addEventListener('animationend',()=>label.remove(),{once:true});
   }
   if(g.userData.border)g.userData.border.visible=!!this.borders;
   commandEffects(this,g,o,s);dressCommander(this,g,o);
   const rig=g.userData.rig;
   if(rig?.toolHammer)showWorkerTool(rig,workerTool(o));
   if(g.userData.lod&&g.visible)animateEstate(rig,s.time+o.id*.6);
   if(rig?.pennant){rig.pennant.scale.x=Math.min(1,(now-g.userData.birth)/650);rig.pennant.rotation.y=.15*Math.sin(now*.006);}
   if(rig?.sails)rig.sails.rotation.z=now*.0018;
   if(rig&&o.aimX!=null)for(let i=0;i<4;i++){
    const archer=rig['archer'+i];if(!archer)continue;
    const aim=s.units.find(u=>u.id===o.archerTargets?.[i]);
    const yaw=Math.atan2((aim?.x??o.aimX)-o.x-archer.position.x,(aim?.z??o.aimZ)-o.z-archer.position.z);
    archer.rotation.y+=Math.atan2(Math.sin(yaw-archer.rotation.y),Math.cos(yaw-archer.rotation.y))*(1-Math.exp(-14*dt));
    const bow=rig['bow'+i];
    if(bow){const draw=Math.max(0,Math.min(1,(.45-o.cool)/.35));bow.scale.z=1+.6*draw;bow.rotation.x=.24*Math.exp(-20*(s.time-(o.firedAt??0)));}
   }
   if(catalog[o.name].kind==='unit'){
    if(!g.userData.slash){const slash=new T.Mesh(new T.RingGeometry(.42,.47,12,1,0,Math.PI*.8),new T.MeshBasicMaterial({color:0xffde9c,transparent:true,side:T.DoubleSide,depthWrite:false}));slash.rotation.x=-Math.PI/2;slash.position.y=.55;slash.visible=false;g.add(slash);g.userData.slash=slash;}
    g.userData.simTime=s.time;
    g.userData.cinematicClip=featured&&shot.elapsed>=(o.bossId?3:.72)?shot.profile.clip:null;
    if(featured||this.prefs?.animation!=='Low'||Math.floor(now/100)!==g.userData.animFrame){
     if(!animateHound(g,o,s.time)&&!animateActor(g,o,s.time,dt,catalog[o.name].speed))blendCombat(g,o,now*.001,dt,catalog[o.name].speed);
     g.userData.animFrame=Math.floor(now/100);}}
   else{const t=Math.min(1,(now-g.userData.birth)/500);sy*=1-.8*Math.exp(-5*t)*Math.cos(t*8);}
   if(g.userData.rig?.astrolabe)g.userData.rig.astrolabe.rotation.y=now*.001;
   if(g.userData.arm){
    const arm=g.userData.arm,elapsed=s.time-(o.firedAt??-100);
    if(o.aimX!=null)g.rotation.y=Math.atan2(o.aimX-o.x,o.aimZ-o.z);
    if(o.name==='Stone Catapult'){
     const swing=elapsed<.18?Math.sin(elapsed/.18*Math.PI/2):Math.exp(-3*(elapsed-.18));
     arm.rotation.x=-.25-THREE.MathUtils.degToRad(110)*swing+.08*Math.sin(24*elapsed)*Math.exp(-4*elapsed);
    }else for(const limb of arm.children)if(limb.name==='limb')limb.rotation.y=limb.userData.side*.45*(1-Math.min(1,Math.max(0,o.cool)/catalog[o.name].period));
   }
   g.scale.set(1,sy,1);if(catalog[o.name].kind==='air')animateAir(this,g,o,s,now);if(catalog[o.name].kind==='ship'){
    const active=o.route.length>0,t=now*.001+(o.id%7),waves=this.prefs?.water!==false;
    const swell=atmosphere.weather==='Rain'?1.75:1;
    g.rotation.y=o.heading;g.rotation.x=waves?.045*swell*Math.sin(t*2.1):0;g.rotation.z=waves?.06*swell*Math.cos(t*1.7):0;
    g.position.y=(o.submerged?-.32:.02)+(waves?.05*swell*Math.sin(t*2):0);
    const recoil=Math.max(0,1-(s.time-(o.firedAt??-100))/.4);
    animateBroadside(g,o,s.time,dt);if(o.name==='Copper War Ship'&&active)g.rotation.x+=.09;
    for(const sail of [rig?.sail0,rig?.sail1,rig?.sail2])if(sail){sail.userData.openHeight??=sail.scale.y;sail.scale.y+=(sail.userData.openHeight*(active?1:.32)-sail.scale.y)*Math.min(1,dt*4);}
    if(o.aim!=null)for(let j=0;j<3;j++){
     const turret=rig?.['turret'+j],barrel=rig?.['barrel'+j];if(!turret||!barrel)continue;
     const yaw=o.aim-g.rotation.y;turret.rotation.y=yaw;barrel.rotation.y=yaw;
     barrel.position.x=turret.position.x+.19*Math.sin(yaw);barrel.position.z=turret.position.z+.19*Math.cos(yaw);
    }
    if(o.firedAt!=null&&g.userData.lastVolley!==o.firedAt&&g.visible&&this.prefs?.effects!=='Low'){
     g.userData.lastVolley=o.firedAt;
     const x=o.x+.45*Math.sin(o.aim),z=o.z+.45*Math.cos(o.aim);
     this.dust.push({m:this.mesh(this.layer,this.rock,0xffc670,x,.4,z,.12,.12,.12),life:.10});
     this.dust.push({m:this.mesh(this.layer,this.rock,0xb1b7b1,x,.4,z,.17,.14,.16),life:.42});
    }
    if(!g.userData.wake){const wake=new T.Group();g.add(wake);for(const side of [-1,1])this.mesh(wake,this.box,0xa7d9d9,side*.28,.015,-.75,.038,.02,.83).rotation.y=-side*.45;g.userData.wake=wake;}
    g.userData.wake.visible=this.prefs?.effects!=='Low'&&waves&&active&&!o.submerged;
   }if(o.rotation)g.rotation.y=o.rotation*Math.PI/2;if(o.campId&&rig?.head)rig.head.rotation.z=.08*Math.sin(now*.004+o.id);if(o.airborne)g.position.y=2.4;if(dDomain(o)==='air')g.position.y=4.5+.18*Math.sin(now*.003);if(o.young)g.scale.multiplyScalar(.65);else if(o.bossId)g.scale.multiplyScalar(1.6);else if(o.hero)g.scale.multiplyScalar(o.avatarUntil>s.time?1.65:1.24);
  }this.armyInstances.end();for(const [id,g] of this.models)if(!ids.has(id)){
   if(playActorClip(g,'Death',dt)){
    const death=g.userData.clips.actions.get('Death');if(death.time<death.getClip().duration)continue;
    g.userData.clips.mixer.stopAllAction();
   }else if(g.userData.rig?.torso||g.userData.rig?.turret){g.userData.death??=now;const t=Math.min(1,(now-g.userData.death)/450);g.rotation.z=t*1.55;g.position.y=-t*.2;if(t<1)continue;}
   this.layer.remove(g);this.models.delete(id);
  }
  for(const g of this.oreGroups){
   applyFinish(g,'ore');
   const ore=g.userData.rig?.crystal0;
   if(!g.userData.discovered&&(!this.visibleCells||this.visibleCells[Math.round(g.position.z)*s.size+Math.round(g.position.x)]))g.userData.discovered=true;g.visible=!!g.userData.discovered;
   if(ore){ore.material.emissive.copy(ore.material.color);ore.material.emissiveIntensity=.14+.19*(1+Math.sin(now*.002+g.position.x));}
  }
  for(const [i,g] of this.foodGroups.entries()){
   const p=s.foodSites[i],animal=p.name==='Deer'||p.name==='Boar';
   const cell=p.z*s.size+p.x;g.visible=!this.visibleCells||!!this.visibleCells[cell];
   if(!g.visible)continue;
   if(animal)poseWildlife(g,p,s.time);
   else g.scale.setScalar(.7+.3*p.remaining/300);
  }
  oreDisplay(this,s,now,menu);renderAirEffects(this,s);
  for(const shot of s.seaShots||[])if(!shot.splashShown&&shot.end-s.time<.12&&this.prefs?.effects!=='Low'){navalImpact(this,shot,s);shot.splashShown=true;}
  const live=new Set();for(const shot of [...(s.shots||[]),...(s.seaShots||[]).filter(p=>p.start<=s.time).map(p=>({...p,kind:p.name,height:p.name==='Submarine'?.02:p.name==='Copper Bomber Ship'?3.5:.85}))]){
   live.add(shot.id);let g=this.projectiles.get(shot.id);
   if(!g&&this.projectilePool.get(shot.kind)?.length){
    g=this.projectilePool.get(shot.kind).pop();g.userData.landed=false;this.layer.add(g);this.projectiles.set(shot.id,g);
   }
   if(!g){g=new T.Group();g.userData.projectileKind=shot.kind;const spell=/Mage|Druid|Warlock|Thor|Thunderbird/.test(shot.kind);if(spell){this.mesh(g,this.rock,0x76cdff,0,0,0,.16,.16,.16);}
    const stone=spell||['Slinger','Armored Tank','Stone Catapult','Copper Bomber Ship','Battleship'].includes(shot.kind);
    this.mesh(g,stone?this.rock:this.box,shot.kind==='Copper Bomber Ship'?0xffa242:stone?0x685c4e:['Gilgamesh','Odin'].includes(shot.kind)?0xffc446:0xa87944,0,0,0,stone?.19:.035,stone?.19:.035,stone?.19:.44);
    if(!stone){this.mesh(g,this.cone,0xc0b595,0,0,.23,.056,.14,.056).rotation.x=Math.PI/2;this.mesh(g,this.box,0xe5ce9e,0,0,-.2,.09,.025,.12);}
    if(shot.kind==='Aircraft Carrier'){this.mesh(g,this.box,0x79989d,0,0,0,.8,.06,.16);this.mesh(g,this.box,0x536f75,0,.04,-.2,.3,.04,.12);}
    if(shot.kind==='Submarine')for(let j=0;j<6;j++)this.mesh(g,this.rock,0xbbebec,0,0,-j*.11,.035,.035,.035);
    const trail=this.mesh(g,this.cone,shot.kind==='Copper Bomber Ship'?0xff8e33:0xf5c779,0,0,-.34,.035,.47,.035);trail.rotation.x=-Math.PI/2;trail.material=trail.material.clone();trail.material.transparent=true;trail.material.opacity=.4;g.userData.trail=trail;
    this.layer.add(g);this.projectiles.set(shot.id,g);
   }
   const p=arc(shot,s.time);const y=shot.kind==='Submarine'?.04:shot.kind==='Aircraft Carrier'?p.y+1.5:p.y;g.position.set(p.x,y,p.z);g.lookAt(p.x+p.dx,y+(shot.kind==='Submarine'?0:p.dy),p.z+p.dz);g.userData.trail.visible=!shot.impact&&this.prefs?.effects!=='Low';
   if(shot.impact&&!g.userData.landed){g.userData.landed=true;const dust=this.mesh(this.layer,this.rock,0xbfa47e,p.x,.14,p.z,.18,.12,.2);this.dust.push({m:dust,life:.24});if(/Catapult|Armored Tank|Mage|Druid|Thunderbird|Thor/.test(shot.kind)){this.shake=now+100;const ring=new T.Mesh(new T.RingGeometry(.3,.38,20),new T.MeshBasicMaterial({color:0xc9ae85,transparent:true,opacity:.6,side:T.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.set(p.x,.05,p.z);this.layer.add(ring);this.dust.push({m:ring,life:.35,ring:true});}}
  }
  for(const [id,g] of this.projectiles)if(!live.has(id)){
   const kind=g.userData.projectileKind;
   if(!this.projectilePool.has(kind))this.projectilePool.set(kind,[]);
   const pool=this.projectilePool.get(kind);
   if(pool.length<32)pool.push(g);else g.userData.trail.material.dispose();
   this.layer.remove(g);this.projectiles.delete(id);
  }
  const obj=[...(s.air||[]),...(s.fleet||[]),...s.units,...s.buildings].find(v=>v.id===selected);this.selection.visible=!!obj&&!menu;if(obj)this.selection.position.set(obj.x,.04,obj.z);
  this.dipBlend=(this.dipBlend||0)+((this.diplomacy?1:0)-(this.dipBlend||0))*(1-Math.exp(-dt*7));
  const blend=menu?0:Math.max(0,Math.min(1,(this.zoom/this.cameraController.limit-.48)/.42));
  const x=menu?s.size*.48:this.focus.x+(s.size/2-this.focus.x)*blend,z=menu?s.size*.46:this.focus.z+(s.size/2-this.focus.z)*blend,a=menu?.48+Math.sin(now*.00008)*.3:.65,zoom=menu?10.7:this.zoom*(1+.35*this.dipBlend),aspect=innerWidth/innerHeight;
  if(s.seaMap){if(!this.sun.target.parent)this.scene.add(this.sun.target);this.sun.target.position.set(x,0,z);this.sun.position.set(x-14,32,z+12);}else{this.sun.target.position.set(0,0,0);this.sun.position.set(-14,32,12);}
  this.cam.position.set(x+27*Math.sin(a),menu?17:25-6*this.dipBlend,z+27*Math.cos(a));this.cam.lookAt(x+(this.shake>now?.045*Math.sin(now):0),0,z);
  const tacticalSpan=9;
  Object.assign(this.cam,{left:-tacticalSpan*aspect,right:tacticalSpan*aspect,top:tacticalSpan,bottom:-tacticalSpan,zoom:tacticalSpan/zoom});
  this.cam.updateProjectionMatrix();
  const night=!menu&&atmosphere.light==='Night',weather=menu?'Clear':atmosphere.weather;
  this.frost.value=weather==='Snow'?1:0;
  this.sun.intensity=this.prefs?.lighting===false?1:menu?1.05:.85+.36*Math.cos(s.time*Math.PI/60);
  this.weatherView.update(this,s,weather,now*.001,night,this.prefs?.effects!=='Low');
  cosmeticTrees(this);cosmeticSky(this);if(this.roads)applyFinish(this.roads,'kingdom');
  this.rubbleView.render(s,this.visibleCells,this.prefs?.effects!=='Low');
  this.screenPixels.value.set(this.r.domElement.width,this.r.domElement.height);
  if(s.seaMap&&this.prefs.reflections!=='Off'&&now-this.reflectionTime>180){
   this.reflectionTime=now;
   this.mirrorCam??=this.cam.clone();const mirror=this.mirrorCam;mirror.copy(this.cam);mirror.position.y*=-1;mirror.up.set(0,-1,0);mirror.lookAt(x,0,z);
   const w=Math.min(this.r.domElement.width,128+this.prefs.memory*96);this.reflectMap.setSize(w,Math.max(1,Math.round(w/aspect)));
   this.waterMeshes.forEach(m=>m.visible=false);this.r.setRenderTarget(this.reflectMap);this.r.render(this.scene,mirror);this.r.setRenderTarget(null);this.waterMeshes.forEach(m=>m.visible=true);
  }
  if(this.cutscenes?.active){
   this.cutscenes.render(this,cam=>this.display.render(this.scene,cam));
   this.strategicMap.draw(this,s,0);
  }else{
   this.display.render(this.scene,this.cam);this.strategicMap.draw(this,s,blend);
  }
 }
}
