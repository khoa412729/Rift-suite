import test from 'node:test';
import assert from 'node:assert/strict';
import {loadData} from '../../app/build.mjs';
import {auditShop, validateShop} from '../check-shop.mjs';
import {read} from '../../lab/read.js';

const {core} = loadData(), {shop} = core;
const price = n => Number((core.items[n] ?? shop.parts[n]).split(' ')[0].slice(4));
const fee = n => price(n) - shop.paths[n].reduce((s, p) => s + price(p), 0);

test('110 công thức món hoàn chỉnh và giày, 41 công thức thành phần, giữ nguyên số lượng', () => {
  assert.equal(Object.keys(shop.paths).length, 151);
  assert.equal(Object.keys(shop.paths).filter(n => n in shop.parts).length, 41);
  assert.deepEqual(Object.keys(shop.parts).filter(n => !shop.paths[n]).sort(), ['Boots of Speed', "Brawler's Gloves", 'Cloth Armor', 'Forbidden Idol', 'Null-Magic Mantle', 'Ring of Revelation', 'Tear of the Goddess']);
  assert.deepEqual(shop.paths.Eclipse, ["Caulfield's Warhammer", "Caulfield's Warhammer"]);
  assert.deepEqual(shop.paths["Caulfield's Warhammer"], ['Long Sword', 'Long Sword']);
  assert.deepEqual(shop.paths['B. F. Sword'], ['Long Sword', 'Long Sword']);
  assert.deepEqual(shop.paths['Fated Ashes'], ['Amplifying Tome']);
  assert.deepEqual([fee('Eclipse'), fee("Caulfield's Warhammer"), fee('Fated Ashes'), fee('Stormsurge'), fee('Trinity Force')], [500, 200, 300, 850, 333]);
});

test('lấy công thức Riot trước ảnh chưa biết phiên bản, giữ bằng chứng và trừ theo giá sau 7.3b', () => {
  const three = ["Seeker's Armguard", 'Yun Tal Wildarrows', 'Immortal Shieldbow'];
  assert.deepEqual(three.map(n => [...shop.paths[n]].sort()), [
    ['Blasting Wand', 'Cloth Armor'], ['Kircheis Shard', 'Noonquiver', 'Pickaxe'], ['Noonquiver', 'Pickaxe']
  ]);
  assert.deepEqual(three.map(fee), [100, 100, 900]);
  assert.deepEqual(Object.keys(shop.disputed).sort(), three.sort());
  assert.ok(three.every(n => shop.disputed[n].status === 'official'));
});

test('phân biệt thiếu nhánh, mồ côi, vòng ghép, tên trùng, phí âm, sai đơn vị, phép biến đổi và số lần kích hoạt', () => {
  assert.deepEqual(validateShop(core), []);
  const corrupt = change => {
    const c = structuredClone(core);
    change(c.shop, c.items);
    assert.ok(validateShop(c).length, change.toString());
  };
  corrupt(s => delete s.paths['Noonquiver']);
  corrupt(s => { s.paths["Seeker's Armguard"] = ['Amplifying Tome', 'Cloth Armor']; });
  corrupt(s => { s.disputed['Yun Tal Wildarrows'].client = ['Noonquiver', 'Pickaxe', 'Kircheis Shard']; });
  corrupt(s => { s.tear.gain['Whispering Circlet'].maxTriggers = 4; });
  corrupt(s => { s.paths['Pickaxe'] = ['Not in shop']; });
  corrupt(s => { s.paths['Pickaxe'] = ['Blasting Wand']; s.paths['Blasting Wand'] = ['Pickaxe']; });
  corrupt(s => { s.paths['Pickaxe'] = ['Long Sword', 'Long Sword']; });
  corrupt(s => { s.parts['Unused Part'] = 'gold100'; });
  corrupt(s => { s.parts['Eclipse'] = 'gold100'; });
  corrupt(s => { s.parts['Pickaxe'] = 'gold800.5 ad20'; });
  corrupt(s => { s.groups.active.push('Redemption'); });
  corrupt(s => { s.groups.active.push('Mortal Reminder'); });
  corrupt(s => { s.grown.Manamune.to = 'Eclipse'; });
  corrupt(s => { s.grown.Manamune.from = 600; });
  corrupt(s => { s.grown['Boots of Mana'].from = -1; });
  corrupt(s => { s.tear.rule.cap = '700'; });
  corrupt(s => { s.tear.rule.cap = 701; });
  corrupt(s => { s.grown.Manamune.facts = s.grown.Manamune.facts.replace('mana1200', 'mana1300'); });
  corrupt(s => { s.grown.Manamune.facts = s.grown.Manamune.facts.replace('gold2900', 'gold2950'); });
  corrupt(s => { s.effects['Rod of Ages'].growth.interval = 0; });
  corrupt(s => { s.effects['Rod of Ages'].growth.hp = 22; });
  corrupt((s, items) => { items['Rod of Ages'] = items['Rod of Ages'].replace('mana400 ', ''); });
  corrupt(s => { s.parts['Tear of the Goddess'] = 'gold400 mana700 grow'; });
  corrupt(s => { s.tear.gain['Whispering Circlet'].harmony.maxManaFraction = 25; });
  corrupt(s => { s.tear.gain['Manamune'] = null; });
  corrupt(s => { s.tear.gain['Whispering Circlet'].limitConflict.riot73 = 0; });
  corrupt((s, items) => { items['Long Sword'] = 123; });
  corrupt(s => { s.paths['Boots of Mana'] = 10; });
  corrupt(s => { s.rules.boots.limit = '1'; });
  corrupt(s => { s.support.quest.automatic = false; });
  corrupt(s => { s.support.tribute.minionHealthBelow = 65; });
  corrupt(s => { s.support.growth.interval = 0; });
  corrupt(s => { s.support.start['Relic Shield'].to = 'Black Mist Scythe'; });
  corrupt(s => { s.rules.sell.percent = NaN; });
});

