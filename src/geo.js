// Vietnam from orbit, then Hanoi at street level. Real terrain, NASA satellite imagery, OpenStreetMap streets.
// Everything lives in one group measured in degrees from Hanoi, so the dive is one continuous zoom.
import * as THREE from 'three';
import stores from './data/stores.json';
import geo from './data/geo.json';
import relief from './assets/geo-relief.webp?inline';
import shape from './assets/geo-shape.png?inline';
import day from './assets/geo-day.webp?inline';

export const KLON = Math.cos((16 * Math.PI) / 180), HN = { lon: 105.835, lat: 21.018 }, MID = { lon: 106.4, lat: 15.9 }, MAP = 0.82, CITY = 46;
export const HILL = 0.5; // scene height of a 3,000 m mountain on the country map
const WIN = { x0: 101.4, x1: 117.4, y0: 6.4, y1: 24 };
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (t) => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t;
const U = (lon, lat) => [(lon - HN.lon) * KLON, -(lat - HN.lat)];
const DX = (HN.lon - MID.lon) * KLON * MAP, DZ = -(HN.lat - MID.lat) * MAP;
export const mapAt = (lon, lat) => [(lon - MID.lon) * KLON * MAP, -(lat - MID.lat) * MAP];
// Hoang Sa and Truong Sa, by island
const ISLES = [[111.607, 16.535], [112.34, 16.834], [111.711, 16.449], [111.201, 15.785], [112.733, 16.667], [111.92, 8.644], [114.331, 11.429], [114.365, 10.18], [114.329, 9.886], [114.481, 10.376], [112.92, 7.892], [114.561, 9.905], [113.698, 8.969], [114.366, 10.377]];

const GOLD = new THREE.Color('#f5c842'), PALE = new THREE.Color('#e9f0e3'), TEAL = new THREE.Color('#5fc4ae');
const COMMON = 'uniform float uT, uAlpha;';
// light is added to the picture and never to the canvas alpha, so it also brightens the page behind the canvas
export const LIGHT = { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
// On a light page added light would vanish, so in the light theme the same shaders print ink instead: brightness becomes opacity.
export const uDay = { value: 0 }, DAYABLE = [];
const ink = (night) => `if (uDay > .5) { vec3 inkc = max(gl_FragColor.rgb, 0.); float inka = max(inkc.r, max(inkc.g, inkc.b)), inks = inka > 0. ? 1. - min(inkc.r, min(inkc.g, inkc.b))/inka : 0.; vec3 inkh = inka > 0. ? inkc/inka : inkc;
          float inko = min(inka*1.5, 1.); gl_FragColor = linearToOutputTexel(vec4(mix(vec3(.012,.09,.07), inkh*vec3(.62,.4,.3), smoothstep(.45,.8,inks)), 1.)); gl_FragColor = vec4(gl_FragColor.rgb*inko, inko); }${night}`;
export const dayable = (m) => {
  const inc = '#include <colorspace_fragment>', f = m.fragmentShader; m.uniforms.uDay = uDay; DAYABLE.push(m);
  m.fragmentShader = 'uniform float uDay;\n' + (f.includes(inc) ? f.replace(inc, ink(' else { gl_FragColor = linearToOutputTexel(gl_FragColor); }')) : f.replace(/\}\s*$/, `${ink('')} }`)); return m;
};
export function setDay(on) {
  uDay.value = on ? 1 : 0;
  for (const m of DAYABLE) Object.assign(m, on ? { blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor } : LIGHT);
}
const glow = (o) => dayable(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, ...LIGHT, side: THREE.DoubleSide, ...o }));

