import { makeNeuralGeometry, project, pathPoint, mixColor, BASE_CAMERA, ICE, GOLD,
  type Camera, type Cell, type Fiber, type RGB, type ScreenPoint } from "./neural-geometry";

type ProjectedFiber={fiber:Fiber;points:ScreenPoint[];depth:number};
type ProjectedCell={cell:Cell;point:ScreenPoint};
type ProjectedScene={fibers:ProjectedFiber[];cells:ProjectedCell[]};
const TAU=Math.PI*2;
const rgba=(c:RGB,a:number)=>`rgba(${c[0]},${c[1]},${c[2]},${Math.max(0,Math.min(1,a))})`;
const smooth=(x:number)=>x*x*(3-2*x);
let art:ReturnType<typeof makeNeuralGeometry>;

function glow(ctx:CanvasRenderingContext2D,x:number,y:number,r:number,color:RGB,alpha:number) {
  if(r<=0||alpha<=0)return;
  const gradient=ctx.createRadialGradient(x,y,0,x,y,r);
  gradient.addColorStop(0,rgba(color,alpha));
  gradient.addColorStop(.28,rgba(color,alpha*.47));
  gradient.addColorStop(.65,rgba(color,alpha*.12));
  gradient.addColorStop(1,rgba(color,0));
  ctx.fillStyle=gradient;
  ctx.fillRect(x-r,y-r,r*2,r*2);
}
function trace(ctx:CanvasRenderingContext2D,points:ScreenPoint[],color:RGB,width:number,alpha:number) {
  if(points.length<2||alpha<=0)return;
  ctx.beginPath();ctx.moveTo(points[0].x,points[0].y);
  for(let i=1;i<points.length;i++)ctx.lineTo(points[i].x,points[i].y);
  ctx.strokeStyle=rgba(color,alpha);ctx.lineWidth=Math.max(.35,width);ctx.stroke();
}
function drawFiber(ctx:CanvasRenderingContext2D,f:ProjectedFiber) {
  const {fiber,points}=f;
  const depth=Math.max(.42,Math.min(1.1,(f.depth+4.3)/5));
  const w= Math.max(.48,fiber.width*(points[0].scale+points.at(-1)!.scale)*.5);
  const alpha=fiber.alpha*depth;
  // The broad shadow is a light sheath; the thin bright core resembles an axon.
  trace(ctx,points,fiber.color,w*3.4,alpha*.095);
  trace(ctx,points,fiber.color,w*1.55,alpha*.25);
  trace(ctx,points,mixColor(fiber.color,ICE,.18),w*.65,alpha*.72);
}
function somaOutline(ctx:CanvasRenderingContext2D,x:number,y:number,r:number,phase:number) {
  ctx.beginPath();
  for(let i=0;i<=56;i++) {
    const a=i*TAU/56;
    const edge=r*(1+.11*Math.sin(a*3+phase*TAU)+.065*Math.cos(a*6-phase*TAU)+.047*Math.sin(a*9+phase*4));
    const sx=x+Math.cos(a)*edge*1.10,sy=y+Math.sin(a)*edge*.87;
    if(i===0)ctx.moveTo(sx,sy);else ctx.lineTo(sx,sy);
  }
  ctx.closePath();
}
function drawCell(ctx:CanvasRenderingContext2D,item:ProjectedCell) {
  const {cell,point:p}=item, r=cell.radius*p.scale, c=cell.color;
  const a=Math.max(.48,Math.min(1,(p.z+4.5)/5.0));
  ctx.save();
  ctx.globalCompositeOperation="screen";
  glow(ctx,p.x,p.y,r*2.75,c,.30*a);
  ctx.globalCompositeOperation="source-over";
  somaOutline(ctx,p.x,p.y,r,cell.phase);
  const body=ctx.createRadialGradient(p.x-r*.23,p.y-r*.25,r*.05,p.x,p.y,r*1.22);
  body.addColorStop(0,rgba(mixColor(c,ICE,.57),.96*a));
  body.addColorStop(.24,rgba(c,.87*a));
  body.addColorStop(.55,rgba(mixColor(c,[12,35,71],.65),.9*a));
  body.addColorStop(.84,rgba([7,19,39],.91*a));
  body.addColorStop(1,rgba(c,.60*a));
  ctx.fillStyle=body;ctx.fill();
  ctx.lineWidth=Math.max(.7,r*.039);ctx.strokeStyle=rgba(c,.84*a);ctx.stroke();
  // Fine intraneuronal filaments give the membrane texture and depth.
  ctx.save();ctx.clip();ctx.globalCompositeOperation="screen";
  for(let i=0;i<10;i++) {
    const theta=(i/10+cell.phase)*TAU;
    ctx.beginPath();
    ctx.moveTo(p.x+Math.cos(theta)*r*.20,p.y+Math.sin(theta)*r*.18);
    ctx.quadraticCurveTo(p.x+Math.cos(theta+.5)*r*.62,p.y+Math.sin(theta+.5)*r*.48,
      p.x+Math.cos(theta)*r*1.1,p.y+Math.sin(theta)*r*.88);
    ctx.strokeStyle=rgba(c,.34*a);ctx.lineWidth=Math.max(.45,r*.026);ctx.stroke();
  }
  glow(ctx,p.x-r*.16,p.y-r*.12,r*.86,c,.51*a);
  glow(ctx,p.x-r*.16,p.y-r*.12,r*.39,ICE,.80*a);
  ctx.fillStyle=rgba([234,255,255],.9*a);
  ctx.beginPath();ctx.arc(p.x-r*.15,p.y-r*.12,Math.max(1,r*.10),0,TAU);ctx.fill();
  ctx.restore();ctx.restore();
}
function drawBackground(ctx:CanvasRenderingContext2D,w:number,h:number,camera:Camera):ProjectedScene {
  ctx.clearRect(0,0,w,h);
  // Deep, subtly colored space instead of a flat illustration.
  const bg=ctx.createLinearGradient(0,0,w,h);
  bg.addColorStop(0,"#071124");bg.addColorStop(.5,"#05111d");bg.addColorStop(1,"#0a1931");
  ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
  ctx.globalCompositeOperation="screen";
  glow(ctx,w*.24,h*.31,w*.52,[35,83,220],.26);
  glow(ctx,w*.73,h*.62,w*.49,[10,121,105],.22);
  glow(ctx,w*.53,h*.45,w*.66,[32,48,111],.12);
  for(const particle of art.dust) {
    const p=project(particle.p,w,h,camera);
    if(p.x<0||p.x>w||p.y<0||p.y>h)continue;
    const r=particle.radius*p.scale;
    glow(ctx,p.x,p.y,Math.max(1.4,r*3.2),particle.color,.16);
    ctx.beginPath();ctx.arc(p.x,p.y,Math.max(.30,r*.44),0,TAU);
    ctx.fillStyle=rgba(particle.color,.33+particle.phase*.26);ctx.fill();
  }
  ctx.globalCompositeOperation="source-over";ctx.lineCap="round";ctx.lineJoin="round";
  const fibers=art.fibers.map(fiber=>{
    const points=fiber.points.map(p=>project(p,w,h,camera));
    return {fiber,points,depth:points.reduce((sum,p)=>sum+p.z,0)/points.length};
  });
  const cells=art.cells.map(cell=>({cell,point:project(cell.p,w,h,camera)}));
  const layers=[...fibers.map(obj=>({z:obj.depth,f:obj,c:null as ProjectedCell|null})),
    ...cells.map(obj=>({z:obj.point.z,f:null as ProjectedFiber|null,c:obj}))].sort((a,b)=>a.z-b.z);
  for(const layer of layers) {
    if(layer.f)drawFiber(ctx,layer.f);
    else if(layer.c)drawCell(ctx,layer.c);
  }
  return {fibers,cells};
}

