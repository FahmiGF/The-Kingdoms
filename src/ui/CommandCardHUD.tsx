import {maxHealth} from '../sim/EquipmentSystem.ts';
import {catalog} from '../data/buildings.ts';
import {resources,workers} from '../sim/TacticalOrders.ts';
import {esc} from '../kingdoms/panels.js';
let icons={};fetch('/public/assets/icons/manifest.json').then(r=>r.json()).then(m=>icons=m).catch(()=>{});
export const icon=name=>icons[name]?'<img alt="" src="/public/assets/icons/'+encodeURIComponent(icons[name])+'">':'';
export function deck(units,gather,relics){
 if(!units.length)return '';
 const lead=units[0],max=maxHealth;
 const button=(name,key,value=name)=>'<button data-tactic="'+esc(value)+'">'+icon(name)+esc(name)+' <kbd>'+key+'</kbd></button>';
 const commands=gather?[...Object.entries(resources).map(([k,n])=>button('Gather '+n,({T:'W',Al:'L',Cu:'C',Bz:'B',C:'O',Mg:'M',F:'D'})[k]||k,k)),button('Forage Bushes','U','Forage'),button('Tend Farms / Hunt','F','Tend'),button('Auto','A'),button('Back','Esc')]:[['Move','M'],['Stop','S'],['Hold','H'],['Attack Nearby','A'],['Patrol','P'],...(units.some(workers)?[['Gather','G']]:[]),...(catalog[lead.name].kind==='unit'?[['Wedge','Z'],['Loose','X'],['Shielded','C']]:[]),...(lead.hero?[['Ability','Q']]:[])].map(([n,k])=>button(n,k));
 return '<div class="lead">'+icon(lead.name)+'<b>'+esc(lead.name)+'</b><span>'+Math.ceil(lead.hp)+' / '+max(lead)+' HP</span><small>Charge '+Math.round(25*(lead.charge||0))+'%</small></div><div class="portraits">'+units.map(u=>'<button title="'+esc(u.name)+'" data-unit="'+u.id+'">'+(icon(u.name)||esc(u.name))+'<i style="width:'+Math.min(100,100*u.hp/max(u))+'%;background:'+(u.hp/max(u)>.6?'#65c589':u.hp/max(u)>=.3?'#e4bd49':'#e15b59')+'"></i></button>').join('')+'</div>'+(lead.hero?'<div class="inventory">'+Array.from({length:6},(_,i)=>'<span>'+icon(relics[i])+esc(relics[i]||'—')+'</span>').join('')+'</div>':'')+'<div class="tactics">'+commands.join('')+'</div>';
}
