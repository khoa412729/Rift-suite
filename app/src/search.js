// Tìm tướng theo tên: không cần dấu, nhận tên gọi tắt và chữ bị bộ gõ tiếng Việt biến đổi. Hàm thuần.
import {LANES, plain} from './base.js';

const flat = s => plain(s).replace(/[^a-z0-9 ]/g, '').trim();
const TONE = {'\u0301': 's', '\u0300': 'f', '\u0309': 'r', '\u0303': 'x', '\u0323': 'j', '\u0306': 'w', '\u031b': 'w'};
/** Bộ gõ Telex biến "ashe" thành "ahé". Tách lại thành chữ còn thấy và những phím đã bị nuốt. */
function untelex(query) {
  let base = '';
  const keys = [];
  for (const c of query.toLowerCase().normalize('NFD')) {
    if (TONE[c]) keys.push(TONE[c]);
    else if (c === '\u0302') keys.push(base.at(-1) ?? '');
    else if (c === 'đ') { base += 'd'; keys.push('d'); } else if (/[a-z0-9]/.test(c)) base += c;
  }
  return {base, keys};
}
/** Gõ mấy phím đầu của `raw` có ra đúng chữ đang thấy không. Gõ hai dấu thì dấu trước mất hẳn, nên được phép thừa phím dấu. */
function typedAs(raw, {base, keys}) {
  if (!keys.length) return false;
  for (let len = base.length + keys.length; len <= Math.min(raw.length, base.length + keys.length + 2); len++) {
    const left = [...raw.slice(0, len)];
    let from = 0, ok = true;
    for (const c of base) { const i = raw.slice(0, len).indexOf(c, from); if (i < 0) { ok = false; break; } from = i + 1; left[left.indexOf(c)] = null; }
    const rest = left.filter(Boolean);
    if (ok && keys.every(k => { const i = rest.indexOf(k); return i >= 0 && rest.splice(i, 1); }) && rest.every(k => 'sfrxj'.includes(k))) return true;
  }
  return false;
}
const single = s => s.replace(/(.)\1+/g, '$1');

/** Tìm tướng theo tên hoặc tên gọi tắt, không cần dấu, gõ bằng bộ gõ tiếng Việt cũng được. Trả tối đa năm tên. */
export function search(data, query, limit = 5) {
  const q = flat(query), tight = q.replaceAll(' ', '');
  if (!tight) return [];
  // Phím w đứng một mình thành ư, nên thử cả hai cách hiểu.
  const marks = [query, query.toLowerCase().normalize('NFC').replace(/ư/g, 'w')].map(untelex);
  const loose = name => {
    const parts = flat(name).split(' '), starts = [...parts.map((_, i) => parts.slice(i).join('')), ...data.champions[name].alias];
    return starts.some(raw => marks.some(m => typedAs(raw, m) || m.base !== tight && raw.startsWith(m.base))) ? 2 : null;
  };
  const rate = name => {
    const full = flat(name), whole = full.replaceAll(' ', ''), parts = full.split(' ');
    if (whole === tight || data.champions[name].alias.includes(tight)) return 0;
    if (whole.startsWith(tight)) return 1;
    if (parts.some(p => p.startsWith(tight))) return 2;
    if (parts.length > 1 && parts.map(p => p[0]).join('').startsWith(tight)) return 3;
    if (data.champions[name].alias.some(a => a.startsWith(tight))) return 3;
    return tight.length > 2 && whole.includes(tight) ? 4 : loose(name);
  };
  const played = n => Math.max(0, ...LANES.map(l => data.meta.lanes[l][n]?.[1] ?? 0));
  const names = Object.keys(data.champions), found = names.map(n => [n, rate(n)]).filter(([, r]) => r !== null);
  // Không ra ai thì có thể đã gõ thiếu một chữ đôi, ví dụ "kasadin".
  const list = found.length || single(tight).length < 3 ? found : names.filter(n => single(flat(n).replaceAll(' ', '')).startsWith(single(tight))).map(n => [n, 5]);
  return list.sort((a, b) => a[1] - b[1] || played(b[0]) - played(a[0])).slice(0, limit).map(([n]) => n);
}
