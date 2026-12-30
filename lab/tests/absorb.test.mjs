import test from 'node:test';
import assert from 'node:assert/strict';
import {loadData} from '../../app/build.mjs';
import {kitOf, unit} from '../unit.js';
import {strike} from '../score.js';

const {core} = loadData(), dummy = {hp: 3000, mr: 100, armor: 100, sum: () => 0};
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, `${a} khác ${b}`);
const hit = (name, parts = [], y = dummy) => strike(core, unit(core, name, parts), y);

test('hồi từ sát thương kỹ năng không hút máu từ đòn đánh hay hiệu ứng kèm đòn đánh', () => {
  // Ảnh Ambessa 7.3h, hàng 0074. Tính trung bình hai đầu. Nội tại của chiêu cuối không chờ kích hoạt.
  const f = kitOf(core, 'Ambessa').at(-1).f;
  assert.deepEqual(f.effects.spellvamp?.[0].terms[0].v, [12.5, 17.5]);
  for (const [name, fraction] of [['Morgana', 0.2], ['Ambessa', 0.15]]) {
    const normal = hit(name), faster = hit(name, ['=as120 a:m50']);
    assert.ok(normal.heal > 0 && faster.hits > normal.hits, name);
    close(normal.heal, (normal.p + normal.m - normal.hits) * fraction);
    close(normal.heal, faster.heal);
    // Ambessa đã xuyên 20% giáp ở bậc giữa. Bỏ 100 giáp chỉ bỏ 80 điểm có hiệu lực.
    const exposed = hit(name, [], {...dummy, armor: 0, mr: 0});
    close(exposed.heal, normal.heal * (name === 'Ambessa' ? 1.8 : 2));
    close(exposed.heal, (exposed.p + exposed.m - exposed.hits) * fraction);
  }
});

test('hút máu vật lý tính cả đòn đánh và kỹ năng vật lý, không tính sát thương phép', () => {
  // Nasus, Riot 7.0c. Mô hình giữa trận dùng trung bình hai đầu 6% và 24%.
  const normal = hit('Nasus'), extra = hit('Nasus', ['=a:m100']);
  assert.ok(extra.m > normal.m && normal.hits > 0);
  // Chiêu 1 Nasus là đòn đánh cường hóa. Thêm chiêu vật lý độc lập để thử nhánh ngoài đòn đánh.
  const c = {...core, champions: {Nasus: {...core.champions.Nasus, W: 'p100 cd8'}}};
  const more = strike(c, unit(c, 'Nasus', []), dummy);
  assert.ok(more.p > more.hits);
  close(more.heal - normal.heal, (more.p - normal.p) * 0.15);
  close(normal.heal, normal.p * 0.15);
  close(extra.heal, normal.heal);
});

const solo = (name, spells, parts = [], y = dummy) => {
  const c = {...core, champions: {[name]: {...core.champions[name], P: '', Q: '', W: '', E: '', R: '', ...spells}}};
  return strike(c, unit(c, name, parts), y);
};

test('chiêu 2 Fiddlesticks hồi từ sát thương trước kháng phép và có thể bị ngắt khi đang vận', () => {
  const {W} = core.champions.Fiddlesticks;
  const channel = (mr, hp, ap) => solo('Fiddlesticks', {W}, ['=ap' + ap], {...dummy, mr, hp});
  for (const hp of [1000, 3000, 6000]) for (const ap of [0, 300]) {
    const soft = channel(0, hp, ap), hard = channel(100, hp, ap);
    close(soft.m, hard.m * 2);
    close(soft.heal, .475 * soft.m);
    close(hard.heal, soft.heal);
    close(hard.held, hard.heal);
  }
});

test('tách thời gian vận chiêu cuối Fiddlesticks khỏi năm giây gây sát thương sau khi dịch chuyển', () => {
  const {R} = core.champions.Fiddlesticks;
  const usual = solo('Fiddlesticks', {}), ult = solo('Fiddlesticks', {R});
  close(ult.p, usual.p * (8 - 1.5) / 8);
  close(ult.m, solo('Fiddlesticks', {R: 'm30~70+10ap*20 r800'}).m);
});

test('chiêu 3 Aatrox hồi thường trực lên tướng, đổi mức khi bật chiêu cuối, không nhân hai lần', () => {
  const {E, R} = core.champions.Aatrox;
  const normal = solo('Aatrox', {E});
  close(normal.heal, normal.p * .22);
  const full = solo('Aatrox', {E, R});
  close(full.heal, full.p * (.22 * .3 + .345 * .7));
  const other = solo('Aatrox', {R}, ['=lifesteal10']);
  close(other.heal, other.hits * .1 * (1 + .35 * .7));
  const burn = solo('Aatrox', {E}, ['=s:m100']);
  assert.ok(burn.m > 0);
  close(burn.heal, normal.heal);
});
