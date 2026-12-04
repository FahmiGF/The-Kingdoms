"""Brew and cast Meteor from a completed factory, including cancellation and cooldown."""
import json
from playwright.sync_api import sync_playwright
from browser_runtime import launch_browser

with sync_playwright() as pw:
    browser = launch_browser(pw)
    page = browser.new_page(viewport={'width': 1280, 'height': 800})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto('http://127.0.0.1:5173/')
    state = page.evaluate("""async () => {
      const {newGame,place}=await import('/src/kingdoms/sim.js');
      const {Valley}=await import('/src/kingdoms/valley.js');
      const original=Valley.prototype.render;
      Valley.prototype.render=function(...args){original.apply(this,args);window.v=this;};
      const s=newGame({mode:'Sandbox',size:32,era:4,free:true,faction:'Humans',opponents:0,neutralDensity:'Off'});
      for(let x=10;x<18;x++)for(let z=10;z<18;z++)if(place(s,'Spell Factory',x,z,true)==='Ready'){
       place(s,'Spell Factory',x,z);s.camera={x,z,zoom:12};return s;}
    }""")
    page.locator('#import-file').set_input_files({'name':'arcane.json','mimeType':'application/json','buffer':json.dumps(state).encode()})
    page.wait_for_function("window.v?.state?.buildings.some(b=>b.name==='Spell Factory')")
    point = page.evaluate("""()=>{const b=v.state.buildings.find(b=>b.name==='Spell Factory');
      const p=new THREE.Vector3(b.x,0,b.z).project(v.cam);return [(p.x+1)*innerWidth/2,(1-p.y)*innerHeight/2];}""")
    page.mouse.click(*point)
    page.locator('[data-act=spell-factory]').click()
    page.locator('[data-act=brew][data-value=Meteor]').click()
    page.wait_for_function("v.state.buildings.find(b=>b.name==='Spell Factory').brewing?.name==='Meteor'")
    page.keyboard.press('Escape')
    # Advance the paid brew in simulation time, while all targeting still uses the UI.
    page.evaluate("""async()=>{const {tick}=await import('/src/kingdoms/sim.js');for(let i=0;i<251;i++)tick(v.state,.1);}""")
    page.locator('[data-spell="0"]:enabled').click()
    page.keyboard.press('Escape')
    assert page.evaluate("v.state.spellStock.includes('Meteor') && !document.getElementById('panel').open")
    page.keyboard.press('1')
    page.mouse.move(*point)
    page.mouse.click(*point)
    page.wait_for_function("v.state.spellZones?.some(z=>z.name==='Meteor')")
    assert page.evaluate("v.state.spellCooldowns.Meteor>v.state.time && !v.state.spellStock.length")
    assert not errors, errors
    browser.close()
    print('Chromium verified Spell Factory brew, tray, cancel, keyboard targeting, cast and cooldown.')
