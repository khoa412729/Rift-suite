// Khớp trọng số của lab/meet.js với các cặp khắc chế đã đối chiếu: node lab/fit.mjs
// In ra độ đúng khi kiểm tra chéo và bảng WEIGHTS để chép vào meet.js. Nhóm cất riêng (`held`) không được dùng ở đây.
import {loadData} from '../app/build.mjs';
import {FACET_IDS, crowd, facets} from './meet.js';
import {counterBench, fold, held} from './bench.mjs';

const data = loadData(), core = {...data.core, builds: data.builds, meta: data.meta}, {others, run} = counterBench(data), open = data.counters.filter(c => !held(c)), names = Object.keys(data.champions);
const memo = new Map(), raw = (a, b) => { const k = `${a}|${b}`; if (!memo.has(k)) memo.set(k, facets(core, a, b).map(x => x?.[0] ?? 0)); return memo.get(k); };
/** Những tướng có điều đó. Chỉ một tướng có thì không kiểm chéo được giữa các tướng, khớp sẽ chỉ học riêng tướng đó: giữ ở mức chung, tính theo độ dao động trong chính các cặp của tướng ấy. */
const owners = FACET_IDS.map((_, i) => names.filter(a => names.some(b => b !== a && raw(a, b)[i]))), ALONE = owners.map(l => l.length < 2);
const size = FACET_IDS.map((_, i) => { const v = (ALONE[i] ? owners[i] : names).flatMap(a => names.filter(b => b !== a).map(b => raw(a, b)[i])), m = v.reduce((s, x) => s + x, 0) / v.length; return Math.sqrt(v.reduce((s, x) => s + (x - m) ** 2, 0) / v.length) || 1; });
/** Lợi thế của mình trừ đi lợi thế của người kia, mỗi điều chia cho độ dao động của nó. */
const lead = (a, b) => { const x = raw(a, b), y = raw(b, a); return x.map((v, i) => (v - y[i]) / size[i]); };
const often = crowd(core), levels = Object.fromEntries(names.map(a => { const l = often.filter(([n]) => n !== a), all = l.reduce((s, x) => s + x[1], 0); return [a, l.reduce((s, [n, use]) => lead(a, n).map((v, i) => s[i] + v * use / all), FACET_IDS.map(() => 0))]; }));
/** Như `edge`: trừ mức thường của mỗi tướng ở từng điều, để trọng số được khớp đúng trên con số mà app dùng. */
const gap = (a, b) => lead(a, b).map((v, i) => v - levels[a][i] + levels[b][i]);

/** Khi dữ liệu không nói gì thì mỗi điều vẫn đáng một chút như nhau, thay vì bằng không: số cặp quá ít để bác bỏ hẳn một cơ chế. */
const PRIOR = 0.1, HOLD = 0.05;
/** Hồi quy logistic, trọng số không âm: người khắc chế phải hơn 12 tướng cùng đường và hơn chính người bị khắc. */
function train(rows) {
  const pairs = rows.flatMap((c, i) => { const good = gap(c.by, c.vs), rest = others(c), less = (b, m) => [good.map((v, k) => v - b[k]), m]; return [...Array.from({length: 12}, (_, j) => less(gap(rest[(i * 7 + j * 13) % rest.length], c.vs), 1)), less(gap(c.vs, c.by), 4)]; }), total = pairs.reduce((s, p) => s + p[1], 0);
  let w = FACET_IDS.map(() => PRIOR);
  for (let step = 0; step < 300; step++) {
    const slope = w.map(v => HOLD * (v - PRIOR));
    for (const [d, m] of pairs) { const p = m / total / (1 + Math.exp(d.reduce((s, v, k) => s + v * w[k], 0))); d.forEach((v, k) => { slope[k] -= p * v; }); }
    w = w.map((v, k) => ALONE[k] ? v : Math.max(0, v - 0.5 * slope[k]));
  }
  return w;
}
const scoreBy = w => (a, b) => gap(a, b).reduce((s, v, k) => s + v * w[k], 0);
// Đo bản đưa vào sản phẩm bằng node lab/bench.mjs.
const cross = {n: 0, rank: 0, side: 0};
for (let seed = 0; seed < 3; seed++) for (let f = 0; f < 5; f++) {
  const out = c => fold(c, `@${seed}`) === f, r = run(scoreBy(train(open.filter(c => !out(c)))), c => !held(c) && out(c));
  cross.n += r.n; cross.rank += r.rank * r.n; cross.side += r.side * r.n;
}
console.log(`kiểm tra chéo: xếp hạng ${(cross.rank / cross.n).toFixed(3)}, đúng chiều ${(cross.side / cross.n).toFixed(3)}`);
const w = train(open);
console.log(`WEIGHTS = {${FACET_IDS.map((id, i) => `${id}: ${(w[i] / size[i]).toFixed(2)}`).join(', ')}}`);