export async function createGeo(maxAniso = 8) {
  const L = new THREE.TextureLoader(), [tR, tS, tD] = await Promise.all([relief, shape, day].map((u) => L.loadAsync(u)));
  tD.colorSpace = THREE.SRGBColorSpace; for (const t of [tR, tD]) { t.anisotropy = maxAniso; } tS.generateMipmaps = false; tS.minFilter = THREE.LinearFilter;
  const group = new THREE.Group(), u = { uT: { value: 0 }, uScan: { value: -9 }, uAlpha: { value: 0 }, uCity: { value: 0 }, uS: { value: 1 } };

  // ---------- terrain
  const [ax, az] = U(WIN.x0, WIN.y1), [bx, bz] = U(WIN.x1, WIN.y0);
  const land = new THREE.PlaneGeometry(bx - ax, bz - az, 300, 330).rotateX(-Math.PI / 2).translate((ax + bx) / 2, 0, (az + bz) / 2);
  const terrain = new THREE.Mesh(land, new THREE.ShaderMaterial({
    transparent: true, uniforms: { ...u, tR: { value: tR }, tS: { value: tS }, tD: { value: tD }, uPale: { value: PALE }, uGold: { value: GOLD }, uDay },
    vertexShader: `uniform sampler2D tS; varying vec2 vUv; varying vec3 vP; varying float vH;
      void main(){ vUv = uv; vec4 s = texture2D(tS, uv); vH = s.r*s.r; vec3 p = position; p.y += vH*${HILL.toFixed(2)}; vP = p; gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
    fragmentShader: `uniform sampler2D tR, tS, tD; uniform float uT, uScan, uAlpha, uDay; uniform vec3 uPale, uGold; varying vec2 vUv; varying vec3 vP; varying float vH;
      void main(){
        vec3 s = texture2D(tS, vUv).rgb; float vn = smoothstep(.492,.508,s.g), ld = smoothstep(.488,.512,s.b);
        float rl = texture2D(tR, vec2(vUv.x*.5, vUv.y)).r, li = texture2D(tR, vec2(.5+vUv.x*.5, vUv.y)).r;
        vec3 dc = texture2D(tD, vUv).rgb;
        // before the pass: plain satellite photograph. after it: the data layer.
        float d = vP.z - uScan, done = 1. - smoothstep(-.03,.03,d);
        vec3 sea = vec3(.004,.026,.03) + vec3(.0,.02,.022)*(rl-.5)*2.;
        float lum = dot(dc, vec3(.3,.6,.1));
        vec3 photo = mix(sea*1.2, mix(vec3(lum), dc, .8)*vec3(.92,1.12,.98)*(.5+rl*1.5)*1.45, ld);
        vec3 near = vec3(.012,.05,.046)*(.35+rl*1.3);
        float m = sqrt(vH), sh = pow(rl, 1.35);
        vec3 tint = mix(vec3(.018,.135,.115), vec3(.36,.52,.4), smoothstep(.12,.95,m));
        vec3 data = tint*(.18+sh*1.75);
        float cl = vH*22., w = fwidth(cl), line = 1.-smoothstep(0., w*1.35, abs(fract(cl-.5)-.5)); data += vec3(.12,.3,.25)*line*smoothstep(.03,.1,vH)*.55;
        vec2 g = abs(fract(vec2(vP.x/${KLON.toFixed(5)}+${(HN.lon % 1).toFixed(4)}, vP.z+${(HN.lat % 1).toFixed(4)})-.5)-.5); vec2 gw = fwidth(vec2(vP.x, vP.z));
        float grid = max(1.-smoothstep(0.,1.,g.x/gw.x/1.1), 1.-smoothstep(0.,1.,g.y/gw.y/1.1));
        vec3 sweep = mix(near, sea, 1.-ld) ; sweep += vec3(.03,.11,.1)*grid*(1.-ld)*.55;
        vec3 after = mix(sweep, data, vn);
        after += uGold*pow(li,1.7)*mix(.12,1.5,vn);
        vec3 c = mix(photo*mix(.5,1.,vn), after, done);
        float e = (s.g-.5)*64., rim = exp(-e*e*1.1); c += uPale*rim*mix(.12,.62,done);
        c += (uPale*.8+uGold*.25)*exp(-abs(d)*34.)*mix(.4,1.4,ld) + vec3(.1,.45,.38)*exp(-max(-d,0.)*2.6)*step(d,0.)*.32*mix(.3,1.,vn);
        if (uDay > .5) { // printed map: pale sea, shaded green land, dark contours and coast
          vec3 seaL = vec3(.6,.74,.69) + vec3(.1)*(rl-.5), nearL = vec3(.5,.62,.55)*(.55+rl*.8);
          vec3 landL = mix(vec3(.2,.42,.31), vec3(.72,.78,.6), smoothstep(.1,.9,m))*(.4+sh*1.25); landL = mix(landL, vec3(.03,.15,.11), line*smoothstep(.03,.1,vH)*.4);
          vec3 dayC = mix(mix(nearL, seaL, 1.-ld) - vec3(.09,.07,.07)*grid*(1.-ld), landL, vn); dayC = mix(dayC, vec3(.5,.24,.01), clamp(pow(li,1.7)*vn, 0., .75));
          c = mix(mix(seaL, photo*1.7+vec3(.04), ld), dayC, done); c = mix(c, vec3(.02,.12,.09), rim*mix(.15,.8,done)); c = mix(c, vec3(.75,.42,.02), exp(-abs(d)*34.)*mix(.3,.9,ld));
        }
        vec2 q = (vUv-vec2(.36,.5))/vec2(.66,.52); float a = (1.-smoothstep(.5,.96,length(q)))*smoothstep(0.,.07,vUv.x)*smoothstep(0.,.07,vUv.y); a = max(a*.92, vn);
        gl_FragColor = vec4(c, a*uAlpha);
        #include <colorspace_fragment>
      }`,
  }));
  terrain.renderOrder = 1; group.add(terrain);

  // ---------- one beam of light per store
  const n = stores.lc.length, quad = (w, h) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(w), 3)); g.setIndex([0, 1, 2, 2, 1, 3]); g.instanceCount = h; return g; };
  const strip = [-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0];
  const beams = (rows, make) => {
    const g = quad(strip, rows.length), a = new Float32Array(rows.length * 4), b = new Float32Array(rows.length * 4);
    rows.forEach((r, i) => { const [x, z, y, h, col, ord] = make(r, i); a.set([x, y, z, h], i * 4); b.set([col, ord, Math.abs(Math.sin(i * 91.7)), 0], i * 4); });
    g.setAttribute('aP', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('aQ', new THREE.InstancedBufferAttribute(b, 4)); return g;
  };
  const beamVS = (kind) => `attribute vec4 aP, aQ; uniform float uT, uScan, uCity, uS, uIn; varying vec2 vU; varying float vC, vL;
      void main(){ vU = position.xy; vC = aQ.x;
        float lit = ${kind === 'rival' ? 'smoothstep(0.,1., uIn*2.2-aQ.z*1.2)' : 'smoothstep(0.,.16, uScan-aP.z-aQ.z*.12)'};
        float pop = lit*(1.+.9*exp(-max(uScan-aP.z,0.)*7.)*(1.-uCity)); vL = lit*(.78+.22*sin(uT*(1.2+aQ.z*2.)+aQ.z*40.));
        vec4 w = modelMatrix*vec4(aP.x, aP.y, aP.z, 1.); float dist = length(cameraPosition-w.xyz);
        float h = mix(aP.w, ${kind === 'rival' ? '.26' : '.34+aQ.z*.34'}, uCity)*pop;
        vec3 to = normalize(cameraPosition-w.xyz), right = normalize(cross(vec3(0.,1.,0.), to));
        w.xyz += right*position.x*max(mix(.013,.026,uCity), dist*.00115) + vec3(0.,1.,0.)*position.y*h; gl_Position = projectionMatrix*viewMatrix*w; }`;
  const beamFS = `uniform float uAlpha, uCity; uniform vec3 uA, uB; varying vec2 vU; varying float vC, vL;
      void main(){ float core = exp(-vU.x*vU.x*9.), halo = exp(-vU.x*vU.x*2.2)*(1.-abs(vU.x)); float up = pow(1.-vU.y,1.35)*mix(1.,.62,uCity);
        vec3 c = mix(uA,uB,vC); gl_FragColor = vec4((c*halo*.75+mix(c,vec3(1.),.55)*core)*up*vL*uAlpha*1.15, 1.);
        #include <colorspace_fragment>
      }`;
  const uIn = { value: 0 };
  const mk = (g, kind, A, B) => { const m = new THREE.Mesh(g, glow({ uniforms: { ...u, uIn, uA: { value: A }, uB: { value: B }, uAlpha: { value: 1 } }, vertexShader: beamVS(kind), fragmentShader: beamFS })); m.frustumCulled = false; m.renderOrder = 6; group.add(m); return m; };
  const lit = mk(beams(stores.lc, ([lon, lat, alone, near], i) => { const [x, z] = U(lon, lat), a = geo.alt[i]; return [x, z, a * a * HILL, 0.1 + near * 0.055, alone]; }), 'store', PALE, GOLD);
  const hn = (r) => Math.hypot(...U(r[0], r[1])) < 0.33;
  const riv = stores.rivals.filter(hn), foes = mk(beams(riv, ([lon, lat]) => [...U(lon, lat), 0, 0, 0]), 'rival', TEAL, TEAL);

  // ground glow and 1 km rings: flat quads
  const flat = (rows, make, FS, extra = {}) => {
    const g = quad([-1, 0, -1, 1, 0, -1, -1, 0, 1, 1, 0, 1], rows.length), a = new Float32Array(rows.length * 4), b = new Float32Array(rows.length * 2);
    rows.forEach((r, i) => { const v = make(r, i); a.set(v.slice(0, 4), i * 4); b.set([v[4] || 0, Math.abs(Math.sin(i * 57.3))], i * 2); });
    g.setAttribute('aP', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('aQ', new THREE.InstancedBufferAttribute(b, 2));
    const m = new THREE.Mesh(g, glow({ uniforms: { ...u, uIn, uA: { value: PALE }, uB: { value: GOLD }, uC: { value: TEAL }, uAlpha: { value: 1 }, ...extra }, vertexShader: `attribute vec4 aP; attribute vec2 aQ; uniform float uCity, uS; varying vec2 vU, vQ; varying float vZ; void main(){ vU = position.xz; vQ = aQ; vZ = aP.z; vec4 w = modelMatrix*vec4(aP.x, aP.y+.004, aP.z, 1.); float r = aP.w > 0. ? aP.w*uS : -mix(.035,.12,uCity)*aP.w; w.xz += position.xz*r; gl_Position = projectionMatrix*viewMatrix*w; }`, fragmentShader: FS }));
    m.frustumCulled = false; m.renderOrder = 5; group.add(m); return m;
  };
  const spots = flat(stores.lc, ([lon, lat, alone], i) => [U(lon, lat)[0], geo.alt[i] ** 2 * HILL, U(lon, lat)[1], -1, alone], `uniform float uScan, uAlpha, uCity; uniform vec3 uA, uB; varying vec2 vU, vQ; varying float vZ; void main(){ float d = length(vU), l = smoothstep(0.,.1,uScan-vZ); if (d > 1.) discard; gl_FragColor = vec4(mix(uA,uB,vQ.x)*(exp(-d*d*7.)*.5+exp(-d*d*60.)*1.3)*(1.-d)*l*uAlpha,1.);
        #include <colorspace_fragment>
      }`);
  const solo = stores.lc.filter((r) => r[2] && hn(r));
  const rings = flat(solo, ([lon, lat]) => [U(lon, lat)[0], 0, U(lon, lat)[1], 1 / 111.2, 1], `uniform float uT, uIn, uAlpha; uniform vec3 uB; varying vec2 vU, vQ; void main(){ float d = length(vU), g = smoothstep(0.,1., uIn*2.4-vQ.y*1.2-.2); if (d > g || g <= 0.) discard; float e = d/g, w = fwidth(e);
        float edge = smoothstep(1.-w*3.2,1.-w*1.6,e), p = fract(uT*.22+vQ.y), wave = exp(-pow((e-p)*16.,2.))*(1.-p); gl_FragColor = vec4(uB*(.045+pow(e,5.)*.16+edge*.75+wave*.42)*uAlpha,1.);
        #include <colorspace_fragment>
      }`);
  const isles = flat(ISLES, ([lon, lat]) => [...((p) => [p[0], 0, p[1]])(U(lon, lat)), -1.7, 0], `uniform float uT, uScan, uAlpha; uniform vec3 uA; varying vec2 vU, vQ; varying float vZ; void main(){ float d = length(vU), w = fwidth(d); if (d > 1.) discard; float r = 1.-smoothstep(w,w*2.,abs(d-.62)); gl_FragColor = vec4(uA*(exp(-d*d*50.)*1.4+r*.6)*smoothstep(0.,.1,uScan-vZ)*uAlpha,1.);
        #include <colorspace_fragment>
      }`);

  // ---------- Hanoi: streets with traffic, rivers and lakes
  const seg = []; const W = [0.017, 0.012, 0.008, 0.005];
  geo.roads.forEach((list, k) => list.forEach((r, j) => { let d = 0; for (let i = 0; i + 3 < r.length; i += 2) { const a = [r[i] * 1e-5 * KLON, -r[i + 1] * 1e-5], b = [r[i + 2] * 1e-5 * KLON, -r[i + 3] * 1e-5], len = Math.hypot(b[0] - a[0], b[1] - a[1]); seg.push([...a, ...b, d, d + len, k, Math.abs(Math.sin(j * 12.9 + k * 78.2))]); d += len; } }));
  const rg = quad(strip, seg.length), s1 = new Float32Array(seg.length * 4), s2 = new Float32Array(seg.length * 4);
  seg.forEach((s, i) => { s1.set(s.slice(0, 4), i * 4); s2.set(s.slice(4), i * 4); });
  rg.setAttribute('aA', new THREE.InstancedBufferAttribute(s1, 4)); rg.setAttribute('aB', new THREE.InstancedBufferAttribute(s2, 4));
  const uRoad = { value: 0 };
  const roads = new THREE.Mesh(rg, glow({
    uniforms: { ...u, uRoad, uA: { value: PALE }, uB: { value: GOLD } },
    vertexShader: `attribute vec4 aA, aB; uniform float uS; varying float vD, vK, vR, vF, vX;
      void main(){ vec2 a = aA.xy, b = aA.zw, dir = normalize(b-a+1e-9), nn = vec2(-dir.y,dir.x); vec2 p = mix(a,b,position.y); vD = mix(aB.x,aB.y,position.y); vK = aB.z; vR = aB.w; vF = length(p); vX = position.x;
        vec4 w = modelMatrix*vec4(p.x, .002, p.y, 1.); float dist = length(cameraPosition-w.xyz); w.xz += nn*position.x*max((vK<.5?${W[0]}:vK<1.5?${W[1]}:vK<2.5?${W[2]}:${W[3]}), dist*.00055); gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform float uT, uRoad; uniform vec3 uA, uB; varying float vD, vK, vR, vF, vX;
      void main(){ float lvl = vK<.5?.24:vK<1.5?.18:vK<2.5?.12:.075; float grow = smoothstep(0.,.05, uRoad*.36-vF);
        float f = vK<2.5 ? 26. : 18., p = fract(vD*f - uT*(.22+vR*.16)*(vR>.5?1.:-1.) + vR*7.), head = pow(p, 22.)*1.7 + pow(p,5.)*.25;
        float body = 1.-smoothstep(.55,1.,abs(vX)); vec3 c = mix(vec3(.16,.42,.36), uA, lvl)*lvl*1.25 + mix(uA,uB,step(.42,vR))*head*(vK<2.5?1.:.45);
        float edge = 1.-smoothstep(.2,.31,vF); gl_FragColor = vec4(c*body*grow*edge,1.);
        #include <colorspace_fragment>
      }`,
  }));
  roads.frustumCulled = false; roads.renderOrder = 4; group.add(roads);
  const P = (r) => { const o = []; for (let i = 0; i < r.length; i += 2) o.push(new THREE.Vector2(r[i] * 1e-5 * KLON, r[i + 1] * 1e-5)); return o; };
  const shapes = geo.water.map(([o, ...h]) => { const s = new THREE.Shape(P(o)); s.holes = h.map((x) => new THREE.Path(P(x))); return s; });
  const water = new THREE.Mesh(new THREE.ShapeGeometry(shapes).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { ...u, uRoad, uDay },
    vertexShader: 'varying vec2 vP; varying vec3 vW; void main(){ vP = position.xz; vec4 w = modelMatrix*vec4(position,1.); w.y += .001; vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
    fragmentShader: `uniform float uT, uRoad, uDay; varying vec2 vP; varying vec3 vW; void main(){ float d = length(vP); vec3 v = normalize(cameraPosition-vW);
        vec2 q = vP*46.; float n = sin(q.x*5.+q.y*9.+uT*.8)*sin(q.y*7.-q.x*4.-uT*.6)+.5*sin(q.x*17.-uT*1.3+q.y*13.); float glint = pow(max(0.,n*.5+.3), 7.);
        vec3 c = mix(vec3(.012,.1,.115), vec3(.06,.24,.25), pow(1.-max(v.y,0.),2.)) + vec3(.5,.62,.5)*glint*.16; if (uDay > .5) c = vec3(.36,.6,.57) + vec3(.4)*glint*.3; gl_FragColor = vec4(c, .92*smoothstep(0.,.05,uRoad*.36-d)*(1.-smoothstep(.2,.31,d)));
        #include <colorspace_fragment>
      }`,
  }));
  water.frustumCulled = false; water.renderOrder = 3; group.add(water);

  // f: 1 = country, 2 = Hanoi. dive: 0..1 position of the zoom between the two (already eased)
  const front = { z: 0, x: 0, on: 0 };
  function update({ f, h1 = 0, h2 = 0, t = 0, dive = 0 }) {
    const vis = f > 0.35 && f < 2.62; group.visible = vis; if (!vis) { front.on = 0; return front; }
    const s = mix(MAP, CITY, dive), z0 = U(0, 24)[1], z1 = U(0, 7.4)[1], scan = f < 1 ? 0 : clamp(h1 / 0.62);
    group.scale.set(s, 1, s); group.position.set(DX * (1 - dive), 0, DZ * (1 - dive)); group.updateMatrixWorld();
    const zs = mix(z0, z1, scan); u.uT.value = t; u.uS.value = s; u.uScan.value = scan >= 1 ? 99 : zs;
    const show = smooth(clamp((f - 0.45) / 0.45)), out = 1 - smooth(clamp((f - 2.05) / 0.4));
    u.uAlpha.value = show * (1 - smooth(clamp((s - 4) / 15)));
    u.uCity.value = smooth(clamp((s - 1.5) / 14));
    for (const m of [lit, spots]) m.material.uniforms.uAlpha.value = show * out; isles.material.uniforms.uAlpha.value = u.uAlpha.value;
    terrain.visible = isles.visible = u.uAlpha.value > 0.003;
    const c = f > 1.35; roads.visible = water.visible = c; foes.visible = rings.visible = f > 1.9; uRoad.value = smooth(clamp((s - 3) / 40)) * out;
    uIn.value = clamp(h2 * 1.9 - 0.12) * out; foes.material.uniforms.uAlpha.value = rings.material.uniforms.uAlpha.value = out;
    // where the satellite is looking, in scene units
    const lat = mix(24, 7.4, scan), xs = [[24, 105], [21, 105.6], [18, 105.8], [16, 107.8], [13.5, 108.6], [11, 107.4], [7.4, 105]]; let k = 0; while (k < xs.length - 2 && lat < xs[k + 1][0]) k++;
    const q = smooth(clamp((xs[k][0] - lat) / (xs[k][0] - xs[k + 1][0]))); [front.x, front.z] = mapAt(mix(xs[k][1], xs[k + 1][1], q), lat);
    front.on = show * (1 - clamp((scan - 0.94) / 0.06)) * (f < 1.02 ? 1 : 0); front.scan = scan; return front;
  }
  return { group, update };
}
