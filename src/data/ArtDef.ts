type ArtEntry = {atlas:string;index:number;columns:number;tint:string;sfx:string};
const root='/public/assets/icons/';
const clearPixel='data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=';
let entries:Record<string,ArtEntry>={};
export const artReady=fetch(root+'ArtDef.json').then(r=>{
 if(!r.ok)throw Error('Unable to load kingdom art registry');
 return r.json();
}).then(registry=>{entries=registry;});
export function artSound(name){return entries[name]?.sfx||'ui';}
export function artIcon(name){
 const art=entries[name];
 if(!art)return '';
 const width=art.columns;
 const x=100*(art.index%width)/(width-1);
 const y=100*Math.floor(art.index/width)/(width-1);
 return '<img alt="" src="'+clearPixel+'" style="color:'+art.tint+';background-image:url('+root+art.atlas+');background-size:'+width*100+'% '+width*100+'%;background-position:'+x+'% '+y+'%;background-repeat:no-repeat">';
}
