"""Exercise the Air Update through the game HUD and Three.js loader with npm start running."""
import subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser_runtime import launch_browser

fixture = """
import {newGame,place} from './src/kingdoms/sim.js';
const s=newGame({mode:'Sandbox',opponents:0,era:5,free:true,faction:'Humans'});
if(!place(s,'Tribal Roost',10,9).endsWith('placed'))throw Error('Invalid fixture');
console.log(JSON.stringify(s));
"""
save = subprocess.check_output(['node','--input-type=module','-e',fixture])
with sync_playwright() as pw:
    browser=launch_browser(pw)
    page=browser.new_page(viewport={'width':1200,'height':800})
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    page.goto('http://127.0.0.1:5173/')
    page.wait_for_selector('[data-act=start]')
    page.evaluate("""async () => {
      const {Valley}=await import('/src/kingdoms/valley.js'), render=Valley.prototype.render;
      Valley.prototype.render=function(...args){window.testValley=this;return render.apply(this,args);};
    }""")
    page.locator('#import-file').set_input_files({'name':'air.json','mimeType':'application/json','buffer':save})
    page.locator('.metals').hover()
    assert page.locator('.metal-tray').is_visible()
    page.wait_for_function("testValley.state?.buildings.some(b=>b.name==='Tribal Roost') && testValley.models.get(testValley.state.buildings.at(-1).id)?.userData.imported")
    def pick(kind):
        pos=page.evaluate("""kind=>{
          const v=testValley,u=kind==='roost'?v.state.buildings.at(-1):v.state.air[0];
          const p=v.models.get(u.id).position.clone().project(v.cam),r=v.r.domElement.getBoundingClientRect();
          return [r.left+(p.x+1)*r.width/2,r.top+(1-p.y)*r.height/2];
        }""",kind)
        page.mouse.click(*pos)
    pick('roost')
    page.locator('[data-act=airfield]').click()
    page.locator('[data-act=recruit-air][data-value=Hawk]').click()
    page.keyboard.press('Escape')
    page.wait_for_function("testValley.models.get(testValley.state.air[0]?.id)?.userData.rig?.wingL")
    # Hold the clock while projecting the airborne target so the pick tests geometry alone.
    page.keyboard.press('Escape')
    for _ in range(3):
        page.locator('#panel [data-act=speed]').click()
    page.keyboard.press('Escape')
    pick('hawk')
    page.wait_for_function("document.querySelector('#deck .lead b')?.textContent==='Hawk'")
    files=sorted(p.name for p in (Path(__file__).resolve().parents[1]/'public/assets/models/air').glob('*.glb'))
    count=page.evaluate("""async files => {
      const v=testValley;
      for(const file of files){
        const g=await v.assets.loader.loadAsync('/public/assets/models/air/'+file);
        if(!g.scene.getObjectByProperty('isMesh',true))throw Error(file);
      }
      return files.length;
    }""",files)
    assert count==30 and not errors,(count,errors)
    browser.close()
    print('Browser passed metals tray, roost recruitment, airborne picking, wing rig and all 30 air model imports.')
