// Kỳ vọng từ ảnh 11/12, các dòng 1, 2, 44, 45, 47, 62, 63, 75 và 76 của Items3, đối chiếu Riot 7.2a, 7.3 và 7.3f.
import test from 'node:test';
import assert from 'node:assert/strict';
import {loadData} from '../../app/build.mjs';
import {unit} from '../unit.js';
import {itemAt, manaEvent, eternity} from '../growth.js';
import {upgradeOf} from '../shop.js';

const {core} = loadData(), {shop} = core;
const tear = 'Tear of the Goddess', rod = 'Rod of Ages';
const families = [
  ["Archangel's Staff", "Seraph's Embrace", 25],
  ['Manamune', 'Muramana', 15],
  ["Winter's Approach", 'Fimbulwinter', 15],
  ['Whispering Circlet', 'Diadem of Songs', 25],
];
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, a + ' ≠ ' + b);
const equipped = (parts, state, source = core) => unit(source, 'Ahri', parts, null, state);

test('chưa có số đo giữ riêng mô hình giữa trận, không biến dãy xuôi thành một lần nâng đã quan sát', () => {
  for (const n of [tear, rod, ...families.map(([name]) => name)]) {
    assert.equal(itemAt(core, n), null);
    for (const v of [-1, '700', Infinity, null]) assert.equal(itemAt(core, n, {charge: v, rodSeconds: v}), null);
  }
  assert.equal(itemAt(core, tear, {charge: 1.5}), null);
  assert.equal(itemAt(core, 'Manamune', {charge: 701}), null);
  assert.equal(itemAt(core, 'Muramana', {charge: 0}), null);
  assert.equal(itemAt(core, 'Manamune', {rodSeconds: 300}), null);
  assert.equal(itemAt(core, rod, {seconds: 600}), null);
  assert.equal(equipped(['Manamune']).parts[0], 'Manamune');
  close(equipped(['Manamune']).mana - equipped([]).mana, 1200);
});

test('chưa đổi chỉ cộng phần đã tích, đủ 700 thì lấy đúng biến thể, không cộng trùng hay thay danh sách của người gọi', () => {
  const base = equipped([]);
  for (const [n, to] of [[tear, tear], ...families]) {
    const items = [n];
    for (const charge of [0, 1, 14, 699, 700]) {
      const at = equipped(items, {charge});
      assert.equal(at.parts[0], charge === 700 ? to : n);
      assert.equal(items[0], n);
      close(at.mana - base.mana, (n === tear ? 200 : 500) + charge);
      if (n === 'Manamune') close(at.bad - base.bad, 40 + 0.02 * at.mana);
      if (n === "Winter's Approach") close(at.hp - base.hp, 500 + 0.15 * at.mana);
      if (n === "Archangel's Staff") close(at.ap - base.ap, 60 + (charge === 700 ? 0.02 : 0.01) * at.mana);
      if (charge === 700 && n !== tear) assert.deepEqual(at.fx, equipped([to]).fx);
    }
  }
  const cap = equipped(['Manamune'], {charge: 700}), reset = equipped(['Manamune'], {charge: 0});
  assert.equal(cap.fx[0].damage.length, 2);
  assert.equal(reset.fx[0].damage.length, 0);
  assert.equal(unit(core, 'Garen', ['Manamune'], null, {charge: 500}).mana, 0);
});

