// Bộ đã mua lưu theo ô cửa hàng. Dạng tự đổi và giày bậc ba chỉ chiếm ô của món đã mua.
import test from 'node:test';
import assert from 'node:assert/strict';
import {data, draft, stateOf} from './load.mjs';
import {LIVE, history, slotOf, newState, readState, reduce} from '../src/state.js';
import {canBuy, purchases} from '../src/shop.js';
import {runMatch} from '../src/match.js';
import {runLive} from '../src/live.js';
import {applyUpdates, noUpdates, restoreUpdates} from '../src/patch.js';
import {itemAt} from '../../lab/growth.js';

const {items, core} = data;
const state = stateOf(draft({me: 'Lulu', lane: 'support', enemies: {baron: 'Ahri', jungle: 'Rammus', mid: 'Zed', dragon: 'Vayne', support: 'Leona'}}));
const live = bought => ({type: 'LIVE', items, change: {bought}});
const from = (bought, source = data) => readState({...state, live: {...LIVE, bought}}, source);
const approved = ['Black Mist Scythe', 'Redemption', 'Whispering Circlet', 'Rod of Ages', 'Harmonic Echo', 'Boots of Mana'];
const old = ['Long Sword', null, 'Black Mist Scythe', 'Redemption', "Mikael's Blessing", 'Whispering Circlet', 'Manamune', 'Rod of Ages', 'Harmonic Echo', 'Boots of Mana', 'Plated Steelcaps'];
const copy = x => JSON.parse(JSON.stringify(x));

test('ghi trực tiếp và mở lại đều lọc trước khi đếm sáu ô, giữ món hợp lệ phía sau', () => {
  const restored = from(old);
  assert.deepEqual(restored.state.live.bought, approved);
  assert.ok(restored.issues.length);
  assert.deepEqual(reduce(state, live(old)).live, restored.state.live);
  assert.deepEqual(reduce(state, live([...old].reverse())).live.bought, [...approved].reverse().map(n => ({'Boots of Mana': 'Plated Steelcaps', 'Whispering Circlet': 'Manamune', Redemption: "Mikael's Blessing"})[n] ?? n));
  assert.deepEqual(reduce(newState(), live(old)).live.bought, []);
  assert.deepEqual(reduce(state, live({})).live.bought, []);
  const shifted = reduce(restored.state, {type: 'SETUP', items, change: {playerRole: 'mid'}});
  assert.deepEqual(shifted.live.bought, approved.slice(1));
  const empty = reduce(shifted, live([]));
  assert.deepEqual(empty.live.bought, []);
});

test('đang chơi, bỏ dấu, hoàn tác và sửa dữ liệu giữ đúng món đã ghi và đúng phiên bản', () => {
  const u = noUpdates(), start = {now: state, updates: u, past: []};
  const a = history(start, live(old)), b = history(a, live(approved.filter(n => n !== 'Redemption')));
  assert.ok(canBuy(items, 'support', b.now.live.bought, "Mikael's Blessing"));
  assert.deepEqual(history(b, {type: 'UNDO'}).now.live.bought, approved);
  const removed = {...u, gone: ['Whispering Circlet']};
  const c = history(b, {type: 'DATA', updates: removed, data: applyUpdates(data, removed)});
  assert.deepEqual(history(c, {type: 'UNDO'}).now.live.bought, approved.filter(n => n !== 'Whispering Circlet'));
  const next = {...u, items: {'Món riêng': {like: 'Redemption'}}};
  const saved = from(['Món riêng', "Mikael's Blessing"], applyUpdates(data, next)).state;
  const opened = history(c, {type: 'LOAD', items, state: saved, updates: next});
  assert.deepEqual(opened.now.live.bought, ['Món riêng']);
  assert.deepEqual(history(opened, {type: 'UNDO'}).now, c.now);
});

test('dạng sau tích và giày đã nâng trong tệp chỉ giữ một ô, không quên khi tải lại hoặc gỡ dấu', () => {
  for (const [n, g] of Object.entries(core.shop.grown)) {
    const to = g.from ? g.to : itemAt(core, n, {charge: 700}).name;
    const other = g.from ? 'Boots of Mana' : 'Whispering Circlet';
    const saved = from([to, n, other]).state;
    assert.deepEqual(saved.live.bought, [n], n);
    assert.deepEqual(saved.live.upgraded, {[n]: to});
    const read = readState(copy(saved), data);
    assert.deepEqual(read.state.live, saved.live);
    assert.equal(read.issues.length, 0);
    const unmarked = reduce(saved, live([]));
    assert.equal(unmarked.live.upgraded, undefined);
    assert.equal(reduce(unmarked, live([n])).live.upgraded, undefined);
  }
  assert.deepEqual(from(['Muramana'], applyUpdates(data, {...noUpdates(), gone: ['Manamune']})).state.live.bought, []);
  const custom = applyUpdates(data, {...noUpdates(), items: {Muramana: {like: 'Eclipse'}}});
  assert.deepEqual(from(['Muramana'], custom).state.live.bought, ['Muramana']);
});

test('bộ tùy chỉnh không lọt qua bước áp dụng khi trùng kích hoạt, Nước Mắt, sai ô giày hay thiếu nhiệm vụ', () => {
  const good = {items: approved.slice(0, 5), boots: approved[5]}, key = 'Lulu|support';
  for (const list of [good.items, ...["Mikael's Blessing", 'Manamune', 'Plated Steelcaps', 'Long Sword', 'missing'].map(n => good.items.with(4, n)), good.items.with(0, 'Eclipse')]) {
    const ok = list === good.items, u = {...noUpdates(), builds: {[key]: {...good, items: list}}};
    assert.equal(Boolean(restoreUpdates(data, copy(u)).builds[key]), ok);
    assert.equal(Boolean(applyUpdates(data, u).builds.Lulu.support.own), ok);
  }
});

test('mua tiếp từ dữ liệu cũ cũng lọc trùng nhóm, giày đã nâng không được nhắc nâng lần nữa', () => {
  const m = runMatch(data, state);
  const inspect = live => {
    const {kit} = runLive(data, m, live), names = kit.items.map(i => i.name);
    assert.deepEqual(names, approved);
    assert.deepEqual(purchases(items, 'support', names), approved);
    assert.ok(kit.items.every(i => i.owned));
    for (const {item, out} of kit.trades) assert.ok(canBuy(items, 'support', names.filter(n => n !== out), item));
    return kit;
  };
  assert.deepEqual(inspect({...LIVE, bought: ['toString', ...old]}).upgrade, {name: 'Boots of Mana', gold: 1000});
  const evolved = approved.with(2, 'Diadem of Songs').with(5, "Spellslinger's Shoes");
  assert.equal(inspect({...LIVE, bought: evolved}).upgrade, null);
  assert.equal(inspect(from(evolved).state.live).upgrade, null);
});

test('đổi tướng xóa luôn thông tin nâng cấp của sáu ô trước đó', () => {
  const s = from(["Spellslinger's Shoes", 'Diadem of Songs']).state;
  const switched = reduce(s, {type: 'PICK', id: slotOf(s), name: null, items});
  assert.deepEqual(switched.live.bought, []);
  assert.equal(switched.live.upgraded, undefined);
});

test('chưa đủ sáu món vì còn chờ nhiệm vụ sẽ không nêu đổi hay nâng đồ', () => {
  const m = runMatch(data, state), {kit} = runLive(data, m, {...LIVE, bought: approved.slice(1)});
  assert.equal(kit.items.filter(i => i.owned).length, 5);
  assert.equal(kit.upgrade, null);
  assert.deepEqual(kit.trades, []);
});
