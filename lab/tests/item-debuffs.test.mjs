import test from 'node:test';
import assert from 'node:assert/strict';
import {loadData} from '../../app/build.mjs';
import {unit} from '../unit.js';
import {grind, strike, effort, teamOf} from '../score.js';
import {afterChange} from '../evolved.js';
import {magicEvent} from '../magic-items.js';
import {equipmentSource} from '../sources.js';
import {itemDebuff, itemProtection} from '../item-debuffs.js';

const {core, builds, meta} = loadData();
const hit = {target: 'champion', source: 'ability', damage: 100, type: 'm', group: false};
const source = (items, name = 'Lux') => unit(core, name, items);
const serpent = "Serpent's Fang", trident = "Oceanid's Trident", morello = 'Morellonomicon';
const rylai = "Rylai's Crystal Scepter", serylda = "Serylda's Grudge";
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, a + ' ≠ ' + b);

test('ảnh 3/10 và 3/50, có sát thương từ kỹ năng hoặc đòn cường hóa, đúng ngưỡng của Serylda', () => {
  const at = (item, patch) => magicEvent(core, source([item]), item, {...hit, ...patch});
  for (const [item, seconds] of [[rylai, 0.75], [serylda, 1]]) {
    assert.equal(source([item]).sum('slow'), 0);
    for (const key of ['on', 'slow']) assert.equal(equipmentSource(core, item, key).status, 'sourced');
    for (const source of ['ability', 'empowered']) {
      const e = {hp: 1000, currentHp: 599, source};
      assert.deepEqual(at(item, e), {slow: 30, seconds});
      for (const skip of [{damage: 0}, {target: 'structure'}, {source: 'attack'}, {source: 'item'}, {source: 'summoner'}]) assert.equal(at(item, {...e, ...skip}), null);
    }
  }
  assert.equal(equipmentSource(core, serylda, 'under').status, 'sourced');
  for (const currentHp of [undefined, 600, 900, -1, NaN]) assert.equal(at(serylda, {hp: 1000, currentHp}), null);
  assert.deepEqual(at(rylai, {}), {slow: 30, seconds: 0.75});
});

test('ảnh 3/20 và 3/49, Kiếm Ác Xà và Đinh Ba phân biệt sát thương, người gây, trần và kĩ năng diện rộng', () => {
  const get = (n, name, extras, patch) => itemDebuff(core, source([n, ...extras], name), n, {...hit, ...patch});
  for (const [name, min, max] of [['Garen', 45, 60], ['Lux', 30, 45]]) {
    for (const source of ['attack', 'ability', 'empowered']) {
      assert.deepEqual(get(serpent, name, [], {source}), {antishield: min, seconds: 3, cutsExisting: true});
      assert.equal(get(serpent, name, ['=ad400'], {source}).antishield, max);
    }
  }
  for (const [group, min, max] of [[false, 44, 60], [true, 29, 45]]) {
    assert.deepEqual(get(trident, 'Lux', [], {group}), {antishield: min, seconds: 3, cutsExisting: true});
    assert.equal(get(trident, 'Lux', ['=ap500'], {group}).antishield, max);
    assert.equal(get(trident, 'Lux', [], {source: 'attack', group}), null);
  }
  for (const item of [serpent, trident]) for (const patch of [{target: 'monster'}, {damage: 0}, {source: 'summoner'}]) assert.equal(get(item, 'Lux', [], patch), null);
  assert.equal(get(trident, 'Lux', [], {group: undefined}), null);
});

test('Vết Thương Sâu đúng loại sát thương, có thể áp dụng khi Giáp Gai bị đánh', () => {
  for (const [name, type, grievous] of [
    ["Executioner's Calling", 'p', 40], ['Oblivion Orb', 'm', 40], ['Bramble Vest', 'both', 40],
    ['Mortal Reminder', 'p', 50], ['Chempunk Chainsword', 'p', 50], [morello, 'm', 50], ['Thornmail', 'both', 50],
  ]) {
    const when = patch => itemDebuff(core, source([name]), name, {...hit, ...patch});
    assert.equal(equipmentSource(core, name, 'grievous').status, 'sourced');
    for (const actual of ['p', 'm', 't']) assert.deepEqual(when({type: actual}), type === 'both' || actual === type ? {grievous, seconds: 3} : null);
    assert.deepEqual(when({source: 'receivedAttack', damage: 0}), type === 'both' ? {grievous, seconds: 3} : null);
    for (const patch of [{target: 'epic'}, {damage: 0}]) assert.equal(when(patch), null);
  }
});

