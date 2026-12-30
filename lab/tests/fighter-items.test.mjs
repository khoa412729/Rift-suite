// Kỳ vọng từ ảnh 11/12 I2/56, I3/3,4,15,16,78,83 và các bản Riot được ghi trong core/README.
import test from 'node:test';
import assert from 'node:assert/strict';
import {loadData} from '../../app/build.mjs';
import {fighterEffect} from '../fighter-items.js';
import {unit} from '../unit.js';
import {effort, grind, strike, teamOf} from '../score.js';
import {read} from '../read.js';

const data = loadData(), core = {...data.core, builds: data.builds, meta: data.meta};
const [sky, blood, gore, moon, heart, claw, dawn] = ['Sundered Sky', 'Bloodthirster', 'Goredrinker', 'Eclipse', 'Heartsteel', "Sterak's Gage", 'Dawnshroud'];
const close = (value, expected) => assert.ok(Math.abs(value - expected) < 1e-7, value + ' khác ' + expected);
const own = (piece, state, name = 'Garen', extra = []) => unit(core, name, [piece, ...extra], null, state);
const use = (piece, event, name) => own(piece, {fighter: {[piece]: event}}, name);
const foe = {armor: 0, mr: 0, sum: () => 0, hp: 2000};
const fight = u => {
  u.met = new Map();
  effort(core, u, teamOf(core, u.name, {support: 'Nautilus'}), false);
  return u.safety.solid - u.hp;
};

test('Giáo Thiên Ly thay sát thương đòn đánh chứ không tạo lượt sát thương thứ hai', () => {
  const u = own(sky);
  const hit = {sinceTarget: 6, target: 'champion', attack: true, currentHp: u.hp - 600};
  const out = fighterEffect(u, sky, hit);
  close(out.physical, 1.6 * u.ad);
  close(out.heal, 1.25 * u.base + 36);
  assert.equal(out.cooldown, 6);
  assert.ok(out.perTarget);
  for (const update of [{sinceTarget: 5.999}, {target: 'monster'}, {target: 'minion'}, {attack: false}]) {
    assert.equal(fighterEffect(u, sky, {...hit, ...update}).active, false);
  }
  const active = use(sky, hit), unavailable = use(sky, {...hit, sinceTarget: 1});
  const extra = target => strike(core, active, target).p - strike(core, unavailable, target).p;
  close(extra(foe), 0.6 * u.ad);
  close(extra({...foe, sum: k => k === 'drcrit' ? 20 : 0}), (1.6 * 0.8 - 1) * u.ad);
  close(extra({...foe, sum: k => k === 'drattack' ? 20 : 0}), 0.6 * 0.8 * u.ad);
  close(fight(active) - fight(unavailable), out.heal);
  assert.equal(fighterEffect(u, sky, {...hit, currentHp: undefined}).heal, null);
});

test('khiên Huyết Kiếm chỉ nhận hút máu vượt mức, không biến toàn bộ trần thành khiên hay tự đặt hồi chiêu', () => {
  const u = own(blood);
  assert.equal(read(core.items[blood]).cd, null);
  const shield = (amount, level = 1, previous = 0, missing = 50) => fighterEffect(u, blood, {
    lifesteal: amount, currentHp: u.hp - missing, level, previous, omnivamp: 800,
  }).shield;
  close(shield(0), 0);
  close(shield(50), 0);
  close(shield(70, 1, 20), 40);
  close(shield(300), 165);
  close(shield(600, 15), 345);
  assert.equal(shield(600, 8), null);
  close(shield(100, 8), 50);
  const active = amount => fight(use(blood, {lifesteal: amount, currentHp: u.hp - 50, level: 1, previous: 0}));
  close(active(150) - active(35), 100);
});

test('Chùy Hấp Huyết đánh cả lính và quái trong bán kính, chỉ hồi theo số tướng khác nhau trúng đòn', () => {
  const u = own(gore), a = {id: 'a', type: 'champion', distance: 400};
  const targets = [a, {...a, id: 'b'}, {...a, id: 'c', distance: 401}, {...a, id: 'd', type: 'minion'}, {...a, id: 'e', type: 'monster'}];
  const event = {sinceUse: 12, targets, currentHp: u.hp - 500};
  const out = fighterEffect(u, gore, event);
  close(out.physical, 1.75 * u.base);
  close(out.heal, 2 * (u.ad * 0.2 + 50));
  assert.deepEqual(out.hits, ['a', 'b', 'd', 'e']);
  assert.equal(fighterEffect(u, gore, {...event, sinceUse: 11.999}).active, false);
  close(fighterEffect(u, gore, {...event, targets: targets.slice(2)}).heal, 0);
  assert.equal(fighterEffect(u, gore, {...event, targets: [a, a]}), null);
  close(fight(use(gore, event)) - fight(use(gore, {...event, targets: []})), out.heal);
});

