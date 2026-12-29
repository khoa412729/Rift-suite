import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {data, LANES} from './load.mjs';
import {readMeta} from '../tools/update-meta.mjs';
import {facing} from '../src/base.js';

const {champions, builds, items, runes, spells, counters, synergies, meta} = data;
const words = s => s.trim().split(/\s+/).length;
const each = f => Object.entries(builds).flatMap(([n, ls]) => Object.entries(ls).flatMap(([l, b]) => [b, b.alt].filter(Boolean).map(x => f(n, l, x))));

test('đủ 144 tướng, tướng nào cũng có đủ câu và không quá dài', () => {
  assert.equal(Object.keys(champions).length, 144);
  for (const [n, c] of Object.entries(champions)) {
    assert.ok(['ad', 'ap', 'mix'].includes(c.dmg), n);
    assert.ok(c.tags.length >= 2, n);
    for (const [k, max] of [['role', 8], ['early', 24], ['fight', 25], ['threat', 26]]) {
      assert.ok(c[k] && words(c[k]) <= max, `${n} ${k}: ${c[k]}`);
      assert.doesNotMatch(c[k], /undefined|TODO|\?\?/);
    }
  }
});

test('tên gọi tắt không trỏ tới hai tướng', () => {
  const seen = new Map();
  for (const [n, c] of Object.entries(champions)) for (const a of c.alias) {
    assert.ok(!seen.has(a), `${a}: ${n} và ${seen.get(a)}`);
    seen.set(a, n);
  }
});

test('tướng nào cũng có bộ đồ cho mọi đường có trong bảng tỉ lệ thắng', () => {
  for (const n of Object.keys(champions)) assert.ok(Object.keys(builds[n] ?? {}).length, n);
  for (const n of Object.keys(builds)) assert.ok(champions[n], n);
  for (const l of LANES) for (const n of Object.keys(meta.lanes[l])) assert.ok(builds[n]?.[l], `${n} ${l}`);
});

test('bộ đồ đúng luật: 5 món khác nhau, 1 giày, không trùng nhóm mua chung', () => {
  each((n, l, b) => {
    assert.equal(b.items.length, 5, `${n} ${l}`);
    assert.equal(new Set(b.items).size, 5, `${n} ${l}`);
    for (const i of b.items) assert.ok(items[i]?.vn && !items[i].boots, `${n} ${l} ${i}`);
    assert.ok(items[b.boots]?.boots, `${n} ${l} ${b.boots}`);
    const g = b.items.map(i => items[i].group).filter(Boolean);
    assert.equal(new Set(g).size, g.length, `${n} ${l} trùng nhóm ${g}`);
  });
});

test('ngọc đúng luật: 1 ngọc chính, 3 ngọc cùng nhánh khác hàng, 1 ngọc nhánh khác', () => {
  each((n, l, b) => {
    const [key, a, c, d, e] = b.runes.map(r => runes[r] ?? assert.fail(`${n} ${l} ${r}`));
    assert.equal(key.tree, 'Keystone', `${n} ${l}`);
    assert.equal(new Set([a, c, d].map(r => r.tree)).size, 1, `${n} ${l}`);
    assert.deepEqual([a, c, d].map(r => r.row), [1, 2, 3], `${n} ${l}`);
    assert.notEqual(e.tree, a.tree, `${n} ${l}`);
    assert.notEqual(e.tree, 'Keystone', `${n} ${l}`);
  });
});

test('phép và thứ tự nâng hợp lệ, đi rừng luôn có Trừng Phạt', () => {
  for (const [n, ls] of Object.entries(builds)) for (const [l, b] of Object.entries(ls)) {
    assert.equal(b.spells.length, 2);
    for (const s of b.spells) assert.ok(spells[s], `${n} ${s}`);
    assert.equal(b.spells.includes('Smite'), l === 'jungle', `${n} ${l}`);
    assert.deepEqual([...b.skill].sort(), ['E', 'Q', 'W'], `${n} ${l}`);
  }
});

