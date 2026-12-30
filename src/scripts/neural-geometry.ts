// Original spatial neuron network. These are stylized neural cells and
// signal paths, not a biological simulation or a rotating brain.
export type V3 = [number, number, number];
export type RGB = [number, number, number];
export type Cell = { id: number; p: V3; radius: number; color: RGB; phase: number };
export type Fiber = {
  points: V3[]; color: RGB; width: number; alpha: number; phase: number;
  order?: number; type: "axon" | "dendrite"; source: number; target: number; active: boolean;
};
export type Dust = { p: V3; color: RGB; radius: number; phase: number };
export const CYAN: RGB=[75,223,255], BLUE: RGB=[53,123,255], MINT: RGB=[66,255,179],
  ICE: RGB=[172,242,255], GOLD: RGB=[255,197,104];

const TAU=Math.PI*2;
const add=(a:V3,b:V3):V3=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
const sub=(a:V3,b:V3):V3=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const mul=(a:V3,s:number):V3=>[a[0]*s,a[1]*s,a[2]*s];
const norm=(a:V3):V3=>mul(a,1/(Math.hypot(...a)||1));
export const mixColor=(a:RGB,b:RGB,t:number):RGB=>a.map((v,i)=>Math.round(v+(b[i]-v)*t)) as RGB;
export function randomSource(seed=781245) {
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
}
function bezier(a:V3,b:V3,c:V3,d:V3,count=22):V3[] {
  return Array.from({length:count+1},(_,i)=>{
    if(i===0)return a;
    if(i===count)return d;
    const t=i/count,s=1-t;
    return [0,1,2].map(k=>s*s*s*a[k]+3*s*s*t*b[k]+3*s*t*t*c[k]+t*t*t*d[k]) as V3;
  });
}

