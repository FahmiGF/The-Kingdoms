import {admiral,gearIcons,rarities} from '../data/equipment.ts';
import {loadout} from '../sim/EquipmentSystem.ts';

export function dressCommander(valley,group,unit){
 if(!unit.hero||!group.visible)return;
 const tiers=loadout(unit),signature=tiers.join('-'),rig=group.userData.rig;
 if(!rig)return;
 let outfit=group.userData.attire;
 if(outfit?.rig!==rig){
  if(outfit)for(const part of outfit.parts)part.parent?.remove(part);
  const weapon=new THREE.Group(),attire=new THREE.Group(),trim=new THREE.Group();
  (rig.weapon||rig.armR||group).add(weapon);
  (rig.torso||group).add(attire);(rig.torso||group).add(trim);
  if(!rig.weapon&&!rig.armR)weapon.position.set(.24,.55,0);
  weapon.scale.setScalar(.46);
  valley.assets.attach(gearIcons(unit.name)[0],weapon);
  if(!rig.torso){attire.position.y=.6;trim.position.y=.6;}
  const belt=valley.mesh(trim,valley.box,0xb2a485,0,.06,0,.38,.045,.24);
  const cape=valley.mesh(attire,valley.box,0xdaa837,0,.03,-.17,.36,.44,.035);
  const glow=valley.mesh(weapon,valley.rock,0xe5d9b3,0,.22,0,.07,.12,.07);
  group.userData.attire=outfit={rig,parts:[weapon,attire,trim],belt,cape,glow};
 }
 if(outfit.signature===signature)return;
 outfit.signature=signature;
 const tint=tier=>new THREE.Color(rarities[tier].color).convertSRGBToLinear();
 const material=tier=>{
  const key='gear-'+tier;
  if(!valley.materials.has(key))valley.materials.set(key,new THREE.MeshStandardMaterial({color:tint(tier),metalness:.72,roughness:.32,emissive:tint(tier),emissiveIntensity:tier*.18}));
  return valley.materials.get(key);
 };
 const armorTier=tiers[unit.name===admiral?3:2];
 outfit.belt.material=material(armorTier);outfit.glow.material=material(tiers[0]);
 outfit.glow.visible=tiers[0]>0;outfit.cape.visible=armorTier===4;
}
