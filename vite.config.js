import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
// Relative base: the same build runs on a domain, in a sub-folder and inside Capacitor.
export default defineConfig({
  base: './',
  plugins: [vue()],
  define: { __VUE_I18N_FULL_INSTALL__: false, __VUE_I18N_LEGACY_API__: false, __INTLIFY_PROD_DEVTOOLS__: false },
  build: { assetsInlineLimit: 0, chunkSizeWarningLimit: 900 },
});
