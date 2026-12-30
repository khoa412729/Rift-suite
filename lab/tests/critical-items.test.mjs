// Kỳ vọng I3/13,22,24,25,27,32,34,42,43. Riot 7.3 và 7.3d đổi chí mạng.
import test from 'node:test';
import assert from 'node:assert/strict';
import {loadData} from '../../app/build.mjs';
import {read} from '../read.js';
import {unit} from '../unit.js';
import {strike, grind} from '../score.js';
import {criticalEvent, giantBonus} from '../critical-items.js';

const {core} = loadData();
const bolts = 'Fiendhunter Bolts', edge = 'Infinity Edge', nashor = "Nashor's Tooth", wind = "Runaan's Hurricane";
const eye = 'Hexoptics C44', dusk = 'Duskblade of Draktharr', collect = 'The Collector', mail = "Overlord's Bloodmail", lord = "Lord Dominik's Regard";
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-7, a + ' khác ' + b);
const wear = (names, state, c = core) => unit(c, 'Jinx', names, null, state);
const foe = {hp: 2000, armor: 0, mr: 0, sum: () => 0};
const cast = {elapsed: 0, used: 0, sincePrevious: 45};
const triggered = (u, event) => criticalEvent(core, u, bolts, {...cast, attack: true, ...event});
const changed = (name, from, to) => ({...core, items: {...core.items, [name]: core.items[name].replace(from, to)}});

test('Cung Tiễn Diệt Quỷ phân biệt chí mạng vốn có và đòn được bảo đảm, Vô Cực chỉ cộng một lần', () => {
  for (const [extra, mult] of [[[], 2], [[edge], 2.3]]) {
    const u = wear([bolts, ...extra]);
    assert.equal(u.sum('ultah'), 20);
    assert.equal(u.sum('haste'), 0);
    assert.equal(u.sum('as'), 45);
    for (const used of [0, 1, 2]) {
      const forced = triggered(u, {used, natural: false}), native = triggered(u, {used, natural: true});
      close(forced.physical, u.ad * mult * .85);
      close(forced.trueDamage, 0);
      close(native.physical, u.ad * mult);
      close(native.trueDamage, u.ad * mult * .175);
      close(native.speedBonus, .50);
      assert.equal(native.remaining, 2 - used);
    }
    for (const stop of [{elapsed: 8}, {used: 3}, {attack: false}, {sincePrevious: 44.999}]) {
      assert.equal(triggered(u, {natural: true, ...stop}).active, false);
    }
    assert.equal(triggered(u, {elapsed: 7.999, natural: true}).active, true);
    assert.equal(triggered(u, {natural: true, sincePrevious: undefined}), null);
    assert.equal(triggered(u, {natural: undefined}), null);
    assert.equal(triggered(u, {natural: true, used: 0.5}), null);
  }
});

test('ba đòn không nhân phép kèm, không gây chuẩn lần thứ tư, không nhân đôi khi giáp cao', () => {
  // Không cho phần tốc đánh tạo thêm đòn trong phép thử hệ số.
  const c = changed(bolts, 'u:as50', 'u:as0');
  const compare = (used, target = foe, natural = true) => {
    const data = natural ? c : {...c, items: {...c.items, [bolts]: c.items[bolts].replace('crit25', 'crit0')}};
    const u = wear([bolts, nashor, ...(natural ? [edge, '=crit50'] : [])], {barrage: {...cast, used}}, data);
    return {...strike(data, u, target), ad: u.ad};
  };
  const off = compare(3);
  for (const used of [0, 1, 2, 3]) {
    const hit = compare(used), armored = compare(used, {...foe, armor: 250, sum: k => k === 'drcrit' ? 30 : 0});
    close(hit.t - off.t, (3 - used) * hit.ad * 2.3 * .175);
    close(hit.t, armored.t);
    close(hit.m, off.m);
    close(hit.p, off.p);
  }
  const forced = compare(0, foe, false), idle = compare(3, foe, false);
  close(forced.p - idle.p, 3 * forced.ad * (2 * .85 - 1));
  close(forced.t, idle.t);
  const reduced = {...foe, sum: k => k === 'drcrit' ? 20 : 0};
  close(compare(0, reduced, false).p - compare(3, reduced, false).p, 3 * forced.ad * (2 * .85 * .8 - 1));
});

