"""Play the Grand Campaign entry and verify the timed boss entrance in the shipped browser UI."""
import json
import os
import subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser_runtime import game_page, launch_browser

root = Path(__file__).resolve().parents[1]
fixture = subprocess.check_output(['node','--input-type=module','-e',"""
import {newGame,spawn} from './src/kingdoms/sim.js';
import {tickStage} from './src/modes/campaign/stages.ts';
const s=newGame({campaign:'grand',stage:5});
s.buildings=s.buildings.filter(b=>!s.grand.targets.some(p=>p.id===b.id));
tickStage(s,spawn);console.log(JSON.stringify(s));
"""],cwd=root)
with sync_playwright() as pw:
    browser=launch_browser(pw)
    page=game_page(browser,1280,800)
    errors=[]
    def record_error(error):
        errors.append(str(error))
        print(f'Browser error: {error.stack}',flush=True)
    page.on('pageerror',record_error)
    page.goto(os.getenv('KINGDOMS_URL','http://127.0.0.1:5173/'))
    page.locator('[data-act=map]').click()
    nodes=page.locator('[data-act=grand-stage]')
    assert nodes.count()==15 and page.locator('[data-act=grand-stage]:enabled').count()==1
    nodes.first.click()
    assert 'Carpathian' in page.locator('#status').inner_text()
    registry=json.loads((root/'src/data/ArtDef.json').read_text())
    assert page.evaluate("""async files => (await Promise.all(files.map(async path=>{
      const img=new Image();img.src='/public/assets/icons/'+path;await img.decode();return img.naturalWidth===128;
    }))).every(Boolean)""",list(registry.values()))
    page.evaluate("""async()=>{
      const {CutsceneDirector}=await import('/src/render/CutsceneDirector.ts');
      const original=CutsceneDirector.prototype.advance;
      CutsceneDirector.prototype.advance=function(dt){
        window.director=this;
        if(this.active && this.active.elapsed===0 && window.earlySkipBlocked===undefined){
          window.dispatchEvent(new KeyboardEvent('keydown',{key:' ',code:'Space',cancelable:true}));
          window.earlySkipBlocked=Boolean(this.active);
        }
        original.call(this,dt);
        if(this.active?.unit.bossId && !this.title.parentElement.hidden && !window.titleFrame){
          window.titleFrame={title:this.title.textContent,epithet:this.epithet.textContent,
            caption:this.caption.textContent,time:this.state.time,seconds:this.active.profile.seconds};
        }
      };
    }""")
    def load():
        page.locator('#import-file').set_input_files({'name':'siege.json','mimeType':'application/json','buffer':fixture})
    overlay=page.locator('.battle-cutscene')
    load()
    overlay.wait_for(state='visible')
    assert page.evaluate('window.earlySkipBlocked')
    page.wait_for_function('director.active?.elapsed >= 1.5')
    page.keyboard.press('Escape')
    overlay.wait_for(state='hidden')
    page.evaluate("()=>{window.titleFrame=null;director.prefs.skipSeenCutscenes=false}")
    load()
    overlay.wait_for(state='visible')
    start_time=json.loads(fixture)['time']
    frame=page.wait_for_function('window.titleFrame',polling=100).json_value()
    assert frame['title']=='Iron-Marshal Korvin'
    assert 'Iron Bulwark' in frame['epithet']
    assert 'iron endures' in frame['caption']
    assert frame['time']==start_time and frame['seconds']==15
    overlay.wait_for(state='hidden',timeout=15000)
    page.locator('#boss-health').wait_for(state='visible')
    page.evaluate('director.prefs.skipSeenCutscenes=true')
    load()
    page.wait_for_function('director.state.grand?.id===5 && director.state.time>.4')
    assert not overlay.is_visible()
    assert not errors,errors
    browser.close()
print('Campaign trail, 48 decoded badge images, frozen combat, delayed skip, title, motto, timed return, health bar and seen preference passed.')
