// Chốt trước các mốc trên I3/5,7,8,11,12,29 và các điều chỉnh của Riot cho Wild Rift.
import test from 'node:test';
import assert from 'node:assert/strict';
import {loadData} from '../../app/build.mjs';
import {unit} from '../unit.js';
import {equipmentSource} from '../sources.js';
import {strike, grind} from '../score.js';
import {hitEffect} from '../attacks.js';
import {hasteFor, remainingAfterAttack, nextFocus, nextCarve, carveSpeed, boardingParty} from '../attack-items.js';

const {core} = loadData(), axe = 'Black Cleaver', plate = 'Experimental Hexplate', spear = 'Spear of Shojin';
const blades = 'Navori Quickblades', hydra = 'Titanic Hydra', hull = 'Hullbreaker';
const wear = (p, s, champ = 'Garen', book = core) => unit(book, champ, [p], null, s);
const change = (p, from, to) => ({...core, items: {...core.items, [p]: core.items[p].replace(from, to)}});
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-7, a + ' ≠ ' + b);
const dummy = {armor: 100, mr: 0, hp: 2900, sum: () => 0};

test('tách hồi chiêu cơ bản và chiêu cuối. Không cấp tốc chạy hoặc tốc đánh khi chưa kích Khiên', () => {
  const u = unit(core, 'Garen', [spear, plate, '=haste11']);
  for (const k of ['Q', 'W', 'E', 'R']) assert.equal(hasteFor(u, k), 31);
  assert.equal(hasteFor(wear(spear), 'R'), 0);
  assert.equal(hasteFor(wear(plate), 'Q'), 0);
  assert.equal(hasteFor(wear(plate), 'P'), 0);
  for (const [name, extra, speed] of [['Garen', 40, 20], ['Ashe', 20, 10]]) {
    const active = state => wear(plate, state, name);
    for (const s of [null, {afterTrigger: true}, {ultimateElapsed: 1}, {ultimateElapsed: 0, overdriveReady: false},
      {ultimateElapsed: 8, overdriveReady: true}, {ultimateElapsed: -1, overdriveReady: true}, {ultimateElapsed: 0, previousOverdriveAgo: 29.999}]) {
      assert.equal(active(s).sum('as'), 20);
      assert.equal(active(s).sum('ms') + active(s).sum('msp'), 0);
    }
    for (const s of [{ultimateElapsed: 0, overdriveReady: true}, {ultimateElapsed: 7.999, previousOverdriveAgo: 30}]) {
      assert.equal(active(s).sum('as'), 20 + extra);
      assert.equal(active(s).sum('msp'), speed);
      assert.equal(active(s).sum('ms'), 0);
    }
  }
});

test('Navori giảm phần còn lại sau từng đòn, không đòi chí mạng, không trừ chiêu cuối hay lần lặp kèm đòn', () => {
  const initial = {Q: 10, W: 0, E: 4, R: 72, flash: 100}, u = wear(blades);
  let cooldowns = initial;
  for (let i = 1; i <= 12; i++) {
    cooldowns = remainingAfterAttack(u, {kind: 'attack', cooldowns, critical: i % 2 === 0});
    close(cooldowns.Q, 10 * 0.85 ** i);
    close(cooldowns.E, 4 * 0.85 ** i);
    assert.equal(cooldowns.R, 72);
    assert.equal(cooldowns.W, 0);
    assert.equal(cooldowns.flash, 100);
  }
  assert.equal(initial.Q, 10);
  for (const kind of ['onHit', 'ability', 'extraHit']) assert.equal(remainingAfterAttack(u, {kind, cooldowns}), null);
  assert.equal(remainingAfterAttack(wear('Phase Rush'), {kind: 'attack', cooldowns}), null);
  assert.equal(remainingAfterAttack(u, {kind: 'attack', cooldowns: {Q: -1}}), null);
  const altered = wear(blades, null, 'Ashe', change(blades, 'cdr15', 'cdr10'));
  close(remainingAfterAttack(altered, {kind: 'attack', cooldowns: initial}).Q, 9);
});

