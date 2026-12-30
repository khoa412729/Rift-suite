// Riot 7.2 (các kích hoạt), 7.3/7.3b/7.3d (tích điện), 7.3f (tên lửa).
// I2/55,58,61 và I3/21,26,31,41,81. Không coi số dựng trong mô hình là số quan sát.
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {loadData} from '../../app/build.mjs';
import {read} from '../read.js';
import {unit} from '../unit.js';
import {strike, grind} from '../score.js';
import {quotePurchase} from '../shop.js';
import {equipmentSource} from '../sources.js';
import {energizedAttack, dashEvent, momentumAttack} from '../mobility.js';

const {core} = loadData();
const shiv = 'Statikk Shiv', cannon = 'Rapid Firecannon', storm = 'Stormrazor', plate = "Dead Man's Plate", ghost = "Youmuu's Ghostblade";
const gale = 'Galeforce', belt = 'Hextech Rocketbelt', stride = 'Stridebreaker', energyItems = [cannon, shiv, storm];
const wear = (items, state, name = 'Jinx', book = core) => unit(book, name, items, null, state);
const shot = {kind: 'attack', target: 'champion', level: 1};
const enemy = {hp: 2000, armor: 0, mr: 0, sum: () => 0};
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, a + ' khác ' + b);

test('tích điện thay hồi giả, cả hai chỉ số của Statikk và chỉ một lần tiêu cho ba món', () => {
  for (const n of energyItems) assert.equal(read(core.items[n]).cd, null);
  const equip = energy => wear(energyItems, {energy});
  assert.equal(equip(0).sum('ad'), 90);
  assert.equal(equip(0).sum('ap'), 40);
  assert.equal(equip(0).sum('crit'), 50);
  assert.equal(equip(0).sum('msp'), 8);
  for (const energy of [null, '100', -1, 101]) assert.equal(energizedAttack(core, equip(energy), shot), null);
  assert.equal(energizedAttack(core, equip(100), {...shot, kind: 'onHit'}), null);
  assert.deepEqual(energizedAttack(core, equip(99), shot), {consumed: 0, extra: 7});
  const active = energizedAttack(core, equip(100), shot);
  assert.equal(active.consumed, 100);
  assert.equal(active.magic, 240);
  assert.deepEqual(energizedAttack(core, wear([...energyItems].reverse(), {energy: 100}), shot), active);
  assert.deepEqual(energizedAttack(core, wear([storm], {energy: 0}), shot), {consumed: 0, extra: 0});
});

test('số đích phụ Statikk đổi đúng các mốc cấp, nảy không tạo thêm đòn đánh hay nhân hiệu ứng tích điện', () => {
  const u = wear(energyItems, {energy: 100});
  for (const [level, limit] of [[1, 3], [4, 3], [5, 4], [8, 4], [9, 5], [12, 5], [13, 6], [15, 6]]) {
    const secondary = Array.from({length: limit}, (_, i) => ({id: i + 1, target: i ? 'minion' : 'champion'}));
    const hit = energizedAttack(core, u, {...shot, level, secondary});
    assert.equal(hit.limit, limit);
    assert.deepEqual(hit.secondary[0], {id: 1, magic: 60, onHit: true, attack: false});
    assert.deepEqual(hit.secondary[1], {id: 2, magic: 90, onHit: true, attack: false});
    assert.equal(energizedAttack(core, u, {...shot, level, secondary: [...secondary, {id: 8, target: 'monster'}]}), null);
  }
  const target = {id: 2, target: 'champion'};
  assert.equal(energizedAttack(core, u, {...shot, secondary: [target, target]}), null);
  assert.equal(energizedAttack(core, u, {...shot, id: 2, secondary: [target]}), null);
  assert.equal(energizedAttack(core, u, {...shot, level: 16}), null);
  assert.equal(energizedAttack(core, u, {...shot, target: 'epic'}).magic, 270);
});

