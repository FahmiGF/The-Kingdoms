import {passiveLines} from '../sim/CommanderPassiveSystem.ts';
import {equipmentSlots,gearIcons,gearItem,rarities} from '../data/equipment.ts';
import {craftCost,loadout,ownsGear} from '../sim/EquipmentSystem.ts';
import {built} from '../data/command.ts';
const labels={AGI:'Agility',WIS:'Wisdom',STR:'Strength',CHA:'Charisma',VIT:'Vitality',haste:'Attack speed',damage:'Damage',hp:'HP',armor:'Armor',range:'Range',burn:'Burn/s',splash:'Area burn/s',penetration:'Armor penetration'};
function description(stats){
 return Object.entries<number>(stats).map(([key,value])=>['haste','penetration'].includes(key)?'+'+Math.round(value*100)+'% '+labels[key]:'+'+value+' '+labels[key]).join(' · ');
}
export function equipmentPanel(s,selected,btn,esc,icon){
 const heroes=s.units.filter(u=>u.hero&&u.owner===s.faction);
 const unit=heroes.find(u=>u.id===selected)||heroes.find(u=>u.name===s.lead)||heroes[0];
 const header=btn('heroes','Hero inspector')+' '+btn('equipment','Equipment',unit?.id,true);
 if(!unit)return ['Commander equipment',header+'<p>Appoint a commander or summon a hero to equip their starting gear.</p>'+btn('commander','Appoint commander')];
 const forge=['Arsenal','Blacksmith','Iron Smeltery'].some(n=>built(s,n));
 const selectors=heroes.map(u=>btn('equipment',u.name,u.id,u===unit)).join(' ');
 const rows=equipmentSlots(unit.name).map((slot,i)=>{
  const worn=loadout(unit)[i],item=gearItem(unit.name,i,worn);
  const choices=rarities.map((r,tier)=>{
   const piece=gearItem(unit.name,i,tier),owned=ownsGear(s,unit.name,i,tier),reward=s.gearRewards?.[tier]||0;
   const id=[unit.id,i,tier].join('|');
   const craft=tier===4&&!owned?btn('gear-craft','Forge · 180 Gold, 40 Magnetite, 40 Aluminium',id,!forge||Object.entries(craftCost[tier]).some(([k,n])=>s.stock[k]<n)):'';
   const choose=tier===worn?'Equipped':owned?'Equip':reward?'Claim and equip':'Earn '+r.name+' reward';
   return '<div class="gear-choice" style="--tier:'+r.color+'"><small>'+r.name+'</small><b>'+esc(piece.name)+'</b><p>'+esc(description(piece.stats))+'</p>'+(piece.passive?'<p>'+esc(piece.passive)+'</p>':'')+btn('gear-equip',choose,id,tier===worn||!owned&&!reward)+craft+'</div>';
  }).join('');
  return '<article class="gear-slot" style="--tier:'+rarities[worn].color+'"><header>'+icon(gearIcons(unit.name)[i])+'<div><small>'+esc(slot)+'</small><h3>'+esc(item.name)+'</h3></div></header><p>'+esc(description(item.stats))+'</p><details><summary>All five tiers</summary>'+choices+'</details></article>';
 }).join('');
 return ['Commander equipment',header+'<nav class="gear-roster">'+selectors+'</nav><h3>'+esc(unit.name)+'</h3>'+passiveLines(unit.name).map(line=>'<p>'+esc(line)+'</p>').join('')+'<div class="gear-grid">'+rows+'</div><details><summary>Equipment rewards</summary>'+rarities.map((r,i)=>'<p><b>'+r.name+' · '+(s.gearRewards?.[i]||0)+'</b> — '+r.source+'</p>').join('')+'</details>'];
}
