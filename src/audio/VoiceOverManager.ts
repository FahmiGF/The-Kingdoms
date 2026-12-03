const lines={brief:'Hold the valley, Commander! Fortify the crossings and protect our Town Hall!',caravan:'The supply caravan is moving out. Protect the wagons!',boss:'The enemy General has entered the field!',siege:'Our Town Hall is under siege!',move:'Moving out!',hold:'Hold the line!',attack:'Attacking nearby hostiles!',gather:'Gathering supplies!',victory:'Victory is ours! The realm stands strong!',defeat:'The Town Hall has fallen. Regroup and try again.'};
let last=-Infinity,generation=0,clip,timer;const unavailable=new Set();const recordings=fetch('/public/assets/audio/vo/manifest.json').then(r=>r.json()).catch(()=>({}));
export function resetVoice(){generation++;last=-Infinity;clip?.pause();window.speechSynthesis?.cancel();clearTimeout(timer);document.getElementById('subtitle').textContent='';}
export async function voice(id,prefs,audio){
 const now=performance.now();if(!prefs.commanderVoice||!lines[id]||now-last<6500&&!['victory','defeat'].includes(id))return;
 resetVoice();last=now;const token=generation,label=document.getElementById('subtitle');label.textContent=lines[id];timer=setTimeout(()=>label.textContent='',3800);
 if(audio.settings.muted||!audio.settings.voice||!audio.settings.master)return;
 if((await recordings)[id]&&!unavailable.has(id)&&audio.ctx){try{const r=await fetch('/public/assets/audio/vo/'+id+'.ogg');if(!r.ok)throw Error();const buffer=await audio.ctx.decodeAudioData(await r.arrayBuffer());if(token!==generation)return;const src=audio.ctx.createBufferSource();src.buffer=buffer;src.connect(audio.voice);src.start();clip={pause:()=>{try{src.stop();}catch{}}};return;}catch{unavailable.add(id);}}
 if(token!==generation||!window.speechSynthesis)return;const u=new SpeechSynthesisUtterance(lines[id]);u.pitch=.82;u.rate=.95;u.volume=audio.settings.voice*audio.settings.master;window.speechSynthesis.speak(u);
}