test('Nguyệt Đao cần hai đòn hoặc lần tung chiêu riêng trên cùng tướng trong cửa sổ kích hoạt', () => {
  const first = {champion: 'a', action: 'Q', time: 0}, second = {champion: 'a', action: 'AA1', time: 1.79};
  const event = {first, second, sinceUse: 6, targetHp: 2000};
  for (const [name, fraction, flat, ratio] of [['Garen', 0.07, 150, 0.4], ['Jinx', 0.035, 70, 0.18]]) {
    const u = own(moon, {}, name), out = fighterEffect(u, moon, event);
    close(out.physical, 2000 * fraction);
    close(out.shield, flat + u.bad * ratio);
    assert.equal(out.duration, 2);
    close(fighterEffect(u, moon, {...event, elapsed: 2}).shield, 0);
    for (const change of [{action: 'Q'}, {champion: 'b'}, {time: 1.801}]) {
      assert.equal(fighterEffect(u, moon, {...event, second: {...second, ...change}}).active, false);
    }
    const no = {...event, sinceUse: 5.999};
    const on = use(moon, event, name), off = use(moon, no, name);
    close(fight(on) - fight(off), out.shield);
    close(strike(core, on, foe).p - strike(core, off, foe).p, out.physical);
  }
});

test('Trái Tim Khổng Thần cần đủ thời gian ở gần và hồi riêng trên mục tiêu. Chưa biết lấy sát thương trước hay sau giáp', () => {
  const u = own(heart);
  const hit = {target: 'champion', attack: true, distance: 700, chargedFor: 2.5, sinceTarget: 20};
  const out = fighterEffect(u, heart, hit);
  close(out.physical, 140 + 0.035 * u.hp);
  assert.equal(out.permanentHp, null);
  close(fighterEffect(u, heart, {...hit, basisDamage: 200}).permanentHp, 30);
  for (const update of [{distance: 701}, {chargedFor: 2.499}, {target: 'monster'}, {sinceTarget: 19.999}, {attack: false}]) {
    assert.equal(fighterEffect(u, heart, {...hit, ...update}).active, false);
  }
});

test('Sterak bật khi qua ngưỡng, chỉ dùng khiên còn lại đã quan sát trong lúc giảm dần', () => {
  const hit = {before: 0.35, after: 0.34, sinceUse: 70};
  const u = own(claw);
  const initial = fighterEffect(u, claw, hit);
  close(initial.shield, u.bhp * 0.75);
  assert.equal(initial.duration, 5);
  assert.equal(initial.empoweredFor, 8);
  for (const update of [{before: 0.349}, {after: 0.35}, {sinceUse: 69.999}]) {
    assert.equal(fighterEffect(u, claw, {...hit, ...update}).active, false);
  }
  assert.equal(fighterEffect(u, claw, {...hit, elapsed: 1}).shield, null);
  close(fighterEffect(u, claw, {...hit, elapsed: 4, remaining: 17}).shield, 17);
  close(fighterEffect(u, claw, {...hit, elapsed: 5}).shield, 0);
  close(fight(own(claw, {lifeHit: {...hit, elapsed: 4, remaining: 17, ready: true}})) -
    fight(own(claw, {lifeHit: {...hit, elapsed: 5, ready: true}})), 17);
});

test('Tấm Chắn Bình Minh chỉ gây sát thương phép và lộ diện lên tướng gần khi giữ chân hoặc bị tướng giữ chân', () => {
  const u = own(dawn), target = {id: 'a', type: 'champion', distance: 400};
  const targets = [target, {...target, id: 'b', type: 'monster'}, {...target, id: 'c', distance: 401}];
  const hit = {kind: 'received', champion: true, targets, sinceUse: 3};
  for (const kind of ['received', 'immobilize']) {
    const out = fighterEffect(u, dawn, {...hit, kind});
    close(out.magic, 40 + 0.025 * u.bhp);
    assert.deepEqual(out.hits, ['a']);
    assert.equal(out.sight, 3);
    close(out.resist, 0.2);
  }
  for (const update of [{kind: 'slow'}, {champion: false}, {targets: targets.slice(1)}, {sinceUse: 2.99}]) {
    assert.equal(fighterEffect(u, dawn, {...hit, ...update}).active, false);
  }
});

test('không giả định sẵn sàng khi thiếu trạng thái. Sát thương chỉ áp dụng lên tướng không đi vào mục tiêu lớn', () => {
  for (const name of [sky, gore, heart, moon, dawn, claw]) {
    assert.equal(fighterEffect(own(name), name, {}), null);
  }
  for (const name of [sky, moon, heart, dawn]) {
    const baseline = core.items[name].split(' ').filter(t => !t.startsWith('o:')).join(' ');
    const dummy = {armor: 0, mr: 0, hp: 10000};
    close(grind(core, own(name), dummy), grind(core, own('=' + baseline), dummy));
  }
});

