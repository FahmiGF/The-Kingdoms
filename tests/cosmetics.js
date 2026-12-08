import assert from 'node:assert/strict';
import {categories,cosmetics,readCosmetics,updateCosmetics} from '../src/data/cosmetics.ts';
import {awardSeason,readSeason} from '../src/data/SeasonalEpochs.ts';
import {finishStage} from '../src/modes/campaign/stages.ts';
import {createArena,arenaTick,arenaHash} from '../src/sim/MultiplayerNetcode.ts';

const data=new Map(),store={getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)};
const baseline=createArena(401,[0,1]),dressed=createArena(401,[0,1]);
assert.equal(arenaHash(dressed),arenaHash(baseline));
assert.equal((await updateCosmetics(store,'equip','marble')).owned.length,0);
finishStage(store,1);awardSeason(store,'room',25,false);
const medals=Array.from({length:75},(_,n)=>'medal-'+n);
store.setItem('kingdoms.medals',JSON.stringify([...medals,medals[0]]));
const earned=30+25+medals.length*20;
assert.equal((await updateCosmetics(store,'collect')).crowns,earned);
assert.equal((await updateCosmetics(store,'bundle')).crowns,earned+25);
assert.equal(readSeason(store).marks,0);
assert.equal((await updateCosmetics(store,'bundle')).crowns,earned+25);
assert.equal(cosmetics.length,41);
let crowns=earned+25;
for(const item of cosmetics){
 assert.deepEqual(Object.keys(item).sort(),['colors','group','id','name','price']);
 const bought=await updateCosmetics(store,'equip',item.id);
 assert.equal(bought.equipped[item.group],item.id);
 assert.equal(bought.crowns,crowns-=item.price);
 assert.deepEqual(await updateCosmetics(store,'equip',item.id),bought);
 assert.deepEqual(readCosmetics(store),bought);
 arenaTick(dressed);arenaTick(baseline);
 assert.equal(arenaHash(dressed),arenaHash(baseline),item.id);
}
for(const group of Object.keys(categories))await updateCosmetics(store,'default',group);
assert.deepEqual(readCosmetics(store).equipped,{});
assert.equal(readCosmetics(store).owned.length,41);
// Interrupted exchanges can recover the crown credit after the marks have been spent.
awardSeason(store,'another-room',25,false);
const failing={...store,setItem:(key,value)=>{
 if(key==='kingdoms.cosmetics.1')throw Error('profile write interrupted');
 store.setItem(key,value);
}};
await assert.rejects(async()=>updateCosmetics(failing,'bundle'),/interrupted/);
const recovered=await updateCosmetics(store,'collect');
assert.equal(recovered.crowns,crowns+50);
assert.deepEqual(await updateCosmetics(store,'collect'),recovered);
assert.equal(readSeason(store,new Date('2100-01-01Z')).earnedMarks,10);
console.log('All 41 cosmetic purchases, category resets, milestone grants, mark exchanges and deterministic arena ticks passed.');
