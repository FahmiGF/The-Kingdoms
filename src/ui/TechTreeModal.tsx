import {eurekaTasks,researchTracks,trackFor} from '../data/TechTree.ts';
import {buildingTree} from './BuildingTree.tsx';
import {techs,eras} from '../data/buildings.ts';
import {techGroup,techDomain} from '../data/command.ts';
import {researchBlock,keystones,completed} from '../kingdoms/research.js';
import {techCost} from '../kingdoms/sim.js';
import {btn,esc} from '../kingdoms/panels.js';
export const domains=['All Unified Tree','Land','Sea','Air','Special / Wonders'];
export function techModal(s,view){
 const tabs='<nav class="tree-filter">'+[['Research','Research'],['Tracks','Citadel tracks'],['Buildings','Era Building Matrix'],['Branches','Factorium & Branch Graph']].map(([k,n])=>btn('tree-layout',n,k,false,(view.layout||'Research')===k?'on':'')).join('')+'</nav>';
 if(view.layout==='Tracks'){
  const sections=researchTracks.map((track,i)=>'<section class="tech-track lane-'+(i?3:2)+'"><h3>'+track+'</h3>'+techs.filter(t=>trackFor(t)===track).map(t=>btn('research',t.name+' · Age '+t.era+' · '+techCost(s,t)+' RP',t.name,!!researchBlock(s,t)||s.tech.includes(t.name)||s.projects.some(p=>p.name===t.name))).join(' ')+'</section>').join('');
  return ['Citadel research',tabs+eurekaTasks.map(t=>'<p>'+esc(t.task)+' · '+esc(t.tech)+(s.eurekas?.includes(t.tech)?' · Eureka earned':' · 45% discount')+'</p>').join('')+sections];
 }
 if(view.layout&&view.layout!=='Research')return ['Technology tree',tabs+buildingTree(s,view)];
 const columns=['Production','General','Defense','Offense','Elite / Special'],icons=['⚒','✧','♜','⚔','★'];
 const node=t=>{const p=s.projects.find(p=>p.name===t.name),done=s.tech.includes(t.name),block=researchBlock(s,t),label=t.prerequisite||'Founding knowledge';
 return '<button class="tech-node '+(done?'done':p?'active':block?'locked':'available')+'" data-act="research" data-value="'+esc(t.name)+'" data-prerequisite="'+esc(t.prerequisite||'')+'" data-search="'+esc((t.name+' '+(t.title||'')+' '+label).toLowerCase())+'" title="'+esc((block||label)+' · '+techCost(s,t)+' RP')+'" '+(done||p||block?'disabled':'')+'><i>'+icons[t.branch===5&&!t.column?4:columns.indexOf(techGroup(t))]+'</i><span>'+esc(t.title||t.name)+'</span><small>'+['I','II','III','IV','V'][t.era-1]+' · '+techCost(s,t)+' RP</small><em style="width:'+(done?100:p?100*(1-p.remaining/p.cost):0)+'%"></em><b aria-hidden="true">↓</b></button>';};
 const matrix=eras.map((era,i)=>'<div class="era-label"><b>Rank '+['I','II','III','IV','V'][i]+'</b>'+era+'</div>'+columns.map((c,j)=>'<div class="tech-cell '+(j===4?'elite':'')+'">'+techs.filter(t=>t.era===i+1&&(view.domain===domains[0]||techDomain(t)===view.domain)&&(t.branch===5&&!t.column?j===4:techGroup(t)===c)).map(node).join('')+(j===4&&i>=2?'<small>'+['Galleon permit · '+(s.lead==='Admiral Yi Sun-sin'?4:3),'Grand Cathedral','Stealth Bomber permit · 3'][i-2]+'</small>':'')+'</div>').join('')).join('');
 return ['Technology tree',tabs+'<nav class="tree-filter">'+domains.map(n=>btn('tech-domain',n,n,false,n===view.domain?'on':'')).join('')+'<input id="tech-search" type="search" placeholder="Find technology" aria-label="Find technology" value="'+esc(view.search)+'"><strong id="live-rp">'+Math.floor(s.rp)+' RP</strong></nav><div class="tree-scroll"><div class="tech-matrix"><header>Era</header>'+columns.map(c=>'<header>'+c+'</header>').join('')+matrix+'</div></div><footer class="research-tools"><strong>Research queue · '+s.projects.length+'/'+(completed(s,'National University')?2:1)+'</strong>'+btn('scholar','Assign scholar')+btn('advance',s.era===5?'Victory project':'Advance era')+' '+keystones(s)+'/3 keystones · '+(s.projects.map(p=>btn('cancel-research',p.name+' · '+Math.ceil(p.remaining)+' RP ×',p.name)).join(' ')||'No active research')+'</footer>'];
}
function drawLinks(){
 const grid=document.querySelector('.tech-matrix');if(!grid)return;const scroll=grid.parentElement;grid.querySelector('svg')?.remove();
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('class','prerequisite-links');svg.setAttribute('aria-hidden','true');
 const bounds=grid.getBoundingClientRect(),buttons=new Map([...grid.querySelectorAll<HTMLElement>('.tech-node:not([hidden])')].map(b=>[b.dataset.value,b]));
 for(const dest of buttons.values()){
  const src=buttons.get(dest.dataset.prerequisite);if(!src)continue;
  const a=src.getBoundingClientRect(),b=dest.getBoundingClientRect(),x=a.left-bounds.left+5,y=a.bottom-bounds.top,toX=b.left-bounds.left+5,toY=b.top-bounds.top;
  const line=document.createElementNS(svg.namespaceURI,'path');line.setAttribute('d','M'+x+' '+y+' V'+(toY-6)+' H'+toX+' V'+toY+' m-3 -4 l3 4 3 -4');
  line.setAttribute('stroke',src.classList.contains('done')?'#5fa8b8':dest.classList.contains('locked')?'#a44d54':'#d4af37');svg.append(line);
 }
 grid.prepend(svg);if(!scroll.dataset.fit){scroll.dataset.fit='1';const resize=new ResizeObserver(()=>{if(grid.isConnected)requestAnimationFrame(drawLinks);else resize.disconnect();});resize.observe(scroll);}
}
export function filterTree(value){const q=value.trim().toLowerCase();document.querySelectorAll<HTMLElement>('.tech-node').forEach(b=>b.hidden=!b.dataset.search.includes(q));requestAnimationFrame(drawLinks);}
