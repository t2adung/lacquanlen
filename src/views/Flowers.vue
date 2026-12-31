<script setup>
import { computed, onMounted, onUnmounted, reactive, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { store, ui, go } from '../store.js'; import { config, inLang } from '../services/config.js'; import { lang } from '../i18n/index.js'; import { isOpen, modelOf, progress } from '../services/flowers.js'; import { snapshot } from '../services/snapshot.js';
import TopBar from '../components/TopBar.vue'; import FlowerPic, { tintOf } from '../components/FlowerPic.vue';
const { t, n: num } = useI18n();
const now = computed(() => progress(store.flowers, store.level, config.value.flowers)), at = ref('');
const all = computed(() => config.value.flowers.map((f, i) => ({ ...f, name: inLang(f), n: i + 1, have: store.flowers[f.id] || 0, open: isOpen(f.id, store.level, config.value.flowers), bg: tintOf(f.id) })));
const cur = computed(() => all.value.find((f) => f.id === (at.value || ui.pick || now.value.id)) || all.value[0]);
const going = computed(() => cur.value.id === now.value.id && cur.value.n < all.value.length && cur.value.need > cur.value.have);
const low = (x) => x.charAt(0).toLowerCase() + x.slice(1);
const hint = computed(() => { const c = cur.value, near = all.value[c.open ? c.n : c.n - 2]; return !c.open ? t('hintNeed', { n: num(near.need), x: low(near.name) }) : going.value ? t('hintLeft', { n: num(c.need - c.have), x: low(near.name) }) : t('hintFree'); });
const day = (d) => (d ? new Date(`${d}T00:00`).toLocaleDateString(lang.value, { dateStyle: 'long' }) : '');
function plant() { ui.pick = cur.value.id; go('garden'); }
// Gardens put away: their pictures are drawn one by one, once this part scrolls into view.
const old = ref(null), pics = reactive([]);
let io = null, gone = false;
async function show() {
  for (let i = 0; i < store.past.length && !gone; i++) {
    try { const b = await snapshot(store.past[i].bed.map(modelOf)); if (!gone) pics[i] = URL.createObjectURL(b); } catch { /* the card keeps its plain green */ }
  }
}
onMounted(() => { if (old.value) { io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { io.disconnect(); show(); } }); io.observe(old.value); } });
onUnmounted(() => { gone = true; io?.disconnect(); pics.forEach((u) => u && URL.revokeObjectURL(u)); });
</script>
<template>
  <div class="page"><TopBar logo :title="$t('flowers')" back="garden" seeds />
    <div class="gather">
      <div class="one">
        <div class="bloom" :class="{ shut: !cur.open }" :style="{ background: cur.bg }" aria-live="polite"><FlowerPic :id="cur.id" />
          <div><small>{{ $t('level', { n: cur.n }) }}</small><h2>{{ cur.name }}</h2><p>{{ $n(cur.have) }}<span>&nbsp;{{ going ? $t('ofNeed', { need: $n(cur.need) }) : $t('unit', { n: cur.have }, cur.have) }}</span></p></div>
          <div><i v-if="going"><b :style="{ width: `${cur.have / cur.need * 100}%` }" /></i>{{ hint }}</div>
        </div>
        <button v-if="cur.open" class="pri" data-main @click="plant">{{ $t('plantThis') }}</button>
      </div>
      <div class="kinds"><button v-for="f in all" :key="f.id" :class="{ shut: !f.open }" :style="{ background: f.bg }" :aria-pressed="f.id === cur.id" :aria-label="f.open ? `${f.name}, ${$t('blooms', { n: $n(f.have) }, f.have)}` : $t('locked', { x: f.name })" @click="at = f.id"><FlowerPic :id="f.id" /><b>{{ f.name }}</b><span>{{ f.open ? $n(f.have) : $t('level', { n: f.n }) }}<template v-if="f.open">&nbsp;<em>{{ $t('unit', { n: f.have }, f.have) }}</em></template></span></button></div>
    </div>
    <section v-if="store.past.length" ref="old" class="old"><h2>{{ $t('past') }}</h2>
      <div><figure v-for="(p, i) in store.past" :key="i" data-card><div><img v-if="pics[i]" :src="pics[i]" :alt="$t('pastPic', { n: $n(p.bed.length) }, p.bed.length)"></div><figcaption><span>{{ day(p.d) }}</span><b>{{ $t('blooms', { n: $n(p.bed.length) }, p.bed.length) }}</b></figcaption></figure></div>
    </section>
  </div>
</template>
