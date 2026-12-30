// Trạng thái phòng ngự và khống chế. Chặn chiêu trước khi trúng và gỡ sau đó là hai việc khác.
import {read} from './read.js';
import {mid, most, worth, once, kitOf, combatShare} from './unit.js';

/** null nếu chưa biết. Không hứa giải được chỉ vì loại khống chế đó không có trong danh sách cấm. */
export function control(core, method, kind) {
  const rules = core.map?.rules?.control, own = rules?.[method];
  if (!own) return null;
  if (rules.fixed.includes(kind) || own.no?.includes(kind)) return false;
  return own.yes?.includes(kind) || rules.ordinary.includes(kind) || null;
}

/** Phần thời gian có trọng số mà kháng hiệu ứng không rút ngắn được. */
export function fixedControl(core, lock) {
  if (!control(core, 'ten', lock.kind)) return lock.w;
  const min = core.map.rules.control.ten.minSeconds;
  const floor = min > 0 && lock.seconds > 0 ? Math.min(1, min / lock.seconds) * lock.w : 0;
  return Math.max(lock.airborne ?? 0, floor);
}

const methodOf = effects => effects.has('quicksilver') ? 'quicksilver' : effects.has('summonerpurge') ? 'cleanse' : 'allycleanse';
/** Lý do nêu với người chơi cần dùng đúng cơ chế của món đó. */
export function counterLock(core, effects, lock) {
  if (effects.has('guard')) return true;
  if (lock.w <= (lock.airborne ?? 0)) return false;
  return Boolean((effects.has('cleanse') && freedBy(core, methodOf(effects), lock)) ||
    (effects.has('ten') && !effects.has('quicksilver') && fixedControl(core, lock) < lock.w));
}

/** Phân biệt mục đích giải sau khi trúng với miễn trước khi trúng.
 * Không dùng lại lý do một phép đã đáp ứng để gợi ý mua thêm Đao. */
export function lockResponse(core, effects, lock, spell) {
  if (counterLock(core, effects, lock)) return spell && counterLock(core, spell, lock) ? null : 'after';
  if (effects.has('quicksilver') && effects.has('immune') && lock.approach && control(core, 'immune', lock.kind)) {
    return spell?.has('immune') ? null : 'before';
  }
  return null;
}

/** Giày giảm trực tiếp thời gian hồi phép. Chưa xác định tác dụng lên hồi tích và khóa giữa hai lần Trừng Phạt. */
export function summonerCooldown(core, u, name) {
  if (!core.spells || !Object.hasOwn(core.spells, name)) return null;
  const spell = read(core.spells[name]), rate = u.sum('spellcdr');
  if (!spell.cd || spell.charges !== 1 || spell.effects.refill || !(rate >= 0 && rate < 100)) return null;
  return mid(spell.cd) * (1 - rate / 100);
}

/** Hai nguồn kháng 30% còn 0,7 × 0,7 thời gian. Chỉ lấy hiệu ứng đã có khi trúng khống chế. */
export function durationLeft(u) {
  let left = 1;
  u.fx.forEach((f, i) => {
    if (!u.kept('ten', i)) return;
    for (const e of f.effects.ten ?? []) {
      const share = e.when[0] === 'full' && f.effects.combatstack ? combatShare(f, u.state) : Number(Boolean(u.enabled(f, e, 'ten')));
      if (share) left *= 1 - share * u.num(e.terms[0]) / 100;
    }
  });
  return left;
}

/** Hiệu ứng của Chuông khi chọn chính mình trước khi bị khống chế. */
export function purifySelf(f, event) {
  return Boolean(event?.self && f.effects.selfcast && event.ready !== false && !(event.controlled && f.effects.uncontrolled)
    && event.elapsed >= 0 && event.elapsed < most(f, 'immune'));
}

