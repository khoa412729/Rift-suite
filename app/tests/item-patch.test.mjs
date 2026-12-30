import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {data} from './load.mjs';
import {readPatch, readPaste, noUpdates, withPatch, applyUpdates, restoreUpdates} from '../src/patch.js';
import * as cli from '../tools/read-patch.mjs';
import * as lab from '../../lab/revise.js';

// Các số thay đổi trong mẫu dưới đây chỉ để thử việc đọc, không phải thông báo của Riot.
const paths = {...data.core.shop.paths, 'Blasting Wand': ['Amplifying Tome'], 'Aether Wisp': ['Amplifying Tome']};
const base = {...data, core: {...data.core, shop: {...data.core.shop, paths}}};
const page = (body, v = '9.4a', day = '2027-02-03') => 'Wild Rift Patch Notes ' + v + '\n' + day + '\nItems\n' + body;
const paste = (body, d = base) => readPatch(d, page(body));
const apply = (p, d = base) => applyUpdates(d, restoreUpdates(d, JSON.stringify(withPatch(noUpdates(), p))));
const price = 'Stormsurge\nPrice: 2900 → 3000';
const recipe = 'Build Path: Hextech Alternator + Aether Wisp → Hextech Alternator + Blasting Wand';
const gold = (a, b) => ({key: '', was: 'gold' + a, now: 'gold' + b});
const recipeChange = (name, now, was = paths[name]) => ({name, was, now});

test('công thức và giá chung một lần nhập, có giá con, phí ghép, nguyên liệu lặp, cả hai ngôn ngữ', () => {
  const vi = 'TỐC CHIẾN – THÔNG TIN BẢN CẬP NHẬT 9.4a\n03/02/2027\nTRANG BỊ\n' + data.items.Stormsurge.vn +
    '\nGiá: 2900 vàng → 3000 vàng\nCông thức ghép: Máy Chuyển Pha Hextech (1100) + Linh Hồn Lạc Lõng (950) + 850 → Gậy Bùng Nổ (800) + Gậy Bùng Nổ (800) + 1400';
  const en = page(price + '\nBuild Path: Aether Wisp (950) + Hextech Alternator (1100) + 850 → Blasting Wand (800) + Blasting Wand (800) + 1400');
  for (const text of [en, vi]) {
    const x = readPaste(base, text), next = apply(x.patch);
    assert.equal(x.kind, 'patch');
    assert.deepEqual(x.patch.count, {all: 2, read: 2});
    assert.deepEqual(next.core.shop.paths.Stormsurge, ['Blasting Wand', 'Blasting Wand']);
    assert.match(next.core.items.Stormsurge, /^gold3000 /);
    assert.deepEqual(cli.fold(base, [text]).core.shop, next.core.shop);
    assert.deepEqual(base.core.shop.paths.Stormsurge, ['Hextech Alternator', 'Aether Wisp']);
  }
});

test('đổi công thức thành phần trung gian và giá nguyên liệu ngay trong cùng trang', () => {
  const text = page('Aether Wisp\nBuild Path: Amplifying Tome (500) + 450 → Blasting Wand (820) + 130\nBlasting Wand\nPrice: 800 → 820');
  const p = readPatch(base, text), one = apply(p);
  assert.deepEqual(one.core.shop.paths['Aether Wisp'], ['Blasting Wand']);
  assert.match(one.core.shop.parts['Blasting Wand'], /^gold820 /);
  assert.equal(cli.fold(base, [text]).core.version, '9.4a');
  assert.deepEqual(applyUpdates(base, noUpdates()).core, base.core);
  const later = readPatch(one, page('Aether Wisp\nBuild Path: Blasting Wand → Long Sword', '9.4b', '2027-02-10'));
  assert.deepEqual(applyUpdates(base, {...noUpdates(), patches: [later, p]}).core.shop.paths['Aether Wisp'], ['Long Sword']);
  assert.deepEqual(apply(later).core.shop, base.core.shop);
});

