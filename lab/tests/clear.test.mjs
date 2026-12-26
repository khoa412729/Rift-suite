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
