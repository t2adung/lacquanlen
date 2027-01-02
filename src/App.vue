<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { store, ui, go, linked, newDay, social, toast, today, watchAd } from './store.js';
import { RULES } from './services/economy.js';
import { adsOn, showRewarded } from './services/ads.js'; import { seen as counted } from './services/stats.js';
import { cancel, check } from './services/human.js';
import { notes } from './services/config.js';
import AdSlot from './components/AdSlot.vue'; import Sheet from './components/Sheet.vue'; import Seed from './components/Seed.vue'; import Icon from './components/Icon.vue'; import NoteCard from './components/NoteCard.vue'; import HumanCheck from './components/HumanCheck.vue';
import Home from './views/Home.vue'; import Explore from './views/Explore.vue'; import Garden from './views/Garden.vue'; import Gaze from './views/Gaze.vue'; import Flowers from './views/Flowers.vue'; import Jar from './views/Jar.vue'; import LetGo from './views/LetGo.vue'; import Wheel from './views/Wheel.vue'; import Breathe from './views/Breathe.vue'; import Mind from './views/Mind.vue'; import SelfCare from './views/SelfCare.vue'; import Seeds from './views/Seeds.vue'; import Friends from './views/Friends.vue'; import Me from './views/Me.vue'; import Alerts from './views/Alerts.vue'; import Share from './views/Share.vue'; import Nickname from './views/Nickname.vue'; import Rules from './views/Rules.vue'; import Backup from './views/Backup.vue'; import Privacy from './views/Privacy.vue'; import Contact from './views/Contact.vue';
const { t } = useI18n();
const views = { home: Home, explore: Explore, garden: Garden, gaze: Gaze, flowers: Flowers, jar: Jar, 'let-go': LetGo, wheel: Wheel, breathe: Breathe, mind: Mind, 'self-care': SelfCare, seeds: Seeds, friends: Friends, me: Me, alerts: Alerts, share: Share, nickname: Nickname, rules: Rules, backup: Backup, privacy: Privacy, contact: Contact, visit: Friends };
const open = ['privacy', 'contact']; // can be read before signing up
const view = computed(() => (store.ready || open.includes(ui.view) ? ui.view : 'nickname'));
// Another tab may sign up, rename or wipe while the name form is open here: start the form again, so it never saves old names.
const form = computed(() => (view.value === 'nickname' ? [store.ready, store.name, store.nick].join('|') : view.value));
// A new screen starts at its top. If the pressed button is gone, the keyboard and screen readers move to the new title.
const stage = ref(null);
watch(view, counted, { immediate: true });
watch(view, cancel, { flush: 'sync' }); // the question belongs to the screen that asked it
watch(view, async () => {
  await nextTick(); stage.value.scrollTop = 0;
  const h = stage.value.querySelector('h1'); if (h && document.activeElement === document.body) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
});
const tabs = [['home', 'home'], ['explore', 'explore'], ['friends', 'friends'], ['me', 'me']];
const tab = computed(() => ({ home: 'home', friends: 'friends', visit: 'friends', me: 'me', alerts: 'me', share: 'me', nickname: 'me', rules: 'me', backup: 'me', privacy: 'me', contact: 'me' })[view.value] || 'explore');

const canAd = computed(() => !!showRewarded && store.wallet.ads < RULES.adMax);
async function adForSeeds() { const n = await watchAd(); ui.out = false; if (n) toast(t('got5')); }
function notify(kind, body) { try { new Notification(t('brand'), { body, icon: './icon.svg', tag: kind }); } catch { /* not allowed here */ } }
function tick() {
  if (newDay()) toast(t('newDay')); if (linked()) social().then((m) => m.tick()).catch(() => {}); // no connection: next time
  const a = store.alerts, now = new Date(), hm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`, day = today.value;
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
  if (a.daily && hm === a.time && a.sent.daily !== day) { a.sent.daily = day; const n = notes(); notify('daily', n[now.getDate() % n.length][0]); }
  if (a.rest && hm === '15:00' && a.sent.rest !== day) { a.sent.rest = day; notify('rest', t('eyeText')); }
}
let timer = 0;
const seen = () => { if (!document.hidden) tick(); };
onMounted(() => { tick(); timer = setInterval(tick, 20000); document.addEventListener('visibilitychange', seen); });
onUnmounted(() => { clearInterval(timer); document.removeEventListener('visibilitychange', seen); });
</script>
<template>
  <div class="app" :class="`v-${view}`">
    <main ref="stage" class="stage">
      <component :is="views[view]" :key="form" />
    </main>
    <template v-if="store.ready && !ui.calm && !['gaze', 'visit'].includes(view)">
      <AdSlot v-if="adsOn" />
      <nav :aria-label="$t('menu')"><div><button v-for="[id, icon] in tabs" :key="id" :aria-current="tab === id ? 'page' : null" @click="go(id)"><span><Icon :name="icon" /></span>{{ $t(id) }}</button></div></nav>
    </template>

    <Sheet v-if="ui.gift" :label="$t('giftLabel')" @close="ui.gift = false">
      <Seed class="big pop" /><h2>{{ $t('giftTitle') }}</h2><p>{{ $t('giftText') }}</p>
      <div class="stack"><button class="pri" @click="ui.gift = false; go('garden')">{{ $t('giftGo') }}</button></div>
    </Sheet>
    <Sheet v-if="ui.out" :label="$t('outTitle')" @close="ui.out = false">
      <Seed class="big" /><h2>{{ $t('outTitle') }}</h2><p>{{ $t(canAd || store.wallet.jar < RULES.jarMax ? 'outText' : 'outRest') }}</p>
      <div class="stack">
        <button v-if="canAd" class="pri" @click="adForSeeds">{{ $t('outAd') }}</button>
        <button v-if="store.wallet.jar < RULES.jarMax" :class="canAd ? 'sec' : 'pri'" @click="go('jar')">{{ $t('outJar') }}</button>
        <button class="plain" @click="ui.out = false">{{ $t('tomorrow') }}</button>
      </div>
    </Sheet>
    <NoteCard v-if="ui.note" />
    <HumanCheck v-if="check.open" />
    <div class="toast" role="status"><span v-if="ui.toast">{{ ui.toast }}</span></div>
  </div>
</template>
