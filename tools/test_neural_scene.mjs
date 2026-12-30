// Browser-independent smoke test of the compiled scene's control flow.
// This deliberately mocks the WebGL driver; it does not test GPU shader output.
import assert from "node:assert/strict";
import { readdir } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";

const directory=resolve("dist/_astro");
const file=(await readdir(directory)).find(n=>n.startsWith("NeuralFigure.astro_")&&n.endsWith(".js"));
assert(file,"Run npm run build first.");
const angles=[],pulseFrames=[],draws=[];
const noop=()=>{};
let currentProgram=0,programId=0;
const gl={
  VERTEX_SHADER:1,FRAGMENT_SHADER:2,COMPILE_STATUS:3,LINK_STATUS:4,ARRAY_BUFFER:5,ELEMENT_ARRAY_BUFFER:6,
  STATIC_DRAW:7,DYNAMIC_DRAW:8,DEPTH_TEST:9,LEQUAL:10,BLEND:11,COLOR_BUFFER_BIT:16,DEPTH_BUFFER_BIT:32,
  TRIANGLES:12,UNSIGNED_SHORT:13,FLOAT:14,POLYGON_OFFSET_FILL:15,SRC_ALPHA:16,ONE:17,
  ONE_MINUS_SRC_ALPHA:18,LINES:19,POINTS:20,NO_ERROR:0,
  createShader:()=>({}),shaderSource:noop,compileShader:noop,getShaderParameter:()=>true,deleteShader:noop,
  createProgram:()=>({id:++programId}),attachShader:noop,linkProgram:noop,getProgramParameter:()=>true,deleteProgram:noop,
  createBuffer:()=>({}),bindBuffer:noop,bufferData:(_target,data,usage)=>{if(usage===8)pulseFrames.push(Array.from(data.slice(0,80)));},
  getUniformLocation:(_p,name)=>name,uniform2f:(n,a,b)=>{if(n==="uAngles")angles.push([a,b]);},
  uniform1f:noop,getAttribLocation:(_p,n)=>({aPosition:0,aNormal:1,aColor:2,aAlpha:1,aSize:3}[n]??-1),
  enableVertexAttribArray:noop,vertexAttribPointer:noop,disableVertexAttribArray:noop,
  clearColor:noop,enable:noop,disable:noop,depthFunc:noop,viewport:noop,depthMask:noop,clear:noop,
  useProgram:p=>{currentProgram=p.id;},polygonOffset:noop,blendFuncSeparate:noop,
  drawElements:(_mode,count)=>{assert.equal(currentProgram,1);assert.equal(count,41928*3);draws.push("mesh");},
  drawArrays:(_mode,_start,count)=>{assert.equal(currentProgram,2);assert(count>0);draws.push("lights");},getError:()=>0
};
const handlers=new Map(),canvasHandlers=new Map(),documentHandlers=new Map(),motionHandlers=new Map(),queued=new Map();
const poster={hidden:false};
const canvas={hidden:true,clientWidth:640,clientHeight:560,width:0,height:0,getContext:()=>gl,
  addEventListener:(n,fn)=>canvasHandlers.set(n,fn)};
const figure={dataset:{},querySelector:s=>s==="canvas"?canvas:poster,
  addEventListener:(n,fn)=>handlers.set(n,fn),
  getBoundingClientRect:()=>({left:0,top:0,width:640,height:560})};
const motion={matches:false,addEventListener:(n,fn)=>motionHandlers.set(n,fn)};
let requestId=0;
globalThis.document={hidden:false,querySelector:()=>figure,querySelectorAll:()=>[],addEventListener:(n,fn)=>documentHandlers.set(n,fn)};
globalThis.window={devicePixelRatio:1,matchMedia:s=>s.includes("reduced-motion")?motion:{matches:true}};
globalThis.requestAnimationFrame=fn=>{queued.set(++requestId,fn);return requestId;};
globalThis.cancelAnimationFrame=id=>queued.delete(id);
globalThis.ResizeObserver=class{observe(){}};
globalThis.IntersectionObserver=class{observe(){}};
function tick(t) {const frames=[...queued.values()];queued.clear();for(const fn of frames)fn(t);}
await import(pathToFileURL(resolve(directory,file)).href);
assert.equal(figure.dataset.rendered,"true");
assert.equal(canvas.hidden,false);assert.equal(poster.hidden,true);
const start=angles.at(-1);
tick(1000);tick(1016);tick(1032);
assert.deepEqual(angles.at(-1),start,"Brain must not spin by itself");
assert.notDeepEqual(pulseFrames.at(-1),pulseFrames[0],"Synaptic signals must move");
handlers.get("pointermove")({clientX:635,clientY:15});tick(1048);tick(1064);
assert.notDeepEqual(angles.at(-1),start,"Pointer input should alter perspective");
motion.matches=true;motionHandlers.get("change")({});
assert.deepEqual(angles.at(-1),start,"Reduced motion should restore the stable view");
assert.equal(queued.size,0);
canvasHandlers.get("webglcontextlost")({preventDefault:noop});
assert.equal(canvas.hidden,true);assert.equal(poster.hidden,false);
assert(draws.length>8);
console.log("PASS: compiled scene initializes, draws all passes, signals move without automatic rotation, pointer parallax responds, reduced motion and context-loss fallback work (mock WebGL).");
