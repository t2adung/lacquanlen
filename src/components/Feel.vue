<script setup>
// kind: 'joy' (stars and paper bits) or 'care' (a warm light and slow hearts). Decoration only: it never takes a press, and stays invisible with reduced motion.
const props = defineProps({ kind: String });
const joy = ['#f3c1ba', '#f5cf6b', '#b9d4e6', '#cfc4e8', '#a8cfa0', '#ee8f78'], care = ['#ee9f94', '#f3b9ae', '#e9a9bd'];
const bits = props.kind === 'joy'
  ? Array.from({ length: 34 }, (_, i) => { const a = i / 34 * 6.283, d = 90 + (i * 53) % 130; return { k: i, class: i % 3 ? 'dot' : 'star', style: { '--dx': `${Math.cos(a) * d * 1.2}px`, '--dy': `${Math.sin(a) * d - 60}px`, '--r': `${(i * 97) % 360}deg`, '--s': `${i % 3 ? 9 + (i % 4) * 2 : 20 + (i % 4) * 4}px`, '--d': `${(i % 5) * 0.03}s`, '--c': joy[i % 6] } }; })
  : Array.from({ length: 9 }, (_, i) => ({ k: i, class: 'heart', style: { '--x': `${12 + (i * 37) % 76}%`, '--dx': `${((i * 29) % 50) - 25}px`, '--s': `${18 + (i % 4) * 7}px`, '--d': `${i * 0.16}s`, '--c': care[i % 3] } }));
</script>
<template><Teleport to="body"><div class="feel" :class="kind" aria-hidden="true"><i v-for="b in bits" :key="b.k" :class="b.class" :style="b.style"><svg v-if="kind === 'care'" viewBox="0 0 24 22"><path d="M12 21C5 15.500 1 11.800 1 7a6 6 0 0 1 11-3.300A6 6 0 0 1 23 7c0 4.800-4 8.500-11 14z" /></svg></i></div></Teleport></template>
