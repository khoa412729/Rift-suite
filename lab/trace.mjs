// Soi từng cặp của bộ đo khắc chế: điểm thô, mức thường, từng điều góp vào, và vì sao sai. Không khớp gì ở đây, app không nạp file này.
//   node lab/trace.mjs            tổng hợp lỗi trên các cặp được dùng khi phát triển
//   node lab/trace.mjs --rows     thêm một dòng JSON cho mỗi cặp
//   node lab/trace.mjs --wrong    chỉ các cặp sai chiều
// Nhóm cất riêng (`held`) chỉ được đếm gộp, không in từng cặp, để còn dùng làm phép đo độc lập.
import {fileURLToPath} from 'node:url';
import {counterBench, held} from './bench.mjs';
import {edge, meet} from './meet.js';

/** Lý do ghi trong bảng khắc chế nói về điều nào của Lab. Từ khóa đọc từ chính các câu đó; không khớp từ nào thì để trống. `early`, `outrange` và `dive` là những lý do Lab chưa có điều nào tương ứng. */
const REASON = [
  ['early', /đầu trận|còn yếu|trước cấp|sớm/], ['deny', /đòn đánh|mù|tốc đánh|sát thương vật lý/], ['shrug', /miễn|giải|khiên (?:phép|chặn|E|W)|chặn (?:trói|choáng|khống|chiêu trói)|không bị khống/],
  ['ground', /chặn (?:pha|mọi|các|E|chiêu)?\s*(?:lượt )?(?:lướt|áp sát|đu)|cản chiêu/], ['wall', /tường|phản lại|chặn đạn|chắn/], ['stop', /ngắt/], ['dodge', /né|tránh|miễn sát thương/],
  ['tank', /máu tối đa|theo máu|sát thương chuẩn/], ['mshield', /kháng phép|phép thuật/], ['plate', /giáp|giảm sát thương|bền bỉ/], ['outrange', /tầm|cấu rỉa|từ xa/], ['repel', /đẩy|hất|biến hình|giữ chân|choáng|trói|khống chế/], ['dive', /áp sát|tiếp cận|không có chiêu (?:cơ động|lướt)|lao/], ['grab', /kéo|giam|khóa|áp chế/],
];
export const topicsOf = why => REASON.filter(([, r]) => r.test(why)).map(([id]) => id);

/** Một cặp: mọi con số dẫn tới kết luận của Lab. */
export function traceRow(core, bench, c, score = (a, b) => edge(core, a, b)) {
  const sum = l => l.reduce((s, x) => s + x.w, 0), m = meet(core, c.by, c.vs), raw = sum(m.gain) - sum(m.loss), e = score(c.by, c.vs), [a, b] = bench.where(c.by, c.vs), rest = bench.others(c);
  const parts = Object.entries([...m.gain.map(g => [g.id, g.w]), ...m.loss.map(g => [g.id, -g.w])].reduce((o, [id, w]) => ({...o, [id]: (o[id] ?? 0) + w}), {})).sort((x, y) => Math.abs(y[1]) - Math.abs(x[1]));
  const above = rest.filter(n => score(n, c.vs) >= e).length, topics = topicsOf(c.why), told = topics.filter(t => parts.some(([id, w]) => id === t && w > 0.05));
  return {by: c.by, vs: c.vs, lanes: [a, b], same: a === b, power: c.power, early: Boolean(c.early), why: c.why, raw, level: raw - e, edge: e, right: e > 0, rank: above + 1, of: rest.length + 1, parts: Object.fromEntries(parts), gain: m.gain, loss: m.loss, topics, told};
}
/** Xếp một cặp sai vào đúng một nhóm nguyên nhân, xét từ nguyên nhân chắc nhất. */
export function causeOf(r) {
  if (r.early || r.topics.includes('early')) return 'temporal';
  if (r.raw > 0) return 'normalization';
  const good = Object.values(r.parts).filter(w => w > 0).reduce((s, w) => s + w, 0);
  if (r.topics.length && !r.told.length) return 'missing interaction';
  if (!r.topics.length && good < 0.3) return 'missing interaction';
  return Math.abs(r.edge) < 0.15 ? 'ambiguous' : 'weighting';
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const {loadData} = await import('../app/build.mjs'), data = loadData(), core = {...data.core, meta: data.meta, builds: data.builds}, bench = counterBench(data);
  const all = data.counters.map(c => ({held: held(c), ...traceRow(core, bench, c)})), dev = all.filter(r => !r.held), count = (l, f) => Object.fromEntries(Object.entries(l.reduce((o, r) => ({...o, [f(r)]: (o[f(r)] ?? 0) + 1}), {})).sort((a, b) => b[1] - a[1]));
  const split = f => Object.fromEntries(Object.entries(Object.groupBy(dev, f)).map(([k, l]) => [k, `${l.filter(r => r.right).length}/${l.length}`]));
  const args = process.argv.slice(2), wrong = dev.filter(r => !r.right), lucky = dev.filter(r => r.right && r.topics.length && !r.told.length);
  if (args.includes('--rows') || args.includes('--wrong')) for (const r of args.includes('--wrong') ? wrong : dev) console.log(JSON.stringify({...r, ...!r.right && {cause: causeOf(r)}}));
  console.log(JSON.stringify({dev: {n: dev.length, right: dev.length - wrong.length}, held: {n: all.length - dev.length, right: all.filter(r => r.held && r.right).length}, causes: count(wrong, causeOf), lane: split(r => r.same ? r.lanes[0] : 'khác đường'), power: split(r => r.power), early: split(r => r.early), silentRight: lucky.length, weakChampions: Object.fromEntries(Object.entries(count(wrong, r => r.by)).slice(0, 8))}, null, 2));
}
