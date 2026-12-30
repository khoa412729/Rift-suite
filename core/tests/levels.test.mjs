import test from 'node:test';
import assert from 'node:assert/strict';
import {loadData} from '../../app/build.mjs';
import {baseOf, manaOf} from '../../lab/read.js';
import {attackRangeAt, attackSpeedAt, levelStats} from '../../lab/levels.js';
import {unit} from '../../lab/unit.js';

const {core} = loadData();
const close = (a, b, eps = 1e-8) => assert.ok(Number.isFinite(a) && Math.abs(a - b) < eps, a + ' so với ' + b);

test('tăng ở cấp 2 là 74%, cấp 15 tích lũy đúng 14 lần, không thay bằng đường thẳng', () => {
  let factor = 0;
  for (let l = 1; l <= 15; l++) {
    if (l > 1) factor += 0.7 + 0.04 * (l - 1);
    const v = levelStats(core, 'Aatrox', l);
    close(v.hp, 630 + 136 * factor);
    close(v.ad, 62 + 5.5 * factor);
    close(v.hp5, 6 + factor);
    close(v.as, 0.651 * (1.13 + 0.021 * factor));
    assert.equal(v.mana, null);
    assert.equal(v.mp5, null);
  }
  close(levelStats(core, 'Ahri', 2).mana, 435 + 49 * 0.74);
  close(levelStats(core, 'Ahri', 3).mp5, 18 + 1.1 * 1.52);
  close(levelStats(core, 'Ahri', 15).ad, 102.4);
  close(levelStats(core, 'Ziggs', 15).armor, 104);
  close(levelStats(core, 'Nocturne', 15).ad, 112);
  close(levelStats(core, 'Hwei', 15).mp5, 24);
  assert.equal(levelStats(core, 'Shyvana', 10).hp5, null);
  assert.equal(levelStats(core, 'Senna', 15).ad, 50);
  assert.equal(levelStats(core, 'Thresh', 15).armor, 34);
});

test('mỗi cấp của 144 tướng đều có đơn vị đúng, trùng hai đầu trong giới hạn làm tròn', () => {
  assert.deepEqual(Object.keys(core.levels.champions).sort(), Object.keys(core.champions).sort());
  assert.equal(core.levels.asOf, core.version);
  assert.equal(core.levels.gains.length, 15);
  const conflicts = [];
  for (const [n, c] of Object.entries(core.champions)) {
    const b = baseOf(c.base), mana = manaOf(c.mana);
    const sums = {...b, ...(mana && {mana: mana.pool, mp5: mana.regen})};
    let previous;
    for (let i = 1; i <= 15; i++) {
      const v = levelStats(core, n, i);
      assert.equal(v.ms, b.ms);
      for (const k of ['hp', 'ad', 'armor', 'mr', 'as', 'hp5', 'mana', 'mp5']) {
        if (k === 'hp5' && v.hp5 == null) { if (i === 1) conflicts.push(n); continue; }
        if (!mana && ['mana','mp5'].includes(k)) { assert.equal(v[k], null); continue; }
        assert.ok(Number.isFinite(v[k]) && v[k] >= 0 && (!previous || v[k] >= previous[k]), n + ' ' + i + ' ' + k);
        if (k === 'hp5') continue;
        const eps = k === 'as' ? 0.001001 : 1;
        if (i === 1) close(v[k], sums[k][0], k === 'as' ? eps : 1e-8);
        if (i === 15) close(v[k], sums[k][1], eps);
      }
      previous = v;
    }
  }
  assert.deepEqual(conflicts, ['Shyvana']);
});

test('tốc đánh dùng phần tăng theo bản mới và hệ số riêng, không cộng hai lần', () => {
  // Ví dụ Riot 7.3. Sau đó 7.3a đổi mức tăng mỗi cấp của Caitlyn từ 4 xuống 2,5%.
  close(attackSpeedAt(core, 'Caitlyn', 1).speed, 0.8);
  close(attackSpeedAt(core, 'Caitlyn', 15, 53).speed, 0.625 * (1 + 0.28 + 0.025 * 14 + 0.53));
  const before = structuredClone(core);
  before.levels.champions.Caitlyn.speed[2] = 0.04;
  close(attackSpeedAt(before, 'Caitlyn', 15, 53).speed, 1.48125);
  close(attackSpeedAt(core, 'Senna', 1, 10).speed - attackSpeedAt(core, 'Senna', 1).speed, 0.03);
  close(attackSpeedAt(core, 'Jhin', 10, 45).speed, attackSpeedAt(core, 'Jhin', 10).speed);
  close(attackSpeedAt(core, 'Graves', 1).speed, 0.7);
  close(attackSpeedAt(core, 'Graves', 1, 1000).speed, 3);
});

