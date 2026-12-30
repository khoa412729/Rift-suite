import test from 'node:test';
import assert from 'node:assert/strict';
import {loadData} from '../../app/build.mjs';
import {unit} from '../unit.js';
import {strike} from '../score.js';
import {swings, amounts} from '../role.js';

const data = loadData(), core = {...data.core, builds: data.builds, meta: data.meta};
const hit = (gear, busy = '') => {
  const c = {...core, champions: {Jinx: {...core.champions.Jinx, P: '', Q: 'cd10 ' + busy, W: '', E: '', R: ''}}};
  return strike(c, unit(c, 'Jinx', ['=' + gear]), {hp: 2000, armor: 100, mr: 0, sum: () => 0});
};
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, `${a} khác ${b}`);

test('phần sát thương cần đánh sau khi dùng chiêu chỉ tính một lần, tách khỏi hút máu', () => {
  const normal = hit('lifesteal20'), extra = hit('lifesteal20 b:p50+5max'), spell = hit('lifesteal20 c:p50+5max');
  assert.ok(extra.carried > 0);
  close(extra.carried, extra.p - normal.p);
  close(normal.heal, extra.heal);
  close(extra.hits, normal.hits);
  close(spell.carried, 0);
  close(hit('b:p50', 'noaa over10').carried, 0);
  close(hit('b:p50 b:heal100', 'noaa over10').p, 0);
  close(hit('b:p50 b:heal100', 'noaa over10').heal, 0);
});

test('lời khuyên chặn đòn đánh chỉ phụ thuộc vào người cần chặn và bộ trang bị', () => {
  const changed = {...core, builds: {Nasus: core.builds.Nasus, Alistar: core.builds.Alistar}};
  for (const c of [core, changed]) {
    assert.equal(swings(c, 'Nasus'), true);
    assert.equal(swings(c, 'Alistar'), false);
  }
});

test('phần sát thương đi qua đòn đánh không vượt tổng sát thương ở từng đường', () => {
  for (const [name, lanes] of Object.entries(data.builds)) for (const lane of Object.keys(lanes)) {
    const {attacks, harm} = amounts(core, name, lane);
    assert.ok(attacks >= 0 && attacks <= harm + 1e-8, name + ' ' + lane);
  }
});
