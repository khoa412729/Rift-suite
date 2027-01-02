// Thêm một tướng vào đội thì đội được gì, mất gì, khi biết địch là ai. Chỉ so các mức trong lab/role.js; không viết câu nào ở đây.
import {once, known, kitOf, yard} from './unit.js';
import {LOCK} from './fight.js';
import {role} from './role.js';
import {canOpen} from './clash.js';
import {measure} from './measure.js';

const sum = (l, f) => l.reduce((s, x) => s + f(x), 0), ramp = (x, a, b) => Math.max(0, Math.min(1, (x - a) / (b - a))), top = (l, k) => Math.max(0, ...l.map(x => x[k]));
/** Mức coi là có rõ và không có của từng việc. Đỡ đòn bắt đầu từ đúng mức tuyến trước (`isFrontline`): dưới mức đó thì không tính là bù được cho đội thiếu tướng đỡ đòn. */
const FRONT = [0.65, 0.8], OPEN = [0.55, 0.8], MUCH = 0.75;
/** Đủ bền để đứng chắn cho đội, cùng mức với phần giao tranh (`tough` trong lab/clash.js): dưới mức này thì không gọi là tướng đỡ đòn. */
export const solid = r => Boolean(r?.near) && r.tough >= 0.75;
const firm = r => ramp(r.entry, ...FRONT), frail = r => r.tough < 0.5, dives = r => r.harm > 0.2 ? ramp(r.reach, 0.55, 0.8) : 0, guards = r => r.guard >= MUCH, bites = r => r.grind < 0.6 ? 0 : (ramp(r.grind, 0.6, 0.95) + ramp(r.pierce, 0.4, 0.9)) / 2, comes = r => r.reach >= MUCH || r.near && r.open >= MUCH;
/** Phần góp vào sát thương của đội, tướng gây sát thương chính là 1. */
const deal = r => Math.min(1, r.force / 3000);
/** Đội có tỉ lệ sát thương phép lệch khỏi mức cân bằng thì mất chừng này điểm phần trăm thắng. Dạng đường cong và hệ số đo trên kết quả trận; hệ số lấy theo mức mà hai bộ trận độc lập xác nhận (docs/ROADMAP.md, CSE). */
const EVEN = 0.45, USUAL = 0.86, skew = (magic, physical) => 43 * (magic / (magic + physical) - EVEN) ** 2;
const damage = l => ({magic: sum(l, r => deal(r) * r.magic), physical: sum(l, r => deal(r) * (1 - r.magic))});

/** Có chiêu khống chế cả nhóm. */
const gathers = (core, name) => known(core, name) && kitOf(core, name).some(({f}) => f.has.has('group') && !f.has.has('cond') && Object.keys(LOCK).some(w => f.has.has(w)));
/** Hạ được tướng đỡ đòn: sát thương đều lên người bền, hoặc có chiêu giảm giáp, kháng phép. */
export const melts = (core, name, lane) => known(core, name) && (bites(role(core, name, lane)) > 0.2 || kitOf(core, name).some(({f}) => f.has.has('shred') || f.has.has('mshred')));
/** Giáp (`p`) hoặc kháng phép (`m`) của tướng này thấp hơn mức thường của các tướng. */
export const bare = (core, name, type) => { const key = type === 'p' ? 'armor' : 'mr', now = yard(core), cut = m => 100 / (100 + m[key]), usual = once(now, `usual ${key}`, () => { const l = Object.keys(now.champions).map(n => cut(measure(now, n))); return sum(l, x => x) / l.length; }); return cut(measure(core, name)) > usual; };

