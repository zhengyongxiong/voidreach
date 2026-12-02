/* VoidReach 官网 · 实时废墟场景（three.js r149）v3 写实版
   单位 m。千层饼式坍塌：六层楼板压在一起，最底层楼板下是 22–29 cm 的空腔；
   空腔里两侧碎石堆到板底，只剩一条窄缝，藤蔓沿共享地图中的中心线生长。
   画面经后期处理：外景是夜间救援现场，进入空腔后是内窥镜画面（只有尖端 LED 照明）。 */
(function () {
  const L = window.LM, T = window.THREE, TX = window.LMtex;
  const TR = (z, e) => (window.LMI ? LMI.T(z, e) : z);
  const cv = document.getElementById('gl');
  const body = document.body;
  if (!T || !TX) { body.classList.add('nogl'); return; }
  let R;
  try { R = new T.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance' }); } catch (e) { body.classList.add('nogl'); return; }
  const lite = matchMedia('(max-width: 760px)').matches || (navigator.hardwareConcurrency || 8) <= 4;
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const POST = R.capabilities.isWebGL2;
  R.setPixelRatio(Math.min(devicePixelRatio || 1, lite ? 1 : 1.5));
  R.physicallyCorrectLights = true;
  if (!POST) { R.outputEncoding = T.sRGBEncoding; R.toneMapping = T.ACESFilmicToneMapping; }
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;

  const scene = new T.Scene();
  const lin = h => new T.Color(h).convertSRGBToLinear();
  const FOG_OUT = new T.Color(.0105, .0118, .0145), FOG_IN = new T.Color(.0016, .0014, .0012);
  scene.background = FOG_OUT.clone(); scene.fog = new T.FogExp2(FOG_OUT.clone(), .045);
  const cam = new T.PerspectiveCamera(50, 1, .012, 120);
  const rnd = TX.rng(1234);
  const C = (a, b, v) => Math.max(a, Math.min(b, v));
  const sstep = (a, b, v) => { const t = C(0, 1, (v - a) / (b - a)); return t * t * (3 - 2 * t); };

  /* ---------- 噪声 ---------- */
  const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
  function vnoise(x, y, z) {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
    let r = 0;
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let c = 0; c < 2; c++) r += hash(xi + a, yi + b, zi + c) * (a ? u : 1 - u) * (b ? v : 1 - v) * (c ? w : 1 - w);
    return r;
  }
  const fbm = (x, y, z) => vnoise(x, y, z) * .6 + vnoise(x * 2.3, y * 2.3, z * 2.3) * .3 + vnoise(x * 5.1, y * 5.1, z * 5.1) * .1;
  const NOISE = `float hh3(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
    float vn3(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
      return mix(mix(mix(hh3(i),hh3(i+vec3(1,0,0)),f.x),mix(hh3(i+vec3(0,1,0)),hh3(i+vec3(1,1,0)),f.x),f.y),
                 mix(mix(hh3(i+vec3(0,0,1)),hh3(i+vec3(1,0,1)),f.x),mix(hh3(i+vec3(0,1,1)),hh3(i+vec3(1,1,1)),f.x),f.y),f.z); }\n`;

  /* ---------- 贴图 ---------- */
  function tex(canvas, rep, srgb = true) { const t = new T.CanvasTexture(canvas); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = Math.min(8, R.capabilities.getMaxAnisotropy()); if (srgb) t.encoding = T.sRGBEncoding; return t; }
  const canvas = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; };
  const TS = lite ? 256 : 512;
  const cA = TX.concrete(TS, { base: '#8b8881', seed: 21, dust: .22, cracks: 4 });
  const cB = TX.concrete(TS, { base: '#6f6c66', seed: 33, cracks: 9, stain: 9 });
  const cG = TX.concrete(TS, { base: '#5d5a54', seed: 47, dust: .35, stain: 8 });
  const cR = TX.rubble(TS, 5);
  const cBr = TX.concrete(128, { base: '#6c4a3b', seed: 61, cracks: 1, stain: 2, fine: true, dust: .35 });
  // 砖墙（240×53 mm 标准砖，灰缝 10 mm）
  const cWall = canvas(256, 256, (g, w, h) => {
    g.fillStyle = '#6c665c'; g.fillRect(0, 0, w, h); const r = TX.rng(77);
    const bw = 64, bh = 16;
    for (let row = 0; row < h / bh; row++) for (let i = -1; i < w / bw + 1; i++) {
      const x = i * bw + (row % 2) * bw / 2 + 1.5, y = row * bh + 1.5, v = r();
      g.fillStyle = `rgb(${92 + v * 30 | 0},${58 + v * 16 | 0},${45 + v * 10 | 0})`; g.fillRect(x, y, bw - 3, bh - 3);
      for (let k = 0; k < 14; k++) { g.fillStyle = `rgba(${r() > .5 ? '30,20,15' : '200,170,150'},${r() * .25})`; g.fillRect(x + r() * (bw - 4), y + r() * (bh - 4), 2, 1.5); }
    }
    for (let i = 0; i < 2200; i++) { g.fillStyle = `rgba(190,182,168,${r() * .3})`; g.fillRect(r() * w, r() * h, 1.5, 1.5); }
    for (let i = 0; i < 18; i++) { const x = r() * w, gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(20,18,16,0)'); gr.addColorStop(.3 + r() * .5, `rgba(20,18,16,${.2 + r() * .3})`); gr.addColorStop(1, 'rgba(20,18,16,0)'); g.fillStyle = gr; g.fillRect(x, 0, 6 + r() * 30, h); }
    g.fillStyle = 'rgba(150,144,134,.18)'; g.fillRect(0, 0, w, h);
  });
  // 远处楼体立面：窗洞
  const cFac = canvas(256, 384, (g, w, h) => {
    g.drawImage(TX.concrete(256, { base: '#77736c', seed: 91, stain: 12, cracks: 4 }), 0, 0, w, w); g.drawImage(TX.concrete(256, { base: '#6e6a63', seed: 92, stain: 10 }), 0, w, w, w);
    const r = TX.rng(93);
    for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const x = i * 64 + 14, y = f * 64 + 18; g.fillStyle = '#050505'; g.fillRect(x, y, 36, 30); if (r() < .3) { g.fillStyle = 'rgba(120,120,115,.5)'; g.fillRect(x + 2, y + 2, 15, 26); } g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x - 2, y + 30, 40, 6); }
  });
  // 天花板剥落斑（带透明边）
  const cSpall = canvas(256, 256, (g, w, h) => {
    const r = TX.rng(55); g.translate(w / 2, h / 2); g.beginPath();
    for (let i = 0; i <= 36; i++) { const a = i / 36 * Math.PI * 2, rr = w * (.36 + r() * .12); i ? g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr * .8) : g.moveTo(Math.cos(a) * rr, Math.sin(a) * rr * .8); }
    g.closePath(); g.clip(); g.drawImage(TX.concrete(256, { base: '#4b4740', seed: 56, cracks: 0, stain: 2 }), -w / 2, -h / 2);
    for (let i = 0; i < 900; i++) { const v = 40 + r() * 90 | 0; g.fillStyle = `rgba(${v},${v - 3},${v - 8},.8)`; g.beginPath(); g.arc((r() - .5) * w, (r() - .5) * h, .8 + r() * 3.2, 0, 7); g.fill(); }
  });
  // 烟尘
  const cSmoke = canvas(128, 128, (g, w, h) => {
    const id = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const dx = x / w - .5, dy = y / h - .5, d = Math.hypot(dx, dy) * 2, n = fbm(x / 22, y / 22, 3); const a = Math.max(0, 1 - d) ** 1.6 * (n * 1.3 - .15); const i = (y * w + x) * 4; id.data[i] = id.data[i + 1] = id.data[i + 2] = 255; id.data[i + 3] = C(0, 255, a * 255); }
    g.putImageData(id, 0, 0);
  });
  const cGlow = canvas(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.15, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });

  /* ---------- 材质：朝上的面自动积灰 ---------- */
  const DUSTC = new T.Color(.2, .187, .165);
  function dusty(m, amt = .75, sc = 3) {
    m.onBeforeCompile = s => {
      s.uniforms.uDustC = { value: DUSTC };
      s.vertexShader = 'varying vec3 vWP;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
        vec4 wp_ = vec4(transformed, 1.);
        #ifdef USE_INSTANCING
          wp_ = instanceMatrix * wp_;
        #endif
        vWP = (modelMatrix * wp_).xyz;`);
      s.fragmentShader = 'varying vec3 vWP; uniform vec3 uDustC;\n' + NOISE + s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { vec3 wN = inverseTransformDirection(normal, viewMatrix);
          float n = vn3(vWP * ${sc.toFixed(2)}) * .6 + vn3(vWP * ${(sc * 5.3).toFixed(2)}) * .4;
          float dk = clamp(smoothstep(.0, .85, wN.y + (n - .5) * .9) * ${amt.toFixed(2)}, 0., 1.);
          diffuseColor.rgb = mix(diffuseColor.rgb, uDustC * (.8 + n * .4), dk);
          roughnessFactor = mix(roughnessFactor, 1., dk); metalnessFactor *= 1. - dk; }`);
    };
    m.customProgramCacheKey = () => 'dusty' + amt + '_' + sc;
    return m;
  }
  const std = (o, amt, sc) => dusty(new T.MeshStandardMaterial(o), amt, sc);
  const mSlab = std({ map: tex(cA, 1), bumpMap: tex(cA, 1, false), bumpScale: .014, roughness: .93 }, .8, 2.5);
  const mSlab2 = std({ map: tex(cB, 1), bumpMap: tex(cB, 1, false), bumpScale: .016, roughness: .95 }, .8, 2.5);
  const mCeil = new T.MeshStandardMaterial({ map: tex(cB, 1), bumpMap: tex(cB, 1, false), bumpScale: .02, roughness: .96 });
  const mGround = std({ map: tex(cG, 30), bumpMap: tex(cG, 30, false), bumpScale: .03, roughness: 1 }, .6, 1.2);
  const mDebD = std({ map: tex(cA, 1), bumpMap: tex(cA, 1, false), bumpScale: .012, color: lin(0x777777), roughness: .92 }, .85, 6);
  const mRubFloor = std({ map: tex(cR, 1), bumpMap: tex(cR, 1, false), bumpScale: .012, roughness: 1 }, .85, 4);
  const mDeb = std({ map: tex(cA, 1), bumpMap: tex(cA, 1, false), bumpScale: .012, roughness: .92 }, .85, 6);
  const mRock = std({ map: tex(cG, 4), bumpMap: tex(cA, 4, false), bumpScale: .006, roughness: .95 }, .7, 9);
  const mBrick = std({ map: tex(cBr, 1), roughness: .9 }, .7, 7);
  const mWall = std({ map: tex(cWall, 1), bumpMap: tex(cWall, 1, false), bumpScale: .01, roughness: .92 }, .5, 3);
  const mTile = std({ color: lin(0xcfc8ba), roughness: .3 }, .9, 9);
  const mGlassS = new T.MeshStandardMaterial({ color: lin(0x2b3a40), roughness: .05, metalness: .5 });
  const mWood = std({ color: lin(0x5e4330), roughness: .88 }, .7, 8);
  const mRust = std({ color: lin(0x4a2d1c), roughness: .75, metalness: .5 }, .35, 12);
  const mCloth = std({ color: lin(0x4b5866), roughness: 1, side: T.DoubleSide }, .65, 5);
  const mWireK = new T.MeshStandardMaterial({ color: lin(0x18181a), roughness: .5 });
  const mWireW = std({ color: lin(0xb9b4a8), roughness: .55 }, .5, 20);
  const mWireR = std({ color: lin(0x7a2420), roughness: .55 }, .5, 20);
  const mSpall = new T.MeshStandardMaterial({ map: tex(cSpall, 1), transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 });
  const mFac = new T.MeshStandardMaterial({ map: tex(cFac, 1), color: lin(0x6a6a6a), roughness: .95 });
  // 本体织物：TPU 涂层尼龙，ripstop 方格 + 局部粉尘
  const fab = canvas(256, 256, (g) => { g.fillStyle = '#e8611c'; g.fillRect(0, 0, 256, 256); const r = TX.rng(8); for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${r() > .5 ? '255,200,160' : '120,40,5'},${r() * .12})`; g.fillRect(r() * 256, r() * 256, 2, 2); } g.strokeStyle = 'rgba(110,35,0,.13)'; g.lineWidth = 1.5; for (let i = 0; i <= 256; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.moveTo(0, i); g.lineTo(256, i); g.stroke(); } for (let i = 0; i < 40; i++) { const x = r() * 256, y = r() * 256, rad = 10 + r() * 34; const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, 'rgba(160,150,135,.45)'); gr.addColorStop(1, 'rgba(160,150,135,0)'); g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); } });
  const mVine = std({ map: tex(fab, 1), roughness: .55, bumpMap: tex(fab, 1, false), bumpScale: .002 }, .32, 9);
  mVine.map.repeat.set(90, 1); mVine.bumpMap.repeat.set(90, 1);
  const mPocket = std({ color: lin(0x8a3408), roughness: .7 }, .3, 9);
  const mAl = std({ color: lin(0xc7ccd0), roughness: .32, metalness: .85 }, .35, 6);
  const mDark = std({ color: lin(0x1b1d1f), roughness: .5, metalness: .2 }, .45, 6);
  const mBump = new T.MeshStandardMaterial({ color: lin(0xff8a4c), roughness: .8 });
  const mGlass = new T.MeshStandardMaterial({ color: lin(0x0c1418), roughness: .05, metalness: .9 });
  const mLed = new T.MeshBasicMaterial({ color: new T.Color(6, 5.6, 4.6) });
  const mPanel = new T.MeshBasicMaterial({ color: new T.Color(14, 11, 7.5) });
  const mSleeve = std({ color: lin(0x3b4048), roughness: .97 }, .8, 10);
  const mSkin = std({ color: lin(0x6e5848), roughness: .9 }, .3, 14);

  /* ---------- 热像材质 ---------- */
  const thMats = new Map();
  function thMat(temp) {
    if (thMats.has(temp)) return thMats.get(temp);
    const m = new T.ShaderMaterial({
      uniforms: { temp: { value: temp } },
      vertexShader: `varying vec3 vW; varying vec3 vN; void main(){ vec4 p=vec4(position,1.); vec3 n=normal;
        #ifdef USE_INSTANCING
          p=instanceMatrix*p; n=mat3(instanceMatrix)*n;
        #endif
        vec4 w=modelMatrix*p; vW=w.xyz; vN=normalize(mat3(modelMatrix)*n); gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `uniform float temp; varying vec3 vW; varying vec3 vN;
        float h(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
        vec3 iron(float t){ t=clamp(t,0.,1.);
          vec3 a=vec3(.07,0.,.16), b=vec3(.29,.05,.45), c=vec3(.71,.13,.42), d=vec3(.95,.39,.1), e=vec3(.99,.85,.29), f=vec3(1.,.98,.9);
          if(t<.25) return mix(a,b,t/.25); if(t<.5) return mix(b,c,(t-.25)/.25); if(t<.72) return mix(c,d,(t-.5)/.22); if(t<.9) return mix(d,e,(t-.72)/.18); return mix(e,f,(t-.9)/.1);}
        void main(){ vec3 V=normalize(cameraPosition-vW); float f=abs(dot(normalize(vN),V));
          float t=temp+(h(floor(vW*40.))-.5)*.6+(f-.6)*1.2;
          gl_FragColor=vec4(iron((t-10.)/27.),1.); }`
    });
    m.side = T.DoubleSide;
    thMats.set(temp, m); return m;
  }
  const thermalList = [], noTh = [];
  function reg(mesh, temp, cast = true, recv = true) { mesh.castShadow = cast; mesh.receiveShadow = recv; mesh.userData.temp = temp; mesh.userData.mat = mesh.material; mesh.userData.th = thMat(temp); thermalList.push(mesh); return mesh; }
  const add = (m, temp, cast, recv) => { scene.add(reg(m, temp, cast, recv)); return m; };

  /* ---------- 几何工具 ---------- */
  // 破损楼板：边缘参差、中部下挠；droop 让前沿（-z 侧）向下折
  function slab(w, t, d, seed, sag, droop = 0, wav = 0) {
    const g = new T.BoxGeometry(w, t, d, lite ? 26 : 44, 2, lite ? 26 : 44);
    const p = g.attributes.position, A = Math.min(.5, w * .35, d * .35);
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const ex = 1 - Math.min(1, (w / 2 - Math.abs(x)) / .5), ez = 1 - Math.min(1, (d / 2 - Math.abs(z)) / .5), e = Math.max(ex, ez);
      const n1 = fbm(x * 1.3 + seed, y * 4, z * 1.3), n2 = fbm(x * 3.1, z * 3.1 + seed, y);
      if (e > 0) { const amt = e * e; x += (n1 - .5) * A * amt * Math.sign(x) * (ex > 0 ? 1 : .3); z += (n2 - .5) * A * amt * Math.sign(z) * (ez > 0 ? 1 : .3); y += (n2 - .5) * Math.min(.1, t * .4) * amt; }
      y -= sag * (1 - (2 * x / w) ** 2) * (1 - (2 * z / d) ** 2);
      if (droop) { const f = C(0, 1, (-z / (d / 2) - .15) / .85); y -= droop * f * f * (.75 + fbm(x * .8 + seed, 3, 0) * .5); }
      if (wav) y += (fbm(x * .45 + seed, 11, z * .45) - .5) * wav + (fbm(x * 1.7, seed, z * 1.7) - .5) * wav * .25;
      y += (fbm(x * .7 + seed, 0, z * .7) - .5) * .02;
      p.setXYZ(i, x, y, z);
    }
    const nn = g.attributes.normal, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) { const ax = Math.abs(nn.getX(i)), ay = Math.abs(nn.getY(i)), az = Math.abs(nn.getZ(i)), x = p.getX(i) + seed * 1.7, y = p.getY(i), z = p.getZ(i) + seed;
      if (ay >= ax && ay >= az) uv.setXY(i, x / 2, z / 2); else if (az >= ax) uv.setXY(i, x / 2, y / 2); else uv.setXY(i, z / 2, y / 2); }
    g.computeVertexNormals();
    return g;
  }
  // 把若干几何体（已在世界坐标）合成一个，减少绘制调用
  function merge(gs) {
    let nv = 0, ni = 0; for (const g of gs) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
    const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), U = new Float32Array(nv * 2), I = new Uint32Array(ni); let ov = 0, oi = 0;
    for (const g of gs) { const p = g.attributes.position; P.set(p.array, ov * 3); N.set(g.attributes.normal.array, ov * 3); if (g.attributes.uv) U.set(g.attributes.uv.array, ov * 2);
      if (g.index) { const ia = g.index.array; for (let i = 0; i < ia.length; i++) I[oi + i] = ia[i] + ov; oi += ia.length; } else { for (let i = 0; i < p.count; i++) I[oi + i] = ov + i; oi += p.count; }
      ov += p.count; g.dispose(); }
    const m = new T.BufferGeometry(); m.setAttribute('position', new T.BufferAttribute(P, 3)); m.setAttribute('normal', new T.BufferAttribute(N, 3)); m.setAttribute('uv', new T.BufferAttribute(U, 2)); m.setIndex(new T.BufferAttribute(I, 1)); return m;
  }
  // 有棱角的碎块（平面着色）
  function chunk(seed, det = 0) {
    const g = new T.IcosahedronGeometry(1, det); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const k = .55 + fbm(x * 1.6 + seed, y * 1.6, z * 1.6) * .9; p.setXYZ(i, x * k, y * k, z * k); }
    g.computeVertexNormals(); return g;
  }
  function brickGeo() { const g = new T.BoxGeometry(1, 1, 1, 2, 1, 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const j = hash(x * 3, y * 5, z * 7) - .5; p.setXYZ(i, x + j * .08, y + j * .1, z - j * .08); } g.computeVertexNormals(); return g; }
  const dm = new T.Object3D(), tint = new T.Color();
  function inst(geo, mat, list, temp, tv = [.55, 1]) {
    if (!list.length) return null;
    const im = new T.InstancedMesh(geo, mat, list.length); const r = TX.rng(list.length + 3);
    list.forEach((a, i) => { dm.position.set(a[0], a[1], a[2]); dm.scale.set(a[3], a[4], a[5]); dm.rotation.set(a[6], a[7], a[8]); dm.updateMatrix(); im.setMatrixAt(i, dm.matrix); const v = tv[0] + r() * (tv[1] - tv[0]); tint.setRGB(v, v * .98, v * .95); im.setColorAt(i, tint); });
    return add(im, temp);
  }

  /* ---------- 空间关系 ---------- */
  const sl = L.slab, sw = sl.x1 - sl.x0, sd = sl.z1 - sl.z0, scx = (sl.x0 + sl.x1) / 2, scz = (sl.z0 + sl.z1) / 2;
  const under = z => .255 + (scz - z) * .007;           // 第一层楼板板底高度
  const ceil = (x, z) => under(z) - .02 * (1 - (2 * (x - scx) / sw) ** 2) * (1 - (2 * (z - scz) / sd) ** 2) - .012;
  const PL = [...L.path, L.victim.hand, [L.victim.arm[0], L.victim.arm[1] + .25]];
  function dPath(x, z) {
    let best = 1e9;
    for (let i = 0; i < PL.length - 1; i++) { const [ax, az] = PL[i], [bx, bz] = PL[i + 1]; const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz; const t = C(0, 1, ((x - ax) * dx + (z - az) * dz) / l2); const d = Math.hypot(x - ax - dx * t, z - az - dz * t); if (d < best) best = d; }
    return best;
  }
  const [vx, vz] = L.victim.hand;
  // 空腔内碎石面：离中心线越远堆得越高，很快顶到板底，只留一条窄缝；被困者处略宽
  function HF(x, z) {
    const d = dPath(x, z);
    let cw = .13 + (fbm(x * 1.7, 5, z * 1.7) - .5) * .3;
    cw = Math.max(cw, .42 - Math.hypot(x - vx, (z - vz - .15) * .9) * .55);
    if (z < .5) cw = Math.min(cw, .19);
    cw = Math.max(cw, .09);
    const t = Math.max(0, d - cw), c = ceil(x, z);
    const m = fbm(x * .8 + 4, 2, z * .8);                       // 低频：这一段堆得陡还是缓，墙高忽高忽低
    let h = t * (.35 + m * 1.5) + t * t * (1 + m * 3);
    h += (fbm(x * 3.3, 8, z * 3.3) - .5) * .26 * Math.min(1, t * 4);
    const q = .06; h += (Math.round(h / q) * q - h) * .8 * Math.min(1, t * 3);   // 板状台阶，不是光滑的碗
    const pit = fbm(x * 5 + 9, 4, z * 5); if (pit > .6) h *= 1 - Math.min(1, (pit - .6) * 3.4) * Math.min(1, t * 3);   // 碎石堆后面的空洞
    h += (fbm(x * 8, 9, z * 8) - .5) * .05 * Math.min(1, t * 8 + .25) + (vnoise(x * 26, 1, z * 26) - .5) * .008;
    return C(0, c + .05, h);
  }
  // 室外地面：楼前与两侧是碎石坡，入口处留通道
  function G(x, z) {
    if (x > sl.x0 && x < sl.x1 && z > 0 && z < sl.z1) return 0;
    let h = (fbm(x * .6, 1, z * .6) - .4) * .35 + (fbm(x * 4, 2, z * 4) - .5) * .06;
    const inX = sstep(sl.x0 - 1.4, sl.x0 + .2, x) * (1 - sstep(sl.x1 - .2, sl.x1 + 1.4, x));
    if (z < 0) { const f = Math.max(0, 1 + z / 2.9); h += f * f * (.22 + fbm(x * .9, 4, z * .9) * .55) * inX; }
    const dxs = x < sl.x0 ? sl.x0 - x : x > sl.x1 ? x - sl.x1 : 0;
    if (dxs > 0 && z > -1.5 && z < sl.z1 + 1.5) h += Math.max(0, 1 - dxs / 3) ** 2 * (.8 + fbm(x * .8, 6, z * .8) * .8);
    if (z > sl.z1) h += Math.max(0, 1 - (z - sl.z1) / 3) ** 2 * .9;
    const ch = Math.abs(x) < .7 && z > -2.2 ? 1 - sstep(.18, .7, Math.abs(x)) : 0;
    h *= 1 - ch * .85;
    const bs = Math.hypot(x - .15, z + 1.1); if (bs < 1.1) h *= sstep(.5, 1.1, bs) * .7 + .3;
    return Math.max(-.04, h);
  }

  /* ---------- 楼板（千层饼式坍塌） ---------- */
  const slabs = [];
  const S = (w, t, d, seed, sag, droop, mat, pos, rot, temp, wav = 0) => { const m = add(new T.Mesh(slab(w, t, d, seed, sag, droop, wav), mat), temp); m.position.set(...pos); m.rotation.set(...rot); slabs.push(m); return m; };
  const S1 = S(sw, .18, sd, 1, .02, 0, mSlab, [scx, .345, scz], [.007, 0, 0], 11);
  S(sw - .5, .18, sd - .2, 7, .04, .08, mSlab2, [scx + .2, .745, scz + .35], [.012, 0, .015], 11, .12);
  S(sw + .2, .2, sd + .3, 13, .06, .16, mSlab, [scx - .2, 1.17, scz + .1], [-.01, .02, -.03], 10, .22);
  S(sw - .3, .2, sd + .2, 23, .05, .38, mSlab2, [scx - .35, 1.62, scz - .3], [.0, .03, .045], 10, .3);
  S(sw + .1, .2, sd - .4, 31, .07, .14, mSlab, [scx + .35, 2.02, scz + .3], [-.02, -.04, -.05], 10, .32);
  S(sw - 1.1, .22, sd - .8, 37, .05, .6, mSlab2, [scx - .6, 2.55, scz + .6], [.05, .06, .085], 9, .4);
  // 屋面女儿墙残段、滑落到楼前的屋面板
  S(3.6, .2, 3.2, 19, .02, 0, mSlab2, [-3.6, .62, .5], [.05, .3, .42], 10);
  S(4.5, .2, 4, 29, .05, 0, mSlab2, [6.9, .95, 3.5], [-.08, -.2, -.33], 10);
  S(1.9, .16, 1.4, 43, 0, 0, mSlab, [2.9, .38, -1.0], [-.32, .4, .12], 10);
  S(1.3, .15, 1.1, 47, 0, 0, mSlab2, [-1.7, .3, -1.25], [.25, -.3, -.2], 10);
  // 室内板底（单独材质，更暗更粗糙；只在空腔里看得到）
  S1.material = mCeil; S1.userData.mat = mCeil;
  const layersY = [.345, .745, 1.17, 1.6, 1.98, 2.5];
  const ceilMesh = S1;

  /* ---------- 地面 ---------- */
  { const g = new T.PlaneGeometry(26, 22, lite ? 150 : 240, lite ? 126 : 200); g.rotateX(-Math.PI / 2); g.translate(1.5, 0, 3); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, G(p.getX(i), p.getZ(i)));
    g.computeVertexNormals(); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 1.3, uv.getY(i) * 1.1);
    add(new T.Mesh(g, mGround), 10, false); }
  { const g = new T.PlaneGeometry(160, 160, 60, 60); g.rotateX(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, -.12 + (fbm(p.getX(i) * .1, 0, p.getZ(i) * .1) - .5) * .8 * Math.min(1, Math.hypot(p.getX(i), p.getZ(i)) / 30)); g.computeVertexNormals(); const m = add(new T.Mesh(g, mGround), 9, false); m.position.set(1.5, 0, 3); }
  // 空腔内的碎石面
  const HB = { x0: -1.65, x1: 4.75, z0: -.04, z1: 9.15 };
  { const nx = lite ? 120 : 200, nz = lite ? 170 : 290;
    const g = new T.PlaneGeometry(HB.x1 - HB.x0, HB.z1 - HB.z0, nx, nz); g.rotateX(-Math.PI / 2); g.translate((HB.x0 + HB.x1) / 2, 0, (HB.z0 + HB.z1) / 2);
    const p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, HF(x, z)); uv.setXY(i, x / .7, z / .7); }
    g.computeVertexNormals();
    const cl = new Float32Array(p.count * 3), sm = (a, b, v) => { const t = C(0, 1, (v - a) / (b - a)); return t * t * (3 - 2 * t); };
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), n1 = fbm(x * 11, 1, z * 11), n2 = fbm(x * 3.5 + 5, 2, z * 3.5), j = .82 + hash(Math.floor(x * 45), 3, Math.floor(z * 45)) * .36;
      let r = 1, gg = 1, b = 1; const br = sm(.58, .7, n1), dk = sm(.4, .3, n1), pl = sm(.62, .74, n2), gr = sm(.34, .24, n2);
      r += br * .3 + pl * .2 - dk * .5 - gr * .15; gg += -br * .15 + pl * .18 - dk * .5 - gr * .0; b += -br * .28 + pl * .1 - dk * .48 - gr * .1;
      cl[i * 3] = r * j; cl[i * 3 + 1] = gg * j; cl[i * 3 + 2] = b * j; }
    g.setAttribute('color', new T.BufferAttribute(cl, 3)); mRubFloor.vertexColors = true;
    add(new T.Mesh(g, mRubFloor), 11).userData.noHit = true; }

  /* ---------- 柱、梁、空腔内障碍 ---------- */
  for (const o of L.obstacles) {
    if (o.n === '碎块堆') continue;
    const h = o.n === '塌落板块' ? .1 : under(o.z) + .03;
    const m = add(new T.Mesh(slab(o.w, h, o.d, o.x * 3 + o.z, 0), mDebD), 11);
    m.position.set(o.x, h / 2, o.z);
    if (o.n === '塌落板块') { m.rotation.set(.12, .15, -.04); m.position.y = .07; }
  }
  const rebarG = [];
  function bar(a, dir, len, drop, r = .0065) { const b = a.clone().addScaledVector(dir, len * .5); b.y -= drop * .25; const c = b.clone().addScaledVector(dir, len * .5); c.y -= drop; c.x += (rnd() - .5) * len * .3; rebarG.push(new T.TubeGeometry(new T.QuadraticBezierCurve3(a, b, c), 8, r, 5)); }
  // 断柱：外露钢筋笼
  function column(x, z, h, rz, rx = 0, w = .42) {
    const m = add(new T.Mesh(slab(w, h, w, x * 5 + z, 0), mDeb), 11); m.position.set(x, h / 2, z); m.rotation.set(rx, 0, rz);
    for (let i = 0; i < 4; i++) { const a = new T.Vector3((i & 1 ? 1 : -1) * w * .36, h / 2 - .02, (i & 2 ? 1 : -1) * w * .36).applyEuler(m.rotation).add(m.position); bar(a, new T.Vector3((rnd() - .5) * .6, 1, (rnd() - .5) * .6).normalize(), .25 + rnd() * .35, .05 + rnd() * .2, .009); }
  }
  for (const [x, z, h, r] of [[-3, .15, 1.05, .02], [6.1, .2, .95, -.05], [-2.9, 8.9, 1.1, .03], [6.2, 8.8, 1, -.02], [2.85, .1, .5, .12]]) column(x, z, h, r);
  // 层间被压碎的柱段
  for (const [x, z, y, h, r] of [[-2.95, .2, 1.4, .45, .5], [2.75, .25, 1.05, .38, -.6], [5.7, .3, 1.8, .4, .7], [-1.2, .1, 2.2, .35, -.4]]) { const m = add(new T.Mesh(slab(.4, h, .4, x + y, 0), mDeb), 11); m.position.set(x, y, z); m.rotation.set(.2, rnd(), r); }

  /* ---------- 角部残体：一根还立着的柱、悬挑的梁、带窗洞的砖墙 ---------- */
  { const grp = new T.Group(); grp.position.set(6.95, G(6.95, 1.3) - .1, 1.3); grp.rotation.set(.025, -.32, -.06); grp.updateMatrix(); scene.add(grp);
    const part = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, temp = 9) => { const m = reg(new T.Mesh(geo, mat), temp); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); grp.add(m); return m; };
    part(slab(.45, 4.6, .45, 71, 0), mDeb, 0, 2.3, 0);
    part(slab(1.9, .42, .3, 72, 0), mDeb, -1.05, 2.72, 0, 0, 0, .06);
    part(slab(1.25, .4, .3, 73, 0), mDeb, -.72, 4.25, 0, 0, 0, -.04);
    // 墙：窗洞周围四块
    part(slab(1.55, .5, .2, 74, 0), mWall, -1.0, 3.18, 0);
    part(slab(.32, .75, .2, 75, 0), mWall, -.36, 3.8, 0);
    part(slab(.38, .6, .2, 76, 0), mWall, -1.6, 3.7, 0, 0, 0, .12);
    // 歪斜的铝合金窗框与垂下来的窗帘
    const fr = []; const fp = [[.42, -.32], [-.38, -.28], [-.43, .35], [.39, .28]];
    for (let i = 0; i < 4; i++) { const [ax, ay] = fp[i], [bx, by] = fp[(i + 1) % 4]; fr.push(new T.TubeGeometry(new T.LineCurve3(new T.Vector3(ax, ay, 0), new T.Vector3(bx, by, i === 2 ? -.2 : 0)), 1, .014, 4)); }
    part(merge(fr), mAl, -.97, 3.75, -.14, .25, .1, -.06);
    const cg = new T.PlaneGeometry(.75, 1.5, 14, 24); const cp = cg.attributes.position;
    for (let i = 0; i < cp.count; i++) { const x = cp.getX(i), y = cp.getY(i); const f = (.75 - y) / 1.5; cp.setZ(i, Math.sin(x * 14 + y * 2) * .03 * f - f * f * .45); cp.setX(i, x * (1 - f * .3) + Math.sin(y * 5) * .03); }
    cg.computeVertexNormals(); part(cg, mCloth, -.95, 3.0, -.2, -.1, .1, .05, 10);
    // 吊在梁头钢筋上的一块楼板
    const hs = part(slab(1.3, .14, .95, 79, 0), mSlab2, -2.05, 1.85, .25, .5, .2, 1.05);
    for (let i = 0; i < 3; i++) { const a = new T.Vector3(-1.95, 2.55, -.08 + i * .08).applyMatrix4(grp.matrix), m = new T.Vector3(-2.0, 2.4, .05).applyMatrix4(grp.matrix), b = new T.Vector3(-2.15 + i * .05, 2.25, .1 + i * .05).applyMatrix4(grp.matrix); rebarG.push(new T.TubeGeometry(new T.QuadraticBezierCurve3(a, m, b), 8, .008, 5)); }
    for (let i = 0; i < 9; i++) { const a = new T.Vector3(-1.9 + rnd() * .1, 2.62 + rnd() * .2, (rnd() - .5) * .25).applyMatrix4(grp.matrix); bar(a, new T.Vector3(-1, -.2 + rnd() * .3, (rnd() - .5) * .5).applyQuaternion(grp.quaternion).normalize(), .3 + rnd() * .5, .15 + rnd() * .4, .008); }
    for (let i = 0; i < 6; i++) { const a = new T.Vector3(-1.3 + rnd() * .1, 4.25 + (rnd() - .5) * .3, (rnd() - .5) * .25).applyMatrix4(grp.matrix); bar(a, new T.Vector3(-1, -.4, (rnd() - .5) * .4).applyQuaternion(grp.quaternion).normalize(), .2 + rnd() * .4, .1 + rnd() * .2, .008); }
  }

  /* ---------- 钢筋：每层楼板的前沿和侧边 ---------- */
  for (let i = 0; i < (lite ? 70 : 140); i++) {
    const li = rnd() * layersY.length | 0, y = layersY[li] + (rnd() - .5) * .08, onFront = rnd() < .72;
    const x = onFront ? sl.x0 + rnd() * sw : (rnd() < .5 ? sl.x0 - .05 : sl.x1 + .05), z = onFront ? sl.z0 - .05 - (li === 3 ? .35 : 0) + rnd() * .15 : rnd() * sd;
    if (li === 0 && Math.abs(x) < .6 && onFront) continue;
    const dir = onFront ? new T.Vector3((rnd() - .5) * .6, (rnd() - .3) * .5, -1) : new T.Vector3(x < 0 ? -1 : 1, (rnd() - .3) * .5, (rnd() - .5) * .6);
    bar(new T.Vector3(x, y, z), dir.normalize(), .2 + rnd() * .9, .05 + rnd() * .5);
  }

  /* ---------- 散落物（实例化）：碎块 / 砖 / 瓷砖片 / 玻璃 / 木条 ---------- */
  const geoR = [chunk(1, 1), chunk(5, 0), chunk(9, 1)], geoB = brickGeo(), geoS = chunk(13, 0), geoBox = new T.BoxGeometry(1, 1, 1);
  const RK = [[], [], []], BR = [], TL = [], GL = [], WD = [];
  const nearPath = (x, z, d) => dPath(x, z) < d;
  const inObs = (x, z, pad) => L.obstacles.some(o => o.n !== '碎块堆' && Math.abs(x - o.x) < o.w / 2 + pad && Math.abs(z - o.z) < o.d / 2 + pad);
  const rot3 = (k = 1) => [rnd() * 6.3 * k, rnd() * 6.3, rnd() * 6.3 * k];
  const camKeep = (x, z) => Math.hypot(x + 3, z + 6.2) < 1.6;
  // 室外：楼前坡、两侧坡
  for (let i = 0; i < (lite ? 900 : 2000); i++) {
    const side = rnd(); let x, z;
    if (side < .6) { x = -5 + rnd() * 12.5; z = -3.6 + rnd() ** .6 * 3.65; }
    else if (side < .8) { x = -6.2 + rnd() * 3.1; z = -1 + rnd() * 11; }
    else { x = 6.2 + rnd() * 3.2; z = -1 + rnd() * 11; }
    if (Math.abs(x) < .32 && z > -2) continue; if (camKeep(x, z)) continue;
    if (Math.abs(x - .1) < .5 && z > -1.5 && z < -.2) continue;
    const near = C(.3, 1, 1 + Math.min(0, z) / 3.2), s = (.02 + rnd() ** 3.5 * .3) * near, y = G(x, z), k = rnd();
    if (k < .76) RK[i % 3].push([x, y + s * .22, z, s * (.8 + rnd() * .5), s * (.45 + rnd() * .4), s * (.8 + rnd() * .5), ...rot3(.25)]);
    else if (k < .88) { const b = .5 + rnd() * .5; BR.push([x, y + .03, z, .24 * b, .053, .115, (rnd() - .5) * .8, rnd() * 6.3, (rnd() - .5) * .8]); }
    else if (k < .96) { const s2 = .05 + rnd() * .12; TL.push([x, y + .006, z, s2, .006, s2 * (.6 + rnd() * .6), (rnd() - .5) * .5, rnd() * 6.3, (rnd() - .5) * .5]); }
    else WD.push([x, y + .03, z, .4 + rnd() * .9, .025, .07, (rnd() - .5) * .5, rnd() * 6.3, (rnd() - .5) * .3]);
  }
  // 层间挤出的砖块与碎渣
  for (let li = 1; li < layersY.length; li++) for (let i = 0; i < (lite ? 50 : 110); i++) {
    const x = sl.x0 + .2 + rnd() * (sw - .4), y = layersY[li] - .14 - rnd() * .12, z = -.05 - (li === 3 ? .35 : 0) + rnd() * .45;
    if (rnd() < .5) { const b = .4 + rnd() * .6; BR.push([x, y, z, .24 * b, .053, .115, (rnd() - .5) * .6, rnd() * 6.3, (rnd() - .5) * .9]); }
    else { const s = .03 + rnd() * .08; RK[i % 3].push([x, y, z, s, s * .7, s, ...rot3()]); }
  }
  // 空腔：两侧碎石墙
  const nIn = lite ? 1400 : 3200;
  for (let i = 0, n = 0; i < nIn * 3 && n < nIn; i++) {
    const x = HB.x0 + rnd() * (HB.x1 - HB.x0), z = .05 + rnd() * (HB.z1 - .1); const d = dPath(x, z);
    if (d > 1.1 || d < .14) continue; if (inObs(x, z, .02)) continue;
    const c = ceil(x, z), y = HF(x, z); if (y > c - .015) continue;
    const s = Math.min(c - y, .02 + rnd() ** 2 * .09 * Math.min(1, d * 2)); if (d - s < .1) continue;
    n++; const k = rnd();
    if (k < .7) RK[n % 3].push([x, y + s * .2, z, s, s * (.5 + rnd() * .4), s * (.8 + rnd() * .4), ...rot3(.3)]);
    else if (k < .82 && d > .34) { const b = .35 + rnd() * .5; BR.push([x, y + .02, z, .24 * b, .053, .115, (rnd() - .5) * 1.2, rnd() * 6.3, (rnd() - .5) * 1.2]); }
    else if (k < .93) { const s2 = .04 + rnd() * .1; TL.push([x, y + .006, z, s2, .006, s2 * (.6 + rnd() * .6), (rnd() - .5) * .9, rnd() * 6.3, (rnd() - .5) * .9]); }
    else if (k < .97) { const s2 = .02 + rnd() * .06; GL.push([x, y + .004, z, s2, .003, s2 * .5, (rnd() - .5) * .6, rnd() * 6.3, (rnd() - .5) * .6]); }
    else if (d > .3) WD.push([x, y + .015, z, .12 + rnd() * .22, .018, .045, (rnd() - .5) * .3, rnd() * 6.3, (rnd() - .5) * .2]);
  }
  // 前景：离镜头近的地面只有小碎块和粉尘
  for (let i = 0; i < (lite ? 260 : 620); i++) {
    const x = -6 + rnd() * 9, z = -7.5 + rnd() * 4; if (camKeep(x, z)) continue;
    const s = .01 + rnd() ** 3 * .08, y = G(x, z);
    if (rnd() < .85) RK[i % 3].push([x, y + s * .2, z, s, s * .55, s * (.7 + rnd() * .5), ...rot3(.2)]);
    else { const b = .4 + rnd() * .6; BR.push([x, y + .025, z, .24 * b, .053, .115, (rnd() - .5) * .3, rnd() * 6.3, (rnd() - .5) * .3]); }
  }
  // 通道里的细碎渣、玻璃碴
  for (let i = 0; i < (lite ? 500 : 1100); i++) {
    const x = HB.x0 + rnd() * (HB.x1 - HB.x0), z = .05 + rnd() * (HB.z1 - .1); const d = dPath(x, z); if (d > .3) continue;
    const s = .006 + rnd() ** 2 * .022; if (d < .055 + s) continue; if (inObs(x, z, .01)) continue;
    const y = HF(x, z);
    if (rnd() < .88) RK[i % 3].push([x, y + s * .2, z, s, s * .6, s, ...rot3()]);
    else GL.push([x, y + .003, z, s * 1.6, .002, s, (rnd() - .5) * .4, rnd() * 6.3, 0]);
  }
  // 地图上的碎块堆
  for (const o of L.obstacles.filter(o => o.n === '碎块堆')) for (let i = 0; i < 40; i++) { const x = o.x + (rnd() - .5) * o.w, z = o.z + (rnd() - .5) * o.d, s = .03 + rnd() * .07; if (nearPath(x, z, .09 + s)) continue; RK[i % 3].push([x, HF(x, z) + s * .3, z, s, s * .7, s, ...rot3()]); }
  RK.forEach((l, k) => inst(geoR[k], mRock, l, 11, [.5, 1.15]));
  inst(geoB, mBrick, BR, 11, [.45, .85]);
  inst(geoS, mTile, TL, 11, [.75, 1]);
  inst(geoS, mGlassS, GL, 10, [.8, 1]);
  inst(geoBox, mWood, WD, 12, [.6, 1]);

  /* ---------- 空腔顶：剥落露筋、垂下的电线、挂着的碎块 ---------- */
  const CL = []; { for (let i = 0; i < 400; i++) { const u = i / 399 * (L.path.length - 1), a = Math.floor(u), k = u - a, p0 = L.path[a], p1 = L.path[Math.min(a + 1, L.path.length - 1)]; CL.push([p0[0] + (p1[0] - p0[0]) * k, p0[1] + (p1[1] - p0[1]) * k]); } }
  const clAt = f => CL[Math.round(C(0, 1, f) * 399)];
  const clDir = f => { const a = clAt(f - .005), b = clAt(f + .005); const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const wires = [[], [], []];
  for (const f of [.07, .2, .34, .47, .61, .76, .88]) {
    const [x, z] = clAt(f), [dx, dz] = clDir(f), sx = -dz, sz = dx, o = (rnd() - .5) * .3;
    const cx = x + sx * o, cz = z + sz * o, sz2 = .35 + rnd() * .3;
    const m = new T.Mesh(new T.PlaneGeometry(sz2, sz2 * .8), mSpall); m.rotation.set(Math.PI / 2, 0, rnd() * 3); m.position.set(cx, ceil(cx, cz) - .002, cz); m.receiveShadow = true; scene.add(m);
    for (let a = -2; a <= 2; a++) for (const dir of [0, 1]) { const off = a * .07; const p0 = dir ? new T.Vector3(cx + off, 0, cz - sz2 * .35) : new T.Vector3(cx - sz2 * .4, 0, cz + off); const p1 = dir ? new T.Vector3(cx + off, 0, cz + sz2 * .35) : new T.Vector3(cx + sz2 * .4, 0, cz + off); p0.y = ceil(p0.x, p0.z) - .009 - dir * .008; p1.y = ceil(p1.x, p1.z) - .009 - dir * .008; const mid = p0.clone().lerp(p1, .5); mid.y -= rnd() < .3 ? .03 + rnd() * .05 : 0; rebarG.push(new T.TubeGeometry(new T.QuadraticBezierCurve3(p0, mid, p1), 6, .0045, 4)); }
  }
  for (const f of [.13, .27, .4, .55, .69, .82, .93]) {
    const [x, z] = clAt(f), [dx, dz] = clDir(f), sx = -dz, sz = dx, side = rnd() < .5 ? -1 : 1, o = side * (.12 + rnd() * .1);
    const a = new T.Vector3(x + sx * o - dx * .2, 0, z + sz * o - dz * .2), b = new T.Vector3(x + sx * (o + side * .05) + dx * .25, 0, z + sz * (o + side * .05) + dz * .25);
    a.y = ceil(a.x, a.z) - .005; b.y = ceil(b.x, b.z) - .005; const m = a.clone().lerp(b, .5); m.y = .13 + rnd() * .06;
    const n = 1 + (rnd() * 2 | 0); for (let k = 0; k < n; k++) { const j = new T.Vector3((rnd() - .5) * .03, (rnd() - .5) * .03, (rnd() - .5) * .03); wires[(k + (f * 10 | 0)) % 3].push(new T.TubeGeometry(new T.CatmullRomCurve3([a, a.clone().lerp(m, .5).setY((a.y + m.y) / 2 - .02).add(j), m.clone().add(j), m.clone().lerp(b, .5).setY((b.y + m.y) / 2 - .02).add(j), b]), 24, .0028, 5)); }
  }
  wires.forEach((g, k) => g.length && add(new T.Mesh(merge(g), [mWireK, mWireW, mWireR][k]), 11));
  { const H = []; for (let i = 0; i < (lite ? 50 : 110); i++) { const f = rnd(), [x, z] = clAt(f), [dx, dz] = clDir(f), o = (rnd() < .5 ? -1 : 1) * (.15 + rnd() * .3); const px = x - dz * o, pz = z + dx * o, s = .01 + rnd() ** 2 * .03; H.push([px, ceil(px, pz) - s * .3, pz, s, s * .6, s, ...rot3(.2)]); } inst(geoR[1], mRock, H, 11, [.35, .7]); }

  /* ---------- 空腔里的板状碎片、粉刷碎片、生活痕迹：打破"隧道"感 ---------- */
  const mPlaster = std({ color: 0xffffff, roughness: .92 }, .55, 8);
  const PAL = [0x8aa58a, 0xb79a4a, 0xb98f86, 0x7d9bb0, 0xcfc6ae, 0x4f7a78, 0xa8a08e, 0xc7b79a].map(h => lin(h));
  function instP(geo, mat, list, temp) {
    if (!list.length) return; const im = new T.InstancedMesh(geo, mat, list.length);
    list.forEach((a, i) => { dm.position.set(a[0], a[1], a[2]); dm.scale.set(a[3], a[4], a[5]); dm.rotation.set(a[6], a[7], a[8]); dm.updateMatrix(); im.setMatrixAt(i, dm.matrix); im.setColorAt(i, tint.copy(PAL[rnd() * PAL.length | 0]).multiplyScalar(.55 + rnd() * .5)); });
    add(im, temp);
  }
  { // 斜靠、叠压的板状碎片
    const SH = [], PC = [];
    for (let i = 0, n = 0; i < 9000 && n < (lite ? 300 : 720); i++) {
      const x = HB.x0 + rnd() * (HB.x1 - HB.x0), z = .2 + rnd() * (HB.z1 - .4), d = dPath(x, z); if (d < .14 || d > .8 || inObs(x, z, .02)) continue;
      const c = ceil(x, z), y = HF(x, z), av = c - y; if (av < .05) continue;
      const w = .1 + rnd() ** 1.5 * .4, th = .012 + rnd() * .035, dp = .07 + rnd() * .24, tilt = (rnd() - .5) * (rnd() < .4 ? 1.7 : .5);
      const hh = Math.abs(Math.sin(tilt)) * w * .5 + th; if (hh * 2 > av + .03 || d - Math.max(w, dp) * .5 < .12 || (d < .3 && Math.max(w, dp) > .2)) continue;
      n++; SH.push([x, y + hh * .8, z, w, th, dp, (rnd() - .5) * .3, rnd() * 6.3, tilt]);
    }
    inst(geoBox, mDeb, SH, 11, [.45, 1.05]);
    // 斜靠的大块楼板碎片：低端落在通道边，高端顶到板底
    for (let i = 0, n = 0; i < 600 && n < (lite ? 8 : 20); i++) {
      const f = .04 + rnd() * .92, [x, z] = clAt(f), [dx, dz] = clDir(f), side = rnd() < .5 ? -1 : 1, nx = -dz * side, nz = dx * side;
      const w = .3 + rnd() * .35, th = .035 + rnd() * .03, len = .3 + rnd() * .45; let th0 = .3 + rnd() * .5;
      const o0 = .33 + rnd() * .1, lx = x + nx * o0, lz = z + nz * o0, base = HF(lx, lz), c = ceil(lx, lz);
      th0 = Math.min(th0, Math.asin(C(0, 1, (c - base - .035) / w)));
      if (th0 < .22 || dPath(lx, lz) < .12 || inObs(lx, lz, .05)) continue;
      const cx = lx + nx * w * Math.cos(th0) * .5, cz = lz + nz * w * Math.cos(th0) * .5;
      const m = add(new T.Mesh(slab(w, th, len, i * 3 + 5, 0), mDeb), 11); m.position.set(cx, base + w * Math.sin(th0) * .5 + th * .5, cz); m.rotation.set(0, Math.atan2(-nz, nx) + 0, th0); n++;
      m.rotation.order = 'YXZ'; m.rotation.set(0, Math.atan2(-nz, nx), th0);
    }
    for (let i = 0, n = 0; i < 3000 && n < (lite ? 120 : 260); i++) {
      const x = HB.x0 + rnd() * (HB.x1 - HB.x0), z = .1 + rnd() * (HB.z1 - .2), d = dPath(x, z); if (d < .13 || d > .9 || inObs(x, z, .01)) continue;
      const y = HF(x, z), s = Math.min(d < .3 ? .07 : .2, .035 + rnd() ** 2 * .16); if (d - s * .6 < .12) continue; n++;
      const lean = rnd() < .3; PC.push([x, y + (lean ? s * .4 : .006), z, s, .008 + rnd() * .01, s * (.5 + rnd() * .6), lean ? (rnd() - .5) * 1.2 : (rnd() - .5) * .3, rnd() * 6.3, lean ? (rnd() - .5) * 1.6 : (rnd() - .5) * .3]);
    }
    instP(geoBox, mPlaster, PC, 11);
  }
  { // 生活痕迹：书、鞋、杯、易拉罐、纸、眼镜、电线、断管……放在通道两侧，进到灯光里就能认出来
    const at = (f, off) => { const [x, z] = clAt(f), [dx, dz] = clDir(f); const px = x - dz * off, pz = z + dx * off; return [px, HF(px, pz), pz, Math.atan2(dx, dz)]; };
    const put = (m, f, off, lift = 0, rx = 0, ry = 0, rz = 0, temp = 12) => { const [x, y, z, a] = at(f, off); m.position.set(x, y + lift, z); m.rotation.set(rx, a + ry, rz); return add(m, temp); };
    const stdM = (c, r = .8, o = {}) => std({ color: lin(c), roughness: r, ...o }, .5, 12);
    const mCov = stdM(0x6b2630), mCov2 = stdM(0x274a6d), mPg = stdM(0xd9d2bf, .9), mBlue = stdM(0x2f4f8a, 1), mSole = stdM(0xe2dfd6, .6), mCer = stdM(0xb4b1a6, .3), mBand = stdM(0x3d6fa5, .3), mCan = stdM(0xa5231f, .35, { metalness: .7 }), mPen = stdM(0xd1a31f, .5), mFrame = stdM(0x151515, .4, { metalness: .5 }), mPvc = stdM(0x8f8b80, .5), mRedCl = stdM(0x7a3b3b, 1, { side: T.DoubleSide });
    const cPaper = canvas(128, 160, (g, w, h) => { g.fillStyle = '#d9d3c3'; g.fillRect(0, 0, w, h); const r = TX.rng(5); g.fillStyle = 'rgba(40,40,48,.55)'; for (let y = 16; y < h - 12; y += 7) g.fillRect(12, y, 40 + r() * 70, 2); g.fillStyle = 'rgba(40,40,48,.8)'; g.fillRect(12, 8, 50, 4); for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(90,70,50,${r() * .18})`; g.beginPath(); g.arc(r() * w, r() * h, 3 + r() * 14, 0, 7); g.fill(); } });
    const mPaper = new T.MeshStandardMaterial({ map: tex(cPaper, 1), roughness: .95, side: T.DoubleSide });
    // 书（半开）
    { const b = new T.Group(); const c1 = new T.Mesh(new T.BoxGeometry(.15, .004, .105), mCov), c2 = c1.clone(), pg = new T.Mesh(new T.BoxGeometry(.142, .016, .098), mPg); c1.position.y = -.01; c2.position.y = .012; pg.position.set(.003, .001, 0); const sp = new T.Mesh(new T.BoxGeometry(.006, .026, .105), mCov); sp.position.set(-.075, .001, 0); b.add(c1, c2, pg, sp); b.children.forEach(m => reg(m, 12)); b.position.set(...at(.12, .3).slice(0, 3)); b.position.y += .014; b.rotation.set(.06, at(.12, .3)[3] + .5, .1); scene.add(b); }
    { const b = new T.Mesh(new T.BoxGeometry(.19, .028, .13), mCov2); put(b, .47, -.31, .02, .1, 1.1, -.18); }
    // 童鞋（压扁）
    { const s = new T.Group(), up = new T.Mesh(new T.CapsuleGeometry(.03, .06, 4, 10), mBlue), so = new T.Mesh(new T.BoxGeometry(.13, .01, .05), mSole); up.rotation.z = Math.PI / 2; up.scale.set(1, .75, 1); up.position.set(-.005, .026, 0); so.position.y = .005; s.add(up, so); s.children.forEach(m => reg(m, 12)); const [x, y, z, a] = at(.22, -.3); s.position.set(x, y + .005, z); s.rotation.set(.1, a + .9, .25); scene.add(s); }
    // 杯子
    { const g = new T.Group(), cu = new T.Mesh(new T.CylinderGeometry(.032, .028, .07, 18), mCer), bd = new T.Mesh(new T.CylinderGeometry(.0325, .0325, .016, 18), mBand), hd = new T.Mesh(new T.TorusGeometry(.02, .005, 6, 12, Math.PI), mCer); bd.position.y = .012; hd.position.set(.03, 0, 0); hd.rotation.z = -Math.PI / 2; g.add(cu, bd, hd); g.children.forEach(m => reg(m, 12)); const [x, y, z, a] = at(.33, .31); g.position.set(x, y + .033, z); g.rotation.set(0, a + 2, Math.PI / 2 - .15); scene.add(g); }
    // 压扁的易拉罐
    { const m = new T.Mesh(new T.CylinderGeometry(.033, .033, .12, 16), mCan); m.scale.set(1, 1, .5); m.scale.set(.8, .8, .4); put(m, .41, -.34, .016, 0, .6, Math.PI / 2 - .1); }
    // 铅笔、眼镜
    { const m = new T.Mesh(new T.CylinderGeometry(.004, .004, .17, 6), mPen); put(m, .56, .22, .006, 0, .4, Math.PI / 2); }
    { const g = new T.Group(); for (const s of [-1, 1]) { const r = new T.Mesh(new T.TorusGeometry(.021, .0028, 6, 18), mFrame); r.position.x = s * .027; g.add(r); } const br = new T.Mesh(new T.CylinderGeometry(.0025, .0025, .012, 5), mFrame); br.rotation.z = Math.PI / 2; g.add(br); const ar = new T.Mesh(new T.CylinderGeometry(.0025, .0025, .1, 5), mFrame); ar.position.set(.05, 0, -.05); ar.rotation.x = Math.PI / 2; g.add(ar); g.children.forEach(m => reg(m, 12)); const [x, y, z, a] = at(.66, -.26); g.position.set(x, y + .022, z); g.rotation.set(-Math.PI / 2 + .08, 0, a); scene.add(g); }
    // 纸页（带字）和布片
    for (const [f, o, c] of [[.28, .15, 0], [.6, -.14, 1], [.77, .2, 2], [.9, -.18, 0]]) {
      const g = new T.PlaneGeometry(.21, .297, 6, 8), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i); p.setZ(i, X * X * 1.6 + Math.sin(Y * 18 + c) * .004 + (hash(X * 9, Y * 9, c) - .5) * .004); } g.computeVertexNormals();
      put(new T.Mesh(g, mPaper), f, o, .008, -Math.PI / 2 + (c - 1) * .12, c, 0);
    }
    for (const [f, o, m] of [[.52, .22, mRedCl], [.8, -.2, mCloth]]) {
      const g = new T.PlaneGeometry(.24, .17, 14, 10), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i); p.setZ(i, Math.sin(X * 26 + Y * 9) * .012 + Math.abs(Math.sin(Y * 14 + X * 4)) * .018); } g.computeVertexNormals();
      put(new T.Mesh(g, m), f, o, .006, -Math.PI / 2, 1, 0);
    }
    // 地上的电线
    { const cs = [[.38, .18, mWireK], [.4, -.17, mWireW], [.44, .2, mWireR], [.7, .16, mWireK]];
      for (const [f, o, mt] of cs) { const pts = []; for (let k = 0; k < 6; k++) { const [x, y, z] = at(f + k * .012, o + Math.sin(k * 1.4 + f * 9) * .05); pts.push(new T.Vector3(x, y + .007, z)); } add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 24, .004, 5), mt), 12); } }
    // 掉在地上的 PVC 断管
    { const m = new T.Mesh(new T.CylinderGeometry(.02, .02, .55, 14), mPvc); put(m, .83, -.33, .022, 0, .3, Math.PI / 2 - .05); const k = new T.Mesh(new T.CylinderGeometry(.026, .026, .03, 14), mPvc); put(k, .83, -.33, .022, 0, .3, Math.PI / 2); k.position.x += Math.cos(.3) * .1; }
    // 顶板下的现浇梁、沿顶走的水管和电线管（其中一根断开垂下）
    for (const z of [1.55, 4.15, 5.7]) { const x = (HB.x0 + HB.x1) / 2, bm = add(new T.Mesh(slab(HB.x1 - HB.x0 - .1, .04, .2, z * 7, 0), mCeil), 11, false); bm.position.set(x, ceil(x, z) - .021, z); bm.rotation.set(.01, 0, .012);
      for (const o of [-.07, .07]) { const a = new T.Vector3(HB.x0 + .1, ceil(HB.x0, z) - .044, z + o), b = new T.Vector3(HB.x1 - .1, ceil(HB.x1, z) - .044, z + o), m = a.clone().lerp(b, .5); m.y -= rnd() < .3 ? .02 : 0; rebarG.push(new T.TubeGeometry(new T.QuadraticBezierCurve3(a, m, b), 20, .0045, 5)); } }
    const pipe = (pts, r, mt) => add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), 50, r, 10), mt), 12, false);
    { const z = 2.95, cy = x => ceil(x, z) - .012; pipe([[HB.x0 + .1, cy(HB.x0), z], [-.6, cy(-.6), z + .02], [.5, cy(.5), z - .03], [1.05, cy(1.05) - .005, z - .03], [1.2, cy(1.2) - .07, z - .02], [1.28, .13, z - .01]], .016, mPvc); pipe([[2.1, cy(2.1) - .09, z + .02], [2.5, cy(2.5), z + .04], [3.6, cy(3.6), z + .05], [HB.x1 - .1, cy(HB.x1), z + .04]], .016, mPvc);
      for (const x of [-.9, .2, 3.0]) { const m = new T.Mesh(new T.CylinderGeometry(.021, .021, .05, 12), mPvc); m.rotation.z = Math.PI / 2; m.position.set(x, cy(x), z); add(m, 12, false); } }
    { const z = 5.0, cy = x => ceil(x, z) - .012; pipe([[HB.x0 + .1, cy(HB.x0), z - .2], [-.4, cy(-.4), z - .05], [.4, cy(.4), z + .1], [1.0, cy(1.0) - .02, z + .2], [1.4, .1, z + .26]], .0085, mWireK); }
  }

  if (rebarG.length) add(new T.Mesh(merge(rebarG), mRust), 10);

  /* ---------- 周边坍塌楼群：被撕开的框架楼（露出楼层断面）+ 脚下碎石堆 + 塔吊 ---------- */
  const cPanel = canvas(256, 192, (g, w, h) => {
    g.drawImage(TX.concrete(256, { base: '#6f6b64', seed: 77, stain: 14, cracks: 5 }), 0, 0, w, h);
    const r = TX.rng(78);
    for (const x0 of [26, 150]) {
      g.fillStyle = '#030303'; g.fillRect(x0, 36, 80, 92);
      g.strokeStyle = 'rgba(150,146,138,.55)'; g.lineWidth = 3; g.strokeRect(x0, 36, 80, 92);
      if (r() < .5) { g.fillStyle = 'rgba(110,112,108,.35)'; g.fillRect(x0 + 4, 40, 34, 84); }
      const gr = g.createLinearGradient(0, 36, 0, 0); gr.addColorStop(0, 'rgba(10,9,8,.7)'); gr.addColorStop(1, 'rgba(10,9,8,0)'); g.fillStyle = gr; g.fillRect(x0 - 6, 0, 92, 36);
    }
    g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, h - 22, w, 22);
  });
  const mBgC = new T.MeshStandardMaterial({ map: tex(cB, 1), color: lin(0x6d6a64), roughness: 1 });
  const mBgW = new T.MeshStandardMaterial({ map: tex(cPanel, 1), color: lin(0x7a766f), roughness: 1 });
  const UB = new T.BoxGeometry(1, 1, 1), UC = new T.CylinderGeometry(.5, .5, 1, 5);
  const BG = { col: [], slab: [], wall: [], bar: [], rub: [], rubL: [] };
  const _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _p = new T.Vector3(), _s = new T.Vector3();
  const put = (arr, M, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) => { _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz)); arr.push(new T.Matrix4().multiplyMatrices(M, _m)); };
  function tower(cx, cz, w, d, nF, fh, seed, o = {}) {
    const r = TX.rng(seed), nx = Math.max(2, Math.round(w / 3.4) + 1), nz = Math.max(2, Math.round(d / 3.4) + 1), bx = w / (nx - 1), bz = d / (nz - 1);
    const M = new T.Matrix4().compose(new T.Vector3(cx, -.2, cz), new T.Quaternion().setFromEuler(new T.Euler(o.lx || 0, o.ry || 0, o.lz || 0)), new T.Vector3(1, 1, 1));
    const rip = o.rip ?? .6, sg = o.sg || 1, hs = [];
    for (let i = 0; i < nx; i++) { hs[i] = []; for (let j = 0; j < nz; j++) { const t = sg > 0 ? i / (nx - 1) : 1 - i / (nx - 1); hs[i][j] = Math.max(1.3, nF * C(0, 1, 1 - rip + rip * (t * .9 + (fbm(i * .9 + seed, j * .9, seed * .3) - .5) * 1.1))); } }
    const X = i => -w / 2 + i * bx, Z = j => -d / 2 + j * bz, cw = Math.min(.9, .3 + w * .02);
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const h = hs[i][j];
      for (let f = 0; f < Math.ceil(h); f++) {
        const full = f + 1 <= h, len = full ? fh : (h - f) * fh * (.35 + r() * .6);
        put(BG.col, M, X(i), f * fh + len / 2, Z(j), cw, len, cw, (r() - .5) * .04, 0, (r() - .5) * .04);
        if (!full) { const n = 3 + (r() * 3 | 0); for (let k = 0; k < n; k++) { const L = 1 + r() * 2.4; put(BG.bar, M, X(i) + (r() - .5) * cw * .8, f * fh + len + L * .4, Z(j) + (r() - .5) * cw * .8, .07, L, .07, (r() - .5) * .8, 0, (r() - .5) * .8); } }
      }
    }
    for (let i = 0; i < nx - 1; i++) for (let j = 0; j < nz - 1; j++) {
      const c4 = [hs[i][j], hs[i + 1][j], hs[i][j + 1], hs[i + 1][j + 1]], lo = Math.min(...c4), hi = Math.max(...c4), mx = (X(i) + X(i + 1)) / 2, mz = (Z(j) + Z(j + 1)) / 2;
      for (let f = 1; f <= Math.floor(hi); f++) {
        if (r() < .06) continue;
        if (f <= lo) put(BG.slab, M, mx, f * fh - .1, mz, bx + .15, .3, bz + .15, (r() - .5) * .05, 0, (r() - .5) * .05);
        else { // 一侧失去支撑：绕仍有支撑的那条边向下垂
          const ang = .25 + r() * .75, s = hs[i][j] + hs[i][j + 1] > hs[i + 1][j] + hs[i + 1][j + 1] ? -1 : 1, y0 = f * fh - .1, lx = bx + .15;
          put(BG.slab, M, mx - s * (lx / 2) * (1 - Math.cos(ang)), y0 - (lx / 2) * Math.sin(ang), mz, lx, .3, bz + .15, 0, 0, s * -ang);
        }
      }
    }
    for (let f = 0; f < nF; f++) {
      for (let i = 0; i < nx - 1; i++) {
        if (Math.min(hs[i][nz - 1], hs[i + 1][nz - 1]) > f + 1 && r() < .85) put(BG.wall, M, (X(i) + X(i + 1)) / 2, f * fh + fh * .46, d / 2, bx - cw, fh * .88, .22);
        if (Math.min(hs[i][0], hs[i + 1][0]) > f + 1 && r() < .1) put(BG.wall, M, (X(i) + X(i + 1)) / 2, f * fh + fh * .46, -d / 2, bx - cw, fh * .88, .22);
      }
      for (let j = 0; j < nz - 1; j++) for (const [ii, xx] of [[0, -w / 2], [nx - 1, w / 2]]) {
        if (Math.min(hs[ii][j], hs[ii][j + 1]) > f + 1 && r() < .55) put(BG.wall, M, xx, f * fh + fh * .46, (Z(j) + Z(j + 1)) / 2, .22, fh * .88, bz - cw);
      }
    }
    // 脚下的碎石堆
    const nr = lite ? 60 : 130, rise = Math.min(4, nF * fh * .22);
    for (let k = 0; k < nr; k++) {
      const a = r() * 6.28, rr = Math.sqrt(r()), px = Math.cos(a) * (w / 2 + 3) * rr * 1.05, pz = Math.sin(a) * (d / 2 + 4) * rr - 1.5, hh = rise * (1 - rr * .75) * (.4 + r() * .8), s = .4 + r() * r() * 2.4;
      put(BG.rub, M, px, hh * .6, pz, s * 1.3, s * .8, s, r() * 6, r() * 6, r() * 6);
    }
    if (o.slabs) for (let k = 0; k < o.slabs; k++) { const sw = 3 + r() * 5; put(BG.slab, M, (r() - .5) * w * 1.3, 1 + r() * rise * .6, -d / 2 - 1.5 - r() * 4, sw, .35, 2 + r() * 3, -.25 - r() * .5, (r() - .5) * .8, (r() - .5) * .3); }
  }
  // [x, z, 宽, 深, 层数, 层高, 种子, 选项]
  for (const a of [
    [-7, 21, 9, 9, 7, 3.1, 11, { rip: .6, sg: 1, ry: .08, slabs: 2 }],
    [4, 31, 16, 10, 10, 3.2, 12, { rip: .4, sg: -1, ry: -.04, slabs: 3 }],
    [15.5, 24, 10, 9, 7, 3.1, 13, { rip: .55, sg: 1, ry: .12, lz: .018, slabs: 2 }],
    [29, 25, 12, 10, 9, 3.2, 14, { rip: .5, sg: -1, ry: -.2, lz: -.03, slabs: 2 }],
    [-6.5, 11.5, 5, 3.6, 6, 3.2, 21, { rip: .75, sg: -1, ry: .1, lz: .05 }],
    [20, 10.5, 7, 3.6, 7, 3.2, 22, { rip: .7, sg: 1, ry: -.15, lz: -.05 }],
    [-17, 36, 12, 10, 9, 3.2, 15, { rip: .5, sg: 1, ry: .15 }],
    [18, 45, 14, 12, 10, 3.3, 16, { rip: .45, sg: -1, ry: .05 }],
    [-1, 52, 22, 12, 12, 3.3, 17, { rip: .5, sg: 1 }],
    [38, 40, 13, 11, 8, 3.2, 18, { rip: .6, sg: 1, ry: -.25 }],
  ]) tower(...a.slice(0, 7), a[7]);
  // 塔吊（歪斜的吊臂）
  { const M = new T.Matrix4().compose(new T.Vector3(8, -.2, 58), new T.Quaternion().setFromEuler(new T.Euler(0, .5, .02)), new T.Vector3(1, 1, 1)), H = 26;
    for (const [sx, sz] of [[-.6, -.6], [.6, -.6], [-.6, .6], [.6, .6]]) put(BG.col, M, sx, H / 2, sz, .22, H, .22);
    for (let y = 1.5; y < H; y += 2.2) { put(BG.col, M, 0, y, -.6, 1.4, .1, .1); put(BG.col, M, 0, y, .6, 1.4, .1, .1); put(BG.col, M, 0, y + 1.1, 0, .1, .1, 1.5, 0, 0, 0); }
    put(BG.col, M, 8, H + .6, 0, 19, .5, .5, 0, 0, -.2); put(BG.col, M, -5.2, H + 1, 0, 8, .4, .4, 0, 0, .06); put(BG.col, M, -8.5, H - 1.4, 0, 2.4, 2.4, 1.6); put(BG.bar, M, 17, H - 4, 0, .06, 9, .06, 0, 0, .05);
    const gl = new T.Vector3(17.5, H - 1.5, 0).applyMatrix4(M); BG.crane = gl; }
  { const I = new T.Matrix4(); for (const [x, z, h] of [[-4, 15, 8], [9.5, 15.5, 8.5], [22.5, 19, 7.5], [2, 19, 5.5], [6.2, 18.5, 5]]) put(BG.col, I, x, h / 2, z, .14, h, .14); }
  { const mk = (geo, mat, arr, tv) => { if (!arr.length) return; const im = new T.InstancedMesh(geo, mat, arr.length); arr.forEach((m, i) => { im.setMatrixAt(i, m); const v = tv[0] + rnd() * (tv[1] - tv[0]); tint.setRGB(v, v * .98, v * .95); im.setColorAt(i, tint); }); im.frustumCulled = false; scene.add(reg(im, 8, false, false)); };
    mk(UB, mBgC, BG.col, [.55, 1]); mk(UB, mBgC, BG.slab, [.5, .95]); mk(UB, mBgW, BG.wall, [.6, 1]); mk(UC, mRust, BG.bar, [.5, 1]); mk(geoR[1], mRock, BG.rub, [.4, .9]); }
  // 起伏的碎石丘，把楼脚和地面连起来
  for (const [x, z, sx, sy, sz] of [[-2, 17, 9, 2.2, 5], [10, 19, 10, 2.6, 6], [24, 18, 9, 2, 5], [-13, 25, 8, 2.6, 6], [34, 31, 9, 2.6, 7], [6, 38, 14, 3, 6], [-8, 42, 11, 3, 6]]) {
    const g = new T.IcosahedronGeometry(1, lite ? 4 : 5), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), k = .75 + fbm(X * 1.8 + x, Y * 1.8, Z * 1.8 + z) * .6 + (fbm(X * 6 + z, Y * 6, Z * 6) - .5) * .12; p.setXYZ(i, X * k, Math.max(-.15, Y * k), Z * k); }
    g.computeVertexNormals();
    const m = new T.Mesh(g, mGround); m.scale.set(sx, sy, sz); m.position.set(x, -.1, z); m.rotation.y = x; add(m, 8, false, false).userData.noHit = true;
  }

  /* ---------- 被困者（只露出前臂和手，覆着粉尘） ---------- */
  { const [hx, hz] = L.victim.hand, [ax, az] = L.victim.arm, len = Math.hypot(ax - hx, az - hz);
    const arm = add(new T.Mesh(new T.CapsuleGeometry(.036, len, 6, 12), mSleeve), 31); arm.rotation.x = Math.PI / 2; arm.position.set((hx + ax) / 2, .04, (hz + az) / 2 + .03);
    const palm = add(new T.Mesh(new T.SphereGeometry(1, 16, 12), mSkin), 34); palm.scale.set(.042, .018, .05); palm.position.set(hx, .024, hz - .01); palm.rotation.y = .15;
    for (let i = 0; i < 4; i++) { const f = add(new T.Mesh(new T.CapsuleGeometry(.0085, .045 - Math.abs(i - 1.5) * .006, 4, 8), mSkin), 34); f.rotation.set(Math.PI / 2 + .35, 0, 0); f.position.set(hx - .027 + i * .018, .016, hz - .07 + Math.abs(i - 1.5) * .004); }
    const th = add(new T.Mesh(new T.CapsuleGeometry(.009, .03, 4, 8), mSkin), 34); th.rotation.set(Math.PI / 2, 0, .9); th.position.set(hx + .045, .02, hz - .02);
    const P = []; for (let i = 0; i < 16; i++) { const s = .012 + rnd() * .03; P.push([hx + (rnd() - .5) * .12, .06 + rnd() * .025, hz + .06 + rnd() * .32, s, s * .7, s, ...rot3()]); } inst(geoR[0], mRock, P, 11);
  }

  /* ---------- 基站、现场照明、本体 ---------- */
  const pts3 = L.path.map(([x, z]) => new T.Vector3(x, .045, z));
  const curve = new T.CatmullRomCurve3(pts3, false, 'catmullrom', .5);
  const TOTAL = curve.getLength(); L.total3 = TOTAL;
  const SEG = lite ? 420 : 700, RAD = 14;
  const vine = add(new T.Mesh(new T.TubeGeometry(curve, SEG, .04, RAD, false), mVine), 14, true, true);
  const pocketCurve = new T.CatmullRomCurve3(L.path.map(([x, z]) => new T.Vector3(x, .083, z)), false, 'catmullrom', .5);
  const pocket = add(new T.Mesh(new T.TubeGeometry(pocketCurve, SEG, .0055, 6, false), mPocket), 14);
  const base = new T.Group(); { const by = G(0, -.6); base.position.y = Math.max(0, by - .02);
    const c = reg(new T.Mesh(new T.CylinderGeometry(.09, .09, .5, 24), mAl), 26); c.rotation.x = Math.PI / 2; c.position.set(0, .1, -.62); base.add(c);
    const r = reg(new T.Mesh(new T.CylinderGeometry(.06, .05, .2, 16), mDark), 20); r.rotation.x = Math.PI / 2; r.position.set(0, .06, -.3); base.add(r);
    const f = reg(new T.Mesh(new T.BoxGeometry(.36, .5, .14), mDark), 18); f.position.set(.26, .25, -.75); base.add(f);
    // 三脚架工作灯（暖色），对着入口
    const legs = []; for (let i = 0; i < 3; i++) { const a = i / 3 * 6.28 + .4; legs.push(new T.TubeGeometry(new T.LineCurve3(new T.Vector3(1.15 + Math.cos(a) * .45, G(1.15, -1.7), -1.7 + Math.sin(a) * .45), new T.Vector3(1.15, 1.05, -1.7)), 1, .012, 5)); }
    legs.push(new T.TubeGeometry(new T.LineCurve3(new T.Vector3(1.15, 1.05, -1.7), new T.Vector3(1.15, 1.32, -1.7)), 1, .014, 6));
    scene.add(reg(new T.Mesh(merge(legs), mDark), 15));
    const hd = reg(new T.Mesh(new T.BoxGeometry(.3, .2, .08), mDark), 40); hd.position.set(1.15, 1.42, -1.68); hd.lookAt(0, .15, .4); scene.add(hd);
    const pn = new T.Mesh(new T.PlaneGeometry(.26, .16), mPanel); pn.position.set(0, 0, .041); hd.add(pn);
  } scene.add(base);
  const tip = new T.Group(); {
    const sh = reg(new T.Mesh(new T.CylinderGeometry(.046, .046, .062, 24), mAl), 24); sh.rotation.x = Math.PI / 2; tip.add(sh);
    const bp = reg(new T.Mesh(new T.TorusGeometry(.037, .011, 10, 24), mBump), 22); bp.position.z = .036; tip.add(bp);
    const gl = reg(new T.Mesh(new T.CircleGeometry(.03, 20), mGlass), 22); gl.position.z = .033; tip.add(gl);
    for (let i = 0; i < 4; i++) { const l = new T.Mesh(new T.SphereGeometry(.0045, 8, 6), mLed); const a = i / 4 * Math.PI * 2 + .78; l.position.set(Math.cos(a) * .022, Math.sin(a) * .022, .034); tip.add(l); }
    const cb = reg(new T.Mesh(new T.BoxGeometry(.016, .012, .022), mDark), 20); cb.position.set(0, .05, -.02); tip.add(cb);
  } scene.add(tip);

  /* ---------- 灯光（物理单位：坎德拉；距离平方衰减） ---------- */
  const hemi = new T.HemisphereLight(lin(0x7d8ca3), lin(0x2a241d), .2); scene.add(hemi);
  const moon = new T.DirectionalLight(lin(0x9db2d4), .25); moon.position.set(-8, 12, -6); scene.add(moon);
  const flood = new T.SpotLight(lin(0xe4ebff), 750, 70, .24, .6, 2); flood.position.set(-12, 8.5, -9); flood.target.position.set(2.6, .8, 1.6);
  flood.castShadow = true; flood.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048); flood.shadow.bias = -.0003; flood.shadow.normalBias = .02; flood.shadow.camera.near = 6; flood.shadow.camera.far = 40; scene.add(flood, flood.target);
  const work = new T.SpotLight(lin(0xffc48a), 26, 14, .62, .7, 2); work.position.set(1.15, 1.42, -1.62); work.target.position.set(-.1, .1, .3); scene.add(work, work.target);
  const far1 = new T.PointLight(lin(0xff8a3c), 650, 50, 2); far1.position.set(6, 6.5, 26); scene.add(far1);
  const far2 = new T.PointLight(lin(0xff7a30), 380, 45, 2); far2.position.set(-5, 5.5, 17.5); if (!lite) scene.add(far2);
  const flash = new T.SpotLight(lin(0xfff0d8), 40, 16, .3, .55, 2); flash.castShadow = true; flash.shadow.mapSize.set(lite ? 512 : 1024, lite ? 512 : 1024); flash.shadow.bias = -.0005; flash.shadow.normalBias = .004; flash.shadow.camera.near = .02; scene.add(flash, flash.target);
  const tipL = new T.PointLight(lin(0xfff1dc), .06, .9, 2); scene.add(tipL);
  const camL = new T.PointLight(lin(0xffe6c8), 0, .7, 2); scene.add(camL);

  /* ---------- 天空、光束、烟尘、远处灯光 ---------- */
  const sky = new T.Mesh(new T.SphereGeometry(100, 32, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new T.Color(.0015, .0019, .0032) }, hor: { value: FOG_OUT.clone().multiplyScalar(1.15) }, glow: { value: new T.Color(.16, .07, .028) }, gd: { value: new T.Vector3(.55, .02, .83).normalize() }, gd2: { value: new T.Vector3(-.5, .02, .86).normalize() } },
    vertexShader: 'varying vec3 vD; void main(){ vD=normalize(position); vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position=p.xyww; }',
    fragmentShader: NOISE + 'uniform vec3 top,hor,glow,gd,gd2; varying vec3 vD; void main(){ float y=vD.y; vec3 c=mix(hor,top,smoothstep(-.02,.5,y)); float n=vn3(vD*6.+vec3(0.,0.,3.))*.6+vn3(vD*17.)*.4; c*=.75+n*.5; c+=glow*(pow(max(0.,dot(vD,gd)),4.)+.7*pow(max(0.,dot(vD,gd2)),4.))*smoothstep(-.08,.12,y)*(1.-smoothstep(.1,.55,y)*.7)*(.7+n*.6); c*=1.-smoothstep(.15,.6,y)*.35*n; gl_FragColor=vec4(c,1.); }' }));
  sky.renderOrder = -1; sky.frustumCulled = false; scene.add(sky); noTh.push(sky);
  // 探照灯光束（加色、边缘柔化、内部有缓慢流动的粉尘密度）
  const beamMat = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false,
    uniforms: { col: { value: lin(0xd6e0ff).multiplyScalar(.2) }, time: { value: 0 }, amt: { value: 1 } },
    vertexShader: 'varying vec3 vW; varying vec3 vN; varying float vT; uniform float len; void main(){ vT=uv.y; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: NOISE + 'uniform vec3 col; uniform float time, amt; varying vec3 vW; varying vec3 vN; varying float vT; void main(){ vec3 V=normalize(cameraPosition-vW); float f=pow(abs(dot(normalize(vN),V)),2.2); float n=vn3(vW*.45+vec3(time*.03,-time*.05,time*.02))*.7+vn3(vW*1.7+vec3(0.,-time*.12,0.))*.3; float a=f*(.25+n)*smoothstep(0.,.12,1.-vT)*pow(vT,.6)*amt; gl_FragColor=vec4(col*a,1.); }' });
  const beams = [];
  { const L0 = flood.position.clone(), L1 = flood.target.position.clone(), dir = L1.clone().sub(L0), len = dir.length() * 1.15; dir.normalize();
    const g = new T.ConeGeometry(Math.tan(flood.angle * .92) * len, len, 40, 1, true); g.translate(0, -len / 2, 0);
    const m = new T.Mesh(g, beamMat); m.position.copy(L0); m.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), dir); m.frustumCulled = false; scene.add(m); beams.push(m); noTh.push(m); }
  // 烟尘层
  const smokeTex = new T.CanvasTexture(cSmoke), smokes = [], SMC = lin(0x8d949c);
  for (let i = 0; i < (lite ? 14 : 26); i++) {
    const s = new T.Sprite(new T.SpriteMaterial({ map: smokeTex, color: lin(0x8d949c), transparent: true, opacity: .07 + rnd() * .1, depthWrite: false, fog: true }));
    const big = rnd() < .4; s.position.set(-9 + rnd() * 24, big ? 2 + rnd() * 6 : .4 + rnd() * 2.6, -2 + rnd() * 18); s.scale.setScalar(big ? 8 + rnd() * 8 : 2.5 + rnd() * 4);
    s.material.rotation = rnd() * 6; s.userData = { v: (rnd() - .3) * .06, r: (rnd() - .5) * .02, o: s.material.opacity, y0: s.position.y };
    scene.add(s); smokes.push(s); noTh.push(s);
  }
  const glowTex = new T.CanvasTexture(cGlow);
  const glowSp = (c, k, p, sc, fog = false) => { const m = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: lin(c).multiplyScalar(k), blending: T.AdditiveBlending, transparent: true, depthWrite: false, fog })); m.position.copy(p); m.scale.setScalar(sc); scene.add(m); noTh.push(m); return m; };
  glowSp(0xffc48a, 2.5, new T.Vector3(1.15, 1.42, -1.6), .7);
  /* ---------- 火场：火光 + 烟柱 + 应急灯 + 救援灯架 + 头灯 ---------- */
  const fires = [], cols = [], strobes = [], lamps = [], heads = [];
  const FIRES = [[6, 7, 28.5, 1.0], [-5, 6, 19.5, .8], [26, 8.5, 23, 1.1], [-14, 5, 35, 1.0], [16, 6, 43, 1.2], [2, 10, 50, 1.4], [37, 5, 38, .8]];
  for (const [x, y, z, k] of FIRES) {
    const halo = glowSp(0xff5a14, 1.0, new T.Vector3(x, y + 1.2 * k, z), 9 * k), core = glowSp(0xffb45a, 2.2, new T.Vector3(x, y + .4 * k, z), 2.4 * k);
    const fl = []; for (let i = 0; i < 3; i++) { const f = glowSp(0xff9a3c, 2.2, new T.Vector3(x + (i - 1) * .7 * k, y + .9 * k, z), 1); f.userData = { k, i }; fl.push(f); }
    fires.push({ halo, core, fl, k, ph: rnd() * 9 });
    for (let i = 0; i < (lite ? 6 : 10); i++) {
      const sp = new T.Sprite(new T.SpriteMaterial({ map: smokeTex, color: 0x222226, transparent: true, depthWrite: false, fog: true, opacity: .4 }));
      sp.userData = { x, y, z, k, t0: i / (lite ? 6 : 10), r0: rnd() * 6, w: .6 + rnd() * .8 }; scene.add(sp); noTh.push(sp); cols.push(sp);
    }
  }
  for (const [x, y, z, ph] of [[2, 5.6, 19, 0], [6.2, 5.1, 18.5, 330]]) {
    const r = glowSp(0xff1a10, 1.8, new T.Vector3(x, y, z), .7), b = glowSp(0x2a5aff, 2.2, new T.Vector3(x + .8, y, z), .7); strobes.push({ r, b, ph });
  }
  for (const [x, y, z] of [[-4, 8.2, 15], [9.5, 8.7, 15.5], [22.5, 7.7, 19]]) lamps.push(glowSp(0xe8f0ff, 1.5, new T.Vector3(x, y, z), 1.5));
  for (let i = 0; i < 14; i++) { const x = -10 + rnd() * 40, z = 13 + rnd() * 8; const h = glowSp(0xfff0d0, 2.4, new T.Vector3(x, 1.2 + rnd() * 1.6, z), .22 + rnd() * .15); h.userData = { x, z, y: h.position.y, ph: rnd() * 9, sp: .00025 + rnd() * .0004 }; heads.push(h); }
  const craneL = glowSp(0xff2a1a, 2.2, BG.crane, .9);
  glowSp(0xd8e2ff, 1.2, new T.Vector3(-24, 9, 40), 3);

  /* ---------- 粉尘粒子：只在光锥里亮（体积光的观感） ---------- */
  const dustMat = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    uniforms: { lP: { value: [new T.Vector3(), new T.Vector3(), new T.Vector3()] }, lD: { value: [new T.Vector3(), new T.Vector3(), new T.Vector3()] }, lC: { value: [.9, .9, .9] }, lI: { value: [0, 0, 0] }, size: { value: .01 }, scale: { value: 500 }, amb: { value: .002 }, col: { value: lin(0xe0d6c4) } },
    vertexShader: `attribute float aS; uniform vec3 lP[3]; uniform vec3 lD[3]; uniform float lC[3]; uniform float lI[3]; uniform float size, scale, amb; varying float vB;
      void main(){ vec4 w=modelMatrix*vec4(position,1.); vec4 mv=viewMatrix*w; float b=amb;
        for(int i=0;i<3;i++){ vec3 d=w.xyz-lP[i]; float dl=max(length(d),.02); float c=dot(d/dl,lD[i]); b+=lI[i]*smoothstep(lC[i],mix(lC[i],1.,.35),c)/(dl*dl); }
        vB=b; gl_PointSize=max(1.,size*aS*scale/max(-mv.z,.01)); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: 'uniform vec3 col; varying float vB; void main(){ vec2 p=gl_PointCoord-.5; float a=smoothstep(.5,.0,length(p)); gl_FragColor=vec4(col*vB*a,1.); }' });
  const dustN = lite ? 1400 : 3600, dg = new T.BufferGeometry(), dp = new Float32Array(dustN * 3), ds = new Float32Array(dustN), dv = new Float32Array(dustN);
  for (let i = 0; i < dustN; i++) { dp[i * 3] = rnd() - .5; dp[i * 3 + 1] = rnd() - .5; dp[i * 3 + 2] = rnd() - .5; ds[i] = .4 + rnd() ** 3 * 2.4; dv[i] = .2 + rnd(); }
  dg.setAttribute('position', new T.BufferAttribute(dp, 3)); dg.setAttribute('aS', new T.BufferAttribute(ds, 1));
  const dust = new T.Points(dg, dustMat); dust.frustumCulled = false; scene.add(dust); noTh.push(dust);
  // 板缝里持续落下的细灰
  const TRK = [.1, .23, .38, .52, .66, .8, .9].map(f => { const [x, z] = clAt(f), [dx, dz] = clDir(f), o = (rnd() - .5) * .28; return [x - dz * o, z + dx * o]; });
  const trN = TRK.length * 60, tg = new T.BufferGeometry(), tp = new Float32Array(trN * 3), ts = new Float32Array(trN), tv = new Float32Array(trN);
  for (let i = 0; i < trN; i++) { const [x, z] = TRK[i / 60 | 0]; tp[i * 3] = x + (rnd() - .5) * .02; tp[i * 3 + 1] = rnd() * ceil(x, z); tp[i * 3 + 2] = z + (rnd() - .5) * .02; ts[i] = .5 + rnd() * .8; tv[i] = .35 + rnd() * .5; }
  tg.setAttribute('position', new T.BufferAttribute(tp, 3)); tg.setAttribute('aS', new T.BufferAttribute(ts, 1));
  const trickle = new T.Points(tg, dustMat.clone()); trickle.material.uniforms = dustMat.uniforms; trickle.frustumCulled = false; scene.add(trickle); noTh.push(trickle);

  /* ---------- 后期：色调映射、镜头畸变、色差、暗角、低照度噪点 ---------- */
  let rt = null, pScene, pMat;
  const qCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  if (POST) {
    rt = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: lite ? 0 : 4 });
    pMat = new T.ShaderMaterial({ depthTest: false, depthWrite: false,
      uniforms: { tD: { value: rt.texture }, res: { value: new T.Vector2(1, 1) }, time: { value: 0 }, ins: { value: 0 }, expo: { value: 1 }, shock: { value: 0 } },
      vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: `uniform sampler2D tD; uniform vec2 res; uniform float time, ins, expo, shock; varying vec2 vU;
        float h12(vec2 p){ vec3 p3=fract(vec3(p.xyx)*.1031); p3+=dot(p3,p3.yzx+33.33); return fract((p3.x+p3.y)*p3.z); }
        vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
        vec3 srgb(vec3 c){ c=max(c,0.); return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)); }
        void main(){
          float asp=res.x/res.y; vec2 c=(vU-.5)*vec2(asp,1.); float r2=dot(c,c);
          float k=mix(.03,.2,ins); vec2 cd=c*(1.+k*r2)/(1.+k*.5); vec2 uv=cd/vec2(asp,1.)+.5;
          vec2 dir=cd/vec2(asp,1.); float ca=mix(.004,.014,ins)*(.3+r2)+shock*.01;
          vec3 col=vec3(texture2D(tD,uv+dir*ca).r,texture2D(tD,uv).g,texture2D(tD,uv-dir*ca).b)*expo;
          float l=dot(col,vec3(.2126,.7152,.0722)); col=mix(vec3(l),col,mix(.72,.66,ins));
          col*=mix(vec3(.94,1.,1.08),vec3(1.08,1.,.86),ins);
          col=srgb(aces(col));
          float vg=1.-smoothstep(mix(.35,.16,ins),mix(1.15,.82,ins),length(c));
          col*=mix(mix(.3,.05,ins),1.,vg);
          float lum=dot(col,vec3(.299,.587,.114)); float t=fract(time*7.31);
          float n=h12(gl_FragCoord.xy+t*vec2(931.,577.))-.5;
          vec3 cn=vec3(h12(gl_FragCoord.xy*1.3+t*311.),h12(gl_FragCoord.xy*.7+t*173.),h12(gl_FragCoord.xy*1.9+t*97.))-.5;
          col+=n*mix(.035,.085,ins)*(1.-lum*.75)+cn*.03*ins*(1.-lum);
          col=col*.975+vec3(.011,.0105,.0095);
          gl_FragColor=vec4(col,1.); }` });
    pScene = new T.Scene(); pScene.add(new T.Mesh(new T.PlaneGeometry(2, 2), pMat));
  }

  /* ---------- 热像合成 ---------- */
  const thRT = new T.WebGLRenderTarget(160, 120, { minFilter: T.NearestFilter, magFilter: T.NearestFilter });
  const qScene = new T.Scene();
  const qMat = new T.ShaderMaterial({ uniforms: { tex: { value: thRT.texture }, amt: { value: 0 }, wipe: { value: 1 } }, transparent: true, depthTest: false,
    vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: 'uniform sampler2D tex; uniform float amt; uniform float wipe; varying vec2 vU; void main(){ vec4 c=texture2D(tex,vU); float a=amt*step(1.-vU.y,wipe); float edge=smoothstep(.012,0.,abs((1.-vU.y)-wipe))*step(wipe,.999); gl_FragColor=vec4(mix(c.rgb,vec3(1.),edge*.8),max(a,edge*amt)); }' });
  qScene.add(new T.Mesh(new T.PlaneGeometry(2, 2), qMat));

  /* ---------- 交互状态 ---------- */
  const elL = document.getElementById('rL'), elP = document.getElementById('rP'), elM = document.getElementById('rM'), mL = document.getElementById('mL'), mP = document.getElementById('mP'), mM = document.getElementById('mM');
  const thBtn = document.getElementById('thBtn'), thT = document.getElementById('thT'), thMsg = document.getElementById('thMsg');
  const dark = document.getElementById('dark');
  let mouse = new T.Vector2(0, 0), hasMouse = false, thermal = 0, thTarget = 0, wipe = 1, autoTh = 0, arrivedOnce = false;
  const T0 = performance.now(), INTRO_L = 4.2, INTRO_MS = 20000;   // 首屏：藤蔓自动向废墟里长一段（约 20 s），之后由滚动接管
  let Lcur = 0, last = performance.now(), visible = true, shockT = -1e9, shockDone = false;
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') hasMouse = true; mouse.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); }, { passive: true });
  function setThermal(on) { thTarget = on ? 1 : 0; wipe = 0; thBtn.setAttribute('aria-pressed', on); body.classList.toggle('thermal', on); }
  thBtn.addEventListener('click', () => { autoTh = 0; setThermal(thTarget < .5); });
  addEventListener('keydown', e => { if ((e.key === 't' || e.key === 'T') && !e.metaKey && !e.ctrlKey && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName || '') && !body.classList.contains('day')) { autoTh = 0; setThermal(thTarget < .5); } });

  function resize() { const w = innerWidth, h = innerHeight; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); thRT.setSize(160, Math.max(60, Math.round(160 / cam.aspect)));
    if (rt) { const v = R.getDrawingBufferSize(new T.Vector2()); rt.setSize(v.x, v.y); pMat.uniforms.res.value.copy(v); } }
  addEventListener('resize', resize); resize();

  const ray = new T.Raycaster(); const hitList = thermalList.filter(m => !m.isInstancedMesh && m !== vine && m !== pocket && !m.userData.noHit);
  const v3 = new T.Vector3(), v4 = new T.Vector3(), up = new T.Vector3(0, 1, 0);
  const HERO_P = new T.Vector3(-3.0, 1.35, -6.2), HERO_T = new T.Vector3(-.16, 1.12, 1.28);
  const smooth = t => t * t * (3 - 2 * t);
  function progress() {
    const r = dark.getBoundingClientRect(), span = dark.offsetHeight - innerHeight * 1.8;
    return Math.min(1, Math.max(0, -r.top / Math.max(1, span)));
  }
  function pointAt(l) { // 沿中心线取点；超出两端时沿切线外推
    if (l <= 0) { const p = curve.getPointAt(0), t = curve.getTangentAt(0); return p.clone().addScaledVector(t, l); }
    if (l >= TOTAL) { const p = curve.getPointAt(1), t = curve.getTangentAt(1); return p.clone().addScaledVector(t, l - TOTAL); }
    return curve.getPointAt(l / TOTAL);
  }
  function tanAt(l) { return curve.getTangentAt(Math.min(1, Math.max(0, l / TOTAL))); }
  function setDraw(l) {
    const k = Math.max(0, Math.min(1, l / TOTAL)), n = Math.floor(SEG * k) * RAD * 6;
    vine.geometry.setDrawRange(0, n); pocket.geometry.setDrawRange(0, Math.floor(SEG * k) * 6 * 6);
    vine.visible = pocket.visible = n > 0;
  }
  const U = dustMat.uniforms, fwd = new T.Vector3(), DK = [.05, .045, .02];
  let thLabelT = 0, rayN = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    const p = progress();
    const dr = dark.getBoundingClientRect();
    const show = dr.bottom > innerHeight * .1; if (show !== visible) { visible = show; cv.style.visibility = show ? 'visible' : 'hidden'; body.classList.toggle('day', !show); if (!show && thTarget > 0) setThermal(false); }
    const grow = Math.max(0, Math.min(1, (p - .05) / .93)), el = now - T0;
    const introL = RM ? INTRO_L * .6 : INTRO_L * Math.min(1, Math.max(0, (el - 1800) / INTRO_MS));
    const Ltarget = Math.max(grow * TOTAL, introL);
    Lcur += (Ltarget - Lcur) * Math.min(1, dt * (RM ? 30 : 5));
    const arrived = Lcur > TOTAL - .03;
    const approach = !arrived && Lcur > TOTAL - .6;
    const moving = Math.abs(Ltarget - Lcur) > .004;
    const press = arrived ? 5.5 : Lcur < .01 ? 0 : moving ? (approach ? 5.5 : 6) + Math.sin(now / 130) * .12 : 5.2;
    const mode = !visible ? TR('留置监护', 'Standby watch') : arrived ? TR('监护', 'Monitoring') : approach ? TR('接近 ≤20 N', 'Approach ≤20 N') : Lcur > .01 ? (moving ? TR('搜索', 'Searching') : TR('保压', 'Holding')) : TR('待机', 'Idle');
    const Ls = (visible ? Lcur : TOTAL).toFixed(2);
    elL.textContent = Ls; elP.textContent = press.toFixed(1); elM.textContent = mode;
    mL.textContent = Ls + ' m'; mP.textContent = press.toFixed(1) + ' kPa'; mM.textContent = mode;
    if (!visible) return;

    setDraw(Lcur);
    const tp = pointAt(Lcur), tt = tanAt(Lcur);
    tip.position.copy(tp).addScaledVector(tt, .03); tip.lookAt(v3.copy(tip.position).add(tt)); tip.visible = Lcur > .005;

    // 相机：远景（手持，轻微晃动）→ 跟随尖端（随生长轻微颠簸）
    const b = Math.max(smooth(Math.min(1, Math.max(0, (p - .01) / .1))), RM ? 1 : smooth(Math.min(1, Math.max(0, (el - 500) / 3000))));   // 首屏先给一眼外景，随即俯冲进空腔
    const back = Math.min(.62, .25 + Lcur * .3);
    const side = new T.Vector3().crossVectors(tanAt(Lcur), up).normalize();
    const ar = sstep(TOTAL - 1.2, TOTAL, Lcur);   // 接近被困者：镜头偏到侧上方，让手露出来
    const cp = pointAt(Lcur - back).addScaledVector(side, -.06 - ar * .1); cp.y = .165 + ar * .05; const lookAt = pointAt(Lcur + .55); lookAt.y = .055;
    lookAt.lerp(v3.set(L.victim.hand[0], .03, L.victim.hand[1] + .05), ar * .75);
    const mx = hasMouse ? mouse.x : Math.sin(now / 2600) * .5, my = hasMouse ? mouse.y : Math.sin(now / 1900) * .3;
    const heroP = HERO_P.clone(); heroP.x += mx * .3; heroP.y += my * .12;
    if (!RM) { heroP.x += (vnoise(now / 900, 1, 0) - .5) * .03; heroP.y += (vnoise(now / 800, 2, 0) - .5) * .025; }
    cam.position.lerpVectors(heroP, cp.addScaledVector(side, mx * .015), b);
    const lk = new T.Vector3().lerpVectors(HERO_T, lookAt.addScaledVector(side, mx * .12).add(new T.Vector3(0, my * .03, 0)), b);
    // 生长时的颠簸；余震（空腔中段触发一次）
    if (!RM && b > .5) { const m = moving ? 1 : .25; cam.position.y += (vnoise(Lcur * 9, now / 700, 0) - .5) * .006 * m; lk.y += (vnoise(Lcur * 7, 3, now / 900) - .5) * .02 * m; }
    if (!shockDone && Lcur > 4.6 && b > .9) { shockDone = true; if (!RM) shockT = now; }
    const sk = Math.max(0, 1 - (now - shockT) / 1700), shake = sk * sk;
    if (shake > 0) { cam.position.x += (hash(now, 1, 0) - .5) * .012 * shake; cam.position.y += (hash(now, 2, 0) - .5) * .01 * shake; lk.x += (hash(now, 3, 0) - .5) * .05 * shake; }
    cam.lookAt(lk);
    if (!RM && b > .5) cam.rotateZ((vnoise(Lcur * 3, 5, now / 1500) - .5) * .05 + shake * (hash(now, 4, 0) - .5) * .06);
    const fov = 50 + b * 28; if (Math.abs(cam.fov - fov) > .01) { cam.fov = fov; cam.updateProjectionMatrix(); }
    scene.fog.density = .024 + b * .034 + b * b * .53;
    scene.fog.color.copy(FOG_OUT).lerp(FOG_IN, b); scene.background.copy(scene.fog.color);
    sky.position.copy(cam.position); sky.visible = b < .95;
    const outA = 1 - sstep(.3, .7, b);
    beams.forEach(m => { m.visible = outA > 0; m.material.uniforms.amt.value = outA; m.material.uniforms.time.value = now / 1000; });
    for (const s of smokes) { const u = s.userData; s.visible = outA > 0; if (!RM) { s.position.x += u.v * dt; if (s.position.x > 16) s.position.x = -10; s.material.rotation += u.r * dt; s.position.y = u.y0 + Math.sin(now / 9000 + u.v * 99) * .3; } s.material.opacity = u.o * outA; v4.copy(s.position).sub(flood.position); const dl = v4.length(), cf = sstep(Math.cos(flood.angle * 1.3), 1, v4.dot(U.lD.value[0]) / dl); s.material.color.copy(SMC).multiplyScalar(.25 + cf * 2.2); }

    // 火场动画
    for (const f of fires) { const fk = .8 + .2 * Math.sin(now / 130 + f.ph) * Math.sin(now / 77 + f.ph * 2) + (vnoise(now / 200, f.ph, 0) - .5) * .4; f.halo.material.opacity = outA * fk; f.core.material.opacity = outA * (.7 + fk * .3); f.halo.visible = f.core.visible = outA > 0;
      f.fl.forEach(m => { const u = m.userData, w = .5 + vnoise(now / 150 + u.i * 7, f.ph, 1) * 1.1; m.visible = outA > 0; m.scale.set(.9 * f.k * w, 2.2 * f.k * w, 1); m.position.y = f.core.position.y + 1.0 * f.k * w * .5; m.material.opacity = outA * (.5 + w * .4); }); }
    for (const sp of cols) { const u = sp.userData; sp.visible = outA > 0; if (!sp.visible) continue; const t = ((u.t0 + now * (RM ? 0 : 1.6e-5)) % 1), H = 34 * u.k; sp.position.set(u.x + t * t * 10 * u.w + Math.sin(u.r0 + t * 5) * 1.2, u.y + t * H, u.z + Math.cos(u.r0 + t * 4) * 1.5); sp.scale.setScalar((5 + t * 24) * u.k); sp.material.rotation = u.r0 + t; sp.material.opacity = outA * Math.sin(Math.PI * Math.min(1, t * 1.05)) ** .7 * .5; sp.material.color.setRGB(.5 * (1 - t) ** 2 + .05, .2 * (1 - t) ** 2 + .05, .1 * (1 - t) ** 2 + .055); }
    for (const e of strobes) { const q = (now + e.ph) % 760; e.r.material.opacity = outA * ((q < 110 || (q > 190 && q < 300)) ? 1 : .06); e.b.material.opacity = outA * (((q > 380 && q < 490) || (q > 570 && q < 680)) ? 1 : .06); e.r.visible = e.b.visible = outA > 0; }
    for (const m of lamps) { m.visible = outA > 0; m.material.opacity = outA * (.9 + .1 * Math.sin(now / 60)); }
    for (const h of heads) { h.visible = outA > 0; h.material.opacity = outA * (.55 + .45 * Math.sin(now * .004 + h.userData.ph)); if (!RM) { h.position.x = h.userData.x + Math.sin(now * h.userData.sp + h.userData.ph) * 2.2; h.position.y = h.userData.y + Math.sin(now * h.userData.sp * 3 + h.userData.ph) * .15; } }
    craneL.visible = outA > 0; craneL.material.opacity = outA * (((now % 2000) < 400) ? 1 : .1);
    // 灯：远景是探照灯 + 手电（跟随鼠标）；进入空腔后只剩尖端 LED
    if (b < .5) {
      ray.setFromCamera(hasMouse ? mouse : new T.Vector2(.15 + Math.sin(now / 1700) * .45, -.1 + Math.sin(now / 2300) * .2), cam);
      const hit = (rayN++ & 1) ? null : ray.intersectObjects(hitList, false)[0];
      flash.position.copy(cam.position).add(v4.set(.18, -.12, .1));
      if (hit) flash.target.position.lerp(hit.point, .25);
      flash.angle = .26; flash.distance = 16; flash.intensity = 40; flash.penumbra = .55;
    } else {
      flash.position.copy(tip.position).addScaledVector(tt, .04);
      flash.target.position.copy(pointAt(Lcur + 1.2)).addScaledVector(side, mx * .3); flash.target.position.y = .07 + my * .05;
      flash.angle = .85; flash.distance = 5; flash.intensity = 2.6 * (1 - .55 * ar); flash.penumbra = .75;
    }
    tipL.position.copy(tip.position).addScaledVector(tt, .06); tipL.intensity = tip.visible ? .05 : 0;
    camL.position.copy(cam.position); camL.intensity = .035 * b;
    flood.intensity = 750 * (1 - b); work.intensity = 26 * (1 - b * .9); far1.intensity = 650 * (1 - b) * (.85 + (vnoise(now / 170, 3, 0) - .5) * .5); far2.intensity = 380 * (1 - b) * (.85 + (vnoise(now / 190, 9, 0) - .5) * .5); hemi.intensity = .2 * (1 - b * .8); moon.intensity = .25 * (1 - b);

    // 粉尘：外景 12 m 范围，空腔里 0.9 m 范围
    const DS = b > .5 ? .9 : 12;
    cam.getWorldDirection(fwd);
    dust.scale.setScalar(DS); dust.position.copy(cam.position).addScaledVector(fwd, DS * .38);
    if (!RM) { const pa = dg.attributes.position; for (let i = 0; i < dustN; i++) { let y = pa.getY(i) - dt * .012 * dv[i] * (1 + shake * 6), x = pa.getX(i) + Math.sin(now / 3000 + i) * dt * .006; if (y < -.5) y += 1; if (x > .5) x -= 1; pa.setXY(i, x, y); } pa.needsUpdate = true; }
    trickle.visible = b > .5;
    if (trickle.visible && !RM) { const pa = tg.attributes.position; for (let i = 0; i < trN; i++) { let y = pa.getY(i) - dt * tv[i] * (.18 + shake * .9); if (y < 0) { const [x, z] = TRK[i / 60 | 0]; y = ceil(x, z) - .01; } pa.setY(i, y); } pa.needsUpdate = true; }
    U.size.value = b > .5 ? .0022 : .014; U.amb.value = b > .5 ? .0006 : .0015;
    U.scale.value = R.domElement.height * .5 / Math.tan(cam.fov * Math.PI / 360);
    const lights = [flood, flash, work];
    lights.forEach((l, i) => { U.lP.value[i].copy(l.position); U.lD.value[i].copy(l.target.position).sub(l.position).normalize(); U.lC.value[i] = Math.cos(l.angle); U.lI.value[i] = l.intensity * DK[i]; });

    // 到达后自动热像确认一次
    if (arrived && !arrivedOnce) { arrivedOnce = true; if (thTarget < .5) { autoTh = now; setThermal(true); } }
    if (!arrived && Lcur < TOTAL - .8) arrivedOnce = false;
    if (autoTh && now - autoTh > 4200) { autoTh = 0; setThermal(false); }

    thermal += (thTarget - thermal) * Math.min(1, dt * 6); wipe = Math.min(1, wipe + dt * 1.8);
    R.autoClear = true;
    if (rt) {
      R.setRenderTarget(rt); R.render(scene, cam); R.setRenderTarget(null);
      pMat.uniforms.time.value = now / 1000; pMat.uniforms.ins.value = b; pMat.uniforms.shock.value = shake; pMat.uniforms.expo.value = 1 + b * .6;
      R.render(pScene, qCam);
    } else R.render(scene, cam);
    if (thermal > .01) {
      for (const m of noTh) m.userData.v = m.visible, m.visible = false; tipL.visible = false;
      for (const m of thermalList) m.material = m.userData.th;
      const bg = scene.background; scene.background = null; const fg = scene.fog; scene.fog = null;
      R.setRenderTarget(thRT); R.setClearColor(0x120028, 1); R.clear(); R.render(scene, cam); R.setRenderTarget(null); R.setClearColor(0x000000, 1);
      scene.background = bg; scene.fog = fg;
      for (const m of thermalList) m.material = m.userData.mat;
      for (const m of noTh) m.visible = m.userData.v; tipL.visible = true;
      qMat.uniforms.amt.value = thermal; qMat.uniforms.wipe.value = thTarget > .5 ? wipe : 1;
      R.autoClear = false; R.render(qScene, qCam); R.autoClear = true;
      if (now - thLabelT > 180) { thLabelT = now; ray.setFromCamera(new T.Vector2(0, 0), cam); const h = ray.intersectObjects(hitList, false)[0]; const tC = h ? h.object.userData.temp + (Math.random() - .5) * .3 : 9.5;
        let hot = false; const vp = new T.Vector3(L.victim.hand[0], .03, L.victim.hand[1]); const d = vp.clone().sub(cam.position); if (d.length() < 2.2 && d.normalize().dot(cam.getWorldDirection(v4)) > .55) hot = true;
        thT.textContent = TR('中心 ', 'Center ') + tC.toFixed(1) + ' °C';
        thMsg.textContent = hot ? TR('检测到 34 °C 目标，疑似生还者，需人工确认', '34 °C target detected: possible survivor, needs human confirmation') : TR('视野内无 ≥30 °C 目标', 'No ≥30 °C target in view'); }
    }
  }
  requestAnimationFrame(frame);
})();
