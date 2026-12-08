import {combatFeed,recentHomeSiege} from '../sim/CombatAlerts.ts';
import {showCosmeticPreview} from '../ui/CosmeticPreview.ts';
import {selectedCosmetic} from '../render/CosmeticView.ts';
import {storeAction,storePanel} from '../ui/CosmeticStoreModal.tsx';
import {updateCosmetics} from '../data/cosmetics.ts';
import {seasonPanel,selectRegalia} from '../ui/SeasonPanel.js';
import {setPalette,loadBindings,remap} from '../ui/Accessibility.ts';
import {MultiplayerLobby} from '../ui/MultiplayerLobby.js';
import {commands,startRecording,currentRecording,recordForSave} from './MatchCommands.js';
import {artSound} from '../data/ArtDef.ts';
import {crownActs} from '../data/aethelgard.ts';
import {stages,completedStages,finishStage} from '../modes/campaign/stages.ts';
import {crownObjective} from '../modes/campaign/CrownCampaign.ts';
import {CutsceneDirector} from '../render/CutsceneDirector.ts';
import {ReplayTheater} from '../ui/ReplayTheater.js';
import {MapEditor} from '../ui/MapEditor.tsx';
import {weatherLabels,weatherState} from '../sim/WeatherSystem.ts';
import {canClearRubble} from '../sim/RubbleSystem.ts';

import {skillsPanel,dynastyPanel} from '../ui/SkillTreeModal.tsx';
import {learned} from '../sim/DynastySystem.ts';
import {MatchClock,STEP_SECONDS,encodeReplay} from '../sim/ReplayManager.ts';

import {callIns} from '../data/field-command.ts';
import {buildingCard} from '../ui/BuildingCommandCard.js';
import {productionPopups} from '../render/ProductionPopupSystem.ts';
import {mood} from '../sim/HappinessSystem.ts';
import {deck,icon} from '../ui/CommandCardHUD.tsx';
import {workers} from '../sim/TacticalOrders.ts';
import {toggleMinerals} from '../render/ResourceNodeMesh.ts';
import {branchReady} from '../sim/IndustrySystem.ts';
import {branches as frontierBranches,supernatural} from '../data/frontier.ts';
import {missionText} from '../modes/campaign/stage1.ts';
import {voice,resetVoice} from '../audio/VoiceOverManager.ts';
import {checkpoint,latest} from '../core/SaveManager.ts';
import {installTactics} from './tactical-ui.js';
import {commanderModal,earned} from '../ui/CommanderSelectionModal.tsx';
import {techModal,filterTree} from '../ui/TechTreeModal.tsx';
import {diplomacyModal} from '../ui/DiplomacyModal.tsx';

import {loadout} from '../sim/EquipmentSystem.ts';
import {rarities} from '../data/equipment.ts';
import {equipmentPanel} from '../ui/CommanderEquipmentPanel.tsx';
let inspectedHero=null;
import {newHeroProgress} from './heroes.js';
const commandView={group:'All',name:'Admiral Yi Sun-sin'},treeView={domain:'All Unified Tree',search:''},dipView={sort:'rank',dir:1,quick:false,unknown:false};
let leaderRecord={};try{leaderRecord=JSON.parse(localStorage.getItem('kingdoms.leaders')||'{}')||{};}catch{}
let medals=[];try{medals=JSON.parse(localStorage.getItem('kingdoms.medals')||'[]');if(!Array.isArray(medals))medals=[];}catch{}
import {airUnits,hangars} from '../data/airUnits.ts';


import {ships,dockNames} from '../data/ships.ts';
import {visibleShip,seaTradeOpen} from '../sim/NavalSystem.ts';

import {fleetPanel} from '../ui/Maritime.ts';
import {advisorTip,advisorCard} from '../ui/AdvisorSystem.tsx';
import {eventModal} from '../ui/EventModal.tsx';
import {readSettings,saveSettings,settingsModal} from '../ui/SettingsModal.tsx';
import {tradeModal} from '../ui/TradeModal.tsx';
import {categories,category,updateResourceBar,worldPills} from '../ui/KingdomHUD.ts';
import {trading} from '../sim/TradeSystem.ts';
import {lPath} from '../sim/RoadSystem.ts';
import {royalBoons,futureTechs} from '../modes/Survival.ts';
let tradeTab=0,pinned=false;
import {AppRouter} from '../core/AppRouter.ts';
import {AudioManager,musicFor} from '../audio/AudioManager.ts';
const prefs=readSettings(localStorage);loadBindings(localStorage);
function applyAccessibility(){setPalette(prefs.palette);document.documentElement.style.setProperty('--interface-scale',String(parseInt(prefs.uiScale)/100));}
applyAccessibility();
let currentTip=null,tipRecord=[];
try{tipRecord=JSON.parse(localStorage.getItem('kingdoms.tips')||'[]');}catch{}
const router=new AppRouter(),audio=new AudioManager();
audio.pack=selectedCosmetic('music')?.id;
let sampleTimer;
function setAudioPack(pack){
 if(pack!==audio.pack){audio.pack=pack;audio.setMusicState(audio.state,true);}
}
function restoreAudioPack(){
 clearTimeout(sampleTimer);setAudioPack(selectedCosmetic('music')?.id);
}
window.addEventListener('kingdoms-cosmetics',restoreAudioPack);
window.addEventListener('storage',event=>{if(event.key==='kingdoms.cosmetics.1')restoreAudioPack();});
window.addEventListener('kingdoms-audition',event=>{
 clearTimeout(sampleTimer);setAudioPack(event.detail);
 sampleTimer=setTimeout(restoreAudioPack,4000);
});
for(const event of ['pointerdown','keydown'])window.addEventListener(event,()=>audio.unlock(),{once:true});
let drawer='';
import {formations} from './formations.js';
import {spellTray,factoryControls} from '../ui/SpellTrayHUD.tsx';

import {researchOutput} from './research.js';
import {catalog,eras,goods,icons,factions} from './catalog.js';
import {mobileCamp,chapters,spawn,newGame,tick,available,costFor} from './sim.js';
import {climate} from './kingdom.js';
import {Valley} from './valley.js';
import {readSlot,writeSlot,decode} from './saves.js';
import {cells} from './navigation.js';
import {btn,esc,stats,content} from './panels.js';
const {
 acquireGear,activate,airlift,allocate,appoint,cancelResearch,capstone,castBound,
 chooseBoon,chooseCrownEnding,chooseLeader,deployCallIn,directive,dispatch,dispatchRoute,emergencyCharter,
 escort,evolve,exchange,flyTo,formSquad,future,heir,hireEscort,
 investigateSylvanis,launchShip,learn,marry,minorDeal,negotiate,nextEra,order,
 pact,place,purchase,recruitAir,redeemSylvanis,relocateCamp,research,resolveAmbush,
 resolveStory,respec,roadPlan,scholar,serviceBuilding,shipCommand,skipPrep,smeltBronze,
 spy,startRubbleClear,steer,summonHero,train,voyage
}=commands;
const $=id=>document.getElementById(id);
let techSignature="",dipSignature='';
const matchClock=new MatchClock();
let s=null,playing=false,section='',selected=null,tool='',cat='All',speed=1,keys=[],hint='',last=0,auto=0,ui=0,timer;
const multiplayer=new MultiplayerLobby(()=>{close();$("home").hidden=true;},menu);
multiplayer.resume();
const demo=newGame({mode:'Sandbox',size:32,free:true,era:5,opponents:2});
for(let x=9;x<=20;x++)for(const z of [10,18])if(x!==14&&x!==15)place(demo,'Stone Wall',x,z);
for(let z=11;z<18;z++)for(const x of [9,20])place(demo,'Stone Wall',x,z);
for(const [n,x,z] of [['Stone Gate',14,18],['Stone Gate',14,10],['Castle Keep',15,13],['Library',12,13],['Great Library',17,13],['Market',16,15],['Farm',12,15],['Stone Bastion Tower',9,9],['Stone Bastion Tower',20,19]])place(demo,n,x,z);
$('call-ins').insertAdjacentHTML('beforeend',Object.entries(callIns).map(([key,d])=>btn('field-command',d.label+' · '+d.cost+' CP',key)).join(''));
const valley=new Valley($('valley'),clickMap);
const cutscenes=new CutsceneDirector(document.body,prefs,audio);
const mapEditor=new MapEditor();
const theater=new ReplayTheater(valley,menu);
valley.cutscenes=cutscenes;
let sagaAnnouncement='';
let pendingRubble=null;
valley.configure(prefs);
document.body.dataset.animation=prefs.animation;
document.body.classList.toggle('upscale',prefs.upscale);
for(const key of ['master','music','sfx','ambient','ui','voice'])audio.set(key,prefs[key]/100);
audio.set('muted',prefs.muted);
valley.isRoad=()=>playing&&catalog[tool]?.kind==='road';
valley.paint=(from,to,commit)=>{const points=lPath(from,to),plan=roadPlan(s,tool,points,commit);valley.previewRoad(commit?[]:points,!!plan.tiles);notify(plan.message);if(commit)hud();};

