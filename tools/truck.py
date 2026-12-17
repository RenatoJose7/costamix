"""Costa Mix. Modelo autoral em metros, frente em -X, altura em Z.
Executar com bpy 4.3.0. Não requer arquivo .blend ou assets de terceiros."""
import bpy, bmesh, os, sys
from math import cos,sin,pi,sqrt
from mathutils import Matrix,Vector
from mathutils.bvhtree import BVHTree
import numpy as np
os.chdir(os.path.dirname(os.path.realpath(__file__)))
bpy.ops.wm.read_factory_settings(use_empty=True)
V=Vector
X=(1,0,0); Y=(0,1,0); Z=(0,0,1)
tau=2*pi
def paint(name,c,metal=0,rough=.4,texture=False):
    m=bpy.data.materials.new(name);m.use_nodes=True
    bs=m.node_tree.nodes.get("Principled BSDF")
    rgb=[(int(c[i:i+2],16)/255)**2.2 for i in [0,2,4]]
    bs.inputs['Base Color'].default_value=(*rgb,1)
    bs.inputs['Metallic'].default_value=metal
    bs.inputs['Roughness'].default_value=rough
    if texture:
        t=m.node_tree.nodes.new('ShaderNodeTexImage')
        t.image=bpy.data.images.load(os.path.abspath(name+'.png'))
        m.node_tree.links.new(t.outputs[0],bs.inputs[0])
    return m
white=paint('Esmalte','f8f9f8',.14,.26)
lime=paint('Pintura','8bd123',.19,.26)
glass=paint('Vidro','152231',.48,.11)
black=paint('ABS','161a1e',.18,.37)
dark=paint('Grade','080a0d',.08,.74)
rubber=paint('Borracha','222428',.0,.69)
silver=paint('Aço','acb3bc',.72,.31)
steel=paint('Chassi','41454a',.64,.36)
chrome=paint('Cromo','ebedf1',.87,.16)
red=paint('Refletor','f33922',.3,.23)
amber=paint('Âmbar','ff9020',.27,.23)
lamp=paint('Farol','d7ebf5',.34,.14)
drum=paint('drum','ffffff',.1,.29,True)
door=paint('door','ffffff',.14,.26,True)
# O nível de movimento usa o mesmo gabarito e as mesmas cores.
motion='--motion' in sys.argv
parts={}
group='Chassis'
origins={group:V((0,0,0))}
def mesh(v,f,m,b=0,uv=None,smooth=False):
    if motion:
        if m in [door,drum] or (m==steel and b==.003):return
        if b<.037:b=0
    bm=bmesh.new()
    vs=[bm.verts.new(p) for p in v]
    for face in f:
        poly=bm.faces.new([vs[i] for i in face])
        poly.smooth=smooth
    if not uv:
        bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    if b:
        bmesh.ops.bevel(bm,geom=list(bm.edges),offset=b,segments=1 if motion else 4 if b>.065 else 2 if b>.016 else 1,affect='EDGES',clamp_overlap=True)
        for face in bm.faces:face.smooth=True
        for edge in bm.edges:edge.smooth=edge.calc_face_angle(0)<1.01
    bm.verts.index_update()
    key=(group,m)
    if key not in parts: parts[key]=([],[],[],[],[])
    a,fs,us,ss,es=parts[key];n=len(a)
    a.extend(pt.co.copy() for pt in bm.verts)
    for face in bm.faces:
        fs.append([pt.index+n for pt in face.verts]);ss.append(face.smooth)
    es.extend((e.verts[0].index+n,e.verts[1].index+n) for e in bm.edges if not e.smooth)
    if uv:us.extend(uv)
    bm.free()
def loft(rings,m,b=0,closed=True,smooth=False):
    n=len(rings[0]);k=len(rings);v=sum(rings,[])
    f=[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(k-1) for j in range(n)]
    if closed:f.extend([tuple(reversed(range(n))),tuple(range(n*(k-1),n*k))])
    mesh(v,f,m,b,smooth=smooth)
def panel(points,y,w,m,b=0):
    loft([[(x,yy,z) for x,z in points] for yy in (y-w/2,y+w/2)],m,b)
def box(x,y,z,l,w,h,m,b=0,ang=0):
    panel([(x+i*l*cos(ang)/2-j*h*sin(ang)/2,z+j*h*cos(ang)/2+i*l*sin(ang)/2) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]],y,w,m,b)
