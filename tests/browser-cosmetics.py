"""Unlock and equip through the shipped hub, then inspect the actual Three.js render bindings."""
import os
from playwright.sync_api import sync_playwright
from browser_runtime import game_page, launch_browser

with sync_playwright() as pw:
    browser=launch_browser(pw)
    page=game_page(browser,1280,720)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(os.getenv('KINGDOMS_URL','http://127.0.0.1:5173/'))
    page.evaluate("localStorage.setItem('kingdoms.medals',JSON.stringify(Array.from({length:40},(_,i)=>'t'+i)))")
    page.locator('#home [data-act=store]').click()
    choices={'kingdom':'marble','jersey':'crimson','sky':'chart','trees':'maple','ore':'crystal',
             'spell':'bluefire','cursor':'brass','hud':'neon','frame':'stellar','music':'lute'}
    for category, item in choices.items():
        page.locator(f'[data-act=store-category][data-value={category}]').click()
        page.locator(f'[data-act=store-preview][data-value={item}]').click()
        host=page.locator(f'[data-preview={item}]')
        host.locator('canvas,button,img,.cursor-sample').first.wait_for()
        if category in ['kingdom','jersey','trees','ore','spell']:
            host.get_by_role('button',name='Pause turntable').click()
            host.get_by_role('button',name='Rotate turntable').click()
        page.locator(f'[data-act=store-equip][data-value={item}]').click()
        page.wait_for_function("([group,id])=>JSON.parse(localStorage.getItem('kingdoms.cosmetics.1')).equipped[group]===id",arg=[category,item])
    assert page.evaluate("""async ()=>{
      const {applyFinish,cosmeticTrees,cosmeticSky}=await import('/src/render/CosmeticView.ts');
      const {AssetManager}=await import('/src/render/AssetManager.ts');
      const {setJerseyTeam}=await import('/src/render/Jersey.ts');
      const T=THREE, assets=new AssetManager(),scene=new T.Scene(),gear=new T.Group();
      scene.add(gear);gear.userData.jerseyOwner='Humans';await assets.attach('Heavy Knight',gear);
      const cloth=gear.userData.jerseyParts[0],uniforms=()=>{
        const shader={uniforms:{},vertexShader:'',fragmentShader:''};
        cloth.material.onBeforeCompile(shader);return shader.uniforms.jerseyPrimary.value.getHex();
      };
      const team=uniforms();gear.userData.personalSkin=true;setJerseyTeam(gear,'Humans');
      if(team===uniforms())throw Error('Owned jersey did not recolor the knight');
      const mat=new T.MeshStandardMaterial({color:0x447943}),group=new T.Group();
      group.add(new T.Mesh(new T.BoxGeometry(),[mat,mat]));
      for(const category of ['ore','kingdom']){
        applyFinish(group,category,true);
        if(group.children[0].material[0]===mat)throw Error(category+' finish missing');
        applyFinish(group,category,false);
        if(group.children[0].material[0]!==mat)throw Error(category+' did not restore');
      }
      const before=mat.color.getHex(),view={materials:new Map([[0x447943,mat]]),zoom:40,scene};
      cosmeticTrees(view);if(mat.color.getHex()===before)throw Error('Tree tint missing');
      scene.background=new T.Color(0xffffff);scene.fog=new T.Fog(0xffffff,1,200);
      cosmeticSky(view);if(scene.background.getHex()===0xffffff)throw Error('Sky tint missing');
      return ['--kingdom-hud','--kingdom-cursor','--portrait-trim'].every(k=>document.documentElement.style.getPropertyValue(k));
    }"""
    )
    page.reload()
    page.locator('#home [data-act=store]').click()
    page.locator('[data-act=store-category][data-value=jersey]').click()
    assert page.locator('[data-act=store-equip][data-value=crimson]').is_disabled()
    page.locator('[data-act=store-default][data-value=jersey]').click()
    page.wait_for_function("!JSON.parse(localStorage.getItem('kingdoms.cosmetics.1')).equipped.jersey")
    assert not errors, errors
    browser.close()
    print('Hub purchases, all ten preview categories, turntable controls, live world and shader changes, reload and unequip passed.')
