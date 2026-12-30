<script setup>
import { onMounted, onUnmounted, ref, watch } from 'vue';
import { store, ui } from '../store.js'; import { modelOf } from '../services/flowers.js';
import still from '../assets/garden-home.webp';
// One canvas shared by the home and garden screens, so the scene is built only once.
const props = defineProps({ mode: String });
const canvas = ref(null), ready = ref(false), failed = ref(false);
let scene = null, gone = false;
// The home screen shows a fixed, decorative garden of 34 flowers, not the visitor's own.
const show = Array.from({ length: 34 }, (_, i) => (i * 7) % 10), kinds = () => (props.mode === 'home' ? show : store.bed.map(modelOf));
onMounted(async () => {
  try {
    const { mount } = await import('../services/gardenField.js');
    if (gone) return;
    scene = mount(canvas.value, { kinds: kinds(), clear: true, trees: 0.85, hw: canvas.value.clientWidth < 700 ? 1.6 : 1.95, onFrame: () => { ready.value = true; } });
    canvas.value.__garden = scene; // for checks in the browser: counts only, nothing the visitor typed
  } catch { failed.value = true; }
});
onUnmounted(() => { gone = true; scene?.dispose(); });
watch(() => props.mode, () => scene?.grow(kinds(), true));
watch(() => store.bed.length, () => { if (props.mode === 'garden') scene?.grow(kinds()); });
watch(() => ui.calm, (v) => scene?.calm(v));
const turn = (e) => { const d = { ArrowLeft: -0.2, ArrowRight: 0.2 }[e.key]; if (d) { e.preventDefault(); scene?.turn(d); } };
</script>
<template>
  <div class="scene" :style="{ bottom: `${ui.sceneBottom}px` }">
    <img v-if="!ready" :src="still" alt="" class="still" :class="{ dim: mode === 'garden' && !failed }">
    <canvas v-show="!failed" ref="canvas" :class="{ on: ready }" :tabindex="mode === 'garden' ? 0 : -1" :aria-label="$t('sceneLabel')" @keydown="turn" />
  </div>
</template>
