<script setup>import { store } from '../store.js'; import { lists } from '../i18n/lists.js'; import TopBar from '../components/TopBar.vue';</script>
<template><div class="page slim read"><TopBar :title="$t('rules')" back="me" /><section v-for="[a, b] in lists[store.lang].rules" :key="a" class="rule"><h2>{{ a }}</h2><p>{{ b }}</p></section></div></template>
