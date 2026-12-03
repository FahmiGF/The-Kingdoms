"""Render original advisor busts with Blender's studio lighting."""
import bpy
from pathlib import Path
from mathutils import Vector

out=Path(__file__).resolve().parents[1]/"public/assets/portraits"
for name in ["aurelius","kira","vane"]:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    def form(label,location,scale,color,shape="sphere"):
        if shape=="sphere": bpy.ops.mesh.primitive_uv_sphere_add(segments=20,ring_count=12)
        elif shape=="cone": bpy.ops.mesh.primitive_cone_add(vertices=16,depth=2)
        else: bpy.ops.mesh.primitive_cube_add(size=2)
        o=bpy.context.object
        o.name=label
        o.location=location
        o.scale=scale
        o.color=(*color,1)
        return o
    skin=(.64,.37,.22) if name!="kira" else (.62,.42,.31)
    hair=(.57,.54,.43) if name=="aurelius" else (.065,.049,.046)
    cloth={"aurelius":(.28,.13,.31),"kira":(.035,.23,.26),"vane":(.23,.31,.35)}[name]
    gold=(.78,.51,.15)
    form("Shoulders",(0,.04,.23),(.76,.38,.45),cloth)
    form("Collar",(0,0,.57),(.36,.29,.12),gold)
    form("Face",(0,0,.97),(.36,.32,.47),skin)
    form("Nose",(0,-.31,1.0),(.074,.086,.105),skin)
    for side in [-1,1]:
        form("Eye",(side*.13,-.295,1.085),(.047,.025,.038),(.035,.027,.023))
        brow=form("Brow",(side*.13,-.29,1.17),(.085,.032,.021),hair)
        brow.rotation_euler.y=side*.12
        form("Ear",(side*.35,.01,.99),(.053,.071,.103),skin)
    form("Mouth",(0,-.286,.83),(.087,.025,.014),(.25,.10,.075))
    if name=="aurelius":
        form("Beard",(0,-.17,.76),(.255,.16,.24),hair)
        form("Cap",(0,.03,1.4),(.38,.31,.17),cloth)
        form("Circlet",(0,0,1.32),(.37,.32,.043),gold)
    elif name=="kira":
        form("Braid",(-.29,.10,.85),(.13,.14,.42),hair)
        form("Admiral hat",(0,.02,1.41),(.49,.32,.18),cloth)
        form("Visor",(0,-.18,1.31),(.39,.24,.037),gold)
        form("Insignia",(0,-.28,1.44),(.06,.032,.08),gold)
    else:
        form("Helm",(0,.035,1.33),(.39,.32,.23),cloth)
        form("Plume",(0,.05,1.57),(.08,.22,.17),(.48,.10,.065))
        for side in [-1,1]:
            form("Pauldron",(side*.53,.01,.32),(.27,.32,.25),(.38,.44,.45))
    bpy.ops.object.camera_add(location=(.32,-4,1.36))
    camera=bpy.context.object
    camera.rotation_euler=(Vector((0,0,.92))-camera.location).to_track_quat('-Z','Y').to_euler()
    camera.data.type='ORTHO'
    camera.data.ortho_scale=1.85
    scene=bpy.context.scene
    scene.camera=camera
    scene.render.engine='BLENDER_WORKBENCH'
    scene.display.shading.color_type='OBJECT'
    scene.display.shading.light='STUDIO'
    scene.display.shading.show_cavity=True
    scene.display.shading.show_shadows=True
    scene.render.film_transparent=True
    scene.render.resolution_x=scene.render.resolution_y=192
    scene.render.resolution_percentage=100
    scene.render.filepath=str(out/(name+".png"))
    bpy.ops.render.render(write_still=True)
