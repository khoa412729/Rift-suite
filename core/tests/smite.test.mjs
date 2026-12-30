import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {read} from '../../lab/read.js';

const {rules: {smite}} = JSON.parse(fs.readFileSync(new URL('../map.json', import.meta.url)));

test('Trừng Phạt tách ngưỡng nâng cấp, tích tài nguyên và vàng theo bản 7.3 rồi 7.3f', () => {
  assert.deepEqual(smite.stacks, [0, 8, 20]);
  assert.deepEqual(smite.damage, [600, 1000, 1400]);
  assert.deepEqual([smite.keeps, smite.every, smite.after.every], [3, 20, 30]);
  assert.deepEqual([smite.after.jungleRiver.inCombatPct, smite.after.jungleRiver.outOfCombatPct], [5, 10]);
  assert.deepEqual([smite.gold, smite.behind], [30, 55]);
  // Khoản thêm nêu ở 7.3, tách riêng vì chưa xác nhận sau thay đổi 7.3f.
  assert.deepEqual(smite.after.campGold, {amount: 20, lastReported: '7.3'});
});

test('đốt quái mỗi giây và hồi máu khi hạ quái lớn tách khỏi sát thương lúc bấm Trừng Phạt', () => {
  const {burn} = smite, row = read(burn.facts), [d] = row.damage;
  assert.deepEqual(row.unknown, []);
  assert.equal(burn.target, 'monster');
  assert.equal(burn.extraTicks, 2);
  assert.equal(d.type, 't');
  assert.deepEqual(d.when, ['s']);
  assert.deepEqual(d.terms.map(t => [t.unit, ...t.v]), [['', 18, 158], ['bad', 10, 10], ['ap', 12, 12], ['bar', 20, 20], ['bmr', 20, 20], ['bhp', 4, 4]]);
  assert.deepEqual(burn.healPerSecond, [5, 35]);
  assert.deepEqual(smite.heal, [100, 260]);
  assert.equal(smite.healOn, 'largeMonsterKill');
  assert.equal(smite.maxHealLevel, 9);
});