test('tầm riêng đòn tích, tốc chạy chỉ sau khi đã kích hoạt và không thay phân loại cận chiến', () => {
  for (const n of ['Jinx', 'Master Yi']) {
    const bare = wear([], null, n), charged = wear([cannon], {energy: 100}, n);
    close(charged.range, bare.range + Math.min(150, bare.range * 0.35));
    assert.equal(charged.near, bare.near);
    assert.equal(wear([cannon], {energy: 99}, n).range, bare.range);
  }
  for (const [energizedAgo, value] of [[-1, 0], [0, 35], [1.49, 35], [1.5, 0], [undefined, 0]]) {
    const u = wear([storm], {energy: 100, energizedAgo});
    assert.equal(u.sum('ms'), 0);
    assert.equal(u.sum('msp'), value);
  }
});

test('lượt giao tranh và đánh mục tiêu lớn chỉ dùng một lần tích đủ, không kích lại theo on-hit lặp', () => {
  for (const items of [energyItems, [...energyItems, "Guinsoo's Rageblade"]]) {
    const before = wear(items, {energy: 99, rage: 4}), charged = wear(items, {energy: 100, rage: 4});
    close(strike(core, charged, enemy).m - strike(core, before, enemy).m, 240);
    close((grind(core, charged, enemy) - grind(core, before, enemy)) * 30, 270);
  }
});

test('Kiếm Ma sau khi rời giao tranh tướng không tiêu theo đòn, đà của Giáp Liệt Sĩ có luật riêng', () => {
  for (const [n, speed, slow] of [['Master Yi', 30, 75], ['Jinx', 20, 0]]) {
    const u = elapsed => wear([ghost], {sinceChampionCombat: elapsed, momentum: 100}, n);
    assert.equal(u(2.99).sum('ms'), 0);
    assert.equal(u(3).sum('ms'), speed);
    assert.equal(u(3).sum('msp'), 4);
    assert.equal(u(undefined).sum('ms'), 0);
    assert.equal(momentumAttack(u(5), shot), null);
    const full = wear([plate], {momentum: 100}, n);
    assert.deepEqual(momentumAttack(full, shot), {consumed: 100, magic: 100, slow, duration: slow ? 1 : 0});
    assert.equal(momentumAttack(full, {kind: 'onHit'}), null);
    assert.deepEqual(momentumAttack(wear([plate], {momentum: 60}, n), shot), {consumed: 60, magic: null, slow: 0, duration: 0});
  }
  assert.equal(quotePurchase(core, ghost, [plate]), null);
  assert.equal(quotePurchase(core, plate, [ghost]), null);
});

test('tổng ba tia Cung Phong Linh chỉ lấy hệ số AD cộng một lần, chọn tướng gần đích ít máu nhất', () => {
  const nearby = [{id: 1, target: 'minion', currentHp: 5}, {id: 2, target: 'champion', currentHp: 300}, {id: 3, target: 'champion', currentHp: 90}];
  const u = wear([gale]), e = {ready: true, hits: 3, level: 1, nearby};
  for (const [level, damage] of [[1, 40], [15, 125]]) {
    const result = dashEvent(core, u, {...e, level});
    assert.equal(result.id, 3);
    close(result.physical, damage + 0.35 * u.bad);
    assert.equal(result.cooldown, 60);
  }
  assert.equal(dashEvent(core, u, {...e, nearby: [...nearby].reverse()}).id, 3);
  assert.equal(dashEvent(core, u, {...e, nearby: [nearby[0]]}).id, 1);
  for (const patch of [{ready: false}, {hits: 2}, {level: 8}, {nearby: []}, {nearby: [...nearby, {...nearby[2], id: 4}]}])
    assert.equal(dashEvent(core, u, {...e, ...patch}), null);
});

