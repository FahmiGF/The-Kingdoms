import {AppRouter} from '../core/AppRouter.ts';
import {AudioManager,musicFor} from '../audio/AudioManager.ts';
const router=new AppRouter(),audio=new AudioManager();
for(const event of ['pointerdown','keydown'])window.addEventListener(event,()=>audio.unlock(),{once:true});
const lobby=new BroadcastChannel('kingdoms-lobby'),member=crypto.randomUUID().slice(0,6),peers=new Map();let ready=false,drawer='';
function lobbyPulse(){
 if(section!=='multi')return;
 const now=Date.now();peers.set(member,{ready,time:now});lobby.postMessage({member,ready});
 for(const [id,p] of peers)if(now-p.time>5000)peers.delete(id);
 $('members').textContent=[...peers].map(([id,p])=>id+' · '+(p.ready?'Ready':'Preparing')).join(' | ');
}
lobby.onmessage=e=>{if(section==='multi'&&typeof e.data?.member==='string')peers.set(e.data.member,{time:Date.now(),ready:e.data.ready===true});};
setInterval(lobbyPulse,1500);
import {formations,formSquad} from './formations.js';
import {summonHero,allocate,respec,learn,capstone} from './heroes.js';
import {researchOutput} from './research.js';
import {catalog,eras,goods,icons,factions} from './catalog.js';
import {emergencyCharter,serviceBuilding,chapters,activate,spawn,newGame,tick,place,order,research,cancelResearch,nextEra,available,costFor,scholar,train,dispatch,resolveAmbush,pact} from './sim.js';
import {climate} from './kingdom.js';
import {Valley} from './valley.js';
import {readSlot,writeSlot,decode} from './saves.js';
import {cells} from './navigation.js';
import {btn,esc,stats,content} from './panels.js';
const $=id=>document.getElementById(id);
let techSignature="";
let s=null,playing=false,section='',selected=null,tool='',cat='All',speed=1,keys=[],hint='',last=0,auto=0,ui=0,timer;
const demo=newGame({mode:'Sandbox',size:32,free:true,era:5,opponents:2});
for(let x=9;x<=20;x++)for(const z of [10,18])if(x!==14&&x!==15)place(demo,'Stone Wall',x,z);
for(let z=11;z<18;z++)for(const x of [9,20])place(demo,'Stone Wall',x,z);
for(const [n,x,z] of [['Stone Gate',14,18],['Stone Gate',14,10],['Castle Keep',15,13],['Library',12,13],['Great Library',17,13],['Market',16,15],['Farm',12,15],['Stone Bastion Tower',9,9],['Stone Bastion Tower',20,19]])place(demo,n,x,z);
const valley=new Valley($('valley'),clickMap);

