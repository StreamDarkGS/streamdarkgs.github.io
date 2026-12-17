// Draw the sampled 3D map on demand. The static frame remains visible without WebGL.
(() => {
  const canvas = document.getElementById('cloud');
  const fallback = document.getElementById('fallback');
  const orbit = document.querySelector('.orbit');
  const gl = canvas.getContext('webgl', {alpha:true,antialias:false,premultipliedAlpha:true});
  if (!gl || !window.roomData) { canvas.hidden = true; return; }

  const points = Uint8Array.from(atob(window.roomData), c => c.charCodeAt(0));
  delete window.roomData;
  const program = gl.createProgram();
  function shader(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program,shader);
  }
  shader(gl.VERTEX_SHADER,`
    attribute vec4 samplePoint;
    uniform vec2 angles, scale;
    uniform float size;
    varying vec4 color;
    float hash(vec2 p) {
      return fract(sin(dot(p,vec2(12.9898,78.233)))*25434.536);
    }
    void main(){
      vec3 p = samplePoint.xyz;
      float seed = hash(p.xy);
      float spark = hash(p.yz);
      float noise = hash(p.zx);
      float mist = step(.925,noise);
      p += mist * (vec3(seed,spark,hash(p.xz))-.5)*(.08+1.25*pow(max(0.,noise-.925)/.075,3.));
      vec2 c=cos(angles), s=sin(angles);
      vec3 v = vec3(c.x*p.x-s.x*p.z,p.y,s.x*p.x+c.x*p.z);
      v.yz = mat2(c.y,s.y,-s.y,c.y)*v.yz;
      float perspective = 1.0/(1.0+v.z*.14);
      gl_Position=vec4(v.xy*scale*perspective,v.z*.5,1.);
      gl_PointSize = max(1.,size*perspective*(.68+1.1*seed*seed+step(.996,spark)));
      float light = samplePoint.w;
      vec3 blue = mix(vec3(.15,.42,1.),vec3(.17,.82,1.),smoothstep(-.82,.55,p.x));
      vec3 tint = mix(blue,vec3(.93,.96,1.),smoothstep(.26,.97,light)*.50);
      float edge=exp(-3.3*abs(p.y+.08))*.21;
      float glow=exp(-5.*length(p.xy-vec2(-.45,.12)));
      float gain = (.25+light+edge+.84*glow)*(.50+.78*spark);
      tint = mix(tint,vec3(1.,.76,.44),smoothstep(.24,.7,p.x-.27*p.y)*.96);
      tint += .20*smoothstep(.5,1.,spark);
      float alpha = mix(.86,.44,mist)*(.42+.58*seed);
      color = vec4(tint*gain,alpha);
    }`);
  shader(gl.FRAGMENT_SHADER,`
    precision mediump float;
    varying vec4 color;
    void main(){
      float opacity=1.-smoothstep(.17,.5,length(gl_PointCoord-.5));
      gl_FragColor=vec4(color.rgb,opacity*color.a);
    }`);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,points,gl.STATIC_DRAW);
  const attribute = gl.getAttribLocation(program,'samplePoint');
  gl.enableVertexAttribArray(attribute);
  gl.vertexAttribPointer(attribute,4,gl.SHORT,true,0,0);
  const angles = gl.getUniformLocation(program,'angles');
  const scale = gl.getUniformLocation(program,'scale');
  const size = gl.getUniformLocation(program,'size');
  gl.enable(gl.BLEND);
  gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  let yaw=0, pitch=0, drag, frame;
  function draw() {
    frame = null;
    const w=canvas.width, h=canvas.height;
    gl.viewport(0,0,w,h);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(angles,yaw,pitch);
    gl.uniform2f(scale,Math.min(1.02,1.34*h/w),-Math.min(1.02*w/h,1.34));
    gl.uniform1f(size,w/495);
    gl.drawArrays(gl.POINTS,0,points.length/8);
    fallback.hidden = true;
    orbit.hidden = false;
  }
  function update(x,y) {
    yaw=x;
    pitch=Math.max(-.95,Math.min(.95,y));
    frame ??= requestAnimationFrame(draw);
  }
  new ResizeObserver(() => {
    const ratio=Math.min(2.5,Math.max(1.5,devicePixelRatio));
    canvas.width=Math.round(canvas.clientWidth*ratio);
    canvas.height=Math.round(canvas.clientHeight*ratio);
    update(yaw,pitch);
  }).observe(canvas);
  canvas.onpointerdown = e => {
    if(!e.isPrimary || e.button!==0) return;
    canvas.setPointerCapture(e.pointerId);
    drag={x:e.clientX,y:e.clientY,yaw,pitch};
  };
  canvas.onpointermove = e => {
    if(!drag || !e.isPrimary) return;
    const delta=3/canvas.clientWidth;
    update(drag.yaw-(e.clientX-drag.x)*delta,drag.pitch-(e.clientY-drag.y)*delta);
  };
  canvas.onlostpointercapture = () => drag=null;
  canvas.onkeydown = e => {
    const keys={ArrowRight:[yaw-.1,pitch],ArrowLeft:[yaw+.1,pitch],ArrowUp:[yaw,pitch+.1],ArrowDown:[yaw,pitch-.1],Home:[0,0]};
    if (keys[e.key]) { e.preventDefault(); update(...keys[e.key]); }
  };
  document.getElementById('reset').onclick=()=>update(0,0);
  canvas.addEventListener('webglcontextlost',()=>{canvas.hidden=true;fallback.hidden=false;orbit.hidden=true});
})();
