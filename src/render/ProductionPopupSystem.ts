import {goods} from '../data/buildings.ts';
export const yieldStyle={A:['✧','#bba8ff'],RP:['🔬','#63d4eb'],culture:['♫','#ca84ee'],G:['🪙','#ecc659'],F:['🍖','#9bdb83'],T:['🪵','#dbab79'],S:['◆','#c7cdd9'],I:['⚙','#a9b6c4'],Cu:['●','#ef915f'],C:['●','#c8cbd2'],Mg:['✦','#aa96ff'],Al:['⬡','#d8e7f5'],Bz:['■','#dc9658']};
export function productionPopups(s,v,el){
 const parts=[];
 for(const b of s.buildings){
  const last=b.lastYield,age=s.time-(last?.time??-10);
  if(!last||age<0||age>=1.6)continue;
  const t=age/1.6,p=new THREE.Vector3(b.x,1.25+1.2*(1-(1-t)**2),b.z).project(v.cam);
  if(p.z< -1||p.z>1||Math.abs(p.x)>1||Math.abs(p.y)>1)continue;
  const text=Object.entries<number>(last.batch).map(([k,n])=>{const [icon,color]=yieldStyle[k];return '<b style="color:'+color+'">+'+Number(n.toFixed(1))+' '+icon+' '+(goods[k]||k)+'</b>';}).join(' ');
  if(text)parts.push('<span style="left:'+((p.x+1)*50)+'%;top:'+((1-p.y)*50)+'%;opacity:'+Math.min(1,(1-t)*3)+'">'+text+(last.sad?' <em>▼85%</em>':'')+'</span>');
 }
 const html=parts.join('');if(el.innerHTML!==html)el.innerHTML=html;
}
