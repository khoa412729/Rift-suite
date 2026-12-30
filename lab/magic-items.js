// Các ngưỡng trong Core dùng điểm phần trăm. Thời gian là giây tính từ sự kiện.
// Không biết đã trúng, đủ tầng, sẵn sàng hay ở trong vùng bao lâu thì chưa cấp hiệu ứng.
import {ashTotal} from './components.js';

const number = (f, w) => f.effects[w]?.[0].terms[0]?.v[0] ?? 0;
const duration = (f, w) => f.effects[w]?.[0].for?.[0] ?? 0;
const count = n => Number.isSafeInteger(n) && n >= 0;
const seconds = n => Number.isFinite(n) && n >= 0;
const within = (n, t) => seconds(n) && n < t;
const alive = e => Number.isFinite(e?.hp) && e.hp > 0;
const damaging = e => Number.isFinite(e?.damage) && e.damage > 0;
const storm = (f, rule, e) => damaging(e) && e.target === rule.target && e.ready === true && alive(e) &&
  seconds(e.window) && e.window <= duration(f, 'squall') && e.damage >= e.hp * number(f, 'squall') / 100;
const cosmic = (rule, e) => damaging(e) && e.target === rule.target && rule.on.includes(e.type);

/** Số tầng của chỉ số có điều kiện. null để cơ chế khác trong unit xử lý. */
export function magicLayers(rule, f, w, e, state) {
  if (!rule) return null;
  if (f.effects.glory) {
    const n = state?.glory;
    return !count(n) || n > number(f, 'glory') ? 0 : w === 'ap' ? n : Number(n >= number(f, 'glorymove'));
  }
  if (f.effects.blackfire) {
    if (!Array.isArray(state?.burning)) return 0;
    const affected = new Set();
    for (const hit of state.burning) {
      if (hit?.id != null && rule.apTargets.includes(hit.target) && within(hit.elapsed, f.over)) affected.add(hit.id);
    }
    return affected.size;
  }
  if (f.effects.squall) return Number(storm(f, rule, state?.squall) && within(state.squall.elapsed, e.for[0]));
  if (f.effects.cosmic) return Number(cosmic(rule, state?.cosmic) && within(state.cosmic.elapsed, e.for[0]));
  return null;
}

export const fullRamp = (f, t) => seconds(t) && t >= Math.ceil(number(f, 'combatamp') / number(f, 'ampstep')) * duration(f, 'combatamp');

// Mức ở một thời điểm có sẵn, hoặc trung bình theo thời gian khi chỉ biết độ dài giao tranh.
// Mỗi tầng tăng một lần ở cuối chu kỳ. Diện tích các bậc đã qua là tổng cấp số cộng.
function ramp(u, f, i, t, average) {
  const cap = number(f, 'combatamp'), step = number(f, 'ampstep'), interval = duration(f, 'combatamp');
  const n = Math.min(Math.ceil(cap / step), Math.floor(t / interval));
  const current = Math.min(cap, n * step), tail = t - n * interval;
  const amp = average ? (interval * step * n * (n - 1) / 2 + current * tail) / t : current;
  const vamp = f.effects.vamp && fullRamp(f, t) && u.kept('vamp', i) ? u.num(f.effects.vamp[0].terms[0]) : 0;
  return {amp: u.kept('combatamp', i) ? amp : 0, vamp: average ? vamp * tail / t : vamp};
}

/** Khi so đồ và không có mốc cụ thể, ước lượng giao tranh liên tục, sát thương rải đều. */
export function combatBonus(u, time) {
  let amp = 0, vamp = 0;
  const clock = u.state?.combatSeconds, average = clock == null;
  if (average ? !seconds(time) || time === 0 : !seconds(clock)) return {amp, vamp};
  for (let i = 0; i < u.fx.length; i++) {
    if (!u.fx[i].effects.combatamp) continue;
    const value = ramp(u, u.fx[i], i, average ? time : clock, average);
    amp += value.amp;
    vamp += value.vamp;
  }
  return {amp, vamp};
}