test('từ chối tự ghép, vòng dài, phần không tồn tại, món hoàn chỉnh, giày và giá không đủ ở từng cấp', () => {
  const h = n => recipeChange('Aether Wisp', [n]);
  const am = 'Amplifying Tome';
  for (const rows of [
    [h('Aether Wisp')], [h('Blasting Wand'), recipeChange('Blasting Wand', ['Aether Wisp'])],
    [h('no part')], [h('constructor')], [h('Relic Shield')], [h('Boots of Speed')], [h('Void Staff')],
    [h('Hextech Alternator')], [recipeChange('Stormsurge', ['Needlessly Large Rod', 'Needlessly Large Rod', am])],
    [h(am), h(am)], [recipeChange('Stormsurge', ['Blasting Wand'], ['Hextech Alternator'])],
    [recipeChange('Aether Wisp', [])], [recipeChange('Aether Wisp', [am, am])], [recipeChange('Stormsurge', [am, 'Boots of Speed'])],
  ]) {
    const p = {recipes: rows, items: [{name: 'Stormsurge', facts: [gold(2900, 3000)]}]};
    assert.equal(lab.validShop(base.core, p), false, JSON.stringify(rows));
    const next = lab.revised(base.core, p);
    assert.deepEqual(next.shop, base.core.shop);
    assert.equal(next.items.Stormsurge, base.core.items.Stormsurge);
  }
  // Hai thành phần giá bằng nhau vẫn có thể tạo vòng mà tổng giá không phát hiện được.
  const equal = {...base.core, shop: {...base.core.shop, parts: {...base.core.shop.parts, 'Aether Wisp': 'gold800 ap35 msp4'}}};
  assert.equal(lab.validShop(equal, {recipes: [h('Blasting Wand'), recipeChange('Blasting Wand', ['Aether Wisp'])]}), false);
  assert.ok(lab.validShop(base.core, {recipes: [h('Blasting Wand')]}));
});

test('không tách riêng giá khi một phần công thức hỏng ở trang hoặc tệp lưu', () => {
  const line = 'Build Path: Hextech Alternator (1100) + Aether Wisp (950) + 850 → Hextech Alternator (1100) + Blasting Wand (800) + 1100';
  for (const bad of [line.replace('950', '955'), line.replace('850', '900'), line.replace('800', '810'), line.replace(/1100$/, '1150'),
    recipe.replace('Blasting Wand', 'Unknown'), recipe.replace('Blasting Wand', 'Stormsurge'), recipe.replace('Aether Wisp', 'Long Sword'), recipe + '\n' + recipe]) {
    const p = paste(price + '\n' + bad);
    assert.equal(p.count.read, 0, bad);
    assert.equal(apply(p).core.items.Stormsurge, base.core.items.Stormsurge);
  }
  const saved = withPatch(noUpdates(), paste(price + '\n' + recipe));
  for (const bad of [null, [null], {}, [recipeChange('Stormsurge', ['Fake Part'])], [recipeChange('Stormsurge', ['Void Staff'])]]) {
    const issues = [], u = restoreUpdates(base, {...saved, patches: [{...saved.patches[0], recipes: bad}]}, issues);
    assert.equal(applyUpdates(base, u).core.items.Stormsurge, base.core.items.Stormsurge);
    assert.ok(issues.length);
  }
});