// Xét một lần dùng trong cửa sổ giao tranh, không giả định kéo dài hay cộng trùng thời gian miễn.
export function immuneShare(core, u, time) {
  const elapsed = u.state?.quickElapsed;
  const quick = Number.isFinite(elapsed) && elapsed >= 0 ? u.fx.reduce((s, f, i) =>
    f.effects.quicksilver && u.kept('cleanse', i) ? Math.max(s, most(f, 'immune') - elapsed) : s, 0) : 0;
  const self = u.state?.immuneRemaining ?? once(core, 'immune ' + u.name, () =>
    Math.max(0, ...kitOf(core, u.name).map(({f}) => f.effects.immune && !f.effects.ally && !f.effects.cond ? most(f, 'for') : 0)));
  return Math.min(time, Math.max(quick, self)) / time;
}

/** Chọn nguồn còn sẵn, không cho người mang Chuông tự dùng sau khi bị giữ chân. */
export function readyPurges(u) {
  let quick = false, ordinary = null, count = 0;
  u.fx.forEach((f, i) => {
    if (!f.has.has('cleanse') || !u.kept('cleanse', i)) return;
    if (f.has.has('ally') && !purifySelf(f, u.state?.purify)) return;
    const elapsed = u.state?.quickElapsed;
    if (f.effects.quicksilver && Number.isFinite(elapsed) && elapsed >= 0 && elapsed < mid(f.cd)) return;
    const method = methodOf(f.has);
    if (method === 'quicksilver') quick = true;
    else {
      // Một lượt khi không ghi số. Đơn vị nhận hỗ trợ có thể nhận thêm cleanse2.
      count += most(f, 'cleanse') || 1;
      if (!ordinary || method === 'cleanse') ordinary = method;
    }
  });
  return {cleanse: quick ? 'quicksilver' : ordinary, other: quick ? ordinary : null, purges: count + Number(quick)};
}
export const cleanseOf = u => readyPurges(u).cleanse;

/** Tách phần sát thương trả ngay và phần trả dần khi vừa chịu đòn.
 *  Đầu vào là sát thương sau giảm trừ. Khi có tướng chết, truyền thời gian từ lần mình gây sát thương gần nhất lên người đó. */
export function deferredHit(u, hit, age = null) {
  const f = u.fx.find((f, i) => f.effects.defy && u.kept('delay', i));
  const amount = hit.p + hit.m + hit.t;
  if (!f) return {now: amount, debt: 0, duration: 0, heal: 0, over: 0};
  const debt = (hit.p + hit.m) * u.num(f.effects.delay[0].terms[0]) / 100;
  const clear = age != null && age >= 0 && age <= most(f, 'defy'), heal = f.effects.heal[0];
  return {now: amount - debt, debt: clear ? 0 : debt, duration: mid(f.effects.delay[0].for), heal: clear ? worth(u, heal.terms, u) : 0, over: mid(heal.for)};
}

/** Trước kháng phép của người đánh. Không tính lần phản vào sát thương tự gây qua mỗi kỹ năng. */
export function retaliation(u, attacked) {
  if (!attacked) return 0;
  return u.fx.reduce((s, f, i) => f.effects.thorns && u.kept('thorns', i) ? s + worth(u, f.effects.thorns[0].terms, u) : s, 0);
}

/** Máu hồi mỗi giây ngoài giao tranh, chưa nhân hệ số nhận hồi máu. */
export function restRegen(u, quiet) {
  return u.fx.reduce((s, f, i) => {
    if (!f.effects.regenreq || !u.kept('regen', i)) return s;
    return u.bhp >= most(f, 'regenreq') && quiet >= mid(f.effects.regenreq[0].for) ? s + worth(u, f.effects.regen[0].terms, u) : s;
  }, 0);
}