test('thành phần có hệ số, nguồn kích hoạt và giới hạn riêng, không mặc định hồi đủ mức trần', () => {
  const f = n => read(shop.parts[n]);
  assert.equal(f('Recurve Bow').damage[0].terms[0].v[0], 15);
  assert.deepEqual(f('Sheen').cd, [1.5, 1.5]);
  assert.equal(f('Phage').effects.ms[0].for[0], 2);
  assert.equal(f('Catalyst of Aeons').effects.heal, undefined);
  assert.deepEqual(shop.effects['Catalyst of Aeons'], {championDamageToMana: 0.15, spentManaToHealth: 0.2, healthCap: 15});
  assert.deepEqual(shop.effects["Bami's Cinder"].minionMonsterMultiplier, 1.15);
  assert.equal(shop.effects['Fated Ashes'].monsterReplacesBase, null);
  assert.equal(shop.effects['Lost Chapter'].levelUpMana, 0.2);
});

test('nếu có bản lưu thì đối chiếu đủ công thức, số lượng, giá và cả hai thay đổi giá sau 7.3g', t => {
  const result = auditShop(core);
  if (!result.archive) return t.skip('Bản sao Git không có mốc archive đã ghim');
  assert.equal(result.archive.recipes, 150);
  assert.deepEqual(result.archive.outside, ["Mejai's Soulstealer"]);
  assert.equal(result.archive.iconRecipes, 151);
  assert.equal(result.archive.ownerPrices, 171);
  assert.equal(result.archive.prices, 172);
  assert.deepEqual(result.archive.feesChanged['Blackfire Torch'], [700, 800]);
  assert.deepEqual(result.archive.feesChanged["Liandry's Torment"], [800, 900]);
  assert.deepEqual(result.archive.conflicts, []);
  assert.deepEqual(result.archive.overriddenIcons.sort(), ['Immortal Shieldbow', "Seeker's Armguard", 'Yun Tal Wildarrows']);
  assert.deepEqual(result.archive.superseded.sort(), ['Fated Ashes', 'Stormsurge']);
  assert.deepEqual(result.archive.errors, []);
});

test('dạng sau đổi có điều kiện và mốc riêng, không lấy nhầm số từ thông báo cũ', () => {
  const f = n => read(shop.grown[n].facts), e = shop.effects;
  const s = f("Archangel's Staff");
  assert.deepEqual(s.effects.shield[0].terms[0].v, [16, 16]);
  assert.deepEqual(s.cd, [70, 70]);
  assert.equal(e["Seraph's Embrace"].threshold, 0.35);
  assert.equal(e["Seraph's Embrace"].shieldSeconds, 2);
  assert.equal(e.Muramana.perTargetPerUse, 1);
  assert.equal(e.Muramana.target, 'champion');
  const [hit, skill] = f('Manamune').damage;
  assert.deepEqual([hit.terms[0].v[0], skill.terms[0].v[0], skill.terms[0].far[0]], [1.5, 3.5, 3]);
  const diadem = e['Diadem of Songs'];
  assert.deepEqual([diadem.recentSeconds, diadem.interval, diadem.range], [3, 1, 800]);
  assert.equal(f('Whispering Circlet').effects.mend[0].terms[0].v[0], 0.8);
  assert.equal(shop.tear.gain['Whispering Circlet'].harmony.maxManaFraction, 0.0025);
  assert.equal(e.Fimbulwinter.trigger, 'impairMovement');
  assert.equal(e.Fimbulwinter.boostAboveEnemies, 1);
  assert.equal(f("Winter's Approach").effects.hp[1].terms[0].v[0], 15);
});
