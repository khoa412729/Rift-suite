import test from 'node:test';
import assert from 'node:assert/strict';
import {data, draft} from './load.mjs';
import {readPatch, readPaste, applyUpdates, restoreUpdates, noUpdates} from '../src/patch.js';
import {scorePick} from '../src/pick.js';
import {severity, rankBans} from '../src/advise.js';
import {newState} from '../src/state.js';
import {makeBuild} from '../src/build.js';
import fs from 'node:fs';
import {fold, coreText} from '../tools/read-patch.mjs';

// Core giả định cho hai tướng, một món, một ngọc: kiểm thử không phụ thuộc vào số của bản hiện tại.
const FIZZ = {base: '630~2590 58~109 34~104 38~66 0.803~1.005 345 175 0.658', P: 'a:mL24~80+45ap', Q: 'm20~80+60ap p100ad onhitx dash aimed @2 cd8~6.5', W: 'n:m50~125+45ap a:m10~25+40ap for5 cd10~8.5', E: 'm80~290+80ap slow40~55x2 untouchable dash group @2 cd16~10', R: 'm260~557+90ap knockup1 slow60x1.5 group shot @4 cd85~55'};
const base = {...data, core: {...data.core, champions: {...data.core.champions, Fizz: FIZZ}, items: {...data.core.items, Stormsurge: 'gold2800 ap90 ms6 magpen15 o:m140+20ap cd20'}, runes: {...data.core.runes, Electrocute: 'o:aL40~210+10bad+5ap cd25'}}};
const NOTES = `WILD RIFT PATCH NOTES 7.9X
2027-02-03T10:00:00.000Z
CHAMPIONS
FIZZ
Fizz has been struggling, so we are giving him some buffs to help him get through the laning phase.
Base Stats
Base Armor: 34 → 38
Rending Wave
Cooldown: 10/9.5/9/8.5s → 8/7/6/5s
Fury Gained: 2 → 4
GAREN
Judgment
Something we do not store: 3 → 4
Items
Stormsurge
Base Stats
Price: 2800 → 2900
Some Component
Base Stats
Ability Power: 90 → 10
Runes
Electrocute
Damage: 40 - 210 (Based on level) + 10% Bonus Attack Damage + 5% Ability Power → 60 - 210 (Based on level) + 10% Bonus Attack Damage + 5% Ability Power
RELATED ARTICLES`;
const VI = `TỐC CHIẾN - THÔNG TIN BẢN CẬP NHẬT 7.9Y
2027-02-10T10:00:00.000Z
TƯỚNG
FIZZ
Chỉ Số Cơ Bản
Giáp Cơ Bản: 38 → 40
Đinh Ba Hải Thạch
Hồi Chiêu: 8/7/6/5 giây → 7/6/5/4 giây`;
const apply = (d, ...patches) => applyUpdates(d, {...noUpdates(), patches}), stored = ({unknown, count, ...p}) => p;
const W = d => d.core.champions.Fizz.W.split(' ').at(-1), armor = d => d.core.champions.Fizz.base.split(' ')[2];

test('đọc patch notes ra dữ kiện cho Core: tướng, trang bị, ngọc', () => {
  const p = readPatch(base, NOTES);
  assert.deepEqual(p.champions, [
    {name: 'Fizz', dir: 2, facts: [{key: 'armor', was: '34~104', now: '38~108'}, {key: 'W', was: 'cd10~8.5', now: 'cd8~5'}]}, {name: 'Garen', dir: 1}]);
  assert.deepEqual(p.items, [{name: 'Stormsurge', dir: -1, facts: [{key: '', was: 'gold2800', now: 'gold2900'}]}]);
  assert.deepEqual(p.runes, [{name: 'Electrocute', facts: [{key: '', was: 'o:aL40~210+10bad+5ap', now: 'o:aL60~210+10bad+5ap'}]}]);
  assert.deepEqual(p.count, {all: 6, read: 4});
  assert.deepEqual(readPatch(data, NOTES.replace(/Runes[^]*RELATED/, 'RELATED')).runes, undefined);
});

