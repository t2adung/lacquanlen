<script setup>
import { onMounted, onUnmounted, ref, watch } from 'vue';
import { store, ui } from '../store.js'; import { modelOf } from '../services/flowers.js';
const canvas = ref(null), ready = ref(false), failed = ref(false);
let scene = null, gone = false;
const kinds = () => store.bed.map(modelOf);
onMounted(async () => {
  try {
    const { mount } = await import('../services/gardenField.js');
    if (gone) return;
    scene = mount(canvas.value, { kinds: kinds(), clear: true, trees: 0.85, hw: canvas.value.clientWidth < 700 ? 1.6 : 1.95, onFrame: () => { ready.value = true; } });
    canvas.value.__garden = scene; // for checks in the browser: counts only, nothing the visitor typed
  } catch { failed.value = true; }
});
onUnmounted(() => { gone = true; scene?.dispose(); });
watch(() => store.bed.length, () => { scene?.grow(kinds()); });
watch(() => ui.calm, (v) => scene?.calm(v));
const turn = (e) => { const d = { ArrowLeft: -0.2, ArrowRight: 0.2 }[e.key]; if (d) { e.preventDefault(); scene?.turn(d); } };
</script>
<template>
  <div class="scene">
    <canvas v-show="!failed" ref="canvas" :class="{ on: ready }" tabindex="0" :aria-label="$t('sceneLabel')" @keydown="turn" />
  </div>
</template>
