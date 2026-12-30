// Mô tả và hàng chỉ số đối chiếu riêng. Xem nguồn của từng thay đổi trong core/README.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {read} from '../../lab/read.js';

const champions = JSON.parse(fs.readFileSync(new URL('../champions.json', import.meta.url)));
const ability = (name, key) => read(champions[name][key]);
const terms = (name, key, effect) => {
  const f = ability(name, key);
  return (effect ? f.effects[effect] : f.damage)?.[0]?.terms.map(t => [t.unit, ...t.v]);
};

test('tỉ lệ hồi máu theo sát thương của Warwick không lấy nhầm sát thương gốc', () => {
  assert.deepEqual(terms('Warwick', 'Q', 'leech'), [['', 42.5, 80]]);
  assert.deepEqual(terms('Warwick', 'R', 'leech'), [['', 100, 100]]);
});

test('chiêu cuối của Ekko tách đúng lượng máu hồi cơ bản và sát thương phép', () => {
  assert.deepEqual(terms('Ekko', 'R'), [['', 200, 500], ['ap', 150, 150]]);
  assert.deepEqual(terms('Ekko', 'R', 'heal'), [['', 150, 250], ['ap', 50, 50]]);
});

test('chiêu 2 của Norra vừa gây sát thương phép vừa đưa sang chiều khác', () => {
  const f = ability('Norra', 'W');
  assert.ok(f.has.has('banish'));
  assert.equal(f.damage[0]?.type, 'm');
  assert.deepEqual(terms('Norra', 'W'), [['', 65, 185], ['ap', 40, 40]]);
});

test('thời gian tích lại chiêu 2 của Kalista và độ làm chậm thay đổi khi nâng bậc', () => {
  assert.deepEqual(ability('Kalista', 'W').cd, [45, 30]);
  for (const [n, k, a, b] of [['Kalista', 'E', 15, 45], ['Braum', 'R', 40, 60], ['Brand', 'R', 30, 50], ['Lissandra', 'R', 30, 60]]) {
    assert.deepEqual(terms(n, k, 'slow'), [['', a, b]], n);
  }
});

test('Dr. Mundo hồi theo sát thương đã nhận, chiêu cuối tách máu tăng thêm, sức mạnh công kích và hồi dần', () => {
  const w = ability('Dr. Mundo', 'W'), r = ability('Dr. Mundo', 'R');
  assert.ok(!w.has.has('leech') && w.has.has('halfmiss'));
  assert.deepEqual(terms('Dr. Mundo', 'W', 'recover'), [['', 30, 45]]);
  assert.deepEqual(terms('Dr. Mundo', 'R', 'hp'), [['miss', 25, 35]]);
  assert.deepEqual(terms('Dr. Mundo', 'R', 'ad'), [['bhp', 4, 7]]);
  assert.deepEqual(terms('Dr. Mundo', 'R', 'heal'), [['own', 15, 55]]);
  assert.deepEqual(r.effects.heal[0].for, [10, 10]);
});

test('không sao chép dãy điểm cơ bản sang hệ số hoặc ngược lại khi trùng số ở bậc đầu', () => {
  for (const [name, key, start, end, ratio, duration] of [
    ["Kai'Sa", 'R', 100, 150, 100, 2], ['Lee Sin', 'W', 100, 280, 100, 2],
    ['Lulu', 'E', 60, 180, 60, 2.5], ['Zilean', 'W', 45, 120, 45, 3],
  ]) {
    const t = terms(name, key, 'shield');
    assert.deepEqual(t[0], ['', start, end], name);
    assert.deepEqual(t.find(([k]) => k === 'ap'), ['ap', ratio, ratio], name);
    assert.deepEqual(ability(name, key).effects.shield[0].for, [duration, duration], name);
  }
  assert.deepEqual(terms("Kai'Sa", 'R', 'shield')[1], ['ad', 80, 160]);
  assert.deepEqual(terms('Senna', 'Q', 'mend'), [['', 40, 130], ['bad', 40, 40], ['ap', 25, 25]]);
  assert.deepEqual(terms('Rammus', 'W', 'armor'), [['', 30, 30], ['ar', 30, 60]]);
});