test('áp dụng thì Core đổi; bản gốc giữ nguyên; bản sau đọc tiếp từ bản trước', () => {
  const p = stored(readPatch(base, NOTES)), one = apply(base, p);
  assert.deepEqual([W(one), armor(one), W(base)], ['cd8~5', '38~108', 'cd10~8.5']);
  assert.match(one.core.items.Stormsurge, /^gold2900 /);
  assert.match(one.core.runes.Electrocute, /^o:aL60~210/);
  const q = stored(readPatch(one, VI)), two = apply(base, q, p);
  assert.deepEqual([W(two), armor(two)], ['cd7~4', '40~110'], 'lưu theo thứ tự nào cũng áp dụng bản cũ trước');
  assert.deepEqual(stored(readPatch(two, NOTES)), p, 'dán lại một bản đã lưu thì vẫn đọc ra như lần đầu');
  assert.deepEqual([W(apply(base, q)), armor(apply(base, q))], ['cd10~8.5', '34~104'], 'xóa bản trước thì bản sau không còn chỗ để đổi');
});

test('bản mà Core đã có sẵn thì không đổi lần nữa, dù số cũ tình cờ trùng', () => {
  const old = stored(readPatch(base, NOTES.replace('7.9X', '7.2A')));
  assert.equal(old.champions[0].facts, undefined);
  const again = apply(base, {v: base.patches[0].v, date: null, champions: [{name: 'Fizz', dir: 0, facts: [{key: 'W', was: 'cd10~8.5', now: 'cd8~5'}]}], items: []});
  assert.equal(W(again), 'cd10~8.5');
  assert.equal(again.core, base.core);
});

test('mở lại phần đã lưu: dữ kiện hỏng hay lạ thì bỏ, phần còn lại giữ', () => {
  const p = stored(readPatch(base, NOTES)), u = {...noUpdates(), patches: [p]};
  assert.deepEqual(restoreUpdates(base, JSON.stringify(u)), u);
  const bad = structuredClone(u);
  bad.patches[0].champions[0].facts.push({key: 'W', was: 'cd8~5', now: '<img>'}, {key: '__proto__', was: 'a', now: 'cd1'}, {key: 'Q', was: 1, now: 'cd1'}, {key: 'E', was: 'cd16~10', now: 'cd9 cd8'}, null);
  bad.patches[0].runes.push({name: 'Không có', facts: [{key: '', was: 'cd1', now: 'cd2'}]});
  assert.deepEqual(restoreUpdates(base, JSON.stringify(bad)), u);
});

test('chỉ tướng bị chỉnh có lời khuyên đổi; bảng khắc chế ở bước cấm cũng tính lại', () => {
  const p = stored(readPatch(base, NOTES)), next = apply(base, {...p, items: [], runes: []}), names = Object.keys(data.builds), dice = (s => () => (s = s * 16807 % 2147483647) / 2147483647)(11), any = l => l[Math.floor(dice() * l.length)];
  let moved = 0;
  for (let i = 0; i < 400; i++) {
    const lane = any(['baron', 'jungle', 'mid', 'dragon', 'support']), pool = names.filter(n => !['Fizz', 'Garen'].includes(n)), me = any(pool), foes = {baron: any(pool), mid: any(pool), support: any(pool)}, d = draft({lane, enemies: foes, allies: {jungle: any(pool)}});
    assert.deepEqual(scorePick(next, d, me), scorePick(base, d, me));
    const met = {...d, enemies: {...foes, mid: 'Fizz'}};
    if (JSON.stringify(scorePick(next, met, me)) !== JSON.stringify(scorePick(base, met, me))) moved++;
  }
  assert.ok(moved > 0, 'gặp Fizz mà không trận nào đổi');
  const strong = apply(base, {...p, items: [], runes: [], champions: [{name: 'Fizz', dir: 1, facts: [{key: 'W', was: 'n:m50~125+45ap', now: 'n:m500~1250+45ap'}, {key: 'hp', was: '630~2590', now: '6300~25900'}]}]});
  const sum = d => names.reduce((s, n) => s + severity(d, n, 'mid', 'Fizz').value, 0);
  assert.notEqual(sum(strong), sum(base));
});

test('đọc từ một ô dán: phần đếm và tên lạ chỉ để hiện, không lưu', () => {
  const x = readPaste(base, NOTES, '2027-02-04');
  assert.equal(x.kind, 'patch');
  assert.deepEqual(Object.keys(x.patch).sort(), ['champions', 'count', 'date', 'items', 'runes', 'unknown', 'v']);
});

