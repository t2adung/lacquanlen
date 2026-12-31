<script setup>
// A few small things float across once when a screen opens. Decoration only: never takes a press, gone in about three seconds, never shown with reduced motion.
const props = defineProps({ kind: String }); // petal: falls; heart, leaf: rises
const colors = { petal: ['#f6c9c3', '#cfc4e8', '#fbe3a8', '#f3bdb5'], heart: ['#f0a79c', '#f3b9ae', '#e9a9bd'], leaf: ['#a8cfa0', '#7fb37c', '#cfe0a8'] }[props.kind];
const path = { petal: 'M12 1c8 7 8 15 0 22C4 16 4 8 12 1z', heart: 'M12 21C5 15.500 1 11.800 1 7a6 6 0 0 1 11-3.300A6 6 0 0 1 23 7c0 4.800-4 8.500-11 14z', leaf: 'M3 21C2 9 9 3 21 3c0 12-6 19-18 18z' }[props.kind];
const bits = Array.from({ length: 9 }, (_, i) => ({ left: `${5 + (i * 41) % 90}%`, '--s': `${14 + (i * 5) % 12}px`, '--d': `${((i * 7) % 9) * 0.09}s`, '--dx': `${((i * 37) % 80) - 40}px`, '--r': `${((i * 97) % 300) - 150}deg`, fill: colors[i % colors.length] }));
</script>
<template><div class="drift" :class="{ fall: kind === 'petal' }" aria-hidden="true"><svg v-for="(b, i) in bits" :key="i" viewBox="0 0 24 24" :style="b"><path :d="path" /></svg></div></template>
