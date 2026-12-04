const lines={brief:'Hold the valley, Commander! Fortify the crossings and protect our Town Hall!',caravan:'The supply caravan is moving out. Protect the wagons!',boss:'The enemy General has entered the field!',siege:'Our Town Hall is under siege!',move:'Moving out!',hold:'Hold the line!',attack:'Attacking nearby hostiles!',gather:'Gathering supplies!',victory:'Victory is ours! The realm stands strong!',defeat:'The Town Hall has fallen. Regroup and try again.'};
let last=-Infinity,generation=0,clip,timer;const unavailable=new Set();const recordings=fetch('/public/assets/audio/vo/manifest.json').then(r=>r.json()).catch(()=>({}));
export function resetVoice(){generation++;last=-Infinity;clip?.pause();window.speechSynthesis?.cancel();clearTimeout(timer);document.getElementById('subtitle').textContent='';}
export async function voice(id,prefs,audio){
 const now=performance.now();if(!lines[id]||now-last<6500&&!['victory','defeat'].includes(id))return;
 resetVoice();last=now;const token=generation,label=document.getElementById('subtitle');label.replaceChildren();const portrait=document.createElement('img');portrait.src='/public/assets/portraits/'+encodeURIComponent((document.body.dataset.leader||'Admiral Yi Sun-sin').toLowerCase().replaceAll(' ','-'))+'.png';portrait.alt='';label.append(portrait,document.createTextNode(lines[id]));timer=setTimeout(()=>label.textContent='',Math.max(3000,Math.min(7500,lines[id].length*65)));
 if(!prefs.commanderVoice||audio.settings.muted||!audio.settings.voice||!audio.settings.master)return;
 if((await recordings)[id]&&!unavailable.has(id)&&audio.ctx){try{const r=await fetch('/public/assets/audio/vo/'+id+'.ogg');if(!r.ok)throw Error();const buffer=await audio.ctx.decodeAudioData(await r.arrayBuffer());if(token!==generation)return;const src=audio.ctx.createBufferSource();src.buffer=buffer;src.connect(audio.voice);src.start();clip={pause:()=>{try{src.stop();}catch{}}};return;}catch{unavailable.add(id);}}
 if(token!==generation||!window.speechSynthesis)return;const u=new SpeechSynthesisUtterance(lines[id]);u.pitch=.82;u.rate=.95;u.volume=audio.settings.voice*audio.settings.master;window.speechSynthesis.speak(u);
}

let stopCutsceneVoice: (() => void) | undefined;
let cinematicGeneration = 0;
const cinematicTracks = new Map<string, Promise<AudioBuffer>>();

export async function cinematicVoice(id, text, prefs, audio, signal: AbortSignal) {
 const generation = ++cinematicGeneration;
 stopCutsceneVoice?.();
 if (signal.aborted || !prefs.commanderVoice || audio.settings.muted || !audio.settings.voice || !audio.settings.master) return;
 if (audio.ctx) {
  try {
   if (!cinematicTracks.has(id)) {
    cinematicTracks.set(id, fetch('/public/assets/audio/vo/cutscenes/' + encodeURIComponent(id) + '.wav').then(response => {
     if (!response.ok) throw Error('Voice recording unavailable');
     return response.arrayBuffer();
    }).then(bytes => audio.ctx.decodeAudioData(bytes)));
   }
   const buffer = await cinematicTracks.get(id);
   if (signal.aborted || generation !== cinematicGeneration) return;
   const source = audio.ctx.createBufferSource();
   source.buffer = buffer;
   source.connect(audio.voice);
   const stop = () => { try { source.stop(); } catch {} };
   stopCutsceneVoice = stop;
   signal.addEventListener('abort', stop, {once: true});
   source.onended = () => {
    signal.removeEventListener('abort', stop);
    source.disconnect();
    if (stopCutsceneVoice === stop) stopCutsceneVoice = undefined;
   };
   source.start();
   return;
  } catch {
   cinematicTracks.delete(id);
  }
 }
 if (signal.aborted || generation !== cinematicGeneration || !window.speechSynthesis) return;
 const speech = new SpeechSynthesisUtterance(text);
 speech.rate = 1.04;
 speech.volume = audio.settings.voice * audio.settings.master;
 const stop = () => window.speechSynthesis.cancel();
 stopCutsceneVoice = stop;
 signal.addEventListener('abort', stop, {once:true});
 speech.onend = () => {
  signal.removeEventListener('abort', stop);
  if (stopCutsceneVoice === stop) stopCutsceneVoice = undefined;
 };
 window.speechSynthesis.speak(speech);
}