test('hoàn năng lượng theo chi phí gốc kể cả khi hết lượt tích hoặc đã đổi dạng, không thu thêm vàng', () => {
  const spend = (name, charge, triggers = 0) => manaEvent(shop, name, {event: 'spend', spent: 100, triggers, charge});
  assert.deepEqual(spend(tear, 0), {name: tear, charge: 5, refund: 10, net: 90});
  for (const [n, to, refund] of families) {
    assert.deepEqual(spend(n, 699), {name: to, charge: 700, refund, net: 100 - refund});
    assert.deepEqual(spend(n, 3, 3), {name: n, charge: 3, refund, net: 100 - refund});
    assert.deepEqual(spend(to), {name: to, charge: 700, refund, net: 100 - refund});
    assert.equal(upgradeOf(core, n, {charge: 700}).fee, 0);
  }
  assert.deepEqual(spend('Whispering Circlet', 699, 2), {name: 'Whispering Circlet', charge: 699, refund: 25, net: 75});
  assert.deepEqual(manaEvent(shop, 'Manamune', {event: 'attack', charge: 14, triggers: 1}), {name: 'Manamune', charge: 28, refund: 0, net: 0});
  assert.deepEqual(manaEvent(shop, 'Manamune', {event: 'spend', charge: 1, triggers: 0, spent: 0}), {name: 'Manamune', charge: 1, refund: 0, net: 0});
  assert.equal(manaEvent(shop, 'Manamune', {event: 'spend', charge: 1, triggers: 0, spent: -10}), null);
  assert.equal(manaEvent(shop, 'Lost Chapter', {event: 'spend', spent: 100}), null);
  assert.equal(manaEvent(shop, tear, {event: 'spend', charge: 14}), null);
  assert.equal(manaEvent(shop, tear, {event: '???', charge: 14, triggers: 1}), null);
  assert.deepEqual(manaEvent(shop, tear, {event: 'spend', charge: 14, spent: 100}), {name: tear, charge: null, refund: 10, net: 90});
});

test('Trượng Trường Sinh tính mỗi 35 giây sau mua, giữ phần gốc ngay cả khi trùng trần và tính trước đổi năng lượng', () => {
  const base = equipped([]);
  for (const [rodSeconds, ticks] of [[0, 0], [34.99, 0], [35, 1], [349, 9], [350, 10], [1200, 10]]) {
    const now = equipped([rod], {rodSeconds});
    close(now.mana - base.mana, 400 + ticks * 40);
    close(now.hp - base.hp, 350 + ticks * 20);
    close(now.ap - base.ap, 50 + ticks * 4);
    const mixed = equipped([rod, 'Manamune'], {rodSeconds, charge: 0});
    close(mixed.mana, now.mana + 500);
    close(mixed.bad - base.bad, 40 + 0.02 * mixed.mana);
  }
  const without = unit(core, 'Ahri', [rod], ['mana'], {rodSeconds: 350});
  close(without.mana, base.mana);
  close(without.hp - base.hp, 550);
  assert.deepEqual(eternity(shop, rod, {championDamage: 400, spent: 500}), {mana: 80, hp: 25});
  assert.deepEqual(eternity(shop, 'Catalyst of Aeons', {championDamage: 400, spent: 500}), {mana: 60, hp: 15});
  assert.deepEqual(eternity(shop, rod, {championDamage: 0, spent: 40}), {mana: 0, hp: 8});
  assert.equal(eternity(shop, 'Redemption', {championDamage: 100, spent: 40}), null);
});

test('đổi riêng ngưỡng, chu kỳ, giá và hệ số của bản nâng, không đọc lại dữ liệu từ bản cũ', () => {
  const next = structuredClone(core);
  next.shop.effects[rod].growth.interval = 40;
  next.shop.tear.rule.cap = 600;
  next.items.Manamune = next.items.Manamune.replace('mana700', 'mana600').replace('gold2900', 'gold3000');
  next.shop.grown.Manamune.facts = next.shop.grown.Manamune.facts.replace('mana1200', 'mana1100').replace('ad2mana', 'ad3mana').replace('gold2900', 'gold3000');
  const a = equipped([rod, 'Manamune'], {charge: 600, rodSeconds: 35}, next), base = equipped([]);
  assert.equal(a.parts[1], 'Muramana');
  close(a.mana, base.mana + 1500);
  close(a.hp, base.hp + 350);
  close(a.bad, 40 + a.mana * 0.03);
  assert.equal(upgradeOf(next, 'Manamune', {charge: 600}).fee, 0);
});

test('không lấy thông tin tăng trưởng từ tên lạ hay món đã bị gỡ', () => {
  const state = {charge: 500, rodSeconds: 50};
  for (const n of ['toString', 'constructor', '__proto__', null, '']) assert.equal(itemAt(core, n, state), null);
  const removed = structuredClone(core);
  delete removed.items.Manamune;
  for (const charge of [0, 700]) assert.equal(itemAt(removed, 'Manamune', {charge}), null);
});
