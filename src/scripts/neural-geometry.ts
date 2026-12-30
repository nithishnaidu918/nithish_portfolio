// Deterministic geometry for the neural cortex illustration.
// Stylized, not an anatomical or scientific simulation.
export type V3 = [number, number, number];
export type Color = [number, number, number];
export type NeuralPath = { points: V3[]; color: Color; offset: number; speed: number };
const TAU = Math.PI * 2;
const blue: Color = [.19,.58,1];
const aqua: Color = [.24,1,.86];
const mint: Color = [.12,1,.68];
const gold: Color = [1,.74,.33];

function add(a: V3,b: V3): V3 { return [a[0]+b[0],a[1]+b[1],a[2]+b[2]]; }
function sub(a: V3,b: V3): V3 { return [a[0]-b[0],a[1]-b[1],a[2]-b[2]]; }
function mul(a: V3,k: number): V3 { return [a[0]*k,a[1]*k,a[2]*k]; }
function dot(a: V3,b: V3) { return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]; }
function cross(a: V3,b: V3): V3 { return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]; }
function unit(a: V3): V3 { return mul(a,1/(Math.hypot(...a)||1)); }
function mix(a: V3,b: V3,k: number): V3 { return add(mul(a,1-k),mul(b,k)); }
function seed(value=308451) {
  return () => { value = (Math.imul(value,1664525)+1013904223)>>>0; return value/4294967296; };
}

type Point = (p: number,t: number) => V3;
function hemisphere(side: number, scale=1): Point {
  return (p,t) => {
    const s = Math.sin(p), u=s*Math.cos(t), v=Math.cos(p), w=s*Math.sin(t);
    // Meandering cortical folds, with a separation between hemispheres.
    const f = .047*Math.sin(19*p + 3.3*Math.sin(3*t) + 1.8*Math.sin(5*p-2*t))
      + .038*Math.sin(13*t + 3.4*Math.sin(4*p)) * s
      + .018*Math.cos(34*p-8*t)*s;
    const bulge = 1+f;
    const x = Math.max(.045,.60+.77*u*bulge);
    const y = .50 + (v >= 0 ? .91 : .74)*v*bulge - .08*w*w;
    const z = .02 + 1.33*w*bulge*(.91+.10*v);
    return [side*x*scale,y*scale,z*scale];
  };
}
function cerebellum(side:number): Point {
  return (p,t) => {
    const s=Math.sin(p), u=s*Math.cos(t), v=Math.cos(p), w=s*Math.sin(t);
    const f=1+.045*Math.sin(22*p+1.7*Math.sin(t*3));
    return [side*(.36+.43*u*f),-.23+.35*v*f,-.79+.48*w*f];
  };
}
function stem(p:number,t:number): V3 {
  const s=Math.sin(p), v=Math.cos(p), r=.25*(.72+.28*(v+1)/2);
  return [r*s*Math.cos(t),-.77+.49*v,-.48+.15*v+r*s*Math.sin(t)];
}
function normalAt(point: Point,p:number,t:number,center:V3): V3 {
  const delta=.003;
  const a=sub(point(Math.min(Math.PI,p+delta),t),point(Math.max(0,p-delta),t));
  const b=sub(point(p,t+delta),point(p,t-delta));
  const out=sub(point(p,t),center);
  let n=unit(cross(a,b));
  if (Math.hypot(...n)<.1) n=unit(out);
  if (dot(n,out)<0) n=mul(n,-1);
  return n;
}
function raised(point: Point,p:number,t:number,center:V3,offset=.015): V3 {
  return add(point(p,t),mul(normalAt(point,p,t,center),offset));
}
function curve(a:V3,b:V3,c:V3,steps=24): V3[] {
  return Array.from({length:steps+1},(_,i)=>{
    const t=i/steps; return mix(mix(a,b,t),mix(b,c,t),t);
  });
}