/** Khiên từ làm chậm hoặc giữ chân một tướng, có thể tăng nếu còn tướng thứ hai ở gần. */
export function armorShield(core, u, {count, event, target, ready, elapsed = 0}) {
  if (ready !== true || !Number.isSafeInteger(count) || count < 0 || !Number.isFinite(elapsed)) return 0;
  return u.fx.reduce((s, f, i) => {
    if (!f.effects.multiguard || !u.kept('shield', i)) return s;
    const rule = core.shop?.effects?.[u.parts[i]];
    if (!rule || !rule.trigger || rule.trigger !== event || !rule.target || rule.target !== target) return s;
    const shield = f.effects.shield[0];
    if (!(elapsed >= 0 && elapsed < mid(shield.for))) return s;
    return s + worth(u, shield.terms, u) * (count > rule.boostAboveEnemies ? 1 + most(f, 'multiguard') / 100 : 1);
  }, 0);
}

/** Hai thời điểm trúng độc lập trong cùng một lượt dài T. Phần 0 < t2 − t1 < d
 *  có diện tích T d − d²/2 trong hình vuông T × T. Kháng thêm chỉ bắt đầu khi hết miễn. */
export function afterCleanse(u, time, method = cleanseOf(u)) {
  const within = seconds => {
    const span = Math.min(1, seconds / time);
    return span * (1 - span / 2);
  };
  const f = u.fx.find((f, i) => f.effects.cleanse && f.effects.immune && !f.effects.ally &&
    methodOf(f.has) === method && u.kept('cleanse', i));
  if (!f) return null;
  const delay = most(f, 'immune'), immune = within(delay);
  const bonus = f.effects.ten?.find(e => e.when[0] === 'o' && e.for);
  return {immune, resist: bonus ? within(delay + mid(bonus.for)) - immune : 0, ten: bonus ? u.num(bonus.terms[0]) / 100 : 0};
}

/** Tách gỡ khống chế và hết bị đối thủ mang đi. Không kết luận có thể đi lại khi nguồn chỉ xác nhận gỡ áp chế. */
export function freedBy(core, method, lock) {
  const can = control(core, method, lock.kind);
  if (can && lock.pulling && lock.restraint?.stopsCurrentPull === false) return false;
  return can && lock.restraint?.carried ? lock.restraint.releases ?? null : can;
}

/** Một lần bấm gỡ toàn bộ khống chế hợp lệ đang có. Không suy ra thời điểm của các lần trúng khác. */
export function quicksilverEvent(core, u, e) {
  const rule = core.map?.rules?.control?.quicksilver;
  if (e?.ready !== true || !Array.isArray(e.active) || !rule?.all || e.active.some(l => !l?.kind || rule.unavailable.includes(l.kind) || (l.airborne && l.airborneNow !== false) || l.airborneNow === true)) return null;
  const f = u.fx.find((f, i) => f.effects.quicksilver && u.kept('cleanse', i));
  if (!f?.cd || cleanseOf(u) !== 'quicksilver') return null;
  const cleared = [], unknown = [], held = [];
  for (const lock of e.active) {
    const can = control(core, 'quicksilver', lock.kind);
    if (can == null) unknown.push(lock);
    if (!can) continue;
    cleared.push(lock);
    if (!freedBy(core, 'quicksilver', lock)) held.push(lock);
  }
  const incoming = e.incoming ?? [], immunity = most(f, 'immune');
  if (!Array.isArray(incoming) || incoming.some(l => !l?.kind || !Number.isFinite(l.lead) || l.lead < 0)) return null;
  const prevented = incoming.filter(l => l.lead < immunity && control(core, 'immune', l.kind));
  return {cleared, unknown, held, prevented, immunity, resistSeconds: mid(f.effects.ten[0].for),
    tenacity: most(f, 'ten') / 100, slowResist: most(f, 'slowresist') / 100, cooldown: mid(f.cd)};
}

/** Hai mốc độc lập và đều trong [0,time]. Chỉ gỡ phần còn lại của khống chế đã trúng trước khi bấm.
 * Với d ≤ time, tích phân từ 0 tới d của (time-x)(1-x/d)/time². */
export function residualAtUse(duration, time) {
  if (!Number.isFinite(duration) || !(duration > 0 && time > 0)) return 0;
  const x = duration / time;
  return x <= 1 ? x * (0.5 - x / 6) : 0.5 - 1 / (6 * x);
}
