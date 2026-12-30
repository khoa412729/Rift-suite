import test from 'node:test';
import assert from 'node:assert/strict';
import {loadData} from '../../app/build.mjs';
import {activeStats, unit} from '../unit.js';
import {strike, grind} from '../score.js';
import {damageOf} from '../fight.js';
import {measure} from '../measure.js';
import {amounts} from '../role.js';

const data = loadData(), core = {...data.core, builds: data.builds, meta: data.meta};
const target = {hp: 3000, armor: 0, mr: 0, sum: () => 0};
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, `${a} khác ${b}`);
function edit(name, update) {
  return {...core, yard: core, champions: {...core.champions, [name]: {...core.champions[name], ...update}}};
}
const sample = R => edit('Jinx', {P: '', Q: '', W: '', E: '', R});

test('tăng sức mạnh công kích có thời hạn phải đổi cả đòn đánh và sát thương theo sức mạnh công kích', () => {
  const test = (R, Q = '') => {
    const c = edit('Jinx', {P: '', Q, W: '', E: '', R}), u = unit(c, 'Jinx', ['=ad50']);
    const {ad, bad} = u, hit = strike(c, u, target), long = grind(c, u, target);
    close(u.ad, ad); close(u.bad, bad);
    return {raw: ad, full: hit.p, hits: hit.hits, spell: hit.p - hit.hits, magic: hit.m, long};
  };
  const one = test(''), up = test('adp50 for10 cd60'), short = test('adp50 for2 cd60');
  close(up.raw, one.raw);
  close(up.hits / one.hits, 1 + 0.5 * 0.7);
  close(short.hits / one.hits, 1 + 0.5 * 2 / 8);
  close(up.long / one.long, 1 + 0.5 * 10 / 30);
  close(test('adp50 for10 cd60', 'p100ad').spell / test('', 'p100ad').spell, 1 + 0.5 * 0.7);
  close(test('adp50 for10 cd60', 'p100bad').spell / test('', 'p100bad').spell, 1 + 0.5 * 0.7 * one.raw / 50);
  close(test('adp50 for10 cd60', 'm100').magic, test('', 'm100').magic);
});

test('không xem sức mạnh trao cho đồng đội hay phần chưa rõ thời gian nhận là tăng thường trực', () => {
  const hit = c => strike(c, unit(c, 'Jinx', []), target).p;
  for (const r of ['adp50 ally for10', 'adp50 cond for10', 'adp50']) close(hit(sample(r)), hit(sample('')));
});

test('đổi duy nhất mức tăng phần trăm của chiêu thì cả giao tranh, so kèo và xếp vai phải có phản ứng', () => {
  for (const name of ['Aatrox', 'Riven']) {
    const other = edit(name, {R: core.champions[name].R.replace(/adp[\d.~]+/, 'adp0')});
    for (const lane of Object.keys(data.builds[name])) {
      const a = amounts(core, name, lane), b = amounts(other, name, lane);
      assert.ok(a.harm > b.harm && a.burst > b.burst && a.grind > b.grind, `${name} ${lane}`);
      assert.ok(damageOf(core, name, lane) > damageOf(other, name, lane), name);
      assert.ok(measure(core, name, lane).deal.p > measure(other, name, lane).deal.p, name);
      close(a.tough, b.tough);
    }
  }
});

test('tăng công hoặc phép có thời hạn dùng chỉ số trước khi bật và chỉ nhân hệ số trang bị một lần', () => {
  const profile = (R, parts = []) => {
    const c = edit('Jinx', {P: '', Q: 'm100ap', W: '', E: '', R});
    const u = unit(c, 'Jinx', parts), v = activeStats(c, u);
    return {u, v, hit: strike(c, u, target)};
  };
  const items = ['=ad100 adp10 ap50 ap20% hp500'], base = profile('', items);
  const flat = profile('ad40 ap30 for10 cd60', items), brief = profile('ad10bhp ap10bad for2 cd60', items);
  close(flat.u.ad, base.u.ad); close(flat.u.ap, base.u.ap);
  close(flat.v.ad - flat.u.ad, 40 * 1.1 * 0.7);
  close(flat.v.bad - flat.u.bad, flat.v.ad - flat.u.ad);
  close(flat.v.ap - flat.u.ap, 30 * 1.2 * 0.7);
  close(flat.hit.p / base.hit.p, flat.v.ad / base.u.ad);
  close(flat.hit.m / base.hit.m, flat.v.ap / base.u.ap);
  close(brief.v.ad - brief.u.ad, 50 * 1.1 * 2 / 8);
  close(brief.v.ap - brief.u.ap, base.u.bad * 0.1 * 1.2 * 2 / 8);
  for (const r of ['ad30 ally for3', 'ap40 cond for3', 'ad40 ap40', 'n:ad20 for10', 'ap20% for4']) {
    const {v} = profile(r, items);
    close(v.ap, base.u.ap); close(v.ad, base.u.ad);
  }
});

test('ảnh chiêu cuối tăng công hoặc phép được dùng trong giao tranh chứ không trở thành chỉ số thường trực', () => {
  // Hàng 0280, 1042–1043, 1299, 1525 và 1561 của 7.3h.
  const check = (name, expected, key = 'ad') => {
    const u = unit(core, name, ['=ad100 hp400']), v = activeStats(core, u);
    close(v[key] - u[key], expected);
    const other = edit(name, {R: core.champions[name].R.replace(new RegExp(`\\b${key}\\S+`), '')});
    const baseline = unit(other, name, ['=ad100 hp400']);
    close(u[key], baseline[key]);
    assert.ok(damageOf(core, name) > damageOf(other, name), name);
    assert.ok(measure(core, name).deal.all > measure(other, name).deal.all, name);
  };
  check('Vayne', 50 * 0.7);
  check('Twitch', 45 * 0.7);
  check('Dr. Mundo', 400 * 0.055 * 0.7);
  check('Olaf', (15 + 100 * 0.20) * 4 / 8);
  check('Singed', 55 * 0.7, 'ap');
});
