<script setup>
import { modelOf } from '../services/flowers.js';
defineProps({ id: String });
const pics = Object.values(import.meta.glob('../assets/flowers/*.webp', { eager: true, import: 'default' }));
</script>
<template><img :src="pics[modelOf(id)]" alt="" class="fpic"></template>
