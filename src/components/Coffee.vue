<script setup>
import { toast } from '../store.js'; import qr from '../assets/coffee-qr.png?no-inline';
import Sheet from './Sheet.vue';
defineEmits(['close']);
// A gift, nothing more: it gives no seeds and opens nothing. The code holds the owner's own VietQR, with no amount in it.
</script>
<template><Sheet class="coffee" :label="$t('coffee')" @close="$emit('close')"><h2>{{ $t('coffee') }}</h2><p>{{ $t('coffeeText') }}</p><img :src="qr" :alt="$t('coffeeQr')" width="240" height="240"><p>{{ $t('coffeeHow') }}</p><p class="fine">{{ $t('coffeeCheck') }}</p><div class="stack"><a class="pri" :href="qr" download="lac-quan-len-vietqr.png" @click="toast($t('saving'))">{{ $t('coffeeSave') }}</a><button class="plain" @click="$emit('close')">{{ $t('close') }}</button></div></Sheet></template>
