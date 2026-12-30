"""Generate original, perspective-projected 3D project artwork for the portfolio."""
import math
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT=Path(__file__).resolve().parents[1]
W,H=960,440
BLUE=(.18,.48,1.); CYAN=(.22,.90,1.); GREEN=(.22,1.,.65); AMBER=(1.,.72,.30)
def add(a,b):return tuple(a[i]+b[i] for i in range(3))
def mul(a,v):return tuple(i*v for i in a)
def rgba(c,a=1):return tuple(int(max(0,min(1,v))*255) for v in (*c,a))
def mix(a,b,t):return tuple(a[i]*(1-t)+b[i]*t for i in range(3))

class Scene:
    def __init__(self,tone,yaw=-.56,pitch=.29):
        self.tone=tone;self.yaw=yaw;self.pitch=pitch;self.items=[]
        gy,gx=np.mgrid[0:H,0:W]
        d=np.sqrt(((gx-W*.50)/(W*.62))**2+((gy-H*.43)/(H*.75))**2)
        light=np.maximum(0,1-d)**1.8
        bg=np.zeros((H,W,3),np.float32);bg[:]=[7,16,29]
        bg+=light[...,None]*np.array(tone)*42
        self.base=Image.fromarray(np.uint8(bg)).convert("RGBA")
    def project(self,p):
        x,y,z=p;c,s=math.cos(self.yaw),math.sin(self.yaw)
        x,z=c*x+s*z,-s*x+c*z
        c,s=math.cos(self.pitch),math.sin(self.pitch)
        y,z=c*y-s*z,s*y+c*z
        k=690/(5.7-z)
        return (W/2+x*k,H*.49-y*k,z)
    def line(self,a,b,c,opacity=.8,width=2):
        p,q=self.project(a),self.project(b)
        self.items.append(((p[2]+q[2])/2,"line",(p,q,c,opacity,width)))
    def path(self,points,c,opacity=.8,width=2):
        for a,b in zip(points,points[1:]):self.line(a,b,c,opacity,width)
    def face(self,p,c,opacity):
        q=[self.project(v) for v in p]
        self.items.append((sum(x[2] for x in q)/len(q),"face",(q,c,opacity)))
    def node(self,p,c,size=7):
        q=self.project(p)
        self.items.append((q[2],"node",(q,c,size)))
    def cube(self,p,size,c,opacity=1):
        # Real chamfered box geometry: 6 faces, 12 bevel edges, 8 corner faces.
        half=np.array(size,dtype=float)/2; center=np.array(p); b=min(half)*.26
        inside=half-b; light=np.array([-.50,1.,.75]);light/=np.linalg.norm(light)
        dark=(.018,.047,.085)
        def tint(n,bevel=False):
            n=np.array(n,dtype=float);n/=np.linalg.norm(n)
            d=max(0,float(n@light));k=(.23+.45*d) if not bevel else (.35+.5*d)
            return mix(dark,c,k)
        def world(v):return tuple(center+v)
        for axis in range(3):
            j,k=[i for i in range(3) if i!=axis]
            for sign in (-1,1):
                points=[];n=np.zeros(3);n[axis]=sign
                for sj,sk in [(-1,-1),(1,-1),(1,1),(-1,1)]:
                    v=np.zeros(3);v[axis]=sign*half[axis];v[j]=sj*inside[j];v[k]=sk*inside[k];points.append(world(v))
                self.face(points,tint(n),opacity)
                if sign>0 or axis==0:
                    for q,r in zip(points,points[1:]+points[:1]):self.line(q,r,c,.56,1.5)
        for axis in range(3):
            j,k=[i for i in range(3) if i!=axis]
            for sj in (-1,1):
                for sk in (-1,1):
                    n=np.zeros(3);n[j]=sj;n[k]=sk;pts=[]
                    for sa,high in [(-1,j),(1,j),(1,k),(-1,k)]:
                        v=np.zeros(3);v[axis]=sa*inside[axis]
                        v[j]=sj*(half[j] if high==j else inside[j]);v[k]=sk*(half[k] if high==k else inside[k]);pts.append(world(v))
                    self.face(pts,tint(n,True),opacity)
        for sx in (-1,1):
            for sy in (-1,1):
                for sz in (-1,1):
                    signs=np.array([sx,sy,sz]);pts=[]
                    for axis in range(3):
                        v=inside.copy();v[axis]=half[axis];pts.append(world(v*signs))
                    self.face(pts,tint(signs,True),opacity)
    def floor(self):
        y=-1.12
        for i in range(-7,8):
            x=i*.34
            self.line((x,y,-1.48),(x,y,1.48),self.tone,.11,1)
        for i in range(-5,6):
            z=i*.29
            self.line((-2.35,y,z),(2.35,y,z),self.tone,.11,1)
        self.path([(-2.35,y,-1.48),(2.35,y,-1.48),(2.35,y,1.48),(-2.35,y,1.48),(-2.35,y,-1.48)],self.tone,.39,1.5)
    def draw(self,name):
        im=self.base.convert("RGB");d=ImageDraw.Draw(im,"RGBA"); glow=Image.new("RGBA",(W,H)); gd=ImageDraw.Draw(glow)
        # Painter's ordering respects the scene's 3D camera and occludes back faces.
        for _,kind,args in sorted(self.items,key=lambda x:x[0]):
            if kind=="face":
                pts,c,a=args;d.polygon([p[:2] for p in pts],fill=rgba(c,a))
            elif kind=="line":
                p,q,c,a,w=args;d.line((p[:2],q[:2]),fill=rgba(c,a),width=max(1,int(w)))
                if a>.3:gd.line((p[:2],q[:2]),fill=rgba(c,a*.52),width=max(2,int(w*3)))
            else:
                p,c,size=args;x,y,z=p;r=size*5.7/(5.7-z)
                gd.ellipse((x-r*2,y-r*2,x+r*2,y+r*2),fill=rgba(c,.5))
                d.ellipse((x-r,y-r,x+r,y+r),fill=rgba(c,.96))
                d.ellipse((x-r*.4,y-r*.4,x+r*.4,y+r*.4),fill=rgba(mix(c,(1,1,1),.68)))
        im=im.convert("RGBA")
        im.alpha_composite(glow.filter(ImageFilter.GaussianBlur(9)))
        im.convert("RGB").save(ROOT/"public"/"art"/f"{name}-3d.webp",quality=89,method=6)
        print(name)

