const samples=new WeakMap();
export function yieldRates(s,stock){
 let history=samples.get(s);
 if(!history||history.at(-1).time>s.time){history=[];samples.set(s,history);}
 const last=history.at(-1);
 if(!last||s.time-last.time>=.25)history.push({time:s.time,stock:{...stock}});
 while(history.length>1&&history[1].time<=s.time-10)history.shift();
 const start=history[0],elapsed=s.time-start.time;
 return Object.fromEntries(Object.entries<number>(stock).map(([k,n])=>[k,elapsed>.001?(n-start.stock[k])/elapsed:0]));
}
