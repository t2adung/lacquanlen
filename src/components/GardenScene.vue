<script setup>
import { nextTick, onMounted, onUnmounted, ref, watch } from 'vue';
import { store, ui } from '../store.js'; import { modelOf } from '../services/flowers.js';
// look: 'garden' or 'gaze'. over: elements lying on top of the scene, flowers grow clear of them. show: only the first n flowers.
const props = defineProps({ look: { type: String, default: 'garden' }, over: { type: Array, default: () => [] }, show: Number });
const canvas = ref(null), ready = ref(false), failed = ref(false), run = ref(0);
let scene = null, gone = false, width = 0, timer = 0;
const kinds = () => store.bed.map(modelOf), web = (w) => w >= 900;
function avoid() {
  const c = canvas.value.getBoundingClientRect(), gap = 16;
  return props.over.filter(Boolean).map((el) => el.getBoundingClientRect()).filter((p) => p.top < c.bottom - 1) // on a phone the garden panel sits below the scene
    .map((p) => ({ l: (p.left - gap - c.left) / c.width, r: (p.right + gap - c.left) / c.width, t: (p.top - gap - c.top) / c.height, b: (p.bottom + gap - c.top) / c.height }));
}
// Each build gets a fresh canvas and waits for the layout to settle, because the size decides where flowers stand.
async function build() {
  const me = ++run.value; ready.value = false; width = innerWidth;
  try {
    const { mount, LOOKS } = await import('../services/gardenField.js');
    await nextTick(); await Promise.race([document.fonts.ready, new Promise((ok) => setTimeout(ok, 3000))]); // a late font can wrap the panel and move its edge
    await new Promise(requestAnimationFrame);
    if (gone || me !== run.value) return;
    scene = mount(canvas.value, { ...LOOKS[web(innerWidth) ? 'web' : props.look], kinds: kinds(), avoid: avoid(), onFrame: () => { ready.value = true; } });
    if (props.show !== undefined) scene.show(props.show);
    if (ui.calm) scene.calm(true);
    canvas.value.__garden = scene; // for checks in the browser: counts and places only, nothing the visitor typed
  } catch { failed.value = true; }
}
const drop = () => { scene?.dispose(); scene = null; };
// Only a new width builds again. A new height (keyboard, address bar, resting) keeps every flower where it is.
function resized() {
  clearTimeout(timer);
  if (Math.abs(innerWidth - width) > width * 0.1 || web(innerWidth) !== web(width)) timer = setTimeout(() => { drop(); failed.value = false; build(); }, 250);
}
onMounted(() => { addEventListener('resize', resized); build(); });
onUnmounted(() => { gone = true; clearTimeout(timer); removeEventListener('resize', resized); drop(); });
watch(() => store.bed.length, () => { scene?.grow(kinds()); if (props.show !== undefined) scene?.show(props.show); });
watch(() => props.show, (n) => { if (n !== undefined) scene?.show(n); });
watch(() => ui.calm, (v) => scene?.calm(v));
const turn = (e) => { const d = { ArrowLeft: -0.2, ArrowRight: 0.2 }[e.key]; if (d) { e.preventDefault(); scene?.turn(d); } };
</script>
<template>
  <div class="scene">
    <canvas v-show="!failed" :key="run" ref="canvas" :class="{ on: ready }" tabindex="0" :aria-label="$t('sceneLabel')" @keydown="turn" />
  </div>
</template>
