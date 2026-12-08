"""Build the Realm library using Blender's bundled Rigify and Draco exporter.

Run with Blender MCP in a dedicated scene or in a factory-startup background
process with --python-exit-code 1. The Realm registry overlays the base library.
"""
import json
import math
import sys
from pathlib import Path

import addon_utils
import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
import generate_crown_assets as crown
from bake_jersey_mask import bake

ROOT = crown.ROOT
OUT = crown.MODELS / "realm"
BOSSES = ["Grimjaw the Iron-Tusk", "Arch-Warden Sylvanis", "Lord Vaelen the Oathbreaker",
          "Ignis-Vex Herald of the Rift", "Malakor the Ashen Overlord"]
WALLS = ["Wooden Wall", "Stone Wall", "Star-Fort Bastion Wall", "Reinforced Concrete Wall"]
TOWERS = ["Wooden Watchtower", "Arrow Tower", "Stone Bastion Tower", "Castle Keep",
          "Fortress", "Bombard Tower", "Radar Watchpost"]
GATES = ["Wooden Gate", "Stone Gate", "Blast Gate"]
CLIPS = ["Idle", "Walk", "Sprint", "Attack", "Cast", "Boss_Roar", "Death"]


def pbr(name, color, normal, arm, jersey=None):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    if jersey:
        mat["jerseyMask"] = jersey
    tree = mat.node_tree
    shader = tree.nodes.get("Principled BSDF")
    def image(path, linear):
        node = tree.nodes.new("ShaderNodeTexImage")
        node.image = bpy.data.images.load(str(path), check_existing=True)
        if linear:
            node.image.colorspace_settings.name = "Non-Color"
        return node.outputs["Color"]
    tree.links.new(image(color, False), shader.inputs["Base Color"])
    height = tree.nodes.new("ShaderNodeNormalMap")
    tree.links.new(image(normal, True), height.inputs["Color"])
    tree.links.new(height.outputs[0], shader.inputs["Normal"])
    sep = tree.nodes.new("ShaderNodeSeparateColor")
    tree.links.new(image(arm, True), sep.inputs[0])
    tree.links.new(sep.outputs[1], shader.inputs["Roughness"])
    tree.links.new(sep.outputs[2], shader.inputs["Metallic"])
    settings = bpy.data.node_groups.get("glTF Material Output")
    if not settings:
        settings = bpy.data.node_groups.new("glTF Material Output", "ShaderNodeTree")
        settings.interface.new_socket(name="Occlusion", in_out="INPUT", socket_type="NodeSocketFloat")
    output = tree.nodes.new("ShaderNodeGroup")
    output.node_tree = settings
    tree.links.new(sep.outputs[0], output.inputs["Occlusion"])
    return mat


def cc0(folder):
    path = ROOT / "assets/source/materials" / folder
    return pbr(folder, path/"Diffuse.jpg", path/"nor_gl.jpg", path/"arm.jpg")


def polygon(shape, coords, thickness, color):
    """An extruded n-gon in the horizontal plane with consistent winding."""
    shape.rings([[(x, y, z+dz) for x, y, z in coords] for dz in (0, thickness)], color)


