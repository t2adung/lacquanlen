<script setup>
import { useI18n } from 'vue-i18n';
import { store, toast } from '../store.js'; import { copyText } from '../services/copy.js';
import TopBar from '../components/TopBar.vue'; import NickCard from '../components/NickCard.vue'; import star from '../assets/star1.webp';
const { t } = useI18n();
async function copy() { toast(t((await copyText(`${store.nick} #${store.tag}`)) ? 'copied' : 'copyFail')); }
</script>
<template><div class="page slim"><TopBar :title="$t('friends')" seeds /><div class="duo tall"><NickCard><button class="pri small copy" @click="copy">{{ $t('copy') }}</button></NickCard><div class="soon"><img :src="star" alt="" width="96" height="96"><h2>{{ $t('friendsTitle') }}</h2><p>{{ $t('friendsText') }}</p><p>{{ $t('friendsKeep') }}</p></div></div></div></template>