test('tốc độ và thời gian đều bị giới hạn, đổi riêng hệ số chuẩn không đổi sát thương vật lý', () => {
  const fight = (c, elapsed, used = 0) => strike(c, wear([bolts, nashor], {barrage: {...cast, elapsed, used}}, c), foe);
  const end = fight(core, 8);
  close(end.m, fight(core, 0, 3).m);
  assert.ok(fight(core, 0).m > fight(core, 7.95).m && fight(core, 7.95).m > end.m);
  const twice = fight(changed(bolts, 'naturaltrue17.5', 'naturaltrue35'), 0), regular = fight(core, 0);
  close(regular.p, twice.p);
  close(regular.m, twice.m);
  close(twice.t - end.t, 2 * (regular.t - end.t));
});

test('Cuồng Cung bắn vào hai đích khác, mỗi tia 55% công vật lý và có quyền kích hiệu ứng trên đòn', () => {
  const u = wear([wind, edge, nashor]);
  const list = criticalEvent(core, u, wind, {attack: true, primary: 'A', nearby: [{id: 'B', critical: false}, {id: 'C', critical: true}]});
  assert.deepEqual(list.map(x => x.id), ['B', 'C']);
  close(list[0].physical, .55 * u.ad);
  close(list[1].physical, .55 * u.ad * 2.3);
  assert.ok(list.every(x => x.onHit));
  assert.deepEqual(criticalEvent(core, u, wind, {attack: false, primary: 'A', nearby: []}), []);
  for (const names of [['A'], ['B','B'], ['B','C','D']]) {
    const nearby = names.map(id => ({id, critical: false}));
    assert.equal(criticalEvent(core, u, wind, {attack: true, primary: 'A', nearby}), null);
  }
  const bare = '=as40 crit25 msp4', target = {armor: 0, mr: 0};
  close(strike(core, u, foe).p, strike(core, wear([bare, edge, nashor]), foe).p);
  close(grind(core, u, target), grind(core, wear([bare, edge, nashor]), target));
});

test('C44 tăng sát thương của đòn, không tăng phép hay Nanh Nashor. Tăng tầm cần đúng tướng đã trúng', () => {
  const u = wear([eye, nashor]);
  const at = d => criticalEvent(core, u, eye, {distance: d});
  close(at(0).amp, 0);
  assert.equal(at(275).amp, null);
  for (const d of [550, 700]) close(at(d).amp, 0.10);
  const boost = extra => wear([eye], {scope: {champion: true, damagedAgo: 3, elapsed: 7.99, ...extra}}).range - u.range;
  close(boost({}), 100);
  for (const change of [{champion: false}, {damagedAgo: 3.01}, {elapsed: 8}]) close(boost(change), 0);
  const out = distance => {
    const owner = wear([eye, nashor], {distance});
    return {...strike(core, owner, foe), basic: owner.force.basic};
  };
  const near = out(0), far = out(550);
  close(far.m, near.m);
  close(far.p - near.p, 0.1 * near.basic);
  close(out(undefined).p, near.p);
});

test('Súng Hải Tặc chỉ kết liễu khi sát thương đưa tướng xuống dưới ngưỡng, thêm 0,1 điểm phần trăm và 25 vàng', () => {
  const u = wear([collect]);
  const hit = patch => criticalEvent(core, u, collect, {target: 'champion', executions: 0, hp: 2000, currentHp: 120, damage: 21, ...patch});
  const kill = hit({});
  assert.equal(kill.execute, true);
  assert.equal(kill.gold, 25);
  close(kill.nextThreshold, .051);
  assert.equal(hit({damage: 20}).execute, false);
  assert.equal(hit({damage: 20, executions: 1}).execute, true);
  assert.equal(hit({damage: 18, executions: 1}).execute, false);
  for (const patch of [{damage: 0, currentHp: 1}, {target: 'monster'}, {target: 'minion'}]) assert.equal(hit(patch).execute, false);
  assert.equal(hit({executions: -1}), null);
  close(strike(core, u, foe).p, strike(core, wear(['=ad50 crit25 flatpen10']), foe).p);
});

