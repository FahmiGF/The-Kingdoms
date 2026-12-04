import {profile} from '../sim/TradeSystem.ts';
import {goods} from '../data/buildings.ts';
import {generals} from '../data/command.ts';
import {factions} from '../data/factions.ts';
import {ranks,agreement,treatyBlock} from '../sim/Diplomacy.ts';
import {built} from '../data/command.ts';
import {portrait} from './CommanderSelectionModal.tsx';
import {btn,esc} from '../kingdoms/panels.js';
const leaders=['King Arthur','Guan Yu','Athena','Anubis','Odin','Amaterasu','Gilgamesh','Thor','Mars','Gatotkaca'];
const families={Humans:'Realms',Goblins:'Clans',Dwarves:'Clans','Steppe Nomads':'Clans',Elves:'Realms',Fairies:'Otherworld',Spirits:'Otherworld',Demons:'Otherworld','Undead Legion':'Otherworld','Draconic Order':'Realms'};
const crests=['♜','☗','❧','♨','✧','✿','⚒','☠','➶','♞'];
const face=f=>leaders[Object.keys(factions).indexOf(f)]||'Odin';
export function diplomacyModal(s,view){
 const all=ranks(s),own=all.find(r=>r.f===s.faction),sites=f=>s.buildings.filter(b=>b.owner===f&&!b.ready&&['Town Hall','Castle Keep','Maritime Port'].includes(b.name)).length;
 const rows=all.filter(r=>r!==own).map(r=>({...r,trade:0,known:s.contacts?.includes(r.f),deal:s.contacts?.includes(r.f)?agreement(s,r.f):null,attitude:s.relations[r.f],sites:sites(r.f),treaty:s.treaties[r.f]}));
 for(const row of rows)row.trade=row.deal?.total||0;
 rows.sort((a,b)=>Number(b.known)-Number(a.known)||(a.known?(String(a[view.sort]??'').localeCompare(String(b[view.sort]??''),undefined,{numeric:true}))*view.dir:0));
 const quick=row=>row.known&&row.treaty!=='War'&&(row.treaty!=='Trade'&&!row.deal.reason||!treatyBlock(s,row.f,'Pact'));
 const list=rows.filter(row=>(!view.quick||quick(row))&&(!view.family||view.family==='All'||row.known&&families[row.f]===view.family)),r=list.find(r=>r.f===view.rival)||list[0],known=r?.known;
 function side(f,player){
  const name=player?s.lead||face(f):face(f),rank=all.find(r=>r.f===f)?.rank;
  const trait=player?generals.find(g=>g.name===s.lead)?.passive||'Founding council':factions[f][2];
  const attitudes=player?'': '<p>'+Math.round(r.attitude)+' · '+(r.attitude>=30?'Very friendly':r.attitude<0?'Hostile':'Neutral')+'</p>';
  return '<aside class="envoy"><img src="'+portrait(name)+'" alt=""><h2>'+esc(name)+'</h2><b>'+esc(factions[f][0])+'</b>'+attitudes+'<p>Strength rank #'+rank+'<br>Reliability · '+(player&&(s.lead==='Saladin'||built(s,'Diplomatic Embassy'))?'Very High':player&&s.dwarfGrudge?'Low':'High')+'</p><p>'+esc(trait)+'</p>'+(player?'<p>'+['Alliance','Trade','War'].map(t=>t+' · '+Object.values(s.treaties).filter(v=>v===t).length).join('<br>')+'</p>':'<p>'+esc(r.treaty)+' with '+esc(s.faction)+'</p><blockquote>'+esc(r.attitude<0?'Our borders are under watch. Speak plainly.':r.treaty==='Trade'?'Our merchants welcome your banners.':'Your envoy is welcome. Let us consider terms.')+'</blockquote>')+'<small>'+(player?['Cu','Bz','I','G','Al','F','T','S'].filter(k=>s.stock[k]>0).join(' · '):'Exports · '+goods[profile(f).surplus])+'</small></aside>';
 }
 const table=list.map((p,i)=>{if(!p.known)return '<tr><td>'+btn('dip-unknown','?　??? (Undiscovered)',String(i))+'</td><td>?</td><td>?</td><td>?</td><td><span tabindex="0" class="deal-icon">🔒<em>Explore the map via scouts, ships or owls to establish first contact.</em></span></td><td>?</td></tr>';
 const d=p.deal,t=d.reason||('Expected Profit: +'+d.total+' Gold / 60s cycle · Land +'+d.land+' · Sea +'+d.sea+' · Exports +'+d.exports+(d.metals.length?' ('+d.metals.map(k=>goods[k]).join(', ')+')':'')+' · Multiplier ×'+d.bonus.toFixed(2));
 return '<tr><td>'+btn('dip-rival',crests[Object.keys(factions).indexOf(p.f)]+' '+p.f,p.f)+'</td><td>#'+p.rank+'<meter max="100" value="'+(100*own.power/Math.max(1,own.power+p.power))+'"></meter></td><td>'+p.sites+'</td><td>'+p.treaty+'</td><td><span tabindex="0" class="deal-icon">'+(d.reason?'✕ Blocked':'▤ Possible')+'<em>'+esc(t)+'</em></span></td><td>'+(p.attitude<0?'☹ ':p.attitude>=30?'☺ ':'◉ ')+Math.round(p.attitude)+' '+((p.attitude-(s.lastAttitude?.[p.f]??p.attitude))<0?'↘':'↗')+'</td></tr>';}).join('');
 const rival=known&&!view.unknown?r.f:null;
 return ['Diplomacy','<div class="diplomat">'+side(s.faction,true)+'<main><h2>Known Factions</h2><nav>'+['All','Realms','Clans','Otherworld'].map(n=>btn('dip-family',n,n,false,n===(view.family||'All')?'on':'')).join('')+'</nav><table><thead><tr>'+[['Faction','f'],['Strength','rank'],['Seats / ports','sites'],['Treaties','treaty'],['Trade','trade'],['Attitude','attitude']].map(([n,k])=>'<th>'+btn('dip-sort',n,k)+'</th>').join('')+'</tr></thead><tbody>'+table+'</tbody></table><footer>'+btn('dip-quick',view.quick?'Show all':'Quick Deal')+btn('dip-negotiate','Negotiate',rival||'',!rival)+btn('pact','Declare War',(rival||'')+'|War',!rival)+btn('close','Close ×')+'</footer>'+(rival&&view.negotiating?['Trade','Pact','Defensive Alliance','Alliance','Neutral'].map(t=>btn('pact',({Trade:'Trade agreement',Pact:'Non-aggression pact',Alliance:'Military alliance'})[t]||t,rival+'|'+t,!!treatyBlock(s,rival,t)||t==='Trade'&&!!r.deal.reason)).join(''):'')+'</main>'+(rival?side(rival,false):'<aside class="envoy"><i class="mystery">?</i><h2>Unknown envoy</h2></aside>')+'</div>'];
}
