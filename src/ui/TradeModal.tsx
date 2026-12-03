import {maritimeTrade} from './Maritime.ts';
import {roadAt} from '../sim/RoadSystem.ts';
import {goods} from '../data/buildings.ts';
import {prices,quote,partners,profile,broker,cycle,fee,trading} from '../sim/TradeSystem.ts';
export function tradeModal(s,tab,btn,esc){
 const tabs=['Spot Exchange','Faction Routes','Escort Ledger','Relic Broker'];
 if(s.seaMap)tabs.push('Maritime Port Trade');
 const bar='<nav class="trade-tabs">'+tabs.map((t,i)=>btn('trade-tab',t,i,false,tab===i?'on':'')).join('')+'</nav>';
 if(s.seaMap&&tab===4)return ['Maritime Port Trade',bar+'<section id="trade-page">'+maritimeTrade(s,btn)+'</section>'];
 if(!trading(s))return ['Trade',bar+'<section id="trade-page"><p>Trading paused. Rebuild a Trading Outpost to resume.</p></section>'];
 let html='';
 if(tab===0){
  const n=s.tradeQuantity||10;
  html='<p>Exchange fee '+Math.round(fee(s)*100)+'%</p><label>Quantity <input id="quantity" type="range" min="1" max="100" value="'+n+'"></label>'+[10,50,100].map(v=>btn('quantity','×'+v,v)).join(' ')+Object.keys(prices).map(k=>'<div class="row"><b>'+goods[k]+' · '+Math.floor(s.stock[k])+'</b>'+btn('exchange','Buy '+n+' · '+quote(s,k,n,true)+' G',k+'|buy')+btn('exchange','Sell '+n+' · '+quote(s,k,n,false)+' G',k+'|sell')+'</div>').join('');
 }else if(tab===1){
  html=partners(s).map(f=>{const p=profile(f);return '<div class="row"><b>'+esc(f)+'</b>Demand · '+goods[p.demand]+' +30%　Surplus · '+goods[p.surplus]+btn('route','Dispatch 10 '+goods[p.demand],f)+'</div>';}).join('')||'<p>Discover a non-hostile faction to open a route.</p>';
 }else if(tab===2){
  html=s.caravans.filter(c=>c.cargo).map(c=>'<div class="tile"><h3>'+esc(c.owner)+'</h3><progress max="1" value="'+c.progress+'"></progress><p>'+(c.outbound?'Outbound':'Returning')+' · 10 '+goods[c.cargo]+' ('+Math.round(prices[c.cargo]*10)+' G cargo)'+' · '+(1+roadAt(s,c.x,c.z)/.92).toFixed(2)+'× road speed · '+c.escorts.length+'/4 escorts · '+(c.loss?'Under attack':'Clear')+'</p>'+btn('hire','Hire Nomad escort · 15 Gold',c.id,c.escorts.length>=4)+s.units.filter(u=>u.owner===s.faction&&!u.escort&&!u.young&&!u.garrison&&!u.site&&!u.scholar).map(u=>btn('escort','Attach '+u.name,c.id+'|'+u.id,c.escorts.length>=4)).join(' ')+'</div>').join('')||'<p>No active caravans.</p>';
 }else html=Object.entries(broker).map(([n,g])=>'<div class="row"><b>'+n+'</b>'+btn('broker',s.broker?.[n]===cycle(s)?'Sold out':g+' Gold',n,s.broker?.[n]===cycle(s))+'</div>').join('');
 return ['Trading Outpost',bar+'<section id="trade-page">'+html+'</section>'];
}