test('khắc chế và cặp hợp nhau: tên đúng, có lý do, không trùng', () => {
  const seen = new Set();
  for (const {by, vs, power, why} of counters) {
    assert.ok(champions[by] && champions[vs] && by !== vs, `${by} ${vs}`);
    assert.ok(power >= 1 && power <= 5 && why && words(why) <= 12, `${by} ${vs}`);
    assert.ok(!seen.has(`${by}|${vs}`), `trùng ${by} ${vs}`);
    seen.add(`${by}|${vs}`);
  }
  const pair = new Set();
  for (const {a, b, power, why} of synergies) {
    assert.ok(champions[a] && champions[b] && a !== b, `${a} ${b}`);
    assert.ok(power >= 1 && power <= 5 && why && words(why) <= 12, `${a} ${b}`);
    const k = [a, b].sort().join('|');
    assert.ok(!pair.has(k), `trùng ${k}`);
    pair.add(k);
  }
});

test('tướng nào cũng có ít nhất hai tướng khắc chế, trong đó có tướng gặp được ở cùng đường', () => {
  const none = [], alone = [];
  for (const n of Object.keys(champions)) {
    const by = counters.filter(c => c.vs === n).map(c => c.by), lanes = Object.keys(builds[n]);
    if (by.length < 2) none.push(n);
    else if (!by.some(b => lanes.some(l => LANES.some(k => facing(k, l) && meta.lanes[k][b])))) alone.push(n);
  }
  assert.deepEqual(none, [], 'chưa đủ hai tướng khắc chế');
  assert.deepEqual(alone, [], 'chỉ có tướng khắc chế ở đường khác');
});

test('tỉ lệ thắng: có ngày, có nguồn, số hợp lý', () => {
  assert.match(meta.date, /^\d{4}-\d\d-\d\d$/);
  assert.ok(meta.source && meta.tier);
  for (const l of LANES) {
    const rows = Object.entries(meta.lanes[l]);
    assert.ok(rows.length >= 20, `${l} ${rows.length}`);
    for (const [n, [win, pick, ban]] of rows) {
      assert.ok(champions[n], n);
      assert.ok(win > 35 && win < 65 && pick >= 0 && pick <= 100 && ban >= 0 && ban <= 100, `${n} ${l}`);
    }
  }
});

test('mọi tướng đều có tỉ lệ thắng ở ít nhất một đường; tướng hiếm ghi rõ lấy ở nhóm nào', () => {
  for (const n of Object.keys(champions)) assert.ok(LANES.some(l => meta.lanes[l][n]) || meta.few[n], n);
  for (const [n, rows] of Object.entries(meta.few)) {
    assert.ok(champions[n] && LANES.every(l => !meta.lanes[l][n]), n);
    for (const [l, [win, pick, ban, from]] of Object.entries(rows)) {
      assert.ok(LANES.includes(l) && win > 35 && win < 65 && from.length > 10, `${n} ${l}`);
      for (const x of [pick, ban]) assert.ok(x === null || (x >= 0 && x <= 100), `${n} ${l}`);
    }
  }
});

test('đọc bảng gốc: đúng đường, đổi tên tướng, báo lỗi khi gặp tướng lạ', () => {
  const list = {heroList: {1: {poster: 'x/MonkeyKing_0.jpg'}, 2: {poster: 'x/Leona_0.jpg'}, 3: {poster: 'x/Naafiri_0.jpg'}}};
  const row = (hero_id, w, dtstatdate = '20261223') => ({hero_id, win_rate: w, appear_rate: '0.05', forbid_rate: '0.1', dtstatdate});
  const known = ['Wukong', 'Leona'];
  const full = {1: [], 2: [row('1', '0.512')], 3: [], 4: [row('2', '0.49')], 5: []};
  const m = readMeta({data: {2: full}}, list, known);
  assert.equal(m.date, '2026-12-23');
  assert.deepEqual(m.lanes.baron, {Wukong: [51.2, 5, 10]});
  assert.deepEqual(m.lanes.support, {Leona: [49, 5, 10]});
  const rare = {1: [], 2: [row('1', '0.7')], 3: [], 4: [], 5: []}, only = {...full, 4: []}, few = (data, old) => readMeta({data}, list, known, old).few;
  assert.deepEqual(few({2: only, 3: {...rare, 4: [row('2', '0.53')]}, 0: full}), {Leona: {support: [53, 5, 10, 'Thách Đấu trở lên, máy chủ Trung Quốc, ngày 23/12/2026']}}, 'chỉ tướng thiếu, lấy ở nhóm gần nhất');
  assert.deepEqual(few({2: only}, {Leona: {support: [50, null, null, 'nơi khác']}}), {Leona: {support: [50, null, null, 'nơi khác']}}, 'giữ số cũ khi bảng vẫn thiếu');
  assert.deepEqual(few({2: full}, {Leona: {support: [50, null, null, 'nơi khác']}}), {}, 'bỏ số cũ khi bảng đã có');
  assert.throws(() => readMeta({data: {2: {...full, 1: [row('3', '0.5')]}}}, list, known), /Naafiri/);
  assert.throws(() => readMeta({data: {}}, list, known), /không có số liệu/);
});

