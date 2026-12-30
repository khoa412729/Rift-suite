// Nguồn gỡ riêng cho người nhận. Một lần cho mỗi nút sẵn sàng, không gỡ hai lần cùng hiệu ứng.
import test from 'node:test';
import assert from 'node:assert/strict';
import {loadData} from '../../app/build.mjs';
import {gift} from '../aid.js';
import {unit, most} from '../unit.js';
import {read} from '../read.js';
import {draftOf} from '../../yi-lab/gear.mjs';
import {makeBuild} from '../../app/src/build.js';
import {cleansedTime} from '../score.js';

const data = loadData(), core = {...data.core, builds: data.builds, meta: data.meta};
const bell = "Mikael's Blessing";
const count = (name, items, drop) => {
  const sent = read(gift(core, unit(core, name, items, drop)));
  return sent.has.has('cleanse') ? most(sent, 'cleanse') || 1 : 0;
};

test('gỡ bằng chiêu và bằng trang bị là hai lượt độc lập cho cùng một đồng đội', () => {
  assert.equal(count('Milio', [], null), 1);
  assert.equal(count('Janna', [], null), 0);
  assert.equal(count('Janna', [bell], null), 1);
  assert.equal(count('Milio', [bell], null), 2);
  assert.equal(count('Milio', [bell], ['cleanse']), 1);
  assert.equal(count('Milio', ['Redemption'], null), 1);
});

test('không tốn hai lượt giải cho một lần trúng, không gỡ nhiều hơn thời gian bị giữ', () => {
  assert.equal(cleansedTime([2], 1, 2), 2);
  assert.equal(cleansedTime([2, 1], 1, 2), 3);
  assert.equal(cleansedTime([2, 1], .5, 1), 1.25);
  assert.equal(cleansedTime([2, 1], .5, 2), 1.5);
  for (const p of [0, .15, .28, .5, .8, 1]) {
    const two = cleansedTime([1.5, 1, 3, 2], p, 2);
    assert.ok(two >= cleansedTime([3, 1, 2, 1.5], p, 1) - 1e-10);
    assert.ok(two <= 7.5 * p + 1e-10);
    assert.ok(Math.abs(two - cleansedTime([2, 1.5, 1, 3], p, 2)) < 1e-10);
  }
});

test('địch nhiều khống chế, lời khuyên có thể mua được và không đếm mất lượt giải của đồng đội', () => {
  const b = makeBuild(data, draftOf('Milio', 'support', 'control'));
  const list = b.items.map(i => i.name);
  assert.ok(list.includes(bell));
  assert.ok(!list.includes('Redemption'));
  assert.equal(list.filter(n => data.items[n].group === 'active').length, 1);
});