export function makeNeuralGeometry(viewport?:[number,number]) {
  const rand=randomSource();
  const entries: Array<[V3,number,RGB]> = [
    [[-.95,.12,1.13],.355,CYAN],
    [[1.22,.80,.45],.250,MINT],
    [[1.05,-1.05,.76],.285,BLUE],
    [[-1.94,-.98,-.75],.180,BLUE],
    [[-.55,1.42,-.64],.176,BLUE],
    [[2.03,-.27,-1.55],.145,MINT],
    [[.30,-.10,-1.65],.172,CYAN],
    [[-2.05,.92,-1.64],.12,MINT],
    [[-.10,-1.67,-1.30],.14,MINT],
    [[1.57,1.58,-2.5],.105,CYAN],
    [[-1.38,-1.74,-2.8],.10,CYAN],
    [[.18,1.02,-2.90],.10,BLUE]
  ];
  // Anchor the composition in normalized screen space, then unproject the
  // somas to different depths. Branches and camera motion remain in 3D.
  if(viewport) {
    const [width,height]=viewport;
    const portrait=width<height;
    const anchors=portrait
      ? [[.12,.26],[.91,.71],[.84,.19],[.08,.78],[.35,.08],[.95,.46],
         [.09,.52],[.02,.06],[.50,.89],[.98,.04],[.04,.97],[.70,.96]]
      : [[.145,.42],[.845,.29],[.79,.755],[.25,.81],[.34,.12],[.97,.58],
         [.56,.86],[.025,.72],[.40,.96],[.97,.08],[.035,.12],[.635,.085]];
    entries.forEach(([p,r],i)=>{
      const [u,v]=anchors[i],z=p[2];
      const scale=Math.min(width/5.45,height/4.2)*6.8/(6.8-z);
      const x=(u-.5)*width/scale,y=(.5-v)*height/scale;
      const cp=Math.cos(BASE_CAMERA.pitch),sp=Math.sin(BASE_CAMERA.pitch);
      const cy=Math.cos(BASE_CAMERA.yaw),sy=Math.sin(BASE_CAMERA.yaw);
      const depth=cp*z-sp*y;
      entries[i][0]=[cy*x-sy*depth,cp*y+sp*z,sy*x+cy*depth];
      entries[i][1]=r*(portrait?1.16:.92);
    });
  }
  const cells:Cell[]=entries.map(([p,radius,color],id)=>({id,p,radius,color,phase:rand()}));
  const fibers:Fiber[]=[];
  const detail=randomSource(5621);
  // Organic branching dendrites, with two asymmetric forks at each division.
  function branch(cell:Cell,start:V3,direction:V3,length:number,width:number,depth:number,alpha:number) {
    const dir=norm(direction);
    const perpendicular=norm([-dir[1],dir[0],(rand()-.5)*.46]);
    const end=add(start,mul(dir,length));
    const curve=bezier(start,
      add(add(start,mul(dir,length*.30)),mul(perpendicular,(rand()-.5)*length*.45)),
      add(add(start,mul(dir,length*.72)),mul(perpendicular,(rand()-.5)*length*.43)),
      end,10+depth*3);
    // Irregular bends are fixed in world space. Forks inherit the displaced junction.
    const order=(cell.id<3?2:1)-depth;
    const phase=detail()*TAU;
    for(let i=1;i<curve.length-1;i++) {
      const t=i/(curve.length-1);
      const offset=Math.sin(Math.PI*t)*length*(.034*Math.sin(t*11+phase)+.021*(detail()-.5));
      curve[i]=add(curve[i],mul(perpendicular,offset));
    }
    fibers.push({order,points:curve,color:mixColor(cell.color,ICE,.12+rand()*.28),width,alpha,
      type:"dendrite",source:cell.id,target:-1,phase:rand(),active:depth===2&&rand()>.49});
    if(depth===0) return;
    const angle=Math.atan2(dir[1],dir[0]);
    for(const side of [-1,1]) {
      const a=angle+side*(.32+rand()*.88);
      const childDir:V3=[Math.cos(a),Math.sin(a),dir[2]+(rand()-.5)*.73];
      branch(cell,side<0?curve[Math.floor(curve.length*.70)]:end,childDir,length*(.42+rand()*.24),width*.52,depth-1,alpha*.76);
    }
  }
  for(const cell of cells) {
    const major=cell.id<3, count=major?9:cell.id<7?7:5;
    for(let i=0;i<count;i++) {
      const a=i*TAU/count+(rand()-.5)*.37+cell.phase;
      const dir:V3=norm([Math.cos(a),Math.sin(a),(rand()-.5)*.92]);
      const root=add(cell.p,mul(dir,cell.radius*.54));
      const length=((major?.55:.38)+rand()*(major?.42:.32))*(viewport?1.35:1);
      branch(cell,root,dir,length,major?.028:.017,major?2:1,major?.78:.48);
    }
  }
  // Connections deliberately span the visible field; firing pulses travel
  // along them, ending at a neighbouring soma. Avoid geometric orbit paths.
  const links=[
    [0,1],[0,2],[0,3],[4,0],[7,0],[1,2],[1,5],[1,9],[2,5],[2,8],
    [3,8],[3,6],[4,1],[6,1],[6,2],[7,4],[8,10],[11,4],[11,9],[6,11]
  ];
  links.forEach(([a,b],i)=>{
    const start=cells[a],end=cells[b];
    const dir=norm(sub(end.p,start.p));
    const p0=add(start.p,mul(dir,start.radius*.52));
    const p3=add(end.p,mul(dir,-end.radius*.52));
    const delta=sub(p3,p0);
    const perpendicular=norm([-delta[1],delta[0],(rand()-.5)*.7]);
    const bend=(i%2?1:-1)*(.26+rand()*.65);
    const p1=add(add(p0,mul(delta,.30)),add(mul(perpendicular,bend),[0,0,(rand()-.5)*.80]));
    const p2=add(add(p0,mul(delta,.72)),add(mul(perpendicular,bend*.73),[0,0,(rand()-.5)*.62]));
    const color=i%5===0?GOLD:mixColor(start.color,end.color,.35);
    fibers.push({points:bezier(p0,p1,p2,p3,36),color,width:a<3||b<3?.024:.012,
      alpha:a<3||b<3?.58:.36,type:"axon",source:a,target:b,phase:rand(),active:true});
  });
  const dust:Dust[]=Array.from({length:130},(_,i)=>{
    const ratio=viewport?viewport[0]/viewport[1]:1.3;
    const p:V3=[(rand()-.5)*Math.max(5.65,5*ratio),(rand()-.5)*Math.max(4.7,6/ratio),-3.9+rand()*5.1];
    return {p,color:i%7===0?MINT:i%4===0?ICE:BLUE,radius:.004+rand()*.013,phase:rand()};
  });
  return {cells,fibers,dust};
}
export type NeuralGeometry=ReturnType<typeof makeNeuralGeometry>;

