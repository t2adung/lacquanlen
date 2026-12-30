<script setup>
import { store, go } from '../store.js';
import Icon from './Icon.vue'; import Seed from './Seed.vue';
defineProps({ title: String, back: String, seeds: Boolean });
</script>
<template>
  <header class="topbar">
    <button v-if="back" class="round" :aria-label="$t('back')" @click="go(back)"><Icon name="back" /></button>
    <h1>{{ title }}</h1>
    <slot />
    <button v-if="seeds" class="pill" :aria-label="$t('seedsN', { n: store.wallet.seeds })" @click="go('seeds')"><Seed />{{ store.wallet.seeds }}</button>
  </header>
</template>
