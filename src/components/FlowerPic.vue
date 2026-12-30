<script>
import { modelOf } from '../services/flowers.js';
const tint = ['#dcebd9', '#efebf7', '#f8e9ec', '#fbeae1', '#e6eff5', '#fbf3dc', '#e8f0e7', '#e3edf4', '#eaf1e6', '#f1ecf8'];
export const tintOf = (id) => tint[modelOf(id)];
</script>
<script setup>
defineProps({ id: String });
const pics = Object.values(import.meta.glob('../assets/flowers/*.webp', { eager: true, import: 'default' }));
</script>
<template><img :src="pics[modelOf(id)]" alt="" class="fpic"></template>
