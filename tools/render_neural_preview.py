"""Render the same authored 3D geometry as the browser, for devices without WebGL.
Run from the portfolio root with Python, numpy, Pillow and Node.js 22+.
No image source or web access is required.
"""
import json
import math
from pathlib import Path
import subprocess
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
js = """
import {makeNeuralGeometry} from './src/scripts/neural-geometry.ts';
const g=makeNeuralGeometry();
console.log(JSON.stringify({surface:Array.from(g.surface),indices:Array.from(g.indices),
 lines:Array.from(g.lines),nodes:Array.from(g.nodes),paths:g.paths}));
"""
data = json.loads(subprocess.check_output(["node","--experimental-strip-types",
    "--input-type=module","-e",js], cwd=ROOT, text=True))
W,H=1280,1120
ASPECT=W/H
SCALE=3.16
YAW,PITCH=-.53,.25

def rotate(p):
    p=np.asarray(p,dtype=float); x,y,z=p[...,0],p[...,1],p[...,2]
    c,s=math.cos(YAW),math.sin(YAW)
    x,z=c*x+s*z,-s*x+c*z
    c,s=math.cos(PITCH),math.sin(PITCH)
    return np.stack((x,c*y-s*z,s*y+c*z),axis=-1)

def project(p):
    p=rotate(p); d=6.6-p[...,2]
    return np.stack(((SCALE*p[...,0]/ASPECT/d+1)*W/2,
                     (1-SCALE*(p[...,1]+.10)/d)*H/2,p[...,2]),axis=-1)

def unit(p):
    return p/np.maximum(np.linalg.norm(p,axis=-1,keepdims=True),1e-8)

def shade(p,n,c):
    p=rotate(p); n=unit(rotate(n)); view=unit(np.array([0,0,6.6])-p)
    key=unit(np.array([-.7,1,1])); fill=unit(np.array([.9,.25,.2]))
    dp=lambda a,b:np.maximum(np.sum(a*b,axis=-1,keepdims=True),0)
    diffuse=dp(n,key); bounce=dp(n,fill)
    rim=(1-dp(n,view))**2.4
    gloss=dp(n,unit(key+view))**20
    glint=dp(n,unit(fill+view))**35
    return np.clip(np.array([.012,.027,.044])+c*(.045+.21*diffuse+.10*bounce)
        +c*rim*.48+np.array([.43,.73,.93])*gloss*.45
        +np.array([.38,1,.78])*glint*.4,0,1)*255

vertices=np.array(data["surface"]).reshape(-1,9)
tris=np.array(data["indices"]).reshape(-1,3)
coords=project(vertices[:,:3])
colors=shade(vertices[:,:3],vertices[:,3:6],vertices[:,6:9])
depth=np.full((H,W),-np.inf,dtype=np.float32)
rgb=np.zeros((H,W,3),dtype=np.float32)
alpha=np.zeros((H,W),dtype=np.float32)
for tri in tris:
    pts=coords[tri]
    x0=max(0,int(np.floor(pts[:,0].min()))); x1=min(W-1,int(np.ceil(pts[:,0].max())))
    y0=max(0,int(np.floor(pts[:,1].min()))); y1=min(H-1,int(np.ceil(pts[:,1].max())))
    if x0>x1 or y0>y1: continue
    a,b,c=pts
    den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
    if abs(den)<1e-8: continue
    yy,xx=np.mgrid[y0:y1+1,x0:x1+1]; xx=xx+.5; yy=yy+.5
    wa=((b[1]-c[1])*(xx-c[0])+(c[0]-b[0])*(yy-c[1]))/den
    wb=((c[1]-a[1])*(xx-c[0])+(a[0]-c[0])*(yy-c[1]))/den
    wc=1-wa-wb
    z=wa*a[2]+wb*b[2]+wc*c[2]
    old=depth[y0:y1+1,x0:x1+1]
    inside=(wa>=-.001)&(wb>=-.001)&(wc>=-.001)&(z>old)
    if not inside.any(): continue
    old[inside]=z[inside]
    tint=wa[...,None]*colors[tri[0]]+wb[...,None]*colors[tri[1]]+wc[...,None]*colors[tri[2]]
    rgb[y0:y1+1,x0:x1+1][inside]=tint[inside]
    alpha[y0:y1+1,x0:x1+1][inside]=255

# Depth-aware additive lines and glowing nodes, as in the live rendering.
layer=Image.new("RGBA",(W,H)); pens=ImageDraw.Draw(layer)
def visible(p,tolerance=.028):
    x,y,z=p; ix=int(round(x)); iy=int(round(y))
    return 0<=ix<W and 0<=iy<H and z>=depth[iy,ix]-tolerance
def color(c,a):
    return (*[int(min(255,max(0,v*255))) for v in c],int(min(255,max(0,a*255))))
lines=np.array(data["lines"]).reshape(-1,2,8)
for seg in lines:
    p,q=project(seg[:,:3])
    n=max(2,int(np.linalg.norm(p[:2]-q[:2])/2.3)+1)
    samples=np.linspace(p,q,n)
    rgba=color(seg[0,3:6],seg[0,6]*.9)
    for a,b in zip(samples[:-1],samples[1:]):
        if visible((a+b)/2.0):
            pens.line((tuple(a[:2]),tuple(b[:2])),fill=rgba,width=1)
pointlayer=Image.new("RGBA",(W,H)); pen=ImageDraw.Draw(pointlayer)
nodes=np.array(data["nodes"]).reshape(-1,8)
def node(p,c,a,size):
    if not visible(p,.038): return
    x,y,z=p
    r=max(1.3,size*W/640*6.6/(6.6-z)*.35)
    pen.ellipse((x-r,y-r,x+r,y+r),fill=color(c,a*.70))
    core=max(.6,r*.35)
    pen.ellipse((x-core,y-core,x+core,y+core),fill=color(np.array(c)*.38+.62,a))
for n in nodes: node(project(n[:3]),n[3:6],n[6],n[7])
for path in data["paths"]:
    points=np.array(path["points"])
    pos=path["offset"]*(len(points)-1)
    i=min(len(points)-2,int(pos))
    p=points[i]+(points[i+1]-points[i])*(pos-i)
    node(project(p),path["color"],1,8.2)
def add_layer(img,mult=1):
    data=np.asarray(img).astype(np.float32)
    a=data[...,3:4]/255
    global rgb,alpha
    rgb=np.clip(rgb+data[...,:3]*a*mult,0,255)
    alpha=np.clip(alpha+data[...,3]*mult,0,255)
add_layer(layer)
add_layer(pointlayer.filter(ImageFilter.GaussianBlur(5)),.65)
add_layer(pointlayer)
rgba=np.dstack((rgb,alpha)).astype(np.uint8)
# WebP keeps transparency and provides a fast first-paint fallback.
Image.fromarray(rgba).save(ROOT/"public"/"art"/"neural-cortex.webp",quality=91,method=6)
print(f"Rendered {len(tris):,} triangles, {len(lines):,} neural/circuit lines and {len(nodes):,} nodes.")
