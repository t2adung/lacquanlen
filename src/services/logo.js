import shapes from '../assets/logo.json';
// The parts of the logo, used by the moving one (LogoMark.vue) and by the one drawn on a picture (shareImage.js).
export const INK = '#2f4a3f', LEAF = '#7fa873', PETAL = '#ee8f78', CORE = '#f5cf6b';
export const petals = (x, y, r) => [0, 1, 2, 3, 4].map((k) => ({ cx: x + r * 0.62 * Math.sin(k * 1.2566 + 0.2), cy: y - r * 0.62 * Math.cos(k * 1.2566 + 0.2), r: r * 0.47 }));
export const BOX = [-8, -92, 632, 124]; // x, y, width, height
const extra = {
  vi: { blooms: [{ x: 87, y: 17, r: 11 }], leaves: [{ side: 'l', d: 'M486-83c-13 .5-20 9-20.500 23 12-1 20-9 20.500-23z' }, { side: 'r', d: 'M487-83c13 .5 20 9 20.500 23-12-1-20-9-20.500-23z' }] },
  en: { blooms: [{ x: 391.5, y: -67, r: 10 }, { x: 453, y: -67, r: 10, pet: '#a596d6' }], leaves: [] },
};
// The exclamation mark, drawn in its own small space: move by `at`, then scale by `size`.
const mark = { size: 0.94, stem: 'M13 9a9.500 9.500 0 0 1 17 1c1 2 1.200 4.500.8 7l-9 39a4.500 4.500 0 0 1-8.900-1L11.500 16c-.2-2.500.2-5 1.500-7z', leaf: 'M25 45c1-11 8-17 19-17 .5 11-6.500 18-19 17z', bloom: { x: 16, y: 83, r: 15 } };
export function logo(lang) {
  const l = lang === 'vi' ? 'vi' : 'en', { d, w } = shapes[l];
  return { letters: d, ...extra[l], mark: { ...mark, at: [w + 8, -88] } };
}