def lathe(o,d,profile,m,n=28,closed=False):
    if motion:n=min(n,28 if max(r for t,r in profile)>.295 else 12 if n>12 else 6)
    d=V(d).normalized();u=V(Z if abs(d.z)<.9 else X);v=d.cross(u).normalized();u=v.cross(d)
    rings=[[V(o)+d*t+r*(cos(tau*j/n)*u+sin(tau*j/n)*v) for j in range(n)] for t,r in profile]
    if closed:rings.append(rings[0])
    loft(rings,m,0,not closed,True)
def rod(a,b,r,m,n=12):
    h=(V(b)-V(a)).length;be=min(h*.18,r*.13)
    lathe(a,V(b)-V(a),([(0,r*.94),(be,r),(h-be,r),(h,r*.94)] if r>.045 and not motion else [(0,r),(h,r)]),m,n)
def path(points,r,m,n=10):
    for a,b in zip(points,points[1:]):rod(a,b,r,m,n)
def hoop(o,d,r,t,m,n=36):
    if motion and t<.03:return
    lathe(o,d,[(t*sin(tau*i/6),r+t*cos(tau*i/6)) for i in range(6)],m,n,True)

# Longarinas, cardã e eixos
for s in (-1,1):
    box(-.1,s*.49,.94,7.8,.18,.34,steel,.028)
    box(1.22,s*.58,1.19,5.09,.16,.15,black,.015)
rod((-3,0,.54),(2.75,0,.54),.087,steel)
for k,x in enumerate((-2.88,1.56,2.93)):
    rod((x,-1,.55),(x,1,.55),.136,steel)
    for s in (-1,1):
        box(x,s*.56,.71,1.46,.14,.14,black,.015)
        group='Roda%d%s'%(k,'E' if s<0 else 'D')
        origins[group]=V((x,1*s,.55))
        def wheel(profile,m,n=40,closed=False):
            if motion:
                if m in (dark,rubber) and len(profile)<=4:return
                if m==rubber:profile=[profile[i] for i in (0,3,5,6,9,11,12)]
                if len(profile)>9:profile=[profile[i] for i in (0,1,3,6,8,10)]
            lathe((x,0,.55),(0,s,0),profile,m,n,closed)
        for a in ([1.015,.675] if k and not motion else [1.015]):
            wheel([(a+t,r) for t,r in [(-.12,.297),(-.15,.32),(-.161,.418),(-.15,.485),(-.134,.532),(-.113,.55),(.113,.55),(.131,.542),(.144,.516),(.15,.485),(.161,.418),(.15,.32),(.12,.297)]],rubber,48,True)
            for t in (-.086,-.028,.028,.086):
                wheel([(a+t-.006,.551),(a+t+.006,.551)],dark,48,True)
        for r in (.341,.475):hoop((x,1.17*s,.55),Y,r,.0055,black,40)
        # Flanco do pneu, aro polido e ressalto do cubo.
        wheel([(1.169,.351),(1.18,.36),(1.183,.384),(1.174,.4)],rubber,48,True)
        wheel([(1.145,.452),(1.171,.443),(1.174,.419),(1.164,.408)],rubber,48,True)
        wheel([(.86,.29),(1.168,.31),(1.191,.313),(1.196,.299),(1.18,.289),(1.134,.267),(1.13,.258),(1.14,.21),(1.18,.19),(1.194,.155),(1.19,.08)],chrome if k==0 else silver)
        wheel([(1.17,.124),(1.224,.117),(1.24,.09)],steel if k else silver,28)
        for j in range(10):
            for r,wid,radius,mat in [(.239,1.147,.031,dark),(.156,1.225,.018,chrome)]:
                a=tau*j/10;xx=x+r*sin(a);z=.55+r*cos(a)
                if motion and r<.2:continue
                if r<.2:rod((xx,s*1.18,z),(xx,s*1.2,z),.025,black,8)
                rod((xx,s*(wid-.04),z),(xx,s*wid,z),radius,mat,10 if r>.2 else 6)
        group='Chassis'
