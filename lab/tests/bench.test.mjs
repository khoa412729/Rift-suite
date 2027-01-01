import test from 'node:test';
import assert from 'node:assert/strict';
import {loadData} from '../../app/build.mjs';
import {counterBench, held, interval} from '../bench.mjs';
import {against, edge} from '../meet.js';

const data = loadData(), core = {...data.core, builds: data.builds, meta: data.meta}, {run, listing} = counterBench(data), lab = (a, b) => edge(core, a, b);

test('khoảng tin cậy chạy lại ra cùng một số, chứa giá trị đo được, và rộng hơn khi ít tướng', () => {
  const all = run(lab), side = r => r.side, [lo, hi] = interval(all.rows, side);
  assert.deepEqual(interval(all.rows, side), [lo, hi]);
  assert.ok(lo < all.side && all.side < hi && hi - lo > 0.05);
  const few = run(lab, held), [a, b] = interval(few.rows, side);
  assert.ok(b - a > hi - lo, `${a} ${b} so với ${lo} ${hi}`);
  assert.equal(all.right + all.wrong + all.ties, all.n);
});

test('so với các tướng được ghi nhiều ngang nhau thì mốc đếm số lần được ghi không còn lợi thế, còn Lab vẫn hơn mức ngẫu nhiên', () => {
  const count = run(listing), all = run(lab);
  assert.ok(count.rank > 0.7, 'bảng thiên về tướng quen thuộc nên chỉ đếm đã xếp hạng cao');
  assert.ok(count.even === 0.5 && all.even > 0.6, JSON.stringify({count, all}));
});

test('điểm app dùng khi chọn và cấm cũng đúng chiều, không chỉ điểm tương đối của bộ đo', () => {
  const shown = run((a, b) => against(core, a, [{name: b, near: 1}]).reduce((s, x) => s + x.w, 0));
  assert.ok(shown.side > 0.72 && shown.rank > 0.7, JSON.stringify(shown));
});