test('khiên Quyền Trượng Đại Thiên Sứ đã có chỉ bị cắt lúc mới áp dụng. Khiên mới và hồi máu tách riêng', () => {
  const target = source(["Seraph's Embrace"], 'Sona');
  const {shield} = afterChange(core, target, {event: 'damage', before: 0.35, after: 0.34, ready: true});
  close(shield, target.mana * 0.16);
  const check = (items, e = {}, d = {}) => itemProtection(core, source(items), {...hit, alreadyAffected: false, ...e}, {existing: shield, fresh: shield, heal: 100, ...d});
  const both = [trident, morello], less = shield * (1 - (40 + 0.05 * (80 + 75)) / 100);
  const first = check(both);
  close(first.existing, less);
  close(first.fresh, less);
  close(first.heal, 50);
  close(check(both, {alreadyAffected: true}, {existing: less}).existing, less);
  close(check(both, {elapsed: 2.99}).fresh, less);
  close(check(both, {elapsed: 3}).fresh, shield);
  close(check(both, {elapsed: 3}).heal, 100);
  close(check([trident]).heal, 100);
  close(check([morello]).existing, shield);
  close(check([morello]).fresh, shield);
  close(check(both, {type: 'p'}).heal, 100);
  close(check(both, {source: 'attack'}).fresh, shield);
  assert.equal(check(both, {alreadyAffected: undefined}), null);
  assert.equal(check(both, {}, {existing: -1}), null);
  assert.equal(check(both, {elapsed: Infinity}), null);
  // Chưa có công thức ghép hai nguồn giảm lá chắn trong cùng sự kiện.
  assert.equal(check([serpent, trident]), null);
});

test('giảm khiên trang bị được quan sát chỉ trên đúng tướng, không cấp sẵn khiên cho người chưa kích', () => {
  const c = {...core, builds, meta};
  const team = teamOf(c, 'Lux', {baron: 'Darius'});
  const target = team.foes[0].u, index = target.parts.indexOf("Sterak's Gage");
  assert.ok(index >= 0);
  const existing = 0.75 * target.bhp, state = {id: 'Darius', existing, fresh: 0, hit: {...hit, alreadyAffected: false}};
  const pace = (equipmentShield, drop) => {
    const attacker = unit(c, 'Lux', [trident], drop, {equipmentShield});
    return effort(c, {...attacker, met: new Map()}, team, false).pace;
  };
  close(pace(), pace({...state, id: 'Braum'}));
  assert.ok(pace() > pace(state));
  assert.ok(pace(state) > pace(state, ['antishield']));
  close(pace(state, ['antishield']), pace({...state, hit: {...state.hit, alreadyAffected: true}}));
  close(pace(state), pace(state, ['grievous']));
});

// owner_client_tooltip_intake_2026-12-10.json#/folders/2/files/10/sample/entities/0 xác nhận đích.
// Chưa có bằng chứng về thứ tự áp dụng sát thương hiệu ứng đòn đánh trên đòn lặp lại.
test('Tàn Bạo đi với Cuồng Đao không gây sát thương lên quái, vẫn có tác dụng với tướng', () => {
  const target = {name: 'test', hp: 3000, mr: 0, armor: 0, sum: () => 0};
  for (const name of ['Master Yi', 'Ashe']) for (const rage of [0, 4]) {
    const run = extra => unit(core, name, ["Guinsoo's Rageblade", ...extra], null, {rage});
    close(grind(core, run([]), target), grind(core, run(['Brutal']), target));
    assert.ok(strike(core, run(['Brutal']), target).p > strike(core, run([]), target).p);
  }
});

test('kiểm tra từng biến từ Core và tách nguồn Vết Thương Sâu cùng tác dụng', () => {
  const c = {...core, items: {...core.items, [serpent]: core.items[serpent].replace('10badx3', '20badx2'),
    [serylda]: core.items[serylda].replace('under60', 'under50')}};
  const u = unit(c, 'Garen', [serpent, 'Bramble Vest', 'Chempunk Chainsword']);
  const health = {existing: 100, fresh: 100, heal: 100};
  const get = patch => itemProtection(c, u, {...hit, alreadyAffected: false, ...patch}, health);
  const physical = get({type: 'p', elapsed: 2});
  close(physical.existing, 100 - (40 + (50 + 45) * 0.2));
  close(physical.fresh, 100);
  close(physical.heal, 50);
  close(get({type: 'm'}).heal, 60);
  close(get({source: 'receivedAttack'}).existing, 100);
  assert.equal(get({type: undefined}), null);
  const test = currentHp => magicEvent(c, unit(c, 'Garen', [serylda]), serylda, {...hit, hp: 1000, currentHp});
  assert.equal(test(550), null);
  assert.deepEqual(test(499), {slow: 30, seconds: 1});
  assert.equal(itemProtection(core, source([trident]), {...hit, group: undefined, alreadyAffected: false}, health), null);
});
