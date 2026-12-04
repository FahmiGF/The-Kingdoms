"""Render the legacy 128px icons or the 256px ArtDef sources from shipped GLBs."""
import bpy, json, math, re, sys
from pathlib import Path
from mathutils import Vector
root=Path(__file__).resolve().parents[1]
models=root/'public/assets/models'
atlas_source='--atlas-source' in sys.argv
icons=root/('public/assets/icons/source256' if atlas_source else 'public/assets/icons')
icons.mkdir(parents=True,exist_ok=True)
manifest=json.loads((models/'manifest.json').read_text(encoding='utf8'))
def slug(name): return re.sub(r'[^a-z0-9]+','-',name.lower()).strip('-')
def load(name):
 bpy.ops.import_scene.gltf(filepath=str(models/manifest[name]))
 return bpy.context.selected_objects[:]
def clear():
 bpy.ops.object.select_all(action='SELECT')
 bpy.ops.object.delete()
 bpy.ops.outliner.orphans_purge(do_recursive=True)
def cube(name,loc,size,color):
 bpy.ops.mesh.primitive_cube_add(size=1,location=loc)
 o=bpy.context.object;o.name=name;o.dimensions=size
 m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);o.data.materials.append(m);return o
if '--castle' in sys.argv:
 clear();manifest['Town Hall']='buildings/first-castle.glb'
 cube('keep',(0,0,.34),(.88,.84,.68),(.38,.42,.39));cube('gate',(0,-.43,.22),(.28,.05,.43),(.26,.15,.08))
 (models/'manifest.json').write_text(json.dumps(manifest,indent=2,ensure_ascii=False),encoding='utf8')
 for name,z,size,color in [('turret',.85,(.36,.36,.5),(.48,.48,.42)),('archer0',1.24,(.13,.13,.26),(.16,.36,.25)),('helmet',1.42,(.14,.14,.14),(.44,.46,.47)),('bow0',1.25,(.25,.04,.04),(.36,.21,.09))]:
  cube(name,(0,-.1,z),size,color)
 for x in [-.13,.13]:
  for y in [-.13,.13]:cube('merlon',(x,y-.1,1.12),(.09,.09,.15),(.48,.48,.42))
 bpy.ops.wm.save_as_mainfile(filepath=str(root/'assets/source/FirstCastle.blend'))
 bpy.ops.export_scene.gltf(filepath=str(models/manifest['Town Hall']),export_format='GLB')
if '--tactical' in sys.argv:
 clear()
 cube('wagon',(0,0,.34),(.58,.85,.34),(.46,.25,.11));cube('canvas',(0,0,.65),(.56,.75,.32),(.76,.67,.43))
 for x in [-.32,.32]:
  for y in [-.28,.28]:
   bpy.ops.mesh.primitive_cylinder_add(vertices=12,radius=.21,depth=.08,location=(x,y,.21),rotation=(0,math.pi/2,0))
   bpy.context.object.name='wheel'
 bpy.ops.wm.save_as_mainfile(filepath=str(root/'assets/source/Caravan.blend'))
 manifest['Trade Caravan']='units/trade-caravan.glb'
 bpy.ops.export_scene.gltf(filepath=str(models/manifest['Trade Caravan']),export_format='GLB')
 (models/'manifest.json').write_text(json.dumps(manifest,indent=2,ensure_ascii=False),encoding='utf8')
realm=models/'realm/manifest.json'
if atlas_source and realm.exists():
 manifest.update({name:file for name,file in json.loads(realm.read_text(encoding='utf8')).items() if ' #' not in name})
aliases={'Move':'Horse Archer','Stop':'Stone Wall','Hold':'Stone Gate','Attack Nearby':'Heavy Knight','Patrol':'Wisp Scout','Build':'Stone Masonry Workshop','Cancel':'Blast Gate','Gather':'Gatherer','Gather Wood':'Sawmill','Gather Food':'Farm','Gather Stone':'Stone Quarry'}
for name in ['Copper','Bronze','Iron','Gold','Aluminium','Coal','Magnetite']:aliases['Gather '+name]=name+' Vein'
symbols={'Move':'→','Stop':'■','Hold':'⚓','Attack Nearby':'⚔','Patrol':'↻','Build':'+','Cancel':'×','Scout Map':'⌖','Quarry Blueprint':'▤','Aether Crown':'♛','Gather Wood':'♣','Gather Food':'●','Gather Stone':'◆'}
only_crown='--crown' in sys.argv
registry=json.loads((icons/'manifest.json').read_text(encoding='utf8')) if only_crown else {}
for name in dict.fromkeys([*manifest,*aliases,*symbols]):
 model=aliases.get(name,name)
 if only_crown and not manifest.get(model,'').startswith('crown/'):continue
 if name not in symbols and model not in manifest:continue
 filename=(Path(manifest[model]).stem if name not in symbols and manifest[model].startswith('realm/')
           else slug(name if name in symbols else model))+'.png';registry[name]=filename
 if (icons/filename).exists() and (name in symbols or (icons/filename).stat().st_mtime >= (models/manifest[model]).stat().st_mtime):continue
 clear()
 if name in symbols:
  bpy.ops.object.text_add(rotation=(math.pi/2,0,0));o=bpy.context.object;o.data.body=symbols[name]
  font=Path('C:/Windows/Fonts/seguisym.ttf')
  if font.exists():o.data.font=bpy.data.fonts.load(str(font))
  o.data.extrude=.07;o.data.bevel_depth=.012;o.data.align_x='CENTER'
  mat=bpy.data.materials.new('enamel');mat.diffuse_color=(.92,.56,.12,1) if name not in ['Move','Cancel'] else (.85,.14,.09,1);o.data.materials.append(mat)
  bpy.ops.object.convert(target='MESH');objects=[bpy.context.object]
 else:
  objects=load(model)
  for o in objects:
   if o.name.endswith(('LOD1','LOD2')):o.hide_render=True
  objects=[o for o in objects if not o.hide_render]
 points=[o.matrix_world@Vector(p) for o in objects if o.type=='MESH' for p in o.bound_box]
 if not points:continue
 center=Vector(tuple((max(p[i] for p in points)+min(p[i] for p in points))/2 for i in range(3)))
 radius=max((p-center).length for p in points)
 bpy.ops.object.camera_add(location=center+Vector((2,-3,2))*max(radius,1))
 cam=bpy.context.object;cam.rotation_euler=(center-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';cam.data.ortho_scale=radius*2.15
 scene=bpy.context.scene;scene.camera=cam;scene.render.engine='BLENDER_WORKBENCH';scene.display.shading.color_type='MATERIAL';scene.display.shading.light='STUDIO';scene.display.shading.show_cavity=True
 if manifest.get(model,'').startswith(('crown/','realm/')):
  scene.display.shading.color_type='TEXTURE'
  for obj in objects:
   if obj.type!='MESH':continue
   for mat in obj.data.materials:
    base=mat.node_tree.nodes.get('Principled BSDF').inputs['Base Color']
    if base.links:mat.node_tree.nodes.active=base.links[0].from_node
 scene.render.resolution_x=scene.render.resolution_y=256 if atlas_source else 128;scene.render.resolution_percentage=100;scene.render.film_transparent=True
 scene.render.image_settings.color_mode='RGBA';scene.render.filepath=str(icons/filename);bpy.ops.render.render(write_still=True)
(icons/'manifest.json').write_text(json.dumps(registry,ensure_ascii=False),encoding='utf8')
