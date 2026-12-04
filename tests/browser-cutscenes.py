"""Verify every Aethelgard entrance in the live game, plus mythic and wave arrivals."""
import json
from pathlib import Path
import subprocess

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
fixtures = subprocess.check_output(["node", "--input-type=module", "-e", """
import {crownActs} from './src/data/aethelgard.ts';
import {newGame,spawn} from './src/kingdoms/sim.js';
import {newHeroProgress} from './src/kingdoms/heroes.js';
const acts=crownActs.map((act,i)=>{
  const s=newGame({campaign:'aethelgard',neutralDensity:'Off'});s.era=i+1;
  const u=spawn(s,act.boss,act.x,act.z,act.faction);
  Object.assign(u,{boss:true,crownAct:i+1,bossPhase:1,maxHP:act.hp});
  Object.assign(s.saga,{phase:'Battle',shards:crownActs.slice(0,i).map((_,index)=>index+1),boss:u.id,blockade:[]});
  s.treaties[u.owner]='War';
  return [u.name,s];
});
const mythic=newGame({mode:'Sandbox',opponents:0,neutralDensity:'Off'});
spawn(mythic,'Thor',8,9,mythic.faction).hero=newHeroProgress();
const wave=newGame({mode:'Wave Defense',neutralDensity:'Off'});
wave.wave.number=5;wave.wave.phase='Combat';
const boss=spawn(wave,'Hercules',6,6,'Elves');
Object.assign(boss,{hero:newHeroProgress(),boss:true,waveUnit:true});
console.log(JSON.stringify([...acts,['Thor',mythic],['Hercules',wave]]));
"""], cwd=root)

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(channel="chrome", args=["--enable-gpu", "--use-angle=d3d11"])
    page = browser.new_page(viewport={"width": 1280, "height": 800})
    errors = []
    voice = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda message: errors.append(message.text) if message.type == "error" else None)
    page.on("response", lambda response: voice.append(response.url) if "/vo/cutscenes/" in response.url and response.ok else None)
    page.goto("http://127.0.0.1:5173/")
    page.evaluate("""async()=>{
      window.cutsceneVoiceStarts=0;
      const start=AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start=function(...args){
        if(window.battleView?.cutscenes.active && this.buffer?.duration>1 && this.buffer.duration<4.5)
          window.cutsceneVoiceStarts++;
        return start.apply(this,args);
      };
      const {Valley}=await import('/src/kingdoms/valley.js');
      const render=Valley.prototype.render;
      Valley.prototype.render=function(...args){
        window.battleView=this;
        if(!this.displayObserved){
          this.displayObserved=true;
          const draw=this.display.render.bind(this.display);
          this.display.render=(scene,camera)=>{
            window.lastShot={cinematic:camera!==this.cam,light:this.sun.color.getHex(),fog:scene.fog.color.getHex()};
            draw(scene,camera);
          };
        }
        render.apply(this,args);
      };
    }""")
    page.locator("[data-act=start]").click()
    page.locator("[data-act=campaign]").click()
    page.wait_for_function("battleView.state.saga?.phase==='Prepare'")
    assert "Fortify the crossing" in page.locator("#mission").inner_text()
    overlay = page.locator(".battle-cutscene")
    fixtures = json.loads(fixtures)
    for index, (name, state) in enumerate(fixtures):
        page.locator("#import-file").set_input_files({
            "name": "battle.json", "mimeType": "application/json", "buffer": json.dumps(state).encode("utf8")
        })
        overlay.wait_for(state="visible")
        assert overlay.locator("strong").text_content() == name
        overlay.get_by_text("Commander", exact=False).wait_for()
        page.wait_for_function("""() => {
          const shot=battleView.cutscenes.active, model=battleView.models.get(shot?.unit.id);
          return model?.userData.imported && lastShot.cinematic && lastShot.fog!==battleView.scene.fog.color.getHex()
            && battleView.display.material.uniforms.blur.value>.1;
        }""")
        freezed = page.evaluate("""async()=>{
          const time=battleView.state.time;
          await new Promise(resolve=>setTimeout(resolve,280));
          return time===battleView.state.time;
        }""")
        assert freezed, name
        if index == 4:
            overlay.wait_for(state="hidden", timeout=10000)
        elif index % 2:
            page.keyboard.press("Space")
        else:
            page.keyboard.press("Escape")
        overlay.wait_for(state="hidden")
        page.wait_for_function("!lastShot.cinematic && battleView.state.time>.1")
        assert not page.locator("#panel").evaluate("panel=>panel.open"), name
    page.keyboard.press("o")
    page.locator("[data-pref=skipSeenCutscenes]").check()
    page.keyboard.press("Escape")
    page.locator("#import-file").set_input_files({
        "name":"seen.json","mimeType":"application/json","buffer":json.dumps(fixtures[0][1]).encode("utf8")
    })
    page.wait_for_function("battleView.state.saga?.boss && battleView.state.time>.35")
    assert not overlay.is_visible()
    assert any("crown-1-0.wav" in href for href in voice), voice
    assert page.evaluate("cutsceneVoiceStarts") >= 7
    ending = fixtures[4][1]
    ending["units"] = [u for u in ending["units"] if u["id"] != ending["saga"]["boss"]]
    ending["saga"].update(phase="Choice", shards=[1, 2, 3, 4, 5])
    page.locator("#import-file").set_input_files({
        "name": "ending.json", "mimeType": "application/json", "buffer": json.dumps(ending).encode("utf8")
    })
    page.get_by_role("button", name="Shatter the Crown").click()
    assert page.get_by_role("heading", name="The Freedom Ending").is_visible()
    assert not errors, errors
    browser.close()
    print("Verified seven live entrances, lighting changes, combat freeze, camera restoration, skip controls and recorded voice playback.")
