import {foodBuildings,basicWorker} from './husbandry.ts';
import {decorations} from './decorations.ts';
import {rangedCorps} from './units.ts';
import {industry,guardians} from './frontier.ts';
import {commandUnits,commandBuildings,generals} from './command.ts';
import {leaders as champions} from './heroes.ts';
import {crownActs} from './aethelgard.ts';
export const eras = ['Tribal Age','Classical Age','Medieval Age','Renaissance Age','Modern Era'];
export {branches,techs} from './technologies.ts';
export {factions} from './factions.ts';
import {airUnits,airFacilities} from './airUnits.ts';
import {mines} from './resources.ts';
export const goods={C:'Coal',Mg:'Magnetite',Cu:'Copper',Bz:'Bronze',Al:'Aluminium',T:'Timber',S:'Stone',F:'Food',G:'Gold',I:'Iron',A:'Aether'};
import {ships,harbors} from './ships.ts';
export const catalog={...foodBuildings,...decorations,'Basic Worker':basicWorker,...commandUnits,...commandBuildings,...airUnits,...airFacilities,...mines,...industry,...guardians,...ships,...harbors};
for(const [index,act] of crownActs.entries()){
 catalog[act.boss]={name:act.boss, model:act.boss.replace(',',''), kind:'unit', category:'Campaign',
  era:index+1, cost:{}, hp:act.hp, armor:act.armor, attack:act.attack, speed:act.speed,
  range:index===1?4.5:1.55, period:1.55, seconds:0, campaignOnly:true};
}
function building(name,kind,era,cost,hp,armor,tech='',seconds=10,attack=0,range=0,period=1){
 catalog[name]={name,kind,era,cost,hp,armor,tech,seconds,attack,range,period,category:kind==='wall'||kind==='gate'?'Fortifications':attack?'Siege':'Structures'};
}
building('Spell Factory','industry',2,{T:75,S:65,G:50,Cu:25},680,6,'Arcane Brewing',26);
for(const [name,era,cost] of [['Barracks',1,{T:40,S:15}],['War Hall',1,{T:45,S:10}],['Archery Range',2,{T:50,S:25}]] as const)if(!catalog[name])building(name,'military',era,cost,450,5);
building('Town Hall','hall',1,{T:60,F:20},650,5,'',25);
building('Goblin Den','den',1,{T:45,F:15},230,2,'',20);
building('Hut','hut',1,{T:25},120,1,'',12);
building('Farm','farm',1,{T:20},95,0);
building('Wooden Wall','wall',1,{T:5},180,2,'',3);
building('Wooden Gate','gate',1,{T:15},320,3,'',8);
building('Wooden Watchtower','tower',1,{T:30},350,3,'Timbercraft',15,12,7,1.4);
building('Stone Wall','wall',2,{S:12},550,8,'Stone Masonry');
building('Stone Gate','gate',2,{S:30,T:10},900,10,'Stone Masonry');
building('Stone Bastion Tower','tower',2,{S:55,T:20},800,9,'Stone Masonry',20,24,9,1.3);
building('Stone Ballista','siege',2,{S:70,T:45,G:25},620,6,'Stone Torsion',25,75,12,3.2);
building('Stone Catapult','siege',3,{S:95,T:60,G:50},680,6,'Counterweight Siege',30,65,14,4.5);
building('Stone Masonry Workshop','workshop',2,{S:50,T:30},480,6,'Stone Masonry');
for (const [name, era, tech, cost, rp, culture] of [
 ["Storyteller's Hearth",1,'Oral Tradition',{T:35,F:15},1,2],
 ['Library',1,'Writing & Scribing',{T:45,S:25},2.5,1],
 ['Amphitheater',2,'Civic Drama',{S:60,T:40,G:25},1.5,5],
 ['Observatory',2,'Astronomy & Optics',{S:75,T:30,G:40},4,2],
 ['House of Wisdom',3,'Scholasticism',{S:110,T:70,G:90},7,6],
 ['Scriptorium & Printing Press',4,'Movable Type',{S:95,T:80,G:110,I:30},9.5,8],
 ['Grand Opera & Museum',4,'Fine Arts Patronage',{S:130,T:90,G:140},5,14],
 ['National University',4,'Scientific Method',{S:150,T:100,G:160,I:40},13,7],
 ['Modern Research Institute',5,'Applied Physics',{S:200,I:160,G:220},22,10]
] as const) {
 building(name,name==='Library'?'library':'culture',era,cost,450*era,4,tech);
 Object.assign(catalog[name],{rp,culture});
}
building("Traveler's Guildhall",'guild',1,{T:40,F:20,G:15},420,3,'Cartography');
for(const [name,kind,era,tech] of [
 ['Market','market',2,'Currency & Markets'],['Castle Keep','tower',3,'Heavy Masonry'],['Blacksmith','industry',3,'Feudal Guilds'],['Siege Foundry','industry',3,'Counterweight Siege'],['Star-Fort Bastion Wall','wall',4,'Star-Fort Geometry'],['Bombard Tower','tower',4,'Reinforced Bastions'],['Grand Foundry','industry',4,'Mercantilism & Banking'],['Arcane Conduit','industry',4,'High Arcana'],['Reinforced Concrete Wall','wall',5,'Reinforced Concrete'],['Blast Gate','gate',5,'Reinforced Concrete'],['Modern Artillery Battery','siege',5,'Rifled Ordnance'],['Radar Watchpost','tower',5,'Mechanized Logistics'],
 ['Great Library','wonder',2,'Currency & Markets'],['Grand Cathedral','wonder',3,'Feudal Guilds'],['Corvinus Royal Library','wonder',4,'Mercantilism & Banking'],['Aether Citadel','wonder',5,'Aether-Tech Synthesis']
] as const) building(name,kind,era,{T:era*20,S:era*25,G:era*10},era*230,era*2,tech,era*6,['tower','siege'].includes(kind)?era*15:0,era*3,2);
for(const [name,kind,era,tech,cost,hp,armor,attack=0,range=0,period=1] of [
 ['Trading Outpost','trade',1,'Cartography',{T:50,S:30,G:25},460,4],
 ['Grand Bazaar','trade',2,'Currency & Markets',{T:65,S:55,G:45},580,5],
 ['Caravan Stables','trade',2,'Stirrups & Cavalry',{T:55,S:35,G:40},490,4],
 ['Fortress','tower',3,'Heavy Masonry',{S:140,T:80,G:100},2200,14,18,11,1.8],
 ['Arrow Tower','tower',1,'',{T:35},420,4,14,8,.95],
 ['Spike Moat','trap',2,'Stone Masonry',{T:15,S:15},300,4],
 ['Sawmill','economy',1,'Timbercraft',{T:40,S:15},380,3],
 ['Stone Quarry','economy',1,'Stone Quarrying',{T:45,F:20},480,6],
 ['Iron Smeltery','economy',3,'Deep Mining',{S:70,T:50,G:45},620,7],
 ['Windmill & Granary','economy',2,'Crop Rotation',{T:50,S:30},440,4],
 ['Apothecary','civic',2,'Medicine',{T:45,S:40,G:35},460,4],
 ['Tavern','civic',2,'Civic Drama',{T:55,S:35,G:30},480,4]
] as const){
 building(name,kind,era,cost,hp,armor,tech,12,attack,range,period);catalog[name].v7=true;
}
building('Wooden Road','road',1,{T:3},100,0,'Timbercraft',1.5);
building('Stone Road','road',2,{S:5,T:1},200,0,'Stone Masonry',2.5);
const unique={Dwarves:'Runic Forge','Undead Legion':'Boneyard Crypt','Steppe Nomads':"Khan's Yurt Pavilion",'Draconic Order':'Hoard Vault',Elves:'Arcane Sanctum',Demons:'Infernal Forge',Spirits:'Spirit Obelisk',Fairies:'Moonbloom Conservatory'};
for(const [owner,name] of Object.entries(unique)){building(name,'sanctum',2,{T:35,S:25,G:20},420,4);catalog[name].owner=owner;}
const rosters={
 Dwarves:['Rune-Shield Guard','Axethrower','Steam-Cannonier','Ironclad Thane'],
 'Undead Legion':['Skeleton Spearman','Bone Archer','Necromancer','Death Knight'],
 'Steppe Nomads':['Horse Archer','Steppe Lancer','Shaman Rider','Noyan Warlord'],
 'Draconic Order':['Kobold Slinger','Drake-Scale Halberdier','Pyromancer Acolyte','Wyvern Knight'],
 Humans:['Militia','Spearman','Heavy Knight','Black Army Arquebusier','Rifle Squad'],
 Goblins:['Goblin Raider','Spear Goblin','Goblin Sapper','Cave Wolf Rider','Arcane-Tech Commando'],
 Elves:['Dagger Warrior','Elven Mage','Elven Druid','Elven Captain','Nightblade','High Archmage','Elder Archdruid','Grand Sylvan Warden'],
 Demons:['Imp Skirmisher','Hellhound Ravager','Brimstone Warlock','Pit Overlord'],
 Spirits:['Wisp Scout','Phantom Lancer','Soul Weaver','Astral Sentinel'],
 Fairies:['Pixie Archer','Thornblade Trickster','Gossamer Enchanter','Fae Monarch']
};
for(const [owner,names] of Object.entries(rosters)) names.forEach((name,i)=>{
 const era=owner==='Elves'?[1,2,2,3,3,4,4,4][i]:Math.min(i+1,5);
 const ranged=/Axethrower|Cannonier|Slinger|Pyromancer|Necromancer|Mage|Archmage|Druid|Archer|Warlock|Arquebusier|Rifle|Weaver|Enchanter/.test(name);
 catalog[name]={name,owner,era,kind:'unit',category:owner,hp:(owner==='Fairies'?30:owner==='Elves'?38:55)+era*14,armor:era,attack:7+era*4,range:ranged?5.5:1.2,period:1.2,speed:owner==='Steppe Nomads'?2.65:owner==='Fairies'?2.7:owner==='Elves'?2.2:1.65,seconds:0,cost:{F:10+era*3,G:era*4,...(['Steppe Lancer','Drake-Scale Halberdier','Phantom Lancer'].includes(name)?{Bz:5}:{})},tech:''};
});
for(const [name,owner,era,tech] of [
 ['Gatherer','Humans',1,''],['Crossbowman','Humans',3,'Feudal Guilds'],['Cannoneer','Humans',4,'Black Powder Chemistry'],
 ['Anti-Armor Squad','Humans',5,'Rifled Ordnance'],['Mechanized Artillery','Humans',5,'Mechanized Logistics']] as const){
 catalog[name]={...catalog[era>2?'Black Army Arquebusier':'Militia'],name,owner,era,tech,cost:{F:era*8,G:era*6},attack:era*8,range:era===1?1.2:5+era};
}
building('Shrine of Legends','shrine',1,{T:45,S:30,G:20},400,4,'Shrine of Legends');
building('Pantheon Hall','shrine',3,{T:75,S:100,G:80},850,7,'Pantheon Hall');
for(const {name,stats} of champions){
 const [str,agi,int,vit]=stats;
 catalog[name]={name,kind:'unit',v10:generals.some(h=>h.name===name),hero:true,category:'Heroes',era:1,tech:'Shrine of Legends',cost:{},seconds:0,
  hp:100+25*vit,armor:vit*.4,attack:3*str,range:int>=15?4:1.3,period:1.5/(1+.025*agi),speed:1.5+.08*agi};
}
Object.assign(catalog,rangedCorps);
for(const name of ['Rifle Squad','Anti-Armor Squad','Arcane-Tech Commando','Anti-Air Gunner'])catalog[name].airliftInfantry=true;
catalog['Trade Caravan']={...catalog.Gatherer,name:'Trade Caravan',hp:350,attack:0,speed:1.25,summoned:true};
catalog['Wukong Illusion']={...catalog['Sun Wukong'],name:'Wukong Illusion',hero:false,summoned:true,hp:35,attack:8};
export {trips,relics} from './expeditions.ts';
export const icons={hall:'♜',den:'⌂',hut:'⌂',farm:'♧',library:'▤',guild:'⚑',tower:'♖',wall:'▥',gate:'Π',siege:'⚙',unit:'♞',wonder:'✦',market:'⚖',workshop:'⚒',industry:'⚒',sanctum:'✧'};
export const costText=c=>Object.entries(c).map(([key,n])=>n+' '+goods[key]).join(' · ');

