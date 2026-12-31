import { createApp, watch } from 'vue';
import '@fontsource/lexend/latin-400.css'; import '@fontsource/lexend/latin-500.css'; import '@fontsource/lexend/latin-600.css';
import '@fontsource/lexend/vietnamese-400.css'; import '@fontsource/lexend/vietnamese-500.css'; import '@fontsource/lexend/vietnamese-600.css';
import '@fontsource/dancing-script/latin-700.css'; import '@fontsource/dancing-script/vietnamese-700.css';
import './style.css'; import './styles/scene.css'; import './styles/pages.css'; import './styles/care.css';
import App from './App.vue';
import { i18n, change, firstLang } from './i18n/index.js';
import { store, ui, route } from './store.js';
import { loadConfig } from './services/config.js';

addEventListener('hashchange', route); addEventListener('popstate', route); // Back to an address with another `?lang=` gives no hashchange

loadConfig(); // runs in the background; the bundled copy is already in use
function fail() { const box = document.getElementById('fail'); box.hidden = false; box.querySelector('button').onclick = () => location.reload(); }
// Nothing is drawn until the language is here, so no words flash by in another one.
const boot = async (data) => {
  const was = store.lang;
  if (!(await firstLang(was))) { fail(); return; }
  watch(() => store.lang, change); // chosen here or in another tab
  if (store.lang !== was) await change(store.lang); // another tab chose while this one was still loading
  if (data?.draft) Object.assign(ui.draft, data.draft); route(); createApp(App).use(i18n).mount('#app');
};
const hot = window.claude?.hot; // keeps half-typed text when the hosted page is updated
hot?.snapshot?.(() => ({ draft: { ...ui.draft } }));
if (hot?.ready) hot.ready(boot); else boot(hot?.data);
