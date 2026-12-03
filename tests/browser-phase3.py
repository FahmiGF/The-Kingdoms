import os,json
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    b=pw.chromium.launch(channel='chrome',args=['--enable-gpu'])
    page=b.new_page()
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(os.getenv('KINGDOMS_URL','http://127.0.0.1:5173/'))
    save=page.evaluate("""async()=>{
      const {newGame,spawn,place}=await import('/src/kingdoms/sim.js');
      const {newHeroProgress}=await import('/src/kingdoms/heroes.js');
      const s=newGame({mode:'Sandbox',era:2,size:32,faction:'Humans',opponents:0,free:true,neutralDensity:'Off'});
      const u=spawn(s,'Thor',12,12,s.faction);u.hero=newHeroProgress();
      for(let z=9;z<22;z++)for(let x=9;x<22;x++)if(s.buildings.filter(b=>b.name==='Archery Range').length<2&&place(s,'Archery Range',x,z,true)==='Ready'){
        place(s,'Archery Range',x,z);s.buildings.at(-1).ready=.2;
      }
      return s;
    }""")
    page.locator('#import-file').set_input_files({'name':'house.json','mimeType':'application/json','buffer':json.dumps(save).encode()})
    page.wait_for_selector('#notice:text("Eureka")')
    page.keyboard.press('h')
    page.locator('[data-act=skills]').first.click()
    page.locator('[data-skill=rally]').drag_to(page.locator('[data-slot="0"]'))
    assert page.locator('[data-slot="0"]').inner_text()=='Rally'
    page.keyboard.press('Escape')
    page.keyboard.press('h')
    page.locator('[data-act=dynasty]').click()
    page.locator('[data-act=marry]').first.click()
    page.locator('[data-act=heir]').first.click()
    child=page.locator('.noble').last
    assert 'Heir 3' in child.inner_text()
    assert 'Patient' in child.inner_text() and 'Eloquent' in child.inner_text()
    assert not errors,errors
    b.close()
    print('World construction awarded a Eureka, drag-and-drop bound Rally, and a married couple produced an heir with both inherited traits.')
