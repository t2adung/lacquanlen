<script setup>import { store } from '../store.js';</script>
<template><div class="box nick"><div><span>{{ $t('names') }}</span><strong>{{ store.name }}</strong><small>@{{ store.nick }}</small></div><slot /></div></template>
