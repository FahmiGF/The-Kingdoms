import {recordDamage} from '../sim/CombatAlerts.ts';
import {mythicBonus,inCommanderAura,volleyRate,commanderYield,hasDeployed,ambushArmor,flankDamage,isMounted,coastal as nearCoast,coastalMorale,unbrokenFleet,tailwindRange} from '../sim/CommanderPassiveSystem.ts';
import {court,grievance,quoteDeal,treatyChange} from '../sim/DiplomacyEngine.ts';
import {checkEurekas} from '../sim/TechSystem.ts';
import {eurekaDiscount} from '../data/TechTree.ts';
import {learned} from '../sim/DynastySystem.ts';
import {counterDamage,combatAward,callIn} from '../sim/CombatSystem.ts';
import {spellTick,spellMove,spellHaste,rageDamage} from '../sim/SpellSystem.ts';
import {createWeather,weatherConnects,weatherDamage,weatherHidden,weatherRange} from '../sim/WeatherSystem.ts';
import {clearRubble,collapseWall,rubbleCover} from '../sim/RubbleSystem.ts';
import {rangedBonus} from '../data/units.ts';
import {accrue,productionTick} from '../sim/ProductionSystem.ts';
import {seedFood,tickFood,farmYield,tendingHunter} from '../sim/EconomySystem.ts';
import {mood,townHappiness} from '../sim/HappinessSystem.ts';
import {admiral} from '../data/equipment.ts';
import {admiralVolley,afterGearHit,attribute,awardGear,combatProfile,equipmentBurn,gearDamage,gearPenetration,gearStats,maxHealth,onGearKill} from '../sim/EquipmentSystem.ts';
import {availableIndustry,deposit,industryTick,protectedByShield} from '../sim/IndustrySystem.ts';
import {neutralOwner,industry,branches as factoryBranches,supernatural} from '../data/frontier.ts';
import {guardianTick,placeGuardianCamp,seedCamps} from '../sim/NeutralFactionSystem.ts';
import {applyScenarioContent,CUSTOM_SEA,readScenario,scenarioModes,scenarioTerrain,tickScenario} from '../modes/Scenario.ts';
import {escortMission} from '../modes/campaign/ObjectiveManager.ts';
import {stages,setupStage,tickStage} from '../modes/campaign/stages.ts';
import {startFoothills,foothills} from '../modes/campaign/stage1.ts';
import {advanceCrownAct,gateBossDamage,startCrownCampaign,tickCrownCampaign} from '../modes/campaign/CrownCampaign.ts';
import {tacticalTick} from '../sim/TacticalOrders.ts';
import {attackSound} from '../audio/CombatSound.ts';
import {built,leads,techGroup,techDomain} from '../data/command.ts';
import {diplomacyTick,agreement,recon,treatyBlock,travelerRoute} from '../sim/Diplomacy.ts';
import {supportTick} from '../sim/CommandSystem.ts';
import {generateVeins} from '../sim/MapGenerator.ts';
import {airTick,recruitAir} from '../sim/AirNavLayer.ts';
import {hangars} from '../data/airUnits.ts';
import {minerals} from '../data/resources.ts';
import {AETHELGARD_BASIN,generateSea,seaMaps,neighbors,seaCell} from '../sim/SeaNavGrid.ts';
import {coastalSite,commission,navyTick,sinkShip} from '../sim/NavalSystem.ts';
import {eventTick} from '../sim/RandomEventSystem.ts';
import {roadPlan,finishRoads,roadBonus} from '../sim/RoadSystem.ts';
import {owned,updateTrade} from '../sim/TradeSystem.ts';
import {startSurvival,updateSurvival} from '../modes/Survival.ts';
import {launch,updateShots} from '../sim/ProjectileSystem.ts';
import {cue} from '../sim/events.ts';
import {march,projectSquads,trackCharge,formations,formationImpact} from './formations.js';
import {grantHeroXP,reviveHeroes,cast,rank} from './heroes.js';
import {completed,researchOutput,researchBlock,fundResearch,keystones,curate} from './research.js';
import {governance,climate} from './kingdom.js';
import {resolveOverlap,separate} from './navigation.js';
import {catalog,techs,eras,factions,trips,relics} from './catalog.js';
import {key,cells,distance,refreshGrid,clearSegment,path,routeOrder,advance} from './navigation.js';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const rnd=(s)=>((s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0)/4294967296);
const roll=(s,[a,b])=>a+Math.floor(rnd(s)*(b-a+1));
const own=(s,kind)=>s.buildings.filter(b=>b.owner===s.faction&&b.ready<=0&&catalog[b.name].kind===kind);
function reveal(s,name){if(!s.seen.includes(name))s.seen.push(name);}
function log(s,text){s.news=text;s.history.unshift(text);s.history.length=Math.min(s.history.length,12);}
const uHold=u=>u.tactic?.kind==='Hold'&&catalog[u.name].range<=2;
function pay(s,cost,free=false){if(free)return true;if(Object.entries(cost).some(([k,n])=>s.stock[k]<n))return false;for(const [k,n] of Object.entries(cost))s.stock[k]-=n;return true;}
function structure(s,name,x,z,owner,ready=0,rotation=0){
 const b={id:s.next++,name,x,z,owner,ready,rotation,hp:catalog[name].hp,cool:0,scholars:0,growth:0};
 if(owner==='Dwarves'&&['Stone Wall','Fortress'].includes(name))b.hp*=1.25;
 if(catalog[name].kind==='wall')b.hp*=1+.1*(s.future?.['Hyper-Masonry']||0);
 if(leads(s,'Trần Hưng Đạo',owner)&&/Wall|Gate|Sea Fortress|Spike Moat/.test(name))b.hp*=1.3;
 b.maxHP=b.hp;
 for(const [a,c] of cells(b))clearRubble(s,a,c);
 if(name==='Trading Outpost'&&owner===s.faction&&!ready)s.tradeUnlocked=true;
 s.buildings.push(b);for(const [a,c] of cells(b)){if(s.terrain[c*s.size+a]==='forest'&&owner!=='Elves'){s.terrain[c*s.size+a]='grass';s.terrainVersion=(s.terrainVersion||0)+1;}}refreshGrid(s);if(owner===s.faction)reveal(s,name);return b;
}
export function spawn(s,name,x,z,owner){
 const u={id:s.next++,name,x,z,owner,hp:catalog[name].hp,cool:0,route:[],version:s.navVersion,goal:null,breach:null,order:'Idle',slow:0};
 s.units.push(u);if(owner===s.faction)reveal(s,name);return u;
}
export function newGame({mode='Campaign',size=26,faction='Goblins',era=1,opponents=1,free=false,seaMap='',neutralDensity='Standard',campaign,stage=1,weatherMode='Dynamic',scenario,initialSeed}={}){
 const authored=scenario?readScenario(scenario):null,custom=authored?scenarioTerrain(authored):null;
 if(authored){
  if(!scenarioModes.includes(mode))mode='Sandbox';
  size=authored.size;era=authored.era;opponents=Math.min(5,authored.starts.length-1);
  seaMap=custom.seaGrid?CUSTOM_SEA:'';
 }
 const crown=mode==='Campaign'&&campaign==='aethelgard';
 if(mode==='Campaign'){era=1;faction=crown?'Humans':'Goblins';free=false;opponents=crown?0:1;}
 if(mode==='Endless'){if(!authored){size=180;opponents=4;}free=false;}
 if(mode==='Wave Defense'){if(!authored)size=36;opponents=0;free=false;}
 const grand=mode==='Campaign'&&campaign==='grand'&&Number.isInteger(stage)&&!!stages[stage-1];
 if(grand){const d=stages[stage-1];era=d.era;faction=d.enemy==='Humans'||stage===15?'Dwarves':'Humans';opponents=0;size=32;seaMap=d.sea||'';initialSeed??=28731+stage*109;}
 if(crown)seaMap=AETHELGARD_BASIN;
 const ocean=crown||(grand||mode!=='Campaign')&&Object.hasOwn(seaMaps,seaMap)?generateSea(seaMap):null;
 if(ocean)size=ocean.size;
 const mapSeed=authored?.seed??(Number.isInteger(initialSeed)?initialSeed>>>0:mode==='Endless'?(Math.random()*4294967296)>>>0:28731);
 const s={roads:{},fleet:[],roadVersion:0,air:[],airShots:[],fireZones:[],format:'kingdoms.12',mode,size,era,faction,free,seed:mapSeed,time:0,next:1,terrain:[],navgrid:{},navVersion:0,
 stock:{C:0,Mg:0,Cu:0,Bz:0,Al:0,T:130,S:90,F:120,G:95,I:0,A:0},rp:0,culture:0,fallenHeroes:[],heroQuests:[],squads:[],projects:[],translations:[],tech:techs.filter(t=>t.era<era&&!t.factory).map(t=>t.name),buildings:[],units:[],travelers:[],trips:[],relations:{},treaties:{},policies:{},seen:[faction],relics:[],history:[],news:'Open Technology to fund Writing & Scribing.',tax:'Normal',rations:'Normal',happiness:70,score:0,age:'Normal',ageLeft:0,pressure:0,victory:false,caravans:[],lastAuto:0};
 for(let z=0;z<size;z++)for(let x=0;x<size;x++){
  const h=rnd(s);s.terrain.push(x===0||z===0||x===size-1||z===size-1?'water':h<.15?'forest':h<.2?'stone':h<.22?'iron':'grass');
 }
 for(const f of Object.keys(factions)){s.relations[f]=f==='Demons'?-45:f==='Spirits'?20:0;s.treaties[f]='Neutral';}
 if(ocean){s.seaMap=seaMap;s.seaGrid=ocean.seaGrid;s.terrain=ocean.terrain;s.fleet=[];
  s.seaSites=[];if(seaMap==='Archipelago of Broken Crowns')for(const offset of [-12,12]){const x=(size>>1)+offset,z=(size>>1)+(offset<0?-4:5);s.seaSites.push({x,z,claimed:false});}}
 if(authored){s.scenario=authored;s.scenarioCursor=0;s.terrain=custom.terrain;if(seaMap){s.seaMap=seaMap;s.seaGrid=custom.seaGrid;}}
 const hx=custom?.homes[0].x??(ocean?(mode==='Wave Defense'?size>>1:ocean.homes[0].x):mode==='Wave Defense'?size>>1:6);
 const hz=custom?.homes[0].z??(ocean?(mode==='Wave Defense'?size>>1:ocean.homes[0].z):mode==='Wave Defense'?size>>1:7);
 s.weather=createWeather(weatherMode,s.seed);
 s.startOptions={initialSeed:mapSeed,mode,size,faction,era,opponents,free,seaMap,neutralDensity,weatherMode:s.weather.mode,...(crown?{campaign}:grand?{campaign,stage}:{}),...(authored?{scenario:authored}:{})};
 s.primaryHall=structure(s,'Town Hall',hx,hz,faction).id;
 const reserved=authored?new Set([...authored.starts,...authored.camps,...authored.veins].map(p=>p.z*size+p.x)):null;
 const settleNear=(x,z,owner)=>{
  const p=[];
  for(let r=1;r<=3;r++)for(let dz=-r;dz<=r;dz++)for(let dx=-r;dx<=r;dx++){
   if(Math.max(Math.abs(dx),Math.abs(dz))!==r)continue;
   const site={x:x+dx,z:z+dz};
   const index=site.z*size+site.x;
   if(!reserved.has(index)&&!['b','r','p'].includes(authored.tiles[index])&&clearSegment(s,owner,site,site))p.push(site);
  }
  return p;
 };
 const local=authored?settleNear(hx,hz,faction):null;
 if(faction==='Goblins'&&(!authored||local.length>2)){const p=authored?local.shift():{x:hx+2,z:hz};structure(s,'Goblin Den',p.x,p.z,faction);}
 const first=Object.values(catalog).find(d=>d.kind==='unit'&&d.owner===faction).name;
 if(!crown)for(const p of authored?local.slice(0,2):[{x:hx,z:hz+1},{x:hx+1,z:hz+1}])spawn(s,first,p.x,p.z,faction);
 const rivals=(mode==='Endless'?['Dwarves','Draconic Order','Steppe Nomads','Undead Legion','Elves','Humans']:Object.keys(factions)).filter(f=>f!==faction);
 for(let i=0;i<Math.min(5,opponents);i++){
  const [x,z]=custom?[custom.homes[i+1].x,custom.homes[i+1].z]:ocean?[ocean.homes[i+1].x,ocean.homes[i+1].z]:[[size-6,size-6],[size-6,5],[5,size-6],[size>>1,size-5],[size-5,size>>1]][i],f=rivals[i];
  structure(s,'Town Hall',x,z,f);
  const [market,unit]=authored?settleNear(x,z,f):[{x:x+1,z},{x,z:z-1}];
  if(market)structure(s,'Market',market.x,market.z,f);
  if(unit)spawn(s,Object.values(catalog).find(d=>d.kind==='unit'&&d.owner===f).name,unit.x,unit.z,f);
  if(ocean){structure(s,'Maritime Port',ocean.ports[i+1].x,ocean.ports[i+1].z,f);
   if(i===0&&opponents>1){const p=neighbors(ocean.ports[i+1]).find(p=>seaCell(s,p.x,p.z)==='s');if(p)commission(s,'Wooden Tiny Boat',f,p);}
  }
  if(i===0&&(!ocean||opponents>1))s.treaties[f]='War';
 }
 if(ocean&&mode!=='Wave Defense'&&seaMap==='The Abyssal Ring Sea'&&opponents){
  structure(s,'Castle Keep',size>>1,size>>1,rivals[0]);
  structure(s,'Arrow Tower',(size>>1)+2,size>>1,rivals[0]);
 }
 if(crown)startCrownCampaign(s,spawn,structure);
 else if(mode==='Campaign'&&!grand)startFoothills(s,spawn);
 startSurvival(s,structure);
 if(authored)applyScenarioContent(s,authored,spawn,placeGuardianCamp);
 else{s.veins=generateVeins(s);seedCamps(s,neutralDensity,spawn);seedFood(s);}
 recon(s);
 if(ocean&&s.landmarks&&!crown){const islands=s.terrain.map((t,i)=>t==='grass'?i:-1).filter(i=>i>=0);
  s.landmarks.filter(p=>p.name==='Ancient ruins').forEach((p,i)=>{const cell=islands[(i*199)%islands.length];p.x=cell%size;p.z=Math.floor(cell/size);});}

 if(ocean&&mode!=='Wave Defense'&&!crown)s.news='Build a Tribal Landing on the shallow shelf beside your settlement.';
 if(grand)setupStage(s,stage,spawn,structure,ocean);
 for(const t of s.tech)reveal(s,t);
 return s;
}
export function hostile(s,a,b){if(a===b)return false;if(neutralOwner(a)||neutralOwner(b))return neutralOwner(a)!==neutralOwner(b);return a!==b&&(a===s.faction||b===s.faction)&&s.treaties[a===s.faction?b:a]==='War';}
export function techCost(s,t){return Math.ceil(t.rp*(s.eurekas?.includes(t.name)?1-eurekaDiscount:1)*(s.lead==='Sun Tzu'&&['Offense','Defense'].includes(techGroup(t))?.85:1)*(s.lead==='Oda Nobunaga'&&(/Black Powder|Iron Hull|Rifled|Combined Arms|Firearms/.test(t.name)||techDomain(t)==='Air')?.8:1)*(s.faction==='Elves'&&t.branch===4?.85:1)*(s.discount?.8:1));}
export function research(s,name){
 const t=techs.find(v=>v.name===name);if(!t||t.era>s.era||s.tech.includes(name))return 'Research unavailable';
 if((name==='Plate Armor'||t.era>=4)&&!s.free&&!completed(s,'Iron Smeltery'))return 'Complete an Iron Smeltery';
 if(s.projects.some(p=>p.name===name))return 'Research already funded';
 const blocked=researchBlock(s,t);if(blocked)return blocked;
 if(s.projects.length>=(completed(s,'National University')?2:1))return 'Research slots occupied';
 if(name==='Plate Armor'&&!pay(s,{Bz:15,I:10},s.free))return 'Requires 15 Bronze and 10 Iron';
 const cost=techCost(s,t);s.projects.push({name,cost,remaining:cost,...(name==='Plate Armor'&&!s.free?{metals:true}:{})});s.discount=false;fundResearch(s);
 return s.tech.includes(name)?s.news:name+' started';
}
export function cancelResearch(s,name){
 const index=s.projects.findIndex(p=>p.name===name);
 if(index<0)return 'Research already finished';
 const [project]=s.projects.splice(index,1);
 s.rp+=project.cost-project.remaining;if(name==='Plate Armor'&&project.metals){s.stock.Bz+=15;s.stock.I+=10;}
 return name+' cancelled; invested RP returned';
}
export function emergencyCharter(s){
 if(s.age!=='Dark'||s.charter)return 'Available once per Dark Age';
 s.charter=true;s.stock.T+=50;s.stock.F+=30;s.happiness=Math.max(0,s.happiness-15);log(s,'Emergency levy · +50 Timber, +30 Food, −15 happiness');return s.news;
}
export {chapters} from '../data/campaignStages.ts';
import {chapters} from '../data/campaignStages.ts';
export function nextEra(s){
 if(s.grand)return stages[s.grand.id-1].objective;
 if(s.saga)return advanceCrownAct(s,spawn,structure);
 if(s.mode==='Campaign'&&!chapters[s.era-1][2](s))return chapters[s.era-1][1];
 if(!own(s,'hall').length||keystones(s)<3)return 'Complete three era keystones and maintain a Town Hall';
 if(s.era===5&&!own(s,'wonder').some(b=>b.name==='Aether Citadel'))return 'Complete the Aether Citadel';
 if(s.era>=3&&s.era<5&&!completed(s,'Iron Smeltery'))return 'Complete an Iron Smeltery';
 if(s.victory)return 'Campaign complete';
 if(s.era===5&&s.mode==='Endless'){s.futureOpen=true;return 'Future research unlocked';}
 if(s.era===5&&s.mode==='Wave Defense')return 'Defend the Keep';
 if(s.era===5){if(s.mode==='Campaign')awardGear(s,4);s.victory=true;cue(s,'victory');log(s,'Aether Citadel complete · civilization victory');}
 else {if(s.mode==='Campaign'&&!(s.era===1&&s.stageVictory))awardGear(s,2);s.era++;cue(s,'era');for(const u of s.units)if(u.hero)grantHeroXP(s,u,75);s.age=s.score>=12?'Golden':'Dark';s.ageLeft=90;s.charter=false;s.score=5;log(s,eras[s.era-1]+' · '+s.age+' Age');}
 return s.news;
}
export function available(s,d){return !d.campaignOnly&&availableIndustry(s,d)&&(d.name!==hangars[4]||s.free||s.tech.includes('Bauxite Refining'))&&d.kind!=='air'&&d.kind!=='ship'&&(!d.naval||s.seaMap)&&!d.summoned&&!d.hero&&(!d.owner||d.owner===s.faction||s.mode==='Sandbox')&&d.era<=s.era&&(!d.tech||s.tech.includes(d.tech)||s.tech.includes(({'Wooden Road':'Wooden Roads','Stone Road':'Paved Roads','Wooden Watchtower':'Watchtower Engineering','Spike Moat':'Spike Moats','Sea Fortress':'Coastal Sea Fortress','Classical Falconry Hall':'Classical Falconry','Maritime Port':'Currency & Markets','Caravan Stables':'Merchant Logistics'})[d.name])||d.name==='Tribal Landing'&&s.tech.includes('Timbercraft')||d.name==='Trading Outpost'&&s.tech.includes('Primitive Barter')||s.free);}
export function costFor(s,d,site){const cost={...d.cost};if(s.lead==='Shivaji Bhonsle'&&['Arrow Tower','Fortress','Sea Fortress'].includes(d.name)&&site&&nearCoast(s,site))cost.S=Math.ceil(cost.S*.8);if(d.name==='Anti-Air Gunner'&&s.era===5){delete cost.I;cost.Al=25;}
 if(d.name==='Caravan Stables'&&s.leather>=5)cost.G=Math.max(0,(cost.G||0)-5);
 if(s.lead==='Takeda Shingen'&&(/Stables/.test(d.name)||isMounted(d))){for(const k of ['F','G'])if(cost[k])cost[k]=Math.ceil(cost[k]*.85);}
 if(cost.S){
  if(s.policies.Economic==='Masonry Corvée'&&d.name==='Stone Wall')cost.S*=.8;
  if(s.faction==='Dwarves'&&['Stone Wall','Fortress','Stone Road'].includes(d.name))cost.S*=.85;
  if(['gate','wall','wonder'].includes(d.kind)&&s.units.some(u=>u.name==='Gilgamesh'&&u.owner===s.faction))cost.S*=.85;
  cost.S=Math.ceil(cost.S);
 }return cost;}

