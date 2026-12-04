import {catalog, factions} from '../data/buildings.ts';
import {clans} from '../data/frontier.ts';
import {minerals} from '../data/resources.ts';
import {clearSegment, distance, routeOrder} from '../sim/Pathfinding.ts';

export const SCENARIO_FORMAT = 'kingdoms.scenario.1';
export const CUSTOM_SEA = 'Custom Scenario';
export const scenarioModes = ['Sandbox','Skirmish','Endless','Wave Defense'] as const;
export const scenarioTiles = {
  g: ['Grass', '#67854f'],
  h: ['Hill', '#9ba264'],
  c: ['Cliff', '#7c7773'],
  s: ['Shallow Water', '#45949a'],
  d: ['Deep Ocean', '#24516b'],
  r: ['Wooden Road', '#b08a61'],
  p: ['Stone Road', '#aaa6a0'],
  b: ['Berry Bushes', '#93586c'],
  f: ['Forest', '#355946'],
} as const;
type Tile = keyof typeof scenarioTiles;
type Point = {x:number;z:number};
export type ScenarioMode = typeof scenarioModes[number];
export type ScenarioTrigger = Point & {at:number; kind:'wave'|'boss'; unit:string; count:number; owner:string};
export type Scenario = {
  format: typeof SCENARIO_FORMAT;
  name: string;
  seed: number;
  size: number;
  era: number;
  tiles: string;
  starts: Point[];
  veins: (Point & {metal:string})[];
  camps: (Point & {name:string})[];
  triggers: ScenarioTrigger[];
};
const walkable = (tile: string) => !!tile && !'cds'.includes(tile);
const cell = (size:number,p:Point) => p.z*size+p.x;
export const triggerUnits = Object.values<{name:string;kind:string;campaignOnly?:boolean;domain?:string}>(catalog)
  .filter(unit => unit.kind==='unit' && !['air','sea'].includes(unit.domain)).map(unit=>unit.name);
const triggerUnitSet = new Set(triggerUnits);

export function blankScenario(size = 32): Scenario {
  const tiles = Array.from({length:size**2},(_,id)=>{
    const x=id%size,z=Math.floor(id/size);
    return x===0||z===0||x===size-1||z===size-1?'s':'g';
  });
  return {format:SCENARIO_FORMAT,name:'Untitled Valley',size,era:1,seed:28731,tiles:tiles.join(''),
    starts:[{x:5,z:6},{x:size-7,z:size-7}],veins:[],camps:[],triggers:[]};
}

export function archipelagoScenario(size: number, seed: number): Scenario {
  const scenario = blankScenario(size);
  const centers = [[.26,.27],[.73,.22],[.75,.72],[.27,.76],[.51,.49]];
  const cells = Array.from({length:size**2},(_,id)=>{
    const x=id%size,z=Math.floor(id/size);
    const noise=(Math.imul(id+seed,0x45d9f3b)>>>0)/4294967296*.65;
    const distance = Math.min(...centers.map(([a,b],i)=>Math.hypot(x-a*size,(z-b*size)*(i%2?.8:1.22))));
    return {id,x,z,rank:distance+noise+(x<1||z<1||x>=size-1||z>=size-1?size:0)};
  }).sort((a,b)=>a.rank-b.rank||a.id-b.id);
  const tiles = Array<Tile>(size**2).fill('d');
  for(const {id} of cells.slice(0,Math.round(tiles.length*.2)))tiles[id]='g';
  for(const {id,x,z} of cells)if(tiles[id]==='d'&&[[1,0],[0,1],[-1,0],[0,-1]]
    .some(([dx,dz])=>x+dx>=0&&z+dz>=0&&x+dx<size&&z+dz<size&&tiles[(z+dz)*size+x+dx]==='g'))tiles[id]='s';
  scenario.tiles=tiles.join('');
  scenario.name='Broken Crown Archipelago';
  scenario.seed=seed;
  scenario.starts=centers.slice(0,4).map(([a,b])=>({x:Math.round(a*size),z:Math.round(b*size)}));
  return scenario;
}

