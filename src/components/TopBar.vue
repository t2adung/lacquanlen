<script setup>
import { store, go } from '../store.js';
import Icon from './Icon.vue'; import Seed from './Seed.vue';
defineProps({ title: String, back: [String, Function], seeds: Boolean });
</script>
<template>
  <header class="topbar">
    <button v-if="back" class="round" :aria-label="$t('back')" @click="typeof back === 'function' ? back() : go(back)"><Icon name="back" /></button>
    <h1><slot name="title">{{ title }}</slot></h1>
    <slot />
    <button v-if="seeds" class="pill" :aria-label="$t('seedsN', { n: $n(store.wallet.seeds) }, store.wallet.seeds)" @click="go('seeds')"><Seed />{{ $t('seedsShort', { n: $n(store.wallet.seeds) }, store.wallet.seeds) }}</button>
  </header>
</template>
