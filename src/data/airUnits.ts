export const hangars=['Tribal Roost','Classical Falconry Hall','Medieval Timber Airstrip','Renaissance Hangar','Modern Airbase & Helipad'];
const roster=[
 ['Pigeon',1,{F:15,T:10},45,0,5.2,6,1.5,1.8,'bird','Droppings reduce accuracy and movement for 3.5s.'],
 ['Hawk',1,{F:25,T:15},75,1,5.8,14,1.6,1.2,'bird','Talon dive deals extra damage to pigeons, scouts and workers.'],
 ['Eagle',1,{F:35,T:20,G:10},110,2,5,20,1.7,1.5,'bird','Raptor claws bypass a quarter of light armor.'],
 ['Bronze Plated Eagle',2,{F:45,Bz:25,G:20},210,6,4.8,32,1.7,1.4,'bird','Bronze plating resists arrows. Strong against archers and birds.'],
 ['Swift Leather Owl',2,{F:30,T:20,G:15},95,2,6.4,9,1.5,1.5,'bird','Scouts 14 tiles and hides at dusk and night beyond 3.5 tiles.'],
 ['Iron Plated Eagle',3,{F:55,I:35,G:35},340,10,4.5,46,1.8,1.5,'bird','Iron plating absorbs 40% of incoming arrow damage.'],
 ['Trained Oily Fiery Eagle',3,{F:50,T:30,G:30,Cu:15},185,3,5.1,28,2,6,'bird','Leaves a six-second fire zone dealing 14 damage per second.'],
 ['Wooden Wrights Brother Plane',3,{T:75,I:30,G:50},290,4,6.2,34,4.5,2.4,'plane','Banks into a continuous flight pass and drops splash rounds.'],
 ['Iron Plane',4,{I:85,T:55,G:80},480,9,7.2,48,7,1.3,'plane','Twin-gun strafe intercepts heavy planes.'],
 ['Heavy Plane',4,{I:120,T:70,G:115},760,12,5.4,65,6,4.2,'plane','Drops three bombs in a line. Strong against stone defenses and capital ships.'],
 ['Helicopter',5,{Al:80,I:50,G:100},720,10,6.8,32,8,1.1,'rotor','Hovers and carries eight infantry or heroes.'],
 ['Apache',5,{Al:130,I:80,G:165},1050,14,7,42,10,1,'rotor','Chain gun and independently timed anti-armor missiles.'],
 ['Fighter Jet',5,{Al:145,I:70,G:190},840,11,11.5,95,13,2.2,'jet','Detects cloaked bombers within eight tiles. Specializes in interception.'],
 ['Stealth Bomber',5,{Al:220,I:110,G:280},1100,12,8.8,220,9,6.5,'jet','Three per faction. Opening the bomb bay reveals it for two seconds.']
];
export const airUnits=Object.fromEntries(roster.map(([name,era,cost,hp,armor,speed,attack,range,period,frame,description])=>[name,{name,era,cost,hp,armor,speed,attack,range,period,frame,description,kind:'air',seconds:0}]));
const facilities=[
 [hangars[0],1,'Avian Taming',{T:35,F:15},280,2],
 [hangars[1],2,'Bronze Metallurgy',{T:55,S:35,Bz:20},460,5],
 [hangars[2],3,'Early Aerodynamics',{T:80,S:60,I:35},640,7],
 [hangars[3],4,'Propeller Engineering',{T:100,S:90,I:60,G:40},880,10],
 [hangars[4],5,'Jet Propulsion',{S:140,I:120,Al:100,G:160},1850,15],
 ['Anti-Air Flak Tower',4,'Flak',{S:85,I:60,G:50},780,9]
];
export const airFacilities=Object.fromEntries(facilities.map(([name,era,tech,cost,hp,armor])=>[name,{name,era,tech,cost,hp,armor,kind:'airfield',seconds:15,attack:0,range:0,period:1}]));
