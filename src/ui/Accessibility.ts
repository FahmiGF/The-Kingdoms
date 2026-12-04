import {factions} from '../data/factions.ts';
import {commandRows,unitCommands} from '../data/CommandCard.ts';

export const palettes=['Standard','Deuteranopia','Protanopia','Tritanopia'];
const colors={
 Deuteranopia:['#0072b2','#e69f00','#cc79a7','#f0e442','#56b4e9','#fff0bf','#d55e00','#674590','#009e73','#90c5cf'],
 Protanopia:['#3476c4','#e5be36','#ab82c9','#f6d37a','#69cff4','#e6d2f0','#9c6424','#585091','#db9e55','#478889'],
 Tritanopia:['#c33847','#3bb9a1','#fff2dd','#823d60','#60d8c5','#d79593','#74666b','#e3beac','#387b70','#ac6276']
};
let palette='Standard';
export function setPalette(value){palette=palettes.includes(value)?value:'Standard';}
export function teamColor(owner){
 const index=Object.keys(factions).indexOf(owner);
 return index<0?'#bcc4ca':colors[palette]?.[index]??factions[owner][1];
}
export const cardKeys=commandRows.flat();
const allowed='ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
let bindings=Object.fromEntries(cardKeys.map(k=>[k,k]));
export function loadBindings(storage){
 let data;try{data=JSON.parse(storage.getItem('kingdoms.keybindings'));}catch{}
 if(data&&cardKeys.every(k=>typeof data[k]==='string'&&data[k].length===1&&allowed.includes(data[k]))&&new Set(cardKeys.map(k=>data[k])).size===cardKeys.length)
  bindings=Object.fromEntries(cardKeys.map(k=>[k,data[k]]));
}
export const keyLabel=slot=>bindings[slot]||slot;
export const keySlot=physical=>cardKeys.find(k=>bindings[k]===physical.toUpperCase());
export function remap(storage,slot,key){
 if(!cardKeys.includes(slot)||key.length!==1||!allowed.includes(key))return;
 const other=keySlot(key);if(other)bindings[other]=bindings[slot];
 bindings[slot]=key;storage.setItem('kingdoms.keybindings',JSON.stringify(bindings));
}
export function keySettings(){
 return '<fieldset><legend>Command card shortcuts</legend>'+cardKeys.map(k=>'<label>'+unitCommands[k]+' <select data-bind="'+k+'">'+Array.from(allowed,c=>'<option'+(bindings[k]===c?' selected':'')+'>'+c+'</option>').join('')+'</select></label>').join('')+'</fieldset>';
}
