"""Measure the Phase 1 camera and HUD in a hardware-backed browser."""
import os
import json
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(channel='chrome', args=['--enable-gpu', '--use-angle=d3d11'])
    page = browser.new_page(viewport={'width': 1280, 'height': 800})
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(os.getenv('KINGDOMS_URL', 'http://127.0.0.1:5173/'))
    page.locator('[data-act=start]').click()
    page.locator('[data-act=campaign]').click()
    page.wait_for_selector('#mission:text("Fortify")')
    result = page.evaluate("""async () => {
      const {Valley}=await import('/src/kingdoms/valley.js');
      const original=Valley.prototype.render;
      const frames=[],values=[];
      return new Promise(resolve => {
        Valley.prototype.render=function(...args){
          original.apply(this,args);window.testView=this;
          const frame=frames.push(performance.now());
          if(frame===90||frame===200){
            this.r.domElement.dispatchEvent(new WheelEvent('wheel',{deltaY:frame===90?2400:-2400}));
          }
          if(frame===105||frame===175||frame===270)values.push(this.zoom);
          if(frame===300){
            Valley.prototype.render=original;
            const gl=this.r.getContext();
            resolve({fps:210000/(frames[299]-frames[89]),values,
              renderer:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)});
          }
        };
      });
    }""")
    assert result['values'][1] > result['values'][0] > result['values'][2], result
    page.mouse.move(330,260)
    page.mouse.down()
    page.mouse.move(840,560,steps=5)
    page.mouse.up()
    page.wait_for_selector('#deck [data-unit]')
    assert page.locator('#deck .tactics > *').count() == 12
    for width,height in [(1280,800),(1100,768)]:
        page.set_viewport_size({'width':width,'height':height})
        ratio=page.evaluate("""() => {
          const bounds=id=>document.getElementById(id).getBoundingClientRect();
          return (Math.max(bounds('battle-top').bottom,bounds('advisor').bottom,bounds('alerts').bottom)
            +innerHeight-Math.min(...['ore-map','deck','activity','orbs','tools'].map(id=>bounds(id).top)))/innerHeight;
        }""")
        assert ratio < .25, (width,height,ratio)
        print(f'{width}x{height} HUD {ratio:.1%}',flush=True)
    # Load a sandbox with a worker and a hero so every command slot is available.
    save=page.evaluate("""async()=>{
      const {newGame,spawn}=await import('/src/kingdoms/sim.js');
      const {newHeroProgress}=await import('/src/kingdoms/heroes.js');
      const s=newGame({mode:'Sandbox',faction:'Humans',size:32,era:5,opponents:0,free:true,neutralDensity:'Off'});
      const hero=spawn(s,'Thor',12,12,s.faction);hero.hero=newHeroProgress();
      spawn(s,'Basic Worker',13,12,s.faction);s.camera={x:12,z:12,zoom:8};
      return s;
    }""")
    page.locator('#import-file').set_input_files({'name':'controls.json','mimeType':'application/json','buffer':json.dumps(save).encode()})
    page.wait_for_function("testView.state.mode==='Sandbox'")
    page.locator('.battle-cutscene').wait_for(state='visible')
    page.keyboard.press('Escape')
    page.locator('.battle-cutscene').wait_for(state='hidden')
    def select_unit(name):
        point=page.evaluate("""name=>{
          const v=testView,u=v.state.units.findLast(u=>u.name===name);
          const p=new THREE.Vector3(u.x,0,u.z).project(v.cam);
          return [(p.x+1)*innerWidth/2,(1-p.y)*innerHeight/2];
        }""",name)
        page.mouse.click(*point)
        page.wait_for_function("name=>document.querySelector('#deck .lead b')?.textContent===name",arg=name)
    select_unit('Thor')
    for key,command in [('Q','Ability'),('W','Move'),('E','Patrol'),('A','Attack Nearby'),('R','Hold'),('S','Stop'),('D','Column'),('Z','Wedge'),('X','Loose'),('C','Shielded'),('V','Square')]:
        assert page.locator(f'#deck [data-tactic="{command}"]').is_visible()
        page.keyboard.press(key.lower())
        if command in ['Move','Patrol','Attack Nearby']:
            assert command in page.locator('#notice').inner_text()
        if command in ['Hold','Stop']:
            assert page.evaluate("testView.state.units.findLast(u=>u.name==='Thor').tactic.kind")==command
        if command in ['Column','Wedge','Loose','Shielded','Square']:
            assert page.evaluate("testView.state.units.findLast(u=>u.name==='Thor').formation")==command
        assert not page.locator('#panel').evaluate('el=>el.open')
    select_unit('Basic Worker')
    page.keyboard.press('f')
    assert page.locator('#deck [data-tactic="T"]').is_visible()
    page.keyboard.press('v')
    assert page.locator('#deck [data-tactic="Mg"]').is_visible()
    page.keyboard.press('e')
    assert page.evaluate("testView.state.units.findLast(u=>u.name==='Basic Worker').tactic.resource")=='Mg'
    print(result,flush=True)
    assert result['fps'] >= 60, result
    assert not errors, errors
    browser.close()
