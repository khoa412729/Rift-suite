// Tách ảnh hưởng của AP trên từng thành phần khi Lab so trang bị.
import test from 'node:test';
import assert from 'node:assert/strict';
import {loadData} from '../../app/build.mjs';
import {unit, worth, kitOf} from '../unit.js';
import {strike, sustained} from '../score.js';
const data = loadData(), core = data.core;
const near = (got, value) => assert.ok(Math.abs(got - value) < 1e-6, got + ' ≠ ' + value);

test('Lillia, một đợt phấn hoa kéo dài 3 giây. Làm mới không cộng thêm đợt hoàn chỉnh', () => {
  const l = unit(core, 'Lillia', ['=ap100']), {f} = kitOf(core, 'Lillia')[0];
  near(worth(l, f.damage[0].terms, {hp: 2000}), 144);
  assert.equal(f.over, 3);
  assert.equal(sustained(0, 3, 8), 0);
  assert.equal(sustained(1, 3, 8), 1);
  assert.ok(sustained(2, 3, 8) > 1 && sustained(2, 3, 8) < 2);
  assert.ok(sustained(30, 3, 8) <= 8 / 3);
  const c = {...core, champions: {...core.champions, Lillia: {...core.champions.Lillia, P: ''}}};
  const y = unit(core, 'Ezreal', []);
  const bare = strike(c, unit(c, 'Lillia', ['=ap100']), y), via = strike(core, l, y);
  assert.ok(via.m > bare.m);
  near(via.t, bare.t);
  const noHit = {...core, champions: {...core.champions, Lillia: {...core.champions.Lillia, Q: '', W: '', E: '', R: ''}}};
  const none = strike(noHit, unit(noHit, 'Lillia', ['=ap100']), y);
  assert.equal(none.m, 0);
  assert.equal(none.heal, 0);
});