export function makeNeuralGeometry() {
  const random=seed();
  const surface:number[]=[];
  const triangles:number[]=[];
  const lines:number[]=[];
  const nodes:number[]=[];
  const paths:NeuralPath[]=[];
  function vertex(p:V3,n:V3,c:Color) { surface.push(...p,...n,...c); }
  function particle(p:V3,c:Color,a:number,size:number) { nodes.push(...p,...c,a,size); }
  function line(a:V3,b:V3,c:Color,alpha:number) {
    lines.push(...a,...c,alpha,1,...b,...c,alpha,1);
  }
  function polyline(points:V3[],color:Color,alpha:number,signal=false) {
    for(let i=1;i<points.length;i++) line(points[i-1],points[i],color,alpha);
    if(signal) paths.push({points,color,offset:random(),speed:.12+random()*.16});
  }
  function mesh(point:Point,center:V3,c:Color,rows:number,cols:number,wire:boolean) {
    const start=surface.length/9;
    for(let i=0;i<=rows;i++) {
      const p=Math.PI*i/rows;
      for(let j=0;j<=cols;j++) {
        const t=TAU*j/cols;
        const x=point(p,t);
        vertex(x,normalAt(point,p,t,center),c);
        if(i<rows&&j<cols) {
          const k=start+i*(cols+1)+j;
          triangles.push(k,k+1,k+cols+1,k+1,k+cols+2,k+cols+1);
        }
      }
    }
    if(!wire) return;
    // Selective, softly lit cortical traces rather than a uniform wire cage.
    for(let i=4;i<rows;i+=5) {
      const p=Math.PI*i/rows;
      const pts=Array.from({length:cols+1},(_,j)=>raised(point,p,TAU*j/cols,center,.016));
      polyline(pts,c,.26);
    }
    for(let j=0;j<cols;j+=10) {
      const t=TAU*j/cols;
      const pts=Array.from({length:rows-2},(_,k)=>raised(point,Math.PI*(k+1)/rows,t,center,.016));
      polyline(pts,c,.15);
    }
    // Bright neuron clusters embedded on the folds. Small connections follow
    // the surface instead of passing straight through the opaque cortex.
    for(let i=5;i<rows-4;i+=4) {
      for(let j=0;j<cols;j+=7) {
        const p=Math.PI*(i+(random()-.5)*2.0)/rows;
        const t=TAU*(j+(random()-.5)*3)/cols;
        if(random()<.12) continue;
        const x=raised(point,p,t,center,.032);
        const special=random()>.965;
        const color=special?gold:mix(c,aqua,.23+random()*.55);
        particle(x,color,.78+random()*.22,special?9.4:3+random()*4.1);
        if(random()>.34) {
          const dp=(random()-.5)*.42, dt=(random()-.5)*.55;
          const pts=Array.from({length:14},(_,k)=>raised(point,Math.max(.02,Math.min(Math.PI-.02,p+dp*k/13)),t+dt*k/13,center,.033));
          polyline(pts,color,.36,random()>.74);
        }
      }
    }
  }
  mesh(hemisphere(-1),[-.60,.50,.02],blue,72,112,true);
  mesh(hemisphere(1),[.60,.50,.02],mint,72,112,true);
  mesh(cerebellum(-1),[-.36,-.23,-.79],blue,32,54,true);
  mesh(cerebellum(1),[.36,-.23,-.79],aqua,32,54,true);
  mesh(stem,[0,-.77,-.48],aqua,30,46,false);

  // Axon-like connections in space linking the two hemispheres.
  const left=hemisphere(-1),right=hemisphere(1);
  for(let i=0;i<9;i++) {
    const p=.75+i*.14;
    const t=-.43+Math.sin(i*1.9)*.23;
    const a=raised(left,p,t,[-.6,.5,.02],.044);
    const b=raised(right,p,Math.PI-t,[.6,.5,.02],.044);
    const peak:V3=[0,Math.max(a[1],b[1])+.42+random()*.15,(a[2]+b[2])/2+.16];
    const c=i===3?gold:mix(blue,aqua,i/8);
    polyline(curve(a,peak,b,25),c,.40,true);
  }

  // Underneath: a floating, perspective-projected circuit platform and
  // signal paths. All of these are genuine world-space coordinates.
  const floor=-1.39;
  const width=1.60, depth=1.17;
  const corners:V3[]=[[-width,floor,-depth],[width,floor,-depth],[width,floor,depth],[-width,floor,depth],[-width,floor,-depth]];
  polyline(corners,blue,.53);
  polyline(corners.map(p=>[p[0],p[1]-.07,p[2]] as V3),aqua,.39);
  for(let i=0;i<4;i++) line(corners[i],[corners[i][0],floor-.07,corners[i][2]],aqua,.28);
  for(let i=-6;i<=6;i++) {
    const x=i*width/6,z=i*depth/6;
    line([x,floor,-depth],[x,floor,depth],blue,.14);
    line([-width,floor,z],[width,floor,z],aqua,.13);
  }
  for(let i=0;i<12;i++) {
    const side=i%2?1:-1;
    const z=-.98+Math.floor(i/2)*.39;
    const a:V3=[side*1.59,floor,z];
    const b:V3=[side*(1.15-random()*.18),floor,z];
    const c:V3=[side*(.70+random()*.25),floor,z*.55];
    const end:V3=[side*.43,floor, z*.4];
    const color=i%3===0?mint:blue;
    polyline([a,b,c,end],color,.25,true);
    particle(a,color,.86,6.7);
    particle(end,color,.9,3.6);
  }
  // Signal pillars link the processor plane to the base of the cortex.
  for(let i=0;i<7;i++) {
    const angle=i*TAU/7;
    const a:V3=[.5*Math.cos(angle),floor,.5*Math.sin(angle)];
    const b:V3=[.34*Math.cos(angle),-.57,.34*Math.sin(angle)];
    polyline(curve(a,[a[0],-.9,a[2]],b,16),i%2?aqua:blue,.25,true);
  }
  // A handful of floating data points give atmospheric depth around the mesh.
  for(let i=0;i<88;i++) {
    const a=random()*TAU,r=1.63+random()*.43;
    const pos:V3=[Math.cos(a)*r,-.75+random()*2.10,Math.sin(a)*r];
    if(Math.abs(pos[0])<1.15&&Math.abs(pos[2])<1.34) continue;
    particle(pos,i%9===0?mint:blue,.14+random()*.21,1.2+random()*1.8);
  }
  return {surface:new Float32Array(surface),indices:new Uint16Array(triangles),lines:new Float32Array(lines),nodes:new Float32Array(nodes),paths};
}
