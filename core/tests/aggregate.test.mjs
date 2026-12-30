import test from 'node:test';
import assert from 'node:assert/strict';
import {loadData} from '../../app/build.mjs';
import {read} from '../../lab/read.js';

const {core} = loadData();
const rows = new Map();
for (const [n, moves] of Object.entries(core.ranks.champions)) for (const [key, fields] of Object.entries(moves)) {
  for (const [field, [id, ...values]] of Object.entries(fields)) rows.set(id, {n, key, field, values});
}

test('dãy thay đổi ở bậc giữa phải báo ngay cả khi hai đầu không đổi', () => {
  for (const [id, expected] of [
    [816, [55, 45, 40]], [1206, [3.3, 3, 2.8, 2.5]], [1339, [6.8, 5.5, 4.3, 3]], [1538, [12, 8, 4, 0.5]],
    [254, [100, 100, 0]], [905, [35, 38, 40, 42]], [768, [2, 2.3, 2.5]],
  ]) assert.deepEqual(rows.get(id).values, expected, String(id));
});

test('số gộp trong chuỗi chiến đấu khớp các thành phần khi đủ điều kiện', () => {
  // Mỗi cấu hình chỉ so phần cơ bản. Có hàng là sát thương trên mỗi giây hoặc mỗi lượt trúng.
  for (const [ids, scale = 1, kind = 'damage'] of [
    [[434, 435]], [[494, 495], 3], [[509, 510]], [[819, 820], 1, 'shield'],
    [[1358, 1359]], [[1378, 1380]], [[1393, 1394]], [[1407, 1408]], [[1444, 1445]],
    [[988, 989]], [[1131, 1129], 4], [[1519, 1518], 5], [[1593, 1594]], [[1605, 1606]], [[1637, 1638]], [[1707, 1708]],
    [[1749, 1746], 6], [[525], 3, 'mend'], [[1067], 2], [[1400], 8, 'heal'], [[1747], 7, 'mend'],
  ]) {
    const {n, key, values} = rows.get(ids[0]), f = read(core.champions[n][key]);
    const total = values.map((x, i) => x * scale + (ids.length > 1 ? rows.get(ids[1]).values[i] : 0));
    const terms = (kind === 'damage' ? f.damage : f.effects[kind]).filter(e => !e.terms[0].unit);
    if (ids[0] === 988) {
      // Nilah R tách riêng vòng xoay và lần kéo. Không được mất thành phần hoặc cộng thêm tổng lần nữa.
      assert.deepEqual(terms.map(e => e.terms[0].v), [[60, 160], [125, 325]]);
      assert.deepEqual(terms.map(e => e.terms[1].v), [[50, 50], [120, 120]]);
      assert.ok(terms.every(e => e.type === 'p' && e.terms[1].unit === 'bad' && e.times === 1));
      assert.deepEqual(total, [185, 335, 485]);
      assert.deepEqual([0, 1].map(i => terms.reduce((s, e) => s + e.terms[0].v[i], 0)), [total[0], total.at(-1)]);
    } else assert.ok(terms.some(e => e.terms[0].v[0] === total[0] && e.terms[0].v[1] === total.at(-1)), n + ' ' + key);
  }
});

test('tách giây, phần trăm, khoảng cách và số lần', () => {
  for (const [id, scale, kind] of [[234, 4, 'damage'], [245, 2.5, 'damage'], [118, 0.5, 'mp'], [771, 0.5, 'damage'], [835, 0.5, 'damage']]) {
    const {n, key, values} = rows.get(id), f = read(core.champions[n][key]);
    const [lo, hi] = (kind === 'damage' ? f.damage : f.effects[kind])[0].terms[0].v;
    assert.deepEqual([lo * scale, hi * scale], [values[0], values.at(-1)], n);
  }
  assert.equal(rows.get(1607).values.at(-1) * 100, read(core.champions.Vex.R).range);
  assert.equal(rows.get(204).values.at(-1), read(core.champions.Caitlyn.R).range);
  assert.equal(rows.get(205).values.at(-1), 5);
  assert.equal(read(core.champions.Caitlyn.W).charges, 2);
});

test('đúng thuộc tính, đúng nhánh của chiêu ở cả hai đầu dãy', () => {
  const move = (name, key) => read(core.champions[name][key]);
  const term = (d, unit = '') => d.terms.find(t => t.unit === unit)?.v;
  const ends = (id, adjust = 0) => [rows.get(id).values[0] - adjust, rows.get(id).values.at(-1) - adjust];
  const speed = move('Draven', 'W').effects;
  assert.deepEqual(term(speed.as[0]), ends(298));
  assert.deepEqual(term(speed.ms[0]), ends(299));
  assert.deepEqual(speed.ms[0].for, [1.5, 1.5]);
  const bard = move('Bard', 'W').effects;
  assert.deepEqual(term(bard.ms[0]), ends(147));
  assert.deepEqual(term(bard.mend[0]), ends(149).map(v => v * 2));
  const sion = move('Sion', 'W');
  assert.deepEqual(term(sion.damage[0], 'max'), ends(1323));
  assert.deepEqual(term(sion.effects.shield[0], 'own'), ends(1321));
  assert.deepEqual(term(move('Annie', 'R').damage[2]), ends(97));
  // Đòn gốc đã có 100% AD.
  assert.deepEqual(term(move('Ashe', 'Q').damage[0], 'ad'), ends(104, 100));
  assert.deepEqual(term(move('Fiora', 'E').damage[0], 'ad'), ends(355, 100));
  assert.deepEqual(term(move('Twitch', 'E').damage[0], 'bad'), [175, 175]);
  assert.deepEqual(term(move('Twitch', 'E').damage[1], 'ap'), [175, 175]);
});
