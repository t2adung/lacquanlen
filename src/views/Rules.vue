<script setup>import { lists } from '../i18n/index.js'; import TopBar from '../components/TopBar.vue';</script>
<template><div class="page slim read"><TopBar :title="$t('rules')" back="me" /><section v-for="[a, b] in lists.rules" :key="a" class="rule"><h2>{{ a }}</h2><p>{{ b }}</p></section></div></template>
