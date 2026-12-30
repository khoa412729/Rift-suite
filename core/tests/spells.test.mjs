import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {read} from '../../lab/read.js';

const spells = JSON.parse(fs.readFileSync(new URL('../spells.json', import.meta.url)));

test('thời gian giữa hai lần dùng phép lấy từ ảnh ngày 10/12 và bản 7.3h của Riot', () => {
  const times = {Ghost: 90, Heal: 100, Barrier: 100, Exhaust: 100, Cleanse: 110, Flash: 150, Ignite: 100, Smite: 10, Teleport: 180};
  for (const [name, seconds] of Object.entries(times)) assert.deepEqual(read(spells[name]).cd, [seconds, seconds], name);
});

test('Trừng Phạt có hai lượt, thời gian tích thêm một lượt khác thời gian giữa hai lần dùng', () => {
  const smite = read(spells.Smite);
  assert.equal(smite.charges, 2);
  assert.deepEqual(smite.effects.refill[0].terms[0].v, [45, 45]);
  assert.deepEqual(smite.cd, [10, 10]);
});

test('thời gian của hiệu ứng trên phép được giữ riêng với thời gian hồi', () => {
  const first = (name, word) => read(spells[name]).effects[word][0];
  assert.deepEqual(first('Ignite', 'grievous').terms[0].v, [60, 60]);
  assert.deepEqual(first('Ignite', 'grievous').for, [5, 5]);
  assert.deepEqual(first('Heal', 'ms').for, [2, 2]);
  assert.deepEqual(first('Barrier', 'shield').for, [2.5, 2.5]);
  assert.deepEqual(first('Exhaust', 'weakall').for, [2.5, 2.5]);
  assert.deepEqual(first('Cleanse', 'immune').terms[0].v, [0.25, 0.25]);
  assert.deepEqual(first('Teleport', 'channel').terms[0].v, [3.5, 3.5]);
});
