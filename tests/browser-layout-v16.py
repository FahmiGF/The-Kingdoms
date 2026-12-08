"""Measure visible HUD controls and drawer/modal transitions in a live match."""
import json
import os
from playwright.sync_api import sync_playwright
from browser_runtime import game_page, launch_browser

with sync_playwright() as pw:
    browser = launch_browser(pw)
    page = game_page(browser, 1280, 720)
    page.goto(os.getenv("KINGDOMS_URL", "http://127.0.0.1:5173").rstrip("/") + "/sandbox.html")
    page.wait_for_function("document.querySelector('#import-file').onchange !== null")
    save = page.evaluate("""async () => {
        const {newGame,spawn} = await import('/src/kingdoms/sim.js');
        const {Valley} = await import('/src/kingdoms/valley.js');
        const render = Valley.prototype.render;
        Valley.prototype.render = function(...args) {
            window.layoutValley = this;
            return render.apply(this,args);
        };
        const state = newGame({mode:'Sandbox',faction:'Humans',size:32,
            era:5,opponents:0,free:true,neutralDensity:'Off'});
        const unit = spawn(state,'Basic Worker',19,18,state.faction);
        window.layoutWorker = unit.id;
        state.camera = {x:19,z:18,zoom:8};
        state.spellStock=['Meteor'];
        return state;
    }""")
    page.locator("#import-file").set_input_files({
        "name":"layout.json","mimeType":"application/json","buffer":json.dumps(save).encode()
    })
    page.wait_for_function("window.layoutValley?.state?.spellStock?.includes('Meteor')")
    worker = page.evaluate("""() => {
        const v=layoutValley, u=v.state.units.find(x=>x.id===layoutWorker);
        const p=new THREE.Vector3(u.x,0,u.z).project(v.cam);
        return [(p.x+1)*innerWidth/2,(1-p.y)*innerHeight/2];
    }""")
    page.mouse.click(*worker)
    page.wait_for_selector("#deck button[data-tactic]")
    for width,height in [(1280,720),(1920,1080),(2560,1440)]:
        page.set_viewport_size({"width":width,"height":height})
        issues=page.evaluate("""() => {
            const errors=[];
            const controls=document.querySelectorAll(
              '#resource-bar > span,#tools button,#orbs button,#deck [data-tactic],#spell-tray button,#battle-menu summary'
            );
            for(const b of controls){
              const r=b.getBoundingClientRect(), x=r.x+r.width/2,y=r.y+r.height/2;
              const hit=document.elementFromPoint(x,y);
              if(r.width<=0||r.left<0||r.top<0||r.right>innerWidth+1||r.bottom>innerHeight+1||!b.contains(hit))
                errors.push([b.title||b.textContent.trim(),r.toJSON(),hit?.outerHTML.slice(0,110)]);
            }
            const deck=document.querySelector('#deck .tactics');
            if(deck.children.length!==12||getComputedStyle(deck).gridTemplateColumns.split(' ').length!==4)
              errors.push('command grid');
            return errors;
        }""")
        assert not issues,(width,height,issues)
        dock=page.locator("#tools [data-act=armies]")
        dock.hover()
        tip=page.locator("#tooltip")
        tip.wait_for(state="visible")
        assert "army" in tip.inner_text().lower()
        assert tip.bounding_box()["y"]<dock.bounding_box()["y"]
        dock.click()
        page.locator("#drawer").wait_for(state="visible")
        page.locator("#battle-menu summary").click()
        page.locator("#edge [data-act=store]").click()
        page.locator("#panel[data-panel=store]").wait_for(state="visible")
        for selector in ["#drawer","#deck","#spell-tray"]:
            assert not page.locator(selector).is_visible(),(width,selector)
        page.keyboard.press("Escape")
        assert not page.locator("#drawer").is_visible()
        assert page.locator("#deck").is_visible()
        print(f"{width}x{height} HUD, tooltip and modal transitions passed",flush=True)
    browser.close()
