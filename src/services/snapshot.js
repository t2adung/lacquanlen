// A picture of a garden, drawn when somebody looks at it. Kept in memory for this visit only, never written to disk.
const kept = new Map();
let line = Promise.resolve(); // one picture at a time

// The picture to share has a logo and a sentence in its sky, so its clouds hang lower: [x, y, z, size]. The camera looks further down on a full garden, which lifts them.
const lower = (n) => { const down = 1.4 * Math.sqrt(n / 1000); return [[0.5, 3.1 - down, -20, 0.42], [-4.7, 3.5 - down, -22, 0.36]]; };

async function draw(kinds, w, h, look, yaw) {
  const { mount, LOOKS } = await import('./gardenField.js');
  const scene = await mount(document.createElement('canvas'), { ...LOOKS[look], ...(look === 'garden' && { clouds: lower(kinds.length) }), kinds, yaw, size: [w, h], ratio: 1, still: true });
  try {
    scene.draw(performance.now());
    const out = document.createElement('canvas'), c = out.getContext('2d'); Object.assign(out, { width: w, height: h });
    const sky = c.createLinearGradient(0, 0, 0, h); [[0, '#74bff0'], [0.4, '#aedbf6'], [0.66, '#e0f2fb']].forEach((s) => sky.addColorStop(...s)); // --sky-bg
    c.fillStyle = sky; c.fillRect(0, 0, w, h); c.drawImage(scene.canvas, 0, 0, w, h);
    return await new Promise((ok, no) => { out.toBlob((b) => (b ? ok(b) : no(new Error('no picture'))), 'image/webp', 0.86); });
  } finally { scene.dispose(); }
}
// kinds: the shape of each flower, in planting order (modelOf in flowers.js). look: one of LOOKS in gardenField.js. Gives a webp Blob; a browser that cannot write webp gives png. yaw: how far the camera is turned. keep: false for a garden nobody will ask for again.
export function snapshot(kinds, { w = 960, h = 600, look = 'photo', yaw = 0, keep = true } = {}) {
  const key = `${look}:${w}x${h}:${kinds.join()}:${yaw}`;
  if (!kept.has(key)) {
    const p = line.then(() => draw(kinds, w, h, look, yaw)); line = p.catch(() => {});
    if (!keep) return p;
    kept.set(key, p); p.catch(() => kept.delete(key));
  }
  return kept.get(key);
}
