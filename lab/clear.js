// Vòng dọn rừng đầu trận: bắt đầu từ Bùa Đỏ thì có cạn năng lượng trước khi lấy được Bùa Xanh không.
import {levelStats} from './levels.js';
import {rankFact} from './ranks.js';
import {manaOf, read} from './read.js';
import {kitOf, known, most, once} from './unit.js';

// Nửa vòng rừng là ba bãi quái của một phía. Người dọn nhanh nhất mất chừng 35 giây cho nửa vòng; ở đây tính 45 giây, với một chiêu ở bãi đầu, hai chiêu ở bãi thứ hai, đủ ba chiêu từ bãi thứ ba.
const HALF = 45, CAMP = HALF / 3, STEP = 0.5;
// Từ 5 giây trở lên thì mỗi chiêu hụt chừng một lượt. Nếu dọn nhanh hoặc chậm hơn 45 giây, kết quả sát ngưỡng có thể đổi.
const DRY = 5;

// Chỉ thay bậc giữa nếu hai đầu và đơn vị còn khớp với chuỗi đang dùng.
// Nếu chưa có bằng chứng thì giữ giả định dùng bậc đầu như vòng rừng cũ.
export function clearCost(core, name, key, rank) {
  const f = kitOf(core, name).find(s => s.key === key)?.f, mp = f?.effects.mp?.[0];
  if (!mp || !Number.isInteger(rank) || rank < 1 || rank > 2) return null;
  const value = (v, field, multiplier = 1) => {
    if (rank === 1 || v[0] === v[1]) return v[0];
    const row = rankFact(core, name, key, field);
    if (!row || row.status === 'conflict' || row.values[0] * multiplier !== v[0] || row.values.at(-1) * multiplier !== v[1]) return v[0];
    return row.values[rank - 1] * multiplier;
  };
  const tick = mp.when.includes('s'), half = tick && rankFact(core, name, key, 'manaPerHalfSec');
  const cost = value(mp.terms[0].v, half ? 'manaPerHalfSec' : tick ? 'manaPerSec' : 'manaCost', half ? 2 : 1);
  const cd = tick ? 1 : f.cd ? value(f.cd, f.charges > 1 ? 'rechargeSec' : 'castCdSec') : 10;
  return {cost, cd};
}

/** Số giây trung bình mỗi chiêu đã hồi mà thiếu năng lượng để dùng, tính tới hết vòng. `at` là lúc có Bùa Xanh. */
function dry(core, name, at, {jungle, flat, maxPct, haste, duration}) {
  const {pool, regen} = manaOf(core.champions[name].mana), next = {};
  // Theo thứ tự nâng chiêu của bộ đi rừng. Khi không có bộ riêng, thử trường hợp tốn nhiều nhất trước.
  const build = core.builds?.[name]?.jungle, order = build?.open ?? build?.skill;
  const casts = kitOf(core, name).filter(s => s.key !== 'P' && s.key !== 'R' && s.f.damage.length && s.f.effects.mp)
    .map(({key}) => ({key, ...clearCost(core, name, key, 1), second: build?.skill?.[0] === key ? clearCost(core, name, key, 2) : null}))
    .sort((a, b) => b.cost / b.cd - a.cost / a.cd);
  for (const [i, s] of casts.entries()) s.learn = (order ? order.indexOf(s.key) : i) + 1;
  const levels = [1, 2, 3, 4].map(l => levelStats(core, name, l));
  let mana = pool[0], lost = 0;
  for (let t = 0; t < HALF * 2; t += STEP) {
    const level = Math.min(4, 1 + Math.floor(t / CAMP)), stats = levels[level - 1], max = stats?.mana ?? (pool[0] + (pool[1] - pool[0]) / 14 * (level - 1)), blue = t >= at && t < at + duration, ready = casts.filter(s => s.learn > 0 && s.learn <= level);
    mana = Math.min(max, mana + STEP * ((stats?.mp5 ?? regen[0]) / 5 + jungle + (blue ? flat + max * maxPct / 100 : 0)));
    for (const s of ready) {
      if ((next[s.key] ?? 0) > t) continue;
      const {cost, cd} = level >= 4 && s.second ? s.second : s;
      if (mana >= cost) { mana -= cost; next[s.key] = t + cd / (blue ? 1 + haste / 100 : 1); } else lost += STEP / ready.length;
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
