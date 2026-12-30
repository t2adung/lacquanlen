import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const C = (h) => new THREE.Color(h);
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const R = (a, b) => a + (b - a) * rnd();

let LOD = 0;
// One petal: a curved, cupped sheet that starts at the flower centre and bends along its length.
function petal({ len, width, rise, curl, cup = 0.3, tip = 0.62, notch = 0, base, end, r0 = 0.03 }) {
  const U = LOD ? 3 : 6, V = LOD ? 5 : 9, pos = [], col = [], idx = [];
  const a = C(base), b = C(end), c = new THREE.Color();
  let y = 0, z = r0;
  for (let j = 0; j <= V; j++) {
    const v = j / V, th = rise + curl * v;
    if (j) { y += Math.sin(th) * len / V; z += Math.cos(th) * len / V; }
    const w = width * Math.pow(Math.sin(Math.PI * Math.min(1, 0.06 + 0.94 * Math.pow(v, tip))), 0.62) + 0.004;
    for (let i = 0; i <= U; i++) {
      const u = i / U * 2 - 1, lift = cup * u * u * w, n = notch * (1 - u * u) * v * v;
      pos.push(u * w, y + lift * Math.cos(th) - n * Math.sin(th), z - lift * Math.sin(th) - n * Math.cos(th));
      c.copy(a).lerp(b, Math.min(1, v * 1.25)).multiplyScalar(1 - 0.05 * Math.abs(Math.sin(u * 9)));
      col.push(c.r, c.g, c.b);
    }
  }
  for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) { const k = j * (U + 1) + i; idx.push(k, k + 1, k + U + 1, k + 1, k + U + 2, k + U + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
function ball(r, color, x = 0, y = 0, z = 0, sy = 1, d = 12) {
  const g = new THREE.SphereGeometry(r, d, Math.max(6, d - 4)); g.scale(1, sy, 1); g.translate(x, y, z); g.deleteAttribute('uv');
  const c = C(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
function layers(list) {
  const out = [];
  list.forEach((l, k) => { for (let i = 0; i < l.n; i++) {
    const g = petal({ ...l, len: l.len * R(0.95, 1.05), rise: l.rise + R(-0.06, 0.06) });
    g.rotateY((i + (k % 2) * 0.5) / l.n * Math.PI * 2 + R(-0.05, 0.05)); g.translate(0, (l.y || 0), 0); out.push(g);
  } });
  return out;
}
function seeds(n, r, color, y) { const o = []; if (LOD) return o; for (let i = 0; i < n; i++) { const t = i * 2.39996, q = Math.sqrt(i / n) * r; o.push(ball(0.017, color, Math.cos(t) * q, y + Math.sqrt(Math.max(0, r * r - q * q)) * 0.55, Math.sin(t) * q, 1, 6)); } return o; }

const heads = [
  // cosmos
  () => [...layers([{ n: 8, len: 0.46, width: 0.17, rise: 0.5, curl: -0.55, cup: 0.25, tip: 0.8, base: '#d77f98', end: '#f6bccb' }]), ball(0.085, '#efc75e', 0, 0.03, 0, 0.6), ...seeds(26, 0.085, '#d99a2b', 0.03)],
  // daisy
  () => [...layers([{ n: 17, len: 0.4, width: 0.062, rise: 0.12, curl: -0.3, cup: 0.4, tip: 0.8, base: '#f1efe2', end: '#ffffff' }, { n: 15, len: 0.36, width: 0.058, rise: 0.36, curl: -0.4, cup: 0.4, tip: 0.8, base: '#f1efe2', end: '#ffffff', y: 0.015 }]), ball(0.115, '#f0c14b', 0, 0.02, 0, 0.62), ...seeds(44, 0.115, '#dd9f2c', 0.03)],
  // tulip
  () => [...layers([{ n: 3, len: 0.58, width: 0.21, rise: 0.75, curl: 1.15, cup: 0.75, tip: 0.72, base: '#f0b27f', end: '#ef8f78' }, { n: 3, len: 0.56, width: 0.2, rise: 0.85, curl: 1.1, cup: 0.75, tip: 0.72, base: '#f3bd8c', end: '#f3a08a' }])],
  // ranunculus
  () => [...layers([
    { n: 8, len: 0.38, width: 0.19, rise: 0.15, curl: 0.55, cup: 0.45, tip: 0.85, base: '#f0c48f', end: '#fbe3c0' }, { n: 8, len: 0.34, width: 0.18, rise: 0.5, curl: 0.75, cup: 0.5, tip: 0.85, base: '#efbd86', end: '#f9d9b0', y: 0.02 },
    { n: 7, len: 0.3, width: 0.155, rise: 0.8, curl: 0.95, cup: 0.6, tip: 0.85, base: '#ecb277', end: '#f7cd9d', y: 0.03 }, { n: 6, len: 0.25, width: 0.125, rise: 1.05, curl: 1.15, cup: 0.7, tip: 0.85, base: '#e8a769', end: '#f4c08a', y: 0.04 }, { n: 5, len: 0.19, width: 0.09, rise: 1.2, curl: 1.3, cup: 0.8, tip: 0.85, base: '#dfa05f', end: '#eeb47b', y: 0.05 }])],
  // lavender
  () => { const o = []; for (let k = 0; k < 9; k++) for (let i = 0; i < 6; i++) { const t = i / 6 * 6.283 + k * 0.5, q = 0.062 * (1 - k / 12); o.push(ball(0.037 * (1 - k / 18), i % 2 ? '#a596d6' : '#bcaee6', Math.cos(t) * q, -0.36 + k * 0.066, Math.sin(t) * q, 1.35, 7)); } return o; },
  // anemone
  () => [...layers([{ n: 6, len: 0.42, width: 0.2, rise: 0.28, curl: 0.25, cup: 0.35, tip: 0.8, base: '#e9f1f8', end: '#8fb6dc' }, { n: 5, len: 0.36, width: 0.18, rise: 0.55, curl: 0.2, cup: 0.35, tip: 0.8, base: '#eef4fa', end: '#a5c6e6', y: 0.02 }]), ball(0.07, '#2e3a55', 0, 0.04, 0, 0.8), ...(() => { const o = []; for (let i = 0; i < 22; i++) { const t = i / 22 * 6.283; o.push(ball(0.012, '#3c4a6b', Math.cos(t) * R(0.1, 0.13), 0.06, Math.sin(t) * R(0.1, 0.13), 1, 6)); } return o; })()],
];
const spec = [ // height, clump size, scale, tilt, places (the first is nearest)
  { h: 1.12, n: 4, s: 0.95, tilt: 0.5, at: [[-1.12, 0.35], [-2.75, -0.7], [1.75, -2.5], [-1.5, -4.2], [3.6, -3.4]] },
  { h: 0.6, n: 6, s: 0.72, tilt: 0.45, at: [[-0.95, 1.7], [1.2, 1.55], [-2.35, 0.95], [0.95, -1.55], [3.0, 0.3], [-3.6, -2.2]] },
  { h: 0.95, n: 5, s: 0.82, tilt: 0.08, at: [[1.15, 0.4], [-0.95, -1.95], [2.75, -0.95], [0.75, -4.4], [-4.0, -3.4]] },
  { h: 0.82, n: 4, s: 0.95, tilt: 0.5, at: [[2.05, 0.95], [-1.95, -0.15], [-2.7, -2.7], [2.9, -2.7], [0.75, -0.55]] },
  { h: 1.4, n: 9, s: 1.0, tilt: 0.05, at: [[-0.95, -0.75], [1.65, -0.8], [-2.0, -2.0], [1.0, -3.2], [3.5, -1.9], [-3.3, -4.4], [2.2, -5.0]] },
  { h: 1.2, n: 4, s: 0.9, tilt: 0.45, at: [[1.0, -1.35], [-1.75, -1.2], [2.3, -0.1], [-0.9, -3.2], [2.0, -3.9], [-3.4, -1.1]] },
];

// Rare flowers reuse a shape with its colours shifted.
const rareSpec = [
  { from: 0, shift: [-0.2, 1, 0], at: [[-0.52, 2.3], [1.6, -1.9]] }, { from: 2, shift: [0.11, 1.1, 0.04], at: [[0.62, 1.0], [-2.95, 0.15]] },
  { from: 3, shift: [-0.12, 1.1, -0.02], at: [[1.95, 1.85], [-0.55, -1.35]] }, { from: 5, shift: [0.44, 1.5, -0.02], at: [[-1.8, 1.75], [0.55, -2.3]] },
];
export const PATCHES = spec.reduce((n, sp) => n + sp.at.length, 0);

function flowerGeo(i, shift) { const g = mergeGeometries(heads[i]().map((x) => { x.deleteAttribute('uv'); return x.index ? x.toNonIndexed() : x; })), c = g.attributes.color, k = new THREE.Color(), h = {}; for (let n = 0; n < c.count; n++) { k.setRGB(c.getX(n), c.getY(n), c.getZ(n)); k.getHSL(h, THREE.SRGBColorSpace); if (!(h.h > 0.08 && h.h < 0.16 && h.s > 0.6 && i === 0)) { k.setHSL((h.h + shift[0] + 1) % 1, Math.min(1, h.s * shift[1]), Math.min(0.97, h.l + shift[2]), THREE.SRGBColorSpace); c.setXYZ(n, k.r, k.g, k.b); } } return g; }

export function mount(canvas, opt = {}) {
  seed = 7;
  const reduced = opt.reduced ?? matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(opt.ratio || Math.min(2, window.devicePixelRatio || 1));
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(36, 1, 0.1, 40);
  const pm = new THREE.PMREMGenerator(renderer), env = pm.fromScene(new RoomEnvironment(), 0.06); scene.environment = env.texture; scene.environmentIntensity = 0.34;
  scene.add(new THREE.HemisphereLight('#ffffff', '#c3cfba', 0.82));
  const sun = new THREE.DirectionalLight('#fff3e0', 2.25); sun.position.set(-3.4, 8, 4.4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 7; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02;
  Object.assign(sun.shadow.camera, { left: -4.6, right: 4.6, top: 4.6, bottom: -4.6, near: 1, far: 20 }); scene.add(sun);
  scene.fog = new THREE.Fog(opt.haze || '#edf4ee', 8, 18); const world = new THREE.Group(); scene.add(world);
  const petalMat = new THREE.MeshPhysicalMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.62, sheen: 0.5, sheenRoughness: 0.5, sheenColor: C('#ffffff') });
  const green = new THREE.MeshStandardMaterial({ color: '#7c9c70', emissive: '#46633f', emissiveIntensity: 0.35, roughness: 0.75, side: THREE.DoubleSide }), stemMat = new THREE.MeshStandardMaterial({ color: '#7f9e70', roughness: 0.7 });

  // lawn with gentle rolls, a stone path, trees and hills in the haze
  const rise = (x, z) => 0.05 * Math.sin(x * 0.9 + 1) + 0.05 * Math.sin(z * 0.8) + Math.max(0, -z - 4) * 0.035;
  const path = (z) => 0.12 * Math.sin(z * 0.9) + Math.max(0, -z - 1) * 0.09;
  const lawnGeo = new THREE.PlaneGeometry(44, 34, 88, 68); lawnGeo.rotateX(-Math.PI / 2); lawnGeo.translate(0, 0, -9); { const p = lawnGeo.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, rise(p.getX(i), p.getZ(i))); lawnGeo.computeVertexNormals(); }
  const lawn = new THREE.Mesh(lawnGeo, new THREE.MeshStandardMaterial({ color: '#9db68f', roughness: 0.95 })); lawn.receiveShadow = true; world.add(lawn);
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#d9d9d0', roughness: 0.9 });
  for (let i = 0; i < 21; i++) { const z = 5.5 - i * 0.56, st = new THREE.Mesh(new THREE.SphereGeometry(0.27, 28, 14), stoneMat); st.scale.set(R(0.95, 1.2), 0.16, R(0.68, 0.84)); st.rotation.y = R(-0.4, 0.4); st.position.set(path(z) + (i % 2 ? 0.07 : -0.07), rise(0, z) + 0.02, z); st.castShadow = st.receiveShadow = true; world.add(st); }
  const far = (x, z, w, h, c) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), new THREE.MeshStandardMaterial({ color: c, roughness: 1 })); m.scale.set(w, h, 2.4); m.position.set(x, 0, z); world.add(m); };
  far(-7, -14, 9, 1.75, '#a3bd9b'); far(6.5, -15, 11, 2.1, '#a9c1a4'); far(0, -17, 12, 1.5, '#b2c8b0');
  const bark = new THREE.MeshStandardMaterial({ color: '#a58c74', roughness: 0.9 });
  const tree = (x, z, k, c) => { const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.95 }); const t = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.9, 10), bark); t.position.y = 0.45; g.add(t); [[0, 1.25, 0, 0.55], [-0.36, 1.05, 0.1, 0.38], [0.38, 1.08, 0.05, 0.4], [0.08, 1.62, -0.05, 0.38]].forEach(([a, b, d, q]) => { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(q, 4), m); s.position.set(a, b, d); s.castShadow = true; g.add(s); }); g.scale.setScalar(k); g.position.set(x, rise(x, z), z); world.add(g); };
  tree(-3.7, -6.3, 1.25, '#8fae86'); tree(3.9, -6.9, 1.4, '#97b48c'); tree(-1.9, -8.8, 1.2, '#9ab694'); tree(5.8, -5.2, 1.3, '#8dab84'); tree(-6, -5, 1.4, '#94b18b'); tree(1.7, -9.4, 1.1, '#a0ba99');

  // grass
  const blade = new THREE.BufferGeometry(); { const p = [], id = []; for (let i = 0; i <= 4; i++) { const v = i / 4, w = 0.014 * (1 - v * v); p.push(-w, v * 0.2, v * v * 0.05, w, v * 0.2, v * v * 0.05); if (i < 4) { const k = i * 2; id.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } } blade.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); blade.setIndex(id); blade.computeVertexNormals(); }
  const G = 11500, grass = new THREE.InstancedMesh(blade, new THREE.MeshStandardMaterial({ roughness: 0.85, side: THREE.DoubleSide }), G), m = new THREE.Object3D();
  for (let i = 0; i < G; i++) { const near = Math.pow(rnd(), 1.25), z = 5.6 - near * 12.7; let x = R(-1, 1) * (2.2 + near * 5.6); if (Math.abs(x - path(z)) < 0.36) x += Math.sign(x - path(z) || 1) * 0.5; m.position.set(x, rise(x, z) - 0.01, z); m.rotation.set(R(-0.25, 0.25), R(0, 6.283), R(-0.25, 0.25)); m.scale.setScalar(R(0.5, 1.2)); m.updateMatrix(); grass.setMatrixAt(i, m.matrix); grass.setColorAt(i, C('#7f9f72').lerp(C('#b3c8a2'), rnd())); }
  grass.receiveShadow = true; grass.frustumCulled = false; world.add(grass);

  const leafGeo = petal({ len: 0.42, width: 0.065, rise: 0.95, curl: -0.75, cup: 0.5, tip: 0.8, base: '#ffffff', end: '#ffffff', r0: 0.01 });
  const build = (i, lod) => { LOD = lod; const g = mergeGeometries(heads[i]().map((x) => { x.deleteAttribute('uv'); return x.index ? x.toNonIndexed() : x; })); LOD = 0; return g; };
  // One patch = one clump in one place. Patches bloom in this order as the person plants.
  const makePatch = (sp, i, j, near, low) => {
    const [cx, cz] = sp.at[j], plants = [], count = sp.n + (j ? 1 : 0);
    for (let k = 0; k < count; k++) {
      const p = new THREE.Group(), t = k * 2.4 + i + j, q = k ? (i === 4 ? 0.14 : 0.25) + 0.1 * Math.sqrt(k) : 0, h = sp.h * (k ? R(0.62, 0.95) : R(0.92, 1.05)), lean = R(-0.1, 0.1), lz = R(0, 0.12), x = cx + Math.cos(t) * q, z = cz + Math.sin(t) * q;
      p.position.set(x, rise(x, z), z);
      const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(), new THREE.Vector3(-lean * 0.5, h * 0.6, -0.02), new THREE.Vector3(lean, h, lz));
      const stem = new THREE.Mesh(new THREE.TubeGeometry(curve, j ? 6 : 12, 0.017, j ? 5 : 7), stemMat); stem.castShadow = true; p.add(stem);
      const head = new THREE.Mesh(cz < -1.6 ? low : near, petalMat); head.position.set(lean, h, lz); head.scale.setScalar(sp.s * 0.92 * (k ? R(0.64, 0.88) : 1)); head.rotation.set(sp.tilt * R(0.75, 1.15), R(0, 6.28), 0, 'XYZ'); head.castShadow = head.receiveShadow = true; p.add(head);
      for (let l = 0; l < (i === 4 || j > 2 ? 1 : 2); l++) { const lf = new THREE.Mesh(leafGeo, green); lf.position.y = h * (0.06 + 0.24 * l); lf.rotation.y = R(0, 6.28); lf.scale.setScalar(i === 2 ? 1.4 : R(0.7, 1)); lf.castShadow = true; p.add(lf); }
      p.userData = { ph: R(0, 6.28), delay: k * 0.09 }; plants.push(p); world.add(p);
    }
    const sprout = new THREE.Group(); [0, 2.6].forEach((a) => { const lf = new THREE.Mesh(leafGeo, green); lf.rotation.y = a; lf.scale.setScalar(0.6); lf.castShadow = true; sprout.add(lf); }); sprout.position.set(cx, rise(cx, cz) + 0.02, cz); world.add(sprout);
    return { plants, sprout, on: false, hint: false, t: -1 };
  };
  const geos = spec.map((_, i) => [build(i, 0), build(i, 1)]), patches = [];
  for (let j = 0; j < 7; j++) for (const i of [0, 2, 3, 1, 4, 5]) if (spec[i].at[j]) patches.push(makePatch(spec[i], i, j, geos[i][0], geos[i][1]));
  const rare = rareSpec.map((o) => { const g = flowerGeo(o.from, o.shift), sp = { ...spec[o.from], n: 3, at: o.at }; return o.at.map((_, j) => makePatch(sp, o.from, j, g, g)); });
  const all = [...patches, ...rare.flat()];
  const grow = (n) => patches.forEach((p, i) => { p.on = i < n; p.hint = i >= n && i < n + 3; });
  grow(opt.count || 0); (opt.rare || []).forEach((v, i) => rare[i]?.forEach((p) => { p.on = !!v; }));
  all.forEach((p) => { if (p.on) p.t = 9; });

  let pitch = opt.pitch ?? 0.12, yaw = opt.yaw ?? 0, vel = 0, drag = null, calm = 0, calmTo = 0, raf = 0, last = 0, seen = true, dead = false, W = 0, H = 0;
  const ease = (x) => { x = Math.min(1, Math.max(0, x)); const c = 1.35; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
  function size() { const w = canvas.clientWidth, h = canvas.clientHeight; if (w && h && (w !== W || h !== H)) { W = w; H = h; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); } }
  function draw(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016), t = now / 1000; last = now; size();
    calm += (calmTo - calm) * Math.min(1, dt * 1.6);
    if (drag === null) { yaw += vel; vel *= 0.94; } yaw = Math.max(-0.55, Math.min(0.55, yaw));
    const look = yaw + (reduced ? 0 : Math.sin(t * 0.16) * 0.09);
    const d = (opt.hw || 1.95) * (1 - calm * 0.1) / (0.325 * Math.min(1.15, cam.aspect)), y = (opt.y || 2) - calm * 0.25;
    cam.position.set(Math.sin(look) * d, y, Math.cos(look) * d); cam.rotation.set(0, 0, 0); cam.rotation.order = 'YXZ'; cam.rotation.y = look; pitch += ((opt.pitch ?? 0.12) - pitch) * Math.min(1, dt * 4); cam.rotation.x = -pitch + calm * 0.02;
    scene.fog.near = d + 1.5; scene.fog.far = d + 13;
    all.forEach((c) => {
      c.t = reduced ? (c.on ? 9 : -1) : c.on ? Math.min(9, Math.max(0, c.t) + dt) : Math.max(-1, Math.min(1, c.t) - dt * 1.8);
      c.plants.forEach((p) => { const s = c.on ? ease((c.t - p.userData.delay) / 1.1) : Math.max(0, c.t); p.visible = s > 0.01; p.scale.setScalar(Math.max(0.001, s)); if (!reduced) { p.rotation.z = Math.sin(t * 0.9 + p.userData.ph) * 0.028; p.rotation.x = Math.sin(t * 0.7 + p.userData.ph * 2) * 0.02; } });
      c.sprout.visible = c.t < 0.35 && c.hint;
    });
    renderer.render(scene, cam);
    if (opt.onFrame) { opt.onFrame(); opt.onFrame = null; }
  }
  function loop(now) { if (dead) return; raf = 0; draw(now); if (seen && !reduced) raf = requestAnimationFrame(loop); }
  const kick = () => { if (!raf && !dead) raf = requestAnimationFrame(loop); };
  const io = new IntersectionObserver((e) => { seen = e[0].isIntersecting; if (seen) kick(); }); io.observe(canvas);
  canvas.style.touchAction = 'pan-y';
  const dn = (e) => { drag = e.clientX; vel = 0; try { canvas.setPointerCapture(e.pointerId); } catch (_) {} }, mv = (e) => { if (drag === null) return; const dx = (e.clientX - drag) * 0.008; yaw -= dx * 0.6; vel = -dx * 0.25; drag = e.clientX; kick(); }, up = () => { drag = null; if (reduced) vel = 0; };
  canvas.addEventListener('pointerdown', dn); canvas.addEventListener('pointermove', mv); canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  kick();
  return {
grow(n, instant) { grow(n); if (instant) patches.forEach((p) => { p.t = p.on ? 9 : -1; }); kick(); },
    regrow() { const p = patches[Math.floor(Math.random() * patches.length)]; p.on = true; p.t = 0; kick(); },
    rare(list) { list.forEach((v, i) => rare[i]?.forEach((p) => { p.on = !!v; })); kick(); },
    pitch(v) { opt.pitch = v; kick(); },
    calm(v) { calmTo = v ? 1 : 0; if (reduced) calm = calmTo; kick(); }, turn(a) { yaw += a; kick(); }, draw,
    dispose() { dead = true; cancelAnimationFrame(raf); io.disconnect(); scene.traverse((o) => { o.geometry?.dispose(); if (o.material) o.material.dispose(); }); env.dispose(); pm.dispose(); renderer.dispose(); },
  };
}
