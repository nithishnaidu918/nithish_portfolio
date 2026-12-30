import { planFiringWave, makeNeuralGeometry, project, pathPoint, mixColor, BASE_CAMERA, ICE, GOLD,
  type V3, type Camera, type Cell, type Fiber, type RGB, type ScreenPoint } from "./neural-geometry";

type ProjectedFiber={fiber:Fiber;points:ScreenPoint[];depth:number};
type ProjectedCell={cell:Cell;point:ScreenPoint;roots:ScreenPoint[]};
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
// Reuse the opposite edge while tracing each tapered branch.
let edgeBuffer=new Float32Array(0);
function drawFiber(ctx:CanvasRenderingContext2D,f:ProjectedFiber) {
  const {fiber,points}=f;
  const depth=Math.max(.42,Math.min(1.1,(f.depth+4.3)/5));
  const w= Math.max(.48,fiber.width*(points[0].scale+points.at(-1)!.scale)*.5);
  const alpha=fiber.alpha*depth;
  trace(ctx,points,fiber.color,w*3.4,alpha*.095);
  if(fiber.type==="axon") {
    trace(ctx,points,fiber.color,w*1.55,alpha*.25);
    trace(ctx,points,mixColor(fiber.color,ICE,.18),w*.65,alpha*.72);
    return;
  }

  // A tapered sheath follows the local normal on each side of the branch.
  const last=points.length-1;
  ctx.beginPath();
  if(edgeBuffer.length<points.length*2)edgeBuffer=new Float32Array(points.length*2);
  for(let i=0;i<=last;i++) {
    const p=points[i],a=points[Math.max(0,i-1)],b=points[Math.min(last,i+1)];
    const dx=b.x-a.x,dy=b.y-a.y,t=i/last;
    const flare=fiber.order===0?2.7*(1-t)**5:0;
    const width=w*(flare+.74-.53*t+.08*Math.sin(i*1.7+fiber.phase*TAU));
    const scale=width/(Math.sqrt(dx*dx+dy*dy)||1);
    ctx.lineTo(p.x-dy*scale,p.y+dx*scale);
    edgeBuffer[i*2]=p.x+dy*scale;
    edgeBuffer[i*2+1]=p.y-dx*scale;
  }
  for(let i=last;i>=0;i--)ctx.lineTo(edgeBuffer[2*i],edgeBuffer[2*i+1]);
  ctx.closePath();ctx.fillStyle=rgba(fiber.color,alpha*.66);ctx.fill();
  trace(ctx,points,mixColor(fiber.color,ICE,.55),w*.23,alpha*.85);

  // Short lateral spines with small swollen tips catch the rim light.
  if(w<1.1)return;
  ctx.beginPath();
  for(let i=3;i<last;i+=3) {
    const p=points[i],q=points[i+1];
    const angle=Math.atan2(q.y-p.y,q.x-p.x)+Math.sign(Math.sin(i*1.6+fiber.phase*TAU))*1.24;
    const length=w*(1.1+1.4*Math.abs(Math.sin(i+fiber.phase*9)));
    const x=p.x+length*Math.cos(angle),y=p.y+length*Math.sin(angle);
    ctx.moveTo(p.x,p.y);ctx.lineTo(x,y);
    ctx.arc(x,y,Math.max(.5,w*.23),0,TAU);
  }
  ctx.strokeStyle=rgba(fiber.color,alpha*.68);ctx.lineWidth=Math.max(.5,w*.16);ctx.stroke();
}

