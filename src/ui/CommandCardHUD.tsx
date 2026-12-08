import {passiveLines} from '../sim/CommanderPassiveSystem.ts';
import {keyLabel} from './Accessibility.ts';
import {heroBar} from './SkillTreeModal.tsx';
import {artIcon} from '../data/ArtDef.ts';
import {commandRows,unitCommands,gatherPages} from '../data/CommandCard.ts';
import {maxHealth} from '../sim/EquipmentSystem.ts';
import {catalog} from '../data/buildings.ts';
import {resources,workers} from '../sim/TacticalOrders.ts';
import {esc} from '../kingdoms/panels.js';
export const icon=artIcon;
const descriptions={
 Move:'Move to a location',Patrol:'Patrol a route',Hold:'Hold this position',Stop:'Stop the current order',
 'Attack Nearby':'Attack enemies near a location',Ability:'Use the selected hero’s ability',
 Gather:'Choose a gathering order',Wedge:'Form a wedge',Loose:'Spread into loose formation',
 Shielded:'Form a shield wall',Column:'March in a column',Square:'Form a defensive square'
};
export function deck(units,gather,relics){
 if(!units.length)return '';
 const lead=units[0],max=maxHealth;
 const button=(name,key,value=name)=>'<button data-tactic="'+esc(value)+'" title="'+esc(descriptions[name]||name)+'">'+icon(name)+esc(name)+' <kbd>'+keyLabel(key)+'</kbd></button>';
 const commands=commandRows.flat().map(key=>{
   const name=gather?gatherPages[gather-1][key]:unitCommands[key];
   if(gather&&name)return button(resources[name]?'Gather '+resources[name]:name,key,name);
   const enabled=name && (name!=='Ability'||lead.hero) && (name!=='Gather'||units.some(workers))
     && (!['Wedge','Loose','Shielded','Column','Square'].includes(name)||catalog[lead.name].kind==='unit');
   return enabled?button(name,key):'<span class="empty-command" aria-hidden="true">'+keyLabel(key)+'</span>';
 });
 return '<div class="lead" title="'+esc(passiveLines(lead.name).join(' · '))+'">'+icon(lead.name)+'<b>'+esc(lead.name)+'</b><span>'+Math.ceil(lead.hp)+' / '+max(lead)+' HP</span><small>Charge '+Math.round(25*(lead.charge||0))+'%</small></div><div class="portraits">'+units.map(u=>'<button title="'+esc(u.name)+'" data-unit="'+u.id+'">'+(icon(u.name)||esc(u.name))+'<i style="width:'+Math.min(100,100*u.hp/max(u))+'%;background:'+(u.hp/max(u)>.6?'#65c589':u.hp/max(u)>=.3?'#e4bd49':'#e15b59')+'"></i></button>').join('')+'</div>'+heroBar(lead)+(lead.hero?'<div class="inventory">'+Array.from({length:6},(_,i)=>'<span>'+icon(relics[i])+esc(relics[i]||'—')+'</span>').join('')+'</div>':'')+'<div class="tactics">'+commands.join('')+'</div>';
}
