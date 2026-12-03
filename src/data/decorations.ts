const ornaments=[
 ['Flower Bed & Hedge',1,{T:10,G:5},1,1,2],
 ['Lantern Post / Brazier',1,{T:12,S:5,G:5},1,1,2],
 ['Royal Faction Banner',1,{T:15,G:10},1,1,3],
 ['Cherry Blossom / Sacred Tree',2,{T:15,G:20},1,1,4],
 ['Stone Courtyard Fountain',2,{S:35,G:25},2,2,6],
 ['Bronze General Statue',2,{S:25,Bz:20,G:30},2,2,7],
 ['Triumphal Arch / Pagoda Gate',3,{S:55,T:30,G:50},2,1,9],
 ['Grand Festival Pavilion',3,{T:45,S:35,G:60},2,2,10]
];
export const decorations=Object.fromEntries(ornaments.map(([name,era,cost,w,h,mood])=>[name,{name,era,cost,footprint:[w,h],mood,kind:'decoration',hp:180,armor:1,attack:0,seconds:5}]));
