// Sự kiện trên một đòn hoặc một lần lướt. Không tính giáp, kháng, tăng hoặc giảm sát thương ở đây.
const valid = n => Number.isFinite(n) && n >= 0;
const number = (f, k) => f.effects[k]?.[0].terms[0]?.v[0];
const duration = (f, k) => f.effects[k]?.[0].for?.[0];
const inTime = (age, end) => valid(age) && age < end;
const creature = t => t === 'monster' || t === 'epic';
const target = t => t === 'champion' || t === 'minion' || creature(t);
const proc = f => f.damage.find(d => d.when[0] === 'o');
const flat = f => proc(f)?.terms[0]?.v[0];

/** Tăng tầm chỉ trước đòn đủ tích. Tăng tốc chạy của Phong Thần Kiếm chỉ sau khi đánh. */
export function movementEnabled(f, e, word, state) {
  if (f.effects.aftercombat) return valid(state.sinceChampionCombat) && state.sinceChampionCombat >= number(f, 'aftercombat');
  if (f.effects.energized) {
    if (word === 'reach') return valid(state.energy) && state.energy === number(f, 'energized');
    return word === 'msp' && inTime(state.energizedAgo, e.for?.[0]);
  }
  if (word === 'ms') return inTime(state.physicalAgo, e.for?.[0]);
  return word === 'slow' && state.dashItem?.ready === true && state.dashItem.nearby === true && target(state.dashItem.target);
}

/** Khi so đồ mà không có trạng thái, ước lượng một lần tích sẵn nếu có đòn đánh.
 * Không đặt hồi theo giây, không lặp theo số lần áp dụng hiệu ứng trên đòn. */
export function energyProcs(f, energy, swings) {
  return energy == null ? Math.min(1, swings) : Number(swings > 0 && valid(energy) && energy === number(f, 'energized'));
}

// Tổng phần phép của các món trên đích chính theo quy tắc cộng của Riot 2.5.
// extra là phần thêm mỗi đòn, chưa có bằng chứng về số tích gốc, thứ tự cộng với tiêu và số dư.
// secondary là danh sách đích nảy thực tế, không đoán thứ tự, không nhân cả đòn vào đích phụ.
export function energizedAttack(core, u, e) {
  const charge = u.state?.energy;
  if (e?.kind !== 'attack' || !target(e.target) || !valid(charge)) return null;
  let cap, extra = 0, magic = 0, chain, limit = 0, rule;
  for (const [i, f] of u.fx.entries()) {
    if (!f.effects.energized) continue;
    const n = number(f, 'energized');
    if (!(n > 0) || charge > n || cap != null && n !== cap) return null;
    cap = n;
    extra += number(f, 'extraenergy') ?? 0;
    if (charge !== cap) continue;
    if (!valid(flat(f)) || proc(f).type !== 'm') return null;
    if (f.effects.arcmagic) {
      if (chain || !valid(number(f, 'arcmagic'))) return null;
      chain = f;
      rule = core.shop?.effects?.[u.parts[i]];
      if (!Array.isArray(rule?.level) || !Array.isArray(rule.secondary) || rule.level.length !== rule.secondary.length
        || typeof rule.onHitSecondary !== 'boolean' || !Number.isInteger(e.level) || e.level < 1 || !(e.level <= core.levels?.gains?.length)) return null;
      limit = rule.secondary[rule.level.findLastIndex(l => e.level >= l)];
      if (!Number.isSafeInteger(limit) || limit < 0) return null;
    }
    magic += f.effects.arcmagic && e.target !== 'champion' ? number(f, 'arcmagic') : flat(f);
  }
  if (!cap) return null;
  if (charge < cap) return {consumed: 0, extra};
  const others = e.secondary ?? [], seen = new Set([e.id]), secondary = [];
  if (!Array.isArray(others) || others.length > limit) return null;
  for (const other of others) {
    if (other?.id == null || seen.has(other.id) || !target(other.target)) return null;
    seen.add(other.id);
    const amount = other.target === 'champion' ? flat(chain) : number(chain, 'arcmagic');
    secondary.push({id: other.id, magic: amount, onHit: rule.onHitSecondary, attack: false});
  }
  return {consumed: cap, extra, magic, limit, secondary};
}