function drawCell(ctx:CanvasRenderingContext2D,item:ProjectedCell) {
  const {cell,point:p,roots}=item, r=cell.radius*p.scale, c=cell.color;
  const a=Math.max(.48,Math.min(1,(p.z+4.5)/5));
  ctx.save();
  ctx.globalCompositeOperation="screen";
  glow(ctx,p.x,p.y,r*2.75,c,.30*a);
  ctx.globalCompositeOperation="source-over";

  // Stretch the membrane toward the actual dendrite roots in projection.
  const angles=roots.map(q=>Math.atan2(q.y-p.y,q.x-p.x));
  ctx.beginPath();
  for(let i=0;i<112;i++) {
    const theta=i*TAU/112;
    let lobe=0;
    for(const angle of angles) {
      const d=1-Math.cos(theta-angle);
      lobe=Math.max(lobe,.63/(1+115*d));
    }
    const edge=r*(.62+lobe+.085*Math.sin(theta*3+cell.phase*TAU)+.035*Math.cos(theta*7));
    ctx.lineTo(p.x+Math.cos(theta)*edge,p.y+Math.sin(theta)*edge);
  }
  ctx.closePath();
  const body=ctx.createRadialGradient(p.x-r*.24,p.y-r*.32,r*.04,p.x,p.y,r*1.24);
  body.addColorStop(0,rgba(mixColor(c,ICE,.45),.97*a));
  body.addColorStop(.27,rgba(c,.87*a));
  body.addColorStop(.61,rgba(mixColor(c,[5,18,39],.76),.97*a));
  body.addColorStop(1,rgba(c,.54*a));
  ctx.fillStyle=body;ctx.fill();
  ctx.lineWidth=Math.max(.6,r*.023);ctx.strokeStyle=rgba(mixColor(c,ICE,.38),.77*a);ctx.stroke();
  ctx.clip();ctx.globalCompositeOperation="screen";
  for(const q of roots) {
    const dx=q.x-p.x,dy=q.y-p.y;
    ctx.beginPath();
    for(const offset of [-.21,.07,.29]) {
      ctx.moveTo(p.x-dy*offset,p.y+dx*offset);
      ctx.quadraticCurveTo(p.x+dx*.56-dy*offset,p.y+dy*.56+dx*offset,q.x,q.y);
    }
    ctx.strokeStyle=rgba(c,.36*a);ctx.lineWidth=Math.max(.45,r*.014);ctx.stroke();
  }
  // Stable granules in the cytoplasm, with a denser band around the nucleus.
  ctx.beginPath();
  for(let i=0;i<(r>24?94:32);i++) {
    const theta=i*2.4+cell.phase*TAU,dist=r*(.29+.64*((i*.754)%1)**2);
    const x=p.x+Math.cos(theta)*dist,y=p.y+Math.sin(theta)*dist;
    const size=Math.max(.36,r*(.006+.018*((i*.37)%1)));
    ctx.moveTo(x+size,y);ctx.arc(x,y,size,0,TAU);
  }
  ctx.fillStyle=rgba(ICE,.47*a);ctx.fill();
  const x=p.x-r*.12,y=p.y-r*.08;
  glow(ctx,x,y,r*.79,c,.46*a);
  ctx.globalCompositeOperation="source-over";
  const nucleus=ctx.createRadialGradient(x-r*.11,y-r*.12,0,x,y,r*.32);
  nucleus.addColorStop(0,rgba(ICE,.92*a));
  nucleus.addColorStop(.32,rgba(c,.94*a));
  nucleus.addColorStop(.82,rgba([4,23,49],.97*a));
  nucleus.addColorStop(1,rgba(c,.88*a));
  ctx.beginPath();ctx.arc(x,y,r*.32,0,TAU);ctx.fillStyle=nucleus;ctx.fill();
  ctx.globalCompositeOperation="screen";
  glow(ctx,x-r*.11,y-r*.12,r*.19,ICE,.92*a);
  ctx.restore();
}
function drawBackdrop(ctx:CanvasRenderingContext2D,w:number,h:number) {
  ctx.clearRect(0,0,w,h);
  // Deep, subtly colored space instead of a flat illustration.
  const bg=ctx.createLinearGradient(0,0,w,h);
  bg.addColorStop(0,"#071124");bg.addColorStop(.5,"#05111d");bg.addColorStop(1,"#0a1931");
  ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
  ctx.globalCompositeOperation="screen";
  glow(ctx,w*.24,h*.31,w*.52,[35,83,220],.26);
  glow(ctx,w*.73,h*.62,w*.49,[10,121,105],.22);
  glow(ctx,w*.53,h*.45,w*.66,[32,48,111],.12);
}

