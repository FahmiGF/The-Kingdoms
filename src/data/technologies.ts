interface Technology {name:string;rp:number;era:number;branch:number;keystone?:boolean;prerequisite?:string;title?:string;column?:string;factory?:string;shrine?:string;parent?:string;facilities?:string[];maritime?:boolean}
import {frontTech,branches as frontierBranches} from './frontier.ts';
import {commandResearch} from './commandResearch.ts';
export const branches = ["Stone & Fortification", "Military & Formations", "Science & Culture", "Economy & Logistics", "Exploration & Arcana", "Heroism & Myth"];

const curriculum: [string,number][][][] = [
  [ // Stone & Fortification
    [["Timbercraft", 20], ["Stone Quarrying", 40]],
    [["Stone Masonry", 60], ["Stone Torsion", 75]],
    [["Heavy Masonry", 110], ["Counterweight Siege", 125]],
    [["Star-Fort Geometry", 175], ["Reinforced Bastions", 190]],
    [["Reinforced Concrete", 250], ["Bunker Engineering", 280]],
  ],
  [ // Military & Formations
    [["Tribal Warbands", 20], ["Basic Shieldcraft", 30]],
    [["Stirrups & Cavalry", 65], ["Skirmish Drills", 55]],
    [["Chivalry & Elites", 120], ["Plate Armor", 115]],
    [["Black Powder Chemistry", 180], ["Combined Arms", 195]],
    [["Rifled Ordnance", 275], ["Mechanized Doctrine", 300]],
  ],
  [ // Science & Culture
    [["Oral Tradition", 15], ["Writing & Scribing", 30]],
    [["Civic Drama", 60], ["Medicine", 65], ["Astronomy & Optics", 70]],
    [["Scholasticism", 115], ["Heraldry & Lore", 105]],
    [["Movable Type", 170], ["Scientific Method", 200], ["Fine Arts Patronage", 185]],
    [["Applied Physics", 280], ["Global Broadcast", 310]],
  ],
  [ // Economy & Logistics
    [["Foraging & Axes", 20], ["Primitive Barter", 25]],
    [["Crop Rotation", 55], ["Currency & Markets", 70]],
    [["Feudal Guilds", 100], ["Deep Mining", 115]],
    [["Mercantilism & Banking", 165], ["Supply Convoys", 175]],
    [["Industrial Metallurgy", 260], ["Mechanized Logistics", 285]],
  ],
  [ // Exploration & Arcana
    [["Cartography", 25]],
    [["Compass & Astrolabe", 65], ["Elemental Attunement", 75]],
    [["Outer-Map Charts", 120], ["Relic Binding", 130]],
    [["High Arcana", 190], ["Grand Expedition Fleet", 185]],
    [["Aether-Tech Synthesis", 320], ["Planar Telemetry", 310]],
  ],
  [ // Heroism & Myth
    [["Shrine of Legends", 35]],
    [["Heroic Oaths", 75]],
    [["Pantheon Hall", 135]],
    [["Mythic Ascension", 205]],
    [["Immortal Vanguard", 300]],
  ],
];
export const techs: Technology[] = curriculum.flatMap((eras, branch) =>
  eras.flatMap((choices, index) => choices.map(([name, rp], position) => ({
    name, rp, branch, era: index + 1, keystone: position === 0,
    prerequisite: index ? eras[index - 1][0][0] : null
  })))
);
for(const [name,era,rp,prerequisite] of [['Coastal Rafting',1,20,null],['Maritime Navigation',2,55,'Coastal Rafting'],['Iron Hulls & Rigging',3,90,'Maritime Navigation'],['Naval Industrialization',5,160,'Iron Hulls & Rigging']] as const)techs.push({name,era,rp,prerequisite,branch:0,keystone:false,maritime:true});
for(const [name,era,rp,prerequisite] of [
 ['Avian Taming',1,20,null],['Bronze Metallurgy',2,50,'Timbercraft'],['Early Aerodynamics',3,85,'Avian Taming'],
 ['Propeller Engineering',4,110,'Early Aerodynamics'],['Flak',4,100,'Deep Mining'],['Bauxite Refining',5,130,'Deep Mining'],
 ['Jet Propulsion',5,175,'Propeller Engineering'],['SAM Guidance',5,155,'Flak']
] as const)techs.push({name,era,rp,prerequisite,branch:1,keystone:false});
for(const [name,era,rp,prerequisite,branch] of [
 ['Hall of Generals',2,75,'Shrine of Legends',5],['Diplomatic Embassy',4,165,'Heraldry & Lore',2],
 ['Customs Administration',3,115,'Currency & Markets',3],['Radar & Sonar',5,275,'Flak',0],
 ['Phalanx Drill',3,110,'Basic Shieldcraft',1],['Coastal Sea Fortress',3,125,'Maritime Navigation',0]
] as const)techs.push({name,era,rp,prerequisite,branch,keystone:false});
for(const [name,rp] of Object.entries({'Coastal Rafting':25,'Avian Taming':30,'Bronze Metallurgy':65,'Deep Mining':110,'Flak':185,'Jet Propulsion':320,'SAM Guidance':290,'Bauxite Refining':260,'Early Aerodynamics':135,'Propeller Engineering':195,'Naval Industrialization':310,'Iron Hulls & Rigging':140,'Global Broadcast':300}))techs.find(t=>t.name===name).rp=rp;
for(const [name,title,era,column,rp] of commandResearch){
 let t=techs.find(t=>t.name===name);
 if(!t){const branch={Production:3,General:2,Defense:0,Offense:1}[column];const prerequisite=era>1?commandResearch.find(n=>n[2]===era-1&&n[3]===column)[0]:null;
  t={name,era,rp,branch,prerequisite,keystone:false};techs.push(t);}
 Object.assign(t,{title,column,rp});
}
for(const [name,era,rp,prerequisite] of frontTech)techs.push({name,era,rp,prerequisite,branch:3,column:'Production'});
for(const b of frontierBranches)for(const [i,name] of b.skills.entries())techs.push({name,era:i<3?3:4,rp:100+i*30,branch:i<3?1:4,column:i<3?'Offense':'General',factory:b.factory,shrine:b.shrine,parent:i<3?'Arsenal':'Research Center'});
for(const [name,era,rp,prerequisite] of [['Foraging',1,20,null],['Pastoralism',1,25,null],['Animal Husbandry',2,55,'Pastoralism']] as const)if(!techs.some(t=>t.name===name))techs.push({name,era,rp,prerequisite,branch:3,column:'Production'});
techs.push({name:'Arcane Brewing',era:2,rp:80,column:'Production',branch:3,facilities:['Library','Research Center']});
export const previousNames = new Map([
  ['Stone Torsion Tech', 'Stone Torsion'],
  ['Organized Formations', 'Stirrups & Cavalry'],
  ['Diplomacy & Trade', 'Currency & Markets'],
  ['Stone Counterweight Tech', 'Counterweight Siege'],
  ['Banking & Mercantilism', 'Mercantilism & Banking']
]);
