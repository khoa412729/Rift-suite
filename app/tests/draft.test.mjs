import test from 'node:test';
import assert from 'node:assert/strict';
import {data, LANES} from './load.mjs';
import {bansOf, banFull, newMatch, toDraft, seat, add, drop, ban, unban, setLaneOf, setUp, restore, search, isFull, isStale, isEmpty, restorePool, cyclePool, turnsOf, nextTurn, isDouble, mineOf, lanesNow} from '../src/draft.js';

const free = lane => newMatch({turns: false, lane});
const seen = m => { const d = toDraft(data, m); return [d.me, ...Object.values(d.allies), ...Object.values(d.enemies), ...d.bans].filter(Boolean); };
const put = (m, name, side = nextTurn(m).side, i = nextTurn(m).i) => seat(m, name, side, i);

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

test('bộ gõ tiếng Việt đang bật vẫn tìm ra tướng, gõ thiếu chữ đôi cũng được', () => {
  for (const [q, want] of [['ahé', 'Ashe'], ['âtõ', 'Aatrox'], ['bảd', 'Bard'], ['blitzcảnk', 'Blitzcrank'], ['daiú', 'Darius'], ['gaẻn', 'Garen'], ['lê sin', 'Lee Sin'], ['mí', 'Miss Fortune'], ['têmo', 'Teemo'], ['tưitch', 'Twitch'],
    ['ưukong', 'Wukong'], ['naú', 'Nasus'], ['thréh', 'Thresh'], ['zeỉ', 'Zeri'], ['yauó', 'Yasuo'], ['kasadin', 'Kassadin'], ['anie', 'Annie'], ['ngộ không', 'Wukong'], ['ngo khong', 'Wukong']]) {
    assert.ok(search(data, q).slice(0, 3).includes(want), `${q}: ${search(data, q)}`);
  }
  assert.deepEqual(search(data, 'ưưưư'), []);
});

test('mỗi tướng ra đầu danh sách sau tối đa ba chữ cái gõ, hoặc nằm trong năm ô hiện ra', () => {
  const plain = s => s.normalize('NFD').replace(/[^a-z0-9]/gi, '').toLowerCase();
  const slow = Object.keys(data.champions).filter(n => ![1, 2, 3].some(k => search(data, plain(n).slice(0, k)).includes(n)) && !data.champions[n].alias.some(a => a.length < 4));
  assert.deepEqual(slow, []);
});

test('mười lượt đúng thứ tự, chọn trước hay chọn sau', () => {
  const s = m => turnsOf(m).map(t => t.side === 'allies' ? 'T' : 'Đ').join('');
  assert.equal(s(newMatch()), 'TĐĐTTĐĐTTĐ');
  assert.equal(s(newMatch({first: false})), 'ĐTTĐĐTTĐĐT');
  let m = newMatch({first: false});
  const doubles = [];
  for (const [k, n] of ['Garen', 'Lee Sin', 'Ahri', 'Jinx', 'Leona', 'Darius', 'Vi', 'Lux', 'Ashe', 'Braum'].entries()) {
    assert.equal(nextTurn(m).n, k + 1);
    if (isDouble(m)) doubles.push(k + 1);
    m = put(m, n);
  }
  assert.deepEqual(doubles, [2, 4, 6, 8]);
  assert.equal(nextTurn(m), null);
  assert.equal(seen(m).length, 10);
  assert.equal(nextTurn(drop(m, 'Ahri')).n, 3);
});

test('mọi đường, mọi ghế, chọn trước hay sau: tướng của mình luôn ở đúng đường mình', () => {
  for (const lane of LANES) for (const slot of [0, 1, 2, 3, 4]) for (const first of [true, false]) {
    let m = newMatch({lane, slot, first});
    for (const n of ['Yasuo', 'Jinx', 'Leona', 'Lee Sin', 'Garen', 'Ahri', 'Ezreal', 'Thresh', 'Vi', 'Darius']) m = put(m, n);
    const d = toDraft(data, m);
    assert.equal(d.me, m.allies[slot]);
    assert.equal(Object.keys(d.allies).length, 4);
    assert.ok(!(lane in d.allies));
    assert.equal(new Set(seen(m)).size, 10);
  }
});

test('nhập tự do: tự xếp đường, chỉnh đường thì hai người đổi chỗ và giữ nguyên', () => {
  let m = free('jungle');
  for (const n of ['Yasuo', 'Jinx', 'Leona']) m = add(data, m, n, 'enemies');
  assert.deepEqual(toDraft(data, m).enemies, {mid: 'Yasuo', dragon: 'Jinx', support: 'Leona'});
  m = setLaneOf(data, m, 'Yasuo', 'dragon');
  assert.equal(toDraft(data, m).enemies.dragon, 'Yasuo');
  assert.equal(toDraft(data, m).enemies.mid, 'Jinx');
  m = add(data, setLaneOf(data, m, 'Yasuo', 'baron'), 'Galio', 'enemies');
  assert.equal(toDraft(data, m).enemies.baron, 'Yasuo');
});