function drawSignals(ctx:CanvasRenderingContext2D,scene:ProjectedScene,time:number,reduced:boolean) {
  const energy=new Float32Array(art.cells.length);
  ctx.save();ctx.globalCompositeOperation="screen";ctx.lineJoin="round";ctx.lineCap="round";
  for(const obj of scene.fibers) {
    const {fiber,points}=obj;
    if(!fiber.active)continue;
    const axon=fiber.type==="axon";
    const speed=axon?(fiber.source+fiber.target)%3===0?2:1:1;
    const t=(time/4.8*speed+fiber.phase)%1;
    const count=axon&&!reduced&&((fiber.source+fiber.target)%2===0)?2:1;
    for(let pulse=0;pulse<count;pulse++) {
      const progress=(t+pulse*.48)%1;
      const position=pathPoint(points,progress);
      const delta=axon?.19:.23;
      const lens=axon?Math.max(2.3,Math.min(6.0,position.scale*.037)):Math.max(1.1,position.scale*.014);
      const tint=axon?(fiber.color===GOLD?GOLD:mixColor(fiber.color,ICE,.34)):fiber.color;
      // A clearly moving comet head and tapering, light-filled signal trail.
      const steps=10;
      for(let i=steps-1;i>=0;i--) {
        const q0=Math.max(0,progress-delta*(i+1)/steps),q1=Math.max(0,progress-delta*i/steps);
        if(q0===q1)continue;
        const p0=pathPoint(points,q0),p1=pathPoint(points,q1);
        const strength=(1-i/steps)**1.7;
        trace(ctx,[p0,p1],tint,lens*2.8*strength,.21*strength);
        trace(ctx,[p0,p1],mixColor(tint,ICE,.63),lens*.83*strength,.83*strength);
      }
      glow(ctx,position.x,position.y,lens*4.6,tint,axon?.90:.65);
      glow(ctx,position.x,position.y,lens*1.35,[210,255,255],.95);
      ctx.beginPath();ctx.arc(position.x,position.y,Math.max(.85,lens*.47),0,TAU);
      ctx.fillStyle=rgba([237,255,255],.98);ctx.fill();
      if(axon) {

        const arrival=smooth(Math.max(0,(progress-.83)/.17));
        const departure=smooth(Math.max(0,1-progress/.12))*.62;
        energy[fiber.target]=Math.max(energy[fiber.target],arrival);
        energy[fiber.source]=Math.max(energy[fiber.source],departure);
      }
    }
  }
  // Neurons brighten smoothly upon receiving a pulse, so firing is apparent.
  for(const {cell,point} of scene.cells) {
    const power=energy[cell.id]*.64+.14*(.5+.5*Math.sin(time*1.35+cell.phase*TAU));
    const radius=point.scale*cell.radius;
    glow(ctx,point.x,point.y,radius*(1.8+power*.8),cell.color,power*.53);
    glow(ctx,point.x-radius*.15,point.y-radius*.12,radius*.74,ICE,power*.82);
  }
  ctx.restore();
}

