<script setup>
// Somebody else's garden. GardenScene.vue always draws store.bed; once it takes the flowers as a prop, this file can go.
import { onMounted, onUnmounted, ref } from 'vue';
import { modelOf } from '../services/flowers.js';
const props = defineProps({ bed: Array, over: { type: Array, default: () => [] }, label: String });
const canvas = ref(null), ready = ref(false), failed = ref(false), run = ref(0), web = () => innerWidth >= 900;
let scene = null, gone = false, width = 0, timer = 0;
function avoid() {
  const c = canvas.value.getBoundingClientRect(), gap = 16;
  return props.over.filter(Boolean).map((el) => el.getBoundingClientRect()).filter((p) => p.top < c.bottom - 1).map((p) => ({ l: (p.left - gap - c.left) / c.width, r: (p.right + gap - c.left) / c.width, t: (p.top - gap - c.top) / c.height, b: (p.bottom + gap - c.top) / c.height }));
}
async function build() {
  const me = ++run.value, old = () => gone || me !== run.value; ready.value = false; failed.value = false; width = innerWidth;
  try {
    const { mount, LOOKS } = await import('../services/gardenField.js');
    await new Promise(requestAnimationFrame); if (old()) return;
    const made = await mount(canvas.value, { ...LOOKS[web() ? 'web' : 'garden'], kinds: props.bed.map(modelOf), avoid, onFrame: () => { ready.value = true; } }, old);
    if (old()) { made?.dispose(); return; }
    scene = made; canvas.value.__garden = scene; // for checks in the browser: counts and places only
  } catch { if (!old()) failed.value = true; }
}
const drop = () => { scene?.dispose(); scene = null; };
function resized() { clearTimeout(timer); timer = setTimeout(() => { if (Math.abs(innerWidth - width) > width * 0.1 || web() !== width >= 900) { drop(); build(); } }, 250); }
onMounted(() => { addEventListener('resize', resized); build(); });
onUnmounted(() => { gone = true; clearTimeout(timer); removeEventListener('resize', resized); drop(); });
const turn = (e) => { const d = { ArrowLeft: -0.2, ArrowRight: 0.2 }[e.key]; if (d) { e.preventDefault(); scene?.turn(d); } };
</script>
<template><div class="scene"><canvas v-show="!failed" :key="run" ref="canvas" :class="{ on: ready }" tabindex="0" :aria-label="label" @keydown="turn" /></div></template>
