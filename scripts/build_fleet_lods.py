"""Build strategic-distance fleet meshes from the animated near-distance GLBs."""
import json
import subprocess
from pathlib import Path

import bpy

root = Path(__file__).resolve().parents[1]
models = root / "public/assets/models"
manifest = json.loads((models / "manifest.json").read_text("utf8"))
realm = json.loads((models / "realm/manifest.json").read_text("utf8"))
query = """import {ships} from './src/data/ships.ts';
import {airUnits} from './src/data/airUnits.ts';
console.log(JSON.stringify([...Object.keys(ships),...Object.keys(airUnits)]));"""
names = json.loads(subprocess.check_output(["node", "--input-type=module", "-e", query], cwd=root))
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0

for index, name in enumerate(names):
    if name in realm:
        continue
    path = models / manifest[name]
    key = path.stem
    bpy.ops.import_scene.gltf(filepath=str(path))
    objects = list(bpy.context.selected_objects)
    levels = {o.name.split("__")[-1]: o for o in objects}
    high = levels.get("LOD0")
    if high:
        for level in ("LOD1", "LOD2"):
            bpy.data.objects.remove(levels[level], do_unlink=True)
    else:
        high = bpy.data.objects.new(key + "__LOD0", None)
        bpy.context.collection.objects.link(high)
        for obj in objects:
            if not obj.parent:
                obj.parent = high
    meshes = [o for o in high.children_recursive if o.type == "MESH"]
    if name in ("Apache", "Helicopter") and not any("rotorLight" in o.name for o in meshes):
        rotor = next(o for o in high.children_recursive if o.name.endswith("__mainRotor"))
        glow = bpy.data.materials.new(key + " rotor light")
        glow.use_nodes = True
        shader = glow.node_tree.nodes.get("Principled BSDF")
        shader.inputs["Emission Color"].default_value = (.2, .82, 1, 1)
        shader.inputs["Emission Strength"].default_value = 2
        for x in (-.69,.69):
            bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=.032)
            light=bpy.context.object
            light.name=key+"__rotorLight"
            light.parent=rotor
            light.location=(x,0,.015)
            light.data.materials.append(glow)
            meshes.append(light)
    if "Owl" in name and not levels.get("LOD0"):
        for wing in high.children_recursive:
            if wing.type=="EMPTY" and "wing" in wing.name.lower():
                wing.scale.x*=.78
                wing.scale.y*=1.28
    bpy.context.view_layer.update()
    export = [high, *high.children_recursive]
    for level, ratio in [(1,.48),(2,.19)]:
        bpy.ops.object.select_all(action='DESELECT')
        for original in meshes:
            copy = original.copy()
            copy.data = original.data.copy()
            bpy.context.collection.objects.link(copy)
            copy.parent = None
            copy.matrix_world = original.matrix_world.copy()
            copy.select_set(True)
        bpy.context.view_layer.objects.active = copy
        bpy.ops.object.join()
        copy.name = f"{key}__LOD{level}"
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        decimate = copy.modifiers.new("Strategic silhouette", "DECIMATE")
        decimate.ratio = ratio
        bpy.ops.object.modifier_apply(modifier=decimate.name)
        export.append(copy)
    bpy.ops.object.select_all(action='DESELECT')
    for obj in export:
        obj.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(path),use_selection=True,export_format="GLB")
    for obj in export:
        if not obj.parent:
            obj.location.x += (index%8)*3
            obj.location.y += (index//8)*3
            if obj!=high:
                obj.hide_viewport=True
                obj.hide_render=True
bpy.ops.wm.save_as_mainfile(filepath=str(root/"assets/source/Fleet LOD.blend"), compress=True)
