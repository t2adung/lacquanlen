<script setup>
import { petals, PETAL, CORE } from '../services/logo.js';
defineProps({ x: Number, y: Number, r: Number, pet: { type: String, default: PETAL }, core: { type: String, default: CORE } });
</script>
<template><g><circle v-for="(c, i) in petals(x, y, r)" :key="i" v-bind="c" :fill="pet" /><circle :cx="x" :cy="y" :r="r * 0.36" :fill="core" /></g></template>