const spellUI=spellTray(valley,()=>({s,playing,section,drawer}),notify);
const controls=installTactics({valley,get:()=>({s,playing,section,tool,selected,prefs}),select:id=>{selected=id;},setTool:v=>{tool=v;},hud,notify,action,place,directive,deck,audio});
function recent(){try{return decode(readSlot('recent'));}catch{return null;}}
function notify(text){if(!text)return;$('notice').textContent=text;clearTimeout(timer);timer=setTimeout(()=>$('notice').textContent='',3000);if($('feedback'))$('feedback').textContent=text;}
let restartState,elapsedSave=0,milestone='',saveBadge=0,latestSave;
function autosave(manual=false){if(!playing||s.defeated||!s.buildings.some(b=>b.id===s.primaryHall||!s.primaryHall&&b.name==='Town Hall'&&b.owner===s.faction))return;const focus=valley.state===s?valley.focus:s.camera||s.buildings.find(b=>b.id===s.primaryHall)||{x:7,z:7};s.camera={x:focus.x,z:focus.z,zoom:valley.state===s?valley.zoom:s.camera?.zoom??9};checkpoint(recordForSave(s),manual).catch(()=>notify('Checkpoint storage is full'));$('saving').textContent='Auto-saving…';clearTimeout(saveBadge);saveBadge=setTimeout(()=>$('saving').textContent='',1500);}
function save(id='recent'){if(s?.defeated)return false;try{if(id!=='recent')autosave(true);writeSlot(id,recordForSave(s));return true;}catch{notify('Storage unavailable. Export JSON to keep this game.');return false;}}
function close(){document.querySelector('.tree-scroll')?._linksObserver?.disconnect();valley.diplomacy=false;for(const k of ['--event-x','--event-y','--tail-x'])$('panel').style.removeProperty(k);if(section==='story'&&s?.story)s.story.deferred=true;$('panel').removeAttribute('data-panel');router.close();section='';if($('panel').open)$('panel').close();$('tooltip').hidden=true;}
let skillFocus=null,chosenSkill=null;
function panel(id){
 if(drawer){drawer='';$('drawer').hidden=true;}
 $('battle-menu').open=false;
 $('call-ins').open=false;
 $('realm').querySelector('details[open]')?.removeAttribute('open');
 $('tooltip').hidden=true;
 document.querySelector('.tree-scroll')?._linksObserver?.disconnect();valley.diplomacy=id==='diplomacy';const treeScroll=id==='tech'&&section==='tech'?document.querySelector('.tree-scroll')?.scrollTop||0:0;const [title,html]=id==='store'?storePanel():id==='season'?seasonPanel():id==='skills'?skillsPanel(s,skillFocus):id==='dynasty'?dynastyPanel(s):id==='spell-factory'?['Spell Factory',factoryControls(s,s.buildings.find(b=>b.id===selected),btn)]:id==='equipment'?equipmentPanel(s,inspectedHero,btn,esc,icon):id==='commander'?commanderModal(s,commandView,medals,content('commander',s)[1],leaderRecord):id==='tech'?techModal(s,treeView):id==='diplomacy'?diplomacyModal(s,dipView):id==='airfield'?airfieldPanel():id==='settings'?settingsModal(prefs):id==='story'?eventModal(s):id==='fleet'?fleetPanel(s,s.buildings.find(b=>b.id===selected),btn):id==='trade'?tradeModal(s,tradeTab,btn,esc):id==='events'?eventPanel():content(id,s,['index','saves'].includes(id)?recent():null);section=id;$('panel').dataset.panel=id;router.panel(id);$('title').textContent=title;$('overline').textContent=playing?s.faction+' / '+eras[s.era-1]:'The Kingdoms / War Camp';$('body').innerHTML=html+'<p id="feedback" aria-live="polite"></p>';if(!$('panel').open)$('panel').showModal();if(id==='tech'){filterTree(treeView.search);const scroller=document.querySelector('.tree-scroll');if(scroller)scroller.scrollTop=treeScroll;}if(id==='store')showCosmeticPreview($('body').querySelector('[data-preview]'));if(id==='multi')multiplayer.mount($('body'));if(id==='audio')document.querySelectorAll('[data-mix]').forEach(el=>el.value=audio.settings[el.dataset.mix]);}
