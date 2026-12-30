import test from 'node:test';
import assert from 'node:assert/strict';
import {loadData} from '../../app/build.mjs';
import {unit} from '../unit.js';
import {grind, strike} from '../score.js';

const {core} = loadData(), item = "Lord Dominik's Regard";
const dummy = {hp: 4000, armor: 100, mr: 100, sum: () => 0};
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, `${a} khác ${b}`);

// Ảnh trang bị của chủ dự án 11/12. Mức giữa hai đầu nội suy tuyến tính như trước.
test('Nỏ Thần Dominik dựa trên máu cộng thêm của địch, đạt 12% ở 1.200 máu cộng thêm', () => {
  const worn = unit(core, 'Jinx', [item]), off = unit(core, 'Jinx', [item], ['giant']);
  assert.equal(worn.sum('giant'), 12);
  assert.equal(worn.sum('giantcap'), 1200);
  for (const [bhp, bonus] of [[0, 0], [600, 0.06], [1200, 0.12], [2000, 0.12]]) {
    const y = {...dummy, bhp};
    close(strike(core, worn, y).p / strike(core, off, y).p, 1 + bonus);
  }
  close(grind(core, worn, dummy), grind(core, off, dummy));
});

test('Nỏ Thần Dominik không phụ thuộc máu người mua và không lấy tổng máu địch để điền phần chưa biết', () => {
  for (const extra of [0, 2500]) {
    const parts = [`=hp${extra}`, item], worn = unit(core, 'Jinx', parts), off = unit(core, 'Jinx', parts, ['giant']);
    close(strike(core, worn, dummy).p, strike(core, off, dummy).p);
    const foe = unit(core, 'Garen', ['=hp1200']);
    close(strike(core, worn, foe).p / strike(core, off, foe).p, 1.12);
  }
});

test('đổi mốc theo bản cập nhật chỉ thay độ dốc, không làm tăng trần sát thương', () => {
  const revised = {...core, items: {...core.items, [item]: core.items[item].replace('giantcap1200', 'giantcap1500')}};
  const worn = unit(revised, 'Jinx', [item]), off = unit(revised, 'Jinx', [item], ['giant']);
  for (const [bhp, bonus] of [[1200, 0.096], [1500, 0.12]]) {
    const y = {...dummy, bhp};
    close(strike(revised, worn, y).p / strike(revised, off, y).p, 1 + bonus);
  }
});
