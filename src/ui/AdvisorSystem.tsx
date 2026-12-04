const lessons=[
 ['foundations','Aurelius','Lay a Wooden Road between your Town Hall and a gate.','Wooden Road','Roads'],
 ['trade','Aurelius','Build a Trading Outpost, then open Trade to dispatch a caravan.','Trading Outpost','Trade'],
 ['scholars','Aurelius','Place a Library beside a cultural building for extra research. Spend hero points in Heroes.','Library','Cultural & Tech'],
 ['ore','Aurelius','Build a Copper Mine on a reddish ore outcrop. Hover over Metals to check its output.','Copper Mine','Economy'],
 ['roost','Vane','Research Avian Taming, build a Tribal Roost, then select it to launch your first scout.','Tribal Roost','Air'],
 ['support','Vane','Sappers repair defenses, medics protect troops from fire, and standard bearers strengthen formations. Train them at completed facilities.','Hall of Generals','Cultural & Tech'],
 ['diplomat','Aurelius','An Embassy improves trade terms. A Customs House adds income to each agreement. Explore to meet a rival first.','Diplomatic Embassy','Cultural & Tech'],
 ['sea','Kira','Build a Tribal Landing on the coastal shelf. In the Classical Age a Maritime Port can launch merchants. Each faction may field three Galleons.','Tribal Landing','Maritime'],
 ['tactics','Vane','Use Wedge to charge, Loose to disperse and Shielded to brace. Destroyers reveal submerged enemies.','','Armies']
];
const smart=[
 ['air','Vane','Enemy aircraft are overhead. Archers can engage them. Flak and SAM towers cover a wider area.','Anti-Air Flak Tower','Air'],
 ['points','Aurelius','Your hero has three unspent attribute points.','','Heroes'],
 ['archers','Vane','Enemy archers are gathering. Brace your frontline in Shielded formation.','','Armies'],
 ['sonar','Kira','A submarine contact lies near port. Deploy a Destroyer for sonar coverage.','Modern Naval Base','Maritime']
];
export function advisorTip(s,p,record,current=null){
 if(!p.advisor||p.advisorMode==='Disabled'||s.time<(s.nextTip||0))return null;
 const active=smart.filter(([id])=>id==='air'?s.air?.some(u=>s.treaties[u.owner]==='War'):id==='points'?s.units.some(u=>u.owner===s.faction&&u.hero?.points>=3):id==='archers'?s.units.filter(u=>s.treaties[u.owner]==='War'&&/Archer/.test(u.name)).length>=3:s.fleet?.some(u=>u.submerged&&u.owner!==s.faction&&[...s.buildings,...s.fleet].some(a=>a.owner===s.faction&&['Destroyer','Modern Naval Base','Radar Watchpost'].includes(a.name)&&Math.hypot(a.x-u.x,a.z-u.z)<=14)));
 if(p.advisorMode==='Full Tutorial'&&(s.mode==='Campaign'||s.seaMap)){
  const built=name=>s.buildings.some(b=>b.name===name&&b.owner===s.faction&&!b.ready);
  const done={support:s.era<2||built('Hall of Generals'),diplomat:s.era<4||built('Diplomatic Embassy'),ore:built('Copper Mine'),roost:s.air?.some(u=>u.owner===s.faction),foundations:built('Wooden Wall')&&built('Wooden Gate')&&Object.values<{tier:number}>(s.roads||{}).some(r=>r.tier),
   trade:built('Trading Outpost')&&s.caravans.some(c=>c.cargo),scholars:built('Library')&&s.units.some(u=>u.hero&&Object.values<number>(u.hero.allocated).some(n=>n>0)),
   sea:!s.seaMap||built('Maritime Port')&&s.fleet.some(u=>u.owner===s.faction&&u.name==='Trading Boat'),tactics:s.squads.some(q=>q.formation==='Shielded')};
  active.push(...lessons.filter(t=>!done[t[0]]));
 }
 if(current&&active.includes(current)&&!s.dismissedTips?.includes(current[0]))return current;
 if(s.time<(s.tipShownAt??-Infinity)+90)return null;
 return active.find(t=>!record.includes(t[0])&&!s.dismissedTips?.includes(t[0]));
}
export function advisorCard(t){
 if(!t)return '';
 const title={Aurelius:'Grand Chancellor Aurelius',Kira:'Admiral Kira',Vane:'Commander Vane'}[t[1]];
 const portrait=t[1].toLowerCase();
 return '<details open><summary><img src="/public/assets/portraits/'+portrait+'.png" alt="">'+title+'</summary><p>'+t[2]+'</p><button data-act="tip-show">Show me →</button> <button data-act="tip-dismiss">Dismiss</button><label><input id="tip-never" type="checkbox"> Don’t show this tip again</label></details>';
}
