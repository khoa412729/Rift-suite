import test from 'node:test';
import assert from 'node:assert/strict';
import {loadData} from '../../app/build.mjs';
import {unit} from '../unit.js';
import {equipmentSource} from '../sources.js';
import {magicEvent, combatBonus} from '../magic-items.js';

const {core} = loadData();
const torch = 'Blackfire Torch', mask = "Liandry's Torment", echo = "Luden's Echo", fog = 'Malignance', rift = 'Riftmaker';
const curse = "Bloodletter's Curse", orb = 'Infinity Orb', surge = 'Stormsurge', focus = 'Horizon Focus', drive = 'Cosmic Drive', book = "Mejai's Soulstealer";
const equip = (item, state = {}, name = 'Lux') => unit(core, name, [item], null, state);
const event = (item, e, u = equip(item)) => magicEvent(core, u, item, e);
const hit = {target: 'champion', source: 'ability', damage: 50, type: 'm'};
const close = (x, y) => assert.ok(Math.abs(x - y) < 1e-8, x + ' ≠ ' + y);

test('mỗi cơ chế có bằng chứng riêng, phần chưa chốt giữ nguyên trạng thái', () => {
  for (const [name, field] of [[torch, 'monsterburn'], [mask, 'combatamp'], [echo, 'echoextra'], [fog, 'hatefog'], [rift, 'fullvamp'],
    [focus, 'revealarea'], [drive, 'cosmic'], [surge, 'stormdelay'], [curse, 'shredcap'], [book, 'glory'], [orb, 'orb']]) {
    assert.equal(equipmentSource(core, name, field).status, 'official', name);
  }
  assert.equal(equipmentSource(core, echo, 'secondaryTargets').status, 'official');
  for (const [name, field] of [[focus, 'inclusive'], [orb, 'critOverlap'], [fog, 'radius'], [curse, 'refresh']]) {
    assert.equal(equipmentSource(core, name, field).status, 'unknown');
  }
});

test('hai hiệu ứng đốt tính mỗi giây, chỉ Đuốc có hệ số riêng trên quái và tăng AP theo số đích hợp lệ', () => {
  const u = equip(torch);
  assert.equal(u.ap, 80);
  assert.equal(event(torch, {...hit, source: 'attack'}), null);
  assert.equal(event(torch, {...hit, source: 'empowered'}), null);
  assert.deepEqual(event(torch, hit), {magicPerSecond: 21.6, seconds: 3});
  assert.deepEqual(event(torch, {...hit, target: 'monster'}), {magicPerSecond: 41.6, seconds: 3});
  const burning = [{id: 'A', target: 'champion', elapsed: 0}, {id: 'B', target: 'largeMonster', elapsed: 2.9},
    {id: 'C', target: 'epic', elapsed: 3}, {id: 'D', target: 'monster', elapsed: 2}];
  close(equip(torch, {burning: [...burning, burning[0]]}).ap, 80 * 1.08);
  assert.deepEqual(event(mask, {...hit, source: 'empowered', hp: 3000}), {magicPerSecond: 60, seconds: 3});
  assert.equal(event(mask, {...hit, hp: 3000, damage: 0}), null);
  assert.equal(event(mask, {...hit, source: 'attack', hp: 3000}), null);
});

test('giao tranh tướng tăng theo giây tròn, chỉ hút máu từ đủ tầng. Kiểm từng mốc trước và sau ngưỡng', () => {
  for (const [name, end, cap] of [[mask, 3, 6], [rift, 4, 8]]) {
    const u = equip(name);
    for (const n of [0, 0.99, 1, 2, 2.999, 3, 3.999, 4, 8]) {
      const proc = event(name, {source: 'combat', target: 'champion', seconds: n});
      assert.equal(proc.amp, Math.min(cap, Math.floor(n) * 2));
      assert.equal(proc.vamp, name === rift && n >= end ? 6 : 0);
    }
    assert.equal(event(name, {source: 'combat', target: 'monster', seconds: 8}), null);
    assert.equal(u.sum('vamp'), 0);
  }
  assert.equal(equip(rift, {combatSeconds: 3.999}).sum('vamp'), 0);
  assert.equal(equip(rift, {combatSeconds: 4}).sum('vamp'), 6);
  assert.equal(equip(rift, {combatSeconds: 4}, 'Gwen').sum('vamp'), 10);
  close(equip(rift).ap, 70 + 350 * 0.02);
  assert.deepEqual(combatBonus(equip(rift), 8), {amp: 5.5, vamp: 3});
  assert.deepEqual(combatBonus(equip(mask), 8), {amp: 4.5, vamp: 0});
});