function airfieldPanel(){
 const base=s.buildings.find(b=>b.id===selected);
 const stationed=s.air.filter(u=>u.owner===s.faction&&hangars[airUnits[u.name].era-1]===base?.name);
 return [base?.name||'Airfield',Object.values(airUnits).filter(d=>hangars[d.era-1]===base?.name).map(d=>'<div class="row"><b>'+esc(d.name)+'</b> '+esc(d.description)+' '+btn('recruit-air','Launch · '+Object.entries(d.cost).map(([k,n])=>n+k).join(' '),d.name,!s.free&&Object.entries(d.cost).some(([k,n])=>s.stock[k]<n))+'</div>').join('')+(stationed.length?'<h3>Air wing</h3>'+stationed.map(u=>btn('select-air',u.name+' · '+Math.ceil(u.hp)+' HP',u.id)).join(' '):'')];
}
function refreshOpenPanel(){
 if(section==='diplomacy'){
  const sig=JSON.stringify([s.contacts,s.treaties,s.navVersion,s.era,...['Cu','Bz','I','Al'].map(k=>s.stock[k]>=20),Math.floor(s.time/6)]);
  if(sig!==dipSignature&&!document.querySelector('.deal-icon:is(:hover,:focus)')){dipSignature=sig;panel('diplomacy');}
 }else if(section==='trade'){
  const template=document.createElement('template');
  template.innerHTML=tradeModal(s,tradeTab,btn,esc)[1];
  const next=template.content.querySelector('#trade-page'),page=$('trade-page');
  if(page&&next&&page.innerHTML!==next.innerHTML&&!page.contains(document.activeElement))page.replaceChildren(...next.childNodes);
 }else if(section==='events'){
  const [,html]=eventPanel();
  if($('body').dataset.events!==html){panel('events');$('body').dataset.events=html;}
 }
}
function survivalRecord(){
 try{return JSON.parse(localStorage.getItem('kingdoms.survival'))||{};}catch{return {};}
}
function recordSurvival(){
 if(!s.wave&&s.mode!=='Endless')return;
 const record=survivalRecord();
 if(s.wave){
  s.runId??=crypto.randomUUID();
  const entry={id:s.runId,wave:s.wave.number,kills:s.wave.kills,mitigated:s.wave.mitigated,
   hero:s.units.find(u=>u.hero&&u.owner===s.faction)?.name||'None'};
  const previous=record.runs||(record.wave?[{id:'legacy',wave:record.wave,kills:record.kills||0,mitigated:record.mitigated||0,hero:record.hero||'None'}]:[]);
  record.runs=[...previous.filter(run=>run.id!==entry.id),entry]
   .sort((a,b)=>b.wave-a.wave||b.kills-a.kills||b.mitigated-a.mitigated).slice(0,5);
  Object.assign(record,record.runs[0]);
 }else{
  record.years=Math.max(record.years||0,Math.floor(s.time/60));
  record.score=Math.max(record.score||0,s.score);
 }
 try{localStorage.setItem('kingdoms.survival',JSON.stringify(record));}catch{}
}
function eventPanel(){
 const w=s.wave,record=survivalRecord();
 return ['Events & era crises',w?`<h3>Wave ${w.number} · ${w.phase}</h3><p>${esc(w.mutator||'Fortify the four approaches')} · ${w.kills} kills</p>`+(w.phase==='Prep'?btn('skip','Call next wave · +25 Gold'):w.phase==='Boon'?Object.entries(royalBoons).map(([k,v])=>btn('boon',v,k)).join(' '):'')+'<h3>Local leaderboard</h3><ol>'+(record.runs||[]).map(run=>'<li>Wave '+run.wave+' · '+run.kills+' kills · '+Math.round(run.mitigated)+' damage blocked · '+esc(run.hero)+'</li>').join('')+'</ol>':
 s.mode==='Endless'?'Crisis · '+esc(s.crisisUntil>s.time?s.crisis:'Peace')+' · next in '+Math.ceil(s.nextCrisis-s.time)+'s<p>Best years survived · '+(record.years||0)+' · Highest era score '+(record.score||0)+'</p>'+futureTechs.map(n=>btn('future',n+' · '+(s.future[n]||0),n,!s.futureOpen)).join(' '):'<p>'+esc(s.news)+'</p>'];
}
function openBuild(filter='All',search=''){
 drawer='build';cat=filter;$('search').value=search;$('drawer').hidden=false;$('build-content').hidden=false;$('army-content').hidden=true;palette();
}
function center(quest=false){
 const own=s.buildings.filter(b=>b.owner===s.faction);
 const site=quest&&(pinned||!trading(s))&&own.find(b=>b.name==='Trading Outpost');
 const target=site||own.find(b=>b.name==='Town Hall');
 if(target)valley.focus={x:target.x,z:target.z};
}
function menu(){cutscenes.reset();resetVoice();if(playing){recordSurvival();save();const replay=currentRecording();if(replay)try{localStorage.setItem('kingdoms.lastReplay',encodeReplay(replay));}catch{notify('Replay storage is full');}}playing=false;router.home();close();document.body.classList.remove('playing');$('home').hidden=false;$('play').hidden=true;$('esc').hidden=true;$('status').textContent='War Camp';$('home-actions').innerHTML=btn('start','Start Game')+btn('map','Start Campaign')+btn('map-editor','Map Editor')+btn('replays','Spectator Theater')+btn('multi','Multiplayer')+btn('season','Seasonal Epochs')+btn('store','Cosmetic Store')+btn('factions','Faction')+btn('continue','Continue','',!recent())+btn('saves','Load File')+btn('index','Index / Collection')+btn('credits','Credits');}
let pendingCallIn=null;
function begin(state){matchClock.reset();cutscenes.reset(state);sagaAnnouncement='';pendingCallIn=null;pendingRubble=null;skillFocus=chosenSkill=null;spellUI.reset();controls.reset();resetVoice();restartState=state.time===0&&!state.defeated&&state.buildings.some(b=>b.id===state.primaryHall)?JSON.stringify(state):null;elapsedSave=0;milestone='';audio.nextAmbient=0;currentTip=null;$('advisor').innerHTML='';state.eventFrequency=prefs.frequency;startRecording(state,matchClock);tradeTab=0;pinned=false;s=state;playing=true;router.play(s.mode);drawer='';$('drawer').hidden=true;selected=null;tool='';cat='All';speed=1;$('search').value='';hint='Select a card to build, or select a unit and click its destination.';close();document.body.classList.add('playing');$('home').hidden=true;$('play').hidden=false;$('esc').hidden=false;auto=0;save();palette();hud();if(state.mode==='Campaign')voice('brief',prefs,audio);}
function hud(){if(!s)return;document.body.dataset.leader=s.lead||'Admiral Yi Sun-sin';controls.refresh();$('mission').textContent=s.grand?stages[s.grand.id-1].objective:s.saga?crownObjective(s):s.era===3&&s.escortMission?'Supply caravan · '+Math.round(s.escortMission.progress*100)+'% · '+Math.ceil(s.units.find(u=>u.id===s.escortMission.id)?.hp||0)+' HP':missionText(s);$('status').textContent=(s.grand?stages[s.grand.id-1].title:s.saga?crownActs[s.era-1].title:s.mode==='Campaign'?chapters[s.era-1][0]:s.mode)+' · '+eras[s.era-1];const o=[...s.air,...(s.fleet||[]),...s.units,...s.buildings].find(v=>v.id===selected);
 $('weather-label').textContent=weatherLabels[weatherState(s)];
 const info=s.victory?'Civilization victory · Aether Citadel complete':s.defeated?'Kingdom defeated · open the menu to load or start again':s.hallLost?'Rebuild the Town Hall within '+Math.ceil(60-s.hallLost)+'s':o?o.name+' · '+Math.ceil(o.hp)+' HP · '+(o.order||(airUnits[o.name]?o.y.toFixed(1)+' tiles altitude':'')|| (o.ready>0?Math.ceil(o.ready)+'s remaining':'Complete'))+(o.owner===s.faction&&o.ready===0&&(catalog[o.name].culture||o.name==='Town Hall')?' · '+researchOutput(s,o).toFixed(2)+' RP/s before kingdom modifiers · '+(catalog[o.name].culture||0)+' Culture/s':''):hint;
 const boss=[...s.units,...s.fleet].find(u=>u.bossId&&u.hp>0);
 $('boss-health').hidden=!boss;if(boss){$('boss-health').firstElementChild.textContent=boss.title;$('boss-health').lastElementChild.value=boss.hp/boss.maxHP;}
 $('command-points').textContent=(s.cp||0)+' CP';
 for(const button of $('call-ins').querySelectorAll('[data-act=field-command]'))button.disabled=(s.cp||0)<callIns[button.dataset.value].cost;
 if(s.eurekaNews?.length)notify(s.eurekaNews.shift());
 spellUI.refresh();updateResourceBar($('resource-bar'),s);
 const army=s.units.filter(u=>u.owner===s.faction),hero=army.find(u=>u.hero);
 const badges=['♜','☗','❧','♨','✧','✿','⚒','☠','➶','♞'];
 const emblem=badges[Object.keys(factions).indexOf(s.faction)];
 const portrait=hero?'<button class="portrait" style="border-color:'+rarities[Math.max(...loadout(hero))].color+'" data-act="heroes" title="'+esc(hero.name)+'"><img alt="'+esc(hero.name)+'" src="/public/assets/portraits/'+encodeURIComponent(hero.name.toLowerCase().replaceAll(' ','-'))+'.png"></button>':btn('heroes','♞ Heroes');
 let crest='<i class="faction-crest" style="background:'+factions[s.faction][1]+'">'+emblem+'</i><strong>'+esc(factions[s.faction][0])+' · '+['I','II','III','IV','V'][s.era-1]+'</strong><br>⚔ '+Math.round(army.reduce((n,u)=>n+catalog[u.name].attack,0))+' '+btn('ledger',mood(s.happiness).face+' '+Math.round(s.happiness)+'%')+portrait+(o||s.defeated||s.victory||s.hallLost?'<br>'+esc(info):'')+(o?.owner===s.faction&&o.ready===0?btn('service','Repair','Repair')+(['Fortress','Stone Bastion Tower'].includes(o.name)?btn('service','Garrison','Garrison')+btn('service','Release','Release'):'')+(o.name==='Arrow Tower'?btn('service','Upgrade','Upgrade'):mobileCamp(s,o)?btn('relocate','Relocate camp'):'')+(['House of Wisdom','Grand Opera & Museum'].includes(o.name)?btn('service','Curate','Curate'):''):'');
 if(o?.owner===s.faction&&o.name==='Spell Factory'&&!o.ready)crest+=btn('spell-factory','Open spell recipes');
 if(o?.owner===s.faction&&o.ready===0)for(const d of Object.values(catalog))if(d.trainers?.includes(o.name)&&available(s,d))crest+=btn('train-class','Train '+d.name,d.name);
 if(o?.owner===s.faction&&o.name==='Arrow Tower'&&!o.ready)for(const br of frontierBranches){for(const [n,req] of [[br.tower,br.factory],...(supernatural(s.faction)?[[br.spire,br.shrine]]:[])])crest+=btn('evolve',n,n,!branchReady(s,req));}
 if(o?.owner===s.faction&&o.name==='Hall of Generals'&&!o.ready)crest+=btn('commander','Commander hall');
 if(o?.owner===s.faction&&ships[o.name]?.cargo&&!o.captain)crest+=btn('ship-command','Assign captain','captain');
 if(o?.owner===s.faction&&['Galleon Ship','Battleship'].includes(o.name)&&!o.refit)crest+=btn('ship-command','Refit · 40 Iron','refit');
 if(o?.owner===s.faction&&dockNames.includes(o.name)&&!o.ready)crest+=btn('fleet','Open shipyard');
 if(o?.owner===s.faction&&ships[o.name]){
  const d=ships[o.name];crest+=' '+(d.berths?btn('ship-command','Embark '+o.passengers.length+'/'+d.berths,'embark')+btn('ship-command','Land','land'):'')+(o.name==='Submarine'?btn('ship-command',o.submerged?'Surface':'Submerge','dive'):'')+(o.name==='Caravel Explorer'?btn('ship-command','Expedition','explore'):'');
 }
 if(o?.owner===s.faction){
  if(canClearRubble(o)&&Object.keys(s.rubble||{}).length)crest+=btn('clear-rubble','Clear rubble · 5s',o.id);
  if(!o.ready&&hangars.includes(o.name))crest+=btn('airfield','Recruit aircraft');
  if(!o.ready&&o.name==='Iron Smeltery')crest+=btn('smelt','Smelt 10 Bronze');
  if(!o.ready&&o.name==='Anti-Air Flak Tower')crest+=o.sam?' · SAM online':btn('service','Upgrade to SAM','SAM');
  if(o.name==='Helicopter')crest+=btn('airlift','Board '+o.passengers.length+'/8','board')+btn('airlift','Deploy','deploy');
 }
 const isBuilding=o?.owner===s.faction&&s.buildings.includes(o);
 $('realm').classList.toggle('building-selected',!!isBuilding);
 if($('realm').dataset.content!==crest||$('realm').dataset.entity!==String(selected)){
  if(isBuilding)buildingCard($('realm'),o,crest);
  else if(o&&$('deck').childElementCount){
   const actions=document.createElement('template');actions.innerHTML=crest;
   const buttons=[...actions.content.querySelectorAll('button[data-act]')].filter(b=>!['heroes','ledger'].includes(b.dataset.act));
   $('realm').replaceChildren();
   if(buttons.length){
    const options=document.createElement('details'),label=document.createElement('summary');
    label.textContent='Unit actions';options.append(label,...buttons);$('realm').append(options);
   }
  }else $('realm').innerHTML=crest;
  $('realm').dataset.content=crest;$('realm').dataset.entity=String(selected);
 }
 document.querySelectorAll('[data-act="trade"]').forEach(el=>el.classList.toggle('trade-locked',!s.tradeUnlocked&&!trading(s)&&!seaTradeOpen(s)));
 worldPills(s,valley,$('jobs'),btn);
 $('army-content').innerHTML=Object.entries(formations).map(([n,f])=>btn('formation',(n==='Square'?'Phalanx / Square':n)+' · '+f.key,n,!o||o.owner!==s.faction||catalog[o.name].kind!=='unit'||!!f.tech&&!s.tech.includes(f.tech))).join('');
 const timer=(text,f)=>`<span class="timer"><i style="--progress:${Math.max(0,Math.min(1,f))*360}deg"></i>${esc(text)}</span>`;
 let timers=s.trips.map(t=>timer('Expedition · '+Math.max(0,Math.ceil(t.end-s.time))+'s',1-(t.end-s.time)/[30,60,120][t.i])).join('')+s.projects.map(p=>timer(p.name+' · '+Math.ceil(p.remaining)+' RP',1-p.remaining/p.cost)).join('')+(s.mode==='Campaign'&&!s.saga&&!s.grand?timer('Boss wave · '+Math.ceil((s.nextBoss??240)-s.time)+'s',1-((s.nextBoss??240)-s.time)/240):'');
 timers+=(s.wave?timer('Wave '+(s.wave.number+(s.wave.phase==='Prep'?1:0))+' · '+s.wave.phase+(s.wave.phase==='Prep'?' '+Math.max(0,Math.ceil(s.wave.until-s.time))+'s':''),s.wave.phase==='Prep'?1-(s.wave.until-s.time)/45:1):'')+btn('quest-pan',pinned||!trading(s)?'Build a Trading Outpost · '+(trading(s)?1:0)+'/1 →':s.wave?'Survive wave '+Math.max(1,s.wave.number)+(s.wave.number%5===0&&s.wave.number?' boss':'')+' →':'Town Hall →');
 if($('timers').dataset.content!==timers){$('timers').innerHTML=timers;$('timers').dataset.content=timers;}
 $('story-badge').hidden=!s.story;
 const tip=advisorTip(s,prefs,tipRecord,currentTip);
 if(tip?.[0]!==currentTip?.[0]||!tip&&$('advisor').innerHTML){currentTip=tip;if(tip){s.tipShownAt=s.time;audio.speak(tip[0]);}$('advisor').innerHTML=advisorCard(tip);
  if(!tip)audio.stopVoice();
 }
 $('alerts').textContent=combatFeed(s);

}
function palette(){const cats=s.seaMap?[...categories,'Maritime']:categories;
 $('tabs').innerHTML=cats.map(c=>btn('filter',c,c,false,c===cat?'on':'')).join('');
 const list=Object.values(catalog).filter(d=>(available(s,d)||pinned&&d.name==='Trading Outpost')&&(cat==='All'||category(d)===cat));
 if(cat==='Terrain'&&s.mode==='Sandbox')for(const n of ['grass','forest','stone','iron','water'])list.push({name:n,kind:'terrain',cost:{},seconds:0});
 keys=[];$('rail').innerHTML=list.filter(d=>d.name.toLowerCase().includes($('search').value.toLowerCase())).map((d,i)=>{if(i<9)keys.push(d.name);return `<button class="card build-card ${tool===d.name?'on':''}" data-act="tool" data-value="${esc(d.name)}"><b><em>${icon(d.name)||icons[d.kind]||'◇'}</em>${esc(d.name)}</b><span>${Object.entries(costFor(s,d)).map(([k,n])=>n+k).join('　')||'Paint terrain'}　${d.seconds?d.seconds+'s':'Instant'}</span></button>`;}).join('')||'<span class="muted">No available actions in this category.</span>';}
