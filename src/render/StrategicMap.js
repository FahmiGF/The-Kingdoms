import {teamColor} from '../ui/Accessibility.ts';
import {selectedCosmetic} from './CosmeticView.ts';
import {skyPainting} from './StrategicSky.ts';
const T=window.THREE;

function provincePolygon(capital, capitals, size) {
  let polygon=[[0,0],[size,0],[size,size],[0,size]];
  for (const other of capitals) {
    if (other===capital) continue;
    const dx=other.x-capital.x, dz=other.z-capital.z;
    const mid=(dx*(capital.x+other.x)+dz*(capital.z+other.z))/2;
    const side=point=>dx*point[0]+dz*point[1]-mid;
    const clipped=[];
    for (let i=0;i<polygon.length;i++) {
      const a=polygon[i], b=polygon[(i+1)%polygon.length], sa=side(a), sb=side(b);
      if (sa<=0) clipped.push(a);
      if ((sa<=0)!==(sb<=0)) {
        const t=sa/(sa-sb);
        clipped.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);
      }
    }
    polygon=clipped;
  }
  return polygon;
}

export class StrategicMap {
  constructor(container) {
    this.canvas=document.createElement('canvas');
    this.canvas.className='strategic-map';
    this.canvas.setAttribute('aria-hidden','true');
    container.append(this.canvas);
    this.point=new T.Vector3();
  }

  draw(view,state,blend) {
    const canvas=this.canvas;
    canvas.hidden=blend<=0;
    if (canvas.hidden) return;
    const w=innerWidth,h=innerHeight;
    if (canvas.width!==w || canvas.height!==h) {canvas.width=w;canvas.height=h;}
    const ctx=canvas.getContext('2d');
    ctx.clearRect(0,0,w,h);
    ctx.globalAlpha=blend;
    const project=(x,z)=>{
      const p=this.point.set(x,.1,z).project(view.cam);
      return [(1+p.x)*w/2,(1-p.y)*h/2];
    };
    const visible=e=>view.models.get(e.id)?.visible;
    const sky=selectedCosmetic('sky');
    if(sky){
      const key=sky.id+'|'+w+'|'+h;
      if(this.skyKey!==key){this.skyKey=key;this.skyImage=skyPainting(sky,w,h);}
      ctx.save();ctx.beginPath();ctx.rect(0,0,w,h);
      [[0,0],[state.size,0],[state.size,state.size],[0,state.size]].forEach(([x,z],i)=>{
        const [sx,sy]=project(x,z);if(i)ctx.lineTo(sx,sy);else ctx.moveTo(sx,sy);
      });
      ctx.closePath();ctx.clip('evenodd');ctx.drawImage(this.skyImage,0,0);ctx.restore();
    }
    const capitals=state.buildings.filter(e=>e.name==='Town Hall'&&visible(e));
    const signature=[state.size,...capitals.map(e=>[e.id,e.x,e.z])].join('|');
    if (this.signature!==signature) {
      this.signature=signature;
      this.polygons=capitals.map(e=>provincePolygon(e,capitals,state.size));
    }
    capitals.forEach((e,i)=>{
      const ally=e.owner===state.faction;
      ctx.beginPath();
      this.polygons[i].forEach(([x,z],n)=>{
        const [sx,sy]=project(x,z);
        if (n) ctx.lineTo(sx,sy); else ctx.moveTo(sx,sy);
      });
      ctx.closePath();ctx.fillStyle=teamColor(e.owner)+'24';ctx.fill();
      ctx.strokeStyle=teamColor(e.owner);ctx.lineWidth=2;ctx.stroke();
      const [x,y]=project(e.x,e.z);
      ctx.fillStyle='#0F131A';ctx.fillRect(x-8,y-8,16,16);
      ctx.fillStyle='#FFD166';ctx.fillRect(x-4,y-4,8,8);
      ctx.font='bold 12px system-ui';ctx.strokeStyle='#0F131A';ctx.lineWidth=3;
      ctx.strokeText(e.owner,x+11,y+4);ctx.fillText(e.owner,x+11,y+4);
    });
    for (const squad of state.squads) {
      const leader=state.units.find(u=>u.id===squad.members[0]);
      if (!leader||!visible(leader)) continue;
      const [x,y]=project(leader.x,leader.z);
      ctx.strokeStyle='#F2F5F8';ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y-14);ctx.stroke();
      ctx.fillStyle=teamColor(leader.owner);
      ctx.beginPath();ctx.moveTo(x,y-14);ctx.lineTo(x+12,y-11);ctx.lineTo(x,y-7);ctx.fill();
    }
  }
}
