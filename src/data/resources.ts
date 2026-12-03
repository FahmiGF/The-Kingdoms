export const minerals={
 C:{name:'Coal',mine:'Coal Pit & Coking Plant',era:2,tech:'Coal Mining',cost:{T:50,S:40},yield:4,color:0x14161a},
 Mg:{name:'Magnetite',mine:'Magnetite Quarry',era:3,tech:'Lodestone Extraction',cost:{S:75,T:60,I:40},yield:2.5,color:0x6b5bff},
 Cu:{name:'Copper',mine:'Copper Mine',era:1,tech:'',cost:{T:40,S:20},basicYield:1.5,yield:3,color:0xbc6535},
 Bz:{name:'Bronze',mine:'Bronze Foundry',era:2,tech:'Bronze Metallurgy',cost:{T:50,S:35},yield:2.5,color:0xae8339},
 I:{name:'Iron',mine:'Iron Mine',era:3,tech:'Deep Mining',cost:{S:70,T:50,G:45},yield:2.5,color:0x555e66},
 G:{name:'Gold',mine:'Gold Mine',era:1,tech:'',cost:{T:55,S:40},yield:3.5,color:0xfaca4c},
 Al:{name:'Aluminium',mine:'Aluminium Refinery',era:5,tech:'Bauxite Refining',cost:{S:110,I:90,G:100},yield:3,color:0xd6e1e5}
};
export const mines=Object.fromEntries(Object.entries(minerals).map(([metal,m])=>[m.mine,{name:m.mine,kind:'mine',metal,era:m.era,tech:m.tech,cost:m.cost,hp:350+80*m.era,armor:3+m.era,seconds:12,attack:0,range:0,period:1}]));
