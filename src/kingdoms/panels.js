import {gearStats} from '../sim/EquipmentSystem.ts';
import {seaMaps} from '../sim/SeaNavGrid.ts';
import {formations} from '../data/formations.ts';
import {leaders as champions,attributes} from './champions.js';
import {abilities,heroCap,skillTrees,rank} from './heroes.js';
import {researchBlock,keystones} from './research.js';
import {catalog,eras,techs,branches,factions,trips,relics,costText} from './catalog.js';
import {stages,completedStages} from '../modes/campaign/stages.ts';
import {chapters,techCost} from './sim.js';
import {readSlot,decode} from './saves.js';
import {crownActs,crownEndings,crownPrelude,crownTitle} from '../data/aethelgard.ts';
import {crownEndingAvailable,crownObjective} from '../modes/campaign/CrownCampaign.ts';
import {weatherModes} from '../sim/WeatherSystem.ts';
export const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const btn=(a,label,v='',disabled=false,cls='')=>`<button class="${cls}" data-act="${a}" data-value="${esc(v)}" ${disabled?'disabled':''}>${esc(label)}</button>`;
const options=(list,v)=>list.map(o=>`<option ${v===o?'selected':''}>${esc(o)}</option>`).join('');
export const stats=d=>`${d.hp} HP · ${d.armor} armor · ${((d.attack||0)/(d.period||1)).toFixed(1)} DPS · ${eras[d.era-1]} · ${d.tech||'No prerequisite'}`;
function crownQuests(s){
 const act=crownActs[s.era-1],saga=s.saga;
 if(saga.ending){
  const ending=crownEndings[saga.ending];
  return [ending.title,'<p>'+esc(ending.text)+'</p>'+btn('menu','Return to the War Camp')];
 }
 const choices=Object.entries(crownEndings).map(([key,ending])=>btn('crown-ending',ending.choice,key,!crownEndingAvailable(s,key)));
 const decisions=saga.phase==='Choice'?'<p>Reforging requires at least 80 Reliability and two allies. Claiming the throne requires an heir and either an active grievance against Vaelen or 12 enemy defeats.</p>'+choices.join(' '):'';
 const negotiation=s.era===2&&saga.phase==='Battle'
  ? btn('crown-investigate','Investigate the cult · 25 Gold')+btn('crown-redeem','Redeem Sylvanis')+btn('diplomacy','Open diplomacy')
  : '';
 return [act.title,'<p>'+esc(act.story)+'</p><p><b>'+esc(crownObjective(s))+'</b></p>'
  +'<p>'+saga.shards.length+' / 5 Aether Shards</p>'
  +(saga.phase==='Complete'?btn('advance','Continue to '+crownActs[s.era].title):'')
  +decisions+negotiation+btn('mission-pan','Locate '+act.site)];
}
const field=(id,label,list,v)=>`<label>${label}<select id="${id}">${options(list,v)}</select></label>`;
export function content(id,s,recent){
 switch(id){
 case 'map-editor':return ['Map Editor',''];
 case 'start':return ['Choose your realm',`${field('weather-mode','Weather for this match',weatherModes,'Dynamic')}<h3>Grand Campaign</h3>${btn('map','Choose campaign stage')}<h3>${crownTitle}</h3><p>Lead your Noble House through five acts and decide the fate of the Aether Crown.</p>${btn('campaign','Begin campaign','','','primary')} ${btn('foothills','Classic Foothills campaign')}<h3>Sandbox Mode</h3><div class="options">${field('sea-map','World map',['Land valley',...Object.keys(seaMaps)],'Land valley')}${field('faction','Faction',Object.keys(factions),'Humans')}${field('era','Starting era',eras,eras[0])}${field('size','Map size',[22,30,40],30)}${field('neutral-density','Neutral factions',['Low','Standard','Dense','Off'],'Standard')}${field('opponents','AI opponents',[0,1,2,3,4,5],1)}${field('free','Construction',['Free build','Paid construction'],'Free build')}</div>${btn('sandbox','Launch sandbox')}<h3>Survival</h3>${btn('endless','Endless Mode')} ${btn('waves','Wave Defense Mode')}`];
 case 'credits':return ['Credits','<h3>Design and engineering</h3><p>The Kingdoms masterplan and Goblin Den browser sandbox. Built with JavaScript and Three.js r128 (MIT).</p><h3>Art and audio</h3><p>The valley uses procedural 3D assets. Units, heroes and cultural buildings use Blender-authored GLB models. The adaptive score uses Web Audio synthesis with support for recorded tracks. The original Goblin Den sandbox uses synthesized Web Audio.</p><h3>Design references</h3><p>Culture and research affinities inform the faction design. <a href="https://www.paradoxinteractive.com/games/age-of-wonders-4/news/age-of-wonders-4-dev-diary-1" target="_blank" rel="noopener">Age of Wonders 4 developer diary</a> · <a href="https://cdn.akamai.steamstatic.com/steam/apps/289130/manuals/User%27sManual.pdf" target="_blank" rel="noopener">Endless Legend manual</a></p><h3>Repository</h3><p>FahmiGF/The-Kingdoms · local prototype</p>'];
 case 'map':return ['Grand Campaign',campaignTrail()+'<details><summary>'+crownTitle+'</summary>'+crownMap()[1]+'</details>'];
 case 'realm-map':return ['Realm',btn('roads','Build roads')+btn('borders','Show / hide borders')+btn('center','Center on Town Hall')+btn('trips','Traveler expeditions')];
 case 'inbox':return ['Diplomacy & trade inbox',(s.tribute?btn('tribute','Pay tribute · 25 Gold'):'')+s.history.map(n=>'<p>'+esc(n)+'</p>').join('')+btn('diplomacy','Open diplomacy')];
 case 'factions':return ['Faction showcase',Object.entries(factions).map(([n,f])=>`<div class="tile"><h3>${n}</h3><p>${f[0]} · ${f[2]}</p></div>`).join('')];
 case 'multi':return ['Multiplayer lobby',''];
 case 'settings':return ['Settings',btn('audio','Music and sound')+btn('speed','Change game speed')];
 case 'pause':return ['Menu',btn('close','Resume')+btn('wiki','Official Fandom')+btn('index','Index / Collection')+btn('saves','Save / Load')+btn('settings','Settings')+btn('speed','Change game speed')+btn('menu','Return to intermission')];
 case 'quests':return s.grand?[stages[s.grand.id-1].title,stages[s.grand.id-1].objective]:s.saga?crownQuests(s):['Quests',s.mode==='Campaign'?`<h3>${chapters[s.era-1][0]}</h3><p>${chapters[s.era-1][1]}</p>`:'<p>Sandbox · advance the Town Hall and complete the Aether Citadel.</p>'];
 case 'commander':return ['Commander skill tree',`<p>${Math.max(0,s.era-1-(s.commander||[]).length)} points · Earn one point per era advancement.</p>`+['Stewardship','Scholarship','Field Medicine','Trailcraft'].map((n,i)=>btn('talent',n+' · '+['+10% Farm output','+10% research','Heal idle units','+10% movement'][i],n,(s.commander||[]).includes(n)||(s.commander||[]).length>=s.era-1)).join(' ')];
 case 'audio':return ['Music and sound',['master','music','sfx','ambient','ui','voice'].map(k=>`<label>${k.toUpperCase()}<input type="range" data-mix="${k}" min="0" max="1" step=".01"></label>`).join('')+btn('mute','Toggle mute')];
 case 'wiki':
 case 'index':{
 const state=s||recent,full=id==='wiki'||state?.mode==='Sandbox',seen=state?.seen||['Goblins'];const entries=test=>Object.values(catalog).filter(test).map(d=>[d.name,stats(d)]);
 const groups={Foraging:[['Berry Bushes','300 Food per cluster · up to 4 foragers · regrows after 120s of rest'],['Mushroom Patch','Renewable woodland food'],['Deer','Build a Hunting Camp within 12 tiles'],['Boar','Build a Hunting Camp within 12 tiles']],Factions:Object.entries(factions).map(([n,f])=>[n,f[0]+' · '+f[2]]),Heroes:champions.map(h=>[h.name,h.origin+' · '+h.role+' · '+attributes.map((k,i)=>k+' '+h.stats[i]).join(' / ')+' · '+abilities[h.name]]),Formations:Object.entries(formations).map(([n,f])=>[n,f.key+' · '+f.speed+'× speed · '+(f.tech||'Available at founding')]),Units:[['Traveler','Guildhall explorer'],...entries(d=>d.kind==='unit'&&!d.hero)],Aircraft:Object.values(catalog).filter(d=>d.kind==='air').map(d=>[d.name,d.description+' · '+stats(d)+' · '+costText(d.cost)]),Buildings:Object.values(catalog).filter(d=>!['air','unit','wall','gate','wonder'].includes(d.kind)).map(d=>[d.name,stats(d)+' · '+costText(d.cost)+(d.culture?' · '+d.rp+' RP/s · '+d.culture+' Culture/s':'')]),Fortifications:entries(d=>['wall','gate'].includes(d.kind)),Technologies:techs.map(t=>[t.name,t.rp+' RP']),Expeditions:trips.map(t=>[t.name,t.duration+'s · '+costText(t.cost)]),Relics:relics.map((n,i)=>[n,['Frontier route intel','Discount on next research','Permanent kingdom buff'][i]]),Wonders:entries(d=>d.kind==='wonder')};
 return [id==='wiki'?'Official Fandom':'Index / Collection',`<p>${id==='wiki'?'Live kingdom reference':full?'Sandbox · Complete collection':'Campaign · Discover entries during play'}</p>`+Object.entries(groups).map(([k,v])=>`<details><summary>${k} · ${v.length}</summary>${v.map(([n,h])=>full||seen.includes(n)||k==='Formations'&&(!formations[n].tech||state?.tech.includes(formations[n].tech))?`<div class="row"><b>${esc(n)}</b>${esc(h)}</div>`:'<div class="row locked">◈　??? — Discover in Campaign</div>').join('')}</details>`).join('')];}
 case 'saves':{let rows='';for(let i=1;i<=5;i++){let slot;try{slot=decode(readSlot(i));}catch{}rows+=`<div class="row"><b>Slot ${i}</b>${slot?slot.faction+' · '+eras[slot.era-1]:'Empty'} ${btn('store','Save',i,!s)}${btn('load','Load',i,!slot)}</div>`;}return ['Save manager',rows+btn('import','Import JSON')+btn('export','Export JSON','',!s&&!recent)];}
 case 'heroes':return ['Hero inspector',btn('dynasty','Noble house')+btn('skills','Hero skills')+btn('equipment','Equipment')+`<p>Hero capacity · ${heroCap(s)}</p><div class="grid">${champions.map(h=>{
  const u=s.units.find(u=>u.hero&&u.name===h.name&&u.owner===s.faction);
  const quest=s.heroQuests.find(q=>q.unit.name===h.name);
  const fallen=s.fallenHeroes.find(r=>r.unit.name===h.name);
  return `<div class="tile"><h3>${esc(h.name)}</h3><p>${esc(h.origin)} · ${esc(h.role)}</p>${u?
   `${btn('equipment','Equipment',u.id)}<p>Level ${u.hero.level} · ${Math.floor(u.hero.xp)} XP · ${u.hero.points} attribute points · ${u.hero.skills} skill points</p>${attributes.map((k,i)=>btn('attribute',k+' '+(h.stats[i]+u.hero.allocated[k]+(gearStats(u)[k]||0)),u.id+'|'+k,!u.hero.points)).join(' ')} ${btn('respec','Respec',u.id,!s.tech.includes('Heroic Oaths')&&!s.buildings.some(b=>b.owner===s.faction&&!b.ready&&b.name==='Hall of Generals'))} ${btn('ability',abilities[h.name],u.id)}${Object.entries(skillTrees).map(([branch,tiers])=>'<details><summary>'+branch+'</summary>'+tiers.map((tier,i)=>'<p>Tier '+(i+1)+' · '+tier.map(n=>btn('learn',n+' ('+rank(u,n)+')',u.id+'|'+n,!u.hero.skills)+(i===2&&rank(u,n)?btn('capstone','Activate',u.id+'|'+n):'')).join(' ')+'</p>').join('')+'</details>').join('')}`:
   quest?'Expedition · '+Math.ceil(quest.end-s.time)+'s':fallen?'Reviving · '+Math.ceil(fallen.remaining)+'s':btn('summon','Summon',h.name,!heroCap(s))}</div>`;
 }).join('')}</div>`];
 case 'tech':return ['Technology tree',`${s.mode==='Campaign'?'<h3>'+chapters[s.era-1][0]+'</h3><p>'+chapters[s.era-1][1]+'</p>':''}<p><b id="live-rp">${Math.floor(s.rp)} RP</b> · ${keystones(s)}/3 keystones · ${s.projects.map(p=>btn('cancel-research','Cancel '+p.name+' · '+Math.ceil(p.remaining)+' RP remaining',p.name)).join(", ")||"No active research"}</p>${btn('scholar','Assign Scholar')}${btn('advance',s.era===5?'Complete victory project':'Advance Town Hall')}<div class="grid">${branches.map((b,i)=>`<div class="tile"><h3>${b}</h3>${techs.filter(t=>t.branch===i&&t.era<=s.era).map(t=>btn('research',t.name+(t.keystone?' ★':'')+' · '+(s.tech.includes(t.name)?'Complete':researchBlock(s,t)||techCost(s,t)+' RP'),t.name,s.tech.includes(t.name)||!!researchBlock(s,t)||s.projects.some(p=>p.name===t.name))).join(' ')}</div>`).join('')}</div>`];
 case 'trips':return ['Traveler expeditions',`<p>Train at a completed Guildhall. Dispatch timers use simulation time.</p>${btn('train','Train Traveler · 15 Food / 10 Gold')}<div class="grid">${trips.map((t,i)=>`<div class="tile"><h3>${t.name}</h3><p>${t.duration}s · ${Math.round(t.success*100)}% success<br>${costText(t.cost)}<br>${t.rp.join('–')} RP</p>${btn('dispatch','Dispatch',i)}</div>`).join('')}</div><h3>Travelers</h3><div id="traveler-list">${s.travelers.map((u,i)=>{const t=s.trips.find(v=>v.traveler===u.id);return `<div class="row"><b>Traveler ${i+1}</b>${Math.ceil(u.hp)} HP · ${u.xp} XP · ${t?t.ambush?'Ambushed '+['Ransom','Fight','Retreat'].map(c=>btn('ambush',c,u.id+'|'+c)).join(''):trips[t.i].name+' · '+Math.max(0,Math.ceil(t.end-s.time))+'s':u.ready>s.time?'Recovering':'Available'}</div>`;}).join('')||'<p>No Travelers trained.</p>'}</div>`];
 case 'ledger':return ['Keep',btn('tech','Research & era upgrade')+btn('commander','Commander skills')+`<p>Happiness ${Math.round(s.happiness)}% · Era score ${s.score} · ${s.age} Age</p><div class="options">${field('tax','Tax rate',['None','Low','Normal','Heavy'],s.tax)}${field('rations','Food rations',['Half','Normal','Double'],s.rations)}</div>${s.age==='Dark'?btn('charter','Emergency levy · 50 Timber / 30 Food for 15 happiness','',s.charter):''}<h3>Royal decrees</h3>${s.era<2?'<p>Government slots unlock in the Classical Age.</p>':Object.entries({Economic:'Masonry Corvée',Military:'Border Vigilance',Civic:'Scholarly Patronage'}).map(([k,v])=>field(k,k,['Vacant',v],s.policies[k]||'Vacant')).join('')}<h3>Chronicle</h3>${s.history.map(n=>`<p>${esc(n)}</p>`).join('')||'<p>The settlement has just been founded.</p>'}`];
 case 'diplomacy':return ['Foreign relations',Object.keys(factions).filter(f=>f!==s.faction&&(s.mode==='Sandbox'||s.seen.includes(f)||s.buildings.some(b=>b.owner===f))).map(f=>`<div class="row"><b>${f}</b>${Math.round(s.relations[f])} · ${esc(s.treaties[f])} ${['Trade','Pact','Alliance','War'].map(t=>btn('pact',t,f+'|'+t)).join('')}</div>`).join('')];
 }
}