export function place(s,name,x,z,preview=false,rotation=0){
 if(!Number.isInteger(x)||!Number.isInteger(z)||x<0||z<0||x>=s.size||z>=s.size)return 'Outside the map';
 const d=catalog[name];if(!d||!available(s,d))return 'Era or technology required';
 if(d.trainers&&!s.free&&!s.buildings.some(b=>b.owner===s.faction&&!b.ready&&d.trainers.includes(b.name)&&distance(b,{x,z})<=2.5))return 'Train at '+d.trainers.join(' or ');
 if(d.kind==='siege'&&d.era>=3&&!s.free&&!completed(s,'Iron Smeltery'))return 'Complete an Iron Smeltery';
 if(d.name==='Electrical Factorium'&&!s.free&&!(s.wiring>=1))return 'Requires insulated wiring from Copper Smelter & Wireworks';
 if(d.name==='Frontier Outpost'&&!s.camps?.some(c=>c.cleared&&c.x===x&&c.z===z))return 'Choose a cleared guardian camp';
 if(d.kind==='mine'&&s.camps?.some(c=>!c.cleared&&c.x===x&&c.z===z))return 'Clear the guardian camp first';
 if(d.kind==='mine'&&d.name!=='Bronze Casting Foundry'&&!deposit(s,d,x,z))return 'Place on a '+minerals[d.metal].name+' vein';
 if(d.kind==='road')return roadPlan(s,name,[{x,z}],true).message;
 if(name==='Hunting Camp'&&!s.foodSites.some(p=>['Deer','Boar'].includes(p.name)&&distance(p,{x,z})<=12))return 'Place within 12 tiles of wild deer or boar';
 if(name==='Stone Quarry'&&s.terrain[z*s.size+x]!=='stone')return 'Choose a stone outcrop';
 if(d.kind==='harbor'){
  if(!coastalSite(s,d,x,z))return 'Choose a clear coast within your settlement';
  const price=costFor(s,d,{x,z});
  if(preview)return s.free||Object.entries(price).every(([k,n])=>s.stock[k]>=n)?'Ready':'Insufficient resources';
  if(!pay(s,price,s.free))return 'Insufficient resources';
  structure(s,name,x,z,s.faction,s.free?0:d.seconds);return name+' placed';
 }
 const foot=d.kind==='unit'?[[x,z]]:cells({name,x,z,rotation});
 if(foot.some(([a,b])=>!Number.isInteger(a)||!Number.isInteger(b)||a<1||b<1||a>=s.size-1||b>=s.size-1||s.navgrid[key(a,b)]||['water','cliff'].includes(s.terrain[b*s.size+a])||s.units.some(u=>Math.abs(u.x-a)<.74&&Math.abs(u.z-b)<.74)))return 'Choose an empty tile';
 let builder=null,workTile=null;
 if(s.mode==='Campaign'&&d.kind!=='unit'){
  const crew=s.units.filter(u=>u.owner===s.faction&&!u.hero&&!u.scholar&&!u.garrison&&!u.site&&!u.young).sort((a,b)=>distance(a,{x,z})-distance(b,{x,z}));
  const edge=foot.flatMap(([a,b])=>[[a,b+1],[a+1,b],[a-1,b],[a,b-1]]).filter(([a,b])=>!foot.some(([cx,cz])=>cx===a&&cz===b));
  for(const u of crew){workTile=edge.map(([x,z])=>({x,z})).find(p=>path(s,u.owner,u,p));if(workTile){builder=u;break;}}
  if(!builder)return 'A free adult with a route to the site is required';
 }
 if(preview)return s.free||Object.entries(costFor(s,d,{x,z})).every(([k,n])=>s.stock[k]>=n)?'Ready':'Insufficient resources';
 if(!pay(s,costFor(s,d,{x,z}),s.free))return 'Insufficient resources';
 if(d.name==='Electrical Factorium'&&!s.free)s.wiring--;
 if(d.name==='Caravan Stables'&&s.leather>=5&&!s.free)s.leather-=5;
 if(name==='Basic Worker'&&!s.free){
  const hall=s.buildings.find(b=>b.owner===s.faction&&!b.ready&&b.name==='Town Hall'&&distance(b,{x,z})<=2.5);
  (hall.workerQueue??=[]).push(Math.max(s.time,hall.workerQueue.at(-1)||0)+d.seconds);
  return 'Basic Worker training · 12s';
 }
 if(d.kind==='unit')spawn(s,name,x,z,s.faction);
 else {if(foot.some(([a,b])=>s.terrain[b*s.size+a]==='forest')&&s.faction!=='Elves'){s.relations.Elves=-100;s.forestFeud=true;}const b=structure(s,name,x,z,s.faction,s.free?0:d.seconds,rotation);if(builder){builder.site=b.id;order(s,builder,workTile.x,workTile.z);}}
 return d.name+(d.kind==='unit'?' trained':' placed');
}
export function order(s,u,x,z){
 if(!u||u.owner!==s.faction||u.scholar||u.young)return 'Select one of your available units';
 delete u.tactic;const squad=s.squads.find(q=>q.members.includes(u.id));if(squad)return march(s,squad,x,z);
 routeOrder(s,u,{x,z},f=>hostile(s,u.owner,f));u.order=u.breach?'Approach breach':u.route.length?'Moving':'Holding';return u.order;
}
export function mobileCamp(s,b){
 return b?.owner==='Steppe Nomads'&&b.owner===s.faction&&!b.ready&&
  (['farm','hut','economy'].includes(catalog[b.name].kind)||b.name==="Khan's Yurt Pavilion");
}
export function relocateCamp(s,id,x,z){
 const b=s.buildings.find(v=>v.id===id);
 if(!mobileCamp(s,b))return 'Select a completed Nomad economy camp';
 if(!Number.isInteger(x)||!Number.isInteger(z)||x<1||z<1||x>=s.size-1||z>=s.size-1||
    !clearSegment(s,b.owner,{x,z},{x,z})||s.navgrid[key(x,z)]||s.units.some(u=>distance(u,{x,z})<.74))return 'Choose an empty tile';
 if(b.name==='Stone Quarry'&&s.terrain[z*s.size+x]!=='stone')return 'Choose a stone outcrop';
 Object.assign(b,{x,z});refreshGrid(s);return b.name+' relocated';
}
export function serviceBuilding(s,id,action){
 const b=s.buildings.find(o=>o.id===id&&o.owner===s.faction&&!o.ready);
 if(!b)return 'Select a completed friendly building';
 if(action==='SAM'&&b.name==='Anti-Air Flak Tower'){
  if(b.sam)return 'SAM already operational';
  if(s.era<5||!s.free&&!s.tech.includes('SAM Guidance'))return 'Requires Era V and SAM Guidance';
  if(!pay(s,{S:110,Al:80,G:90},s.free))return 'Requires 110 Stone, 80 Aluminium and 90 Gold';
  b.sam=true;b.hp+=520;b.maxHP=1300;return 'SAM operational';
 }
 if(action==='Curate'&&['House of Wisdom','Grand Opera & Museum'].includes(b.name))return curate(s,b);
 if(action==='Repair'){
  const missing=(b.maxHP||catalog[b.name].hp)-b.hp;if(missing<=0)return 'Already at full integrity';
  const stone=b.name.startsWith('Stone'),rate=stone&&own(s,'workshop').length?.7:1;
  if(!pay(s,{[stone?'S':'T']:Math.ceil(missing*.05*rate)},s.free))return 'Insufficient repair materials';
  b.hp=b.maxHP||catalog[b.name].hp;return 'Repairs complete';
 }
 if(action==='Upgrade'&&!b.upgradeLeft&&b.name==='Arrow Tower'&&s.era>(b.tier||1)&&(b.tier||1)<3){
  if(!pay(s,{S:55,T:15},s.free))return 'Insufficient materials';b.upgradeLeft=12;return 'Tower upgrade started';
 }
 if(b.name!=='Stone Bastion Tower'&&b.name!=='Fortress')return 'Select a Stone Bastion Tower';
 if(action==='Release'){for(const u of s.units)if(u.garrison===b.id){u.garrison=null;u.order='Idle';}return 'Garrison released';}
 const crew=s.units.filter(u=>u.garrison===id);
 if(crew.length>=(b.name==='Fortress'?10:4))return 'All garrison slots occupied';
 const u=s.units.filter(u=>u.owner===s.faction&&catalog[u.name].range>2&&!u.scholar&&!u.garrison&&!u.young).sort((a,c)=>distance(a,b)-distance(c,b))[0];
 if(!u)return 'Train a ranged unit first';
 const spots=[[0,1],[1,0],[-1,0],[0,-1]].map(([x,z])=>({x:b.x+x,z:b.z+z}));const p=spots.find(p=>path(s,u.owner,u,p));
 if(!p)return 'Tower unreachable';order(s,u,p.x,p.z);u.garrison=id;return 'Unit assigned to the bastion';
}
export function scholar(s){
 const b=own(s,'library').find(b=>b.scholars<3),u=s.units.find(v=>v.owner===s.faction&&!v.hero&&!v.scholar&&!v.garrison&&!v.site&&!v.young);
 if(!b||!u)return 'A Library and an available unit are required';
 u.scholar=b.id;u.goal=null;u.route=[];u.order='Scholar';b.scholars++;return 'Scholar assigned';
}
export function train(s){
 if(!own(s,'guild').length)return 'Complete a Traveler’s Guildhall';
 if(s.travelers.length>=(s.tech.includes('Grand Expedition Fleet')?5:3))return 'Traveler limit reached';
 if(!pay(s,{F:15,G:10},s.free))return 'Training needs 15 Food and 10 Gold';
 s.travelers.push({id:s.next++,xp:0,ready:0,hp:100});reveal(s,'Traveler');return 'Traveler trained';
}
export function dispatch(s,i){
 const t=trips[i],u=s.travelers.find(v=>v.ready<=s.time&&!s.trips.some(a=>a.traveler===v.id));
 if(!own(s,'guild').length||!u)return 'Train an available Traveler at the Guildhall';
 if(!t)return 'Unknown expedition';
 if(i>0&&!s.tech.includes(i===1?'Compass & Astrolabe':'Outer-Map Charts'))return 'Research the expedition route first';
 if(!pay(s,t.cost))return 'Insufficient dispatch supplies';
 const duration=t.duration*Math.max(.5,1-.1*s.units.reduce((n,u)=>n+rank(u,'Trailblazer'),0))*(hasDeployed(s,s.faction,['Hermes'])?.75:1)*(completed(s,'Observatory')?.85:1)*(own(s,'sanctum').some(b=>b.name==='Moonbloom Conservatory')?.9:1)*(s.faction==='Fairies'?.85:1)*(u.xp>=2?.85:1);
 cue(s,'expedition');s.trips.push({traveler:u.id,i,start:s.time,scoutPath:travelerRoute(s,own(s,'guild')[0]),end:s.time+duration,map:!!s.expeditionMap});s.expeditionMap=false;reveal(s,t.name);return 'Expedition dispatched';
}
export function resolveAmbush(s,id,choice){
 const trip=s.trips.find(v=>v.traveler===id&&v.ambush);if(!trip)return;
 if(choice==='Ransom'&&!pay(s,{G:35}))return 'Ransom costs 35 Gold';
 const u=s.travelers.find(v=>v.id===id);u.ready=s.time+(choice==='Retreat'?45:15);
 if(choice==='Fight'&&rnd(s)<.5){u.hp=50;u.ready=s.time+45;}
 s.trips=s.trips.filter(v=>v!==trip);log(s,'Traveler returned from ambush');return s.news;
}
function returns(s){
 for(const trip of [...s.trips]){
  if(trip.end>s.time||trip.ambush)continue;
  const t=trips[trip.i],u=s.travelers.find(v=>v.id===trip.traveler),success=rnd(s)<Math.min(.99,t.success+(trip.map?.2:0)+s.units.filter(h=>h.hero&&own(s,'guild').some(g=>distance(g,h)<=6)).reduce((sum,u)=>sum+.015*attribute(u,'WIS'),0)+(s.tech.includes('Compass & Astrolabe')?.1:0));
  if(!success&&trip.i===2){trip.ambush=true;log(s,'Expedition ambushed · open Expeditions');continue;}
  const rp=Math.floor(roll(s,t.rp)*(u.xp>=4?1.25:1)*(success?1:trip.i===0?.5:.35));
  s.rp+=rp;
  if(success||trip.i===0){
   const resources=[['T','S'],['S','G','I'],['G','I','A']][trip.i],total=Math.floor(roll(s,t.loot)*(success?1:.5));
   resources.forEach((k,i)=>s.stock[k]+=(Math.floor(total/resources.length)+(i<total%resources.length?1:0))*(k==='G'&&hasDeployed(s,s.faction,['Sinbad'])?1.3:1));
  }
  if(success)awardGear(s,trip.i);
  if(success&&rnd(s)<t.rare+.15*s.units.reduce((n,u)=>n+rank(u,'Relic Hunter'),0)+(hasDeployed(s,s.faction,['Sinbad'])?.2:0)+(s.faction==='Fairies'?.15:0)){
   cue(s,'relic');const relic=relics[trip.i];if(!s.relics.includes(relic)){s.relics.push(relic);reveal(s,relic);s.score+=5;}
   if(trip.i===1)s.discount=true;if(trip.i===2)awardGear(s,3);
  }
  for(const hero of s.units.filter(v=>v.hero&&v.owner===s.faction))grantHeroXP(s,hero,15*(trip.i+1));
  if(s.innQuest){s.stock.G+=30;s.innQuest=false;}
  u.xp++;if(u.xp>=6)s.relations.Spirits=Math.min(100,s.relations.Spirits+10);
  if(!success){u.ready=s.time+15;if(trip.i===1)u.hp=50;}
  log(s,t.name+' · Traveler returned with '+rp+' RP');s.trips=s.trips.filter(v=>v!==trip);
 }
}
export function pact(s,f,type){
 if(f===s.faction||!Object.hasOwn(factions,f)||!['Trade','Defensive Alliance','Alliance','War','Neutral','Pact'].includes(type))return 'Invalid negotiation';
 const blocked=treatyBlock(s,f,type);if(blocked)return blocked;
 if(f==='Dwarves'&&type==='War'&&['Pact','Trade','Alliance','Defensive Alliance'].includes(s.treaties[f]))s.dwarfGrudge=true;
 if(type==='Trade'){const offer=agreement(s,f);if(offer.reason)return offer.reason;}
 const quote=quoteDeal(s,f,type);if(!quote.ok)return quote.math;
 treatyChange(s,f,type);
 s.lastAttitude={...s.lastAttitude,[f]:s.relations[f]};log(s,f+' · '+type);s.treaties[f]=type;s.relations[f]=type==='War'?-60:Math.min(100,s.relations[f]+15);refreshGrid(s);
 if(type==='Trade')s.agreementTime={...s.agreementTime,[f]:0};
 reveal(s,f);return type+' · '+f;
}
export function activate(s,id){
 return cast(s,s.units.find(u=>u.id===id),{hostile,hit,spawn});
}
export function deployCallIn(s,kind,point){return callIn(s,kind,point,spawn,hit);}
function hit(s,target,amount,source,magical=false){
 if(target.phaseUntil>s.time)return;
 if(target.bossId==='ignis'&&target.airborne&&!magical&&(catalog[source.name]?.range||0)<3)return;
 if(target.bossId==='aurelia')amount*=magical?1.5:/Archer|Arrow/.test(source.name)?.55:1;
 if(target.hp<=0 && !s.buildings.includes(target))return;
 const sourceRange=catalog[source.name]?.range||0;
 if(!weatherConnects(s,sourceRange>2,target))return;
 amount=weatherDamage(s,source.name,amount);
 if(/Arrow|Archer|Ballista|Bomber|Crossbow/.test(source.name)&&protectedByShield(s,target))amount*=.6;
 if(source.owner===s.faction&&s.tech.includes('Shock Lances')&&/Lancer|Spearman/.test(source.name))amount*=1.2;
 if(source.owner===s.faction&&s.tech.includes('Acid Siege Sap')&&catalog[target.name].kind==='wall')amount*=1.25;
 if(target.owner===s.faction&&s.tech.includes('Lodestone Armor'))amount=Math.max(1,amount-5);
 if(target.name==='Bronze Automaton'&&/Archer|Arrow Tower|Town Hall/.test(source.name))return;
 if(catalog[target.name].domain==='air'&&catalog[source.name].range<3&&!magical)return;
 const unit=catalog[target.name].kind==='unit';
 amount=gearDamage(s,target,source,amount)*(learned(source,"marshal")?1.1:1)*(learned(target,"guard")?.9:1)*counterDamage(source,target)*(1+.06*(source.veterancy||0));
 if(unit)coastalMorale(s,target,hostile);
 amount*=.9+.001*(source.morale??100);
 const initialHP=target.hp;attackSound(s,source,true);
 if(source.name==='Sapper'&&/Stone Wall|Concrete Wall|Spike Moat/.test(target.name))amount*=2.2;
 if(source.name==='Naval Marine'&&/Port|Battery|Sea Fortress/.test(target.name))amount*=1.4;
 if(source.shockUntil>s.time)amount*=1.3;
 if(source.hiddenUntil>s.time&&(target.facingX||0)*(source.x-target.x)+(target.facingZ??1)*(source.z-target.z)<=0)amount*=1.4;
 if(source.owner===s.faction&&s.tech.includes('Rail-Assisted Siege Bolts')&&source.name==='Stone Ballista')amount*=1.25;
 if(source.owner===s.faction&&s.tech.includes('Black Powder Shells')&&/Cannon|Tank|Arquebusier/.test(source.name))amount*=1.25;
 if(source.owner===s.faction&&s.tech.includes('High-Yield Explosives')&&/Catapult|Artillery|Concussion/.test(source.name))amount*=1.25;
 if(target.fireProof>s.time&&source.owner==='Demons'&&magical)return;
 if(leads(s,'Trần Hưng Đạo',target.owner)&&/Wall|Gate|Sea Fortress|Spike Moat/.test(target.name)&&source.hp>0){source.hp-=amount*.2;if(source.hp<=0)defeat(s,source,target);}
 if(source.siegeFocus&&!unit)amount*=1.5;
 if(target.smokeUntil>s.time&&catalog[source.name].range>2)amount*=.55;
 if(source.grossUntil>s.time&&rnd(s)<.2)return;
 if(source.blindUntil>s.time && rnd(s)<.5)return;
 if(target.wingedUntil>s.time && rnd(s)<.25)return;
 if(unit&&target.owner==='Fairies'&&rnd(s)<.15)return;
 amount*=rageDamage(s,source)*rangedBonus(source,target,target.wildlifeArmor??catalog[target.name].armor);
 if(source.avatarUntil>s.time)amount*=1.4;
 if(source.hero && (catalog[target.name].kind==='gate'||catalog[target.name].kind==='siege'))amount*=1+.35*rank(source,'Breaker of Gates');
 if(source.hero && rank(source,'Ambush Mastery') && source.cool<=0 && s.terrain[Math.round(source.z)*s.size+Math.round(source.x)]==='forest' && !(source.ambushUntil>s.time)){amount*=2;source.ambushUntil=s.time+12;}
 if(source.owner==='Dwarves'&&s.buildings.some(b=>b.owner===source.owner&&b.name==='Runic Forge'&&!b.ready)&&catalog[source.name].kind==='siege')amount*=1.2;
 if(source.hero && source.name==='Thor' && (target.owner==='Demons'||target.name==='Stone Wall'||catalog[target.name].kind==='siege'))amount*=1.5;
 if(magical)amount*=1+mythicBonus(s,source,'spell');
 else if(sourceRange<3)amount*=1+mythicBonus(s,source,'melee');
 amount*=flankDamage(s,source,target)*(1-mythicBonus(s,target,'armor'));
 if(target.hero&&s.relics.includes('Caravan Seal')&&target.owner===s.faction)amount*=.95;
 if(target.hero && magical)amount*=Math.max(.2,1-.02*attribute(target,'WIS'));
 if(target.hero && rnd(s)<Math.min(.65,.01*attribute(target,'AGI')))return;
 amount=formationImpact(s,target,source,amount,(attacker,reflection)=>{
  attacker.hp-=reflection;
  if(attacker.hp<=0)defeat(s,attacker,target);
 });
 if(target.aegisUntil>s.time && target.shield>0){const absorbed=Math.min(amount,target.shield);target.shield-=absorbed;amount-=absorbed;if(amount<=0)return;}
 const front=((source.x-target.x)*(target.facingX||0)+(source.z-target.z)*(target.facingZ||0))>=.5*distance(source,target);
 if(target.markUntil>s.time)amount*=1.25;
 if(target.name==='Hercules'&&catalog[source.name].range>2)amount*=.7;
 if(target.windUntil>s.time&&catalog[source.name].range>2)return;
 if(target.owner==='Undead Legion'&&(source.owner==='Spirits'||source.owner==='Demons'||source.name==='Amaterasu'))amount*=1.25;
 if(source.owner==='Draconic Order')amount*=1+Math.min(.25,Math.floor((source.owner===s.faction?s.stock.G:250)/250)*.01);
 if(target.owner==='Draconic Order'&&magical)amount*=.8;
 if(s.buildings.some(b=>b.owner===target.owner&&b.name==='Fortress'&&!b.ready&&distance(b,target)<=7))amount/=1.15;
 const formationArmor=target.formation==='Square'?.3:front&&target.formation==='Shielded'?.5:front&&target.formation==='Wedge'?.1:0;
 const stance=1+formationArmor*(formationArmor&&inCommanderAura(s,target,'Sun Tzu')?1.25:1);
 const plate=target.owner===s.faction&&s.tech.includes('Plate Armor')&&/Knight|Captain|Sentinel/.test(target.name)?4:0;
 const armor=ambushArmor(s,target,hostile)*((unit||catalog[target.name].kind==='ship')&&unbrokenFleet(s,target,catalog[target.name].kind==='ship')?1.15:1)*(uHold(target)?1.15:1)*(s.reconUntil>s.time&&target.owner!==s.faction?.75:1)*(target.standardUntil>s.time&&target.formation==='Shielded'?1.15:1)*(target.radianceUntil>s.time?1.35:1)*((gearStats(target).armor||0)+(target.wildlifeArmor??catalog[target.name].armor)+(target.sam?5:0)+(target.name==='Gatotkaca'?8:0)+(target.owner==='Dwarves'&&catalog[target.name].range<2&&owned(s,'Runic Forge').length?3:0)+(target.name==='Arrow Tower'&&target.tier>1?6:0)+plate+attribute(target,'VIT')*.4)*(1-gearPenetration(source,target))*stance*(target.disruptedUntil>s.time?.8:1);
 target.hitAt=s.time;target.lastHit=amount;if(amount>=25)source.heavyAt=s.time;source.strikeAt=s.time;source.strikeX=target.x;source.strikeZ=target.z;
 const damage=Math.max(1,amount*(unit&&target.owner==='Spirits'&&!magical?.75:1)-armor*(target.corrodedUntil>s.time?.5:1)*(source.name==='Crossbowman'?.5:1));
 target.hp-=gateBossDamage(s,target,damage*rubbleCover(s,target,source,sourceRange>2||source.name==='Town Hall'));
 if(source.owner==='Fairies'&&unit){target.slow=2;if(rnd(s)<.15)target.charmed=1.5;}
 if(source.owner==='Demons'&&target.name.startsWith('Wooden'))target.burn=4;
 target.lastHit=Math.max(0,initialHP-target.hp);recordDamage(s,target,source.owner,target.lastHit);if(target.lastHit>0)afterGearHit(s,target,source,hostile);if(s.wave&&['wall','gate'].includes(catalog[target.name].kind))s.wave.mitigated+=Math.min(amount,armor);
 mirrorSpirit(s,target);
 if(['borin','morvath'].includes(target.bossId)&&distance(source,target)<2&&source.hp>0){
  source.hp-=target.lastHit*.25;if(target.bossId==='morvath')target.hp=Math.min(target.maxHP,target.hp+target.lastHit*.25);
  if(source.hp<=0)defeat(s,source,target);
 }
 if(target.hp<=0)defeat(s,target,source);
}
function mirrorSpirit(s,target){
 if(target.bossId==='aurelia'&&!target.mirrored&&target.hp<=target.maxHP*.5){
  target.hp=Math.max(1,target.hp);target.mirrored=true;target.phaseUntil=s.time+4;
  for(const side of [-1,1])spawn(s,'Wisp Scout',target.x+side,target.z,target.owner);
  for(const foe of s.units.filter(u=>hostile(s,target.owner,u.owner)&&distance(u,target)<5))hit(s,foe,32,target,true);
  return true;
 }
 return false;
}
function defeat(s,target,source){
 if(mirrorSpirit(s,target))return;
 if(catalog[target.name].kind==='unit')for(const lich of s.units.filter(u=>u.bossId==='morvath'&&distance(u,target)<=8))lich.souls=Math.min(6,(lich.souls||0)+1);
 if(s.grand?.targets.some(p=>p.id===target.id)){
  const required={9:['Iron Plated Eagle','Trained Oily Fiery Eagle','Wooden Wrights Brother Plane'],13:['Apache','Fighter Jet'],14:['Battleship']}[s.grand.id];
  if(required&&!required.includes(source.name)||s.grand.id===11){target.hp=1;return;}
 }
 if(target.crownAct===5&&target.bossPhase<3){
  target.hp=target.maxHP;
  target.hp-=gateBossDamage(s,target,target.maxHP);
  return;
 }
 if(target.owner!==source.owner&&target.name==='Town Hall')grievance(s,target.owner,source.owner,24,'Citadel sacked');
 if(target.owner===s.faction&&source.owner!==s.faction&&/Envoy|Diplomat/.test(target.name)){
  const c=court(s);(c.hostages[source.owner]??=[]).push(target.name);
 }
 combatAward(s,source,target);onGearKill(s,source);
 if(target.campId){const camp=s.camps?.find(c=>c.id===target.campId);if(camp)camp.lastAttacker=source.owner;}
 if(target.id===s.primaryHall)s.defeated=true;
 if(source.owner===s.faction&&target.owner!==s.faction)s.enemiesDefeated=(s.enemiesDefeated||0)+1;
 if(catalog[target.name].kind==='air'){s.air=s.air.filter(u=>u!==target);return;}
 if(catalog[target.name].kind==='ship'){sinkShip(s,target);return;}
 const unit=catalog[target.name].kind==='unit';
 if(target.judgedUntil>s.time){
  const judge=s.units.find(u=>u.id===target.judge);
  if(judge){s.rp+=25;for(const ally of s.units.filter(v=>v.owner===judge.owner&&distance(v,target)<=6)){const max=maxHealth(ally);ally.hp=Math.min(max,ally.hp+max*.25);}}
 }
 if(unit&&source.owner==='Undead Legion'&&target.owner!=='Undead Legion'&&s.units.some(v=>v.name==='Necromancer'&&v.owner===source.owner&&distance(v,target)<=6)&&rnd(s)<.25)spawn(s,'Skeleton Spearman',target.x,target.z,source.owner).expires=s.time+45;
 if(s.wave&&target.waveUnit)s.wave.kills++;
 if(target.hero&&target.owner===s.faction){const delay=60*(owned(s,'Tavern').length?.8:1)*Math.max(.2,1-.03*target.hero.allocated.VIT)*(s.tech.includes('Immortal Vanguard')?.6:1);s.fallenHeroes.push({unit:target,remaining:delay});}
 if(source.hero){grantHeroXP(s,source,unit?35:50);if(rank(source,'Relentless Momentum') && source.hero.readyAt>s.time)source.hero.readyAt=s.time+(source.hero.readyAt-s.time)*.75;}
 if(unit){if(target.scholar){const library=s.buildings.find(b=>b.id===target.scholar);if(library)library.scholars=Math.max(0,library.scholars-1);}s.units=s.units.filter(u=>u!==target);if(source.owner==='Demons'&&source.owner===s.faction){s.stock.G+=5;s.rp+=3;}}
 else{collapseWall(s,target);if(source.owner===s.faction&&target.owner!==s.faction&&target.name==='Town Hall'){const bonus=s.lead==='Oda Nobunaga'?1.5:1;s.stock.G+=40*bonus;s.rp+=20*bonus;}s.buildings=s.buildings.filter(b=>b!==target);for(const u of s.units){if(u.site===target.id)u.site=null;if(u.garrison===target.id)u.garrison=null;}for(const u of s.units)if(u.scholar===target.id){u.scholar=null;u.order='Idle';}refreshGrid(s);}
}
function updateUnit(s,u,dt){
 const trapped=s.buildings.some(b=>b.name==='Spike Moat'&&b.owner!==u.owner&&!b.ready&&distance(b,u)<.9);if(trapped)u.charge=0;
 const baseStats=tendingHunter(s,u)?{...catalog[u.name],attack:8,range:4}:catalog[u.name];
 const d=combatProfile(u,baseStats),maxHP=maxHealth(u);u.cool-=dt*volleyRate(s,u)*(u.volleyHaste>s.time?1.2:1)*spellHaste(s,u);if(u.rageUntil>s.time)u.slow=u.wolfSlow=u.grossUntil=u.charmed=0;u.slow=Math.max(0,u.slow-dt);
 if(u.owner==='Elves'&&[-1,0,1].some(dx=>[-1,0,1].some(dz=>s.terrain[(Math.round(u.z)+dz)*s.size+Math.round(u.x)+dx]==='forest')))u.hp=Math.min(maxHP,u.hp+2*dt);
 if(inCommanderAura(s,u,'Saladin'))u.hp=Math.min(maxHP,u.hp+4*dt);
 resolveOverlap(s,u);
 if(u.avatarUntil>s.time){u.stunnedUntil=0;u.slow=0;}if(u.stunnedUntil>s.time)return;
 if(u.charmed>0){u.charmed-=dt;u.order='Charmed';return;}
 if(u.owner==='Spirits'&&climate(s).weather==='Fog')u.hp=Math.min(maxHP,u.hp+dt*.4);
 if(u.owner===s.faction&&u.cool<=0&&!u.route.length&&s.commander?.includes('Field Medicine'))u.hp=Math.min(maxHP,u.hp+dt);
 if(u.scorchedUntil>s.time&&!(u.fireProof>s.time))u.hp=Math.max(1,u.hp-dt*2*(inCommanderAura(s,u,'Saladin')?.75:1));
 if(u.scholar)return;
 tacticalTick(s,u,dt,hostile);
 if(u.goal&&u.version!==s.navVersion)routeOrder(s,u,u.goal,f=>hostile(s,u.owner,f));
 const b=u.breach&&s.buildings.find(v=>v.id===u.breach);
 const candidates=u.hero&&u.name===admiral?[...s.units,...(s.fleet||[])]:s.units;
 const reach=weatherRange(s,u,d.range);
 const enemy=candidates.find(v=>!(v.hiddenUntil>s.time)&&hostile(s,u.owner,v.owner)&&distance(u,v)<=reach+.1&&!weatherHidden(s,v,u.owner)&&clearSegment(s,u.owner,u,v));
 const adjacentBuild=s.buildings.find(v=>hostile(s,u.owner,v.owner)&&(!['wall','gate'].includes(catalog[v.name].kind)||v.id===u.breach)&&cells(v).some(([x,z])=>distance(u,{x,z})<=1.25));
 const siegeTarget=u.name==='Armored Tank'&&s.buildings.find(v=>hostile(s,u.owner,v.owner)&&distance(u,v)<=d.range&&clearSegment(s,u.owner,u,v,[v.id]));
 const target=enemy||siegeTarget||(b&&!u.route.length?b:null)||adjacentBuild;
 if(!['Formation Move','Move','Clear Rubble'].includes(u.tactic?.kind)&&(u.tactic?.kind!=='Gather'||baseStats.attack===8&&u.tactic?.resource==='Tend')&&d.attack>0&&target&&(siegeTarget||!b||target!==b||cells(b).some(([x,z])=>distance(u,{x,z})<=1.25))){
  u.order=target.ready===undefined?'Engage':'ATTACK_STRUCTURE';
  if(u.cool<=0){const phase=s.time%120;const mod=u.owner==='Demons'&&s.buildings.some(v=>v.owner===target.owner&&distance(v,u)<6)?1.2:((u.owner==='Humans'||u.owner==='Elves')&&phase<60||u.owner==='Fairies'&&phase>=70)?1.12:1;
   if(u.hero&&u.name===admiral){admiralVolley(s,u,target,d.attack*mod,launch,hostile,v=>distance(u,v)<=d.range&&clearSegment(s,u.owner,u,v,[v.id]));}else if(u.name==='Armored Tank'||u.name==='Slinger'||/Archer|Crossbow|Mage|Warlock|Druid/.test(u.name)){launch(s,u,target,d.attack*mod,u.name);u.strikeAt=s.time;u.strikeX=target.x;u.strikeZ=target.z;}else hit(s,target,(d.attack+3*(u.hero?.allocated.STR||0))*mod,u,/Mage|Weaver|Warlock|Enchanter/.test(u.name));u.cool=d.period/(u.owner===s.faction&&s.tech.includes('Electro-Powered Reloaders')&&d.range>2?1.2:1)/(u.oathUntil>s.time?1.3:1)/(s.volleyUntil>s.time&&u.owner===s.faction&&d.range>2?2:1)/(1+.025*(u.hero?.allocated.AGI||0));}if(!(u.name==='Horse Archer'&&u.formation==='Loose'&&u.route.length))return;
 }
 if(u.route.length){u.order='Moving';advance(s,u,dt*spellMove(s,u)*(u.stampede||1),(u.wolfSlow>s.time?.8:1)*(u.grossUntil>s.time?.85:1)*(u.owner===s.faction&&s.commander?.includes('Trailcraft')?1.1:1)*((u.oathUntil>s.time?2:0)+(u.owner===s.faction&&u.formation&&s.battleStance==='Wind'?3:0)+d.speed*(u.hordeUntil>s.time&&/Horse|Knight|Rider|Lancer/.test(u.name)?1.25:1)+roadBonus(s,u)+(/Knight|Horse Archer|Lancer|Rider|Noyan|Guan Yu|Mars/.test(u.name)&&s.units.some(h=>h.name==='Guan Yu'&&h.owner===u.owner&&distance(h,u)<=6)?1.5:0)+(u.windUntil>s.time?3:0)+.08*(u.hero?.allocated.AGI||0))*(u.owner===s.faction&&owned(s,'Caravan Stables').length&&/Knight|Horse Archer|Lancer|Rider|Noyan|Guan Yu|Mars/.test(u.name)?1.15:1)*(trapped?.55:1)*(u.slow?.7:1)*(u.wingedUntil>s.time?1.45:1)*(formations[u.formation]?.speed||1)*(u.owner===s.faction&&s.tech.includes('Mechanized Logistics')?1.2:1));}
 else if(u.goal&&!b){u.order=u.site?'Building':'Holding';}
}
function tickBossTrait(s,b,dt){
 if(b.bossId==='aurelia'){mirrorSpirit(s,b);return;}
 const fury=Math.floor(20*Math.max(0,1-b.hp/b.maxHP))*.02;
 if(b.bossId==='malakor')b.cool-=dt*fury;
 if(s.time<b.traitAt)return;
 const foes=s.units.filter(u=>hostile(s,b.owner,u.owner)&&u.hp>0&&distance(u,b)<=12).sort((a,c)=>distance(a,b)-distance(c,b));
 const blast=(center,radius,power)=>{for(const u of foes.filter(u=>distance(center,u)<=radius))hit(s,u,power,b,true);};
 switch(b.bossId){
 case 'korvin':
  if(foes.length)blast(foes[0],2.5,65);
  for(const ally of s.units.filter(u=>u.owner===b.owner&&distance(b,u)<6)){ally.shield=Math.max(ally.shield||0,50);ally.aegisUntil=s.time+12;}
  b.traitAt=s.time+20;break;
 case 'batu':
  if(s.buildings.some(o=>o.name==='Spike Moat'&&o.owner!==b.owner&&distance(o,b)<1.5)){b.stampede=1;b.traitAt=s.time+12;break;}
  b.formation='Wedge';b.stampede=Math.min(2,(b.stampede||1)+.1);
  for(const u of foes.filter(u=>distance(b,u)<3&&u.formation!=='Shielded'))hit(s,u,u.formation==='Loose'?65:32,b);
  b.traitAt=s.time+12;break;
 case 'borin':
  if(foes.length){const x=Math.round(b.x)+1,z=Math.round(b.z);if(!s.navgrid[x+','+z])structure(s,'Stone Ballista',x,z,b.owner);}
  b.traitAt=s.time+20;break;
 case 'morvath':
  for(let i=0;i<(b.souls||0);i++)spawn(s,'Skeleton Spearman',b.x+(i%3)-1,b.z+1+Math.floor(i/3),b.owner);
  b.souls=0;b.traitAt=s.time+15;break;
 case 'ignis':
  b.airborne=!b.airborne;if(foes.length)blast(b.airborne?foes[0]:b,b.airborne?2:4,55);
  b.traitAt=s.time+8;break;
 case 'malakor':
  blast(b,2.5*(1+fury),32);s.fireZones.push({id:s.next++,x:b.x,z:b.z,start:s.time,end:s.time+6,owner:b.owner});
  b.traitAt=s.time+4;break;
 }
}
export function tick(s,dt){
 if(s.victory||s.defeated||dt<=0)return;
 const home=s.buildings.find(b=>s.primaryHall?b.id===s.primaryHall:b.owner===s.faction&&b.name==='Town Hall');
 if(!home||home.hp<=0){s.defeated=true;return;}
 const previousCulture=s.culture;
 if(Math.floor(s.time+dt)!==Math.floor(s.time))checkEurekas(s);
 s.time+=dt;equipmentBurn(s,dt,defeat);spellTick(s,dt,hostile,defeat);industryTick(s,dt);guardianTick(s,dt,hit,spawn,grantHeroXP);supportTick(s,dt);diplomacyTick(s,dt);airTick(s,dt,hostile,defeat);eventTick(s);navyTick(s,dt,hostile,hit,spawn);finishRoads(s);updateTrade(s,dt);updateShots(s,hit);updateSurvival(s,spawn,grantHeroXP);
 for(const boss of [...s.units,...s.fleet].filter(u=>u.bossId))tickBossTrait(s,boss,dt);
 if(s.grand)tickStage(s,spawn);
 else if(s.saga)tickCrownCampaign(s,spawn,hostile);
 else if(s.mode==='Campaign'){
  foothills(s,spawn,hostile);escortMission(s,spawn,hostile);
  s.nextBoss??=240;
  if(!(s.mission&&s.era===1)&&s.time>=s.nextBoss){
   s.nextBoss=s.time+240;
   const base=s.buildings.find(b=>b.name==='Town Hall'&&s.treaties[b.owner]==='War');
   const hall=own(s,'hall')[0];
   if(base&&hall){
    const pos=[[0,1],[1,0],[0,-1],[-1,0]].map(([dx,dz])=>({x:base.x+dx,z:base.z+dz})).find(p=>clearSegment(s,base.owner,p,p)&&s.units.every(u=>distance(u,p)>.5));
    if(pos){const type=Object.values(catalog).find(d=>d.kind==='unit'&&d.owner===base.owner);const boss=spawn(s,type.name,pos.x,pos.z,base.owner);
     boss.hp*=3;boss.boss=true;s.bossUntil=s.time+30;routeOrder(s,boss,{x:hall.x,z:hall.z+1},f=>hostile(s,boss.owner,f));log(s,'Boss wave approaching');}
   }
  }
 }
 if(s.scenario)tickScenario(s,spawn,hostile);
 s.ageLeft=Math.max(0,s.ageLeft-dt);if(!s.ageLeft)s.age='Normal';
 tickFood(s,dt,spawn);
 s.happiness=townHappiness(s);
 const morale=mood(s.happiness).output,bonus=s.age==='Golden'?1.25:1;
 for(const b of [...s.buildings]){
  const d=catalog[b.name],mine=b.owner===s.faction;
  if(b.upgradeLeft>0){b.upgradeLeft=Math.max(0,b.upgradeLeft-dt);if(!b.upgradeLeft){b.tier=(b.tier||1)+1;b.hp+=430;b.maxHP=(b.maxHP||catalog[b.name].hp)+430;}continue;}
  if(b.burn>0){b.burn-=dt;b.hp-=3*dt;if(b.hp<=0){hit(s,b,1,b,true);continue;}}
  if(b.ready>0){
   if(s.mode==='Campaign'&&b.owner===s.faction){
    let worker=s.units.find(u=>u.site===b.id);
    if(!worker){worker=s.units.find(u=>u.owner===s.faction&&!u.hero&&!u.site&&!u.scholar&&!u.garrison&&!u.young);if(worker){const p=[[0,1],[1,0],[-1,0],[0,-1]].map(([dx,dz])=>({x:b.x+dx,z:b.z+dz})).find(p=>path(s,worker.owner,worker,p));if(p){worker.site=b.id;order(s,worker,p.x,p.z);}}}
    if(!worker||!cells(b).some(([x,z])=>distance(worker,{x,z})<=1.3))continue;
   }
   b.ready=Math.max(0,b.ready-dt*(d.kind==='mine'&&s.units.some(u=>u.name==='Prospector'&&u.site===b.id)?1/.75:1)*(leads(s,'Zhuge Liang',b.owner)&&['siege','airfield'].includes(d.kind)?1/.8:1)*(leads(s,'Shivaji Bhonsle',b.owner)&&nearCoast(s,b)&&['Arrow Tower','Fortress','Sea Fortress'].includes(b.name)?1/.7:1)*(s.units.some(h=>h.owner===b.owner&&h.name==='Gilgamesh')&&['gate','wall','wonder'].includes(catalog[b.name].kind)?1/.7:1)/(b.owner===s.faction&&s.tech.includes('Feudal Guilds')?.85:1));if(b.ready===0){if(b.name==='Trading Outpost'&&b.owner===s.faction)s.tradeUnlocked=true;for(const u of s.units)if(u.site===b.id)u.site=null;refreshGrid(s);}if(b.ready===0&&b.owner===s.faction&&catalog[b.name].kind==='wonder'){s.score+=10;log(s,b.name+' completed');}continue;}
  if(mine){
   if(d.kind==='hall'){s.stock.T+=dt*.9*morale*(s.tech.includes('Foraging & Axes')?1.25:1);s.stock.S+=dt*.6*morale*(own(s,'workshop').length?1.25:1);s.stock.G+=dt*({None:0,Low:.35,Normal:.7,Heavy:1.3}[s.tax])*bonus*commanderYield(s,b,'G');}
   if(b.name==='Grand Bazaar')accrue(s,b,'G',4*dt*morale);
   if(b.name==='Stone Quarry')accrue(s,b,'S',3.5*dt*morale*commanderYield(s,b,'S'));
   if(['Sawmill','Lumber Camp'].includes(b.name))accrue(s,b,'T',.3*dt*morale*commanderYield(s,b,'T'));
   if(d.kind==='husbandry'){
    const rates=farmYield(s,b);
    for(const [k,rate] of Object.entries(rates))accrue(s,b,k,rate*dt*morale);
    if(rates.F&&b.name==='Cow Farm')s.leather=(s.leather||0)+dt*.1*morale;
   }
   if(d.kind==='mine'){
    const metal=minerals[d.metal];
    const rate=s.era===1 ? metal.basicYield ?? metal.yield : metal.yield;
    const v=deposit(s,d,b.x,b.z);if(v){const base=b.name==='Aluminium Bauxite Refinery'&&b.poweredGrid?4.5:d.rate??rate;const amount=Math.min(v.remaining??1500,base*dt*(built(s,'Metallurgy Alloy Foundry')?1.2:1)*(b.poweredGrid&&b.name!=='Aluminium Bauxite Refinery'?1.25:1));accrue(s,b,d.metal,amount*morale);v.remaining=(v.remaining??1500)-amount;}
   }
   if(b.name==='Iron Smeltery')accrue(s,b,'I',2.5*dt*morale*(s.buildings.some(p=>p.owner===b.owner&&!p.ready&&p.name==='Coal Pit & Coking Plant'&&distance(p,b)<=6)?1.2:1));
   if(b.name==='Tavern'&&s.time>=(b.nextQuest??180)){b.nextQuest=s.time+180;s.innQuest=true;s.news='Royal Inn · return a Traveler to earn 30 Gold';}
   if(b.name==='Boneyard Crypt'){b.growth+=dt;if(b.growth>=60){b.growth=0;spawn(s,'Skeleton Spearman',b.x,b.z+1,b.owner).expires=s.time+90;}}
   if(b.name==='Hoard Vault')s.stock.G+=dt*s.stock.G*.0002;
   if(b.name==='Apothecary')for(const u of s.units.filter(u=>u.owner===b.owner&&distance(u,b)<=8&&!(u.hitAt+6>s.time)))u.hp=Math.min(maxHealth(u),u.hp+8*dt);
   if(d.kind==='farm')accrue(s,b,'F',(owned(s,'Windmill & Granary').some(m=>distance(m,b)<=7)?1.35:1)*(s.crisis==='The Great Blight'&&s.crisisUntil>s.time?.5:1)*dt*.3*(s.commander?.includes('Stewardship')?1.1:1)*(s.tech.includes('Crop Rotation')?1.3:1)*(s.tech.includes('Foraging & Axes')?1.25:1)*(s.faction==='Demons'?.75:1)*morale);
   s.culture+=dt*(d.culture||0)*(s.tech.includes('Global Broadcast')?1.35:1);
   const researchYield=dt*(b.poweredGrid?1.25:1)*(s.tech.includes('Faster RP Generation')?1.15:1)*(b.name==='Research Center'?4:researchOutput(s,b))*(s.lead==='Zhuge Liang'&&(d.culture||b.name==='Library')?1.25:1)*(s.commander?.includes('Scholarship')?1.1:1)*morale*bonus*(s.policies.Civic==='Scholarly Patronage'?1.3:1)*(s.relics.includes('Aether Crown')?1.1:1);
   if(d.kind==='hall')s.rp+=researchYield;else accrue(s,b,'RP',researchYield);
   productionTick(s,b,dt);
   if(d.kind==='den'&&own(s,'hall').length&&s.units.some(u=>u.owner===s.faction&&!u.young)){
    b.growth+=dt*morale;const pop=s.units.filter(u=>u.owner===s.faction).length;
    if(b.growth>=30&&pop<own(s,'hall').length*6+own(s,'den').length*4+own(s,'hut').length*3+owned(s,'Windmill & Granary').length*12+(s.tech.includes('Mechanized Logistics')?30:0)&&pay(s,{F:10})){
     const pos=[[0,1],[0,-1],[1,0],[-1,0]].map(([x,z])=>({x:b.x+x,z:b.z+z})).find(p=>clearSegment(s,s.faction,p,p));
     if(pos){spawn(s,'Goblin Raider',pos.x,pos.z,s.faction).young=s.time+45;b.growth=0;}else s.stock.F+=10;
    }
   }
  }
  if(['Electrical Tower','Concussion Tower','Flame Spire','Wind Spire','Healing Spire'].includes(b.name)){
   b.cool-=dt;if(b.cool<=0){const targets=[...s.units,...s.air].filter(v=>v.hp>0&&(b.name==='Healing Spire'?v.owner===b.owner&&v.hp<catalog[v.name].hp:hostile(s,b.owner,v.owner))&&distance(v,b)<=d.range).sort((a,c)=>distance(a,b)-distance(c,b));
    if(targets.length){const first=targets[0],splash=b.name==='Concussion Tower',chain=['Electrical Tower','Wind Spire'].includes(b.name);const victims=splash?targets.filter(v=>distance(first,v)<=2.5):targets.slice(0,chain?3:1);b.arcTargets=victims.map(v=>({x:v.x,z:v.z}));for(const v of victims){if(b.name==='Healing Spire')v.hp=Math.min(catalog[v.name].hp,v.hp+34);else hit(s,v,d.attack*(chain&&(catalog[v.name].kind==='air'||catalog[v.name].armor>=8)?1.3:1),b,true);if(splash)v.stunnedUntil=s.time+1.5;}b.firedAt=s.time;b.aimX=first.x;b.aimZ=first.z;b.cool=d.period;}}
   continue;
  }
  if(b.name==='Spike Moat'&&mine&&s.tech.includes('Magnetic Mine Traps'))for(const v of s.units)if(hostile(s,b.owner,v.owner)&&distance(v,b)<1.2)v.stunnedUntil=Math.max(v.stunnedUntil||0,s.time+.3);
  if(b.name==='Town Hall'){
   b.cool-=dt;if(b.cool<=0){const townReach=weatherRange(s,b,9);const target=s.units.filter(u=>u.hp>0&&hostile(s,b.owner,u.owner)&&distance(b,u)<=townReach&&!weatherHidden(s,u,b.owner)&&clearSegment(s,b.owner,b,u,[b.id])).sort((a,c)=>distance(a,b)-distance(c,b))[0];
    if(target){const tier=b.owner===s.faction?s.era:1,count=tier>=3?2:1;for(let i=0;i<count;i++)launch(s,b,target,[5,9,16,24,36][tier-1]/count,b.name,i);b.cool=1;b.firedAt=s.lastDamageTime=s.time;b.aimX=target.x;b.aimZ=target.z;}}
  }
  if(d.attack){b.cool-=dt*volleyRate(s,b);if(b.cool>0)continue;
   const reach=weatherRange(s,b,b.name==='Arrow Tower'&&b.tier>1?10:d.range)*tailwindRange(s,b,d.kind)*(mine&&s.policies.Military==='Border Vigilance'?1.2:1);
   const candidates=b.name==='Stone Catapult'?[...s.buildings,...s.units]:s.units;
   const enemy=candidates.find(u=>hostile(s,b.owner,u.owner)&&distance(u,b)<=reach&&!weatherHidden(s,u,b.owner)&&clearSegment(s,b.owner,b,u,[b.id,u.id])&&(b.name!=='Stone Catapult'||distance(u,b)>=3.5));
   if(enemy){const victims=b.name==='Stone Catapult'?candidates.filter(u=>hostile(s,b.owner,u.owner)&&distance(u,enemy)<=2.6):[enemy];
    const crew=s.units.filter(u=>u.garrison===b.id&&distance(u,b)<1.6).length;
    if(['Fortress','Arrow Tower','Stone Ballista','Stone Catapult'].includes(b.name)){
     const targets=candidates.filter(u=>(b.name!=='Stone Catapult'||distance(u,b)>=3.5)&&hostile(s,b.owner,u.owner)&&distance(u,b)<=reach&&!weatherHidden(s,u,b.owner)&&clearSegment(s,b.owner,b,u,[b.id,u.id])).sort((a,c)=>distance(a,b)-distance(c,b));
     const count=b.name==='Fortress'?4:b.name==='Arrow Tower'?1+(s.boons?.arrows||0):1;
     b.archerTargets=[];
     const damage=(b.name==='Arrow Tower'&&b.tier>1?(b.tier===3?32:26):d.attack)+crew*4;
     for(let i=0;i<count;i++){
      const target=targets[i%targets.length];
      b.archerTargets.push(target.id);
      launch(s,b,target,damage,b.name,i);
     }
     b.firedAt=s.time;
     b.aimX=enemy.x;b.aimZ=enemy.z;
    }else for(const v of victims)hit(s,v,d.attack+crew*4,b);
    if(d.kind==='siege'){cue(s,b.name.includes('Catapult')?'catapult':'ballista');if(b.name.includes('Catapult'))cue(s,'impact');}
    b.cool=d.period/(s.volleyUntil>s.time&&b.name==='Arrow Tower'&&b.owner===s.faction?2:1)*(hasDeployed(s,b.owner,['King Arthur'])&&d.kind==='tower'?1/1.2:1);}
  }
 }
 s.units=s.units.filter(u=>!u.expires || u.expires>s.time);
 projectSquads(s,dt);
 for(const u of [...s.units]){const old={x:u.x,z:u.z};if(u.young&&s.time>=u.young)delete u.young;if(u.campId)continue;if(u.hp>0&&!u.young)updateUnit(s,u,dt);if(u.hp>0){const before=u.charge||0,still=u.still||0;trackCharge(u,old,dt,catalog[u.name].speed);if(inCommanderAura(s,u,'Takeda Shingen')&&isMounted(u)&&u.charge>before)u.charge=Math.min(4,before+(u.charge-before)*1.35);
 if(before<4&&u.charge>=4)cue(s,'charge');if(u.formation==='Shielded'&&still<1.5&&u.still>=1.5)cue(s,'brace');separate(s,u,dt);}}
 s.pressure+=dt;if(s.pressure>=35){s.pressure=0;const hall=own(s,'hall')[0];
  for(const base of s.buildings.filter(b=>b.owner!==s.faction&&b.name==='Town Hall')){
   const f=base.owner,near=s.units.filter(u=>u.owner===f),player=s.units.filter(u=>u.owner===s.faction).length;
   if(s.treaties[f]==='War'&&s.air.some(u=>u.owner===s.faction)&&s.air.filter(u=>u.owner===f).length<2){
    const name=hangars[s.era-1];let field=s.buildings.find(b=>b.owner===f&&b.name===name);
    if(!field){const spot=[[-2,0],[0,2],[0,-2],[2,0]].map(([dx,dz])=>({x:base.x+dx,z:base.z+dz})).find(p=>clearSegment(s,f,p,p)&&s.units.every(v=>distance(v,p)>.7));if(spot)field=structure(s,name,spot.x,spot.z,f);}
    if(field&&!field.ready&&field.hp>0){const type=['Hawk','Bronze Plated Eagle','Iron Plated Eagle','Iron Plane','Fighter Jet'][s.era-1];recruitAir(s,type,field,f);if(hall)s.air.at(-1).goal={x:hall.x,z:hall.z};}
   }
   if(f==='Elves'&&s.forestFeud)s.treaties[f]='War';
   if(s.treaties[f]==='Neutral'){
    if(f==='Steppe Nomads'&&s.caravans.some(c=>c.cargo&&!c.escorts.length)&&s.stock.G<100)s.treaties[f]='War';
    if(f==='Draconic Order'){if(s.stock.G>=250||own(s,'wonder').length||s.units.some(u=>u.hero))s.relations[f]=Math.min(100,s.relations[f]+5);else if(!s.tribute){s.tribute=true;log(s,'Scaled Dominion demands 25 Gold tribute');}}
    if(f==='Dwarves'&&!s.dwarfGrudge&&own(s,'wall').length)s.relations[f]=Math.min(100,s.relations[f]+3);
    if(f==='Demons'&&near.length>=player)s.treaties[f]='War';
    if(f==='Fairies'&&s.tax==='Heavy')s.relations[f]-=8;
    if(f==='Spirits'&&own(s,'library').length)s.relations[f]=Math.min(100,s.relations[f]+4);
   }
   if(!(s.mission&&s.era===1)&&!s.wave&&s.treaties[f]==='War'&&near.length<Math.min(s.era+1,5)){
    const roster=Object.values(catalog).filter(d=>d.owner===f&&d.kind==='unit'&&d.era<=s.era&&d.name!=='Gatherer');
    const p=[[0,-1],[1,0],[-1,0],[0,1]].map(([x,z])=>({x:base.x+x,z:base.z+z})).find(p=>clearSegment(s,f,p,p)&&!s.units.some(u=>distance(u,p)<.7));
    if(p&&roster.length)spawn(s,roster.at(-1).name,p.x,p.z,f);
   }
  }
  if(hall&&!s.seaMap)for(const u of s.units.filter(v=>hostile(s,v.owner,s.faction)))routeOrder(s,u,{x:hall.x,z:hall.z+1},f=>hostile(s,u.owner,f));
 }
 s.score+=Math.floor(s.culture/100)-Math.floor(previousCulture/100);
 governance(s,dt);
 for(const u of s.travelers)if(u.hp<100&&own(s,'hall').length&&!s.trips.some(t=>t.traveler===u.id))u.hp=Math.min(100,u.hp+dt);
 for(const quest of s.heroQuests.filter(q=>q.end<=s.time)){
  const hero=quest.unit;
  resolveOverlap(s,hero);hero.route=[];hero.goal=null;s.units.push(hero);
  if(rnd(s)<.95){awardGear(s,3);awardGear(s,4);if(!s.relics.includes('Mythic Laurel'))s.relics.push('Mythic Laurel');grantHeroXP(s,hero,150);log(s,hero.name+' returned with Mythic Laurel');}
  else log(s,hero.name+' returned from a failed mythic expedition');
 }
 s.heroQuests=s.heroQuests.filter(q=>q.end>s.time);
 returns(s);reviveHeroes(s,dt);fundResearch(s);
}

