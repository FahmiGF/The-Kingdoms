import {clearSegment,solid,dirs} from './NavGrid.ts';
import {navigation} from '../data/navigation.ts';

type Point={x:number;z:number};
type Node={id:number;score:number};
class Heap {
  rows:Node[]=[];
  push(id,score){
    const v={id,score}, a=this.rows;
    let i=a.length;
    while(i){const p=(i-1)>>1;if(a[p].score<=score)break;a[i]=a[p];i=p;}
    a[i]=v;
  }
  pop(){
    const a=this.rows,first=a[0],last=a.pop();
    if(a.length){
      let i=0;
      while(i*2+1<a.length){
        let child=i*2+1;
        if(child+1<a.length&&a[child+1].score<a[child].score)child++;
        if(a[child].score>=last.score)break;
        a[i]=a[child];i=child;
      }
      a[i]=last;
    }
    return first;
  }
}

const cache=new WeakMap();
const inverse=[1,0,3,2,7,6,5,4];
const length=dirs.map(([x,z])=>Math.hypot(x,z));
export class NavigationGrid {
  size:number; edges:Uint8Array; cost:Float32Array; offsets:number[];
  portals=new Map<number,number[]>();
  crossings=new Map<number,number[]>();
  local=new Map<number,Map<number,{cost:number;path:number[]}>>();
  fields=new Map<number,Int32Array>();
  constructor(s,owner,radius){
    const size=this.size=s.size,count=size*size,open=new Uint8Array(count);
    this.edges=new Uint8Array(count);this.cost=new Float32Array(count);
    this.offsets=dirs.map(([x,z])=>x+size*z);
    for(let id=0;id<count;id++){
      const x=id%size,z=Math.floor(id/size),p={x,z};
      open[id]=Number(!solid(s,owner,x,z)&&(radius<.5||clearSegment(s,owner,p,p,undefined,radius)));
      this.cost[id]=[1,.72,.55][s.roads?.[x+','+z]?.tier||0];
    }
    for(let id=0;id<count;id++)if(open[id]){
      const x=id%size,z=Math.floor(id/size);
      dirs.forEach(([dx,dz],i)=>{
        if(x+dx<0||x+dx>=size||!open[id+this.offsets[i]])return;
        if(dx&&dz&&(!open[id+dx]||!open[id+dz*size]))return;
        this.edges[id]|=1<<i;
      });
    }
    // Place entrances at the ends of each contiguous opening along a cluster border.
    const span=navigation.clusterSize;
    for(let edge=span;edge<size;edge+=span){
      for(let base=0;base<size;base+=span)for(const axis of [0,1]){
        let start=-1;
        for(let j=base;j<=Math.min(size,base+span);j++){
          const id=axis?j+(edge-1)*size:edge-1+j*size;
          const pass=j<Math.min(size,base+span)&&(this.edges[id]&(axis?4:1));
          if(pass&&start<0)start=j;
          if(!pass&&start>=0){
            const ends=start===j-1?[start]:[start,j-1];
            for(const t of ends){
              const a=axis?t+(edge-1)*size:edge-1+t*size,b=a+(axis?size:1);
              for(const [u,v] of [[a,b],[b,a]]){
                const k=this.cluster(u);
                if(!this.portals.has(k))this.portals.set(k,[]);
                const nodes=this.portals.get(k);if(!nodes.includes(u))nodes.push(u);
                if(!this.crossings.has(u))this.crossings.set(u,[]);
                this.crossings.get(u).push(v);
              }
            }
            start=-1;
          }
        }
      }
    }
  }
  id(p:Point){return Math.round(p.x)+this.size*Math.round(p.z);}
  point(id:number){return {x:id%this.size,z:Math.floor(id/this.size)};}
  cluster(id:number){
    const p=this.point(id),span=navigation.clusterSize;
    return Math.floor(p.x/span)+Math.ceil(this.size/span)*Math.floor(p.z/span);
  }
  segment(start:number,goal:number){
    const cluster=this.cluster(start),stored=this.local.get(start);
    if(stored?.has(goal))return stored.get(goal);
    const costs=new Map([[start,0]]),prev=new Map<number,number>(),q=new Heap();
    q.push(start,0);
    while(q.rows.length){
      const {id,score}=q.pop();if(costs.get(id)!==score)continue;
      if(id===goal)break;
      for(let i=0;i<8;i++)if(this.edges[id]&(1<<i)){
        const n=id+this.offsets[i],d=score+length[i]*this.cost[n];
        if(this.cluster(n)!==cluster||d>=(costs.get(n)??Infinity))continue;
        costs.set(n,d);prev.set(n,id);q.push(n,d);
      }
    }
    if(!costs.has(goal))return null;
    const path=[];for(let n=goal;n!==start;n=prev.get(n))path.push(n);
    const result={cost:costs.get(goal),path:path.reverse()};
    if(this.crossings.has(start)&&this.crossings.has(goal)){
      if(!stored)this.local.set(start,new Map());
      this.local.get(start).set(goal,result);
    }
    return result;
  }
  route(from:Point,to:Point){
    const start=this.id(from),goal=this.id(to),q=new Heap(),cost=new Map([[start,0]]);
    const prev=new Map<number,{id:number;path:number[]}>();
    q.push(start,0);
    while(q.rows.length){
      const {id}=q.pop();
      if(id===goal){
        const segments=[];for(let n=goal;n!==start;){const e=prev.get(n);segments.push(e.path);n=e.id;}
        return segments.reverse().flat().map(n=>this.point(n));
      }
      const k=this.cluster(id),ends=this.portals.get(k)||[];
      const offer=(n,segment)=>{
        if(!segment)return;
        const d=cost.get(id)+segment.cost;
        if(d>=(cost.get(n)??Infinity))return;
        cost.set(n,d);prev.set(n,{id,path:segment.path});
        const p=this.point(n);q.push(n,d+.55*Math.hypot(to.x-p.x,to.z-p.z));
      };
      if(this.cluster(goal)===k)offer(goal,this.segment(id,goal));
      for(const n of ends)if(n!==id)offer(n,this.segment(id,n));
      for(const n of this.crossings.get(id)||[])offer(n,{cost:this.cost[n],path:[n]});
    }
    return null;
  }
  field(to:Point){
    const goal=this.id(to);
    if(this.fields.has(goal))return this.fields.get(goal);
    const next=new Int32Array(this.edges.length).fill(-1),dist=new Float64Array(next.length).fill(Infinity);
    const q=new Heap();dist[goal]=0;next[goal]=goal;q.push(goal,0);
    while(q.rows.length){
      const {id,score}=q.pop();if(score!==dist[id])continue;
      for(let i=0;i<8;i++)if(this.edges[id]&(1<<i)){
        const n=id+this.offsets[i],g=score+length[inverse[i]]*this.cost[id];
        if(g>=dist[n])continue;
        dist[n]=g;next[n]=id;q.push(n,g);
      }
    }
    if(this.fields.size>=8)this.fields.delete(this.fields.keys().next().value);
    this.fields.set(goal,next);return next;
  }
}
export function navigationGrid(s,owner,radius){
  const version=[s.navVersion,s.roadVersion,JSON.stringify(s.treaties)].join('/');
  let terrain=cache.get(s);
  if(!terrain||terrain.version!==version){terrain={version,grids:new Map()};cache.set(s,terrain);}
  const key=owner+'/'+radius;
  if(!terrain.grids.has(key))terrain.grids.set(key,new NavigationGrid(s,owner,radius));
  return terrain.grids.get(key) as NavigationGrid;
}
