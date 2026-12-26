// Vòng dọn rừng đầu trận: bắt đầu từ Bùa Đỏ thì có cạn năng lượng trước khi lấy được Bùa Xanh không.
import {manaOf} from './read.js';
import {kitOf, known, once} from './unit.js';

// Nửa vòng rừng là ba bãi quái của một phía. Người dọn nhanh nhất mất chừng 35 giây cho nửa vòng; ở đây tính 45 giây, với một chiêu ở bãi đầu, hai chiêu ở bãi thứ hai, đủ ba chiêu từ bãi thứ ba.
const HALF = 45, CAMP = HALF / 3, STEP = 0.5;
// Trừng Phạt hồi thêm 4 năng lượng mỗi giây khi ở trong rừng. Bùa Xanh hồi 10 và 1% năng lượng tối đa mỗi giây, thêm 15 điểm hồi kỹ năng.
const JUNGLE = 4, BLUE = 10, BLUE_POOL = 0.01, HASTE = 1.15;
// Từ 5 giây trở lên thì mỗi chiêu hụt chừng một lượt. Nửa vòng rừng dài 40 hay 50 giây thì Lillia, Cho'Gath, Kindred, Jax, Brand vẫn thế; Skarner và Amumu ở sát ngưỡng.
const DRY = 5;

/** Số giây trung bình mỗi chiêu đã hồi mà thiếu năng lượng để dùng, tính tới hết vòng. `at` là lúc có Bùa Xanh. */
function dry(core, name, at) {
  const {pool, regen} = manaOf(core.champions[name].mana), next = {};
  const casts = kitOf(core, name).filter(s => s.f.damage.length && s.f.effects.mp).map(({key, f}) => { const e = f.effects.mp[0]; return {key, cost: e.terms[0].v[0], cd: e.when.includes('s') ? 1 : f.cd?.[0] ?? 10}; }).sort((a, b) => b.cost / b.cd - a.cost / a.cd);
  let mana = pool[0], lost = 0;
  for (let t = 0; t < HALF * 2; t += STEP) {
    const level = Math.min(4, 1 + Math.floor(t / CAMP)), max = pool[0] + (pool[1] - pool[0]) / 14 * (level - 1), blue = t >= at, ready = casts.slice(0, Math.min(3, level));
    mana = Math.min(max, mana + STEP * (regen[0] / 5 + JUNGLE + (blue ? BLUE + max * BLUE_POOL : 0)));
    for (const s of ready) {
      if ((next[s.key] ?? 0) > t) continue;
      if (mana >= s.cost) { mana -= s.cost; next[s.key] = t + s.cd / (blue ? HASTE : 1); } else lost += STEP / ready.length;
    }
  }
  return lost;
}

/** Tướng này phải lấy Bùa Xanh trước thì mới đủ năng lượng để dọn rừng. Tướng đổi dạng có một dạng dùng chiêu không tốn năng lượng nên không tính. */
export const needsBlue = (core, name) => known(core, name) && once(core, `blue ${name}`, () => {
  if (!manaOf(core.champions[name].mana) || kitOf(core, name).some(s => s.key === 'R' && s.f.has.has('transform'))) return false;
  const red = dry(core, name, HALF + CAMP);
  return red >= DRY && dry(core, name, CAMP) < red / 2;
});