test('Luden tách từng đích phụ thiếu trong năm đích theo 7.3', () => {
  const able = {...hit, ready: true};
  assert.deepEqual(event(echo, able), {magic: 89, extraEach: 23.9, extra: null, cooldown: 9});
  assert.equal(core.shop.effects[echo].secondaryTargets, 5);
  close(event(echo, {...able, missing: 5}).extra, 119.5);
  close(event(echo, {...able, source: 'empowered', missing: 4}).extra, 95.6);
  assert.equal(event(echo, {...able, missing: 0}).extra, 0);
  assert.equal(event(echo, {...able, missing: -1}), null);
  assert.equal(event(echo, {...able, source: 'attack'}), null);
  assert.equal(event(echo, {...able, ready: false}), null);
  assert.equal(event(echo, {...able, damage: 0}), null);
});

test('Hỏa Khuẩn chỉ tạo vùng khi chiêu cuối trúng tướng. Số 800 là sát thương đạt trần bán kính', () => {
  const u = equip(fog);
  assert.equal(u.sum('haste'), 15);
  assert.equal(u.sum('ultah'), 20);
  assert.equal(event(fog, hit), null);
  assert.equal(event(fog, {...hit, ultimate: true, target: 'epic'}), null);
  assert.deepEqual(event(fog, {...hit, ultimate: true, damage: 800}), {magicPerSecond: 64.5, seconds: 3, flatMr: 10, maxRadius: true});
  assert.equal(event(fog, {...hit, ultimate: true, damage: 799}).maxRadius, false);
});

test('Huyết Tự chỉ tích từ sát thương phép của kỹ năng và nội tại lên tướng. Không đếm mọi lần gây sát thương', () => {
  assert.equal(equip(curse).sum('mshred'), 0);
  for (const source of ['ability', 'passive']) for (const active of [0, 1, 2, 3, 4]) {
    assert.deepEqual(event(curse, {...hit, source, active}), {mrPct: Math.min((active + 1) * 7.5, 30), seconds: 6});
  }
  for (const skip of [{type: 'p'}, {type: 't'}, {source: 'attack'}, {target: 'monster'}, {active: -1}]) {
    assert.equal(event(curse, {...hit, active: 1, ...skip}), null);
  }
});

test('Kính Nhắm tách lộ diện chính và xung quanh, chưa đoán đúng biên tầm', () => {
  assert.equal(event(focus, {...hit, distance: 599}), null);
  assert.equal(event(focus, {...hit, distance: 600}), null);
  assert.equal(event(focus, {...hit, distance: 800, source: 'attack'}), null);
  assert.deepEqual(event(focus, {...hit, distance: 601, ready: true}), {amp: 10, reveal: 8, area: {radius: 1200, seconds: 3, cooldown: 12}});
  assert.equal(event(focus, {...hit, distance: 601, ready: false}).area, null);
});

test('Ngọc Vô Cực chỉ dưới 40% trước đòn, không nhân đòn thường, nội tại món hay chí mạng đã có', () => {
  const low = {...hit, hp: 1000, currentHp: 399, critical: false};
  assert.deepEqual(event(orb, low), {bonusCrit: 20});
  assert.deepEqual(event(orb, {...low, source: 'empowered'}), {bonusCrit: 20});
  for (const skip of [{currentHp: 400}, {currentHp: -1}, {source: 'attack'}, {source: 'item'}, {critical: true}]) assert.equal(event(orb, {...low, ...skip}), null);
});

test('Bão Tố phụ thuộc sát thương trong cửa sổ, trễ 2 giây và cho vàng nếu đích chết sớm. Tốc chạy không thường trực', () => {
  const trigger = {...hit, ready: true, damage: 250, hp: 1000, window: 2.5};
  for (const skip of [{window: 2.501}, {damage: 249}, {ready: false}, {target: 'monster'}]) assert.equal(event(surge, {...trigger, ...skip}), null);
  assert.deepEqual(event(surge, trigger), {magic: 134, delay: 2, cooldown: 25, msp: 25, seconds: 2.5, area: false, gold: 0});
  assert.deepEqual(event(surge, {...trigger, diedAfter: 1}), {magic: 134, delay: 1, cooldown: 25, msp: 25, seconds: 2.5, area: true, gold: 25});
  assert.equal(event(surge, {...trigger, diedAfter: 2}).area, false);
  assert.equal(equip(surge).sum('ms'), 0);
  assert.equal(equip(surge).sum('msp'), 6);
  assert.equal(equip(surge, {squall: {...trigger, elapsed: 2}}).sum('msp'), 31);
  assert.equal(equip(surge, {squall: {...trigger, elapsed: 2.5}}).sum('msp'), 6);
});

