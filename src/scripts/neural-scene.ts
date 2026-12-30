import { makeNeuralGeometry, type NeuralPath, type V3 } from "./neural-geometry";

// All points, cortical folds, circuit traces and signals share a perspective
// camera. The brain stays in a stable composition: only the signals move.
const camera = `
  uniform vec2 uAngles;
  uniform float uAspect;
  uniform float uScale;
  vec3 rotate(vec3 p) {
    float c=cos(uAngles.x), s=sin(uAngles.x);
    p=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);
    c=cos(uAngles.y); s=sin(uAngles.y);
    return vec3(p.x,c*p.y-s*p.z,s*p.y+c*p.z);
  }
  vec4 project(vec3 p) {
    float d=6.6-p.z;
    return vec4(uScale*p.x/uAspect,uScale*(p.y+.10),1.040816*d-.816327,d);
  }
`;
const surfaceVertex = `
  attribute vec3 aPosition;
  attribute vec3 aNormal;
  attribute vec3 aColor;
  varying mediump vec3 vNormal;
  varying mediump vec3 vPosition;
  varying mediump vec3 vColor;
  ${camera}
  void main() {
    vec3 p=rotate(aPosition);
    vPosition=p;
    vNormal=rotate(aNormal);
    vColor=aColor;
    gl_Position=project(p);
  }
`;
const surfaceFragment = `
  precision mediump float;
  varying mediump vec3 vNormal;
  varying mediump vec3 vPosition;
  varying mediump vec3 vColor;
  void main() {
    vec3 n=normalize(vNormal);
    vec3 view=normalize(vec3(0.,0.,6.6)-vPosition);
    vec3 key=normalize(vec3(-.7,1.,1.));
    vec3 fill=normalize(vec3(.9,.25,.2));
    float diffuse=max(dot(n,key),0.);
    float bounce=max(dot(n,fill),0.);
    float rim=pow(1.-max(dot(n,view),0.),2.4);
    float gloss=pow(max(dot(n,normalize(key+view)),0.),20.);
    float glint=pow(max(dot(n,normalize(fill+view)),0.),35.);
    vec3 col=vec3(.012,.027,.044)+vColor*(.045+.21*diffuse+.10*bounce);
    col+=vColor*rim*.48;
    col+=vec3(.43,.73,.93)*gloss*.45+vec3(.38,1.,.78)*glint*.4;
    gl_FragColor=vec4(col,1.);
  }
`;
const lightVertex = `
  attribute vec3 aPosition;
  attribute vec3 aColor;
  attribute float aAlpha;
  attribute float aSize;
  uniform float uDpr;
  uniform float uPointScale;
  varying mediump vec4 vColor;
  ${camera}
  void main() {
    vec3 p=rotate(aPosition);
    float d=6.6-p.z;
    gl_Position=project(p);
    gl_PointSize=max(1.,aSize*uDpr*uPointScale*6.6/d);
    vColor=vec4(aColor,aAlpha);
  }
`;
const lightFragment = `
  precision mediump float;
  varying mediump vec4 vColor;
  uniform float uPoint;
  void main() {
    if(uPoint>.5) {
      float r=length(gl_PointCoord-vec2(.5))*2.;
      if(r>1.) discard;
      float glow=pow(1.-r,2.1);
      float core=1.-smoothstep(.18,.40,r);
      vec3 c=mix(vColor.rgb,vec3(.88,1.,.99),core*.58);
      gl_FragColor=vec4(c,vColor.a*(.64*glow+.78*core));
    } else {
      gl_FragColor=vColor;
    }
  }
`;

function program(gl:WebGLRenderingContext,vertexSource:string,fragmentSource:string) {
  const shaders:WebGLShader[]=[];
  for(const [kind,source] of [[gl.VERTEX_SHADER,vertexSource],[gl.FRAGMENT_SHADER,fragmentSource]] as const) {
    const shader=gl.createShader(kind);
    if(!shader) return null;
    gl.shaderSource(shader,source); gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) { gl.deleteShader(shader); return null; }
    shaders.push(shader);
  }
  const p=gl.createProgram();
  if(!p) return null;
  for(const shader of shaders) gl.attachShader(p,shader);
  gl.linkProgram(p);
  for(const shader of shaders) gl.deleteShader(shader);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS)) { gl.deleteProgram(p); return null; }
  return p;
}

function positionAlong(path:NeuralPath,t:number):V3 {
  const position=((t%1+1)%1)*(path.points.length-1);
  const i=Math.min(path.points.length-2,Math.floor(position));
  const k=position-i,a=path.points[i],b=path.points[i+1];
  return [a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k];
}

