import {catalog,goods} from '../data/buildings.ts';
import {owned,trading} from '../sim/TradeSystem.ts';
export const categories=['All','Roads','Fortifications','Trade','Economy','Cultural & Tech','Military','Air','Faction'];
export function category(d){
 if(d.name==='Drydock & Naval Arsenal')return 'Maritime';
 if(d.name==='Radar & Early-Warning Outpost')return 'Fortifications';
 if(d.name==='Grand Customs House')return 'Trade';
 if(d.name==='Metallurgy Alloy Foundry')return 'Economy';
 if(d.kind==='airfield')return 'Air';
 if(d.naval)return 'Maritime';
 if(d.kind==='road')return 'Roads';
 if(['wall','gate','tower','trap','siege'].includes(d.kind))return 'Fortifications';
 if(['trade','market','guild'].includes(d.kind))return 'Trade';
 if(d.owner&&d.kind!=='unit')return 'Faction';
 if(d.kind==='unit')return 'Military';
 if(d.culture||['civic','shrine','wonder','sanctum'].includes(d.kind))return 'Cultural & Tech';
 return 'Economy';
}
export function capacity(s){return owned(s,'Town Hall').length*6+owned(s,'Goblin Den').length*4+owned(s,'Hut').length*3+owned(s,'Windmill & Granary').length*12+(s.tech.includes('Mechanized Logistics')?30:0);}
let sample=null;
export function resourceBar(s){
 const stock={...s.stock,RP:s.rp},rates={};
 if(sample?.s===s&&s.time>sample.time)for(const k of Object.keys(stock))rates[k]=(stock[k]-sample.stock[k])/(s.time-sample.time);
 else Object.assign(rates,sample?.s===s?sample.rates:{});
 sample={s,time:s.time,stock,rates};
 return [['F','✿'],['T','♧'],['S','◆'],['G','●'],['RP','✧']].map(([k,i])=>'<span title="'+(rates[k]||0).toFixed(2)+'/s net · roads +1/+2 speed · '+(trading(s)?'trade open':'trade locked')+'"><i>'+i+'</i> '+(goods[k]||'RP')+' <b>'+Math.floor(stock[k])+'</b></span>').join('')+'<span class="metals" tabindex="0">Metals ▾<span class="metal-tray">'+['Cu','Bz','I','Al','C','Mg'].map(k=>'<span>'+ (k==='I'?'Fe':k)+' <b>'+Math.floor(stock[k])+'</b> · '+(rates[k]||0).toFixed(1)+'/s</span>').join('')+'</span></span><span>♟ Pop <b>'+s.units.filter(u=>u.owner===s.faction).length+'/'+capacity(s)+'</b></span>';
}
// Keep the interactive tray mounted while the HUD updates live balances.
export function updateResourceBar(el,s){
 const next=document.createElement('template');next.innerHTML=resourceBar(s);
 if(!el.childElementCount){el.append(next.content);return;}
 function sync(current,fresh){
  if(current.nodeType===Node.TEXT_NODE){if(current.data!==fresh.data)current.data=fresh.data;return;}
  if(fresh.title&&current.title!==fresh.title)current.title=fresh.title;
  fresh.childNodes.forEach((child,i)=>sync(current.childNodes[i],child));
 }
 next.content.childNodes.forEach((child,i)=>sync(el.childNodes[i],child));
}
export function worldPills(s,valley,el,btn){
 const jobs=s.buildings.filter(b=>b.owner===s.faction&&(b.ready>0||b.upgradeLeft>0||b.name==='National University'&&s.projects.length||b.name==='Town Hall'&&s.projects.length));
 el.innerHTML=jobs.slice(0,16).map(b=>{const p=new THREE.Vector3(b.x,1.6,b.z).project(valley.cam);
 if(Math.abs(p.x)>.92||Math.abs(p.y)>.8)return '';
 const research=b.ready<=0&&!b.upgradeLeft,rem=research?Math.ceil(s.projects[0].remaining):Math.ceil(b.upgradeLeft||b.ready);
 const total=research?s.projects[0].cost:b.upgradeLeft?12:catalog[b.name].seconds;
 const progress=Math.max(0,Math.min(100,100*(1-rem/total)));
 return '<div class="job" data-x="'+b.x+'" data-z="'+b.z+'" style="--complete:'+progress+'%;left:'+((p.x+1)*50)+'%;top:'+((1-p.y)*50)+'%">'+b.name+' · Lv '+(b.tier||1)+' · '+(research?rem+' RP':Math.floor(rem/60)+':'+String(rem%60).padStart(2,'0'))+' '+btn('boost','⚡',b.id)+'</div>';}).join('');
}
