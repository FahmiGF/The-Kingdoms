import {decorations} from '../data/decorations.ts';
export function mood(value){
 if(value>80)return {face:'😊',color:'#2ecc71',output:1.1};
 if(value<65)return {face:'😟',color:'#e74c3c',output:.85};
 return {face:'😐',color:'#f1c40f',output:1};
}
import {attribute} from './EquipmentSystem.ts';
export function townHappiness(s){
 const owned=s.buildings.filter(b=>b.owner===s.faction&&!b.ready&&b.hp>0);
 const counts=new Map();
 let score=70+({None:10,Low:5,Normal:0,Heavy:-28}[s.tax]??0)+({Half:-15,Normal:0,Double:12}[s.rations]??0);
 for(const b of owned){
  const count=counts.get(b.name)||0;counts.set(b.name,count+1);
  if(decorations[b.name])score+=decorations[b.name].mood/(1+count*.5);
  if(!count&&b.name==='Moonbloom Conservatory')score+=5;
  if(!count&&['Tavern','Amphitheater','Cow Farm'].includes(b.name))score+=b.name==='Cow Farm'?5:8;
  if(b.name==='Orchard & Bakery'&&owned.some(h=>['Hut','Goblin Den'].includes(h.name)&&Math.hypot(h.x-b.x,h.z-b.z)<=6))score+=8/(1+count);
  score+=4*(b.exhibits?.length||0);
 }
 score+=s.units.filter(u=>u.owner===s.faction).reduce((n,u)=>n+attribute(u,'CHA')+(u.name==='Amaterasu'?15:0),0);
 score+=(s.stock.F>250?4:0)+(s.age==='Golden'?10:0)-(s.lastDamageTime!=null&&s.time-s.lastDamageTime<12?6:0);
 return Math.round(Math.max(0,Math.min(100,score)));
}
