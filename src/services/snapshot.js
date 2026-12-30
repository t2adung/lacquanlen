// A picture of a garden, drawn when somebody looks at it. Kept in memory for this visit only, never written to disk.
const kept = new Map();
let line = Promise.resolve(); // one picture at a time

async function draw(kinds, w, h) {
  const { mount, LOOKS } = await import('./gardenField.js');
  const scene = mount(document.createElement('canvas'), { ...LOOKS.photo, kinds, size: [w, h], ratio: 1, still: true });
  try {
    scene.draw(performance.now());
    const out = document.createElement('canvas'), c = out.getContext('2d'); Object.assign(out, { width: w, height: h });
    const sky = c.createLinearGradient(0, 0, 0, h); [[0, '#74bff0'], [0.4, '#aedbf6'], [0.66, '#e0f2fb']].forEach((s) => sky.addColorStop(...s)); // --sky-bg
    c.fillStyle = sky; c.fillRect(0, 0, w, h); c.drawImage(scene.canvas, 0, 0, w, h);
    return await new Promise((ok, no) => { out.toBlob((b) => (b ? ok(b) : no(new Error('no picture'))), 'image/webp', 0.86); });
  } finally { scene.dispose(); }
}
// kinds: the shape of each flower, in planting order (modelOf in flowers.js). Gives a webp Blob; a browser that cannot write webp gives png.
export function snapshot(kinds, { w = 960, h = 600 } = {}) {
  const key = `${w}x${h}:${kinds.join()}`;
  if (!kept.has(key)) {
    const p = line.then(() => draw(kinds, w, h)); line = p.catch(() => {});
    kept.set(key, p); p.catch(() => kept.delete(key));
  }
  return kept.get(key);
}
