import {selectedCosmetic} from './CosmeticView.ts';
import {teamColor} from '../ui/Accessibility.ts';
import {factions} from '../data/factions.ts';

const T=window.THREE;
const crownMask='/public/assets/models/crown/jersey-mask.png';
const masks=new Map<string,import('three').Texture>();
const variants=new WeakMap<import('three').Material,Map<string,import('three').Material>>();

function region(material,part){
 const declared=material.userData.jerseyMask;
 if(declared==='atlas'||material.name.startsWith('Etched atlas'))return crownMask;
 if(declared==='primary'||declared==='trim'||typeof declared==='string'&&declared.startsWith('/public/assets/models/'))return declared;
 const name=part.name.split('__').pop().replace(/\.\d+$/,'').toLowerCase();
 if(/^(Livery|Kingdom livery|Harbor teal)$/.test(material.name)||/^(archer\d+|cape|pennant\d*|sail\d*|fin|feather)$/.test(name))return 'primary';
 if(/^(guard\d+|stabilizer|helmet\d*)$/.test(name))return 'trim';
 return '';
}

function maskTexture(url){
 if(!masks.has(url)){
  const texture=new T.TextureLoader().load(url);
  texture.flipY=false;
  texture.encoding=T.LinearEncoding;
  texture.generateMipmaps=false;
  texture.magFilter=texture.minFilter=T.NearestFilter;
  masks.set(url,texture);
 }
 return masks.get(url);
}

function variant(original,part,owner,personal,preview=null){
 const area=region(original,part);
 if(!area||!Object.hasOwn(factions,owner))return original;
 let cache=variants.get(original);
 if(!cache){cache=new Map();variants.set(original,cache);}
 const skin=preview||(personal?selectedCosmetic('jersey'):null);
 const key=teamColor(owner)+'|'+area+'|'+(skin?.id||'');
 if(cache.has(key))return cache.get(key);
 const mat=original.clone(),palette=new T.Color(skin?.colors[0]||teamColor(owner)).convertSRGBToLinear();
 const trim=skin?new T.Color(skin.colors[1]).convertSRGBToLinear():palette.clone().lerp(new T.Color(0xffe6a4).convertSRGBToLinear(),.65);
 const mapped=area!=='primary'&&area!=='trim';
 const mask=mapped?maskTexture(area):null;
 mat.customProgramCacheKey=()=>mapped?'jersey-uv-v1':'jersey-solid-v1';
 mat.onBeforeCompile=shader=>{
  shader.uniforms.jerseyPrimary={value:palette};
  shader.uniforms.jerseyTrim={value:trim};
  let declarations='uniform vec3 jerseyPrimary, jerseyTrim;\n';
  let sample='jerseyRegion';
  if(mapped){
   shader.uniforms.jerseyMask={value:mask};
   shader.vertexShader='varying vec2 vJerseyUv;\n'+shader.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvJerseyUv = uv;');
   declarations+='varying vec2 vJerseyUv; uniform sampler2D jerseyMask;\n';
   sample='texture2D(jerseyMask, vJerseyUv).r';
  }else{
   declarations+='uniform float jerseyRegion;\n';
   shader.uniforms.jerseyRegion={value:area==='primary'?1:.5};
  }
  shader.fragmentShader=declarations+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   float factionRegion = ${sample};
   if (factionRegion > 0.25) {
    float weave = 0.48 + 0.76 * dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
    diffuseColor.rgb = weave * (factionRegion > 0.75 ? jerseyPrimary : jerseyTrim);
   }`);
 };
 cache.set(key,mat);return mat;
}

/** Shared geometry, maps and shader programs survive capture and faction changes. */
export function setJerseyTeam(group,owner){
 group.userData.jerseyOwner=owner;
 for(const part of group.userData.jerseyParts||[]){
  const original=part.userData.jerseyOriginal;
  const finish=m=>variant(m,part,owner,group.userData.personalSkin,group.userData.previewSkin);
  part.material=Array.isArray(original)?original.map(finish):finish(original);
 }
}

export function bindJersey(group,model){
 const parts=[];
 model.traverse(part=>{
  if(!part.isMesh)return;
  const materials=Array.isArray(part.material)?part.material:[part.material];
  if(materials.some(m=>region(m,part))){
   part.userData.jerseyOriginal=part.material;
   parts.push(part);
  }
 });
 group.userData.jerseyParts=parts;
 setJerseyTeam(group,group.userData.jerseyOwner);
}
