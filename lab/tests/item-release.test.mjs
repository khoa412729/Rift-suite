// Một lần bấm có thể giải nhiều khống chế. Đừng đồng nhất gỡ hiệu ứng với thoát phần di dời đi kèm.
import test from 'node:test';
import assert from 'node:assert/strict';
import {loadData} from '../../app/build.mjs';
import {unit} from '../unit.js';
import {effort, teamOf} from '../score.js';
import {locksOf} from '../fight.js';
import {quicksilverEvent, freedBy, control} from '../defense.js';

const data = loadData(), core = {...data.core, builds: data.builds, meta: data.meta};
const sash = 'Quicksilver Sash', saber = 'Mercurial Scimitar';

test('một lần bấm giải mọi khống chế đang trúng có thể gỡ, không xóa dấu, sát thương, Vết Thương Sâu hay tiêu thêm lượt', () => {
  for (const n of [sash, saber]) {
    const x = unit(core, 'Jinx', [n]);
    const use = (kinds, ready = true) => quicksilverEvent(core, x, {ready, active: kinds.map(kind => ({kind}))});
    const kinds = ['suppress', 'root', 'root', 'slow', 'stun', 'taunt', 'nearsight', 'mark', 'grievous', 'burn'];
    const e = use(kinds);
    assert.deepEqual(e.cleared.map(l => l.kind), kinds.slice(0, 7));
    assert.deepEqual(e.unknown.map(l => l.kind), kinds.slice(7));
    assert.deepEqual([e.immunity, e.resistSeconds, e.tenacity, e.slowResist, e.cooldown], [0.25, 1.5, 0.3, 0.3, 60]);
    for (const blocker of ['knockup', 'pull', 'push', 'stasis']) assert.equal(use([...kinds, blocker]), null);
    assert.equal(use(['slow'], false), null);
    assert.equal(use([]).immunity, 0.25);
    assert.equal(quicksilverEvent(core, unit(core, 'Jinx', ['Cleanse']), {ready: true, active: []}), null);
  }
});

test('điều kiện được tự di chuyển sau khi gỡ áp chế không do tên tướng quyết định', () => {
  assert.equal(control(core, 'quicksilver', 'suppress'), true);
  for (const [n, expected] of [['Skarner', true], ['Ambessa', null], ['Sett', null], ['Warwick', true], ['Urgot', true]]) {
    const lock = locksOf(core, n).find(l => l.kind === 'suppress');
    assert.ok(lock, n);
    assert.equal(freedBy(core, 'quicksilver', lock), expected, n);
    assert.equal(freedBy(core, 'cleanse', lock), false);
  }
  const withState = (carried, releases) => {
    const testCore = structuredClone(core);
    testCore.map.rules.control.suppression.Sett.carried = carried;
    testCore.map.rules.control.suppression.Sett.releases = releases;
    const base = teamOf(testCore, 'Jinx', {baron: 'Sett'});
    const team = {...base, locks: base.locks.filter(x => x.kind === 'suppress')};
    const run = drop => {
      const u = unit(testCore, 'Jinx', [saber], drop);
      u.met = new Map();
      return effort(testCore, u, team, false).real;
    };
    return run(null) - run(['cleanse']);
  };
  assert.ok(withState(false, null) > 0);
  assert.equal(withState(true, null), 0);
  assert.equal(withState(true, true), withState(false, null));
});

test('trung bình phần còn lại của hiệu ứng trước lúc bấm theo hai thời điểm độc lập', async () => {
  const {residualAtUse} = await import('../defense.js');
  // Gắn một khống chế ở u, bấm lúc v. Chỉ tính phần chưa hết khi u ≤ v.
  const steps = 360;
  for (const d of [0.25, 0.8, 1.75, 4, 8, 12]) {
    let total = 0;
    for (let i = 0; i < steps; i++) for (let j = i; j < steps; j++) {
      total += Math.max(0, 1 - (j - i) * 8 / steps / d) * (i === j ? 0.5 : 1);
    }
    assert.ok(Math.abs(residualAtUse(d, 8) - total / (steps * steps)) < 0.0001);
  }
  assert.equal(residualAtUse(0, 8), 0);
  assert.equal(residualAtUse(undefined, 8), 0);
  assert.equal(residualAtUse(1, 0), 0);
});

