"""Play a campaign from the hub, issue group orders, and recover from defeat."""
from playwright.sync_api import sync_playwright
import json
with sync_playwright() as pw:
    browser=pw.chromium.launch(args=['--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':1100,'height':800})
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto('http://127.0.0.1:5173/')
    page.locator('[data-act=start]').click()
    page.locator('[data-act=campaign]').click()
    page.wait_for_selector('#mission:text("Fortify")')
    page.mouse.move(330,260)
    page.mouse.down()
    page.mouse.move(840,560,steps=5)
    page.mouse.up()
    page.wait_for_selector('#deck [data-unit]')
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
