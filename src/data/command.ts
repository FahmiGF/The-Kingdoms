const officers: [string,string,string,string,number[],string,string][]=[
 ['Admiral Yi Sun-sin','Korea · Joseon','Naval Admiral','Grand Naval Admiral',[13,12,19,15,18,19],'Crane Wing Formation','Turtle Ship Doctrine'],
 ['Sun Tzu','China','Land General','Master Strategist',[9,12,20,10,17,20],'Art of War','Know Thy Enemy'],
 ['Gajah Mada','Indonesia · Majapahit','Naval Admiral','Archipelago Unifier',[16,13,15,16,19,15],'Palapa Oath','Nusantara Maritime Empire'],
 ['Oda Nobunaga','Japan · Sengoku','Land General','Gunpowder Warlord',[15,14,17,13,16,12],'Three-Line Volley','Tenka Fubu'],
 ['Takeda Shingen','Japan · Sengoku','Land General','Cavalry Marshal',[17,16,16,15,17,13],'Fūrinkazan','Red Cavalry'],
 ['Genghis Khan','Mongolia','Land General','Steppe Conqueror',[18,18,15,16,19,12],'Thunder of the Horde','Yam Relay Network'],
 ['Trần Hưng Đạo','Vietnam · Đại Việt','Land General','Defensive Tactician',[14,15,18,15,18,17],'Bạch Đằng Stakes','Homeland Bastion'],
 ['Zhuge Liang','China · Shu Han','Economic/Civic','Arcane & Siege Engineer',[8,11,20,10,16,19],'Repeating Crossbow & Wind Call','Sleeping Dragon'],
 ['Saladin','West Asia · Ayyubid','Economic/Civic','Chivalrous Sovereign',[15,14,16,15,20,18],'Banner of Mercy & Resolve','Honorable Reputation'],
 ['Shivaji Bhonsle','India · Maratha','Naval Admiral','Fortress & Naval Raider',[15,17,17,14,18,16],'Ganimi Kava','Sea Forts of Konkan']
];
export const generals=officers.map(([name,origin,group,role,stats,active,passive])=>({name,origin,group,role,stats,active,passive}));
export const commandUnits=Object.fromEntries([
 ['Sapper',2,{F:40,T:30,G:20},150,4,3.8,18,1.4,1.5,['Barracks','Workshop','Stone Masonry Workshop']],
 ['Standard Bearer',2,{F:45,G:35},175,5,4,0,0,1,['Hall of Generals']],
 ['Field Medic',2,{F:40,G:35},120,2,3.9,0,0,1,['Apothecary','Hall of Generals']],
 ['Naval Marine',2,{F:50,G:35,I:15},210,6,4.1,24,2,1.4,['Maritime Port','Shipyard']],
 ['Prospector',1,{F:25,T:20},100,2,4.6,7,1.3,1.5,['Town Hall',"Traveler's Guildhall"]],
 ['Anti-Air Gunner',4,{F:55,G:45,I:25},180,6,3.8,36,11,1.6,['Barracks','Modern Airbase & Helipad','Munitions & Oil Workshop']],
 ['Armored Tank',5,{I:140,Al:60,G:160},1350,18,4.8,110,10,3.4,['Metallurgy Alloy Foundry','Town Hall']],
 ['Escort Merchant Captain',2,{F:45,G:50},190,5,4.2,21,4,1.5,['Maritime Port','Grand Bazaar','Trading Outpost']]
].map(([name,era,cost,hp,armor,speed,attack,range,period,trainers])=>[name,{name,era,cost,hp,armor,speed,attack,range,period,trainers,kind:'unit',seconds:0,v10:true}]));
export const commandBuildings=Object.fromEntries([
 ['Hall of Generals',2,'Hall of Generals',{S:65,T:50,G:50},680,7],
 ['Diplomatic Embassy',4,'Diplomatic Embassy',{S:85,T:60,G:90},640,6],
 ['Munitions & Oil Workshop',3,'Counterweight Siege',{S:70,T:55,Cu:30,I:30},580,6],
 ['Metallurgy Alloy Foundry',2,'Bronze Metallurgy',{S:60,T:45,Cu:30},620,7],
 ['Drydock & Naval Arsenal',3,'Iron Hulls & Rigging',{S:95,T:75,I:55},920,10],
 ['Radar & Early-Warning Outpost',5,'Radar & Sonar',{S:90,Al:80,G:110},780,9],
 ['Grand Customs House',3,'Customs Administration',{S:75,T:60,G:70},610,6]
].map(([name,era,tech,cost,hp,armor])=>[name,{name,era,tech,cost,hp,armor,kind:'civic',seconds:18,attack:0,range:0,period:1,v10:true}]));
export const built=(s,name,owner=s.faction)=>s.buildings.some(b=>b.owner===owner&&!b.ready&&b.hp>0&&b.name===name);
export const leads=(s,name,owner=s.faction)=>owner===s.faction&&s.lead===name;
export const shipCap=(s,d,owner)=>d.name==='Galleon Ship'&&leads(s,'Admiral Yi Sun-sin',owner)?4:d.cap||Infinity;
export function techGroup(t){
 if(t.column)return t.column;
 if(/Bronze Metallurgy|Bauxite Refining|Timbercraft|Stone Quarrying|Coastal Rafting/.test(t.name)||t.branch===3)return 'Production';
 if(/Flak|SAM |Radar|Shieldcraft|Plate Armor|Phalanx|Sea Fortress/.test(t.name)||t.branch===0&&!t.maritime&&!/Torsion|Counterweight/.test(t.name))return 'Defense';
 if(t.branch===1||t.maritime||/Torsion|Counterweight/.test(t.name))return 'Offense';
 return 'General';
}
export function techDomain(t){
 if(/Avian|Falconry|Aerodynamics|Propeller|Jet Propulsion|SAM |Flak|Bauxite/.test(t.name))return 'Air';
 if(t.maritime||/Caravel|Ocean Freight|Merchant Logistics|Naval|Sea Fortress|Radar & Sonar/.test(t.name))return 'Sea';
 return t.branch>=4?'Special / Wonders':'Land';
}
