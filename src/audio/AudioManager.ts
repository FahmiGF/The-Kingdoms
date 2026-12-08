const themes = {
 MENU:       {notes:[146.83,220,261.63,329.63,349.23], beat:.46, lead:'triangle',pad:'sine'},
 IDLE_EARLY: {notes:[196,220,261.63,329.63,392], beat:60/76/2,lead:'sine',pad:'triangle'},
 IDLE_LATE:  {notes:[164.81,246.94,293.66,369.99,392],beat:60/76/2,lead:'triangle',pad:'sawtooth'},
 COMBAT:     {notes:[110,130.81,146.83,164.81],beat:60/132/4,lead:'sawtooth',pad:'triangle'},
 BOSS_WAVE:  {notes:[73.42,87.31,98,110,130.81],beat:.135,lead:'square',pad:'sawtooth'}
};
const cues={
 placement:[180,110],ui:[480,360],charge:[147,220,294],brace:[1600,920],ballista:[850,120],
 catapult:[200,80],impact:[95,42],expedition:[196,294],relic:[660,880,1320],era:[294,370,440,588],
 defeat:[196,146.83,110,73.42],level:[392,494,588],victory:[294,370,440,588,740]
};
export function musicFor(s,playing){
 if(!playing)return 'MENU';
 if(s.bossUntil>s.time||s.units.some(u=>u.hero&&u.owner!==s.faction))return 'BOSS_WAVE';
 if(s.wave?.phase==='Combat'||s.time-(s.lastDamageTime??-Infinity)<9)return 'COMBAT';
 return s.era<3?'IDLE_EARLY':'IDLE_LATE';
}
export class AudioManager {
 pack?:string;
 state;
 settings;
 layers;
 files;
 ctx;
 master;
 timer;
 noise;
 current;
 music;
 era;
 voiceToken;
 spoken;
 clips;
 voice;
 active;
 sfx;
 ambient;
 ui;

