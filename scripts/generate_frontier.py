"""Generate frontier resources, camps, guardians and industrial buildings in one source library."""
import bpy,json,math,re,subprocess
from pathlib import Path
from mathutils import Vector
root=Path(__file__).resolve().parents[1];models=root/'public/assets/models'
data=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import {industry,guardians,clans} from './src/data/frontier.ts';console.log(JSON.stringify([Object.keys(industry).filter(n=>!industry[n].summoned),Object.keys(guardians),clans.map(c=>c[0])]))"],cwd=root))
manifest=json.loads((models/'manifest.json').read_text(encoding='utf8'))
bpy.context.preferences.filepaths.save_version=0
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete()
def material(code,metal=0,rough=.55,glow=0):
 key=str((code,metal,rough,glow))
 if key in bpy.data.materials:return bpy.data.materials[key]
 m=bpy.data.materials.new(key);m.use_nodes=True
 rgb=tuple(int(code[i:i+2],16)/255 for i in (0,2,4))
 rgba=tuple(((v+.055)/1.055)**2.4 if v>.04045 else v/12.92 for v in rgb)+(1,)
 m.diffuse_color=rgba;p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=rgba;p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough
 if glow:p.inputs['Emission Color'].default_value=rgba;p.inputs['Emission Strength'].default_value=glow
 return m
def part(kind,label,loc,scale,color,metal=0,rough=.55,tilt=0,glow=0):
 if kind=='box':bpy.ops.mesh.primitive_cube_add(size=1)
 elif kind=='rock':bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=.5)
 elif kind=='crystal':
  mesh=bpy.data.meshes.new(label);mesh.from_pydata([(0,0,.6),(.45,0,0),(0,.45,0),(-.45,0,0),(0,-.45,0),(0,0,-.6)],[],[(0,1,2),(0,2,3),(0,3,4),(0,4,1),(5,2,1),(5,3,2),(5,4,3),(5,1,4)]);o=bpy.data.objects.new(label,mesh);bpy.context.collection.objects.link(o)
 else:bpy.ops.mesh.primitive_cone_add(vertices=6,radius1=.5,radius2=.32 if kind=='mesa' else 0,depth=1)
 if kind!='crystal':o=bpy.context.object
 o.name=label;o.parent=base;o.location=loc;o.scale=scale;o.rotation_euler.y=tilt;o.data.materials.append(material(color,metal,rough,glow));return o
def ore(n):
 if n=='Gold':
  part('rock','quartz',(0,0,.12),(.9,.7,.45),'eee5cf')
  for i in range(5):part('rock','nugget'+str(i),(.29*math.cos(i*1.4),.2*math.sin(i*1.4),.24),(.28,.24,.35),'ffd044',.83,.24)
 elif n in ['Coal','Bronze','Aluminium']:
  for i in range(4):part('mesa' if n=='Aluminium' else 'box','stratum'+str(i),(.045*i,0,.06+i*.09),(.95-i*.16,.65-i*.09,.14),(['14161a','292d35'][i%2] if n=='Coal' else ['cd7f32','9e5b24'][i%2] if n=='Bronze' else '9b5b47' if i<2 else 'e2eaf2'),.15 if n=='Coal' else .82,.42 if n=='Coal' else .29)
 elif n in ['Magnetite','Copper']:
  for i in range(5):
   x=.20*math.cos(i*1.4);y=.21*math.sin(i*1.4);h=.48+.12*(i%3)
   part('crystal' if n=='Magnetite' else 'spike','ridge'+str(i),(x,y,h/2),(.31,.26,h),'1b2030' if n=='Magnetite' else 'e06424',.9,.22,(i-2)*.22)
   part('crystal','rim'+str(i),(x+.04,y,h*.68),(.11,.12,.19),'6b5bff' if n=='Magnetite' else '2ec4b6',.7,.25,(i-2)*.22,.6)
 else:
  for i in range(4):part('rock','boulder'+str(i),(.24*math.cos(i*1.6),.21*math.sin(i*1.6),.17),(.5,.44,.34),'989fa6' if n=='Stone' else ['5c646d','7d4427'][i%2])
def guardian(n):
 wolf=any(k in n for k in ['Wolf','Hound']);bird='Hawk' in n or 'Wyvern' in n;ship='Skiff' in n or 'Ship' in n
 col='e4e3db' if 'White' in n or wolf else 'a47842' if 'Bronze' in n else '794937'
 if ship:
  part('mesa','hull',(0,0,.18),(.54,1.1,.4),'4c382b');part('box','mast',(0,0,.64),(.04,.04,1),'705434');part('box','sail',(.13,0,.76),(.38,.04,.45),'191b24');return
 part('rock','torso',(0,0,.48),(.48,.7 if wolf or bird else .38,.43 if wolf or bird else .65),col)
 part('rock','head',(0,-.35 if wolf or bird else 0,.64 if wolf else .9),(.29,.32,.3),col)
 for side in [-1,1]:
  for end in [-1,1] if wolf else [1]:part('box','leg'+str(side)+str(end),(side*.15,end*.19,.23),(.12,.13,.43),col)
  part('spike' if bird else 'box','wing'+str(side) if bird else 'arm'+str(side),(side*(.44 if bird else .27),0,.57),(.6 if bird else .11,.25,.22 if bird else .38),col,tilt=side*.24)
 if not bird and not wolf:part('box','weapon',(.34,-.09,.61),(.055,.06,.8),'979b93',.65,tilt=.23)
