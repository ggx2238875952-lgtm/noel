let hills = null;
// One draw call for the conifer, glass ornaments, tinsel and the orbiting light trails.
const palettes = [
  [
    "#07716a",
    "#12bf95",
    "#fff3bd",
    "#ff982d",
    "#ff3928",
    "#fffbd9",
    "#ffc054",
    "#ffe3ac",
  ],
  [
    "#1258ad",
    "#00b9ff",
    "#e6ffff",
    "#489dff",
    "#6964ff",
    "#ffffff",
    "#62edff",
    "#cbfaff",
  ],
  [
    "#6d227c",
    "#c0499d",
    "#fff2f8",
    "#ff72ce",
    "#fe2953",
    "#fff9dc",
    "#ffa4ce",
    "#ffd6ed",
  ],
];
const points = $("lights"),
  gl = points.getContext("webgl", {
    alpha: true,
    preserveDrawingBuffer: false,
    antialias: false,
  });
let cloud,
  colors,
  angle = 0,
  spin = 0,
  shine = 0,
  count = 0,
  program,
  soft;
function setupGL() {
  if (!gl) {
    soft = points.getContext("2d");
    return;
  }
  function shader(type, code) {
    let sh = gl.createShader(type);
    gl.shaderSource(sh, code);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS))
      throw Error(gl.getShaderInfoLog(sh));
    return sh;
  }
  hills = null;
  program = gl.createProgram();
  gl.attachShader(
    program,
    shader(
      gl.VERTEX_SHADER,
      `
 attribute vec4 shape; attribute vec4 params;
 uniform vec4 orbitCam; uniform vec3 morph; uniform vec4 view; uniform vec4 clock; uniform vec2 pivot; uniform vec3 palette[7];
 varying vec4 light; varying float kind;
 void main(){
  float t=clock.x, a=shape.x+clock.y+params.w*t;
  float x=sin(a)*shape.z,z=cos(a)*shape.z,y=shape.y-.5;
  float depth=z*orbitCam.x-y*orbitCam.y;
  float screenY=y*orbitCam.x+z*orbitCam.y;
  float side=cos(a)*orbitCam.x+.38*orbitCam.y;
  // The underside receives reflected light at negative elevations.
  float bounce=smoothstep(.0,.55,-orbitCam.y)*smoothstep(.54,.93,shape.y);
  side=max(side,bounce*.64-.3);
  float scale=orbitCam.z/(1.-depth*.48);
  vec2 p=pivot+(vec2(x,screenY)*scale+vec2(0.,orbitCam.w))*view.z;
  float seed=fract(params.x*127.17+shape.x*43.3+shape.y*31.17);
  float id=fract(params.x*32.17+shape.y*13.71);
  float rad=fract(shape.x*52.32+params.x*12.43);
  float heart=morph.y;
  if(morph.x>0.){
   float orbit=rad*7.+floor(id*4.)*1.570796+seed*.56-t*1.5;
   vec2 galaxy=vec2(cos(orbit)*rad*min(.78,view.x/view.z*.52),sin(orbit)*rad*.31+(id-.5)*.08);
   galaxy.y-=galaxy.x*.32;
   float phi=id*6.283185;
   float f=.026*(.95+.085*seed-.82*pow(rad,5.))*(1.+.047*sin(t*5.));
   vec2 love=vec2(16.*sin(phi)*sin(phi)*sin(phi),-13.*cos(phi)+5.*cos(2.*phi)+2.*cos(3.*phi)+cos(4.*phi)-2.)*f;
   love.x+=(seed-.5)*.065*(1.-pow(rad,8.));love+=vec2(sin(t*2.+id*80.),cos(t*2.+rad*30.))*.007;
   p=mix(p,pivot+view.z*mix(galaxy,love,heart),smoothstep(seed*.33,.66+seed*.34,morph.x));
  }
  float tw=.5+.5*sin(params.x*34.+t*(1.6+params.x*3.6));
  float wave=pow(max(0.,cos(6.28*(shape.y+clock.z))),18.)*clock.w;
  float brightness=params.y*mix(.105+1.02*smoothstep(-.46,.60,side),.75,morph.x)*(.65+.6*tw+1.2*wave);
  kind=params.z;
  if(kind>2.5)brightness*=.11+pow(tw,10.);
  gl_Position=vec4(p/view.xy*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
  gl_PointSize=max(1.,shape.w*view.w*mix(scale,1.,morph.x)*(1.+.32*wave));
  vec3 tint=palette[int(floor(params.x*7.))];
  tint=mix(tint,mix(vec3(1.,.15,.29),vec3(1.,.77,.45),seed*seed),heart);
  light=vec4(tint,brightness*(1.-morph.x*.42));
 }`,
    ),
  );
  gl.attachShader(
    program,
    shader(
      gl.FRAGMENT_SHADER,
      `
 precision mediump float;
 varying vec4 light; varying float kind;
 void main(){
  vec2 p=gl_PointCoord*2.-1.;float r=length(p); if(r>1.)discard;
  vec3 rgb=light.rgb;float v;
  if(kind<.5) v=1.-smoothstep(.1,1.,r);
  else if(kind<1.5){v=exp(-r*4.)*.43+exp(-r*r*65.)*1.3;rgb+=vec3(.32)*exp(-r*r*170.);}
  else if(kind<2.5){
   vec3 norm=vec3(p,sqrt(max(0.,1.-r*r)));
   float diffuse=dot(norm,normalize(vec3(-.6,-.9,.55)));
   rgb=rgb*(.32+.68*max(0.,diffuse)+.43*pow(r,6.))+vec3(.95,.88,.69)*pow(max(0.,dot(norm,normalize(vec3(-.42,-.55,.9)))),38.);
   v=1.-smoothstep(.85,1.,r);
  }else{
   v=exp(-abs(p.x*p.y)*160.)*pow(1.-r,1.9)+.4*exp(-r*5.);
  }
  gl_FragColor=vec4(rgb,min(1.,v*light.a));
 }`,
    ),
  );
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS))
    throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.enable(gl.BLEND);
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE, gl.ONE, gl.ONE);
  program.buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, program.buf);
  for (let [key, off] of [
    ["shape", 0],
    ["params", 16],
  ]) {
    let pos = gl.getAttribLocation(program, key);
    program[key] = pos;
    gl.enableVertexAttribArray(pos);
    gl.vertexAttribPointer(pos, 4, gl.FLOAT, false, 32, off);
  }
  for (let u of ["view", "clock", "pivot", "palette", "morph", "orbitCam"])
    program[u] = gl.getUniformLocation(program, u);
}
setupGL();
points.addEventListener("webglcontextlost", (e) => e.preventDefault());
points.addEventListener("webglcontextrestored", () => {
  setupGL();
  grow();
});
function grow() {
  let a = rng(829),
    v = [],
    pal = palettes[mode];
  document.body.style.setProperty("--gold", pal[7]);
  colors = pal
    .slice(0, 7)
    .flatMap((x) =>
      x.match(/[\da-f]{2}/gi).map((ch) => parseInt(ch, 16) / 255),
    );
  function pt(theta, h, r, d, color, b = 1, type = 0, speed = 0) {
    v.push(theta, h, r, d, (color + a() * 0.999) / 7, b, type, speed);
  }
  // Curved limbs and sprays of needles. Each branch carries its own lights.
  for (let tier = 0; tier < 17; tier++) {
    let h = 0.04 + tier * 0.051,
      len = 0.019 + pow(h, 1.12) * 0.353,
      branches = 9 + tier;
    for (let j = 0; j < branches; j++) {
      let a0 = ((j + a() * 0.52) * tau) / branches + tier * 2.4,
        l = len * (0.83 + a() * 0.28),
        tilt = a() * 0.038;
      for (let m = 0; m < 180; m++) {
        let f = sqrt(a()),
          r = l * f,
          th = a0 + (a() - 0.5) * (0.49 - 0.24 * f),
          u =
            h +
            f * (0.125 + tilt) -
            f * f * 0.044 -
            (1 - f) * a() * 0.092 -
            a() * 0.031;
        pt(th, u, r, 1 + a() * 3, a() < 0.82 ? 0 : 1, 0.16 + 0.35 * f);
        if (m % 7 === 0)
          pt(
            th,
            u,
            r,
            2 + a() * 5,
            [2, 3, 1, 6, 3, 0, 4][(m % 13) % 7],
            0.35 + a() * 0.53,
            0,
          );
        if (m % 25 === 0)
          pt(th, u, r, 7 + a() * 14, a() < 0.5 ? 2 : 3, 0.51, 1);
      }
      let h1 = h + 0.063 + tilt;
      if (a() < 0.65) {
        let col = a() < 0.53 ? 4 : 6,
          sz = (6 + 11 * a()) * (0.5 + h * 0.73);
        pt(a0, h1, l, sz * 3, col, 0.54, 1);
        pt(a0, h1, l, sz, col, 1.45, 2);
      }
      pt(a0, h1, l, 21 + a() * 52, a() < 0.5 ? 5 : 6, 1.35, 3);
    }
  }
  // Spirals: a luminous core, following thread, surrounding spray.
  for (let j = 0; j < 8000; j++) {
    let f = a(),
      p = f * 24.5 + 1.12,
      r = 0.023 + pow(f, 1.05) * 0.38,
      loose = j % 4 === 0;
    let width = loose ? 0.038 : 0.0035,
      u = 0.025 + f * 0.916 + (a() - 0.5) * width;
    pt(
      p,
      u,
      r + (a() - 0.5) * width,
      1 + a() * (loose ? 5 : 2.6),
      j % 3 ? 6 : 2,
      0.87,
    );
    if (j % 4 === 0) pt(p, u + 0.015, r + 0.006, 2, 3, 0.9);
    if (j % 11 === 0) pt(p, u, r, 14 + a() * 18, 6, 0.58, 1);
    if (j % 48 === 0) pt(p, u, r, 32 + a() * 66, 5, 1.4, 3);
  }
  for (let j = 0; j < 1650; j++) {
    let u = a(),
      p = tau * a(),
      r = 0.06 + 0.39 * u + pow(a(), 3) * 0.24;
    pt(
      p,
      u,
      r,
      a() * 3 + 0.6,
      j % 2 ? 6 : 2,
      0.37 + a() * 0.62,
      0,
      0.08 + a() * 0.15,
    );
  }
  // A skirt of low evergreen branches and beadwork closes the last tier from below.
  for (let j = 0; j < 11500; j++) {
    const phi = tau * a(),
      r = sqrt(a()) * (0.32 + 0.025 * cos(phi * 22)),
      h = 0.928 + 0.061 * a() - 0.042 * r;
    pt(phi, h, r, 1.35 + 2 * a(), j % 4 ? 0 : 1, 0.5);
    if (j % 8 === 0) pt(phi, h, r, 1 + 3 * a(), j % 3 ? 6 : 2, 0.79);
    if (j % 55 === 0) pt(phi, h, r, 14, 3, 0.51, 1);
    if (j % 14 === 0)
      pt(phi, 0.952 + 0.015 * cos(phi * 12), 0.348, 1.8, 6, 0.86);
  }
  cloud = new Float32Array(v);
  count = v.length / 8;
  if (gl) {
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, program.buf);
    gl.bufferData(gl.ARRAY_BUFFER, cloud, gl.STATIC_DRAW);
    gl.uniform3fv(program.palette, colors);
    buildHills();
  }
}
function tree(t) {
  const u = (Y + F) / 2;
  if (gl) {
    gl.viewport(0, 0, points.width, points.height);
    gl.clear(gl.COLOR_BUFFER_BIT);
    drawHills(t);
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, program.buf);
    gl.vertexAttribPointer(program.shape, 4, gl.FLOAT, false, 32, 0);
    gl.vertexAttribPointer(program.params, 4, gl.FLOAT, false, 32, 16);
    gl.uniform4f(program.orbitCam, cam.co, cam.si, cam.zoom, cam.shift);
    gl.uniform3f(program.morph, scatter, love, 0);
    gl.uniform4f(program.view, W, H, L, (D * L) / 630);
    gl.uniform2f(program.pivot, C, u);
    gl.uniform4f(program.clock, t, angle, t * 0.42, min(1, shine));
    gl.drawArrays(gl.POINTS, 0, count);
  } else {
    soft.setTransform(D, 0, 0, D, 0, 0);
    soft.clearRect(0, 0, W, H);
    soft.globalCompositeOperation = "lighter";
    for (let i = 0; i < cloud.length; i += 24) {
      let p = cloud[i] + angle + cloud[i + 7] * t,
        r = cloud[i + 2],
        z = cos(p) * r,
        dy = cloud[i + 1] - 0.5,
        scale = (L * cam.zoom) / (1 - (z * cam.co - dy * cam.si) * 0.48),
        d = (cloud[i + 3] * scale) / 630;
      let x = C + sin(p) * r * scale,
        y = u + cam.shift * L + (dy * cam.co + z * cam.si) * scale;
      soft.fillStyle = palettes[mode][Math.floor(cloud[i + 4] * 7)];
      soft.globalAlpha = min(
        1,
        cloud[i + 5] *
          (0.11 +
            0.89 *
              min(1, max(0, (cos(p) * cam.co + 0.38 * cam.si + 0.44) / 1.06))),
      );
      if (cloud[i + 6] === 1 || cloud[i + 6] === 3) {
        if (scatter < 0.1) bloom(soft, x, y, d * 0.36, soft.fillStyle + "77");
      } else {
        if (scatter > 0) {
          let id = (cloud[i + 4] * 32.17 + cloud[i + 1] * 13.71) % 1,
            rad = Math.abs((cloud[i] * 52.32 + cloud[i + 4] * 12.43) % 1);
          let phi = tau * id,
            rot =
              rad * 7 +
              (Math.floor(id * 4) * PI) / 2 -
              t * 1.5 +
              cloud[i + 4] * 0.6;
          let amp = 0.026 * (1 - 0.82 * pow(rad, 5)) * (1 + 0.047 * sin(t * 5)),
            ox = cos(rot) * rad * min(0.78, (W / L) * 0.52);
          let hx = 16 * pow(sin(phi), 3) * amp + (cloud[i + 4] - 0.5) * 0.039;
          let hy =
            (-13 * cos(phi) +
              5 * cos(2 * phi) +
              2 * cos(3 * phi) +
              cos(4 * phi) -
              2) *
            amp;
          x += (C + L * ((1 - love) * ox + love * hx) - x) * scatter;
          y +=
            (u +
              L *
                ((1 - love) * (sin(rot) * rad * 0.31 - ox * 0.32) + love * hy) -
              y) *
            scatter;
          if (love > 0.5) soft.fillStyle = id > 0.53 ? "#ff535f" : "#ff955a";
        }
        if (cloud[i + 6] === 2) {
          soft.beginPath();
          soft.arc(x, y, d * 0.46, 0, tau);
          soft.fill();
        } else soft.fillRect(x - d * 0.5, y - d * 0.5, d, d);
      }
    }
  }
}

