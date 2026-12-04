import {citadelAges,citadelTier} from '../data/Citadel.ts';
import {iconUrl} from '../data/ArtDef.ts';
import {goods} from '../data/buildings.ts';
import {mood} from '../sim/HappinessSystem.ts';
import {yieldStyle} from '../render/ProductionPopupSystem.ts';

import {yieldRates} from './YieldRates.ts';
const format=n=>Math.floor(n).toLocaleString('en-US');
const signed=n=>(n>=0?'+':'')+n.toFixed(1);
export function ribbon(s,popCap){
 const stock={A:0,...s.stock,RP:s.rp,culture:s.culture},rates=yieldRates(s,stock);
 const badge=name=>{
  const url=iconUrl('Yield '+name);
  return url?'<img alt="" src="'+url+'">':'';
 };
 const pill=(k,label)=>'<span class="yield-pill" aria-label="'+label+'" title="'+label+' · '+signed(rates[k])+'/s net" style="--yield:'+yieldStyle[k][1]+'"><i>'+(k==='A'?yieldStyle.A[0]:badge(label))+'</i><b>'+format(stock[k])+'</b><sup>'+signed(rates[k])+'</sup></span>';
 const state=mood(s.happiness);
 const happiness='<span class="yield-pill" style="--yield:'+state.color+'" title="Happiness · '+Math.round(state.output*100)+'% production"><i>'+badge(state.output===1?'Neutral':state.output>1?'Happy':'Sad')+state.face+'</i><b>'+Math.round(s.happiness)+'%</b></span>';
 const trade=s.caravans.filter(v=>v.cargo).length+(s.fleet||[]).filter(v=>v.trade&&v.owner===s.faction).length;
 const ships=(s.fleet||[]).filter(v=>v.owner===s.faction&&v.name==='Trading Boat').length;
 const slots=1+2*s.buildings.filter(b=>b.owner===s.faction&&!b.ready&&b.name==='Grand Bazaar').length+ships;
 return pill('RP','Research')+pill('culture','Culture')+happiness+pill('G','Gold')+pill('F','Food')+pill('T','Timber')+pill('S','Stone')+pill('A','Mana (Aether)')+
 '<span class="yield-counter" title="Citadel tier">Citadel '+citadelAges[citadelTier(s.era)-1]+'</span>'+
 '<span class="yield-pill metals" tabindex="0" aria-label="Metals"><i>'+badge('Metals')+'</i><b>Metals</b><span class="metal-tray">'+['Cu','Bz','I','C','Mg','Al'].map(k=>'<span>'+goods[k]+' <b>'+format(stock[k])+'</b> <sup>'+signed(rates[k])+'</sup></span>').join('')+'</span></span>'+
 '<span class="yield-counter" title="Active trade routes">'+badge('Trade')+' '+trade+'/'+slots+'</span><span class="yield-counter" title="Population">'+badge('Population')+' '+s.units.filter(u=>u.owner===s.faction).length+'/'+popCap+'</span>';
}