test('Động Cơ phân biệt tốc độ cố định và tăng sau sát thương phép, chuẩn. Sách xử lý hạ gục, hỗ trợ và mất tầng', () => {
  assert.equal(equip(drive).sum('ms'), 0);
  assert.equal(equip(drive).sum('msp'), 4);
  assert.equal(equip(drive, {cosmic: {...hit, type: 'p', elapsed: 2}}).sum('ms'), 0);
  assert.equal(equip(drive, {cosmic: {...hit, type: 't', elapsed: 3.99}}).sum('ms'), 30);
  assert.equal(equip(drive, {cosmic: {...hit, elapsed: 4}}).sum('ms'), 0);
  assert.equal(event(book, {source: 'kill', target: 'champion', stacks: 6}).stacks, 10);
  assert.equal(event(book, {source: 'kill', target: 'champion', stacks: 6}, equip(book, {}, 'Gwen')).stacks, 9);
  assert.equal(event(book, {source: 'assist', target: 'champion', stacks: 29}).stacks, 30);
  assert.equal(event(book, {source: 'death', stacks: 6}).stacks, 0);
  assert.equal(event(book, {source: 'death', stacks: 11}).stacks, 1);
  assert.equal(event(book, {source: 'kill', target: 'monster', stacks: 2}), null);
  for (const glory of [0, 1, 9, 10, 30]) {
    assert.equal(equip(book, {glory}).ap, 25 + 5 * glory);
    assert.equal(equip(book, {glory}).sum('msp'), glory < 10 ? 0 : 10);
  }
});

test('không tự suy thêm dữ liệu từ trạng thái khuyết, số tầng vượt trần hoặc ngoài khoảng số hữu hạn', () => {
  assert.equal(event(orb, {...hit, hp: 1000, currentHp: 100}), null);
  assert.equal(event(echo, {...hit, ready: true, missing: 6}), null);
  assert.equal(event(echo, {...hit, ready: true, missing: 1.5}), null);
  assert.equal(event(curse, {...hit, active: 5}), null);
  assert.equal(event(curse, {...hit, active: 0.5}), null);
  assert.equal(event(book, {...hit, source: 'assist', stacks: 31}), null);
  assert.equal(event(surge, {...hit, hp: 100, damage: Infinity, ready: true, window: 2}), null);
  assert.equal(equip(book, {glory: 31}).ap, 25);
  assert.equal(equip(torch, {burning: [{target: 'champion', elapsed: 0}]}).ap, 80);
  assert.equal(equip(rift, {combatSeconds: Infinity}).sum('vamp'), 0);
});

test('tích phân từng tầng trên cả khoảng lẻ và khi thay kích thước tầng', () => {
  const changed = {...core, items: {...core.items, [rift]: core.items[rift].replace('ampstep2', 'ampstep3')}};
  const u = unit(changed, 'Lux', [rift]);
  for (const t of [0.5, 1, 1.25, 2.5, 3, 3.25, 9]) {
    const steps = Array.from({length: Math.round(t * 4)}, (_, i) => magicEvent(changed, u, rift, {source: 'combat', seconds: i / 4, target: 'champion'}));
    const bonus = combatBonus(u, t);
    for (const key of ['amp', 'vamp']) close(bonus[key], steps.reduce((sum, v) => sum + v[key], 0) / steps.length);
  }
});

test('từng điều kiện trong shop có nguồn, phần chưa chốt giữ null với nhãn chưa biết hoặc mâu thuẫn', () => {
  for (const name of [torch, mask, echo, fog, rift, curse, orb, surge, focus, drive, book]) {
    for (const [key, value] of Object.entries(core.shop.effects[name])) {
      const {status} = equipmentSource(core, name, key);
      const allowed = value == null ? ['unknown', 'conflict'] : ['sourced', 'official'];
      assert.ok(allowed.includes(status), name + ' ' + key + ' ' + status);
    }
  }
});
