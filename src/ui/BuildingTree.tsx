import {hangars} from '../data/airUnits.ts';
import {dockNames} from '../data/ships.ts';
import {catalog,eras,techs} from '../data/buildings.ts';
import {branches,industry,supernatural} from '../data/frontier.ts';
import {btn,esc} from '../kingdoms/panels.js';
import {branchReady} from '../sim/IndustrySystem.ts';
const parents={'Town Hall':'','Mining & Storage Pit':'Town Hall','Farm':'Town Hall','Wooden Wall':'Town Hall','Arrow Tower':'Town Hall','Trading Outpost':'Town Hall','Library':'Town Hall','Barracks':'Town Hall','Observatory':'Library','National University':'Library','House of Wisdom':'Library','Maritime Port':'Tribal Landing','Medieval Shipyard':'Maritime Port','Modern Naval Base':'Medieval Shipyard','Tribal Landing':'Town Hall','Tribal Roost':'Town Hall','Militia':'Town Hall','Gatherer':'Town Hall','Prospector':'Town Hall'};
for(let i=1;i<hangars.length;i++)parents[hangars[i]]=hangars[i-1];
function buildingParent(d){return d?.parent||parents[d?.name]||d?.trainers?.[0]||(d?.kind==='air'?hangars[d.era-1]:d?.kind==='ship'?dockNames[d.era-1]:'Town Hall');}
export function buildingTree(s,view){
 const selected=view.node||'Arrow Tower',magic=supernatural(s.faction),d=catalog[selected],research=techs.find(t=>t.name===selected);
 const parent=research?.parent||research?.factory||buildingParent(d);
 const missing=Object.entries<number>(d?.cost||{}).filter(([k,n])=>s.stock[k]<n).map(([k,n])=>Math.ceil(n-s.stock[k])+' '+k);
 const info='<section class="branch-info"><strong>'+esc(selected)+'</strong> · '+(selected==='Town Hall'?'Starting building':(branchReady(s,parent)?'Parent ready · ':'Requires ')+esc(parent))+(d?.requires?' · '+esc(d.requires):'')+(d?.tech?' · '+esc(d.tech):'')+(missing.length?' · Short '+missing.join(', '):'')+(d&&!['unit','air','ship'].includes(d.kind)&&!d.summoned&&!d.upgrade?btn('tree-build','Preview construction',d.name):'')+'</section>';
 const node=(name,type='tech')=>'<button class="dep '+type+(name===selected?' chosen':'')+(name===parent?' parent':'')+'" data-act="tree-node" data-value="'+esc(name)+'">'+esc(name)+'</button>';
 if(view.layout==='Branches')return info+'<div class="branch-web">'+node('Town Hall')+'<div class="gold-edge">'+node('Arsenal')+node('Arrow Tower','civic')+node('Research Center')+'</div><div class="spokes">'+branches.map(b=>'<section style="--wire:'+b.color+'"><small>'+('•'.repeat(industry[b.factory].era))+' '+b.key+'</small>'+node(b.factory)+btn('tree-build','Construct '+b.factory,b.factory)+node(b.tower,'civic')+(magic?node(b.shrine)+node(b.spire,'civic'):'')+b.skills.map(n=>node(n,'upgrade')).join('')+'</section>').join('')+'</div></div>';
 const families=Object.values<{name:string;kind:string;era:number;tech?:string;frontier?:boolean;summoned?:boolean;magicOnly?:boolean}>(catalog).filter(v=>!v.summoned&&(!v.magicOnly||magic)&&(v.frontier||Object.hasOwn(parents,v.name)||['air','ship'].includes(v.kind)));
 return info+'<p class="dep-legend"><b>Production building</b><b>Civic or defense</b><b>Research</b><b>Unit</b></p><div class="dep-scroll">'+eras.map((era,i)=>'<section class="dep-band"><h3>'+era+'</h3><div>'+families.filter(v=>v.era===i+1).map(v=>'<div class="dep-chain"><small>'+esc(buildingParent(v))+'</small>'+node(v.name,['air','ship','unit'].includes(v.kind)?'unit':['wall','farm','tower','gate'].includes(v.kind)?'civic':'tech')+'</div>').join('')+techs.filter(t=>t.era===i+1&&(t.factory||Object.values<{tech?:string}>(industry).some(d=>d.tech===t.name))).map(t=>'<div class="dep-chain"><small>'+esc(t.parent||t.prerequisite||'Mining & Storage Pit')+'</small>'+node(t.name,'upgrade')+'</div>').join('')+'</div></section>').join('')+'</div>';
}
