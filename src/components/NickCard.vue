<script setup>import { store } from '../store.js';</script>
<template><div class="box nick"><div><span>{{ $t('yourNick') }}</span><strong>{{ store.nick }} <i>#{{ store.tag }}</i></strong></div><slot /></div></template>
