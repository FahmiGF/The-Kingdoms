import {accrue} from './ProductionSystem.ts';
import {mood} from './HappinessSystem.ts';
import {catalog} from '../data/buildings.ts';
import {branches,industry,supernatural} from '../data/frontier.ts';
import {distance} from './NavGrid.ts';
export function branchReady(s,name){
 return s.branchUnlocks?.includes(name)||s.buildings.some(b=>b.owner===s.faction&&b.name===name&&b.hp>0&&!b.ready);
}
export function availableIndustry(s,d){
 if(d.summoned||d.upgrade||d.magicOnly&&!supernatural(s.faction))return false;
 return s.free||!d.parent||s.buildings.some(b=>b.owner===s.faction&&!b.ready&&b.name===d.parent);
}
export function deposit(s,d,x,z){
 const range=d.name==='Copper Smelter & Wireworks'?2:0;
 return s.veins.find(v=>v.metal===d.metal&&Math.hypot(v.x-x,v.z-z)<=range&&(v.remaining??1500)>0&&(!v.campId||s.camps?.some(c=>c.id===v.campId&&c.cleared)));
}
export function evolve(s,id,name){
 const d=industry[name],b=s.buildings.find(b=>b.id===id);
 if(!b||b.owner!==s.faction||b.ready||b.name!=='Arrow Tower'||!d?.upgrade)return 'Select a completed friendly Arrow Tower';
 if(!branchReady(s,d.requires))return 'Requires '+d.requires;
 if(!s.free&&Object.entries<number>(d.cost).some(([k,n])=>s.stock[k]<n))return 'Insufficient materials';
 if(!s.free)for(const [k,n] of Object.entries<number>(d.cost))s.stock[k]-=n;
 b.hp=d.hp*Math.min(1,b.hp/b.maxHP);b.maxHP=d.hp;b.name=name;s.navVersion++;return name+' operational';
}
export const protectedByShield=(s,v)=>s.buildings.some(b=>b.name==='Shield Tower'&&!b.ready&&b.owner===v.owner&&distance(b,v)<=6);
export function industryTick(s,dt){
 const friendly=s.buildings.filter(b=>b.owner===s.faction&&!b.ready);
 if(!friendly.some(b=>industry[b.name])&&!friendly.some(b=>b.poweredGrid))return;
 const plants=friendly.filter(b=>b.name==='Coal-Fired Power Plant'&&!b.ready&&b.owner===s.faction);
 for(const p of plants){p.powered=s.stock.C>=dt;if(p.powered)s.stock.C-=dt;}
 for(const b of friendly){
  const family=branches.find(v=>v.factory===b.name||v.shrine===b.name);
  if(family&&!(s.branchUnlocks||=[]).includes(b.name))s.branchUnlocks.push(b.name);
  b.poweredGrid=(b.name==='Research Center'||industry[b.name]||['mine','airfield','harbor'].includes(catalog[b.name].kind))&&plants.some(p=>p.powered&&distance(b,p)<=8);
  if(b.name==='Bronze Casting Foundry'&&!deposit(s,industry[b.name],b.x,b.z)&&s.stock.Cu>=4&&s.stock.C>=2&&s.time>=(b.nextAlloy||0)){
   s.stock.Cu-=4;s.stock.C-=2;accrue(s,b,'Bz',4*mood(s.happiness).output);const coke=friendly.some(p=>p.name==='Coal Pit & Coking Plant'&&distance(b,p)<=6);b.nextAlloy=s.time+4/(b.poweredGrid?1.25:1)/(coke?1.2:1);
  }
  if(b.name==='Copper Smelter & Wireworks'&&deposit(s,industry[b.name],b.x,b.z)&&s.time>=(b.nextWire||0)){s.wiring=(s.wiring||0)+1;b.nextWire=s.time+6;}
 }
}
