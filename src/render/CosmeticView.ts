import {cosmetics,readCosmetics,type Category} from '../data/cosmetics.ts';

const T=window.THREE;
let equipped:Partial<Record<Category,(typeof cosmetics)[number]>>={};
export let cosmeticRevision=0;
export function selectedCosmetic(group:Category){return equipped[group];}
export function cursorStyle(item){
  const {id,colors}=item;
  const shape=id==='reticle'?'<circle cx="16" cy="16" r="8"/><path d="M16 2v8m0 12v8M2 16h8m12 0h8"/>':
    id==='runic'?'<path d="M4 3l19 13-10 1-4 10zM8 7l5 10"/>':'<path d="M7 16V7q2-3 4 0v6-9q2-3 4 0v9-7q2-3 4 0v8-6q2-3 4 0v12l-5 7h-7L4 18q-1-5 3-2z"/>';
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><g fill="'+(id==='reticle'?'none':colors[0])+'" stroke="'+colors[1]+'" stroke-width="2">'+shape+'</g></svg>';
  return 'url("data:image/svg+xml,'+encodeURIComponent(svg)+'") '+(id==='reticle'?'16 16':'5 5')+', auto';
}
function refresh(){
 const saved=readCosmetics(localStorage);
 equipped=Object.fromEntries(cosmetics.filter(c=>saved.equipped[c.group]===c.id).map(c=>[c.group,c]));
 cosmeticRevision++;
 const root=document.documentElement.style;
 for(const [group,property] of [['hud','--kingdom-hud'],['frame','--portrait-trim'],['cursor','--selection-trim']] as const){
  const item=equipped[group];
  if(item)root.setProperty(property,item.colors[group==='hud'?0:1]);else root.removeProperty(property);
 }
 const hud=equipped.hud;
 if(hud)root.setProperty('--kingdom-hud-trim',hud.colors[1]);else root.removeProperty('--kingdom-hud-trim');
 for(const group of ['hud','frame'])document.documentElement.toggleAttribute('data-cosmetic-'+group,Boolean(equipped[group]));
 if(equipped.cursor){
  root.setProperty('--kingdom-cursor',cursorStyle(equipped.cursor));
 }else root.removeProperty('--kingdom-cursor');
}
refresh();
window.addEventListener('kingdoms-cosmetics',refresh);
window.addEventListener('storage',event=>{if(event.key==='kingdoms.cosmetics.1')refresh();});
const skyColor=new T.Color();
export function cosmeticSky(view){
 const theme=equipped.sky;
 if(!theme)return;
 const level=Math.max(0,Math.min(1,(view.zoom-14)/18));
 view.scene.background.lerp(skyColor.set(theme.colors[0]),level);
 view.scene.fog.color.lerp(skyColor.set(theme.colors[1]),level*.55);
}
const woods=new Set([0x447943,0x598940,0x3e6255,0x496b52]);
export function cosmeticTrees(view){
 if(view.treeCosmeticRevision===cosmeticRevision&&view.treeCosmeticLayer===view.layer)return;
 view.treeCosmeticRevision=cosmeticRevision;view.treeCosmeticLayer=view.layer;
 for(const key of woods){
  const mat=view.materials.get(key);
  if(!mat)continue;
  mat.color.setHex(key).convertSRGBToLinear();
  if(equipped.trees)mat.color.lerp(skyColor.set(equipped.trees.colors[key===0x598940?1:0]).convertSRGBToLinear(),.86);
 }
}

// Cache by the actual source material so different ore meshes keep their own textures.
const finishes=new WeakMap();
export function applyFinish(group,category:'kingdom'|'ore',eligible=true,preview=null){
 const item=preview||(eligible?equipped[category]:null);
 const stamp=(item?.id||'default')+'|'+(group.userData.modelFile||'')+'|'+group.children.length;
 if(group.userData.finishStamp===stamp)return;
 group.userData.finishStamp=stamp;
 function finish(base,trim){
  if(!base?.isMeshStandardMaterial)return base;
  let cache=finishes.get(base);
  if(!cache){cache=new Map();finishes.set(base,cache);}
  const key=item.id+Number(trim);
  if(!cache.has(key)){
   const mat=base.clone();
   mat.color.lerp(new T.Color(item.colors[Number(trim)]).convertSRGBToLinear(),category==='ore'?.72:.58);
   if(category==='ore'){mat.emissive.set(item.colors[1]).convertSRGBToLinear();mat.emissiveIntensity=.14;}
   cache.set(key,mat);
  }
  return cache.get(key);
 }
 group.traverse(mesh=>{
  if(!mesh.isMesh||!item&&!mesh.userData.finishBase)return;
  const base=mesh.userData.finishBase??=mesh.material;
  if(!item){mesh.material=base;return;}
  const trim=/roof|trim|spire|pennant|crystal/i.test(mesh.name);
  mesh.material=Array.isArray(base)?base.map(material=>finish(material,trim)):finish(base,trim);
 });
}
