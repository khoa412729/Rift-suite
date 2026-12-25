import test from 'node:test';
import assert from 'node:assert/strict';
import {data, LANES} from './load.mjs';
import {newMatch, toDraft, place, remove, ban, unban, setLane, restore, search, isFull, isStale, restorePool, togglePool} from '../src/match.js';

const add = (m, name, side, lane) => place(data, m, name, side, lane);
const seen = m => { const d = toDraft(data, m); return [d.me, ...Object.values(d.allies), ...Object.values(d.enemies), ...d.bans].filter(Boolean); };

test('tìm tên: không dấu, viết hoa, gõ tắt, bỏ dấu nháy', () => {
  for (const [q, want] of [['mf', 'Miss Fortune'], ['yi', 'Master Yi'], ['lee', 'Lee Sin'], ['kha', "Kha'Zix"], ['KHAZIX', "Kha'Zix"], ['ksante', "K'Santé"], ["k'santé", "K'Santé"],
    ['j4', 'Jarvan IV'], ['tf', 'Twisted Fate'], ['mundo', 'Dr. Mundo'], ['reksai', "Rek'Sai"], ['jin', 'Jinx'], ['xin', 'Xin Zhao'], ['asol', 'Aurelion Sol'], ['  leona ', 'Leona']]) {
    assert.equal(search(data, q)[0], want, q);
  }
  assert.deepEqual(search(data, ''), []);
  assert.deepEqual(search(data, 'zzzz'), []);
  assert.ok(search(data, 'a').length <= 5);
  for (const n of Object.keys(data.champions)) assert.equal(search(data, n)[0], n);
});

test('mỗi tướng ra đầu danh sách sau tối đa ba chữ cái gõ, hoặc nằm trong năm ô hiện ra', () => {
  const plain = s => s.normalize('NFD').replace(/[^a-z0-9]/gi, '').toLowerCase();
  const slow = Object.keys(data.champions).filter(n => ![1, 2, 3].some(k => search(data, plain(n).slice(0, k)).includes(n)) && !data.champions[n].alias.some(a => a.length < 4));
  assert.deepEqual(slow, []);
});

test('thêm tướng: tự xếp đường, kéo sang ô khác thì giữ nguyên ô đó', () => {
  let m = newMatch('jungle');
  for (const n of ['Yasuo', 'Jinx', 'Leona']) m = add(m, n, 'enemies');
  assert.deepEqual(toDraft(data, m).enemies, {mid: 'Yasuo', dragon: 'Jinx', support: 'Leona'});
  m = add(m, 'Yasuo', 'enemies', 'baron');
  assert.equal(toDraft(data, m).enemies.baron, 'Yasuo');
  m = add(m, 'Galio', 'enemies');
  assert.equal(toDraft(data, m).enemies.baron, 'Yasuo');
});

test('kéo vào ô đã có người thì hai người đổi chỗ', () => {
  let m = newMatch('jungle');
  for (const n of ['Yasuo', 'Jinx']) m = add(m, n, 'enemies');
  const d = toDraft(data, add(m, 'Yasuo', 'enemies', 'dragon')).enemies;
  assert.equal(d.dragon, 'Yasuo');
  assert.equal(d.mid, 'Jinx');
});

test('kéo sang ô đã có người ở đội bên kia thì hai người đổi đội', () => {
  let m = add(add(newMatch('jungle'), 'Jinx', 'enemies'), 'Ashe', 'allies');
  const d = toDraft(data, add(m, 'Jinx', 'allies', 'dragon'));
  assert.deepEqual([d.allies, d.enemies], [{dragon: 'Jinx'}, {dragon: 'Ashe'}]);
});

test('chọn tướng mới vào ô đã có người thì thay người cũ', () => {
  let m = add(newMatch('jungle'), 'Yasuo', 'enemies');
  m = add(m, 'Ahri', 'enemies', 'mid');
  assert.deepEqual(toDraft(data, m).enemies, {mid: 'Ahri'});
});

test('một tướng không bao giờ ở hai chỗ, kể cả khi đang bị cấm', () => {
  let m = add(newMatch('jungle'), 'Jinx', 'enemies');
  m = add(m, 'Jinx', 'enemies');
  m = add(m, 'Jinx', 'allies');
  assert.deepEqual(toDraft(data, m).enemies, {});
  assert.deepEqual(toDraft(data, m).allies, {dragon: 'Jinx'});
  m = ban(m, 'Jinx');
  assert.deepEqual(seen(m), ['Jinx']);
  assert.deepEqual(m.bans, ['Jinx']);
  m = add(m, 'Jinx', 'me');
  assert.deepEqual(seen(m), ['Jinx']);
  assert.equal(m.me, 'Jinx');
  assert.deepEqual(unban(ban(newMatch('mid'), 'Ahri'), 'Ahri').bans, []);
});