test('đổi chỉ số và từng hệ số, giữ đơn vị, loại sát thương, điều kiện và nhánh cận hoặc xa', () => {
  const body = "Blade of the Ruined King\nBase Stats\nAttack Damage: 40 → 42\nAttack Speed: 30% → 32%\nLifesteal: 12% → 14%\nRanged Damage: 7% → 5%\nStormsurge\nMagic damage: 125 + 10% AP → 130 + 11% AP";
  const n = apply(paste(body)).core;
  assert.match(n.items['Blade of the Ruined King'], /ad42 as32 lifesteal14 a:p9\/5cur/);
  assert.match(n.items.Stormsurge, /o:m130\+11ap/);
  for (const bad of ['Attack Speed: 30 → 40', 'Attack Speed: 30% → 35% at full stacks', 'Ranged Damage: 9% → 10%',
    'Damage: 9% → 10%', 'Lifesteal: 12% → 99', 'Price: 3100 → 3,150', 'Sell price: 3100 → 3000', 'Attack Damage: 40 → 0 → 20',
    'Price: 3100 → 0','Price: 3100 → 3050\nPrice: 3100 → 3000', 'Attack Damage: 40 → 41\nAttack Damage: 40 → 42']) {
    assert.equal(paste('Blade of the Ruined King\n' + bad).count.read, 0, bad);
  }
  for (const bad of ['Physical damage: 125 + 10% AP → 130 + 11% AP', 'Damage: 125 + 11% AP → 130 + 11% AP', 'Damage: 125 + 10% AP → 130 + 11% AD']) {
    assert.equal(paste('Stormsurge\n' + bad).count.read, 0, bad);
  }
});

test('không tự gán chỉnh sửa của món mới, xóa, làm lại, chế độ phụ hoặc tên lạ', () => {
  for (const body of ['New Items\n' + price, 'Trang bị mới\n' + price, price + '\n[Removed] Passive', price + '\nLàm lại nội tại',
    price + '\nReworked: Unique Passive', 'Items Removed\n' + price, 'Stormsurge\n[New] Ability Haste: 10\nPrice: 2900 → 3000']) {
    const review = [], p = readPatch(base, page(body), review);
    assert.ok(review.length, body);
    assert.ok(!p?.items[0]?.facts, body);
    assert.throws(() => cli.fold(base, [page(body)]));
  }
  for (const body of ['Stormsurge\nUnknown Tome\nPrice: 2900 → 3000', 'Stormsurge\nArena\nItems\n' + price]) {
    const p = paste(body);
    assert.ok(!p?.items[0]?.facts, body);
  }
});

test('giữ bản gốc khi thiếu nhận dạng, lẫn bản, ngược ngày, trùng nội dung khác hoặc sai trò chơi', () => {
  const text = page(price);
  for (const bad of [text.replace('Wild Rift', 'League of Legends'), text.replace('Wild Rift', 'Other'), text.replace('9.4a', '9.4.1'),
    text.replace('9.4a', ''), text + '\nWild Rift Patch Notes 9.4b', text.replace('2027-02-03', '2026-11-10')]) {
    assert.notEqual(readPaste(base, bad).kind, 'patch');
    assert.throws(() => cli.fold(base, [bad]));
  }
  assert.throws(() => cli.fold(base, [text, text.replace('3000', '3050')]));
  const old = page(price, '7.3i', '2026-12-23'), result = cli.fold(base, [old]);
  assert.deepEqual(result.patches, base.patches);
  assert.deepEqual(result.core, base.core);
  assert.equal(readPaste(base, old).kind, 'oldPatch');
  assert.equal(readPaste(apply(paste(price)), text).kind, 'duplicate');
});

test('lệnh ghi lại giữ các bảng không liên quan, ghi đủ thành phần và công thức trước lịch sử, chạy thử không ghi', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'rift-items-'));
  t.after(() => fs.rmSync(root, {recursive: true, force: true}));
  const copy = (file, value) => {
    const dest = path.join(root, file);
    fs.mkdirSync(path.dirname(dest), {recursive: true});
    fs.writeFileSync(dest, JSON.stringify(value));
  };
  for (const k of ['champions', 'items', 'runes', 'shop']) copy('core/' + k + '.json', base.core[k]);
  copy('app/data/patches.json', base.patches);
  const from = name => JSON.parse(fs.readFileSync(path.join(root, name), 'utf8'));
  const result = cli.fold(base, [page(price + '\n' + recipe + "\nSeeker's Armguard\nPrice: 1400 → 1450")]);
  const files = ['core/items.json', 'core/shop.json', 'app/data/patches.json'];
  assert.deepEqual(cli.savePatch(root, base, result, true), files);
  assert.deepEqual(from('core/shop.json'), base.core.shop);
  assert.deepEqual(cli.savePatch(root, base, result), files);
  assert.deepEqual(from('core/shop.json'), result.core.shop);
  assert.deepEqual(from('core/items.json'), result.core.items);
  assert.deepEqual(from('app/data/patches.json'), result.patches);
  assert.throws(() => cli.savePatch(root, base, result));
  assert.equal(cli.shopText(data.core.shop), fs.readFileSync(new URL('../../core/shop.json', import.meta.url), 'utf8'));
});

