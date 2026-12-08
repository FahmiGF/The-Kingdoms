"""Build the Crown & Hearth PBR library. Invoke through generate_assets.py -- --crown."""
import bpy
import json
import math
import re
import sys
import subprocess
import tempfile
import unicodedata
from pathlib import Path
from mathutils import Vector
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
MODELS = ROOT / "public/assets/models"
ICONS = ROOT / "public/assets/icons"
OUT = MODELS / "crown"
OUT.mkdir(exist_ok=True)
if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version = 0
TAU = math.tau
palette = ["#887052","#375c4c","#668275","#c38738","#8e4339","#544154","#adbfc4","#352f32",
           "#dab18a","#d7c78c","#768d44","#afa08a","#73d3cd","#b4738b","#c8bfab","#996538"]
WOOD,CLOTH,TEAL,GOLD,RED,PURPLE,STEEL,DARK,SKIN,HAY,LEAF,STONE,GLOW,PINK,WHITE,BRONZE=range(16)
decos = ["Flower Bed & Hedge","Lantern Post / Brazier","Royal Faction Banner","Cherry Blossom / Sacred Tree",
         "Stone Courtyard Fountain","Bronze General Statue","Triumphal Arch / Pagoda Gate","Grand Festival Pavilion"]
farms = ["Hunting Camp","Sheep Farm","Pig Farm","Cow Farm","Orchard & Bakery"]
animals = ["Sheep","Cow","Pig","Deer","Boar"]
hounds = ["Frost Wolf","Tamed Wolf Scout","Ash Hound"]
troop_kits = {
    "Militia":"shield", "Rune-Shield Guard":"rune", "Ironclad Thane":"axe",
    "Black Army Arquebusier":"musket", "Rifle Squad":"rifle", "Naval Marine":"carbine",
    "Elven Mage":"staff", "Elven Druid":"crook", "Field Medic":"medic", "Sapper":"hammer",
    "Prospector":"pick", "Standard Bearer":"standard", "Drake-Scale Halberdier":"halberd",
    "Skeleton Spearman":"pike", "Bone Archer":"bow", "Axethrower":"hatchet",
}
gear = ["Equipment "+s for s in ["Bow","Arrows","Quiver","Armor","Weapon","Shield","Emblem"]]
badges = ["Yield "+s for s in ["Research","Culture","Gold","Food","Timber","Stone","Metals","Trade","Population","Happy","Neutral","Sad"]]
leaders = json.loads(subprocess.check_output(["node","--input-type=module","-e","import {leaders} from './src/data/heroes.ts';console.log(JSON.stringify(leaders.map(x=>x.name)))"],cwd=ROOT))
units = ["Basic Worker","Slinger","Archer","Crossbowman","Hunter"]
nature = animals+["Berry Bushes","Mushroom Patch"]
names = units + ["Spell Factory"] + farms + nature + decos + gear + badges + leaders
slug = lambda s:re.sub(r"[^a-z0-9]+","-",unicodedata.normalize("NFKD",s).encode("ascii","ignore").decode().lower()).strip("-")
manifest = json.loads((MODELS/"manifest.json").read_text(encoding="utf8"))
icon_manifest = json.loads((ICONS/"manifest.json").read_text(encoding="utf8"))

