// Two models built in code: an imaging satellite and a dilution refrigerator, the gold "chandelier" that cools a quantum chip.
import * as THREE from 'three';
import { LIGHT } from './geo.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), out = (t) => 1 - Math.pow(1 - clamp(t), 4), mix = (a, b, t) => a + (b - a) * t;
const at = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1)));
const cyl = (r, h, s = 24, r2 = r) => new THREE.CylinderGeometry(r2, r, h, s), box = (x, y, z) => new THREE.BoxGeometry(x, y, z);

export function createSatellite(env) {
  const g = new THREE.Group(), M = (o) => new THREE.MeshStandardMaterial({ envMap: env, envMapIntensity: 1.5, ...o });
  const foil = M({ color: '#e0a83a', metalness: 1, roughness: 0.34 }), white = M({ color: '#dfe6dc', metalness: 0.2, roughness: 0.5 }), dark = M({ color: '#1b2a2a', metalness: 0.8, roughness: 0.35 });
  // crinkled foil: random facets on the body
  const body = box(0.5, 0.62, 0.5).toNonIndexed(); const foilG = new THREE.BoxGeometry(0.5, 0.62, 0.5, 7, 8, 7), p = foilG.attributes.position; for (let i = 0; i < p.count; i++) { const k = Math.sin(p.getX(i) * 91 + p.getY(i) * 57 + p.getZ(i) * 73) * 0.011; p.setXYZ(i, p.getX(i) * (1 + k), p.getY(i) + k * 0.4, p.getZ(i) * (1 - k)); } body.dispose();
  g.add(new THREE.Mesh(foilG.toNonIndexed(), foil)); g.children[0].geometry.computeVertexNormals();
  g.add(new THREE.Mesh(mergeGeometries([at(cyl(0.17, 0.34, 40), 0, -0.44, 0), at(cyl(0.2, 0.05, 40), 0, -0.6, 0), at(cyl(0.012, 0.4, 8), 0.16, 0.52, 0.1), at(cyl(0.012, 0.3, 8), -0.18, 0.47, -0.1)]), white));
  g.add(new THREE.Mesh(mergeGeometries([at(cyl(0.15, 0.02, 40), 0, -0.622, 0), at(box(0.52, 0.02, 0.52), 0, 0.318, 0), at(box(0.52, 0.025, 0.52), 0, -0.312, 0), at(box(0.2, 0.05, 0.3), -0.1, 0.345, -0.05), at(cyl(0.022, 1.0, 10), 0.72, 0, 0, 0, 0, Math.PI / 2), at(cyl(0.022, 1.0, 10), -0.72, 0, 0, 0, 0, Math.PI / 2)]), dark));
  const dish = new THREE.Mesh(new THREE.SphereGeometry(0.26, 32, 12, 0, Math.PI * 2, 0, 0.95), M({ color: '#e6ece4', metalness: 0.3, roughness: 0.4, side: THREE.DoubleSide })); dish.position.set(0, 0.24, 0.42); dish.rotation.x = -1.9; g.add(dish);
  // solar cells: a drawn texture, because the cell grid is what makes panels read as panels
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; const c = cv.getContext('2d'); c.fillStyle = '#0b2440'; c.fillRect(0, 0, 512, 256);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 16; x++) { const s = 34 + ((x * 7 + y * 13) % 5) * 6; c.fillStyle = `rgb(${s * 0.42},${s * 1.0},${s * 1.75})`; c.fillRect(x * 32 + 1.5, y * 32 + 1.5, 29, 29); c.fillStyle = 'rgba(190,215,225,.35)'; c.fillRect(x * 32 + 10, y * 32 + 1.5, 1, 29); c.fillRect(x * 32 + 21, y * 32 + 1.5, 1, 29); }
  c.fillStyle = '#c9d4cc'; for (const x of [0, 170, 340, 508]) c.fillRect(x, 0, 4, 256);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const cell = M({ map: tex, metalness: 0.55, roughness: 0.22 }), wings = new THREE.Group();
  for (const s of [-1, 1]) { const w = new THREE.Mesh(box(1.9, 0.02, 0.74), cell); w.position.x = s * 2.12; wings.add(w); } g.add(wings);
  // the scan beam: a thin fan from the telescope to the line it is reading
  const fan = new THREE.BufferGeometry(); fan.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)); fan.setAttribute('aV', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1]), 2));
  const beam = new THREE.Mesh(fan, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, ...LIGHT, uniforms: { uT: { value: 0 }, uA: { value: 0 } },
    vertexShader: 'attribute vec2 aV; varying vec2 v; void main(){ v = aV; gl_Position = projectionMatrix*viewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform float uT, uA; varying vec2 v; void main(){ float x = v.y/max(v.x,.001); float rays = .6+.4*sin(x*60.+uT*9.)*sin(x*23.-uT*5.); float e = smoothstep(0.,.06,x)*smoothstep(1.,.94,x); gl_FragColor = vec4(vec3(.93,.95,.72)*(.05+.2*pow(v.x,3.))*rays*(.35+e)*uA*(1.-smoothstep(.9,1.,v.x)*.4),1.); }' }));
  beam.frustumCulled = false; beam.renderOrder = 7;
  const v = new THREE.Vector3();
  function update({ x, y, z, tx, tz, half, on, t, roll = 0, size = 1 }) {
    g.visible = on > 0.002; beam.visible = on > 0.02; if (!g.visible) return;
    g.position.set(x, y, z); g.scale.setScalar(size * mix(0.6, 1, on)); g.rotation.set(0.12 + Math.sin(t * 0.6) * 0.03, 0.5 + Math.sin(t * 0.25) * 0.12, 0.1 + roll); wings.rotation.x = 0.5 + Math.sin(t * 0.3) * 0.15; g.updateMatrixWorld();
    v.set(0, -0.63, 0).applyMatrix4(g.matrixWorld); const a = fan.attributes.position; a.setXYZ(0, v.x, v.y, v.z); a.setXYZ(1, tx - half, 0.01, tz); a.setXYZ(2, tx + half, 0.01, tz); a.needsUpdate = true;
    beam.material.uniforms.uT.value = t; beam.material.uniforms.uA.value = on;
  }
  return { group: g, beam, update };
}

