import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const C = (h) => new THREE.Color(h);
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const R = (a, b) => a + (b - a) * rnd();

// Long jobs are written as generators and stop often, so the page can answer a tap in between. A yielded promise is waited for.
const breath = () => new Promise((go) => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); go(); }; c.port2.postMessage(0); });
// Runs a job in slices of about 12 ms. When gone() turns true the job is closed, which cleans up after itself, and the answer is null.
export async function work(job, { gone = () => false, pause = breath } = {}) {
  try {
    for (let since = performance.now(); ;) {
      if (gone()) return null;
      const { value, done } = job.next(); if (done) return value;
      if (value) await value; else if (performance.now() - since > 12) await pause(); else continue;
      since = performance.now();
    }
  } finally { job.return(); }
}
const now = (job) => { let r = job.next(); while (!r.done) r = job.next(); return r.value; };
// A thing worked out once and kept. Whoever needs it carries on where the last one stopped.
function* kept(box, key, make) {
  const k = box[key] ??= { job: make(), done: false, value: null };
  while (!k.done) { const r = k.job.next(); if (r.done) Object.assign(k, { done: true, value: r.value, job: null }); else yield; }
  return k.value;
}

let LOD = 0;
// One petal: a curved, cupped sheet that starts at the flower centre and bends along its length.
function petal({ len, width, rise, curl, cup = 0.3, tip = 0.62, notch = 0, base, end, r0 = 0.03 }) {
  const U = [6, 3, 2][LOD], V = [9, 5, 3][LOD], pos = [], col = [], idx = [];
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
  if (LOD === 2) d = 5; else if (LOD === 1) d = Math.min(d, 8);
  const g = new THREE.SphereGeometry(r, d, Math.max(LOD === 2 ? 3 : 5, d - 4)); g.scale(1, sy, 1); g.translate(x, y, z); g.deleteAttribute('uv');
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

// The ten flowers, in the order they open.
export const FLOWERS = [
  { id: 'F01', g: 1, h: 0.6, s: 0.72, tilt: 0.45 }, { id: 'F02', g: 4, h: 1.05, s: 0.9, tilt: 0.05 }, { id: 'F03', g: 0, h: 0.95, s: 0.82, tilt: 0.5 }, { id: 'F04', g: 2, h: 0.85, s: 0.78, tilt: 0.08 }, { id: 'F05', g: 3, h: 0.78, s: 0.84, tilt: 0.5 },
  { id: 'F06', g: 5, h: 0.95, s: 0.8, tilt: 0.45 }, { id: 'F07', g: 0, h: 1.0, s: 0.82, tilt: 0.5, shift: [-0.2, 1, 0] }, { id: 'F08', g: 2, h: 0.85, s: 0.78, tilt: 0.08, shift: [0.11, 1.1, 0.04] }, { id: 'F09', g: 3, h: 0.8, s: 0.84, tilt: 0.5, shift: [-0.12, 1.1, -0.02] }, { id: 'F10', g: 5, h: 0.95, s: 0.8, tilt: 0.45, shift: [0.44, 1.5, -0.02] },
];
function headGeo(f, lod) {
  LOD = lod; const g = mergeGeometries(heads[f.g]().map((x) => { x.deleteAttribute('uv'); return x.index ? x.toNonIndexed() : x; })); LOD = 0;
  if (f.shift) { const c = g.attributes.color, k = new THREE.Color(), h = {}; for (let n = 0; n < c.count; n++) { k.setRGB(c.getX(n), c.getY(n), c.getZ(n)); k.getHSL(h, THREE.SRGBColorSpace); if (!(h.h > 0.08 && h.h < 0.16 && h.s > 0.6 && f.g === 0)) { k.setHSL((h.h + f.shift[0] + 1) % 1, Math.min(1, h.s * f.shift[1]), Math.min(0.97, h.l + f.shift[2]), THREE.SRGBColorSpace); c.setXYZ(n, k.r, k.g, k.b); } } }
  return g;
}

// How each screen looks at the garden: frame width, tree size and clouds.
const skyWide = [[-0.6, 4.7, -20, 0.7], [5.6, 5.2, -21, 0.75], [2.6, 5.8, -22, 0.45]];
export const LOOKS = {
  web: { place: 'web', clear: true, hw: 1.95, trees: 0.78, clouds: skyWide },
  garden: { place: 'garden', clear: true, hw: 1.6, trees: 0.85, clouds: [[2.6, 4.9, -20, 0.5], [-2.4, 4.6, -22, 0.42]] },
  gaze: { place: 'gaze', clear: true, hw: 1.3, trees: 0.85, clouds: [[2.2, 5.6, -20, 0.5]] },
};
LOOKS.gazeWeb = { ...LOOKS.web, place: 'gazeWeb' };
LOOKS.photo = { ...LOOKS.web, place: 'photo' };

// The lie of the land: gentle rolls, and a path that bends.
const rise = (x, z) => 0.05 * Math.sin(x * 0.9 + 1) + 0.05 * Math.sin(z * 0.8) + Math.max(0, -z - 4) * 0.035;
const path = (z) => 0.12 * Math.sin(z * 0.9) + Math.max(0, -z - 1) * 0.09;
const SWAY = 0.09, TAN = Math.tan(18 * Math.PI / 180);
// Where the camera stands for a garden this full on a canvas of this shape (width / height).
const eye = (look, fill, ratio) => ({ d: (look.hw || 1.95) / (0.325 * Math.min(1.15, ratio)), y: (look.y || 1.9) + fill * 1.25, down: (look.pitch ?? 0.1) + fill * 0.1 });
// Where a flower head lands on the canvas (0 to 1), and how far away it is. turn: how far the view has swayed.
function headAt(o, f, e, ratio, turn = 0) {
  const x = o.x * Math.cos(turn) - o.z * Math.sin(turn), z = o.x * Math.sin(turn) + o.z * Math.cos(turn);
  const dy = rise(o.x, o.z) + FLOWERS[f].h * o.h * 0.92 - e.y, dz = z - e.d, deep = -dy * Math.sin(e.down) - dz * Math.cos(e.down);
  return [0.5 + x / (deep * TAN * ratio) / 2, 0.5 - (dy * Math.cos(e.down) - dz * Math.sin(e.down)) / (deep * TAN) / 2, deep];
}
// In the frame and clear of every box, with room mx and my around it.
const clear = ([x, y, deep], boxes, mx = 0, my = 0) => deep > 0.1 && x >= mx && x <= 1 - mx && y >= my && y <= 1 - my && !boxes.some((a) => x > a.l - mx && x < a.r + mx && y > a.t - my && y < a.b + my);

// Where flowers stand depends on the planting order and on the kind of frame, never on the real size of the window.
// Each kind has a few model canvases [width, height] and what lies on them (width, height, distance from the bottom, in px). A frame may name its own height for that: the panel is low on a phone on its side.
const PLACES = {
  garden: { look: LOOKS.garden, over: [Infinity, 44, 16], frames: [[360, 312], [390, 336], [390, 434], [390, 498], [412, 568], [820, 834]] },
  web: { look: LOOKS.web, over: [540, 274, 28], frames: [[1366, 569], [1440, 649], [1440, 769], [1920, 949]] },
  gaze: { look: LOOKS.gaze, over: [560, 156, 0], frames: [[360, 640], [390, 664], [390, 780], [390, 844], [820, 1180], [844, 390, 66]] },
  gazeWeb: { look: LOOKS.gazeWeb, over: [540, 156, 28], frames: [[1024, 768], [1366, 700], [1440, 780], [1440, 900], [1920, 1080], [932, 430, 66]] },
  photo: { look: LOOKS.photo, over: null, frames: [[960, 600]] },
};
const MAX = 1000, FAR = -11.5, fields = {};
// Places to grow: evenly loose, inside what the model cameras can see, clear of the path. Worked out once for each kind.
function* field(name) {
  const { look, over, frames } = PLACES[name];
  const views = frames.map(([w, h, tall = over?.[1]]) => { const m = over && Math.max(8, (w - over[0]) / 2) - 16; return { low: h < 500 && w > h * 2, ratio: w / h, e: eye(look, 0.17, w / h), d: eye(look, 0, w / h).d, boxes: over ? [{ l: m / w, r: 1 - m / w, t: 1 - (tall + over[2] + 16) / h, b: 1 }] : [] }; });
  const spread = views.filter((v) => !v.low); // a phone on its side only has a say in what is hidden, or the upright garden would look thin
  const near = Math.max(...spread.map((v) => Math.min(4.9, v.d - 3.6))), wide = Math.min(2.4, Math.max(...spread.map((v) => v.ratio))), tight = Math.min(1.12, 0.55 + wide * 0.3);
  const reach = (z) => Math.max(...spread.map((v) => 0.325 * Math.min(2.4, v.ratio) * (v.d - z) * 0.98 + 0.3));
  let q = 20261; const next = () => { q = (q * 16807) % 2147483647; return (q - 1) / 2147483646; }, some = (a, b) => a + (b - a) * next();
  const slots = [], cell = new Map(), key = (x, z) => `${Math.floor(x / 0.6)},${Math.floor(z / 0.6)}`;
  // Gaps shrink little by little when a kind of frame leaves too few places for a full garden.
  for (let tries = 0, shrink = 1; slots.length < 1500 && (tries < 90000 || slots.length < MAX); tries++) {
    if (tries % 500 === 0) yield;
    if (tries >= 90000 && tries % 5000 === 0) shrink *= 0.95;
    const z = near + (FAR - near) * Math.pow(next(), 0.8), half = reach(z), x = some(-half, half);
    if (Math.abs(x - path(z)) < 0.4 + 0.012 * (near - z)) continue;
    const gap = (0.215 + 0.006 * (near - z)) * tight * shrink, a = Math.floor(x / 0.6), b = Math.floor(z / 0.6); let ok = true;
    for (let i = -1; i < 2 && ok; i++) for (let k = -1; k < 2 && ok; k++) for (const o of cell.get(`${a + i},${b + k}`) || []) if ((o.x - x) ** 2 + (o.z - z) ** 2 < gap * gap) { ok = false; break; }
    if (!ok) continue;
    const o = { x, z, d: (near - z) / (near - FAR), rx: some(0.75, 1.15), ry: some(0, 6.28), k: some(0.78, 1.05), h: some(0.78, 1.05) }; slots.push(o); (cell.get(key(x, z)) || cell.set(key(x, z), []).get(key(x, z))).push(o);
  }
  // hid: for each flower, in how many model frames its whole head would not stay in clear view while the picture sways.
  for (const [i, o] of slots.entries()) { if (i % 25 === 0) yield; o.hid = FLOWERS.map((_, f) => views.filter((v) => [0, -SWAY, SWAY].some((turn) => { const p = headAt(o, f, v.e, v.ratio, turn), r = 0.25 / (p[2] * TAN) / 2; return !clear(p, v.boxes, r / v.ratio, r); })).length); }
  return { slots, wide };
}
// A garden being planted. Each kind of flower prefers its own drifts, as in a real meadow; places hidden in some frames are used last.
// The choice depends only on the flowers before it, so planted flowers never move.
export function meadow(name) {
  const { slots, wide } = now(kept(fields, name, () => field(name))), free = new Array(slots.length).fill(true), crowd = new Float64Array(slots.length); let n = 0;
  return {
    slots,
    clear() { free.fill(true); crowd.fill(0); n = 0; },
    add(f) {
      const loose = 0.42 * Math.max(0.05, 1 - n / 420), middle = Math.max(0, 1 - n / 6); let best = -1, low = Infinity; // the first few stand near the middle
      slots.forEach((o, i) => { if (!free[i]) return; const drift = Math.sin(o.x * 1.5 + f * 2.1) + Math.sin(o.z * 1.1 + f * 3.7 + o.x * 0.5), c = Math.abs(o.d - 0.2) * (o.d < 0.2 ? 0.8 : 3.4) - drift * 0.34 * (1 - middle) + Math.abs(o.x) * (0.05 / wide + middle) + crowd[i] * loose + o.hid[f] * 6; if (c < low) { low = c; best = i; } });
      const b = slots[best]; free[best] = false; n += 1;
      slots.forEach((o, i) => { const q = (o.x - b.x) ** 2 + (o.z - b.z) ** 2; if (q < 0.4) crowd[i] += 1 - q / 0.4; });
      return b;
    },
  };
}
// Trees: a trunk that forks into branches, and thousands of single leaves gathered at the twigs.
const LEAVES = 9000, TREES = [4711, 90210, 1337];
function* growTree(seed) {
  let q = seed; const rn = () => { q = (q * 16807) % 2147483647; return q / 2147483647; }, rr = (a, b) => a + (b - a) * rn(), V = THREE.Vector3;
  const wood = [], tips = [], up = new V(0, 1, 0);
  const limb = function* (from, dir, len, r, depth) {
    if (depth > 1) yield;
    const mid = from.clone().addScaledVector(dir, len * 0.5).add(new V(rr(-1, 1), rr(-0.3, 0.5), rr(-1, 1)).multiplyScalar(len * 0.09)), to = from.clone().addScaledVector(dir, len).add(new V(rr(-1, 1), rr(0, 0.6), rr(-1, 1)).multiplyScalar(len * 0.08));
    const c = new THREE.QuadraticBezierCurve3(from, mid, to), seg = depth > 2 ? 9 : 4, side = depth > 2 ? 11 : 5, g = new THREE.TubeGeometry(c, seg, 1, side), p = g.attributes.position, col = [], pt = new V();
    for (let a = 0; a <= seg; a++) { c.getPointAt(a / seg, pt); const flare = depth === 4 ? 1 + 0.75 * Math.pow(1 - a / seg, 5) : 1; for (let b = 0; b <= side; b++) { const n = a * (side + 1) + b, w = r * (1 - 0.42 * a / seg) * flare * (1 + (depth > 2 ? 0.1 * Math.sin(b * 2.9 + seed) : 0)); p.setXYZ(n, pt.x + (p.getX(n) - pt.x) * w, pt.y + (p.getY(n) - pt.y) * w, pt.z + (p.getZ(n) - pt.z) * w); const k = 0.8 + 0.28 * Math.abs(Math.sin(b * 2.1 + a * 0.7 + seed)), m = new THREE.Color('#7d6450').multiplyScalar(k); col.push(m.r, m.g, m.b); } }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.deleteAttribute('uv'); g.computeVertexNormals(); wood.push(g);
    if (depth <= 1) { tips.push(to.clone(), c.getPointAt(0.55)); if (depth === 0) return; }
    const n = depth === 4 ? 5 : depth === 3 ? 4 : 3, spin = rr(0, 6.28);
    for (let k = 0; k < n; k++) {
      const lead = k === 0, at = lead ? 1 : rr(depth === 4 ? 0.62 : 0.4, 0.98), base = c.getPointAt(at), ang = lead ? rr(0.05, 0.2) : rr(0.55, 0.88), az = spin + k * 2.4;
      const ax = new V(Math.cos(az), 0, Math.sin(az)), d = dir.clone().applyAxisAngle(ax, ang).lerp(up, 0.18).normalize();
      yield* limb(base, d, len * rr(0.56, 0.72) * (depth === 4 ? 0.86 : 1), r * (lead ? 0.6 : 0.46), depth - 1);
    }
  };
  yield* limb(new V(0, -0.05, 0), new V(rr(-0.06, 0.06), 1, rr(-0.06, 0.06)).normalize(), 0.98, 0.085, 4);
  yield; const mid = tips.reduce((a, t) => a.add(t), new V()).multiplyScalar(1 / tips.length); let top = 0; tips.forEach((t) => { top = Math.max(top, t.distanceTo(mid)); });
  const P = [], N = [], K = [], per = Math.ceil(LEAVES / tips.length), a = new V(), b = new V(), o = new V(), nn = new V(), c = new THREE.Color();
  for (const t of tips) { yield; const shade = rr(-0.035, 0.035), puff = rr(0.15, 0.25); for (let k = 0; k < per; k++) {
    o.set(rr(-1, 1), rr(-1, 1), rr(-1, 1)); if (o.lengthSq() > 1) o.normalize(); o.multiplyScalar(puff).add(t); if (o.y < 0.95) o.y = 0.95 + rr(0, 0.16);
    nn.copy(o).sub(mid); const out = Math.min(1, nn.length() / top); nn.normalize().multiplyScalar(0.75).add(b.copy(o).sub(t).normalize().multiplyScalar(0.5)).add(b.set(rr(-1, 1), rr(-0.4, 1), rr(-1, 1)).multiplyScalar(0.35)).normalize();
    a.set(rr(-1, 1), rr(-0.9, 0.5), rr(-1, 1)).normalize(); b.crossVectors(a, nn).normalize(); const L = rr(0.05, 0.082), w = L * 0.34;
    c.setHSL(rr(0.225, 0.28) + shade * 0.5, rr(0.42, 0.56), Math.max(0.12, 0.225 + 0.17 * out * out + 0.08 * nn.y + shade + rr(-0.03, 0.04)), THREE.SRGBColorSpace);
    const v = [[0, 0], [0.45, 1], [1, 0], [0.45, -1]].map(([l, x]) => [o.x + a.x * L * l + b.x * w * x, o.y + a.y * L * l + b.y * w * x, o.z + a.z * L * l + b.z * w * x]);
    [0, 1, 2, 0, 2, 3].forEach((n) => { P.push(...v[n]); N.push(nn.x, nn.y, nn.z); K.push(c.r, c.g, c.b); });
  } }
  yield; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3));
  return [mergeGeometries(wood), g];
}
// Shapes are kept between scenes, so building the next one is quick. Disposing a scene frees only their copy on the graphics card.
const grown = {}, shapes = {}, WARM = 8; // WARM: how many things go to the graphics card at a time
const shape = (k) => { if (!shapes[k]) { seed = 7 + k * 101; shapes[k] = headGeo(FLOWERS[(k / 3) | 0], k % 3); } return shapes[k]; };
// Everything a scene can have ready before it has a canvas. place: the kind of frame. kinds: the flowers planted so far.
export function* prepare(place, kinds) {
  for (const t of TREES) yield* kept(grown, t, () => growTree(t));
  yield* kept(fields, place, () => field(place));
  for (const f of new Set(kinds)) for (let l = 0; l < 3; l++) { yield; shape(f * 3 + l); }
}

