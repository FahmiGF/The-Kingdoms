import {generals} from './command.ts';
export const attributes = ["STR","AGI","INT","VIT","CHA","WIS"];
export const champions = [
 {"name": "Thor", "origin": "Norse", "role": "Frontline Bruiser / Anti-Siege", "stats": [16, 9, 7, 15, 11, 8]},
 {"name": "Hermes", "origin": "Greek", "role": "Hyper-Mobile Scout / Expedition Master", "stats": [8, 18, 12, 9, 13, 10]},
 {"name": "Athena", "origin": "Greek", "role": "Tactical Commander / Shield Specialist", "stats": [10, 10, 16, 12, 15, 14]},
 {"name": "Mars", "origin": "Roman", "role": "Cavalry / Charge Warlord", "stats": [17, 12, 8, 14, 14, 7]},
 {"name": "Sinbad", "origin": "Arabian", "role": "Master Explorer / Trade & Relic Hero", "stats": [11, 15, 13, 11, 14, 11]},
 {"name": "Al-Hakim", "origin": "Arabian", "role": "Arcane Controller / Science Booster", "stats": [7, 10, 18, 9, 11, 17]},
 {"name": "Paul Bunyan", "origin": "American (US Folklore)", "role": "Titan / Economy & Siege Breaker", "stats": [19, 6, 6, 18, 10, 7]},
 {"name": "Thunderbird", "origin": "American (Native / US Myth)", "role": "Sky-Spirit Striker / Weather Shaper", "stats": [11, 16, 15, 10, 9, 16]},
 {"name": "Sun Wukong", "origin": "Chinese", "role": "Trickster Duelist / Flanker", "stats": [15, 17, 11, 12, 10, 11]},
 {"name": "Anubis", "origin": "Egyptian", "role": "Anti-Demon / Spirit Warden", "stats": [12, 11, 15, 13, 10, 16]},
 {"name": "Odin", "origin": "Norse", "role": "Strategist", "stats": [11, 10, 18, 12, 16, 19]},
 {"name": "Hercules", "origin": "Greek", "role": "Boss slayer", "stats": [20, 10, 6, 19, 11, 6]},
 {"name": "King Arthur", "origin": "Arthurian", "role": "Shield commander", "stats": [14, 11, 10, 16, 19, 13]},
 {"name": "Amaterasu", "origin": "Japanese", "role": "Solar healer", "stats": [8, 12, 17, 11, 17, 18]},
 {"name": "Gatotkaca", "origin": "Javanese Wayang", "role": "Shock tank", "stats": [18, 14, 8, 19, 13, 9]},
 {"name": "Quetzalcoatl", "origin": "Aztec", "role": "Wind and commerce", "stats": [10, 17, 16, 11, 15, 16]},
 {"name": "Gilgamesh", "origin": "Mesopotamian", "role": "Builder and duelist", "stats": [17, 13, 11, 16, 16, 10]},
 {"name": "Guan Yu", "origin": "Chinese", "role": "Cavalry general", "stats": [18, 13, 10, 15, 17, 11]},
];
export const leaders: {name:string;origin:string;stats:number[];role:string;active?:string;passive?:string;group?:string}[]=[...champions,...generals];