function crownMap(){return [crownTitle,'<p>'+esc(crownPrelude)+'</p>'+crownActs.map((act,i)=>`<div class="row"><b>Act ${i+1} · ${esc(act.title)}</b>${esc(act.story)}</div>`).join('')+field('weather-mode','Weather',weatherModes,'Dynamic')+btn('campaign','Start campaign')];}

function campaignTrail(){
 const unlocked=completedStages(localStorage)+1;
 return '<ol class="stage-trail" aria-label="Grand Campaign stages">'+stages.map((stage,i)=>{
  const id=i+1,row=Math.floor(i/5),column=row%2?5-i%5:i%5+1;
  const region=stage.boss?'Milestone':stage.sea?'Sea':[9,13].includes(id)?'Sky':'Land';
  const state=id<unlocked?'stage-complete':id===unlocked?'stage-current':'stage-locked';
  return '<li class="'+state+'" data-region="'+region+'" style="--row:'+(row+1)+';--column:'+column+'" title="'+esc(stage.objective)+'">'+
   '<button data-act="grand-stage" data-value="'+id+'" aria-label="Stage '+id+' · '+esc(stage.title)+'" '+(id>unlocked?'disabled':'')+'>'+
   '<i>'+id+'</i><b>'+esc(stage.title)+'</b><small>'+region+'</small></button></li>';
 }).join('')+'</ol><p class="stage-brief">'+esc(stages[Math.min(unlocked,15)-1].objective)+'</p>';
}
