"""Render real skinned and legacy models before and after a faction change."""
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chrome", args=["--enable-gpu", "--use-angle=d3d11"])
    page = browser.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda message: errors.append(message.text) if message.type == "error" else None)
    page.route("**/src/kingdoms/app.js", lambda route: route.fulfill(content_type="text/javascript", body=""))
    page.goto(os.getenv("KINGDOMS_URL", "http://127.0.0.1:5173/"))
    report = page.evaluate("""async () => {
      const {AssetManager}=await import('/src/render/AssetManager.ts');
      const {setJerseyTeam}=await import('/src/render/Jersey.ts');
      const {playActorClip}=await import('/src/render/ActorClips.ts');
      const manager=new AssetManager(),scene=new THREE.Scene();
      const renderer=new THREE.WebGLRenderer({alpha:true,antialias:false});
      renderer.setSize(128,128);renderer.setClearColor(0,0);
      const target=new THREE.WebGLRenderTarget(128,128);
      renderer.setRenderTarget(target);
      const camera=new THREE.OrthographicCamera(-1,1,1,-1,.001,50);
      scene.add(new THREE.AmbientLight(0xffffff,1.8));
      const draw=()=>{
       renderer.render(scene,camera);
       const pixels=new Uint8Array(128*128*4);
       renderer.readRenderTargetPixels(target,0,0,128,128,pixels);return pixels;
      };
      const report={};
      for(const name of ['Archer','Militia','Copper War Ship','Galleon Ship','Fighter Jet','Arrow Tower']){
       const group=new THREE.Group();scene.add(group);setJerseyTeam(group,'Humans');
        // Keep the batch open while attach schedules the jersey texture after the GLB resolves.
        const loading=THREE.DefaultLoadingManager;
        const finished=new Promise(resolve=>{loading.onLoad=resolve;});
        loading.itemStart(name);
        try{await manager.attach(name,group);}finally{loading.itemEnd(name);}
        await finished;
       if(!group.userData.jerseyParts?.length)throw Error('No jersey binding for '+name);
       if(name==='Archer'){
        if(!group.userData.modelFile.startsWith('realm/'))throw Error('Realm Archer missing');
        const lod=group.userData.lod, arm=group.userData.rig.armR;
        if(!arm?.isBone||lod.levels.some(level=>!level.object.skeleton.bones.includes(arm)))
         throw Error('Archer LODs must share one cloned skeleton');
        const pose=arm.quaternion.clone();
        if(!playActorClip(group,'Attack',.24)||pose.angleTo(arm.quaternion)<.2)
         throw Error('Archer attack does not animate its weighted arm');
        playActorClip(group,'Idle',.6);
        const mask=await new Promise(resolve=>new THREE.TextureLoader().load('/public/assets/models/crown/jersey-mask.png',resolve));
        if(mask.image.width!==256)throw Error('Mask dimensions');
        mask.dispose();
       }
       const box=new THREE.Box3().setFromObject(group),center=box.getCenter(new THREE.Vector3());
       const radius=box.getSize(new THREE.Vector3()).length()*.50;
       camera.left=camera.bottom=-radius;camera.right=camera.top=radius;camera.updateProjectionMatrix();
       camera.position.copy(center).add(new THREE.Vector3(2,1.5,3).normalize().multiplyScalar(4*radius));camera.lookAt(center);
       const human=draw(),textures=renderer.info.memory.textures;
       const old=group.userData.jerseyParts.map(p=>p.material);
       setJerseyTeam(group,'Demons');const demons=draw();
       if(renderer.info.memory.textures!==textures)throw Error('Allocated team textures for '+name);
       let changed=0,staticPixels=0;
       for(let i=0;i<human.length;i+=4){
        if(!human[i+3])continue;
        if(Math.abs(human[i]-demons[i])+Math.abs(human[i+2]-demons[i+2])>5)changed++;
        else staticPixels++;
       }
       if(changed<8||staticPixels<8)throw Error(name+' changed '+changed+', static '+staticPixels);
       setJerseyTeam(group,'Humans');const restored=draw();
       if(!human.every((v,i)=>v===restored[i])||group.userData.jerseyParts.some((p,i)=>p.material!==old[i]))throw Error('Recolor roundtrip '+name);
       report[name]={changed,staticPixels};scene.remove(group);
      }
      const gate=new THREE.Group();gate.userData.door=new THREE.Group();scene.add(gate);
      await manager.attach('Stone Gate',gate);
      const door=gate.userData.door;
      if(door?.name!=='stone-gate__door'||!door.children.some(part=>part.isLOD))
       throw Error('The gate door cannot move independently of its arch');
      const wall=new THREE.Group();scene.add(wall);
      await manager.attach('Stone Wall #3',wall);
      if(!wall.userData.lod||wall.userData.modelFile!=='realm/stone-wall-3.glb')throw Error('Wall mask lookup failed');
      target.dispose();renderer.dispose();return report;
    }""")
    assert not errors, errors
    print(report)
    browser.close()