test('Riot Tốc Chiến 7.3h có phần bài liên quan cũ hơn, hai ngôn ngữ cùng đổi ba dữ kiện trang bị', () => {
  // Đặt lại đúng ba số trước đổi như mục Items tại /{en-us,vi-vn}/news/game-updates/wild-rift-patch-notes-7-3h/.
  const d = structuredClone(base);
  d.core.items['Blade of the Ruined King'] = 'gold3100 ad40 as30 lifesteal12 a:p8/6cur slow30x1.5';
  d.core.shop.parts['Fated Ashes'] = 'gold900 ap40 c:m15 over3';
  d.patches = [{v: '7.3g', date: '2026-11-25', champions: [], items: []}];
  d.core.version = '7.3g';
  const en = page('Blade of the Ruined King\nRuined Strikes\nMelee Damage: 8% → 9%\nFated Ashes\nBase Stats\nPrice: 900 → 800\nAbility Power: 40 → 30\nRelated Articles\nWild Rift Patch Notes 7.3f', '7.3h', '2026-12-09');
  const vi = 'Tốc Chiến - Thông Tin Bản Cập Nhật 7.3h\n09/12/2026\nTrang Bị\nGươm Suy Vong\nCú Đánh Vô Danh\nSát Thương Cận Chiến: 8% → 9%\nTro Tàn Định Mệnh\nChỉ Số Cơ Bản\nGiá: 900 → 800\nSức Mạnh Phép Thuật: 40 → 30\nNhững Bài Viết Liên Quan\nTốc Chiến - Thông Tin Bản Cập Nhật 7.2b';
  for (const text of [en, vi]) {
    const {core, read} = cli.fold(d, [text]);
    assert.deepEqual(read[0].count, {all: 3, read: 3});
    assert.equal(core.items['Blade of the Ruined King'], 'gold3100 ad40 as30 lifesteal12 a:p9/6cur slow30x1.5');
    assert.equal(core.shop.parts['Fated Ashes'], 'gold800 ap30 c:m15 over3');
    assert.equal(core.version, '7.3h');
  }
});

test('cùng bản không thay giá riêng khi giá mơ hồ, lặp hoặc dữ liệu cũ sai', () => {
  for (const invalid of ['Price: 2850 → 3000', 'Price: 2900 → 3,000', 'Price: 2900 → 3000\nPrice: 3000 → 3050']) {
    const p = paste('Stormsurge\n' + invalid + '\n' + recipe);
    assert.equal(p.count.read, 0, invalid);
    assert.deepEqual(apply(p).core.shop.paths.Stormsurge, paths.Stormsurge);
  }
  const u = withPatch(noUpdates(), paste(price + '\n' + recipe));
  u.patches[0].items[0].facts[0].now = 'gold0';
  assert.deepEqual(applyUpdates(base, restoreUpdates(base, u)).core.shop.paths, paths);
});

test('phân biệt giá mua, giá bán, điểm và phần trăm. Không gán hiệu ứng lạ vào món trước', () => {
  for (const tail of ['Sell Price: 2900 → 3100', 'Price: 2900 gold → 3000%', 'Magic Penetration: 15% → 18%',
    'Unknown Item\nMagic damage: 125 + 10% AP → 130 + 11% AP', 'Unknown Item\nMovement Speed: 6% → 8%',
    'Price: 2900 → 3100\n[Removed] Passive', 'Price: 2900 → 3100\nNew Passive']) {
    const x = readPaste(base, page('Stormsurge\n' + tail));
    assert.notEqual(x.kind, 'patch', tail);
    assert.ok(x.review?.length, tail);
  }
  const n = paste('Stormsurge\nMagic Penetration: 15 → 16\nMovement Speed: 6% → 7%');
  assert.match(apply(n).core.items.Stormsurge, /msp7 flatmpen16/);
});

