"""Exercise the actual loader, all three LODs, all five material maps, skins and HUD icons."""
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(args=['--enable-unsafe-swiftshader'])
    page = browser.new_page()
    errors = []
    page.on('pageerror',lambda error: errors.append(str(error)))
    # This loader test owns its scene and camera. Skip the unrelated animated menu.
    page.route('**/src/kingdoms/app.js', lambda route: route.fulfill(content_type='text/javascript', body=''))
    page.goto('http://127.0.0.1:5173/')
    count = page.evaluate("""async () => {
      const {AssetManager}=await import('/src/render/AssetManager.ts');
      const manager=new AssetManager();
      const models=await (await fetch('/public/assets/models/manifest.json')).json();
      manager.manifest=Promise.resolve(models);
      const icons=await (await fetch('/public/assets/icons/manifest.json')).json();
      const stage=new THREE.Scene(), camera=new THREE.PerspectiveCamera();
      const entries=Object.entries(models).filter(([,file])=>file.startsWith('crown/'));
      for(const [name] of entries){
        const anchor=new THREE.Group();stage.add(anchor);await manager.attach(name,anchor);
        const lod=anchor.userData.lod;
        if(!lod||lod.levels.length!==3)throw Error(name+' missing LOD');
        stage.updateMatrixWorld(true);
        for(const [i,dist] of [5,40,80].entries()){
          camera.position.z=dist;camera.updateMatrixWorld();lod.update(camera);
          if(!lod.levels[i].object.visible||lod.levels.filter(l=>l.object.visible).length!==1)throw Error(name+' LOD at '+dist);
        }
        const mat=lod.levels[0].object.material;
        for(const key of ['map','normalMap','roughnessMap','metalnessMap','aoMap','emissiveMap'])if(!mat[key]?.image?.width)throw Error(name+' '+key);
        if(name==='Archer'){
          const twin=new THREE.Group();stage.add(twin);await manager.attach(name,twin);
          if(!anchor.userData.rig.armR?.isBone||anchor.userData.rig.armR===twin.userData.rig.armR)throw Error('Shared archer skeleton');
          if(lod.levels[0].object.skeleton.bones.indexOf(anchor.userData.rig.armR)<0)throw Error('Skin uses wrong pose');
          stage.remove(twin);
        }
        const icon=new Image();icon.src='/public/assets/icons/'+icons[name];await icon.decode();
        if(icon.width!==128||icon.height!==128)throw Error(name+' icon dimensions');
        stage.remove(anchor);
      }
      return entries.length;
    }""")
    browser.close()
    assert not errors,errors
    assert count>=73,count
    print(f'Imported and checked {count} Blender GLBs, their LOD meshes, maps and 128px icons.')
