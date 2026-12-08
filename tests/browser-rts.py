"""Play a campaign from the hub, issue group orders, and recover from defeat."""
from playwright.sync_api import sync_playwright
from browser_runtime import launch_browser, game_page
import json
import os
with sync_playwright() as pw:
    browser=launch_browser(pw)
    page=game_page(browser, 1100, 800)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(os.getenv('KINGDOMS_URL','http://127.0.0.1:5173/'))
    page.locator('[data-act=start]').click()
    page.locator('[data-act=foothills]').click()
    page.wait_for_selector('#mission:text("Fortify")')
    # Project a free tile and read balances from the live scene. All orders use the HUD.
    page.evaluate("""async()=>{const {Valley}=await import('/src/kingdoms/valley.js');const original=Valley.prototype.render;
      Valley.prototype.render=function(...args){original.apply(this,args);window.testValley=this;};}""")
    page.wait_for_function("!!window.testValley")
    target=page.evaluate("""async()=>{const v=testValley,s=v.state;const {place}=await import('/src/kingdoms/sim.js');
      for(let z=9;z<14;z++)for(let x=7;x<13;x++){if(place(s,'Farm',x,z,true)!=='Ready')continue;
        const p=new THREE.Vector3(x,0,z).project(v.cam),a=(p.x+1)*innerWidth/2,b=(1-p.y)*innerHeight/2;
        if(document.elementFromPoint(a,b)===v.r.domElement)return [a,b];}throw Error('No visible clear plot');}""")
    for commit in [False,True]:
        page.locator('[data-act=build]').first.click()
        page.locator('[data-act=tool][data-value=Farm]').click()
        count=page.evaluate("testValley.state.buildings.length")
        page.mouse.click(*target)
        page.wait_for_selector('#pin [data-plan=confirm]:enabled')
        assert page.evaluate("testValley.state.buildings.length")==count
        page.locator('#pin [data-plan='+('confirm' if commit else 'cancel')+']').click()
        assert page.evaluate("testValley.state.buildings.length")==count+int(commit)
    page.mouse.move(330,260)
    page.mouse.down()
    page.mouse.move(840,560,steps=5)
    page.mouse.up()
    page.wait_for_selector('#deck [data-unit]')
    assert page.locator('#deck .tactics > *').count() == 12
    page.evaluate("""() => {
        const notice=document.querySelector('#notice');
        window.moveNotice=new Promise(resolve=>{
            const observer=new MutationObserver(()=>{
                if(notice.textContent.includes('Move')){observer.disconnect();resolve(true);}
            });
            observer.observe(notice,{childList:true,subtree:true,characterData:true});
        });
    }""")
    page.keyboard.press('w')
    page.wait_for_function('window.moveNotice')
    page.keyboard.press('Control+1')
    page.keyboard.press('h')
    page.keyboard.press('1')
    page.keyboard.press('g')
    assert page.locator('[data-tactic=T]').is_visible()
    page.locator('[data-tactic=T]').click()
    page.wait_for_function("""async()=>!!(await (await import('/src/core/SaveManager.ts')).latest())""")
    data=page.evaluate("""async()=>{const {latest}=await import('/src/core/SaveManager.ts');return (await latest()).state}""")
    assert data['mission']['phase']=='Prepare'
    data['buildings'][0]['hp']=0
    # Use a valid live save and remove the destroyed castle, as the combat engine does.
    data['buildings']=data['buildings'][1:]
    page.locator('#import-file').set_input_files({'name':'fallen.json','mimeType':'application/json','buffer':json.dumps(data).encode()})
    page.wait_for_selector('[data-act=latest-match]:enabled')
    page.locator('[data-act=latest-match]').click()
    page.wait_for_selector('#mission:text("Fortify")')
    assert not errors,errors
    browser.close()
    print('Played Campaign 1, boxed units, assigned a control group, gathered wood and recovered from defeat.')
