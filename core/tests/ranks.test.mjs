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

test('khống chế theo bậc dùng thời gian của đúng hiệu ứng', () => {
  const slow = (name, key) => ability(name, key).effects.slow[0].for;
  assert.deepEqual(slow('Evelynn', 'W'), [1, 1.75]);
  assert.deepEqual(slow('Gnar', 'R'), [1.25, 1.75]);
  assert.deepEqual(terms('Gnar', 'R', 'stun'), [['', 1.25, 1.75]]);
  assert.deepEqual(terms('Hwei', 'E', 'root'), [['', 1.25, 2]]);
  assert.deepEqual(terms('Nautilus', 'R', 'knockup'), [['', 1, 1]]);
  assert.deepEqual(terms('Nautilus', 'R', 'stun'), [['', 1, 2]]);
});

test('làm chậm của Senna theo công cộng thêm và sức mạnh phép thuật, tăng thời gian theo bậc', () => {
  assert.deepEqual(terms('Senna', 'Q', 'slow'), [['', 15, 15], ['bad', 10, 10], ['ap', 6, 6]]);
  assert.deepEqual(ability('Senna', 'Q').effects.slow[0].for, [0.75, 1.5]);
});

test('thời gian đi cùng đúng hiệu ứng, không nhầm với câm lặng, vận chiêu hay hồi chiêu', () => {
  for (const [name, key, word, a, b] of [
    ['Akali', 'W', 'invis', 5.5, 7], ['Senna', 'E', 'invis', 6, 7.5],
    ['Camille', 'R', 'lock', 2, 3], ['Twisted Fate', 'R', 'sight', 6, 8],
  ]) assert.deepEqual(terms(name, key, word), [['', a, b]], name);
  assert.deepEqual(terms('Akali', 'W', 'ms'), [['', 35, 50]]);
  assert.deepEqual(terms('Garen', 'Q', 'silence'), [['', 1.5, 1.5]]);
  assert.deepEqual(ability('Garen', 'Q').effects.ms[0].for, [2, 3.5]);
  assert.deepEqual(ability('Sivir', 'R').effects.ms[0].for, [8, 12]);
  assert.deepEqual(ability("Vel'Koz", 'Q').effects.slow[0].for, [1, 2.5]);
});

test('chiêu 2 Fiddlesticks khóa đòn đánh khi vận, sát thương cuối đổi theo bậc', () => {
  const f = ability('Fiddlesticks', 'W');
  assert.ok(f.has.has('channel') && f.has.has('noaa'));
  assert.equal(f.over, 2);
  // Ảnh 7.3h hàng 0350 và 0352. Số trong thông báo 7.0d cũ hơn và khác ảnh.
  assert.deepEqual(f.damage[0].terms[0].v, [60, 150]);
  assert.deepEqual(f.damage[1].terms.map(t => [t.unit, ...t.v]), [['miss', 10, 14.5]]);
});

test('hàng 1043 của Olaf là tốc chạy, không dùng làm dãy hệ số công kích', () => {
  assert.deepEqual(terms('Olaf', 'R', 'ad'), [['', 5, 25], ['bad', 20, 20]]);
  assert.deepEqual(terms('Olaf', 'R', 'msp'), [['', 20, 70]]);
  assert.deepEqual(ability('Olaf', 'R').effects.msp[0].for, [1, 1]);
});

test('các mốc của một lượt trúng phải chỉ rõ chiêu, đơn vị và thứ tự hợp lý', () => {
  for (const name of Object.keys(champions)) for (const key of 'PQWER') {
    const f = ability(name, key), id = name + ' ' + key;
    for (const w of ['minhit', 'monstercap', 'monsterhp', 'monsters', 'minions', 'rawleech', 'monsterheal', 'minionheal']) {
      const e = f.effects[w];
      if (!e) continue;
      assert.ok(f.damage.length > 0, id);
      if (['minhit', 'monstercap'].includes(w)) {
        const when = e[0].when;
        assert.equal(f.damage.filter(d => !when.length || d.when.join(':') === when.join(':')).length, 1, id);
      }
      if (w === 'monsterhp') {
        assert.ok(!f.effects.monstercap, id);
        assert.equal(f.damage.filter(d => d.terms.some(t => ['max', 'miss', 'cur'].includes(t.unit))).length, 1, id);
      }
      assert.equal(e.length, 1, id);
      assert.equal(e[0].terms.length, 1, id);
      const [{unit, v}] = e[0].terms;
      assert.equal(unit, '', id);
      assert.ok(v.every(n => Number.isFinite(n) && n > 0), id);
    }
    const low = f.effects.minhit?.[0].terms[0].v, cap = f.effects.monstercap?.[0].terms[0].v;
    if (low && cap) assert.ok(low.every((v, i) => v <= cap[i]), id);
    if (f.has.has('windup')) assert.ok(f.has.has('channel'), id);
    if (f.has.has('drduring')) {
      assert.ok(f.has.has('suppress'), id);
      assert.deepEqual(f.effects.drduring[0].for, f.effects.suppress[0].terms[0].v, id);
    }
  }
});