/** Đà khi đánh tiêu hết một lần. Chưa suy sát thương từ số tích lẻ như phép ước lượng giữa trận. */
export function momentumAttack(u, e) {
  const f = u.fx.find(f => f.effects.momentum), amount = u.state?.momentum;
  if (!f || e?.kind !== 'attack' || !target(e.target) || !valid(amount)) return null;
  const cap = number(f, 'momentum'), consumed = Math.min(amount, cap);
  const slow = u.near && consumed === cap ? number(f, 'slow') : 0;
  return {consumed, magic: consumed === cap ? flat(f) : consumed ? null : 0, slow, duration: slow ? duration(f, 'slow') : 0};
}

// Danh sách đã giới hạn ở gần đích lướt. Không phá hòa khi có hai mục tiêu cùng lượng máu.
function lowest(nearby, prefer) {
  if (typeof prefer !== 'boolean' || !Array.isArray(nearby) || !nearby.length || nearby.some(x => x?.id == null || !target(x.target) || !valid(x.currentHp) || !x.currentHp)) return null;
  const champions = nearby.filter(x => x.target === 'champion'), pool = prefer && champions.length ? champions : nearby;
  const low = Math.min(...pool.map(x => x.currentHp)), choices = pool.filter(x => x.currentHp === low);
  return choices.length === 1 ? choices[0] : null;
}

/** hits là số tia thực sự trúng cùng một kẻ địch. Ở Cung Phong Linh, Riot chỉ ghi tổng cả loạt. */
export function dashEvent(core, u, e) {
  if (e?.ready !== true) return null;
  const matches = u.fx.filter(f => f.effects.shots || f.effects.stride);
  if (matches.length !== 1) return null;
  const [f] = matches, name = u.parts[u.fx.indexOf(f)];
  if (e.item != null && e.item !== name) return null;
  const d = proc(f), cooldown = f.cd?.[0], shots = number(f, 'shots');
  if (!d || !(cooldown > 0) || d.guess || (!f.effects.stride && (!Number.isInteger(shots) || shots < 1))) return null;
  if (f.effects.lowtarget) {
    const victim = lowest(e.nearby, core.shop?.effects?.[name]?.preferChampion);
    if (!victim || e.hits !== shots || d.type !== 'p' || !d.terms[0].level) return null;
    const [a, b] = d.terms[0].v, ratio = d.terms.find(t => t.unit === 'bad')?.v[0];
    const base = e.level === 1 ? a : e.level && e.level === core.levels?.gains?.length ? b : null;
    if (!valid(base) || !valid(ratio)) return null;
    return {id: victim.id, target: victim.target, physical: base + u.bad * ratio / 100, cooldown};
  }
  if (!target(e.target)) return null;
  if (f.effects.repeatbolt) {
    if (!Number.isInteger(e.hits) || e.hits < 1 || e.hits > shots || e.hits > 1 && e.target === 'minion') return null;
    const ratio = d.terms.find(t => t.unit === 'ap')?.v[0];
    if (d.type !== 'm' || !valid(ratio) || !valid(number(f, 'repeatbolt'))) return null;
    const first = flat(f) + u.ap * ratio / 100;
    return {target: e.target, magic: first * (1 + (e.hits - 1) * number(f, 'repeatbolt') / 100), cooldown};
  }
  if (f.effects.stride && d.type === 'p' && e.nearby === true && d.terms[0].unit === 'ad') {
    return {target: e.target, physical: u.ad * flat(f) / 100, slow: number(f, 'slow'), duration: duration(f, 'slow'), cooldown};
  }
  return null;
}
