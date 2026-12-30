import test from 'node:test';
import assert from 'node:assert/strict';
import {loadData} from '../../app/build.mjs';
import {unit} from '../unit.js';
import {strike, teamOf, effort} from '../score.js';

const {core} = loadData(), close = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, `${a} khác ${b}`);

// Tách đòn đánh khỏi chiêu, không giáp, không bị giảm tốc đánh. Ảnh trang bị ngày 11/12/2026:
// Vô Cực Kiếm cho 25% cơ hội, nâng sát thương đòn chí mạng từ 200% lên 230%.
const dummy = {hp: 2000, mr: 0, armor: 0, sum: () => 0};
function hits(parts) {
  const only = {...core, champions: {Jinx: {base: core.champions.Jinx.base, P: '', Q: '', W: '', E: '', R: ''}}};
  return strike(only, unit(only, 'Jinx', parts), dummy).hits;
}
test('Vô Cực Kiếm không cộng phần sát thương chí mạng vào xác suất', () => {
  const normal = hits(['=ad75']), crit = hits(['Infinity Edge']);
  close(crit / normal, 0.75 + 0.25 * 2.3);
  close(hits(['Infinity Edge', '=crit100']) / normal, 2.3);
});
test('cùng xác suất, đổi riêng sát thương chí mạng chỉ làm đổi phần đòn chí mạng', () => {
  close(hits(['=crit25 critdmg10']) / hits([]), 0.75 + 0.25 * 2.1);
  close(hits(['=critdmg10']), hits([]));
});
test('Mũi Tên Yun Tal ở mức cộng dồn tối đa cho thêm 25% tỉ lệ chí mạng', () => {
  close(hits(['Yun Tal Wildarrows']) / hits(['=ad50 as35 as35']), 1.25);
  close(hits(['Yun Tal Wildarrows', 'Infinity Edge']) / hits(['=ad125 as35 as35']), 0.5 + 0.5 * 2.3);
});

test('Giáp Cốt chỉ có ba lần chặn trong một giao tranh ngắn', () => {
  // Ảnh 10/12/2026: ba lần chặn 30–60 mỗi lần, hồi sau 40 giây. Khi trúng đủ ba đòn thì bằng một lá chắn 90–180.
  const {builds, meta} = loadData(), source = {...core, builds, meta}, team = teamOf(source, 'Garen', {mid: 'Annie', dragon: 'Ezreal'});
  const live = item => effort(source, {...unit(source, 'Garen', [item]), met: new Map()}, team, true).real;
  close(live('Bone Plating'), live('=shieldL90~180'));
  assert.ok(live('Bone Plating') > live('=shieldL30~60'));
});

test('ép tốc đánh cố định vẫn chuyển phần tốc đánh nhận thêm và tỉ lệ chí mạng thành công', () => {
  const base = unit(core, 'Jhin', []), more = unit(core, 'Jhin', ['=as40 crit25']);
  close(base.as, more.as);
  close(more.ad - base.ad, base.base * (0.4 * 0.30 + 0.25 * 0.40));
  close(base.ad, base.base * (1 + (1 + 14 * 0.66) * 0.03));
  close(unit(core, 'Jhin', ['=crit150']).ad, unit(core, 'Jhin', ['=crit100']).ad);
  const faster = unit(core, 'Jinx', ['=as40 crit25']);
  assert.ok(faster.as > unit(core, 'Jinx', []).as);
  close(faster.ad, faster.base);
});

test('sau ba phát thường là một phát chắc chắn chí mạng rồi nạp đạn', () => {
  const only = {...core, champions: {Jhin: {base: core.champions.Jhin.base, P: 'slowatk lastcrit4 reload2.5 critpower85', Q: '', W: '', E: '', R: ''}}};
  const hit = crit => strike(only, unit(only, 'Jhin', ['=crit' + crit]), dummy).hits;
  const base = unit(only, 'Jhin', []), rounds = 8 * 0.8 / (3 / base.as + 2.5);
  close(hit(0), base.ad * rounds * (3 + 2 * 0.85));
  close(hit(100), base.ad * rounds * 4 * 2 * 0.85);
  close(hit(50), (hit(0) + hit(100)) / 2);
});

test('chiêu chặn đòn đánh của chính mình thì không thể đánh thường suốt thời gian đó', () => {
  // Đổi một cờ, giữ sát thương và thời lượng. Chiêu lan sát thương thông thường không chặn đánh.
  const run = R => {
    const c = {...core, champions: {Jinx: {base: core.champions.Jinx.base, P: '', Q: '', W: '', E: '', R}}};
    return strike(c, unit(c, 'Jinx', []), dummy);
  };
  const free = run('m100 over4'), held = run('m100 over4 noaa');
  close(free.hits, run('m100').hits);
  close(held.hits, free.hits / 2);
  close(held.m, free.m);
  close(run('m100 over10 noaa').hits, 0);
});
