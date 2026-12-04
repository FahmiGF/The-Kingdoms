import {epoch,regalia,readSeason,equipRegalia,seasonTransaction} from '../data/SeasonalEpochs.ts';

export function seasonPanel(){
 const state=readSeason(localStorage),current=epoch();
 return ['Seasonal Epochs','<h3>'+current.name+' · '+current.id+'</h3><p>'+state.progress+' marks earned this epoch · '+state.marks+' marks available</p>'+
  '<p>Earn one mark per five match minutes, up to six per room. Victory grants two more. Your crests carry into the next epoch.</p>'+
  Object.entries(regalia).map(([name,item])=>{
   const equipped=state.equipped===name,owned=state.owned.includes(name);
   return '<div class="row"><strong>'+item.crest+' '+name+'</strong><button data-act="regalia" data-value="'+name+'" '+(equipped||!owned&&state.marks<item.price?'disabled':'')+'>'+
    (equipped?'Equipped':owned?'Equip crest':'Unlock · '+item.price+' marks')+'</button></div>';
  }).join('')];
}
export const selectRegalia=name=>seasonTransaction(()=>equipRegalia(localStorage,name));
