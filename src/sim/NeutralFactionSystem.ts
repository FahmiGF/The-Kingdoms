import {awardGear} from './EquipmentSystem.ts';
import {clans,guardians,neutralOwner} from '../data/frontier.ts';
import {clearSegment,distance} from './NavGrid.ts';
import {path,advance} from './Pathfinding.ts';
import {navigable,seaPath,sail} from './SeaNavGrid.ts';
import {cue} from './events.ts';
import {weatherHidden,weatherRange} from './WeatherSystem.ts';
// Aethelgard spans five acts. Grand Campaign stage IDs survive era resets.
const predators=new Set(['Frost Wolf','Ash Hound','Wild Mountain Hawk','Feral Ridge Wyvern']);
function campaignStage(s){
 return s.grand?.id??(s.startOptions?.campaign==='grand'?s.startOptions.stage:1+(s.era-1)*3.5);
}
export function campaignWildlife(s,name){
 if(s.mode!=='Campaign'||!predators.has(name))return null;
 const stage=campaignStage(s);
 const progress=Math.max(0,Math.min(1,(stage-1)/14));
 const base=guardians[name];
 return {hp:Math.round(base.hp*(.30+.65*progress)),armor:Math.floor(base.armor*(.20+.80*progress)),
  damage:Math.max(1,Math.round(base.attack*(.22+.73*progress))),speed:base.speed*(.60+.38*progress),
  radius:3+6*progress,period:base.period*(1.55-.55*progress),slow:.4+1.2*progress,regen:1+5*progress};
}
function tunePredator(s,u){
 const profile=campaignWildlife(s,u.name);
 if(profile&&profile.hp!==u.wildlifeMaxHP){
  // Preserve existing wounds when loading a previous release or advancing an act.
  const fraction=Math.max(0,Math.min(1,u.hp/(u.wildlifeMaxHP||guardians[u.name].hp)));
  u.wildlifeMaxHP=profile.hp;u.wildlifeArmor=profile.armor;u.hp=profile.hp*fraction;
 }
 return profile;
}
export function placeGuardianCamp(s,site,clan,spawn){
 const sea=clan[0]==='Black-Sail Sea Corsairs';
 const spots=[];
 for(let z=site.z-3;z<=site.z+3;z++)for(let x=site.x-3;x<=site.x+3;x++){
  const p={x,z};
  if(x<1||z<1||x>=s.size-1||z>=s.size-1)continue;
  if((sea?navigable(s,{name:'Corsair Skiff'},x,z):clearSegment(s,clan[0],p,p))&&!s.units.some(u=>distance(p,u)<.65)&&distance(p,site)>.5)spots.push(p);
 }
 spots.sort((a,b)=>distance(a,site)-distance(b,site));
 if(!spots.length)return;
 const camp={id:s.next++,name:clan[0],x:site.x,z:site.z,ids:[],cleared:false};
 const wolfLimit=s.mode==='Campaign'?Math.min(3,Math.ceil(campaignStage(s)/5)):Infinity;
 let wolves=0;
 for(const [j,name] of clan[2].entries()){
  if(name==='Frost Wolf'&&++wolves>wolfLimit)continue;
  const p=spots[j];
  if(!p)break;
  const u=spawn(s,name,p.x,p.z,clan[0]);u.campId=camp.id;tunePredator(s,u);u.guardPost=p;camp.ids.push(u.id);
 }
 site.campId=camp.id;s.camps.push(camp);
}
export function seedCamps(s,density,spawn){
 s.camps=[];
 if(!s.saga&&!['Sandbox','Endless','Wave Defense'].includes(s.mode)||density==='Off')return;
 const home=s.buildings.find(b=>b.id===s.primaryHall);
 const possible=clans.filter(c=>s.seaMap||c[0]!==clans[4][0]);
 const limit=density==='Low'?1:density==='Dense'?possible.length*2:possible.length;
 const used=new Set(s.veins.map(v=>v.x+','+v.z));
 const halls=s.buildings.filter(b=>b.name==='Town Hall');
 for(let i=0;i<limit;i++){
  const clan=possible[i%possible.length],sea=clan===clans[4];
  const sites=s.veins.filter(v=>v.metal===clan[1]&&!s.camps.some(c=>distance(v,c)<3)).sort((a,b)=>distance(home,b)-distance(home,a));
  const coast=p=>!sea||[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dz])=>navigable(s,{name:'Corsair Skiff'},p.x+dx,p.z+dz));
  const distant=p=>halls.every(h=>distance(p,h)>8)&&s.camps.every(c=>distance(p,c)>=5);
  let site=sites.find(v=>distant(v)&&coast(v));
  if(!site){
   let score=-Infinity;
   for(let z=2;z<s.size-2;z+=2)for(let x=2;x<s.size-2;x+=2){const p={x,z};if(used.has(x+','+z)||!clearSegment(s,clan[0],p,p)||!distant(p)||!coast(p))continue;
    const rank=Math.min(...[...halls,...s.camps].map(c=>distance(c,p)))+Math.sin(i+x*17+z*31);if(rank>score){score=rank;site=p;}}
   if(site){Object.assign(site,{metal:clan[1],remaining:2000,capacity:2000});used.add(site.x+','+site.z);s.veins.push(site);}
  }
  if(!site)continue;
  placeGuardianCamp(s,site,clan,spawn);
 }
}
function route(s,u,camp,goal){
 const p={x:Math.round(goal.x),z:Math.round(goal.z)},domain=guardians[u.name].domain;
 if(distance(p,camp)>10)return [];
 const r=domain==='air'?[p]:domain==='sea'?seaPath(s,u,p):path(s,u.owner,u,p);
 return r?.every(v=>distance(v,camp)<=10)?r:[];
}
export function guardianTick(s,dt,hit,spawn,xp){
 for(const camp of s.camps||[]){
  if(camp.cleared)continue;
  const party=s.units.filter(u=>u.campId===camp.id&&u.hp>0);
  if(!party.length){camp.cleared=true;if(camp.lastAttacker&&camp.lastAttacker!==s.faction)continue;const [, , ,stock,rp,experience]=clans.find(c=>c[0]===camp.name);
   for(const [k,n] of Object.entries(stock))s.stock[k]+=n;s.rp+=rp;
   for(const u of s.units)if(u.owner===s.faction&&u.hero&&distance(u,camp)<=12)xp(s,u,experience);
   if(camp.name===clans[2][0]&&!s.relics.includes('Scout Map'))s.relics.push('Scout Map');
   if(camp.name===clans[0][0]&&s.seed%2===0)spawn(s,'Tamed Wolf Scout',camp.x,camp.z,s.faction);
   awardGear(s,1);s.news=camp.name+' camp cleared';continue;
  }
  const radius=camp.name===clans[2][0]?6:camp.name===clans[1][0]?8:10;
  const threats=[...s.units,...s.air,...(s.fleet||[])].filter(v=>!neutralOwner(v.owner)&&v.hp>0&&distance(v,camp)<=radius&&!weatherHidden(s,v,camp.name));
  if(threats.length&&!camp.alert){camp.alert=true;if(camp.name===clans[0][0])cue(s,'howl');}else if(!threats.length)camp.alert=false;
  for(const u of party){if(u.stunnedUntil>s.time)continue;const d=guardians[u.name],wild=tunePredator(s,u);u.cool-=dt;const prey=camp.name==='Black-Sail Sea Corsairs'?threats.filter(v=>v.trade&&!v.captain):[];
   const candidates=wild?threats.filter(v=>distance(v,camp)<=wild.radius):prey.length?prey:threats;
   const target=candidates.reduce((best,v)=>!best||distance(u,v)<distance(u,best)?v:best,null);
   if(target){u.engaged=true;u.returningHome=false;}
   else{
    if(u.engaged){u.engaged=false;u.returningHome=true;u.campReplan=0;u.route=[];}
    if(!(u.hitAt+2>s.time))u.hp=Math.min(wild?.hp??d.hp,u.hp+(wild?.regen??15)*dt);
   }
   if(target&&distance(u,target)<=weatherRange(s,u,d.range)&&(d.domain==='air'||clearSegment(s,u.owner,u,target))){
    u.route=[];if(u.cool<=0){if(u.name==='Frost Wolf')target.wolfSlow=Math.max(target.wolfSlow??0,s.time+(wild?.slow??2));
     if(u.name==='Torch Raider')target.scorchedUntil=s.time+3;
     hit(s,target,wild?.damage??d.attack,u);if(u.name==='Feral Ridge Wyvern')for(const other of threats)if(other!==target&&distance(target,other)<2)hit(s,other,(wild?.damage??d.attack)*.5,u,true);u.cool=wild?.period??d.period;u.strikeAt=s.time;u.strikeX=target.x;u.strikeZ=target.z;}continue;
   }
   if(s.time>=(u.campReplan||0)){u.campReplan=s.time+1.5;
    const angle=u.id+s.time*.17,r=wild?wild.radius*.8:u.name==='Frost Wolf'?9:3;
    const patrol={x:camp.x+r*Math.cos(angle),z:camp.z+r*Math.sin(angle)};
    const home=u.guardPost||camp;
    if(u.returningHome&&distance(u,home)<1)u.returningHome=false;
    u.route=route(s,u,camp,target||(u.returningHome?home:camp.name===clans[2][0]?u:patrol));
   }
   if(!u.route.length)continue;
   const speed=wild?.speed??d.speed;
   if(d.domain==='land')advance(s,u,dt,speed*(u.cycloneUntil>s.time?.4:1));
   else if(d.domain==='sea')sail(s,u,d.speed*dt);
   else{const p=u.route[0],len=distance(p,u),step=Math.min(speed*dt,len);if(len){u.x+=(p.x-u.x)*step/len;u.z+=(p.z-u.z)*step/len;}if(step===len)u.route.shift();}
  }
 }
}
