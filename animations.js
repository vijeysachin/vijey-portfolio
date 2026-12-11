/* =========================================================
   Vijey Sachin A | Portfolio v3 (Tamil Nadu PWD)
   GSAP + ScrollTrigger + Lenis, a WebGL water surface,
   and hand-made canvas effects (droplets + ripples).
   v4: day / night theme + the Tamil Nadu PWD water lorry.
   If the CDN libraries or WebGL fail, the page stays fully readable.
   ========================================================= */
(() => {
  "use strict";

  const $  = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp01 = v => Math.max(0, Math.min(1, v));
  const SVGNS = "http://www.w3.org/2000/svg";

  const reduce  = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine    = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const hasGSAP = !!(window.gsap && window.ScrollTrigger);
  const ANIM    = hasGSAP && !reduce;

  if (ANIM) {
    gsap.registerPlugin(ScrollTrigger);
    document.documentElement.classList.add("anim");
  }

  const svgEl = (tag, attrs, parent) => {
    const el = document.createElementNS(SVGNS, tag);
    for (const k in attrs) el.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(el);
    return el;
  };

  /* ---------------------------------------------------------
     Theme: night (the original look) or day (light mode)
     --------------------------------------------------------- */
  const root = document.documentElement;
  const THEME_KEY = "vs-theme";
  let theme = root.getAttribute("data-theme") === "day" ? "day" : "night";
  const isDay = () => theme === "day";

  /* ---------------------------------------------------------
     Text splitter: wraps words / characters in spans,
     keeping inner tags like <br> and <b>.
     --------------------------------------------------------- */
  function split(el, mode = "chars") {
    if (!el) return [];
    if (!el.getAttribute("aria-label")) el.setAttribute("aria-label", el.textContent.replace(/\s+/g, " ").trim());
    const out = [];
    const walk = (node, parent) => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          n.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) { parent.appendChild(document.createTextNode(" ")); return; }
            const w = document.createElement("span");
            w.className = "w";
            w.setAttribute("aria-hidden", "true");
            if (mode === "chars") {
              [...part].forEach(c => {
                const s = document.createElement("span");
                s.className = "ch"; s.textContent = c;
                w.appendChild(s); out.push(s);
              });
            } else { w.textContent = part; out.push(w); }
            parent.appendChild(w);
          });
        } else if (n.nodeType === 1) {
          const clone = n.cloneNode(false);
          parent.appendChild(clone);
          walk(n, clone);
        }
      });
    };
    const holder = document.createElement("div");
    walk(el, holder);
    el.innerHTML = "";
    while (holder.firstChild) el.appendChild(holder.firstChild);
    return out;
  }

  /* ---------------------------------------------------------
     FX canvas: water droplets + ripple rings (works without GSAP)
     --------------------------------------------------------- */
  const fx = $("#fx");
  const fctx = fx.getContext("2d");
  let FW = 0, FH = 0;
  const DPR = Math.min(devicePixelRatio || 1, 2);
  const drops = [], rings = [];

  function sizeFx() {
    FW = innerWidth; FH = innerHeight;
    fx.width = FW * DPR; fx.height = FH * DPR;
    fctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  sizeFx();
  addEventListener("resize", sizeFx);

  /* splash(x, y, count, power): droplets thrown up, pulled down by gravity */
  function splash(x, y, n = 1, power = 1) {
    if (reduce) return;
    for (let i = 0; i < n; i++) {
      const a = rand(-Math.PI * .95, -Math.PI * .05), sp = rand(1.2, 4.8) * power;
      drops.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, decay: rand(.014, .03), r: rand(1.2, 3.2) });
    }
  }
  /* ripple(x, y, size): expanding rings, like a stone dropped in water */
  function ripple(x, y, size = 1, count = 2) {
    if (reduce) return;
    for (let i = 0; i < count; i++) rings.push({ x, y, r: 2, max: rand(70, 130) * size, life: 1, delay: i * 9 });
  }

  (function fxLoop() {
    fctx.clearRect(0, 0, FW, FH);
    if (drops.length || rings.length) {
      for (let i = rings.length - 1; i >= 0; i--) {
        const g = rings[i];
        if (g.delay > 0) { g.delay--; continue; }
        g.r += (g.max - g.r) * .06 + .4;
        g.life = 1 - g.r / g.max;
        if (g.life <= .02) { rings.splice(i, 1); continue; }
        const day = isDay();
        fctx.strokeStyle = day ? `rgba(18,125,190,${g.life * .8})` : `rgba(175,240,255,${g.life * .75})`;
        fctx.lineWidth = 1.6 * g.life + .3;
        fctx.beginPath();
        fctx.ellipse(g.x, g.y, g.r, g.r * .55, 0, 0, Math.PI * 2);
        fctx.stroke();
        fctx.strokeStyle = day ? `rgba(8,90,150,${g.life * .3})` : `rgba(255,255,255,${g.life * .3})`;
        fctx.beginPath();
        fctx.ellipse(g.x, g.y, g.r * .72, g.r * .4, 0, 0, Math.PI * 2);
        fctx.stroke();
      }
      for (let i = drops.length - 1; i >= 0; i--) {
        const d = drops[i];
        d.x += d.vx; d.y += d.vy; d.vy += .16; d.vx *= .985; d.life -= d.decay;
        if (d.life <= 0) { drops.splice(i, 1); continue; }
        const r = d.r * (.6 + d.life * .4);
        const sp = Math.hypot(d.vx, d.vy), ang = Math.atan2(d.vy, d.vx);
        fctx.save();
        fctx.translate(d.x, d.y); fctx.rotate(ang);
        const g = fctx.createRadialGradient(-r * .3, -r * .3, 0, 0, 0, r * 1.4);
        g.addColorStop(0, `rgba(255,255,255,${d.life})`);
        g.addColorStop(.5, isDay() ? `rgba(60,170,230,${d.life * .9})` : `rgba(160,235,252,${d.life * .85})`);
        g.addColorStop(1, isDay() ? `rgba(10,110,180,0)` : `rgba(60,170,210,0)`);
        fctx.fillStyle = g;
        fctx.beginPath();
        fctx.ellipse(0, 0, r * (1 + Math.min(sp * .12, 1.2)), r, 0, 0, Math.PI * 2);
        fctx.fill();
        fctx.restore();
      }
    }
    requestAnimationFrame(fxLoop);
  })();

  /* ---------------------------------------------------------
     Custom cursor
     --------------------------------------------------------- */
  const mouse = { x: innerWidth / 2, y: innerHeight / 2 };
  if (fine && !reduce) {
    document.body.classList.add("has-cursor");
    const cur = $(".cursor"), dot = $(".cursor__dot"), ring = $(".cursor__ring");
    let rx = mouse.x, ry = mouse.y, lx = mouse.x, ly = mouse.y;

    addEventListener("mousemove", e => {
      mouse.x = e.clientX; mouse.y = e.clientY;
      dot.style.transform = `translate(${mouse.x}px,${mouse.y}px)`;
      if (Math.hypot(mouse.x - lx, mouse.y - ly) > 34) {
        if (Math.random() < .5) splash(mouse.x, mouse.y, 1, .45);
        lx = mouse.x; ly = mouse.y;
      }
    });
    (function ringLoop() {
      rx += (mouse.x - rx) * .16; ry += (mouse.y - ry) * .16;
      ring.style.transform = `translate(${rx}px,${ry}px)`;
      requestAnimationFrame(ringLoop);
    })();

    addEventListener("mousedown", () => cur.classList.add("is-down"));
    addEventListener("mouseup", () => cur.classList.remove("is-down"));
    addEventListener("click", e => {
      splash(e.clientX, e.clientY, 16, 1.1);
      ripple(e.clientX, e.clientY, 1, 3);
    });
    document.addEventListener("mouseover", e => {
      cur.classList.toggle("is-hover", !!e.target.closest("a, button, [data-tilt], .chips li"));
    });
  }

  /* ---------------------------------------------------------
     Magnetic buttons
     --------------------------------------------------------- */
  if (fine && !reduce) {
    $$("[data-magnetic]").forEach(el => {
      el.addEventListener("mousemove", e => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left - r.width / 2) * .35;
        const y = (e.clientY - r.top - r.height / 2) * .45;
        el.style.transform = `translate(${x}px,${y}px)`;
      });
      el.addEventListener("mouseleave", () => {
        el.style.transition = "transform .5s cubic-bezier(.2,.8,.2,1)";
        el.style.transform = "";
        setTimeout(() => (el.style.transition = ""), 500);
      });
    });
  }

  /* ---------------------------------------------------------
     Scroll progress: water level rail + HUD
     --------------------------------------------------------- */
  const railFill = $("#railFill"), railSpark = $("#railSpark"), hudNum = $("#hudNum"), hudBar = $("#hudBar");
  function onScrollProgress() {
    const max = document.documentElement.scrollHeight - innerHeight;
    const p = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
    railFill.style.transform = `scaleY(${p})`;
    railSpark.style.top = p * 100 + "%";
    hudBar.style.transform = `scaleX(${p})`;
    hudNum.textContent = String(Math.round(p * 100)).padStart(3, "0");
  }
  addEventListener("scroll", onScrollProgress, { passive: true });
  onScrollProgress();

  /* active nav link */
  const navLinks = $$(".nav a[href^='#']");
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (en.isIntersecting) navLinks.forEach(a => a.classList.toggle("active", a.getAttribute("href") === "#" + en.target.id));
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  $$("main section[id]").forEach(s => io.observe(s));

  /* ---------------------------------------------------------
     HERO: build the dam (piers, sluice gates, falls, lamps)
     --------------------------------------------------------- */
  const energy = { v: ANIM ? .1 : 1 };
  const SPL = { x0: 556, x1: 1044, top: 208, open: 240, openH: 36, fallTop: 262, base: 400 };
  const BAYS = 7, PIER = 14;
  const bayW = (SPL.x1 - SPL.x0 - PIER * (BAYS + 1)) / BAYS;
  const gates = [], lights = [], lampData = [];
  const fallsG = $("#falls"), mistG = $("#mist"), fallPat = $("#fallPat");

  (function buildDam() {
    const piers = $("#piers"), openings = $("#openings"), gatesG = $("#gates");
    for (let i = 0; i <= BAYS; i++) {
      const x = SPL.x0 + i * (bayW + PIER);
      svgEl("rect", { x, y: SPL.top, width: PIER, height: SPL.base - SPL.top }, piers);
      svgEl("rect", { x: x - 4, y: 182, width: PIER + 8, height: 16, fill: "#24455A", class: "pc" }, piers);
      svgEl("rect", { x: x - 4, y: 180, width: PIER + 8, height: 2, fill: "#4D7186", class: "pl" }, piers);
    }
    for (let i = 0; i < BAYS; i++) {
      const bx = SPL.x0 + PIER + i * (bayW + PIER);
      svgEl("rect", { x: bx, y: SPL.open, width: bayW, height: SPL.openH }, openings);
      const fg = svgEl("g", {}, fallsG);
      svgEl("rect", { x: bx + 2, y: SPL.fallTop, width: bayW - 4, height: SPL.base - SPL.fallTop, fill: "url(#fallPat)" }, fg);
      svgEl("rect", { x: bx + 2, y: SPL.fallTop, width: bayW - 4, height: SPL.base - SPL.fallTop, fill: "url(#fallSheen)", opacity: .45 }, fg);
      const g = svgEl("g", {}, gatesG);
      svgEl("rect", { x: bx + 1, y: SPL.open, width: bayW - 2, height: SPL.openH, rx: 1 }, g);
      for (let k = 1; k < 4; k++) svgEl("line", { x1: bx + 3, x2: bx + bayW - 3, y1: SPL.open + k * 9, y2: SPL.open + k * 9, stroke: "#294A5E", "stroke-width": 1 }, g);
      gates.push(g);
      svgEl("ellipse", { cx: bx + bayW / 2, cy: 396, rx: 70, ry: 26, opacity: .55 }, mistG);
    }
    svgEl("ellipse", { cx: 800, cy: 404, rx: 320, ry: 34, opacity: .5 }, mistG);

    const glowG = $("#lampGlowG"), lampG = $("#lamps");
    const addLamp = (x, y) => {
      svgEl("line", { x1: x, x2: x, y1: y + 8, y2: y + 2, stroke: "#4D7186", "stroke-width": 1.2 }, lampG);
      const glow = svgEl("circle", { cx: x, cy: y, r: 7, fill: "#FFD9A0" }, glowG);
      const core = svgEl("circle", { cx: x, cy: y, r: 2.3, fill: "#FFF3D6" }, lampG);
      glow.style.opacity = core.style.opacity = ANIM ? .06 : .9;
      lights.push(glow, core);
      lampData.push([x, y]);
    };
    for (let x = 190; x <= 1410; x += 40) if (x < SPL.x0 - 12 || x > SPL.x1 + 12) addLamp(x, 220);
    for (let x = SPL.x0 + 22; x < SPL.x1 - 10; x += 64) addLamp(x, 190);
    [[318, 150], [1232, 150]].forEach(([tx, ty]) => {
      for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) {
        if (Math.random() < .3) continue;
        const w = svgEl("rect", { x: tx + 8 + c * 13, y: ty + 10 + r * 17, width: 6, height: 8, fill: Math.random() < .8 ? "#FFD98A" : "#BDEFFF" }, lampG);
        w.style.opacity = ANIM ? .05 : .85;
        lights.push(w);
      }
    });
  })();

  /* ---------------------------------------------------------
     HERO: realistic water surface (WebGL)
     - procedural waves + fine chop
     - reflections of sky, moon, dam and lamps (Fresnel)
     - ripples where you move / click / tap
     --------------------------------------------------------- */
  const stage = $(".hero__stage");
  const waterCv = $("#water");
  const damSvg = $("#dam"), moonEl = $("#moon");
  const MAXL = 48;
  const W = { gl: null, ok: false, w: 0, h: 0, q: 1, f: 800, skyH: 400, u: {}, rip: new Float32Array(32), ripI: 0,
              day: isDay() ? 1 : 0, lamps: new Float32Array(MAXL * 3), nL: 0, moon: [0, 0, 30], dam: [0, 0, 0, 0], damE: 0, hillE: 0, fall: [0, 0, 0], fallOpen: 0, t0: performance.now() };

  const VERT = `attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`;
  const FRAG = `
precision highp float;
uniform vec2 uRes; uniform float uScale, uTime, uFlow, uF, uSkyH, uLampOn, uLampN, uDay;
uniform vec3 uMoon; uniform vec4 uDam; uniform vec2 uDamE; uniform vec3 uFall;
uniform vec3 uLamps[${MAXL}]; uniform vec4 uRip[8];

float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),u.x),u.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*noise(p);p=p*2.03+vec2(7.1,3.7);a*=.5;}return s;}

float waves(vec2 p,float det){
  float t=uTime*(.55+uFlow*.8);
  float h=0.;
  h+=.055*sin(dot(p,vec2(.62,.78))*1.15+t*1.0);
  h+=.038*sin(dot(p,vec2(-.71,.70))*1.9+t*1.4);
  h+=.024*sin(dot(p,vec2(.94,-.33))*3.2+t*2.05);
  h+=.014*sin(dot(p,vec2(.2,.98))*5.3+t*2.8);
  vec2 q=p*2.4+vec2(t*.35,t*.55);float a=.055*det;
  mat2 m=mat2(1.6,1.2,-1.2,1.6);
  for(int i=0;i<4;i++){h+=a*(noise(q)-.5);q=m*q+t*.2;a*=.5;}
  h*=(.55+uFlow*.85);
  for(int i=0;i<8;i++){
    vec4 r=uRip[i];float age=uTime-r.z;
    if(age>0.&&age<4.5&&r.w>0.){
      float d=length(p-r.xy);float front=age*1.15;
      float env=exp(-age*1.05)*(1.-smoothstep(front-.3,front+.04,d))*exp(-d*.9);
      h+=r.w*.045*sin(d*26.-age*15.)*env;
    }
  }
  return h;
}

vec3 sky(float e,float x){
  float s=clamp(e/uSkyH,0.,1.);
  float dm=length(vec2(x,e)-uMoon.xy);
  vec3 c;
  if(uDay>.5){
    /* daylight: pale haze at the horizon, deep blue overhead, drifting clouds, a hot sun */
    vec3 h0=vec3(.87,.95,.97),h1=vec3(.53,.78,.94),h2=vec3(.16,.46,.86);
    c=s<.24?mix(h0,h1,s/.24):mix(h1,h2,smoothstep(.24,1.,s));
    float cl=smoothstep(.5,.8,fbm(vec2(x*.0042+uTime*.006,e*.0105+3.)))*smoothstep(.03,.22,s)*(1.-smoothstep(.6,1.,s));
    c=mix(c,vec3(1.),cl*.85);
    float R=uMoon.z;
    c+=vec3(1.,.93,.7)*(.5*exp(-dm/(R*3.))+.2*exp(-dm/(R*11.)));
    c+=vec3(1.,.99,.92)*(1.-smoothstep(R-1.5,R+1.5,dm))*3.;
  }else{
    vec3 c0=vec3(.071,.243,.322),c1=vec3(.043,.169,.239),c2=vec3(.016,.075,.122),c3=vec3(.004,.027,.051);
    c=s<.15?mix(c0,c1,s/.15):(s<.55?mix(c1,c2,(s-.15)/.4):mix(c2,c3,(s-.55)/.45));
    float g=length(vec2((x-uRes.x*.5)/(.6*uRes.x),e/(.4*uSkyH)));
    c+=vec3(.91,.78,.49)*.16*clamp(1.-g/.7,0.,1.);
    vec3 mc=vec3(1.,.97,.88);
    c+=mc*(1.-smoothstep(uMoon.z-1.5,uMoon.z+1.5,dm))*1.1;
    c+=vec3(1.,.9,.7)*(.32*exp(-dm/(uMoon.z*1.6))+.12*exp(-dm/(uMoon.z*6.)));
  }
  return c;
}

void main(){
  bool day=uDay>.5;
  vec2 px=gl_FragCoord.xy/uScale;
  float yb=max(uRes.y-px.y,.6);
  float x=px.x-uRes.x*.5;
  vec3 rd=normalize(vec3(x/uF,-yb/uF,1.));
  float z=uF/yb;
  vec2 P=vec2(x/yb,z);
  float e=max(.006,z*.0055);
  float det=clamp(3.2/z,.12,1.);
  float h0=waves(P,det);
  float hx=waves(P+vec2(e,0.),det)-waves(P-vec2(e,0.),det);
  float hz=waves(P+vec2(0.,e),det)-waves(P-vec2(0.,e),det);
  vec3 N=normalize(vec3(-hx/(2.*e),1.,-hz/(2.*e)));
  N=normalize(mix(N,vec3(0.,1.,0.),smoothstep(10.,120.,z)*.85));
  vec3 R=reflect(rd,N);R.y=abs(R.y)+.0004;
  float rx=R.x/R.z*uF+uRes.x*.5;
  float re=R.y/R.z*uF;

  vec3 refl=sky(re,rx);
  /* hills + dam silhouette in the reflection */
  float hill=uDamE.y*(.86+.14*sin(rx*.011+1.3)*sin(rx*.004));
  if(re<hill) refl=day?mix(refl,vec3(.22,.42,.35),.86):mix(refl,vec3(.024,.07,.1),.92);
  float top=0.;
  if(rx>uDam.x&&rx<uDam.w){
    top=uDamE.x;
    if(rx<uDam.y) top*=(rx-uDam.x)/(uDam.y-uDam.x);
    if(rx>uDam.z) top*=(uDam.w-rx)/(uDam.w-uDam.z);
  }
  if(re<top){
    float k=clamp(re/max(top,1.),0.,1.);
    refl=day?mix(vec3(.43,.54,.60),vec3(.80,.86,.89),k):mix(vec3(.03,.075,.105),vec3(.075,.15,.2),k);
  }
  /* waterfall reflection */
  if(rx>uFall.x&&rx<uFall.y&&re<top*.8) refl+=vec3(.55,.8,.88)*uFall.z*(day?.4:.55)*(.6+.4*noise(vec2(rx*.2,uTime*6.)));
  /* lamps */
  float la=0.;
  for(int i=0;i<${MAXL};i++){
    if(float(i)>=uLampN) break;
    vec3 L=uLamps[i];
    vec2 d=vec2(rx-L.x,(re-L.y)*.42);
    float dd=dot(d,d);
    la+=L.z*(exp(-dd/7.)+.12*exp(-dd/140.));
  }
  refl+=vec3(1.,.82,.55)*la*uLampOn*1.3;

  float cosT=clamp(dot(-rd,N),0.,1.);
  float F=.02+.98*pow(1.-cosT,5.);
  vec3 deep=day?vec3(.012,.17,.23):vec3(.004,.028,.045);
  float sss=day?clamp(h0*5.+.5,0.,1.)*clamp(4./z,0.,1.):clamp(h0*6.+.25,0.,1.)*clamp(2.2/z,0.,1.);
  vec3 body=deep+(day?vec3(.05,.34,.36):vec3(.01,.09,.11))*sss;
  vec3 col=mix(body,refl,F);

  /* sun / moon sparkle on the ripples */
  vec3 Ld=normalize(vec3((uMoon.x-uRes.x*.5)/uF,uMoon.y/uF,1.));
  float sp=max(dot(R,Ld),0.);
  if(day) col+=vec3(1.,.95,.8)*(pow(sp,3000.)*14.+pow(sp,600.)*1.5+pow(sp,90.)*.32+pow(sp,14.)*.07);
  else col+=vec3(1.,.93,.78)*(pow(sp,2200.)*5.+pow(sp,260.)*.35);

  /* whitewater where the falls hit the river */
  float fx=smoothstep(uFall.x,uFall.x+18.,px.x)*(1.-smoothstep(uFall.y-18.,uFall.y,px.x));
  float foam=uFall.z*fx*exp(-yb/9.)*(.55+.45*noise(P*vec2(3.,.4)+uTime*vec2(.6,2.)));
  col=mix(col,vec3(.82,.94,.98),clamp(foam,0.,1.)*.85);

  /* distance haze into the horizon */
  col=mix(col,day?vec3(.74,.88,.93):vec3(.05,.15,.2),smoothstep(30.,500.,z)*(day?.6:.55));
  if(day) col=col/(1.+col*.35)*1.35;
  gl_FragColor=vec4(col,1.);
}`;

  function initGL() {
    let gl = null;
    try { gl = waterCv.getContext("webgl", { antialias: false, alpha: false, premultipliedAlpha: false, preserveDrawingBuffer: false }); } catch (e) {}
    if (!gl) return false;
    const sh = (type, src) => {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null; }
      return s;
    };
    const vs = sh(gl.VERTEX_SHADER, VERT), fs = sh(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return false;
    const pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(pr)); return false; }
    gl.useProgram(pr);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    ["uRes", "uScale", "uTime", "uFlow", "uF", "uSkyH", "uLampOn", "uLampN", "uDay", "uMoon", "uDam", "uDamE", "uFall", "uLamps", "uRip"]
      .forEach(n => (W.u[n] = gl.getUniformLocation(pr, n)));
    W.gl = gl;
    return true;
  }

  function sizeWater() {
    if (!W.ok) return;
    const gl = W.gl;
    W.w = waterCv.clientWidth; W.h = waterCv.clientHeight;
    const small = innerWidth < 700;
    W.q = Math.min(devicePixelRatio || 1, 1.5) * (small ? .6 : .8);
    waterCv.width = Math.max(1, Math.round(W.w * W.q));
    waterCv.height = Math.max(1, Math.round(W.h * W.q));
    gl.viewport(0, 0, waterCv.width, waterCv.height);
    const SH = stage.clientHeight;
    W.f = SH * 1.05;
    W.skyH = waterCv.offsetTop;

    /* dam geometry: same math as preserveAspectRatio="xMidYMax slice" */
    const sw = damSvg.clientWidth, shh = damSvg.clientHeight;
    const sc = Math.max(sw / 1600, shh / 400), ox = (sw - 1600 * sc) / 2;
    const X = vx => ox + vx * sc, E = vy => (400 - vy) * sc;
    W.dam = [X(96), X(172), X(1428), X(1504)];
    W.damE = E(229); W.hillE = E(206);
    W.fall = [X(SPL.x0 + PIER), X(SPL.x1 - PIER)];
    W.nL = Math.min(MAXL, lampData.length);
    for (let i = 0; i < W.nL; i++) {
      W.lamps[i * 3] = X(lampData[i][0]);
      W.lamps[i * 3 + 1] = E(lampData[i][1]);
      W.lamps[i * 3 + 2] = .8;
    }
    /* moon position relative to the water canvas (undo any scene scale) */
    const cr = waterCv.getBoundingClientRect(), mr = moonEl.getBoundingClientRect();
    const s = cr.width / W.w || 1;
    W.moon = [(mr.left + mr.width / 2 - cr.left) / s, (cr.top - (mr.top + mr.height / 2)) / s, mr.width / 2 / s];
  }

  function addRipple(clientX, clientY, amp) {
    if (!W.ok) return;
    const cr = waterCv.getBoundingClientRect();
    const s = cr.width / W.w || 1;
    const x = (clientX - cr.left) / s, y = (clientY - cr.top) / s;
    if (y < 4 || x < 0 || x > W.w) return;
    const i = W.ripI++ % 8;
    W.rip[i * 4] = (x - W.w / 2) / y;
    W.rip[i * 4 + 1] = W.f / y;
    W.rip[i * 4 + 2] = (performance.now() - W.t0) / 1000;
    W.rip[i * 4 + 3] = amp;
  }

  function drawWater(ev) {
    const gl = W.gl, u = W.u;
    gl.uniform2f(u.uRes, W.w, W.h);
    gl.uniform1f(u.uScale, W.q);
    gl.uniform1f(u.uTime, (performance.now() - W.t0) / 1000);
    gl.uniform1f(u.uFlow, ev);
    gl.uniform1f(u.uF, W.f);
    gl.uniform1f(u.uSkyH, W.skyH);
    gl.uniform1f(u.uLampOn, W.day ? 0 : clamp01(ev * 1.3));
    gl.uniform1f(u.uDay, W.day);
    gl.uniform1f(u.uLampN, W.nL);
    gl.uniform3f(u.uMoon, W.moon[0], W.moon[1], W.moon[2]);
    gl.uniform4f(u.uDam, W.dam[0], W.dam[1], W.dam[2], W.dam[3]);
    gl.uniform2f(u.uDamE, W.damE, W.hillE);
    gl.uniform3f(u.uFall, W.fall[0], W.fall[1], W.fallOpen);
    gl.uniform3fv(u.uLamps, W.lamps);
    gl.uniform4fv(u.uRip, W.rip);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  W.ok = initGL();
  if (!W.ok) document.documentElement.classList.add("no-gl");
  sizeWater();
  addEventListener("resize", sizeWater);

  /* ---------------------------------------------------------
     Day / night switch: a circle of daylight (or night) spreads from the button
     --------------------------------------------------------- */
  const themeBtn = $("#themeBtn"), metaTheme = $('meta[name="theme-color"]');
  function applyTheme(t) {
    theme = t;
    root.setAttribute("data-theme", t);
    W.day = t === "day" ? 1 : 0;
    themeBtn.setAttribute("aria-checked", t === "day" ? "true" : "false");
    if (metaTheme) metaTheme.setAttribute("content", t === "day" ? "#F2FAFD" : "#03101A");
    sizeWater();                       /* the sun is bigger than the moon */
  }
  function setTheme(next, ox, oy) {
    if (next === theme) return;
    try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
    if (document.startViewTransition && !reduce) {
      const r = Math.hypot(Math.max(ox, innerWidth - ox), Math.max(oy, innerHeight - oy));
      root.style.setProperty("--vt-x", ox + "px");
      root.style.setProperty("--vt-y", oy + "px");
      root.style.setProperty("--vt-r", Math.ceil(r) + "px");
      document.startViewTransition(() => applyTheme(next));
    } else {
      root.classList.add("theme-fade");
      applyTheme(next);
      setTimeout(() => root.classList.remove("theme-fade"), 700);
    }
    splash(ox, oy, 18, 1.1);
    ripple(ox, oy, .7, 2);
  }
  themeBtn.setAttribute("aria-checked", isDay() ? "true" : "false");
  themeBtn.addEventListener("click", () => {
    const r = themeBtn.getBoundingClientRect();
    setTheme(isDay() ? "night" : "day", r.left + r.width / 2, r.top + r.height / 2);
  });

  let heroVisible = true;
  new IntersectionObserver(([e]) => (heroVisible = e.isIntersecting)).observe($(".hero"));

  /* touch the water */
  let lastRip = 0;
  stage.addEventListener("pointermove", e => {
    const now = performance.now();
    if (now - lastRip > 90) { addRipple(e.clientX, e.clientY, .45); lastRip = now; }
  });
  stage.addEventListener("pointerdown", e => addRipple(e.clientX, e.clientY, 1.4));
  /* a few raindrops so the water never looks frozen */
  if (!reduce) (function rain() {
    if (W.ok && heroVisible) {
      const cr = waterCv.getBoundingClientRect();
      addRipple(cr.left + rand(.1, .9) * cr.width, cr.top + rand(.35, .95) * cr.height, rand(.2, .45));
    }
    setTimeout(rain, rand(700, 1600));
  })();

  let fallOff = 0;
  (function heroLoop() {
    if (heroVisible) {
      const ev = energy.v;
      const open = clamp01((ev - .12) / .55);
      W.fallOpen = open;
      if (!reduce) {
        gates.forEach((g, i) => g.setAttribute("transform", `translate(0 ${-open * (26 + (i % 2) * 2)})`));
        fallOff = (fallOff + 1.5 + ev * 7) % 160;
        fallPat.setAttribute("patternTransform", `translate(0 ${fallOff})`);
      } else {
        gates.forEach(g => g.setAttribute("transform", "translate(0 -26)"));
      }
      fallsG.style.opacity = reduce ? 1 : open;
      mistG.style.opacity = reduce ? .6 : open * .9;
      if (W.ok) drawWater(reduce ? 1 : ev);
    }
    requestAnimationFrame(heroLoop);
  })();

  /* mouse parallax */
  if (ANIM && fine) {
    const dx = gsap.quickTo("#dam", "x", { duration: 1.2, ease: "power3" });
    const mx = gsap.quickTo("#moon", "x", { duration: 1.4, ease: "power3" });
    const my = gsap.quickTo("#moon", "y", { duration: 1.4, ease: "power3" });
    addEventListener("mousemove", e => {
      const nx = e.clientX / innerWidth - .5, ny = e.clientY / innerHeight - .5;
      dx(nx * -18); mx(nx * -40); my(ny * -16);
    });
  }

  /* ---------------------------------------------------------
     Terminal typing (works without GSAP)
     --------------------------------------------------------- */
  const termLines = [
    { cls: "me",  t: "you › rewrite this cursor as a CTE" },
    { cls: "bot", t: "ai  › set-based version ready" },
    { cls: "me",  t: "you › explain the execution plan" },
    { cls: "bot", t: "ai  › index seek replaced table scan" },
    { cls: "ok",  t: "you › tested, reviewed, shipped ✓" }
  ];
  const termOut = $("#termOut");
  if (!reduce) {
    let typed = false;
    new IntersectionObserver(([e], obs) => {
      if (!e.isIntersecting || typed) return;
      typed = true; obs.disconnect();
      termOut.innerHTML = "";
      const caret = document.createElement("span"); caret.className = "caret";
      let li = 0;
      const nextLine = () => {
        if (li >= termLines.length) { termOut.appendChild(caret); return; }
        const { cls, t } = termLines[li++];
        const span = document.createElement("span"); span.className = cls;
        termOut.appendChild(span); termOut.appendChild(caret);
        let ci = 0;
        const speed = cls === "bot" ? 18 : 38;
        const typeChar = () => {
          span.textContent = t.slice(0, ++ci);
          if (ci < t.length) setTimeout(typeChar, speed + rand(0, 25));
          else { termOut.insertBefore(document.createTextNode("\n"), caret); setTimeout(nextLine, cls === "me" ? 500 : 350); }
        };
        typeChar();
      };
      setTimeout(nextLine, 300);
    }, { threshold: .5 }).observe($("#term"));
  }

  /* ---------------------------------------------------------
     AI neural network canvas
     --------------------------------------------------------- */
  (function neural() {
    const cv = $("#neural"); if (!cv || reduce) return;
    const ctx = cv.getContext("2d");
    const sec = $("#ai");
    let Wd, Hd, nodes = [], pulses = [], visible = false;
    const local = { x: -999, y: -999 };

    function size() {
      Wd = sec.offsetWidth; Hd = sec.offsetHeight;
      cv.width = Wd * DPR; cv.height = Hd * DPR; ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      const n = Math.min(90, Math.round((Wd * Hd) / 16000));
      nodes = Array.from({ length: n }, () => ({ x: rand(0, Wd), y: rand(0, Hd), vx: rand(-.25, .25), vy: rand(-.25, .25) }));
    }
    size(); addEventListener("resize", size);
    sec.addEventListener("mousemove", e => { const r = sec.getBoundingClientRect(); local.x = e.clientX - r.left; local.y = e.clientY - r.top; });
    sec.addEventListener("mouseleave", () => (local.x = local.y = -999));
    new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(sec);

    (function loop() {
      if (visible) {
        ctx.clearRect(0, 0, Wd, Hd);
        const R = 140, day = isDay();
        const cLine = day ? "10,120,170" : "111,227,245", cGold = day ? "170,105,10" : "232,199,126";
        nodes.forEach(n => {
          n.x += n.vx; n.y += n.vy;
          if (n.x < 0 || n.x > Wd) n.vx *= -1;
          if (n.y < 0 || n.y > Hd) n.vy *= -1;
          const dm = Math.hypot(n.x - local.x, n.y - local.y);
          if (dm < 180) { n.x += (local.x - n.x) * .006; n.y += (local.y - n.y) * .006; }
        });
        for (let i = 0; i < nodes.length; i++) {
          for (let j = i + 1; j < nodes.length; j++) {
            const a = nodes[i], b = nodes[j], d = Math.hypot(a.x - b.x, a.y - b.y);
            if (d < R) {
              ctx.strokeStyle = `rgba(${cLine},${(1 - d / R) * (day ? .3 : .2)})`;
              ctx.lineWidth = 1;
              ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
              if (Math.random() < .0009) pulses.push({ a, b, t: 0 });
            }
          }
          const n = nodes[i], dm = Math.hypot(n.x - local.x, n.y - local.y);
          if (dm < 180) {
            ctx.strokeStyle = `rgba(${cGold},${(1 - dm / 180) * .5})`;
            ctx.beginPath(); ctx.moveTo(n.x, n.y); ctx.lineTo(local.x, local.y); ctx.stroke();
          }
          ctx.fillStyle = day ? "rgba(14,110,160,.6)" : "rgba(170,225,240,.6)";
          ctx.beginPath(); ctx.arc(n.x, n.y, 1.8, 0, Math.PI * 2); ctx.fill();
        }
        for (let i = pulses.length - 1; i >= 0; i--) {
          const p = pulses[i]; p.t += .025;
          if (p.t >= 1) { pulses.splice(i, 1); continue; }
          const x = p.a.x + (p.b.x - p.a.x) * p.t, y = p.a.y + (p.b.y - p.a.y) * p.t;
          const g = ctx.createRadialGradient(x, y, 0, x, y, 8);
          g.addColorStop(0, day ? "rgba(10,120,170,.95)" : "rgba(255,255,255,1)"); g.addColorStop(1, day ? "rgba(10,134,175,0)" : "rgba(111,227,245,0)");
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.fill();
        }
      }
      requestAnimationFrame(loop);
    })();
  })();

  /* ---------------------------------------------------------
     Skills: water pipes from the reservoir to each board
     --------------------------------------------------------- */
  const board = $("#board"), traces = $("#traces"), cpu = $("#cpu");
  let tracesDrawn = !ANIM;

  function buildTraces() {
    if (getComputedStyle(traces).display === "none") return;
    const BW = board.offsetWidth, BH = board.offsetHeight;
    traces.setAttribute("viewBox", `0 0 ${BW} ${BH}`);
    traces.innerHTML = "";
    const rel = el => ({ l: el.offsetLeft, r: el.offsetLeft + el.offsetWidth, t: el.offsetTop, b: el.offsetTop + el.offsetHeight, cy: el.offsetTop + el.offsetHeight / 2 });
    const c = rel(cpu);
    const cards = ["c1", "c2", "c3", "c4"].map(k => rel($("." + k, board)));

    const add = (d, pads) => {
      const base = svgEl("path", { d, class: "tr-base" }, traces);
      const draw = svgEl("path", { d, class: "tr-draw", pathLength: 1 }, traces);
      if (!tracesDrawn) draw.style.strokeDashoffset = 1;
      svgEl("path", { d, class: "tr-live" }, traces);
      pads.forEach(([x, y]) => svgEl("circle", { cx: x, cy: y, r: 6, class: "tr-pad" }, traces));
      return base;
    };

    cards.forEach((k, i) => {
      const left = i % 2 === 0;
      const top = i < 2;
      [-14, 14].forEach((off, j) => {
        const sy = c.cy + (top ? -30 : 30) + off;
        const sx = left ? c.l - 18 : c.r + 18;
        const ex = left ? k.r : k.l;
        const ey = k.cy + (j ? 22 : -22);
        const mx = (sx + ex) / 2 + (j ? 10 : -10) * (left ? 1 : -1);
        add(`M${sx} ${sy} H${mx} V${ey} H${ex}`, [[sx, sy], [ex, ey]]);
      });
    });
  }
  buildTraces();
  new ResizeObserver(() => buildTraces()).observe(board);

  /* tilt + glare on boards */
  if (fine && !reduce) {
    $$("[data-tilt]").forEach(card => {
      card.addEventListener("mousemove", e => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        card.style.setProperty("--mx", px * 100 + "%");
        card.style.setProperty("--my", py * 100 + "%");
        card.style.transform = `perspective(900px) rotateX(${(.5 - py) * 8}deg) rotateY(${(px - .5) * 10}deg) translateZ(0)`;
      });
      card.addEventListener("mouseleave", () => {
        card.style.transition = "transform .6s cubic-bezier(.2,.8,.2,1)";
        card.style.transform = "";
        setTimeout(() => (card.style.transition = ""), 600);
      });
    });
  }

  /* ---------------------------------------------------------
     Journey pipe geometry
     --------------------------------------------------------- */
  const track = $("#track"), jCable = $("#jCable"), jPipe = $("#jPipe"), jBase = $("#jBase"), jLive = $("#jLive"), jFlow = $("#jFlow"), jHead = $("#jHead");
  let jLen = 0, jMaskPath = null;
  function buildCable() {
    if (!ANIM) return;
    const Wt = track.scrollWidth, H = 140;
    jCable.setAttribute("width", Wt); jCable.setAttribute("height", H);
    jCable.setAttribute("viewBox", `0 0 ${Wt} ${H}`);
    jCable.style.width = Wt + "px";
    let d = `M0 ${H / 2}`, seg = 520, k = 0;
    for (let x = 0; x < Wt; x += seg, k++) d += ` Q${x + seg / 2} ${k % 2 ? H * .9 : H * .1} ${x + seg} ${H / 2}`;
    [jPipe, jBase, jLive, jFlow].forEach(p => p.setAttribute("d", d));
    if (!jMaskPath) {
      const defs = $("defs", jCable);
      const mask = svgEl("mask", { id: "jMask", maskUnits: "userSpaceOnUse" }, defs);
      jMaskPath = svgEl("path", { fill: "none", stroke: "#fff", "stroke-width": 14, "stroke-linecap": "round" }, mask);
      jFlow.setAttribute("mask", "url(#jMask)");
    }
    jMaskPath.setAttribute("d", d);
    jLen = jLive.getTotalLength();
    jLive.style.strokeDasharray = jLen;
    jMaskPath.style.strokeDasharray = jLen;
    setCable(0);
  }
  function setCable(p) {
    if (!jLen) return;
    jLive.style.strokeDashoffset = jLen * (1 - p);
    jMaskPath.style.strokeDashoffset = jLen * (1 - p);
    const pt = jLive.getPointAtLength(jLen * p);
    jHead.setAttribute("cx", pt.x); jHead.setAttribute("cy", pt.y);
  }

  /* email: Gmail compose in a new tab on computers, the Gmail app (mailto) on phones */
  const MAIL_TO = "vijeysachin1605@gmail.com", MAIL_SUBJECT = "Hello Vijey";
  const GMAIL_URL = `https://mail.google.com/mail/?view=cm&fs=1&to=${MAIL_TO}&su=${encodeURIComponent(MAIL_SUBJECT)}`;
  const MAILTO_URL = `mailto:${MAIL_TO}?subject=${encodeURIComponent(MAIL_SUBJECT)}`;
  const isPhone = matchMedia("(pointer: coarse)").matches && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  $$(".js-mail").forEach(a => {
    if (isPhone) { a.href = MAILTO_URL; a.removeAttribute("target"); }
  });
  /* the tab is opened during the click (so pop-up blockers allow it), then sent to Gmail */
  function prepareMail() {
    if (isPhone) return null;
    const w = window.open("about:blank", "_blank");
    if (w) w.opener = null;
    return w;
  }
  function openMail(w) {
    if (isPhone) location.href = MAILTO_URL;
    else if (w && !w.closed) w.location.href = GMAIL_URL;
    else location.href = GMAIL_URL;
  }

  /* big contact valve */
  const big = $("#bigSwitch");
  big.addEventListener("click", () => {
    if (big.classList.contains("on")) return;
    big.classList.add("on");
    const mailTab = prepareMail();
    $(".bigswitch__label", big).textContent = "Connecting you…";
    const r = big.getBoundingClientRect();
    const ox = r.left + 40, oy = r.top + r.height / 2;
    splash(ox, oy, 46, 1.8);
    for (let i = 0; i < 4; i++) setTimeout(() => ripple(ox + rand(-30, 30), oy + rand(-10, 10), 1.4, 2), i * 120);
    setTimeout(() => {
      openMail(mailTab);
      setTimeout(() => { big.classList.remove("on"); $(".bigswitch__label", big).textContent = "Open the valve"; }, 1500);
    }, 900);
  });

  /* water levels in the tanks + the PWD word (static fallback first) */
  const tankY = pct => 186 - pct * 168;
  $$(".gauge").forEach(g => $(".t-water", g).setAttribute("transform", `translate(0 ${tankY(+g.dataset.value / +g.dataset.max)})`));
  const pwdLevel = $("#pwdLevel");
  pwdLevel.setAttribute("transform", "translate(0 40)");


  /* ---------------------------------------------------------
     Tamil Nadu PWD water lorry
     - the water inside the tank really sloshes (a small spring model:
       accelerate and it piles up at the back, brake and it surges forward)
     - the wheels turn exactly as far as the lorry travels
     - at the stop, the outlet opens and the tank drains onto the road
     Works without GSAP too (parked, with gently moving water).
     --------------------------------------------------------- */
  const lz = {
    truck: $("#truck"), stage: $("#lzStage"),
    w1: $("#lzW1"), w2: $("#lzW2"), surf: $("#lzSurf"), spark: $("#lzSpark"), bub: $("#lzBubbles"),
    tubeW: $("#lzTubeW"), valve: $("#lzValve"), brake: $("#lzBrake"),
    stream: $("#lzStream"), stOut: $("#lzStOut"), stIn: $("#lzStIn"), stEnd: $("#lzStEnd"),
    pud: $("#lzPuddle"), pudE: $("#lzPudE"), pudR1: $("#lzPudR1"), pudR2: $("#lzPudR2"),
    pct: $("#lzPct"), bar: $("#lzBar"), spins: $$("#truck .lz-spin"),
    S: { x: 0, level: ANIM ? 1 : .78, flow: 0, brake: 0, valve: 0, pud: 0 },   /* driven by the scroll timeline */
    ang: 0, angV: 0, ph: 0, wheel: 0, lastX: 0, vx: 0, pvx: 0, vis: false, last: 0, tw: 1000, pc: -1, sT: 0, bubs: []
  };
  const lzTruckLeft = () => parseFloat(getComputedStyle(lz.truck).left) || 0;
  const lzStartX = () => -(lzTruckLeft() + lz.truck.getBoundingClientRect().width + 80);
  function lzMetrics() { lz.tw = lz.truck.getBoundingClientRect().width || 1000; }
  lzMetrics(); addEventListener("resize", lzMetrics);

  for (let i = 0; i < 10; i++) {
    const c = svgEl("circle", { r: (1.2 + Math.random() * 2.8).toFixed(1), cx: 0, cy: 0 }, lz.bub);
    lz.bubs.push({ c, x: rand(124, 376), y: rand(130, 226), s: rand(14, 36), p: rand(0, 6.28) });
  }
  new IntersectionObserver(([e]) => (lz.vis = e.isIntersecting), { rootMargin: "100px" }).observe(lz.stage);

  (function lzFrame(now) {
    requestAnimationFrame(lzFrame);
    if (!lz.vis) { lz.last = now; return; }
    const dt = Math.min(.05, Math.max(.001, (now - (lz.last || now)) / 1000)); lz.last = now;
    const S = lz.S, day = isDay();

    /* motion: how far the lorry moved, in drawing units */
    const k = 1000 / lz.tw;
    const dx = (S.x - lz.lastX) * k; lz.lastX = S.x;
    lz.vx += (dx / dt - lz.vx) * Math.min(1, dt * 14);
    const acc = Math.max(-4500, Math.min(4500, (lz.vx - lz.pvx) / dt)); lz.pvx = lz.vx;

    /* wheels roll without slipping (tyre radius 44) */
    lz.wheel += dx / 44 * 57.2958;
    const rot = "rotate(" + lz.wheel.toFixed(2) + ")";
    for (let i = 0; i < lz.spins.length; i++) lz.spins[i].setAttribute("transform", rot);
    const bob = reduce ? 0 : Math.sin(now * .021) * Math.min(1.1, Math.abs(lz.vx) * .0009);
    lz.truck.style.transform = ANIM ? "translate3d(" + S.x.toFixed(1) + "px," + bob.toFixed(2) + "px,0)" : "";

    /* water sloshing: a damped spring pushed by the acceleration */
    lz.angV += (-62 * lz.ang - 3.4 * lz.angV + .0065 * acc) * dt;
    lz.ang += lz.angV * dt;
    lz.ang = Math.max(-.42, Math.min(.42, lz.ang));
    const slope = Math.tan(lz.ang) * .55;
    const A = 1.6 + Math.min(9, Math.abs(lz.angV) * 10 + Math.abs(lz.vx) * .0035 + S.flow * 1.2);
    if (!reduce) lz.ph += dt * (1.4 + Math.abs(lz.vx) * .004 + S.flow * 1.6);
    const yL = 222 - S.level * 108;
    let d1 = "M108 244", d2 = "M108 244", ds = "";
    for (let x = 108, i = 0; x <= 392; x += 8, i++) {
      const base = yL + (x - 250) * slope;
      const y1 = base + A * Math.sin(x * .05 + lz.ph) + A * .4 * Math.sin(x * .12 - lz.ph * 1.4);
      const y2 = base + 2.5 + A * .85 * Math.sin(x * .045 - lz.ph * .8 + 1.6);
      d1 += "L" + x + " " + y1.toFixed(1); d2 += "L" + x + " " + y2.toFixed(1);
      ds += (i ? "L" : "M") + x + " " + y1.toFixed(1);
    }
    lz.w1.setAttribute("d", d1 + "L392 244Z");
    lz.w2.setAttribute("d", d2 + "L392 244Z");
    lz.surf.setAttribute("d", ds);
    let sp = "";
    for (let i = 0; i < 4; i++) {
      const sx = 124 + ((lz.ph * 38 + i * 71) % 250);
      const sy = yL + (sx - 250) * slope + A * Math.sin(sx * .05 + lz.ph) - 2;
      sp += "M" + sx.toFixed(1) + " " + sy.toFixed(1) + "l7 0";
    }
    lz.spark.setAttribute("d", sp);
    if (!reduce) for (const b of lz.bubs) {
      b.y -= b.s * dt * (1 + S.flow * 1.6 + Math.abs(lz.vx) * .002);
      if (b.y < yL + 5) { b.y = 225; b.x = rand(124, 376); }
      b.c.setAttribute("cx", (b.x + Math.sin(b.y * .08 + b.p) * 3).toFixed(1));
      b.c.setAttribute("cy", b.y.toFixed(1));
    }
    const th = Math.max(0, S.level * 108 + 4);
    lz.tubeW.setAttribute("y", (226 - th).toFixed(1)); lz.tubeW.setAttribute("height", th.toFixed(1));

    /* brake light + valve wheel */
    lz.brake.setAttribute("opacity", (S.brake * (day ? .3 : 1)).toFixed(2));
    lz.valve.setAttribute("transform", "rotate(" + (S.valve * 540).toFixed(1) + ")");

    /* the outlet: stream, splash, puddle */
    const f = S.flow;
    lz.stream.setAttribute("opacity", f > .01 ? 1 : 0);
    if (f > .01) {
      const ex = -28 - 24 * f;
      const d = "M14 273 C" + (-6 - 10 * f).toFixed(1) + " 273 " + (-22 - 16 * f).toFixed(1) + " 302 " + ex.toFixed(1) + " 342";
      lz.stOut.setAttribute("d", d); lz.stIn.setAttribute("d", d);
      lz.stOut.setAttribute("stroke-width", (1 + 8 * f).toFixed(1));
      lz.stIn.setAttribute("stroke-width", (.6 + 3 * f).toFixed(1));
      lz.stEnd.setAttribute("cx", ex.toFixed(1));
      lz.pudE.setAttribute("cx", (ex - 8).toFixed(1));
      lz.pudR1.setAttribute("cx", (ex - 8).toFixed(1)); lz.pudR2.setAttribute("cx", (ex - 8).toFixed(1));
      lz.sT += dt;
      if (lz.sT > .05 && f > .2) {
        lz.sT = 0;
        const r = lz.stEnd.getBoundingClientRect();
        splash(r.left, r.top, 1 + ((f * 2) | 0), .3 + .5 * f);
        if (Math.random() < .12) ripple(r.left - rand(0, 30), r.top, .45, 1);
      }
    }
    lz.pud.setAttribute("opacity", Math.min(1, S.pud * 4).toFixed(2));
    if (S.pud > .001) {
      const rx = 6 + 118 * S.pud, ry = 2 + 13 * S.pud;
      lz.pudE.setAttribute("rx", rx.toFixed(1)); lz.pudE.setAttribute("ry", ry.toFixed(1));
      lz.pudR1.setAttribute("rx", (rx * .55).toFixed(1)); lz.pudR1.setAttribute("ry", (ry * .55).toFixed(1));
      lz.pudR2.setAttribute("rx", (rx * .55).toFixed(1)); lz.pudR2.setAttribute("ry", (ry * .55).toFixed(1));
    }

    const pc = Math.round(S.level * 100);
    if (pc !== lz.pc) { lz.pc = pc; lz.pct.textContent = pc; lz.bar.style.transform = "scaleX(" + S.level.toFixed(3) + ")"; }
  })(0);

  /* ---------------------------------------------------------
     No GSAP? Stop here: the page is already readable.
     --------------------------------------------------------- */
  if (!ANIM) {
    $("#loader")?.remove();
    return;
  }

  /* ---------------------------------------------------------
     Smooth scroll (Lenis)
     --------------------------------------------------------- */
  let lenis = null;
  if (window.Lenis) {
    lenis = new Lenis({ lerp: .085, smoothWheel: true });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    lenis.stop();
  }
  $$("a[href^='#']").forEach(a => a.addEventListener("click", e => {
    const id = a.getAttribute("href");
    const target = id === "#top" ? 0 : $(id);
    if (target === null) return;
    e.preventDefault();
    if (lenis) lenis.scrollTo(target, { offset: 0, duration: 1.6 });
    else (target === 0 ? scrollTo({ top: 0, behavior: "smooth" }) : target.scrollIntoView({ behavior: "smooth" }));
  }));

  /* ---------------------------------------------------------
     Split texts
     --------------------------------------------------------- */
  const nameChars  = split($("#heroName"));
  const line2Chars = split($("#heroLine2 .l2"));
  const aboutWords = split($("#aboutBig"), "words");
  const contactChars = split($("#contactTitle"));
  const h2Words = $$(".split-up").map(h => split(h, "words"));

  /* ---------------------------------------------------------
     Intro: the dam cracks open. Pressure builds, cracks spread and leak,
     the wall shatters and the water bursts out into the hero.
     --------------------------------------------------------- */
  const loader = $("#loader");
  document.body.classList.add("loading");
  gsap.set([...nameChars, ...$$(".hello, .hero__sub, .tags li, .cue, .top")], { opacity: 0 });
  gsap.set(["#damG", "#lamps", "#lampGlowG"], { opacity: 0, y: 24 });
  gsap.set(".moon", { opacity: 0 });
  gsap.set(".water", { opacity: 0 });

  const dm = $(".dm"), dmShards = $("#dmShards"), dmSvg = $("#dmCracks"), dmWater = $(".dm__water");
  const DW = innerWidth, DH = innerHeight;
  const dmC = [50 + rand(-5, 5), 50 + rand(-5, 5)];          /* where the wall gives way (in %) */
  const NR = DW < 700 ? 8 : 11, TAU = Math.PI * 2;
  const norm = a => ((a % TAU) + TAU) % TAU;
  const edgeLen = a => {
    const dx = Math.cos(a), dy = Math.sin(a); let s = 1e9;
    if (dx > 1e-6) s = Math.min(s, (100 - dmC[0]) / dx); else if (dx < -1e-6) s = Math.min(s, (0 - dmC[0]) / dx);
    if (dy > 1e-6) s = Math.min(s, (100 - dmC[1]) / dy); else if (dy < -1e-6) s = Math.min(s, (0 - dmC[1]) / dy);
    return s;
  };
  const cl = v => Math.max(0, Math.min(100, v));
  const rays = Array.from({ length: NR }, (_, i) => norm((i / NR) * TAU + rand(-.2, .2)))
    .sort((a, b) => a - b)
    .map(a => {
      const S = edgeLen(a), nx = -Math.sin(a), ny = Math.cos(a);
      const pts = [[dmC[0], dmC[1]]];
      [.15, .31, .48, .66, .83].forEach(t => {
        const j = rand(-2.6, 2.6) * (1 - t * .35);
        pts.push([cl(dmC[0] + Math.cos(a) * S * t + nx * j), cl(dmC[1] + Math.sin(a) * S * t + ny * j)]);
      });
      pts.push([dmC[0] + Math.cos(a) * S, dmC[1] + Math.sin(a) * S]);
      return { a, pts };
    });
  const corners = [[0, 0], [100, 0], [100, 100], [0, 100]].map(([x, y]) => ({ x, y, a: norm(Math.atan2(y - dmC[1], x - dmC[0])) }));
  const shards = rays.map((A, i) => {
    const B = rays[(i + 1) % NR], span = norm(B.a - A.a) || TAU;
    const cs = corners.map(c => ({ ...c, d: norm(c.a - A.a) })).filter(c => c.d > 0 && c.d < span).sort((p, q) => p.d - q.d);
    const poly = [...A.pts, ...cs.map(c => [c.x, c.y]), ...B.pts.slice().reverse()];
    const el = document.createElement("div");
    el.className = "dm__shard";
    el.style.clipPath = "polygon(" + poly.map(([x, y]) => x.toFixed(2) + "% " + y.toFixed(2) + "%").join(",") + ")";
    dmShards.appendChild(el);
    return { el, mid: A.a + span / 2 };
  });

  /* the cracks (main rays plus short branches), drawn in pixels */
  dmSvg.setAttribute("viewBox", "0 0 " + DW + " " + DH);
  dmSvg.setAttribute("preserveAspectRatio", "none");
  const px = ([x, y]) => (x * DW / 100).toFixed(1) + " " + (y * DH / 100).toFixed(1);
  const cracks = [];
  const addCrack = (pts, delay, rayPts) => {
    const d = "M" + pts.map(px).join(" L");
    const g = svgEl("path", { d, class: "dm-g", pathLength: 1 }, dmSvg);
    const c = svgEl("path", { d, class: "dm-c", pathLength: 1 }, dmSvg);
    g.style.strokeDasharray = c.style.strokeDasharray = 1;
    g.style.strokeDashoffset = c.style.strokeDashoffset = 1;
    cracks.push({ g, c, delay, pts: rayPts || pts });
  };
  rays.forEach((r, i) => {
    addCrack(r.pts, i * .03);
    for (let b = 0; b < 2; b++) {
      const k = 2 + ((Math.random() * 3) | 0), o = r.pts[k], a = r.a + (b ? 1 : -1) * rand(.45, .9), L = rand(5, 11);
      addCrack([o, [cl(o[0] + Math.cos(a) * L), cl(o[1] + Math.sin(a) * L)]], .12 + i * .03 + b * .08);
    }
  });

  const ldNum = $("#ldNum"), ldBar = $("#ldBar"), ldTxt = $("#ldTxt");
  const dmWords = [[0, "Holding back the reservoir"], [34, "Pressure rising"], [68, "Cracks are spreading"], [97, "Let it flow."]];
  const lvl = { v: 0 };
  let shake = true, wordI = -1;
  function dmUpdate() {
    const v = lvl.v, p = v / 100;
    ldNum.textContent = String(Math.round(v)).padStart(3, "0");
    ldBar.style.transform = "scaleX(" + p + ")";
    let wi = 0; dmWords.forEach((w, i) => { if (v >= w[0]) wi = i; });
    if (wi !== wordI) { wordI = wi; ldTxt.textContent = dmWords[wi][1]; }
    dmSvg.style.setProperty("--gw", (1.5 + 9 * p * p).toFixed(2) + "px");
    dmSvg.style.setProperty("--cw", (.7 + 2.4 * p).toFixed(2) + "px");
    cracks.forEach(cr => {
      const k = Math.max(0, Math.min(1, (p - cr.delay) / .5));
      cr.g.style.strokeDashoffset = cr.c.style.strokeDashoffset = (1 - k).toFixed(3);
      cr.k = k;
    });
    if (shake) gsap.set(dm, { x: (Math.random() - .5) * p * 7, y: (Math.random() - .5) * p * 7 });
    /* water spits out of the cracks */
    if (Math.random() < p * .45) {
      const cr = cracks[(Math.random() * cracks.length) | 0];
      if (cr.k > .25) {
        const idx = 1 + ((Math.random() * Math.floor((cr.pts.length - 1) * cr.k)) | 0);
        const q = cr.pts[Math.min(idx, cr.pts.length - 1)];
        splash(q[0] * DW / 100, q[1] * DH / 100, 1 + ((p * 3) | 0), .5 + p * .5);
      }
    }
  }

  function dmBurst() {
    shake = false;
    gsap.set(dm, { x: 0, y: 0 });
    loader.style.background = "transparent";
    const cx = dmC[0] * DW / 100, cy = dmC[1] * DH / 100;
    splash(cx, cy, 80, 2.4);
    for (let i = 0; i < 4; i++) setTimeout(() => ripple(cx + rand(-160, 160), cy + rand(-90, 160), 2, 2), i * 110);
  }

  const burstD = Math.max(DW, DH);
  gsap.timeline()
    .to(lvl, { v: 100, duration: 2.7, ease: "power2.in", onUpdate: dmUpdate })
    .add("burst", "+=.12")
    .add(dmBurst, "burst")
    .to(".dm__ui, #dmCracks", { opacity: 0, duration: .2 }, "burst")
    .to(shards.map(s => s.el), {
      x: i => Math.cos(shards[i].mid) * burstD * rand(.8, 1.3), y: i => Math.sin(shards[i].mid) * burstD * rand(.8, 1.3),
      rotation: () => rand(-30, 30), scale: 1.3, duration: 1.05, ease: "power3.in", stagger: { each: .02, from: "random" }
    }, "burst")
    .fromTo(".loader__flash", { opacity: 0 }, { opacity: .9, duration: .08 }, "burst")
    .to(".loader__flash", { opacity: 0, duration: .5 })
    .to(dmWater, { yPercent: 106, duration: 1.15, ease: "expo.in" }, "burst+=.5")
    .add(heroIntro, "burst+=.75")
    .add(() => {
      loader.remove();
      document.body.classList.remove("loading");
      lenis && lenis.start();
      ScrollTrigger.refresh();
      sizeWater();
    }, "burst+=1.8");

  function heroIntro() {
    gsap.to(".top", { opacity: 1, y: 0, duration: 1, ease: "power3.out", startAt: { y: -30 } });
    gsap.to(".water", { opacity: 1, duration: 1.6, ease: "power2.out" });
    gsap.to(".moon", { opacity: 1, duration: 2.4, ease: "power2.out", delay: .2 });
    gsap.to(["#damG", "#lampGlowG", "#lamps"], { opacity: 1, y: 0, duration: 2, ease: "expo.out", delay: .15 });
    gsap.fromTo(nameChars, { opacity: 0, yPercent: 110, rotateX: -90 },
      { opacity: 1, yPercent: 0, rotateX: 0, duration: 1.2, stagger: .045, ease: "expo.out", delay: .1 });
    gsap.fromTo([".hello", ".hero__sub", ".tags li", ".cue"], { opacity: 0, y: 30 },
      { opacity: 1, y: 0, duration: .9, stagger: .08, ease: "power3.out", delay: .5 });

    /* a wave of light running through the name, forever */
    gsap.timeline({ repeat: -1, repeatDelay: 3.5, delay: 2.5 })
      .to(nameChars, { "--lit": 1, duration: .14, stagger: .05 })
      .to(nameChars, { "--lit": 0, duration: .6, stagger: .05 }, .2);
  }

  /* ---------------------------------------------------------
     HERO scroll film: gates open, lamps light, camera dives
     --------------------------------------------------------- */
  gsap.set(line2Chars, { opacity: 0, yPercent: 60, rotateX: -80 });
  gsap.set("#heroLine2 small", { opacity: 0, y: 20 });

  const heroTL = gsap.timeline({
    defaults: { ease: "none" },
    scrollTrigger: { trigger: ".hero", start: "top top", end: "+=280%", scrub: 1, pin: true, anticipatePin: 1 }
  });
  heroTL
    .to(".hero__intro", { y: -140, opacity: 0, filter: "blur(10px)", duration: 1 }, 0)
    .to(energy, { v: 1, duration: 1.4 }, 0)
    .to(".scene", { scale: 1.22, duration: 1.6 }, 0)
    .to(lights, { opacity: .95, duration: .04, stagger: { amount: 1.2, from: "random" } }, .2)
    .to("#heroLine2", { "--shade": 1, duration: .5 }, 1.0)
    .to(line2Chars, { opacity: 1, yPercent: 0, rotateX: 0, duration: .5, stagger: .025, ease: "power2.out" }, 1.0)
    .to("#heroLine2 small", { opacity: 1, y: 0, duration: .4 }, 1.5)
    .to(".scene", { scale: 3.4, duration: 1.5, ease: "power2.in" }, 1.6)
    .to("#heroLine2", { scale: 1.35, opacity: 0, filter: "blur(12px)", duration: .6 }, 2.55)
    .to(".hero__flash", { opacity: .95, duration: .2 }, 2.8)
    .to(".hero__flash", { opacity: 0, duration: .35 }, 3.0);

  /* ---------------------------------------------------------
     Marquee reacting to scroll speed
     --------------------------------------------------------- */
  const mq1 = gsap.to("#mq1", { xPercent: -50, duration: 32, ease: "none", repeat: -1 });
  const mq2 = gsap.fromTo("#mq2", { xPercent: -50 }, { xPercent: 0, duration: 36, ease: "none", repeat: -1 });
  const skew = gsap.quickTo(".marquee__row", "skewX", { duration: .4, ease: "power3" });
  ScrollTrigger.create({
    trigger: ".marquee", start: "top bottom", end: "bottom top",
    onUpdate: self => {
      const v = self.getVelocity();
      const ts = 1 + Math.min(Math.abs(v) / 250, 6);
      gsap.to([mq1, mq2], { timeScale: ts, duration: .3, overwrite: true });
      skew(gsap.utils.clamp(-12, 12, v / -120));
    },
    onLeave: () => gsap.to([mq1, mq2], { timeScale: 1 }),
    onLeaveBack: () => gsap.to([mq1, mq2], { timeScale: 1 })
  });
  ScrollTrigger.addEventListener("scrollEnd", () => { gsap.to([mq1, mq2], { timeScale: 1, duration: .8 }); skew(0); });

  /* ---------------------------------------------------------
     PROFILE: rising water turns Developer into PWD
     --------------------------------------------------------- */
  const profile = $(".profile"), portrait = $("#portrait"), pfFigure = $("#pfFigure");
  const layTech = $(".pf-tech"), layHolo = $(".pf-holo"), layPwd = $(".pf-pwd");
  const beam = $("#pfBeam"), pct = $("#pfPct"), bigWord = $("#bigWord");
  profile.classList.remove("is-pwd");
  bigWord.textContent = "DEVELOPER";

  /* text scramble for the giant background word */
  const glyphs = "01~≈#%&<>/{}ABCDEFXYZ";
  let scrambleId = 0;
  function scramble(el, to) {
    const id = ++scrambleId, from = el.textContent, len = Math.max(from.length, to.length);
    let f = 0;
    const total = 26;
    (function step() {
      if (id !== scrambleId) return;
      let out = "";
      for (let i = 0; i < len; i++) {
        const lockAt = (i / len) * total * .7 + total * .3;
        if (f >= lockAt) out += to[i] || "";
        else out += glyphs[(Math.random() * glyphs.length) | 0];
      }
      el.textContent = out;
      if (++f <= total) requestAnimationFrame(step); else el.textContent = to;
    })();
  }

  let mode = "dev";
  function setMode(next) {
    if (next === mode) return;
    mode = next;
    profile.classList.toggle("is-pwd", next === "pwd");
    scramble(bigWord, next === "pwd" ? "PWD" : "DEVELOPER");
  }

  const BAND = 14;              /* height (%) of the glowing band just under the surface */
  const sw = { p: 0 };
  let lastP = 0, done = false;

  function renderSwap() {
    const raw = sw.p;                                   /* 0 .. 100 + BAND */
    const p = Math.min(100, raw);
    const surf = 100 - p;                               /* surface, % from the top */
    const holoEnd = Math.max(0, Math.min(100, 100 - raw + BAND));
    layTech.style.clipPath = `inset(0% 0% ${p}% 0%)`;
    layHolo.style.clipPath = `inset(${surf}% 0% ${100 - holoEnd}% 0%)`;
    layPwd.style.clipPath  = `inset(${holoEnd}% 0% 0% 0%)`;
    beam.style.top = surf + "%";
    beam.style.opacity = raw > 0.5 && raw < 99.5 ? 1 : 0;
    pct.textContent = Math.round(p);

    /* droplets jump off the surface while it moves */
    const moved = Math.abs(raw - lastP);
    if (moved > .05 && raw > 0 && raw < 100) {
      const r = pfFigure.getBoundingClientRect();
      const y = r.top + r.height * surf / 100;
      for (let i = 0; i < Math.min(4, 1 + moved * 3); i++) splash(r.left + r.width * rand(.1, .9), y, 1, .8);
      if (Math.random() < .12) ripple(r.left + r.width * rand(.2, .8), y, .5, 1);
      layTech.style.transform = `translateX(${rand(-2, 2)}px)`;
      clearTimeout(renderSwap.t);
      renderSwap.t = setTimeout(() => (layTech.style.transform = ""), 90);
    }

    setMode(p >= 50 ? "pwd" : "dev");

    if (raw >= 100 + BAND - .5 && lastP < 100 + BAND - .5 && !done) {
      done = true;
      const r = portrait.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height * .35;
      splash(cx, cy, 60, 2.2);
      for (let i = 0; i < 4; i++) setTimeout(() => ripple(cx + rand(-120, 120), cy + rand(-60, 160), 2, 2), i * 90);
      gsap.fromTo(".pf-flash", { opacity: .9 }, { opacity: 0, duration: .8, ease: "power2.out" });
      gsap.fromTo(".pf-ring", { scale: .9 }, { scale: 1, duration: 1.2, ease: "elastic.out(1,.4)" });
    }
    if (raw < 90) done = false;
    lastP = raw;
  }
  renderSwap();

  gsap.from([".pf-head > *", ".pf-side"], {
    y: 60, opacity: 0, stagger: .08, duration: 1, ease: "expo.out", clearProps: "opacity,transform",
    scrollTrigger: { trigger: profile, start: "top 70%", toggleActions: "play none none reverse" }
  });
  gsap.from(portrait, {
    scale: .85, opacity: 0, duration: 1.2, ease: "expo.out",
    scrollTrigger: { trigger: profile, start: "top 70%", toggleActions: "play none none reverse" }
  });
  gsap.timeline({
    scrollTrigger: { trigger: profile, start: "top top", end: "+=240%", scrub: .8, pin: true, anticipatePin: 1 }
  })
    .to({}, { duration: .25 })
    .to(sw, { p: 100 + BAND, duration: 1.4, ease: "none", onUpdate: renderSwap })
    .to({}, { duration: .45 });

  if (fine) {
    const ry = gsap.quickTo(portrait, "rotationY", { duration: 1, ease: "power3" });
    const rx = gsap.quickTo(portrait, "rotationX", { duration: 1, ease: "power3" });
    gsap.set(portrait, { transformPerspective: 1200 });
    profile.addEventListener("mousemove", e => {
      ry((e.clientX / innerWidth - .5) * 14);
      rx((e.clientY / innerHeight - .5) * -8);
    });
  }

  /* ---------------------------------------------------------
     JOURNEY: horizontal pinned scroll
     --------------------------------------------------------- */
  buildCable();
  const dist = () => track.scrollWidth - innerWidth;
  const chapNum = $("#chapNum"), chapBar = $("#chapBar");
  const hz = gsap.to(track, {
    x: () => -dist(), ease: "none",
    scrollTrigger: {
      trigger: ".journey", start: "top top", end: () => "+=" + dist() * 1.1,
      pin: true, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1,
      onRefresh: buildCable,
      onUpdate: self => {
        setCable(self.progress);
        chapBar.style.transform = `scaleX(${self.progress})`;
        chapNum.textContent = "0" + Math.min(4, Math.floor(self.progress * 3.999) + 1);
      }
    }
  });

  $$(".panel").forEach((panel, i) => {
    const items = $$(".rv", panel);
    gsap.from(items, {
      y: 90, opacity: 0, rotateX: -25, duration: 1, stagger: .1, ease: "expo.out",
      scrollTrigger: i === 0
        ? { trigger: ".journey", start: "top 70%", toggleActions: "play none none reverse" }
        : { trigger: panel, containerAnimation: hz, start: "left 75%", toggleActions: "play none none reverse" }
    });
    const lines = $$(".ln", panel);
    if (lines.length) gsap.from(lines, {
      x: -30, opacity: 0, duration: .6, stagger: .08, ease: "power3.out",
      scrollTrigger: i === 0
        ? { trigger: ".journey", start: "top 50%", toggleActions: "play none none reverse" }
        : { trigger: panel, containerAnimation: hz, start: "left 55%", toggleActions: "play none none reverse" }
    });
  });

  /* ---------------------------------------------------------
     LORRY: scroll sends the lorry in, it brakes, the outlet opens
     --------------------------------------------------------- */
  const lzTL = gsap.timeline({
    defaults: { ease: "none" },
    scrollTrigger: { trigger: "#lorry", start: "top top", end: "+=260%", scrub: .8, pin: true, anticipatePin: 1, invalidateOnRefresh: true, onRefresh: lzMetrics }
  });
  lzTL
    .fromTo(lz.S, { x: lzStartX }, { x: 0, duration: 4.2, ease: "power2.out" }, 0)
    .to(lz.S, { brake: 1, duration: .3 }, 3.5)
    .to(lz.S, { valve: 1, duration: .8, ease: "power2.inOut" }, 4.3)
    .to(lz.S, { brake: 0, duration: .4 }, 4.6)
    .to(lz.S, { flow: 1, duration: .7, ease: "power1.out" }, 4.7)
    .to(lz.S, { level: .34, duration: 4.6 }, 4.8)
    .to(lz.S, { pud: 1, duration: 3.6, ease: "power1.out" }, 5)
    .to(lz.S, { flow: 0, valve: 0, duration: .6, ease: "power1.in" }, 9.3)
    .to({}, { duration: .5 });
  gsap.from(".lorry__head > *", {
    y: 50, opacity: 0, duration: 1, stagger: .1, ease: "expo.out", clearProps: "opacity,transform",
    scrollTrigger: { trigger: "#lorry", start: "top 65%", toggleActions: "play none none reverse" }
  });

  /* the PWD letters fill with water */
  const pwdFill = { y: 262 };
  const setPwd = () => pwdLevel.setAttribute("transform", `translate(0 ${pwdFill.y.toFixed(1)})`);
  setPwd();
  gsap.to(pwdFill, {
    y: 40, ease: "none", onUpdate: setPwd,
    scrollTrigger: {
      trigger: $$(".panel")[2], containerAnimation: hz, start: "left 60%", end: "center 50%", scrub: true,
      onLeave: () => {
        const r = $("#pwdWord").getBoundingClientRect();
        splash(r.left + r.width / 2, r.top + r.height * .3, 40, 1.8);
        ripple(r.left + r.width / 2, r.top + r.height / 2, 2.2, 3);
      }
    }
  });

  /* ---------------------------------------------------------
     Section headings: words rise in
     --------------------------------------------------------- */
  h2Words.forEach(words => {
    gsap.from(words, {
      yPercent: 100, opacity: 0, rotate: 4, duration: 1, stagger: .07, ease: "expo.out",
      scrollTrigger: { trigger: words[0].closest(".split-up"), start: "top 85%", toggleActions: "play none none reverse" }
    });
  });

  /* ---------------------------------------------------------
     ABOUT: a wave of light runs through the paragraph
     --------------------------------------------------------- */
  gsap.set(aboutWords, { opacity: .12 });
  const aboutTL = gsap.timeline({
    scrollTrigger: { trigger: "#aboutBig", start: "top 80%", end: "bottom 45%", scrub: .6 }
  });
  aboutWords.forEach((w, i) => {
    aboutTL.to(w, { opacity: 1, "--lit": 1, duration: .3 }, i * .12)
           .to(w, { "--lit": 0, duration: .6 }, i * .12 + .3);
  });

  /* tanks fill up */
  $$(".gauge").forEach((g, i) => {
    const val = +g.dataset.value, max = +g.dataset.max, dec = +g.dataset.dec, suf = g.dataset.suffix || "";
    const waterG = $(".t-water", g), num = $(".gauge__num b", g), ticks = $(".t-ticks", g);
    const target = tankY(val / max);
    const st = { y: 200, v: 0 };
    const apply = () => {
      waterG.setAttribute("transform", `translate(0 ${st.y.toFixed(1)})`);
      num.textContent = st.v.toFixed(dec) + suf;
    };
    apply();
    gsap.set(ticks, { strokeDashoffset: 100 });
    gsap.timeline({
      scrollTrigger: { trigger: g, start: "top 85%", toggleActions: "play none none reverse" },
      delay: i * .15
    })
      .from(g, { y: 60, opacity: 0, duration: .8, ease: "expo.out" })
      .to(ticks, { strokeDashoffset: 0, duration: 1.4, ease: "power3.out" }, .2)
      .to(st, { y: target, v: val, duration: 2, ease: "power3.out", onUpdate: apply }, .2);
  });

  /* ---------------------------------------------------------
     SKILLS: open the reservoir, water runs through the pipes
     --------------------------------------------------------- */
  gsap.set(".card", { opacity: 0, y: 60 });
  gsap.set(".chips li", { opacity: .15 });
  gsap.set(".cpu", { scale: .8, opacity: 0 });
  ScrollTrigger.create({
    trigger: board, start: "top 70%", once: true,
    onEnter: () => {
      const tl = gsap.timeline();
      tl.to(".cpu", { scale: 1, opacity: 1, duration: .8, ease: "back.out(2)" })
        .add(() => {
          board.classList.add("on");
          const r = cpu.getBoundingClientRect();
          splash(r.left + r.width / 2, r.top + r.height / 2, 30, 1.5);
          ripple(r.left + r.width / 2, r.top + r.height / 2, 1.4, 3);
        })
        .to(".tr-draw", { strokeDashoffset: 0, duration: 1, stagger: .06, ease: "power2.inOut", onComplete: () => (tracesDrawn = true) }, "-=.1")
        .to(".card", { opacity: 1, y: 0, duration: .9, stagger: .12, ease: "expo.out" }, "-=.8")
        .to(".chips li", {
          keyframes: [{ opacity: 1, duration: .05 }, { opacity: .3, duration: .05 }, { opacity: 1, duration: .08 }],
          stagger: { each: .035, from: "random" }
        }, "-=.5");
    }
  });

  /* ---------------------------------------------------------
     EXPERIENCE: the pipe fills, stations light up
     --------------------------------------------------------- */
  gsap.set("#tlFill", { scaleY: 0 });
  gsap.timeline({
    scrollTrigger: { trigger: "#tl", start: "top 60%", end: "bottom 60%", scrub: .5 }
  })
    .to("#tlFill", { scaleY: 1, ease: "none" }, 0)
    .to("#tlElectron", { top: "100%", ease: "none", startAt: { top: "0%" } }, 0);

  $$(".stop").forEach(stop => {
    gsap.from($(".stop__card", stop), {
      x: 120, opacity: 0, rotateY: -12, transformPerspective: 1000, duration: 1.1, ease: "expo.out",
      scrollTrigger: { trigger: stop, start: "top 82%", toggleActions: "play none none reverse" }
    });
    ScrollTrigger.create({
      trigger: stop, start: "top 60%",
      onEnter: () => {
        stop.classList.add("is-on");
        const r = $(".stop__node", stop).getBoundingClientRect();
        splash(r.left + r.width / 2, r.top + r.height / 2, 18, 1.1);
        ripple(r.left + r.width / 2, r.top + r.height / 2, .7, 2);
      },
      onLeaveBack: () => stop.classList.remove("is-on")
    });
  });

  /* ---------------------------------------------------------
     AI rules
     --------------------------------------------------------- */
  gsap.from(".rules li", {
    x: -60, opacity: 0, duration: .9, stagger: .15, ease: "expo.out",
    scrollTrigger: { trigger: ".rules", start: "top 80%", toggleActions: "play none none reverse" }
  });
  gsap.from("#term", {
    y: 80, opacity: 0, rotateX: 18, transformPerspective: 1000, duration: 1.2, ease: "expo.out",
    scrollTrigger: { trigger: "#term", start: "top 90%", toggleActions: "play none none reverse" }
  });

  /* ---------------------------------------------------------
     CONTACT
     --------------------------------------------------------- */
  gsap.from(contactChars, {
    yPercent: 120, opacity: 0, rotateZ: 8, duration: 1.1, stagger: .035, ease: "expo.out",
    scrollTrigger: { trigger: "#contactTitle", start: "top 85%", toggleActions: "play none none reverse" }
  });
  gsap.from(".links li", {
    x: -80, opacity: 0, duration: .9, stagger: .1, ease: "expo.out",
    scrollTrigger: { trigger: ".links", start: "top 85%", toggleActions: "play none none reverse" }
  });
  gsap.from(".bigswitch", {
    scale: .6, opacity: 0, duration: .9, ease: "back.out(2)",
    scrollTrigger: { trigger: ".bigswitch", start: "top 90%", toggleActions: "play none none reverse" }
  });

  /* refresh after fonts settle so pin distances are exact */
  document.fonts && document.fonts.ready.then(() => { buildTraces(); ScrollTrigger.refresh(); sizeWater(); });
  addEventListener("load", () => { ScrollTrigger.refresh(); sizeWater(); });
})();
