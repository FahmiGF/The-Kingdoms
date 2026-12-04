import os
import json
from playwright.sync_api import sync_playwright
from browser_runtime import launch_browser, game_page

with sync_playwright() as pw:
    browser=launch_browser(pw)
    page=game_page(browser, 1280, 800)
    errors=[]
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(os.getenv('KINGDOMS_URL','http://127.0.0.1:5173/'))
    page.evaluate("""async()=>{
      const {Valley}=await import('/src/kingdoms/valley.js');
      const render=Valley.prototype.render;
      Valley.prototype.render=function(...args){render.apply(this,args);window.replayView=this;};
    }""")
    page.locator('[data-act=start]').click()
    page.locator('[data-act=campaign]').click()
    page.wait_for_function("window.replayView?.state?.time>1&&replayView.state.saga")
    point=page.evaluate("""()=>{
      const v=replayView,hero=v.state.units.find(u=>u.owner===v.state.faction);
      const p=new THREE.Vector3(hero.x,0,hero.z).project(v.cam);
      return [(p.x+1)*innerWidth/2,(1-p.y)*innerHeight/2];
    }""")
    page.mouse.click(*point)
    page.locator('#deck [data-tactic=Hold]').click()
    page.wait_for_function("replayView.state.units.some(u=>u.tactic?.kind==='Hold')")
    page.keyboard.press('Escape')
    page.locator('#panel [data-act=menu]').click()
    page.locator('[data-act=replays]').click()
    r=lambda key:page.locator('[data-replay="'+key+'"]')
    assert r('play').is_enabled()
    r('fog').select_option('Player POV')
    r('camera').select_option('Follow Hero')
    for speed in ['0.5','1','2','4']:
        r('speed').select_option(speed)
    r('play').click()
    page.wait_for_function("replayView.state.units.some(u=>u.tactic?.kind==='Hold') && !!replayView.visibleCells")
    page.wait_for_function("document.querySelector('[data-replay=play]').textContent==='Play'")
    assert 'Economy' in r('stats').inner_text()
    r('seek').fill('0')
    page.wait_for_function("replayView.state.time===0 && !replayView.state.units.some(u=>u.tactic?.kind==='Hold')")
    r('fog').select_option('View All')
    page.wait_for_function("!replayView.visibleCells")
    with page.expect_download() as dl:
        r('export').click()
    r('file').set_input_files(dl.value.path())
    page.wait_for_function("document.querySelector('[data-replay=file]').value===''")
    # Import a seeded match with a founding commander to exercise the tracking camera.
    options={'mode':'Sandbox','size':24,'opponents':0,'faction':'Humans','free':True,'initialSeed':291,'weatherMode':'Harsh'}
    fixture=['kingdoms.replay.1',options,3600,['chooseLeader'],[[0,0,0,['Admiral Yi Sun-sin',{'$callback':0},{'$callback':1}]]],[]]
    r('file').set_input_files({'name':'commander.json','mimeType':'application/json','buffer':json.dumps(fixture).encode()})
    page.wait_for_function("replayView.state.lead==='Admiral Yi Sun-sin'")
    r('camera').select_option('Free Cam')
    page.evaluate("replayView.focus={x:20,z:20}")
    r('camera').select_option('Follow Hero')
    page.wait_for_function("(()=>{const h=replayView.state.units.find(u=>u.hero);return Math.hypot(replayView.focus.x-h.x,replayView.focus.z-h.z)<.15})()")
    r('speed').select_option('1')
    r('play').click()
    page.wait_for_function("replayView.state.time>1")
    r('play').click()
    page.wait_for_function("document.querySelector('[data-replay=play]').textContent==='Play'")
    elapsed=page.evaluate("replayView.state.time")
    page.wait_for_timeout(250)
    assert page.evaluate("replayView.state.time")==elapsed
    r('exit').click()
    assert page.locator('[data-act=replays]').is_visible()
    assert not errors,errors
    browser.close()
    print('Recorded campaign Hold order, replayed on battlefield, verified fog, rewind, playback speeds, graph readout and file export.')