test('không đổi giá khiến phí nâng cấp âm, không ghi lệch giá món tự nâng cấp', () => {
  for (const [n, a, b] of [["Berserker's Greaves", 1200, 2300], ['Manamune', 2900, 3000]]) {
    const q = {items: [{name: n, facts: [gold(a, b)]}]};
    assert.equal(lab.validShop(base.core, q), false);
    assert.deepEqual(lab.revised(base.core, q).items, base.core.items);
  }
  assert.equal(lab.validShop(base.core, {items: [{name: 'Amplifying Tome', facts: [gold(500, 900)]}]}), false);
});

test('từ chối nhập chỉ số tĩnh vào hiệu ứng có điều kiện, giữ tiền tố, đánh dấu ước lượng và hệ số chí mạng khác', () => {
  const d = structuredClone(base);
  d.core.items.Stormsurge = 'gold2900 ap90 msp6 flatmpen15 o:m125+10ap? k:ap12 full:mr70 b:p135base+80crit';
  const n = paste('Stormsurge\nMagic Damage: 125 + 10% AP → 135 + 10% AP\nMagic Resistance: 70 → 80\nAbility Power: 12 → 20', d);
  assert.equal(apply(n, d).core.items.Stormsurge, 'gold2900 ap90 msp6 flatmpen15 o:m135+10ap? k:ap12 full:mr70 b:p135base+80crit');
  for (const [was, now] of [['3:p10','4:p10'],['a:m30?', 'a:m40'], ['o:m10', 'o:p10'], ['crit25','crit150'],['gold2900','gold0'],['armor50','armor10~50']]) {
    assert.equal(lab.sound(false, {key: '', was, now}), false, now);
  }
});

test('không bỏ nguyên liệu bắt buộc hoặc biến nâng giày thành miễn phí', () => {
  const d = structuredClone(base.core);
  d.shop.rules = {basic: ['Dagger', 'Ruby Crystal', 'Amplifying Tome', 'Long Sword'], boots: {base: 'Boots of Speed'}};
  d.shop.tear = {rule: {part: 'Tear of the Goddess'}};
  for (const p of [
    {items: [{name: "Berserker's Greaves", facts: [gold(1200, 2200)]}]},
    {recipes: [recipeChange('Manamune', ['Long Sword', 'Long Sword'])]},
    {recipes: [recipeChange('Stormsurge', ['Tear of the Goddess'])]},
  ]) assert.equal(lab.validShop(d, p), false, JSON.stringify(p));
});

test('đọc đồng thời hai nhánh cận và xa, kiểm đúng thứ tự khi thay giá trên nhiều phiên bản', () => {
  const text = 'Blade of the Ruined King\nRanged Damage: 7% → 5%\nMelee Damage: 9% → 10%';
  const p = paste(text);
  assert.deepEqual(p.count, {all: 2, read: 2});
  assert.match(apply(p).core.items['Blade of the Ruined King'], /a:p10\/5cur/);
  const one = paste(price), two = readPatch(apply(one), page('Stormsurge\nPrice: 3000 → 3100', '9.4b', '2027-02-10'));
  assert.match(applyUpdates(base, {...noUpdates(), patches: [two, one]}).core.items.Stormsurge, /^gold3100 /);
  assert.match(apply(two).core.items.Stormsurge, /^gold2900 /);
});

test('dạng câu có giá cũ không hợp lệ hoặc xóa một giá khi tải lại không được thay cách ghép', () => {
  const u = withPatch(noUpdates(), paste(price + '\n' + recipe));
  u.patches[0].items[0].facts[0].was = 'gold2800';
  const bad = applyUpdates(base, restoreUpdates(base, u));
  assert.deepEqual(bad.core.shop.paths, paths);
  assert.deepEqual(bad.core.items, base.core.items);
  assert.doesNotThrow(() => restoreUpdates(base, {...noUpdates(), patches: [{...u.patches[0], recipes: [null]}]}));
});

