import palette from './cosmetics/ArtDef.json' with {type:'json'};
import {completedStages} from '../modes/campaign/stages.ts';
import {readSeason,seasonTransaction} from './SeasonalEpochs.ts';

export type Category = 'kingdom'|'jersey'|'sky'|'trees'|'ore'|'spell'|'cursor'|'hud'|'frame'|'music';
export const categories:Record<Category,string>={
 kingdom:'Architecture',jersey:'Unit colors',sky:'Strategic sky',trees:'Trees',ore:'Ore',
 spell:'Spell effects',cursor:'Cursor',hud:'HUD',frame:'Portrait frame',music:'Music'
};
type Cosmetic={id:string;group:Category;name:string;colors:string[];price:number};
const catalog:Cosmetic[]=[];
function add(group:Category, price:number, rows:string[][]){
 for(const [id,name] of rows)catalog.push({id,group,name,colors:palette[id],price});
}
add('kingdom',60,[
 ['marble','Imperial Gold & Marble Keep'],['obsidian','Obsidian Shadow Fortress'],
 ['sakura','Sakura & Jade Citadel'],['nordic','Nordic Frosthold'],['palace','Desert Sultanate Palace']]);
add('jersey',30,[
 ['crimson','Royal Crimson & Gold'],['cobalt','Cobalt & Silver'],
 ['sylvan','Emerald Sylvan'],['void','Void Black & Neon Cyan'],
 ['ivory','Ivory & Rose Gold'],['jade','Imperial Jade & Bronze'],['copper','Molten Copper & Ash']]);
add('sky',45,[
 ['chart','Antique Nautical Parchment Chart'],['astral','Celestial Starfield & Astral Nebula'],
 ['olympus','Golden Cloud Sea'],['eclipse','Crimson Eclipse & Ash Sky'],['aurora','Aurora Borealis Horizon']]);
add('trees',25,[
 ['maple','Autumn Crimson Maple'],['blossom','Sakura Pink Blossoms'],['pines','Frost-Tipped Pines'],
 ['grove','Enchanted Emerald Glow'],['savanna','Golden Savanna Oaks']]);
add('ore',25,[
 ['crystal','Royal Crystal Gold'],['prismatic','Prismatic Neon Magnetite'],['ember','Volcanic Ember Coal'],
 ['rose','Burnished Rose-Copper'],['platinum','Platinum-Sheen Aluminium'],['mythril','Mythril-Tint Iron']]);
add('spell',25,[['bluefire','Blue-Flame Meteor'],['arc','Golden-Arc Thunderstorm'],['petal','Sakura-Petal Whirlwind']]);
add('cursor',15,[['brass','Ornate Brass Gauntlet'],['runic','Runic Gold Marquee'],['reticle','Cyan Sci-Fi Reticle']]);
add('hud',30,[['scroll','Parchment Scroll HUD'],['neon','Obsidian Neon HUD'],['joseon','Joseon Lacquer HUD']]);
add('frame',20,[['dragon','Dragon-Carved Gold Frame'],['stellar','Astral Crystal Frame']]);
add('music',40,[['lute','Acoustic Tavern Lute Pack'],['synth','Epic Orchestral Synth Pack']]);
export const cosmetics:readonly Cosmetic[]=catalog;
const key='kingdoms.cosmetics.1';
function profile(storage){
 let saved;
 try{saved=JSON.parse(storage.getItem(key)||'null');}catch{}
 const owned=catalog.filter(c=>Array.isArray(saved?.owned)&&saved.owned.includes(c.id)).map(c=>c.id);
 const equipped:Partial<Record<Category,string>>={};
 for(const c of catalog)if(owned.includes(c.id)&&saved?.equipped?.[c.group]===c.id)equipped[c.group]=c.id;
 return {owned,equipped,claimed:{...(saved?.claimed||{})},crowns:Number.isSafeInteger(saved?.crowns)?Math.max(0,saved.crowns):0};
}
export function readCosmetics(storage){return profile(storage);}
export function updateCosmetics(storage, action:'collect'|'equip'|'default'|'bundle', id=''){
 return seasonTransaction(()=>{
  const p=profile(storage),season=readSeason(storage);
  const stages=completedStages(storage);
  let medals=[];try{const list=JSON.parse(storage.getItem('kingdoms.medals')||'[]');if(Array.isArray(list))medals=list;}catch{}
  const award=(source:string,count:number,rate:number)=>{
   const old=Number(p.claimed[source])||0;
   if(count>old){p.crowns+=(count-old)*rate;p.claimed[source]=count;}
  };
  award('stages',stages,30);
  award('achievements',new Set(medals).size,20);
  if(p.claimed.season===undefined)p.claimed.season=Number(p.claimed['season-'+season.epoch])||0;
  award('season',season.earnedMarks,5);
  if(action==='bundle'&&season.marks>=5){
   season.marks-=5;season.crownBundles++;
   storage.setItem('kingdoms.seasons',JSON.stringify(season));
  }
  award('bundles',season.crownBundles,25);
  if(action==='default'&&Object.hasOwn(categories,id))delete p.equipped[id];
  if(action==='equip'){
   const item=catalog.find(c=>c.id===id);
   if(item && (p.owned.includes(id)||p.crowns>=item.price)){
    if(!p.owned.includes(id)){p.crowns-=item.price;p.owned.push(id);}
    p.equipped[item.group]=id;
   }
  }
  storage.setItem(key,JSON.stringify(p));return p;
 });
}