// A continuous displacement field keeps shared branch junctions attached.
// The z component changes both apparent size and perspective as cells drift.
function drawNetwork(ctx:CanvasRenderingContext2D,w:number,h:number,camera:Camera,time:number):ProjectedScene {
  const a=time*.86,b=time*.61,c=time*.48;
  function movingPoint([x,y,z]:V3) {
    return project([
      x+.158*Math.sin(a+y*.94+z*.53)+.048*Math.sin(b+x*1.8-y),
      y+.143*Math.sin(b+x*1.19-z*.69)+.056*Math.cos(a+y*1.32+x),
      z+.29*Math.sin(c+x*.79+y*.82)+.084*Math.sin(a-z)
    ],w,h,camera);
  }
  ctx.globalCompositeOperation="screen";
  for(const particle of art.dust) {
    const p=movingPoint(particle.p);
    if(p.x<0||p.x>w||p.y<0||p.y>h)continue;
    const r=particle.radius*p.scale;
    glow(ctx,p.x,p.y,Math.max(1.4,r*3.2),particle.color,.16);
    ctx.beginPath();ctx.arc(p.x,p.y,Math.max(.30,r*.44),0,TAU);
    ctx.fillStyle=rgba(particle.color,.33+particle.phase*.26);ctx.fill();
  }
  ctx.globalCompositeOperation="source-over";ctx.lineCap="round";ctx.lineJoin="round";
  const fibers=art.fibers.map(fiber=>{
    const points=fiber.points.map(movingPoint);
    return {fiber,points,depth:points.reduce((sum,p)=>sum+p.z,0)/points.length};
  });
  const cells:ProjectedCell[]=art.cells.map(cell=>({cell,point:movingPoint(cell.p),roots:[]}));
  for(const {fiber,points} of fibers) {
    if(fiber.order===0)cells[fiber.source].roots.push(pathPoint(points,.2));
  }
  const layers=[...fibers.map(obj=>({z:obj.depth,f:obj,c:null as ProjectedCell|null})),
    ...cells.map(obj=>({z:obj.point.z,f:null as ProjectedFiber|null,c:obj}))].sort((a,b)=>a.z-b.z);
  for(const layer of layers) {
    if(layer.f)drawFiber(ctx,layer.f);
    else if(layer.c)drawCell(ctx,layer.c);
  }
  return {fibers,cells};
}

type Wave=ReturnType<typeof planFiringWave> & {started:number};

function comet(ctx:CanvasRenderingContext2D,points:ScreenPoint[],progress:number,reverse:boolean,
  tint:RGB,size:number,tail:number,brightness:number) {
  const at=(t:number)=>pathPoint(points,reverse?1-t:t);
  const head=at(progress);
  const core=mixColor(tint,ICE,.60);
  // The tail persists briefly at the end of a fiber instead of wrapping
  // back to the source when the next neuron fires.
  for(let i=0;i<9;i++) {
    const a=progress-tail*i/9,b=a-tail/9;
    if(a<=0||b>=1)continue;
    const segment=[at(a),at(b)], intensity=(1-i/9)**1.65;
    trace(ctx,segment,tint,size*3*intensity,.28*intensity*brightness);
    trace(ctx,segment,core,size*.84*intensity,.90*intensity*brightness);
  }
  if(progress>1)return;
  glow(ctx,head.x,head.y,size*4.8,tint,.9*brightness);
  glow(ctx,head.x,head.y,size*1.55,ICE,brightness);
  ctx.beginPath();ctx.arc(head.x,head.y,Math.max(.8,size*.47),0,TAU);
  ctx.fillStyle=rgba([237,255,255],brightness);ctx.fill();
}

