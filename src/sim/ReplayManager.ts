export const STEP_SECONDS = 1 / 20;

/** Retain fractional simulation time between render frames. */
export class MatchClock {
  tick = 0;
  remainder = 0;

  reset() {
    this.tick = 0;
    this.remainder = 0;
  }

  advance(seconds:number, step:()=>boolean|void) {
    if (!Number.isFinite(seconds) || seconds <= 0) return;
    this.remainder += seconds;
    while (this.remainder + 1e-10 >= STEP_SECONDS) {
      this.remainder = Math.max(0, this.remainder - STEP_SECONDS);
      this.tick++;
      if (step() === false) {
        this.remainder = 0;
        break;
      }
    }
  }
}

export type ReplayCommand = {tick:number; playerId:number; commandType:string; payload:unknown};
export type MatchReplay = {
  format:'kingdoms.replay.1';
  options:Record<string,unknown>;
  duration:number;
  commands:ReplayCommand[];
};

export function createReplay(options:Record<string,unknown>):MatchReplay {
  return {format:'kingdoms.replay.1',options:structuredClone(options),duration:0,commands:[]};
}

/** Dictionary and delta encoding keep repeated orders small in a portable JSON file. */
export function encodeReplay(replay:MatchReplay) {
  const dictionary = [...new Set(replay.commands.map(command=>command.commandType))];
  const selections:number[][]=[];
  const groups=new Map<string,number>();
  let previous = 0;
  const commands = replay.commands.map(({tick,playerId,commandType,payload})=>{
    let args=payload;
    if(commandType==='commandSelection'&&Array.isArray(payload)&&Array.isArray(payload[0])){
      const key=payload[0].join(',');
      if(!groups.has(key)){groups.set(key,selections.length);selections.push(payload[0]);}
      args=[groups.get(key),...payload.slice(1)];
    }
    const row = [tick-previous,playerId,dictionary.indexOf(commandType),args];
    previous = tick;
    return row;
  });
  return JSON.stringify([replay.format,replay.options,replay.duration,dictionary,commands,selections]);
}

export function decodeReplay(raw:string):MatchReplay {
  if (raw.length>5_000_000) throw Error('Replay exceeds the import limit.');
  const [format,options,duration,dictionary,rows,selections=[]] = JSON.parse(raw);
  const natural = n=>Number.isSafeInteger(n)&&n>=0;
  if (format!=='kingdoms.replay.1'||!options||!natural(options.initialSeed)||options.initialSeed>0xffffffff
    ||!natural(duration)||duration>20*86400||!Array.isArray(dictionary)||!dictionary.every(name=>typeof name==='string')
    ||!Array.isArray(rows)||!Array.isArray(selections)||!selections.every(ids=>Array.isArray(ids)&&ids.every(natural))
    ||!Number.isInteger(options.size)||options.size<18||options.size>180
    ||!natural(options.opponents)||options.opponents>5) throw Error('Invalid Kingdoms replay.');
  let tick = 0;
  const commands = rows.map(row=>{
    if (!Array.isArray(row)||row.length!==4||!natural(row[0])||!natural(row[1])
      ||!natural(row[2])||row[2]>=dictionary.length||(tick+=row[0])>duration) throw Error('Invalid replay command.');
    const commandType=dictionary[row[2]];
    let payload=row[3];
    if(commandType==='commandSelection'){
      if(!Array.isArray(payload)||!natural(payload[0])||!selections[payload[0]])throw Error('Invalid army selection.');
      payload=[selections[payload[0]],...payload.slice(1)];
    }
    return {tick,playerId:row[1],commandType,payload};
  });
  return {format,options,duration,commands};
}

/** Commands at tick N occur after step N and before step N+1, including at tick zero. */
export class ReplayPlayer<State> {
  state:State;
  position=0;
  private cursor=0;
  private replay:MatchReplay;
  private initialize:(options:Record<string,unknown>)=>State;
  private dispatch:(state:State, command:ReplayCommand)=>void;
  private simulate:(state:State, dt:number)=>void;

  constructor(replay:MatchReplay,initialize:(options:Record<string,unknown>)=>State,
    dispatch:(state:State, command:ReplayCommand)=>void,simulate:(state:State, dt:number)=>void) {
    this.replay=replay;
    this.initialize=initialize;
    this.dispatch=dispatch;
    this.simulate=simulate;
    this.state=initialize(replay.options);
    this.seek(0);
  }

  seek(target:number) {
    if (!Number.isFinite(target)) return;
    target=Math.max(0,Math.min(this.replay.duration,Math.floor(target)));
    if (target<this.position) {
      this.state=this.initialize(this.replay.options);
      this.position=this.cursor=0;
    }
    for (;;) {
      while (this.replay.commands[this.cursor]?.tick===this.position)
        this.dispatch(this.state,this.replay.commands[this.cursor++]);
      if (this.position===target) break;
      this.simulate(this.state,STEP_SECONDS);
      this.position++;
    }
  }
}
