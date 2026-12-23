/* Beauty coins card: big blurred flowers that open, close and breathe on the violet base.
   WebGL in two passes: the flowers at a small size (so there is no CSS blur and almost no work per frame),
   then one cheap pass that stretches them smoothly over the card. No visible grain:
   only a one-step dither the eye cannot see, so the gradients have no bands.
   Stops off screen and in a hidden tab. One still frame for prefers-reduced-motion, a picture without WebGL. */
window.__flower = (card) => {
  if (!card) return;

  const WIDTH = 176;           // flowers are drawn this many pixels across, then stretched
  const START = 3.75;          // seconds into the motion for the first frame (flowers half open)
  const PACE = 1.33;           // speed over the flowers' own periods below
  const BREATH = 5, DEPTH = .045; // on top of opening, petals grow and shrink: seconds, share of their size
  const PINK = [.90, .60, .88], LILAC = [.92, .74, .95], ORANGE = [.96, .60, .38], PEACH = [.98, .78, .67];
  const VIOLET = [.52, .43, .76], PLUM = [.40, .28, .55];

  /* Lengths are in card widths, angles in degrees (0 = right, 90 = down).
     flower: x, y, axis it faces, period in seconds, phase, petals
     petal: [closed angle, open angle, length, half width, softness, bend, inner colour, outer colour, opacity] */
  const FLOWERS = [
    { x: 1.0, y: .10, period: 23, phase: 2.1, petals: [
      [150, 118, .40, .105, .55, .10, PLUM, VIOLET, .85],
      [165, 178, .36, .090, .60, -.08, PLUM, PINK, .60],
    ] },
    { x: .60, y: .60, period: 19, phase: 0, petals: [
      [-100, -128, .50, .095, .34, -.10, PLUM, VIOLET, .95],
      [-84, -76, .56, .135, .36, .06, PINK, VIOLET, .95],
      [-72, -28, .50, .120, .42, .12, ORANGE, PINK, .92],
      [-112, -172, .50, .115, .40, -.14, PINK, LILAC, .85],
      [-60, 22, .44, .125, .46, .14, PINK, ORANGE, .95],
      [-125, -215, .36, .105, .50, -.10, ORANGE, PINK, .85],
      [-88, -98, .20, .055, .55, 0, ORANGE, PEACH, .95],
    ] },
    { x: .10, y: 1.02, period: 27, phase: 4.0, petals: [
      [-88, -112, .40, .110, .50, -.10, PINK, PINK, .85],
      [-74, -58, .44, .125, .45, .08, ORANGE, ORANGE, .95],
      [-62, -14, .42, .105, .55, .12, PINK, VIOLET, .85],
      [-78, -80, .20, .060, .60, 0, PINK, PEACH, .60],
    ] },
  ];
  const N = FLOWERS.reduce((n, f) => n + f.petals.length, 0);

  const VERT = "attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}";
  const FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 v;
uniform float ratio;        // height / width
uniform float textTop;      // where the copy starts, in card widths
uniform vec3 coin;          // the sign: centre x, y, radius
uniform vec4 place[${N}];   // root x, y, cos, sin
uniform vec4 shape[${N}];   // length, half width, softness, bend
uniform vec4 inner[${N}];   // colour, opacity
uniform vec3 outer[${N}];
vec3 base(float y){
  vec3 c=mix(vec3(.282,.204,.353),vec3(.408,.353,.498),smoothstep(0.,.32,y));
  c=mix(c,vec3(.435,.380,.518),smoothstep(.28,.60,y));
  return mix(c,vec3(.392,.349,.478),smoothstep(.62,1.,y));
}
void main(){
  vec2 p=vec2(v.x,v.y*ratio);
  vec3 c=base(v.y);
  for(int i=0;i<${N};i++){
    vec2 d=p-place[i].xy;
    vec2 q=vec2(dot(d,place[i].zw),dot(d,vec2(-place[i].w,place[i].z)));
    float u=q.x/shape[i].x;
    q.y-=shape[i].w*u*u*shape[i].x;
    float w=shape[i].y*mix(.30,1.,smoothstep(0.,.72,u));   // narrow at the root, full near the tip
    vec2 e=vec2((u-.52)/.50,q.y/w);
    float side=clamp(e.y*sign(shape[i].w+.001)*.5+.5,0.,1.);
    float s=shape[i].z*mix(.62,1.75,side);                 // one edge crisper than the other
    float a=1.-smoothstep(1.-s,1.+s,length(e));
    vec3 k=mix(inner[i].rgb,outer[i],smoothstep(.12,.85,u));
    k*=1.-.16*(1.-abs(e.y))*smoothstep(1.,.2,u);           // a soft fold along the petal
    c=mix(c,k,a*inner[i].a);
  }
  c=mix(c,base(v.y),.80*smoothstep(textTop-.34,textTop+.02,p.y)); // flowers melt into the violet before the copy
  float near=1.-smoothstep(coin.z*1.05,coin.z*1.95,distance(p,coin.xy));
  c=mix(c,base(v.y),.62*near);                             // and before the sign, so nothing turns grey there
  // Light is limited under the copy (white text stays above 4.5:1) and behind the sign (above 3:1)
  float cap=mix(.56,.215,1.-smoothstep(coin.z*1.2,coin.z*1.85,distance(p,coin.xy)));
  cap=mix(cap,.150,smoothstep(textTop-.30,textTop-.02,p.y));
  float L=dot(pow(c,vec3(2.2)),vec3(.2126,.7152,.0722));
  float knee=cap*.6;
  if(L>knee){float to=knee+(cap-knee)*(1.-exp(-(L-knee)/(cap-knee)));c*=pow(to/L,.4545);}
  gl_FragColor=vec4(c,1.);
}`;

  const FINISH = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 v;
uniform sampler2D flowers, dither;
uniform vec2 small;         // size of the flowers picture
uniform vec2 tiles;         // card size in dither tiles
void main(){
  // Smooth (cubic) stretch in four reads, so the enlarged petals show no pixel steps
  vec2 p=vec2(v.x,1.-v.y)*small-.5,f=fract(p),i=p-f;
  vec2 a=(1.-f)*(1.-f)*(1.-f)/6.,d=f*f*f/6.;
  vec2 b=2./3.-f*f*(1.-f*.5),c=1.-a-b-d;
  vec2 g=a+b,h=c+d,lo=(i-.5+b/g)/small,hi=(i+1.5+d/h)/small;
  vec3 k=(texture2D(flowers,lo).rgb*g.x+texture2D(flowers,vec2(hi.x,lo.y)).rgb*h.x)*g.y
        +(texture2D(flowers,vec2(lo.x,hi.y)).rgb*g.x+texture2D(flowers,hi).rgb*h.x)*h.y;
  gl_FragColor=vec4(k+(texture2D(dither,v*tiles).r-.5)*2./255.,1.);
}`;

  const box = document.createElement("div");
  box.className = "loyalty__flowers";
  box.setAttribute("aria-hidden", "true");
  const cv = document.createElement("canvas");
  box.append(cv);
  card.append(box);

  const gl = cv.getContext("webgl", { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "low-power" });
  let at = null, time = START, last = 0, raf = 0, seen = false;
  const place = new Float32Array(N * 4), shape = new Float32Array(N * 4);
  const MQ = matchMedia("(prefers-reduced-motion: reduce)"), reduce = { get matches() { return MQ.matches || !card.hasAttribute("data-live") && document.documentElement.classList.contains("m-still"); } }; // also still on phones while index.html says so

  function program(frag) {
    const prog = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s);
    }
    gl.bindAttribLocation(prog, 0, "p");
    gl.linkProgram(prog);
    return gl.getProgramParameter(prog, gl.LINK_STATUS) ? prog : null;
  }
  function texture(unit, wrap, filter) {
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    return t;
  }

  function setup() {
    const paint = program(FRAG), finish = program(FINISH);
    if (!paint || !finish) return false;
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    at = { paint, finish, small: [0, 0] };
    at.ditherTex = texture(1, gl.REPEAT, gl.NEAREST);
    const n = new Uint8Array(256 * 256).map(() => (Math.random() + Math.random()) * 127.5);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, 256, 256, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, n);
    at.tex = texture(0, gl.CLAMP_TO_EDGE, gl.LINEAR);
    at.buffer = gl.createFramebuffer();

    gl.useProgram(finish);
    gl.uniform1i(gl.getUniformLocation(finish, "flowers"), 0);
    gl.uniform1i(gl.getUniformLocation(finish, "dither"), 1);
    at.smallSize = gl.getUniformLocation(finish, "small");
    at.tiles = gl.getUniformLocation(finish, "tiles");
    gl.useProgram(paint);
    for (const u of ["ratio", "textTop", "coin", "place", "shape", "inner", "outer"]) at[u] = gl.getUniformLocation(paint, u);
    const petals = FLOWERS.flatMap((f) => f.petals);
    gl.uniform4fv(at.inner, petals.flatMap((l) => [...l[6], l[8]]));
    gl.uniform3fv(at.outer, petals.flatMap((l) => l[7]));
    return true;
  }

  function measure() {
    const w = card.clientWidth, h = card.clientHeight;
    if (!at || !w || !h) return;
    const dpr = Math.min(devicePixelRatio || 1, 2), W = Math.round(w * dpr), H = Math.round(h * dpr), sh = Math.round(WIDTH * h / w);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    if (at.small[1] !== sh) {
      at.small = [WIDTH, sh];
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, WIDTH, sh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, at.buffer);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, at.tex, 0);
    }
    const label = card.querySelector(".loyalty__label"), sign = card.querySelector(".loyalty__coin");
    gl.useProgram(at.finish);
    gl.uniform2f(at.tiles, W / 256, H / 256);
    gl.uniform2f(at.smallSize, WIDTH, sh);
    gl.useProgram(at.paint);
    gl.uniform1f(at.ratio, h / w);
    gl.uniform1f(at.textTop, label ? label.offsetTop / w : +card.dataset.text || 1);
    if (!sign) gl.uniform3f(at.coin, -2, -2, .01); else gl.uniform3f(at.coin, (sign.offsetLeft + sign.offsetWidth / 2) / w, (sign.offsetTop + sign.offsetHeight / 2) / w, sign.offsetWidth / 2 / w);
    draw();
  }

  function draw() {
    let i = 0;
    const lift = Math.min(0, (card.clientHeight / card.clientWidth - 1.332) * .5); // short cards: flowers move up with the copy
    FLOWERS.forEach((f, n) => {
      const t = time * PACE;
      const sway = Math.sin(t * .21 + f.phase) * 5.5 + Math.sin(t * .13 + n) * 4;
      const x = f.x + Math.sin(t * .12 + f.phase) * .028, y = f.y + (n ? lift : 0) + Math.cos(t * .155 + f.phase) * .022;
      f.petals.forEach((l, k) => {
        // Each petal follows the one before it a little later; plain sines, so there is no loop seam
        const open = .5 - .5 * Math.cos(t * 2 * Math.PI / f.period + f.phase - k * .24);
        const o = .12 + .94 * open;
        const size = 1 + DEPTH * Math.sin(time * 2 * Math.PI / BREATH + f.phase - k * .7);
        const a = (l[0] + (l[1] - l[0]) * o + sway + Math.sin(t * .31 + k * 1.7) * 3.25) * Math.PI / 180;
        place.set([x, y, Math.cos(a), Math.sin(a)], i * 4);
        shape.set([l[2] * (.80 + .20 * o) * size, l[3] * (.61 + .40 * o) * size, l[4], l[5] * (1.35 - o * .7)], i * 4);
        i++;
      });
    });
    gl.useProgram(at.paint);
    gl.uniform4fv(at.place, place);
    gl.uniform4fv(at.shape, shape);
    gl.bindFramebuffer(gl.FRAMEBUFFER, at.buffer);
    gl.viewport(0, 0, at.small[0], at.small[1]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.useProgram(at.finish);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, cv.width, cv.height);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = now - last;
    if (dt < 12) return;                 // 120 Hz screens: every second frame is enough
    last = now;
    time += Math.min(dt, 50) / 1000;     // after a pause it goes on from the same pose
    draw();
  }
  function run() {
    const on = !!at && seen && !document.hidden && !reduce.matches;
    if (on && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
    if (!on && raf) { cancelAnimationFrame(raf); raf = 0; }
  }

  const start = () => { const ok = !!gl && setup(); if (!ok) at = null; box.classList.toggle("is-still", !ok); if (ok) measure(); run(); };
  start();
  cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); at = null; box.classList.add("is-still"); run(); });
  cv.addEventListener("webglcontextrestored", start);
  new ResizeObserver(measure).observe(card);
  if (document.fonts) document.fonts.ready.then(measure);
  new IntersectionObserver((es) => { seen = es[es.length - 1].isIntersecting; run(); }, { rootMargin: "80px" }).observe(card);
  document.addEventListener("visibilitychange", run);
  MQ.addEventListener("change", run);

  /* For checks only: hold a given second, or read the state */
  card.coins = { hold(t) { cancelAnimationFrame(raf); raf = 0; time = t; draw(); return cv.toDataURL("image/png"); }, get running() { return !!raf; }, get time() { return time; } };
};
window.__flower(document.querySelector(".loyalty"));
