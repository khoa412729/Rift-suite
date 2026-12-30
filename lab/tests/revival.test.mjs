// Ảnh chủ dự án, items3, mục 14 (đếm từ 0). Máu cơ bản ở cấp hiện tại, không phải toàn bộ máu.
import test from 'node:test';
import assert from 'node:assert/strict';
import {loadData} from '../../app/build.mjs';
import {unit, revival} from '../unit.js';
import {afterRevival} from '../score.js';
const core = loadData().core, ga = 'Guardian Angel';
const hero = (parts = [], name = 'Ezreal', drop) => unit(core, name, [ga, ...parts], drop);

test('hồi sinh sau đòn chí tử, không dựa trên máu cộng thêm, nhận lại toàn bộ năng lượng', () => {
  const e = hero(), more = hero(['Heartsteel', 'Manamune']);
  assert.ok(more.hp > e.hp && more.mana > e.mana);
  assert.equal(revival(e, {lethal: false, ready: true}), null);
  assert.equal(revival(e, {lethal: true, ready: false}), null);
  assert.equal(revival(e, {}), null);
  assert.equal(revival(unit(core, 'Ezreal', []), {lethal: true, ready: true}), null);
  assert.equal(revival(hero([], 'Ezreal', ['revive']), {lethal: true, ready: true}), null);
  for (const x of [e, more]) {
    const r = revival(x, {lethal: true, ready: true});
    assert.deepEqual(r, {hp: e.hp / 2, mana: x.mana, delay: 4, cd: 180});
  }
  assert.equal(revival(hero([], 'Garen'), {lethal: true, ready: true}).mana, 0);
});

test('bốn giây bất động không dùng để đánh, không tính thêm thời gian nếu trận đã kết thúc', () => {
  const r = {hp: 700, delay: 4};
  assert.equal(afterRevival(r, 5, 8, 200), 0);
  assert.equal(afterRevival(r, 4, 8, 200), 0);
  assert.equal(afterRevival(r, 3, 8, 200), 1);
  assert.equal(afterRevival(r, 3, 15, 200), 3.5);
  assert.equal(afterRevival(r, 3, 15, 400), 1.75);
  assert.equal(afterRevival(null, 3, 15, 400), 0);
});
