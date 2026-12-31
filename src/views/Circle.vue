<script setup>
// Friends when this build knows a server: turning them on, the list, and a friend's garden. Fetched by Friends.vue.
import { computed, nextTick, onMounted, ref, shallowRef } from 'vue';
import { useI18n } from 'vue-i18n';
import { store, ui, go, linked, toast } from '../store.js'; import { copyText } from '../services/copy.js'; import { checkNickname, cleanNick } from '../services/nickname.js';
import { answer, block, circle, hide, invite, refresh, setOpen, shaped, turnOn, waiting } from '../services/social.js';
import TopBar from '../components/TopBar.vue'; import NickCard from '../components/NickCard.vue'; import Sheet from '../components/Sheet.vue'; import Visit from './Visit.vue';
const { t } = useI18n();
async function copy() { toast(t((await copyText(`@${store.nick}`)) ? 'copied' : 'copyFail')); }

// What was just said, kept as a function, so it changes with the language.
const line = shallowRef(null), busy = ref(''), nick = ref(store.nick), offers = ref([]), friend = ref(''), sure = ref(''), menu = ref('');
const said = computed(() => line.value?.() || (!circle.net ? t('noNet') : t('bothAgree')));
const say = (key, more) => { line.value = () => t(key, more); };
// Buttons that wait are only marked aria-disabled, because a really disabled one drops the keyboard. When the pressed button is gone,
// the keyboard goes to the same person, then to the row that took its place, then to the invite box. It never leaves a place the visitor chose meanwhile.
const page = ref(null), away = () => [null, document.body].includes(document.activeElement);
const row = (id) => page.value?.querySelector(`[data-id="${id}"]`);
async function keep(id, i = 0) {
  await nextTick(); if (!page.value || !away()) return;
  const rows = page.value.querySelectorAll('.people li');
  ((row(id) || rows[Math.min(i, rows.length - 1)])?.querySelector('button') || page.value.querySelector('#ma,h1'))?.focus();
}
const title = () => { const h = page.value?.querySelector('h1'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } };
const wrong = (r) => ({ slow: 'tooMany', none: 'personGone', full: 'friendsFull' })[r.code] || 'noNet';
// One request at a time from this screen; every button waits for the answer.
async function run(id, job, done) { if (busy.value) return; busy.value = id; const i = circle.people.findIndex((p) => p.id === id); const r = await job(); busy.value = ''; if (!linked() && id !== 'on') { await nextTick(); if (away()) title(); } if (r.code !== 'off' && (linked() || id === 'on')) done(r); if (linked() && id !== 'on') keep(id, Math.max(0, i)); }

