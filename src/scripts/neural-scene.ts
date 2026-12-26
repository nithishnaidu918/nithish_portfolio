// A rotating, perspective-projected torus-knot mesh. No external rendering library.
const vertexSource = `
  attribute vec3 position;
  attribute vec3 normal;
  attribute vec2 uv;
  uniform vec2 angles;
  uniform float aspect;
  varying vec3 vNormal;
  varying vec3 vPosition;
  varying vec2 vUv;

  vec3 rotate(vec3 p) {
    float c = cos(angles.x), s = sin(angles.x);
    p = vec3(c*p.x+s*p.z, p.y, -s*p.x+c*p.z);
    c = cos(angles.y); s = sin(angles.y);
    p = vec3(p.x, c*p.y-s*p.z, s*p.y+c*p.z);
    return vec3(.94*p.x+.342*p.y, -.342*p.x+.94*p.y, p.z);
  }
  void main() {
    vec3 p = rotate(position);
    float distance = 6.5-p.z;
    gl_Position = vec4(2.75*p.x/aspect, 2.75*p.y, 1.01*distance-.2, distance);
    vNormal = normalize(rotate(normal));
    vPosition = p;
    vUv = uv;
  }
`;

const fragmentSource = `
  precision mediump float;
  varying vec3 vNormal;
  varying vec3 vPosition;
  varying vec2 vUv;
  void main() {
    vec3 n = normalize(vNormal);
    vec3 view = normalize(vec3(0.,0.,6.5)-vPosition);
    vec3 light = normalize(vec3(-.65,.7,1.));
    vec3 rimLight = normalize(vec3(1.,-.3,-.5));
    float diffuse = max(dot(n,light),0.);
    float rim = pow(1.-max(dot(n,view),0.),2.1);
    float shine = pow(max(dot(n,normalize(light+view)),0.),26.);
    float colorMix = .5+.5*sin(18.8496*vUv.x + 1.1*sin(6.283*vUv.y));
    vec3 cyan = vec3(.048,.62,1.);
    vec3 violet = vec3(.58,.20,1.);
    vec3 pink = vec3(1.,.27,.66);
    vec3 base = mix(cyan,violet,smoothstep(.13,.87,colorMix));
    base = mix(base,pink,smoothstep(.82,1.,colorMix)*.35);
    float strand = pow(.5+.5*cos(vUv.y*6.283185*24.),9.);
    float seam = pow(.5+.5*cos(vUv.x*6.283185*90.),12.);
    vec3 col = base*(.22+.87*diffuse+.28*max(dot(n,rimLight),0.));
    col += base*(.45*rim+.43*strand+.13*seam);
    col += vec3(.78,.91,1.)*shine*.86;
    col += vec3(.35,.56,1.)*rim*.33;
    gl_FragColor = vec4(col,1.);
  }
`;

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function makeMesh() {
  const along = 220, around = 72;
  const vertices: number[] = [], indices: number[] = [];
  for (let i = 0; i <= along; i++) {
    const t = i * Math.PI * 2 / along;
    const c = Math.cos(2*t), s = Math.sin(2*t);
    const r = 1.32 + .53*Math.cos(3*t), dr = -1.59*Math.sin(3*t);
    const dx = dr*c-2*r*s, dy = dr*s+2*r*c, dz = 2.28*Math.cos(3*t);
    const flat = Math.hypot(dx,dy), length = Math.hypot(flat,dz);
    for (let j = 0; j <= around; j++) {
      const a = j*2*Math.PI/around+t;
      const ca = Math.cos(a), sa = Math.sin(a);
      const nx = ca*dy/flat + sa*dz*dx/(flat*length);
      const ny = -ca*dx/flat + sa*dz*dy/(flat*length);
      const nz = -sa*flat/length;
      const tube = .36 + .016*Math.cos(24*a);
      vertices.push(r*c+tube*nx, r*s+tube*ny, .76*Math.sin(3*t)+tube*nz,
                    nx, ny, nz, i/along, j/around);
      if (i < along && j < around) {
        const k = i*(around+1)+j;
        indices.push(k,k+around+1,k+1, k+1,k+around+1,k+around+2);
      }
    }
  }
  return { vertices:new Float32Array(vertices), indices:new Uint16Array(indices) };
}