function drawSignals(ctx:CanvasRenderingContext2D,scene:ProjectedScene,time:number,waves:Wave[]) {
  const energy=new Float32Array(scene.cells.length);
  ctx.save();ctx.globalCompositeOperation="screen";ctx.lineJoin="round";ctx.lineCap="round";
  // A new wave starts while the previous wave is still crossing the network.
  for(const wave of waves) {
    const age=time-wave.started;
    for(const {cell} of scene.cells) {
      const elapsed=age-wave.arrivals[cell.id];
      if(elapsed>=0&&elapsed<.85)energy[cell.id]=Math.max(energy[cell.id],smooth(1-elapsed/.85));
    }
    // Light the local branches only when their neuron receives a signal.
    for(const {fiber,points} of scene.fibers) {
      if(fiber.type==="dendrite") {
        const elapsed=age-wave.arrivals[fiber.source];
        const fork=fiber.order??0;
        const progress=(elapsed-fork*.17)/.30;
        if(progress>=0&&progress<1.3) {
          const radius=Math.max(.9,points[0].scale*fiber.width);
          trace(ctx,points,fiber.color,radius,.34*Math.sin(Math.PI*progress/1.3));
          if(fiber.active||fork===0)comet(ctx,points,progress,false,fiber.color,radius,.30,.66);
        }
      }
    }
    for(const route of wave.pulses) {
      const progress=(age-route.start)/route.duration;
      if(progress<0||progress>1.28)continue;
      const {points,fiber}=scene.fibers[route.index];
      const head=pathPoint(points,route.reverse?1-progress:progress);
      const size=Math.max(5,Math.min(11,head.scale*.062));
      const tint=mixColor(fiber.color,GOLD,route.index%4===0?.88:.12);
      // Highlight the path under the moving white tip and its tapered wake.
      trace(ctx,points,tint,size*.38,.25*Math.sin(Math.PI*progress/1.28));
      comet(ctx,points,progress,route.reverse,tint,size,.28,1);
      const arrival=Math.max(0,1-Math.abs(1-progress)*7);
      energy[route.end]=Math.max(energy[route.end],smooth(arrival));
    }
  }
  // Neurons brighten smoothly upon receiving a pulse, so firing is apparent.
  for(const {cell,point} of scene.cells) {
    const power=energy[cell.id]*.94+.14*(.5+.5*Math.sin(time*1.35+cell.phase*TAU));
    const radius=point.scale*cell.radius;
    if(energy[cell.id]>0) {
      const charge=energy[cell.id];
      ctx.beginPath();
      ctx.arc(point.x,point.y,radius*(2.05-1.35*charge),0,TAU);
      ctx.lineWidth=1+charge*1.6;
      ctx.strokeStyle=rgba(mixColor(cell.color,ICE,.45),.65*charge);
      ctx.stroke();
    }
    glow(ctx,point.x,point.y,radius*(1.8+power*.8),cell.color,power*.53);
    glow(ctx,point.x-radius*.15,point.y-radius*.12,radius*.74,ICE,power*.82);
  }
  ctx.restore();
}