export function mountNeuralScene(figure:HTMLElement) {
  const canvas=figure.querySelector<HTMLCanvasElement>("canvas");
  const fallback=figure.querySelector<HTMLElement>(".neural-fallback");
  const stage=figure.querySelector<HTMLElement>(".model-stage");
  if(!canvas||!fallback||!stage||figure.dataset.renderer) return;
  // Canvas 2D is intentionally used rather than WebGL. Its scene coordinates
  // are genuinely 3D, and it works on machines where WebGL is blocked.
  const ctx=canvas.getContext("2d",{alpha:false});
  const backing=document.createElement("canvas");
  const base=backing.getContext("2d",{alpha:false});
  if(!ctx||!base)return;
  const motion=window.matchMedia?.("(prefers-reduced-motion: reduce)");
  const hover=window.matchMedia?.("(hover: hover) and (pointer: fine)");
  let w=0,h=0,dpr=1,frame=0,last=0,t=0,visible=true,failed=false,ready=false;
  let scrollDepth=0, pointerPitch=0;
  let current:Camera={...BASE_CAMERA},target:Camera={...BASE_CAMERA};
  let projected:ProjectedScene|undefined,drawnCamera:Camera|undefined;
  function resize() {
    const rect=stage!.getBoundingClientRect();
    if(rect.width<1||rect.height<1)return false;
    const width=Math.round(rect.width),height=Math.round(rect.height),scale=Math.min(window.devicePixelRatio||1,1.7,Math.sqrt(2300000/(width*height)));
    if(width!==w||height!==h||scale!==dpr) {
      w=width;h=height;dpr=scale;
      art=makeNeuralGeometry([w,h]);
      canvas!.width=backing.width=Math.round(w*dpr);
      canvas!.height=backing.height=Math.round(h*dpr);
      projected=undefined;drawnCamera=undefined;
    }
    return true;
  }
  function render() {
    if(failed||!resize())return;
    if(!projected||!drawnCamera||Math.abs(current.yaw-drawnCamera.yaw)+Math.abs(current.pitch-drawnCamera.pitch)>.004) {
      base!.setTransform(dpr,0,0,dpr,0,0);
      projected=drawBackground(base!,w,h,current);
      drawnCamera={...current};
    }
    ctx!.setTransform(dpr,0,0,dpr,0,0);
    ctx!.globalCompositeOperation="source-over";
    ctx!.drawImage(backing,0,0,w,h);
    drawSignals(ctx!,projected,t,!!motion?.matches);
    if(!ready) {
      ready=true;canvas!.hidden=false;fallback!.hidden=true;
      figure.dataset.renderer="canvas2d";
    }
  }
  function recover() {
    failed=true;if(frame)cancelAnimationFrame(frame);frame=0;
    canvas!.hidden=true;fallback!.hidden=false;delete figure.dataset.renderer;
  }
  function safeRender() {try{render();}catch{recover();}}
  function schedule() {
    if(motion?.matches)return;
    if(!frame&&!failed&&visible&&!document.hidden)frame=requestAnimationFrame(tick);
  }
  function tick(now:number) {
    frame=0;
    if(failed||!visible||document.hidden||motion?.matches){last=0;return;}
    if(last && now-last<1000/45){schedule();return;}
    target.pitch=BASE_CAMERA.pitch+scrollDepth+pointerPitch;
    const dt=last?Math.min(.09,Math.max(0,(now-last)/1000)):0;
    last=now;t=(t+dt*1.45)%4800;
    const fraction=1-Math.exp(-dt*6);
    current.yaw+=(target.yaw-current.yaw)*fraction;
    current.pitch+=(target.pitch-current.pitch)*fraction;
    safeRender();schedule();
  }
  window.addEventListener("pointermove",event=>{
    if(motion?.matches||!hover?.matches)return;
    const b=stage!.getBoundingClientRect();
    target.yaw=BASE_CAMERA.yaw+((event.clientX-b.left)/b.width-.5)*.30;
    pointerPitch=-((event.clientY-b.top)/b.height-.5)*.19;
  });
  document.addEventListener("pointerleave",()=>{target.yaw=BASE_CAMERA.yaw;pointerPitch=0;});
  function handleScroll() {
    const offset=window.scrollY||0;
    scrollDepth=.12*Math.sin(offset/650);
  }
  handleScroll();
  window.addEventListener("scroll",handleScroll,{passive:true});
  motion?.addEventListener?.("change",()=>{
    if(frame)cancelAnimationFrame(frame);
    frame=last=pointerPitch=0;
    target={...BASE_CAMERA};current={...BASE_CAMERA};projected=undefined;
    safeRender();schedule();
  });
  document.addEventListener("visibilitychange",()=>{last=0;if(!document.hidden)schedule();});
  if(typeof ResizeObserver!=="undefined")new ResizeObserver(()=>{safeRender();schedule();}).observe(stage);
  else window.addEventListener("resize",()=>{safeRender();schedule();});
  if(typeof IntersectionObserver!=="undefined")new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;last=0;
    if(!visible&&frame){cancelAnimationFrame(frame);frame=0;}else schedule();
  },{rootMargin:"80px"}).observe(stage);
  safeRender();schedule();
}
