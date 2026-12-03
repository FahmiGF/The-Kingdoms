import {shipCap} from '../data/command.ts';
import {ships,dockNames} from '../data/ships.ts';
import {ports,seaTradeOpen} from '../sim/NavalSystem.ts';
export function fleetPanel(s,building,btn){
 const list=Object.values(ships).filter(d=>!d.summoned&&dockNames[d.era-1]===building?.name);
 return [building?.name||'Shipyard','<p>Galleons · '+s.fleet.filter(u=>u.owner===s.faction&&u.name==='Galleon Ship').length+' / '+shipCap(s,ships['Galleon Ship'],s.faction)+'</p>'+list.map(d=>'<div class="row"><b>'+d.name+'</b><span>'+Object.entries(d.cost).map(([k,n])=>n+k).join(' · ')+'</span>'+btn('launch-ship','Launch',d.name,d.era>s.era||s.fleet.filter(u=>u.owner===s.faction&&u.name===d.name).length>=shipCap(s,d,s.faction))+'</div>').join('')];
}
export function maritimeTrade(s,btn){
 if(!seaTradeOpen(s))return '<p>Advance to the Classical Age and complete a Maritime Port.</p>';
 const merchants=s.fleet.filter(u=>u.owner===s.faction&&ships[u.name].cargo);
 const destinations=s.buildings.filter(b=>b.owner!==s.faction&&s.treaties[b.owner]!=='War'&&ports(s,b.owner).includes(b));
 return merchants.map(u=>'<div class="tile"><h3>'+u.name+'</h3><p>'+ships[u.name].cargo+' cargo capacity · '+(u.trade?'At sea':'Available')+'</p>'+destinations.map(b=>btn('voyage','Trade with '+b.owner,u.id+'|'+b.id,!!u.trade)).join('')+'</div>').join('')||'<p>Launch a Trading Boat at your Maritime Port to dispatch a sea route.</p>';
}