test('Dạ Kiếm chỉ lên tướng, hồi 10 giây và được làm mới bởi tham gia hạ gục', () => {
  const u = wear([dusk]);
  const hit = patch => criticalEvent(core, u, dusk, {target: 'champion', attack: true, sinceUse: 10, level: 1, ...patch});
  close(hit({}).physical, 60);
  close(hit({level: 15}).physical, 160);
  assert.equal(hit({level: 7}).physical, null);
  close(hit({}).slow, .99);
  close(hit({}).seconds, .35);
  for (const patch of [{attack: false}, {target: 'monster'}, {sinceUse: 9.99}]) assert.equal(hit(patch).active, false);
  assert.ok(hit({sinceUse: 1, takedownSince: true}).active);
  const attack = ready => strike(core, wear([dusk], {nightstrike: {attack: true, target: 'champion', ready, level: 1}}), foe);
  close(attack(true).p - attack(false).p, 60);
  close(grind(core, u, foe), grind(core, wear(['=ad55 flatpen18 haste10']), foe));
});

test('Huyết Giáp lấy máu cộng thêm và mốc dưới 30%, Nỏ Thần chỉ đọc máu cộng thêm của tướng đối phương', () => {
  const full = wear([mail], {health: 1}), low = wear([mail], {health: .29});
  close(full.ad, full.base + 30 + 450 * .025);
  close(low.ad, full.ad * 1.09);
  close(wear([mail]).ad, full.ad);
  const value = health => criticalEvent(core, full, mail, {health});
  close(value(1).adBonus, 0);
  close(value(.299).adBonus, .09);
  assert.equal(value(.3).adBonus, null);
  assert.equal(value(.6).adBonus, null);
  const f = read(core.items[lord]);
  close(giantBonus(f, {target: 'champion', bhp: 0}), 0);
  close(giantBonus(f, {target: 'champion', bhp: 1200}), .12);
  close(giantBonus(f, {target: 'monster', bhp: 2000}), 0);
  assert.equal(giantBonus(f, {target: 'champion', bhp: 300}), null);
});

test('một đòn chỉ được bảo đảm chí mạng một lần, đòn tự chí mạng vẫn giữ hiệu ứng chuẩn', () => {
  const sky = 'Sundered Sky', c = changed(bolts, 'u:as50', 'u:as0');
  const hit = (used, sinceTarget, extra) => {
    const owner = wear([sky, bolts, nashor, eye, ...extra], {
      fighter: {[sky]: {target: 'champion', attack: true, sinceTarget}}, barrage: {...cast, used}, distance: 550,
    }, c);
    return {...strike(c, owner, foe), ad: owner.ad, crit: owner.crit};
  };
  for (const extra of [[], ['=crit50']]) {
    const rest = hit(3, 0, extra), both = hit(0, 6, extra), rapid = hit(0, 0, extra), only = hit(3, 6, extra);
    close(both.m, rest.m);
    close(both.t, rapid.t);
    close(both.p, rapid.p);
    close(both.t - rest.t, 3 * both.crit * 2 * both.ad * .175);
    close(only.p - rest.p, (1 - only.crit) * .60 * only.ad * 1.1);
    close(only.t, rest.t);
  }
});

test('lần lặp hiệu ứng kèm đòn tăng sát thương phép, không tăng số đòn chí mạng hoặc phần chuẩn', () => {
  const rage = "Guinsoo's Rageblade", c = changed(bolts, 'u:as50', 'u:as0');
  const hit = (used, drop) => {
    const u = unit(c, 'Jinx', [bolts, wind, edge, nashor, rage], drop, {rage: 4, barrage: {...cast, used}});
    return {...strike(c, u, foe), ad: u.ad, crit: u.crit};
  };
  const normal = hit(0, ['onhit']), repeated = hit(0), off = hit(3);
  assert.ok(repeated.m > normal.m);
  close(normal.p, repeated.p);
  close(normal.t, repeated.t);
  close(repeated.t - off.t, 3 * repeated.crit * 2.3 * repeated.ad * .175);
  close(repeated.p - off.p, 3 * (1 - repeated.crit) * repeated.ad * (2.3 * .85 - 1));
});

test('mốc thời gian sai kiểu không kích bộ đếm hồi hoặc tầm đánh tạm', () => {
  const base = wear([eye, bolts, dusk]);
  const scope = {champion: true, damagedAgo: 3, elapsed: 1};
  for (const override of [{elapsed: null}, {damagedAgo: null}, {damagedAgo: '3'}, {elapsed: '1'}]) {
    close(wear([eye], {scope: {...scope, ...override}}).range, base.range);
  }
  assert.equal(triggered(base, {natural: true, sincePrevious: '45', ready: true}), null);
  assert.equal(criticalEvent(core, base, dusk, {target: 'champion', attack: true, ready: true, sinceUse: '11'}), null);
});
