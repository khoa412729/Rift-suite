// Thước đo cho phần tướng gặp tướng: trong những cặp khắc chế đã đối chiếu, một cách chấm có đặt đúng tướng khắc chế lên cao không.
// Dùng khi khớp trọng số (lab/fit.mjs) và khi kiểm thử. App không nạp file này.
import {fileURLToPath} from 'node:url';

const LANES = ['baron', 'jungle', 'mid', 'dragon', 'support'];
/** Trộn tên thành một số, để chia nhóm lần nào cũng như nhau. */
const mix = s => { let x = 7; for (const c of s) x = Math.imul(x, 31) + c.charCodeAt(0) >>> 0; x = Math.imul(x ^ x >>> 15, 2246822519) >>> 0; return (x ^ x >>> 13) >>> 0; };
export const fold = (c, seed, n = 5) => mix(`${c.vs}${seed}`) % n;
/** Khoảng một phần năm số cặp, chia theo tướng bị khắc, không được dùng khi khớp trọng số. */
export const held = c => fold(c, '#4') === 0;

/** Khoảng tin cậy 95% khi lấy mẫu lại theo nhóm (mặc định là tướng bị khắc): các cặp của cùng một tướng không phải mẫu độc lập. */
export function interval(rows, pick, times = 2000) {
  const groups = Object.values(Object.groupBy(rows, r => r.key)).map(l => [l.reduce((s, r) => s + pick(r), 0), l.length]), means = [];
  let x = 20270101;
  const next = () => (x = Math.imul(x ^ x >>> 15, 2246822519) + 0x6D2B79F5 >>> 0) / 2 ** 32;
  for (let t = 0; t < times; t++) { let s = 0, n = 0; for (let i = 0; i < groups.length; i++) { const g = groups[Math.floor(next() * groups.length)]; s += g[0]; n += g[1]; } means.push(s / n); }
  means.sort((a, b) => a - b);
  return [means[Math.floor(times * 0.025)], means[Math.floor(times * 0.975)]];
}

export function counterBench(data) {
  const names = Object.keys(data.champions), listed = new Set(data.counters.flatMap(c => [`${c.by}|${c.vs}`, `${c.vs}|${c.by}`]));
  const lanes = n => LANES.filter(l => data.meta.lanes[l][n]), home = n => [...lanes(n)].sort((a, b) => data.meta.lanes[b][n][1] - data.meta.lanes[a][n][1])[0] ?? Object.keys(data.builds[n])[0];
  /** Đường hai tướng gặp nhau: cùng đường nếu có, không thì đường quen của mỗi người. */
  const where = (a, b) => { const both = lanes(a).find(l => lanes(b).includes(l)); return both ? [both, both] : [home(a), home(b)]; };
  /** Những tướng cùng đường chưa được ghi là khắc hay bị khắc: đem ra so. */
  const others = c => { const [lane] = where(c.by, c.vs); return names.filter(n => n !== c.by && n !== c.vs && !listed.has(`${n}|${c.vs}`) && data.builds[n]?.[lane]); };
  /** `rank`: tướng khắc chế được chấm cao hơn bao nhiêu phần tướng khác khi cùng gặp một địch. `side`: chiều khắc chế đúng bao nhiêu phần. */
  const run = (score, only = () => true) => {
    const list = data.counters.filter(only), beats = (x, y) => x > y ? 1 : x === y ? 0.5 : 0, out = {n: list.length, rank: 0, side: 0, right: 0, wrong: 0, ties: 0}, rows = [];
    for (const c of list) {
      const [a, b] = where(c.by, c.vs), mine = score(c.by, c.vs, a, b), rest = others(c), side = beats(mine, score(c.vs, c.by, b, a)), rank = rest.reduce((s, n) => s + beats(mine, score(n, c.vs, a, b)), 0) / rest.length;
      out.rank += rank / list.length; out.side += side / list.length;
      out[side === 1 ? 'right' : side ? 'ties' : 'wrong']++;
      rows.push({key: c.vs, side, rank});
    }
    return Object.defineProperty(out, 'rows', {value: rows});
  };
  return {where, others, run};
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
  const {loadData} = await import('../app/build.mjs'), {edge} = await import('./meet.js'), {pair} = await import('./pair.js');
  const data = loadData(), core = {...data.core, meta: data.meta, builds: data.builds}, {run} = counterBench(data);
  const score = (a, b) => edge(core, a, b);
  const synergy = pairBench(data)((a, b) => {
    const l = pair(core, a, b);
    return l.length ? l[0].w + l.slice(1).reduce((s, x) => s + x.w * 0.3, 0) : 0;
  });
  console.log(JSON.stringify({all: run(score), aside: run(score, held), synergy}, null, 2));
}
