// Đọc content/noi-dung-duyet.xlsx, chỉ lấy dòng "Duyệt", ghi server/config.json.
// Dùng: npm run content   |   npm run content -- --all  (lấy cả dòng chờ duyệt, chỉ để xem thử)
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import ExcelJS from 'exceljs';
import { checkConfig } from '../src/services/checkConfig.js';
import { careOk } from '../src/services/care.js';

const all = process.argv.includes('--all'), out = new URL('../server/config.json', import.meta.url);
const file = process.argv.slice(2).find((a) => a.endsWith('.xlsx')) || new URL('../content/noi-dung-duyet.xlsx', import.meta.url).pathname;
const book = new ExcelJS.Workbook();
await book.xlsx.readFile(file);

const text = (v) => { const x = v && typeof v === 'object' ? (v.richText ? v.richText.map((t) => t.text).join('') : v.result ?? v.text ?? '') : v; return typeof x === 'string' ? x.trim() : x ?? ''; };
function read(name) {
  const ws = book.getWorksheet(name), heads = [], rows = [];
  if (!ws) throw new Error(`Thiếu sheet "${name}"`);
  ws.getRow(4).eachCell((c, i) => { heads[i] = text(c.value); });
  ws.eachRow((r, n) => {
    if (n < 5) return;
    const o = {}; heads.forEach((h, i) => { o[h] = text(r.getCell(i).value); });
    if (o['Mã'] && (o['Trạng thái'] === 'Duyệt' || (all && o['Trạng thái'] !== 'Bỏ'))) rows.push(o);
  });
  return rows;
}
const num = (o, k) => { const n = Number(o[k]); if (o[k] === '' || !Number.isInteger(n) || n < 0) throw new Error(`${o['Mã']}: "${k}" phải là số nguyên từ 0 trở lên`); return n; };
// The sheet mixes Vietnamese words into the source ("Chương 15", "mục 5", "Lão Tử (Laozi)"), so write one clean line per language.
function source(o) {
  if (!o['Tác giả']) return {};
  if (o['Tác giả'] === 'Sưu tầm') return { by: 'Collected', byVi: 'Sưu tầm' };
  const [, vi, en] = /^(.*?) \((.*)\)$/.exec(o['Tác giả']) || [, o['Tác giả'], o['Tác giả']];
  const work = o['Tác phẩm'].includes(' và ') ? '' : o['Tác phẩm'], part = String(o['Chương']);
  const line = (...x) => x.filter(Boolean).join(', ');
  return { by: line(en, work, part.replace('Chương ', 'chapter ').replace(', mục ', ', section ')), byVi: line(vi, work, part.replace('Chương ', 'chương ')) };
}
// One step per line in the cell. Both languages or neither.
function guide(o) {
  const [vi, en] = ['Hướng dẫn (tiếng Việt)', 'Hướng dẫn (tiếng Anh)'].map((k) => String(o[k] ?? '').split('\n').map((x) => x.trim()).filter(Boolean));
  if (!vi.length !== !en.length) throw new Error(`${o['Mã']}: hướng dẫn cần đủ cả tiếng Việt và tiếng Anh`);
  return vi.length ? { how: { vi, en } } : {};
}
const old = JSON.parse(readFileSync(out, 'utf8'));
const keep = (rows, prev, what) => { if (rows.length) return rows; console.log(`- ${what}: chưa có dòng nào "Duyệt", giữ nội dung cũ`); return prev; };

const feels = { 'Người mỏi': 'tired', 'Đầu óc rối': 'busy', 'Thấy cô đơn': 'alone', 'Đang tự trách': 'hard', 'Hết năng lượng': 'low', 'Đang ổn': 'fine' };

const next = {
  quotes: keep(read('Trich dan').map((o) => ({ id: o['Mã'], topic: o['Chủ đề'], vi: o['Tiếng Việt'], en: o['Tiếng Anh (nguyên văn)'], ...source(o) })), old.quotes, 'Trích dẫn'),
  flowers: keep(read('Hoa').map((o) => ({ id: o['Mã'], level: num(o, 'Cấp'), vi: o['Tên tiếng Việt'], en: o['Tên tiếng Anh'], need: o['Số bông cần để lên cấp'] === '' ? null : num(o, 'Số bông cần để lên cấp'), price: num(o, 'Hạt giống mỗi bông') })), old.flowers, 'Hoa'),
  challenges: keep(read('Thu thach').map((o) => ({ id: o['Mã'], group: o['Nhóm'], vi: [o['Thử thách (tiếng Việt)'], o['Gợi ý (tiếng Việt)']], en: [o['Thử thách (tiếng Anh)'], o['Gợi ý (tiếng Anh)']], who: { 'Một mình': 'alone', 'Cùng người khác': 'together' }[o['Làm với ai']] || 'any', quiet: o['Độ ồn'] === 'Yên lặng', minutes: num(o, 'Số phút'), ...guide(o) })), old.challenges, 'Thử thách'),
  care: keep(read('Thuong minh').map((o) => ({ id: o['Mã'], feel: feels[o['Cảm giác']], ...Object.fromEntries([['vi', 'tiếng Việt'], ['en', 'tiếng Anh']].map(([k, l]) => [k, ['Việc', 'Câu dẫn', 'Tên ngắn'].map((h) => o[`${h} (${l})`])])) })), old.care, 'Thương mình'),
  economy: { ...old.economy, ...Object.fromEntries(read('Luat hat giong').map((o) => [o['Mã'], num(o, 'Giá trị')])) },
};
// The sheet is sorted by topic; the app reads in order, so mix the topics once, the same way every time.
const mix = (q) => createHash('sha256').update(q.id).digest('hex');
next.quotes = [...next.quotes].sort((a, b) => (mix(a) < mix(b) ? -1 : 1));
const version = createHash('sha256').update(JSON.stringify(next)).digest('hex').slice(0, 12);
const config = { schema: 1, version, ...next };
const bad = checkConfig(config) || (careOk(config.care) ? '' : 'Thuong minh (mỗi cảm giác cần ít nhất 1 việc, đủ hai ngôn ngữ, tên ngắn tối đa 60 ký tự)');
if (bad) throw new Error(`Nội dung chưa hợp lệ: ${bad}`);
writeFileSync(out, `${JSON.stringify(config, null, 1)}\n`);
console.log(`Xong. Phiên bản ${version}: ${config.quotes.length} câu, ${config.flowers.length} loài hoa, ${config.challenges.length} thử thách, ${config.care.length} việc chăm mình.`);
