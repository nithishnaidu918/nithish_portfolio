// Tests the compiled animation logic with instrumented Canvas 2D contexts.
// The independently rendered WebP is separately verified frame-by-frame.
import assert from "node:assert/strict";
import { readdir } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
const dir=resolve("dist/_astro"),file=(await readdir(dir)).find(n=>n.startsWith("NeuralFigure.astro_")&&n.endsWith(".js"));
assert(file,"Build the portfolio before running this check.");
const frames=[],handler=new Map(),queued=new Map(),docHandler=new Map();
let basePaints=0,fail=false,arcs=[],rafId=0,intersectionCallback;
let branches=[],cellCenters=[];
const noop=()=>{},gradient=()=>({addColorStop:noop});
function context(isLive) {
  return {
    setTransform:noop,clearRect:()=>{if(!isLive)basePaints++;},fillRect:noop,createLinearGradient:gradient,createRadialGradient:gradient,
    beginPath:noop,closePath:noop,moveTo:noop,lineTo:(x,y)=>{if(isLive&&branches.length<15)branches.push([x,y]);},quadraticCurveTo:(x,y)=>{if(isLive)cellCenters.push([x,y]);},fill:noop,stroke:noop,save:noop,restore:noop,clip:noop,
    arc:(x,y,r)=>{assert(Number.isFinite(x+y+r)&&r>=0);if(isLive)arcs.push([x,y,r]);},
    drawImage:()=>{if(fail)throw Error("Render failure");if(arcs.length)frames.push(arcs);arcs=[];branches=[];cellCenters=[];}
  };
}
const live=context(true),base=context(false);
const canvas={hidden:true,width:0,height:0,getContext:name=>{assert.equal(name,"2d");return live;}};
const backup={width:0,height:0,getContext:name=>{assert.equal(name,"2d");return base;}};
let tips=[],rings=[],lastArc;
const signals={...context(false),
  clearRect:()=>{tips=[];rings=[];},
  beginPath:()=>{lastArc=null;},
  arc:(x,y,r)=>{lastArc=[x,y,r];},
  fill:()=>{if(lastArc&&lastArc[2]>=2.35)tips.push(lastArc);},
  stroke:()=>{if(lastArc)rings.push(lastArc);}
};
const overlay={hidden:true,getContext:()=>signals};
const fallback={hidden:false};
const stage={getBoundingClientRect:()=>({left:0,top:0,width:690,height:590})};
const figure={dataset:{},querySelector:s=>s==="canvas"?canvas:s===".impulses"?overlay:s===".model-stage"?stage:fallback,
  addEventListener:(n,f)=>handler.set(n,f)};
const mediaHandlers=new Map(),motion={matches:false,addEventListener:(n,f)=>mediaHandlers.set(n,f)};
globalThis.document={hidden:false,querySelector:()=>figure,createElement:t=>{assert.equal(t,"canvas");return backup;},addEventListener:(n,f)=>docHandler.set(n,f)};
globalThis.window={devicePixelRatio:1.5,matchMedia:s=>s.includes("reduced-motion")?motion:{matches:true},addEventListener:(n,f)=>handler.set(n,f)};
globalThis.requestAnimationFrame=f=>{queued.set(++rafId,f);return rafId;};
globalThis.cancelAnimationFrame=id=>queued.delete(id);
globalThis.ResizeObserver=class{observe(){}};
globalThis.IntersectionObserver=class{constructor(fn){intersectionCallback=fn;}observe(){}};
const tick=t=>{const cbs=[...queued.values()];queued.clear();cbs.forEach(f=>f(t));};
await import(pathToFileURL(resolve(dir,file)).href);
assert.equal(figure.dataset.renderer,"canvas2d");assert.equal(canvas.hidden,false);assert.equal(fallback.hidden,true);
assert(!overlay.hidden&&tips.length>=3&&rings.length,"Show firing on the first frame");
const firstTip=tips[0];
const startCells=cellCenters,startBranches=branches;
tick(1000);tick(1030);tick(1060);tick(1090);
assert.notDeepEqual(frames.at(-1),frames[0],"The active signal positions must change over time.");
assert(startCells.length>0&&startBranches.length>0);
assert.notDeepEqual(cellCenters,startCells,"Cell filaments must move without user input");
assert.notDeepEqual(branches,startBranches,"Branches must move without user input");
assert.equal(basePaints,1,"Only the atmospheric backdrop stays cached");
globalThis.Element=class {};
assert(Math.hypot(tips[0][0]-firstTip[0],tips[0][1]-firstTip[1])>15,"An impulse travels along the axon while idle");
const beforeClick=tips.length;
handler.get("click")({clientX:110,clientY:250,detail:1});
tick(1105);tick(1115);
assert(tips.length>beforeClick,"A click should change the active pulse count.");
handler.get("pointermove")({clientX:680,clientY:10});tick(1120);tick(1150);
assert.equal(basePaints,1,"Pointer movement should reuse the atmospheric backdrop.");
intersectionCallback([{isIntersecting:false}]);assert.equal(queued.size,0);
intersectionCallback([{isIntersecting:true}]);assert(queued.size>0);
window.scrollY=800;handler.get("scroll")();tick(1180);tick(1210);
motion.matches=true;mediaHandlers.get("change")();tick(1230);tick(1260);tick(1290);
assert.equal(queued.size,0,"Reduced motion stops the animation.");
motion.matches=false;mediaHandlers.get("change")();
for(let ms=1320;ms<9600;ms+=60) {
  tick(ms);
  assert(tips.length>0,"No dead interval between waves at "+ms);
}
fail=true;tick(9700);assert(overlay.hidden&&canvas.hidden&&!fallback.hidden);assert.equal(queued.size,0);
console.log("PASS: Canvas 2D initializes; impulses visibly change positions; autonomous cell and branch motion, offscreen pause, reduced-motion handling and animated fallback work.");
