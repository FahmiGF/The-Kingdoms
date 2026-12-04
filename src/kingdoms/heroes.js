import {maxHealth} from '../sim/EquipmentSystem.ts';
import {launch} from '../sim/ProjectileSystem.ts';
import {cue} from '../sim/events.ts';
import {built,generals} from '../data/command.ts';
import {generalCast} from '../sim/CommandSystem.ts';
import {attributes,leaders as champions} from './champions.js';
import {catalog} from './catalog.js';
import {clearSegment,distance} from './navigation.js';
import {weatherDamage} from '../sim/WeatherSystem.ts';

export const heroCap = s => s.tech.includes('Immortal Vanguard') ? 3 : (s.tech.includes('Pantheon Hall')||s.era>=3&&s.tech.includes('Hall of Generals')) ? 2 : s.tech.includes('Shrine of Legends') ? 1 : 0;

export function newHeroProgress(){
 return {level:1,xp:0,points:0,skills:0,allocated:Object.fromEntries(attributes.map(k=>[k,0]))};
}

export function summonHero(s,name,spawn) {
 const hero=champions.find(h=>h.name===name);
 if (!hero || !heroCap(s)) return 'Research Shrine of Legends';
 const residents=[...s.units,...[...(s.fleet||[]),...(s.air||[])].flatMap(u=>u.passengers)];
 if (residents.filter(u=>u.hero && u.owner===s.faction).length+s.heroQuests.length+s.fallenHeroes.length>=heroCap(s)) return 'Hero cap reached';
 if (s.heroQuests.some(q=>q.unit.name===name)||s.fallenHeroes.some(r=>r.unit.name===name)||residents.some(u=>u.name===name && u.owner===s.faction)) return 'Hero already summoned';
 const shrine=s.buildings.find(b=>b.owner===s.faction && !b.ready && ['Shrine of Legends','Pantheon Hall','Hall of Generals'].includes(b.name));
 if (!shrine) return 'Build a Shrine of Legends or Pantheon Hall';
 const spot=[[0,1],[1,0],[-1,0],[0,-1]].map(([dx,dz])=>({x:shrine.x+dx,z:shrine.z+dz}))
  .find(p=>clearSegment(s,s.faction,p,p) && s.units.every(u=>distance(u,p)>.5));
 if (!spot) return 'Clear space around the shrine';
 const u=spawn(s,name,spot.x,spot.z,s.faction);
 u.hero=newHeroProgress();u.hp=maxHealth(u);
 return name+' summoned';
}

export function grantHeroXP(s,u,amount) {
 const h=u.hero;
 if(!h || h.level>=20)return;
 const hearth=s.buildings.some(b=>b.owner===u.owner && b.name==="Storyteller's Hearth" && !b.ready && distance(b,u)<=6);
 h.xp+=amount*(built(s,'Hall of Generals',u.owner)?1.15:1)*(hearth?1.1:1)*(s.tech.includes('Heraldry & Lore')?1.2:1);
 while(h.level<20 && h.xp>=h.level*50){
  h.xp-=h.level*50;h.level++;cue(s,'level');h.points+=3;h.skills++;
 }
 if(h.level===20)h.xp=0;
}

export function allocate(s,id,key) {
 const u=s.units.find(u=>u.id===id && u.owner===s.faction && u.hero);
 if(!u || !attributes.includes(key) || u.hero.points<1)return 'An unspent attribute point is required';
 u.hero.points--;u.hero.allocated[key]++;
 if(key==='VIT')u.hp+=25;
 return key+' increased';
}

export function respec(s,id) {
 const u=s.units.find(u=>u.id===id && u.owner===s.faction && u.hero);
 if(!u || !s.tech.includes('Heroic Oaths')&&!built(s,'Hall of Generals'))return 'Requires Heroic Oaths';
 if(built(s,'Hall of Generals')){u.hero.skills=u.hero.level-1;u.hero.learned={};}
 u.hero.points=3*(u.hero.level-1);
 for(const key of attributes)u.hero.allocated[key]=0;
 u.hp=Math.min(u.hp,maxHealth(u));
 return 'Attribute points refunded';
}
export function reviveHeroes(s,dt) {
 for(const record of s.fallenHeroes){
  record.remaining=Math.max(0,record.remaining-dt);
  if(record.remaining>0)continue;
  const shrine=s.buildings.find(b=>b.owner===s.faction && !b.ready && (catalog[b.name].kind==='shrine'||b.name==='Hall of Generals'||record.unit.name===s.lead&&b.name==='Town Hall'));
  if(!shrine)continue;
  const pos=[[0,1],[0,-1],[1,0],[-1,0]].map(([dx,dz])=>({x:shrine.x+dx,z:shrine.z+dz}))
   .find(p=>clearSegment(s,s.faction,p,p)&&s.units.every(u=>distance(u,p)>.5));
  if(!pos)continue;
  const u=record.unit;
  delete u.formation;u.charge=0;u.still=0;
  Object.assign(u,pos,{hp:maxHealth(u),route:[],order:'Idle',goal:null,breach:null,cool:0,slow:0});
  s.units.push(u);
 }
 s.fallenHeroes=s.fallenHeroes.filter(record=>!s.units.includes(record.unit));
}
export const abilities={...Object.fromEntries(generals.map(g=>[g.name,g.active])),
 Odin:'Gungnir Volley',Hercules:'Twelve Labors Slam','King Arthur':"Excalibur's Radiance",Amaterasu:'Solar Dawn',
 Gatotkaca:'Brajamusti Impact',Quetzalcoatl:'Feathered Tempest',Gilgamesh:'Gate of Babylon','Guan Yu':'Green Dragon Sweep',
 Thor:"Mjölnir's Call", Hermes:'Winged Caduceus', Athena:'Aegis Formation', Mars:'Imperial Wedge',
 Sinbad:'Scimitar Tempest','Al-Hakim':'Sandstorm Veil','Paul Bunyan':'Timber Cleave',
 Thunderbird:'Tempest Dive','Sun Wukong':'72 Transformations',Anubis:'Weighing of the Heart'
};

