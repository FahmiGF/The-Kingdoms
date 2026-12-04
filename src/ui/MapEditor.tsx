import {factions} from '../data/factions.ts';
import {clans} from '../data/frontier.ts';
import {minerals} from '../data/resources.ts';
import {archipelagoScenario,blankScenario,readScenario,scenarioModes,scenarioTiles,triggerUnits,type Scenario} from '../modes/Scenario.ts';
import {weatherModes} from '../sim/WeatherSystem.ts';

const storageKey = 'kingdoms.map-editor';
const option = (value:string|number,label=value) =>
  '<option value="'+String(value).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;')+'">'
  +String(label).replaceAll('&','&amp;').replaceAll('<','&lt;')+'</option>';

export class MapEditor {
  map:Scenario;
  history:Scenario[]=[];
  cursor={x:0,z:0};

  constructor(){
    this.map=blankScenario();
    try {
      const last=localStorage.getItem(storageKey);
      if(last)this.map=readScenario(last);
    } catch {}
  }

  mount(host:HTMLElement, play: (scenario, options)=>void) {
    host.innerHTML=`<div class="scenario-editor">
      <div class="scenario-tools">
        <label>Scenario name <input data-map="name" maxlength="80"></label>
        <label>Starting era <select data-map="era">${['Tribal','Classical','Medieval','Renaissance','Modern'].map((n,i)=>option(i+1,n)).join('')}</select></label>
        <label>Brush <select data-map="brush">
          <optgroup label="Terrain">${Object.entries(scenarioTiles).map(([k,[n]])=>option(k,n)).join('')}</optgroup>
          <optgroup label="Placements">${[['start','Player start'],['rival','Rival start'],['vein','Mineral vein'],
          ['camp','Guardian camp'],['trigger','Wave or boss trigger'],['erase','Erase placement']].map(([k,n])=>option(k,n)).join('')}</optgroup>
        </select></label>
        <div data-map-options="vein" hidden><label>Mineral <select data-map="metal">${Object.entries(minerals).map(([k,v])=>option(k,v.name)).join('')}</select></label></div>
        <div data-map-options="camp" hidden><label>Clan <select data-map="clan">${clans.filter(c=>c[0]!=='Black-Sail Sea Corsairs').map(c=>option(c[0])).join('')}</select></label></div>
        <div data-map-options="trigger" hidden class="scenario-trigger-fields">
          <label>Trigger <select data-map="kind"><option value="wave">Wave</option><option value="boss">Boss</option></select></label>
          <label>At match second <input data-map="at" type="number" min="0" max="3600" value="45"></label>
          <label>Unit <select data-map="unit">${triggerUnits.map(name=>option(name)).join('')}</select></label>
          <label>Owner <select data-map="owner">${Object.keys(factions).map(name=>option(name)).join('')}</select></label>
          <label>Count <input data-map="count" type="number" min="1" max="32" value="4"></label>
        </div>
        <div class="scenario-commands">
          <button type="button" data-map="archipelago">80% sea archipelago</button>
          <button type="button" data-map="undo">Undo</button>
          <button type="button" data-map="import">Import JSON</button>
          <button type="button" data-map="export">Export JSON</button>
          <input data-map="file" type="file" accept=".json,application/json" hidden>
        </div>
        <div class="scenario-launch">
          <label>Mode <select data-map="mode">${scenarioModes.map(mode=>option(mode)).join('')}</select></label>
          <label>Faction <select data-map="faction">${Object.keys(factions).map(name=>option(name)).join('')}</select></label>
          <label>Weather <select data-map="weather">${weatherModes.map(mode=>option(mode)).join('')}</select></label>
          <button type="button" data-map="play">Play scenario</button>
        </div>
      </div>
      <div class="scenario-preview">
        <canvas data-map="canvas" tabindex="0" aria-label="Map grid. Arrow keys move the cursor. Enter paints a tile."></canvas>
        <p data-map="status" role="status"></p>
        <ul data-map="events" class="scenario-events" aria-label="Scripted triggers"></ul>
      </div>
    </div>`;
    const node = <T extends HTMLElement>(id:string) => host.querySelector<T>('[data-map="'+id+'"]');
    const value = (id:string) => node<HTMLInputElement|HTMLSelectElement>(id).value;
    const board=node<HTMLCanvasElement>('canvas');
    const ctx=board.getContext('2d');
    const status=node<HTMLParagraphElement>('status');
    const note=(text:string)=>{status.textContent=text;};
    node<HTMLSelectElement>('unit').value='Militia';
    node<HTMLSelectElement>('owner').value='Goblins';
    const stored=()=>{
      try{localStorage.setItem(storageKey,JSON.stringify(readScenario(this.map)));}catch{}
    };
    const checkpoint=()=>{
      this.history.push(structuredClone(this.map));
      if(this.history.length>30)this.history.shift();
    };
    const sync=()=>{
      node<HTMLInputElement>('name').value=this.map.name;
      node<HTMLSelectElement>('era').value=String(this.map.era);
      this.cursor={x:Math.min(this.cursor.x,this.map.size-1),z:Math.min(this.cursor.z,this.map.size-1)};
    };
    const draw=()=>{
      const {size,tiles,starts,veins,camps,triggers}=this.map,px=Math.floor(704/size);
      if(board.width!==size*px)board.width=board.height=size*px;
      for(let i=0;i<tiles.length;i++){
        ctx.fillStyle=scenarioTiles[tiles[i]][1];
        ctx.fillRect((i%size)*px,Math.floor(i/size)*px,px,px);
      }
      const marker=(p,label,color)=>{
        ctx.fillStyle='#141819';ctx.fillRect(p.x*px,p.z*px,px,px);
        ctx.fillStyle=color;ctx.font='bold '+Math.max(7,px*.64)+'px sans-serif';ctx.textAlign='center';
        ctx.textBaseline='middle';ctx.fillText(label,(p.x+.5)*px,(p.z+.54)*px);
      };
      for(const vein of veins)marker(vein,vein.metal,'#ffe299');
      for(const camp of camps)marker(camp,'◇','#e4a29d');
      for(const t of triggers)marker(t,t.kind==='boss'?'♜':'!','#ffa387');
      starts.forEach((p,i)=>marker(p,i+1,i===0?'#bce6d6':'#febe91'));
      ctx.strokeStyle='#fff';ctx.lineWidth=2;
      ctx.strokeRect(this.cursor.x*px+1,this.cursor.z*px+1,px-2,px-2);
      const tile=tiles[this.cursor.z*size+this.cursor.x];
      board.setAttribute('aria-label','Map grid tile '+this.cursor.x+', '+this.cursor.z+' '+scenarioTiles[tile][0]+'. Arrow keys move, Enter paints.');
      node('events').replaceChildren(...triggers.map((t,i)=>{
        const row=document.createElement('li'),remove=document.createElement('button');
        row.textContent=t.at+'s · '+t.unit+' ×'+t.count+' at '+t.x+', '+t.z+' ';
        remove.type='button';remove.textContent='Remove';remove.setAttribute('aria-label','Remove trigger '+(i+1));
        remove.onclick=()=>{checkpoint();this.map.triggers.splice(i,1);stored();draw();};
        row.append(remove);return row;
      }));
      node<HTMLButtonElement>('undo').disabled=!this.history.length;
    };
    const paint=(brush:string,p)=>{
      const tile=p.z*this.map.size+p.x;
      if(Object.hasOwn(scenarioTiles,brush)){
        this.map.tiles=this.map.tiles.slice(0,tile)+brush+this.map.tiles.slice(tile+1);
      }else{
        const same=t=>t.x===p.x&&t.z===p.z;
        const permitted=!['c','s','d'].includes(this.map.tiles[tile]);
        if(brush!=='erase'&&!permitted){note('Use a walkable tile for this placement.');return;}
        if(brush==='start')this.map.starts=[p,...this.map.starts.slice(1).filter(t=>!same(t))];
        if(brush==='rival'&&!this.map.starts.some(same)&&this.map.starts.length<6)this.map.starts.push(p);
        if(brush==='vein')this.map.veins=[...this.map.veins.filter(t=>!same(t)),{...p,metal:value('metal')}];
        if(brush==='camp')this.map.camps=[...this.map.camps.filter(t=>!same(t)),{...p,name:value('clan')}];
        if(brush==='trigger'){
          const kind=value('kind')==='boss'?'boss':'wave',at=Number(value('at')),count=kind==='boss'?1:Number(value('count'));
          if(!Number.isFinite(at)||at<0||at>3600||!Number.isInteger(count)||count<1||count>32){
            note('Enter a time from 0 to 3600 and a count from 1 to 32.');return;
          }
          this.map.triggers.push({...p,kind,at,count,unit:value('unit'),owner:value('owner')});
        }
        if(brush==='erase'){
          this.map.veins=this.map.veins.filter(t=>!same(t));
          this.map.camps=this.map.camps.filter(t=>!same(t));
          this.map.triggers=this.map.triggers.filter(t=>!same(t));
          this.map.starts=this.map.starts.filter((t,i)=>i===0||!same(t));
        }
      }
      note('Tile '+p.x+', '+p.z);
      draw();
    };
    const tileAt=(e:PointerEvent)=>{
      const rect=board.getBoundingClientRect(),size=this.map.size;
      return {x:Math.max(0,Math.min(size-1,Math.floor((e.clientX-rect.left)/rect.width*size))),
        z:Math.max(0,Math.min(size-1,Math.floor((e.clientY-rect.top)/rect.height*size)))};
    };
    let drag:number|null=null;
    board.onpointerdown=e=>{
      if(e.button!==0)return;
      checkpoint();this.cursor=tileAt(e);paint(value('brush'),this.cursor);
      if(Object.hasOwn(scenarioTiles,value('brush'))){drag=e.pointerId;board.setPointerCapture(e.pointerId);}
      else stored();
    };
    board.onpointermove=e=>{
      if(drag!==e.pointerId)return;
      const p=tileAt(e);
      if(p.x===this.cursor.x&&p.z===this.cursor.z)return;
      // Fill cells between pointer samples so a quick stroke stays continuous.
      const old=this.cursor,n=Math.max(Math.abs(p.x-old.x),Math.abs(p.z-old.z));
      for(let i=1;i<=n;i++){
        this.cursor={x:Math.round(old.x+(p.x-old.x)*i/n),z:Math.round(old.z+(p.z-old.z)*i/n)};
        paint(value('brush'),this.cursor);
      }
    };
    board.onpointerup=board.onpointercancel=()=>{drag=null;stored();};
    board.onkeydown=e=>{
      const arrows={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
      if(arrows[e.key]){
        e.preventDefault();const [x,z]=arrows[e.key],edge=this.map.size-1;
        this.cursor={x:Math.max(0,Math.min(edge,this.cursor.x+x)),z:Math.max(0,Math.min(edge,this.cursor.z+z))};
        draw();
      }
      if(e.key==='Enter'||e.key===' '){e.preventDefault();checkpoint();paint(value('brush'),this.cursor);stored();}
    };
    node('brush').onchange=()=>{
      for(const field of host.querySelectorAll<HTMLElement>('[data-map-options]'))field.hidden=field.dataset.mapOptions!==value('brush');
    };
    node('name').onchange=()=>{checkpoint();this.map.name=value('name');stored();draw();};
    node('era').onchange=()=>{checkpoint();this.map.era=Number(value('era'));stored();draw();};
    node('archipelago').onclick=()=>{checkpoint();this.map=archipelagoScenario(this.map.size,this.map.seed);sync();stored();draw();};
    node('undo').onclick=()=>{this.map=this.history.pop()??this.map;sync();stored();draw();};
    node('import').onclick=()=>node<HTMLInputElement>('file').click();
    node<HTMLInputElement>('file').onchange=async e=>{
      const input=e.currentTarget as HTMLInputElement,file=input.files?.[0];
      if(!file)return;
      try{
        if(file.size>200000)throw Error('Scenario files must be smaller than 200 KB.');
        const next=readScenario(await file.text());
        checkpoint();this.map=next;sync();draw();stored();note('Scenario imported.');
      }catch(error){note(error.message);}
      finally{input.value='';}
    };
    node('export').onclick=()=>{
      try{
        const scenario=readScenario(this.map);
        const url=URL.createObjectURL(new Blob([JSON.stringify(scenario)],{type:'application/json'}));
        const link=document.createElement('a');
        const filename=scenario.name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
        link.href=url;link.download=(filename||'scenario')+'.json';
        link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);note('Scenario exported.');
      }catch(error){note(error.message);}
    };
    node('play').onclick=()=>{
      try{play(readScenario(this.map),{mode:value('mode'),faction:value('faction'),weatherMode:value('weather')});}
      catch(error){note(error.message);}
    };
    sync();draw();
  }
}