test('xóa rồi nhập lại bản trước thì bản phụ thuộc có hiệu lực trở lại sau khi tải tệp', () => {
  const first = paste(price), later = readPatch(apply(first), page('Stormsurge\nPrice: 3000 → 3100', '9.4b', '2027-02-10'));
  const u = restoreUpdates(base, JSON.stringify(withPatch(noUpdates(), later)));
  const pending = applyUpdates(base, u);
  assert.equal(pending.core.items.Stormsurge, base.core.items.Stormsurge);
  assert.ok(pending.skipped.length);
  const before = readPaste(pending, page(price));
  assert.equal(before.kind, 'patch');
  const recovered = applyUpdates(base, restoreUpdates(base, JSON.stringify(withPatch(u, before.patch))));
  assert.match(recovered.core.items.Stormsurge, /^gold3100 /);
  assert.deepEqual(recovered.skipped, []);
});

test('khôi phục tệp giá nếu gặp lỗi giữa lúc ghi nhiều bảng', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'rift-write-'));
  t.after(() => fs.rmSync(root, {recursive: true, force: true}));
  const check = new Map();
  for (const [name, value] of [...['items', 'shop', 'champions', 'runes'].map(n => ['core/' + n + '.json', base.core[n]]), ['app/data/patches.json', base.patches]]) {
    const file = path.join(root, name), text = JSON.stringify(value);
    fs.mkdirSync(path.dirname(file), {recursive: true});
    fs.writeFileSync(file, text);
    check.set(file, text);
  }
  const result = cli.fold(base, [page(price + '\n' + recipe)]);
  const rename = fs.renameSync;
  t.mock.method(fs, 'renameSync', (from, to) => {
    if (to.endsWith('/shop.json')) throw new Error('dừng trước khi đổi công thức');
    return rename(from, to);
  });
  assert.throws(() => cli.savePatch(root, base, result), /dừng trước/);
  for (const [file, text] of check) assert.equal(fs.readFileSync(file, 'utf8'), text);
});

test('Lưỡi Hái Linh Hồn tách được AD cơ bản và hệ số chí mạng, giữ các tiền tố khác', () => {
  const d = structuredClone(base);
  d.core.items['Essence Reaver'] = 'gold3000 ad55 crit25 haste20 b:p135base+80crit cd1.5';
  const first = 'Essence Reaver\nSpellblade\nPhysical Damage: 135% Base Attack Damage + 80% Critical Rate → 140% Base Attack Damage + 75% Critical Rate';
  const p = paste(first, d);
  assert.equal(apply(p, d).core.items['Essence Reaver'], 'gold3000 ad55 crit25 haste20 b:p140base+75crit cd1.5');
  assert.equal(paste(first.replace('75% Critical Rate', '75% AP'), d).count.read, 0);
  assert.equal(paste(first.replaceAll('Base Attack Damage', 'Bonus Attack Damage'), d).count.read, 0);
});

test('không đổi nhầm trần tích trang bị hoặc chỉ số trùng với phần tăng trưởng', () => {
  const d = structuredClone(base);
  d.core.shop.tear = {rule: {part: 'Tear of the Goddess', cap: 700}, gain: {'Tear of the Goddess': {}, Manamune: {}}};
  d.core.shop.effects = {'Rod of Ages': {growth: {interval: 35, cap: 10, hp: 20, mana: 40, ap: 4}}};
  d.core.items['Rod of Ages'] = 'gold2600 hp350 ap50 mana400 hp200 mana400 ap40 grow';
  for (const [n, text, was, now] of [
    ['Manamune', 'Mana: 700 → 750', 'mana700', 'mana750'],
    ['Manamune', 'Mana: 500 → 550', 'mana500', 'mana550'],
    ['Tear of the Goddess', 'Mana: 700 → 800', 'mana700', 'mana800'],
    ['Rod of Ages', 'Maximum Mana: 400 → 500', 'mana400', 'mana500'],
    ['Rod of Ages', 'Ability Power: 40 → 60', 'ap40', 'ap60'],
    ['Rod of Ages', 'Health: 350 → 200', 'hp350', 'hp200'],
  ]) {
    const table = n === 'Tear of the Goddess' ? 'parts' : 'items';
    const p = {v: '9.4a', date: '2027-02-03', champions: [], items: [], [table]: [{name: n, dir: 1, facts: [{key: '', was, now}]}]};
    assert.equal(lab.validShop(d.core, p), false, n + ' ' + text);
    assert.deepEqual(apply(p, d).core.items, d.core.items);
    assert.deepEqual(apply(p, d).core.shop.parts, d.core.shop.parts);
    assert.notEqual(readPaste(d, page(n + '\n' + text)).kind, 'patch');
  }
  assert.match(apply(paste('Rod of Ages\nHealth: 350 → 375', d), d).core.items['Rod of Ages'], /hp375 ap50 mana400 hp200 mana400 ap40/);
});

