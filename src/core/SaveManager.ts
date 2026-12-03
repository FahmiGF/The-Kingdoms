import {decode} from '../kingdoms/saves.js';
const slots=['autosave_latest','autosave_prev_1','autosave_prev_2'];
let database;
function open(){
 return database??=new Promise((resolve,reject)=>{
  const req=indexedDB.open('Kingdoms checkpoints',1);
  req.onupgradeneeded=()=>req.result.createObjectStore('saves');
  req.onerror=()=>reject(req.error);req.onsuccess=()=>resolve(req.result);
 });
}
let pending=Promise.resolve();
export function checkpoint(s,manual=false){
 const entry={time:Date.now(),raw:JSON.stringify(s)};
 const write=async()=>{
  try{
   const db=await open();
   await new Promise((resolve,reject)=>{
    const tx=db.transaction('saves','readwrite'),store=tx.objectStore('saves');
    if(!manual)for(let i=1;i>=0;i--){const q=store.get(slots[i]);q.onsuccess=()=>{if(q.result)store.put(q.result,slots[i+1]);};}
    store.put(entry,manual?'manual':slots[0]);tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);
   });
  }catch{
   if(!manual)for(let i=1;i>=0;i--){const old=localStorage.getItem(slots[i]);if(old)localStorage.setItem(slots[i+1],old);}
   localStorage.setItem(manual?'manual':slots[0],JSON.stringify(entry));
  }
 };
 pending=pending.catch(()=>{}).then(write);return pending;
}
export async function latest(){
 await pending.catch(()=>{});let entries=[];
 try{const db=await open();entries=await new Promise((resolve,reject)=>{const q=db.transaction('saves').objectStore('saves').getAll();q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);});}catch{}
 for(const key of [...slots,'manual'])try{const e=JSON.parse(localStorage.getItem(key));if(e)entries.push(e);}catch{}
 for(const entry of entries.sort((a,b)=>b.time-a.time))try{const state=decode(entry.raw);if(!state.defeated&&state.buildings.some(b=>b.hp>0&&(state.primaryHall?b.id===state.primaryHall:b.owner===state.faction&&b.name==='Town Hall')))return {state,time:entry.time};}catch{}
 return null;
}