// True z-dependent perspective; near and far cells shift differently when
// the camera changes, and foreground neurites can occlude distant objects.
export type Camera={yaw:number;pitch:number;x:number;y:number};
export type ScreenPoint={x:number;y:number;z:number;scale:number};
export function project(p:V3,width:number,height:number,camera:Camera):ScreenPoint {
  const c=Math.cos(camera.yaw),s=Math.sin(camera.yaw);
  const x=c*p[0]+s*p[2],z0=-s*p[0]+c*p[2];
  const a=Math.cos(camera.pitch),b=Math.sin(camera.pitch);
  const y=a*p[1]-b*z0,z=b*p[1]+a*z0;
  const d=6.8-z;
  const scale=Math.min(width/5.45,height/4.2)*6.8/d;
  return {x:width*.50+(x-camera.x)*scale,y:height*.50-(y-camera.y)*scale,z,scale};
}
export const BASE_CAMERA:Camera={yaw:-.08,pitch:.035,x:0,y:0};
export function pathPoint(points:ScreenPoint[],t:number):ScreenPoint {
  const v=Math.max(0,Math.min(1,t))*(points.length-1),i=Math.min(points.length-2,Math.floor(v)),k=v-i;
  const a=points[i],b=points[i+1];
  return {x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k,z:a.z+(b.z-a.z)*k,scale:a.scale+(b.scale-a.scale)*k};
}

// Propagate over the actual 3D paths. Arrival times stay stable as the
// viewer moves, even when a connection is foreshortened by perspective.
export function planFiringWave(network:NeuralGeometry,origin:number) {
  const arrivals=network.cells.map(c=>c.id===origin?0:Infinity);
  const routes=network.fibers.flatMap((fiber,index)=>{
    if(fiber.type!=="axon")return [];
    const length=fiber.points.reduce((sum,p,i,pts)=>
      i?sum+Math.hypot(...sub(p,pts[i-1])):sum,0);
    return [{index,a:fiber.source,b:fiber.target,duration:.30+.13*length}];
  });
  for(let hop=0;hop<network.cells.length;hop++) {
    let changed=false;
    for(const {a,b,duration} of routes) {
      if(arrivals[b]>arrivals[a]+duration) {arrivals[b]=arrivals[a]+duration;changed=true;}
      if(arrivals[a]>arrivals[b]+duration) {arrivals[a]=arrivals[b]+duration;changed=true;}
    }
    if(!changed)break;
  }
  const pulses=routes.map(({index,a,b,duration})=>{
    const reverse=arrivals[b]<arrivals[a];
    return {index,reverse,duration,start:arrivals[reverse?b:a],end:reverse?a:b};
  });
  // Portrait and ultrawide screens stretch the paths. Preserve relative
  // travel times while leaving room for the last cell's dendrites to fire.
  const finish=Math.max(...pulses.map(p=>p.start+p.duration));
  const rate=3.25/finish;
  for(const pulse of pulses) {
    pulse.start*=rate;
    pulse.duration*=rate;
  }
  return {arrivals:arrivals.map(t=>t*rate),pulses};
}
