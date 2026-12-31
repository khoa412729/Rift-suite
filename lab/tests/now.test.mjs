import test from 'node:test';
import assert from 'node:assert/strict';
import {loadData} from '../../app/build.mjs';
import {leavePlan, openPlan, pressPlan, shieldPlan} from '../now.js';

const data = loadData(), core = {...data.core, builds: data.builds, meta: data.meta};
const US = {baron: 'Ornn', jungle: 'Vi', dragon: 'Jinx', support: 'Lulu'}, SOFT = {baron: 'Garen', jungle: 'Lee Sin', mid: 'Annie', dragon: 'Ashe', support: 'Soraka'}, WALL = {baron: 'Dr. Mundo', jungle: 'Sion', mid: 'Galio', dragon: "Cho'Gath", support: 'Braum'};
const draft = (me, enemies, more = {}) => ({me, lane: 'mid', allies: US, enemies, ...more});

test('đang mạnh với tướng gây sát thương đều từ xa: bắt ai, bằng chiêu nào, giữ chiêu nào để thoát', () => {
  const p = pressPlan(core, draft('Akshan', SOFT));
  assert.deepEqual([p.shoot, p.thin, p.tool, p.away, p.fed], [true, true, 'Q', 'E', false]);
  assert.ok(['Annie', 'Ashe', 'Soraka'].includes(p.target), p.target);
  assert.equal(pressPlan(core, draft('Akshan', WALL)).thin, false);
  assert.equal(pressPlan(core, draft('Akshan', SOFT, {strong: [p.target]})).fed, true);
  assert.ok(pressPlan(core, draft('Ahri', SOFT)).cast, 'dồn chiêu từ xa vẫn theo cách cũ');
});
test('hỗ trợ đỡ đòn đang mạnh trước đội toàn tướng chống chịu cao: không có ai để bắt, có người cần giữ', () => {
  const at = {me: 'Alistar', lane: 'support', allies: {baron: 'Ornn', jungle: 'Vi', mid: 'Orianna', dragon: 'Jinx'}}, p = pressPlan(core, {...at, enemies: WALL});
  assert.equal(p.aid, true); assert.equal(p.wall, true); assert.equal(p.behind, null); assert.equal(p.ward, 'Jinx');
  assert.equal(pressPlan(core, {...at, enemies: SOFT}).wall, false);
});
test('hỗ trợ đỡ đòn: hai chiêu khống chế chia cho từng người áp sát, không hứa một chiêu cho hai người', () => {
  const at = {me: 'Alistar', lane: 'support', allies: {baron: 'Ornn', jungle: 'Vi', mid: 'Orianna', dragon: 'Jinx'}}, use = (enemies, foe) => { const {use, taken} = shieldPlan(core, {...at, enemies}, foe); return {use, taken}; };
  const two = {baron: 'Garen', jungle: 'Lee Sin', mid: 'Ahri', dragon: "Kai'Sa", support: 'Katarina'}, one = {...two, support: 'Nami'}, halt = {...one, support: 'Samira'};
  assert.deepEqual(use(one, 'Lee Sin'), {use: ['Q', 'W'], taken: []});
  assert.deepEqual(use(two, 'Katarina').use, ['Q']); assert.deepEqual(use(two, 'Lee Sin').use, ['W']);
  assert.deepEqual(use(halt, 'Lee Sin').use, ['Q'], 'W dành để ngắt chiêu cuối của Samira');
  const three = use({baron: 'Camille', jungle: 'Lee Sin', mid: 'Katarina', dragon: 'Ashe', support: 'Soraka'}, 'Lee Sin');
  assert.ok(three.use.length ? !three.taken.length : three.taken.length === 2, JSON.stringify(three));
});
test('hỗ trợ đỡ đòn: người khác đang giữ hai chiêu khống chế thì nêu tên họ, chỉ bắt mục tiêu mỏng khi họ không ở gần', () => {
  const at = {me: 'Alistar', lane: 'support', allies: {baron: 'Ornn', jungle: 'Vi', mid: 'Orianna', dragon: 'Jinx'}}, enemies = {baron: 'Garen', jungle: 'Lee Sin', mid: 'Annie', dragon: 'Ashe', support: 'Soraka'};
  assert.deepEqual(shieldPlan(core, {...at, enemies}, 'Soraka').held, ['Lee Sin']); assert.deepEqual(shieldPlan(core, {...at, enemies}, 'Lee Sin').held, []);
  assert.deepEqual(shieldPlan(core, {...at, enemies: {...enemies, jungle: 'Amumu', dragon: 'Samira'}}, 'Soraka').held, ['Samira'], 'chiêu để dành ngắt cũng tính');
  assert.ok(pressPlan(core, {...at, enemies}).held.includes('Lee Sin'));
});

