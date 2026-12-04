import {palettes,keySettings} from './Accessibility.ts';
const levels=['Low','Medium','High','Ultra'];
const groups: [string,[string,string,string[]|boolean|number,number?][]][]=[
 ['Gameplay & Advisor',[
 ['autosave','Periodic auto-save',['2m','1m','5m','Off']],['commanderVoice','Commander voice over',true],['skipSeenCutscenes','Auto-skip previously seen cutscenes',false],['advisor','Advisor hints',true],['advisorMode','Advisor mode',['Full Tutorial','Contextual Hints Only','Disabled']],['frequency','Random events',['Standard','Rare','Chaotic','Off']],['autoPause','Auto-pause on event',true]]],
 ['Display & Performance',[
 ['resolution','Render resolution',['Native (100%)','1920×1080','1600×900','1280×720','75% Scale']],['upscale','UI upscaling',false],['windowMode','Window mode',['Windowed','Borderless','Full Screen']],['performance','Performance impact',2,3],['memory','Memory impact',2,3]]],
 ['Accessibility',[['palette','Team and minimap colors',palettes],['uiScale','Interface scale',['100%','85%','90%','95%','105%','110%','115%','120%','125%','130%']]]],
 ['Advanced Graphics',[
 ['vsync','Vertical sync',true],['fps','Frame limiter',['Disabled','30 FPS','60 FPS','120 FPS','144 FPS']],['aa','Anti-aliasing',['FXAA','Off','MSAA 4X','MSAA 8X']],['textures','High-resolution assets',true],['effects','Visual effects',['High','Medium','Low']]]],
 ['Lighting & Shadows',[
 ['bloom','Bloom',true],['lighting','Dynamic lighting',true],['shadows','Shadows',true],['shadowSize','Shadow resolution',['2048','1024','4096']]]],
 ['Terrain & Overlay',[
 ['terrain','Terrain quality',['High','Medium','Low']],['geometry','High-detail geometry',true],['clutter','High-detail clutter',true],['terrainTextures','Terrain textures',true],['ao','Ambient occlusion',true],['overlay','Screen-space overlay',true]]],
 ['Water',[
 ['water','High-resolution water',true],['shader','High-quality water shader',true],['reflections','Water reflections',['1 Pass','Off','2 Passes','4 Passes']]]],
 ['Animated Units & Leaders',[['animation','Animation and portrait quality',['High','Medium','Low']]]],
 ['Audio & Adaptive Music',[['master','Master',80,100],['music','Music',70,100],['sfx','Combat & weapon effects',85,100],['ambient','Environment & ambience',65,100],['ui','UI & notifications',75,100],['voice','Advisor & commander voice',85,100],['muted','Mute',false]]]
];
const fields=groups.flatMap(g=>g[1]);
export function readSettings(storage){
 let values={};try{values=JSON.parse(storage.getItem('kingdoms.settings.8'))||{};}catch{}
 return Object.fromEntries(fields.map(([k,,type,max])=>{const v=values[k];return [k,Array.isArray(type)?type.includes(v)?v:type[0]:typeof type==='boolean'?typeof v==='boolean'?v:type:Number.isFinite(v)?Math.max(0,Math.min(max,v)):type];}));
}
export function saveSettings(storage,prefs){storage.setItem('kingdoms.settings.8',JSON.stringify(prefs));}
export function settingsModal(p){
 function group([name,rows]){
  const controls=rows.map(([k,label,type,max])=>{
   let input;
   if(Array.isArray(type))input='<select data-pref="'+k+'">'+type.map(a=>'<option '+(p[k]===a?'selected':'')+'>'+a+'</option>').join('')+'</select>';
   else if(typeof type==='boolean')input='<input data-pref="'+k+'" type="checkbox" '+(p[k]?'checked':'')+'>';
   else input='<span><input data-pref="'+k+'" type="range" min="0" max="'+max+'" value="'+p[k]+'"><output>'+(max===3?levels[p[k]]:p[k]+'%')+'</output></span>';
   return '<label>'+label+input+'</label>';
  }).join('');
  return '<section><h3>'+name+'</h3>'+controls+(name==='Accessibility'?keySettings():'')+(name==='Gameplay & Advisor'?'<button data-act="reset-tips">Reset completed advisor tips</button>':'')+'</section>';
 }
 return ['Settings','<div class="chart-settings"><div class="compass-rose" aria-hidden="true"><i></i><b>N</b></div>'+groups.slice(0,2).map(group).join('')+'<details><summary><span class="expand-label">Show advanced options</span><span class="collapse-label">Hide advanced options</span></summary>'+groups.slice(2,-1).map(group).join('')+'</details>'+group(groups.at(-1))+'</div>'];
}
