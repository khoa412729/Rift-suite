import test from 'node:test';
import assert from 'node:assert/strict';
import {loadData} from '../../app/build.mjs';
import {unit} from '../unit.js';
import {cleansedTime, effort, teamOf} from '../score.js';
import {afterCleanse} from '../defense.js';

const data = loadData(), core = {...data.core, builds: data.builds, meta: data.meta};
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, `${a} khác ${b}`);
const build = gear => unit(core, 'Jinx', [gear]);
const saber = 'Mercurial Scimitar';

test('cửa sổ miễn, rồi kháng thêm bắt đầu sau giờ gỡ và bị cắt ở cuối giao tranh', () => {
  const {immune, resist, ten} = afterCleanse(build(saber), 8);
  // Trong hình vuông 8 × 8 thời điểm trúng hai chiêu, dải 0 < t2 - t1 < d
  // có diện tích 8d - d²/2. Dải kháng bắt đầu sau khi hết miễn.
  close(immune, (8 * 0.25 - 0.25 * 0.25 / 2) / 64);
  close(resist + immune, (8 * 1.75 - 1.75 * 1.75 / 2) / 64);
  close(ten, 0.3);
  close(afterCleanse(build(saber), 0.2).immune, 0.5);
  close(afterCleanse(build(saber), 0.2).resist, 0);
  close(afterCleanse(build('Cleanse'), 8).ten, 0);
});

test('gỡ rồi kháng chỉ thêm lợi ích đối với lần trúng khác, không gỡ trùng hiệu ứng', () => {
  const base = teamOf(core, 'Jinx', {support: 'Nautilus'});
  const free = (kinds, gear, focus = 1) => {
    const locks = kinds.map(kind => ({kind, who: 'Nautilus', w: 1.25}));
    const u = build('=' + gear);
    u.met = new Map();
    return effort(core, u, {...base, locks, frames: {}}, false, focus).real;
  };
  const none = 'cleanse quicksilver', short = none + ' immune0.25', both = short + ' o:ten30x1.5';
  close(free(['stun'], both), free(['stun'], none));
  close(free(['knockup', 'knockup'], both), free(['knockup', 'knockup'], none));
  close(free(['suppress', 'suppress'], both), free(['suppress', 'suppress'], short));
  for (const focus of [0.28, 1]) {
    const locks = ['stun', 'root'];
    assert.ok(free(locks, both, focus) > free(locks, short, focus));
    assert.ok(free(locks, short, focus) > free(locks, none, focus));
    close(free(locks, both, focus), free(locks.toReversed(), both, focus));
  }
  close(cleansedTime([2, 1], 1, 2), 3);
});

test('có thể miễn cú hất tung kế tiếp, riêng cú hất tung ban đầu không gỡ được', () => {
  const base = teamOf(core, 'Jinx', {support: 'Nautilus'});
  const free = (kinds, delay) => {
    const locks = kinds.map(kind => ({kind, who: 'Nautilus', w: 1.25}));
    const u = build('=cleanse quicksilver immune' + delay + ' o:ten30x1.5');
    u.met = new Map();
    return effort(core, u, {...base, locks, frames: {}}, false, 1).real;
  };
  close(free(['knockup'], 0), free(['knockup'], 0.25));
  assert.ok(free(['stun', 'knockup'], 0.25) > free(['stun', 'knockup'], 0));
  close(free(['stun', 'knockup'], 0.25), free(['knockup', 'stun'], 0.25));
});

test('Thanh Tẩy, đồng đội và Đao có số lượt riêng, không cho Thanh Tẩy gỡ áp chế', () => {
  const base = teamOf(core, 'Jinx', {support: 'Nautilus'});
  const check = (parts, kinds, state = {}) => {
    const locks = kinds.map(kind => ({kind, who: 'Nautilus', w: 1}));
    const u = unit(core, 'Jinx', parts, null, state);
    u.met = new Map();
    const {real} = effort(core, u, {...base, locks, frames: {}}, false, 1);
    return {real, count: u.safety.purges};
  };
  const saber = '=cleanse quicksilver cd60', pair = [saber, '=cleanse summonerpurge'];
  const same = ['stun', 'stun'], held = ['suppress', 'suppress'];
  assert.equal(check(['Cleanse', 'Mercurial Scimitar'], same).count, 2);
  assert.equal(check(['Cleanse', 'Mercurial Scimitar'], same, {quickElapsed: 5}).count, 1);
  assert.equal(check(['Cleanse', '=cleanse2'], same).count, 3);
  assert.equal(check(['Cleanse', "Mikael's Blessing"], same).count, 1);
  assert.ok(check(pair, same).real > check([saber], same).real);
  close(check(pair, held).real, check([saber], held).real);
  close(check(pair, ['stun', 'suppress']).real, check(pair, same).real);
  close(check(pair, held).real, check(pair.toReversed(), held).real);
});

test('đối chứng mọi tập con trúng khi chỉ Đao gỡ được loại thứ hai', () => {
  for (const p of [0, 0.15, 0.5, 0.85, 1]) for (const count of [1, 2, 3]) {
    const ordinary = [4, 2, 1], reserved = [5, 3], all = [...ordinary, ...reserved];
    let expected = 0;
    for (let mask = 0; mask < 2 ** all.length; ++mask) {
      const got = all.filter((_, i) => (mask & (1 << i)) !== 0);
      const eligible = got.filter(x => ordinary.includes(x));
      const best = Math.max(0, ...got.filter(x => reserved.includes(x)));
      const value = [...eligible, best].sort((a, b) => b - a).slice(0, count).reduce((s, x) => s + x, 0);
      expected += value * p ** got.length * (1 - p) ** (all.length - got.length);
    }
    close(cleansedTime(ordinary, p, count, reserved), expected);
  }
});