test('rút lui: lướt bằng nội tại sau khi ra chiêu, không dùng chiêu đưa mình tới phía địch để giữ chân người đuổi theo', () => {
  const at = {lane: 'baron', allies: {dragon: 'Jinx'}, enemies: {baron: 'Garen', jungle: 'Lee Sin', mid: 'Ahri', dragon: "Kai'Sa", support: 'Nami'}}, p = leavePlan(core, {...at, me: 'Ambessa'});
  assert.deepEqual(p.run, {key: 'E', fast: false, flow: true, drag: true}); assert.equal(p.stop, null); assert.equal(p.answer.key, 'W');
});
test('người mở giao tranh trước tướng địch đang mạnh: giữ lượt khống chế nào để ngắt, hay lúc nào khống chế không có tác dụng', () => {
  const at = {me: 'Amumu', lane: 'jungle', allies: {baron: 'Ornn', mid: 'Orianna', dragon: 'Jinx', support: 'Lulu'}}, plan = (enemies, foe, more = {}) => openPlan(core, {...at, ...more, enemies: {...SOFT, ...enemies}}, foe);
  const kat = plan({mid: 'Katarina'}, 'Katarina'); assert.deepEqual([kat.halt.key, kat.halt.who], ['R', 'Katarina']); assert.equal(plan({mid: 'Katarina'}, 'Ashe').halt, null);
  assert.equal(plan({jungle: 'Olaf'}, 'Olaf').bar.key, 'R'); assert.equal(plan({}, 'Annie').bar, null);
  assert.equal(openPlan(core, draft('Ahri', SOFT), 'Annie'), null, 'không phải người mở giao tranh');
});
test('rút khi kém người: chiêu tăng tốc dùng được cho đồng đội thì cũng dùng cho chính mình, khống chế tích sẵn dành cho người đuổi theo', () => {
  const at = me => leavePlan(core, {me, lane: 'mid', allies: {}, enemies: SOFT});
  assert.deepEqual([at('Annie').run, at('Annie').stop.key, at('Annie').stop.kind, Boolean(at('Annie').stop.load)], [{key: 'E', fast: true}, 'Q', 'stun', true]);
  assert.equal(at('Karma').run.key, 'E');
});
test('khống chế tích sẵn trước tướng địch đang mạnh: lúc nào không có tác dụng, giữ lượt nào để ngắt', () => {
  const plan = (enemies, foe) => openPlan(core, draft('Annie', {...SOFT, mid: 'Orianna', ...enemies}), foe);
  assert.equal(plan({jungle: 'Olaf'}, 'Olaf').bar.key, 'R'); assert.deepEqual([plan({mid: 'Katarina'}, 'Katarina').halt.by, plan({mid: 'Katarina'}, 'Katarina').halt.kind], ['R', 'knockup']);
});
test('phải đứng vận chiêu chính và có chiêu giữ mục tiêu: lúc nào khống chế không có tác dụng, giữ chiêu cuối để ngắt ai', () => {
  const plan = (enemies, foe) => openPlan(core, draft('Aurelion Sol', {...SOFT, mid: 'Orianna', ...enemies}), foe);
  const o = plan({jungle: 'Olaf'}, 'Olaf'); assert.deepEqual([o.pin.key, o.bar.key, o.halt], ['E', 'R', null]);
  const k = plan({mid: 'Katarina'}, 'Katarina'); assert.deepEqual([k.halt.by, k.halt.key, k.halt.bow], ['R', 'R', true]); assert.equal(plan({}, 'Orianna').bar, null);
});