export function cast(s,u,{hostile,hit,spawn}){
 if(!u?.hero||u.owner!==s.faction)return 'Select a living hero';
 if(u.hero.readyAt>s.time)return 'Ability is cooling down';
 const special=generalCast(s,u,spawn);if(special)return special;
 const allies=s.units.filter(v=>v.owner===u.owner && distance(u,v)<=6);
 const enemies=[...s.units,...s.buildings].filter(v=>hostile(s,u.owner,v.owner)&&distance(u,v)<=6&&clearSegment(s,u.owner,u,v,[v.id]))
  .sort((a,b)=>distance(a,u)-distance(b,u));
 const support=['Hermes','Athena','Mars','Sun Wukong','King Arthur','Amaterasu','Quetzalcoatl'].includes(u.name);
 if(!support&&!enemies.length)return 'Move within six tiles of an enemy';
 const radiusLimit=({Hercules:3,Gatotkaca:4,'Guan Yu':3})[u.name];
 if(radiusLimit&&!enemies.some(v=>distance(u,v)<=radiusLimit))return 'Close to melee range first';
 const stats=champions.find(h=>h.name===u.name).stats;
 const power=3.5*(stats[2]+u.hero.allocated.INT)*(1+.15*(u.hero.learned?.['Vanguard Strike']||0));
 switch(u.name){
 case 'Odin':{
  const first=enemies[0],length=distance(u,first)||1;
  for(const v of enemies)if(Math.abs((v.x-u.x)*(first.z-u.z)-(v.z-u.z)*(first.x-u.x))/length<1){launch(s,u,v,power,u.name);v.markUntil=s.time+8;}
  break;
 }
 case 'Gatotkaca':for(const v of enemies.filter(v=>distance(u,v)<=4)){hit(s,v,power,u);v.stunnedUntil=s.time+3;}break;
 case 'Hercules':for(const v of enemies.filter(v=>distance(u,v)<=3)){hit(s,v,(v.boss||catalog[v.name].kind==='gate'?2:1)*100,u);const len=distance(u,v)||1,p={x:v.x+(v.x-u.x)/len,z:v.z+(v.z-u.z)/len};if(catalog[v.name].kind==='unit'&&clearSegment(s,v.owner,v,p))Object.assign(v,p);}break;
 case 'Gilgamesh':for(const v of enemies.slice(0,5)){launch(s,u,v,power,u.name);v.disruptedUntil=s.time+5;}break;
 case 'Guan Yu':for(const v of enemies.filter(v=>distance(u,v)<3)){hit(s,v,95,u);if(v.hp<=0)u.charge=4;}break;
 case 'King Arthur':for(const v of allies.filter(v=>v.formation==='Shielded'))v.radianceUntil=s.time+10;s.happiness=Math.min(100,s.happiness+5);break;
 case 'Quetzalcoatl':for(const v of allies)v.windUntil=s.time+10;break;
 case 'Amaterasu':for(const v of allies)v.hp=Math.min(maxHealth(v),v.hp+180);for(const v of enemies.filter(v=>['Undead Legion','Demons'].includes(v.owner)))hit(s,v,power,u,true);break;
 case 'Hermes':for(const v of allies)v.wingedUntil=s.time+10;break;
 case 'Athena':for(const v of allies){v.aegisUntil=s.time+10;v.shield=300*(1+.025*u.hero.allocated.WIS);}break;
 case 'Mars':for(const v of allies)v.imperialUntil=s.time+10;break;
 case 'Sun Wukong':{
  let made=0;
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const p={x:u.x+dx,z:u.z+dz};
   if(!clearSegment(s,u.owner,u,p)||s.units.some(v=>distance(v,p)<.5))continue;
   const clone=spawn(s,'Wukong Illusion',p.x,p.z,u.owner);clone.expires=s.time+12;
   if(++made===2)break;
  }
  if(!made)return 'No space for an illusion';break;
 }
 case 'Al-Hakim':for(const v of enemies)if(catalog[v.name].range>2)v.blindUntil=s.time+8;break;
 case 'Anubis':{
  const target=enemies.reduce((a,b)=>a.hp>b.hp?a:b);target.judgedUntil=s.time+8;target.judge=u.id;break;
 }
 case 'Thunderbird':for(const v of enemies.slice(0,2)){v.disruptedUntil=s.time+4;v.still=0;v.aegisUntil=0;v.shield=0;hit(s,v,weatherDamage(s,'Lightning',power),u,true);}break;
 case 'Sinbad':for(const v of enemies.slice(0,3)){hit(s,v,power*.7,u);s.stock.G+=4;}break;
 case 'Paul Bunyan':for(const v of enemies.filter(v=>distance(u,v)<=3)){hit(s,v,power*(catalog[v.name].kind==='unit'?1:3),u);if(catalog[v.name].kind==='unit'){const len=distance(v,u)||1;const p={x:v.x+(v.x-u.x)/len,z:v.z+(v.z-u.z)/len};if(clearSegment(s,v.owner,v,p))Object.assign(v,p);}}break;
 case 'Thor':{
  const first=enemies[0],len=distance(first,u)||1,dx=(first.x-u.x)/len,dz=(first.z-u.z)/len;
  for(const v of enemies){const x=v.x-u.x,z=v.z-u.z;if(x*dx+z*dz>=0 && Math.abs(x*dz-z*dx)<=.8){v.stunnedUntil=s.time+2;hit(s,v,weatherDamage(s,'Lightning',power),u,true);}}
  break;
 }
 }
 u.hero.readyAt=s.time+20*Math.max(.25,1-.02*u.hero.allocated.INT);
 u.castAt=s.time;return abilities[u.name];
}
export const skillTrees={
 Warlord:[['Vanguard Strike','Drilled Ranks'],['Relentless Momentum','Breaker of Gates'],['Mythic Avatar']],
 Sovereign:[['Patron of Scholars','Inspiring Presence'],['Diplomatic Immunity',"Tax Collector's Favor"],['Golden Decree']],
 Pathfinder:[['Trailblazer',"Scout's Eye"],['Relic Hunter','Ambush Mastery'],['Mythic Expedition']]
};
export const rank=(u,name)=>u?.hero?.learned?.[name]||0;
export function learn(s,id,name){
 const u=s.units.find(v=>v.id===id&&v.hero&&v.owner===s.faction);
 if(!u || !u.hero.skills)return 'Earn a hero skill point first';
 const branch=Object.values(skillTrees).find(tiers=>tiers.flat().includes(name));
 if(!branch)return 'Unknown skill';
 const tier=branch.findIndex(pair=>pair.includes(name));
 if(tier && !s.tech.includes(tier===1?'Heroic Oaths':'Mythic Ascension'))return 'Research the next hero tier';
 if(tier && !branch[tier-1].some(n=>rank(u,n)))return 'Learn a previous tier in this branch';
 if(rank(u,name)>=(tier===0?2:1))return 'Skill fully learned';
 u.hero.learned??={};u.hero.learned[name]=rank(u,name)+1;u.hero.skills--;
 if(name==='Diplomatic Immunity')for(const f of ['Elves','Spirits','Fairies'])s.relations[f]=Math.min(100,s.relations[f]+15);
 return name+' learned';
}

export function capstone(s,id,name){
 const u=s.units.find(v=>v.id===id&&v.hero&&v.owner===s.faction);
 if(!u || !rank(u,name))return 'Learn this capstone first';
 if((u.hero.capstoneReady||0)>s.time)return 'Capstone cooling down';
 if(name==='Golden Decree'){s.rp+=150;s.age='Golden';s.ageLeft=Math.max(s.ageLeft,30);}
 else if(name==='Mythic Avatar'){u.avatarUntil=s.time+15;u.stunnedUntil=0;u.slow=0;}
 else if(name==='Mythic Expedition'){
  const guild=s.buildings.find(b=>b.name==="Traveler's Guildhall"&&b.owner===u.owner&&!b.ready);
  if(!guild||!s.tech.includes('Outer-Map Charts'))return 'Requires Guildhall and long expedition route';
  if(distance(u,guild)>6)return 'Move the hero near the Guildhall';
  s.heroQuests.push({unit:u,end:s.time+120});
  s.units=s.units.filter(v=>v!==u);
 }else return 'Unknown capstone';
 u.hero.capstoneReady=s.time+120;
 return name+' activated';
}