# Cabine de frente curta, teto e quebra-sol.
box(-3.098,0,2.22,2.166,2.32,1.83,white,.123)
box(-3.116,0,3.122,2.125,2.27,.144,white,.067)
for y in (-.82,-.43,0,.43,.82):box(-3.111,y,3.193,1.605,.079,.028,white,.013)
box(-3.13,0,1.264,2.115,2.26,.175,black,.043)
box(-4.158,0,1.702,.195,2.26,.84,white,.077)
def fascia(x,z,w,h,depth,m,curve=.1,slope=0,b=.012):
    loft([[(x+curve*q*q+dz*slope+dx,y,z+dz) for dx,dz in [(0,-h/2),(depth,-h/2),(depth,h/2),(0,h/2)]] for q in [-1,-.94,-.8,-.5,0,.5,.8,.94,1] for y in [w/2*q]],m,b)
fascia(-4.292,2.523,2.286,.948,.19,black,.133,.133,.032)
fascia(-4.313,2.53,2.202,.85,.123,glass,.133,.133,.032)
fascia(-4.377,2.102,2.2,.05,.13,black,.133,.133,.012)
fascia(-4.412,3.011,2.405,.196,.44,lime,.145,.19,.048)
fascia(-4.408,2.912,2.36,.047,.25,black,.145,.12)
for y in (-.95,-.53,.53,.95):
    box(-4.418+.105*y*y,y,3.041,.045,.16,.052,black,.014)
    box(-4.44+.105*y*y,y,3.048,.02,.123,.026,lamp,.007)
for y in (-.75,-.045,.65):
    x=-4.392+.102*y*y
    path([(x,y+.19,2.04),(x-.016,y-.006,2.177),(x-.024,y-.24,2.16)],.016,black)
    rod((x-.032,y-.305,2.158),(x-.032,y+.308,2.201),.018,black)
# Grade frontal, frisos, para-choque.
fascia(-4.321,1.435,1.75,.944,.192,black,.071,.005,.046)
for j in range(4):
    z=1.117+j*.201
    fascia(-4.33,z,1.58+j*.012,.144,.061,dark,.067,0,.025)
    for i in [-1,0,1]:fascia(-4.338,z+.041*i,1.55,.009,.015,steel,.067,0,.003)
for j in range(4):fascia(-4.358,1.014+.201*j,1.642,.037,.066,silver if j==3 else steel,.067,0,.009)
box(-4.121,0,.691,.448,2.398,.602,lime,.11)
fascia(-4.415,.708,1.49,.498,.153,black,.052,0,.035)
for i in range(4):
    fascia(-4.432,.536+i*.112,1.39,.061,.079,dark,.064,0,.01)
    fascia(-4.44,.512+i*.112,1.377,.014,.035,steel,.064,0,.004)
box(-4.31,0,.391,.215,2.283,.084,black,.025)
box(-4.474,0,.665,.043,.547,.176,black,.013)
box(-4.5,0,.665,.014,.511,.144,white,.006)
box(-4.51,0,.728,.014,.505,.022,glass)
box(-4.512,0,.665,.01,.392,.094,black)
box(-4.123,0,1.113,.236,2.216,.39,white,.058)
box(-4.057,0,.989,.232,2.239,.133,black,.017)
for i in range(5):box(-4.283,-.18+i*.09,1.979,.057,.067,.038,steel,.005)
# Emblema circular com monograma da frente da frota
rod((-4.321,0,1.476),(-4.391,0,1.476),.24,black,40)
for r in [.205,.225]:hoop((-4.406,0,1.476),X,r,.012,chrome,48)
for pts in [[(-.091,.165),(0,.017),(.091,.165)],[(-.174,.09),(-.087,-.144),(0,-.013),(.087,-.144),(.174,.09)]]:
    path([(-4.415,y,1.476+z) for y,z in pts],.022,chrome)
