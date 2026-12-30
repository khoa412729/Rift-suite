// Vòng dọn rừng đầu trận: bắt đầu từ Bùa Đỏ thì có cạn năng lượng trước khi lấy được Bùa Xanh không.
import {manaOf, read} from './read.js';
import {kitOf, known, most, once} from './unit.js';

// Nửa vòng rừng là ba bãi quái của một phía. Người dọn nhanh nhất mất chừng 35 giây cho nửa vòng; ở đây tính 45 giây, với một chiêu ở bãi đầu, hai chiêu ở bãi thứ hai, đủ ba chiêu từ bãi thứ ba.
const HALF = 45, CAMP = HALF / 3, STEP = 0.5;
// Từ 5 giây trở lên thì mỗi chiêu hụt chừng một lượt. Nếu dọn nhanh hoặc chậm hơn 45 giây, kết quả sát ngưỡng có thể đổi.
const DRY = 5;

/** Số giây trung bình mỗi chiêu đã hồi mà thiếu năng lượng để dùng, tính tới hết vòng. `at` là lúc có Bùa Xanh. */
function dry(core, name, at, {jungle, flat, maxPct, haste, duration}) {
  const {pool, regen} = manaOf(core.champions[name].mana), next = {};
  // Theo thứ tự nâng chiêu của bộ đi rừng. Khi không có bộ riêng, thử trường hợp tốn nhiều nhất trước.
  const build = core.builds?.[name]?.jungle, order = build?.open ?? build?.skill;
  const casts = kitOf(core, name).filter(s => s.key !== 'P' && s.key !== 'R' && s.f.damage.length && s.f.effects.mp).map(({key, f}) => { const e = f.effects.mp[0]; return {key, cost: e.terms[0].v[0], cd: e.when.includes('s') ? 1 : f.cd?.[0] ?? 10}; }).sort((a, b) => b.cost / b.cd - a.cost / a.cd);
  for (const [i, s] of casts.entries()) s.learn = (order ? order.indexOf(s.key) : i) + 1;
  let mana = pool[0], lost = 0;
  for (let t = 0; t < HALF * 2; t += STEP) {
    const level = Math.min(4, 1 + Math.floor(t / CAMP)), max = pool[0] + (pool[1] - pool[0]) / 14 * (level - 1), blue = t >= at && t < at + duration, ready = casts.filter(s => s.learn > 0 && s.learn <= level);
    mana = Math.min(max, mana + STEP * (regen[0] / 5 + jungle + (blue ? flat + max * maxPct / 100 : 0)));
    for (const s of ready) {
      if ((next[s.key] ?? 0) > t) continue;
      if (mana >= s.cost) { mana -= s.cost; next[s.key] = t + s.cd / (blue ? 1 + haste / 100 : 1); } else lost += STEP / ready.length;
    }
  }
  return lost;
}

/** Tướng này phải lấy Bùa Xanh trước thì mới đủ năng lượng để dọn rừng. Tướng đổi dạng có một dạng dùng chiêu không tốn năng lượng nên không tính. */
export const needsBlue = (core, name) => known(core, name) && once(core, `blue ${name}`, () => {
  if (!manaOf(core.champions[name].mana) || kitOf(core, name).some(s => s.key === 'R' && s.f.has.has('transform'))) return false;
  const buff = core.map?.gains?.['Blue Buff'], jungle = core.map?.rules?.smite?.manaPerSecond?.jungleRiver;
  const {flat, maxPct} = buff?.manaPerSecond ?? {}, duration = buff?.for;
  if (![jungle, flat, maxPct, duration].every(Number.isFinite)) return false;
  const rates = {jungle, flat, maxPct, duration, haste: most(read(buff.facts ?? ''), 'haste')};
  const red = dry(core, name, HALF + CAMP, rates);
  return red >= DRY && dry(core, name, CAMP, rates) < red / 2;
});
