import test from 'node:test';
import assert from 'node:assert/strict';
import {loadData} from '../../app/build.mjs';
import {quotePurchase, quoteSale, upgradeOf, supportStats, triggerTribute, chargeMana} from '../shop.js';
const {core} = loadData(), {shop} = core;

test('trừ tiền theo nhánh đang có, không trừ lại nguyên liệu của nhánh đã ghép, đủ từng bản sao', () => {
  const q = (...held) => quotePurchase(core, 'Eclipse', held);
  const sword = 'Long Sword', hammer = "Caulfield's Warhammer";
  assert.deepEqual(q().due, 2900);
  for (let count = 0; count <= 6; count++) {
    const result = q(...Array(count).fill(sword));
    assert.equal(result.due, 2900 - Math.min(4, count) * 500);
    assert.equal(result.used.length, Math.min(4, count));
  }
  assert.equal(q(hammer, sword).due, 1200);
  assert.equal(q(hammer, hammer, sword).due, 500);
  assert.equal(q('Dagger').due, 2900);
  assert.equal(quotePurchase(core, "Zhonya's Hourglass", ['Cloth Armor', 'Amplifying Tome', 'Amplifying Tome']).due, 1800);
  assert.equal(quotePurchase(core, "Zhonya's Hourglass", ["Seeker's Armguard"]).due, 1900);
  assert.equal(quotePurchase(core, 'Redemption', ["Seeker's Armguard"]), null);
  assert.equal(quotePurchase(core, "Seeker's Armguard", ['Blasting Wand', 'Cloth Armor']).due, 100);
  assert.equal(quotePurchase(core, 'Yun Tal Wildarrows', ['Noonquiver', 'Pickaxe', 'Kircheis Shard']).due, 100);
  assert.equal(quotePurchase(core, 'Immortal Shieldbow', ['Noonquiver', 'Pickaxe']).due, 900);
  assert.equal(quotePurchase(core, 'Zed'), null);
  assert.equal(quotePurchase(core, 'Bulwark of the Mountain'), null);
  assert.equal(quotePurchase(core, 'Diadem of Songs'), null);
  assert.equal(quotePurchase(core, 'Immortal Treads'), null);
});

test('các nhóm loại trừ áp dụng sau khi tiêu thành phần, không tự mở rộng ra ngoài nhóm', () => {
  const can = (n, part) => quotePurchase(core, n, [part])?.due ?? null;
  assert.equal(can('Whispering Circlet', 'Tear of the Goddess'), 2000);
  assert.equal(can('Whispering Circlet', 'Manamune'), null);
  assert.equal(can('Whispering Circlet', 'Fimbulwinter'), null);
  assert.equal(can('Spectral Sickle', 'Relic Shield'), null);
  assert.equal(can('Bramble Vest', 'Thornmail'), null);
  assert.equal(can('Mortal Reminder', 'Last Whisper'), 1800);
  assert.equal(can('Last Whisper', 'Black Cleaver'), null);
  assert.equal(can('Black Cleaver', 'Void Staff'), 3000);
  assert.equal(can('Hollow Radiance', 'Sunfire Aegis'), null);
  assert.equal(can('Sheen', 'Trinity Force'), null);
  assert.equal(can('Redemption', 'Rod of Ages'), 2450);
  assert.equal(can('Redemption', "Mikael's Blessing"), null);
  assert.equal(can('Boots of Mana', 'Boots of Speed'), 800);
  assert.equal(can('Boots of Mana', 'Crimson Lucidity'), null);
});

test('giá bán là quy tắc riêng, không dùng làm giá ghép, chưa đo cách làm tròn vàng lẻ', () => {
  assert.equal(quoteSale(core, 'Long Sword').gold, 350);
  assert.equal(quoteSale(core, 'Trinity Force').gold, null);
  assert.equal(quoteSale(core, 'Trinity Force').raw, 2333.1);
  assert.equal(quoteSale(core, 'Unknown'), null);
  assert.equal(quoteSale(core, 'Yun Tal Wildarrows').gold, 2100);
  const x = structuredClone(core);
  x.shop.rules.sell.percent = 60;
  assert.equal(quoteSale(x, 'Long Sword').gold, 300);
  assert.equal(quotePurchase(x, 'Pickaxe', ['Long Sword']).due, 300);
  x.items['Long Sword'] = 'gold550 ad12';
  assert.equal(quotePurchase(x, 'Pickaxe', ['Long Sword']).due, 250);
  assert.equal(quoteSale(x, 'Long Sword').gold, 330);
  x.items['Relic Shield'] = 'gold600';
  x.items.Manamune = 'gold3000';
  assert.equal(quoteSale(x, 'Bulwark of the Mountain').gold, 360);
  assert.equal(quoteSale(x, 'Muramana').gold, 1800);
});