export function mountNeuralScene(figure: HTMLElement) {
  const canvas = figure.querySelector("canvas")!;
  const poster = figure.querySelector<HTMLImageElement>(".model-fallback")!;
  const caption = figure.querySelector("figcaption")!;
  const pause = figure.querySelector<HTMLButtonElement>("[data-pause]")!;
  const reset = figure.querySelector<HTMLButtonElement>("[data-reset]")!;
  const gl = canvas.getContext("webgl", {alpha:true, antialias:true});
  if (!gl) return;
  const vertex = compile(gl,gl.VERTEX_SHADER,vertexSource);
  const fragment = compile(gl,gl.FRAGMENT_SHADER,fragmentSource);
  const program = gl.createProgram();
  if (!vertex || !fragment || !program) return;
  gl.attachShader(program,vertex); gl.attachShader(program,fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) return;
  gl.useProgram(program);
  const mesh = makeMesh();
  const vertexBuffer = gl.createBuffer(), elementBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
  gl.bufferData(gl.ARRAY_BUFFER,mesh.vertices,gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,elementBuffer);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,mesh.indices,gl.STATIC_DRAW);
  for (const [name,size,offset] of [["position",3,0],["normal",3,12],["uv",2,24]] as const) {
    const location = gl.getAttribLocation(program,name);
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location,size,gl.FLOAT,false,32,offset);
  }
  const angles = gl.getUniformLocation(program,"angles"), aspect = gl.getUniformLocation(program,"aspect");
  gl.clearColor(0,0,0,0);
  gl.enable(gl.DEPTH_TEST);
  gl.clearDepth(1);
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let yaw = -.15, pitch = .38, paused = reducedMotion.matches;
  let visible = true, frame = 0, last = 0, dragging = false;
  let previousX = 0, previousY = 0, unavailable = false;
  canvas.hidden = false;
  caption.hidden = false;
  poster.hidden = true;

  function draw() {
    if (unavailable) return;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(devicePixelRatio || 1, 1.6);
    const width = Math.round(w*dpr), height = Math.round(h*dpr);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width; canvas.height = height;
      gl!.viewport(0,0,width,height);
    }
    gl!.clear(gl!.COLOR_BUFFER_BIT | gl!.DEPTH_BUFFER_BIT);
    gl!.uniform2f(angles,yaw,pitch);
    gl!.uniform1f(aspect,width/height);
    gl!.drawElements(gl!.TRIANGLES,mesh.indices.length,gl!.UNSIGNED_SHORT,0);
  }
  function animate(now: number) {
    frame = 0;
    if (!visible || document.hidden || paused || unavailable) { last = 0; return; }
    if (last && !dragging) yaw += Math.min(now-last,50)*.00030;
    last = now;
    draw();
    frame = requestAnimationFrame(animate);
  }
  function sync() {
    pause.textContent = paused ? "Play rotation" : "Pause rotation";
    if (frame) cancelAnimationFrame(frame);
    frame = 0; last = 0;
    draw();
    if (!paused && visible && !document.hidden && !unavailable) frame = requestAnimationFrame(animate);
  }
  pause.addEventListener("click",() => { paused = !paused; sync(); });
  reset.addEventListener("click",() => { yaw = -.15; pitch = .38; draw(); });
  canvas.addEventListener("pointerdown",e => {
    if (e.button !== 0) return;
    dragging = true; previousX = e.clientX; previousY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove",e => {
    if (!dragging) return;
    yaw += (e.clientX-previousX)*.012;
    pitch = Math.max(-1.4,Math.min(1.4,pitch+(e.clientY-previousY)*.012));
    previousX = e.clientX; previousY = e.clientY;
    draw();
  });
  canvas.addEventListener("lostpointercapture",() => { dragging = false; });
  canvas.addEventListener("keydown",e => {
    switch (e.key) {
      case "ArrowLeft": yaw -= .15; break;
      case "ArrowRight": yaw += .15; break;
      case "ArrowUp": pitch = Math.max(-1.4,pitch-.15); break;
      case "ArrowDown": pitch = Math.min(1.4,pitch+.15); break;
      case "Home": yaw = -.15; pitch = .38; break;
      default: return;
    }
    e.preventDefault(); draw();
  });
  reducedMotion.addEventListener("change",e => { paused = e.matches; sync(); });
  document.addEventListener("visibilitychange",sync);
  new ResizeObserver(draw).observe(figure);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }).observe(figure);
  canvas.addEventListener("webglcontextlost",() => {
    unavailable = true; sync();
    canvas.hidden = true; caption.hidden = true; poster.hidden = false;
  });
  sync();
}

