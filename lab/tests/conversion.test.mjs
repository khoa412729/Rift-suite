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
