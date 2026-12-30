<script setup>
import { onMounted, onUnmounted, ref, watch } from 'vue';
import { store, ui } from '../store.js';
import still from '../assets/garden-home.webp';
// One canvas shared by the home and garden screens, so the scene is built only once.
const props = defineProps({ mode: String });
const canvas = ref(null), ready = ref(false), failed = ref(false);
let scene = null, gone = false, total = 34;
const count = () => (props.mode === 'home' ? total : store.planted), rare = () => (props.mode === 'home' ? [false, false, false, false] : [...store.rare]);
onMounted(async () => {
  try {
    const { mount, PATCHES } = await import('../services/garden3d.js');
    if (gone) return;
    total = PATCHES;
    scene = mount(canvas.value, { count: count(), rare: rare(), pitch: props.mode === 'home' ? 0.08 : 0.12, onFrame: () => { ready.value = true; } });
  } catch { failed.value = true; }
});
onUnmounted(() => { gone = true; scene?.dispose(); });
watch(() => props.mode, (m) => { if (!scene) return; scene.grow(count(), true); scene.rare(rare()); scene.pitch(m === 'home' ? 0.08 : 0.12); });
watch(() => store.planted, (n, o) => { if (!scene || props.mode !== 'garden') return; if (n > total && n > o) scene.regrow(); else scene.grow(n); });
watch(() => ui.calm, (v) => scene?.calm(v));
const turn = (e) => { const d = { ArrowLeft: -0.2, ArrowRight: 0.2 }[e.key]; if (d) { e.preventDefault(); scene?.turn(d); } };
</script>
<template>
  <div class="scene" :style="{ bottom: `${ui.sceneBottom}px` }">
    <img v-if="!ready" :src="still" alt="" class="still" :class="{ dim: mode === 'garden' && !failed }">
    <canvas v-show="!failed" ref="canvas" :class="{ on: ready }" :tabindex="mode === 'garden' ? 0 : -1" :aria-label="$t('sceneLabel')" @keydown="turn" />
  </div>
</template>
