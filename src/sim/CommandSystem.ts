import {court} from './DiplomacyEngine.ts';
import {maxHealth} from './EquipmentSystem.ts';
import {leaders} from '../data/heroes.ts';
import {built,generals} from '../data/command.ts';
import {catalog} from '../data/buildings.ts';
import {clearSegment,distance} from './NavGrid.ts';
import {path} from './Pathfinding.ts';
import {cue} from './events.ts';

export function chooseLeader(s,name,spawn,progress){
 const leader=leaders.find(h=>h.name===name),hall=s.buildings.find(b=>b.owner===s.faction&&!b.ready&&b.name==='Town Hall');
 if(!leader||!hall||s.lead)return 'A founding commander can be appointed once per kingdom';
 if(!leader.active&&!s.free&&!s.seen.includes(name))return 'Discover this hero first';
 let unit=s.units.find(u=>u.owner===s.faction&&u.name===name&&u.hero);
 if(!unit){
  const cap=s.tech.includes('Immortal Vanguard')?3:s.era>=3&&s.tech.includes('Hall of Generals')||s.tech.includes('Pantheon Hall')?2:1;
  if([...s.units,...[...(s.fleet||[]),...s.air].flatMap(v=>v.passengers)].filter(v=>v.owner===s.faction&&v.hero).length+s.fallenHeroes.length+s.heroQuests.length>=cap)return 'Hero cap reached';
  if([...(s.fleet||[]),...s.air].some(v=>v.passengers?.some(p=>p.name===name))||[...s.heroQuests,...s.fallenHeroes].some(p=>p.unit.name===name))return 'Commander is away from the kingdom';
  const spot=[[0,1],[1,0],[-1,0],[0,-1],[2,1]].map(([dx,dz])=>({x:hall.x+dx,z:hall.z+dz})).find(p=>clearSegment(s,s.faction,p,p)&&!s.units.some(v=>distance(v,p)<.55));
  if(!spot)return 'Clear a tile near the Town Hall';
  unit=spawn(s,name,spot.x,spot.z,s.faction);unit.hero=progress();unit.hp=maxHealth(unit);
 }
 s.lead=name;if(!s.seen.includes(name))s.seen.push(name);
 if(name==='Saladin'){
  court(s).trust=100;
  for(const f in s.relations)if(f!==s.faction)s.relations[f]=Math.min(100,s.relations[f]+25);
 }
 if(name==='Admiral Yi Sun-sin')for(const ship of s.fleet||[])if(ship.owner===s.faction){ship.hull=1.2;ship.hp*=1.2;}
 if(name==='Trần Hưng Đạo')for(const b of s.buildings)if(b.owner===s.faction&&/Wall|Gate|Sea Fortress|Spike Moat/.test(b.name)){b.hp*=1.3;b.maxHP*=1.3;}
 cue(s,'callout');return name+' appointed';
}
export function generalCast(s,u,spawn){
 const d=generals.find(g=>g.name===u.name);if(!d)return null;
 const near=[...s.units,...(s.fleet||[]),...s.air,...s.buildings].filter(v=>v.owner===u.owner&&distance(v,u)<=9);
 switch(d.name){
 case 'Admiral Yi Sun-sin':{
  const ships=near.filter(v=>catalog[v.name].kind==='ship');
  ships.forEach((v,i)=>{v.craneUntil=s.time+12;v.craneStation={x:u.x+4*Math.cos(Math.PI*(i+.5)/ships.length),z:u.z+4*Math.sin(Math.PI*(i+.5)/ships.length)};});break;}
 case 'Sun Tzu':s.reconUntil=s.time+10;break;
 case 'Gajah Mada':for(const v of [...s.units,...(s.fleet||[])])if(v.owner===u.owner)v.oathUntil=s.time+12;break;
 case 'Oda Nobunaga':s.volleyUntil=s.time+8;break;
 case 'Takeda Shingen':s.battleStance=({Wind:'Fire',Fire:'Mountain',Mountain:'Wind'})[s.battleStance]||'Wind';break;
 case 'Genghis Khan':for(const v of [...s.units,...s.air])if(v.owner===u.owner)v.hordeUntil=s.time+12;
  for(const dx of [-1,1]){const p={x:Math.round(u.x)+dx,z:Math.round(u.z)};if(clearSegment(s,u.owner,p,p))spawn(s,'Horse Archer',p.x,p.z,u.owner).expires=s.time+16;}break;
 case 'Trần Hưng Đạo':{const spots=[];for(let z=Math.max(0,Math.round(u.z)-5);z<=Math.min(s.size-1,u.z+5);z++)for(let x=Math.max(0,Math.round(u.x)-5);x<=Math.min(s.size-1,u.x+5);x++)if(s.roads[x+','+z]?.tier||s.seaGrid?.[z*s.size+x]==='s')spots.push({x,z});
  spots.sort((a,b)=>distance(u,a)-distance(u,b));if(!spots.length)return 'Move near a road or shallow water';s.stakes={...spots[0],owner:u.owner,end:s.time+45};break;}
 case 'Zhuge Liang':s.windCallUntil=s.time+12;break;
 case 'Saladin':
  for(const v of near){
   if(catalog[v.name].kind!=='unit'||v.hp<=0)continue;
   const maxHP=maxHealth(v);
   v.hp=Math.min(maxHP,v.hp+maxHP*.25);v.burn=0;v.fireProof=s.time+8;
  }
  break;
 case 'Shivaji Bhonsle':for(const v of near)if(['unit','ship'].includes(catalog[v.name].kind))v.hiddenUntil=s.time+8;break;
 }
 u.castAt=s.time;u.hero.readyAt=s.time+(d.name==='Takeda Shingen'?4:35);cue(s,'callout');return d.active;
}
export function supportTick(s,dt){
 for(const u of s.units){
  if(u.name==='Field Medic'||u.name==='Sapper'){
   if(u.name==='Sapper')for(let z=Math.round(u.z)-2;z<=u.z+2;z++)for(let x=Math.round(u.x)-2;x<=u.x+2;x++){
    const r=s.roads[x+','+z];const max=r?.tier*100*(u.owner==='Dwarves'&&r?.tier===2?1.25:1);if(r?.tier&&r.hp>0&&r.hp<max)r.hp=Math.min(max,r.hp+18*dt);
   }
   const heal=u.name==='Field Medic',targets=heal?s.units:s.buildings;
   for(const v of targets)if(v.owner===u.owner&&distance(v,u)<=2.8&&(heal||/Wall|Gate|Ballista|Catapult/.test(v.name))){
    const max=v.maxHP||maxHealth(v);
    if(v.hp>0&&v.hp<max)v.hp=Math.min(max,v.hp+(heal?14:18)*dt);
    if(heal){v.fireProof=s.time+(s.tech.includes('Field Medic Antidotes')?4:.25);v.burn=0;}
   }
  }
  if(u.name==='Field Medic'&&!u.goal&&!u.route.length&&!u.formation&&s.time>=(u.nextTriage||0)){
   u.nextTriage=s.time+2;const patient=s.units.filter(v=>v.owner===u.owner&&v.hp<catalog[v.name].hp&&distance(u,v)>2&&distance(u,v)<=9).sort((a,b)=>distance(a,u)-distance(b,u))[0];
   if(patient)u.route=path(s,u.owner,u,patient)||[];
  }
  if(u.name==='Standard Bearer'){let active=false;for(const v of s.units)if(v.owner===u.owner&&v.formation&&distance(u,v)<5){v.standardUntil=s.time+.5;active=true;}if(active&&!u.playingDrum)cue(s,'drum');u.playingDrum=active;}
 }
 if(s.stakes){const trap=s.stakes,enemy=[...s.units,...(s.fleet||[])].find(v=>v.owner!==trap.owner&&(catalog[v.name].kind==='ship'||/Rider|Knight|Lancer|Horse/.test(v.name))&&distance(v,trap)<1.3);
  if(enemy){enemy.stunnedUntil=s.time+4;enemy.hp=Math.max(1,enemy.hp-150);}if(enemy||s.time>=trap.end)delete s.stakes;}
 if(built(s,'Metallurgy Alloy Foundry')&&s.stock.Cu>=10&&s.stock.T>=5&&s.time>=(s.nextAlloy||0)){s.stock.Cu-=10;s.stock.T-=5;s.stock.Bz+=10;s.nextAlloy=s.time+6;}
}
