import json,os
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    b=pw.chromium.launch(channel='chrome',args=['--enable-gpu'])
    page=b.new_page()
    errors=[];page.on('pageerror',lambda err:errors.append(str(err)))
    page.goto(os.getenv('KINGDOMS_URL','http://127.0.0.1:5173/'))
    save=page.evaluate("""async()=>{
      const {newGame}=await import('/src/kingdoms/sim.js');
      const s=newGame({mode:'Sandbox',faction:'Humans',era:4,size:32,opponents:1,free:true});
      const f=s.buildings.find(b=>b.name==='Town Hall'&&b.owner!==s.faction).owner;
      s.contacts=[f];s.treaties[f]='Neutral';s.relations[f]=60;s.stock.G=100;return s;
    }""")
    page.locator('#import-file').set_input_files({'name':'treaty.json','mimeType':'application/json','buffer':json.dumps(save).encode()})
    page.locator('#tools [data-act=diplomacy]').click()
    page.locator('[data-act=dip-negotiate]').click()
    pact=page.locator('.offer').filter(has=page.locator('[data-value$="|Pact"]'))
    pact.hover()
    assert 'vs -25' in pact.locator('em').inner_text()
    assert pact.locator('em').is_visible()
    page.locator('[data-act=spy]').click()
    assert 'Hidden agenda · Undiscovered' not in page.locator('.proposals').inner_text()
    pact.locator('button').click()
    page.locator('.offer [data-value$="|War"]').click()
    assert 'Reliability 70 / 100' in page.locator('.proposals').inner_text()
    assert not errors,errors
    print('Deal hover reported its numerical threshold, spying revealed the hidden agenda, and early war reduced reliability to 70.')
    b.close()