for s in (-1,1):
    y=s*.956
    box(-4.338,y,.749,.228,.411,.568,lime,.068)
    box(-4.29,y,1.024,.171,.384,.074,lime,.026)
    box(-4.424,y,.765,.082,.313,.445,black,.041)
    box(-4.344,s*1.112,.733,.093,.075,.44,lime,.034)
    for z,r in [(.705,.117),(.951,.065)]:
        rod((-4.4,y,z),(-4.454,y,z),r,silver,24)
        hoop((-4.464,y,z),X,r,.009,chrome)
        rod((-4.45,y,z),(-4.47,y,z),r*.8,lamp,24)
        hoop((-4.483,y,z),X,r*.605,.007,silver,24)
        rod((-4.469,y,z),(-4.49,y,z),r*.38,glass,18)
        rod((-4.478,y,z+.012),(-4.493,y,z+.012),r*.205,lamp,14)
    box(-4.436,1.058*s,.932,.036,.051,.134,amber,.016)
    box(-4.198,s*1.049,1.331,.175,.16,.446,black,.057)
    box(-4.25,.932*s,1.84,.09,.16,.058,silver,.012)
    # Mangueiras, válvulas, linhas de arrefecimento.
    for i in range(3):
        path([(-1.6,s*(.555+i*.072),1.234),(-1.46,s*(.556+i*.072),1.78),(-1.242,s*(.556+i*.072),1.947),(-1.041,s*.677,1.818)],.026,black,8)
    box(-1.643,s*.916,1.344,.318,.316,.119,steel,.026)
    rod((-1.664,s*.928,1.398),(-1.664,s*.928,1.455),.093,silver,14)
    for x in (.79,3.708):
        rod((x,s*.796,1.056),(x,s*1.235,1.056),.059,steel)
    # Aro do para-lama, degraus, decalque da porta e janelas
    arc=lambda r:[(-2.88+r*cos(i*pi/24),.553+r*sin(i*pi/24)) for i in range(25)]
    panel(arc(.726)+arc(.6)[::-1],s*1.007,.428,lime,.019)
    panel(arc(.611)+arc(.588)[::-1],s*1.016,.416,black)
    box(-3.863,s*1.01,.811,.52,.326,.817,lime,.045)
    box(-3.864,s*1.184,.835,.471,.044,.687,black,.021)
    for z in (.491,.805,1.125):
        box(-3.869,s*1.192,z,.496,.149,.064,steel,.013)
        box(-3.869,s*1.268,z,.475,.014,.023,silver)
    panel([(-4.154,1.202),(-3.624,1.202),(-3.482,1.348),(-2.151,1.348),(-2.151,1.455),(-3.59,1.455),(-3.738,1.308),(-4.154,1.308)],s*1.161,.018,black)
    box(-3.227,s*1.178,1.42,1.238,.019,.022,lime)
    panel([(-3.77,1.284),(-3.56,1.483),(-3.22,1.486),(-3.45,1.397),(-3.576,1.28)],s*1.179,.019,black)
    box(-3.547,s*1.226,1.114,.111,.042,.061,amber,.016)
    box(-2.184,s*1.18,1.052,.197,.083,.087,black,.022)
    box(-2.18,s*1.22,1.055,.132,.018,.042,amber,.008)
    # Batente assimétrico e friso na linha da porta.
    panel([(-3.994,2.075),(-3.899,2.973),(-2.264,2.973),(-2.264,2.064)],s*1.169,.094,black,.045)
    box(-2.76,s*1.167,2.023,.956,.018,.022,silver)
    box(-2.319,s*1.212,2.54,.08,.022,.754,black,.009)
    box(-3.086,s*1.168,1.345,1.39,.036,.028,steel,.009)
    for z in (1.479,1.819):box(-3.977,s*1.167,z,.084,.04,.112,white,.018)
    panel([(-3.934,2.131),(-3.845,2.914),(-2.397,2.914),(-2.397,2.131)],s*1.21,.052,glass,.024)
    box(-3.741,s*1.24,2.54,.044,.022,.803,black,.008)
    box(-2.348,s*1.17,1.847,.083,.052,.281,black,.025)
    box(-2.201,s*1.16,2.129,.012,.012,1.403,steel)
    box(-3.964,s*1.154,1.786,.018,.026,.923,silver)
    box(-3.719,s*1.168,1.949,.249,.026,.059,steel,.009)
    box(-3.914,s*1.177,1.884,.06,.02,.05,amber,.007)
    mesh([(x,s*1.166,z) for x,z in [(-3.60,1.507),(-3.1,1.507),(-3.1,2.015),(-3.60,2.015)]],[(0,1,2,3) if s<0 else (1,0,3,2)],door,uv=[(0,0),(1,0),(1,1),(0,1)] if s<0 else [(1,0),(0,0),(0,1),(1,1)])
    path([(-3.923,s*1.16,2.981),(-3.963,s*1.452,2.977),(-3.998,s*1.452,2.015),(-3.967,s*1.168,1.981)],.032,black)
    for z,h in [(2.588,.572),(2.149,.245)]:
        box(-3.986,s*1.434,z,.22,.29,h,black,.087)
        box(-3.877,s*1.434,z,.033,.236,h-.052,glass,.015)
        box(-4.019,s*1.574,z,.094,.014,h*.72,steel,.006)
    box(-2.021,s*1.049,1.654,.089,.098,.57,black,.012)