def building(n):
 color='ab4455' if any(k in n for k in ['Magnetic','Shield','Fire','Flame']) else '47abce' if any(k in n for k in ['Electrical','Strata','Wind']) else '4cb678' if any(k in n for k in ['Chemical','Concussion','Healing','Entropy']) else 'ad9672'
 part('box','masonry',(0,0,.22),(.85,.73,.46),'686768');part('mesa','roof',(0,0,.54),(.93,.82,.23),color)
 for i in range(2 if 'Factorium' in n or 'Plant' in n else 1):
  part('mesa','stack'+str(i),(-.25+i*.45,.14,.72),(.24,.24,.65),'575863',.35);part('crystal','cap'+str(i),(-.25+i*.45,.14,1.06),(.22,.22,.25),color,.63,.27,.45)
 if n.endswith('Camp'):
  if 'White Barbarians' in n:
   for i in range(7):part('spike','palisade'+str(i),(-.48+i*.15,.36,.29),(.10,.1,.65),'817159')
   part('spike','furTent',(0,-.32,.33),(.8,.65,.72),'ece8d7');part('box','furBanner',(.46,0,.56),(.04,.26,.6),'d6d5c6')
  elif 'Cinder' in n:
   for i in range(4):part('box','burntCart'+str(i),(-.32+i*.2,-.36,.16),(.18,.30,.28),'2c2926')
   part('crystal','coalLantern',(-.36,-.30,.62),(.12,.15,.24),'ea8834',glow=1)
  elif 'Bronze' in n:
   for i in range(5):part('spike','ruinedPillar'+str(i),(.45*math.cos(i*1.25),.45*math.sin(i*1.25),.42),(.20,.20,.9),'8e886b')
  elif 'Wyvern' in n:
   for i in range(7):part('spike','bone'+str(i),(.38*math.cos(i),.38*math.sin(i),.29),(.13,.13,.66),'d5c7a7',tilt=.2*math.cos(i))
   for i in range(3):part('rock','egg'+str(i),(.20*i-.2,-.28,.3),(.20,.19,.3),'839681')
  else:
   for i in range(5):part('box','pier'+str(i),(0,-.3-i*.12,.14),(.63,.095,.12),'6c513c')
   part('box','blackFlag',(.38,.12,.91),(.31,.035,.23),'20252b')
 if 'Tower' in n or 'Spire' in n:
  part('mesa','upperTurret',(0,0,.95),(.54,.48,.65),'7b7c75')
  part('crystal','emitter',(0,0,1.45),(.40,.38,.48),color,.7,.21,.05,1.2)
 if 'Magnetic Factorium' in n:
  for x in [-.24,.24]:part('box','pole',(x,-.28,.74),(.14,.16,.48),'a54454',.72)
  part('box','magnetBridge',(0,-.28,.53),(.62,.16,.14),'7b8195',.78)
 if 'Electrical Factorium' in n or 'Wireworks' in n:
  for i in range(4):part('mesa','copperCoil'+str(i),(.32,-.30,.35+i*.09),(.32,.32,.06),'de853d',.82)
 if 'Chemical Factorium' in n or 'Casting' in n:
  for x in [-.23,.23]:part('rock','retort',(x,-.27,.57),(.36,.32,.48),'62976e',.4)
 if 'Pit' in n or 'Quarry' in n:
  for x in [-.3,.3]:part('box','gantryFoot',(x,-.38,.42),(.10,.12,.82),'8e6e4e')
  part('box','gantry',(0,-.38,.82),(.77,.17,.14),'777e83',.4)
 if 'Refinery' in n or 'Power Plant' in n:
  for i in range(3):part('mesa','condenser'+str(i),(-.32+i*.28,-.28,.52),(.23,.23,.75),'adb8bd',.67)
for group,names in [('resources',[n+' Vein' for n in ['Gold','Coal','Copper','Bronze','Aluminium','Magnetite','Iron','Stone']]),('neutrals',data[1]+[c+' Camp' for c in data[2]]),('factoriums',data[0])]:
 (models/group).mkdir(exist_ok=True)
 for name in names:
  bpy.ops.object.empty_add();base=bpy.context.object;base.name=name
  if group=='resources':ore(name.split()[0])
  elif name in data[1]:guardian(name)
  else:building(name)
  bpy.ops.object.select_all(action='DESELECT');base.select_set(True)
  for child in base.children:child.select_set(True)
  rel=group+'/'+re.sub(r'[^a-z0-9]+','-',name.lower()).strip('-')+'.glb'
  bpy.ops.export_scene.gltf(filepath=str(models/rel),export_format='GLB',use_selection=True)
  manifest[name]=rel
  index=list(manifest).index(name);base.location=(index%10*2.5,index//10*2.5,0)
bpy.ops.wm.save_as_mainfile(filepath=str(root/'assets/source/Frontier.blend'))
(models/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding='utf8')
