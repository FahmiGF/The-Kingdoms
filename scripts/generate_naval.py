"""Build the Sea Update library and export each miniature with its named pivots."""
import bpy
import json
import re
import subprocess
from pathlib import Path
from math import pi

root = Path(__file__).resolve().parents[1]
out = root / "public/assets/models/naval"
out.mkdir(parents=True, exist_ok=True)
items = json.loads(subprocess.check_output(["node", "--input-type=module", "-e",
    "import {ships,harbors} from './src/data/ships.ts';console.log(JSON.stringify(Object.values({...ships,...harbors})))"], cwd=root))
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
def paint(name, color):
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*color, 1)
    return m
wood=paint("Oiled teak",(.32,.15,.065))
steel=paint("Ocean steel",(.12,.22,.27))
trim=paint("Copper trim",(.68,.34,.10))
sail=paint("Canvas",(.89,.81,.62))
teal=paint("Harbor teal",(.06,.38,.40))
manifest_path=out.parent / "manifest.json"
manifest=json.loads(manifest_path.read_text())
for index, item in enumerate(items):
    name=item["name"]
    slug=re.sub(r"[^a-z0-9]+","-",name.lower()).strip("-")
    group=bpy.data.objects.new(slug,None)
    bpy.context.collection.objects.link(group)
    parts=[group]
    def part(label,xyz,scale,mat,shape="cube"):
        if shape=="round":
            bpy.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=6)
        elif shape=="tower":
            bpy.ops.mesh.primitive_cone_add(vertices=8,radius1=1,radius2=.72,depth=2)
        else:
            bpy.ops.mesh.primitive_cube_add(size=2)
        o=bpy.context.object
        o.name=slug+"__"+label
        o.parent=group
        o.location=xyz
        o.scale=scale
        o.data.materials.append(mat)
        parts.append(o)
        return o
    if item["kind"]=="ship":
        era=item["era"]
        length=.45+min(1,item["hp"]/2200)*.6+era*.08
        mat=steel if era>=3 else wood
        if name=="Leviathan":
            part("body",(0,0,.14),(.42,1.12,.32),teal,"round")
            for j in range(5):
                part("spine"+str(j),(0,(j-2)*.35,.4),(.09,.13,.19),trim,"tower")
            for x in [-.32,.32]:
                part("flipper",(x,0,.15),(.35,.16,.04),teal,"round")
        elif name=="Raft":
            for i in range(5):
                part("log"+str(i),((i-2)*.13,0,.08),(.08,length,.09),wood,"round")
        else:
            part("hull",(0,0,.14),(.28+era*.018,length,.19),mat,"round")
            part("deck",(0,0,.23),(.25,length*.84,.055),wood if era<5 else steel)
            if era<5:
                for i in range(1+(era>=3)):
                    y=(i-.35)*length*.75
                    part("mast"+str(i),(0,y,.55),(.025,.025,.33),wood)
                    part("sail"+str(i),(0,y,.65),(.25,.034,.19),sail)
                    part("pennant"+str(i),(.06,y,.93),(.10,.015,.04),teal)
            elif name=="Submarine":
                part("conningTower",(0,0,.34),(.11,.19,.12),steel,"round")
                part("periscope",(0,0,.53),(.017,.018,.12),trim)
            elif name=="Aircraft Carrier":
                part("flightDeck",(0,0,.28),(.43,length,.045),steel)
                part("runway",(-.1,0,.33),(.012,length*.9,.006),sail)
                part("bridge",(.31,.18,.44),(.08,.2,.14),teal)
            else:
                part("bridge",(0,0,.4),(.18,.22,.16),teal)
                part("stack",(0,.23,.57),(.07,.08,.17),steel,"tower")
            if item.get("cargo"):
                for j in range(3):
                    part("cargo"+str(j),(0,(j-1)*.3,.32),(.18,.12,.08),trim)
            if era>=3 and item.get("attack") and name!="Submarine":
                for j in range(min(3,item.get("salvo",1))):
                    y=(j-1)*length*.55
                    part("turret"+str(j),(0,y,.32),(.12,.14,.075),steel,"round")
                    part("barrel"+str(j),(0,y-.19,.35),(.027,.17,.025),trim)
    else:
        part("quay",(0,0,.10),(.49,.46,.1),wood)
        if name=="Coastal Lighthouse":
            part("tower",(0,0,.57),(.22,.22,.53),sail,"tower")
            part("lantern",(0,0,1.15),(.15,.15,.13),trim)
            part("cap",(0,0,1.32),(.22,.22,.08),teal,"tower")
        elif name=="Sea Fortress":
            part("battery",(0,0,.36),(.4,.36,.20),steel)
            for x in [-.28,0,.28]:
                part("gun",(x,-.27,.57),(.04,.24,.04),trim)
        else:
            part("hall",(.1,.14,.32),(.25,.21,.18),sail)
            part("roof",(.1,.14,.55),(.32,.27,.09),teal,"tower")
            part("crane",(-.32,0,.46),(.035,.035,.38),wood)
            part("jib",(-.32,-.16,.82),(.035,.22,.03),trim)
    bpy.ops.object.select_all(action="DESELECT")
    for obj in parts: obj.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(out/(slug+".glb")),use_selection=True,export_format="GLB")
    manifest[name]="naval/"+slug+".glb"
    group.location=((index%7)*3,(index//7)*3,0)
bpy.ops.wm.save_as_mainfile(filepath=str(root/"assets/source/Naval.blend"))
manifest_path.write_text(json.dumps(manifest,indent=2)+"\n")