test('Zeri đổi đúng phần tốc đánh vượt trần thành AD, đầu vào không đổi thì không lặp phần đổi', () => {
  for (const [extra, speed, ad] of [[0, 0.8, 0], [112, 1.5, 0], [113, 1.5, 0.6], [162, 1.5, 30]]) {
    const p = attackSpeedAt(core, 'Zeri', 1, extra);
    close(p.speed, speed);
    close(p.extraAd, ad);
  }
  const fake = {...core, items: {...core.items, fast: 'as200', faster: 'as210'}};
  const a = unit(fake, 'Zeri', ['fast']), b = unit(fake, 'Zeri', ['faster']);
  close(a.as, 1.5);
  close(b.ad - a.ad, 6);
  close(b.bad - a.bad, 6);
  const cap = {...fake, map: {...fake.map, rules: {...fake.map.rules, fight: {...fake.map.rules.fight, as: 1.25}}}};
  close(attackSpeedAt(cap, 'Caitlyn', 10, 200).speed, 1.25);
  close(unit(cap, 'Caitlyn', ['fast']).as, 1.25);
});

test('tầm đánh đổi theo mốc cấp, dạng và số Sương đã nhặt', () => {
  assert.deepEqual([1,4,5,12,13,15].map(l => attackRangeAt(core, 'Kayle', l)), [175,175,550,550,600,600]);
  assert.deepEqual([1,2,15].map(l => attackRangeAt(core, 'Tristana', l)), [575,585,715]);
  assert.deepEqual([19,20,39,40].map(stacks => attackRangeAt(core, 'Senna', 7, {stacks})), [625,640,640,655]);
  assert.equal(attackRangeAt(core, 'Jayce', 4), null);
  assert.equal(attackRangeAt(core, 'Jayce', 4, {form:'Cannon'}), 500);
  assert.equal(attackRangeAt(core, 'Jayce', 4, {form:'Hammer'}), 175);
  assert.equal(attackRangeAt(core, 'Jayce', 4, {form:'bad'}), null);
  assert.equal(unit(core, 'Tristana', []).range, 665);
});

test('không tự bù cấp, phiên bản hoặc dữ kiện đã sửa', () => {
  for (const l of [0, -1, 1.5, 16, Infinity, NaN, '7', null]) {
    assert.equal(levelStats(core, 'Caitlyn', l), null);
    assert.equal(attackSpeedAt(core, 'Caitlyn', l), null);
    assert.equal(attackRangeAt(core, 'Caitlyn', l), null);
  }
  for (const n of ['constructor','toString','__proto__','mới']) assert.equal(levelStats(core, n, 5), null);
  assert.equal(levelStats({...core, version: '7.3h'}, 'Tristana', 5), null);
  const edit = structuredClone(core);
  edit.yard = core;
  edit.champions.Ahri.base = edit.champions.Ahri.base.replace('630', '640');
  assert.equal(levelStats(edit, 'Ahri', 5), null);
  assert.ok(levelStats(edit, 'Ziggs', 5));
  for (const v of [NaN, Infinity, '0', -1]) assert.equal(attackSpeedAt(core, 'Caitlyn', 6, v), null);
});

test('sửa riêng mức hồi không thay máu, năng lượng tối đa hoặc giáp', () => {
  const now = structuredClone(core);
  now.levels.champions.Ahri.mp5 += 0.5;
  for (const l of [1, 2, 15]) {
    const {mp5: was, ...a} = levelStats(core, 'Ahri', l), {mp5, ...b} = levelStats(now, 'Ahri', l);
    assert.deepEqual(a, b);
    close(mp5 - was, l === 1 ? 0 : l === 2 ? 0.37 : 7);
  }
});