def retrieval():
    s=Scene(CYAN);s.floor()
    # Retrieved document blocks feed a central vector index.
    for i in range(3):
        p=(-1.55,-.5+i*.47,-.32+i*.08)
        s.cube(p,(.82,.26,.75),CYAN)
        for j in range(4):s.line((p[0]-.26,p[1]+.144,p[2]-.25+j*.15),(p[0]+.26,p[1]+.144,p[2]-.25+j*.15),CYAN,.65,2)
        s.path([(p[0]+.44,p[1],p[2]),(-.78,p[1],p[2]),(-.50,.01,p[2])],CYAN,.7,2);s.node((-.78,p[1],p[2]),CYAN,4)
    for i in range(4):
        s.cube((.02,-.64+i*.40,0),(.94,.25,.94),mix(BLUE,CYAN,i/4))
        s.node((.05,-.49+i*.40,.48),CYAN,4)
    s.path([(.51,.15,0),(.95,.15,0),(1.3,.15,.20)],GREEN,.85,3);s.node((.95,.15,0),GREEN,5)
    s.cube((1.62,.15,.20),(.64,.48,.64),GREEN)
    for k in range(3):s.line((1.41,.41,-.02+k*.18),(1.83,.41,-.02+k*.18),GREEN,.85,2)
    s.draw("retrieval")

def agents():
    s=Scene(BLUE,yaw=-.48,pitch=.41);s.floor()
    s.cube((0,.35,0),(.8,.8,.8),CYAN);s.node((0,.78,0),CYAN,9)
    for i,(x,z) in enumerate([(-1.45,-.93),(1.45,-.93),(-1.45,.93),(1.45,.93)]):
        c=GREEN if i in [1,2] else BLUE
        s.cube((x,-.50,z),(.62,.52,.62),c)
        s.node((x,-.20,z),c,6)
        s.path([(x,-.20,z),(x,.03,z),(x*.52,.32,z*.52),(0,.35,0)],c,.70,2)
        s.node((x*.52,.32,z*.52),c,5)
    # Agent collaboration traces across the base.
    s.path([(-1.45,-.72,-.93),(1.45,-.72,-.93),(1.45,-.72,.93),(-1.45,-.72,.93),(-1.45,-.72,-.93)],BLUE,.44,2)
    s.draw("agents")

