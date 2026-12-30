import test from 'node:test';
import assert from 'node:assert/strict';
import {loadData} from '../../app/build.mjs';
import {kitOf, unit} from '../unit.js';
import {amounts} from '../role.js';
import {grind, strike} from '../score.js';

const data = loadData(), core = {...data.core, builds: data.builds, meta: data.meta};
const dummy = {hp: 3000, armor: 100, mr: 100, sum: () => 0}, bare = {...dummy, armor: 0};
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, `${a} khác ${b}`);
function edit(name, key, text) {
  return {...core, yard: core, champions: {...core.champions, [name]: {...core.champions[name], [key]: text}}};
}

// Ghi chép ảnh 7.3h, hàng 0247, 1082 và 0071. Đây là nội tại, không nhân với thời gian bật chiêu.
test('xuyên giáp thường trực tác động lên sát thương vật lý, kể cả khi đánh mục tiêu lớn', () => {
  for (const [name, key, min, max] of [['Darius', 'E', 15, 36], ['Pantheon', 'R', 10, 30], ['Ambessa', 'R', 10, 30]]) {
    const e = kitOf(core, name).find(k => k.key === key).f.effects.pen?.[0];
    assert.deepEqual(e?.when, ['perm'], name);
    assert.deepEqual(e.terms[0].v, [min, max], name);
    const other = edit(name, key, core.champions[name][key].replace(/perm:pen[\d.~]+/, ''));
    const x = unit(core, name, []), y = unit(other, name, []);
    const used = strike(core, x, dummy), lost = strike(other, y, dummy);
    close(used.p / lost.p, 200 / (200 - (min + max) / 2));
    close(used.m, lost.m);
    close(used.t, lost.t);
    close(strike(core, x, bare).p, strike(other, y, bare).p);
    assert.ok(grind(core, x, dummy) > grind(other, y, dummy), name);
    for (const lane of Object.keys(data.builds[name])) {
      const a = amounts(core, name, lane), b = amounts(other, name, lane);
      assert.ok(a.harm > b.harm && a.burst > b.burst && a.grind > b.grind, `${name} ${lane}`);
      close(a.tough, b.tough);
    }
  }
});

test('mỗi nguồn xuyên phần trăm tác động lên phần còn lại, sau đó mới trừ số điểm cố định', () => {
  const hit = (parts, drop) => strike(core, unit(core, 'Pantheon', parts, drop), dummy);
  const normal = hit([]), armed = hit(['=pen30 flatpen10']);
  close(normal.p / armed.p, (100 + 100 * 0.8 * 0.7 - 10) / (100 + 100 * 0.8));
  close(hit(['=pen30'], ['pen']).p, normal.p);
  close(hit(['=pen30%', '=flatpen10']).p, armed.p);
  close(hit(['=flatpen10', '=pen30']).p, armed.p);
  close(hit(['=mpen10', '=mpen30%']).m / normal.m, 200 / (100 + 100 * 0.9 * 0.7));
  close(hit(['=mpen10', '=mpen30%']).p, normal.p);
  close(armed.m, normal.m);
});

test('xuyên giáp của chiêu chưa rõ điều kiện không tự biến thành nội tại', () => {
  const plain = edit('Pantheon', 'R', 'm300'), active = edit('Pantheon', 'R', 'm300 pen30');
  const hit = c => strike(c, unit(c, 'Pantheon', []), dummy);
  close(hit(plain).p, hit(active).p);
});
