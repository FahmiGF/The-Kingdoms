"""Build dedicated v1.5 HUD badges from the game's Blender renders and drawn command glyphs."""
from pathlib import Path
import json, math
from PIL import Image, ImageDraw, ImageFont
root=Path(__file__).resolve().parents[1]
icons=root/'public/assets/icons'
registry={}
def draw_emblem(key,d):
 gold,light,ink='#d8a446','#ffdea0','#30261b'
 steel,shine,wood='#8198aa','#d8eaf2','#925c32'
 def poly(points,fill,outline=ink):d.polygon(points,fill=fill,outline=outline,width=3)
 def bar(points,fill,width):d.line(points,fill=fill,width=width,joint='curve')
 def orb(x,y,r,fill):d.ellipse((x-r,y-r,x+r,y+r),fill=fill,outline=ink,width=3)
 def scroll():
  poly([(64,80),(188,62),(194,167),(71,187)],'#e2bd7e')
  for x,y in [(60,79),(67,180)]:bar([(x,y),(x+126,y-18)],light,9)
  for i in range(3):bar([(87,103+i*17),(155,93+i*17)],wood,4)
 def gear(x,y,r):
  poly([(x+math.cos(i*math.pi/20)*(r if i%5 in (1,2,3) else r*.82),y+math.sin(i*math.pi/20)*(r if i%5 in (1,2,3) else r*.82)) for i in range(40)],gold)
  orb(x,y,r*.45,'#202b38')
 def block(x,y,w,h,c):
  poly([(x,y),(x+w,y-12),(x+w+21,y+1),(x+21,y+15)],c[0])
  poly([(x,y),(x+21,y+15),(x+21,y+h+15),(x,y+h)],c[1])
  poly([(x+21,y+15),(x+w+21,y+1),(x+w+21,y+h+1),(x+21,y+h+15)],c[2])
 if key=='ICON_BTN_SKILL_TREE':
  nodes=[(128,188),(128,134),(73,97),(181,97),(128,59),(65,57),(193,57)]
  for i,j in [(0,1),(1,2),(1,3),(1,4),(2,5),(3,6)]:bar([nodes[i],nodes[j]],gold,6)
  for x,y in nodes:orb(x,y,9,light)
 elif key=='ICON_RES_AETHER':
  poly([(128,39),(168,117),(148,171),(128,202),(96,169),(85,118)],'#8565d7')
  poly([(128,39),(135,118),(128,202),(109,117)],'#dacaff')
  poly([(128,39),(168,117),(135,118)],'#a99dff')
  bar([(67,154),(76,166),(91,174)],'#90def2',5)
  orb(183,83,6,'#ecf5ff')
 elif key=='ICON_RES_FOOD':
  for x in [70,93,115]:
   bar([(x,185),(x+8,60)],gold,5)
   for i in range(4):
    y=83+i*17
    poly([(x+5,y+15),(x-11,y+1),(x-13,y-11),(x+3,y)],light)
    poly([(x+6,y+11),(x+22,y-2),(x+23,y-14),(x+7,y-4)],gold)
  bar([(139,175),(184,128)],'#efd9b2',13);orb(137,178,9,'#efd9b2')
  d.ellipse((141,84,203,149),fill='#ab512a',outline=ink,width=4)
  d.arc((147,91,193,138),175,285,fill='#f2aa60',width=7)
 elif key=='ICON_RES_WOOD':
  for x,y in [(57,146),(120,153),(90,108)]:
   poly([(x,y-18),(x+46,y-46),(x+71,y-20),(x+16,y+18)],wood)
   orb(x+10,y,21,'#d8a267');d.arc((x-4,y-14,x+23,y+14),10,345,fill='#8a582e',width=3)
  bar([(107,87),(143,110),(153,147)],'#d8c59d',7)
 elif key in ('ICON_RES_STONE','ICON_RES_IRON','ICON_RES_ALUMINIUM','ICON_RES_COAL'):
  colors={'ICON_RES_STONE':('#adada4','#747775','#898e89'),'ICON_RES_IRON':('#a6b6c1','#525d6c','#697a88'),'ICON_RES_ALUMINIUM':('#e2edf0','#8a9daa','#b5cbd4')}
  if key.endswith('COAL'):
   for x,y in [(78,145),(127,151),(155,103),(101,99)]:
    poly([(x-22,y-14),(x-1,y-32),(x+23,y-21),(x+30,y+9),(x+3,y+25),(x-27,y+15)],'#374454')
    poly([(x-22,y-14),(x-1,y-32),(x+9,y-9)],'#76818e')
  else:
   c=colors[key]
   for x,y in [(48,136),(108,144),(75,109)]:block(x,y,65,9 if key.endswith('ALUMINIUM') else 21,c)
 elif key=='ICON_RES_GOLD':
  for x,y,n in [(81,172,3),(137,171,5),(173,182,2)]:
   for i in range(n):
    h=y-i*9;d.ellipse((x-27,h-13,x+27,h+8),fill=gold,outline=ink,width=3)
    d.arc((x-16,h-9,x+16,h+1),0,340,fill=light,width=2)
 elif key=='ICON_RES_CULTURE':
  bar([(76,68),(81,134),(101,168),(128,181),(154,169),(176,134),(182,67)],'#e1acff',12)
  bar([(73,78),(184,78)],gold,10)
  for i in range(6):bar([(88+i*15,81),(101+i*10,155+int(12*math.sin(i*.6)))],light,3)
 elif key=='ICON_RES_RP':
  orb(128,120,58,'#19405a')
  for box in [(78,71,178,169),(105,69,151,171),(68,103,188,139)]:d.ellipse(box,outline='#8be9fa',width=5)
  bar([(86,169),(173,69)],gold,7);orb(128,118,9,light)
  poly([(122,170),(135,170),(145,185),(164,190),(91,190),(111,185)],gold)
 elif key in ('ICON_BTN_TECH','ICON_BTN_DIPLOMACY','ICON_BTN_EXPEDITION'):
  scroll()
  if key.endswith('TECH'):gear(92,143,41);poly([(139,96),(155,96),(155,120),(176,149),(120,159),(140,122)],'#62cce4')
  elif key.endswith('EXPEDITION'):
   orb(129,126,48,steel)
   for i in range(4):
    a=i*math.pi/2;poly([(129+math.cos(a)*45,126+math.sin(a)*45),(129-math.sin(a)*10,126+math.cos(a)*10),(129,126)],gold)
   orb(129,126,7,light)
  else:
   orb(169,154,19,'#b14d40')
   poly([(44,112),(70,87),(116,111),(129,107),(151,120),(126,147),(104,146)],steel)
   poly([(211,111),(188,87),(158,106),(136,102),(112,121),(123,130),(140,120),(161,142)],shine)
 elif key in ('ICON_BTN_TRADE','ICON_HUD_TRADE_CAP'):
  if key.endswith('CAP'):
   for k,c in [(0,gold),(180,light)]:
    d.arc((67,68,190,190),k+14,k+151,fill=c,width=13)
   poly([(66,142),(62,178),(91,159)],gold);poly([(189,113),(194,78),(163,99)],light)
  else:
   bar([(128,69),(128,181)],gold,9);bar([(64,100),(190,85)],light,8);orb(128,90,9,gold)
   for x,y in [(75,100),(179,88)]:
    bar([(x,y),(x-23,y+41),(x+23,y+41),(x,y)],gold,4);d.pieslice((x-24,y+22,x+24,y+61),0,180,fill=gold)
   bar([(91,184),(166,184)],gold,10)
 elif key=='ICON_BTN_FANDOM':
  poly([(48,63),(98,64),(128,78),(159,65),(207,62),(207,173),(158,177),(128,189),(99,177),(48,175)],gold)
  for x,y,k in [(55,73,1),(200,72,-1)]:
   poly([(x,y),(x+43*k,y+1),(x+69*k,y+17),(x+69*k,174),(x+43*k,165),(x,162)],'#ecd8ad')
   for i in range(4):bar([(x+7*k,95+i*14),(x+42*k,97+i*14),(x+59*k,104+i*14)],wood,3)
 elif key in ('ICON_BTN_BUILD','CMD_BUILD'):
  poly([(58,81),(164,57),(199,165),(89,191)],'#315978')
  bar([(80,151),(157,129),(161,99),(135,84),(102,106),(106,142)],'#94cfe7',4)
  bar([(85,177),(165,83)],wood,14)
  poly([(143,78),(155,64),(192,91),(175,111)],steel)
 elif key=='SPELL_WHIRLWIND':
  pts=[(128+math.cos(i*.13)*(68-i*.45),128+math.sin(i*.13)*(68-i*.45)*.7-i*.2) for i in range(130)]
  bar(pts,'#94f1e4',9)
 elif key=='SPELL_THUNDER':
  poly([(143,47),(84,139),(119,135),(99,208),(177,108),(137,116),(169,47)],'#a4eaff')
 else:return False
 return True