function recent(){try{return decode(readSlot('recent'));}catch{return null;}}
function notify(text){if(!text)return;$('notice').textContent=text;clearTimeout(timer);timer=setTimeout(()=>$('notice').textContent='',3000);if($('feedback'))$('feedback').textContent=text;}
function save(id='recent'){try{writeSlot(id,s);return true;}catch{notify('Storage unavailable. Export JSON to keep this game.');return false;}}
function close(){router.close();section='';if($('panel').open)$('panel').close();$('tooltip').hidden=true;}
function panel(id){const [title,html]=content(id,s,['index','saves'].includes(id)?recent():null);section=id;router.panel(id);$('title').textContent=title;$('overline').textContent=playing?s.faction+' / '+eras[s.era-1]:'The Kingdoms / War Camp';$('body').innerHTML=html+'<p id="feedback" aria-live="polite"></p>';if(!$('panel').open)$('panel').showModal();if(id==='multi')lobbyPulse();if(id==='audio')document.querySelectorAll('[data-mix]').forEach(el=>el.value=audio.settings[el.dataset.mix]);}
function menu(){if(playing)save();playing=false;router.home();close();document.body.classList.remove('playing');$('home').hidden=false;$('play').hidden=true;$('esc').hidden=true;$('status').textContent='War Camp';$('home-actions').innerHTML=btn('start','Start Game')+btn('map','Start Campaign')+btn('multi','Multiplayer')+btn('factions','Faction')+btn('continue','Continue','',!recent())+btn('saves','Load File')+btn('index','Index / Collection')+btn('credits','Credits');}
function begin(state){s=state;playing=true;router.play(s.mode);drawer='';$('drawer').hidden=true;selected=null;tool='';cat='All';speed=1;$('search').value='';hint='Select a card to build, or select a unit and click its destination.';close();document.body.classList.add('playing');$('home').hidden=true;$('play').hidden=false;$('esc').hidden=false;auto=0;save();palette();hud();}
function hud(){if(!s)return;$('status').textContent=(s.mode==='Campaign'?chapters[s.era-1][0]:s.mode)+' · '+eras[s.era-1];const o=[...s.units,...s.buildings].find(v=>v.id===selected);
 const info=s.victory?'Civilization victory · Aether Citadel complete':s.defeated?'Campaign defeated · open the menu to load or start again':s.hallLost?'Rebuild the Town Hall within '+Math.ceil(60-s.hallLost)+'s':o?o.name+' · '+Math.ceil(o.hp)+' HP · '+(o.order|| (o.ready>0?Math.ceil(o.ready)+'s remaining':'Complete'))+(o.owner===s.faction&&o.ready===0&&(catalog[o.name].culture||o.name==='Town Hall')?' · '+researchOutput(s,o).toFixed(2)+' RP/s before kingdom modifiers · '+(catalog[o.name].culture||0)+' Culture/s':''):hint;
 $('realm').innerHTML=`<strong>${esc(factions[s.faction][0])}</strong>　${Math.floor(s.time/60)}:${String(Math.floor(s.time%60)).padStart(2,'0')}　${s.age} Age · ${climate(s).light} · ${climate(s).weather}<br>${Object.entries(goods).map(([k,n])=>n+' '+Math.floor(s.stock[k])).join(' · ')} · <b>${Math.floor(s.rp)} RP</b> · ${Math.floor(s.culture)} Culture<br><span class="muted">${esc(info)}</span>${o?.ready===0&&o.owner===s.faction?btn('service','Repair','Repair')+(['House of Wisdom','Grand Opera & Museum'].includes(o.name)?btn('service',o.name==='House of Wisdom'?'Translate relic':'Display relic','Curate'):'')+(o.name==='Stone Bastion Tower'?btn('service','Garrison','Garrison')+btn('service','Release','Release'):''):''}`;
 $('army-content').innerHTML=Object.entries(formations).map(([n,f])=>btn('formation',(n==='Square'?'Phalanx / Square':n)+' · '+f.key,n,!o||o.owner!==s.faction||catalog[o.name].kind!=='unit'||!!f.tech&&!s.tech.includes(f.tech))).join('');
 const timer=(text,f)=>`<span class="timer"><i style="--progress:${Math.max(0,Math.min(1,f))*360}deg"></i>${esc(text)}</span>`;
 $('activity').innerHTML=s.trips.map(t=>timer('Expedition · '+Math.max(0,Math.ceil(t.end-s.time))+'s',1-(t.end-s.time)/[30,60,120][t.i])).join('')+s.projects.map(p=>timer(p.name+' · '+Math.ceil(p.remaining)+' RP',1-p.remaining/p.cost)).join('')+(s.mode==='Campaign'?timer('Boss wave · '+Math.ceil((s.nextBoss??240)-s.time)+'s',1-((s.nextBoss??240)-s.time)/240):'');
 $('alerts').textContent=s.time-(s.lastDamageTime??-100)>6?'':s.combatAlert||'Under attack';

}
function palette(){const cats=['All','Humans','Goblins','Elves','Demons','Spirits','Fairies','Structures','Fortifications','Siege','Expedition','Terrain'];
 $('tabs').innerHTML=cats.map(c=>btn('filter',c,c,false,c===cat?'on':'')).join('');
 const list=Object.values(catalog).filter(d=>available(s,d)&&(cat==='All'||d.category===cat||cat==='Expedition'&&d.kind==='guild'));
 if(cat==='Terrain'&&s.mode==='Sandbox')for(const n of ['grass','forest','stone','iron','water'])list.push({name:n,kind:'terrain',cost:{},seconds:0});
 keys=[];$('rail').innerHTML=list.filter(d=>d.name.toLowerCase().includes($('search').value.toLowerCase())).map((d,i)=>{if(i<9)keys.push(d.name);return `<button class="card build-card ${tool===d.name?'on':''}" data-act="tool" data-value="${esc(d.name)}"><b><em>${icons[d.kind]||'◇'}</em>${esc(d.name)}</b><span>${Object.entries(costFor(s,d)).map(([k,n])=>n+k).join('　')||'Paint terrain'}　${d.seconds?d.seconds+'s':'Instant'}</span></button>`;}).join('')||'<span class="muted">No available actions in this category.</span>';}