test('đặt tướng mới vào ô đã có người thì thay; kéo tướng sang ghế khác thì đổi chỗ, kể cả khác đội', () => {
  let m = add(data, add(data, free('jungle'), 'Yasuo', 'enemies'), 'Ahri', 'enemies', 'mid');
  assert.deepEqual(toDraft(data, m).enemies, {mid: 'Ahri'});
  m = add(data, add(data, free('jungle'), 'Jinx', 'enemies'), 'Ashe', 'allies');
  const swapped = toDraft(data, add(data, m, 'Jinx', 'allies', 'dragon'));
  assert.deepEqual([swapped.allies, swapped.enemies], [{dragon: 'Jinx'}, {dragon: 'Ashe'}]);
  let t = put(put(newMatch(), 'Garen'), 'Jinx');
  t = seat(t, 'Garen', 'enemies', 0);
  assert.deepEqual([t.allies[0], t.enemies[0]], ['Jinx', 'Garen']);
});

test('một tướng không bao giờ ở hai chỗ, kể cả khi đang bị cấm', () => {
  let m = add(data, add(data, free('jungle'), 'Jinx', 'enemies'), 'Jinx', 'allies');
  assert.deepEqual(toDraft(data, m).enemies, {});
  assert.deepEqual(toDraft(data, m).allies, {dragon: 'Jinx'});
  m = ban(m, 'Jinx');
  assert.deepEqual([seen(m), m.bans], [['Jinx'], ['Jinx']]);
  m = add(data, m, 'Jinx', 'allies', 'jungle');
  assert.deepEqual([seen(m), mineOf(m)], [['Jinx'], 'Jinx']);
  assert.deepEqual(unban(ban(newMatch(), 'Ahri'), 'Ahri').bans, []);
  assert.equal(ban({...newMatch(), plan: 'Vi'}, 'Vi').plan, null);
});

test('đủ người thì không nhận thêm, chừa ghế của mình; xóa một người thì nhận lại', () => {
  let m = free('jungle');
  for (const n of ['Garen', 'Lee Sin', 'Ahri', 'Jinx', 'Leona']) m = add(data, m, n, 'enemies');
  assert.ok(isFull(m, 'enemies'));
  assert.ok(!seen(add(data, m, 'Ashe', 'enemies')).includes('Ashe'));
  assert.equal(toDraft(data, add(data, drop(m, 'Jinx'), 'Ashe', 'enemies')).enemies.dragon, 'Ashe');
  let us = free('jungle');
  for (const n of ['Garen', 'Ahri', 'Jinx', 'Leona']) us = add(data, us, n, 'allies');
  assert.ok(isFull(us, 'allies'));
  assert.equal(mineOf(us), null);
  assert.ok(!seen(add(data, us, 'Ashe', 'allies')).includes('Ashe'));
});

test('đổi cài đặt giữa chừng: đường, lượt, bên; không ai biến mất', () => {
  let m = add(data, add(data, free('jungle'), 'Ahri', 'allies', 'mid'), 'Jinx', 'allies');
  let d = toDraft(data, setUp(m, {lane: 'mid'}));
  assert.equal(d.allies.mid, undefined);
  assert.deepEqual(Object.values(d.allies).sort(), ['Ahri', 'Jinx']);
  let t = newMatch({lane: 'jungle', slot: 0});
  for (const n of ['Vi', 'Yasuo', 'Jinx', 'Ahri', 'Leona']) t = put(t, n);
  assert.equal(mineOf(t), 'Vi');
  t = setUp(t, {slot: 2});
  assert.equal(mineOf(t), 'Vi');
  assert.equal(t.allies[0], 'Leona');
  d = toDraft(data, setUp(t, {first: false}));
  assert.equal(d.me, 'Vi');
  assert.equal(setLaneOf(data, t, 'Vi', 'baron').lane, 'baron');
  assert.equal(lanesNow(data, t, 'allies').jungle, 'Vi');
});

test('dữ liệu lưu bị hỏng hoặc của bản cũ: mở trận mới, giữ lại những gì còn đúng', () => {
  for (const bad of [null, '', '{', '[]', '7', '{"v":0}', '{"v":2,"lane":"top"}', '{"v":2,"lane":"mid","allies":5,"enemies":{"a":1}}', '{"v":1,"lane":"mid","enemies":{"names":["Jinx"]}}']) assert.ok(isEmpty(restore(data, bad)), String(bad));
  assert.equal(restore(data, '{"v":1,"lane":"mid"}').lane, 'mid');
  let m = newMatch({lane: 'support', slot: 1, first: false});
  for (const n of ['Yasuo', 'Lulu', 'Vi']) m = put(m, n);
  m = {...ban(setLaneOf(data, m, 'Yasuo', 'baron'), 'Leona'), plan: 'Nami'};
  assert.deepEqual(restore(data, JSON.stringify(m)), m);
  const odd = JSON.parse(JSON.stringify(m));
  odd.enemies = ['Yasuo', 'Skibidi', 'Lulu', 'Yasuo', 'Jinx', 'Ashe'];
  odd.fixed.enemies = {mid: 'Ma', top: 'Yasuo', dragon: 'Jinx'};
  odd.slot = 9;
  const r = restore(data, JSON.stringify(odd));
  assert.deepEqual(r.enemies, ['Yasuo', null, null, null, 'Jinx']);
  assert.deepEqual(r.fixed.enemies, {dragon: 'Jinx'});
  assert.equal(r.slot, 0);
});

