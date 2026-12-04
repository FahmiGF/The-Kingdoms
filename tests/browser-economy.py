"""Exercise the v1.4 economy HUD from a saved, working settlement."""
import json
from playwright.sync_api import sync_playwright
from browser_runtime import launch_browser

with sync_playwright() as pw:
    browser = launch_browser(pw)
    page = browser.new_page(viewport={'width': 1220, 'height': 800})
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto('http://127.0.0.1:5173/')
    state = page.evaluate("""async () => {
        const {newGame,place,tick}=await import('/src/kingdoms/sim.js');
        const s=newGame({mode:'Sandbox',faction:'Humans',era:5,free:true,opponents:0,neutralDensity:'Off'});
        for(let z=7;z<12;z++)for(let x=7;x<12;x++){
            if(place(s,'Farm',x,z,true)==='Ready'){
                place(s,'Farm',x,z);
                for(let i=0;i<39;i++)tick(s,.25);
                s.tax='Heavy';
                return s;
            }
        }
        throw Error('No farm site');
    }""")
    page.locator('#import-file').set_input_files({'name':'town.json','mimeType':'application/json','buffer':json.dumps(state).encode()})
    page.wait_for_selector('#production-popups b',state='attached',timeout=60000)
    page.wait_for_selector('#resource-bar [title*="85% production"]')
    assert page.locator('#resource-bar sup').count() >= 12
    metals = page.locator('#resource-bar .metals')
    metals.focus()
    assert metals.get_by_text('Magnetite', exact=False).first.is_visible()
    page.locator('[data-act=build]').first.click()
    page.locator('[data-act=filter][data-value=Decorations]').click()
    assert page.locator('#rail .card').count() == 8
    assert not errors, errors
    browser.close()
    print('Loaded a working settlement, saw its timed payout, verified happiness, metals and eight buildable decorations.')
