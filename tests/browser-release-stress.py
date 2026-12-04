"""Hardware release gate with a live 200-unit army, 20 ships and 20 aircraft."""
import json
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chrome',args=['--enable-gpu','--use-angle=d3d11'])
    page=browser.new_page(viewport={'width':1280,'height':800})
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.on('console',lambda msg: errors.append(msg.text) if msg.type=='error' and 'WebGLProgram' in msg.text else None)
    page.goto(os.getenv('KINGDOMS_URL','http://127.0.0.1:5173/'))
    state=page.evaluate("""async zoom=>{
      const {newGame,spawn,place}=await import('/src/kingdoms/sim.js');
      const {blankScenario}=await import('/src/modes/Scenario.ts');
      const {directive}=await import('/src/sim/TacticalOrders.ts');
      const {steer,commission}=await import('/src/sim/NavalSystem.ts');
      const {commissionAircraft}=await import('/src/sim/AirNavLayer.ts');
      const {Valley}=await import('/src/kingdoms/valley.js');
      const render=Valley.prototype.render;
      Valley.prototype.render=function(...args){render.apply(this,args);window.stressView=this;};
      const scenario=blankScenario(36);scenario.starts=[{x:6,z:7}];scenario.era=5;
      scenario.tiles=Array.from({length:1296},(_,i)=>i%36>=26?'s':'g').join('');
      const s=newGame({mode:'Sandbox',scenario,faction:'Humans',free:true,weatherMode:'Harsh'});
      s.weather.seed=0;s.units=[];
      for(let x=2;x<23;x++){
        place(s,'Wooden Wall',x,3);s.roads[x+',7']={tier:1};s.roads[x+',8']={tier:2};
      }
      for(let i=0;i<200;i++){
        const x=3+i%20,z=9+Math.floor(i/20);
        const u=spawn(s,['Militia','Slinger','Crossbowman','Basic Worker'][i%4],x,z,s.faction);
        directive(s,u,'Patrol',{x,z:z+10});
      }
      for(let i=0;i<20;i++){
        const boat=commission(s,'Wooden Tiny Boat',s.faction,{x:27+i%4,z:5+Math.floor(i/4)});
        steer(s,boat,{x:27+i%4,z:29+Math.floor(i/4)});
        commissionAircraft(s,'Fighter Jet',s.faction,{x:7+i%10,z:12+Math.floor(i/10)});
      }
      s.camera={x:17,z:14,zoom};
      return s;
    }""",float(os.getenv('KINGDOMS_STRESS_ZOOM','22')))
    page.locator('#import-file').set_input_files({'name':'stress.json','mimeType':'application/json','buffer':json.dumps(state).encode()})
    page.wait_for_function("window.stressView?.state?.units?.length===200")
    profiling=bool(os.getenv('KINGDOMS_PROFILE'))
    if profiling:
        cdp=page.context.new_cdp_session(page)
        cdp.send('Profiler.enable')
        cdp.send('Profiler.start')
    result=page.evaluate("""async()=>{
      const v=stressView, timestamps=[],renderCosts=[];
      let frames=0,visible=0;
      const original=v.render.bind(v);
      return new Promise(resolve=>{v.render=function(...args){
        const started=performance.now();original(...args);frames++;
        if(frames<=180)return;
        timestamps.push(performance.now());renderCosts.push(performance.now()-started);
        if(timestamps.length===1)visible=[...v.models.values()].filter(m=>m.visible).length;
        if(timestamps.length<601)return;
        v.render=original;
        const gl=v.r.getContext(),d=timestamps.slice(1).map((x,i)=>x-timestamps[i]).sort((a,b)=>a-b);
        resolve({fps:600000/(timestamps.at(-1)-timestamps[0]),p95:d[569],p99:d[593],visible,
         walls:v.state.buildings.filter(b=>b.name==='Wooden Wall').length,roadBatches:v.roads.children.filter(m=>m.isInstancedMesh).length,units:v.state.units.length,ships:v.state.fleet.length,air:v.state.air.length,
         shadows:v.r.shadowMap.enabled,weather:v.weatherView.group.visible,
         drawnInstances:[...v.armyInstances.batches.values()].reduce((n,b)=>n+b.mesh.count,0),patrolling:v.state.units.filter(u=>u.tactic?.kind==='Patrol').length,zoom:v.zoom,batches:v.armyInstances.batches.size,renderMs:renderCosts.reduce((a,b)=>a+b)/600,draws:v.r.info.render.calls,gpu:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)});
      };});
    }""")
    if profiling:
        profile=cdp.send('Profiler.stop')['profile']
        nodes={n['id']:n for n in profile['nodes']}
        from collections import Counter
        counter=Counter()
        for idx,delta in zip(profile['samples'],profile['timeDeltas']):
            f=nodes[idx]['callFrame']
            counter[(f['functionName'],f['url'].split('/')[-1],f['lineNumber'])]+=delta
        print(counter.most_common(24),flush=True)
    print(json.dumps(result),flush=True)
    assert not errors,errors
    assert result['walls']>=16 and result['roadBatches']>0 and result['drawnInstances']>=190 and result['patrolling']==200 and result['units']>=200 and result['ships']>=20 and result['air']>=20 and result['weather'] and result['shadows']
    assert result['fps']>=60 and result['p95']<=1000/60,result
    browser.close()
