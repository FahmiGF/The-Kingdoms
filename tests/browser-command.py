"""Run against npm start. Verify the three command screens, mixer, and 25 GLBs."""
import subprocess
from playwright.sync_api import sync_playwright
fixture = """
import {newGame,spawn,place} from './src/kingdoms/sim.js';
import {recon} from './src/sim/Diplomacy.ts';
const s=newGame({mode:'Sandbox',faction:'Humans',era:5,free:true,opponents:2});
const f=s.buildings.find(b=>b.owner!==s.faction&&b.name==='Town Hall');spawn(s,'Prospector',f.x-1,f.z,s.faction);
s.treaties[f.owner]='Neutral';place(s,'Trading Outpost',10,10);recon(s);console.log(JSON.stringify(s));
"""
save=subprocess.check_output(['node','--input-type=module','-e',fixture])
with sync_playwright() as pw:
    browser=pw.chromium.launch(args=['--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':1440,'height':920})
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    page.goto('http://127.0.0.1:5173/')
    page.wait_for_selector('[data-act=start]')
    page.locator('#import-file').set_input_files({'name':'command.json','mimeType':'application/json','buffer':save})
    page.locator('[data-act=commander]').first.click()
    assert page.locator('.medallion').count()==28
    page.locator('[data-act=cmd-filter][data-value="Naval Admiral"]').click()
    page.locator('[data-act=cmd-view][data-value="Admiral Yi Sun-sin"]').click()
    page.locator('[data-act=cmd-select]').click()
    assert page.locator('[data-act=cmd-select]').is_disabled()
    page.keyboard.press('Escape')
    page.keyboard.press('t')
    assert page.locator('.tech-matrix header').all_text_contents()==['Era','Production','General','Defense','Offense','Elite / Special']
    page.locator('#tech-search').fill('bauxite')
    assert page.locator('.tech-node:visible').count()>0
    page.keyboard.press('Escape')
    page.locator('[data-act=diplomacy]').first.click()
    assert 'Undiscovered' in page.locator('.diplomat').inner_text()
    page.locator('.deal-icon').filter(has_text='Possible').first.hover()
    assert 'Expected Profit:' in page.locator('.deal-icon:hover em').inner_text()
    page.locator('[data-act=dip-unknown]').first.click()
    assert page.locator('[data-act=dip-negotiate]').is_disabled()
    page.keyboard.press('Escape')
    page.keyboard.press('o')
    for name in ['master','music','sfx','ambient','ui','voice']:
        assert page.locator('[data-pref='+name+']').count()==1
    page.locator('[data-pref=sfx]').fill('29')
    assert page.evaluate("JSON.parse(localStorage.getItem('kingdoms.mix')).sfx")==.29
    page.keyboard.press('Escape')
    checks=page.evaluate("""async()=>{
      const {catalog}=await import('/src/data/buildings.ts');
      const {AssetManager}=await import('/src/render/AssetManager.ts');
      const am=new AssetManager(),manifest=await am.manifest;
      for(const d of Object.values(catalog).filter(d=>d.v10)){
        const g=await am.loader.loadAsync('/public/assets/models/'+manifest[d.name]);
        if(!g.scene.getObjectByProperty('isMesh',true))throw Error(d.name);
      }
      const {AudioManager}=await import('/src/audio/AudioManager.ts');
      const a=new AudioManager();await a.unlock();
      a.set('muted',false);a.set('master',.6);a.set('sfx',.3);
      a.weapon('blade',3);await new Promise(r=>setTimeout(r,280));
      const result=[a.master.gain.value,a.sfx.gain.value];clearInterval(a.timer);await a.ctx.close();return result;
    }""")
    assert abs(checks[0]-.6)<.02 and abs(checks[1]-.3)<.02,checks
    assert not errors,errors
    browser.close()
    print('Browser passed commander selection, research filters, locked diplomacy, gold preview, Web Audio gains and 25 GLB imports.')
