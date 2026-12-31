<script setup>
import { nextTick, onMounted, onUnmounted, ref, watch } from 'vue';
import { store, ui } from '../store.js'; import { modelOf } from '../services/flowers.js';
// look: 'garden' or 'gaze'. over: elements lying on top of the scene, measured for checks only. show: only the first n flowers. bed and label: a friend's garden instead of one's own.
const props = defineProps({ look: { type: String, default: 'garden' }, over: { type: Array, default: () => [] }, show: Number, bed: Array, label: String });
const canvas = ref(null), ready = ref(false), failed = ref(false), run = ref(0);
let scene = null, gone = false, width = 0, timer = 0;
const kinds = () => (props.bed || store.bed).map(modelOf), web = (w) => w >= 900;
function avoid() {
  const c = canvas.value.getBoundingClientRect(), gap = 16;
  return props.over.filter(Boolean).map((el) => el.getBoundingClientRect()).filter((p) => p.top < c.bottom - 1) // on a phone the garden panel sits below the scene
    .map((p) => ({ l: (p.left - gap - c.left) / c.width, r: (p.right + gap - c.left) / c.width, t: (p.top - gap - c.top) / c.height, b: (p.bottom + gap - c.top) / c.height }));
}
// Each build gets a fresh canvas and waits for the layout to settle. The window decides only the kind of frame; flowers stand in the same places at every size of that kind.
async function build() {
  const me = ++run.value; ready.value = false; width = innerWidth;
  try {
    const { mount, LOOKS } = await import('../services/gardenField.js');
    await nextTick(); await new Promise(requestAnimationFrame);
    if (gone || me !== run.value) return;
    const made = await mount(canvas.value, { ...LOOKS[web(innerWidth) ? { garden: 'web', gaze: 'gazeWeb' }[props.look] : props.look], kinds: kinds(), avoid, onFrame: () => { ready.value = true; } }, () => gone || me !== run.value);
    if (!made) return; // left, or the window changed, while it was being built
    scene = made; scene.grow(kinds()); // a flower may have been planted meanwhile
    if (props.show !== undefined) scene.show(props.show);
    if (ui.calm) scene.calm(true);
    canvas.value.__garden = scene; // for checks in the browser: counts and places only, nothing the visitor typed
  } catch { if (!gone && me === run.value) failed.value = true; }
}
const drop = () => { scene?.dispose(); scene = null; };
// Only a new width builds again, to spread the grass over the new view. A new height (keyboard, address bar, resting) just moves the camera.
function resized() {
  clearTimeout(timer);
  if (Math.abs(innerWidth - width) > width * 0.1 || web(innerWidth) !== web(width)) timer = setTimeout(() => { run.value += 1; drop(); failed.value = false; build(); }, 250);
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
    <canvas v-show="!failed" :key="run" ref="canvas" :class="{ on: ready }" tabindex="0" :aria-label="label || $t('sceneLabel')" @keydown="turn" />
  </div>
</template>