test('gỡ cùng lúc chỉ tăng thời gian hoạt động nếu có từ hai khống chế trúng chồng lên nhau', () => {
  const check = (num, all) => {
    const d = structuredClone(core);
    d.map.rules.control.quicksilver.all = all;
    const u = unit(d, 'Jinx', [saber]);
    u.met = new Map();
    const locks = Array.from({length: num}, () => ({kind: 'root', w: 0.8, seconds: 1.6, who: 'Nautilus'}));
    return effort(d, u, {...teamOf(d, 'Jinx', {support: 'Nautilus'}), locks}, false, 0.7).real;
  };
  assert.equal(check(1, true), check(1, false));
  assert.ok(check(2, true) > check(2, false));
});

test('bấm trước chặn được cả cú hất sắp tới trong 0,25 giây, bấm lúc đang bị hất thì không', () => {
  const vi = locksOf(core, 'Vi').find(l => l.key === 'R'), lock = {kind: 'root'};
  const u = unit(core, 'Jinx', [saber]);
  for (const [lead, expected] of [[0, true], [0.249, true], [0.25, false], [0.251, false]]) {
    const e = quicksilverEvent(core, u, {active: [lock], ready: true, incoming: [{...vi, lead}, {kind: 'stasis', lead}]});
    assert.deepEqual(e.cleared, [lock]);
    assert.deepEqual(e.prevented.map(l => l.key), expected ? ['R'] : []);
  }
  for (const lead of ['0.01', undefined, -1, NaN]) assert.equal(quicksilverEvent(core, u, {active: [], ready: true, incoming: [{...vi, lead}]}), null);
  assert.equal(quicksilverEvent(core, u, {active: [vi], ready: true}), null);
});

test('khi xét khả năng dùng trước, chỉ chặn một lần nếu biết có dấu hiệu báo trước và còn miễn', () => {
  const test = (n, warn, afterTrigger, remove = false) => {
    const c = structuredClone(core);
    const lock = locksOf(c, 'Vi').find(l => l.key === 'R');
    assert.equal(lock.approach, 'dash');
    assert.equal(locksOf(c, 'Nautilus').find(l => l.key === 'R').approach, 'wave');
    assert.equal(locksOf(c, 'Nautilus').find(l => l.key === 'Q').approach, undefined);
    if (!warn) delete lock.approach;
    if (remove) c.items[saber] = c.items[saber].replace('immune0.25', 'immune0');
    const u = unit(c, 'Jinx', [saber], null, {afterTrigger});
    u.met = new Map();
    // Dùng cùng một đội, không có nhánh theo tên đối thủ.
    const locks = Array.from({length: n}, () => ({...lock, who: 'Jax'}));
    return effort(c, u, {...teamOf(c, 'Jinx', {baron: 'Jax'}), locks}, false, 1).real;
  };
  assert.ok(test(1, true, true) > test(1, false, true));
  assert.equal(test(1, true, false), test(1, false, false));
  assert.equal(test(1, true, true, true), test(1, false, true));
  assert.ok(test(2, true, true) < test(1, true, true));
});

test('R đang hất chưa cho bấm, phần choáng còn lại có thể gỡ sau khi chạm đất', () => {
  const u = unit(core, 'Jinx', [saber]);
  const use = lock => quicksilverEvent(core, u, {active: [lock], ready: true});
  const r = locksOf(core, 'Nautilus').find(l => l.key === 'R');
  assert.equal(use(r), null);
  assert.equal(use({...r, airborneNow: true}), null);
  assert.equal(use({...r, airborneNow: false}).cleared.length, 1);
  const chain = locksOf(core, 'Urgot').find(l => l.kind === 'suppress');
  assert.equal(use({...chain, pulling: true}).held.length, 1);
  assert.equal(use({...chain, pulling: false}).held.length, 0);
  assert.equal(use({...chain, pulling: true}).cleared.length, 1);
});

test('khi đã có Thanh Tẩy, Đao được tính thêm một lượt trong trận nhưng không nêu lại cùng một lý do', async () => {
  const {counterLock, lockResponse} = await import('../defense.js');
  const quick = unit(core, 'Jinx', [saber]).fx[0].has;
  const summoner = unit(core, 'Jinx', ['Cleanse']).fx[0].has;
  const vi = locksOf(core, 'Vi').find(l => l.key === 'R');
  assert.equal(counterLock(core, quick, vi), false);
  assert.equal(lockResponse(core, quick, vi), 'before');
  assert.equal(lockResponse(core, quick, vi, summoner), null);
  assert.equal(lockResponse(core, quick, {...vi, approach: null}), null);
  assert.equal(lockResponse(core, quick, {kind: 'stun', w: 1}, summoner), null);
  assert.equal(lockResponse(core, quick, {kind: 'suppress', w: 1}, summoner), 'after');
});