test('Shojin khóa từng lần dùng chiêu, hết hạn ở 6 giây. Chỉ khuếch đại sát thương kỹ năng và nội tại', () => {
  const u = wear(spear), full = {stacks: 4, elapsed: 0};
  const hit = {kind: 'abilityDamage', firstInCast: true, target: 'champion'};
  for (const target of ['monster', 'epic', 'champion']) assert.deepEqual(nextFocus(u, {stacks: 0}, {...hit, target}), {stacks: 1, elapsed: 0});
  const active = {stacks: 2, elapsed: 1};
  assert.deepEqual(nextFocus(u, active, {...hit, firstInCast: false, sameCastAgo: 0.999}), active);
  assert.deepEqual(nextFocus(u, active, {...hit, firstInCast: false, sameCastAgo: 1}), {stacks: 3, elapsed: 0});
  assert.deepEqual(nextFocus(u, {stacks: 4, elapsed: 6}, hit), {stacks: 1, elapsed: 0});
  assert.deepEqual(nextFocus(u, full, hit), full);
  for (const kind of ['attack', 'onHit', 'item']) assert.deepEqual(nextFocus(u, active, {...hit, kind}), active);
  assert.equal(nextFocus(u, active, {kind: 'abilityDamage', target: 'champion'}), null);
  const kit = {...core.champions.Garen, P: 'a:m20', Q: 'm150 cd10', W: 'cd10', E: 'cd10', R: 'm60 cd50'};
  const data = {...core, champions: {...core.champions, Garen: kit}};
  const output = focus => strike(data, unit(data, 'Garen', [spear, '=a:p10'], null, {focus}), dummy);
  const cold = output({stacks: 0});
  for (const stacks of [0, 1, 2, 3, 4]) {
    const hot = output({stacks, elapsed: 5.999});
    close(hot.m, cold.m * (1 + stacks * 0.03));
    close(hot.p, cold.p);
  }
  close(output({stacks: 4, elapsed: 6}).m, cold.m);
});

test('Rìu Đen chỉ trừ giáp tướng, theo tầng còn hiệu lực. Hướng di chuyển và nguồn tốc chạy độc lập', () => {
  const source = wear(axe);
  let state = {stacks: 0};
  for (let i = 1; i <= 6; i++) {
    state = nextCarve(source, state, {type: 'p', target: 'champion'});
    assert.equal(state.stacks, Math.min(i, 5));
  }
  for (const t of ['m', 't']) assert.deepEqual(nextCarve(source, {stacks: 0}, {type: t, target: 'champion'}), {stacks: 0});
  for (const target of ['monster', 'epic', 'minion', 'turret']) assert.deepEqual(nextCarve(source, {stacks: 0}, {type: 'p', target}), {stacks: 0});
  const at = (stacks, elapsed) => wear(axe, {carve: {stacks, elapsed}});
  const original = strike(core, at(0, 0), dummy).p;
  for (let stacks = 1; stacks <= 5; stacks++) {
    const u = at(stacks, 5.999);
    assert.equal(u.sum('shred'), 6 * stacks);
    close(strike(core, u, dummy).p, original * 200 / (200 - 6 * stacks));
    close(grind(core, u, dummy), grind(core, at(0, 0), dummy));
  }
  assert.equal(at(5, 6).sum('shred'), 0);
  assert.equal(source.sum('ms'), 0);
  for (const [champ, speed] of [['Garen', 20], ['Ashe', 10]]) {
    const speedAt = (physical, toward, stacks = 5) => wear(axe, {carve: {stacks, elapsed: 0, physical, toward}}, champ);
    assert.equal(speedAt(true, false).sum('ms'), speed);
    assert.equal(speedAt(false, true).sum('ms'), 2 * speed);
    assert.equal(speedAt(false, true, 4).sum('ms'), 0);
    const both = speedAt(true, true);
    assert.equal(carveSpeed(both.fx[0], both.state.carve, both.num), null);
    assert.equal(both.sum('ms'), 0);
  }
});

