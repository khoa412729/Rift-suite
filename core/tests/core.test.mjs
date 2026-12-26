import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {read, baseOf, manaOf} from '../../lab/read.js';

const json = p => JSON.parse(fs.readFileSync(new URL(p, import.meta.url), 'utf8'));
const champions = json('../champions.json'), items = json('../items.json'), runes = json('../runes.json'), spells = json('../spells.json'), words = json('../words.json');
const app = n => json(`../../app/data/${n}.json`);
const facts = [...Object.entries(champions).flatMap(([n, r]) => 'PQWER'.split('').map(s => [`${n} ${s}`, r[s]])), ...[items, runes, spells].flatMap(t => Object.entries(t))];

test('đủ tướng, trang bị, ngọc, phép mà Strat đang dùng', () => {
  assert.deepEqual(Object.keys(champions).sort(), Object.keys(app('champions')).sort());
  assert.deepEqual(Object.keys(items).sort(), Object.keys(app('items')).sort());
  assert.deepEqual(Object.keys(spells).sort(), Object.keys(app('spells')).sort());
  assert.deepEqual(Object.keys(runes).sort(), Object.keys(app('runes')).sort());
});

test('mọi dòng đều đọc được, mọi từ đều có trong bảng từ, bảng từ không có từ thừa', () => {
  const used = new Set();
  for (const [at, text] of facts) {
    assert.equal(typeof text, 'string', at);
    const f = read(text);
    assert.deepEqual(f.unknown, [], at);
    for (const w of f.has) { used.add(w); assert.ok(words[w], `${at}: "${w}" chưa có nghĩa trong words.json`); }
  }
  assert.deepEqual(Object.keys(words).filter(w => !used.has(w)), []);
});

test('chỉ số gốc hợp lý ở cả 144 tướng', () => {
  for (const [n, r] of Object.entries(champions)) {
    const b = baseOf(r.base);
    for (const [k, lo, hi] of [['hp', 400, 3200], ['ad', 40, 190], ['armor', 15, 160], ['mr', 25, 120], ['as', 0.5, 1.4], ['range', 100, 700]]) assert.ok(b[k][0] >= lo && b[k][1] <= hi && b[k][0] <= b[k][1], `${n} ${k} ${b[k]}`);
    assert.ok(b.ms >= 300 && b.ms <= 380 && b.ratio >= 0.3 && b.ratio <= 1, `${n} ${b.ms} ${b.ratio}`);
  }
});

test('nâng bậc chiêu thì sát thương, lá chắn và hồi máu không giảm, hồi chiêu không tăng', () => {
  for (const [at, text] of facts) {
    const f = read(text), up = [...f.damage, ...['shield', 'heal', 'mend'].flatMap(w => f.effects[w] ?? [])];
    for (const d of up) for (const t of d.terms) assert.ok(t.v[1] >= t.v[0], `${at}: ${t.v}`);
    if (f.cd) assert.ok(f.cd[1] <= f.cd[0], `${at}: hồi chiêu ${f.cd}`);
  }
});

test('mọi chiêu Q, W, E, R đều có hồi chiêu hoặc ghi rõ là chưa biết', () => {
  for (const [n, r] of Object.entries(champions)) for (const s of 'QWER') assert.match(r[s], /(^| )cd[\d?]/, `${n} ${s}`);
});

test('khống chế ghi trong bảng chiêu của Strat đều có trong Core', () => {
  const hard = ['stun', 'knockup', 'charm', 'fear', 'taunt', 'sleep', 'polymorph', 'suppress', 'root', 'silence', 'blind', 'pull', 'banish', 'stasis'];
  for (const [n, r] of Object.entries(app('abilities'))) for (const [s, t] of Object.entries(r)) {
    const has = read(champions[n][s]).has;
    for (const w of t.split(' ')) if (hard.includes(w)) assert.ok(has.has(w), `${n} ${s}: Core thiếu ${w}`);
  }
});

test('Core chỉ ghi dữ kiện: không có câu chữ, không có nhãn vai trò, không có điểm số', () => {
  for (const [at, text] of facts) assert.doesNotMatch(text, /[À-ỹ]|\b(front|burst|poke|dive|engage|peel|early|tank|carry|score|tier)\b/, at);
});

test('không ghi hai lần cùng một chỉ số của một trang bị, trừ khi món đó thật sự cộng thêm lần nữa', () => {
  const items = JSON.parse(fs.readFileSync(new URL('../items.json', import.meta.url))), twice = Object.entries(items).filter(([, t]) => { const w = t.split(' '); return new Set(w).size < w.length; }).map(([n]) => n);
  assert.deepEqual(twice, ['Rod of Ages', 'Yun Tal Wildarrows']);
});

test('năng lượng: tướng nào có chiêu tốn năng lượng thì có lượng năng lượng, và ngược lại', () => {
  const costs = r => 'QWE'.split('').filter(k => read(r[k]).effects.mp), users = Object.entries(champions).filter(([, r]) => r.mana);
  assert.equal(users.length, 120);
  for (const [n, r] of Object.entries(champions)) {
    const m = manaOf(r.mana);
    assert.equal(Boolean(m), costs(r).length > 0, n);
    if (!m) continue;
    assert.ok(m.pool[0] >= 280 && m.pool[0] <= 520 && m.pool[1] >= 800 && m.pool[1] <= 1400, `${n} ${m.pool}`);
    assert.ok(m.regen[0] >= 5 && m.regen[0] <= m.regen[1] && m.regen[1] <= 40, `${n} ${m.regen}`);
    for (const k of costs(r)) for (const e of read(r[k]).effects.mp) assert.ok(e.terms[0].v[0] <= 130, `${n} ${k}`);
  }
  // Các mức Riot công bố khi chỉnh từng tướng ở bản đồ chính (3.3a, 5.1b, 5.1c, 6.0c). Bản 7.2c giảm mức tiêu hao của Jarvan IV, Nocturne chỉ trong AAA ARAM.
  assert.match(champions.Ekko.Q, /(^| )mp50~80( |$)/);
  assert.match(champions.Brand.E, /(^| )mp65~80( |$)/);
  assert.match(champions.Diana.Q, /(^| )mp50~65( |$)/);
  assert.match(champions.Gwen.Q, /(^| )mp35( |$)/);
  assert.match(champions['Jarvan IV'].W, /(^| )mp30( |$)/);
});
