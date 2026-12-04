const rows: [string,number,string,Record<string,number>,number,number,string][] = [
 ['Hunting Camp',1,'Foraging',{T:30},3,3.4,'Deer'],
 ['Sheep Farm',1,'Pastoralism',{T:35,F:15},2,3,'Sheep'],
 ['Pig Farm',2,'Animal Husbandry',{T:45,S:20,F:15},2,4.2,'Pig'],
 ['Cow Farm',2,'Animal Husbandry',{T:60,S:30,F:25},3,5.8,'Cow'],
 ['Orchard & Bakery',3,'Crop Rotation',{T:60,S:45,G:25},2,5,'']
];
export const foodBuildings=Object.fromEntries(rows.map(([name,era,tech,cost,slots,foodRate,animal])=>[name,{
 name,era,tech,cost,slots,foodRate,animal,kind:'husbandry',hp:220+80*era,armor:3,seconds:12,attack:0,footprint:name==='Pig Farm'?[2,2]:[1,1]
}]));
export const basicWorker={name:'Basic Worker',era:1,trainers:['Town Hall'],cost:{F:30},seconds:12,hp:85,armor:1,speed:3.7,attack:5,period:1.5,range:1.2,kind:'unit',category:'Economy'};
