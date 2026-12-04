"""Build seven faction boss variants and render their transparent portrait badges."""
import json, math
from pathlib import Path
import bpy
from mathutils import Vector
root = Path(__file__).resolve().parents[1]
models = root/'public/assets/models'
manifest = json.loads((models/'manifest.json').read_text(encoding='utf8'))
realm = json.loads((models/'realm/manifest.json').read_text(encoding='utf8'))
roster = [
 ('korvin','Heavy Knight',(0.64,0.43,0.18),4),
 ('aurelia','High Archmage',(0.32,0.71,1),7),
 ('malakor','Malakor the Ashen Overlord',(0.95,0.16,0.04),2),
 ('batu','Horse Archer',(0.83,0.61,0.12),3),
 ('borin','Ironclad Thane',(0.19,0.74,0.52),5),
 ('morvath','Necromancer',(0.56,0.25,0.86),6),
 ('ignis','Wyvern Knight',(1,0.35,0.06),8)
]
for folder in [models/'bosses',root/'assets/source/bosses',root/'public/assets/icons/bosses']:
 folder.mkdir(parents=True,exist_ok=True)
for key,source,rgb,count in roster:
 bpy.ops.wm.read_factory_settings(use_empty=True)
 bpy.ops.import_scene.gltf(filepath=str(models/(manifest|realm)[source]))
 mesh=[o for o in bpy.context.scene.objects if o.type=='MESH']
 points=[o.matrix_world@Vector(v) for o in mesh for v in o.bound_box]
 low=min(v.z for v in points); top=max(v.z for v in points); h=top-low
 mat=bpy.data.materials.new(key+' crown enamel');mat.diffuse_color=(*rgb,1)
 for i in range(count):
  a=i*math.tau/count
  bpy.ops.mesh.primitive_cone_add(vertices=5,radius1=h*.055,depth=h*(.19+.04*(i%2)),location=(math.cos(a)*h*.12,math.sin(a)*h*.12,top-h*.02))
  gem=bpy.context.object;gem.name=key+' crest';gem.data.materials.append(mat)
 # Animate a common entrance root while retaining any skeletal combat clips.
 clip={'aurelia':'Staff_Ascension','morvath':'Staff_Ascension','borin':'Hammer_Slam','korvin':'Hammer_Slam'}.get(key,'Boss_Roar')
 roots=[o for o in bpy.context.scene.objects if o.parent is None]
 if clip not in bpy.data.actions:
  anchor=bpy.data.objects.new('Entrance',None);bpy.context.collection.objects.link(anchor)
  for obj in roots:obj.parent=anchor
  for frame,t in [(1,0),(24,.2),(55,.45),(77,.65),(100,.83),(120,1)]:
   wave=math.sin(math.pi*t)
   anchor.location=(0,-h*.6*(1-t),h*wave*(.32 if clip=='Staff_Ascension' else .10))
   anchor.rotation_euler=(wave*(.25 if clip=='Hammer_Slam' else -.12),0,wave*.20)
   for prop in ['location','rotation_euler']:anchor.keyframe_insert(data_path=prop,frame=frame)
  anchor.animation_data.action.name=clip
  bpy.context.scene.frame_set(120)
 bpy.context.preferences.filepaths.save_version=0
 bpy.ops.export_scene.gltf(filepath=str(models/'bosses'/f'{key}.glb'),export_format='GLB')
 scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=4;scene.render.film_transparent=True
 focus=Vector((0,0,low+h*.53))
 bpy.ops.object.camera_add(location=focus+Vector((2,-3,1.15))*h);cam=bpy.context.object
 cam.rotation_euler=(focus-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO'
 cam.data.ortho_scale=max(h,max(v.x for v in points)-min(v.x for v in points),max(v.y for v in points)-min(v.y for v in points))*1.45
 scene.camera=cam
 for direction,power in [((2,-3,4),3),((-2,-1,2),1.5)]:
  bpy.ops.object.light_add(type='SUN',location=direction);light=bpy.context.object
  light.rotation_euler=(-Vector(direction)).to_track_quat('-Z','Y').to_euler();light.data.energy=power
 scene.render.resolution_x=scene.render.resolution_y=128;scene.render.resolution_percentage=100
 scene.render.filepath=str(root/'public/assets/icons/bosses'/f'{key}.png')
 bpy.ops.wm.save_as_mainfile(filepath=str(root/'assets/source/bosses'/f'{key}.blend'))
 bpy.ops.render.render(write_still=True)
 manifest['Boss '+key]='bosses/'+key+'.glb'
(models/'manifest.json').write_text(json.dumps(manifest,indent=2,ensure_ascii=False),encoding='utf8')
