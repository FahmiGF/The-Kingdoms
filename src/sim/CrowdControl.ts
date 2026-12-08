import {passiveMove} from './CommanderPassiveSystem.ts';
import {navigation,unitRadius} from '../data/navigation.ts';
import {clearSegment} from './NavGrid.ts';
import {navigationGrid} from './NavigationGrid.ts';
import {catalog} from '../data/buildings.ts';
import {weatherGroundSpeed} from './WeatherSystem.ts';
import {rubbleSpeed} from './RubbleSystem.ts';

type Vec={x:number;z:number};
type Plane={point:Vec;normal:Vec};
const dot=(a:Vec,b:Vec)=>a.x*b.x+a.z*b.z;
const length=(v:Vec)=>Math.hypot(v.x,v.z);
const scale=(v:Vec,f:number)=>({x:v.x*f,z:v.z*f});
const minus=(a:Vec,b:Vec)=>({x:a.x-b.x,z:a.z-b.z});
const plus=(a:Vec,b:Vec)=>({x:a.x+b.x,z:a.z+b.z});
const zero={x:0,z:0};

// Project relative velocity onto the closest boundary of the truncated velocity obstacle.
function constraint(a,b,dt):Plane{
  const position=minus(b,a),va=a.crowdVelocity||zero,vb=b.crowdVelocity||zero;
  const velocity=minus(va,vb),dist2=dot(position,position),r=unitRadius(a.name)+unitRadius(b.name);
  const overlapping=dist2<=r*r;
  const inv=1/(overlapping?dt:navigation.avoidanceHorizon);
  const w=minus(velocity,scale(position,inv)),cross=dot(w,position);
  let u:Vec,normal:Vec;
  if(overlapping||(cross<0&&cross*cross>r*r*dot(w,w))){
    const len=length(w);
    normal=len>1e-8?scale(w,1/len):{x:a.id<b.id?-1:1,z:0};
    u=scale(normal,r*inv-len);
  }else{
    const leg=Math.sqrt(Math.max(0,dist2-r*r));
    const left=position.x*w.z-position.z*w.x>0;
    const dir=left?{x:(position.x*leg-position.z*r)/dist2,z:(position.x*r+position.z*leg)/dist2}
      :{x:-(position.x*leg+position.z*r)/dist2,z:(position.x*r-position.z*leg)/dist2};
    u=minus(scale(dir,dot(velocity,dir)),velocity);
    normal={x:-dir.z,z:dir.x};
  }
  return {normal,point:plus(va,scale(u,.5))};
}

// Minimize distance to preferred velocity inside the speed disc and neighbor half-planes.
function solve(preferred:Vec,speed:number,planes:Plane[]){
  let velocity=preferred;
  for(let i=0;i<planes.length;i++){
    const {point,normal}=planes[i];
    if(dot(minus(velocity,point),normal)>=-1e-7)continue;
    const tangent={x:-normal.z,z:normal.x},offset=dot(point,tangent);
    const disc=offset*offset+speed*speed-dot(point,point);
    if(disc<0)continue;
    let low=-offset-Math.sqrt(disc),high=-offset+Math.sqrt(disc);
    for(let j=0;j<i;j++){
      const p=planes[j],slope=dot(tangent,p.normal),required=dot(minus(p.point,point),p.normal);
      if(Math.abs(slope)<1e-8){if(required>0)low=Infinity;}
      else if(slope>0)low=Math.max(low,required/slope);
      else high=Math.min(high,required/slope);
    }
    if(low<=high)velocity=plus(point,scale(tangent,Math.min(high,Math.max(low,dot(minus(preferred,point),tangent)))));
  }
  return velocity;
}

export function steerCrowd(s,q,units,dt,slotOffset){
  const bins=new Map<string,typeof units>(),cell=2;
  let cx=0,cz=0;
  for(const u of units){
    const key=Math.floor(u.x/cell)+','+Math.floor(u.z/cell);
    if(!bins.has(key))bins.set(key,[]);
    bins.get(key).push(u);cx+=u.x;cz+=u.z;
  }
  q.x=cx/units.length;q.z=cz/units.length;
  const direction=minus(q.goal,q),dist=length(direction);
  if(!q.flowFacing)q.flowFacing=dist>.001?scale(direction,1/dist):{x:0,z:1};
  const forward=q.flowFacing,results=[],fields=new Map();
  for(const [i,u] of units.entries()){
    const radius=unitRadius(u.name);
    if(!fields.has(radius)){
      const grid=navigationGrid(s,q.owner,radius);fields.set(radius,{grid,field:grid.field(q.goal)});
    }
    const {grid,field}=fields.get(radius);
    const [side,along]=slotOffset(q.formation,i,units.length);
    const slot={x:q.goal.x+side*forward.z+along*forward.x,z:q.goal.z-side*forward.x+along*forward.z};
    const next=field[grid.id(u)],inSight=dist<15&&clearSegment(s,q.owner,u,slot,undefined,radius);
    let target=inSight?slot:next>=0?grid.point(next):u;
    if(!inSight&&!clearSegment(s,q.owner,u,target,undefined,radius))target=grid.point(grid.id(u));
    const delta=minus(target,u),distance=length(delta),speed=(u.stampede||1)*catalog[u.name].speed*passiveMove(s,u)*weatherGroundSpeed(s,u)*rubbleSpeed(s,u);
    const preferred=distance>.02?scale(delta,Math.min(speed/distance,1/dt)):zero;
    const neighbors=[];
    const x=Math.floor(u.x/cell),z=Math.floor(u.z/cell);
    for(let j=z-1;j<=z+1;j++)for(let k=x-1;k<=x+1;k++)for(const v of bins.get(k+','+j)||[]){
      if(u!==v&&Math.hypot(u.x-v.x,u.z-v.z)<cell)neighbors.push(v);
    }
    neighbors.sort((a,b)=>Math.hypot(a.x-u.x,a.z-u.z)-Math.hypot(b.x-u.x,b.z-u.z)||a.id-b.id);
    const velocity=solve(preferred,speed,neighbors.slice(0,12).map(v=>constraint(u,v,dt)));
    const end=plus(u,scale(velocity,dt));
    if(clearSegment(s,q.owner,u,end,undefined,radius))results.push({u,velocity,end});
    else{
      const step=plus(u,scale(preferred,dt));
      results.push(clearSegment(s,q.owner,u,step,undefined,radius)?{u,velocity:preferred,end:step}:{u,velocity:zero,end:u});
    }
  }
  for(const {u,velocity,end} of results){
    u.crowdVelocity=velocity;u.facingX=forward.x;u.facingZ=forward.z;
    u.route=length(velocity)>.001?[end]:[];
  }
}