export function mountNeuralScene(figure:HTMLElement) {
  const canvas=figure.querySelector<HTMLCanvasElement>("canvas");
  const poster=figure.querySelector<HTMLImageElement>(".model-fallback");
  if(!canvas||!poster) return;
  const gl=canvas.getContext("webgl",{alpha:true,antialias:true,premultipliedAlpha:true});
  if(!gl) return;
  const surfaceProgram=program(gl,surfaceVertex,surfaceFragment);
  const lightProgram=program(gl,lightVertex,lightFragment);
  if(!surfaceProgram||!lightProgram) return;
  const scene=makeNeuralGeometry();
  const surfaceBuffer=gl.createBuffer(),indices=gl.createBuffer();
  const lineBuffer=gl.createBuffer(),nodeBuffer=gl.createBuffer(),pulseBuffer=gl.createBuffer();
  if(!surfaceBuffer||!indices||!lineBuffer||!nodeBuffer||!pulseBuffer) return;
  function upload(buffer:WebGLBuffer,data:Float32Array) {
    gl!.bindBuffer(gl!.ARRAY_BUFFER,buffer);
    gl!.bufferData(gl!.ARRAY_BUFFER,data,gl!.STATIC_DRAW);
  }
  upload(surfaceBuffer,scene.surface);
  upload(lineBuffer,scene.lines);
  upload(nodeBuffer,scene.nodes);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indices);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,scene.indices,gl.STATIC_DRAW);
  const pulses=new Float32Array(scene.paths.length*5*8);
  const baseYaw=-.53,basePitch=.25;
  let yaw=baseYaw,pitch=basePitch,targetYaw=baseYaw,targetPitch=basePitch;
  let frame=0,last=0,time=0,visible=true,lost=false;
  const reduce=window.matchMedia("(prefers-reduced-motion: reduce)");
  const hover=window.matchMedia("(hover: hover) and (pointer: fine)");
  const locations=new Map<WebGLProgram,Map<string,WebGLUniformLocation|null>>();
  const activeAttributes=new Set<number>();
  function uniform(p:WebGLProgram,n:string) {
    if(!locations.has(p)) locations.set(p,new Map());
    const map=locations.get(p)!;
    if(!map.has(n)) map.set(n,gl!.getUniformLocation(p,n));
    return map.get(n)!;
  }
  function attrs(p:WebGLProgram,buffer:WebGLBuffer,stride:number,fields: [string,number,number][]) {
    gl!.bindBuffer(gl!.ARRAY_BUFFER,buffer);
    const next=new Set<number>();
    for(const [name,size,offset] of fields) {
      const at=gl!.getAttribLocation(p,name);
      if(at<0) continue;
      next.add(at);
      gl!.enableVertexAttribArray(at);
      gl!.vertexAttribPointer(at,size,gl!.FLOAT,false,stride,offset);
    }
    for(const at of activeAttributes) if(!next.has(at)) gl!.disableVertexAttribArray(at);
    activeAttributes.clear();
    for(const at of next) activeAttributes.add(at);
  }
  function cameraUniforms(p:WebGLProgram,width:number,height:number,scale:number) {
    gl!.uniform2f(uniform(p,"uAngles"),yaw,pitch);
    gl!.uniform1f(uniform(p,"uAspect"),width/height);
    gl!.uniform1f(uniform(p,"uScale"),scale);
  }
  function updatePulses() {
    let index=0;
    for(const path of scene.paths) {
      const progress=(time*path.speed+path.offset)%1;
      for(let tail=0;tail<5;tail++) {
        const t=progress-tail*.021;
        const point=positionAlong(path,Math.max(0,t));
        const alpha=t<0?0:Math.min(1,(1-tail/5)*1.13);
        const size=tail===0?10.5:6.5-tail*.7;
        pulses.set([...point,...path.color,alpha,size],index); index+=8;
      }
    }
  }
  gl.clearColor(0,0,0,0);
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  gl.enable(gl.BLEND);
  function draw() {
    if(lost) return false;
    const width=canvas!.clientWidth,height=canvas!.clientHeight;
    if(!width||!height) return false;
    const dpr=Math.min(window.devicePixelRatio||1,1.75);
    const w=Math.round(width*dpr),h=Math.round(height*dpr);
    if(canvas!.width!==w||canvas!.height!==h) { canvas!.width=w;canvas!.height=h; }
    gl!.viewport(0,0,w,h);
    const scale=Math.min(3.16,3.16*(width/height)/1.08);
    gl!.depthMask(true);
    gl!.clear(gl!.COLOR_BUFFER_BIT|gl!.DEPTH_BUFFER_BIT);
    gl!.disable(gl!.BLEND);
    gl!.useProgram(surfaceProgram);
    cameraUniforms(surfaceProgram!,w,h,scale);
    attrs(surfaceProgram!,surfaceBuffer!,36,[["aPosition",3,0],["aNormal",3,12],["aColor",3,24]]);
    gl!.bindBuffer(gl!.ELEMENT_ARRAY_BUFFER,indices);
    gl!.enable(gl!.POLYGON_OFFSET_FILL); gl!.polygonOffset(1,1);
    gl!.drawElements(gl!.TRIANGLES,scene.indices.length,gl!.UNSIGNED_SHORT,0);
    gl!.disable(gl!.POLYGON_OFFSET_FILL);
    gl!.enable(gl!.BLEND);
    gl!.blendFuncSeparate(gl!.SRC_ALPHA,gl!.ONE,gl!.ONE,gl!.ONE_MINUS_SRC_ALPHA);
    gl!.depthMask(false);
    gl!.useProgram(lightProgram);
    cameraUniforms(lightProgram!,w,h,scale);
    gl!.uniform1f(uniform(lightProgram!,"uDpr"),dpr);
    gl!.uniform1f(uniform(lightProgram!,"uPointScale"),Math.max(.78,Math.min(1.3,width/520)));
    const layout:[string,number,number][]=[["aPosition",3,0],["aColor",3,12],["aAlpha",1,24],["aSize",1,28]];
    attrs(lightProgram!,lineBuffer!,32,layout);
    gl!.uniform1f(uniform(lightProgram!,"uPoint"),0);
    gl!.drawArrays(gl!.LINES,0,scene.lines.length/8);
    gl!.uniform1f(uniform(lightProgram!,"uPoint"),1);
    attrs(lightProgram!,nodeBuffer!,32,layout);
    gl!.drawArrays(gl!.POINTS,0,scene.nodes.length/8);
    updatePulses();
    gl!.bindBuffer(gl!.ARRAY_BUFFER,pulseBuffer);
    gl!.bufferData(gl!.ARRAY_BUFFER,pulses,gl!.DYNAMIC_DRAW);
    attrs(lightProgram!,pulseBuffer!,32,layout);
    gl!.drawArrays(gl!.POINTS,0,pulses.length/8);
    return true;
  }
  function animate(now:number) {
    frame=0;
    if(lost||!visible||document.hidden||reduce.matches) { last=0; return; }
    const dt=last?Math.min(.045,(now-last)/1000):0;
    last=now;time+=dt;
    const easing=1-Math.exp(-dt*5);
    yaw+=(targetYaw-yaw)*easing;pitch+=(targetPitch-pitch)*easing;
    draw();
    frame=requestAnimationFrame(animate);
  }
  function sync() {
    if(frame) cancelAnimationFrame(frame);
    frame=last=0;
    if(reduce.matches) { yaw=targetYaw=baseYaw;pitch=targetPitch=basePitch;time=0; }
    draw();
    if(!reduce.matches&&visible&&!document.hidden&&!lost) frame=requestAnimationFrame(animate);
  }
  // The object never auto-rotates. Small pointer parallax demonstrates depth.
  figure.addEventListener("pointermove",e=>{
    if(reduce.matches||!hover.matches) return;
    const rect=figure.getBoundingClientRect();
    targetYaw=baseYaw+(e.clientX-rect.left-rect.width/2)/rect.width*.32;
    targetPitch=basePitch-(e.clientY-rect.top-rect.height/2)/rect.height*.20;
  });
  figure.addEventListener("pointerleave",()=>{ targetYaw=baseYaw; targetPitch=basePitch; });
  reduce.addEventListener("change",sync);
  document.addEventListener("visibilitychange",sync);
  new ResizeObserver(()=>draw()).observe(figure);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();},{rootMargin:"80px"}).observe(figure);
  canvas.addEventListener("webglcontextlost",e=>{
    e.preventDefault();lost=true;
    if(frame) cancelAnimationFrame(frame);
    canvas.hidden=true;poster.hidden=false;
  });
  // Only hide the static preview after the renderer has rendered successfully.
  canvas.hidden=false;
  if(draw()&&gl.getError()===gl.NO_ERROR) {
    poster.hidden=true;
    figure.dataset.rendered="true";
    sync();
  } else { canvas.hidden=true;poster.hidden=false;lost=true; }
}
