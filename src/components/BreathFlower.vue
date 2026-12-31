<script setup>
defineProps({ open: { type: Number, default: 1 } }); // 0 to 1. Drawn still with reduced motion, see care.css
const petals = Array.from({ length: 8 }, (_, i) => [i * 45, i % 2 ? '#f6c9c3' : '#cfc4e8']);
</script>
<template>
  <div class="breath"><svg viewBox="-150 -150 300 300" aria-hidden="true"><circle r="146" fill="none" stroke="#fff" stroke-width="2" /><g class="petals" :style="{ '--open': 0.62 + open * 0.38 }"><ellipse v-for="[a, c] in petals" :key="a" cy="-74" rx="37" ry="62" :fill="c" opacity=".78" :transform="`rotate(${a})`" /></g><circle r="82" fill="#fffaf0" /></svg><div class="word"><slot /></div></div>
</template>
