"""Original procedural 3D neuron scene: render a still and seamless animated fallback.
Uses the exact world-space geometry authored for the live Canvas 2D renderer.
Requires Node.js 22+, Python, NumPy and Pillow. No internet or AI API is required.
"""
from pathlib import Path
import json, math, subprocess
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT=Path(__file__).resolve().parents[1]
W,H=900,770
N=48
TAU=math.pi*2
source="""
import {makeNeuralGeometry,project,BASE_CAMERA} from './src/scripts/neural-geometry.ts';
const g=makeNeuralGeometry();
const p=p=>project(p,900,770,BASE_CAMERA);
console.log(JSON.stringify({cells:g.cells.map(c=>({...c,point:p(c.p)})),
fibers:g.fibers.map(f=>({...f,points:f.points.map(p)})),dust:g.dust.map(d=>({...d,point:p(d.p)}))}));
"""
data=json.loads(subprocess.check_output(["node","--experimental-strip-types","--input-type=module","-e",source],cwd=ROOT,text=True))
cells=data["cells"];fibers=data["fibers"];dust=data["dust"]
ICE=np.array([172,242,255],float)
Y,X=np.mgrid[0:H,0:W]
def glow_array(x,y,r):
    if r<=0:return np.zeros((H,W))
    return np.maximum(0,1-((X-x)**2+(Y-y)**2)**.5/r)**2.75
bg=np.zeros((H,W,3),np.float32)
bg[:]=[5,15,27]
for x,y,r,color,opacity in [(W*.23,H*.26,W*.65,[35,83,220],.27),(W*.78,H*.62,W*.60,[10,121,105],.24),(W*.48,H*.44,W*.74,[32,48,111],.12)]:
    bg+=glow_array(x,y,r)[...,None]*np.array(color)*opacity
base=Image.fromarray(np.uint8(np.clip(bg,0,255))).convert("RGB"); d=ImageDraw.Draw(base,"RGBA")

def rgba(color,a=1):
    return (*[int(max(0,min(255,x))) for x in color],int(max(0,min(1,a))*255))
def mix(a,b,t):return np.array(a)*(1-t)+np.array(b)*t
def xy(point):return (point["x"],point["y"])
def draw_glow(im,x,y,r,c,alpha):
    if r<.5 or alpha<=0:return
    x0=max(0,math.floor(x-r));y0=max(0,math.floor(y-r));x1=min(W,math.ceil(x+r));y1=min(H,math.ceil(y+r))
    if x0>=x1 or y0>=y1:return
    yy,xx=np.mgrid[y0:y1,x0:x1]
    mask=np.maximum(0,1-((xx-x)**2+(yy-y)**2)**.5/r)**2.6*alpha
    old=np.asarray(im.crop((x0,y0,x1,y1)),dtype=float)
    pixels=np.clip(old+np.asarray(c)[None,None,:]*mask[...,None],0,255).astype(np.uint8)
    im.paste(Image.fromarray(pixels),(x0,y0))
def line(p,color,width,alpha,drawer):
    if len(p)<2 or alpha<=0:return
    drawer.line([xy(a) for a in p],fill=rgba(color,alpha),width=max(1,round(width)),joint="curve")
for item in dust:
    p=item["point"];r=item["radius"]*p["scale"]
    draw_glow(base,p["x"],p["y"],max(1.8,r*3.8),item["color"],.23)
    rr=max(.5,r*.50)
    d.ellipse((p["x"]-rr,p["y"]-rr,p["x"]+rr,p["y"]+rr),fill=rgba(item["color"],.45))

def draw_fiber(f):
    pts=f["points"];depth=sum(p["z"] for p in pts)/len(pts)
    a=f["alpha"]*max(.42,min(1.1,(depth+4.3)/5))
    w=max(.55,f["width"]*(pts[0]["scale"]+pts[-1]["scale"])/2)
    line(pts,f["color"],w*4.4,a*.09,d)
    line(pts,f["color"],w*1.75,a*.28,d)
    line(pts,mix(f["color"],ICE,.15),w*.69,a*.76,d)
