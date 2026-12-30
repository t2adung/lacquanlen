<script setup>
const p = defineProps({ x: Number, y: Number, r: Number, pet: { type: String, default: '#ee8f78' }, core: { type: String, default: '#f5cf6b' } });
const petals = [0, 1, 2, 3, 4].map((k) => ({ cx: p.x + p.r * 0.62 * Math.sin(k * 1.2566 + 0.2), cy: p.y - p.r * 0.62 * Math.cos(k * 1.2566 + 0.2) }));
</script>
<template><g><circle v-for="(c, i) in petals" :key="i" v-bind="c" :r="r * 0.47" :fill="pet" /><circle :cx="x" :cy="y" :r="r * 0.36" :fill="core" /></g></template>