export function readScenario(raw: string | Scenario): Scenario {
  if(typeof raw==='string'&&raw.length>200000)throw Error('Scenario files must be smaller than 200 KB.');
  const src=typeof raw==='string'?JSON.parse(raw):raw;
  if(!src||src.format!==SCENARIO_FORMAT)throw Error('Choose a Kingdoms scenario JSON file.');
  const {name,seed,size,era,tiles}=src;
  if(typeof name!=='string'||!name.trim()||name.length>80
    ||!Number.isInteger(size)||size<18||size>120||!Number.isInteger(era)||era<1||era>5
    ||!Number.isInteger(seed)||seed<0||seed>0xffffffff||typeof tiles!=='string'
    ||tiles.length!==size*size||/[^ghcsdrpbf]/.test(tiles))throw Error('Invalid size, era, seed, name or terrain in the scenario.');
  const point=p=>p&&Number.isInteger(p.x)&&Number.isInteger(p.z)&&p.x>=0&&p.z>=0&&p.x<size&&p.z<size;
  const land=p=>point(p)&&walkable(tiles[cell(size,p)]);
  const list=(value,max,check)=>Array.isArray(value)&&value.length<=max&&value.every(check);
  if(!list(src.starts,6,p=>land(p)&&p.x>0&&p.z>0&&p.x<size-1&&p.z<size-1
    && [[1,0],[0,1],[-1,0],[0,-1]].filter(([dx,dz])=>land({x:p.x+dx,z:p.z+dz})).length>=2)
    ||!src.starts.length||new Set(src.starts.map(p=>cell(size,p))).size!==src.starts.length)
    throw Error('Starting locations need two walkable adjacent tiles and must be unique.');
  if(!list(src.veins,500,p=>land(p)&&Object.hasOwn(minerals,p.metal)))
    throw Error('Each mineral vein needs a walkable tile and a valid mineral.');
  if(!list(src.camps,16,p=>land(p)&&clans.some(clan=>clan[0]===p.name&&clan[0]!=='Black-Sail Sea Corsairs')))
    throw Error('Each guardian camp needs a walkable tile and a valid clan.');
  if(!list(src.triggers,150,t=>land(t)&&Number.isFinite(t.at)&&t.at>=0&&t.at<=3600
    &&['wave','boss'].includes(t.kind)&&triggerUnitSet.has(t.unit)&&Object.hasOwn(factions,t.owner)
    &&Number.isInteger(t.count)&&t.count>=1&&t.count<=32&&(t.kind!=='boss'||t.count===1)))
    throw Error('Invalid wave or boss trigger. Use a walkable tile, a ground unit and a time between 0 and 3600 seconds.');
  const locations = new Set<number>();
  for(const placement of [...src.starts,...src.veins,...src.camps]) {
    const id=cell(size,placement);
    if(locations.has(id))throw Error('Starting locations, mineral veins and camps cannot share a tile.');
    locations.add(id);
  }
  return {
    format:SCENARIO_FORMAT,name:name.trim(),seed,size,era,tiles,
    starts:src.starts.map(({x,z})=>({x,z})),
    veins:src.veins.map(({x,z,metal})=>({x,z,metal})),
    camps:src.camps.map(({x,z,name})=>({x,z,name})),
    triggers:src.triggers.map(({x,z,at,kind,unit,count,owner})=>({x,z,at,kind,unit,count,owner})).sort((a,b)=>a.at-b.at),
  };
}

export function scenarioTerrain(scenario:Scenario) {
  const ground = {g:'grass',h:'hill',c:'cliff',s:'water',d:'water',r:'grass',p:'grass',b:'grass',f:'forest'};
  const terrain = scenario.tiles.split('').map(tile=>ground[tile]);
  const seaGrid = scenario.tiles.includes('s')||scenario.tiles.includes('d')
    ? scenario.tiles.replace(/[^sd]/g,'l') : null;
  return {terrain,seaGrid,homes:scenario.starts,ports:[]};
}

export function applyScenarioContent(s, scenario:Scenario, spawn, placeCamp) {
  s.veins=scenario.veins.map(vein=>({...vein,remaining:1500,capacity:1500}));
  s.camps=[];
  s.foodSites=[];
  s.roads={};
  for (const [index,tile] of scenario.tiles.split('').entries()) {
    const x=index%scenario.size,z=Math.floor(index/scenario.size);
    if(tile==='r'||tile==='p')s.roads[x+','+z]={tier:tile==='p'?2:1};
    if(tile==='b'&&!s.navgrid[x+','+z])s.foodSites.push({id:index,name:'Berry Bushes',x,z,remaining:300,rest:0});
  }
  s.roadVersion++;
  for(const camp of scenario.camps)placeCamp(s,{...camp},clans.find(clan=>clan[0]===camp.name),spawn);
}

export function tickScenario(s, spawn, hostile) {
  if(!s.scenario?.triggers.length)return;
  const pending=s.scenario.triggers;
  const hall=s.buildings.find(b=>b.id===s.primaryHall);
  while(s.scenarioCursor<pending.length&&pending[s.scenarioCursor].at<=s.time){
    const trigger=pending[s.scenarioCursor++];
    const owner=trigger.owner===s.faction?s.faction==='Demons'?'Goblins':'Demons':trigger.owner;
    s.treaties[owner]='War';s.navVersion++;
    let deployed=0;
    for(let radius=0;radius<=5&&deployed<trigger.count;radius++){
      for(let dz=-radius;dz<=radius&&deployed<trigger.count;dz++)for(let dx=-radius;dx<=radius&&deployed<trigger.count;dx++){
        if(Math.max(Math.abs(dx),Math.abs(dz))!==radius)continue;
        const p={x:trigger.x+dx,z:trigger.z+dz};
        if(!clearSegment(s,owner,p,p)||s.units.some(u=>distance(u,p)<.75))continue;
        const u=spawn(s,trigger.unit,p.x,p.z,owner);deployed++;
        if(s.wave)u.waveUnit=true;
        if(trigger.kind==='boss'){
          u.hp*=2.5;u.boss=true;s.bossUntil=s.time+90;
        }
        if(hall)routeOrder(s,u,{x:hall.x,z:hall.z+1},f=>hostile(s,owner,f));
      }
    }
    if(deployed)s.news=trigger.kind==='boss'?trigger.unit+' has entered the battlefield':'Scripted wave approaching · '+deployed+' units';
    if(deployed&&s.wave){s.wave.phase='Combat';s.wave.number++;}
  }
}
