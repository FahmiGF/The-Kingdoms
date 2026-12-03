import {unitCommands,gatherPages} from '../data/CommandCard.ts';
import {catalog} from './catalog.js';
import {formSquad,march} from './formations.js';
import {flyTo} from '../sim/AirNavLayer.ts';
import {steer} from '../sim/NavalSystem.ts';
import {workers} from '../sim/TacticalOrders.ts';
import {voice} from '../audio/VoiceOverManager.ts';
const $=id=>document.getElementById(id);
export function installTactics({valley,get,select,setTool,hud,notify,action,place,directive,deck,audio}){
 let ids=[],groups={},pending='',gather=false,pin=null,hover=null,angle=0,signature='',ghost;
 const army=s=>[...s.units,...s.air,...(s.fleet||[])];
 const units=()=>army(get().s).filter(u=>ids.includes(u.id)&&u.owner===get().s.faction&&u.hp>0).sort((a,b)=>ids.indexOf(a.id)-ids.indexOf(b.id))||[];
 const selectAll=list=>{ids=[...new Set(list)];select(ids[0]??null);pending='';gather=false;hud();};
 const build=()=>{const d=catalog[get().tool];return d&&!['road','unit'].includes(d.kind);};
 function pos(x,z,y=.45){const p=new THREE.Vector3(x,y,z).project(valley.cam);return {x:(p.x+1)*innerWidth/2,y:(1-p.y)*innerHeight/2,visible:p.z>=-1&&p.z<=1};}
 function draw(){
  if(!build()||!(pin||hover)){if(ghost)ghost.visible=false;$('pin-world').hidden=true;return;}
  const p=pin||hover;
  if(!ghost){ghost=new THREE.Mesh(new THREE.BoxGeometry(1,.72,1),new THREE.MeshBasicMaterial({transparent:true,opacity:.42,depthWrite:false}));valley.scene.add(ghost);}
  ghost.visible=true;ghost.position.set(p.x,.37,p.z);ghost.rotation.y=angle*Math.PI/2;ghost.material.color.setHex(p.reason==='Ready'?0x51dd91:0xef5656);
  if(pin){const at=pos(p.x,p.z,0);Object.assign($('pin-world').style,{left:at.x+'px',top:at.y+'px'});$('pin-world').hidden=false;}
 }
 function reset(){ids=[];groups={};pending='';gather=false;clearPin();signature='';$('deck').innerHTML='';$('box-select').hidden=true;}
 function clearPin(){pin=hover=null;angle=0;$('pin').innerHTML=$('pin-world').innerHTML='';if(ghost)ghost.visible=false;}
 function preview(p){return {...p,reason:place(get().s,get().tool,p.x,p.z,true,angle)};}
 function bar(){const html='<button data-plan="confirm" '+(pin.reason==='Ready'?'':'disabled')+'>✓ Build</button><button data-plan="rotate">↻ Rotate</button><button data-plan="cancel">✕ Cancel</button>'; $('pin-world').innerHTML=html;$('pin').innerHTML=(pin.reason==='Ready'?'':pin.reason+' ')+html;draw();}
 function plan(cmd){if(cmd==='rotate'){angle=(angle+1)%4;if(pin){pin=preview(pin);bar();}return;}if(cmd==='confirm'&&pin){const {s,tool}=get(),msg=place(s,tool,pin.x,pin.z,false,angle);notify(msg);if(!msg.endsWith(' placed')){pin=preview(pin);bar();return;}s.buildings.at(-1).rotation=angle;audio.cue('placement');}clearPin();setTool('');hud();}
 function refresh(){const {s,selected}=get();if(!s)return;if(selected&&!ids.includes(selected)){ids=army(s).some(u=>u.id===selected&&u.owner===s.faction)?[selected]:[];}else if(!selected)ids=[];
 const html=deck(units(),gather,s.relics);if(html!==signature){$('deck').innerHTML=signature=html;}}
 function issue(s,u,cmd,p){
  const kind=catalog[u.name].kind;if(kind==='unit')return directive(s,u,cmd,p);
  if(u.trade||u.expedition||cmd==='Gather')return;
  u.tactic={kind:cmd,goal:p,home:{x:Math.round(u.x),z:Math.round(u.z)}};
  if(kind==='air'){if(p)flyTo(s,u,p.x,p.z);else{u.goal=null;u.station={x:u.x,z:u.z};}}
  if(kind==='ship'){if(p)steer(s,u,p);else u.route=[];}
 }
 function command(cmd){
  const {s,prefs}=get(),list=units();if(!list.length)return;
  if(cmd==='Back'){gather=false;}else if(cmd==='Gather'){gather=1;pending='';}
  else if(gather&&['More','Previous'].includes(cmd))gather=cmd==='More'?2:1;
  else if(gather){for(const u of list)directive(s,u,'Gather',null,cmd);gather=false;voice('gather',prefs,audio);}
  else if(['Move','Patrol','Attack Nearby'].includes(cmd)){pending=cmd;if(cmd==='Attack Nearby')for(const u of list)issue(s,u,cmd);notify(cmd+' · choose destination');voice(cmd==='Attack Nearby'?'attack':'move',prefs,audio);}
  else if(['Hold','Stop'].includes(cmd)){pending='';for(const u of list)issue(s,u,cmd);voice('hold',prefs,audio);}
  else if(cmd==='Ability')action('ability',String(list[0].id));else notify(formSquad(s,list[0],cmd,ids));
  hud();
 }
 function click(x,z,button,e,airId){
  const {s,tool}=get(),p={x:Math.round(x),z:Math.round(z)};
  if(build()){if(button===2)plan('cancel');else{pin=preview(p);bar();}return true;}
  if(tool)return false;
  if(ids.length&&(button===2||pending)){const cmd=pending||'Move';const list=units();
   const land=list.filter(u=>catalog[u.name].kind==='unit');
   if(cmd==='Move'&&land.length>=15&&!s.squads.some(q=>land.every(u=>q.members.includes(u.id))))formSquad(s,land[0],'Column',land.map(u=>u.id));
   const squads=s.squads.filter(q=>q.members.length&&q.members.every(id=>ids.includes(id)));for(const q of squads)march(s,q,p.x,p.z);for(const u of list){const squad=squads.find(q=>q.members.includes(u.id));if(squad&&cmd==='Move'){u.tactic={kind:'Formation Move'};}else issue(s,u,cmd,p);}pending='';hud();return true;}
  const u=s.air.find(u=>u.id===airId&&u.owner===s.faction)||[...s.units,...(s.fleet||[])].find(u=>u.owner===s.faction&&Math.hypot(u.x-x,u.z-z)<.8);
  if(u){const same=e?.timeStamp-(click.at??-1000)<350&&click.id===u.id;click.id=u.id;click.at=e?.timeStamp;
   if(same)selectAll(army(s).filter(v=>{const p=pos(v.x,v.z,v.y??.45);return v.owner===s.faction&&v.name===u.name&&p.visible&&p.x>=0&&p.y>=0&&p.x<=innerWidth&&p.y<=innerHeight;}).map(v=>v.id));
   else selectAll(e?.shiftKey?(ids.includes(u.id)?ids.filter(i=>i!==u.id):[...ids,u.id]):[u.id]);return true;}
  return false;
 }
 valley.marquee=(down,e,end)=>{if(get().tool)return;const x=Math.min(down.x,e.clientX),y=Math.min(down.y,e.clientY),w=Math.abs(down.x-e.clientX),h=Math.abs(down.y-e.clientY),box=$('box-select');Object.assign(box.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'});box.hidden=end;
 if(end){const {s}=get();const hits=army(s).filter(u=>{const p=pos(u.x,u.z,u.y??.45);return u.owner===s.faction&&p.visible&&p.x>=x&&p.x<=x+w&&p.y>=y&&p.y<=y+h;}).sort((a,b)=>Number(workers(a))-Number(workers(b))).map(u=>u.id);selectAll(e.shiftKey?[...ids.filter(i=>!hits.includes(i)),...hits.filter(i=>!ids.includes(i))]:hits);}};
 valley.placing=build;valley.hoverTile=p=>{if(build()&&!pin&&(hover?.x!==p.x||hover?.z!==p.z))hover=preview(p);};
 for(const id of ['deck','pin','pin-world'])$(id).onclick=e=>{e.stopPropagation();const b=e.target.closest('button');if(b?.dataset.act==='cast-skill')action('cast-skill',b.dataset.value);if(b?.dataset.plan)plan(b.dataset.plan);if(b?.dataset.tactic)command(b.dataset.tactic);if(b?.dataset.unit){const n=+b.dataset.unit;selectAll(e.shiftKey?ids.filter(i=>i!==n):[n]);}};
 window.addEventListener('keydown',e=>{const {playing,section}=get();if(!playing||section||e.target.matches('input,select,textarea'))return;const k=e.key.toLowerCase();
 if(e.altKey&&/^[1-4]$/.test(k)&&units()[0]?.hero)action('cast-skill',units()[0].id+'/'+(Number(k)-1));
 else if(!pin&&!ids.length&&$('realm').classList.contains('building-selected')&&Object.hasOwn(unitCommands,k.toUpperCase())){
  $('realm').querySelector('[data-card-key="'+k.toUpperCase()+'"]:enabled')?.click();
 }else if(pin&&['enter',' ','r','escape'].includes(k))plan(k==='r'?'rotate':k==='escape'?'cancel':'confirm');
 else if(/^[1-5]$/.test(k)&&(e.ctrlKey||groups[k])){if(e.ctrlKey)groups[k]=ids.slice();else selectAll(groups[k]);}
 else if(ids.length&&k==='tab'){selectAll([...ids.slice(1),ids[0]]);}
 else if(ids.length){const cmd=gather?(gatherPages[gather-1][k.toUpperCase()]||({escape:'Back',u:'Forage',l:'Al',i:'I',b:'Bz',o:'C',m:'Mg',g:'G'})[k]):(unitCommands[k.toUpperCase()]||({m:'Move',h:'Hold',p:'Patrol',g:'Gather'})[k]);if(!cmd||(!gather&&!$('deck').querySelector('[data-tactic="'+cmd+'"]'))){
   if(!Object.hasOwn(unitCommands,k.toUpperCase()))return;
  }else command(cmd);}else return;
 e.preventDefault();e.stopImmediatePropagation();},true);
 return {reset,refresh,click,draw};
}
