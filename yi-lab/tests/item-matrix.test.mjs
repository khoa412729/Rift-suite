import test from 'node:test';
import assert from 'node:assert/strict';
import {loadData} from '../../app/build.mjs';
import {unit, factsOf} from '../../lab/unit.js';
import {strike, grind} from '../../lab/score.js';
import {equipmentSource} from '../../lab/sources.js';

const {core, builds} = loadData();
test('mỗi món riêng lẻ cho kết quả hữu hạn với mọi bộ ngọc theo đường', () => {
  const target = unit(core, 'Vi', []);
  const names = Object.keys(core.itemSources.items);
  assert.equal(names.length, 177);
  for (const name of names) assert.ok(factsOf(core, name), name);
  for (const [me, lanes] of Object.entries(builds)) for (const [lane, {runes}] of Object.entries(lanes)) {
    for (const name of names) {
      const x = unit(core, me, [name, ...runes]);
      const {p, m, t, heal} = strike(core, x, target);
      const values = [x.hp, x.ad, x.ap, x.armor, x.mr, p, m, t, heal, grind(core, x, target)];
      assert.ok(values.every(v => Number.isFinite(v) && v >= 0), [me, lane, name, ...values].join(' '));
    }
  }
});

test('đổi nhóm loại trừ hoặc tốc độ nhận vàng làm mất xác nhận cũ của món tương ứng', () => {
  const d = {...core, yard:core, shop:structuredClone(core.shop)};
  d.shop.groups.spellblade = d.shop.groups.spellblade.filter(x => x !== 'Sheen');
  d.shop.support.growth.interval += 1;
  assert.equal(equipmentSource(d,'Sheen').status, 'unknown');
  for (const {to} of Object.values(core.shop.support.start)) assert.equal(equipmentSource(d,to).status, 'unknown');
  assert.equal(equipmentSource(d,'Trinity Force').status, 'sourced');
});