test('Đai Tên Lửa giảm lần sau trên cùng đích, không suy số tia trúng lính hoặc cộng sát thương hai lần', () => {
  const u = wear([belt]), ready = {ready: true, target: 'champion'}, raw = 110 + 0.15 * u.ap;
  for (const target of ['champion', 'monster', 'epic']) for (const hits of [1, 2, 7]) {
    const hit = dashEvent(core, u, {...ready, target, hits});
    close(hit.magic, raw * (1 + 0.1 * (hits - 1)));
    assert.equal(hit.cooldown, 30);
  }
  for (const patch of [{ready: false}, {hits: 0}, {hits: 8}, {hits: 1.5}, {target: 'minion'}])
    assert.equal(dashEvent(core, u, {...ready, hits: 2, ...patch}), null);
  const output = hit => strike(core, wear([belt], {dashItem: hit}), enemy).m;
  close(output({...ready, hits: 3}) - output({...ready, ready: false}), raw * 1.2);
});

test('Chùy Phản Kích tách sát thương và chậm của kích hoạt với tốc chạy sau sát thương vật lý', () => {
  const u = wear([stride]), e = {ready: true, target: 'champion', nearby: true};
  assert.deepEqual(dashEvent(core, u, e), {physical: u.ad, target: 'champion', slow: 40, duration: 3, cooldown: 25});
  assert.equal(dashEvent(core, u, {...e, nearby: false}), null);
  assert.equal(u.sum('ms'), 0);
  assert.equal(wear([stride], {physicalAgo: 1.99}).sum('ms'), 20);
  assert.equal(wear([stride], {physicalAgo: 2}).sum('ms'), 0);
});

test('thay từng trường chỉ đổi phần liên quan, lớp chỉnh cục bộ không nhận lại nhãn nguồn cũ', () => {
  const copy = {...core, items: {...core.items}, yard: core};
  copy.items[cannon] = copy.items[cannon].replace('reachcap150', 'reachcap75');
  assert.equal(wear([cannon], {energy: 100}, 'Jinx', copy).range, wear([]).range + 75);
  assert.equal(equipmentSource(copy, cannon, 'reachcap').status, 'unknown');
  assert.equal(equipmentSource(core, cannon, 'reachcap').status, 'official');
  assert.equal(equipmentSource(core, shiv, 'extraenergy').status, 'official');
  assert.equal(equipmentSource(core, storm, 'energized').status, 'sourced');
  assert.equal(equipmentSource(core, storm, 'distancePerCharge').status, 'unknown');
  copy.items[shiv] = copy.items[shiv].replace('extraenergy7', 'extraenergy4');
  assert.equal(energizedAttack(copy, wear([shiv], {energy: 0}, 'Jinx', copy), shot).extra, 4);
});

test('đổi lượng phép lên tướng không đổi số đã công bố riêng cho lính, quái và quái lớn', () => {
  const copy = {...core, shop: structuredClone(core.shop), items: {...core.items}, yard: core};
  copy.items[shiv] = copy.items[shiv].replace('o:m60', 'o:m70');
  copy.shop.effects[shiv].onHitSecondary = false;
  const u = wear([shiv], {energy: 100}, 'Jinx', copy);
  const hit = energizedAttack(copy, u, {...shot, secondary: [{id: 2, target: 'monster'}]});
  assert.equal(hit.magic, 70);
  assert.deepEqual(hit.secondary[0], {id: 2, magic: 90, onHit: false, attack: false});
  assert.equal(equipmentSource(copy, shiv, 'onHitSecondary').status, 'unknown');
  delete copy.shop.effects[shiv].level;
  assert.equal(energizedAttack(copy, u, shot), null);
});