def draw_cell(item):
    p=item["point"];x,y=p["x"],p["y"];r=item["radius"]*p["scale"];c=np.array(item["color"])
    a=max(.5,min(1,(p["z"]+4.5)/5))
    draw_glow(base,x,y,r*2.9,c,.34*a)
    poly=[]
    for i in range(56):
        t=i*TAU/56;edge=r*(1+.11*math.sin(t*3+item["phase"]*TAU)+.065*math.cos(t*6-item["phase"]*TAU)+.047*math.sin(t*9+item["phase"]*4))
        poly.append((x+math.cos(t)*edge*1.1,y+math.sin(t)*edge*.87))
    x0=max(0,int(x-r*1.4));x1=min(W,int(x+r*1.4+1));y0=max(0,int(y-r*1.4));y1=min(H,int(y+r*1.4+1))
    if x0>=x1 or y0>=y1:return
    mask=Image.new("L",(x1-x0,y1-y0));ImageDraw.Draw(mask).polygon([(u-x0,v-y0) for u,v in poly],fill=255)
    yy,xx=np.mgrid[y0:y1,x0:x1]
    radial=np.clip(np.sqrt(((xx-x+r*.16)/(r*1.18))**2+((yy-y+r*.12)/(r*.98))**2),0,1)
    colors=[mix(c,ICE,.66),c,mix(c,[13,31,60],.68),[8,22,42],mix(c,[8,22,42],.25)]
    stops=[0,.24,.55,.84,1]
    texture=.91+.09*np.sin(xx*.35+yy*.24+np.sin(xx*.09))*np.cos(yy*.29)
    pixels=np.stack([np.interp(radial,stops,[v[k] for v in colors]) for k in range(3)],-1)*texture[...,None]
    base.paste(Image.fromarray(np.uint8(np.clip(pixels,0,255))),(x0,y0),mask)
    dr=ImageDraw.Draw(base,"RGBA");dr.line(poly+[poly[0]],fill=rgba(c,.83*a),width=max(1,round(r*.036)),joint="curve")
    for i in range(9):
        theta=(i/9+item["phase"])*TAU
        points=[(x+math.cos(theta+t*.42)*r*(.23+t*.71),y+math.sin(theta+t*.42)*r*(.18+t*.60)) for t in np.linspace(0,1,12)]
        dr.line(points,fill=rgba(c,.28*a),width=1)
    draw_glow(base,x-r*.16,y-r*.12,r*.90,c,.5*a)
    draw_glow(base,x-r*.16,y-r*.12,r*.42,ICE,.77*a)
    cr=max(1,r*.105);dr.ellipse((x-r*.16-cr,y-r*.12-cr,x-r*.16+cr,y-r*.12+cr),fill=rgba([238,255,255],.85*a))
layers=[(sum(p["z"] for p in f["points"])/len(f["points"]),0,f) for f in fibers]+[(c["point"]["z"],1,c) for c in cells]
for _,kind,item in sorted(layers,key=lambda q:q[0]):
    if kind:draw_cell(item)
    else:draw_fiber(item)

def path_point(points,t):
    v=max(0,min(1,t))*(len(points)-1);i=min(len(points)-2,int(v));k=v-i
    return {key:points[i][key]+(points[i+1][key]-points[i][key])*k for key in ("x","y","z","scale")}
def frame(time):
    im=base.copy();dr=ImageDraw.Draw(im,"RGBA")
    light=Image.new("RGBA",(W,H));lightdraw=ImageDraw.Draw(light)
    energy=[0.0]*len(cells)
    for f in fibers:
        if not f["active"]:continue
        pts=f["points"];axon=f["type"]=="axon"
        speed=2 if axon and (f["source"]+f["target"])%3==0 else 1
        t=(time/4.8*speed+f["phase"])%1
        count=2 if axon and (f["source"]+f["target"])%2==0 else 1
        for n in range(count):
            progress=(t+n*.48)%1;p=path_point(pts,progress)
            r=max(2.7,min(7,p["scale"]*.039)) if axon else max(1.15,p["scale"]*.014)
            tint=mix(f["color"],ICE,.25) if axon else f["color"];tail=.19 if axon else .23
            for i in range(10-1,-1,-1):
                q0=max(0,progress-tail*(i+1)/10);q1=max(0,progress-tail*i/10)
                if q0==q1:continue
                s=(1-i/10)**1.7;a=path_point(pts,q0);b=path_point(pts,q1)
                line([a,b],tint,r*3.0*s,.42*s,lightdraw)
                line([a,b],mix(tint,ICE,.66),r*.95*s,.92*s,dr)
            x,y=p["x"],p["y"]
            rr=r*2.2;lightdraw.ellipse((x-rr,y-rr,x+rr,y+rr),fill=rgba(tint,.76))
            cr=max(.9,r*.47);dr.ellipse((x-cr,y-cr,x+cr,y+cr),fill=rgba([236,255,255],.99))
            if axon:
                arr=max(0,(progress-.83)/.17);dep=max(0,1-progress/.12)
                energy[f["target"]]=max(energy[f["target"]],arr*arr*(3-2*arr))
                energy[f["source"]]=max(energy[f["source"]],dep*dep*(3-2*dep)*.62)
    for c in cells:
        p=c["point"];r=c["radius"]*p["scale"];power=energy[c["id"]]*.65+.14*(.5+.5*math.sin(time*TAU/4.8+c["phase"]*TAU))
        if power>.08:
            draw_glow(im,p["x"],p["y"],r*(1.9+power*.7),c["color"],power*.57)
            draw_glow(im,p["x"]-r*.16,p["y"]-r*.12,r*.70,ICE,power*.74)
    # Add bloom without a full-screen flash.
    lb=np.asarray(light.filter(ImageFilter.GaussianBlur(4)),dtype=np.float32)
    rgb=np.asarray(im,dtype=np.float32)
    rgb=np.clip(rgb+lb[...,:3]*(lb[...,3:4]/255)*1.55,0,255)
    return Image.fromarray(rgb.astype(np.uint8))

images=[frame(i/N*4.8) for i in range(N)]
dest=ROOT/"public"/"art"
images[0].save(dest/"neuron-firing.webp",quality=91,method=6)
images[0].save(dest/"neuron-firing-animated.webp",save_all=True,append_images=images[1:],duration=100,loop=0,quality=83,method=4,minimize_size=True)
print(f"Rendered {len(cells)} spatial neurons, {len(fibers)} branching paths, {N} animation frames; {(dest/'neuron-firing-animated.webp').stat().st_size/1024:.0f} KiB.")
