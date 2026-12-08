export const regalia=Object.freeze({
 'Field Standard':{crest:'⚑',price:0},'Silver Hart':{crest:'♘',price:2},
 'Crown of Tides':{crest:'♒',price:4},'Phoenix Banner':{crest:'✦',price:6},
 'Winter Citadel':{crest:'♜',price:8}
});
const themes=['Verdant Dawn','Sunfire Crown','Harvest Moon','Frostbound Throne'];
export function epoch(date=new Date()){
 const quarter=Math.floor(date.getUTCMonth()/3);
 return {id:date.getUTCFullYear()+'-Q'+(quarter+1),name:themes[quarter]};
}
export function readSeason(storage,date=new Date()){
 const current=epoch(date);
 let saved;try{saved=JSON.parse(storage.getItem('kingdoms.seasons'));}catch{}
 const owned=Object.keys(regalia).filter(k=>regalia[k].price===0||Array.isArray(saved?.owned)&&saved.owned.includes(k));
 const same=saved?.epoch===current.id;
 return {epoch:current.id,owned,equipped:owned.includes(saved?.equipped)?saved.equipped:owned[0],
  marks:Number.isSafeInteger(saved?.marks)?Math.max(0,saved.marks):0,
  earnedMarks:Number.isSafeInteger(saved?.earnedMarks)?saved.earnedMarks:(Number.isSafeInteger(saved?.progress)?saved.progress:0),
  crownBundles:Number.isSafeInteger(saved?.crownBundles)?saved.crownBundles:0,
  progress:same&&Number.isSafeInteger(saved.progress)?saved.progress:0,
  matches:same&&saved.matches&&typeof saved.matches==='object'?saved.matches:{}};
}
// A completed five-minute watch or match victory earns cosmetic currency once per room milestone.
export function awardSeason(storage,room,minutes,won,date=new Date()){
 const state=readSeason(storage,date),last=state.matches[room]||{watches:0,won:false};
 const watches=Math.min(6,Math.floor(minutes/5));
 const earned=Math.max(0,watches-last.watches)+(won&&!last.won?2:0);
 if(!earned)return state;
 state.matches[room]={watches:Math.max(watches,last.watches),won:last.won||won};
 state.marks+=earned;state.progress+=earned;state.earnedMarks+=earned;
 storage.setItem('kingdoms.seasons',JSON.stringify(state));return state;
}
export function equipRegalia(storage,name,date=new Date()){
 const state=readSeason(storage,date),item=Object.hasOwn(regalia,name)&&regalia[name];
 if(!item)return false;
 if(!state.owned.includes(name)){
  if(state.marks<item.price)return false;
  state.marks-=item.price;state.owned.push(name);
 }
 state.equipped=name;storage.setItem('kingdoms.seasons',JSON.stringify(state));return true;
}
// Cooperating tabs serialize wallet updates while each transaction stays synchronous.
export function seasonTransaction(update){
 return globalThis.navigator?.locks?globalThis.navigator.locks.request('kingdoms-season-wallet',async()=>update()):Promise.resolve().then(update);
}
