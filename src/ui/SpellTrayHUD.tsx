import {selectedCosmetic} from '../render/CosmeticView.ts';
import {keySlot} from './Accessibility.ts';
import {commands} from '../kingdoms/MatchCommands.js';
const {brew,castSpell,upgradeFactory}=commands;
import {spells,factoryTiers,storage} from '../sim/SpellSystem.ts';
const names=Object.keys(spells);
export function factoryControls(s,b,btn){
 if(b?.name!=='Spell Factory'||b.owner!==s.faction||b.ready)return '';
 const tier=b.tier||1;
 return '<div class="factory-controls"><strong>'+factoryTiers[tier-1]+'</strong>'+
 (b.brewing?' · '+b.brewing.name+' '+Math.max(0,Math.ceil(b.brewing.end-s.time))+'s':'')+
 names.map(name=>{const d=spells[name];return btn('brew','Brew '+name+' · '+Object.entries(d.cost).map(([k,n])=>n+k).join(' ')+' · '+d.brew+'s',name,!!b.brewing||s.era<d.era);}).join('')+
 (tier<3?btn('factory-up','Upgrade · '+tier*40+'S '+tier*35+'G '+tier*10+'Cu','',s.era<tier+2):'')+'</div>';
}
export function spellTray(valley,get,notify){
 const T=window.THREE,el=document.getElementById('spell-tray');
 const rings=new T.RingGeometry(.96,1,64),sphere=new T.IcosahedronGeometry(1,1);
 const cone=new T.ConeGeometry(.6,1.6,12),drop=new T.BoxGeometry(.045,.48,.045);
 let selected='',point=null,world=null,signature='';
 const material=(color,opacity)=>new T.MeshBasicMaterial({color,transparent:true,opacity,side:T.DoubleSide,depthWrite:false});
 const indicator=new T.Mesh(rings,material(0xffffff,.85));indicator.rotation.x=-Math.PI/2;
 indicator.visible=false;valley.scene.add(indicator);
 let lastSkin;
 const effects=new Map();
 function remove(id){
  const g=effects.get(id);g.traverse(o=>o.material?.dispose());valley.scene.remove(g);effects.delete(id);
 }
 function clear(){selected='';point=null;valley.spellHover=null;indicator.visible=false;}
 function reset(){clear();for(const id of effects.keys())remove(id);el.replaceChildren();signature='';}
 function target(name){
  const {s}=get();if(!s?.spellStock?.includes(name))return false;
  if(s.spellCooldowns?.[name]>s.time){notify('Cooling down · '+Math.ceil(s.spellCooldowns[name]-s.time)+'s');return true;}
  selected=name;point={...valley.focus};valley.spellHover=p=>{point=p;};
  indicator.material.color.setHex(spells[name].color);indicator.scale.setScalar(spells[name].radius);
  notify(name+' · click the battlefield to cast · Esc to cancel');return true;
 }
 function click(x,z,button){if(!selected)return false;
  if(button===0)notify(castSpell(get().s,selected,x,z));clear();refresh();return true;
 }
 function refresh(){
  const {s}=get();if(!s)return;
  const stock=s.spellStock||[],show=stock.length||s.buildings.some(b=>b.name==='Spell Factory'&&b.owner===s.faction&&!b.ready);
  const html=show?'<small>Spells '+stock.length+'/'+storage(s)+'</small>'+names.map((n,i)=>{
   const count=stock.filter(k=>k===n).length,wait=Math.ceil((s.spellCooldowns?.[n]||0)-s.time);
   return '<button data-spell="'+i+'" '+(!count||wait>0?'disabled':'')+' title="'+n+' · radius '+spells[n].radius+'"><kbd>'+(i+1)+'</kbd> '+n+' '+(wait>0?wait+'s':'×'+count)+'</button>';}).join(''):'';
  if(signature!==html){signature=html;el.innerHTML=html;}el.hidden=!show;
 }
 el.onclick=e=>{const b=e.target instanceof Element&&e.target.closest<HTMLElement>('[data-spell]');if(b)target(names[+b.dataset.spell]);};
 window.addEventListener('keydown',e=>{
  const {playing,section,drawer}=get();if(!playing||section||e.ctrlKey||e.metaKey||e.repeat||e.target instanceof Element&&e.target.matches('input,select,textarea'))return;
  if(keySlot(e.key)&&document.querySelector('#deck [data-tactic],#realm [data-card-key]'))return;
  if(selected&&e.key==='Escape')clear();
  else if(drawer==='build'||!(/^[1-5]$/.test(e.key)&&target(names[+e.key-1])))return;
  e.preventDefault();e.stopImmediatePropagation();
 },true);
 function create(q){
  const skin=selectedCosmetic('spell'),base=spells[q.name];
  const matches=skin && ({bluefire:'Meteor',arc:'Thunderstorm',petal:'Whirlwind'}[skin.id]===q.name);
  const g=new T.Group(),d=matches?{...base,color:parseInt(skin.colors[0].slice(1),16)}:base;valley.scene.add(g);effects.set(q.id,g);
  function part(geom,color,alpha,x,y,z,sx,sy,sz){const m=new T.Mesh(geom,material(color,alpha));m.position.set(x,y,z);m.scale.set(sx,sy,sz);g.add(m);return m;}
  const ring=part(rings,d.color,.58,0,.055,0,d.radius,d.radius,1);ring.rotation.x=-Math.PI/2;
  if(q.name==='Meteor')part(sphere,d.color,1,0,4,0,.9,.9,.9);
  if(q.name==='Whirlwind'){const f=part(cone,d.color,.45,0,1.5,0,2.8,1.8,2.8);f.rotation.z=Math.PI;
   if(matches)for(let i=0;i<18;i++){
    const petal=part(sphere,parseInt(skin.colors[i%2].slice(1),16),.9,0,0,0,.16,.055,.085);
    f.attach(petal);petal.position.set(Math.sin(i*2)*.42,(i%7)*.14-.45,Math.cos(i*2)*.42);
   }
  }
  if(q.name==='Thunderstorm'||q.name==='Acid Rain'){
   for(let i=0;i<4;i++)part(sphere,q.name==='Acid Rain'?0x698e45:0x506380,.6,(i-1.5)*1.1,3.1,Math.sin(i)*.6,1.4,.7,1);
   for(let i=0;i<18;i++)part(drop,d.color,.8,Math.cos(i*7)*d.radius*.85,2,Math.sin(i*3)*d.radius*.85,1,1,1);
   if(q.name==='Thunderstorm')part(drop,matches?parseInt(skin.colors[1].slice(1),16):0xe9ffff,1,0,1,0,3,6,3);
  }
  if(q.name==='Rage Buff')for(let i=0;i<16;i++)part(sphere,d.color,.8,0,0,0,.07,.16,.07);
  return g;
 }
 function draw(){
  const {s,playing,section}=get();if(!playing){if(world){reset();world=null;}return;}
  if(world!==s){reset();world=s;}
  if(selected&&section)clear();
  indicator.visible=!!selected&&!!point;if(indicator.visible)indicator.position.set(point.x,.08,point.z);
  const skin=selectedCosmetic('spell')?.id;
  if(lastSkin!==skin){for(const id of effects.keys())remove(id);lastSkin=skin;}
  const zones=s.spellZones||[];
  for(const id of effects.keys())if(!zones.some(q=>q.id===id))remove(id);
  let shake=0;
  for(const q of zones){
   const g=effects.get(q.id)||create(q),age=s.time-q.start,d=spells[q.name];g.position.set(q.x,0,q.z);
   const c=g.children;c[0].material.opacity=.45+.15*Math.sin(age*5);
   if(q.name==='Meteor'){c[1].position.y=Math.max(0,9*(1-age/1.4));c[1].visible=age<1.4;
    if(age>=1.4){c[0].scale.setScalar(d.radius*Math.min(1,(age-1.4)*3));shake=Math.max(0,1-(age-1.4)*3)*3;}}
   if(q.name==='Whirlwind'){c[1].rotation.y=age*7;c[1].position.x=Math.sin(age*8)*.15;}
   if(q.name==='Acid Rain'||q.name==='Thunderstorm'){
    for(let i=5;i<23;i++)c[i].position.y=3-((age*3.5+i*.52)%3);
    if(c[23]){c[23].visible=!!q.flash&&s.time-q.flash.at<.18;if(c[23].visible)c[23].position.set(q.flash.x-q.x,1.6,q.flash.z-q.z);}
   }
   if(q.name==='Rage Buff'){
    const buffed=[...s.units,...(s.fleet||[]),...s.air].filter(u=>u.rageUntil>s.time);
    for(let i=1;i<c.length;i++){const unit=buffed[i%buffed.length];c[i].visible=!!unit;if(unit)c[i].position.set(unit.x-q.x+Math.sin(age*3+i)*.3,(unit.y||.15)+(age+i*.3)%1.2,unit.z-q.z+Math.cos(age*3+i)*.3);}
   }
  }
  const canvas=valley.r.domElement;
  if(shake)canvas.style.transform='translateX('+Math.sin(s.time*80)*shake+'px)';
  else if(canvas.style.transform)canvas.style.transform='';
 }
 return {reset,refresh,draw,click,action(a,v,id){if(a!=='brew'&&a!=='factory-up')return false;
  notify(a==='brew'?brew(get().s,id,v):upgradeFactory(get().s,id));return true;}};
}
