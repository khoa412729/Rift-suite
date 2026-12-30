import test from 'node:test';
import assert from 'node:assert/strict';
import {loadData} from '../../app/build.mjs';
import {unit} from '../unit.js';
import {grind, strike} from '../score.js';
import {amounts} from '../role.js';
import {gift} from '../aid.js';

const data = loadData(), core = {...data.core, builds: data.builds, meta: data.meta};
const dummy = {hp: 3100, armor: 100, mr: 0, sum: () => 0};
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, `${a} khác ${b}`);

// Riot 7.3 và ảnh 11/12. Giữ giả định 80% giao tranh có địch trong phạm vi, không mô phỏng vị trí.
const item = 'Abyssal Mask', gain = 1 + 0.8 * 0.12;
test('Mặt Nạ Vực Thẳm tăng sát thương phép lên tướng kể cả khi kháng phép bằng 0', () => {
  const worn = unit(core, 'Ahri', [item]), off = unit(core, 'Ahri', [item], ['mamp']);
  assert.equal(worn.fx[0].range, 650);
  assert.equal(worn.sum('mamp'), 12);
  for (const mr of [0, 100, 300]) {
    const y = {...dummy, mr}, a = strike(core, worn, y), b = strike(core, off, y);
    assert.ok(b.m > 0 && b.p > 0 && b.t > 0);
    close(a.m / b.m, gain);
    close(a.p, b.p);
    close(a.t, b.t);
    close(grind(core, worn, y), grind(core, off, y));
  }
});

test('hào quang giúp đồng đội đánh cùng địch và không cộng hai lần nếu cả hai người cùng có', () => {
  const part = gift(core, unit(core, 'Garen', [item]));
  assert.ok(part.includes('mamp12'));
  const hit = parts => strike(core, unit(core, 'Annie', parts), dummy).m;
  close(hit([`=${part}`]) / hit([]), gain);
  close(hit([item, `=${part}`]), hit([item]));
  close(hit([`=${part}`, '=mamp8']), hit([`=${part}`]));
  assert.ok(!gift(core, unit(core, 'Garen', [item], ['mamp'])).includes('mamp'));
});

test('mức dồn sát thương và giao tranh cùng hưởng hào quang, độ bền không đổi', () => {
  const amount = text => {
    const mid = {...core.builds.Annie.mid, items: [text]};
    const c = {...core, builds: {...core.builds, Annie: {mid}}};
    return amounts(c, 'Annie', 'mid');
  };
  const normal = amount('=mr45'), worn = amount('=mr45 mamp12');
  assert.ok(worn.harm > normal.harm && worn.burst > normal.burst);
  close(worn.tough, normal.tough);
});