test('không gán thay đổi cho Tốc Chiến khi trang lẫn cả tiêu đề PC cùng số bản', () => {
  const x = readPaste(base, page(price) + '\nLeague of Legends Patch Notes 9.4a\nItems\nStormsurge\nAbility Power: 90 → 99');
  assert.ok(['pc', 'unverified'].includes(x.kind));
  assert.equal(x.patch, undefined);
});

test('tệp nhập không thể nối hai lần sửa một chỉ số trong cùng bản hay đổi số bậc của nhánh đánh xa', () => {
  const n = 'Stormsurge', k = 'Blade of the Ruined King', raw = (was, now) => ({key: '', was, now});
  for (const facts of [[raw('ap90', 'ap95'), raw('ap95', 'ap100')], [raw('ap90', 'ap95'), raw('ap90', 'ap100')]]) {
    const skipped = [], next = lab.revised(base.core, {items: [{name: n, facts: [...facts, raw('msp6', 'msp7')]}]}, skipped);
    assert.ok(skipped.includes(n));
    assert.equal(next.items[n], base.core.items[n].replace('msp6', 'msp7'));
  }
  for (const now of ['a:p9/7~15cur', 'a:p9/7~7cur', 'a:p9~12/7cur']) {
    assert.equal(lab.sound(false, raw('a:p9/7cur', now)), false);
    assert.equal(lab.revised(base.core, {items: [{name: k, facts: [raw('a:p9/7cur', now)]}]}).items[k], base.core.items[k]);
  }
});

test('đối chiếu giá phụ thuộc chỉ sau khi xếp trang từ cũ đến mới, không lệ thuộc thứ tự đầu vào', () => {
  const first = page(price), second = page('Stormsurge\nPrice: 3000 → 3100', '9.4b', '2027-02-04');
  for (const pages of [[first, second], [second, first], [second, first, first]]) {
    const result = cli.fold(base, pages);
    assert.deepEqual(result.read.map(p => p.v), ['9.4a', '9.4b']);
    assert.deepEqual(result.patches.slice(0, 2).map(p => p.v), ['9.4b', '9.4a']);
    assert.match(result.core.items.Stormsurge, /^gold3100 /);
  }
  assert.throws(() => cli.fold(base, [second]));
  assert.throws(() => cli.fold(base, [first, second.replace('Wild Rift', 'League of Legends')]));
  assert.throws(() => cli.fold(base, [first, second.replace('2027-02-04', '2027-02-01')]));
  assert.match(base.core.items.Stormsurge, /^gold2900 /);
});

test('sát thương đánh xa và tầm xa thay đúng một nhánh của cùng một món', () => {
  const name = 'Blade of the Ruined King';
  for (const label of ['Sát thương đánh xa', 'Sát thương tầm xa', 'Ranged Damage']) {
    const p = paste(data.items[name].vn + '\n' + label + ': 7% → 5%');
    assert.deepEqual(p?.items[0].facts, [{key: '', was: 'a:p9/7cur', now: 'a:p9/5cur'}]);
    assert.match(apply(p).core.items[name], /a:p9\/5cur/);
  }
});
