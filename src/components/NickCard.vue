<script setup>import { store } from '../store.js'; defineProps({ title: String });</script>
<template><div class="box nick"><div><span>{{ title || $t('names') }}</span><strong>{{ store.name }}</strong><small>@{{ store.nick }}</small></div><slot /></div></template>