def signal():
    s=Scene(CYAN,yaw=-.28,pitch=.08);s.floor()
    # 21-point, spatially articulated hand landmark skeleton.
    p=[(0,-.94,.08),(-.38,-.55,.12),(-.74,-.24,.21),(-1.04,.04,.24),(-1.28,.30,.20),
       (-.48,-.13,0),(-.63,.46,.04),(-.70,.88,.12),(-.71,1.18,.19),
       (-.10,-.02,-.03),(-.15,.61,-.01),(-.16,1.03,.07),(-.15,1.38,.16),
       (.27,-.09,-.04),(.37,.48,-.02),(.40,.86,.05),(.41,1.14,.12),
       (.56,-.25,.02),(.80,.18,.06),(.88,.51,.13),(.90,.77,.20)]
    p=[(x-.43,y,z) for x,y,z in p]
    for fingers in [(0,1,2,3,4),(0,5,6,7,8),(0,9,10,11,12),(0,13,14,15,16),(0,17,18,19,20),(5,9,13,17)]:
        s.path([p[i] for i in fingers],CYAN,.83,3)
    for i,pt in enumerate(p):s.node(pt,GREEN if i in (4,8,12,16,20) else CYAN,4.5 if i else 6.2)
    wave=[(.60+i*.046,.03+.45*math.sin(i*.58)*math.exp(-((i-12)/8)**2),.05) for i in range(29)]
    s.path(wave,GREEN,.95,3)
    for i in (2,12,22): s.node(wave[i],GREEN,4)
    s.draw("signal")

def evaluation():
    s=Scene(GREEN,yaw=-.47,pitch=.34);s.floor()
    for i,height in enumerate([.71,1.08,.88,1.55,1.82]):
        x=-1.60+i*.65;c=mix(BLUE,GREEN,i/4)
        s.cube((x,-1.09+height/2,0),(.39,height,.72),c)
        s.node((x,-1.07+height,.0),c,5)
    s.path([(1.18,.24,-.6),(1.43,.03,-.6),(1.9,.74,-.6)],GREEN,.92,4)
    s.node((1.9,.74,-.6),GREEN,5)
    s.draw("evaluation")

def transformer():
    s=Scene(BLUE,yaw=-.62,pitch=.38);s.floor()
    # Four stacked attention layers, each with a 3x3 tensor lattice.
    for k in range(4):
        y=-.88+k*.55
        s.cube((0,y,0),(1.86,.13,1.36),mix(BLUE,CYAN,k/5),.76)
        for i in range(3):
            for j in range(3):
                x=(i-1)*.57;z=(j-1)*.40
                s.cube((x,y+.14,z),(.31,.13,.23),CYAN if (i+j+k)%3 else GREEN,.95)
                if k<3 and (i+j)%2==0:s.line((x,y+.20,z),(x,y+.55,z),BLUE,.32,1)
    s.path([(-1.28,-.90,0),(-1.28,.80,0),(-.95,.80,0)],CYAN,.72,2)
    s.path([(1.28,-.90,0),(1.28,.76,0),(.95,.76,0)],GREEN,.65,2)
    s.node((-1.28,.80,0),CYAN,5);s.node((1.28,.76,0),GREEN,5)
    s.draw("transformer")

def intent():
    s=Scene(GREEN,yaw=-.42,pitch=.24);s.floor()
    # Confidence gate, with visually distinct accepted and low-confidence paths.
    for i in range(3):
        p=(-1.63,-.45+i*.43,-.18+i*.12)
        s.cube(p,(.50,.22,.38),BLUE);s.node((p[0]+.29,p[1],p[2]),BLUE,4)
        s.path([(p[0]+.3,p[1],p[2]),(-.93,p[1],p[2]),(-.61,.06,0)],BLUE,.65,2)
    s.cube((0,.06,0),(.90,.94,.90),CYAN);s.node((0,.57,0),CYAN,9)
    for idx,(y,c) in enumerate([(.48,GREEN),(-.54,AMBER)]):
        z=.18 if idx==0 else -.18
        s.path([(.47,.06,0),(.91,.06,0),(1.15,y,z),(1.57,y,z)],c,.9,3)
        s.node((1.15,y,z),c,5);s.cube((1.73,y,z),(.49,.37,.48),c)
        s.node((1.73,y+.2,z),c,4)
    s.draw("intent")

for render in (retrieval,agents,signal,evaluation,transformer,intent):render()
