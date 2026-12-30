import { onMounted, onUnmounted } from 'vue';
import { ui } from '../store.js';
// Tells the 3D scene how much of the screen the panel covers. On wide screens the garden panel floats, so it covers nothing.
export function usePanel(el, floats) {
  let ro = null;
  const measure = () => { ui.sceneBottom = floats && innerWidth >= 900 ? 0 : Math.max(0, (el.value?.offsetHeight || 0) - 2); };
  onMounted(() => { ro = new ResizeObserver(measure); ro.observe(el.value); addEventListener('resize', measure); measure(); });
  onUnmounted(() => { ro?.disconnect(); removeEventListener('resize', measure); });
}
