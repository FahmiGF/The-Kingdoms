"""Build and export the articulated Air Update miniature library."""
import bpy
import json
import math
import re
import subprocess
from pathlib import Path

root=Path(__file__).resolve().parents[1]
out=root/'public/assets/models/air'
out.mkdir(parents=True,exist_ok=True)
load="import {airUnits,airFacilities} from './src/data/airUnits.ts'; import {minerals,mines} from './src/data/resources.ts';console.log(JSON.stringify([...Object.values(airUnits),...Object.values(airFacilities),...Object.values(mines),...Object.values(minerals).map(m=>({...m,name:m.name+' Vein',kind:'vein'}))]))"
items=json.loads(subprocess.check_output(['node','--input-type=module','-e',load],cwd=root))
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
def material(name,rgb,metal=0):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    m.diffuse_color=(*rgb,1)
    shader=m.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value=(*rgb,1)
    shader.inputs["Metallic"].default_value=metal
    shader.inputs["Roughness"].default_value=.36 if metal else .75
    return m
iron=material('Iron',(.21,.25,.29),.65)
bronze=material('Bronze',(.55,.30,.10),.62)
ivory=material('Canvas',(.84,.76,.54))
wood=material('Timber',(.29,.16,.085))
blue=material('Kingdom livery',(.08,.27,.36))
dark=material('Charcoal',(.075,.095,.12))
glass=material('Canopy',(.20,.53,.64),.42)
red=material('Ember',(.98,.26,.045))
manifest_path=out.parent/'manifest.json'
manifest=json.loads(manifest_path.read_text())
for index,d in enumerate(items):
    name=d['name']
    slug=re.sub('[^a-z0-9]+','-',name.lower()).strip('-')
    parts=[]
    def joint(label,parent=None,pos=(0,0,0)):
        obj=bpy.data.objects.new(slug+'__'+label,None)
        bpy.context.collection.objects.link(obj)
        obj.parent=parent
        obj.location=pos
        parts.append(obj)
        return obj
    group=joint('root')
    def piece(label,pos,scale,mat,shape='box',parent=None):
        if shape=='round': bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2)
        elif shape=='cone': bpy.ops.mesh.primitive_cone_add(vertices=6,radius1=1,radius2=0,depth=2)
        else: bpy.ops.mesh.primitive_cube_add(size=2)
        o=bpy.context.object
        o.name=slug+'__'+label
        o.parent=parent or group
        o.location=pos
        o.scale=scale
        o.data.materials.append(mat)
        parts.append(o)
        return o
    if d['kind']=='vein':
        c=d['color']
        ore=material(name,tuple(((c>>i)&255)/255 for i in [16,8,0]),.8)
        piece('bedrock',(0,0,.06),(.4,.32,.15),dark,'round')
        for i in range(5):
            a=i*2.4
            rock=piece('crystal'+str(i),(.22*math.sin(a),.16*math.cos(a),.17),(.12,.13,.2+i*.023),ore,'round')
            rock.rotation_euler.y=math.sin(a)*.6
    elif d['kind']!='air':
        piece('foundation',(0,0,.12),(.47,.43,.12),iron)
        if d['kind']=='mine':
            piece('shaft',(0,0,.26),(.3,.27,.19),dark)
            for x in [-.3,.3]: piece('timber',(x,-.24,.32),(.055,.06,.25),wood)
            piece('lintel',(0,-.24,.57),(.39,.07,.06),wood)
        elif name=='Anti-Air Flak Tower':
            piece('turret',(0,0,.46),(.25,.24,.29),iron,'round')
            for x in [-.13,.13]:
                gun=piece('barrel',(x,-.25,.69),(.045,.28,.045),dark)
                gun.rotation_euler.x=-.45
        elif d['era']<3:
            for x in [-.29,.29]:piece('post',(x,0,.45),(.05,.06,.38),wood)
            piece('perch',(0,0,.69),(.42,.07,.055),wood)
            piece('canopy',(0,0,.92),(.49,.33,.19),ivory,'cone')
        else:
            piece('hangar',(0,.13,.37),(.42,.23,.26),blue,'round')
            piece('door',(0,-.06,.29),(.23,.04,.15),dark)
            for j in range(3):piece('mark',(0,-.18-j*.1,.255),(.025,.035,.008),ivory)
            if d['era']==5:piece('radar',(.34,.2,.77),(.17,.065,.13),glass,'round')
    elif d['frame']=='bird':
        feather=ivory if name=='Pigeon' else dark if 'Owl' in name else wood
        piece('body',(0,0,0),(.17,.34,.16),feather,'round')
        piece('head',(0,-.27,.12),(.14,.14,.14),ivory if 'Eagle' in name else feather,'round')
        piece('bill',(0,-.41,.10),(.063,.095,.048),bronze,'round')
        for side in [-1,1]:
            piece('eye',(side*.096,-.36,.15),(.031,.031,.031),dark,'round')
            wing=joint('wingL' if side<0 else 'wingR',group,(side*.10,0,.06))
            piece('wing',(side*.21,0,0),(.30,.17,.054),feather,'round',wing)
            for j in range(4):
                tip=piece('feather',(side*(.4+j*.055),.015+j*.068,0),(.18,.051,.025),feather,'round',wing)
                tip.rotation_euler.z=side*j*.16
            piece('talon',(side*.09,-.1,-.15),(.035,.07,.045),bronze,'cone')
        piece('tail',(0,.32,0),(.15,.21,.045),feather,'round')
        if 'Plated' in name:piece('plate',(0,-.16,.04),(.18,.17,.16),bronze if 'Bronze' in name else iron,'round')
        if 'Fiery' in name:piece('pouch',(0,-.03,-.16),(.13,.14,.12),red,'round')
    else:
        rotor=d['frame']=='rotor'
        stealth=name=='Stealth Bomber'
        span=.9 if name in ['Heavy Plane','Stealth Bomber'] else .62
        piece('fuselage',(0,0,0),(.17,.57,.16),dark if stealth else blue,'round')
        piece('cockpit',(0,-.23,.12),(.12,.21,.10),glass,'round')
        if rotor:
            piece('boom',(0,.51,.04),(.065,.43,.067),iron)
            main=joint('mainRotor',group,(0,0,.26))
            for j in range(2):piece('blade',(0,0,0),(.72,.035,.014),dark,parent=main).rotation_euler.z=j*math.pi/2
            tail=joint('tailRotor',group,(.058,.83,.12))
            piece('tailBlade',(0,0,0),(.015,.16,.028),ivory,parent=tail)
            for x in [-.20,.20]:piece('skid',(x,0,-.19),(.025,.32,.025),iron)
            if name=='Apache':
                for x in [-.26,.26]:piece('pod',(x,0,-.04),(.12,.22,.08),dark,'round')
        else:
            swept=d['frame']=='jet'
            for side in [-1,1]:
                for level in range(2 if name.startswith('Wooden') else 1):
                    wing=piece('foil',(side*span*.46,.09,.02+level*.19),(span*.60,.17 if stealth else .105,.027),ivory if name.startswith('Wooden') else iron)
                    wing.rotation_euler.z=side*(.51 if swept else .08)
                    if name.startswith('Wooden'):piece('strut',(side*.45,0,.12),(.016,.016,.10),wood)
                if not stealth:piece('stabilizer',(side*.15,.44,.05),(.19,.075,.025),blue)
            if not stealth:piece('fin',(0,.43,.14),(.025,.14,.14),blue,'round')
            if swept:piece('exhaust',(0,.48,0),(.09,.18,.07),red,'round')
            else:
                for j,x in enumerate([-.28,.28] if name=='Heavy Plane' else [0]):
                    pivot=joint('prop'+str(j),group,(x,-.55,0))
                    piece('propblade',(0,0,0),(.26,.02,.033),wood,parent=pivot)
    bpy.ops.object.select_all(action='DESELECT')
    for o in parts:o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(out/(slug+'.glb')),use_selection=True,export_format='GLB')
    manifest[name]='air/'+slug+'.glb'
    group.location=((index%8)*2.5,(index//8)*2.5,0)
bpy.ops.wm.save_as_mainfile(filepath=str(root/'assets/source/Air.blend'),compress=True)
manifest_path.write_text(json.dumps(manifest,indent=2)+'\n')
