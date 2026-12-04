"""With npm start running, smoke-test the Sea Update in an isolated Chromium session."""
import subprocess
from playwright.sync_api import sync_playwright
from browser_runtime import launch_browser

fixture = """
import {newGame,place} from './src/kingdoms/sim.js';
import {coastalSite,launchShip} from './src/sim/NavalSystem.ts';
import {harbors} from './src/data/ships.ts';
const s=newGame({mode:'Sandbox',seaMap:'Archipelago of Broken Crowns',era:5,free:true});
for(let i=0;i<s.terrain.length;i++){
 const x=i%s.size,z=Math.floor(i/s.size);
 if(coastalSite(s,harbors['Maritime Port'],x,z)){place(s,'Maritime Port',x,z);break;}
}
launchShip(s,'Trading Boat',s.buildings.at(-1).id);
s.story={id:'guild',x:s.buildings[0].x,z:s.buildings[0].z,deferred:false};
console.log(JSON.stringify(s));
"""
save = subprocess.check_output(['node','--input-type=module','-e',fixture])
with sync_playwright() as pw:
    browser=launch_browser(pw)
    page=browser.new_page(viewport={'width':960,'height':640})
    errors=[]
    models=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    page.on('response',lambda r:models.append(r.url) if r.ok and '/naval/' in r.url else None)
    page.goto('http://127.0.0.1:5173/')
    page.locator('[data-act=start]').click()
    page.select_option('#sea-map',label='Archipelago of Broken Crowns')
    page.locator('[data-act=sandbox]').click()
    page.locator('#advisor details').wait_for()
    page.keyboard.press('o')
    page.locator('[data-pref=advisor]').uncheck()
    assert not page.locator('#advisor details').count()
    page.locator('.chart-settings details summary').click()
    page.locator('[data-pref=water]').uncheck()
    page.reload()
    page.locator('[data-act=continue]').click()
    page.keyboard.press('o')
    assert not page.locator('[data-pref=advisor]').is_checked()
    page.keyboard.press('Escape')
    page.locator('#import-file').set_input_files({'name':'fleet.json','mimeType':'application/json','buffer':save})
    page.wait_for_selector('[data-panel=story]')
    page.locator('[data-act=close]').click()
    page.locator('#story-badge').click()
    page.locator('[data-act=story-choice]').first.click()
    page.keyboard.press('g')
    page.wait_for_selector('[data-act=voyage]')
    assert any('trading-boat.glb' in url for url in models),models
    count=page.evaluate("""async () => {
      const manifest=await (await fetch('/public/assets/models/manifest.json')).json();
      const files=Object.values(manifest).filter(file=>file.startsWith('naval/'));
      const loader=new THREE.GLTFLoader();
      for(const file of files){const model=await loader.loadAsync('/public/assets/models/'+file);
       if(!model.scene.getObjectByProperty('isMesh',true))throw Error(file+' has no mesh');}
      return files.length;
    }""")
    assert count==27,count
    assert not errors,errors
    browser.close()
    print('Browser passed map selection, advisor persistence, event deferral and resolution, merchant GLB loading and maritime trade.')
