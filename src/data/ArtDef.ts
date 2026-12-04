import {installBadges} from '../ui/HudBadges.ts';
type ArtEntry = {atlas:string;index:number;columns:number;tint:string;sfx:string};
const root='/public/assets/icons/';
const clearPixel='data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=';
let entries:Record<string,ArtEntry>={};
let badges:Record<string,string>={};
const badgeLoad=installBadges(root).then(result=>{badges=result;});
export const artReady=Promise.all([badgeLoad,fetch(root+'ArtDef.json').then(r=>{
 if(!r.ok)throw Error('Unable to load kingdom art registry');
 return r.json();
}).then(registry=>{entries=registry;})]);
export function artSound(name){return entries[name]?.sfx||'ui';}
const aliases={'Yield Research':'ICON_RES_RP','Yield Food':'ICON_RES_FOOD','Yield Timber':'ICON_RES_WOOD','Yield Stone':'ICON_RES_STONE','Yield Culture':'ICON_RES_CULTURE','Yield Gold':'ICON_RES_GOLD','Yield Happy':'ICON_MOOD_HAPPY','Yield Neutral':'ICON_MOOD_NEUTRAL','Yield Sad':'ICON_MOOD_SAD','Yield Population':'ICON_HUD_POP','Yield Trade':'ICON_HUD_TRADE_CAP',
 Move:'CMD_MOVE',Stop:'CMD_STOP',Hold:'CMD_HOLD','Attack Nearby':'CMD_ATTACK',Patrol:'CMD_PATROL',Gather:'CMD_GATHER',Build:'CMD_BUILD',Cancel:'CMD_CANCEL',Wedge:'FORM_WEDGE',Loose:'FORM_LOOSE',Shielded:'FORM_SHIELD',Column:'FORM_COLUMN',Phalanx:'FORM_PHALANX',Square:'FORM_PHALANX'};
export function artIcon(name){
 const id=aliases[name]||name;
 if(badges[id])return '<img alt="" src="'+root+badges[id]+'">';
 const art=entries[name];
 if(!art)return '';
 const width=art.columns;
 const x=100*(art.index%width)/(width-1);
 const y=100*Math.floor(art.index/width)/(width-1);
 return '<img alt="" src="'+clearPixel+'" style="color:'+art.tint+';background-image:url('+root+art.atlas+');background-size:'+width*100+'% '+width*100+'%;background-position:'+x+'% '+y+'%;background-repeat:no-repeat">';
}