def actor(name):
    s = crown.Shape()
    base = name
    if name in BOSSES:
        base = ["Gatotkaca", "Athena", "King Arthur", "Thunderbird", "Odin"][BOSSES.index(name)]
    elif name in ("Spearman", "Heavy Knight"):
        base = "Archer" if name == "Spearman" else "King Arthur"
    crown.figure(s, base, base in crown.leaders)
    if name == "Heavy Knight":
        # Raise the rider into the saddle, add a muscular charger and chamfron.
        s.v = [(x,y,z+.38) for x,y,z in s.v]
        s.bones = {k:((x,y,z+.38),p) for k,((x,y,z),p) in s.bones.items()}
        s.part = "root"
        s.oval(0,.01,.39,.165,.34,.18,crown.WOOD)
        s.oval(0,.03,.52,.178,.21,.068,crown.CLOTH)
        s.oval(0,.04,.58,.130,.15,.051,crown.WOOD)
        s.beam((0,-.18,.43),(0,-.39,.66),.122,crown.WOOD,r2=.089)
        s.oval(0,-.435,.63,.082,.153,.074,crown.STEEL)
        for x in (-.062,.062):
            s.beam((x,-.35,.67),(x,-.34,.80),.037,crown.WOOD,r2=.007)
        for x,side in ((-.108,"L"),(.108,"R")):
            for y,end in ((-.20,"F"),(.22,"B")):
                thigh="thigh"+end+side
                knee=y+(.052 if end=="B" else -.018)
                s.joint(thigh,(x,y,.42))
                s.beam((x,y,.42),(x,knee,.227),.058,crown.WOOD,r2=.040)
                s.joint("shin"+end+side,(x,knee,.227),thigh)
                s.beam((x,knee,.227),(x,y+.02,.065),.036,crown.WOOD,r2=.024)
                s.oval(x,y+.013,.042,.047,.061,.040,crown.DARK)
        s.joint("tail",(0,.29,.43))
        s.beam((0,.29,.43),(0,.44,.17),.058,crown.DARK,r2=.027)
        s.part = "armL"
        s.oval(-.215,-.04,.93,.05,.216,.204,crown.STEEL)
        s.oval(-.247,-.04,.93,.032,.181,.171,crown.CLOTH)
    if name in ("Spearman", "Heavy Knight"):
        s.part = "weapon"
        s.beam((.20,.15,.40),(.20,-.63,.70),.018,crown.WOOD)
        s.beam((.20,-.63,.70),(.20,-.82,.78),.047,crown.STEEL,4,r2=.001)
    if name == "Archer":
        s.part = "weapon"
        pts=[(.19+.37*math.sin(a),-.10-.17*math.cos(a),.47+.09*math.sin(a))
             for a in [i*math.pi/12 for i in range(-6,7)]]
        for a,b in zip(pts,pts[1:]): s.beam(a,b,.017,crown.WOOD,8)
        s.beam(pts[0],pts[-1],.005,crown.HAY,6)
    if name == "Thor":
        s.part="weapon"
        s.beam((.2,-.04,.50),(.44,-.27,.75),.033,crown.WOOD)
        s.block(.46,-.29,.77,.30,.19,.17,crown.STEEL)
        s.part="head"
        for sign in (-1,1):
            s.beam((sign*.08,.025,.91),(sign*.23,.10,1.025),.047,crown.WHITE,r2=.005)
    if name in BOSSES:
        idx=BOSSES.index(name)
        for sign in (-1,1):
            s.part="head"
            if idx in (0,4):
                s.beam((sign*.10,-.056,.83),(sign*.22,-.16,1.06),.042,crown.WHITE,r2=.004)
            if idx==1:
                for j in range(3):
                    s.beam((sign*.08,.02,.91),(sign*(.15+j*.05),j*.065,1.15-j*.03),.023,crown.LEAF,r2=.004)
            if idx in (2,4):
                s.part="torso"
                s.oval(sign*.18,.035,.67,.125,.12,.095,crown.DARK)
                s.beam((sign*.23,.015,.70),(sign*.33,.01,.82),.038,crown.GOLD,r2=.001)
            if idx in (3,4):
                s.part="cape"
                polygon(s,[(sign*.08,.05,.64),(sign*.39,.19,.94),(sign*.55,.36,.91),
                           (sign*.39,.27,.65),(sign*.43,.40,.56),(sign*.18,.19,.45)],.024,
                        crown.RED if idx==3 else crown.PURPLE)
        s.v=[(x*1.16,y*1.16,z*1.16) for x,y,z in s.v]
        s.bones={k:(tuple(v*1.16 for v in head),p) for k,(head,p) in s.bones.items()}
    return s


def wall(name, mask):
    s = crown.Shape()
    tier = WALLS.index(name)
    height = .63 + tier * .075
    corner = mask in (3, 6, 7, 9, 11, 12, 13, 14, 15)
    width = .56 if corner else .43
    s.block(0, 0, height / 2, width, width, height, crown.STONE)
    for bit, x, y in ((1, 0, 1), (2, 1, 0), (4, 0, -1), (8, -1, 0)):
        if mask & bit:
            s.block(x * .26, y * .26, height * .43, .51 if x else .35,
                    .51 if y else .35, height * .86, crown.STONE)
            s.block(x * .425, y * .425, height * .90, .15, .15, .13, crown.STONE)
    if tier == 0:
        for x in (-.14, 0, .14):
            for y in (-.14, .14):
                s.lathe(x, y, [(0, .07, .07), (height, .067, .067),
                              (height + .13, .009, .009)], crown.WOOD, 7)
    else:
        for x in (-.15, .15):
            for y in (-.15, .15):
                s.block(x, y, height, .13, .13, .18, crown.STONE)
    return s


