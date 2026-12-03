const T=window.THREE;
export function rigNodes(root){
 const rig: Record<string,import("three").Object3D>={};root.traverse(o=>{const key=o.name.split('__').at(-1);if(key)rig[key]=o;});return rig;
}
export class AssetManager {
 manifest;
 loader;
 cache;
 atlases;

 constructor(){
  this.manifest=fetch('/public/assets/models/manifest.json').then(r=>r.json()).catch(()=>({}));
  const draco=new T.DRACOLoader();draco.setDecoderPath('/node_modules/three/examples/js/libs/draco/gltf/');
  this.loader=new T.GLTFLoader().setDRACOLoader(draco);this.cache=new Map();this.atlases=new Map();
 }
 async load(file){
  const {scene}=await this.loader.loadAsync('/public/assets/models/'+file);
  if(file.startsWith('crown/'))scene.traverse(part=>{
   if(!part.isMesh)return;
   const material=part.material,key=material.name+'-'+Boolean(part.isSkinnedMesh);
   if(!this.atlases.has(key)){this.atlases.set(key,material);return;}
   const shared=this.atlases.get(key);
   if(material!==shared){
    for(const texture of new Set(Object.values(material).filter((v): v is import("three").Texture=>v instanceof T.Texture)))texture.dispose();
    material.dispose();part.material=shared;
   }
  });
  return scene;
 }
 async attach(name,group){
  const file=(await this.manifest)[name];if(!file)return;
  if(!this.cache.has(file))this.cache.set(file,this.load(file).catch(()=>null));
  const source=await this.cache.get(file);if(!source||!group.parent)return;
  const mesh=file.startsWith('crown/')?T.SkeletonUtils.clone(source):source.clone(true);
  const nodes=rigNodes(mesh);
  if(nodes.LOD0&&nodes.LOD1&&nodes.LOD2){
   const parent=nodes.LOD0.parent,lod=new T.LOD();
   parent.add(lod);
   for(const [level,distance] of [[nodes.LOD0,0],[nodes.LOD1,35],[nodes.LOD2,70]] as const)lod.addLevel(level,distance);
   group.userData.lod=lod;
  }
  if(group.userData.fallback)group.remove(group.userData.fallback);
  mesh.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true;});
  group.add(mesh);group.userData.rig=nodes;group.userData.imported=true;
 }
}
export function fallbackRig(v,o,color){
 const base=new T.Group(),rig={};
 function joint(name,parent,x,y,z){const j=new T.Group();j.name=name;parent.add(j);j.position.set(x,y,z);rig[name]=j;return j;}
 const root=joint('root',base,0,0,0),mounted=/Knight|Rider|Mars/.test(o.name);
 if(mounted){const mount=joint('mount',root,0,0,0);v.mesh(joint('body',mount,0,.43,0),v.rock,0x624b38,0,0,0,.28,.22,.47);v.mesh(joint('mountHead',mount,0,.67,.32),v.rock,0x795640,0,0,0,.18,.21,.22);
 for(const [i,n] of ['legFL','legFR','legBL','legBR'].entries())v.mesh(joint(n,mount,i%2?.13:-.13,.35,i<2?.24:-.24),v.box,0x564738,0,-.13,0,.09,.3,.09);}
 const pelvis=joint('pelvis',root,0,mounted?.83:.4,0),torso=joint('torso',pelvis,0,0,0);
 v.mesh(torso,v.rock,color,0,.15,0,.24,.26,.17);v.mesh(joint('head',torso,0,.44,0),v.rock,0xdcb28a,0,0,0,.16,.18,.16);
 v.mesh(joint('cape',torso,0,.23,-.12),v.box,color,0,-.14,0,.27,.32,.05);
 for(const [side,sign] of [['L',-1],['R',1]] as const){
  const leg=joint('leg'+side,pelvis,.105*sign,0,0),arm=joint('arm'+side,torso,.2*sign,.26,0);
  v.mesh(leg,v.box,0x675543,0,-.16,0,.13,.32,.14);v.mesh(arm,v.box,color,0,-.11,0,.13,.24,.13);
  const tool=joint(sign===1?'weapon':'shield',arm,0,-.18,.06);v.mesh(tool,v.box,0xc0ab7c,0,0,.09,sign===1?.055:.19,sign===1?.64:.28,.07);
 }return base;
}
