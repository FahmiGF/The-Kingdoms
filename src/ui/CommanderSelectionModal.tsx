import {passiveLines} from '../sim/CommanderPassiveSystem.ts';
import {dossiers} from '../data/commanderDossiers.ts';
import {leaders,attributes} from '../data/heroes.ts';
import {abilities} from '../kingdoms/heroes.js';
import {btn,esc} from '../kingdoms/panels.js';
export const portrait=name=>'/public/assets/portraits/'+encodeURIComponent(name.toLowerCase().replaceAll(' ','-'))+'.png';
const groups=['All','Land General','Naval Admiral','Air Marshal','Mythic Hero','Economic/Civic'];
export const victories=['Economic','Cultural','Domination','Diplomatic','Science','Survival'];
export function earned(s){
 const rivals=(s.participants||[]).filter(f=>f!==s.faction);
 return [s.stock.G>=2500&&(s.tradeCycles||0)>=3,s.culture>=1500,rivals.length>0&&rivals.every(f=>!s.buildings.some(b=>b.owner===f&&b.name==='Town Hall')),rivals.length>0&&rivals.every(f=>s.treaties[f]==='Alliance'),s.victory||s.tech.includes('Applied Physics')&&s.tech.includes('Aether-Tech Synthesis'),s.wave?.number>=10||s.crisisCount>=10].map((done,i)=>done?victories[i]:null).filter(Boolean);
}
const group=h=>h.group||(['Thunderbird','Quetzalcoatl'].includes(h.name)?'Air Marshal':'Mythic Hero');
export function commanderModal(s,view,record,talents,history={}){
 const roster=leaders.filter(h=>view.group==='All'||group(h)===view.group||view.group==='Mythic Hero'&&!h.active);
 const h=roster.find(h=>h.name===view.name)||roster[0],open=h=>h.active||s.free||s.seen.includes(h.name);
 const medals= victories.map((v,i)=>'<div class="ribbon '+(record.includes(v)?'earned':'')+'" title="'+v+' victory"><i>'+['⚖','♜','⚔','🕊','⚛','⌛'][i]+'</i><small>'+v+'</small></div>').join('');
 return ['Victory Progress','<section class="command-hall"><div class="medals">'+medals+'</div><h2>Commander Class Selection</h2><nav>'+groups.map(g=>btn('cmd-filter',g,g,false,g===view.group?'on':'')).join('')+'</nav><div class="medallions">'+roster.map(p=>'<button data-act="cmd-view" data-value="'+esc(p.name)+'" class="medallion '+(open(p)?(!history[p.name]&&s.lead!==p.name?'unplayed ':''):'locked ')+(p===h?'selected':'')+'" title="'+esc(p.name+(history[p.name]?' · '+(history[p.name]>=20?'Mastered':'Best level '+history[p.name]):open(p)?' · Available':' · Discover this hero to unlock'))+'"><img src="'+portrait(p.name)+'" alt="'+esc(p.name)+'"><i>'+({'Naval Admiral':'⚓','Land General':'⚔','Air Marshal':'✧','Economic/Civic':'⚖','Mythic Hero':'★'}[group(p)])+'</i></button>').join('')+'</div>'+(h?'<section class="dossier"><img src="'+portrait(h.name)+'" alt=""><div><small>'+esc(h.origin)+' · '+esc(group(h))+'</small><h2>'+esc(h.name)+'</h2><p>'+esc(h.role)+' · '+esc(h.active||abilities[h.name])+(h.passive?' · '+esc(h.passive):'')+'</p>'+[...(dossiers[h.name]||[]).slice(0,1),...passiveLines(h.name)].map(line=>'<p>'+esc(line)+'</p>').join('')+'<div class="statline">'+attributes.map((a,i)=>'<span>'+a+' <b>'+h.stats[i]+'</b></span>').join('')+'</div></div>'+btn('cmd-select',s.lead===h.name?'Lead Commander':'Select Commander',h.name,!!s.lead||!open(h))+'</section>':'')+'<details><summary>Kingdom talents</summary>'+talents+'</details></section>'];
}