const badNick = computed(() => checkNickname(nick.value));
const fresh = () => { line.value = null; offers.value = []; };
const start = () => run('on', () => turnOn(nick.value), (r) => {
  fresh(); if (r.code === 'ok') { nextTick(title); return; }
  offers.value = r.suggest || [];
  say({ taken: r.suggest?.length ? 'taken' : 'takenAll', slow: 'tooMany', net: 'noNet', bad_nick: 'nickWord', bad_name: 'nickWord', store: 'noStore' }[r.code] || 'noNet');
});
// Nothing is sent by the first press: it asks once more, and says so when there is nothing to send.
function send() {
  if (busy.value) return; const n = cleanNick(friend.value);
  if (!shaped(n)) say('inviteHow', { at: '@' });
  else if (n === store.nick) say('inviteSelf');
  else if (waiting.value.includes(n)) say('inviteAgain');
  else if (circle.people.some((p) => p.nickname === n && p.state === 'friends')) say('inviteFriend');
  else { line.value = null; sure.value = n; }
}
function sendIt() {
  const n = sure.value; sure.value = '';
  run('ask', () => invite(n), (r) => { if (r.code === 'ok') { friend.value = ''; say('invited'); } else if (r.code === 'bad_nick') say('inviteHow', { at: '@' }); else say(r.code === 'self' ? 'inviteSelf' : wrong(r)); });
}
const pick = (s) => { nick.value = s; fresh(); page.value.querySelector('[type=submit]').focus(); };
const flip = () => circle.known && run('open', () => setOpen(!circle.open), (r) => { if (r.code !== 'ok') say(wrong(r)); else line.value = null; });
const reply = (p, yes) => run(p.id, () => answer(p.id, yes), (r) => { if (r.code !== 'ok') say(wrong(r)); else if (yes) line.value = null; else say('declined'); });
// A quick second press on ••• must not block anyone: that cannot be undone.
let at = -800;
async function options(p) { if (busy.value) return; menu.value = p.id; at = performance.now(); await nextTick(); row(p.id)?.querySelector('.bar').focus(); }
async function shut(p) { if (busy.value || menu.value !== p.id) return; menu.value = ''; await nextTick(); row(p.id)?.querySelector('.dots').focus(); }
const unlist = (n) => { const i = circle.people.length + waiting.value.indexOf(n); hide(n); keep('', i); };
const bar = (p) => { if (performance.now() - at < 800) return; run(p.id, () => block(p.id), (r) => { menu.value = ''; if (r.code === 'ok') say('blocked', { x: p.name }); else say(wrong(r)); }); };
function see(p) { if (menu.value !== p.id && p.state === 'friends' && p.garden_open) { ui.visit = p.id; go('visit'); } }
const once = (e) => { if (e.repeat && e.key !== 'Tab') e.preventDefault(); }; // a key held down must not press what appears next
const about = (p) => (menu.value === p.id ? 'blockHint' : p.state !== 'friends' ? 'asksYou' : p.garden_open ? 'visitGo' : 'gardenShut');
const label = (p) => (menu.value === p.id || p.state !== 'friends' ? `${p.name}, @${p.nickname}, ${t(about(p))}` : t(p.garden_open ? 'visitX' : 'shutX', { x: p.name }));
const tint = (id) => ['#cfe2cc', '#f3e3b8', '#f3cdc6', '#c9deeb'][parseInt(id.slice(-1), 16) % 4];
onMounted(() => { if (linked() && ui.view === 'friends') refresh(); });
</script>
<template>
  <Visit v-if="ui.view === 'visit' && linked()" />
  <div v-else ref="page" class="page slim"><TopBar :title="$t('friends')" seeds />
    <div v-if="!linked()" class="duo tall"><NickCard><button class="pri small" @click="go('nickname')">{{ $t('change') }}</button></NickCard>
      <form class="col enable" :class="{ answered: line }" @submit.prevent="start">
        <button class="link" type="button" @click="go('privacy')">{{ $t('privacy') }}</button>
        <label for="nick">{{ $t('nickname') }}</label><div class="at"><i aria-hidden="true">@</i><input id="nick" v-model="nick" maxlength="21" autocomplete="off" autocapitalize="none" spellcheck="false" :placeholder="$t('nickPh')" aria-describedby="nick-loi" @input="fresh" @keydown.enter.prevent></div>
        <small id="nick-loi" aria-live="polite" :class="{ red: line }">{{ line ? said : badNick ? $t('nickHint') : $t('bothAgree') }}</small>
        <div v-if="offers.length" class="chips" role="group" :aria-label="$t('suggest')"><button v-for="s in offers" :key="s" type="button" @click="pick(s)">@{{ s }}</button></div>
        <button class="pri" type="submit" data-main :disabled="!!badNick" :aria-disabled="!!busy || null">{{ $t(busy ? 'loading' : 'turnOn') }}</button>
      </form>
    </div>
    <div v-else class="duo circle">
      <div class="mates">
        <NickCard :title="$t('seenAs')"><button class="pri small copy" @click="copy">{{ $t('copy') }}</button></NickCard>
        <button class="flip" role="switch" :aria-checked="circle.open" :aria-disabled="!!busy || !circle.known || null" @click="flip"><span>{{ $t('letVisit') }}</span><i class="switch" /></button>
        <form class="col" @submit.prevent="send">
          <label for="ma">{{ $t('addBy') }}</label><div class="field"><input id="ma" v-model="friend" maxlength="21" autocomplete="off" autocapitalize="none" spellcheck="false" :placeholder="$t('friendPh')" @keydown.enter.prevent><button class="sec" type="submit" :aria-disabled="!!busy || null">{{ $t('invite') }}</button></div>
          <small aria-live="polite">{{ said }}</small>
        </form>
      </div>
      <ul v-if="circle.people.length || waiting.length" class="people">
        <li v-for="p in circle.people" :key="p.id" :data-id="p.id" @keydown.esc="shut(p)">
          <component :is="menu !== p.id && p.state === 'friends' && p.garden_open ? 'button' : 'div'" class="who" :aria-label="label(p)" @click="see(p)"><i aria-hidden="true" :style="{ background: tint(p.id) }">{{ [...p.name][0].toUpperCase() }}</i><span><b>{{ p.name }}</b><span>@{{ p.nickname }}</span><span :class="{ under: about(p) === 'visitGo' }">{{ $t(about(p)) }}</span></span></component>
          <template v-if="menu === p.id"><button class="sec small bar" :aria-disabled="!!busy || null" :aria-label="$t('blockX', { x: p.name })" @click="bar(p)" @keydown="once">{{ $t('block') }}</button><button class="plain" :aria-disabled="!!busy || null" @click="shut(p)">{{ $t('close') }}</button></template>
          <template v-else>
            <template v-if="p.state !== 'friends'"><button class="soft small" :aria-disabled="!!busy || null" :aria-label="$t('acceptX', { x: p.name })" @click="reply(p, true)">{{ $t('accept') }}</button><button class="plain" :aria-disabled="!!busy || null" :aria-label="$t('declineX', { x: p.name })" @click="reply(p, false)" @keydown="once">{{ $t('decline') }}</button></template>
            <button class="plain dots" :aria-disabled="!!busy || null" :aria-label="$t('optionsX', { x: p.name })" @click="options(p)" @keydown="once">•••</button>
          </template>
        </li>
        <li v-for="n in waiting" :key="`@${n}`" class="waits">
          <div class="who"><i aria-hidden="true">{{ n[0].toUpperCase() }}</i><span><b>@{{ n }}</b><span>{{ $t('waits') }}</span></span></div>
          <button class="plain" :aria-label="$t('hideX', { x: n })" @click="unlist(n)" @keydown="once">{{ $t('hide') }}</button>
        </li>
      </ul>
      <Sheet v-if="sure" :label="$t('inviteSure', { at: '@', x: sure })" @close="sure = ''"><h2>{{ $t('inviteSure', { at: '@', x: sure }) }}</h2><p>{{ $t('inviteCheck') }}</p><div class="stack"><button class="pri" @click="sendIt" @keydown="once">{{ $t('inviteSend') }}</button><button class="sec" @click="sure = ''">{{ $t('later') }}</button></div></Sheet>
      <p v-if="!circle.people.length && !waiting.length" class="fine none">{{ $t(circle.known ? 'noFriends' : circle.net ? 'loading' : 'noNet') }}<button v-if="!circle.net" class="link" @click="run('list', refresh, () => {})">{{ $t('retry') }}</button></p>
    </div>
  </div>
</template>