test('nâng giày phải trả vàng, nhiệm vụ và tích mana tự đổi không mua hai lần', () => {
  for (const [name, {to, from}] of Object.entries(shop.grown)) {
    const k = from ? 'seconds' : 'charge', at = from ? 600 : 700;
    assert.equal(upgradeOf(core, name).ready, null);
    assert.equal(upgradeOf(core, name, {[k]: at - 1}).ready, false);
    assert.equal(upgradeOf(core, name, {[k]: at}).ready, true);
    assert.equal(upgradeOf(core, name).to, to);
    assert.equal(upgradeOf(core, name).fee, from ? 1000 : 0);
    assert.equal(upgradeOf(core, name).automatic, !from);
  }
  for (const [name, to] of [['Relic Shield', 'Bulwark of the Mountain'], ['Spectral Sickle', 'Black Mist Scythe']]) {
    assert.equal(upgradeOf(core, name, {questGold: 749}).ready, false);
    assert.deepEqual(upgradeOf(core, name, {questGold: 750}), {to, fee: 0, ready: true, automatic: true});
  }
  assert.equal(upgradeOf(core, 'Tear of the Goddess', {charge: 700}), null);
});

test('nước mắt cộng đúng hành động và chỉ cộng phần còn thiếu, không mô phỏng đồng hồ chưa biết', () => {
  const add = (n, event, charge = 0, triggers = 0) => chargeMana(shop, n, {event, charge, triggers});
  assert.equal(add('Tear of the Goddess', 'spend'), 5);
  assert.equal(add('Tear of the Goddess', 'attack'), 0);
  assert.equal(add("Archangel's Staff", 'spend'), 14);
  assert.equal(add('Whispering Circlet', 'attack'), 0);
  assert.equal(add('Whispering Circlet', 'spend', 0, 1), 14);
  assert.equal(add('Whispering Circlet', 'spend', 0, 2), 0);
  assert.equal(add('Whispering Circlet', 'spend', 0, 3), 0);
  assert.equal(add('Manamune', 'attack', 696), 4);
  assert.equal(add('Manamune', 'attack', 0, 3), 0);
  assert.equal(add("Winter's Approach", 'hitByEpic', 699, 2), 1);
  assert.equal(add("Winter's Approach", 'hitByMinion'), 0);
  assert.equal(add('Manamune', 'hitByChampion'), 0);
});

test('Cống Phẩm cần đồng minh và đủ lượt, xử lý đúng biên 65% và đủ 3 lượt', () => {
  for (const item of ['Relic Shield', 'Spectral Sickle']) {
    const use = patch => triggerTribute(shop, {item, charges: 1, ally: true, action: 'attack', target: 'champion', ...patch});
    assert.equal(use({ally: false}), null);
    assert.equal(use({charges: 0}), null);
    assert.equal(use({nearQuest: true}), null);
    assert.equal(use({target: 'monster'}), null);
    assert.equal(use({target: 'structure', action: 'ability'}).gold, 65);
    assert.deepEqual(use({}).heal, [20, 80]);
    assert.equal(use({target: 'minion', health: 0.65}), null);
    assert.equal(use({target: 'minion', health: 0.64, action: 'ability'}), null);
    assert.equal(use({target: 'minion', health: 0.64}).execute, true);
    assert.equal(use({target: 'minion', action: 'nearbyDeath', charges: 2}), null);
    assert.equal(use({target: 'minion', action: 'nearbyDeath', charges: 3}).consume, 1);
  }
});

test('chỉ cộng một nhánh thích ứng, đếm từ lúc nâng cấp, tách vàng định kỳ khỏi trần chỉ số', () => {
  const s = (n, type, seconds) => supportStats(core, n, type, seconds);
  assert.deepEqual(s('Spectral Sickle', 'ad', 600), {ad: 10, ap: 0, hp: 0});
  assert.deepEqual(s('Spectral Sickle', 'ap'), {ad: 0, ap: 20, hp: 0});
  assert.deepEqual(s('Black Mist Scythe', null), {ad: 0, ap: 0, hp: 0});
  assert.deepEqual(s('Black Mist Scythe', 'ap', 59), {ad: 0, ap: 28, hp: 0});
  assert.deepEqual(s('Black Mist Scythe', 'ap', 60), {ad: 0, ap: 32, hp: 25});
  assert.deepEqual(s('Black Mist Scythe', 'ad', 720), {ad: 34, ap: 0, hp: 250});
  assert.deepEqual(s('Bulwark of the Mountain', 'ap', 600), {ad: 0, ap: 40, hp: 250});
  assert.deepEqual(s('Bulwark of the Mountain', 'ad'), {ad: 0, ap: 0, hp: 0});
});
