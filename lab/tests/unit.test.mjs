import test from 'node:test';
import assert from 'node:assert/strict';
import {loadData} from '../../app/build.mjs';
import {unit} from '../unit.js';

const data = loadData(), core = {...data.core, builds: data.builds, meta: data.meta}, near = (a, b) => assert.ok(Math.abs(a - b) < 0.5, `${a} khác ${b}`);

test('nội tại đổi chỉ số này thành chỉ số khác thì tính một lượt, hai chiều không cộng dồn lẫn nhau', () => {
  const bare = unit(core, 'Vladimir', []), cap = unit(core, 'Vladimir', ["Rabadon's Deathcap"]), heart = unit(core, 'Vladimir', ['Warmog\'s Armor']), plain = unit(core, 'Ahri', ['Warmog\'s Armor']);
  near(cap.hp - bare.hp, cap.ap * 1.5);
  assert.ok(heart.ap > 30, 'máu cộng thêm cho sức mạnh phép thuật'); near(heart.ap, plain.bhp * 0.05);
  assert.equal(plain.ap, 0, 'tướng khác không đổi');
});
