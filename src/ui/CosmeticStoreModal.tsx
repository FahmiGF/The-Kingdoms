import {readSeason} from '../data/SeasonalEpochs.ts';
import {categories,cosmetics,readCosmetics,updateCosmetics,type Category} from '../data/cosmetics.ts';

let category:Category='kingdom', selection=cosmetics[0].id;
export function storePanel(){
 const wallet=readCosmetics(localStorage), items=cosmetics.filter(c=>c.group===category);
 const item=items.find(c=>c.id===selection)||items[0],owned=wallet.owned.includes(item.id),equipped=wallet.equipped[category]===item.id;
 const tabs=Object.entries(categories).map(([id,label])=>'<button data-act="store-category" data-value="'+id+'" aria-pressed="'+(id===category)+'">'+label+'</button>').join('');
 const choices=items.map(c=>'<button data-act="store-preview" data-value="'+c.id+'" aria-pressed="'+(c===item)+'"><i style="background:linear-gradient(135deg,'+c.colors.join(',')+')"></i>'+c.name+'</button>').join('');
 const cost=owned?'Equip':item.price+' Royal Crowns · Unlock & equip';
 return ['Cosmetic Store','<section class="cosmetic-store"><header><b>'+wallet.crowns+' Royal Crowns</b><small>Campaign stages earn 30 crowns, achievements earn 20, and seasonal marks earn 5.</small><button data-act="store-bundle" '+(readSeason(localStorage).marks<5?'disabled':'')+'>Exchange 5 seasonal marks for 25 crowns</button></header><nav aria-label="Cosmetic categories">'+tabs+'</nav><section class="store-layout"><div class="store-options">'+choices+'</div><article class="store-preview" style="--sample:'+item.colors[0]+';--trim:'+item.colors[1]+'"><small>Preview · '+categories[category]+'</small><h3>'+item.name+'</h3><div data-preview="'+item.id+'"></div><div class="store-swatches" aria-label="Material colors"><i></i><i></i></div><button data-act="store-equip" data-value="'+item.id+'" '+(equipped||(!owned&&wallet.crowns<item.price)?'disabled':'')+'>'+(equipped?'Equipped':cost)+'</button><button data-act="store-default" data-value="'+category+'" '+(!wallet.equipped[category]?'disabled':'')+'>Restore kingdom default</button></article></section></section>'];
}
export async function storeAction(action,value){
 if(action==='store-bundle')await updateCosmetics(localStorage,'bundle');
 if(action==='store-category'&&Object.hasOwn(categories,value)){category=value;selection=cosmetics.find(c=>c.group===category).id;}
 if(action==='store-preview'&&cosmetics.some(c=>c.group===category&&c.id===value))selection=value;
 if(action==='store-equip'||action==='store-default'){
  await updateCosmetics(localStorage,action==='store-equip'?'equip':'default',value);
  window.dispatchEvent(new Event('kingdoms-cosmetics'));
 }
}
