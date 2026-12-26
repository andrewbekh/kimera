/* Promo strip: a soft sprig lies along the strip at each end and grows towards the text: a thin winding stem,
   short stalks and fan leaves. The sprig breathes: every leaf grows and shrinks from its stalk, and the breath
   travels as a wave from the edge of the screen to the tip. The strip's own colours: blue, lime, orange.
   One small transparent WebGL canvas over the strip's colour washes (they stay as they were), under the text. Stops when the strip is off screen, closed or the tab is hidden;
   one still frame for prefers-reduced-motion. Without WebGL only the washes show. */
(() => {
  const strip = document.querySelector("#promo"), text = strip && strip.querySelector(".promo__t");
  if (!text) return;

  const START = 1.2;   // seconds into the motion for the first frame
  const CLEAR = 24;    // px of clean lilac kept beside the text
  const SCALE = 1.38; // size of the sprig
  const REACH = [.12, 150, 260]; // sprig length: part of the strip's width, at least, at most (px)
  const BREATH = 4;    // seconds for one breath
  const INHALE = .42;  // part of it spent growing; breathing out takes a little longer
  const TRAVEL = .5;   // how much of a breath the tip is behind the edge of the screen
  const BLUR = 0;      // px of extra softness on every edge, stem and leaves alike
  const DEPTH = .29;   // leaves grow and shrink by this much
  const breath = (u) => { u -= Math.floor(u); return .5 - .5 * Math.cos(Math.PI * (u < INHALE ? u / INHALE : 1 + (u - INHALE) / (1 - INHALE))); };
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const BLUE = rgb("#d4e6fa"), LIME = rgb("#dcefb6"), ORANGE = rgb("#fac8ac");
  const LEAVES = [LIME, ORANGE, BLUE, LIME, BLUE, ORANGE]; // leaf colours in turn; every leaf has a warm orange heart
  const N = 32;        // leaves in one sprig, at most

  const VERT = "attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}";
  const FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
#define BLUR ${BLUR.toFixed(1)}
varying vec2 v;
uniform vec2 size;          // strip, px
uniform float mirror;       // 1 = the right sprig
uniform vec4 cross;         // the close button: centre x, y (from the sprig's own end), its half size, slow drift
uniform vec3 stemColor, heart;
uniform vec4 stem;          // wave factor, wave height, sway, sway phase
uniform vec3 span;          // sprig length, clean edge, sway length
uniform vec4 leaf[${N}];    // foot x, y, cos, sin
uniform vec4 fan[${N}];     // radius, opening, stalk start x, y
uniform vec3 tint[${N}];
uniform float air;          // breath at the edge of the screen, 0..1 of a cycle
float breath(float u){u=fract(u);return .5-.5*cos(3.14159*(u<${INHALE}?u/${INHALE}:1.+(u-${INHALE})/${1 - INHALE}));}
float stemY(float x){return size.y*.5+stem.y*(sin(x*stem.x+.6)+.45*sin(x*stem.x*2.3+2.))+stem.z*(x/span.z)*sin(stem.w-x*.016);}
float chroma(vec3 c){return max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));}
// Where two colours melt into each other the mix keeps their strength, so it never turns grey
vec3 melt(vec3 c,vec3 k,float a){
  vec3 m=mix(c,k,a);
  float g=dot(m,vec3(.3333));
  return clamp(g+(m-g)*clamp(mix(chroma(c),chroma(k),a)/max(chroma(m),.02),1.,1.5),0.,1.);
}
// Lays colour k over what is painted so far; the result is premultiplied, so soft edges get no dark or white rim
vec4 lay(vec4 c,vec3 k,float a){
  float o=a+c.a*(1.-a);
  if(o<.002)return c;
  return vec4(melt(c.a>.002?c.rgb/c.a:k,k,a/o)*o,o);
}
void main(){
  vec2 p=v*size;
  if(mirror>.5)p.x=size.x-p.x;
  vec4 c=vec4(0.);
  if(p.x<span.y){
    // stem, thinner towards the tip
    float y=stemY(p.x),slope=stemY(p.x+1.)-y,along=clamp(p.x/span.z,0.,1.);
    float d=abs(p.y-y)/sqrt(1.+slope*slope);
    d/=.84+.36*breath(air-along*${TRAVEL.toFixed(2)});         // the stem swells a little with the wave
    c=lay(c,stemColor,.85*(1.-smoothstep(.4-BLUR,3.2-.7*along+BLUR,d))*(1.-smoothstep(span.x-6.,span.x,p.x)));
    for(int i=0;i<${N};i++){
      float R=fan[i].x;
      vec2 e=p-leaf[i].xy;
      if(R<=0.||abs(e.x)>R*1.5+16.)continue;
      vec2 s=fan[i].zw,b=leaf[i].xy-s;                       // stalk
      float t=clamp(dot(p-s,b)/max(dot(b,b),.01),0.,1.);
      c=lay(c,stemColor,.85*(1.-smoothstep(.4-BLUR,3.2+BLUR,length(p-s-b*t))));
      vec2 q=vec2(abs(dot(e,vec2(-leaf[i].w,leaf[i].z))),dot(e,leaf[i].zw)); // across, along
      vec2 k=vec2(sin(fan[i].y),cos(fan[i].y));
      float r=R*.86,round=R*.11;                             // a fan with rounded corners
      float l=length(q)-r*(1.+.035*cos(atan(q.x,q.y)*6.));
      float m=length(q-k*clamp(dot(q,k),0.,r));
      float f=max(l,m*sign(k.y*q.x-k.x*q.y))-round;
      float a=1.-smoothstep(-4.2-BLUR,2.4+BLUR,f);
      vec3 h=mix(tint[i],heart,.95*exp(-dot(q-vec2(0.,R*.42),q-vec2(0.,R*.42))/(R*R*.055+BLUR*BLUR)));
      c=lay(c,h,a);
    }
    c*=smoothstep(0.,10.,span.y-p.x);
    if(cross.z>0.){
      // The sprig melts away around the cross along an uneven edge, and the wash behind shows through
      vec2 o=(p-cross.xy)*vec2(.82,1.);
      float g=atan(o.y,o.x+.001),edge=cross.z*(1.+.22*sin(g*2.+.8+cross.w)+.16*sin(g*3.-1.1-cross.w*.7));
      c*=smoothstep(edge*.95,edge*2.35,length(o));
    }
  }
  gl_FragColor=c;
}`;

  const box = document.createElement("div");
  box.className = "promo__flowers";
  box.setAttribute("aria-hidden", "true");
  const cv = document.createElement("canvas");
  box.append(cv);
  const gl = cv.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: "low-power" });
  if (!gl) return;
  strip.insertBefore(box, text);                    // above the washes, below the text

  let one = false; // phones: a single livelier sprig along the whole strip, behind the words
  let at = null, time = START, last = 0, raf = 0, seen = false, W = 0, H = 0, ends = [0, 0], cross = [0, 0, 0];
  const leaf = new Float32Array(N * 4), fan = new Float32Array(N * 4);
  const MQ = matchMedia("(prefers-reduced-motion: reduce)"), reduce = MQ;

  function setup() {
    const prog = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s);
    }
    gl.bindAttribLocation(prog, 0, "p");
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.SCISSOR_TEST);                     // each sprig paints only its own end
    at = {};
    for (const u of ["size", "mirror", "stemColor", "heart", "stem", "span", "cross", "air", "leaf", "fan", "tint"]) at[u] = gl.getUniformLocation(prog, u);
    gl.uniform3fv(at.stemColor, LIME);
    gl.uniform3fv(at.heart, ORANGE);
    gl.uniform3fv(at.tint, Array.from({ length: N }, (_, i) => LEAVES[i % LEAVES.length]).flat());
    return true;
  }

  function measure() {
    one = innerWidth < 768;
    const w = strip.clientWidth, over = one ? 24 : 0, h = strip.clientHeight + 2 * over; // phones: room for the blur (home.css)
    if (!at || !w || !strip.clientHeight) return;   // closed strip
    const dpr = one ? 1 : Math.min(devicePixelRatio || 1, 2), cw = Math.round(w * dpr), ch = Math.round(h * dpr);
    if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; gl.viewport(0, 0, cw, ch); }
    W = w; H = h;
    const s = strip.getBoundingClientRect(), t = text.getBoundingClientRect(), clear = Math.min(CLEAR, w * .015);
    ends = [t.left - s.left - clear, s.right - t.right - clear];
    gl.uniform2f(at.size, w, h);
    const x = strip.querySelector(".promo__close svg"), q = x && x.getBoundingClientRect();
    cross = q && q.width ? [s.right - q.left - q.width / 2, q.top - s.top + q.height / 2 + over, Math.max(q.width, 14) / 2 + 1] : [0, 0, 0];
    if (one) ends = [w, 0];
    draw();
  }

  function sprig(right) {
    const clean = ends[right], t = (one ? time * 1.7 : time) + right * 2.7;
    const long = one ? W - cross[0] - cross[2] - 16 : Math.min(clean - 25 * SCALE, Math.max(REACH[1], Math.min(REACH[2], W * REACH[0])) - 8 * SCALE); // the end leaf comes on top
    const swing = Math.max(long, 60), wave = Math.PI * 2 / (230 * SCALE);
    const high = 2.6, sway = one ? 2.4 : 1.4, phase = t * .7;
    const stemY = (x) => H / 2 + high * (Math.sin(x * wave + .6) + .45 * Math.sin(x * wave * 2.3 + 2)) + sway * (x / swing) * Math.sin(phase - x * .016);
    fan.fill(0);
    let x = -14 * SCALE;
    for (let i = 0; i < N; i++) {
      const r1 = (i * .618 + right * .37) % 1, r2 = (i * .414 + .2 + right * .53) % 1; // steady "random" of each leaf
      const tip = x + 25 * SCALE > long, up = i % 2 ? -1 : 1, taper = 1 - .22 * Math.max(0, x / swing);
      const sx = tip ? long - 9 : x, sy = stemY(sx);
      const air = breath(t / BREATH - Math.max(0, sx) / swing * TRAVEL);
      const lean = tip ? 0 : 19 + r1 * 10;                                // leaves lie along the strip, so they show whole
      const a = up * (lean + Math.sin(t * .55 + i * 1.3) * 3) * Math.PI / 180;
      const stalk = tip ? 1 : (7 + r2 * 3) * SCALE * taper, R = (18 + r1 * 5) * SCALE * taper * (.93 + DEPTH * (air * 2 - 1));
      leaf.set([sx + Math.cos(a) * stalk, sy + Math.sin(a) * stalk, Math.cos(a), Math.sin(a)], i * 4);
      fan.set([R, (23.5 + 12 * air) * Math.PI / 180, sx, sy], i * 4);
      if (tip) break;
      x += (22 + r2 * 13) * SCALE;
    }
    gl.uniform1f(at.mirror, right);
    gl.uniform4f(at.stem, wave, high, sway, phase);
    gl.uniform3f(at.span, long, clean, swing);
    gl.uniform4f(at.cross, cross[0], cross[1], right ? cross[2] : 0, Math.sin(time * .5) * .6);
    gl.uniform1f(at.air, (t / BREATH) % 1);
    gl.uniform4fv(at.leaf, leaf);
    gl.uniform4fv(at.fan, fan);
    // Only the sprig's own end is painted, the empty middle costs nothing
    const part = Math.min(one ? cv.width : cv.width >> 1, Math.ceil((Math.max(long, 0) + 50 * SCALE) * cv.width / W));
    gl.scissor(right ? cv.width - part : 0, 0, part, cv.height);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  const draw = () => { sprig(0); if (!one) sprig(1); };

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = now - last;
    if (dt < 12) return;                            // 120 Hz screens: every second frame is enough
    last = now;
    time += Math.min(dt, 50) / 1000;
    draw();
  }
  function run() {
    const on = !!at && seen && !document.hidden && !reduce.matches;
    if (on && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
    if (!on && raf) { cancelAnimationFrame(raf); raf = 0; }
  }

  const start = () => { if (!setup()) at = null; box.hidden = !at; measure(); run(); };
  start();
  cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); at = null; box.hidden = true; run(); });
  cv.addEventListener("webglcontextrestored", start);
  const ro = new ResizeObserver(measure); ro.observe(strip); ro.observe(text);
  if (document.fonts) document.fonts.ready.then(measure);
  new IntersectionObserver((es) => { seen = es[es.length - 1].isIntersecting; run(); }).observe(strip);
  document.addEventListener("visibilitychange", run);
  addEventListener("pageshow", run);
  MQ.addEventListener("change", run);

  /* For checks only: hold a given second, or read the state */
  strip.flowers = { hold(t) { cancelAnimationFrame(raf); raf = 0; time = t; draw(); }, get running() { return !!raf; }, get time() { return time; } };
})();