test('Rìu Đại Mãng Xà có chu kỳ thời gian. Sóng chỉ trúng mục tiêu phụ phía sau, không cộng lên đòn đầu', () => {
  for (const [champ, rate] of [['Garen', 1], ['Ashe', 0.75]]) {
    const u = unit(core, champ, [hydra, '=hp200']), e = {kind: 'attack', target: 'turret', behind: true};
    const hit = state => hitEffect(core, u, hydra, {...e, ...state});
    assert.equal(hit({}), null);
    assert.equal(hit({sinceLast: 1.749}), null);
    assert.equal(hit({ready: true, kind: 'onHit'}), null);
    close(hit({sinceLast: 1.75}).physical, (25 + 0.03 * 650) * rate);
    close(hit({ready: true}).wave, (80 + 0.1 * 650) * rate);
    assert.equal(hit({ready: true, behind: false}).wave, 0);
    close(hit({ready: true, waveDistance: 550}).wave, (80 + 0.1 * 650) * rate);
    assert.equal(hit({ready: true, waveDistance: 550.01}).wave, 0);
    assert.equal(hit({ready: true, waveDistance: -1}).wave, null);
    const smaller = change(hydra, 'r550', 'r500');
    assert.equal(hitEffect(smaller, wear(hydra, null, champ, smaller), hydra, {...e, ready: true, waveDistance: 510}).wave, 0);
    const compare = cd => {
      const book = change(hydra, 'cd1.75', cd);
      return strike(book, wear(hydra, null, champ, book), dummy).p;
    };
    assert.ok(compare('cd1.75') > compare('cd8'));
  }
});

test('Búa Tiến Công tách công trình, quái khủng và tướng, giữ riêng trợ lực cho lính', () => {
  for (const [champ, mult, guard] of [['Garen', 1, 1], ['Ashe', 0.4, 0.25]]) {
    const u = unit(core, champ, [hull, '=ad50']), hit = (after, target, kind = 'attack') => hitEffect(core, u, hull, {target, kind, after});
    for (const target of ['champion', 'epic', 'turret', 'structure']) for (let after = 1; after <= 8; after++) {
      const v = ['turret', 'structure'].includes(target) ? 2.4 * u.base + 0.09 * u.hp : 1.6 * u.base + 0.05 * u.hp;
      close(hit(after, target).physical, after % 4 ? 0 : v * mult);
    }
    for (const target of ['monster', 'minion']) assert.equal(hit(4, target), null);
    assert.equal(hit(4, 'champion', 'onHit'), null);
    assert.equal(hit(null, 'champion'), null);
    const help = (target, near, ally = true) => boardingParty(u, {target, near, ally});
    for (const target of ['siege', 'super']) assert.deepEqual(help(target, true), {armor: [20 * guard, 130 * guard], mr: [10 * guard, 120 * guard]});
    assert.equal(help('siege', false), null);
    assert.equal(help('super', true, false), null);
    assert.equal(help('caster', true), null);
  }
});

test('nguồn riêng của từng cơ chế, patch cục bộ làm mất hiệu lực nguồn cũ', () => {
  const status = (n, w, data = core) => equipmentSource(data, n, w).status;
  for (const [item, field] of [[spear, 'basicah'], [plate, 'ultah'], [axe, 'carve'], [hydra, 'cd'], [hydra, 'waveRange'], [hull, 'every'], [blades, 'cdr']]) assert.equal(status(item, field), 'official');
  assert.equal(status(axe, 'speedOverlap'), 'unknown');
  assert.equal(status(hull, 'counterReset'), 'unknown');
  assert.equal(status(spear, 'basicah', {...change(spear, 'basicah20', 'basicah10'), yard: core}), 'unknown');
});

test('không dựng lịch sử mới khi sự kiện vắng, sai kiểu hoặc mâu thuẫn', () => {
  const u = wear(blades), s = wear(spear), c = wear(axe), hit = {kind: 'abilityDamage', firstInCast: true, target: 'champion'};
  assert.equal(remainingAfterAttack(u, null), null);
  for (const state of [{}, {stacks: 2}, {stacks: -1, elapsed: 2}, {stacks: 3.5, elapsed: 1}]) {
    assert.equal(nextFocus(s, state, hit), null);
    assert.equal(nextCarve(c, state, {type: 'p', target: 'champion'}), null);
  }
  assert.equal(nextFocus(s, {stacks: 0}, {...hit, sameCastAgo: 0.2}), null);
  assert.equal(boardingParty(wear(hull), {target: 'siege', near: 'false', ally: true}), null);
});
