import {chooseCrownEnding,investigateSylvanis,redeemSylvanis} from '../modes/campaign/CrownCampaign.ts';
import {spy,negotiate,minorDeal} from '../sim/DiplomacyEngine.ts';
import {castBound,marry,heir,appoint} from '../sim/DynastySystem.ts';
import {deployCallIn} from './sim.js';
import {directive,startRubbleClear} from '../sim/TacticalOrders.ts';
import {evolve} from '../sim/IndustrySystem.ts';
import {chooseLeader} from '../sim/CommandSystem.ts';
import {acquireGear} from '../sim/EquipmentSystem.ts';
import {recruitAir,flyTo,airlift} from '../sim/AirNavLayer.ts';
import {smeltBronze} from '../sim/MapGenerator.ts';
import {launchShip,shipCommand,steer,voyage} from '../sim/NavalSystem.ts';
import {resolveStory} from '../sim/RandomEventSystem.ts';
import {hireEscort,exchange,dispatchRoute,escort,purchase} from '../sim/TradeSystem.ts';
import {roadPlan} from '../sim/RoadSystem.ts';
import {skipPrep,chooseBoon,future} from '../modes/Survival.ts';
import {formSquad} from './formations.js';
import {summonHero,allocate,respec,learn,capstone} from './heroes.js';
import {relocateCamp,emergencyCharter,serviceBuilding,activate,place,order,research,cancelResearch,nextEra,scholar,train,dispatch,resolveAmbush,pact} from './sim.js';
import {march} from './formations.js';
import {brew,castSpell,upgradeFactory} from '../sim/SpellSystem.ts';
import {spawn} from './sim.js';
import {newHeroProgress} from './heroes.js';
import {catalog} from './catalog.js';
import {clearRubble} from '../sim/RubbleSystem.ts';
import {learn as learnHouseSkill,bindSkill} from '../sim/DynastySystem.ts';
import {ruler,court} from '../sim/DiplomacyEngine.ts';
import {createReplay,encodeReplay,decodeReplay} from '../sim/ReplayManager.ts';

function issueTactic(s,u,cmd,p){
  const kind=catalog[u.name].kind;
  if(kind==='unit')return directive(s,u,cmd,p);
  if(u.trade||u.expedition||cmd==='Gather')return;
  u.tactic={kind:cmd,goal:p,home:{x:Math.round(u.x),z:Math.round(u.z)}};
  if(kind==='air'){
    if(p)flyTo(s,u,p.x,p.z);
    else {u.goal=null;u.station={x:u.x,z:u.z};}
  }
  if(kind==='ship'){if(p)steer(s,u,p);else u.route=[];}
}
function commandSelection(s,ids,cmd,p,resource){
 const byId=new Map([...s.units,...s.fleet,...s.air].filter(u=>u.owner===s.faction&&u.hp>0).map(u=>[u.id,u]));
 const list=ids.map(id=>byId.get(id)).filter(Boolean);
 if(!p){
   for(const u of list)if(cmd==='Gather')directive(s,u,cmd,null,resource);else issueTactic(s,u,cmd);
   return;
 }
 const land=list.filter(u=>catalog[u.name].kind==='unit');
 if(cmd==='Move'&&land.length>=15&&!s.squads.some(q=>land.every(u=>q.members.includes(u.id))))
   formSquad(s,land[0],'Column',land.map(u=>u.id));
 const squads=s.squads.filter(q=>q.members.length&&q.members.every(id=>ids.includes(id)));
 for(const q of squads)march(s,q,p.x,p.z);
 for(const u of list){
   if(cmd==='Move'&&squads.some(q=>q.members.includes(u.id)))u.tactic={kind:'Formation Move'};
   else issueTactic(s,u,cmd,p);
 }
}
function rotateBuilding(s,angle){s.buildings.at(-1).rotation=angle;}

