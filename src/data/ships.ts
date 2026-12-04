export const dockNames=['Tribal Landing','Maritime Port','Medieval Shipyard','Medieval Shipyard','Modern Naval Base'];
interface ShipOptions {sonar?:number;cargo?:number;berths?:number;cap?:number;salvo?:number;splash?:number;summoned?:boolean}
const rows: [string,number,Record<string,number>,number,number,number,number,number,number,ShipOptions?][]=[
 ['Raft',1,{T:20},80,1,2.6,0,0,1,{berths:3}],
 ['Wooden Tiny Boat',1,{T:35,F:10},135,2,3.8,8,5,1.6,{berths:4}],
 ['Wooden Plated Copper Boat',2,{T:55,G:25,S:15},290,6,3.6,16,6,1.4],
 ['Medium Ship',2,{T:75,G:35},380,5,3.9,20,7,2.2,{berths:10}],
 ['Trading Boat',2,{T:60,G:40},240,3,3.7,0,0,1,{cargo:150}],
 ['Copper War Ship',2,{T:85,G:55,S:25},460,8,4,32,8,2.4],
 ['Iron Plated War Ship',3,{T:95,G:75,I:45},740,12,3.7,42,9,2.2],
 ['Galleon Ship',3,{T:160,G:160,I:80},1450,16,3.4,35,11,3.2,{cap:3,berths:16,salvo:4}],
 ['Iron Trading Ship',3,{T:90,G:85,I:45},580,10,3.6,14,6,1.8,{cargo:350}],
 ['Copper Bomber Ship',3,{T:90,G:80,I:35,S:20},520,8,3.3,68,13,4,{splash:2.8}],
 ['Caravel Explorer',4,{T:85,G:75,I:25},480,7,4.8,0,0,1,{cap:3}],
 ['Renaissance Frigate',4,{T:110,G:100,I:55},860,11,4.5,48,10,2],
 ['Destroyer',5,{I:110,G:120,S:40},1150,14,5.4,45,12,1.3,{sonar:14}],
 ['Cruiser',5,{I:160,G:175,S:60},1650,17,4.8,70,14,2.6,{salvo:2}],
 ['Modern Warship',5,{I:135,G:145,S:50},1380,15,5,85,15,3],
 ['Battleship',5,{I:280,G:300,S:120},3200,24,3.8,140,18,4.8,{cap:4,salvo:3,splash:1.8}],
 ['Submarine',5,{I:140,G:160,S:45},820,10,4.4,165,11,4.5],
 ['Amphibious Assault Craft',5,{I:95,G:90},920,13,4.7,0,0,1,{berths:20}],
 ['Modern Cargo Freighter',5,{I:120,G:130},1100,11,4.3,0,0,1,{cargo:750}],
 ['Aircraft Carrier',5,{I:340,G:380,S:140},2900,19,3.9,110,24,5,{cap:2}]
];
export const ships: Record<string, ShipOptions & {name:string;era:number;cost:Record<string,number>;hp:number;armor:number;speed:number;attack:number;range:number;period:number;kind:string;naval:boolean;seconds?:number}>=Object.fromEntries(rows.map(([name,era,cost,hp,armor,speed,attack,range,period,extra])=>
 [name,{name,era,cost,hp,armor,speed,attack,range,period,kind:'ship',naval:true,seconds:0,...extra}]));
// New metallurgy costs are additive to the Sea Update's existing hull costs.
for(const [name,amount] of Object.entries({'Wooden Plated Copper Boat':15,'Copper War Ship':25,'Copper Bomber Ship':35}))ships[name].cost.Cu=amount;
ships['Aircraft Carrier'].cost.Al=100;
ships.Leviathan={name:'Leviathan',kind:'ship',era:5,hp:3900,armor:20,speed:3,attack:120,range:14,period:4,cost:{},naval:true,summoned:true};
const coast=[
 ['Tribal Landing',1,'Coastal Rafting',{T:35,F:10},300,2],
 ['Maritime Port',2,'Maritime Navigation',{T:65,S:55,G:40},750,7],
 ['Medieval Shipyard',3,'Iron Hulls & Rigging',{T:90,S:80,G:60,I:30},1050,9],
 ['Coastal Lighthouse',2,'Astronomy & Optics',{S:55,T:30,G:35},520,6],
 ['Sea Fortress',3,'Heavy Masonry',{S:110,T:70,G:80},1400,12],
 ['Modern Naval Base',5,'Naval Industrialization',{S:140,I:150,G:180},2200,15]
];
export const harbors=Object.fromEntries(coast.map(([name,era,tech,cost,hp,armor])=>[name,{name,era,tech,cost,hp,armor,kind:'harbor',naval:true,seconds:16,attack:0,range:0,period:1}]));
