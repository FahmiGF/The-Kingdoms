import {politicalTick} from './DiplomacyEngine.ts';
import {catalog,factions} from '../data/buildings.ts';
import {built} from '../data/command.ts';
import {path,clearSegment} from './Pathfinding.ts';
import {seaPath,navigable,neighbors} from './SeaNavGrid.ts';
import {airVisible} from './AirNavLayer.ts';
import {visibleShip} from './NavalSystem.ts';
const assets=s=>[...s.units,...s.buildings,...(s.air||[]),...(s.fleet||[])];
export function participants(s){return [...new Set([s.faction,...(s.participants||[]),...assets(s).map(v=>v.owner)])].filter(f=>Object.hasOwn(factions,f));}
export function travelerRoute(s,guild){
 const start=neighbors(guild).find(p=>clearSegment(s,s.faction,p,p));if(!start)return [];
 for(const b of s.buildings.filter(b=>b.owner!==s.faction&&b.name==='Town Hall'&&!s.contacts?.includes(b.owner))){
  for(const goal of neighbors(b)){const route=path(s,s.faction,start,goal);if(route)return [start,...route];}
 }return [];
}
export function travelerScouts(s){
 return s.trips.filter(t=>t.scoutPath?.length&&t.end>s.time).map(t=>{
  const progress=Math.max(0,Math.min(1,(s.time-t.start)/(t.end-t.start))),i=Math.floor((1-Math.abs(2*progress-1))*(t.scoutPath.length-1));
  return {...t.scoutPath[i],name:'Traveler',owner:s.faction};
 });
}
export function recon(s){
 const all=assets(s);s.contacts??=[];s.participants=participants(s);
 const eyes=[...all.filter(u=>u.owner===s.faction&&!u.ready),...travelerScouts(s)];
 for(const u of all){if(!Object.hasOwn(factions,u.owner)||u.owner===s.faction||s.contacts.includes(u.owner)||!airVisible(s,u,s.faction)||u.submerged&&!visibleShip(s,u,s.faction))continue;
 if(eyes.some(a=>Math.hypot(u.x-a.x,u.z-a.z)<=({Prospector:10,'Swift Leather Owl':14,'Radar & Early-Warning Outpost':18,'Town Hall':8}[a.name]||5))){s.contacts.push(u.owner);if(!s.seen.includes(u.owner))s.seen.push(u.owner);}
 }
}
export function ranks(s){const power=Object.fromEntries(participants(s).map(f=>[f,0]));
 for(const u of assets(s)){const d=catalog[u.name];if(!Object.hasOwn(power,u.owner))continue;power[u.owner]+=Math.max(0,u.hp)*(1+(d.attack||0)/20);}
 return Object.keys(power).sort((a,b)=>power[b]-power[a]||a.localeCompare(b)).map((f,i)=>({f,rank:i+1,power:power[f]}));
}
export function treatyBlock(s,f,type){
 if(!s.contacts?.includes(f))return 'Establish first contact through exploration';
 if(s.treaties[f]===type)return 'Treaty already in force';
 const legion=s.faction==='Undead Legion'||f==='Undead Legion';
 if(legion&&!['War','Neutral'].includes(type)&&!(type==='Pact'&&['Spirits','Demons'].includes(s.faction==='Undead Legion'?f:s.faction)))return 'The Legion accepts only dark pacts or spirit truces';
 if(f==='Dwarves'&&s.dwarfGrudge&&type!=='War')return 'Ironclad clans remember the broken treaty';
 if(f==='Elves'&&s.forestFeud&&type!=='War')return 'The Sylvan Concord remembers the razed forest';
 if(type==='Alliance'&&(s.era<4||s.relations[f]<30))return 'Requires Renaissance and +30 relations';
 if(type==='Defensive Alliance'&&(s.era<3||s.relations[f]<15))return 'Requires Medieval era and +15 relations';
 if(type==='Pact'&&s.relations[f]<(built(s,'Diplomatic Embassy')?-40:-25))return 'Relations too low';
 return '';
}
export function agreement(s,f){
 let land=0,sea=0,exports=0,reason='';
 if(!s.contacts?.includes(f))reason='Explore with scouts, ships or owls to establish first contact';
 else if(s.treaties[f]==='War')reason='At War';
 else if(s.treaties[f]!=='Trade'&&treatyBlock(s,f,'Trade'))reason=treatyBlock(s,f,'Trade');
 else{
 const sites=(owner,names)=>s.buildings.filter(b=>b.owner===owner&&!b.ready&&names.includes(b.name));
 const outposts=sites(s.faction,['Trading Outpost']),ports=sites(s.faction,['Maritime Port','Modern Naval Base']);
 const ground=b=>neighbors(b).filter(p=>clearSegment(s,s.faction,p,p));
 land=outposts.some(a=>sites(f,['Town Hall','Trading Outpost','Market']).some(b=>ground(a).some(p=>ground(b).some(q=>path(s,s.faction,p,q)))))?70:0;
 if(s.seaMap&&s.era>=2){const berths=b=>neighbors(b).filter(p=>navigable(s,{name:'Trading Boat'},p.x,p.z));
 sea=ports.some(a=>sites(f,['Maritime Port','Modern Naval Base']).some(b=>berths(a).some(p=>berths(b).some(q=>seaPath(s,{...p,name:'Trading Boat'},q)))))?95:0;}
 if(!land&&!sea)reason=ports.length||outposts.length?'No open route to a rival settlement or port':'Requires Trading Outpost or Maritime Port [Era II]';
 }
 if(land||sea)exports=['Cu','Bz','I','Al'].filter(k=>s.stock[k]>=20).length*5;
 const bonus=1+(built(s,'Grand Customs House')?.2:0)+(built(s,'Diplomatic Embassy')?.15:0)+(s.lead==='Saladin'?.2:0)+(s.lead==='Gajah Mada'?.25:0);
 return {reason,land,sea,exports,metals:['Cu','Bz','I','Al'].filter(k=>s.stock[k]>=20),bonus,total:Math.round((land+sea+exports)*bonus)};
}
export function diplomacyTick(s,dt){
 if(s.time>=(s.nextRecon||0)){recon(s);politicalTick(s);s.nextRecon=s.time+1;}
 s.agreementTime??={};
 for(const f of s.contacts){if(s.treaties[f]!=='Trade'){delete s.agreementTime[f];continue;}
 s.agreementTime[f]=(s.agreementTime[f]||0)+dt;
 const cycles=Math.floor(s.agreementTime[f]/60);
 if(cycles){
  s.agreementTime[f]%=60;
  const gold=agreement(s,f).total*cycles;
  if(gold){s.stock.G+=gold;s.tradeCycles=(s.tradeCycles||0)+cycles;s.news=f+' trade agreement delivered '+gold+' Gold';}
 }
 }
}
