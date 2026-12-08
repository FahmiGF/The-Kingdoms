"""Check the shipped animal skins, locomotion and resource ribbon at supported resolutions."""
import os
from playwright.sync_api import sync_playwright
from browser_runtime import game_page, launch_browser

with sync_playwright() as pw:
    browser = launch_browser(pw)
    page = game_page(browser, 1280, 720)
    page.goto(os.getenv('KINGDOMS_URL', 'http://127.0.0.1:5173/'))
    page.locator('[data-act=start]').click()
    page.locator('[data-act=foothills]').click()
    for width, height in [(1280, 720), (1920, 1080), (2560, 1440)]:
        page.set_viewport_size({'width': width, 'height': height})
        page.wait_for_function('''() => {
          const bar=document.querySelector('#resource-bar');
          const icons=[...bar.querySelectorAll('img[src*="/resources/res_"]')].filter(i=>i.offsetWidth);
          const names=new Set(icons.map(i=>i.src));
          return names.size===13 && icons.every(i=>i.naturalWidth===128);
        }''')
        assert page.evaluate('''() => {
          const bar=document.querySelector('#resource-bar').getBoundingClientRect();
          return [...document.querySelectorAll('#resource-bar > span')].every(p=>
            p.getBoundingClientRect().left>=bar.left && p.getBoundingClientRect().right<=bar.right+1);
        }'''), (width,height)
    result=page.evaluate('''async () => {
      const {AssetManager}=await import('/src/render/AssetManager.ts');
      const {poseWildlife,animateHound}=await import('/src/render/WildlifeMotion.ts');
      const assets=new AssetManager(), scene=new THREE.Scene(), result=[];
      const {workerTool,showWorkerTool}=await import('/src/render/WorkerTools.ts');
      for(const name of ['Gatherer','Basic Worker','Prospector']){
        const group=new THREE.Group();scene.add(group);await assets.attach(name,group);
        const rig=group.userData.rig;
        for(const [resource,expected] of [['T','Axe'],['Mg','Pick'],['Forage','Basket'],['Auto',name==='Prospector'?'Pick':'Hammer']]){
          const unit={name,tactic:{kind:'Gather',resource}};
          showWorkerTool(rig,workerTool(unit));
          for(const tool of ['Hammer','Axe','Pick','Basket']){
            const bone=rig['tool'+tool], mesh=rig.LOD0;
            if(!bone?.isBone || bone.scale.x!==(tool===expected?1:0))throw Error(name+' '+resource+' '+tool);
            const index=mesh.skeleton.bones.indexOf(bone), weights=mesh.geometry.attributes;
            if(!Array.from(weights.skinIndex.array).some((v,i)=>v===index && weights.skinWeight.array[i]>0))
              throw Error('Empty '+name+' '+tool+' geometry');
          }
        }
      }
      const {ships}=await import('/src/data/ships.ts'),{airUnits}=await import('/src/data/airUnits.ts');
      for(const name of [...Object.keys(ships),...Object.keys(airUnits)]){
        const group=new THREE.Group();scene.add(group);await assets.attach(name,group);
        if(group.userData.lod?.levels.length!==3)throw Error('Missing fleet LOD on '+name);
        if(name==='Fighter Jet' && !group.userData.rig.exhaust0_LOD0.material.emissive.getHex())
          throw Error('Unlit jet plume');
        scene.remove(group);
      }
      const hounds=['Frost Wolf','Tamed Wolf Scout','Ash Hound'];
      const infantry=['Militia','Rune-Shield Guard','Ironclad Thane','Black Army Arquebusier','Rifle Squad',
        'Naval Marine','Elven Mage','Elven Druid','Field Medic','Sapper','Prospector','Standard Bearer',
        'Drake-Scale Halberdier','Skeleton Spearman','Bone Archer','Axethrower'];
      for(const name of ['Deer','Boar','Cow','Sheep','Pig','Heavy Knight',...hounds,...infantry]){
        const group=new THREE.Group();scene.add(group);await assets.attach(name,group);
        const rig=group.userData.rig;
        if(!rig)throw Error('Missing rig for '+name);
        if(name==='Heavy Knight'){
          const tracks=group.userData.clips.actions.get('Walk').getClip().tracks;
          if(!tracks.some(t=>t.name.includes('thighFL') && t.name.endsWith('quaternion') &&
            new Set(t.values).size>5))throw Error('No animated mount foreleg');
        }else if(infantry.includes(name)){
          if(!rig.weapon?.isBone || !rig.LOD0?.isSkinnedMesh || !rig.LOD2?.isSkinnedMesh)
            throw Error('Missing troop equipment rig or LOD on '+name);
        }else{
          const legs=['FL','FR','BL','BR'];
          for(const leg of legs)if(!rig['shin'+leg]?.isBone || rig['shin'+leg].parent!==rig['thigh'+leg])
            throw Error('Broken '+leg+' on '+name);
          const site={id:0,x:0,z:0,name};
          if(hounds.includes(name)){
            animateHound(group,site,0);
            site.x=.14;animateHound(group,site,.1);
            if(Math.abs(rig.thighFL.rotation.x)<.1 || Math.abs(group.rotation.y-Math.PI/2)>.001)
              throw Error('Broken combat stride on '+name);
            result.push(name);continue;
          }
          poseWildlife(group,site,2);
          const angle=rig.thighFL.rotation.x;
          poseWildlife(group,site,3.2);
          if(Math.abs(angle-rig.thighFL.rotation.x)<.01)throw Error('Static stride');
          poseWildlife(group,site,9);
          if(Math.abs(rig.thighFL.rotation.x)>.001 || rig.grazingNeck.rotation.x<.2)throw Error('Broken grazing pose');
        }
        result.push(name);
      }
      return result;
    }''')
    print('Verified 13 resource icons at three HUD sizes and exported Blender rigs for '+', '.join(result))
    browser.close()