/** Một lần kích hoạt trên đích xác định. Sát thương trước kháng, chưa nhân thời gian trong vùng. */
export function magicEvent(core, u, name, e) {
  const i = u.parts.indexOf(name), f = u.fx[i], rule = core.shop?.effects?.[name];
  if (!f || !rule || !e || rule.target && e.target !== rule.target) return null;
  const val = w => number(f, w), span = w => duration(f, w);
  if (e.source === 'combat' && f.effects.combatamp) {
    return e.target === rule.inCombatWith && seconds(e.seconds) ? ramp(u, f, i, e.seconds, false) : null;
  }
  if (f.effects.glory) {
    if (!rule.on.includes(e.source) || !count(e.stacks) || e.stacks > val('glory') || e.source !== 'death' && e.target !== 'champion') return null;
    const delta = e.source === 'kill' ? u.num(f.effects.killstack[0].terms[0]) : e.source === 'assist' ? val('assiststack') : -val('loststack');
    return {stacks: Math.max(0, Math.min(val('glory'), e.stacks + delta))};
  }
  if (e.spellShieldBlocked || !damaging(e)) return null;
  if (f.effects.cosmic) return cosmic(rule, e) ? {ms: val('ms'), seconds: span('ms')} : null;
  // Chỉ các công thức phẳng, theo sức mạnh phép thuật và máu tối đa của đích.
  const magic = (terms = f.damage[0].terms) => terms.reduce((s, t) =>
    s + u.num(t) * (t.unit === 'ap' ? u.ap / 100 : t.unit === 'max' ? e.hp / 100 : 1), 0);
  if (f.effects.squall) {
    if (!storm(f, rule, e) || e.diedAfter != null && !seconds(e.diedAfter)) return null;
    const wait = val('stormdelay'), area = within(e.diedAfter, wait), move = f.effects.msp.find(x => x.when[0] === 'o');
    return {magic: magic(), delay: area ? e.diedAfter : wait, cooldown: f.cd[0], msp: u.num(move.terms[0]),
      seconds: move.for[0], area, gold: area ? val('stormgold') : 0};
  }
  if (!rule.on?.includes(e.source)) return null;
  if (f.effects.blackfire || f.effects.torment || f.effects.echo || f.effects.orb || f.effects.slow) {
    if (!['champion', 'monster', 'largeMonster', 'epic', 'minion'].includes(e.target)) return null;
  }
  if (f.effects.slow) {
    // currentHp là máu quan sát tại lúc kiểm tra, chưa rõ game lấy trước hay sau sát thương.
    if (!u.kept('slow', i) || f.effects.under && !(alive(e) && within(e.currentHp, e.hp * val('under') / 100))) return null;
    return {slow: val('slow'), seconds: span('slow')};
  }
  if (f.effects.blackfire) {
    const monster = ['monster', 'largeMonster', 'epic'].includes(e.target);
    return {magicPerSecond: magic(monster ? f.effects.monsterburn[0].terms : undefined), seconds: f.over};
  }
  if (f.effects.torment) return alive(e) ? {magicPerSecond: magic(), seconds: f.over} : null;
  if (f.effects.hatefog) {
    if (e.ultimate !== rule.ultimate) return null;
    return {magicPerSecond: magic(), seconds: f.over, flatMr: val('fogshred'), maxRadius: e.damage >= val('fogcap')};
  }
  if (f.effects.echo) {
    if (e.ready !== true) return null;
    // Trần số đích do Riot công bố không cho biết có bao nhiêu đích thực sự trúng.
    if (e.missing != null && (!count(e.missing) || !count(rule.secondaryTargets) || e.missing > rule.secondaryTargets)) return null;
    const extraEach = magic(f.effects.echoextra[0].terms);
    return {magic: magic(), extraEach, extra: e.missing == null ? null : extraEach * e.missing, cooldown: f.cd[0]};
  }
  if (f.effects.shredcap) {
    const step = val('mshred'), cap = val('shredcap');
    if (e.type !== rule.type || !count(e.active) || e.active > Math.ceil(cap / step) || !u.kept('mshred', i)) return null;
    return {mrPct: Math.min(cap, (e.active + 1) * step), seconds: span('mshred')};
  }
  if (f.effects.hypershot) {
    if (!Number.isFinite(e.distance) || e.distance < val('far') || e.distance === val('far') && !rule.inclusive) return null;
    const area = e.ready === true ? {radius: val('revealarea'), seconds: span('revealarea'), cooldown: f.cd[0]} : null;
    return {amp: val('hypershot'), reveal: span('hypershot'), area};
  }
  if (f.effects.orb && e.critical === false && alive(e) && within(e.currentHp, e.hp * val('orb') / 100)) return {bonusCrit: val('critspell')};
  return null;
}