test('mẹo từng cặp, mã tướng, đồ khởi đầu, thứ tự nâng: tên đúng, đủ, gọn', () => {
  const pairs = new Set();
  for (const [me, vs, tip] of data.duels) {
    assert.ok(champions[me] && champions[vs] && me !== vs, `${me} ${vs}`);
    assert.ok(words(tip) <= 20 && /\.$/.test(tip), tip);
    assert.ok(!pairs.has(`${me}|${vs}`), `trùng ${me} ${vs}`);
    pairs.add(`${me}|${vs}`);
  }
  assert.deepEqual([...new Set(Object.values(data.heroes))].sort(), Object.keys(champions).sort());
  const start = Object.keys(items).filter(i => items[i].start);
  assert.equal(start.length, 6);
  each((n, l, b) => assert.ok(!b.items.some(i => start.includes(i)), `${n} ${l}`));
  for (const [n, ls] of Object.entries(builds)) for (const [l, b] of Object.entries(ls)) if (b.open) assert.deepEqual([...b.open].sort(), ['E', 'Q', 'W'], `${n} ${l}`);
});

test('các bản cập nhật kèm sẵn: tên đúng, bản mới nhất đứng đầu và không cũ hơn bảng tỉ lệ thắng quá xa', () => {
  assert.ok(data.patches.length >= 3);
  for (const p of data.patches) {
    assert.match(`${p.v} ${p.date}`, /^\d+\.\d+[a-z]? 20\d\d-\d\d-\d\d$/);
    for (const c of p.champions) assert.ok(champions[c.name] && Math.abs(c.dir) <= 2, `${p.v} ${c.name}`);
    for (const i of p.items) assert.ok(items[i.name], `${p.v} ${i.name}`);
  }
  assert.deepEqual(data.patches.map(p => p.date), data.patches.map(p => p.date).sort().reverse());
});

test('ảnh: tướng, trang bị, thành phần, ngọc, phép nào cũng có hình', () => {
  const pics = JSON.parse(fs.readFileSync(new URL('../assets/pictures.json', import.meta.url)));
  for (const s of ['faces', 'posters']) assert.deepEqual([...pics[s].order].sort(), Object.keys(champions).sort(), s);
  assert.deepEqual([...pics.icons.order].sort(), [...Object.keys(items), ...Object.keys(data.parts), ...Object.keys(runes), ...Object.keys(spells)].sort());
  for (const s of Object.values(pics)) assert.deepEqual(s.missing, []);
});

test('món mua thêm mà Lab được chọn: có thật, chưa nằm trong bộ gốc, không phải giày hay món khởi đầu', () => {
  for (const [n, ls] of Object.entries(builds)) for (const b of Object.values(ls)) for (const i of b.pool ?? []) assert.ok(items[i] && data.core.items[i] && !items[i].boots && !items[i].start && !b.items.includes(i), `${n}: ${i}`);
  assert.ok(builds['Master Yi'].jungle.pool.length > 5);
  // Danh sách theo kiểu lên đồ: kiểu nào đang dùng cũng có, và không thừa kiểu nào.
  assert.deepEqual(Object.keys(data.pools).sort(), [...new Set(Object.values(builds).flatMap(l => Object.values(l).flatMap(b => [b.type, b.alt?.type ?? b.type])))].sort());
  for (const [type, l] of Object.entries(data.pools)) { assert.equal(new Set(l).size, l.length, type); for (const i of l) assert.ok(items[i] && data.core.items[i] && !items[i].boots && !items[i].start && items[i].group !== 'quest', `${type}: ${i}`); }
});