test('tướng vừa được tăng mạnh thì đáng cấm hơn, và nói rõ vì sao', () => {
  const s = {...newState(), playerRole: 'jungle', championPool: ['Vi']}, at = d => rankBans(d, s, 40).findIndex(x => x.name === 'Shyvana');
  const up = apply(data, {v: '9.9', date: '2027-02-03', champions: [{name: 'Shyvana', dir: 2}], items: []});
  assert.ok(at(up) < at(data), `${at(data)} → ${at(up)}`);
  assert.ok(rankBans(up, s, 40)[at(up)].why.some(w => w.text === 'Được tăng sức mạnh ở bản 9.9.'));
});

test('đưa bản mới vào dữ liệu gốc: Core và danh sách bản cập nhật đổi cùng lúc, đọc theo thứ tự ra bản, chạy lại thì không đổi thêm', () => {
  const {core, patches, read} = fold(base, [VI, NOTES]);
  assert.deepEqual(read.map(p => p.v), ['7.9x', '7.9y']);
  assert.deepEqual([W({core}), armor({core}), core.yard], ['cd7~4', '40~110', undefined]);
  assert.match(core.items.Stormsurge, /^gold2900 /);
  assert.match(core.runes.Electrocute, /^o:aL60~210/);
  assert.deepEqual(Object.keys(core.champions).filter(n => core.champions[n] !== base.core.champions[n]), ['Fizz']);
  assert.deepEqual(patches.slice(0, 2), [{v: '7.9y', date: '2027-02-10', champions: [{name: 'Fizz', dir: 1}], items: []}, {v: '7.9x', date: '2027-02-03', champions: [{name: 'Fizz', dir: 2}, {name: 'Garen', dir: 1}], items: [{name: 'Stormsurge', dir: -1}]}]);
  const again = fold({...base, core, patches}, [NOTES, VI]);
  assert.deepEqual([again.core, again.patches], [core, patches]);
  assert.throws(() => fold(base, ['hôm nay trời đẹp']), /Không đọc được/);
});

test('ghi Core ra tệp: mỗi mục một dòng, không đổi gì thì tệp y nguyên', () => {
  for (const k of ['champions', 'items', 'runes']) assert.equal(coreText(data.core[k]), fs.readFileSync(new URL(`../../core/${k}.json`, import.meta.url), 'utf8'), k);
});

test('patch notes chỉnh một thành phần thì lời khuyên mua sớm theo giá mới', () => {
  const p = stored(readPatch(data, `WILD RIFT PATCH NOTES 9.9A\n2027-02-03T10:00:00.000Z\nITEMS\nSEEKER'S ARMGUARD\nPrice: 1400 → 1500\nRELATED ARTICLES`));
  assert.deepEqual(p.parts, [{name: "Seeker's Armguard", facts: [{key: '', was: 'gold1400', now: 'gold1500'}]}]);
  const next = apply(data, p), mid = d => makeBuild(d, draft({lane: 'mid', me: 'Ahri', enemies: {baron: 'Tryndamere', jungle: "Kha'Zix", mid: 'Zed', dragon: 'Draven', support: 'Pyke'}})).items.find(i => i.name === "Zhonya's Hourglass").early.text;
  assert.match(next.core.shop.parts["Seeker's Armguard"], /^gold1500 /);
  assert.deepEqual([mid(data), mid(next)].map(s => s.match(/[\d.]+ vàng/)[0]), ['1.400 vàng', '1.500 vàng']);
  assert.equal(data.core.shop.parts["Seeker's Armguard"].split(' ')[0], 'gold1400');
  // Lưu rồi mở lại vẫn còn.
  assert.deepEqual(restoreUpdates(data, JSON.stringify({...noUpdates(), patches: [p]})).patches[0].parts, p.parts);
});

test('đưa vào dữ liệu gốc cũng phải loại ngày không có thật và bài khác trò chơi', () => {
  assert.throws(() => fold(base, [NOTES.replace('2027-02-03', '2027-02-31')]), /Không đọc được/);
  assert.throws(() => fold(base, [NOTES.replace('WILD RIFT', 'LEAGUE OF LEGENDS')]), /Không đọc được/);
});