function clickMap(x,z,button){if(!playing||$('panel').open)return;const tx=Math.round(x),tz=Math.round(z);if(tx<0||tz<0||tx>=s.size||tz>=s.size)return;
 if(button===2){hint=order(s,s.units.find(u=>u.id===selected),tx,tz);notify(hint);}
 else if(tool){if(catalog[tool])hint=place(s,tool,tx,tz);else if(s.mode==='Sandbox'){
 if(s.navgrid[tx+','+tz]||s.units.some(u=>Math.hypot(u.x-tx,u.z-tz)<1)){notify('Choose unoccupied terrain');return;}
 s.terrain[tz*s.size+tx]=tool;s.navVersion++;valley.terrain(s);hint='Terrain painted';}if(hint.endsWith(' placed'))audio.cue('placement');notify(hint);}
 else{const o=s.units.find(u=>Math.hypot(u.x-x,u.z-z)<.72)||s.buildings.find(b=>cells(b).some(([a,c])=>Math.abs(a-x)<.65&&Math.abs(c-z)<.65));if(o&&(!valley.visibleCells||o.owner===s.faction||valley.visibleCells[tz*s.size+tx])){selected=o.id;for(const n of [o.name,o.owner])if(!s.seen.includes(n))s.seen.push(n);if(o.name==="Traveler's Guildhall"&&o.owner===s.faction)panel('trips');}else if(selected)hint=order(s,s.units.find(u=>u.id===selected),tx,tz);}hud();}