test('kích hoạt Tấm Chắn trong mô hình cũ vẫn tôn trọng người gây, hồi chiêu và loại mục tiêu đã biết', () => {
  const at = update => own(dawn, {controlEvent: {kind: 'received', distance: 400, champion: true, sinceUse: 3, ...update}});
  for (const update of [{champion: false}, {sinceUse: 2.99}, {distance: -1}]) {
    close(at(update).sum('armor', true), 0);
    close(strike(core, at({}), foe).m - strike(core, at(update), foe).m, 40 + 0.025 * at({}).bhp);
  }
});

test('chỉ số thường trực không chứa khiên và hồi có điều kiện, tắt riêng nguồn khi so', () => {
  for (const [name, word] of [[sky, 'heal'], [gore, 'heal'], [blood, 'shield'], [moon, 'shield']]) {
    const item = own(name);
    assert.equal(item.sum(word), 0, name);
    assert.deepEqual(item.fx[0].effects[word][0].when, ['o']);
  }
  const state = {fighter: {[blood]: {level: 1, currentHp: own(blood).hp, previous: 0, lifesteal: 94}}};
  close(fight(own(blood, state)) - fight(unit(core, 'Garen', [blood], ['shield'], state)), 94);
});

test('không biến một lần Chùy chạm nhiều người thành nhiều lần sát thương vào cùng người', () => {
  const targets = [
    {id: 1, type: 'champion', distance: 299},
    {id: 2, type: 'champion', distance: 125},
    {id: 3, type: 'champion', distance: 800},
  ];
  const hit = selected => strike(core, use(gore, {ready: true, targets, selected}), foe);
  close(hit(1).p - hit(3).p, 1.75 * own(gore).base);
  close(hit(1).p, hit(2).p);
});

test('đổi riêng một dữ kiện trong Core thì số lần và hệ số kích hoạt chỉ đổi theo dữ kiện đó', () => {
  const check = text => {
    const c = {...core, items: {...core.items, [moon]: text}}, u = unit(c, 'Garen', [moon]);
    return fighterEffect(u, moon, {first: {champion: 1, action: 1, time: 0}, second: {champion: 1, action: 2, time: 1.7}, ready: true, targetHp: 1000});
  };
  const base = core.items[moon], changed = check(base.replace('p7/3.5max', 'p5/3.5max'));
  close(changed.physical, 50);
  close(changed.shield, check(base).shield);
  assert.equal(check(base.replace('pairwindow1.8', 'pairwindow1.6')).active, false);
});

test('cùng một lần Tấm Chắn bật chỉ đánh trúng đúng người và hết kháng theo thời gian', () => {
  const near = {id: 'a', type: 'champion', distance: 400};
  const event = {kind: 'received', champion: true, targets: [near, {...near, id: 'b', distance: 401}], sinceUse: 3};
  const active = use(dawn, {...event, selected: 'a'}), outside = use(dawn, {...event, selected: 'b'});
  close(active.sum('armor', true), 20);
  close(active.sum('mr', true), 20);
  close(use(dawn, {...event, elapsed: 3}).sum('mr', true), 0);
  close(strike(core, active, foe).m - strike(core, outside, foe).m, 40 + 0.025 * active.bhp);
  close(fighterEffect(active, dawn, {...event, elapsed: 3}).resist, 0);
});

test('không suy kích hoạt từ bản ghi thiếu công thức hoặc ảnh chụp sai kiểu', () => {
  const without = '=ad40 hp350 firstcrit pertarget championsonly';
  const u = own(without);
  assert.equal(fighterEffect(u, without, {ready: true, attack: true, target: 'champion'}), null);
  close(strike(core, u, foe).p, strike(core, own('=ad40 hp350'), foe).p);
  for (const targets of [{}, [null], [{type: 'champion', distance: '0', id: 1}]]) {
    const event = {kind: 'received', champion: true, ready: true, targets};
    const bearer = use(dawn, event);
    assert.equal(fighterEffect(bearer, dawn, event), null);
    assert.equal(bearer.sum('armor', true), 0);
  }
});

test('Chùy chỉ đánh trúng đúng loại mục tiêu đã ghi, không quy sát thương lên lính cho tướng hoặc quái', () => {
  const hit = type => use(gore, {ready: true, targets: [{id: 'a', type, distance: 100}], selected: 'a'});
  const d = type => strike(core, hit(type), foe).p, monster = type => grind(core, hit(type), foe);
  close(d('monster'), d('minion'));
  close(d('champion') - d('minion'), 1.75 * own(gore).base);
  close(monster('champion'), monster('minion'));
  assert.ok(monster('epic') > monster('champion'));
});

test('Tấm Chắn không tăng kháng nếu mục tiêu bị ghi trùng, thiếu mã hoặc sai đơn vị', () => {
  const one = {type: 'champion', id: 'a', distance: 99};
  for (const change of [{targets: [one, one]}, {targets: [{...one, id: null}]}, {sinceUse: '3'}, {elapsed: '1'}]) {
    const event = {targets: [one], kind: 'received', champion: true, sinceUse: 3, ...change};
    const u = use(dawn, event);
    close(u.sum('armor', true), 0);
    assert.equal(fighterEffect(u, dawn, event), null);
  }
});
