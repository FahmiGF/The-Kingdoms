export function skyPainting(theme,width:number,height:number){
 const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
 const ctx=canvas.getContext('2d'),[base,accent]=theme.colors;
 const wash=ctx.createLinearGradient(0,0,width*.2,height);
 wash.addColorStop(0,base);wash.addColorStop(1,accent);ctx.fillStyle=wash;ctx.fillRect(0,0,width,height);
 let seed=3407;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 if(theme.id==='chart'){
  ctx.strokeStyle=accent;ctx.globalAlpha=.36;
  for(let i=0;i<24;i++){ctx.beginPath();ctx.moveTo(width*.13,height*.77);ctx.lineTo(width*.13+width*Math.cos(i*Math.PI/12),height*.77+width*Math.sin(i*Math.PI/12));ctx.stroke();}
  for(let r=1;r<5;r++){ctx.beginPath();ctx.arc(width*.13,height*.77,r*height*.037,0,2*Math.PI);ctx.stroke();}
  // Etched compass spear points and sea serpents sit outside the strategic board.
  ctx.save();ctx.translate(width*.13,height*.77);ctx.fillStyle=accent;ctx.globalAlpha=.62;
  for(let i=0;i<8;i++){
   const r=height*(i%2?.071:.13);
   ctx.beginPath();ctx.moveTo(0,-r);ctx.lineTo(r*.16,0);ctx.lineTo(0,-r*.19);ctx.fill();
   ctx.rotate(Math.PI/4);
  }
  ctx.restore();
  for(const [x,y] of [[.78,.12],[.06,.32],[.82,.86]]){
   ctx.save();ctx.translate(x*width,y*height);ctx.scale(height*.08,height*.08);
   ctx.strokeStyle=accent;ctx.lineWidth=.052;ctx.beginPath();ctx.moveTo(0,0);
   ctx.bezierCurveTo(.15,-.8,.42,-.7,.5,-.05);ctx.bezierCurveTo(.85,.55,1,-.65,1.24,-.08);
   ctx.bezierCurveTo(1.48,.35,1.6,-.40,1.78,-.12);ctx.stroke();
   ctx.beginPath();ctx.moveTo(-.22,-.18);ctx.lineTo(.18,-.45);ctx.lineTo(.13,-.11);ctx.closePath();ctx.fill();ctx.restore();
  }
 }else if(theme.id==='astral'||theme.id==='aurora'){
  if(theme.id==='astral'){
   for(let i=0;i<45;i++){
    const x=width*i/45,y=height*(.34+.22*Math.sin(i*.09)),r=height*(.12+random()*.14);
    const glow=ctx.createRadialGradient(x,y,0,x,y,r);glow.addColorStop(0,i%3?accent:'#bb89a8');glow.addColorStop(1,'transparent');
    ctx.fillStyle=glow;ctx.globalAlpha=.15;ctx.fillRect(x-r,y-r,2*r,2*r);
   }
  }
  ctx.fillStyle='#f0f4ff';
  for(let i=0;i<420;i++){ctx.globalAlpha=.25+random()*.75;ctx.fillRect(random()*width,random()*height,1+random()*1.5,1.4);}
  if(theme.id==='aurora')for(let i=0;i<120;i++){
   const x=i*width/119,y=height*(.23+.12*Math.sin(i*.055));
   const glow=ctx.createLinearGradient(0,y,0,y+height*.26);glow.addColorStop(0,accent);glow.addColorStop(1,'transparent');
   ctx.fillStyle=glow;ctx.globalAlpha=.48;ctx.fillRect(x,y,width/119+1,height*.26);
  }
 }else if(theme.id==='olympus'){
  for(let i=0;i<110;i++){const x=random()*width,y=height*(.4+random()*.65),r=height*(.03+random()*.14);
   const cloud=ctx.createRadialGradient(x,y,0,x,y,r);cloud.addColorStop(0,'#fff7da');cloud.addColorStop(1,'transparent');
   ctx.fillStyle=cloud;ctx.globalAlpha=.6;ctx.fillRect(x-r,y-r,r*2,r*2);}
 }else{
  ctx.fillStyle='#dab8ab';ctx.globalAlpha=.46;
  for(let i=0;i<180;i++){ctx.fillRect(random()*width,random()*height,1+random()*2,1);}
  ctx.globalAlpha=1;
  const x=width*.79,y=height*.22,r=height*.098;
  ctx.shadowColor=accent;ctx.shadowBlur=r*.35;ctx.fillStyle='#261e2a';ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
 }
 return canvas;
}
