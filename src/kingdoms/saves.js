import {seedFood} from '../sim/EconomySystem.ts';
import {spells} from '../sim/SpellSystem.ts';
import {gearItem} from '../data/equipment.ts';
import {ownsGear} from '../sim/EquipmentSystem.ts';
import {neutralOwner} from '../data/frontier.ts';
import {leaders} from '../data/heroes.ts';
import {shipCap} from '../data/command.ts';
import {airUnits} from '../data/airUnits.ts';
import {minerals} from '../data/resources.ts';
import {generateVeins} from '../sim/MapGenerator.ts';
import {ships} from '../data/ships.ts';
import {AETHELGARD_BASIN,basinSize,seaMaps} from '../sim/SeaNavGrid.ts';
import {stages} from '../modes/campaign/stages.ts';
import {bosses} from '../data/bosses.ts';
import {crownActs,crownEndings} from '../data/aethelgard.ts';
import {weatherModes} from '../sim/WeatherSystem.ts';
import {CUSTOM_SEA,readScenario,scenarioModes} from '../modes/Scenario.ts';
import {stories} from '../sim/RandomEventSystem.ts';
import {skillTrees} from './heroes.js';
import {formations} from './formations.js';
import {attributes} from './champions.js';
import {previousNames} from './curriculum.js';
import {catalog,factions,goods,techs} from './catalog.js';
import {refreshGrid,cells,key} from './navigation.js';
const prefix='the-kingdoms.v4.';
export const readSlot=id=>localStorage.getItem(prefix+id);
export function decode(raw){
 const fail=()=>{throw Error('Invalid or incompatible Kingdoms save');};
 if(typeof raw!=='string'||raw.length>5e6)fail();
 const s=JSON.parse(raw),finite=Number.isFinite;
 if(!s||!['kingdoms.4','kingdoms.5','kingdoms.7','kingdoms.8','kingdoms.9','kingdoms.10','kingdoms.12'].includes(s.format)||!Object.hasOwn(factions,s.faction)||!['Campaign',...scenarioModes].includes(s.mode)||!Number.isInteger(s.size)||s.size<18||s.size>(s.mode==='Endless'||s.seaMap?180:s.scenario?120:64)||!Number.isInteger(s.era)||s.era<1||s.era>5)fail();
 if(s.scenario){
  s.scenario=readScenario(s.scenario);
  if(!scenarioModes.includes(s.mode)||s.scenario.size!==s.size||!Number.isInteger(s.scenarioCursor)||s.scenarioCursor<0||s.scenarioCursor>s.scenario.triggers.length)fail();
  if(s.startOptions)s.startOptions.scenario=s.scenario;
 }
 for(const k of ['buildings','units','trips','travelers','tech','seen','terrain','history','relics','caravans'])if(!Array.isArray(s[k])||s[k].length>(k==='terrain'?s.size**2:5000))fail();
 // v0.4 used display names as technology IDs. Preserve completed research and existing Libraries.
 const legacy = s.format === 'kingdoms.4';
 const old=!['kingdoms.9','kingdoms.10','kingdoms.12'].includes(s.format);
 if(old){s.stock={Cu:0,Bz:0,Al:0,...s.stock};s.air=[];s.airShots=[];s.fireZones=[];}
 if(!['kingdoms.10','kingdoms.12'].includes(s.format))s.contacts=s.seen.filter(f=>f!==s.faction&&Object.hasOwn(factions,f));
 s.format='kingdoms.12';s.stock.C??=0;s.stock.Mg??=0;
 for(const k of ['air','airShots','fireZones'])if(!Array.isArray(s[k])||s[k].length>5000)fail();
 s.tech = [...new Set(s.tech.map(n=>previousNames.get(n) || n))];
 if(legacy && s.buildings.some(b=>b?.name==='Library' && b.owner===s.faction) && !s.tech.includes('Writing & Scribing')) s.tech.push('Writing & Scribing');
 s.fallenHeroes ??= [];
 if(!Array.isArray(s.fallenHeroes)||s.fallenHeroes.length>3||s.fallenHeroes.some(r=>!r?.unit?.hero||!finite(r.remaining)||r.remaining<0||r.unit.owner!==s.faction))fail();
 s.heroQuests ??= [];
 if(!Array.isArray(s.heroQuests)||s.heroQuests.length>3||s.heroQuests.some(q=>!q?.unit?.hero||!finite(q.end)||q.unit.owner!==s.faction))fail();
 if(s.seaMap){
  const expectedSize=s.seaMap===AETHELGARD_BASIN&&s.saga?basinSize:s.seaMap===CUSTOM_SEA&&s.scenario?s.scenario.size:Object.hasOwn(seaMaps,s.seaMap)?seaMaps[s.seaMap].size:0;
  if(s.size!==expectedSize||typeof s.seaGrid!=='string'||s.seaGrid.length!==s.size**2||/[^lsdr]/.test(s.seaGrid))fail();
 }
 if(s.weather!=null&&(!weatherModes.includes(s.weather.mode)||!Number.isInteger(s.weather.seed)||s.weather.seed<0||s.weather.seed>0xffffffff))fail();
 if(s.story&&(!Object.hasOwn(stories,s.story.id)||!finite(s.story.x)||!finite(s.story.z)))fail();
 s.fleet??=[];
 if(!Array.isArray(s.fleet)||s.fleet.length>5000||s.fleet.length&&!s.seaMap)fail();
 if(s.agreementTime&&Object.entries(s.agreementTime).some(([f,n])=>!Object.hasOwn(factions,f)||!finite(n)||n<0||n>=60))fail();
 if(s.lead&&!leaders.some(h=>h.name===s.lead))fail();
 for(const key of ['contacts','participants'])if(s[key]!=null&&(!Array.isArray(s[key])||s[key].some(f=>!Object.hasOwn(factions,f))))fail();
 const holds=[];
 for(const u of s.fleet){
  const d=ships[u?.name];if(!d||!Array.isArray(u.passengers)||u.passengers.length>(d.berths||0))fail();holds.push(...u.passengers);if(u.captain){if(u.captain.name!=='Escort Merchant Captain'||u.captain.owner!==u.owner)fail();holds.push(u.captain);}
 }
 const bomberCounts=new Map();
 for(const u of s.air){
  if(!Object.hasOwn(airUnits,u?.name)||!Array.isArray(u.passengers)||u.passengers.length>(u.name==='Helicopter'?8:0)||!Object.hasOwn(factions,u.owner)||![u.heading,u.bank,u.y,u.cool].every(finite)||u.y<4.5||u.y>8.5)fail();
  if(u.name==='Stealth Bomber'){const n=(bomberCounts.get(u.owner)||0)+1;if(n>3)fail();bomberCounts.set(u.owner,n);}
  holds.push(...u.passengers);if(u.captain){if(u.captain.name!=='Escort Merchant Captain'||u.captain.owner!==u.owner)fail();holds.push(u.captain);}
 }
 if(s.gearRewards!=null&&(!Array.isArray(s.gearRewards)||s.gearRewards.length!==5||s.gearRewards.some(n=>!Number.isSafeInteger(n)||n<0)))fail();
 if(s.armory!=null){
  if(typeof s.armory!=='object'||Array.isArray(s.armory))fail();
  for(const [name,masks] of Object.entries(s.armory))if(!gearItem(name,0,0)||!Array.isArray(masks)||masks.length!==4||masks.some(mask=>!Number.isInteger(mask)||mask<1||mask>31||!(mask&1)))fail();
 }
 const units=[...holds,...s.units,...s.fallenHeroes.map(r=>r.unit),...s.heroQuests.map(q=>q.unit)];
 s.projects ??= []; s.culture ??= 0; s.translations ??= [];
 if(!finite(s.culture)||s.culture<0||!Array.isArray(s.projects)||s.projects.length>2||!Array.isArray(s.translations)||s.translations.some(n=>!s.relics.includes(n)))fail();
 const pending=new Set(s.tech);
 for(const p of s.projects){if(!p||!techs.some(t=>t.name===p.name)||pending.has(p.name)||!finite(p.cost)||!finite(p.remaining)||p.cost<p.remaining||p.remaining<=0)fail();pending.add(p.name);}
 for(const b of s.buildings)if(b?.exhibits && (b.name!=='Grand Opera & Museum'||!Array.isArray(b.exhibits)||b.exhibits.length>4||b.exhibits.some(n=>!s.relics.includes(n))))fail();
 for(const k of ['next','navVersion','time','rp','score','seed','ageLeft','happiness','pressure'])if(!finite(s[k])||s[k]<0)fail();
 if(s.terrain.length!==s.size**2||s.terrain.some(t=>!['forest','iron','stone','water','grass','hill','cliff'].includes(t))||Object.keys(goods).some(k=>!finite(s.stock?.[k])||s.stock[k]<0))fail();
 if(!s.policies||!s.treaties||!s.relations||!['None','Low','Normal','Heavy'].includes(s.tax)||!['Half','Normal','Double'].includes(s.rations)||!['Golden','Dark','Normal'].includes(s.age))fail();
 for(const f of ['Dwarves','Undead Legion','Steppe Nomads','Draconic Order']){s.relations[f]??=0;s.treaties[f]??='Neutral';}
 for(const f of Object.keys(factions))if(!finite(s.relations[f])||!['War','Neutral','Trade','Alliance','Defensive Alliance','Pact'].includes(s.treaties[f]))fail();
 const ids=new Set(),occupied=new Set(),point=p=>p&&finite(p.x)&&finite(p.z)&&p.x>=0&&p.z>=0&&p.x<s.size&&p.z<s.size;
 if(s.air.some(u=>!point(u)||!point(u.station)||u.goal&&!point(u.goal)))fail();
 for(const p of s.airShots)if(!point(p)||!Object.hasOwn(factions,p.owner)||!Object.hasOwn(catalog,p.name)||![p.tx,p.tz,p.ty,p.y,p.radius,p.power,p.start,p.end].every(finite)||p.end<=p.start)fail();
 for(const v of s.fireZones)if(!point(v)||!Object.hasOwn(factions,v.owner)||![v.start,v.end].every(finite)||v.end<=v.start)fail();
 s.roads??={};s.roadVersion??=0;
 if(!s.roads||Array.isArray(s.roads)||typeof s.roads!=='object'||Object.keys(s.roads).length>s.size*s.size||!Number.isInteger(s.roadVersion)||s.roadVersion<0)fail();
 for(const [key,r] of Object.entries(s.roads)){
  const [x,z]=key.split(',').map(Number);if(key!==x+','+z||!Number.isInteger(x)||!Number.isInteger(z)||!point({x,z})||!r||![0,1,2].includes(r.tier)||r.pending!=null&&(![1,2].includes(r.pending)||!finite(r.end)))fail();
 }
 if(s.market&&Object.entries(s.market).some(([k,v])=>!['F','T','S','I','A'].includes(k)||!finite(v)||v<-.65))fail();
 if(s.tradeQuantity!=null&&(!Number.isInteger(s.tradeQuantity)||s.tradeQuantity<1||s.tradeQuantity>100))fail();
 if(s.shots&&(!Array.isArray(s.shots)||s.shots.some(p=>!point(p)||!point({x:p.tx,z:p.tz})||!Object.hasOwn(catalog,p.kind)||!Object.hasOwn(factions,p.owner)||![p.damage,p.height,p.start,p.end].every(finite)||p.end<=p.start)))fail();
 if(s.mode==='Wave Defense'&&(!s.wave||!['Prep','Combat','Boon',...(s.scenario?['Complete']:[])].includes(s.wave.phase)||![s.wave.number,s.wave.until,s.wave.kills,s.wave.mitigated].every(n=>finite(n)&&n>=0)||!s.boons||Object.values(s.boons).some(n=>!Number.isInteger(n)||n<0)))fail();
 if(s.mode==='Endless'&&(!finite(s.nextCrisis)||!Number.isInteger(s.crisisCount)||!s.future||Object.values(s.future).some(n=>!Number.isInteger(n)||n<0)||!Array.isArray(s.landmarks)||s.landmarks.some(p=>!point(p)||!['Ancient ruins','Eastern trade gate'].includes(p.name))))fail();
 for(const c of s.caravans)if(c.cargo&&(!['F','T','S','I','A'].includes(c.cargo)||!point(c.home)||!point(c.to)||!Array.isArray(c.escorts)||c.escorts.length>4||!finite(c.length)))fail();
 s.squads ??= [];
 if(!Array.isArray(s.squads)||s.squads.length>5000)fail();
 const assigned=new Set();
 for(const q of s.squads){
  if(q?.trail&&(!Array.isArray(q.trail)||q.trail.length>160||!q.trail.every(point)))fail();
  if(!point(q)||q.owner!==s.faction||!Object.hasOwn(formations,q.formation)||!Array.isArray(q.members)||q.members.length>5000||!Array.isArray(q.route)||!q.route.every(point)||(q.goal&&!point(q.goal))||![q.dx,q.dz].every(finite))fail();
  for(const id of q.members){if(assigned.has(id))fail();assigned.add(id);}
 }
 const counts=new Map();
 for(const u of s.fleet){
  if(!point(u)||!Object.hasOwn(factions,u.owner)||!finite(u.cool)||!Array.isArray(u.route)||u.route.length>s.size**2||!u.route.every(point))fail();
  const k=u.owner+u.name;counts.set(k,1+(counts.get(k)||0));if(counts.get(k)>shipCap(s,ships[u.name],u.owner))fail();
  if(u.trade&&(!ships[u.name].cargo||!finite(u.trade.amount)||u.trade.amount<0||u.trade.amount>ships[u.name].cargo))fail();
 }
 if(s.seaShots&&(!Array.isArray(s.seaShots)||s.seaShots.some(p=>!point(p)||!point({x:p.tx,z:p.tz})||!Object.hasOwn(catalog,p.name)||!finite(p.damage)||!finite(p.end)||!finite(p.start))))fail();
 for(const o of [...s.air,...s.fleet,...s.buildings,...units,...s.travelers]){if(!o||!Number.isInteger(o.id)||o.id<1||o.id>=s.next||ids.has(o.id)||!finite(o.hp))fail();ids.add(o.id);}
 for(const o of [...units,...s.buildings])if(!Object.hasOwn(catalog,o.name)||(!Object.hasOwn(factions,o.owner)&&!neutralOwner(o.owner))||!point(o)||!finite(o.cool))fail();
 for(const b of s.buildings){if(['unit','air','ship'].includes(catalog[b.name].kind)||!Number.isInteger(b.x)||!Number.isInteger(b.z)||![b.ready,b.scholars,b.growth].every(finite))fail();for(const [x,z] of cells(b)){const k=key(x,z);if(occupied.has(k)||x>=s.size||z>=s.size)fail();occupied.add(k);}}
 for(const u of units)if(catalog[u.name].kind!=='unit'||!Array.isArray(u.route)||u.route.length>s.size**2||!u.route.every(point)||(u.goal&&!point(u.goal))||!finite(u.slow))fail();
 for(const u of units){
  if(!u.waveUnit&&!!u.hero!==!!catalog[u.name].hero)fail();
  if(!u.hero)continue;
  const h=u.hero;
  if(h.loadout!=null&&(!Array.isArray(h.loadout)||h.loadout.length!==4||h.loadout.some((tier,slot)=>!gearItem(u.name,slot,tier)||!ownsGear(s,u.name,slot,tier))))fail();
  if(h.volleyCount!=null&&(!Number.isSafeInteger(h.volleyCount)||h.volleyCount<0))fail();
  if(!Number.isInteger(h.level)||h.level<1||h.level>20||!finite(h.xp)||h.xp<0||!Number.isInteger(h.points)||h.points<0||!Number.isInteger(h.skills)||h.skills<0)fail();
  let spent=0;
  for(const [name,level] of Object.entries(h.learned||{})){
   const tree=Object.values(skillTrees).find(t=>t.flat().includes(name));if(!tree||!Number.isInteger(level)||level<1||level>(tree[0].includes(name)?2:1))fail();
   spent+=level;
  }
  if(spent+h.skills!==h.level-1)fail();
  const values=attributes.map(k=>h.allocated?.[k]);
  if(values.some(n=>!Number.isInteger(n)||n<0)||values.reduce((a,b)=>a+b,h.points)!==3*(h.level-1))fail();
 }
 for(const t of s.travelers)if(!finite(t.xp)||!finite(t.ready))fail();
 for(const t of s.trips)if(t.scoutPath&&(!Array.isArray(t.scoutPath)||t.scoutPath.length>s.size**2||!t.scoutPath.every(point)||!finite(t.start)||t.end<=t.start))fail();
 for(const t of s.trips)if(!Number.isInteger(t.i)||t.i<0||t.i>2||!finite(t.end)||!s.travelers.some(u=>u.id===t.traveler))fail();
 if(s.tech.some(n=>!techs.some(t=>t.name===n))||s.seen.some(n=>typeof n!=='string')||s.history.some(n=>typeof n!=='string')||s.caravans.some(c=>!Object.hasOwn(factions,c.owner)||!finite(c.progress)))fail();
 for(const c of s.caravans)if(c.x!=null&&(!point(c)||!Array.isArray(c.route)||c.route.length>s.size**2||!c.route.every(point)))fail();
 s.activeGearBurn=false;
 for(const v of [...units,...s.buildings,...s.fleet,...s.air]){
  const burn=v.gearBurn;if(!burn)continue;
  if(!finite(burn.until)||!finite(burn.dps)||burn.dps<=0||burn.dps>18||!Number.isSafeInteger(burn.source)||!Object.hasOwn(factions,burn.owner))fail();
  s.activeGearBurn=true;
 }
 delete s.audioEvents;
 if(s.commander&&(!Array.isArray(s.commander)||s.commander.length>4||s.commander.some(k=>!['Stewardship','Scholarship','Field Medicine','Trailcraft'].includes(k))))fail();
 for(const k of ['bossUntil','nextBoss','lastDamageTime'])if(s[k]!=null&&!finite(s[k]))fail();
 if(s.rubble!=null){
  if(typeof s.rubble!=='object'||Array.isArray(s.rubble)||!Number.isInteger(s.rubbleVersion)||s.rubbleVersion<0)fail();
  for(const [id,tile] of Object.entries(s.rubble))if(!point(tile)||!Number.isInteger(tile.x)||!Number.isInteger(tile.z)
   ||id!==key(tile.x,tile.z)||occupied.has(id)||s.terrain[tile.z*s.size+tile.x]==='water'||catalog[tile.wall]?.kind!=='wall'
   ||!['both','x','z'].includes(tile.face)||!finite(tile.at)||tile.at<0||tile.at>s.time)fail();
 }
 for(const u of s.units)if(u.tactic?.kind==='Clear Rubble'){
  const t=u.tactic;
  if(!point(t.tile)||!Number.isInteger(t.tile.x)||!Number.isInteger(t.tile.z)||!finite(t.work)||t.work<0||t.work>=5)fail();
 }
 if(s.grand!=null){
  const m=s.grand,d=stages[m.id-1];
  if(!Number.isInteger(m.id)||!d||s.mode!=='Campaign'||s.saga||s.mission||s.era!==d.era||s.seaMap!==d.sea
   ||!point(m.base)||!Number.isInteger(m.waves)||m.waves<0||m.waves>(d.waves||0)||!finite(m.next)
   ||!m.deployed||!['targets','mines','wagons','subs','secured','attackers'].every(k=>Array.isArray(m[k]))
   ||!m.targets.every(point)||!m.mines.every(point)||m.wagons.length&&!point(m.end))fail();
 }
 for(const b of [...s.units,...s.fleet])if(b.bossId&&(!Object.hasOwn(bosses,b.bossId)||!b.boss||!(b.maxHP>0)||!finite(b.traitAt)))fail();
 if(s.saga!=null){
  const q=s.saga,validId=id=>Number.isInteger(id)&&id>0&&id<s.next;
  const post=['Complete','Choice','Ended'].includes(q.phase);
  const expectedShards=q.ending==='freedom'?0:s.era-1+Number(post);
  if(s.mode!=='Campaign'||s.seaMap!==AETHELGARD_BASIN||!['Prepare','Battle','Shard','Complete','Choice','Ended'].includes(q.phase)
   ||!finite(q.next)||q.next<0||![0,1,2].includes(q.waves)||!Array.isArray(q.raiders)||q.raiders.length>3||!q.raiders.every(validId)
   ||!Array.isArray(q.shards)||q.shards.length!==expectedShards||q.shards.some((era,index)=>era!==index+1)
   ||q.boss!=null&&!validId(q.boss)||q.blockade!=null&&(!Array.isArray(q.blockade)||q.blockade.length>2||!q.blockade.every(validId))
   ||s.era>=3&&!Array.isArray(q.blockade)||q.phase==='Complete'&&s.era===5||['Choice','Ended'].includes(q.phase)&&s.era!==5
   ||(q.phase==='Ended')!==Object.hasOwn(crownEndings,q.ending)||q.phase==='Ended'&&!s.victory
   ||q.successor!=null&&!s.house?.nobles?.some(n=>n.id===q.successor&&n.parents?.length))fail();
 }
 for(const unit of s.units){
  if(unit.crownAct==null)continue;
  const act=crownActs[unit.crownAct-1];
  if(!s.saga||!act||s.era!==unit.crownAct||unit.id!==s.saga.boss||unit.name!==act.boss||!unit.boss
   ||unit.maxHP!==act.hp||![1,2,3].includes(unit.bossPhase))fail();
 }
 if(old)s.veins=generateVeins(s);
 if(!Array.isArray(s.veins)||s.veins.length>s.size**2||s.veins.some(v=>!point(v)||!Number.isInteger(v.x)||!Number.isInteger(v.z)||!Object.hasOwn(minerals,v.metal)))fail();
 if(!s.scenario&&!s.veins.some(v=>v.metal==='Mg')){const used=new Set(s.veins.map(v=>v.x+','+v.z));for(const v of generateVeins(s))if(['C','Mg'].includes(v.metal)&&!used.has(v.x+','+v.z))s.veins.push(v);}
 if(s.camps!=null&&(!Array.isArray(s.camps)||s.camps.length>16||s.mode==='Campaign'&&!s.saga&&s.camps.length||s.camps.some(c=>!point(c)||!neutralOwner(c.name)||!Number.isInteger(c.id)||!Array.isArray(c.ids))))fail();
 if(s.veins.some(v=>v.remaining!=null&&(!finite(v.remaining)||v.remaining<0)))fail();
 if(s.branchUnlocks&&(!Array.isArray(s.branchUnlocks)||s.branchUnlocks.some(n=>!Object.hasOwn(catalog,n))))fail();
 if(s.spellStock&&(!Array.isArray(s.spellStock)||s.spellStock.length>8||s.spellStock.some(n=>!Object.hasOwn(spells,n))))fail();
 if(s.spellZones&&(!Array.isArray(s.spellZones)||s.spellZones.length>8||s.spellZones.some(q=>!q||!Object.hasOwn(spells,q.name)||!finite(q.x)||!finite(q.z)||!finite(q.start))))fail();
 if(s.buildings.some(b=>b.brewing&&(!Object.hasOwn(spells,b.brewing.name)||!finite(b.brewing.end))))fail();
 delete s.domain;delete s.domainVersion;refreshGrid(s);seedFood(s);return s;
}
export function writeSlot(id,s){const raw=JSON.stringify(s);localStorage.setItem(prefix+id,raw);if(id!=='recent')localStorage.setItem(prefix+'recent',raw);}

