export const rarities=[
 {name:'Common',color:'#9AA5B1',scale:1,source:'Starting gear or short expeditions'},
 {name:'Uncommon',color:'#2ECC71',scale:1.35,source:'Medium expeditions, guardian camps or Trade Broker'},
 {name:'Rare',color:'#3498DB',scale:1.75,source:'Long expeditions, campaign stages or wave 5–10 bosses'},
 {name:'Epic',color:'#9B59B6',scale:2.3,source:'High-tier relics, hero quests, rare goods or wave 15+ bosses'},
 {name:'Legendary',color:'#F1C40F',scale:3,source:'Mythic expeditions, campaign finale or Arsenal crafting'}
];
export const admiral='Admiral Yi Sun-sin';
const yiNames=[
 ["Recruit's Bamboo Bow",'Joseon Sinew Horn Bow','Gakgung Composite Bow','Hansan Sea-Wind Bow','Bow of the Immortal Admiral'],
 ['Wooden Practice Arrows','Iron-Tipped War Arrows','Pyeonjeon Baby-Arrows','Hwajeon Fire Arrows','Singijeon Dragon-Fire Arrows'],
 ['Woven Reed Quiver','Oiled Leather Quiver','Lacquered Naval Quiver','Crane-Wing Officer Quiver','Quiver of Noryang Strait'],
 ['Cotton Naval Tunic','Studded Brigandine Coat','Joseon Dujeonggap (Iron-Scale)', "Red-Lacquered General’s Dujeonggap",'Dragon-Crest Turtle-Plate Attire']
];
const yiStats=[
 [{AGI:4,damage:6},{AGI:7,damage:11},{AGI:11,damage:18,range:1},{AGI:16,damage:26,haste:.15},{AGI:22,damage:38,range:2}],
 [{damage:4},{damage:8,penetration:.1},{damage:14,penetration:.25},{damage:20,burn:8},{damage:30,splash:18}],
 [{haste:.05},{haste:.1,WIS:3},{haste:.15,WIS:6},{haste:.22,CHA:10},{haste:.30,CHA:14}],
 [{armor:3,hp:40},{armor:6,hp:85},{armor:10,hp:150,VIT:5},{armor:15,hp:240,VIT:10},{armor:22,hp:380,VIT:16}]
];
const yiPassives=['Ignites enemy sails for 4 seconds','Deals 50% more damage to naval hulls and siege','Every fourth volley fires a triple-arrow fan','Reduces incoming cannon and arrow damage by 30%'];