test('mọi thao tác đều trả trận mới, không sửa trận cũ', () => {
  const m = put(newMatch(), 'Garen'), before = JSON.stringify(m);
  add(data, m, 'Jinx', 'enemies'); ban(m, 'Garen'); setUp(m, {lane: 'baron', slot: 3}); setLaneOf(data, m, 'Garen', 'mid'); drop(m, 'Garen');
  assert.equal(JSON.stringify(m), before);
});

test('trận để quá ba tiếng thì coi là trận cũ', () => {
  const now = 1_800_000_000_000, text = h => JSON.stringify({...newMatch(), at: now - h * 36e5});
  assert.deepEqual([isStale(text(1), now), isStale(text(4), now), isStale('{', now), isStale(null, now)], [false, true, false, false]);
});

test('tướng chơi được: tủ, biết chơi, bỏ; đọc được cả danh sách kiểu cũ', () => {
  assert.deepEqual(cyclePool({}, 'Vi'), {Vi: 2});
  assert.deepEqual(cyclePool({Vi: 2, Ahri: 2}, 'Vi'), {Ahri: 2, Vi: 1});
  assert.deepEqual(cyclePool({Vi: 1}, 'Vi'), {});
  assert.deepEqual(restorePool(data, '["Vi","Skibidi","Vi",3]'), {Vi: 2});
  assert.deepEqual(restorePool(data, '{"Vi":1,"Ahri":5,"Ma":2}'), {Vi: 1});
  for (const bad of [null, '{', '{}', '5']) assert.deepEqual(restorePool(data, bad), {});
});

test('bạn chỉ cấm được một tướng: cấm tướng khác thì thay tướng cũ, không lẫn với tướng đồng đội cấm', () => {
  let m = ban(newMatch(), 'Zed', 'me');
  assert.deepEqual([bansOf(m, 'me'), bansOf(m, 'allies'), banFull(m, 'me')], [['Zed'], [], true]);
  m = ban(ban(m, 'Yasuo', 'allies'), 'Ahri', 'enemies');
  m = ban(m, 'Vayne', 'me');
  assert.deepEqual([bansOf(m, 'me'), bansOf(m, 'allies'), bansOf(m, 'enemies')], [['Vayne'], ['Yasuo'], ['Ahri']]);
  assert.ok(!m.bans.includes('Zed'));
  const again = restore(data, JSON.stringify(m));
  assert.deepEqual([bansOf(again, 'me'), bansOf(again, 'allies'), bansOf(again, 'enemies')], [['Vayne'], ['Yasuo'], ['Ahri']]);
  assert.deepEqual(bansOf(unban(m, 'Vayne'), 'me'), []);
  for (const n of ['Yone', 'Jinx', 'Lux', 'Teemo']) m = ban(m, n, 'allies');
  assert.deepEqual([bansOf(m, 'allies').length, banFull(m, 'allies'), m.bans.includes('Teemo')], [4, true, false], 'bạn một, đồng đội bốn');
  assert.deepEqual(bansOf(restore(data, JSON.stringify({...m, myBan: 'Ahri'})), 'me'), [], 'tướng địch cấm không thể là tướng bạn cấm');
});

test('mỗi đội cấm tối đa năm tướng; ghi đúng đội, lưu rồi mở lại vẫn đúng', () => {
  let m = newMatch();
  for (const n of ['Zed', 'Yasuo', 'Yone', 'Vayne', 'Jinx', 'Ahri']) m = ban(m, n);
  assert.deepEqual(bansOf(m, 'allies'), ['Zed', 'Yasuo', 'Yone', 'Vayne', 'Jinx']);
  m = ban(m, 'Ahri', 'enemies');
  assert.deepEqual([bansOf(m, 'enemies'), m.bans.length], [['Ahri'], 6]);
  const again = restore(data, JSON.stringify(m));
  assert.deepEqual([bansOf(again, 'allies'), bansOf(again, 'enemies')], [bansOf(m, 'allies'), ['Ahri']]);
  assert.deepEqual(bansOf(unban(m, 'Ahri'), 'enemies'), []);
  // Trận lưu từ bản trước chỉ có một danh sách, không ghi đội nào cấm: năm người đầu tính cho đội mình.
  const {foeBans, ...old} = {...newMatch(), bans: ['Zed', 'Yasuo', 'Yone', 'Vayne', 'Jinx', 'Ahri']}, back = restore(data, JSON.stringify(old));
  assert.deepEqual([bansOf(back, 'allies').length, bansOf(back, 'enemies')], [5, ['Ahri']]);
});
