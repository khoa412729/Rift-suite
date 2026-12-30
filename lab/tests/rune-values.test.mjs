import test from 'node:test';
import assert from 'node:assert/strict';
import {loadData} from '../../app/build.mjs';
import {unit, worth, factsOf} from '../unit.js';
import {read} from '../read.js';
import {strike} from '../score.js';

const {core} = loadData(), close = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, `${a} khác ${b}`);
const rune = n => read(factsOf(core, n));

test('Suối Nguồn Sinh Mệnh tăng cả hai phần hồi khi người mang ngọc đánh gần', () => {
  const f = rune('Font of Life');
  for (const [n, factor] of [['Garen', 1.3], ['Ahri', 1]]) {
    const u = unit(core, n, ['=ap100']);
    close(worth(u, f.effects.heal[0].terms, u), (u.hp * 0.01 + 5) * factor);
    close(worth(u, f.effects.mend[0].terms, u), (u.hp * 0.015 + 5) * factor);
  }
});

test('Nhịp Độ Chết Người đủ sáu cộng dồn giữ cả phần thập phân', () => {
  for (const [n, each] of [['Garen', 6], ['Ahri', 4.8]]) close(unit(core, n, ['Lethal Tempo']).sum('as'), 6 * each);
});

test('mức cộng 3% máu từ Lan Tràn tương ứng ít nhất ba mươi cộng dồn', () => {
  const bare = unit(core, 'Garen', []), full = unit(core, 'Garen', ['Overgrowth']);
  close(full.hp, (bare.hp + 3 * 30) * 1.03);
});

test('Bậc Thầy Nguyên Tố tăng sát thương chiêu cuối diện rộng 5%, đơn mục tiêu 10%, hồi máu 10%', () => {
  const target = {hp: 3000, armor: 0, mr: 0, sum: () => 0};
  for (const [tag, ratio] of [['group', 1.05], ['', 1.1]]) {
    const x = {...core, champions: {Ahri: {...core.champions.Ahri, P: '', Q: '', W: '', E: '', R: `m100 heal100 ${tag}`}}};
    const hit = items => strike(x, unit(x, 'Ahri', items), target), a = hit([]), b = hit(['Axiom Arcanist']);
    close(b.m / a.m, ratio);
    close(b.heal / a.heal, 1.1);
  }
});

test('ngọc có riêng chỉ số thích ứng dùng đúng cặp sức mạnh công kích và phép thuật', () => {
  // Cùng một ước lượng thời gian có ngọc nên so tỉ số giữa hai hướng, không đặt sẵn thời gian tác dụng.
  for (const [n, ad, ap] of [['Conqueror', 24, 39], ['Eyeball Collector', 12, 24], ['Zombie Ward', 7.5, 15], ['Absolute Focus', 10, 16.65], ['Gathering Storm', 8, 16]]) {
    const a = unit(core, 'Garen', ['=ad100', n]), b = unit(core, 'Ahri', ['=ap100', n]);
    assert.ok(a.bad > 100 && b.ap > 100, n);
    close((b.ap - 100) / (a.bad - 100), ap / ad);
  }
});