 constructor(){
  this.state='MENU';this.settings={master:.8,music:.7,sfx:.85,ambient:.65,ui:.75,voice:.85,muted:false};this.layers=new Set();
  try{Object.assign(this.settings,JSON.parse(localStorage.getItem('kingdoms.mix')||'{}'));}catch{}
  this.files=fetch('/public/assets/audio/tracks.json').then(r=>r.ok?r.json():{}).catch(()=>({}));
 }
 async unlock(){
  if(!this.ctx){
   this.ctx=new AudioContext();const c=this.ctx;
   this.master=c.createGain();this.master.connect(c.destination);
   for(const name of ['music','sfx','ambient','ui','voice']){this[name]=c.createGain();this[name].connect(this.master);}
   this.apply();this.setMusicState(this.state,true);
   this.timer=setInterval(()=>this.schedule(),60);
  }
  if(this.ctx.state==='suspended')await this.ctx.resume();
 }
 apply(){if(!this.ctx)return;for(const k of ['master','music','sfx','ambient','ui','voice'])this[k].gain.setTargetAtTime(k==='master'&&this.settings.muted?0:this.settings[k],this.ctx.currentTime,.03);}
 set(k,v){this.settings[k]=v;this.apply();try{localStorage.setItem('kingdoms.mix',JSON.stringify(this.settings));}catch{}}
 tone(bus,t,hz,len,amp,wave='triangle',end=hz){
  const c=this.ctx,o=c.createOscillator(),g=c.createGain();o.type=wave;o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(end,t+len);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(amp,t+Math.min(.025,len/4));g.gain.exponentialRampToValueAtTime(.0001,t+len);
  o.connect(g);g.connect(bus);o.start(t);o.stop(t+len+.02);o.onended=()=>{o.disconnect();g.disconnect();};
 }
 percussion(bus,t,len,amp,cutoff){
  const c=this.ctx;
  if(!this.noise){this.noise=c.createBuffer(1,c.sampleRate,c.sampleRate);const samples=this.noise.getChannelData(0);for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;}
  const src=c.createBufferSource(),filter=c.createBiquadFilter(),g=c.createGain();
  src.buffer=this.noise;filter.type='lowpass';filter.frequency.value=cutoff;
  g.gain.setValueAtTime(amp,t);g.gain.exponentialRampToValueAtTime(.0001,t+len);
  src.connect(filter);filter.connect(g);g.connect(bus);src.start(t);src.stop(t+len);
  src.onended=()=>{src.disconnect();filter.disconnect();g.disconnect();};
 }
 async setMusicState(state,force=false){
  if(!themes[state]||(!force&&state===this.state))return;this.state=state;if(!this.ctx)return;
  const c=this.ctx,now=c.currentTime,old=this.current,fade=['COMBAT','BOSS_WAVE'].includes(state)?1.2:2.5;
  if(old){const gain=old.bus.gain;gain.cancelAndHoldAtTime(now);gain.linearRampToValueAtTime(0,now+fade);old.end=now+fade;}
  const bus=c.createGain();bus.gain.setValueAtTime(0,now);bus.gain.linearRampToValueAtTime(1,now+fade);bus.connect(this.music);
  const layer={file:null,state,bus,step:0,next:now+.02,end:Infinity};this.layers.add(layer);this.current=layer;
  const file=this.pack?null:(await this.files)[state];
  if(file)try{const buffer=await c.decodeAudioData(await (await fetch('/public/assets/audio/'+encodeURIComponent(file))).arrayBuffer());
   if(this.current!==layer)return;const src=c.createBufferSource();src.buffer=buffer;src.loop=true;src.connect(bus);src.start();layer.file=src;
  }catch{}
 }
 schedule(){
  if(this.ctx.state!=='running')return;const now=this.ctx.currentTime;
  for(const l of this.layers){
   if(l.end<=now){l.file?.stop();l.bus.disconnect();this.layers.delete(l);continue;}
   if(l.file)continue;
   const t=themes[l.state],late=l.state==='IDLE_LATE',combat=['COMBAT','BOSS_WAVE'].includes(l.state);
   l.next=Math.max(now,l.next);
   while(l.next<now+.15){const i=l.step++,n=t.notes[[0,2,1,3,0,4,2,1][i%8]%t.notes.length];
    if(this.pack==='lute'){
     this.tone(l.bus,l.next,n*2,.21,.085,'triangle');
     this.tone(l.bus,l.next+.025,n*3,.12,.035,'sine');
    }else if(this.pack==='synth'){
     this.tone(l.bus,l.next,n,t.beat*1.8,.052,'sawtooth');
     this.tone(l.bus,l.next,n*1.504,t.beat*1.65,.036,'triangle');
    }else this.tone(l.bus,l.next,n*(late&&this.era===5?1:2),t.beat*1.35,.075,t.lead);
    if(i%8===0)this.tone(l.bus,l.next,t.notes[0]/2,t.beat*7.9,.045,t.pad);
    if(l.state==='IDLE_EARLY'&&i%2===0)this.tone(l.bus,l.next,n*.75,.16,.04,'triangle');
    if(late&&i%4===0)this.tone(l.bus,l.next,n*1.5,this.era===5?.60:.19,.035,this.era===5?'sine':'triangle');
    if(combat&&i%4===2)this.percussion(l.bus,l.next,.12,.1,2400);
    if(combat&&i%4===0)this.tone(l.bus,l.next,n*1.5,.18,.045,'sawtooth');
    if(l.state==='BOSS_WAVE'&&i%8===0){
     this.tone(l.bus,l.next,n*2.378,t.beat*7,.04,'sine');this.tone(l.bus,l.next,n*3,t.beat*7,.035,'sine');
    }
    if(combat||l.state==='IDLE_EARLY'&&i%4===0)this.tone(l.bus,l.next,combat?95:130,.11,.12,'sine',45);
    l.next+=t.beat;
   }
  }
 }
 stopVoice(){this.voiceToken=(this.voiceToken||0)+1;if(this.spoken){this.spoken.stop();this.spoken=null;}}
 async speak(id){
  if(!this.ctx||!this.settings.voice||this.settings.muted)return;this.stopVoice();const token=this.voiceToken;
  this.clips??=new Map();try{
   if(!this.clips.has(id))this.clips.set(id,fetch('/public/assets/audio/voice/'+encodeURIComponent(id)+'.wav').then(r=>r.arrayBuffer()).then(b=>this.ctx.decodeAudioData(b)));
   const buffer=await this.clips.get(id);if(token!==this.voiceToken)return;
   const src=this.ctx.createBufferSource();src.buffer=buffer;src.connect(this.voice);src.onended=()=>{src.disconnect();if(this.spoken===src)this.spoken=null;};this.spoken=src;src.start();
  }catch{this.clips.delete(id);}
 }
 weapon(group,distance=0,pan=0){
  if(!this.ctx)return;
  const settings={sling:[310,80,.18,1800],blade:[2700,85,.17,4100],bow:[220,110,.15,2900],ballista:[170,75,.25,2100],siege:[100,40,.45,1250],magic:[540,1260,.4,2600],cannon:[112,60,.42,1700],ram:[150,52,.3,950],torpedo:[680,140,.35,720],bird:[1200,710,.18,1500],splat:[160,48,.16,900],prop:[115,78,.3,2350],rotor:[85,48,.32,1800],jet:[550,130,.5,3100],bomb:[140,42,.46,1850],drum:[175,85,.24,550]};
  const [hz,end,len,cut]=settings[group]||settings.blade,t=this.ctx.currentTime;
  this.active??={};const live=(this.active[group]||[]).filter(n=>n>t);this.active[group]=live;if(live.length>=6)return;live.push(t+len);
  const pitch=.92+Math.random()*.16,amp=.16/(1+distance*.09);
  let bus=this.sfx;
  if(this.ctx.createStereoPanner){bus=this.ctx.createStereoPanner();bus.pan.value=Math.max(-1,Math.min(1,pan));bus.connect(this.sfx);setTimeout(()=>bus.disconnect(),(len+.35)*1000);}
  this.tone(bus,t,hz*pitch,len,amp,'triangle',end*pitch);this.percussion(bus,t,len*.7,amp*.8,cut);
  if(['rotor','prop'].includes(group))for(let i=1;i<=3;i++)this.percussion(bus,t+i/12,.05,amp*.7,cut);
  if(group==='blade')this.tone(bus,t+.025,95,.1,amp,'sine',46);
 }
 weatherAmbience(kind){
  if(!this.ctx)return;
  const t=this.ctx.currentTime;
  if(kind==='Clear'){
   this.percussion(this.ambient,t,1.25,.04,550);
   this.tone(this.ambient,t+.31,1800,.14,.013,'sine',2300);
   this.tone(this.ambient,t+.52,2350,.12,.011,'sine',1840);
  }else if(kind==='Rain'){
   this.percussion(this.ambient,t,3.9,.068,1900);
   this.tone(this.ambient,t+.73,49,1.12,.09,'triangle',38);
  }else{
   this.percussion(this.ambient,t,3.9,kind==='Fog'?.027:.085,kind==='Fog'?220:kind==='Snow'?480:880);
  }
 }
 cue(name){if(!this.ctx)return;if(name==='howl'){this.tone(this.sfx,this.ctx.currentTime,330,.65,.08,'triangle',600);return;}
  if(name==='boss-stinger'){
   const t=this.ctx.currentTime;
   for(const [i,note] of [110,146.83,164.81,220].entries()){
    this.tone(this.sfx,t+i*.085,note,.39,.17,'sawtooth',420);
   }
   this.percussion(this.sfx,t,.48,.2,160);return;
  }
  if(['Meteor','meteorImpact','Thunderstorm','Whirlwind','Rage Buff','Acid Rain'].includes(name)){
   const t=this.ctx.currentTime,bus=this.sfx;
   if(name==='Rage Buff'){for(let i=0;i<4;i++)this.percussion(bus,t+i*.16,.18,.28,160);}
   else if(name==='Meteor')this.tone(bus,t,620,1.35,.12,'triangle',68);
   else if(name==='meteorImpact'){this.percussion(bus,t,.8,.38,240);this.tone(bus,t,78,.7,.22,'sine',32);}
   else if(name==='Thunderstorm'){for(let i=0;i<3;i++)this.percussion(bus,t+i*.22,.48,.18,650);}
   else this.percussion(bus,t,1.2,.15,name==='Whirlwind'?680:4200);
   return;
  }
  if(name==='drum'||name==='bow'){this.weapon(name);return;}
  if(name==='callout'){this.speak('orders');return;}
  if(name==='ambient'){this.percussion(this.ambient,this.ctx.currentTime,1.8,.043,520);return;}
  const bus=['ui','placement','era','relic','level','victory','expedition'].includes(name)?this.ui:this.sfx;const notes=cues[name];if(!notes)return;
  const t=this.ctx.currentTime+.01;
  if(name==='charge')for(let i=0;i<4;i++)this.percussion(this.sfx,t+i*.105,.07,.17,430);
  if(['placement','impact','catapult','brace'].includes(name))this.percussion(bus,t,name==='impact'?.28:.12,.18,name==='brace'?4000:550);
 notes.forEach((hz,i)=>this.tone(bus,this.ctx.currentTime+.01+i*.09,hz,.16,.14,name==='impact'?'sawtooth':'triangle'));}
}
