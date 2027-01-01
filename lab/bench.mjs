// Thước đo cho phần tướng gặp tướng: trong những cặp khắc chế đã đối chiếu, một cách chấm có đặt đúng tướng khắc chế lên cao không.
// Dùng khi khớp trọng số (lab/fit.mjs) và khi kiểm thử. App không nạp file này.
import {fileURLToPath} from 'node:url';

const LANES = ['baron', 'jungle', 'mid', 'dragon', 'support'];
/** Trộn tên thành một số, để chia nhóm lần nào cũng như nhau. */
const mix = s => { let x = 7; for (const c of s) x = Math.imul(x, 31) + c.charCodeAt(0) >>> 0; x = Math.imul(x ^ x >>> 15, 2246822519) >>> 0; return (x ^ x >>> 13) >>> 0; };
export const fold = (c, seed, n = 5) => mix(`${c.vs}${seed}`) % n;
/** Khoảng một phần năm số cặp, chia theo tướng bị khắc, không được dùng khi khớp trọng số. */
export const held = c => fold(c, '#4') === 0;

/** Khoảng tin cậy 95%. Một tướng có mặt trong nhiều cặp nên các cặp không độc lập: lấy mẫu lại theo tướng, ở cả hai phía của cặp. */
export function interval(rows, pick, times = 2000) {
  const names = [...new Set(rows.flatMap(r => r.key))], at = Object.fromEntries(names.map((n, i) => [n, i])), list = rows.map(r => [at[r.key[0]], at[r.key[1]], pick(r)]), means = [];
  let x = 20270101;
  const next = () => (x = Math.imul(x ^ x >>> 15, 2246822519) + 0x6D2B79F5 >>> 0) / 2 ** 32;
  for (let t = 0; t < times; t++) {
    const drawn = names.map(() => 0); let s = 0, n = 0;
    for (let i = 0; i < names.length; i++) drawn[Math.floor(next() * names.length)]++;
    for (const [a, b, v] of list) { const w = drawn[a] * drawn[b]; s += w * v; n += w; }
    if (n) means.push(s / n);
  }
  means.sort((a, b) => a - b);
  return [means[Math.floor(means.length * 0.025)], means[Math.floor(means.length * 0.975)]];
}

export function counterBench(data) {
  const names = Object.keys(data.champions), listed = new Set(data.counters.flatMap(c => [`${c.by}|${c.vs}`, `${c.vs}|${c.by}`]));
  const lanes = n => LANES.filter(l => data.meta.lanes[l][n]), home = n => [...lanes(n)].sort((a, b) => data.meta.lanes[b][n][1] - data.meta.lanes[a][n][1])[0] ?? Object.keys(data.builds[n])[0];
  /** Đường hai tướng gặp nhau: cùng đường nếu có, không thì đường quen của mỗi người. */
  const where = (a, b) => { const both = lanes(a).find(l => lanes(b).includes(l)); return both ? [both, both] : [home(a), home(b)]; };
  /** Những tướng cùng đường chưa được ghi là khắc hay bị khắc: đem ra so. */
  const others = c => { const [lane] = where(c.by, c.vs); return names.filter(n => n !== c.by && n !== c.vs && !listed.has(`${n}|${c.vs}`) && data.builds[n]?.[lane]); };
  const told = n => data.counters.filter(c => c.by === n).length, times = Object.fromEntries(names.map(n => [n, told(n)]));
  /** Mốc không cần hiểu chiêu: tướng nào được ghi là khắc nhiều tướng khác thì chấm cao, không tính chính cặp đang hỏi. Bảng chọn lọc ghi tướng quen thuộc nhiều hơn nên mốc này xếp hạng rất cao; hơn được nó ở `rank` không phải là điều kiện. */
  const listing = (a, b) => times[a] - (data.counters.some(c => c.by === a && c.vs === b) ? 1 : 0);
  /** `rank`: tướng khắc chế được chấm cao hơn bao nhiêu phần tướng khác khi cùng gặp một địch. `even`: như `rank` nhưng chỉ so với những tướng được ghi trong bảng nhiều ngang nhau, nên không lợi dụng được việc bảng thiên về tướng quen thuộc. `side`: chiều khắc chế đúng bao nhiêu phần. */
  const run = (score, only = () => true) => {
    const list = data.counters.filter(only), beats = (x, y) => x > y ? 1 : x === y ? 0.5 : 0, out = {n: list.length, rank: 0, even: 0, side: 0, right: 0, wrong: 0, ties: 0}, rows = [];
    for (const c of list) {
      const [a, b] = where(c.by, c.vs), mine = score(c.by, c.vs, a, b), rest = others(c), side = beats(mine, score(c.vs, c.by, b, a)), rank = rest.reduce((s, n) => s + beats(mine, score(n, c.vs, a, b)), 0) / rest.length;
      const peers = rest.filter(n => times[n] === listing(c.by, c.vs)), even = peers.length ? peers.reduce((s, n) => s + beats(mine, score(n, c.vs, a, b)), 0) / peers.length : null;
      out.rank += rank / list.length; out.side += side / list.length;
      out[side === 1 ? 'right' : side ? 'ties' : 'wrong']++;
      rows.push({key: [c.by, c.vs], side, rank, even});
    }
    const fair = rows.filter(r => r.even !== null); out.even = fair.reduce((s, r) => s + r.even, 0) / fair.length;
    return Object.defineProperty(out, 'rows', {value: rows});
  };
  return {where, others, run, listing};
}

/** Tương tự cho các cặp phối hợp trong một đội. */
export function pairBench(data) {
  const names = Object.keys(data.champions), known = new Set(data.synergies.flatMap(s => [`${s.a}|${s.b}`, `${s.b}|${s.a}`]));
  return score => {
    let rank = 0, n = 0;
    for (const s of data.synergies) for (const [a, b] of [[s.a, s.b], [s.b, s.a]]) {
      const lane = LANES.find(l => data.meta.lanes[l][a]) ?? Object.keys(data.builds[a])[0], rest = names.filter(x => x !== a && x !== b && data.builds[x]?.[lane] && !known.has(`${x}|${b}`)), mine = score(a, b);
      rank += rest.reduce((t, x) => { const v = score(x, b); return t + (mine > v ? 1 : mine === v ? 0.5 : 0); }, 0) / rest.length; n++;
    }
    return {n, rank: rank / n};
  };
}

// Đo đúng điểm tương đối của bản đang chạy, tách nhóm để riêng. Không khớp trọng số ở đây.
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const {loadData} = await import('../app/build.mjs'), {against, edge} = await import('./meet.js'), {pair} = await import('./pair.js');
  const data = loadData(), core = {...data.core, meta: data.meta, builds: data.builds}, {run, listing} = counterBench(data), round = x => +x.toFixed(4), sure = r => ({...r, sure: {rank: interval(r.rows, x => x.rank).map(round), side: interval(r.rows, x => x.side).map(round)}});
  const score = (a, b) => edge(core, a, b);
  // Lúc chọn và cấm, app gọi `against` chứ không gọi `edge`.
  const shown = (a, b) => against(core, a, [{name: b, near: 1}]).reduce((s, x) => s + x.w, 0);
  const synergy = pairBench(data)((a, b) => {
    const l = pair(core, a, b);
    return l.length ? l[0].w + l.slice(1).reduce((s, x) => s + x.w * 0.3, 0) : 0;
  });
  console.log(JSON.stringify({all: sure(run(score)), aside: sure(run(score, held)), shown: {all: run(shown), aside: run(shown, held)}, listing: run(listing), synergy}, null, 2));
}
