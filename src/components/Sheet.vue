<script setup>
import { onMounted, onUnmounted, ref } from 'vue';
defineProps({ label: String, center: Boolean });
const emit = defineEmits(['close']);
const box = ref(null), before = document.activeElement;
const key = (e) => {
  if (e.key === 'Escape') emit('close');
  if (e.key !== 'Tab') return;
  const f = [...box.value.querySelectorAll('button:not(:disabled),a[href],input')]; if (!f.length) return;
  const i = f.indexOf(document.activeElement);
  if (e.shiftKey ? i <= 0 : i === f.length - 1) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); }
};
onMounted(() => { addEventListener('keydown', key); box.value.focus(); });
onUnmounted(() => { removeEventListener('keydown', key); before?.focus?.(); });
</script>
<template><div class="scrim" :class="{ center }" @click.self="emit('close')"><div ref="box" class="sheet" role="dialog" aria-modal="true" :aria-label="label" tabindex="-1"><slot /></div></div></template>
