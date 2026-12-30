import test from 'node:test';
import assert from 'node:assert/strict';
import {loadData} from '../../app/build.mjs';
import {unit} from '../unit.js';
import {strike, teamOf, effort} from '../score.js';

const {core} = loadData(), close = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, `${a} khác ${b}`);

// Tách đòn đánh khỏi chiêu, không giáp, không bị giảm tốc đánh. Ảnh trang bị ngày 11/12/2026:
// Vô Cực Kiếm cho 25% cơ hội, nâng sát thương đòn chí mạng từ 200% lên 230%.
const dummy = {hp: 2000, mr: 0, armor: 0, sum: () => 0};
function hits(parts, state) {
  const only = {...core, champions: {Jinx: {base: core.champions.Jinx.base, P: '', Q: '', W: '', E: '', R: ''}}};
  return strike(only, unit(only, 'Jinx', parts, null, state), dummy).hits;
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
  // Ghi rõ tình huống của đề. Đánh xa cần 125 lần để đủ 25%, đợt tăng tốc vừa kích hoạt.
  const full = {permanentHits: 125, flurryElapsed: 0};
  close(hits(['Yun Tal Wildarrows']) / hits(['=ad50 as35']), 1);
  close(hits(['Yun Tal Wildarrows'], {permanentHits: 124}) / hits(['=ad50 as35']), 1.248);
  close(hits(['Yun Tal Wildarrows'], full) / hits(['=ad50 as35 as35']), 1.25);
  close(hits(['Yun Tal Wildarrows', 'Infinity Edge'], full) / hits(['=ad125 as35 as35']), 0.5 + 0.5 * 2.3);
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

test('loạt đạn thay đòn thường cũng kích hiệu ứng theo đòn với đúng tỉ lệ', () => {
  // Dùng chiêu giả bắn 12 viên trong 4 giây. Trong 8 giây không thể có hơn hai loạt.
  const shots = (ratio, parts = [], P = '') => {
    const champ = {base: core.champions.Urgot.base, P, Q: '', W: 'p10*12 noaa onhitx' + ratio + ' over4 aimed cd2', E: '', R: ''};
    const c = {...core, champions: {Urgot: champ}};
    return strike(c, unit(c, 'Urgot', parts), dummy);
  };
  const empty = shots(70), many = shots(70, ['=a:m10']), less = shots(35, ['=a:m10']);
  assert.ok(empty.p > 0 && empty.p <= 24 * 10);
  close(many.p, empty.p);
  close(less.p, empty.p);
  close(many.m, empty.p * 0.7);
  close(less.m, many.m / 2);
  close(shots(70, ['=2:m10']).m, many.m / 2);
  // Tối đa 5 lần mở cửa sổ trong 8 giây, không tính mỗi viên là một lần.
  close(shots(70, ['=o:m10 cleave cd1.75']).m, 5 * 10 * 0.7);
  close(shots(35, ['=o:m10 cleave cd1.75']).m, 5 * 10 * 0.35);
  close(shots(70, ['=as100 crit100']).p, empty.p);
  const withLegs = shots(70, [], '2:p100 legs6 legcd15');
  close(withLegs.p - empty.p, 6 * 100);
});

test('chiêu 2 của Urgot vẫn kích hoạt nội tại khi không có đòn đánh thường', () => {
  const u = core.champions.Urgot;
  const p = P => {
    const c = {...core, champions: {Urgot: {...u, P}}};
    return strike(c, unit(c, 'Urgot', ['=haste60']), dummy).p;
  };
  assert.ok(p(u.P) > p(''));
});

test('giảm sát thương trang bị không biến khống chế cần kết liễu thành cách mở giao tranh', async () => {
  const {amounts} = await import('../role.js');
  const d = loadData(), book = {...d.core, builds:d.builds, meta:d.meta};
  const measure = R => amounts({...book, champions:{...book.champions, Urgot:{...book.champions.Urgot,R}}}, 'Urgot','baron').open;
  const f = book.champions.Urgot.R;
  close(measure(f), measure(''));
  assert.ok(measure(f.replace(' cond','')) > measure(f));
});
