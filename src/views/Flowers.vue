<script setup>
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { store, ui, go } from '../store.js'; import { config } from '../services/config.js'; import { isOpen, modelOf, progress } from '../services/flowers.js';
import TopBar from '../components/TopBar.vue'; import FlowerPic from '../components/FlowerPic.vue';
const { t } = useI18n(), tint = ['#dcebd9', '#efebf7', '#f8e9ec', '#fbeae1', '#e6eff5', '#fbf3dc', '#e8f0e7', '#e3edf4', '#eaf1e6', '#f1ecf8'];
const now = computed(() => progress(store.flowers, store.level, config.value.flowers)), at = ref('');
const all = computed(() => config.value.flowers.map((f, i) => ({ ...f, name: f[store.lang], n: i + 1, have: store.flowers[f.id] || 0, open: isOpen(f.id, store.level, config.value.flowers), bg: tint[modelOf(f.id)] })));
const cur = computed(() => all.value.find((f) => f.id === (at.value || ui.pick || now.value.id)) || all.value[0]);
const going = computed(() => cur.value.id === now.value.id && cur.value.n < all.value.length && cur.value.need > cur.value.have);
const low = (x) => x.charAt(0).toLowerCase() + x.slice(1);
const hint = computed(() => { const c = cur.value, near = all.value[c.open ? c.n : c.n - 2]; return !c.open ? t('hintNeed', { n: near.need, x: low(near.name) }) : going.value ? t('hintLeft', { n: c.need - c.have, x: low(near.name) }) : t('hintFree'); });
const day = (d) => (d ? new Date(`${d}T00:00`).toLocaleDateString(store.lang, { dateStyle: 'long' }) : '');
function plant() { ui.pick = cur.value.id; go('garden'); }
</script>
<template>
  <div class="page wide"><TopBar :title="$t('flowers')" back="garden" seeds />
    <div class="split top">
      <div class="col">
        <div class="bloom" :class="{ shut: !cur.open }" :style="{ background: cur.bg }" aria-live="polite"><FlowerPic :id="cur.id" />
          <div><small>{{ $t('level', { n: cur.n }) }}</small><h2>{{ cur.name }}</h2><p>{{ going ? $t('bloomsOf', { n: cur.have, need: cur.need }) : $t('blooms', { n: cur.have }, cur.have) }}</p></div>
          <div><i v-if="going"><b :style="{ width: `${cur.have / cur.need * 100}%` }" /></i>{{ hint }}</div>
        </div>
        <button v-if="cur.open" class="pri" @click="plant">{{ $t('plantThis') }}</button>
      </div>
      <div class="col">
        <div class="kinds"><button v-for="f in all" :key="f.id" :class="{ shut: !f.open }" :style="{ background: f.bg }" :aria-pressed="f.id === cur.id" :aria-label="f.open ? `${f.name}, ${$t('blooms', { n: f.have }, f.have)}` : $t('locked', { x: f.name })" @click="at = f.id"><FlowerPic :id="f.id" /><span>{{ f.open ? f.have : $t('level', { n: f.n }) }}</span></button></div>
        <template v-if="store.past.length"><h2>{{ $t('past') }}</h2><div class="rows"><div v-for="(p, i) in store.past" :key="i"><span>{{ day(p.d) }}</span><b>{{ $t('blooms', { n: p.bed.length }, p.bed.length) }}</b></div></div></template>
      </div>
    </div>
  </div>
</template>
