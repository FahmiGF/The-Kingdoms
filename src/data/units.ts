export const rangedCorps = Object.fromEntries([
 ['Slinger',1,{F:20,T:10,S:5},75,1,4.3,10,6.5,1.3,['Barracks','War Hall']],
 ['Archer',2,{F:35,T:25,G:10},110,2,4,17,8.5,1.2,['Archery Range','Barracks']],
 ['Crossbowman',3,{F:45,T:30,G:25,I:10},145,5,3.5,34,9,2.1,['Archery Range','Arsenal']]
].map(([name,era,cost,hp,armor,speed,attack,range,period,trainers])=>[name,{
 name,era,cost,hp,armor,speed,attack,range,period,trainers,kind:'unit',category:'Military',seconds:0
}]));
export function rangedBonus(source,target,armor){
 if(source.name==='Slinger'&&(/Archer|Pigeon|Hawk/.test(target.name)||/Raider/.test(target.name)&&armor<5))return 1.35;
 if(source.name==='Crossbowman'&&(target.formation==='Shielded'||target.owner==='Demons'||/Shield|Knight|Iron Plated Eagle/.test(target.name)))return 1.4;
 return 1;
}