test('ưu tiên tướng của Cung Phong Linh có nguồn riêng, chỉ lấy đúng một kích hoạt khi dữ liệu cũ có nhiều món', () => {
  const copy = {...core, shop: structuredClone(core.shop), yard: core};
  const event = {nearby: [{id: 1, target: 'minion', currentHp: 1}, {id: 2, target: 'champion', currentHp: 2}], hits: 3, ready: true, level: 1};
  assert.equal(equipmentSource(core, gale, 'preferChampion').status, 'sourced');
  assert.equal(dashEvent(core, wear([gale, belt]), event), null);
  copy.shop.effects[gale].preferChampion = false;
  assert.equal(equipmentSource(copy, gale, 'preferChampion').status, 'unknown');
  assert.equal(dashEvent(copy, wear([gale], null, 'Jinx', copy), event).id, 1);
  assert.equal(dashEvent(core, wear([gale]), event).id, 2);
});

test('đà và tích điện có hai bộ đếm độc lập, không biến tăng tầm thành tướng đánh xa', () => {
  for (const [energy, momentum] of [[100, 0], [0, 100], [100, 100]]) {
    const u = wear([plate, cannon], {energy, momentum}, 'Master Yi');
    assert.equal(momentumAttack(u, shot).slow, momentum ? 75 : 0);
    assert.equal(energizedAttack(core, u, shot).consumed, energy);
    assert.equal(u.near, true);
  }
});

test('đúng bộ chặn đích và giới hạn đạn kể cả khi bản cục bộ thiếu một phần công thức', () => {
  const e = {target: 'monster', hits: 3, ready: true};
  const output = dashItem => grind(core, wear([belt], {dashItem}), enemy);
  close((output(e) - output({...e, ready: false})) * 30, (110 + 0.15 * wear([belt]).ap) * 1.2);
  close(output({...e, target: 'champion'}), output({...e, ready: false}));
  const malformed = {...core, items: {...core.items, [belt]: core.items[belt].replace('shots7 ', '')}};
  assert.equal(dashEvent(malformed, wear([belt], null, 'Jinx', malformed), e), null);
});

test('đối chiếu riêng hệ số qua 7.3b, 7.3d và 7.3f với các thay đổi đã lưu', t => {
  const {archive, changes, items} = core.itemSources;
  const git = args => spawnSync('git', args, {cwd: new URL('../../', import.meta.url), encoding: 'utf8', maxBuffer: 3e6});
  if (git(['cat-file', '-e', archive + '^{commit}']).status !== 0) return t.skip('Không có bản lưu cục bộ');
  const records = JSON.parse(git(['show', archive + ':' + changes]).stdout).changes;
  function after(name, id) {
    assert.ok(items[name].changes.includes(id));
    return records.find(r => r.id === id).after;
  }
  const charged = wear([shiv, storm], {energy: 100, energizedAgo: 0});
  assert.equal(energizedAttack(core, charged, shot).extra, after(shiv, '7.3b-statikk-energized'));
  assert.equal(charged.sum('msp') - wear([shiv]).sum('msp'), after(storm, '7.3d-storm-ms') * 100);
  assert.equal(energizedAttack(core, wear([storm], {energy: 100}), shot).magic, after(storm, '7.3d-storm-bolt'));
  const record = after(belt, '7.3f-rocketbelt-damage'), u = wear([belt]);
  assert.equal(record.terms[0].variable, 'ability_power');
  close(dashEvent(core, u, {ready: true, target: 'champion', hits: 1}).magic, record.base + record.terms[0].coefficient * u.ap);
});

test('không dùng trạng thái của một món khác hoặc suy số đạn từ dữ kiện thiếu', () => {
  const e = {ready: true, target: 'champion', hits: 3};
  assert.equal(dashEvent(core, wear([belt]), {...e, item: gale}), null);
  assert.equal(dashEvent(core, wear([belt]), {...e, item: belt}).cooldown, 30);
  const unknown = {...core, items: {...core.items, [gale]: core.items[gale].replace('shots3 ', '')}};
  assert.equal(dashEvent(unknown, wear([gale], null, 'Jinx', unknown), {ready: true, level: 1, nearby: [{id: 1, target: 'champion', currentHp: 1}]}), null);
});