test('đủ người thì không nhận thêm, xóa một người thì nhận lại', () => {
  let m = newMatch('jungle');
  for (const n of ['Garen', 'Lee Sin', 'Ahri', 'Jinx', 'Leona']) m = add(m, n, 'enemies');
  assert.ok(isFull(m, 'enemies'));
  assert.equal(Object.keys(toDraft(data, add(m, 'Ashe', 'enemies')).enemies).length, 5);
  assert.ok(!seen(add(m, 'Ashe', 'enemies')).includes('Ashe'));
  m = add(remove(m, 'Jinx'), 'Ashe', 'enemies');
  assert.equal(toDraft(data, m).enemies.dragon, 'Ashe');
  let us = newMatch('jungle');
  for (const n of ['Garen', 'Ahri', 'Jinx', 'Leona']) us = add(us, n, 'allies');
  assert.ok(isFull(us, 'allies'));
  assert.equal(toDraft(data, us).allies.jungle, undefined);
});

test('đổi đường của mình: đồng đội dời khỏi ô đó, không ai biến mất', () => {
  let m = add(add(newMatch('jungle'), 'Ahri', 'allies', 'mid'), 'Jinx', 'allies');
  m = setLane(m, 'mid');
  const d = toDraft(data, m);
  assert.equal(d.allies.mid, undefined);
  assert.deepEqual(Object.values(d.allies).sort(), ['Ahri', 'Jinx']);
});

test('dữ liệu lưu trên máy bị hỏng hoặc của bản cũ: mở trận mới, giữ lại những gì còn đúng', () => {
  for (const bad of [null, '', '{', '[]', '7', '{"v":0}', '{"v":1,"lane":"top"}', '{"v":1,"lane":"mid","allies":5}']) assert.deepEqual(toDraft(data, restore(data, bad)).enemies, {}, String(bad));
  assert.equal(restore(data, '{"v":1,"lane":"mid","allies":5}').lane, 'mid');
  let m = newMatch('support');
  for (const n of ['Yasuo', 'Jinx']) m = add(m, n, 'enemies');
  m = ban(add(m, 'Lulu', 'me'), 'Leona');
  assert.deepEqual(restore(data, JSON.stringify(m)), m);
  const odd = JSON.parse(JSON.stringify(m));
  odd.enemies.names.push('Skibidi', 'Jinx', 'Lulu');
  odd.enemies.fixed = {mid: 'Ma', top: 'Yasuo', dragon: 'Jinx'};
  const r = restore(data, JSON.stringify(odd));
  assert.deepEqual(r.enemies, {names: ['Yasuo', 'Jinx'], fixed: {dragon: 'Jinx'}});
  assert.equal(r.me, 'Lulu');
});

test('mọi thao tác đều trả trận mới, không sửa trận cũ', () => {
  const m = Object.freeze({...newMatch('mid')}), before = JSON.stringify(m);
  add(m, 'Jinx', 'enemies'); ban(m, 'Ahri'); setLane(m, 'baron'); add(m, 'Lux', 'me');
  assert.equal(JSON.stringify(m), before);
  assert.deepEqual(LANES.length, 5);
});

test('trận để quá ba tiếng thì coi là trận cũ', () => {
  const now = 1_800_000_000_000, text = h => JSON.stringify({...add(newMatch('mid'), 'Jinx', 'enemies'), at: now - h * 36e5});
  assert.equal(isStale(text(1), now), false);
  assert.equal(isStale(text(4), now), true);
  assert.equal(isStale('{', now), false);
  assert.equal(isStale(null, now), false);
  assert.deepEqual(restore(data, text(4)), add(newMatch('mid'), 'Jinx', 'enemies'));
});

test('tướng tủ: thêm, bớt, đọc lại; dữ liệu hỏng thì coi như chưa có', () => {
  assert.deepEqual(togglePool([], 'Vi'), ['Vi']);
  assert.deepEqual(togglePool(['Vi', 'Ahri'], 'Vi'), ['Ahri']);
  assert.deepEqual(restorePool(data, '["Vi","Skibidi","Vi",3]'), ['Vi']);
  for (const bad of [null, '{', '{}', '5']) assert.deepEqual(restorePool(data, bad), []);
});