/** Các lối đánh, mỗi lối là một mức ghép từ những việc tạo nên nó. */
const WAYS = {reach: r => r.reach, far: r => r.far, clash: r => (r.open + r.wide) / 2, protect: r => r.guard, line: r => (r.tough + r.steady) / 2};
const norm = (now, way) => { const core = yard(now); return once(core, `way ${way}`, () => {
  const l = Object.keys(core.builds).filter(n => known(core, n)).flatMap(n => Object.keys(core.builds[n]).map(k => WAYS[way](role(core, n, k)))), m = sum(l, x => x) / l.length;
  return {m, sd: Math.sqrt(sum(l, x => (x - m) ** 2) / l.length)};
}); };
const above = (core, way, r) => (WAYS[way](r) - norm(core, way).m) / norm(core, way).sd;
/** Lối đánh rõ nhất của một đội và mức nghiêng, tính theo độ lệch chuẩn của một đội ngẫu nhiên. */
export function lean(core, l) {
  return Object.keys(WAYS).map(way => ({way, by: sum(l, r => above(core, way, r)) / Math.sqrt(l.length)})).sort((a, b) => b.by - a.by)[0];
}
/** Ai trị được lối đánh nào, từ 0 tới 1. */
const much = x => ramp(x, 0.65, 0.9), ANSWER = {
  reach: r => Math.max(much(r.guard), ramp(r.tough, 0.8, 0.95)), far: r => Math.max(much(r.reach), much(r.open)), clash: r => Math.max(much(r.guard), 0.5 * ramp(r.far, 0.8, 0.95)),
  protect: r => Math.max(much(r.reach) * ramp(r.burst, 0.4, 0.8), ramp(r.far, 0.8, 0.95)), line: bites,
};

/** Đọc vai của một danh sách [{name, lane, as}]; `as` là tướng dùng thay khi Core chưa có tướng đó. */
export const roles = (core, l) => l.map(x => { const r = role(core, x.as ?? x.name, x.lane); return r && {...r, name: x.name, lane: x.lane}; }).filter(Boolean);
/** Người cần được giữ mạng: xạ thủ, không có thì người mỏng đánh liên tục nhất. */
const carryIn = l => l.find(r => r.lane === 'dragon' && frail(r)) ?? l.filter(r => frail(r) && r.harm > 0.5).sort((a, b) => b.steady - a.steady)[0] ?? null;

