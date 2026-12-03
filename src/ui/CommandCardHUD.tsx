import {heroBar} from './SkillTreeModal.tsx';
import {iconUrl} from '../data/ArtDef.ts';
import {commandRows,unitCommands,gatherPages} from '../data/CommandCard.ts';
import {maxHealth} from '../sim/EquipmentSystem.ts';
import {catalog} from '../data/buildings.ts';
import {resources,workers} from '../sim/TacticalOrders.ts';
import {esc} from '../kingdoms/panels.js';
export function icon(name){
 const url=iconUrl(name);
 return url?'<img alt="" src="'+url+'">':'';
}
export function deck(units,gather,relics){
 if(!units.length)return '';
 const lead=units[0],max=maxHealth;
 const button=(name,key,value=name)=>'<button data-tactic="'+esc(value)+'">'+icon(name)+esc(name)+' <kbd>'+key+'</kbd></button>';
 const commands=commandRows.flat().map(key=>{
   const name=gather?gatherPages[gather-1][key]:unitCommands[key];
   if(gather&&name)return button(resources[name]?'Gather '+resources[name]:name,key,name);
   const enabled=name && (name!=='Ability'||lead.hero) && (name!=='Gather'||units.some(workers))
     && (!['Wedge','Loose','Shielded','Column','Square'].includes(name)||catalog[lead.name].kind==='unit');
   return enabled?button(name,key):'<span class="empty-command" aria-hidden="true">'+key+'</span>';
 });
 return '<div class="lead">'+icon(lead.name)+'<b>'+esc(lead.name)+'</b><span>'+Math.ceil(lead.hp)+' / '+max(lead)+' HP</span><small>Charge '+Math.round(25*(lead.charge||0))+'%</small></div><div class="portraits">'+units.map(u=>'<button title="'+esc(u.name)+'" data-unit="'+u.id+'">'+(icon(u.name)||esc(u.name))+'<i style="width:'+Math.min(100,100*u.hp/max(u))+'%;background:'+(u.hp/max(u)>.6?'#65c589':u.hp/max(u)>=.3?'#e4bd49':'#e15b59')+'"></i></button>').join('')+'</div>'+heroBar(lead)+(lead.hero?'<div class="inventory">'+Array.from({length:6},(_,i)=>'<span>'+icon(relics[i])+esc(relics[i]||'—')+'</span>').join('')+'</div>':'')+'<div class="tactics">'+commands.join('')+'</div>';
}