def gate():
    arch, door = crown.Shape(), crown.Shape()
    for x in (-.86, .86):
        arch.block(x, 0, .55, .29, .62, 1.10, crown.STONE)
        arch.block(x, 0, .10, .37, .70, .20, crown.STONE)
        arch.block(x, 0, 1.15, .36, .66, .20, crown.STONE)
    arch.block(0, 0, 1.11, 1.59, .56, .24, crown.STONE)
    for i in range(9):
        x = (i - 4) * .16
        door.block(x, 0, .44, .156, .13, .88, crown.WOOD)
        door.beam((x, 0, .88), (x, 0, .99), .044, crown.STEEL, 6, r2=.004)
    for z in (.23, .70):
        door.block(0, -.066, z, 1.43, .055, .075, crown.STEEL)
    return arch, door


def keep(tier, citadel):
    s = crown.Shape()
    width = .82 if citadel else .63
    height = (.69 + .17 * tier) if citadel else (.64 + .105 * tier)
    s.block(0, 0, .09, width + .14, width + .12, .18, crown.STONE)
    s.block(0, 0, height / 2, width, width * .93, height, crown.STONE)
    for x in (-width * .44, width * .44):
        for y in (-width * .43, width * .43):
            s.lathe(x, y, [(.05, .15, .15), (height, .13, .13),
                          (height + .08, .15, .15)], crown.STONE, 10)
            if tier < 3:
                s.lathe(x, y, [(height + .075, .172, .172), (height + .11, .17, .17),
                              (height + .24, .075, .075), (height + .31, .012, .012)],
                        crown.RED, 8)
            else:
                s.block(x, y, height + .12, .33, .33, .12, crown.STONE)
    s.block(0, -width * .48, .18, .22, .05, .36, crown.WOOD)
    s.block(0, 0, height + .14, width * .49, width * .47, .34, crown.STONE)
    s.beam((0, 0, height), (0, 0, height + .66), .018, crown.STEEL)
    polygon(s, [(0, -.019, height + .65), (.34, -.019, height + .58),
                (.15, -.019, height + .45), (0, -.019, height + .48)], .026, crown.RED)
    if tier >= 4:
        s.oval(0, 0, height + .43, .11, .11, .15, crown.TEAL)
    return s


def tower_guards(tier, count, citadel=False):
    height = (.69 + .17 * tier) if citadel else (.64 + .105 * tier)
    parts = []
    for index, (x, y) in enumerate([(.31, -.27), (-.31, -.27), (.31, .27), (-.31, .27)][:count]):
        guard = crown.Shape()
        guard.oval(0, 0, .095, .062, .049, .095, crown.CLOTH, 10, 5)
        guard.oval(0, -.014, .222, .047, .044, .053, crown.SKIN, 10, 5)
        guard.lathe(0, -.014, [(.228, .051, .050), (.272, .033, .032),
                              (.285, .009, .009)], crown.STEEL, 10)
        archer = f"archer{index}"
        parts.append((archer, guard, (x, y, height + .08), None))
        bow = crown.Shape()
        crown.bow(bow, 0, 0, 0, .30)
        parts.append((f"bow{index}", bow, (.055, -.052, .15), archer))
    return parts


def rigify_actor(shape, high, key, root):
    meta = crown.rig(shape, high, key)
    meta.name = key + " metarig"
    # Rigify reserves the root name for its world control.
    meta.data.bones["root"].name = "bodyAnchor"
    controls = meta.data.collections.new("Battle controls")
    controls.rigify_ui_row = 1
    for bone in meta.pose.bones:
        controls.assign(bone)
        bone.rigify_type = "basic.super_copy"
        bone.rigify_parameters.make_widget = False
    bpy.ops.pose.rigify_generate()
    rig = bpy.context.object
    if rig == meta or "DEF-bodyAnchor" not in rig.data.bones:
        raise RuntimeError(f"Rigify generation failed for {key}")
    rig.name = key + " skeleton"
    rig.parent = root
    for group in high.vertex_groups:
        group.name = "DEF-" + ("bodyAnchor" if group.name == "root" else group.name)
    meta.hide_render = True
    meta.hide_set(True)
    return rig