# Hidráulica, caixa de ferramentas, reservatório, proteções laterais e escapamento.
for s in (-1,1):
    box(-1.277,s*.845,.769,.929,.597,.648,steel,.091)
    for x in (-1.555,-1.013):box(x,s*.846,.769,.069,.61,.663,silver,.018)
    box(-.148,s*.828,.803,1.098,.637,.63,black,.097)
    for x in (-.496,.2):box(x,s*.832,.803,.079,.66,.645,steel,.024)
    for z in (.48,.776):
        box(-.125,s*1.199,z,1.47,.067,.107,silver,.01)
        for i in (-.674,.445):box(i,s*1.234,z,.203,.013,.061,red)
    for x in (.84,2.23,3.631):
        box(x,s*.919,1.01,.067,.601,.488,black,.013)
    box(2.232,s*.936,1.195,2.839,.608,.084,black,.024)
    for i in range(7):
        box(.959+i*.425,s*1.246,1.183,.205,.021,.072,white if i%2 else red)
    box(3.607,s*.94,.533,.054,.593,.874,rubber)
    box(3.674,s*.962,.973,.138,.507,.188,black,.028)
    for i in range(3):box(3.747,s*(.806+i*.147),.974,.039,.122,.131,[red,lamp,amber][i],.014)
    box(2.608,s*.924,1.365,1.379,.213,.191,white,.075)
    for x in (2.151,3.065):box(x,s*.923,1.374,.05,.229,.21,steel,.024)
    box(-.962,s*.589,1.621,.186,.104,.914,white,.031,-.169)
    rod((-1.198,s*.598,1.218),(-.176,s*.598,1.537),.061,silver)
    path([(-.864,s*.688,1.377),(-.579,s*.752,1.62),(-.77,s*.824,1.869),(-.966,s*.853,1.939)],.028,black)
    panel([(2.244,1.231),(3.785,1.231),(3.576,2.557),(3.132,2.502)],s*.542,.134,white,.042)
    rod((2.548,s*.622,1.323),(3.418,s*.622,2.34),.066,steel)
box(-1.951,0,2.445,.119,1.726,1.066,black,.025)
for i in range(11):box(-1.876,0,2.016+i*.084,.054,1.7,.046,steel)
rod((-1.711,.948,1.188),(-1.711,.948,3.128),.111,silver,24)
path([(-1.711,.948,3.12),(-1.641,.948,3.282),(-1.506,.948,3.33)],.083,steel)
for i in range(14):hoop((-1.711,.948,2.12+i*.05),Z,.112,.008,steel,20)
rod((-1.271,-.998,2.353),(-1.271,.998,2.353),.336,white,40)
for y in (-.644,.644):hoop((-1.271,y,2.353),Y,.336,.026,silver)
rod((-1.271,-1.024,2.353),(-1.271,-.98,2.353),.249,white,28)
rod((-1.264,0,1.826),(-.431,0,1.997),.36,steel,24)
for x in (-.886,-.74,-.624):hoop((x,0,1.909),X,.357,.035,silver)
# Tambor inclinado. Duas ilhas contínuas para a marca em ambos os lados.
group='Tambor'
angle=.222
axis=V((cos(angle),0,sin(angle)))
O=origins[group]=V((-.74,0,1.97))
up=V((-sin(angle),0,cos(angle)))
profile=[(0,.325),(.081,.46),(.238,.632),(.523,.81),(.867,.982),(1.16,1.09),(1.25,1.111),(1.354,1.121),(1.443,1.125),(1.72,1.125),(2,1.125),(2.3,1.125),(2.6,1.125),(2.811,1.125),(2.906,1.113),(3.002,1.085),(3.263,1.002),(3.788,.838),(4.052,.759),(4.496,.608),(4.66,.551)]
verts=[];uv=[];faces=[]
for i,(x,r) in enumerate(profile):
    for j in range(97):
        a=j*tau/96-pi/2
        verts.append(O+axis*x+r*(up*sin(a)-V(Y)*cos(a)))
        uv.append((x/4.66,j/96))
        p=i*97+j
        if i*j:faces.append((p-98,p-1,p,p-97))