/** Ước lượng số tầng trước mỗi kỹ năng phép trúng nếu các lần trúng cách đều.
 * Chưa có bằng chứng làm mới tất cả các tầng hay tích một tầng mỗi nhịp đốt.
 * Mỗi lần trúng chỉ tính một tầng, từng tầng có thời hạn riêng. */
export function averageShred(f, hits, time) {
  if (!(hits > 1)) return 0;
  const live = Math.ceil(duration(f, 'mshred') * hits / time) - 1;
  const step = number(f, 'mshred'), cap = number(f, 'shredcap');
  let sum = 0;
  for (let i = 1; i < hits; i++) sum += Math.min(1, hits - i) * Math.min(cap, Math.min(live, i) * step);
  return sum / hits / 100;
}

/** Các hiệu ứng có đích cụ thể. Không dùng kết quả của một tướng khi xét tướng khác.
 * elapsed là thời gian từ lúc đánh dấu, seconds là thời gian thực đứng trong vùng. */
export function targetedMagic(core, u, index, time) {
  const f = u.fx[index], state = u.state;
  const e = f.effects.squall ? state?.squall : f.effects.hatefog ? state?.malignance : state?.horizon;
  if (e?.id == null) return null;
  const event = magicEvent(core, u, u.parts[index], e);
  if (!event) return null;
  const id = e.id;
  if (f.effects.hypershot) return within(e.elapsed, event.reveal) ? {id, amp: event.amp / 100} : null;
  if (!u.kept('plain', index)) return null;
  if (f.effects.hatefog) {
    if (!seconds(e.seconds) || !e.seconds) return null;
    return {id, magic: event.magicPerSecond * Math.min(e.seconds, event.seconds), flatMr: event.flatMr};
  }
  if (event.area || !seconds(e.elapsed) || e.elapsed < event.delay || e.elapsed >= event.delay + time) return null;
  return {id, magic: event.magic, hp: e.hp};
}

/** Khoảng thời gian đốt cùng một đích, trước kháng. Giả định làm mới, không cộng trùng,
 * chỉ số người gây và máu tối đa của đích không đổi. Không suy số lần kích nội tại khác. */
export function burnWindow(core, u, name, target, hits, end) {
  const f = u.fx[u.parts.indexOf(name)], r = core.shop?.effects?.[name];
  const monster = ['monster', 'largeMonster', 'epic'].includes(target?.target);
  if (!f?.over || !r || !seconds(end) || !Array.isArray(hits) || !monster && !['champion', 'minion'].includes(target?.target)) return null;
  const ashes = r.trigger === 'damagingAbility' && r.magicAt72 != null;
  if (!ashes && !f.effects.torment && !f.effects.blackfire || f.effects.torment && !alive(target)) return null;
  let magic = 0, covered = 0, previous = 0, until = 0;
  for (const h of hits) {
    if (!seconds(h?.time) || h.time < previous || !seconds(h.damage) || typeof h.source !== 'string') return null;
    previous = h.time;
    if (h.time >= end || !h.damage || h.spellShieldBlocked) continue;
    let rate;
    if (ashes) {
      if (h.source !== 'ability') continue;
      const total = ashTotal(r, monster);
      if (total == null) return null;
      rate = total / f.over;
    } else {
      if (!r.on?.includes(h.source)) continue;
      const effect = magicEvent(core, u, name, {...h, target: target.target, hp: target.hp});
      if (!effect) return null;
      rate = effect.magicPerSecond;
    }
    const stop = Math.min(end, h.time + f.over), added = stop - Math.max(until, h.time);
    magic += rate * added;
    covered += added;
    until = stop;
  }
  const result = {magic, covered};
  if (ashes && monster && covered && r.monsterReplacesBase == null) result.assumedAdditional = true;
  return result;
}