def animate(rig, profile):
    """Keyframe Rigify controls; the exporter bakes their deform joints."""
    def pose(phase, clip):
        wave = math.sin(phase * math.tau)
        event = math.sin(phase * math.pi)
        if clip == "Idle":
            return {"torso": (.026 * wave, 0, 0), "head": (0, .065 * wave, 0)}
        if clip in ("Walk", "Sprint"):
            step = wave * (.52 if clip == "Walk" else .90)
            if profile=="Heavy Knight":
                pose={"torso":(.04*wave,0,0),"tail":(.10*wave,0,.16*wave)}
                offsets=(("FL",0),("BR",.07),("FR",.5),("BL",.57)) if clip=="Walk" else (("BL",0),("BR",.12),("FL",.48),("FR",.6))
                for limb,offset in offsets:
                    angle=(phase+offset)*math.tau
                    pose["thigh"+limb]=(.58*math.sin(angle),0,0)
                    pose["shin"+limb]=(-.76*max(0,math.cos(angle)),0,0)
                return pose
            return {"legL": (step, 0, 0), "legR": (-step, 0, 0),
                    "armL": (-step * .62, 0, 0), "armR": (step * .62, 0, 0),
                    "torso": (.12 if clip == "Sprint" else .04, 0, wave * .05)}
        if clip == "Attack":
            return {"armR": (1.45 * event, 0, -.60 * event),
                    "torso": (.14 * event, .42 * event, 0)}
        if clip in ("Cast", "Boss_Roar", "Hammer_Slam", "Fleet_Broadside_Salute"):
            lift = {"Cast": 1.75, "Boss_Roar": 1.1, "Hammer_Slam": 2.4,
                    "Fleet_Broadside_Salute": .65}[clip]
            return {"armL": (lift * event, 0, .42 * event),
                    "armR": ((2.4 if clip == "Hammer_Slam" else lift) * event, 0, -.48 * event),
                    "head": (-.26 * event, 0, 0), "torso": (-.16 * event, 0, 0)}
        return {"bodyAnchor": (1.43 * phase, -.2 * phase, 0)}

    tracks = rig.animation_data_create().nla_tracks
    controls = ("bodyAnchor", "torso", "head", "armL", "armR", "legL", "legR")
    if profile=="Heavy Knight":
        controls+=("tail",)+tuple(part+leg for leg in ("FL","FR","BL","BR") for part in ("thigh","shin"))
    entrance = {"Thor": "Hammer_Slam", "Lord Vaelen the Oathbreaker": "Fleet_Broadside_Salute"}.get(profile)
    for clip in [*CLIPS, *([entrance] if entrance else [])]:
        action = bpy.data.actions.new(clip)
        rig.animation_data.action = action
        end = {"Idle": 49, "Walk": 25, "Sprint": 17, "Attack": 13, "Cast": 25, "Death": 30}.get(clip, 37)
        for step in range(9):
            phase = step / 8
            frame = round(1 + (end - 1) * phase)
            rotations = pose(phase, clip)
            for name in controls:
                bone = rig.pose.bones.get(name)
                if bone:
                    bone.rotation_mode = "XYZ"
                    bone.rotation_euler = rotations.get(name, (0, 0, 0))
                    bone.keyframe_insert("rotation_euler", frame=frame, group=name)
        slot = rig.animation_data.action_slot
        rig.animation_data.action = None
        track = tracks.new()
        track.name = clip
        strip = track.strips.new(clip, 1, action)
        strip.action_slot = slot
    for bone in rig.pose.bones:
        if bone.name in controls:
            bone.rotation_euler = (0, 0, 0)


def lods(high, key, parent, arm=None):
    bpy.context.view_layer.objects.active = high
    # Beveled profiles and UV islands survive decimation better with explicit triangles.
    crown.modify(high, "TRIANGULATE")
    levels = [high]
    for level, ratio in enumerate((.50, .25), 1):
        low = high.copy()
        low.data = high.data.copy()
        low.name = f"{key}__LOD{level}"
        bpy.context.collection.objects.link(low)
        crown.modify(low, "DECIMATE", ratio=ratio, use_collapse_triangulate=True)
        levels.append(low)
    for level in levels:
        level.parent = parent
        if arm:
            deform = level.modifiers.new("Rigify deformation", "ARMATURE")
            deform.object = arm
    return levels


def empty(name, parent=None):
    obj = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(obj)
    obj.parent = parent
    return obj