mesh(verts,faces,drum,uv=uv,smooth=True)
for x,r,m,t in [(1.359,1.122,white,.009),(2.829,1.126,white,.009),(3.786,.855,silver,.052),(3.844,.843,white,.038),(4.65,.552,white,.042)]:
    hoop(O+x*axis,axis,r,t,m,64)
rod(O+axis*4.61,O+axis*4.651,.538,black,48)
group='Chassis'
# Funil e calha, guarda-corpo e escada
lathe((4.064,0,3.116),Z,[(0,.188),(.492,.574),(.548,.577),(.548,.519),(.487,.515),(.023,.14)],white,8,True)
box(3.934,0,2.273,.58,1.004,.327,white,.069)
box(3.899,0,1.891,.212,.521,.729,silver,.028)
box(3.968,0,.477,.134,2.23,.162,black,.013)
for s in (-1,1):
    box(3.769,s*.447,.773,.139,.138,.733,steel,.013)
    rod((3.675,s*.485,2.172),(4.004,s*.468,3.469),.056,white)
    rod((3.781,s*.468,2.307),(4.18,s*.167,2.627),.067,silver)
    box(3.74,s*.838,2.345,.674,.651,.079,silver,.016)
    path([(3.419,s*1.147,2.343),(3.419,s*1.147,3.412),(3.489,s*1.147,3.516),(3.997,s*1.147,3.516),(4.068,s*1.147,3.412),(4.068,s*1.147,2.343)],.026,white)
    rod((3.425,s*1.147,2.968),(4.064,s*1.147,2.968),.021,white)
    for y in (.693,1.12):
        path([(4.216,s*y,.667),(4.068,s*y,2.356),(4.068,s*y,3.11)],.026,white)
    for j in range(7):box(4.206-.022*j,s*.902,.714+.249*j,.113,.478,.042,silver,.008)
box(4.072,0,1.912,1.21,.489,.223,white,.064,-.64)
# Agrupamento por material. Oclusão ambiente calculada no arquivo, sem passe extra na GPU.
objs=[];allv=[];allf=[];parents={}
for g,pos in origins.items():
    ob=bpy.data.objects.new(g,None);ob.location=pos;parents[g]=ob;bpy.context.collection.objects.link(ob)
for (g,m),(v,f,u,ss,es) in parts.items():
    n=len(allv);allv.extend(v);allf.extend([[i+n for i in face] for face in f])
    data=bpy.data.meshes.new(m.name)
    data.from_pydata([p-origins[g] for p in v],[],f);data.update()
    data.materials.append(m);data.polygons.foreach_set('use_smooth',ss)
    sharp=set(tuple(sorted(e)) for e in es)
    for e in data.edges:
        if e.key in sharp:e.use_edge_sharp=True
    if u:
        layer=data.uv_layers.new()
        for face in data.polygons:
            reverse=m==drum and min(u[v][1] for v in face.vertices)>=.5
            for i in face.loop_indices:
                x,t=u[data.loops[i].vertex_index]
                if m==drum:
                    x,t=(1-x,2-2*t) if reverse else (x,2*t)
                layer.data[i].uv=(x,t)
    obj=bpy.data.objects.new(g+'_'+m.name,data)
    obj.parent=parents[g];bpy.context.collection.objects.link(obj)
    objs.append((data,v))
print(len(allv),'vertices',flush=True)
tree=BVHTree.FromPolygons(allv,allf)
dirs=[V((sqrt(1-z*z)*cos(a),sqrt(1-z*z)*sin(a),z)) for i in range(40) for z,a in [(i/20-.975,i*2.39996)]]
for data,v in objs:
    layer=data.color_attributes.new(name='AO',type='BYTE_COLOR',domain='POINT')
    colors=[]
    for p,pt in zip(v,data.vertices):
        N=pt.normal;src=p+N*.009
        occlusion=0
        for d in dirs:
            dp=N.dot(d)
            if dp<=0:continue
            dist=tree.ray_cast(src,d,1.25)[3]
            if dist is not None:occlusion+=dp*(1-dist/1.25)
        lum=max(.062,1-occlusion*.113)*min(1,.55+p.z*.224)
        colors.extend([lum,lum,lum,1])
    layer.data.foreach_set('color',np.array(colors,dtype=np.float32))
bpy.ops.export_scene.gltf(filepath=os.path.abspath('motion.glb' if motion else 'raw.glb'),export_vertex_color='ACTIVE', export_yup=True,export_image_format='AUTO')