// Slot order is weapon, secondary, attire, emblem. Legendary names replace ordinary patterns where appropriate.
export const patterns={
 'Sun Tzu':['Jian Sword','Tactical Fan','Silk-and-Lamellar Strategist Robes','Jade Command Seal'],
 'Gajah Mada':['Keris Dagger','Surya Majapahit Buckler','Javanese Battle Attire','Palapa Oath Medallion'],
 'Oda Nobunaga':['Tanegashima Matchlock','Powder Horn','Nanban-dō Armor','Demon King Crest'],
 'Takeda Shingen':['Tachi','Gunbai War Fan','Red Lacquered Gusoku','Fūrinkazan Standard'],
 'Genghis Khan':['Steppe Recurve Bow','Whistling War Arrows','Fur-Trimmed Mongol Lamellar','Nine-Yak-Tail Tug Banner'],
 'Trần Hưng Đạo':['Đại Việt Saber','Bạch Đằng Stake','Trần Lamellar Armor','Hưng Đạo Seal'],
 'Zhuge Liang':['Repeating Crossbow','Feather Fan','Shu Strategist Robes','Sleeping Dragon Seal'],
 'Saladin':['Ayyubid Saber','Round Cavalry Shield','Mail Hauberk','Eagle Standard'],
 'Shivaji Bhonsle':['Maratha Talwar','Dhal Shield','Quilted Maratha Coat','Bhagwa Standard'],
 Thor:['Iron War Hammer','Járngreipr Gauntlets','Asgardian Storm-Plate','Megingjörð Belt'],
 Hermes:['Caduceus','Winged Sandals','Traveler’s Chlamys','Winged Petasos'],
 Athena:['Ash Spear','Aegis','Attic Cuirass','Owl Brooch'],
 Mars:['Roman Hasta','Ancile Shield','Muscle Cuirass','Wolf Standard'],
 Sinbad:['Seafarer’s Saber','Navigator’s Compass','Mariner’s Coat','Seven Seas Amulet'],
 'Al-Hakim':['Scholar’s Staff','Astronomer’s Astrolabe','Scholar’s Robes','Crescent Seal'],
 'Paul Bunyan':['Felling Axe','Peavey Hook','Lumberjack Mackinaw','Blue Ox Badge'],
 Thunderbird:['Storm Talons','Thunder Pinions','Cloud Mantle','Lightning Emblem'],
 'Sun Wukong':['Iron Staff','Cloud-Stepping Boots','Golden Chainmail','Phoenix-Feather Crown'],
 Anubis:['Was Scepter','Scales of Judgment','Jackal Mantle','Ankh'],
 Odin:['Ash Spear','Raven Token','Traveler’s Cloak','Arm Ring'],
 Hercules:['Olive-Wood Club','Hydra Arrows','Nemean Lion Skin','Lion Clasp'],
 'King Arthur':['Steel Broadsword','Kite Shield','Pendragon Plate Attire','Round Table Signet'],
 Amaterasu:['Sun Blade','Sacred Mirror','Celestial Robes','Magatama Jewel'],
 Gatotkaca:['Brajamusti Gauntlet','Thunder Bracer','Antakusuma Attire','Wayang Crown'],
 Quetzalcoatl:['Obsidian Blade','Wind Shield','Feathered Serpent Mantle','Wind Jewel'],
 Gilgamesh:['Bronze Battle Axe','Uruk Shield','Lion Pelt','Cylinder Seal'],
 'Guan Yu':['Crescent Glaive','Saber','Green Battle Robe','Han Seal']
};
const legendaryNames={Thor:['Mjölnir'],'King Arthur':['Excalibur','Prydwen'],Odin:['Gungnir'],'Sun Wukong':['Ruyi Jingu Bang']};
const titles=['','Fine','Masterwork','Exalted','Sovereign'];
const slotPassives=['Finishing blows restore 8% maximum health','First strike against a fresh enemy ignores its armor','Absorbs 20% of incoming damage','Final blows shorten ability cooldown by 3 seconds'];
export const equipmentSlots=name=>name===admiral?['Bow','Arrow','Quiver','Armor']:['Primary weapon','Secondary','Armor / attire','Accessory'];
export const gearIcons=name=>name===admiral?['Equipment Bow','Equipment Arrows','Equipment Quiver','Equipment Armor']:['Equipment Weapon','Equipment Shield','Equipment Armor','Equipment Emblem'];
const cache=new Map();
export function gearItem(name,slot,tier){
 if(!Number.isInteger(tier)||!rarities[tier]||!Number.isInteger(slot)||slot<0||slot>3||name!==admiral&&!Object.hasOwn(patterns,name))return null;
 const key=[name,slot,tier].join('|');if(cache.has(key))return cache.get(key);
 const scale=rarities[tier].scale,round=n=>Math.round(n*scale);
 const stats=[{damage:round(5),STR:round(2)},{haste:round(5)/100,AGI:round(2)},{armor:round(3)},{WIS:round(2),CHA:round(2)}];
 const item={name:name===admiral?yiNames[slot][tier]:(tier===4&&legendaryNames[name]?.[slot]||[titles[tier],patterns[name][slot]].filter(Boolean).join(' ')),
  stats:name===admiral?yiStats[slot][tier]:stats[slot],passive:tier===4?(name===admiral?yiPassives:slotPassives)[slot]:'',slot,tier};
 cache.set(key,item);return item;
}