/** Kết luận [{id, w, …}], `w` cùng thang với điểm chọn tướng (app/src/pick.js). Biết từ hai đồng đội mới xét chỗ thiếu của đội. */
export function joins(core, who, mates, foes) {
  const [me] = roles(core, [who]);
  if (!me) return [];
  const us = roles(core, mates), them = roles(core, foes), out = [], add = (id, w, more = {}) => { if (Math.abs(w) >= 0.05) out.push({id, w, ...more}); }, names = l => l.map(r => r.name), many = Math.max(3, them.length - 1), count = ok => them.filter(ok).length;
  const divers = them.filter(r => dives(r) > 0.4), carry = carryIn(us), f = [0, 0, 0.5, 0.8, 1][us.length], fronts = them.filter(r => firm(r) > 0.6);
  if (guards(me) && divers.length && carry) add('guard', Math.min(2.1, 0.7 * sum(divers, dives)) * (me.lane === 'support' ? 1 : 0.5), {whom: carry.name, who: names(divers)});
  if (us.length > 1) {
    const {way, by} = lean(core, us), fit = above(core, way, me);
    if (by > 0.9 && fit > 0.7) add('style', Math.min(1.2, 0.35 * by * Math.min(fit, 1.6)), {way});
    const noFront = 1 - Math.max(0, ...us.map(firm)), noOpen = 1 - ramp(top(us, 'open'), ...OPEN), front = noFront > 0.5 ? 2 * f * noFront * firm(me) : 0, open = noOpen > 0.5 ? f * noOpen * ramp(me.open, ...OPEN) : 0;
    // Điểm tính theo mức; có gọi là tướng đỡ đòn, tướng mở giao tranh hay không thì theo đúng phép thử của phần giao tranh, để lý do chọn không trái với kế hoạch trận.
    const able = {solid: solid(me), opens: canOpen(core, me.name, me.lane), group: gathers(core, me.name)};
    if (front > 0.2 && open > 0.2) add('frontopen', front + open, able);
    else if (front > 0.2) add('front', front, able);
    else if (open > 0.2) add('open', open, able);
    if (us.length > 3 && noFront > 0.8 && firm(me) < 0.2) add('nofront', -0.8);
    // Địch chỉ cần lên một loại kháng khi cả đội gây cùng loại sát thương. So với một người gây đủ hai loại, người này kéo đội gần hay xa mức cân bằng. Đồng đội chưa chọn được tính như người trung bình (`USUAL`, `EVEN`), để hai người đầu cùng loại sát thương chưa bị coi là cả đội đã lệch.
    const now = damage(us), mine = deal(me), rest = USUAL * (4 - us.length), even = [EVEN, me.magic].map(m => skew(now.magic + rest * EVEN + mine * m, now.physical + rest * (1 - EVEN) + mine * (1 - m))).reduce((a, b) => a - b), type = me.magic > EVEN ? 'magic' : 'physical';
    // `lean`: đội đang lệch về phía sát thương của người này bao nhiêu. Âm là đang lệch phía kia, người này vào thì mới lệch sang.
    if (even > 0) add(type, f * even); else add('surplus', f * even, {type, lean: now[type] / (now.magic + now.physical) - (type === 'magic' ? EVEN : 1 - EVEN)});
    if (us.length > 2 && me.near && us.filter(r => r.near).length > 2) add('melee', -1.4 * f);
    if (us.length > 2 && fronts.length > 1 && Math.max(...us.map(bites)) < 0.3 && bites(me) > 0.4) add('steady', 1.4 * f);
    if (us.filter(r => frail(r) && !r.moves.length).length > 2 && frail(me) && !me.moves.length) add('frail', -0.9);
    if (us.length > 2 && us.filter(r => r.grip > 0.4).length < 2 && me.grip > 0.6) add('lock', 0.9 * f);
  }
  if (fronts.length > 1) {
    if (bites(me) > 0.2) add('melt', Math.min(2.4, 1.1 * (fronts.length - 1)) * bites(me), {who: names(fronts), part: bites(me)});
    else if (me.burst > 0.6 && me.pierce < 0.35 && firm(me) < 0.5) add('blunt', -Math.min(1.8, 0.6 * (fronts.length - 1)), {who: names(fronts)});
  }
  if (them.length < 3) return out;
  const slow = count(r => r.near && !r.moves.length && r.tough > 0.5) >= many, killers = count(r => r.near && r.burst > 0.55 && r.tough < 0.7 && r.reach > 0.55) > 2, all = them.length > 3, total = damage(them), far = count(r => !r.near);
  // Đội địch lệch hẳn về một phía thì cách trị do chính điều đó quyết định.
  if (slow) { if (!me.near && firm(me) < 0.5) add('kite', me.moves.length || me.grip > 0.5 || guards(me) ? 1.6 : 0.6); else if (me.near && firm(me) < 0.5 && me.steady < 0.85) add('brittle', -1.2); }
  else if (all && count(r => r.harm > 0.45 || r.burst > 0.55) < 2) { if (comes(me)) add('weak', 1.2); }
  else if (killers) { if (firm(me) > 0.6) add('sturdy', 1); else if (!me.near && me.moves.length) add('escape', 1.2); }
  else if (all && !fronts.length && far >= many) { if (comes(me)) add('open field', 1.4); }
  else { const {way, by} = lean(core, them); if (by > 0.9 && ANSWER[way](me) > 0.2 && !(way === 'line' && fronts.length > 1)) add('answer', Math.min(1.5, 0.6 * by) * ANSWER[way](me), {way: way === 'clash' && much(me.guard) < 0.5 * ramp(me.far, 0.8, 0.95) ? 'spread' : way}); }
  if (all && total.magic + total.physical > 1.8) for (const [type, other] of [['physical', 'magic'], ['magic', 'physical']]) if (total[other] < total[type] * 0.25 && firm(me) > 0.6) add('onetype', 0.8, {type});
  return out;
}