function paintTerrain(s,x,z,tile){
 if(s.mode!=='Sandbox'||!['grass','forest','stone','iron','water'].includes(tile))return;
 clearRubble(s,x,z);s.terrain[z*s.size+x]=tile;s.navVersion++;
}
function tribute(s){
 if(s.tribute&&s.stock.G>=25){s.stock.G-=25;s.tribute=false;s.relations['Draconic Order']=Math.min(100,s.relations['Draconic Order']+15);return 'Tribute accepted';}
}
function boost(s,id){
 const b=s.buildings.find(b=>b.id===id&&b.owner===s.faction);
 if(!b||s.stock.G<10||!(b.ready>0||b.upgradeLeft>0||s.projects.length))return 'Requires 10 Gold';
 s.stock.G-=10;
 if(b.ready>0)b.ready=Math.max(.01,b.ready-5);
 else if(b.upgradeLeft>0)b.upgradeLeft=Math.max(.01,b.upgradeLeft-5);
 else s.rp+=5;
 return 'Boost applied';
}
function reparations(s,f){
 if(!ruler(s,f).ultimatum||s.stock.G<40)return;
 s.stock.G-=40;ruler(s,f).ultimatum=false;court(s).ledger=court(s).ledger.filter(g=>!(g.injured===f&&g.offender===s.faction));return 'Reparations paid';
}
function policy(s,key,value){
 if(['tax','rations','eventFrequency','tradeQuantity'].includes(key))s[key]=value;
 else if(['Economic','Military','Civic'].includes(key))s.policies[key]=value;
}
function talent(s,v){
 s.commander??=[];
 if(['Stewardship','Scholarship','Field Medicine','Trailcraft'].includes(v)&&!s.commander.includes(v)&&s.commander.length<s.era-1)s.commander.push(v);
}
const handlers={
  boost,tribute,reparations,talent,policy,paintTerrain,
  stageTwo(s){s.stageVictory=false;s.era=2;},
  discover(s,name,owner){for(const n of [name,owner])if(!s.seen.includes(n))s.seen.push(n);},
  houseSkill:(_s,u,id)=>learnHouseSkill(u,id),bindSkill:(_s,u,id,slot)=>bindSkill(u,id,slot),
  acquireGear,activate,airlift,allocate,appoint,brew,cancelResearch,
  capstone,castBound,castSpell,chooseBoon,chooseCrownEnding,chooseLeader,deployCallIn,
  directive,dispatch,dispatchRoute,emergencyCharter,escort,evolve,exchange,
  flyTo,formSquad,commandSelection,future,heir,hireEscort,investigateSylvanis,
  issueTactic,launchShip,learn,march,marry,minorDeal,negotiate,
  nextEra,order,pact,place,purchase,recruitAir,redeemSylvanis,
  relocateCamp,research,resolveAmbush,resolveStory,respec,roadPlan,rotateBuilding,
  scholar,serviceBuilding,shipCommand,skipPrep,smeltBronze,spy,startRubbleClear,
  steer,summonHero,train,upgradeFactory,voyage
};
const references=['units','air','fleet','buildings','squads'];
const callbacks=[spawn,newHeroProgress];
let active=null;

export function startRecording(state,clock){
  if(typeof state.replayLog==='string'){
    try{
      const replay=decodeReplay(state.replayLog);
      active={state,clock,replay};clock.tick=replay.duration;delete state.replayLog;return;
    }catch{delete state.replayLog;}
  }
  active=state.time===0&&Number.isInteger(state.startOptions?.initialSeed)
    ? {state,clock,replay:createReplay({...state.startOptions,eventFrequency:state.eventFrequency})}:null;
}
export function currentRecording(){
  if(!active)return null;
  active.replay.duration=active.clock.tick;
  return active.replay;
}
export function recordForSave(state){
  const replay=active?.state===state&&currentRecording();
  return replay?{...state,replayLog:encodeReplay(replay)}:state;
}
function pack(state,arg){
  if(arg===undefined)return {$unset:true};
  if(typeof arg==='function')return {$callback:callbacks.indexOf(arg)};
  if(arg&&typeof arg==='object'&&!Array.isArray(arg)){
    for(const key of references){
      if((arg.id||key==='squads')&&state[key]?.includes(arg))
        return {$ref:key,id:key==='squads'?arg.members[0]:arg.id};
    }
  }
  return structuredClone(arg);
}
function unpack(state,arg){
  if(arg?.$unset)return undefined;
  if(arg&&Object.hasOwn(arg,'$callback'))return callbacks[arg.$callback];
  if(references.includes(arg?.$ref))
    return state[arg.$ref].find(item=>(arg.$ref==='squads'?item.members[0]:item.id)===arg.id);
  return arg;
}
export function replayCommand(state,{commandType,payload}){
  if(!Object.hasOwn(handlers,commandType)||!Array.isArray(payload))throw Error('Unknown replay order');
  return handlers[commandType](state,...payload.map(arg=>unpack(state,arg)));
}
export const commands=Object.fromEntries(Object.entries(handlers).map(([name,handle])=>[
  name,(state,...args)=>{
    if(active?.state===state&&!(name==='place'&&args[3])&&!(name==='roadPlan'&&!args[2])){
      active.replay.commands.push({tick:active.clock.tick,playerId:0,commandType:name,payload:args.map(arg=>pack(state,arg))});
    }
    return handle(state,...args);
  }
]));
