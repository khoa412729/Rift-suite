// I3/7,12,25,35,36 và Riot 6.2, 6.2c, 7.1g, 7.3 và 7.3d.
import test from 'node:test';
import assert from 'node:assert/strict';
import {loadData} from '../../app/build.mjs';
import {unit} from '../unit.js';
import {nextCarve} from '../attack-items.js';
import {hitEffect, chargeAttack} from '../attacks.js';
import {attackWindow} from '../critical-items.js';
import {strike, grind} from '../score.js';

const {core} = loadData();
const yun = 'Yun Tal Wildarrows', bolts = 'Fiendhunter Bolts', rage = "Guinsoo's Rageblade", hull = 'Hullbreaker', axe = 'Black Cleaver';
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-7, a + ' ≠ ' + b);
const use = (parts, state, c = core) => unit(c, 'Jinx', parts, null, state);
const target = {hp: 2400, armor: 100, mr: 70, sum: () => 0};

test('không lấy chí mạng tích ở đòn sau cho ba đòn mở đầu, kể cả khi đảo thứ tự mua', () => {
  // Bỏ riêng tăng tốc để biết trước số đòn. Tích 0,2 điểm mỗi đòn đánh xa, tối đa 25 điểm.
  const c = {...core, items: {...core.items, [bolts]: core.items[bolts].replace('u:as50', 'u:as0')}};
  for (const parts of [[yun, bolts], [bolts, yun]]) for (const permanentHits of [0, 124, 125]) {
    for (const used of [0, 1, 2, 3]) for (const hits of [1, 2.5, 3, 9.25]) {
      const u = use(parts, {permanentHits, barrage: {ready: true, used, elapsed: 0}}, c);
      let basic = 0, pure = 0, critical = 0;
      for (let i = 0; i < hits; i++) {
        const q = Math.min(1, hits - i), chance = .25 + Math.min(.25, (i + permanentHits) * .002), active = i < 3 - used;
        const crit = 2 * chance + (active ? 1.7 * (1 - chance) : 0);
        basic += q * (crit + (active ? 0 : 1 - chance));
        critical += q * crit;
        if (active) pure += q * chance * 2 * .175;
      }
      const o = attackWindow(u, 1, hits, 8, u.crit, 2, false);
      close(o.basic * hits, basic * u.ad);
      close(o.critical, critical * u.ad);
      close(o.pure, pure * u.ad);
    }
  }
  const dps = parts => grind(core, use(parts, {permanentHits: 0, barrage: {ready: true, used: 0, elapsed: 0}}), target);
  close(dps([yun, bolts]), dps([bolts, yun]));
});

test('trúng thêm hiệu ứng trên đòn không được coi là đòn đánh thật kế tiếp', () => {
  const u = use([rage, hull, yun], {rage: 4});
  const effect = {kind: 'onHit', target: 'champion', after: 3};
  assert.deepEqual(hitEffect(core, u, rage, effect), {magic: 30, extraOnHit: 0});
  assert.equal(hitEffect(core, u, hull, {...effect, after: 4}), null);
  assert.equal(chargeAttack(core, yun, {...effect, critical: true, cooldown: 12}), null);
  assert.equal(chargeAttack(core, yun, {...effect, kind: 'attack', critical: true, cooldown: 12}).cooldown, 10);
  assert.equal(hitEffect(core, u, rage, {...effect, kind: 'attack'}).extraOnHit, 1);
});

test('Rìu Đen chỉ áp dụng số tầng đã ghi lên đúng tướng, giảm giáp trước xuyên giáp của người đánh', () => {
  const a = {type: 'p', target: 'champion', targetId: 'A'}, b = {...a, targetId: 'B'};
  const source = use([axe]);
  let s = {stacks: 0};
  for (let i = 0; i < 5; i++) s = nextCarve(source, s, a);
  assert.deepEqual(s, {stacks: 5, elapsed: 0, targetId: 'A'});
  assert.equal(nextCarve(source, s, b), null);
  assert.equal(nextCarve(source, s, {...a, type: 'm'}), s);
  const u = use([axe, '=pen20 flatpen8'], {carve: s});
  const p = targetId => strike(core, u, {...target, targetId}).p;
  const zero = strike(core, u, {...target, targetId: 'A', armor: 0}).p;
  close(p('A'), zero * 100 / (100 + 70 * .8 - 8));
  close(p('B'), zero * 100 / (100 + 100 * .8 - 8));
  close(p(), p('B'));
  close(p('A'), zero * 100 / (100 + 70 * .8 - 8));
  const elapsed = nextCarve(source, {...s, elapsed: 6}, a);
  assert.deepEqual(elapsed, {stacks: 1, elapsed: 0, targetId: 'A'});
});

test('Búa Tiến Công không tự biến nhịp thiếu hoặc sai thành hiệu lực trên mọi đòn', () => {
  const event = {kind: 'attack', target: 'turret', after: 4};
  for (const key of ['', '0:', 'a:']) {
    const c = {...core, items: {...core.items, [hull]: core.items[hull].replace('4:', key)}};
    const bad = use([hull], {}, c), plain = use(['=ad50 hp400 msp5'], {}, c);
    assert.equal(hitEffect(c, bad, hull, event), null);
    close(strike(c, bad, target).p, strike(c, plain, target).p);
    close(grind(c, bad, target), grind(c, plain, target));
  }
  const c = {...core, items: {...core.items, [hull]: core.items[hull].replace('4:', '5:')}};
  const u = use([hull], {}, c);
  close(hitEffect(c, u, hull, event).physical, 0);
  close(hitEffect(c, u, hull, {...event, after: 5}).physical, .4 * (2.4 * u.base + .09 * u.hp));
});

test('tầng Rìu Đen trên đích giúp cả đồng đội, không áp hai lần cho người cầm và không lan sang phép', () => {
  const owner = use([axe], {carve: {targetId: 'A', stacks: 5, elapsed: 0}});
  const ally = use(['=pen20 flatpen8 a:m50']);
  const enemy = {targetId: 'A', ...target};
  const at = (u, patch) => strike(core, u, {...enemy, carve: {source: owner, targetId: 'A', stacks: 5, elapsed: 0, ...patch}});
  const old = strike(core, ally, enemy);
  close(at(owner).p, strike(core, owner, enemy).p);
  close(at(ally).p, old.p * (100 + 100 * .8 - 8) / (100 + 70 * .8 - 8));
  close(at(ally).m, old.m);
  for (const change of [{source: ally}, {elapsed: 6}, {targetId: 'B'}, {source: {}}, {stacks: -1}, {stacks: 2.5}]) {
    close(at(ally, change).p, old.p);
  }
  // Mức mỗi tầng phải đi theo dữ kiện của người đặt hiệu ứng.
  const c = {...core, items: {...core.items, [axe]: core.items[axe].replace('shred6', 'shred3')}};
  close(at(ally, {source: use([axe], {}, c)}).p, old.p * (100 + 100 * .8 - 8) / (100 + 85 * .8 - 8));
});