function clickMap(x,z,button,airId,e){if(multiplayer.click(x,z,button,e))return;if(!playing||$('panel').open)return;if(pendingCallIn){if(button===0)notify(deployCallIn(s,pendingCallIn,{x,z}));pendingCallIn=null;hud();return;}
 if(pendingRubble){if(button===0)notify(startRubbleClear(s,s.units.find(u=>u.id===pendingRubble),{x,z}));pendingRubble=null;hud();return;}
 if(spellUI.click(x,z,button)){hud();return;}if(controls.click(x,z,button,e,airId))return;if(!tool&&button===0&&airId){selected=airId;const u=s.air.find(a=>a.id===airId);if(u)commands.discover(s,u.name,u.owner);hud();return;}const tx=Math.round(x),tz=Math.round(z);if(tx<0||tz<0||tx>=s.size||tz>=s.size)return;
 const selectedAir=s.air.find(u=>u.id===selected);
 const selectedShip=s.fleet?.find(u=>u.id===selected);
 if(button===2){hint=selectedAir?flyTo(s,selectedAir,tx,tz):selectedShip?steer(s,selectedShip,{x:tx,z:tz}):order(s,s.units.find(u=>u.id===selected),tx,tz);notify(hint);}
 else if(tool==='Relocate camp'){hint=relocateCamp(s,selected,tx,tz);notify(hint);if(hint.endsWith(' relocated'))tool='';}
 else if(tool){if(catalog[tool])hint=place(s,tool,tx,tz);else if(s.mode==='Sandbox'){
 if(s.navgrid[tx+','+tz]||s.units.some(u=>Math.hypot(u.x-tx,u.z-tz)<1)){notify('Choose unoccupied terrain');return;}
 commands.paintTerrain(s,tx,tz,tool);valley.terrain(s);hint='Terrain painted';}if(hint.endsWith(' placed'))audio.cue('placement');notify(hint);}
 else{const o=s.fleet?.find(u=>visibleShip(s,u,s.faction)&&Math.hypot(u.x-x,u.z-z)<.8)||s.units.find(u=>Math.hypot(u.x-x,u.z-z)<.72)||s.buildings.find(b=>cells(b).some(([a,c])=>Math.abs(a-x)<.65&&Math.abs(c-z)<.65));if(o&&(!valley.visibleCells||o.owner===s.faction||valley.visibleCells[tz*s.size+tx])){selected=o.id;commands.discover(s,o.name,o.owner);if(o.name==="Traveler's Guildhall"&&o.owner===s.faction)panel('trips');}else if(selected)hint=selectedAir?flyTo(s,selectedAir,tx,tz):selectedShip?steer(s,selectedShip,{x:tx,z:tz}):order(s,s.units.find(u=>u.id===selected),tx,tz);}hud();}
