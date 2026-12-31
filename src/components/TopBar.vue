<script setup>
import { store, go } from '../store.js';
import Icon from './Icon.vue'; import Seed from './Seed.vue'; import LogoMark from './LogoMark.vue';
defineProps({ title: String, back: [String, Function], seeds: Boolean, logo: Boolean }); // logo: the screens of an activity, not the settings
</script>
<template>
  <header class="topbar" :class="{ named: logo }">
    <button v-if="back" class="round" :aria-label="$t('back')" @click="typeof back === 'function' ? back() : go(back)"><Icon name="back" /></button>
    <LogoMark v-if="logo" class="mini" />
    <h1><slot name="title">{{ title }}</slot></h1>
    <slot />
    <button v-if="seeds" class="pill" :aria-label="$t('seedsN', { n: $n(store.wallet.seeds) }, store.wallet.seeds)" @click="go('seeds')"><Seed />{{ $t('seedsShort', { n: $n(store.wallet.seeds) }, store.wallet.seeds) }}</button>
  </header>
</template>
