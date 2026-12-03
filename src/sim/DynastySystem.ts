import {skillNodes,professions} from '../data/SkillTree.ts';
import {maxHealth} from './EquipmentSystem.ts';

export function house(s){
  return s.house??={next:3,nobles:[
    {id:1,name:'Rowan',traits:['Resolute','Patient'],profession:'General',parents:[]},
    {id:2,name:'Elian',traits:['Curious','Eloquent'],profession:'Envoy',parents:[]}
  ]};
}
export function appoint(s,id,profession){
  const noble=house(s).nobles.find(n=>n.id===id);
  if(!noble||!professions.includes(profession))return false;
  noble.profession=profession;return true;
}
export function marry(s,a,b){
  const nobles=house(s).nobles,p=nobles.find(n=>n.id===a),q=nobles.find(n=>n.id===b);
  if(!p||!q||p===q||p.spouse||q.spouse)return false;
  const ancestors=n=>{const ids=new Set([n.id]);for(const id of ids)for(const parent of nobles.find(u=>u.id===id)?.parents||[])ids.add(parent);return ids;};
  const first=ancestors(p);if([...ancestors(q)].some(id=>first.has(id)))return false;
  p.spouse=b;q.spouse=a;return true;
}
export function heir(s,id){
  const family=house(s),p=family.nobles.find(n=>n.id===id),q=family.nobles.find(n=>n.id===p?.spouse);
  if(!p||!q||q.spouse!==id||family.nobles.some(n=>n.parents.includes(id)))return null;
  const num=family.next++,traits=[...new Set([p.traits[num%p.traits.length],q.traits[num%q.traits.length]])];
  const child={id:num,name:'Heir '+num,traits,profession:num%2?p.profession:q.profession,parents:[id,q.id]};
  family.nobles.push(child);return child;
}
export function learned(u,id){return id==='rally'||!!u?.hero?.houseSkills?.includes(id);}
export function learn(u,id){
  const node=skillNodes.find(n=>n.id===id);
  if(!u?.hero||!node||learned(u,id)||u.hero.level<node.level||u.hero.skills<1)return false;
  if(node.shape==='choice'&&u.hero.houseSkills?.some(n=>skillNodes.find(v=>v.id===n)?.shape==='choice'))return false;
  u.hero.skills--; (u.hero.houseSkills??=[]).push(id);return true;
}
export function bindSkill(u,id,slot){
  const node=skillNodes.find(n=>n.id===id);
  if(!u?.hero||!node||!learned(u,id)||!Number.isInteger(slot)||slot<0||slot>3||
    !(slot===3?node.shape==='ultimate':node.shape==='active'))return false;
  const bar=u.hero.bar??=[null,null,null,null];
  for(let i=0;i<4;i++)if(bar[i]===id)bar[i]=null;
  bar[slot]=id;return true;
}
export function castBound(s,u,slot){
  const node=skillNodes.find(n=>n.id===u?.hero?.bar?.[slot]);
  if(!node||u.owner!==s.faction||!learned(u,node.id))return 'Select a learned skill';
  const cooldown=u.hero.cooldowns??={};if((cooldown[node.id]||0)>s.time)return 'Ability is cooling down';
  const allies=s.units.filter(a=>a.owner===u.owner&&Math.hypot(a.x-u.x,a.z-u.z)<=5);
  if(node.id==='rally')for(const a of allies)a.hp=Math.min(maxHealth(a),a.hp+15);
  if(node.id==='charge')u.windUntil=s.time+6;
  if(node.id==='renew')u.hp=Math.min(maxHealth(u),u.hp+40);
  if(node.id==='volley')for(const a of allies)a.cool=Math.min(a.cool,.1),a.volleyHaste=s.time+6;
  if(node.id==='oath')for(const a of allies)a.rageUntil=s.time+10;
  cooldown[node.id]=s.time+node.cooldown;return node.name;
}
