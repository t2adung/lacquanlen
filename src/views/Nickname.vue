<script>
const tag = String(1000 + Math.floor(Math.random() * 9000)); // the same digits for the whole visit, so the suggested nickname does not jump about
</script>
<script setup>
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { store, ui, start, go } from '../store.js'; import { checkName, checkNickname, makeNick } from '../services/nickname.js'; import { lists } from '../i18n/index.js';
import LogoMark from '../components/LogoMark.vue'; import LangSwitch from '../components/LangSwitch.vue'; import TopBar from '../components/TopBar.vue'; import phone from '../assets/garden-phone.webp'; import web from '../assets/garden-web.webp';
const { t } = useI18n(), first = !store.ready, name = ref(first ? ui.draft.name : store.name), nick = ref(first ? ui.draft.nick : store.nick), n = ref(Math.floor(Math.random() * 8));
const badName = computed(() => checkName(name.value)), badNick = computed(() => checkNickname(nick.value));
const red = (bad) => bad === 'contact' || bad === 'word';
const nameSay = computed(() => (name.value && badName.value ? t({ contact: 'nickContact', word: 'nickWord' }[badName.value] || 'nameHint') : ''));
const nickSay = computed(() => t({ '': 'nickLocal', contact: 'nickContact', word: 'nickWord' }[badNick.value] || 'nickHint'));
const ok = computed(() => !badName.value && !badNick.value);
// The first time, the nickname follows the name until the visitor types one. Emptying the field hands it back.
const own = ref(!first || ui.draft.own);
const follow = () => { if (!own.value) nick.value = name.value.trim() ? makeNick(name.value, tag) : ''; };
watch(name, follow);
if (first) watch([name, nick, own], () => { Object.assign(ui.draft, { name: name.value, nick: nick.value, own: own.value }); }); // in memory only, for a look at the privacy page and back
function typed(e) { if (first) own.value = !!e.target.value.trim(); }
function suggest() { const l = lists.value.names; name.value = l[n.value++ % l.length]; }
function save() { if (ok.value) { start(name.value, nick.value); go(first ? 'home' : 'me'); } }
</script>
<template>
  <div class="hello" :class="{ first }">
    <div v-if="first" class="cover"><picture><source media="(min-width:600px)" :srcset="web"><img :src="phone" alt=""></picture><div class="frame"><div class="brand"><LogoMark /></div><LangSwitch short /></div></div>
    <div class="page slim read"><TopBar v-if="!first" :title="$t('names')" back="me" />
      <form class="col" @submit.prevent="save">
        <template v-if="first"><h1>{{ $t('callYou') }}</h1><p>{{ $t('noAccount') }}</p></template>
        <label for="ten">{{ $t('showName') }} <span>{{ $t('showNote') }}</span></label><div class="field"><input id="ten" v-model="name" maxlength="60" autocomplete="off" :placeholder="$t('namePh')" aria-describedby="ten-loi" :aria-invalid="!!nameSay"><button class="sec" type="button" @click="suggest">{{ $t('suggest') }}</button></div>
        <small id="ten-loi" aria-live="polite" :class="{ red: red(badName) }">{{ nameSay }}</small>
        <label for="nick">{{ $t('nickname') }} <span>{{ $t('nickNote') }}</span></label><div class="at"><i aria-hidden="true">@</i><input id="nick" v-model="nick" maxlength="21" autocomplete="off" autocapitalize="none" spellcheck="false" :placeholder="$t('nickPh')" aria-describedby="nick-loi" :aria-invalid="!!(nick && badNick)" @input="typed" @blur="follow"></div>
        <small id="nick-loi" aria-live="polite" :class="{ red: red(badNick) }">{{ nickSay }}</small>
        <button class="pri" type="submit" data-main :disabled="!ok">{{ $t(first ? 'begin' : 'save') }}</button>
      </form>
      <template v-if="first"><p class="fine">{{ $t('startNote') }}</p><button class="link quiet" @click="go('privacy')">{{ $t('privacy') }}</button></template>
    </div>
  </div>
</template>
