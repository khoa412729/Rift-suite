// Dọn một vòng rừng đầu trận: tướng nào cạn năng lượng nếu không lấy Bùa Xanh trước.
import test from 'node:test';
import assert from 'node:assert/strict';
import {loadData} from '../../app/build.mjs';
import {needsBlue} from '../clear.js';

const data = loadData(), core = {...data.core, builds: data.builds, meta: data.meta};
const with_ = (name, change) => ({...core, champions: {...core.champions, [name]: {...core.champions[name], ...change}}});

test('tướng không dùng năng lượng thì không bao giờ cần Bùa Xanh trước', () => {
  for (const n of ['Lee Sin', 'Viego', 'Zed', 'Shyvana', 'Riven']) assert.equal(needsBlue(core, n), false, n);
  assert.equal(needsBlue(core, null), false);
  assert.equal(needsBlue(core, 'Không có tướng này'), false);
});

test('chiêu tốn ít thì bắt đầu từ bùa nào cũng được, chiêu tốn nhiều thì cần Bùa Xanh', () => {
  for (const n of ['Master Yi', 'Vi', 'Xin Zhao', 'Warwick']) assert.equal(needsBlue(core, n), false, n);
  for (const n of ['Lillia', 'Kindred', 'Amumu', 'Brand', 'Jax']) assert.equal(needsBlue(core, n), true, n);
  assert.equal(needsBlue(core, 'Nidalee'), false, 'dạng báo dùng chiêu không tốn năng lượng');
});

test('kết luận đi theo dữ kiện: đổi mức tiêu hao, lượng năng lượng hay hồi chiêu thì kết luận đổi', () => {
  const q = core.champions.Lillia.Q, e = core.champions.Lillia.E, w = core.champions.Lillia.W, cheap = s => s.replace(/mp[\d.~]+/, 'mp10');
  assert.equal(needsBlue(with_('Lillia', {Q: cheap(q), W: cheap(w), E: cheap(e)}), 'Lillia'), false);
  assert.equal(needsBlue(with_('Vi', {Q: core.champions.Vi.Q.replace(/mp[\d.~]+/, 'mp120'), E: core.champions.Vi.E.replace(/mp[\d.~]+/, 'mp120')}), 'Vi'), true);
  assert.equal(needsBlue(with_('Amumu', {mana: '900~1300 15~25'}), 'Amumu'), false);
});

test('chỉ một nhóm nhỏ tướng đi rừng cần Bùa Xanh trước', () => {
  const junglers = Object.keys(data.builds).filter(n => data.builds[n].jungle), need = junglers.filter(n => needsBlue(core, n));
  assert.ok(need.length >= 4 && need.length <= junglers.length / 5, need.join(', '));
});

test('duyệt cấp 1–4 không dùng chiêu cuối chưa học hay nội tại như một nút bấm', () => {
  // Dùng một chiêu giả hồi nhanh, chỉ đổi năng lượng, cả hai trường hợp đều chưa thể học.
  for (const [n, c] of Object.entries(core.champions)) {
    if (!c.mana || c.R.includes('transform')) continue;
    const before = needsBlue(core, n);
    for (const key of ['R', 'P']) for (const mp of [10, 100]) {
      assert.equal(needsBlue(with_(n, {[key]: 'm10 cd5 mp' + mp}), n), before, n);
    }
  }
});

test('lượng hồi khi đi rừng, tác dụng và thời gian có bùa lấy từ bản đồ', () => {
  const {map} = core, buff = map.gains['Blue Buff'], change = patch => ({...core, map: {...map, gains: {...map.gains, 'Blue Buff': {...buff, ...patch}}}});
  const plenty = {...map.rules.smite, manaPerSecond: {jungleRiver: 100}};
  assert.equal(needsBlue(core, 'Lillia'), true);
  for (const c of [change({for: 0}), change({manaPerSecond: {flat: 0, maxPct: 0}}), {...core, map: {...map, rules: {...map.rules, smite: plenty}}}, {...core, map: null}]) {
    assert.equal(needsBlue(c, 'Lillia'), false);
  }
});

test('một chiêu đắt chỉ học ở cấp ba không tiêu năng lượng ở hai bãi đầu', () => {
  // Mỗi lần tốn 80, hồi sau 5 giây. Từ bãi ba đến Bùa Xanh chỉ tốn 6 × 80.
  // Từ bãi một phải có 12 × 80, vượt cả lượng ban đầu cộng hồi trong 60 giây.
  const c = with_('Lillia', {Q: 'm10 cd5 mp80', W: 'm10 cd5', E: 'm10 cd5'});
  const order = open => ({...c, builds: {...core.builds, Lillia: {jungle: {...core.builds.Lillia.jungle, open}}}});
  assert.equal(needsBlue(order('QWE'), 'Lillia'), true);
  assert.equal(needsBlue(order('WEQ'), 'Lillia'), false);
});

test('bậc hai dùng số thật, không áp giá cũ cho chiêu đã dán patch', async () => {
  const {clearCost} = await import('../clear.js');
  assert.deepEqual(clearCost(core, 'Skarner', 'Q', 2), {cost: 45, cd: 5.5});
  assert.deepEqual(clearCost(core, 'Amumu', 'W', 2), {cost: 11, cd: 1});
  assert.deepEqual(clearCost(core, 'Aurelion Sol', 'Q', 2), {cost: 24, cd: 1});
  assert.deepEqual(clearCost(with_('Skarner', {Q: 'm10 cd8 mp12'}), 'Skarner', 'Q', 2), {cost: 12, cd: 8});
  assert.equal(clearCost(core, 'Zed', 'Q', 1), null);
});

test('chỉ thay hồi chiêu bậc giữa thì chi phí và các bậc khác đứng yên', async () => {
  const {clearCost} = await import('../clear.js');
  const changed = structuredClone(core);
  const cd = changed.ranks.champions.Skarner.Q.castCdSec;
  cd[2] = 4.75;
  assert.deepEqual(clearCost(changed, 'Skarner', 'Q', 1), clearCost(core, 'Skarner', 'Q', 1));
  assert.deepEqual(clearCost(changed, 'Skarner', 'Q', 2), {cost: 45, cd: 4.75});
  cd[1] = 80;
  assert.deepEqual(clearCost(changed, 'Skarner', 'Q', 2), clearCost(core, 'Skarner', 'Q', 1));
});