// size: [w, h] for a picture that is not on the page. place: the kind of frame, one of PLACES. avoid: tells info() which parts of the canvas are covered, a list of { l, t, r, b }, 0 to 1.
// Built in slices. Answers null, with everything freed, when gone() turned true on the way.
export const mount = (canvas, opt = {}, gone) => work(build(canvas, opt), { gone });
function* build(canvas, opt) {
  const undo = []; let whole = false;
  try {
  let q = 7; const rnd = () => { q = (q * 16807) % 2147483647; return (q - 1) / 2147483646; }, R = (a, b) => a + (b - a) * rnd(); // its own dice: another job may run in between
  const [vw, vh] = opt.size || [canvas.clientWidth || 390, canvas.clientHeight || 614];
  const reduced = opt.still || (opt.reduced ?? matchMedia('(prefers-reduced-motion: reduce)').matches);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: !!opt.still, powerPreference: 'low-power' });
  undo.push(() => { renderer.dispose(); renderer.forceContextLoss(); }); yield;
  renderer.debug.checkShaderErrors = false; // reading the compiler's messages makes the page wait
  renderer.setPixelRatio(opt.ratio || Math.min(2, window.devicePixelRatio || 1));
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true; renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(36, 1, 0.1, 40);
  undo.push(() => scene.traverse((o) => { o.geometry?.dispose(); if (o.material) o.material.dispose(); }));
  const pm = new THREE.PMREMGenerator(renderer); undo.push(() => pm.dispose());
  const env = pm.fromScene(new RoomEnvironment(), 0.06); undo.push(() => env.dispose()); yield; scene.environment = env.texture; scene.environmentIntensity = 0.34;
  scene.add(new THREE.HemisphereLight('#ffffff', '#c3cfba', 0.82));
  const sun = new THREE.DirectionalLight('#fff3e0', 2.25); sun.position.set(-3.4, 8, 4.4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 7; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02;
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 10, bottom: -9, near: 0.5, far: 32 }); scene.add(sun);
  scene.fog = new THREE.Fog(opt.haze || (opt.clear ? '#cfe8f3' : '#edf4ee'), 8, 18); const world = new THREE.Group(); scene.add(world);
  const petalMat = new THREE.MeshPhysicalMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.62, sheen: 0.5, sheenRoughness: 0.5, sheenColor: C('#ffffff') });
  const green = new THREE.MeshStandardMaterial({ color: '#7c9c70', emissive: '#46633f', emissiveIntensity: 0.35, roughness: 0.75, side: THREE.DoubleSide }), stemMat = new THREE.MeshStandardMaterial({ color: '#7f9e70', roughness: 0.7 });

  // clear = a sunny day: greener land, no haze, a few clouds
  const tone = (c, l = 0) => { const k = new THREE.Color(c); return opt.clear ? k.offsetHSL(0.012, 0.16, -0.1 + l) : k.offsetHSL(-0.005, 0.12, -0.02 + l); };
  // lawn with gentle rolls, a stone path, trees and hills in the haze
  const lawnGeo = new THREE.PlaneGeometry(44, 34, 88, 68); lawnGeo.rotateX(-Math.PI / 2); lawnGeo.translate(0, 0, -9); { const p = lawnGeo.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, rise(p.getX(i), p.getZ(i))); lawnGeo.computeVertexNormals(); }
  const lawn = new THREE.Mesh(lawnGeo, new THREE.MeshStandardMaterial({ color: tone('#8fb878'), roughness: 0.95 })); lawn.receiveShadow = true; world.add(lawn); yield;
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#d9d9d0', roughness: 0.9 });
  for (let i = 0; i < 21; i++) { const z = 5.5 - i * 0.56, st = new THREE.Mesh(new THREE.SphereGeometry(0.27, 28, 14), stoneMat); st.scale.set(R(0.95, 1.2), 0.16, R(0.68, 0.84)); st.rotation.y = R(-0.4, 0.4); st.position.set(path(z) + (i % 2 ? 0.07 : -0.07), rise(0, z) + 0.02, z); st.castShadow = st.receiveShadow = true; world.add(st); }
  const far = (x, z, w, h, c) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), new THREE.MeshStandardMaterial({ color: tone(c, 0.02), roughness: 1 })); m.scale.set(w, h, 2.4); m.position.set(x, 0, z); world.add(m); };
  far(-7, -14, 9, 1.75, '#9cc386'); far(6.5, -15, 11, 2.1, '#a3c78f'); far(0, -17, 12, 1.5, '#abcd9a');
  const bark = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
  const leafy = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, side: THREE.DoubleSide, emissive: '#5d7a35', emissiveIntensity: 0.2 });
  leafy.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')); };
  const kinds = []; for (const t of TREES) kinds.push(yield* kept(grown, t, () => growTree(t)));
  let nth = 0;
  const tree = (x, z, k) => { const [w, l] = kinds[nth % 3], g = new THREE.Group(); [new THREE.Mesh(w, bark), new THREE.Mesh(l, leafy)].forEach((m) => { m.castShadow = true; m.receiveShadow = true; g.add(m); }); g.scale.setScalar(k * 1.1 * (opt.trees || 1)); g.rotation.y = nth * 1.9; nth += 1; g.position.set(x, rise(x, z), z); world.add(g); };
  tree(-3.7, -6.3, 1.25, '#8fae86'); tree(3.9, -6.9, 1.4, '#97b48c'); tree(-1.9, -8.8, 1.2, '#9ab694'); tree(5.8, -5.2, 1.3, '#8dab84'); tree(-6, -5, 1.4, '#94b18b'); tree(1.7, -9.4, 1.1, '#a0ba99');

  if (opt.clear) {
    far(-19, -17, 11, 2.0, '#a0c58c'); far(19, -17, 11, 1.8, '#a0c58c');
    const puff = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#dcebf5', emissiveIntensity: 0.55, roughness: 1, fog: false }), ball = new THREE.SphereGeometry(1, 28, 18);
    const cloud = (x, y, z, k) => { const g = new THREE.Group(); [[-1.5, 0, 0, 0.62], [-0.72, 0.3, 0.05, 0.86], [0.25, 0.5, 0, 1.05], [1.15, 0.2, 0.1, 0.8], [1.9, -0.05, 0, 0.52]].forEach(([a, b, c, q]) => { const m = new THREE.Mesh(ball, puff); m.position.set(a, b, c); m.scale.set(q * 1.12, q * 0.78, q * 0.8); g.add(m); }); g.scale.setScalar(k); g.position.set(x, y, z); world.add(g); };
    (opt.clouds || [[2.2, 7.4, -20, 0.78], [9.4, 6.2, -21, 0.95], [-10.2, 4.9, -22, 0.7], [15.5, 8.2, -22, 0.7]]).forEach((c) => cloud(...c));
  }

  yield;
  // grass
  const broad = Math.max(1, vw / vh / 1.45);
  const blade = new THREE.BufferGeometry(); { const p = [], id = []; for (let i = 0; i <= 4; i++) { const v = i / 4, w = 0.014 * (1 - v * v); p.push(-w, v * 0.2, v * v * 0.05, w, v * 0.2, v * v * 0.05); if (i < 4) { const k = i * 2; id.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } } blade.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); blade.setIndex(id); blade.computeVertexNormals(); }
  // the meadow fills everything the camera sees, from the lens to the foot of the hills; far blades are fewer but broader
  const lensD = (opt.hw || 1.95) / (0.325 * Math.min(1.15, vw / vh)), frame = Math.max(0.5, vw / vh);
  const G = Math.round(17000 * Math.min(1.7, broad)), grass = new THREE.InstancedMesh(blade, new THREE.MeshStandardMaterial({ roughness: 0.8, side: THREE.DoubleSide }), G), m = new THREE.Object3D(), grassLo = C(opt.clear ? '#4f9a3c' : '#6aa257'), grassHi = C(opt.clear ? '#96d064' : '#a6d088');
  for (let i = 0; i < G; i++) { if (i % 500 === 0) yield; const away = Math.pow(rnd(), 1.15), z = 5.6 - away * 17.6; let x = R(-1, 1) * (0.34 * frame * Math.max(1.5, lensD - z) + 0.9); if (Math.abs(x - path(z)) < 0.36) x += Math.sign(x - path(z) || 1) * 0.5; m.position.set(x, rise(x, z) - 0.01, z); m.rotation.set(R(-0.25, 0.25), R(0, 6.283), R(-0.25, 0.25)); const k = R(0.6, 1.3); m.scale.set(k * (1.15 + away * 2.2), k, k); m.updateMatrix(); grass.setMatrixAt(i, m.matrix); grass.setColorAt(i, grassLo.clone().lerp(grassHi, rnd())); }
  grass.receiveShadow = true; grass.frustumCulled = false; world.add(grass);

  const leafGeo = petal({ len: 0.42, width: 0.065, rise: 0.95, curl: -0.75, cup: 0.5, tip: 0.8, base: '#ffffff', end: '#ffffff', r0: 0.01 });
  // One GPU batch per flower kind and level of detail, so 1,000 flowers cost about 30 draw calls, not 4,000.
  const uT = { value: 0 };
  const sway = (mat, stem) => { mat.onBeforeCompile = (sh) => { sh.uniforms.uT = uT; sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <project_vertex>', `vec4 mvPosition = vec4(transformed, 1.0);
    #ifdef USE_INSTANCING
      mvPosition = instanceMatrix * mvPosition; float ph = instanceMatrix[3].x * 1.7 + instanceMatrix[3].z * 1.3, k = ${stem ? 'position.y * position.y' : '1.0'};
      mvPosition.x += sin(uT * 0.9 + ph) * 0.035 * k; mvPosition.z += sin(uT * 0.7 + ph * 2.0) * 0.02 * k;
    #endif
    mvPosition = modelViewMatrix * mvPosition; gl_Position = projectionMatrix * mvPosition;`); }; mat.customProgramCacheKey = () => (stem ? 'stem' : 'head'); return mat; };
  const headMat = sway(petalMat, false), stalkMat = sway(stemMat, true), leafMat = green;
  const stalkGeo = new THREE.CylinderGeometry(0.011, 0.017, 1, 5, 4, true); stalkGeo.translate(0, 0.5, 0);
  yield* kept(fields, opt.place || 'web', () => field(opt.place || 'web'));
  const land = meadow(opt.place || 'web'), camD = eye(opt, 0, vw / vh).d;
  // Batches are made when a flower first needs one. The same key always gives the same shape, whatever was planted before.
  const plants = [], batch = {};
  const batchOf = (k) => { if (!batch[k]) { const b = new THREE.InstancedMesh(shape(k), headMat, MAX); b.count = 0; b.castShadow = k % 3 < 2; b.receiveShadow = true; b.frustumCulled = false; batch[k] = b; world.add(b); } return batch[k]; };
  function add(f) {
    const n = plants.length, o = land.add(f), away = camD - o.z, key = f * 3 + (away < 5.1 ? 0 : away < 9.1 ? 1 : 2); // closer flowers get finer shapes
    plants.push({ ...o, k: o.k * (1 - 0.24 * n / MAX), f, y: rise(o.x, o.z), key, i: batchOf(key).count++, born: -9 });
  }
  const stalks = new THREE.InstancedMesh(stalkGeo, stalkMat, MAX), leaves = new THREE.InstancedMesh(leafGeo, leafMat, MAX * 2); [stalks, leaves].forEach((b) => { b.castShadow = true; b.receiveShadow = true; b.frustumCulled = false; world.add(b); });
  const o3 = new THREE.Object3D(), zero = new THREE.Matrix4().makeScale(0, 0, 0);
  let shown = 0, vis = 0; // vis: how many of the planted flowers are showing
  function place(n, grow) {
    const p = plants[n], f = FLOWERS[p.f], b = batch[p.key];
    if (grow <= 0.001) { b.setMatrixAt(p.i, zero); stalks.setMatrixAt(n, zero); leaves.setMatrixAt(n * 2, zero); leaves.setMatrixAt(n * 2 + 1, zero); return; }
    const h = f.h * p.h * grow * 0.92; o3.rotation.order = 'XYZ';
    o3.position.set(p.x, p.y + h, p.z); o3.rotation.set(f.tilt * p.rx, p.ry, 0); o3.scale.setScalar(f.s * p.k * grow * 0.78); o3.updateMatrix(); b.setMatrixAt(p.i, o3.matrix);
    o3.position.y = p.y; o3.rotation.set(0, 0, 0); o3.scale.set(1, h, 1); o3.updateMatrix(); stalks.setMatrixAt(n, o3.matrix);
    for (let l = 0; l < 2; l++) { o3.position.y = p.y + h * (0.05 + 0.2 * l); o3.rotation.set(0, p.ry + l * 2.6, 0); o3.scale.setScalar(0.85 * p.k * grow); o3.updateMatrix(); leaves.setMatrixAt(n * 2 + l, o3.matrix); }
  }
  const flush = () => { Object.values(batch).forEach((b) => { b.instanceMatrix.needsUpdate = true; }); stalks.instanceMatrix.needsUpdate = leaves.instanceMatrix.needsUpdate = true; };
  const alive = new Set();
  // A longer list only adds its tail. Any other list (a new garden, another screen) starts over.
  function setKinds(kinds, instant) {
    if (kinds.length < plants.length || plants.some((p, n) => p.f !== kinds[n])) { plants.length = 0; alive.clear(); land.clear(); Object.values(batch).forEach((b) => { b.count = 0; }); }
    const from = plants.length, to = Math.min(MAX, kinds.length), still = instant || reduced, step = Math.min(0.09, 1.6 / Math.max(1, to - from));
    for (let n = from; n < to; n++) { add(kinds[n]); if (!still) { plants[n].born = clock + (n - from) * step; alive.add(n); } place(n, still ? 1 : 0); }
    vis = to; stalks.count = to; leaves.count = to * 2; [stalks, leaves, ...Object.values(batch)].forEach((b) => { b.visible = b.count > 0; }); renderer.shadowMap.needsUpdate = true; flush();
  }
  // Shows only the first n flowers. Nothing is planted again, so none of them moves.
  function show(n) {
    n = Math.max(0, Math.min(plants.length, Math.round(n))); if (n === vis) return;
    for (let i = Math.min(n, vis); i < Math.max(n, vis); i++) { alive.delete(i); place(i, i < n ? 1 : 0); }
    vis = n; renderer.shadowMap.needsUpdate = true; flush();
  }
  let clock = 0;

  let yaw = opt.yaw ?? 0, vel = 0, drag = null, calm = 0, calmTo = 0, raf = 0, last = 0, seen = true, dead = false, W = 0, H = 0;
  const ease = (x) => { x = Math.min(1, Math.max(0, x)); const c = 1.35; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
  function size() { const [w, h] = opt.size || [canvas.clientWidth, canvas.clientHeight]; if (w && h && (w !== W || h !== H)) { W = w; H = h; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); } }
  // Puts the camera in its place: look is the angle, fill how full the garden is.
  function aim(look, fill) {
    const d = (opt.hw || 1.95) * (1 - calm * 0.1) / (0.325 * Math.min(1.15, cam.aspect)), y = (opt.y || 1.9) + fill * 1.25 - calm * 0.25;
    cam.position.set(Math.sin(look) * d, y, Math.cos(look) * d); cam.rotation.set(0, 0, 0); cam.rotation.order = 'YXZ'; cam.rotation.y = look; cam.rotation.x = -(opt.pitch ?? 0.1) - fill * 0.1 + calm * 0.02;
    scene.fog.near = d + (opt.clear ? 9 : 1.5); scene.fog.far = d + (opt.clear ? 40 : 14);
  }
  function draw(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016), t = now / 1000; last = now; size();
    calm += (calmTo - calm) * Math.min(1, dt * 1.6);
    if (drag === null) { yaw += vel; vel *= 0.94; } yaw = Math.max(-0.55, Math.min(0.55, yaw));
    const look = yaw + (reduced ? 0 : Math.sin(t * 0.16) * SWAY);
    shown += (Math.sqrt(vis / MAX) - shown) * (reduced ? 1 : Math.min(1, dt * 1.5)); aim(look, shown);
    clock += dt; uT.value = reduced ? 0 : t;
    if (alive.size) { alive.forEach((n) => { const k = (clock - plants[n].born) / 1.1; place(n, k <= 0 ? 0 : ease(k)); if (k >= 1) alive.delete(n); }); flush(); renderer.shadowMap.needsUpdate = true; }
    renderer.render(scene, cam);
    if (opt.onFrame) { opt.onFrame(); opt.onFrame = null; }
  }
  function loop(now) { if (dead) return; raf = 0; draw(now); if (seen && !reduced) raf = requestAnimationFrame(loop); }
  const kick = () => { if (!raf && !dead) raf = requestAnimationFrame(loop); };
  const bed = opt.kinds || []; for (let n = 10; n < bed.length; n += 10) { setKinds(bed.slice(0, n), true); yield; }
  setKinds(bed, true); yield; size(); if (renderer.getContext().getExtension('KHR_parallel_shader_compile')) yield renderer.compileAsync(scene, cam); else { renderer.compile(scene, cam); yield; }
  // The first picture sends every shape to the graphics card. Sent a few at a time, unseen and very small, it never holds the page for long.
  const all = world.children.filter((o) => o.visible), few = (n) => all.filter((_, i) => i >= n * WARM && i < (n + 1) * WARM), view = canvas.style.visibility;
  canvas.style.visibility = 'hidden'; all.forEach((o) => { o.visible = false; }); renderer.setViewport(0, 0, 8, 8); shown = Math.sqrt(vis / MAX); aim(0, shown);
  for (let n = 0; n * WARM < all.length; n++) { few(n).forEach((o) => { o.visible = true; }); renderer.shadowMap.needsUpdate = true; renderer.render(scene, cam); few(n).forEach((o) => { o.visible = false; }); yield; }
  all.forEach((o) => { o.visible = true; }); renderer.setViewport(0, 0, W, H); renderer.shadowMap.needsUpdate = true; canvas.style.visibility = view;
  const io = new IntersectionObserver((e) => { seen = e[0].isIntersecting; if (seen) kick(); }); io.observe(canvas);
  const ro = new ResizeObserver(() => kick()); if (!opt.still) ro.observe(canvas); // with reduced motion nothing else would redraw a stretched picture
  canvas.style.touchAction = 'pan-y';
  const dn = (e) => { drag = e.clientX; vel = 0; try { canvas.setPointerCapture(e.pointerId); } catch (_) {} }, mv = (e) => { if (drag === null) return; const dx = (e.clientX - drag) * 0.008; yaw -= dx * 0.6; vel = -dx * 0.25; drag = e.clientX; kick(); }, up = () => { drag = null; if (reduced) vel = 0; };
  canvas.addEventListener('pointerdown', dn); canvas.addEventListener('pointermove', mv); canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  if (!opt.still) kick();
  // For checks in the browser. seen: flowers showing whose head is in the frame and not covered. at: where each one stands.
  function info() {
    const up = plants.slice(0, vis), ratio = (W || vw) / (H || vh), e = eye(opt, Math.sqrt(vis / MAX), ratio), boxes = opt.avoid?.() || [];
    return { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, slots: land.slots.length, kinds: FLOWERS.map((_, f) => up.filter((p) => p.f === f).length), seen: up.filter((p) => clear(headAt(p, p.f, e, ratio), boxes)).length, at: up.map((p) => [p.x, p.z]) };
  }
  whole = true;
  return {
    canvas, grow(kinds, instant) { setKinds(kinds, instant); kick(); }, show(n) { show(n); kick(); }, info, calm(v) { calmTo = v ? 1 : 0; if (reduced) calm = calmTo; kick(); }, turn(a) { yaw += a; kick(); }, draw,
    dispose() { dead = true; cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); undo.reverse().forEach((f) => f()); },
  };
  } finally { if (!whole) undo.reverse().forEach((f) => f()); }
}
