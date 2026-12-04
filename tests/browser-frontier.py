"""Exercise frontier views and load each new asset through Three.js in Chromium."""
from playwright.sync_api import sync_playwright
from browser_runtime import launch_browser
with sync_playwright() as pw:
    browser=launch_browser(pw)
    page=browser.new_page(viewport={'width':1200,'height':820})
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto('http://127.0.0.1:5173/')
    page.locator('[data-act=start]').click()
    page.locator('#neutral-density').select_option('Dense')
    page.locator('[data-act=sandbox]').click()
    page.keyboard.down('Alt')
    page.wait_for_selector('#ore-labels span')
    assert '[Mg]' in page.locator('#ore-labels').inner_text()
    page.keyboard.up('Alt')
    page.keyboard.press('t')
    page.locator('[data-act=tree-layout][data-value=Buildings]').click()
    assert page.locator('.dep-band').count()==5
    page.locator('[data-act=tree-node][data-value="Magnetic Factorium"]').click()
    assert 'Arsenal' in page.locator('.branch-info').inner_text()
    page.locator('[data-act=tree-layout][data-value=Branches]').click()
    assert page.locator('.spokes section').count()==3
    names=page.evaluate(r"""async()=>{const {AssetManager}=await import('/src/render/AssetManager.ts');const a=new AssetManager(),m=await a.manifest;
      const files=Object.values(m).filter(f=>/^(resources|factoriums|neutrals)\//.test(f));
      for(const f of files){const g=await a.loader.loadAsync('/public/assets/models/'+f);if(!g.scene.getObjectByProperty('isMesh',true))throw Error(f);}
      return files.length;}""")
    assert names>=40
    assert not errors,errors
    browser.close()
    print(f'Played dense sandbox, inspected mineral badges and both building trees, imported {names} frontier models.')
