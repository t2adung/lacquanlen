import { defineConfig, loadEnv } from 'vite';
import vue from '@vitejs/plugin-vue';
// Relative base: the same build runs on a domain, in a sub-folder and inside Capacitor.
// Tells Google who owns the site, so AdSense can check and approve it. Left out until VITE_ADSENSE_CLIENT is set.
const owner = (client) => ({ name: 'adsense-owner', transformIndexHtml: () => (client ? [{ tag: 'meta', attrs: { name: 'google-adsense-account', content: client }, injectTo: 'head' }] : []) });
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [vue(), owner(loadEnv(mode, process.cwd(), 'VITE_').VITE_ADSENSE_CLIENT)],
  define: { __VUE_I18N_FULL_INSTALL__: false, __VUE_I18N_LEGACY_API__: false, __INTLIFY_PROD_DEVTOOLS__: false },
  build: { assetsInlineLimit: 0, chunkSizeWarningLimit: 900 },
}));