$('body').addEventListener('dragstart',e=>{const b=e.target.closest('[data-skill][draggable="true"]');if(b)e.dataTransfer.setData('text/plain',b.dataset.value);});
$('body').addEventListener('dragover',e=>{if(e.target.closest('[data-slot]'))e.preventDefault();});
$('body').addEventListener('drop',e=>{
 const b=e.target.closest('[data-slot]');if(!b||section!=='skills')return;e.preventDefault();
 chosenSkill=e.dataTransfer.getData('text/plain');action('bind-skill',b.dataset.value);
});
function action(a,v){
 if(cutscenes.active)return;
 if(a==='store'&&!v){panel('store');updateCosmetics(localStorage,'collect').then(()=>{if(section==='store')panel('store');});return;}
 if(a.startsWith('store-')){storeAction(a,v).then(()=>{if(section==='store')panel('store');});return;}
 if(a==='season'){panel('season');return;}
 if(a==='regalia'){selectRegalia(v).then(()=>{if(section==='season')panel('season');});return;}
 if(a==='replays'&&!playing){$('home').hidden=true;theater.open(localStorage.getItem('kingdoms.lastReplay'));return;}
 if(a==='map-editor'){
  panel('map-editor');
  mapEditor.mount($('body'),(scenario,options)=>begin(newGame({...options,scenario,free:options.mode==='Sandbox'})));
  return;
 }
 if(a==='clear-rubble'&&playing){
  const worker=s.units.find(u=>u.id===Number(v)&&u.owner===s.faction);
  if(canClearRubble(worker)){pendingRubble=worker.id;pendingCallIn=null;notify('Choose a rubble tile to clear');}
  return;
 }
 if(a==='spy'||a==='royal-deal'||a==='minor-deal'||a==='reparations'){
  let message;
  if(a==='spy')message=spy(s,v);
  if(a==='royal-deal'){const [f,type]=v.split('|');message=negotiate(s,f,type,spawn);}
  if(a==='minor-deal'){const [id,op]=v.split('/');message=minorDeal(s,+id,op,spawn);}
  if(a==='reparations')message=commands.reparations(s,v);
  panel('diplomacy');notify(message);return;
 }
 if(a==='skills'||a==='dynasty'){if(!playing)return;skillFocus=Number(v)||selected;chosenSkill=null;panel(a);return;}
 if(['marry','heir','profession'].includes(a)){
  const [id,arg]=String(v).split('/');const ok=a==='heir'?heir(s,+id):a==='marry'?marry(s,+id,+arg):appoint(s,+id,arg);
  panel('dynasty');notify(ok?'House records updated':'This family arrangement is unavailable');return;
 }
 if(['learn-skill','bind-skill','cast-skill'].includes(a)){
  const [id,arg]=String(v).split('/'),u=s.units.find(h=>h.id===+id&&h.owner===s.faction);
  if(a==='cast-skill'){notify(castBound(s,u,+arg));hud();return;}
  if(a==='learn-skill'){if(learned(u,arg)||commands.houseSkill(s,u,arg))chosenSkill=v;}
  else if(chosenSkill?.split('/')[0]===id&&commands.bindSkill(s,u,chosenSkill.split('/')[1],+arg))chosenSkill=null;
  skillFocus=+id;panel('skills');return;
 }
 if(a==='field-command'&&playing&&callIns[v]){pendingCallIn=v;notify(callIns[v].label+' · choose a point on the battlefield');return;}
 if(a==='equipment'){inspectedHero=Number(v)||null;panel('equipment');return;}
 if(a==='gear-craft'||a==='gear-equip'){const [id,slot,tier]=v.split('|').map(Number);const result=acquireGear(s,id,slot,tier,a==='gear-craft');inspectedHero=id;panel('equipment');notify(result);hud();return;}
 if(playing&&a==='spell-factory'){panel(a);return;}
 if(playing&&spellUI.action(a,v,selected)){hud();if(section==='spell-factory')panel('spell-factory');return;}
 if(a==='restart-match'){begin(restartState?decode(restartState):newGame(s.startOptions||{mode:s.mode,faction:s.faction,era:s.era,size:s.size,free:s.free,seaMap:s.seaMap}));return;}if(a==='latest-match'){if(latestSave)begin(latestSave.state);return;}if(a==='stage-two'){commands.stageTwo(s);close();autosave();hud();return;}
 if((section==='defeat'||section==='stage-win')&&a==='close')return;
 audio.cue(a==='build'?artSound('Build'):a==='tool'?artSound(v):'ui');
 if(a==='story'&&s.story){valley.panTarget={x:s.story.x,z:s.story.z};s.story.deferred=false;panel('story');return;}
 if(a==='story-choice'){const msg=resolveStory(s,+v,spawn);if(!s.story)close();notify(msg);hud();return;}
 if(a==='reset-tips'){tipRecord=[];localStorage.removeItem('kingdoms.tips');if(s){s.dismissedTips=[];s.nextTip=0;delete s.tipShownAt;currentTip=null;hud();}notify('Advisor tips reset');return;}
 if(a==='tip-show'&&currentTip){center();if(currentTip[4]==='Heroes')panel('heroes');else if(currentTip[4]==='Armies')action('armies');else openBuild(currentTip[4],currentTip[3]);
  const anchor=currentTip[4]==='Heroes'?s.units.find(u=>u.hero&&u.owner===s.faction):currentTip[4]==='Armies'?s.units.find(u=>u.owner===s.faction):s.buildings.find(b=>b.owner===s.faction&&b.name===currentTip[3]);if(anchor)valley.panTarget={x:anchor.x,z:anchor.z};}
 if((a==='tip-dismiss'||a==='tip-show')&&currentTip){
  (s.dismissedTips??=[]).push(currentTip[0]);if($('tip-never')?.checked){tipRecord.push(currentTip[0]);localStorage.setItem('kingdoms.tips',JSON.stringify(tipRecord));}
  s.nextTip=s.time+90;hud();return;
 }
 if(a==='train-class'){const base=s.buildings.find(b=>b.id===selected&&b.owner===s.faction&&!b.ready);if(!base||!catalog[v]?.trainers?.includes(base.name))return;let msg='Clear an adjacent training tile';for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1]]){msg=place(s,v,base.x+dx,base.z+dz);if(msg!=='Choose an empty tile')break;}notify(msg);hud();return;}
 if(a==='cmd-view'||a==='cmd-filter'){if(a==='train-class'){const base=s.buildings.find(b=>b.id===selected&&b.owner===s.faction&&!b.ready);if(!base||!catalog[v]?.trainers?.includes(base.name))return;let msg='Clear an adjacent training tile';for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1]]){msg=place(s,v,base.x+dx,base.z+dz);if(msg!=='Choose an empty tile')break;}notify(msg);hud();return;}
 if(a==='cmd-view')commandView.name=v;else commandView.group=v;panel('commander');return;}
 if(a==='cmd-select'){notify(chooseLeader(s,v,spawn,newHeroProgress));panel('commander');save();hud();return;}
 if(a==='mission-pan'){
  if(s.grand){
   const m=s.grand,points=[...m.mines,...m.targets.filter(p=>!p.claimed),...(m.end?[m.end]:[]),m.base];
   const boss=s.units.find(u=>u.id===m.boss);valley.panTarget=boss||points[(m.panIndex||0)%points.length];m.panIndex=(m.panIndex||0)+1;
   return;
  }
  if(s.saga){
   const target=s.units.find(u=>u.id===s.saga.boss)||crownActs[s.era-1];
   valley.panTarget={x:target.x,z:target.z};
   if(section==='quests')close();
  }else{
   const boss=s.units.find(u=>u.id===s.mission?.boss||u.missionWagon);
   if(boss)valley.panTarget={x:boss.x,z:boss.z};
  }
  return;
 }
 if(a==='crown-investigate'||a==='crown-redeem'){notify(a==='crown-investigate'?investigateSylvanis(s):redeemSylvanis(s));autosave();hud();return;}
 if(a==='crown-ending'){if(chooseCrownEnding(s,v)){panel('quests');autosave();hud();audio.cue('victory');}return;}
 if(a==='ore-icons'){toggleMinerals();return;}if(a==='tree-layout'){treeView.layout=v;panel('tech');return;}if(a==='tree-node'){treeView.node=v;panel('tech');return;}if(a==='tree-build'){close();if(!catalog[v]||!available(s,catalog[v])){notify('Requires the parent building, era and technology shown in the tree');return;}action('tool',v);return;}
 if(a==='tech-domain'){treeView.domain=v;panel('tech');return;}
 if(a.startsWith('dip-')){
  if(a==='dip-family'){dipView.family=v;dipView.unknown=false;dipView.negotiating=false;}
  if(a==='dip-rival'){dipView.rival=v;dipView.unknown=false;dipView.negotiating=false;}
  if(a==='dip-unknown'){dipView.unknown=true;dipView.negotiating=false;}
  if(a==='dip-sort'){dipView.dir=dipView.sort===v?-dipView.dir:1;dipView.sort=v;}
  if(a==='dip-quick'){dipView.quick=!dipView.quick;dipView.unknown=false;}
  if(a==='dip-negotiate'){dipView.rival=v;dipView.negotiating=true;}
  panel('diplomacy');return;
 }
 if(a==='airfield'){panel('airfield');return;}
 if(a==='select-air'){const u=s.air.find(unit=>unit.id===Number(v)&&unit.owner===s.faction);if(u){close();selected=u.id;valley.panTarget={x:u.x,z:u.z};hud();}return;}
 if(a==='recruit-air'){const msg=recruitAir(s,v,s.buildings.find(b=>b.id===selected));panel('airfield');notify(msg);return;}
 if(a==='smelt'){notify(smeltBronze(s,s.buildings.find(b=>b.id===selected)));hud();return;}
 if(a==='airlift'){notify(airlift(s,s.air.find(u=>u.id===selected),v==='board'));hud();return;}
 if(a==='fleet'){panel('fleet');return;}
 if(a==='launch-ship'){const msg=launchShip(s,v,selected);panel('fleet');notify(msg);return;}
 if(a==='ship-command'){notify(shipCommand(s,s.fleet.find(u=>u.id===selected),v));hud();return;}
 if(a==='voyage'){const [id,dest]=v.split('|').map(Number);const msg=voyage(s,s.fleet.find(u=>u.id===id),s.buildings.find(b=>b.id===dest));panel('trade');notify(msg);return;}
 if(a==='trade'){if(seaTradeOpen(s)&&!trading(s)){tradeTab=4;panel('trade');return;}if(!s.tradeUnlocked&&!trading(s)){pinned=true;openBuild('Trade','Trading Outpost');notify('Construct a Trading Outpost (50T, 30S, 25G) to unlock trade');}else panel('trade');return;}
 if(a==='trade-tab'){tradeTab=+v;panel('trade');return;}
 if(a==='quantity'){commands.policy(s,'tradeQuantity',+v);panel('trade');return;}
 if(a==='quest-pan'||a==='center'){close();center(a==='quest-pan');if(s.wave&&a==='quest-pan'&&!pinned&&trading(s))panel('events');return;}
 if(a==='roads'){close();openBuild('Roads');return;}
 if(a==='borders'){valley.borders=!valley.borders;close();return;}
 if(a==='endless'||a==='waves'){begin(newGame({mode:a==='endless'?'Endless':'Wave Defense',neutralDensity:$('neutral-density').value,seaMap:a==='waves'&&$('sea-map').value!=='Land valley'?'The Abyssal Ring Sea':$('sea-map').value,faction:$('faction').value,weatherMode:$('weather-mode')?.value}));center();return;}
 if(a==='build'||a==='armies'){drawer=drawer===a?'':a;$('drawer').hidden=!drawer;$('build-content').hidden=drawer!=='build';$('army-content').hidden=drawer!=='armies';if(drawer!=='build')tool='';hud();return;}
 if(a==='mute'){prefs.muted=!audio.settings.muted;saveSettings(localStorage,prefs);audio.set('muted',prefs.muted);notify(audio.settings.muted?'Audio muted':'Audio on');return;}

 if(a==='talent'){commands.talent(s,v);panel('commander');return;}

 if(['realm-map','inbox','settings','events','multi','factions','pause','map','audio','commander','quests','start','wiki','credits','index','saves','tech','heroes','trips','ledger','diplomacy'].includes(a)){panel(a);return;}
 let msg;
 switch(a){
 case 'menu':menu();return;case 'continue':{const g=recent();if(g)begin(g);return;}
 case 'close':close();return;case 'grand-stage':{const id=Number(v);if(Number.isInteger(id)&&stages[id-1]&&id<=completedStages(localStorage)+1)begin(newGame({campaign:'grand',stage:id}));return;}case 'campaign':begin(newGame({campaign:'aethelgard',weatherMode:$('weather-mode')?.value}));return;
 case 'foothills':begin(newGame({weatherMode:$('weather-mode')?.value}));return;
 case 'sandbox':begin(newGame({mode:'Sandbox',neutralDensity:$('neutral-density').value,seaMap:$('sea-map').value,faction:$('faction').value,era:eras.indexOf($('era').value)+1,size:+$('size').value,opponents:+$('opponents').value,free:$('free').value==='Free build',weatherMode:$('weather-mode')?.value}));return;
 case 'store':if(save(v)){panel('saves');notify('Slot '+v+' saved');}return;
 case 'load':try{begin(decode(readSlot(v)));}catch(e){notify(e.message);}return;
 case 'import':$('import-file').click();return;
 case 'export':{const state=s||recent();if(!state)return;const url=URL.createObjectURL(new Blob([JSON.stringify(recordForSave(state),null,2)],{type:'application/json'}));const link=document.createElement('a');link.href=url;link.download='The-Kingdoms.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);return;}
 case 'charter':msg=emergencyCharter(s);break;
 case 'relocate':tool='Relocate camp';notify('Choose a new campsite');return;
 case 'evolve':msg=evolve(s,selected,v);break;
 case 'service':msg=serviceBuilding(s,selected,v);break;
 case 'cancel-research':msg=cancelResearch(s,v);break;
 case 'research':msg=research(s,v);break;case 'advance':{const previous=s.era;msg=nextEra(s);if(s.saga&&s.era!==previous){close();autosave();hud();}break;}case 'scholar':msg=scholar(s);break;
 case 'learn':case 'capstone':{const [id,name]=v.split('|');msg=(a==='learn'?learn:capstone)(s,+id,name);break;}
 case 'tribute':msg=commands.tribute(s);break;
 case 'skip':msg=skipPrep(s);break;
 case 'boon':msg=chooseBoon(s,v);break;
 case 'future':msg=future(s,v);break;
 case 'route':msg=dispatchRoute(s,v,spawn);break;
 case 'hire':msg=hireEscort(s,+v,spawn);break;
 case 'escort':{const [id,u]=v.split('|');msg=escort(s,+id,+u);break;}
 case 'broker':msg=purchase(s,v,spawn);break;
 case 'exchange':{const [k,side]=v.split('|');msg=exchange(s,k,s.tradeQuantity||10,side==='buy');break;}
 case 'boost':msg=commands.boost(s,+v);break;
 case 'ability':msg=activate(s,+v);break;
 case 'formation':msg=formSquad(s,s.units.find(u=>u.id===selected),v);break;
 case 'summon':msg=summonHero(s,v,spawn);break;
 case 'attribute':{const [id,key]=v.split('|');msg=allocate(s,+id,key);break;}
 case 'respec':msg=respec(s,+v);break;
 case 'train':msg=train(s);break;case 'dispatch':msg=dispatch(s,+v);break;case 'ambush':{const [id,c]=v.split('|');msg=resolveAmbush(s,+id,c);break;}
 case 'pact':{const [f,t]=v.split('|');msg=pact(s,f,t);break;}
 case 'speed':speed=({1:2,2:4,4:0,0:1})[speed];hud();return;
 case 'inspect':tool='';selected=null;hint='Select a unit or building';break;
 case 'filter':cat=v;$('rail').scrollLeft=0;break;
 case 'tool':controls.reset();$('drawer').hidden=true;drawer='';tool=v;selected=null;hint='Click an empty tile · '+v;break;
 }if(section)panel(section);palette();hud();notify(msg);
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(b)action(b.dataset.act,b.dataset.value);});
document.addEventListener('input',e=>{const field=e.target;if(field.id==='tech-search'){treeView.search=field.value;filterTree(field.value);return;}if(field.dataset.pref&&field.type==='range'){if(['master','music','sfx','ambient','ui','voice'].includes(field.dataset.pref))audio.set(field.dataset.pref,Number(field.value)/100);const label=field.parentElement.querySelector('output');if(label)label.textContent=field.max==='3'?['Low','Medium','High','Ultra'][+field.value]:field.value+'%';}if(e.target.dataset.mix){const k=e.target.dataset.mix;audio.set(k,Number(e.target.value));prefs[k]=Math.round(Number(e.target.value)*100);saveSettings(localStorage,prefs);}});
document.addEventListener('change',e=>{if(e.target.dataset.bind){remap(localStorage,e.target.dataset.bind,e.target.value);const slot=e.target.dataset.bind;panel('settings');$('body').querySelector('details').open=true;$('body').querySelector('[data-bind="'+slot+'"]').focus();if(playing)hud();return;}const field=e.target.dataset.pref;if(field){
  const v=e.target;prefs[field]=v.type==='checkbox'?v.checked:v.type==='range'?+v.value:v.value;
  if(field==='palette'||field==='uiScale')applyAccessibility();
  if(field==='advisorMode')prefs.advisor=prefs.advisorMode!=='Disabled';
  if(field==='advisor'&&prefs.advisor&&prefs.advisorMode==='Disabled')prefs.advisorMode='Full Tutorial';
  if(field==='windowMode'){document.body.classList.toggle('borderless',prefs.windowMode==='Borderless');if(prefs.windowMode!=='Windowed')document.documentElement.requestFullscreen?.().catch(()=>notify('Fullscreen unavailable'));else if(document.fullscreenElement)document.exitFullscreen();}
  if(['master','music','sfx','ambient','ui','voice'].includes(field))audio.set(field,prefs[field]/100);
  if(field==='muted')audio.set('muted',prefs.muted);
  if(s){if(s.eventFrequency!==prefs.frequency)commands.policy(s,'eventFrequency',prefs.frequency);if(!prefs.advisor)audio.stopVoice();hud();}
  document.body.classList.toggle('upscale',prefs.upscale);saveSettings(localStorage,prefs);if(!['advisor','advisorMode','autoPause','frequency','voice','master','music','sfx','ui','ambient','muted','vsync','fps','windowMode'].includes(field))valley.configure(prefs);
  document.body.dataset.animation=prefs.animation;
  const advanced=$('body').querySelector('details')?.open;panel('settings');$('body').querySelector('details').open=advanced;return;
 }const k=e.target.id;if(k==='quantity'){commands.policy(s,'tradeQuantity',+e.target.value);panel('trade');return;}if(['tax','rations','Economic','Military','Civic'].includes(k))commands.policy(s,k,e.target.value);});
