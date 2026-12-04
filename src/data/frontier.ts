export const branches=[
 {key:'Magnetic',color:'#e15b64',factory:'Magnetic Factorium',tower:'Shield Tower',shrine:'Fire Shrine',spire:'Flame Spire',skills:['Lodestone Armor','Rail-Assisted Siege Bolts','Magnetic Mine Traps','High-Speed Compass Navigation','Magnetic Sub-Detector']},
 {key:'Electrical',color:'#53c8ed',factory:'Electrical Factorium',tower:'Electrical Tower',shrine:'Strata Shrine',spire:'Wind Spire',skills:['Shock Lances','Radar-Guided Anti-Air','Electro-Powered Reloaders','Faster RP Generation','Global Radar Telemetry']},
 {key:'Chemical',color:'#60ca95',factory:'Chemical Factorium',tower:'Concussion Tower',shrine:'Entropy Shrine',spire:'Healing Spire',skills:['Enhanced Napalm','Black Powder Shells','Acid Siege Sap','Field Medic Antidotes','High-Yield Explosives']}
];
export const supernatural=f=>['Goblins','Demons','Elves','Spirits','Fairies','Undead Legion'].includes(f);
const rows=[
 ['Mining & Storage Pit',1,{T:35},380,4,'Town Hall'],
 ['Coal Pit & Coking Plant',2,{T:50,S:40},480,5,'Mining & Storage Pit','Coal Mining','C',4],
 ['Copper Smelter & Wireworks',2,{T:50,S:35,Cu:20},460,5,'Mining & Storage Pit','Copper Smelting','Cu',3.5],
 ['Bronze Casting Foundry',2,{T:55,S:45,Cu:20,C:15},540,6,'Mining & Storage Pit','Bronze Metallurgy','Bz',3],
 ['Magnetite Quarry',3,{S:75,T:60,I:40},640,7,'Mining & Storage Pit','Lodestone Extraction','Mg',2.5],
 ['Aluminium Bauxite Refinery',5,{S:110,I:90,C:60,G:100},880,10,'Mining & Storage Pit','Bauxite Electrolysis','Al',3],
 ['Coal-Fired Power Plant',4,{S:100,I:80,C:60,Cu:50},820,9,'Electrical Factorium','Steam & Electricity'],
 ['Frontier Outpost',1,{T:45,S:30},520,6,'Town Hall'],
 ['Arsenal',2,{T:65,S:55,Bz:30},650,7,'Town Hall','Stirrups & Cavalry'],
 ['Research Center',3,{S:90,T:70,Cu:50,G:80},780,8,'Library'],
 ['Magnetic Factorium',3,{S:90,I:70,Mg:55,G:80},840,10,'Arsenal'],
 ['Electrical Factorium',4,{S:95,I:75,Cu:60,C:50,G:90},880,10,'Arsenal'],
 ['Chemical Factorium',3,{S:85,I:65,C:60,Bz:40,G:80},820,8,'Arsenal']
];
export const industry=Object.fromEntries(rows.map(([name,era,cost,hp,armor,parent,tech='',metal,rate])=>[name,{name,era,cost,hp,armor,parent,tech,metal,rate,kind:metal?'mine':'industry',seconds:16,attack:name==='Frontier Outpost'?6:0,range:9,period:1,frontier:true}]));
for(const b of branches){
 const base=industry[b.factory];industry[b.shrine]={...base,name:b.shrine,magicOnly:true};
 for(const name of [b.tower,b.spire])industry[name]={...base,name,upgrade:true,kind:'tower',parent:'Arrow Tower',requires:name===b.tower?b.factory:b.shrine,attack:b.key==='Chemical'?42:b.key==='Electrical'?34:18,period:1.5,range:11,seconds:0,cost:{S:30,G:25}};
}
export const clans: [string,string,string[],Record<string,number>,number,number][]=[
 ['White Barbarians','Mg',['White Barbarian Raider','White Barbarian Huntmaster','Frost Wolf','Frost Wolf','Frost Wolf'],{G:120},45,150],
 ['Cinder Brigands','C',['Torch Raider','Copper-Shield Thug','Ash Hound'],{G:90,C:60},35,60],
 ['Ancient Bronze Sentinels','Bz',['Bronze Automaton','Ruin Stalker'],{Bz:100},75,75],
 ['Highland Wyvern Brood','Al',['Wild Mountain Hawk','Feral Ridge Wyvern'],{Al:120},90,250],
 ['Black-Sail Sea Corsairs','Cu',['Corsair Skiff','Pirate Copper War Ship'],{G:180,T:60},50,100]
];
export const guardians={};
for(const [name,hp,armor,speed,attack,range,domain='land'] of [
 ['White Barbarian Raider',190,4,3.5,22,1.3],['White Barbarian Huntmaster',260,5,3,25,5],['Frost Wolf',95,2,5.4,14,1.3],['Tamed Wolf Scout',95,2,5.4,14,1.3],
 ['Torch Raider',140,2,3.4,18,4],['Copper-Shield Thug',210,6,2.8,24,1.3],['Ash Hound',80,1,5.3,12,1.3],['Bronze Automaton',420,11,2.6,35,1.5],['Ruin Stalker',140,3,4,18,2],
 ['Wild Mountain Hawk',110,2,5.8,18,2,'air'],['Feral Ridge Wyvern',480,8,4.5,38,4,'air'],['Corsair Skiff',220,4,3.8,22,5,'sea'],['Pirate Copper War Ship',440,7,3.5,32,6,'sea']])
 guardians[name]={name,hp,armor,speed,attack,range,domain,kind:'unit',seconds:0,era:1,summoned:true,period:1.6,cost:{},frontier:true};
for(const [name] of clans)industry[name+' Camp']={name:name+' Camp',kind:'landmark',era:1,hp:500,armor:5,summoned:true,frontier:true,cost:{},attack:0,seconds:0};
const neutralNames=new Set(clans.map(([name])=>name));
export const neutralOwner=f=>neutralNames.has(f);
export const frontTech: [string,number,number,string][]=[['Coal Mining',2,55,'Stone Quarrying'],['Copper Smelting',2,65,'Timbercraft'],['Lodestone Extraction',3,115,'Coal Mining'],['Steam & Electricity',4,180,'Copper Smelting'],['Bauxite Electrolysis',5,250,'Steam & Electricity']];
