import test from 'node:test';
import assert from 'node:assert/strict';
import {loadData} from '../../app/build.mjs';
import {kitOf, unit} from '../unit.js';
import {strike} from '../score.js';
import {measure} from '../measure.js';
import {damageOf} from '../fight.js';
import {change, locate} from '../revise.js';

const data = loadData(), core = {...data.core, builds: data.builds};
const dummy = {hp: 3000, armor: 0, mr: 0, sum: () => 0};
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, `${a} khác ${b}`);
// Chỉ đổi thời gian kích hoạt, không đổi số đòn. Nội tại đã học tiếp tục tác dụng khi chưa bật chiêu.
const sample = (name, key, text) => {
  const c = {...core, champions: {[name]: {...core.champions[name], P: '', Q: '', W: '', E: '', R: '', [key]: text}}};
  const x = unit(c, name, []);
  return {x, hit: strike(c, x, dummy), deal: measure(c, name).deal, total: damageOf(c, name)};
};

test('mỗi đòn thứ ba thường trực không mất tác dụng trong lúc chờ hồi chiêu', () => {
  const check = (prefix, time) => sample('Vayne', 'W', `${prefix}t150 for${time} cd20`);
  const short = check('3:perm:', 1), long = check('3:perm:', 5);
  close(short.hit.t, short.hit.p / short.x.ad / 3 * 150);
  close(short.hit.t, long.hit.t);
  close(short.deal.t, long.deal.t);
  close(short.total, long.total);
  // Nếu chỉ có hiệu lực khi bật, kéo dài hiệu lực phải làm tăng cả ba phép tính.
  const small = check('3:', 1), large = check('3:', 5);
  assert.ok(large.hit.t > small.hit.t && large.deal.t > small.deal.t && large.total > small.total);
  assert.ok(large.hit.t < long.hit.t);
});

test('ghi đúng nhịp nội tại và tách phần tốc độ đánh khi kích hoạt', () => {
  for (const [name, key, every] of [['Vayne', 'W', 3], ['Kennen', 'W', 5], ['Twisted Fate', 'E', 4], ['Jax', 'R', 3]]) {
    const {f} = kitOf(core, name).find(k => k.key === key);
    assert.ok(f.damage.some(d => Number(d.when[0]) === every && d.when.includes('perm')), name);
  }
  // Ảnh 7.3h các hàng 1499–1501. Kích hoạt tăng thêm tốc đánh ngoài phần thường trực.
  const name = 'Twisted Fate', text = core.champions[name].E, full = sample(name, 'E', text);
  const rest = sample(name, 'E', text.replace(' as20~35', '')), none = sample(name, 'E', text.replace(' as20~35', '').replace('perm:as15~30', ''));
  const swings = o => o.hit.p / o.x.ad;
  close(swings(rest) / swings(none), (full.x.as + full.x.ratio * 0.225) / full.x.as);
  close(swings(full) / swings(none), (full.x.as + full.x.ratio * (0.225 + 0.275 * 3 / 15.5)) / full.x.as);
  for (const key of ['total', 'deal']) {
    const d = o => key === 'total' ? o.total : o.deal.all;
    assert.ok(d(full) > d(rest) && d(rest) > d(none));
  }
});

test('chiêu 2 Vayne tăng tốc đánh và hút máu toàn phần trong ba giây, sát thương chuẩn vẫn mỗi ba đòn', () => {
  const {x, hit} = sample('Vayne', 'W', core.champions.Vayne.W);
  const swings = hit.p / x.ad;
  close(swings, (x.as + x.ratio * 0.175 * 3 / 16.5) * 8 * 0.8);
  close(hit.t, swings / 3 * dummy.hp * 0.0775);
  close(hit.heal, (hit.p + hit.t) * 0.10 * 3 / 16.5);
  // Bản cập nhật đổi sát thương nội tại phải giữ cả điều kiện số đòn và tính thường trực.
  const {facts} = locate(core.champions.Vayne, [{title: 'Silver Bolts', lines: [change('Passive Damage: 5.5%/7%/8.5%/10% → 6%/7%/8%/9%')]}]);
  assert.deepEqual(facts, [{key: 'W', was: '3:perm:t5.5~10max', now: '3:perm:t6~9max'}]);
});
