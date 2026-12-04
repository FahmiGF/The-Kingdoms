export function accrue(s,b,key,amount){
 if(!Number.isFinite(amount)||amount<=0)return;
 const pending=b.pendingYield??={};
 pending[key]=(pending[key]||0)+amount*Math.max(1,b.tier||1);
}
export function productionTick(s,b,dt){
 if(!b.pendingYield&&!b.productionTickTimer)return;
 b.productionTickTimer=(b.productionTickTimer||0)+dt;
 if(b.productionTickTimer+1e-8<10)return;
 b.productionTickTimer=Math.max(0,b.productionTickTimer-10);
 const batch=b.pendingYield||{};
 for(const [k,n] of Object.entries(batch)){
  if(k==='RP')s.rp+=n;else s.stock[k]+=n;
 }
 b.lastYield={time:s.time,batch,sad:s.happiness<65};
 b.pendingYield={};
}