function action(a,v){
 audio.cue('ui');
 if(a==='build'||a==='armies'){drawer=drawer===a?'':a;$('drawer').hidden=!drawer;$('build-content').hidden=drawer!=='build';$('army-content').hidden=drawer!=='armies';if(drawer!=='build')tool='';hud();return;}
 if(a==='mute'){audio.set('muted',!audio.settings.muted);notify(audio.settings.muted?'Audio muted':'Audio on');return;}
 if(a==='ready'){ready=!ready;lobbyPulse();return;}
 if(a==='talent'){s.commander??=[];if(['Stewardship','Scholarship','Field Medicine','Trailcraft'].includes(v)&&!s.commander.includes(v)&&s.commander.length<s.era-1)s.commander.push(v);panel('commander');return;}

 if(['multi','factions','pause','map','audio','commander','quests','start','wiki','credits','index','saves','tech','heroes','trips','ledger','diplomacy'].includes(a)){panel(a);return;}
 let msg;
 switch(a){
 case 'menu':menu();return;case 'continue':{const g=recent();if(g)begin(g);return;}
 case 'close':close();return;case 'campaign':begin(newGame());return;
 case 'sandbox':begin(newGame({mode:'Sandbox',faction:$('faction').value,era:eras.indexOf($('era').value)+1,size:+$('size').value,opponents:+$('opponents').value,free:$('free').value==='Free build'}));return;
 case 'store':if(save(v)){panel('saves');notify('Slot '+v+' saved');}return;
 case 'load':try{begin(decode(readSlot(v)));}catch(e){notify(e.message);}return;
 case 'import':$('import-file').click();return;
 case 'export':{const state=s||recent();if(!state)return;const url=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}));const link=document.createElement('a');link.href=url;link.download='The-Kingdoms-v05.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);return;}
 case 'charter':msg=emergencyCharter(s);break;
 case 'service':msg=serviceBuilding(s,selected,v);break;
 case 'cancel-research':msg=cancelResearch(s,v);break;
 case 'research':msg=research(s,v);break;case 'advance':msg=nextEra(s);break;case 'scholar':msg=scholar(s);break;
 case 'learn':case 'capstone':{const [id,name]=v.split('|');msg=(a==='learn'?learn:capstone)(s,+id,name);break;}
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
 case 'tool':$('drawer').hidden=true;drawer='';tool=v;selected=null;hint='Click an empty tile · '+v;break;
 }if(section)panel(section);palette();hud();notify(msg);
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(b)action(b.dataset.act,b.dataset.value);});
document.addEventListener('input',e=>{if(e.target.dataset.mix)audio.set(e.target.dataset.mix,Number(e.target.value));});
document.addEventListener('change',e=>{const k=e.target.id;if(['tax','rations'].includes(k))s[k]=e.target.value;if(['Economic','Military','Civic'].includes(k))s.policies[k]=e.target.value;});
$('search').oninput=palette;$('left').onclick=()=>$('rail').scrollBy({left:-370});$('right').onclick=()=>$('rail').scrollBy({left:370});
$('import-file').onchange=async e=>{const f=e.target.files[0];try{if(f){if(f.size>5e6)throw Error('Save exceeds 5 MB');begin(decode(await f.text()));notify('Save imported');}}catch(err){notify(err.message);}e.target.value='';};
function tip(e){const b=e.target.closest('.card');if(!b||!catalog[b.dataset.value])return;const t=$('tooltip'),d=catalog[b.dataset.value];t.textContent=d.name+' · '+stats(d)+' · Hotkey '+(keys.includes(d.name)?keys.indexOf(d.name)+1:'—');t.hidden=false;const r=b.getBoundingClientRect();t.style.left=Math.max(4,Math.min(r.left,innerWidth-t.offsetWidth-5))+'px';t.style.top=(r.top-t.offsetHeight-7)+'px';}
$('rail').onpointerover=tip;$('rail').onfocusin=tip;$('rail').onpointerout=$('rail').onfocusout=()=>$('tooltip').hidden=true;
document.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();if($('panel').open)close();else if(playing&&($('drawer').hidden===false||tool)){drawer='';tool='';$('drawer').hidden=true;hint='Select a unit or building';hud();}else if(playing)panel('pause');return;}if(!playing||$('panel').open||['INPUT','SELECT'].includes(e.target.tagName))return;const key=e.key.toLowerCase();
 if(key==='m'){action('mute');return;}if(key==='k'||key==='q'||key==='e'){panel(({k:'commander',q:'quests',e:'trips'})[key]);return;}
 const formation=Object.keys(formations).find(n=>formations[n].key===e.key.toUpperCase());if(formation)action('formation',formation);if(e.key.toLowerCase()==='h')panel('heroes');if(e.key.toLowerCase()==='t')panel('tech');if(drawer==='build'&&keys[+e.key-1])action('tool',keys[+e.key-1]);});
$('panel').oncancel=e=>{e.preventDefault();close();};window.addEventListener('pagehide',()=>{if(playing)save();});
menu();function frame(now){const dt=Math.min(.25,(now-(last||now))/1000);last=now;
 if(playing){for(let left=dt*speed;left>1e-8;left-=.1)tick(s,Math.min(.1,left));auto+=dt;ui+=dt;
 if(auto>5){save();auto=0;}if(ui>.7){if($('rail').dataset.techCount!==String(s.tech.length)){palette();$('rail').dataset.techCount=s.tech.length;}hud();if(section==='trips'){const t=document.createElement('template');t.innerHTML=content('trips',s)[1];const html=t.content.querySelector('#traveler-list').innerHTML;if($('traveler-list').innerHTML!==html)$('traveler-list').innerHTML=html;}if(section==='tech'){const signature=JSON.stringify([s.tech.length,s.projects.map(p=>[p.name,Math.ceil(p.remaining)])]);if(signature!==techSignature){techSignature=signature;panel('tech');palette();}}if($('live-rp'))$('live-rp').textContent=Math.floor(s.rp)+' RP';ui=0;}}
 audio.era=s?.era||1;audio.setMusicState(musicFor(s,playing));
 if(playing&&s.audioEvents?.length){for(const cue of s.audioEvents.splice(0))audio.cue(cue);}
 valley.render(playing?s:demo,!playing,now,selected);requestAnimationFrame(frame);}
requestAnimationFrame(frame);
