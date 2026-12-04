import assert from 'node:assert/strict';
import {newGame,place,tick} from '../src/kingdoms/sim.js';
import {MatchClock,STEP_SECONDS,createReplay,decodeReplay,encodeReplay,ReplayPlayer} from '../src/sim/ReplayManager.ts';

const options={initialSeed:421,mode:'Sandbox',free:true,size:24,opponents:0,neutralDensity:'Off'};
const live=newGame(options);
const replay=createReplay(live.startOptions);
const clock=new MatchClock();
const execute=(s,c)=>assert.match(place(s,...c.payload),/placed$/);
for(let frame=0;frame<600;frame++){
  if([0,150,450].includes(frame)){
    const command={tick:clock.tick,playerId:0,commandType:'place',payload:['Wooden Wall',10+frame/150,12]};
    replay.commands.push(command);
    execute(live,command);
  }
  clock.advance(1/60,()=>{tick(live,STEP_SECONDS);});
}
assert.equal(clock.tick,200);
replay.duration=clock.tick;
const decoded=decodeReplay(encodeReplay(replay));
assert.deepEqual(decoded,replay);
const player=new ReplayPlayer(decoded,newGame,execute,tick);
player.seek(200);
assert.deepEqual(player.state,live);
player.seek(25);
player.seek(200);
assert.deepEqual(player.state,live);
clock.reset();
clock.advance(1,()=>false);
assert.equal(clock.tick,1);
assert.equal(clock.remainder,0);
for(let i=0;i<3600;i++)replay.commands.push({tick:201+i*9,playerId:0,commandType:'order',payload:[17,i%24,9]});
replay.duration=36000;
assert(Buffer.byteLength(encodeReplay(replay))<250000);
console.log('Fixed-step replay round trip, rewind, equal live state and 30-minute input log size passed.');
import {commands,currentRecording,replayCommand,startRecording,recordForSave} from '../src/kingdoms/MatchCommands.js';

const match=newGame({...options,size:18,initialSeed:291,weatherMode:'Dynamic'});
const recordingClock=new MatchClock();
startRecording(match,recordingClock);
const selection=match.units.filter(u=>u.owner===match.faction).map(u=>u.id);
for(let step=0;step<36000;step++){
  if(step%10===0){
    const to={x:4+(step/10)%9,z:8+Math.floor(step/90)%4};
    commands.commandSelection(match,selection,'Move',to);
  }
  recordingClock.advance(STEP_SECONDS,()=>{tick(match,STEP_SECONDS);});
}
const portable=encodeReplay(currentRecording());
const full=new ReplayPlayer(decodeReplay(portable),newGame,replayCommand,tick);
full.seek(36000);
assert.deepEqual(full.state,match);
assert(Buffer.byteLength(portable)<250000);
const saved=recordForSave(match);
startRecording(saved,new MatchClock());
assert.equal(currentRecording().duration,36000);
assert.equal(currentRecording().commands.length,3600);
console.log('30 minutes and 3,600 real formation orders replayed with identical world state in '+Buffer.byteLength(portable)+' bytes.');
