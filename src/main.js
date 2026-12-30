import { createApp, watch } from 'vue';
import { createI18n } from 'vue-i18n';
import '@fontsource/lexend/latin-400.css'; import '@fontsource/lexend/latin-500.css'; import '@fontsource/lexend/latin-600.css';
import '@fontsource/lexend/vietnamese-400.css'; import '@fontsource/lexend/vietnamese-500.css'; import '@fontsource/lexend/vietnamese-600.css';
import '@fontsource/dancing-script/latin-700.css'; import '@fontsource/dancing-script/vietnamese-700.css';
import './style.css'; import './styles/scene.css'; import './styles/pages.css';
import App from './App.vue';
import { messages } from './i18n/messages.js';
import { store, ui, route } from './store.js';
import { loadConfig } from './services/config.js';

const i18n = createI18n({ legacy: false, locale: store.lang, fallbackLocale: 'en', messages });
watch(() => store.lang, (l) => { i18n.global.locale.value = l; });
addEventListener('hashchange', route);

loadConfig(); // runs in the background; the bundled copy is already in use
const boot = (data) => { if (data?.draft) Object.assign(ui.draft, data.draft); route(); createApp(App).use(i18n).mount('#app'); };
const hot = window.claude?.hot; // keeps half-typed text when the hosted page is updated
hot?.snapshot?.(() => ({ draft: { ...ui.draft } }));
if (hot?.ready) hot.ready(boot); else boot(hot?.data);
