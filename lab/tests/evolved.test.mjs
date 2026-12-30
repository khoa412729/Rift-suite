import test from 'node:test';
import assert from 'node:assert/strict';
import {loadData} from '../../app/build.mjs';
import {unit} from '../unit.js';
import {strike, grind} from '../score.js';
import {afterChange} from '../evolved.js';

const {core} = loadData();
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, a + ' ≠ ' + b);
const wearing = (n, c = 'Ahri', charge = 700, d = core) => unit(d, c, [n], null, {charge});

test('Muramana chỉ trúng tướng một lần cho mỗi chiêu hoặc đòn lên cùng người', () => {
  for (const [n, ratio] of [['Vi', 0.035], ['Ezreal', 0.03]]) {
    const x = wearing('Manamune', n);
    for (const [event, k] of [['attack', 0.015], ['abilityDamage', ratio]]) {
      const hit = (target, used) => afterChange(core, x, {event, target, used});
      close(hit('champion', 0).physical, x.mana * k);
      assert.equal(hit('champion', 1), null);
      assert.equal(hit('monster', 0), null);
      assert.equal(hit('champion', -1), null);
      assert.equal(hit('champion'), null);
    }
    const blank = structuredClone(core);
    blank.shop.grown.Manamune.facts = blank.shop.grown.Manamune.facts.split(' a:')[0];
    const unarmed = wearing('Manamune', n, 700, blank);
    const target = {hp: 2500, armor: 0, mr: 0, sum: () => 0};
    close(grind(core, x, target), grind(blank, unarmed, target));
    assert.ok(strike(core, x, target).p > strike(blank, unarmed, target).p);
    assert.equal(afterChange(core, wearing('Manamune', n, 699), {event: 'attack', target: 'champion', used: 0}), null);
  }
});

test('Đại Thiên Sứ chỉ tạo lá chắn khi đủ điều kiện qua ngưỡng, đúng hai giây', () => {
  const x = wearing("Archangel's Staff"), hit = (before, after, ready = true, elapsed = 0) =>
    afterChange(core, x, {event: 'damage', before, after, ready, elapsed});
  close(hit(0.5, 0.34).shield, x.mana * 0.16);
  assert.equal(hit(0.35, 0.34).cooldown, 70);
  for (const a of [[0.5, 0.35], [0.3, 0.2], [0.5, 0.3, false], [0.5, 0.3, true, 2], [2, 0]]) assert.equal(hit(...a), null);
  const d = structuredClone(core);
  d.shop.effects["Seraph's Embrace"].threshold = 0.25;
  assert.equal(afterChange(d, x, {event: 'damage', before: 0.5, after: 0.3, ready: true}), null);
});

test('Vương Miện Khúc Ca xét từng nhịp đã quan sát, không tự chọn lúc bắt đầu hay tự hồi', () => {
  const x = wearing('Whispering Circlet');
  const tick = options => afterChange(core, x, {event: 'healTick', actor: 'recentlyHealedOrShieldedAlly',
    affectedAgo: 2.99, inChampionCombat: true, distance: 800, lowestHealthAlly: true, self: false, ...options});
  close(tick({}).heal, 0.008 * x.mana);
  close(tick({actor: 'self', affectedAgo: 9}).heal, 0.008 * x.mana);
  for (const fail of [{distance: 801}, {affectedAgo: 3.01}, {self: true}, {inChampionCombat: false},
    {actor: 'enemy'}, {lowestHealthAlly: false}, {event: 'abilityDamage'}]) assert.equal(tick(fail), null);
});
