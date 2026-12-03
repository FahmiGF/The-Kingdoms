"""Generate the Kingdoms library. Run from the repository with Blender in background mode."""
import bpy
import json
import math
import re
import sys
import subprocess
from pathlib import Path

if "--crown" in sys.argv:
    import runpy
    runpy.run_path(str(Path(__file__).with_name("generate_crown_assets.py")), run_name="__main__")
    sys.exit(0)

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public/assets/models"
catalog = json.loads(subprocess.check_output(["node", "--input-type=module", "-e",
    "import {catalog} from './src/data/buildings.ts'; console.log(JSON.stringify(Object.values(catalog)))"], cwd=ROOT))
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0

def material(name, rgb):
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*rgb, 1)
    if not m.node_tree:
        m.use_nodes = True
    shader = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    shader.inputs["Base Color"].default_value = (*rgb, 1)
    shader.inputs["Roughness"].default_value = .78
    return m

cloth = material("Livery", (.13,.29,.25))
iron = material("Forged steel", (.26,.32,.34))
gold = material("Brass", (.72,.46,.13))
skin = material("Ochre", (.64,.38,.21))
wood = material("Walnut", (.19,.095,.04))
stone = material("Limestone", (.61,.54,.38))
roof = material("Patinated bronze", (.12,.32,.31))
manifest_file = OUT / "manifest.json"
manifest = {k:v for k,v in json.loads(manifest_file.read_text()).items() if v.startswith(("naval/", "air/"))} if manifest_file.exists() else {}
command_only="--command" in sys.argv
if command_only: manifest=json.loads(manifest_file.read_text())
for entry in catalog:
    if command_only and not entry.get("v10"): continue
    unit = entry["kind"] == "unit"
    if not unit and not (entry.get("culture") or entry.get("v7") or entry.get('v10') or entry.get("kind")=="sanctum"):
        continue
    name = entry["name"]
    slug = re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")
    category = "heroes" if entry.get("hero") else "units" if unit else "buildings"
    items = []
    def node(label, parent=None, xyz=(0,0,0), scale=None, mat=None, roundness=False):
        if scale:
            if roundness:
                bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1)
            else:
                bpy.ops.mesh.primitive_cube_add(size=2)
            obj = bpy.context.object
            obj.scale = tuple(v/2 for v in scale)
            obj.data.materials.append(mat)
        else:
            obj = bpy.data.objects.new(label,None)
            bpy.context.collection.objects.link(obj)
        obj.name = slug + "__" + label
        obj.parent = parent
        obj.location = xyz
        items.append(obj)
        return obj
    root = node("root")
    if name=="Armored Tank":
        node("hull",root,(0,0,.31),(.72,1.16,.36),iron)
        for side in [-1,1]: node("track"+str(side),root,(side*.38,0,.18),(.22,1.22,.28),cloth)
        turret=node("turret",root,(0,-.08,.55),(.52,.52,.28),roof)
        node("barrel",turret,(0,-.43,.05),(.07,.7,.07),iron)
    elif unit:
        mounted = any(k in name for k in ["Knight","Rider","Mars","Guan Yu","Horse Archer","Steppe Lancer","Noyan"])
        z = .45 if mounted else 0
        if mounted:
            mount = node("mount",root)
            node("body",mount,(0,0,.42),(.42,.77,.4),wood,True)
            node("mountHead",mount,(0,-.35,.66),(.26,.38,.34),wood,True)
            for i,(x,y) in enumerate([(-.13,-.24),(.13,-.24),(-.13,.24),(.13,.24)]):
                leg = node(["legFL","legFR","legBL","legBR"][i],mount,(x,y,.34))
                node("hoof"+str(i),leg,(0,0,-.15),(.09,.11,.31),wood)
        pelvis = node("pelvis",root,(0,0,.39+z))
        torso = node("torso",pelvis,(0,0,.03))
        node("tunic",torso,(0,0,.14),(.37,.24,.4),cloth,True)
        head = node("head",torso,(0,0,.43))
        node("face",head,(0,0,0),(.25,.24,.27),skin,True)
        node("helm",head,(0,0,.08),(.27,.25,.14),gold if entry.get("hero") else iron,True)
        node("cape",torso,(0,.13,.06),(.32,.05,.38),cloth)
        for side,x in [("L",-.19),("R",.19)]:
            leg=node("leg"+side,pelvis,(x*.52,0,0))
            node("boot"+side,leg,(0,0,-.15),(.13,.18,.31),wood)
            arm=node("arm"+side,torso,(x,0,.25))
            node("sleeve"+side,arm,(0,0,-.1),(.13,.14,.23),cloth)
            if side=="L":
                node("shield",arm,(-.04,-.055,-.13),(.08,.25,.31),iron,True)
            else:
                weapon=node("weapon",arm,(0,-.08,-.12))
                node("shaft",weapon,(0,-.12,.15),(.055,.06,.66),gold if entry.get("hero") else iron)
                if name in ["Thor","Paul Bunyan","Hermes","Sun Wukong","Anubis"]:
                    node("crest",weapon,(0,-.12,.43),(.27,.16,.15) if name=="Thor" else (.2,.08,.2),gold, name!="Thor")
        if entry.get("owner")=="Fairies" or name=="Thunderbird":
            for side in [-1,1]:
                wing=node("wing"+str(side),torso,(side*.23,.12,.2),(.34,.07,.42),roof,True)
                wing.rotation_euler.y=side*.6
        if entry.get("owner") in ["Elves","Goblins","Demons"] or name=="Anubis":
            for side in [-1,1]:
                ear=node("ear"+str(side),head,(side*.12,0,.07),(.1,.07,.23),iron if entry.get("owner")=="Demons" else skin,True)
                ear.rotation_euler.y=side*.65
        if name=="Paul Bunyan":
            blade=node("axeBlade",weapon,(.11,-.12,.4),(.26,.06,.23),iron,True)
        if name=="Hermes":
            for side in [-1,1]:
                node("caduceusWing"+str(side),weapon,(side*.09,-.12,.47),(.16,.055,.09),gold,True)
        if name=="Sun Wukong":
            node("staffExtension",weapon,(0,-.12,-.38),(.06,.06,.65),gold)
        if name in ["Athena","Mars","Sinbad","Al-Hakim"]:
            node("plume",head,(0,0,.2),(.08,.29,.17),gold if name=="Al-Hakim" else cloth,True)
    else:
        node("plinth",root,(0,0,.09),(.95,.95,.18),stone)
        node("hall",root,(0,0,.36),(.76,.66,.56),stone)
        node("roof",root,(0,0,.67),(.88,.78,.16),roof)
        for i in range(4):
            node("column"+str(i),root,(-.32+i*.21,-.37,.35),(.075,.09,.55),stone)
        if name in ["Library","Observatory","Modern Research Institute"]:
            node("astrolabe",root,(0,0,.88),(.36,.16,.36),gold,True)
        if name=="Windmill & Granary":
            rotor=node("sails",root,(0,-.41,.8))
            for i in range(4):
                pitch=node("hub"+str(i),rotor)
                pitch.rotation_euler.y=i*math.pi/2
                node("sail"+str(i),pitch,(.09,0,.24),(.15,.035,.5),wood)
        if name in ["Fortress","Arrow Tower"]:
            for i in range(4 if name=="Fortress" else 1):
                x,y=[(-.3,-.3),(.3,-.3),(.3,.3),(-.3,.3)][i] if name=="Fortress" else (0,0)
                node("turret"+str(i),root,(x,y,.72),(.29,.29,.68),stone)
                archer=node("archer"+str(i),root,(x,y,1.14))
                node("guard"+str(i),archer,(0,0,0),(.14,.13,.22),cloth)
                node("helmet"+str(i),archer,(0,0,.16),(.12,.12,.13),iron,True)
                node("bow"+str(i),archer,(0,-.10,.04),(.25,.035,.04),wood)
        if name=="Trading Outpost":
            node("mast",root,(.35,0,.75),(.045,.045,.7),wood)
            node("pennant",root,(.49,0,1.02),(.29,.025,.14),gold)
            node("wagon",root,(-.43,-.21,.18),(.3,.44,.2),wood)
        if name=="Amphitheater":
            for i in range(9):
                angle=i*math.pi/8
                tier=node("tier"+str(i),root,(.36*math.cos(angle),.36*math.sin(angle),.78),(.16,.16,.25),stone)
        elif name=="House of Wisdom":
            node("dome",root,(0,0,.79),(.66,.66,.48),roof,True)
        elif name=="Grand Opera & Museum":
            for side in [-1,1]:
                node("gallery"+str(side),root,(side*.39,0,.42),(.2,.82,.5),stone)
        elif name=="National University":
            node("clockTower",root,(.23,.16,.85),(.22,.24,.52),stone)
            node("belfry",root,(.23,.16,1.15),(.29,.29,.14),roof)
        elif name=="Scriptorium & Printing Press":
            node("chimney",root,(.26,0,.79),(.14,.16,.44),wood)
        elif name=="Storyteller's Hearth":
            node("brazier",root,(0,-.4,.22),(.28,.24,.27),gold,True)
    if entry.get('v10') and unit and name!="Armored Tank":
        if name=="Standard Bearer":
            node("standard",root,(.28,0,.93),(.04,.04,1.52),wood)
            node("banner",root,(.51,0,1.46),(.48,.035,.32),cloth)
        if name=="Field Medic": node("medicineBag",root,(.22,0,.43),(.26,.19,.25),wood)
        if entry.get('hero'):
            i=[v['name'] for v in catalog if v.get('hero') and v.get('v10')].index(name)
            node("crest",head,(0,.02,.16),(.12+i%3*.03,.15,.16+(i%4)*.035),gold,True)
    if entry.get('v10') and not unit:
        node("sign",root,(0,-.345,.54),(.40,.04,.16),gold)
        if 'Radar' in name: node("dish",root,(0,0,.94),(.46,.12,.39),iron,True)
        elif 'Foundry' in name or 'Workshop' in name: node("stack",root,(.22,0,.88),(.16,.17,.56),wood)
        else: node("pennant",root,(.27,0,.87),(.26,.03,.22),cloth)
    bpy.ops.object.select_all(action='DESELECT')
    for obj in items:
        obj.select_set(True)
    bpy.context.view_layer.objects.active=root
    target=OUT/category/(slug+".glb")
    target.parent.mkdir(parents=True,exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=str(target),use_selection=True,export_format='GLB',
        export_yup=True,export_draco_mesh_compression_enable=True)
    manifest[name] = str(target.relative_to(OUT)).replace("\\","/")
    root.location.x = len(manifest)*2
source=ROOT/"assets/source"/("Command.blend" if command_only else "Kingdoms.blend")
source.parent.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=str(source),compress=True)
(OUT/"manifest.json").write_text(json.dumps(manifest,indent=2)+"\n")
print("Exported",len(manifest),"models")