def build(name, shape, material, index, parts, limits=None):
    key = crown.slug(name)
    root = empty(key + "__display")
    high = shape.emit(key + "__LOD0", material)
    if limits:
        crown.fit_triangles(high, limits)
    arm = rigify_actor(shape, high, key, root) if shape.bones else None
    levels = lods(high, key, arm or root, arm)
    if arm:
        animate(arm, name)
    named_parts = {}
    for part, geometry, location, parent in parts:
        group = empty(f"{key}__{part}", named_parts.get(parent, root))
        group.location = location
        named_parts[part] = group
        part_key = f"{key}-{part}"
        detail = geometry.emit(part_key + "__LOD0", material)
        if part == "battlement":
            crown.modify(detail, "BEVEL", width=.012, segments=2)
            crown.modify(detail, "ARRAY", count=3, use_relative_offset=False,
                         use_constant_offset=True, constant_offset_displace=(.18, 0, 0))
            crown.modify(detail, "MIRROR", use_axis=(False, True, False))
        meshes = lods(detail, part_key, group)
        for level, obj in enumerate(meshes):
            obj.name = f"{key}__{part}_LOD{level}"
        levels.extend(meshes)
    bpy.context.scene.frame_set(1)
    bpy.ops.object.select_all(action="DESELECT")
    for obj in [root, *root.children_recursive]:
        obj.select_set(True)
    file = OUT / (key + ".glb")
    result = bpy.ops.export_scene.gltf(
        filepath=str(file), export_format="GLB", use_selection=True, use_active_scene=True, export_yup=True,
        export_animations=bool(arm), export_animation_mode="NLA_TRACKS",
        export_force_sampling=True, export_def_bones=True, export_extras=True,
        export_jpeg_quality=85, export_draco_mesh_compression_enable=True,
    )
    if "FINISHED" not in result:
        raise RuntimeError(f"Export failed for {name}")
    crown.split_textures(file)
    root.location = (index % 10 * 2.4, index // 10 * 2.4, 0)
    if arm:
        for track in arm.animation_data.nla_tracks:
            track.mute = True
    for obj in levels:
        obj.hide_render = not obj.name.endswith("LOD0")
        if obj.hide_render:
            obj.hide_set(True)
    return file, root, [crown.triangles(obj) for obj in levels]


def render_assets(scene, exports):
    output = ROOT / "assets/source/silhouettes"
    output.mkdir(exist_ok=True)
    scene.render.engine = "BLENDER_WORKBENCH"
    scene.render.image_settings.file_format = "PNG"
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = True
    scene.render.dither_intensity = 0
    scene.render.image_settings.color_mode = "RGBA"
    shading = scene.display.shading
    shading.show_shadows = False
    camera_data = bpy.data.cameras.new("Realm art camera")
    camera = bpy.data.objects.new("Realm art camera", camera_data)
    scene.collection.objects.link(camera)
    scene.camera = camera
    camera_data.type = "ORTHO"
    for _, root, _ in exports.values():
        for obj in root.children_recursive:
            if obj.type == "MESH":
                obj.hide_render = True
    icons = crown.ICONS / "source256"
    registry = json.loads((icons / "manifest.json").read_text(encoding="utf8"))
    for name, (file, root, _) in exports.items():
        meshes = [o for o in root.children_recursive if o.type == "MESH" and o.name.endswith("LOD0")]
        for obj in meshes:
            obj.hide_render = False
        bpy.context.view_layer.update()
        points = [o.matrix_world @ Vector(point) for o in meshes for point in o.bound_box]
        center = Vector([(max(p[i] for p in points) + min(p[i] for p in points)) / 2 for i in range(3)])
        radius = max((p - center).length for p in points)
        camera_data.ortho_scale = max(1.3, radius * 2.16)
        for is_icon in (False, True):
            if is_icon and " #" in name:
                continue
            shading.color_type = "TEXTURE" if is_icon else "SINGLE"
            shading.light = "STUDIO" if is_icon else "FLAT"
            shading.show_cavity = is_icon
            shading.single_color = (0, 0, 0)
            scene.render.resolution_x = scene.render.resolution_y = 256 if is_icon else 96
            filename = file.stem + ".png"
            direction = Vector((2, -3, 2.4) if is_icon else (0, 0, 1))
            camera.location = center + direction * 5
            camera.rotation_euler = (-direction).to_track_quat("-Z", "Y").to_euler()
            scene.render.filepath = str((icons if is_icon else output) / filename)
            bpy.ops.render.render(write_still=True)
            if is_icon:
                registry[name] = filename
        for obj in meshes:
            obj.hide_render = True
    for _, root, _ in exports.values():
        for obj in root.children_recursive:
            if obj.type == "MESH":
                obj.hide_render = not obj.name.endswith("LOD0")
    (icons / "manifest.json").write_text(json.dumps(registry, ensure_ascii=False), encoding="utf8")
    bpy.data.objects.remove(camera, do_unlink=True)


def battlements(tier, citadel):
    height = (.69 + .17 * tier) if citadel else (.64 + .105 * tier)
    width = .82 if citadel else .63
    merlon = crown.Shape()
    merlon.block(-.18, width * .43, .04, .095, .096, .09, crown.STONE)
    return [("battlement", merlon, (0, 0, height), None)]


def build_realm(selected=None, render=True):
    OUT.mkdir(exist_ok=True)
    if not addon_utils.enable("rigify", default_set=True):
        raise RuntimeError("Rigify is required to generate Realm actor rigs")
    previous_scene = bpy.context.window.scene
    scene = bpy.data.scenes.new("Realm Production")
    bpy.context.window.scene = scene
    try:
        scene.unit_settings.system = "METRIC"
        scene.unit_settings.scale_length = 1
        scene.render.fps = 24
        scene.frame_start, scene.frame_end = 1, 49
        stone, metal = cc0("stone_wall"), cc0("rusty_metal_02")
        atlas = pbr("Realm woven fabric and gilding", *(crown.OUT / ("atlas-" + key + ".png")
                    for key in ("30d3a4ad6aad", "514bb5f8db75", "9f28676396ff")), "atlas")
        for material in (stone, metal, atlas):
            node = material.node_tree.nodes.get("Principled BSDF").inputs["Base Color"].links[0].from_node
            material.node_tree.nodes.active = node
            for image in (node.image for node in material.node_tree.nodes if node.type == "TEX_IMAGE"):
                if not image.packed_file:
                    image.pack()
        bake(crown.OUT / "jersey-mask.png")
        exports = {}

        def add(name, make_shape, material, limits=None, make_parts=None):
            if selected is not None and name not in selected:
                return
            shape = make_shape()
            parts = [] if make_parts is None else make_parts()
            if name in GATES:
                shape, door = shape
                parts = [("door", door, (0, 0, 0), None)]
            exports[name] = build(name, shape, material, len(exports), parts, limits)
            print(f"REALM {name}: {exports[name][2]}", flush=True)

        for name in ["Spearman", "Heavy Knight", "Archer", *crown.leaders, *BOSSES]:
            budget = (4000, 8000) if name in crown.leaders or name in BOSSES else (1500, 3500)
            add(name, lambda: actor(name), atlas, budget)
        add("Fighter Jet", lambda: vessel("Fighter Jet"), atlas, (1500, 3500), jet_exhausts)
        add("Galleon Ship", lambda: vessel("Galleon Ship"), atlas, (1500, 3000), galleon_parts)
        for tier, name in enumerate(WALLS):
            material = atlas if tier == 0 else metal if tier == 3 else stone
            for mask in range(16):
                add(f"{name} #{mask}", lambda: wall(name, mask), material)
        for index, name in enumerate(GATES):
            add(name, gate, (atlas, stone, metal)[index])
        for index, name in enumerate(TOWERS):
            count = 1 if name == "Arrow Tower" else 4 if name == "Fortress" else 0
            add(name, lambda: keep(index, False), atlas,
                make_parts=lambda: [*tower_guards(index, count), *battlements(index, False)])
        for index, age in enumerate(("I", "II", "III", "IV", "V")):
            add("Citadel " + age, lambda: keep(index, True), atlas,
                make_parts=lambda: [*tower_guards(index, 1, True), *battlements(index, True)])
        if not exports:
            raise ValueError("No matching Realm models")
        if render:
            render_assets(scene, exports)
        if selected=={"Heavy Knight"}:
            bpy.data.libraries.write(str(ROOT / "assets/source/Heavy Knight.blend"), {scene}, compress=True)
        if selected=={"Fighter Jet","Galleon Ship"}:
            bpy.data.libraries.write(str(ROOT / "assets/source/Fleet.blend"), {scene}, compress=True)
        if selected is None:
            bpy.data.libraries.write(str(ROOT / "assets/source/Realm.blend"), {scene}, compress=True)
            manifest = {name: "realm/" + file.name for name, (file, _, _) in exports.items()}
            (OUT / "manifest.json").write_text(json.dumps(manifest, indent=2, ensure_ascii=False), encoding="utf8")
        return {name: counts for name, (_, _, counts) in exports.items()}
    finally:
        bpy.context.window.scene = previous_scene
        bpy.data.batch_remove(ids=[*scene.objects, scene])


def vessel(name):
    s=crown.Shape()
    if name=="Fighter Jet":
        s.oval(0,-.025,.16,.09,.52,.095,crown.STEEL,24,12)
        s.oval(0,-.16,.23,.073,.155,.07,crown.TEAL)
        for sign in (-1,1):
            polygon(s,[(sign*.055,-.22,.14),(sign*.46,.18,.135),
                       (sign*.48,.28,.135),(sign*.065,.13,.15)],.023,crown.STEEL)
            polygon(s,[(sign*.045,.28,.16),(sign*.21,.44,.17),(sign*.20,.49,.17),
                       (sign*.045,.42,.16)],.015,crown.DARK)
            s.beam((sign*.057,.22,.19),(sign*.105,.42,.355),.032,crown.STEEL,4,r2=.009)
            s.beam((sign*.09,.19,.153),(sign*.09,.42,.153),.052,crown.DARK)
        return s
    n=24
    s.rings([[(width*math.sin(a)*(.8+.2*math.cos(a)),length*math.cos(a),z)
              for a in [i*math.tau/n for i in range(n)]]
             for width,length,z in [(.07,.40,0),(.16,.53,.12),(.185,.55,.21),(.19,.56,.25)]], crown.WOOD)
    s.block(0,.345,.27,.26,.22,.085,crown.WOOD)
    for sign in (-1,1):
        polygon(s,[(0,-.68,.26),(sign*.09,-.43,.22),(sign*.10,-.40,.25),(0,-.61,.32)],.018,crown.BRONZE)
    s.beam((0,-.43,.20),(0,-.69,.34),.021,crown.WOOD,r2=.008)
    for y,height,width in MASTS:
        s.beam((0,y,.23),(0,y,height),.018,crown.WOOD,r2=.008)
        for z,w in [(height-.04,width*.70),(height-.16,width)]:
            s.beam((-w,y,z),(w,y,z),.013,crown.WOOD)
        for sign in (-1,1):
            s.beam((0,y,height-.025),(sign*.165,y+.075,.235),.005,crown.HAY,6)
    return s


MASTS = [(-.23, .66, .21), (.035, .82, .265), (.30, .55, .15)]


def jet_exhausts():
    parts=[]
    for index,sign in enumerate((-1,1)):
        plume=crown.Shape()
        plume.beam((0,0,0),(0,.15,0),.038,crown.GOLD,12,r2=.007)
        parts.append((f"exhaust{index}",plume,(sign*.09,.42,.153),None))
    return parts


def galleon_parts():
    parts = []
    for index, (y, height, width) in enumerate(MASTS):
        sail = crown.Shape()
        for z,w in [(-.04,width*.70),(-.16,width)]:
            rings=[]
            for j in range(5):
                t=j/4
                rings.append([(-w*(1-.12*t),y,z-.106*t),(0,y-.052*math.sin(math.pi*t)-.012,z-.106*t),
                              (w*(1-.12*t),y,z-.106*t),(0,y-.035*math.sin(math.pi*t),z-.106*t)])
            sail.rings([[(x, dy-y, h) for x,dy,h in ring] for ring in rings], crown.CLOTH)
        parts.append((f"sail{index}", sail, (0, y, height), None))
    for index, y in enumerate((-.30, -.07, .20)):
        turret, barrel = crown.Shape(), crown.Shape()
        turret.lathe(0, 0, [(0, .063, .063), (.07, .051, .051)], crown.DARK, 10)
        barrel.beam((0, .08, .06), (0, -.19, .06), .032, crown.STEEL, 10, r2=.024)
        parts.extend([(f"turret{index}", turret, (0, y, .25), None),
                      (f"barrel{index}", barrel, (0, y, .25), None)])
    return parts


if __name__ == "__main__":
    arguments = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    selected = set(arg for arg in arguments if not arg.startswith("--")) or None
    build_realm(selected=selected, render="--no-render" not in arguments)