export function mountNeuralScene(figure:HTMLElement) {
  const canvas=figure.querySelector<HTMLCanvasElement>("canvas");
  const overlay=figure.querySelector<HTMLCanvasElement>(".impulses");
  const signals=overlay?.getContext("2d");
  const fallback=figure.querySelector<HTMLElement>(".neural-fallback");
  const stage=figure.querySelector<HTMLElement>(".model-stage");
  if(!overlay||!signals||!canvas||!fallback||!stage||figure.dataset.renderer) return;
  // Canvas 2D is intentionally used rather than WebGL. Its scene coordinates
  // are genuinely 3D, and it works on machines where WebGL is blocked.
  const ctx=canvas.getContext("2d",{alpha:false});
  const backing=document.createElement("canvas");
  const base=backing.getContext("2d",{alpha:false});
  if(!ctx||!base)return;
  const motion=window.matchMedia?.("(prefers-reduced-motion: reduce)");
  const hover=window.matchMedia?.("(hover: hover) and (pointer: fine)");
  let w=0,h=0,dpr=1,frame=0,last=0,t=0,visible=true,failed=false,ready=false;
  const origins=[0,5,10,9,3,1,8,7];
  let waves:Wave[]=[],cycle=0;
  const interval=2.55;
  function fire(origin:number,start:number) {
    waves.push({...planFiringWave(art,origin),started:start});
  }
  let scrollDepth=0, pointerPitch=0;
  let current:Camera={...BASE_CAMERA},target:Camera={...BASE_CAMERA};
  let projected:ProjectedScene|undefined;
  function resize() {
    const rect=stage!.getBoundingClientRect();
    if(rect.width<1||rect.height<1)return false;
    const width=Math.round(rect.width),height=Math.round(rect.height),scale=Math.min(window.devicePixelRatio||1,1.7,Math.sqrt(2300000/(width*height)));
    if(width!==w||height!==h||scale!==dpr) {
      w=width;h=height;dpr=scale;
      art=makeNeuralGeometry([w,h]);
      waves=[];
      fire(origins[cycle],t-.24);
      overlay!.width=canvas!.width=backing.width=Math.round(w*dpr);
      overlay!.height=canvas!.height=backing.height=Math.round(h*dpr);
      base!.setTransform(dpr,0,0,dpr,0,0);
      drawBackdrop(base!,w,h);
    }
    return true;
  }
  function render() {
    if(failed||(!w&&!resize()))return;
    ctx!.setTransform(dpr,0,0,dpr,0,0);
    ctx!.globalCompositeOperation="source-over";
    ctx!.drawImage(backing,0,0,w,h);
    projected=drawNetwork(ctx!,w,h,current,t);
    waves=waves.filter(wave=>t-wave.started<4.2);
    if(!waves.length||t-waves[waves.length-1].started>=interval) {
      cycle=(cycle+1)%origins.length;
      fire(origins[cycle],t);
    }
    signals!.setTransform(dpr,0,0,dpr,0,0);
    signals!.clearRect(0,0,w,h);
    drawSignals(signals!,projected,t,waves);
    if(!ready) {
      ready=true;overlay!.hidden=canvas!.hidden=false;fallback!.hidden=true;
      figure.dataset.renderer="canvas2d";
    }
  }
  function recover() {
    failed=true;if(frame)cancelAnimationFrame(frame);frame=0;
    overlay!.hidden=canvas!.hidden=true;fallback!.hidden=false;delete figure.dataset.renderer;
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
    last=now;t+=dt;
    const fraction=1-Math.exp(-dt*6);
    current.yaw+=(target.yaw-current.yaw)*fraction;
    current.pitch+=(target.pitch-current.pitch)*fraction;
    safeRender();schedule();
  }
  // Listen through the page so controls and links keep native behavior.
  window.addEventListener("click",event=>{
    if(!projected||motion?.matches||event.detail===0||event.defaultPrevented)return;
    if(event.target instanceof Element&&event.target.closest("a,button,input,select,textarea,summary,article,pre"))return;
    const rect=stage.getBoundingClientRect();
    const x=event.clientX-rect.left,y=event.clientY-rect.top;
    let nearest=0,best=Infinity;
    for(const {cell,point} of projected.cells) {
      const distance=Math.hypot(point.x-x,point.y-y);
      if(distance<best){best=distance;nearest=cell.id;}
    }
    waves=waves.slice(-1);
    fire(nearest,t);
  },{passive:true});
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
  function onResize() {
    if(resize()){safeRender();schedule();}
  }
  if(typeof ResizeObserver!=="undefined")new ResizeObserver(onResize).observe(stage);
  else window.addEventListener("resize",onResize);
  if(typeof IntersectionObserver!=="undefined")new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;last=0;
    if(!visible&&frame){cancelAnimationFrame(frame);frame=0;}else schedule();
  },{rootMargin:"80px"}).observe(stage);
  safeRender();schedule();
}
