import test from 'node:test';
import assert from 'node:assert/strict';
import {loadData} from '../../app/build.mjs';
import {read} from '../read.js';
import {unit} from '../unit.js';
import {strike, effort, teamOf} from '../score.js';

const {core} = loadData(), force = 'Force of Nature', maw = 'Maw of Malmortius';
const sample = (items, state) => unit(core, 'Jinx', items, null, state);
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, `${a} khác ${b}`);

// Ảnh 11/12. Bốn là số cộng dồn, bảy là số giây giữ cộng dồn.
test('Giáp Thiên Nhiên chỉ tăng thêm kháng phép và tốc chạy khi đủ số cộng dồn còn hiệu lực', () => {
  const base = sample([]), early = sample([force]), full = sample([force], {spellStacks: 4});
  close(early.mr - base.mr, 60);
  close(early.sum('msp'), 4);
  for (const spellStacks of [0, 1, 2, 3]) close(sample([force], {spellStacks}).mr, early.mr);
  close(full.mr - early.mr, 70);
  close(full.sum('msp'), 10);
  close(full.sum('ms'), 0);
  close(sample([force], {spellStacks: 6}).mr, full.mr);
  const f = read(core.items[force]);
  assert.deepEqual(f.effects.spellstack[0].for, [7, 7]);
  assert.ok(!f.effects.spellstack[0].guess);
  assert.ok(!f.effects.ramp);
  const magic = u => strike(core, sample(['=a:m100']), u).m;
  assert.ok(magic(full) < magic(early));
});

test('Chùy Gai Malmortius chỉ cho hút máu sau khi sát thương phép làm máu xuống dưới 35%', () => {
  const active = magicHit => sample([maw], {magicHit});
  const hp = (before, after, ready = true) => ({before, after, ready});
  close(active().sum('vamp'), 0);
  close(active(hp(.7, .35)).sum('vamp'), 0);
  close(active(hp(.7, .34, false)).sum('vamp'), 0);
  close(active(hp(.35, .34)).sum('vamp'), 10);
  const f = read(core.items[maw]);
  assert.deepEqual(f.effects.mshield[0].for, [3, 3]);
  assert.deepEqual(f.cd, [70, 70]);
});

test('Giáp Thiên Nhiên chỉ tích từ sát thương phép kể cả trên đòn, không đếm dồn từng thành phần chiêu', () => {
  const data = loadData(), c = {...core, builds: data.builds, meta: data.meta};
  const enemy = (f, W) => ({...c, champions: {...c.champions, Annie: {...c.champions.Annie, P: '', Q: f, W, E: '', R: ''}}});
  const live = (Q, charged, W = '') => {
    const game = enemy(Q, W), u = unit(game, 'Jinx', ['=' + core.items[force].replace('full:mr70', 'full:mr' + charged)]);
    return effort(game, {...u, met: new Map()}, teamOf(game, 'Jinx', {mid: 'Annie'}), false, 1).real;
  };
  for (const q of ['p100 cd1', 't100 cd1', 'm50*10 cd30', 'a:m100']) close(live(q, 70), live(q, 0));
  // Một chiêu hồi nhanh trong mô hình vẫn chỉ có tối đa bốn lượt và có thể trượt.
  // Giữ một chiêu phép cố định để chỉ thay loại sát thương của chiêu còn lại.
  close(live('p100 cd1', 70, 'm100 cd1'), live('p100 cd1', 0, 'm100 cd1'));
  assert.ok(live('m100 cd1', 70, 'm100 cd1') > live('m100 cd1', 0, 'm100 cd1'));
  assert.ok(live('a:perm:m100', 70) > live('a:perm:m100', 0));
  const against = charged => {
    const enemies = {baron: 'Rumble', jungle: 'Amumu', mid: 'Syndra', dragon: 'Ziggs', support: 'Zyra'};
    const u = unit(c, 'Jinx', ['=' + core.items[force].replace('full:mr70', 'full:mr' + charged)]);
    return effort(c, {...u, met: new Map()}, teamOf(c, 'Jinx', enemies), false, .8).real;
  };
  assert.ok(against(70) > against(0));
});

test('phép so đồ có thể đo riêng mức hút máu sau kích hoạt, nếu biết đòn trúng thì dùng sự kiện đó', () => {
  const value = state => sample([maw], {afterTrigger: true, ...state}).sum('vamp');
  close(value(), 10);
  close(value({magicHit: {before: .5, after: .4, ready: true}}), 0);
  close(value({magicHit: {before: .5, after: .3, ready: false}}), 0);
  close(value({magicHit: {before: .5, after: .3, ready: true}}), 10);
  close(sample([force], {afterTrigger: true}).sum('mr'), 60);
});