def atlas(size):
    """Per-family UV tiles contain woven cloth, carved wood or pitted polished metal."""
    x,y=np.meshgrid(np.arange(size),np.arange(size))
    cell=size//4
    index=(x//cell)+4*(y//cell)
    u,v=(x%cell)/cell,(y%cell)/cell
    grain=np.sin((u*6+.10*np.sin(v*10))*TAU)*.5 + np.sin(v*TAU*15)*.18
    weave=np.sin(TAU*u*32)*np.sin(TAU*v*32)*.6
    h=np.where(np.isin(index,[WOOD,BRONZE]),grain,np.where(np.isin(index,[CLOTH,TEAL,RED,PURPLE]),weave,np.cos((u+v)*TAU*8)*.16))
    edge=np.minimum(np.minimum(u,1-u),np.minimum(v,1-v))
    recess=np.maximum(0,1-edge*28)
    metallic=np.isin(index,[GOLD,STEEL,BRONZE])
    colors=np.array([[int(c[i:i+2],16)/255 for i in (1,3,5)] for c in palette])
    maps={"Color":colors[index]*(1+h[...,None]*.085-recess[...,None]*.13),
          "Normal":np.stack([.5+np.gradient(h,axis=1)*.19,.5+np.gradient(h,axis=0)*.19,np.ones_like(u)],axis=-1),
          "ORM":np.stack([.96-recess*.31,np.where(metallic,.30,.73)+h*.08,np.where(metallic,.83,.03)],axis=-1),
          "Emission":np.repeat(np.where((index==GLOW)&(np.cos(u*TAU*3+v*TAU*2)>.45),.8,0)[...,None],3,axis=-1)}
    mat=bpy.data.materials.new("Etched atlas "+str(size));mat.use_nodes=True
    tree=mat.node_tree;p=tree.nodes.get("Principled BSDF")
    for channel,arr in maps.items():
        im=bpy.data.images.new(f"{channel}-{size}",size,size,alpha=False)
        if channel!="Color":im.colorspace_settings.name="Non-Color"
        rgba=np.ones((size,size,4),dtype=np.float32);rgba[:,:,:3]=np.clip(arr,0,1)
        im.pixels.foreach_set(rgba.ravel());im.update()
        im.filepath_raw=str(Path(tempfile.gettempdir())/f"kingdoms-{channel}-{size}.png");im.file_format='PNG';im.save();im.pack()
        tex=tree.nodes.new("ShaderNodeTexImage");tex.image=im
        if channel=="Color":tree.links.new(tex.outputs["Color"],p.inputs["Base Color"])
        elif channel=="Normal":
            normal=tree.nodes.new("ShaderNodeNormalMap");tree.links.new(tex.outputs[0],normal.inputs[1]);tree.links.new(normal.outputs[0],p.inputs["Normal"])
        elif channel=="ORM":
            sep=tree.nodes.new("ShaderNodeSeparateColor");tree.links.new(tex.outputs[0],sep.inputs[0])
            tree.links.new(sep.outputs[1],p.inputs["Roughness"]);tree.links.new(sep.outputs[2],p.inputs["Metallic"])
            settings=bpy.data.node_groups.get("glTF Material Output")
            if not settings:
                settings=bpy.data.node_groups.new("glTF Material Output","ShaderNodeTree")
                settings.interface.new_socket(name="Occlusion",in_out="INPUT",socket_type="NodeSocketFloat")
            occ=tree.nodes.new("ShaderNodeGroup");occ.node_tree=settings;tree.links.new(sep.outputs[0],occ.inputs["Occlusion"])
        else:
            tree.links.new(tex.outputs[0],p.inputs["Emission Color"]);p.inputs["Emission Strength"].default_value=.55
    return mat
materials={}

class Shape:
    def __init__(self):
        self.v=[];self.f=[];self.uv=[];self.bones={};self.weights=[];self.part="root"
    def vertex(self,pt):
        self.v.append(tuple(pt));self.weights.append(self.part);return len(self.v)-1
    def face(self,indices,color,uv=None):
        self.f.append(indices);uv=uv or [(0,0),(1,0),(1,1),(0,1)][:len(indices)]
        self.uv.extend([((color%4+.03+.94*u)/4,(color//4+.03+.94*v)/4) for u,v in uv])
    def rings(self,rings,color):
        rows=[[self.vertex(p) for p in row] for row in rings];n=len(rows[0])
        for j,(a,b) in enumerate(zip(rows,rows[1:])):
            for i in range(n):
                k=(i+1)%n;self.face([a[i],a[k],b[k],b[i]],color,[(i/n,j/(len(rows)-1)),((i+1)/n,j/(len(rows)-1)),((i+1)/n,(j+1)/(len(rows)-1)),(i/n,(j+1)/(len(rows)-1))])
        for row,reverse in [(rows[0],True),(rows[-1],False)]:
            for i in range(1,n-1):self.face([row[0],row[i+1],row[i]] if reverse else [row[0],row[i],row[i+1]],color)
    def lathe(self,x,y,sections,color,n=16):
        self.rings([[(x+rx*math.cos(i*TAU/n),y+ry*math.sin(i*TAU/n),z) for i in range(n)] for z,rx,ry in sections],color)
    def oval(self,x,y,z,rx,ry,rz,color,n=16,m=8):
        self.lathe(x,y,[(z+rz*math.sin(t),rx*max(.015,math.cos(t)),ry*max(.015,math.cos(t))) for t in np.linspace(-math.pi/2,math.pi/2,m+1)],color,n)
    def beam(self,a,b,r,color,n=10,r2=None):
        a,b=Vector(a),Vector(b);axis=(b-a).normalized();e=axis.cross(Vector((0,0,1)) if abs(axis.z)<.8 else Vector((0,1,0))).normalized();f=axis.cross(e)
        self.rings([[p+rad*(e*math.cos(i*TAU/n)+f*math.sin(i*TAU/n)) for i in range(n)] for p,rad in [(a,r),(b,r if r2 is None else r2)]],color)
    def block(self,x,y,z,w,d,h,c):
        e=min(w,d,h)*.10
        def row(z,shrink):
            a,b=w/2-shrink,d/2-shrink
            return [(x+i,y+j,z) for i,j in [(-a+e,-b),(a-e,-b),(a,-b+e),(a,b-e),(a-e,b),(-a+e,b),(-a,b-e),(-a,-b+e)]]
        self.rings([row(z-h/2,e),row(z-h/2+e,0),row(z+h/2-e,0),row(z+h/2,e)],c)
    def joint(self,name,head,parent="root"):
        self.bones[name]=(head,parent);self.part=name
    def emit(self,name,mat):
        mesh=bpy.data.meshes.new(name);mesh.from_pydata(self.v,[],self.f);mesh.materials.append(mat);mesh.update()
        obj=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(obj)
        uv=mesh.uv_layers.new();uv.data.foreach_set('uv',np.array(self.uv,dtype=np.float32).ravel())
        for p in mesh.polygons:p.use_smooth=True
        if self.bones:
            groups={bone:obj.vertex_groups.new(name=bone) for bone in {"root",*self.bones}}
            ids={}
            for i,bone in enumerate(self.weights):ids.setdefault(bone,[]).append(i)
            for bone,indices in ids.items():groups[bone].add(indices,1,"REPLACE")
        return obj

def bow(m,x,y,z,scale=1):
    points=[(x,y+scale*.15*math.cos(a),z+scale*.34*math.sin(a)) for a in np.linspace(-math.pi/2,math.pi/2,11)]
    for a,b in zip(points,points[1:]):m.beam(a,b,.018*scale,WOOD)
    m.beam(points[0],points[-1],.004*scale,HAY,6)

def arrows(m,x,y,z,n=4):
    for i in range(n):
        dx=.027*(i%3);dy=.03*(i//3)
        m.beam((x+dx,y+dy,z),(x+dx,y+dy,z+.33+i*.008),.007,WOOD,8)
        m.beam((x+dx,y+dy,z+.25),(x+dx,y+dy,z+.31+i*.008),.019,WHITE,4,r2=.008)

def figure(m,name,hero=False,kit=None):
    seed=sum(map(ord,name));color=[CLOTH,TEAL,RED,PURPLE][seed%4] if hero else [HAY,TEAL,CLOTH,RED][["Basic Worker","Hunter","Slinger","Archer","Crossbowman"].index(name)%4]
    m.joint("pelvis",(0,0,.39));m.oval(0,0,.41,.14,.099,.09,color)
    m.joint("torso",(0,0,.42),"pelvis")
    m.lathe(0,0,[(.36,.15,.105),(.40,.143,.108),(.54,.117,.085),(.65,.178,.11),(.71,.125,.09),(.73,.065,.061)],color,24)
    for z in [.48,.51]:m.lathe(0,0,[(z,.138,.099),(z+.018,.138,.10)],BRONZE,24)
    m.block(0,-.104,.507,.059,.017,.043,GOLD)
    if hero:
        for row in range(4):
            for i in range(11):
                a=(i-5)*.265;m.oval(.158*math.sin(a),-.105*math.cos(a),.55+row*.034,.021,.012,.025,GOLD if row==3 else STEEL,8,4)
    m.joint("cape",(0,.095,.68),"torso")
    m.lathe(0,.102,[(.31,.14,.018),(.42,.14,.025),(.67,.137,.032),(.71,.08,.024)],color)
    m.joint("head",(0,0,.72),"torso")
    m.oval(0,0,.815,.105,.092,.126,SKIN,20,13)
    m.oval(0,-.088,.81,.025,.023,.028,SKIN,10,5)
    for x in [-.044,.044]:m.oval(x,-.081,.839,.012,.009,.01,DARK,8,4)
    m.lathe(0,0,[(.85,.112,.1),(.87,.124,.113),(.911,.115,.101),(.96,.047,.04),(.975,.025,.02)],HAY if name=="Basic Worker" else GOLD if hero else STEEL,20)
    if name in ["Admiral Yi Sun-sin","Oda Nobunaga","Takeda Shingen","Trần Hưng Đạo"]:
        m.lathe(0,0,[(.82,.134,.122),(.85,.135,.127),(.87,.11,.1)],RED)
        for sign in [-1,1]:m.beam((sign*.04,-.09,.91),(sign*.13,-.06,1.05),.018,GOLD,10,r2=.003)
    if name in ["Hermes","Thunderbird","Quetzalcoatl","Athena","Mars"]:
        for i in range(8):m.oval(0,.018*i-.06,.966+.034*math.sin(i/3),.018,.026,.053,TEAL if i%2 else RED,10,5)
    for side,sign in [("L",-1),("R",1)]:
        x=.087*sign
        m.joint("leg"+side,(x,0,.40),"pelvis")
        m.oval(x,0,.30,.077,.072,.131,color)
        m.lathe(x,0,[(.045,.052,.065),(.12,.061,.065),(.205,.064,.061),(.228,.067,.065)],WOOD)
        m.oval(x,-.026,.047,.066,.102,.044,WOOD,14,6)
        x=.17*sign
        m.joint("arm"+side,(x,0,.67),"torso")
        m.oval(x,0,.624,.09 if kit else .071,.078 if kit else .069,.082,GOLD if hero else color)
        m.beam((x,0,.61),(x+sign*.026,-.045,.449),.049,SKIN,14,r2=.037)
        m.oval(x+sign*.026,-.05,.447,.043,.043,.052,SKIN,12,6)
        m.beam((x+sign*.021,-.032,.52),(x+sign*.026,-.045,.47),.045,BRONZE,14,r2=.041)
    m.joint("weapon",(.196,-.05,.45),"armR")
    if kit=="worker":
        for tool in ["Hammer","Axe","Pick","Basket"]:
            m.joint("tool"+tool,(.196,-.05,.45),"weapon")
            if tool=="Basket":
                m.lathe(.21,-.06,[(.20,.09,.075),(.31,.13,.11),(.33,.135,.115)],HAY)
                for sign in [-1,1]:m.beam((.21+sign*.10,-.06,.31),(.21,-.06,.46),.014,WOOD)
            else:
                m.beam((.20,-.05,.34),(.20,-.08,.72),.022,WOOD)
                if tool=="Hammer":m.block(.20,-.08,.72,.22,.08,.08,STEEL)
                elif tool=="Axe":m.beam((.2,-.08,.7),(.33,-.08,.68),.03,STEEL,4,r2=.09)
                else:
                    for sign in [-1,1]:m.beam((.2,-.08,.72),(.2+sign*.16,-.08,.65),.04,STEEL,6,r2=.006)
        m.part="torso"
        m.block(0,-.11,.50,.23,.035,.31,WOOD)
        for x in [-.08,.08]:m.oval(x,-.132,.635,.012,.01,.012,BRONZE)
    elif kit:troop_equipment(m,kit)
    elif name in ["Archer","Hunter","Admiral Yi Sun-sin","Genghis Khan"]:bow(m,.20,-.06,.49)
    elif name=="Crossbowman":
        m.block(.20,-.10,.48,.046,.48,.048,WOOD)
        for sign in [-1,1]:
            m.beam((.2,-.25,.49),(.2+sign*.18,-.16,.50),.022,STEEL,r2=.011)
            m.beam((.2+sign*.18,-.16,.50),(.2,-.065,.49),.005,HAY)
    elif name=="Basic Worker":
        m.beam((.20,-.05,.36),(.20,-.08,.72),.022,WOOD)
        m.block(.20,-.09,.72,.22,.065,.065,STEEL)
    elif name=="Slinger":
        m.beam((.20,-.05,.45),(.24,-.07,.22),.01,WOOD);m.beam((.24,-.07,.22),(.27,-.09,.46),.01,WOOD)
        m.oval(.24,-.07,.22,.039,.025,.033,STONE)
    else:
        m.beam((.2,-.04,.33),(.2,-.04,.56),.024,WOOD);m.block(.2,-.04,.55,.15,.04,.025,GOLD)
        m.beam((.2,-.04,.55),(.2,-.04,.94),.038,STEEL,4,r2=.004)
        if name in ["Thor","Paul Bunyan"]:m.block(.2,-.04,.91,.23,.13,.13,STEEL)
    m.part="torso"
    if not kit and name in ["Archer","Hunter","Crossbowman","Admiral Yi Sun-sin","Genghis Khan"]:
        m.beam((-.073,.13,.44),(-.073,.14,.70),.058,WOOD)
        arrows(m,-.10,.12,.51,6)
    elif name=="Basic Worker":m.lathe(0,.14,[(.39,.085,.064),(.52,.116,.079),(.58,.117,.08)],HAY)

def troop_equipment(m,kit):
    m.part="weapon"
    hand=(.196,-.05,.45)
    if kit in ("shield","rune","axe","hatchet","hammer","pick"):
        m.beam((.196,-.05,.35),(.196,-.07,.72),.021,WOOD)
        if kit in ("shield","rune"):
            m.beam((.196,-.07,.60),(.196,-.08,.89),.04,STEEL,4,r2=.003)
            m.part="armL"
            m.oval(-.213,-.08,.57,.058,.122,.195,WOOD if kit=="shield" else STEEL)
            m.oval(-.255,-.08,.57,.029,.111,.171,CLOTH)
            m.oval(-.28,-.08,.57,.021,.044,.054,GOLD)
        elif kit=="pick":
            for side in (-1,1):m.beam((.196,-.07,.72),(.196+side*.14,-.07,.66),.032,STEEL,r2=.003)
        elif kit=="hammer":m.block(.196,-.07,.72,.21,.095,.085,STEEL)
        else:m.oval(.26,-.07,.72,.10,.034,.081,STEEL)
    elif kit in ("rifle","musket","carbine"):
        tip=-.43 if kit=="carbine" else -.60
        m.beam((.196,.09,.43),hand,.045,WOOD)
        m.beam(hand,(.196,tip,.52),.023,STEEL)
        m.beam((.196,-.09,.45),(.196,tip+.12,.49),.027,WOOD)
        if kit=="rifle":m.beam((.196,tip,.51),(.196,tip-.13,.51),.016,STEEL,4,r2=.001)
    elif kit=="bow":
        bow(m,.20,-.06,.49);m.part="torso";arrows(m,-.10,.12,.50,5)
    else:
        m.beam((.196,-.04,.055),(.196,-.07,1.03),.017,WOOD)
        if kit=="standard":
            m.block(.29,-.07,.865,.20,.028,.29,CLOTH)
            m.beam((.18,-.07,1.03),(.42,-.07,1.03),.015,GOLD)
        elif kit in ("staff","crook","medic"):
            m.oval(.196,-.07,1.06,.060,.060,.091,GLOW if kit=="staff" else LEAF if kit=="crook" else WHITE)
            m.part="torso";m.block(-.115,.12,.47,.14,.08,.16,WOOD if kit!="medic" else WHITE)
        else:
            m.beam((.196,-.07,1.03),(.196,-.07,1.24),.042,STEEL,4,r2=.002)
            if kit=="halberd":m.oval(.254,-.07,1.03,.08,.023,.085,STEEL)
    m.part="head"
    if kit in ("staff","crook"):m.lathe(0,.015,[(.84,.14,.12),(.92,.10,.09),(1.09,.026,.03)],TEAL)
    elif kit in ("rune","standard","halberd"):m.oval(0,.01,.99,.028,.117,.085,RED)


def animal(m,name,x=0,y=0,z=0,k=1,articulated=False):
    coat={"Sheep":WHITE,"Cow":WOOD,"Pig":PINK,"Deer":BRONZE,"Boar":DARK}[name]
    def o(a,b,c,rx,ry,rz,col,n=14,j=7):
        m.oval(x+k*a,y+k*b,z+k*c,k*rx,k*ry,k*rz,col,n,j)
    def beam(a,b,r,col,r2=None):
        p=lambda t:(x+k*t[0],y+k*t[1],z+k*t[2])
        m.beam(p(a),p(b),r*k,col,8,r2=(r2*k if r2 else None))
    o(0,0,.27,.17,.28,.15,coat,20,10)
    for a,side in [(-.10,'L'),(.10,'R')]:
        for b,end in [(-.15,'F'),(.16,'B')]:
            knee=b+(.024 if end=='B' else -.008)
            thigh='thigh'+end+side
            if articulated:m.joint(thigh,(a,b,.245),'root')
            beam((a,b,.245),(a,knee,.132),.042,coat,.029)
            if articulated:m.joint('shin'+end+side,(a,knee,.132),thigh)
            beam((a,knee,.132),(a,b,.035),.028,coat,.021)
            o(a,b-.01,.027,.030,.042,.024,DARK,8,4)
    if articulated:m.joint('grazingNeck',(0,-.16,.30),'root')
    o(0,-.235,.32,.105,.117,.12,coat);o(0,-.325,.29,.082,.084,.062,SKIN if name=="Pig" else coat)
    for sign in [-1,1]:
        o(sign*.10,-.225,.375,.075,.035,.041,coat,10,5)
        o(sign*.078,-.309,.35,.015,.014,.015,DARK,8,4)
        if name in ["Deer","Cow","Boar"]:
            a=(sign*.061,-.24,.37) if name!="Boar" else (sign*.057,-.35,.27)
            b=(sign*.145,-.22,.47) if name!="Boar" else (sign*.09,-.37,.32)
            beam(a,b,.022,WHITE,.007)
            if name=="Deer":beam(b,(sign*.18,-.18,.61),.015,BRONZE,.005);beam(b,(sign*.17,-.27,.55),.015,BRONZE,.003)
    if articulated:m.part="root"
    if name=="Sheep":
        for i in range(14):
            a=i*2.4;o(.14*math.cos(a),.20*math.sin(a),.30+(i%3)*.024,.062,.074,.071,WHITE,8,4)
    if name=="Cow":
        for i in range(7):
            a=i*2.39;o(.15*math.cos(a),.21*math.sin(a),.29+.03*(i%2),.035,.057,.063,WHITE,10,5)

def hound(m,name):
    coat={"Frost Wolf":WHITE,"Tamed Wolf Scout":WOOD,"Ash Hound":DARK}[name]
    trim={"Frost Wolf":STEEL,"Tamed Wolf Scout":TEAL,"Ash Hound":RED}[name]
    m.oval(0,.12,.39,.12,.22,.135,coat)
    m.oval(0,-.09,.43,.145,.24,.18,coat)
    m.joint("grazingNeck",(0,-.19,.45))
    m.beam((0,-.18,.46),(0,-.34,.59),.13,coat,r2=.095)
    m.oval(0,-.36,.59,.108,.13,.10,coat)
    m.oval(0,-.47,.554,.065,.097,.052,coat)
    m.oval(0,-.551,.56,.04,.031,.027,DARK)
    for side in (-1,1):
        m.beam((side*.067,-.32,.64),(side*.098,-.30,.77),.050,coat,r2=.006)
        m.oval(side*.086,-.43,.61,.017,.019,.015,GLOW if name=="Ash Hound" else DARK)
        m.beam((side*.09,-.27,.54),(side*.13,-.19,.44),.049,trim,r2=.003)
    for side,x in (("L",-.096),("R",.096)):
        for end,y in (("F",-.13),("B",.17)):
            thigh="thigh"+end+side
            knee=y+(.078 if end=="B" else .017)
            m.joint(thigh,(x,y,.41))
            m.beam((x,y,.41),(x,knee,.22),.061,coat,r2=.035)
            m.joint("shin"+end+side,(x,knee,.22),thigh)
            m.beam((x,knee,.22),(x,y+.017,.052),.036,coat,r2=.025)
            m.oval(x,y-.004,.035,.04,.056,.032,trim)
    m.joint("tail",(0,.26,.42))
    m.beam((0,.26,.42),(0,.46,.36),.076,coat,r2=.064)
    m.beam((0,.46,.36),(0,.61,.25),.064,trim,r2=.012)
    if name=="Tamed Wolf Scout":
        m.part="root"
        m.oval(0,-.02,.55,.13,.112,.045,TEAL)
        for x in (-.13,.13):m.block(x,-.01,.435,.068,.146,.092,WOOD)

def bush(m,x=0,y=0,z=0,k=1,flower=False):
    for i in range(13):
        a=2.4*i;r=.23*math.sqrt(i/13)
        px=x+k*r*math.cos(a);py=y+k*r*math.sin(a);pz=z+k*(.16+.15*(1-i/14))
        m.oval(px,py,pz,k*.115,k*.096,k*.087,LEAF if i%3 else CLOTH,11,5)
        for j in range(2):
            m.oval(px+k*.076*math.cos(a+j),py+k*.062*math.sin(a+j),pz+k*.052,k*.019,k*.019,k*.024,(PINK if flower else PURPLE) if i%3==0 else RED,8,4)

def roof(m,x,y,z,w,d,h,clr):
    # Individually lapped shingles run parallel to the front gable.
    for side in [-1,1]:
        for j in range(4):
            for i in range(7):
                px=x+(i-3)*w/7
                tile_y=y+side*(j+.55)*d/8
                m.block(px,tile_y,z+h*(1-(j+.5)/4),w/6.7,d/5.8,.045,clr if (i+j)%4 else BRONZE)
    m.beam((x-w*.54,y,z+h),(x+w*.54,y,z+h),.04,GOLD,10)

def house(m,x,y,z,w,d,h,clr=RED):
    m.block(x,y,z+h*.46,w,d,h*.92,STONE)
    for side in [-1,1]:
        for sign in [-1,1]:
            m.block(x+side*w*.48,y+sign*d*.48,z+h*.47,.055,.055,h,WOOD)
    m.block(x,y-d*.51,z+.17,.15,.034,.33,WOOD);m.block(x+w*.29,y-d*.515,z+h*.58,.102,.023,.102,GLOW)
    roof(m,x,y,z+h*.92,w*1.14,d*1.15,h*.34,clr)

def fence(m):
    for x in [-.62,-.31,0,.31,.62]:
        for y in [-.57,.57]:m.block(x,y,.155,.05,.05,.31,WOOD)
    for y in [-.29,0,.29]:
        for x in [-.62,.62]:m.block(x,y,.155,.05,.05,.31,WOOD)
    for z in [.115,.235]:
        for side in [-1,1]:
            m.block(0,side*.57,z,1.26,.032,.04,HAY);m.block(side*.62,0,z,.032,1.16,.04,HAY)

def farm(m,name):
    m.block(0,0,.02,1.28,1.18,.045,WOOD if name=="Pig Farm" else LEAF)
    if name in ["Sheep Farm","Cow Farm","Pig Farm"]:
        fence(m);house(m,-.26,.32,.025,.56,.36,.37,RED if name=="Cow Farm" else HAY)
        m.block(.43,.37,.084,.26,.14,.12,WOOD)
        for i,(x,y) in enumerate([(-.35,-.27),(.23,-.20),(-.09,.035),(.36,.075)]):
            m.joint("grazer"+str(i),(x,y,.028))
            animal(m,name.split()[0],x,y,.028,.39)
        m.part="root"
    elif name=="Hunting Camp":
        house(m,-.28,.22,.02,.62,.42,.4,HAY)
        for x in [.15,.53]:m.beam((x,-.13,.03),(x,-.13,.52),.023,WOOD)
        m.beam((.12,-.13,.51),(.55,-.13,.51),.03,WOOD)
        for i in range(4):m.oval(.21+i*.081,-.13,.38,.038,.018,.1,BRONZE,10,5)
        for i in range(7):m.oval(.17*math.cos(i),-.34+.12*math.sin(i),.065,.074,.055,.043,STONE)
        m.oval(0,-.34,.14,.07,.07,.13,GOLD)
    else:
        house(m,.20,.05,.01,.62,.78,.54)
        m.block(.37,.19,.77,.16,.16,.5,STONE);m.lathe(-.28,-.29,[(.02,.16,.14),(.13,.185,.14),(.25,.12,.1),(.33,.05,.04)],BRONZE)
        for y in [-.1,.37]:
            m.beam((-.38,y,.02),(-.38,y,.46),.04,WOOD);bush(m,-.38,y,.31,.72,True)

def factory(m):
    for i in range(3):m.lathe(0,0,[(i*.055,.52-i*.027,.52-i*.027),((i+1)*.055,.52-i*.025,.52-i*.025)],STONE,16)
    m.lathe(0,0,[(.14,.36,.36),(.45,.36,.36),(.62,.30,.30),(.65,.34,.34)],BRONZE,20)
    for j in range(3):
        for i in range(14):
            a=(i+j*.5)*TAU/14;m.oval(.345*math.cos(a),.345*math.sin(a),.23+j*.102,.066,.057,.047,STONE,8,4)
    m.lathe(0,.07,[(.64,.28,.28),(.86,.265,.265),(.91,.22,.22),(1.1,.044,.044)],TEAL,24)
    for i in range(6):
        a=i*TAU/6;m.beam((.27*math.cos(a),.07+.27*math.sin(a),.7),(.05*math.cos(a),.07+.05*math.sin(a),1.08),.018,GOLD)
    m.joint("crystal",(0,.07,1.15));m.lathe(0,.07,[(1.04,.015,.015),(1.16,.095,.095),(1.35,.008,.008)],GLOW,6)
    for i in range(14):
        a=i*TAU/14;b=(i+1)*TAU/14
        m.beam((.17*math.cos(a),.07+.17*math.sin(a),1.15+.04*math.cos(a)),(.17*math.cos(b),.07+.17*math.sin(b),1.15+.04*math.cos(b)),.009,GOLD,6)
    m.part="root";m.lathe(0,-.38,[(.13,.098,.098),(.19,.17,.17),(.31,.18,.18),(.33,.165,.165)],DARK)
    m.oval(0,-.38,.322,.15,.15,.016,GLOW)
    for i in range(5):m.oval(.1*math.sin(i),-.38+.09*math.cos(i),.37+.031*i,.033,.034,.039,GLOW,10,5)

def ornament(m,name):
    if name==decos[0]:
        m.block(0,0,.045,.90,.61,.09,STONE)
        for x,y in [(-.22,-.1),(.13,-.1),(0,.12)]:bush(m,x,y,.02,.67,True)
    elif name in [decos[1],decos[2]]:
        m.lathe(0,0,[(0,.14,.14),(.07,.14,.14),(.14,.07,.07),(.98,.037,.037)],WOOD,12)
        if name==decos[1]:
            m.lathe(0,0,[(.64,.07,.07),(.71,.16,.16),(.88,.13,.13),(.94,.06,.06)],GOLD,8)
            m.oval(0,0,.82,.133,.133,.14,GLOW)
            for i in range(6):m.beam((.13*math.cos(i),.13*math.sin(i),.70),(.13*math.cos(i),.13*math.sin(i),.91),.012,DARK)
        else:
            m.joint("banner",(0,0,.89));m.block(.16,0,.66,.33,.035,.48,RED);m.block(.16,-.02,.66,.12,.02,.13,GOLD)
    elif name==decos[3]:
        m.beam((0,0,.03),(.05,.03,.66),.09,WOOD,r2=.044)
        for i in range(12):
            a=i*2.4;x=.30*math.cos(a);y=.25*math.sin(a);z=.77+.12*math.sin(i*.8)
            m.beam((.04,0,.43),(x,y,z),.034,WOOD,r2=.01);m.oval(x,y,z,.16,.15,.12,PINK if i%3 else WHITE)
    elif name==decos[4]:
        m.lathe(0,0,[(0,.47,.47),(.09,.47,.47),(.15,.39,.39),(.17,.35,.35)],STONE,32)
        m.oval(0,0,.143,.37,.37,.012,TEAL)
        m.lathe(0,0,[(.12,.11,.11),(.43,.073,.073),(.50,.22,.22),(.53,.21,.21)],STONE,24)
        for i in range(6):
            a=i*TAU/6;points=[(.32*t*math.cos(a),.32*t*math.sin(a),.52+.35*t-.70*t*t) for t in np.linspace(0,1,10)]
            for p,q in zip(points,points[1:]):m.beam(p,q,.009,GLOW,6)
    elif name==decos[5]:
        m.block(0,0,.10,.54,.55,.20,STONE);m.block(0,0,.24,.42,.43,.13,STONE)
        fig=Shape();figure(fig,"Admiral Yi Sun-sin",True)
        offset=len(m.v);m.v.extend([(x*.76,y*.76,z*.76+.30) for x,y,z in fig.v]);m.weights.extend(["root"]*len(fig.v))
        for face in fig.f:m.face([a+offset for a in face],BRONZE)
    elif name in [decos[6],decos[7]]:
        for x in [-.46,.46]:
            for y in [-.26,.26]:
                m.block(x,y,.08,.19,.17,.16,STONE);m.beam((x,y,.14),(x,y,.88),.065,RED,12);m.block(x,y,.83,.18,.17,.09,GOLD)
        roof(m,0,0,.88,1.19,.82,.25,TEAL if name==decos[6] else RED)
        if name==decos[7]:
            for x in [-.32,0,.32]:m.oval(x,-.32,.78,.05,.052,.071,GOLD)
            m.block(0,0,.04,1.10,.73,.08,WOOD)


def equipment(m,n):
    if n=="Equipment Bow":bow(m,0,0,.52,1.48)
    elif n=="Equipment Arrows":arrows(m,-.05,-.04,.01,8)
    elif n=="Equipment Quiver":
        m.lathe(0,0,[(.015,.088,.074),(.08,.1,.086),(.44,.116,.095),(.48,.123,.103)],WOOD,24)
        for z in [.07,.39,.45]:m.lathe(0,0,[(z,.12,.098),(z+.018,.12,.098)],GOLD,24)
        arrows(m,-.06,-.04,.28,8)
    elif n=="Equipment Armor":
        m.lathe(0,0,[(.01,.26,.15),(.12,.24,.14),(.38,.21,.13),(.56,.32,.175),(.67,.18,.115)],RED,28)
        for j in range(6):
            for i in range(11):
                a=(i-5)*.25;m.oval(.24*math.sin(a),-.14*math.cos(a),.12+j*.075,.033,.019,.043,GOLD if j%3==0 else BRONZE,8,5)
    elif n=="Equipment Weapon":
        m.beam((0,0,.025),(0,0,.29),.036,WOOD,12);m.block(0,0,.28,.24,.05,.045,GOLD)
        m.beam((0,0,.29),(0,0,1.02),.063,STEEL,4,r2=.003);m.oval(0,0,.04,.05,.048,.047,GOLD)
    elif n=="Equipment Shield":
        m.oval(0,0,.39,.32,.10,.37,BRONZE,24,14);m.oval(0,-.058,.39,.28,.067,.33,TEAL);m.oval(0,-.12,.39,.087,.055,.09,GOLD)
    else:
        m.oval(0,0,.28,.26,.06,.26,GOLD,24,14);m.oval(0,-.055,.28,.16,.06,.16,TEAL)
        for i in range(8):m.oval(.185*math.sin(i*TAU/8),-.045,.28+.185*math.cos(i*TAU/8),.021,.02,.022,WHITE,8,4)

def badge(m,name):
    kind=name.split()[1];color={"Food":LEAF,"Gold":GOLD,"Culture":PURPLE,"Research":TEAL,"Timber":WOOD,"Stone":STONE,"Metals":STEEL,"Trade":BRONZE,"Population":HAY,"Happy":LEAF,"Neutral":GOLD,"Sad":RED}[kind]
    m.oval(0,0,.26,.32,.073,.285,color,24,12)
    if kind in ["Happy","Neutral","Sad"]:
        for s in [-1,1]:m.oval(s*.092,-.07,.32,.024,.013,.027,DARK)
        for i in range(-4,5):m.oval(i*.029,-.075,.195+(1 if kind=="Happy" else -1 if kind=="Sad" else 0)*i*i*.002,.022,.013,.013,DARK,8,4)
    elif kind=="Research":
        m.beam((0,-.08,.36),(0,-.08,.44),.037,WHITE);m.beam((0,-.08,.39),(0,-.08,.17),.035,WHITE,r2=.125)
    elif kind=="Culture":
        for x in [-.065,.065]:
            m.beam((x,-.075,.23),(x,-.075,.39),.014,WHITE);m.oval(x-.024,-.08,.218,.05,.013,.034,WHITE)
        m.block(0,-.075,.39,.16,.025,.025,WHITE)
    elif kind=="Gold":
        for z in [.18,.23,.28]:m.oval(0,-.087,z,.14,.041,.038,HAY)
    elif kind=="Population":house(m,0,-.086,.14,.20,.11,.20,RED)
    elif kind=="Trade":
        for s in [-1,1]:
            m.beam((-.11,-.085,.26+s*.051),(.11,-.085,.26+s*.051),.015,WHITE)
            m.beam((s*.11,-.085,.26+s*.051),(s*.065,-.085,.26+s*.09),.016,WHITE)
    elif kind=="Timber":
        for i in range(3):m.beam((-.11,-.084,.17+i*.055),(.12,-.08,.19+i*.055),.025,HAY)
    elif kind=="Food":
        for i in range(5):m.oval((i%2-.5)*.077,-.08,.19+i*.041,.047,.025,.051,HAY,10,5)
    else:
        for i in range(3):m.lathe((i-1)*.077,-.081,[(.16,.043,.034),(.28,.05,.039),(.35+.026*(i%2),.005,.004)],WHITE if kind=="Stone" else BRONZE,6)

def rig(shape,obj,prefix):
    data=bpy.data.armatures.new(prefix+" skeleton");arm=bpy.data.objects.new(prefix+" skeleton",data);bpy.context.collection.objects.link(arm)
    bpy.context.view_layer.objects.active=arm;arm.select_set(True);bpy.ops.object.mode_set(mode="EDIT")
    for name,(head,parent) in {"root":((0,0,0),None),**shape.bones}.items():
        b=data.edit_bones.new(name);b.head=head;b.tail=(head[0],head[1],head[2]+.08)
        if parent:b.parent=data.edit_bones[parent]
    bpy.ops.object.mode_set(mode="OBJECT")
    return arm

def triangles(obj):
    obj.data.calc_loop_triangles()
    return len(obj.data.loop_triangles)

def modify(obj,typ,**args):
    bpy.context.view_layer.objects.active=obj
    mod=obj.modifiers.new(typ,typ)
    for key,value in args.items():setattr(mod,key,value)
    bpy.ops.object.modifier_apply(modifier=mod.name)

def fit_triangles(obj,limits):
    n=triangles(obj)
    if n<limits[0]:
        levels=math.ceil(math.log(limits[0]/n,4))
        modify(obj,"SUBSURF",levels=levels,subdivision_type="SIMPLE")
        n=triangles(obj)
    if n>limits[1]:
        modify(obj,"DECIMATE",ratio=(limits[0]+limits[1])*.5/n,use_collapse_triangulate=True)

def split_textures(path):
    """Share atlas files across GLBs. Keep geometry and skins binary and independently loadable."""
    import hashlib,struct
    data=path.read_bytes()
    jsonlen,=struct.unpack_from("<I",data,12)
    desc=json.loads(data[20:20+jsonlen]);binary=data[28+jsonlen:]
    views=desc["bufferViews"]
    omit=set()
    for im in desc.get("images",[]):
        index=im.pop("bufferView",None)
        if index is None:continue
        v=views[index];start=v.get("byteOffset",0);payload=binary[start:start+v["byteLength"]]
        suffix=".jpg" if im.get("mimeType")=="image/jpeg" else ".png"
        rel="atlas-"+hashlib.sha1(payload).hexdigest()[:12]+suffix
        if not (path.parent/rel).exists():(path.parent/rel).write_bytes(payload)
        im["uri"]=rel;omit.add(index)
    packed=bytearray();remap={};keep=[]
    for i,v in enumerate(views):
        if i in omit:continue
        remap[i]=len(keep);keep.append(v);start=v.get("byteOffset",0);v["byteOffset"]=len(packed)
        packed.extend(binary[start:start+v["byteLength"]]);packed.extend(bytes((-len(packed))%4))
    for a in desc["accessors"]:
        if "bufferView" in a:a["bufferView"]=remap[a["bufferView"]]
    for mesh in desc.get("meshes",[]):
        for primitive in mesh["primitives"]:
            draco=primitive.get("extensions",{}).get("KHR_draco_mesh_compression")
            if draco:draco["bufferView"]=remap[draco["bufferView"]]
    desc["bufferViews"]=keep;desc["buffers"][0]["byteLength"]=len(packed)
    js=json.dumps(desc,separators=(",",":"),ensure_ascii=True).encode();js+=b" "*((-len(js))%4)
    path.write_bytes(struct.pack("<4sII",b"glTF",2,28+len(js)+len(packed))+struct.pack("<I4s",len(js),b"JSON")+js+struct.pack("<I4s",len(packed),b"BIN\0")+packed)

def build(name,idx):
    s=Shape();hero=name in leaders
    if name in ["Basic Worker","Gatherer","Prospector"]:figure(s,"Basic Worker",kit="worker")
    elif name in units or hero:figure(s,name,hero)
    elif name in animals:animal(s,name,articulated=True)
    elif name in hounds:hound(s,name)
    elif name in troop_kits:figure(s,"Hunter",kit=troop_kits[name])
    elif name in farms:farm(s,name)
    elif name=="Spell Factory":factory(s)
    elif name=="Berry Bushes":bush(s)
    elif name=="Mushroom Patch":
        for i in range(9):
            x=.22*math.sin(i*2.4);y=.20*math.cos(i*2.4);h=.10+.04*(i%3)
            s.beam((x,y,0),(x,y,h),.022,WHITE);s.oval(x,y,h,.06,.059,.038,RED if i%3 else HAY)
    elif name in decos:ornament(s,name)
    elif name in gear:equipment(s,name)
    else:badge(s,name)
    size=2048 if hero else 1024
    if size not in materials:materials[size]=atlas(size)
    key=slug(name);hi=s.emit(key+"__LOD0",materials[size])
    limits=(6500,10000) if hero else (3500,6500) if name in units else (4500,12000) if name in farms+decos+["Spell Factory"] else (1200,2800) if name in nature else (200,3500)
    fit_triangles(hi,limits)
    arm=rig(s,hi,key) if s.bones else None
    group=bpy.data.objects.new(key+"__display",None);bpy.context.collection.objects.link(group)
    levels=[hi]
    for i,ratio in enumerate([.50,.25],1):
        lo=hi.copy();lo.data=hi.data.copy();lo.name=key+"__LOD"+str(i);bpy.context.collection.objects.link(lo)
        modify(lo,"DECIMATE",ratio=ratio,use_collapse_triangulate=True);levels.append(lo)
    for level in levels:
        level.parent=arm or group
        if arm:
            mod=level.modifiers.new("Skeletal deformation","ARMATURE");mod.object=arm
    if arm:arm.parent=group
    bpy.ops.object.select_all(action="DESELECT")
    group.select_set(True)
    for o in group.children_recursive:o.select_set(True)
    file=OUT/(key+".glb")
    bpy.ops.export_scene.gltf(filepath=str(file),export_format="GLB",use_selection=True,export_animations=False,export_yup=True,export_skins=True)
    split_textures(file)
    manifest[name]="crown/"+file.name
    if name not in hounds and name not in troop_kits:icon_manifest[name]=key+".png"
    group.location=(idx%8*2,idx//8*2,0)
    for level in levels[1:]:level.hide_viewport=True;level.hide_render=True
    print(f"CROWN {name}: {[triangles(o) for o in levels]}",flush=True)

families=[("Hearth",units+["Spell Factory"]+farms+nature),("Court",decos+gear+badges),("Champions",leaders)]
if "--wildlife" in sys.argv:families=[("Wildlife",animals)]
if "--hounds" in sys.argv:families=[("Hounds",hounds)]
if "--troops" in sys.argv:families=[("Troops",list(troop_kits))]
if "--workers" in sys.argv:families=[("Workers",["Basic Worker","Gatherer","Prospector"])]
for label,members in (families if __name__ == "__main__" else []):
    if "--family" in sys.argv and label!=sys.argv[sys.argv.index("--family")+1]:continue
    for idx,name in enumerate(members):build(name,idx)
    bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/"assets/source"/(label+".blend")),compress=True)
    (MODELS/"manifest.json").write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding="utf8")
    (ICONS/"manifest.json").write_text(json.dumps(icon_manifest,ensure_ascii=False),encoding="utf8")
    bpy.ops.object.select_all(action='DESELECT')
    for o in list(bpy.context.scene.objects):bpy.data.objects.remove(o,do_unlink=True)
    bpy.ops.outliner.orphans_purge(do_recursive=True)
    materials.clear()