def badge(key,file,source=None,glyph=None,accent='#deb766',folder='hud'):
 size=256
 im=Image.new('RGBA',(size,size));d=ImageDraw.Draw(im)
 d.rounded_rectangle((8,8,248,248),41,fill='#1c2330',outline='#704e0e',width=8)
 d.rounded_rectangle((16,16,240,240),34,outline=accent,width=5)
 if draw_emblem(key,d):pass
 elif source:
  art=Image.open(icons/'source256'/(source+'.png')).convert('RGBA')
  art=art.crop(art.getbbox());art.thumbnail((186,186))
  im.alpha_composite(art,((256-art.width)//2,(256-art.height)//2))
 elif isinstance(glyph,list):
  for x,y in glyph:d.polygon([(x-11,y+12),(x,y-15),(x+11,y+12)],fill=accent)
 else:
  font=ImageFont.truetype('C:/Windows/Fonts/seguisym.ttf',145)
  d.text((128,118),glyph,font=font,fill=accent,anchor='mm',stroke_width=2)
 path=folder+'/'+file+'.png';(icons/folder).mkdir(exist_ok=True)
 im.resize((128,128),Image.Resampling.LANCZOS).save(icons/path)
 registry[key]=path
for key,file,src in [('FOOD','food','yield-food'),('WOOD','wood','yield-timber'),('STONE','stone','yield-stone'),('GOLD','gold','yield-gold'),('RP','rp','yield-research'),('CULTURE','culture','yield-culture')]+[(s.upper(),s,s+'-vein') for s in ['copper','bronze','iron','coal','magnetite','aluminium']]:
 badge('ICON_RES_'+key,'res_'+file,src,folder='resources')
badge('ICON_RES_AETHER','res_aether',accent='#baabff',folder='resources')
for k,f in [('happy','happy'),('neutral','normal'),('sad','sad')]:badge('ICON_MOOD_'+k.upper(),'mood_'+f,'yield-'+k,folder='resources')
for k,f,src in [('POP','pop','yield-population'),('TRADE_CAP','trade_cap','yield-trade')]:badge('ICON_HUD_'+k,'hud_'+f,src,folder='resources')
for key,file,src,glyph in [
 ('TECH','technologies','research-center',''),('SKILL_TREE','skill_tree',None,'♧'),('BUILD','build','munitions-oil-workshop',''),('ARMIES','armies',None,'⚔'),('HEROES','heroes','heavy-knight',''),('DIPLOMACY','diplomacy','diplomatic-embassy',''),('TRADE','trade','yield-trade',''),('EXPEDITION','expedition',None,'✥'),('SPELLS','spells','spell-factory',''),('MENU','menu',None,'♛'),('SETTINGS','settings',None,'⚙'),('FANDOM','fandom',None,'▤')]:
 badge('ICON_BTN_'+key,'btn_'+file,src,glyph)
badge('ICON_BADGE_SKILL_POINT','badge_skill_point',glyph='★')
for k,points in {'WEDGE':[(128,70),(96,110),(160,110),(64,150),(192,150)],'LOOSE':[(62,77),(169,63),(111,133),(65,188),(186,175)],'SHIELD':[(76,93),(110,84),(144,84),(178,93),(110,133),(144,133)],'PHALANX':[(x,y) for x in (78,110,142,174) for y in (91,128,165)],'COLUMN':[(128,y) for y in (61,104,147,190)]}.items():badge('FORM_'+k,'form_'+('shielded' if k=='SHIELD' else k.lower()),glyph=points)
for k,g,color in [('METEOR','☄','#ff9151'),('THUNDER','ϟ','#9adaff'),('WHIRLWIND','◉','#a7f6fb'),('RAGE','✷','#fc6651'),('ACID','♨','#9cf46e')]:badge('SPELL_'+k,'spell_'+k.lower(),glyph=g,accent=color)
for k,g in [('MOVE','➜'),('STOP','■'),('HOLD','⚓'),('ATTACK','⚔'),('PATROL','⟳'),('GATHER','⚒'),('BUILD','⚒'),('CANCEL','×')]:badge('CMD_'+k,'cmd_'+k.lower(),glyph=g,accent='#8ce2ce' if k in ('MOVE','GATHER') else '#ffe2a2')
(root/'src/data/ArtDef.json').write_text(json.dumps(registry,indent=2)+'\n')