$('search').oninput=palette;$('left').onclick=()=>$('rail').scrollBy({left:-370});$('right').onclick=()=>$('rail').scrollBy({left:370});
$('import-file').onchange=async e=>{const f=e.target.files[0];try{if(f){if(f.size>5e6)throw Error('Save exceeds 5 MB');begin(decode(await f.text()));notify('Save imported');}}catch(err){notify(err.message);}e.target.value='';};
const tooltip=$('tooltip');
const tipTarget='#play button,#play summary,#play [title],#panel button';
const dockTips={
 'realm-map':'Open the realm map',ledger:'Inspect the keep ledger',armies:'Show army formations',
 trade:'Open trade · G',heroes:'Inspect your heroes · H',diplomacy:'Manage diplomacy'
};
function tip(e){
 const b=e.target.closest(tipTarget);
 if(!b)return;
 const building=b.classList.contains('card')&&catalog[b.dataset.value];
 const action=b.dataset.act;
 let label=building
  ? [building.name,stats(building),keys.includes(building.name)?'Hotkey '+(keys.indexOf(building.name)+1):''].filter(Boolean).join(' · ')
  : b.title||b.getAttribute('aria-label')||dockTips[action]||b.textContent.trim();
 if(!label)return;
 const key=b.querySelector('kbd')?.textContent.trim();
 if(key&&(b.title||b.hasAttribute('aria-label')))label+=' · Hotkey '+key;
 const host=b.closest('dialog[open]')||document.body;
 if(tooltip.parentElement!==host)host.append(tooltip);
 tooltip.textContent=label;
 tooltip.hidden=false;
 const r=b.getBoundingClientRect();
 tooltip.style.left=Math.max(4,Math.min(r.left,innerWidth-tooltip.offsetWidth-4))+'px';
 const above=r.top-tooltip.offsetHeight-8;
 tooltip.style.top=(above>=4?above:Math.min(innerHeight-tooltip.offsetHeight-4,r.bottom+8))+'px';
}
for(const event of ['pointerover','focusin'])document.addEventListener(event,tip);
for(const event of ['pointerout','focusout','pointerdown'])document.addEventListener(event,()=>{tooltip.hidden=true;});
document.addEventListener('keydown',e=>{if(e.key.toLowerCase()==='m'&&!e.repeat&&!['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName)){action('mute');if(section==='settings')panel('settings');return;}if(e.key==='Escape'){e.preventDefault();if(pendingCallIn||pendingRubble){pendingCallIn=pendingRubble=null;return;}if(['defeat','stage-win'].includes(section))return;if($('panel').open)close();else if(playing&&($('drawer').hidden===false||tool)){drawer='';tool='';$('drawer').hidden=true;hint='Select a unit or building';hud();}else if(playing)panel('pause');return;}if(!playing||$('panel').open||['INPUT','SELECT'].includes(e.target.tagName))return;const key=e.key.toLowerCase();
 if(key==='g'){action('trade');return;}if(['k','q','e','o'].includes(key)){panel(({k:'commander',q:'quests',e:'trips',o:'settings'})[key]);return;}
 const formation=Object.keys(formations).find(n=>formations[n].key===e.key.toUpperCase());if(formation)action('formation',formation);if(e.key.toLowerCase()==='h')panel('heroes');if(e.key.toLowerCase()==='t')panel('tech');if(drawer==='build'&&keys[+e.key-1])action('tool',keys[+e.key-1]);});
$('panel').oncancel=e=>{e.preventDefault();if(!['defeat','stage-win'].includes(section))close();};window.addEventListener('pagehide',()=>{if(playing){recordSurvival();save();const replay=currentRecording();if(replay)try{localStorage.setItem('kingdoms.lastReplay',encodeReplay(replay));}catch{notify('Replay storage is full');}}});
menu();function nextFrame(){
 if(prefs.vsync)requestAnimationFrame(frame);
 else setTimeout(()=>frame(performance.now()),prefs.fps==='Disabled'?4:Math.max(1,1000/parseInt(prefs.fps)-1));
}
function observeCutscenes(){
 const previous=cutscenes.active;
 cutscenes.observe(s,!['defeat','stage-win'].includes(section));
 if(cutscenes.active&&!previous){valley.cancelPointer();if(section)close();}
 return !!cutscenes.active;
}
function frame(now){if(prefs.fps!=='Disabled'&&now-last<1000/parseInt(prefs.fps)-1){nextFrame();return;}const frameSeconds=(now-(last||now))/1000,dt=Math.min(.25,frameSeconds);last=now;
 if(playing){const alreadyActive=!!cutscenes.active;observeCutscenes();cutscenes.advance(alreadyActive?frameSeconds:0);}
 let cinematic=!!cutscenes.active;
 if(playing){if((s.defeated||s.stageVictory)&&!['defeat','stage-win'].includes(section)){const defeat=s.defeated;if(s.grand&&!defeat)finishStage(localStorage,s.grand.id);close();section=defeat?'defeat':'stage-win';$('title').textContent=defeat?(s.lossReason||'Your Town Hall has fallen — Defeat'):s.grand?'Victory · '+stages[s.grand.id-1].title:'Victory · Foothills secured';$('body').innerHTML='<p>'+Math.floor(s.time)+' seconds survived · '+(s.enemiesDefeated||0)+' enemies defeated · Era '+s.era+' · Waves '+(s.mission?.wave||s.wave?.number||0)+'</p>'+(defeat?btn('restart-match','Restart')+btn('latest-match','Latest save','',true):s.grand?(s.grand.id<15?btn('grand-stage','Continue to Stage '+(s.grand.id+1),s.grand.id+1):''):btn('stage-two','Continue to Stage 2'))+btn('menu','Return to menu');$('panel').showModal();audio.cue(defeat?'defeat':'victory');voice(defeat?'defeat':'victory',prefs,audio);if(defeat){latestSave=null;latest().then(entry=>{if(section==='defeat'&&entry){latestSave=entry;const b=document.querySelector('[data-act=latest-match]');b.disabled=false;b.textContent='Latest save · '+new Date(entry.time).toLocaleTimeString()+' · Era '+entry.state.era;}});}else autosave();}
 if(!cinematic&&!s.stageVictory&&!s.defeated&&!(section==='story'&&prefs.autoPause)){
  matchClock.advance(dt*speed,()=>{
   tick(s,STEP_SECONDS);
   if(observeCutscenes())cinematic=true;
   return !cinematic&&!s.stageVictory&&!s.defeated;
  });
 }
 auto+=dt;if(!cinematic)ui+=dt;if(!s.defeated&&!s.stageVictory){elapsedSave+=speed&&!cinematic?dt:0;const stamp=[s.era,s.escortMission?.done,s.wave?.number,s.wave?.phase,s.mission?.phase,s.mission?.wave,s.saga?.phase].join('/');if(stamp!==milestone||prefs.autosave!=='Off'&&elapsedSave>=60*parseInt(prefs.autosave)){milestone=stamp;elapsedSave=0;autosave();}}
 if(!cinematic&&!section&&['Complete','Choice','Ended'].includes(s.saga?.phase)&&sagaAnnouncement!==s.era+'/'+s.saga.phase){
  sagaAnnouncement=s.era+'/'+s.saga.phase;panel('quests');
 }
 if(auto>5){const lead=s.units.find(u=>u.owner===s.faction&&u.name===s.lead&&u.hero);if(lead&&lead.hero.level>(Number(leaderRecord[s.lead])||0)){leaderRecord[s.lead]=lead.hero.level;localStorage.setItem('kingdoms.leaders',JSON.stringify(leaderRecord));}const gained=earned(s).filter(v=>!medals.includes(v));if(gained.length){medals.push(...gained);localStorage.setItem('kingdoms.medals',JSON.stringify(medals));}recordSurvival();auto=0;}if(ui>.7){if(s.story&&!s.story.deferred&&prefs.frequency!=='Off'&&!section)action('story');if(!['stage-win','defeat'].includes(section))refreshOpenPanel();if(s.wave?.phase==='Boon'&&!section)panel('events');if($('rail').dataset.techCount!==String(s.tech.length)){palette();$('rail').dataset.techCount=s.tech.length;}hud();if(section==='trips'){const t=document.createElement('template');t.innerHTML=content('trips',s)[1];const html=t.content.querySelector('#traveler-list').innerHTML;if($('traveler-list').innerHTML!==html)$('traveler-list').innerHTML=html;}if(section==='tech'){const signature=JSON.stringify([s.tech.length,s.projects.map(p=>[p.name,Math.ceil(p.remaining)])]);if(signature!==techSignature&&document.activeElement?.id!=='tech-search'){techSignature=signature;panel('tech');palette();}}if($('live-rp'))$('live-rp').textContent=Math.floor(s.rp)+' RP';ui=0;}}
 if(playing&&!cinematic&&s.time>=(audio.nextAmbient||0)){audio.weatherAmbience(weatherState(s));audio.nextAmbient=s.time+4;}audio.era=s?.era||1;audio.setMusicState(cinematic?'BOSS_WAVE':musicFor(s,playing));
 if(playing&&s.mission?.boss&&!s.generalAnnounced){s.generalAnnounced=true;voice('boss',prefs,audio);}if(playing&&s.escortMission&&!s.caravanAnnounced){s.caravanAnnounced=true;voice('caravan',prefs,audio);}if(playing&&!s.defeated&&recentHomeSiege(s,.5))voice('siege',prefs,audio);
 if(playing&&s.audioEvents?.length){for(const cue of s.audioEvents.splice(0))typeof cue==='string'?audio.cue(cue):audio.weapon(cue.group,Math.hypot(cue.x-valley.focus.x,cue.z-valley.focus.z),(cue.x-valley.focus.x)/16);}
 spellUI.draw();const spectator=multiplayer.frame(now)||theater.frame(dt);
 // Keep the last camp frame behind a lobby dialog while players negotiate a room.
 if(playing||spectator||!$('panel').open||valley.state!==demo){
  valley.render(spectator||(playing?s:demo),!playing&&!spectator,now,playing?selected:null);
 }
 if(playing)productionPopups(s,valley,$('production-popups'));
 if(section==='story'&&s.story){
  const dialog=$('panel'),point=new THREE.Vector3(s.story.x,.6,s.story.z).project(valley.cam);
  const x=(point.x+1)*innerWidth/2,y=(1-point.y)*innerHeight/2;
  const left=Math.max(10,Math.min(innerWidth-dialog.offsetWidth-10,x-48));
  dialog.style.setProperty('--event-x',left+'px');
  dialog.style.setProperty('--event-y',Math.max(12,Math.min(innerHeight-dialog.offsetHeight-20,y-dialog.offsetHeight-20))+'px');
  dialog.style.setProperty('--tail-x',Math.max(22,Math.min(dialog.offsetWidth-42,x-left-12))+'px');
 }
 if(playing)controls.draw();if(playing)for(const job of $('jobs').children){const p=new THREE.Vector3(+job.dataset.x,1.6,+job.dataset.z).project(valley.cam);job.style.left=(p.x+1)*50+'%';job.style.top=(1-p.y)*50+'%';}
 nextFrame();}
requestAnimationFrame(frame);
