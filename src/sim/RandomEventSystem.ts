import {commission} from './NavalSystem.ts';
import {navigable} from './SeaNavGrid.ts';
export const stories={
 charlatan:['The Exposed Charlatan','A crowd surrounds a healer whose remedies have failed. His strongbox is full, but his supporters stand ready to fight.',[['⚔','Bring the charlatan to justice','75 damage to a volunteer · +120 Gold'],['☀','Leave justice to the gods','+33 Happiness'],['✧','Expose his tricks publicly','+45 RP · +20 Happiness',['Odin','Athena']]]],
 derelict:['Derelict Ghost Galleon','An empty galleon drifts under torn sails. Your lookout hears footsteps beneath its silent deck.',[['⚓','Board and salvage the hull','50% damaged flagship · 50% undead ambush'],['▦','Tow the cargo crates home','+140 Gold · +60 Timber'],['✧','Claim the captain’s log','+110 RP · rare relic',['Sinbad','Hermes']]]],
 monsoon:['Monsoon Trade Winds','A wind shift opens a fast passage through the straits. Your merchants can risk their rigging or wait inside the harbor.',[['⚓','Push the merchants to full sail','+40% trade speed and payout for 90s · 15% hull wear'],['☀','Shelter inside the port','+25% repairs for 90s · +15 Happiness']]],
 corsairs:['Corsair Blockade Demand','Corsair pennants rise beyond your harbor. Their captain offers safe passage for a price.',[['⚔','Refuse the demand','Defeat the raiders for 220 Gold and hero XP'],['●','Pay safe-passage tribute','−100 Gold · protection for 5 minutes'],['⚑','Intimidate the fleet','+20 era score',['Mars','Guan Yu']]]],
 leviathan:['Leviathan in the Deep Strait','A vast shadow crosses a deep channel. The admiral asks whether to pursue it or mark the danger on the chart.',[['⚔','Hunt the leviathan','Defeat the sea beast for 250 RP and a mythic relic'],['⚓','Chart the dangerous sector','+10% friendly ship evasion here permanently']]],
 guild:['Merchant Guild Dispute','Road masons and caravan masters both petition for the royal charter. Each guild promises a different return.',[['▦','Support the road masons','Next 10 stone road tiles free · −10 trader relations'],['●','Back the caravan masters','+25% payout on the next 3 merchant trips']]]
};
function random(s){s.eventSeed=((Math.imul(s.eventSeed??s.seed,1664525)+1013904223)>>>0);return s.eventSeed/4294967296;}
export function eventTick(s){
 const frequency=s.eventFrequency||'Standard';if(frequency==='Off'||s.story)return;
 const delay=()=>(180+random(s)*180)*(frequency==='Rare'?2:frequency==='Chaotic'?.5:1);
 s.nextEvent??=s.time+delay();if(s.time<s.nextEvent)return;
 const pool=['charlatan'];if(s.caravans.length||s.tradeUnlocked||s.era>=2)pool.push('guild');
 if(s.seaMap){pool.push('derelict');if(s.fleet.some(u=>u.trade))pool.push('monsoon');if(s.era>=2&&!(s.protection>s.time))pool.push('corsairs');if(s.era>=3)pool.push('leviathan');}
 const id=pool[Math.floor(random(s)*pool.length)],anchor=s.fleet?.find(u=>u.owner===s.faction)||s.units.find(u=>u.owner===s.faction)||s.buildings[0];
 if(anchor)s.story={id,x:anchor.x,z:anchor.z,deferred:false};
 s.nextEvent=s.time+delay();
}
export function storyChoices(s){return stories[s.story.id][2].map((c,i)=>({c,i})).filter(({c})=>!c[3]||s.units.some(u=>u.owner===s.faction&&c[3].includes(u.name)));}
export function resolveStory(s,i,spawn){
 if(!s.story||!storyChoices(s).some(v=>v.i===i))return 'Choice unavailable';
 const {id,x,z}=s.story,joy=n=>s.happiness=Math.min(100,s.happiness+n);
 const relic=name=>{if(!s.relics.includes(name))s.relics.push(name);};
 if(id==='charlatan'){
  if(i===0){const u=s.units.find(u=>u.owner===s.faction);if(!u)return 'A volunteer is required';u.hp-=75;if(u.hp<=0){s.units=s.units.filter(v=>v!==u);if(u.hero)s.fallenHeroes.push({unit:u,remaining:60});}s.stock.G+=120;}
  else if(i===1)joy(33);else{s.rp+=45;joy(20);}
 }else if(id==='guild'){
  if(i===0){s.freePaving=10;for(const f of Object.keys(s.relations))if(f!==s.faction)s.relations[f]=Math.max(-100,s.relations[f]-10);}else s.guildTrips=3;
 }else if(id==='monsoon'){
  if(i===0){s.tailwind=s.time+90;for(const u of s.fleet.filter(u=>u.owner===s.faction&&u.trade))u.hp*=.85;}
  else{s.shelter=s.time+90;joy(15);}
 }else if(id==='derelict'&&i===1){s.stock.G+=140;s.stock.T+=60;}
 else if(id==='derelict'&&i===2){s.rp+=110;relic('Captain’s Log');}
 else if(id==='corsairs'&&i===1){if(s.stock.G<100)return 'Requires 100 Gold';s.stock.G-=100;s.protection=s.time+300;}
 else if(id==='corsairs'&&i===2)s.score+=20;
 else if(id==='leviathan'&&i===1)s.avoidSector={x,z};
 else{
  const rival=s.faction==='Undead Legion'?'Demons':'Undead Legion';
  const points=s.terrain.map((_,index)=>({x:index%s.size,z:Math.floor(index/s.size)})).filter(p=>navigable(s,{name:'Galleon Ship'},p.x,p.z)).sort((a,b)=>Math.hypot(x-a.x,z-a.z)-Math.hypot(x-b.x,z-b.z));
  if(!points.length)return 'No accessible water';
  if(id==='derelict'&&random(s)<.5){const u=commission(s,'Galleon Ship',s.faction,points[0])||commission(s,'Iron Plated War Ship',s.faction,points[0]);u.hp*=.4;}
  else if(id==='derelict'){const h=s.buildings.find(b=>b.owner===s.faction&&b.name==='Town Hall');if(h){spawn(s,'Skeleton Spearman',h.x,h.z+1,rival);s.treaties[rival]='War';}}
  else{const monster=id==='leviathan',u=commission(s,monster?'Leviathan':'Copper War Ship',rival,points[Math.min(45,points.length-1)]);s.treaties[rival]='War';u.reward=monster?{rp:250,relic:'Leviathan Pearl'}:{gold:220,xp:60};}
 }
 s.news=stories[id][0]+' · '+stories[id][2][i][1];s.history.unshift(s.news);s.history.length=Math.min(12,s.history.length);delete s.story;return s.news;
}
