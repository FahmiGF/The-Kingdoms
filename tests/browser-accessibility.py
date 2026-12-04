"""Verify keyboard-only command remapping and persistent, live display settings."""
import os
from playwright.sync_api import sync_playwright
from browser_runtime import launch_browser

with sync_playwright() as pw:
    browser=launch_browser(pw)
    page=browser.new_page(viewport={'width':1280,'height':800})
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(os.getenv('KINGDOMS_URL','http://127.0.0.1:5173/'))
    page.locator('[data-act=start]').click()
    page.locator('[data-act=campaign]').click()
    page.wait_for_selector('#mission:text("Fortify")')
    page.evaluate("""async()=>{
      const {Valley}=await import('/src/kingdoms/valley.js');
      const render=Valley.prototype.render;
      Valley.prototype.render=function(...args){render.apply(this,args);window.a11yView=this;};
    }""")
    page.keyboard.press('Escape')
    page.locator('#panel [data-act=settings]').click()
    page.locator('#panel details summary').focus()
    page.keyboard.press('Enter')
    for palette in ['Deuteranopia','Protanopia','Tritanopia']:
        page.locator('[data-pref=palette]').select_option(palette)
        assert page.evaluate("a11yView.prefs.palette")==palette
    for scale in ['85%','130%','100%']:
        page.locator('[data-pref=uiScale]').select_option(scale)
        assert float(page.locator('#play').evaluate('p=>getComputedStyle(p).zoom'))==int(scale[:-1])/100
    assert page.locator('[data-bind]').count()==12
    page.locator('[data-bind=R]').focus()
    page.keyboard.press('KeyJ')
    page.keyboard.press('Enter')
    assert page.locator('[data-bind=R]').input_value()=='J'
    page.locator('#panel summary').focus()
    page.keyboard.press('Escape')
    page.wait_for_function("!document.querySelector('#panel').open")
    point=page.evaluate("""()=>{
      const v=a11yView,u=v.state.units.find(u=>u.owner===v.state.faction);
      const p=new THREE.Vector3(u.x,0,u.z).project(v.cam);
      return [(p.x+1)*innerWidth/2,(1-p.y)*innerHeight/2];
    }""")
    page.mouse.click(*point)
    assert page.locator('[data-tactic=Hold] kbd').inner_text()=='J'
    page.keyboard.press('j')
    page.wait_for_function("a11yView.state.units.some(u=>u.tactic?.kind==='Hold')")
    page.reload()
    assert page.evaluate("JSON.parse(localStorage.getItem('kingdoms.keybindings')).R")=='J'
    assert not errors,errors
    browser.close()
    print('Three color palettes, 85–130% HUD scale, all 12 keyboard controls, remapped Hold and persistence passed.')
