import test from 'node:test';
import assert from 'node:assert/strict';
import {loadData} from '../../app/build.mjs';
import {usualOf} from '../unit.js';
import {meet, edge, against} from '../meet.js';
import {role} from '../role.js';
import {lean} from '../team.js';
import {fightPlan, isThin} from '../fight.js';
import {gearPlan, gearShift} from '../gear.js';
import {revised} from '../revise.js';

const LANES = ['baron', 'jungle', 'mid', 'dragon', 'support'], data = loadData(), at = core => ({...core, builds: data.builds, meta: data.meta});
const old = at(data.core), big = (c, key, was, now) => { assert.ok(old.champions[c][key].split(' ').includes(was), `${c} ${key} ${old.champions[c][key]}`); return {key, was, now}; };
// Ba tướng (Caitlyn có mặt trong những trận mẫu của Lab) và một món bị chỉnh rất mạnh, để kết luận nào lây sang tướng khác thì lộ ra ngay.
const ITEM = 'Stormsurge', TOUCHED = ['Fizz', 'Malphite', 'Caitlyn'];
const list = {champions: [
  {name: 'Fizz', facts: [big('Fizz', 'R', 'cd85~55', 'cd30~20'), big('Fizz', 'E', 'm80~290+80ap', 'm800~2900+80ap')]},
  {name: 'Malphite', facts: [{key: 'armor', was: old.champions.Malphite.base.split(' ')[2], now: '10~20'}, {key: 'hp', was: old.champions.Malphite.base.split(' ')[0], now: '300~900'}]},
  {name: 'Caitlyn', facts: [big('Caitlyn', 'Q', 'cd9~6', 'cd2~1'), big('Caitlyn', 'Q', 'p50~200+125~185ad', 'p500~2000+125~185ad')]},
], items: [{name: ITEM, facts: [{key: '', was: old.items[ITEM].split(' ').find(t => t.startsWith('ap')), now: 'ap400'}]}]};
const next = revised(old, list), names = Object.keys(old.champions), lanesOf = n => Object.keys(data.builds[n]);
/** Tướng không bị chỉnh, kể cả trong bộ trang bị thường dùng. */
const clean = n => !TOUCHED.includes(n) && lanesOf(n).every(l => !usualOf(old, n, l).items.includes(ITEM)), same = names.filter(clean);
const dice = (seed => () => (seed = seed * 16807 % 2147483647) / 2147483647)(5), any = l => l[Math.floor(dice() * l.length)];
const team = (used, pool) => Object.fromEntries(LANES.map(l => { const n = any(pool.filter(n => data.builds[n][l] && !used.has(n))); used.add(n); return [l, n]; }));

test('tướng bị chỉnh thì kết luận đổi theo', () => {
  assert.ok(role(next, 'Fizz', 'mid').burst > role(old, 'Fizz', 'mid').burst);
  assert.ok(role(next, 'Malphite', 'baron').tough < role(old, 'Malphite', 'baron').tough);
  assert.notDeepEqual(meet(next, 'Malphite', 'Zed'), meet(old, 'Malphite', 'Zed'));
});

test('tướng không bị chỉnh thì mọi kết luận giữ nguyên', () => {
  for (const n of same) for (const l of lanesOf(n)) { assert.deepEqual(role(next, n, l), role(old, n, l)); assert.equal(isThin(next, n, l), isThin(old, n, l), n); }
  for (let i = 0; i < 1500; i++) { const [a, b] = [any(same), any(same)]; assert.equal(edge(next, a, b), edge(old, a, b), `${a} ${b}`); }
  for (let i = 0; i < 150; i++) {
    const me = any(same), foes = Object.entries(team(new Set([me]), same)).map(([l, name]) => ({name, near: l === 'mid' ? 1.5 : 1}));
    assert.deepEqual(against(next, me, foes), against(old, me, foes), me);
    const l = foes.map((f, k) => role(old, f.name, LANES[k]));
    assert.deepEqual(lean(next, l), lean(old, l));
  }
});

test('Yi: đội hình không có tướng bị chỉnh thì cách đánh và trang bị giữ nguyên', () => {
  const base = {...usualOf(old, 'Master Yi', 'jungle'), pool: data.builds['Master Yi'].jungle.pool?.filter(n => n !== ITEM)};
  for (let i = 0; i < 6; i++) {
    const used = new Set(['Master Yi']), full = team(used, same), enemies = i % 2 ? full : {...full, mid: null}, allies = team(used, same), draft = {me: 'Master Yi', lane: 'jungle', enemies, allies: {...allies, jungle: null}};
    assert.deepEqual(gearPlan(next, draft, base), gearPlan(old, draft, base));
    assert.deepEqual(gearShift(next, draft, base.items), gearShift(old, draft, base.items));
    assert.deepEqual(fightPlan(next, draft), fightPlan(old, draft));
  }
});