export const CHIP_Y = 1.12;
export function createCryostat(env) {
  const g = new THREE.Group(), M = (o) => new THREE.MeshStandardMaterial({ envMap: env, envMapIntensity: 1.35, metalness: 1, ...o });
  const gold = M({ color: '#f0b94a', roughness: 0.24 }), brass = M({ color: '#c98f3c', roughness: 0.32 }), steel = M({ color: '#9fb0aa', roughness: 0.3, envMapIntensity: 0.95 }), dark = M({ color: '#24302e', roughness: 0.4, metalness: 0.7 });
  // plates get smaller and colder toward the bottom
  const R = [1.55, 1.42, 1.2, 1.0, 0.84, 0.62], Y = [5.3, 4.55, 3.72, 2.98, 2.32, 1.74], tiers = [], sig = [];
  const sigMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, ...LIGHT, uniforms: { uT: { value: 0 }, uP: { value: 0 } },
    vertexShader: 'attribute float aR; varying vec2 vU; varying float vR; void main(){ vU = uv; vR = aR; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform float uT, uP; varying vec2 vU; varying float vR; void main(){ float p = fract(vU.x*1.0 - uT*(.55+vR*.3) + vR*5.); float h = pow(1.-p, 16.); gl_FragColor = vec4(mix(vec3(1.,.93,.74),vec3(.98,.72,.16),vR)*h*uP*1.7, 1.); }' });
  const plate = (r, h) => { const s = new THREE.Shape(); s.absarc(0, 0, r, 0, Math.PI * 2); for (let k = 0; k < 6; k++) { const a = k / 6 * 6.2832 + 0.4, o = new THREE.Path(); o.absarc(Math.cos(a) * r * 0.56, Math.sin(a) * r * 0.56, r * 0.13, 0, Math.PI * 2, true); s.holes.push(o); } return new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 56 }).rotateX(-Math.PI / 2); };
  R.forEach((r, i) => {
    const T = new THREE.Group(), goldG = [plate(r, i ? 0.05 : 0.09)], steelG = [], darkG = [];
    for (let k = 0; k < 28; k++) { const a = k / 28 * 6.2832; steelG.push(at(cyl(0.016, 0.02, 6), Math.cos(a) * r * 0.945, 0.07 + (i ? 0 : 0.04), Math.sin(a) * r * 0.945)); }
    if (i < 5) {
      const h = Y[i] - Y[i + 1], r2 = R[i + 1];
      for (let k = 0; k < 3; k++) { const a = k / 3 * 6.2832 + i * 0.5; steelG.push(at(cyl(0.028, h, 14), Math.cos(a) * r2 * 0.84, -h / 2, Math.sin(a) * r2 * 0.84)); goldG.push(at(cyl(0.055, 0.06, 6), Math.cos(a) * r2 * 0.84, -h + 0.09, Math.sin(a) * r2 * 0.84), at(cyl(0.055, 0.05, 6), Math.cos(a) * r2 * 0.84, -0.03, Math.sin(a) * r2 * 0.84)); }
      // coax lines, each with a relief loop
      const lines = 22, coax = [], signal = [];
      for (let k = 0; k < lines; k++) {
        const a = (k + 0.5) / lines * 6.2832, rr = r2 * (k % 2 ? 0.7 : 0.4), x = Math.cos(a) * rr, z = Math.sin(a) * rr, tx = -Math.sin(a), tz = Math.cos(a), pts = [];
        for (let q = 0; q <= 34; q++) { const s = q / 34, y = -s * h, w = clamp((s - 0.3) / 0.4), lp = Math.sin(w * 6.2832), lc = 1 - Math.cos(w * 6.2832), b = 0.052 * (k % 2 ? 1 : 0.8); pts.push(new THREE.Vector3(x + tx * lp * b + Math.cos(a) * lc * b * 0.35, y + lc * b * 0.55 * (w > 0.5 ? 1 : -1) * 0.5, z + tz * lp * b + Math.sin(a) * lc * b * 0.35)); }
        const cu = new THREE.CatmullRomCurve3(pts); coax.push(new THREE.TubeGeometry(cu, 40, 0.0085, 6)); const sg = new THREE.TubeGeometry(cu, 40, 0.013, 5); sg.setAttribute('aR', new THREE.BufferAttribute(new Float32Array(sg.attributes.position.count).fill(Math.abs(Math.sin(k * 3.7 + i))), 1)); signal.push(sg);
        darkG.push(at(box(0.036, 0.09, 0.036), x, -h * 0.17, z)); goldG.push(at(cyl(0.014, 0.04, 6), x, -h * 0.17 + 0.075, z), at(cyl(0.014, 0.04, 6), x, -h * 0.17 - 0.075, z));
      }
      T.add(new THREE.Mesh(mergeGeometries(coax), brass)); const S = new THREE.Mesh(mergeGeometries(signal), sigMat); S.renderOrder = 6; T.add(S); sig.push(S);
    }
    if (i === 0) { for (const [x, z, rad, hh] of [[0, 0, 0.3, 0.7], [0.8, 0.3, 0.15, 0.5], [-0.75, 0.42, 0.18, 0.62], [0.2, -0.88, 0.13, 0.46], [-0.4, -0.7, 0.1, 0.8]]) steelG.push(at(cyl(rad, hh, 28), x, hh / 2 + 0.1, z), at(cyl(rad * 1.25, 0.05, 28), x, hh + 0.1, z)); }
    if (i === 3) goldG.push(at(cyl(0.2, 0.36, 28), 0, -0.24, 0)); if (i === 2) steelG.push(at(cyl(0.24, 0.3, 28), 0, -0.2, 0)); if (i === 4) goldG.push(at(cyl(0.26, 0.22, 28), 0, -0.16, 0));
    if (i === 5) { // cold finger and chip carrier
      for (let k = 0; k < 6; k++) { const a = k / 6 * 6.2832; goldG.push(at(cyl(0.022, 0.5, 8), Math.cos(a) * 0.3, -0.25, Math.sin(a) * 0.3)); }
      goldG.push(at(cyl(0.38, 0.045, 6), 0, -0.5, 0), at(cyl(0.12, 0.44, 20), 0, -0.24, 0), at(cyl(0.3, 0.03, 40), 0, -0.6, 0)); darkG.push(at(box(0.3, 0.025, 0.3), 0, -0.63, 0));
    }
    const strip = (a) => a.map((q) => { const n = q.index ? q.toNonIndexed() : q; for (const k of Object.keys(n.attributes)) if (!['position', 'normal', 'uv'].includes(k)) n.deleteAttribute(k); return n; });
    const add = (a, m) => { if (!a.length) return; const x = new THREE.Mesh(mergeGeometries(strip(a)), m); T.add(x); };
    add(goldG, gold); add(steelG, steel); add(darkG, dark); T.position.y = Y[i]; tiers.push(T); g.add(T);
  });
  // the chip: a glowing lattice under the coldest plate
  const chip = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.28).rotateX(Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, ...LIGHT, side: THREE.DoubleSide, uniforms: { uT: { value: 0 }, uP: { value: 0 }, uF: { value: 0 } },
    vertexShader: 'varying vec2 v; void main(){ v = uv*2.-1.; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform float uT,uP,uF; varying vec2 v; void main(){ vec2 q = v*3.5; vec2 c = abs(fract(q)-.5); float d = length(c), dot_ = exp(-d*d*50.)*(.6+.4*sin(uT*5.+floor(q.x)*2.1+floor(q.y)*3.7)); gl_FragColor = vec4(vec3(1.,.82,.36)*(dot_+.18)*uP*(1.+uF*3.),1.); }' }));
  chip.position.y = Y[5] - 0.655; g.add(chip);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, ...LIGHT, blendSrc: THREE.SrcAlphaFactor, color: '#f5c842', map: (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d'), r = c.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.2, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = r; c.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(cv); })() }));
  halo.position.y = Y[5] - 0.68; g.add(halo);
  // k: 0..1 assembled. leave: 0..1 lifts away
  function update({ k, leave = 0, t, flash = 0, power = 1 }) {
    g.visible = k > 0.002 && leave < 0.998; if (!g.visible) return;
    tiers.forEach((T, i) => { const u = out(k * 1.9 - (5 - i) * 0.16), v = clamp(leave * 1.7 - i * 0.12); T.position.y = Y[i] + (1 - u) * (5 + i * 0.6) + v * v * 9; T.rotation.y = (1 - u) * (i % 2 ? 1.6 : -1.6) + Math.sin(t * 0.12) * 0.02 * i; T.visible = u > 0.001; });
    const p = clamp(k * 3 - 2) * (1 - clamp(leave * 3)) * power; for (const m of [sigMat, chip.material]) { m.uniforms.uT.value = t; m.uniforms.uP.value = p; } chip.material.uniforms.uF.value = flash; chip.visible = halo.visible = p > 0.01; halo.scale.setScalar(0.55 + flash * 2.6 + Math.sin(t * 3) * 0.03); halo.material.opacity = p * (0.5 + flash * 0.5);
  }
  return { group: g, update };
}
