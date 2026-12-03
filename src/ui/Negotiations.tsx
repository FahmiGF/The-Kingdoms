import {quoteDeal,attitude,court,ruler,grievances} from '../sim/DiplomacyEngine.ts';
import {treatyBlock,agreement} from '../sim/Diplomacy.ts';
import {btn,esc} from '../kingdoms/panels.js';

export function proposals(s,f){
 const c=court(s),r=ruler(s,f),a=attitude(s,f);
 const offers=['Trade','Pact','Defensive Alliance','Alliance','Neutral','Marriage','Ransom','Military Alliance','Research Alliance','War'];
 return '<section class="proposals"><h3>'+esc(f)+' · attitude '+a.total+'</h3><p>'+Object.entries(a.factors).map(([k,v])=>esc(k)+' '+v).join(' · ')+'</p><p>Reliability '+c.trust+' / 100 · Their grievances '+Math.round(grievances(s,f,s.faction))+' · Your grievances '+Math.round(grievances(s,s.faction,f))+'</p>'+
 '<p>Public agenda · '+esc(r.agenda[0])+'<br>Hidden agenda · '+esc(r.intel>=2?r.agenda[1]:'Undiscovered')+'</p>'+btn('spy','Send spy · 25 Gold',f,r.intel>=2||s.stock.G<25)+
 offers.map(kind=>{
   const extra=['Marriage','Ransom','Military Alliance','Research Alliance'].includes(kind);
   const block=extra?'':treatyBlock(s,f,kind)||(kind==='Trade'?agreement(s,f).reason:'');
   const q=quoteDeal(s,f,kind,block);
   const label=kind+(r.alliances[kind]?' · Lv '+r.alliances[kind]:'');
   return '<span tabindex="0" class="offer" title="'+esc(q.math)+'">'+btn(extra?'royal-deal':'pact',label,f+'|'+kind,!q.ok)+'<em>'+esc(q.math)+'</em></span>';
 }).join('')+(r.ultimatum?btn('reparations','Pay reparations · 40 Gold',f,s.stock.G<40):'')+
 (grievances(s,s.faction,f)>=20?'<p>Casus belli · War justified</p>':'')+'</section>';
}
export function minorPanel(s){
 const c=court(s);
 return (s.camps||[]).filter(v=>v.cleared||s.units.some(u=>u.owner===s.faction&&Math.hypot(u.x-v.x,u.z-v.z)<=8)).map(v=>{
  const m=c.minor[v.id]||{renown:0};
  return '<section><h3>'+esc(v.name)+'</h3><p>Renown '+m.renown+' / 100 · 20 Mercenaries · 45 Cartography Eureka · 75 Confederation</p>'+
    (m.joined?'Confederated':['aid','hire','join'].map((op,i)=>btn('minor-deal',['Send aid · 25 Gold','Hire mercenary · 30 Gold','Offer confederation'][i],v.id+'/'+op)).join(' '))+'</section>';
 }).join('');
}
