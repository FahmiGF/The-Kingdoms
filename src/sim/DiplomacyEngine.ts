import {agendas,dealTargets,renownMilestones} from '../data/agendas.ts';
import {factions} from '../data/factions.ts';
import {house,marry} from './DynastySystem.ts';
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));

export function court(s){
  return s.foreignCourt??={trust:100,ledger:[],pacts:{},rulers:{},minor:{},hostages:{},gossip:[]};
}
export function ruler(s,f){
  const c=court(s),idx=Object.keys(factions).indexOf(f);
  return c.rulers[f]??={agenda:agendas[Math.max(0,idx)%agendas.length],intel:0,alliances:{},married:false};
}
export function grievance(s,injured,offender,amount,reason){
  if(injured===offender)return;
  court(s).ledger.push({injured,offender,amount,reason,at:s.time});
}
export function grievances(s,a,b){
  return court(s).ledger.filter(g=>g.injured===a&&g.offender===b)
    .reduce((v,g)=>v+Math.max(0,g.amount-(s.time-g.at)/12),0);
}
export function attitude(s,f){
  const border=s.buildings.some(b=>b.owner===f&&s.buildings.some(p=>p.owner===s.faction&&Math.hypot(b.x-p.x,b.z-p.z)<=4));
  const shared=new Set(court(s).ledger.filter(g=>g.injured===f&&grievances(s,f,g.offender)>0&&s.treaties[g.offender]==='War').map(g=>g.offender));
  const bias=f==='Demons'?-12:f==='Spirits'?8:0;
  const factors={'Relations':s.relations[f]||0,'Faction bias':bias,'Border tension':border?-8:0,'Common enemies':shared.size*6,
    'Grievances':-Math.round(grievances(s,f,s.faction)),'Royal kinship':ruler(s,f).married?10:0};
  return {factors,total:clamp(Object.values(factors).reduce((a,b)=>a+b,0),-100,100)};
}
export function quoteDeal(s,f,kind,requirements=''){
  const a=attitude(s,f),c=court(s),r=ruler(s,f),level=r.alliances[kind]||0;
  const trust=Math.round((c.trust-70)/5),envoy=s.house?.nobles.some(n=>n.profession==='Envoy')?4:0;
  const score=a.total+trust+envoy,required=dealTargets[kind]+level*12;
  let block=requirements;
  if(!s.contacts?.includes(f))block='Requires first contact';
  if(kind==='Marriage'&&(r.married||!house(s).nobles.some(n=>!n.spouse)))block='Requires an unmarried noble on each side';
  if(kind==='Ransom'&&(!c.hostages[f]?.length||s.stock.G<30))block='Requires a captured envoy and 30 Gold';
  if(kind.endsWith('Alliance')&&level>=3)block='Alliance is already level III';
  if(['Military Alliance','Research Alliance'].includes(kind)&&s.era<2)block='Requires Classical Age';
  const unilateral=kind==='War'||kind==='Neutral';
  return {ok:!block&&(unilateral||score>=required),score,required,block,
    math:Object.entries(a.factors).map(([k,v])=>k+' '+v).join(', ')+
      ' → attitude '+a.total+'; trust '+trust+', envoy '+envoy+' = '+score+
      (unilateral?' · unilateral decision':' vs '+required)+(block?' · '+block:'')};
}
export function treatyChange(s,f,type){
  const c=court(s),former=s.treaties[f];
  if(['War','Neutral'].includes(type)&&!['War','Neutral'].includes(former)){
    const early=s.time-(c.pacts[f]??s.time)<180;
    const justified=type==='War'&&grievances(s,s.faction,f)>=20;
    c.trust=clamp(c.trust-(justified?0:early?30:12),0,100);
    grievance(s,f,s.faction,early?28:12,'Broken '+former);
    ruler(s,f).alliances={};
  }
  c.pacts[f]=s.time;
}
export function negotiate(s,f,kind,spawn){
  if(!Object.hasOwn(factions,f)||!['Marriage','Ransom','Military Alliance','Research Alliance'].includes(kind))return 'Unknown proposal';
  const quote=quoteDeal(s,f,kind);if(!quote.ok)return quote.math;
  const c=court(s),r=ruler(s,f);
  if(kind==='Marriage'){
    const family=house(s),p=family.nobles.find(n=>!n.spouse),id=family.next++;
    family.nobles.push({id,name:f+' envoy',parents:[],profession:'Envoy',traits:['Diplomatic']});
    marry(s,p.id,id);r.married=true;
  }else if(kind==='Ransom'){
    const hall=s.buildings.find(b=>b.owner===s.faction&&b.name==='Town Hall');if(!hall)return 'Requires a Town Hall';
    const prisoner=c.hostages[f].pop();spawn(s,prisoner,hall.x+1,hall.z,s.faction);s.stock.G-=30;s.relations[f]=Math.min(100,s.relations[f]+12);
  }else{
    r.alliances[kind]=(r.alliances[kind]||0)+1;
    if(kind==='Military Alliance'){treatyChange(s,f,'Alliance');s.treaties[f]='Alliance';s.navVersion++;}
  }
  return kind+' accepted';
}
export function spy(s,f,source='Spy'){
  if(!s.contacts?.includes(f))return 'Requires first contact';
  const r=ruler(s,f);
  if(r.intel>=2)return 'Hidden agenda already known';
  if(source==='Spy'){if(s.stock.G<25)return 'Requires 25 Gold';s.stock.G-=25;}
  r.intel=Math.min(2,r.intel+(source==='Spy'?2:1));
  if(r.intel===2){
    const text=f+' seeks to '+r.agenda[1].toLowerCase();
    court(s).gossip.unshift(text);s.news=text;return text;
  }
  return 'Visibility increased';
}
export function politicalTick(s){
  const c=court(s);
  if(s.time>=(c.nextIntel||0)){
    c.nextIntel=s.time+15/(s.lead==='Sun Tzu'?1.3:1);
    for(const f of s.contacts||[]){
      if(s.treaties[f]==='Trade'||s.units.some(u=>u.owner===s.faction&&/Scout|Prospector/.test(u.name)&&s.buildings.some(b=>b.owner===f&&Math.hypot(u.x-b.x,u.z-b.z)<6)))spy(s,f,'Contact');
    }
  }
  if((c.next||0)>s.time)return;
  c.next=s.time+15;c.ledger=c.ledger.filter(g=>g.amount>(s.time-g.at)/12);
  for(const f of s.contacts||[]){
    const r=ruler(s,f);
    if(r.alliances['Research Alliance'])s.rp+=r.alliances['Research Alliance'];
    if(grievances(s,f,s.faction)>=25&&!r.ultimatum){r.ultimatum=true;s.news=f+' demands reparations';c.gossip.unshift(s.news);}
  }
  c.gossip.length=Math.min(c.gossip.length,8);
}
export function minorDeal(s,id,act,spawn){
  const camp=s.camps?.find(v=>v.id===id);if(!camp)return 'Unknown settlement';
  const c=court(s),m=c.minor[id]??={renown:0,relations:0,joined:false};
  if(m.joined)return 'Already confederated';
  if(act==='aid'){
    if(s.stock.G<25)return 'Requires 25 Gold';
    s.stock.G-=25;m.renown=Math.min(100,m.renown+15);m.relations=Math.min(100,m.relations+14);
    if(m.renown>=renownMilestones[1]&&!m.eureka){m.eureka=true;(s.eurekas??=[]).push('Cartography');}
  }else if(act==='hire'){
    if(m.renown<renownMilestones[0]||s.stock.G<30)return 'Requires 20 renown and 30 Gold';
    s.stock.G-=30;spawn(s,'Militia',camp.x,camp.z,s.faction);
  }else if(act==='join'){
    const party=s.units.filter(u=>u.campId===id),threat=s.units.some(u=>s.treaties[u.owner]==='War'&&Math.hypot(u.x-camp.x,u.z-camp.z)<6);
    if(m.renown<75||m.relations<60||party.length>1&&!threat)return 'Requires 75 renown, 60 relations and a weak or threatened settlement';
    m.joined=true;camp.cleared=true;for(const u of party){u.owner=s.faction;delete u.campId;}
  }else return 'Unknown proposal';
  return act==='join'?'Confederation accepted':'Renown '+m.renown;
}