// A travelling wave field, sampled in depth. Bright filaments run along its crests.
function buildHills() {
  if (hills) return;
  hills = gl.createProgram();
  function add(type, src) {
    let obj = gl.createShader(type);
    gl.shaderSource(obj, src);
    gl.compileShader(obj);
    if (!gl.getShaderParameter(obj, gl.COMPILE_STATUS))
      throw Error(gl.getShaderInfoLog(obj));
    gl.attachShader(hills, obj);
  }
  add(
    gl.VERTEX_SHADER,
    `
 attribute vec4 seed;
 uniform vec4 display;
 uniform vec3 tint;
 varying vec4 glow;
 void main(){
   float t=display.x,x=seed.x,z=seed.y,id=seed.z,b=seed.w;
   float u=x*8.5+z*2.3;
   float k=sin(3.3*u+sin(u*2.+t*.26)*1.5-t*.38)*.5+.5;
   float rim=smoothstep(.04,.52,abs(x-.53));
   float ridge=(.058+.19*rim)*(.6+.28*sin(u*1.6+t*.27)+.32*k+.052*sin(u*7.7-t*.53));
   float y=display.w-ridge*(1.-z)+.1*z*z+.025*sin(13.*x+z*6.+t*.59);
   float line=pow(.5+.5*cos(45.*z),18.);
   float pulse=pow(.5+.5*sin(19.*x+z*6.-t*1.65),5.);
   float scale=.56+id*.81;
   vec3 color=mix(tint,vec3(.74,1.,1.),id*.31+pulse*.27);
   float intensity=(.12+.53*line+pulse*.32)*scale;
   if(b>.84){
     float rise=fract(id+t*(.045+.09*fract(b*342.)));
     y-=rise*rise*.24;x+=sin(t*.7+id*21.)*rise*.05;
     intensity=sin(rise*3.14159)*(.38+.45*sin(b*500.+t*1.7));
     scale=.65+fract(id*716.)*2.4;
     color=mix(color,vec3(1.,.61,.16),step(.943,b));
   }
   if(b<.06){color=mix(color,vec3(1.,.63,.23),.86);intensity*=1.55;}
   if(b>.64&&b<.84){
    y=2.*display.w-y+.014*sin(id*738.+t*2.);
    x+=.025*sin(240.*y+t+id*6.);
    intensity*=.66;scale*=1.3;
   }
   glow=vec4(color,intensity*(.22+.78*rim));
   gl_Position=vec4(x*2.-1.,1.-y*2.,0.,1.);
   gl_PointSize=max(1.,scale*display.y);
 }`,
  );
  add(
    gl.FRAGMENT_SHADER,
    `
 precision mediump float; varying vec4 glow;
 void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(glow.rgb,glow.a*(1.-smoothstep(.07,.5,d)));}`,
  );
  gl.linkProgram(hills);
  if (!gl.getProgramParameter(hills, gl.LINK_STATUS))
    throw Error(gl.getProgramInfoLog(hills));
  hills.buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, hills.buf);
  let data = [],
    a = rng(24);
  for (let j = 0; j < 136; j++)
    for (let i = 0; i < 870; i++)
      data.push((i + a() * 0.8) / 870, (j + a() * 0.42) / 136, a(), a());
  hills.count = data.length / 4;
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
  hills.seed = gl.getAttribLocation(hills, "seed");
  hills.screen = gl.getUniformLocation(hills, "display");
  hills.tint = gl.getUniformLocation(hills, "tint");
}
function drawHills(t) {
  gl.useProgram(hills);
  gl.bindBuffer(gl.ARRAY_BUFFER, hills.buf);
  gl.enableVertexAttribArray(hills.seed);
  gl.vertexAttribPointer(hills.seed, 4, gl.FLOAT, false, 16, 0);
  gl.uniform4f(
    hills.screen,
    t,
    D * max(0.83, Math.sqrt((W * H) / 600000)),
    W,
    F / H - 0.02,
  );
  gl.uniform3fv(
    hills.tint,
    [
      [0.035, 0.78, 1],
      [0.23, 0.48, 1],
      [0.94, 0.32, 0.92],
    ][mode],
  );
  gl.drawArrays(gl.POINTS, 0, hills.count);
}
