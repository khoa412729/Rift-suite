import test from 'node:test';
import assert from 'node:assert/strict';
import {loadData} from '../../app/build.mjs';
import {kitOf, unit} from '../unit.js';
import {strike} from '../score.js';
import {change, locate} from '../revise.js';

const {core} = loadData(), dummy = {hp: 3000, mr: 100, armor: 100, sum: () => 0};
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, `${a} khác ${b}`);
const hit = (name, parts = [], y = dummy) => strike(core, unit(core, name, parts), y);

test('hồi từ sát thương kỹ năng không hút máu từ đòn đánh hay hiệu ứng kèm đòn đánh', () => {
  // Ảnh Ambessa 7.3h, hàng 0074. Tính trung bình hai đầu. Nội tại của chiêu cuối không chờ kích hoạt.
  const f = kitOf(core, 'Ambessa').at(-1).f;
  assert.deepEqual(f.effects.spellvamp?.[0].terms[0].v, [12.5, 17.5]);
  for (const [name, fraction] of [['Morgana', 0.2], ['Ambessa', 0.15]]) {
    const normal = hit(name), faster = hit(name, ['=as120 a:m50']);
    assert.ok(normal.heal > 0 && faster.hits > normal.hits, name);
    close(normal.heal, (normal.p + normal.m - normal.hits) * fraction);
    close(normal.heal, faster.heal);
    // Ambessa đã xuyên 20% giáp ở bậc giữa. Bỏ 100 giáp chỉ bỏ 80 điểm có hiệu lực.
    const exposed = hit(name, [], {...dummy, armor: 0, mr: 0});
    close(exposed.heal, normal.heal * (name === 'Ambessa' ? 1.8 : 2));
    close(exposed.heal, (exposed.p + exposed.m - exposed.hits) * fraction);
  }
});

test('hút máu vật lý tính cả đòn đánh và kỹ năng vật lý, không tính sát thương phép', () => {
  // Nasus, Riot 7.0c. Mô hình giữa trận dùng trung bình hai đầu 6% và 24%.
  const normal = hit('Nasus'), extra = hit('Nasus', ['=a:m100']);
  assert.ok(extra.m > normal.m && normal.hits > 0);
  // Chiêu 1 Nasus là đòn đánh cường hóa. Thêm chiêu vật lý độc lập để thử nhánh ngoài đòn đánh.
  const c = {...core, champions: {Nasus: {...core.champions.Nasus, W: 'p100 cd8'}}};
  const more = strike(c, unit(c, 'Nasus', []), dummy);
  assert.ok(more.p > more.hits);
  close(more.heal - normal.heal, (more.p - normal.p) * 0.15);
  close(normal.heal, normal.p * 0.15);
  close(extra.heal, normal.heal);
});

test('cập nhật đúng loại hút máu, giữ điều kiện và không thay số trùng của loại khác', () => {
  const update = (name, line) => locate(core.champions[name], [{title: name, lines: [change(line)]}]).facts;
  assert.deepEqual(update('Morgana', 'Spell Vamp: 20% → 15%'), [{key: 'P', was: 'spellvamp20', now: 'spellvamp15'}]);
  assert.deepEqual(update('Morgana', 'Physical Vamp: 20% → 15%'), []);
  assert.deepEqual(update('Morgana', 'Ability Vamp: 20% → 15%'), [{key: 'P', was: 'spellvamp20', now: 'spellvamp15'}]);
  assert.deepEqual(update('Morgana', 'Omnivamp: 20% → 15%'), []);
  assert.deepEqual(update('Nasus', 'Hút máu toàn phần: 6/12/18/24% → 5/10/15/20%'), []);
  assert.deepEqual(update('Ambessa', 'Hút máu từ kỹ năng: 12,5/15/17,5% → 13/16/18%'), [{key: 'R', was: 'perm:spellvamp12.5~17.5', now: 'perm:spellvamp13~18'}]);
  assert.deepEqual(update('Nasus', 'Physical Vamp: 6/12/18/24% → 5/10/15/20%'), [{key: 'P', was: 'physvampL6~24', now: 'physvampL5~20'}]);
});
