// Lab: cho kiến thức thô của từng chiêu (data/abilities.json) gặp nhau rồi rút ra kết luận. Chiêu nào khắc chiêu nào,
// hai tướng cùng đội nối chiêu ra sao, hai tướng gặp nhau ở đường thì chơi thế nào, lựa chọn này hỏng ở đâu trong trận này.
// Hàm thuần, chỉ nói điều suy ra được từ bộ chiêu của cả hai bên. Tướng chưa có chi tiết chiêu thì không kết luận.
import {has, join, cap, facing, isSquishyCarry, damageShare} from './base.js';

/** Khống chế làm mất hoàn toàn quyền điều khiển, ngắt được chiêu đang vận. Trói và giam thì không ngắt được. */
const STOPS = ['suppress', 'stasis', 'banish', 'knockup', 'stun', 'charm', 'fear', 'taunt', 'sleep', 'polymorph', 'pull', 'push'];
const LOCKS = [...STOPS, 'root', 'trap'], AIR = ['knockup', 'push', 'pull'], DENY = ['dodge', 'blind', 'thorns', 'weaken'];

const cache = new WeakMap();
/** Bộ chiêu của một tướng: [[ô chiêu, tập đặc điểm], …]. */
function kit(data, name) {
  if (!data.abilities) return [];
  if (!cache.has(data.abilities)) cache.set(data.abilities, new Map());
  const seen = cache.get(data.abilities);
  if (!seen.has(name)) seen.set(name, Object.entries(data.abilities[name] ?? {}).map(([s, f]) => [s, new Set(f.split(' '))]));
  return seen.get(name);
}
const some = (f, list) => list.some(x => f.has(x));
/** Các ô chiêu có một trong các đặc điểm, trừ chiêu có đặc điểm trong `not`. */
const slots = (data, name, list, not = []) => kit(data, name).filter(([, f]) => some(f, list) && !some(f, not)).map(([s]) => s);
/** Lướt phải nhắm vào địch hoặc phải trúng địch: dùng để áp sát, không dùng để né hay rút lui. */
const NEEDS_FOE = ['aimed', 'onhit'];
const label = s => s === 'P' ? 'nội tại' : s;
const list = l => join(l.map(label));
const upper = s => s ? s[0].toUpperCase() + s.slice(1) : '';

/** Các chiêu khống chế, chiêu đáng ngại nhất đứng trước: chắc trúng, trúng nhiều người, giữ lâu. */
function locksOf(data, name, {not = ['hit'], kinds = LOCKS} = {}) {
  const worth = ([s, f]) => (f.has('cond') ? -4 : 0) + (s === 'R' ? 2 : 0) + (f.has('group') ? 1 : 0) + (f.has('long') ? 1 : 0) + (f.has('aimed') ? 0.5 : 0);
  return kit(data, name).filter(([s, f]) => s !== 'P' && some(f, kinds) && !some(f, not)).sort((a, b) => worth(b) - worth(a));
}
/** Hai chiêu đáng ngại nhất, bỏ chiêu cần điều kiện nếu còn chiêu chắc chắn hơn; xếp lại theo thứ tự Q W E R. */
function top(rows, n = 2) {
  const sure = rows.filter(([, f]) => !f.has('cond')), l = (sure.length ? sure : rows).slice(0, n).map(([s]) => s);
  return l.sort((a, b) => 'QWER'.indexOf(a) - 'QWER'.indexOf(b));
}

/** Hai điều cần biết về bộ chiêu của một tướng: chiêu nào khống chế, chiêu nào cơ động. */
export function traits(data, name) {
  const lock = slots(data, name, LOCKS), move = slots(data, name, ['dash', 'blink']);
  return [lock.length ? `Khống chế: ${list(lock)}.` : 'Không có khống chế cứng.', move.length ? `Cơ động: ${list(move)}.` : 'Không có chiêu cơ động.'];
}

/** Hai khống chế chính của một tướng, để nói tướng đó đóng góp bằng chiêu nào. */
export const mainLocks = (data, name) => top(locksOf(data, name, {not: ['push']})).map(label);

const shotsOf = (data, name) => {
  const rows = kit(data, name).filter(([, f]) => f.has('shot')), main = rows.filter(([s, f]) => s === 'R' || some(f, LOCKS));
  return top(main.length ? main.sort((a, b) => some(b[1], LOCKS) - some(a[1], LOCKS)) : has(data, name, 'projectile') ? rows : []);
};
const flying = (data, n) => (has(data, n, 'dashes') || kit(data, n).some(([s, f]) => s !== 'P' && s !== 'R' && f.has('blink'))) && !has(data, n, 'front') && (has(data, n, 'dps') || has(data, n, 'burst'));

/** Mỗi luật: `by` là chiêu của mình, `vs` là chiêu của họ mà nó xử lý được; `w` là trọng số khi tính gợi ý. */
const RULES = [
  {id: 'stop', w: 0.5, by: (d, a) => top([...locksOf(d, a, {kinds: [...STOPS, 'silence'], not: ['cond']}), ...locksOf(d, a, {kinds: STOPS, not: ['hit']}).filter(([, f]) => f.has('cond'))], 1), vs: (d, b) => slots(d, b, ['channel'])},
  {id: 'guard', w: 0.6, by: (d, a) => slots(d, a, ['guard']), vs: (d, b) => top(locksOf(d, b))},
  {id: 'ground', w: 0.7, by: (d, a) => slots(d, a, ['ground'], ['cond']), vs: (d, b) => slots(d, b, ['dash'], ['unstoppable', 'untouchable']).filter(s => s !== 'P').slice(0, 2)},
  {id: 'deny', w: 0.8, by: (d, a) => slots(d, a, DENY), vs: () => [], ok: (d, a, b) => has(d, b, 'attacks')},
  {id: 'wall', w: 0.4, by: (d, a) => slots(d, a, ['wall']), vs: shotsOf},
  {id: 'immune', w: 0.6, by: (d, a) => slots(d, a, ['immune']), vs: (d, b) => top(locksOf(d, b, {not: []}))},
  {id: 'cleanse', w: 0.6, by: (d, a) => slots(d, a, ['cleanse']), vs: (d, b, a) => top(locksOf(d, b, {not: ['push', 'pull', ...slots(d, a, ['ally']).length ? ['knockup'] : []], kinds: ['stun', 'root', 'charm', 'fear', 'taunt', 'sleep', 'polymorph', 'suppress']}))},
  {id: 'evade', w: 0.35, by: (d, a) => kit(d, a).filter(([s, f]) => f.has('untouchable') && !(s === 'R' && f.has('dash'))).map(([s]) => s).slice(0, 1), vs: (d, b) => top(locksOf(d, b), 1)},
  {id: 'hold', w: 0.5, by: (d, a) => slots(d, a, ['lock']), vs: () => [], ok: (d, a, b) => flying(d, b)},
  {id: 'save', w: 0.5, by: (d, a) => slots(d, a, ['save']), vs: () => [], ok: (d, a, b) => has(d, b, 'burst') && has(d, b, 'dive')},
  {id: 'see', w: 0.3, by: (d, a) => slots(d, a, ['sight']), vs: (d, b) => slots(d, b, ['invis'])},
  {id: 'steal', w: 0.8, by: (d, a) => slots(d, a, ['steal']), vs: () => ['R'], ok: (d, a, b) => has(d, b, 'bigUlt')},
];
const LINKED = new Set(['stop', 'guard', 'ground', 'wall', 'immune', 'cleanse', 'evade', 'see']);

/** Bộ chiêu của `a` xử lý được gì của `b`. Kết luận mạnh nhất đứng trước. */
export function answers(data, a, b) {
  if (!kit(data, a).length) return [];
  const out = [];
  for (const r of RULES) {
    if (r.ok && !r.ok(data, a, b)) continue;
    const by = r.by(data, a), vs = by.length ? r.vs(data, b, a) : [];
    if (!by.length || LINKED.has(r.id) && !vs.length) continue;
    const how = r.id === 'deny' ? DENY.find(x => slots(data, a, [x]).length) : null;
    out.push({id: r.id, by: r.id === 'deny' ? slots(data, a, [how]) : by, vs, how, w: how === 'weaken' && !has(data, a, 'stopsAttacks') ? 0.5 : r.w, helps: slots(data, a, ['ally']).some(s => by.includes(s)) || ['stop', 'ground', 'wall', 'hold', 'see'].includes(r.id) || how === 'blind'});
  }
  return out;
}

const DENIED = {dodge: 'vô hiệu hóa', blind: 'vô hiệu hóa', thorns: 'phản lại', weaken: 'làm yếu'};
/** Lý do chọn tướng, nhìn từ phía tướng đang được cân nhắc. `foes`: [{name, vs}]. */
export function reasonFor(x, foes) {
  const by = upper(list(x.by)), names = join(foes.slice(0, 3).map(f => f.name)), exact = foes.length < 3 ? foes.map(f => `${list(f.vs)} của ${f.name}`).join(' và ') : null;
  const what = general => exact && exact.split(' ').length < 9 ? exact : `${general} của ${names}`;
  return {
    stop: () => `${by} ngắt được ${what('chiêu')}.`, guard: () => `${by} chặn được ${what('khống chế')}.`, ground: () => `${by} chặn được ${what('chiêu lướt')}.`, wall: () => `${by} chặn được ${what('đạn')}.`,
    immune: () => `${by} miễn khống chế của ${names}.`, cleanse: () => `${by} giải được khống chế của ${names}.`, evade: () => `${by} né được ${what('khống chế')}.`, deny: () => `${by} ${DENIED[x.how]} đòn đánh của ${names}.`,
    hold: () => `${by} giữ chân được ${names}.`, save: () => `${by} giữ mạng đồng đội trước ${names}.`, see: () => `${by} phát hiện được ${names}.`, steal: () => `Đánh cắp được R của ${names}.`,
  }[x.id]();
}
/** Điều đáng ngại khi chọn tướng này: chiêu của mình bị họ xử lý. `foes`: [{name, by, vs}]. */
export function worryFor(x, foes) {
  const names = join(foes.slice(0, 3).map(f => f.name)), who = foes.length === 1 ? `${list(foes[0].by)} của ${names}` : names, mine = upper(list([...new Set(foes.flatMap(f => f.vs))].slice(0, 2)));
  return {
    stop: () => `${mine} dễ bị ${names} ngắt.`, guard: () => `${mine} bị ${who} chặn.`, ground: () => `${mine} bị ${who} chặn.`, wall: () => `${mine} bị ${who} chặn.`, immune: () => `Khống chế kém hiệu quả trước ${names}.`,
    cleanse: () => `Khống chế bị ${who} giải.`, evade: () => `${mine} dễ bị ${who} né.`, deny: () => `Đòn đánh bị ${who} ${foes.length === 1 ? DENIED[x.how] : 'hạn chế'}.`, hold: () => `Khó thoát khỏi ${who}.`,
  }[x.id]?.() ?? null;
}
/** Việc cần làm trong trận. `who`: 'me' là chiêu của bạn, 'ally' là chiêu của đồng đội `a`, 'foe' là chiêu của địch `a` khắc bạn (`b`). */
export function tipFor(x, a, b, who) {
  const by = list(x.by), vs = list(x.vs), passive = x.by[0] === 'P';
  if (who === 'me') return {
    stop: () => `Giữ ${by} để ngắt ${vs} của ${b}.`, guard: () => `Giữ ${by} để chặn ${vs} của ${b}.`, wall: () => `Giữ ${by} để chặn ${vs} của ${b}.`, evade: () => `Giữ ${by} để né ${vs} của ${b}.`,
    ground: () => passive ? `Nội tại sẵn sàng thì chặn được ${vs} của ${b}.` : `Giữ ${by} để chặn ${vs} của ${b}.`, deny: () => `Dùng ${by} khi ${b} đánh thường để ${DENIED[x.how]} đòn đánh.`,
    immune: () => passive ? `Nội tại chặn được khống chế đầu tiên của ${b}.` : `Dùng ${by} để không bị ${vs} của ${b} khống chế.`, cleanse: () => `Giữ ${by} để giải ${vs} của ${b}.`,
    hold: () => `Dùng ${by} để giữ chân ${b}, không cần đuổi theo.`, save: () => `Giữ ${by} cho người bị ${b} dồn sát thương.`, see: () => `Dùng ${by} để phát hiện ${b} khi tàng hình.`, steal: () => `Đánh cắp R của ${b} ngay khi có R.`,
  }[x.id]();
  if (who === 'ally') return {
    stop: () => `${a} có ${by} ngắt được ${vs} của ${b}.`, guard: () => `${a} có ${by} chặn được ${vs} của ${b}.`, wall: () => `${a} có ${by} chặn được ${vs} của ${b}.`, ground: () => `${a} có ${by} chặn được ${vs} của ${b}.`,
    deny: () => `${a} có ${by} ${DENIED[x.how]} đòn đánh của ${b}.`, cleanse: () => `${a} có ${by} giải được ${vs} của ${b}.`, hold: () => `Để ${a} dùng ${by} giữ chân ${b}.`, save: () => `${a} có ${by} cứu mục tiêu của ${b}.`, see: () => `${a} có ${by} phát hiện ${b} khi tàng hình.`,
  }[x.id]?.() ?? null;
  const its = passive ? `nội tại của ${a}` : `${by} của ${a}`;
  return {
    stop: () => `${upper(vs)} của bạn dễ bị ${its} ngắt.`, guard: () => `${upper(vs)} của bạn bị ${its} chặn.`, wall: () => `${upper(vs)} của bạn bị ${its} chặn.`, ground: () => `${upper(vs)} của bạn bị ${its} chặn.`,
    deny: () => x.how === 'weaken' ? `Đòn đánh của bạn yếu đi khi trúng ${its}.` : x.how === 'blind' ? `Đòn đánh của bạn trượt khi trúng ${its}.` : `Ngừng đánh thường khi ${its} đang hoạt động.`,
    immune: () => passive ? `${upper(its)} chặn khống chế đầu tiên của bạn.` : `Khống chế không có tác dụng khi ${its} hoạt động.`, cleanse: () => `Giữ thêm một khống chế cho lúc ${a} đã dùng ${by}.`, evade: () => `Chờ ${a} dùng ${by} rồi mới dùng ${vs} của bạn.`,
    hold: () => `Khó thoát khỏi ${its}: không đứng một mình.`, save: () => `Chờ ${its} hết hiệu lực rồi mới dồn sát thương.`, steal: () => `R của bạn có thể bị ${a} đánh cắp.`,
  }[x.id]?.() ?? null;
}

const ORDER = ['stop', 'guard', 'evade', 'wall', 'ground', 'cleanse', 'deny', 'immune', 'hold', 'save', 'steal', 'see'];
const rank = x => ORDER.indexOf(x.id);
/** Một địch, gọn trong hai câu: đội ta xử lý chiêu nào của họ, và chiêu nào của mình bị họ khắc. `alone`: đang đấu đường một mình; `spent`: các chiêu của mình đã dành cho địch khác. Trả về thêm `own`: các chiêu của mình được nhắc tới; `plain`: câu né tránh chung, chỉ dùng khi không có lời khuyên viết riêng. */
export function handle(data, me, allies, foe, {soft = isSquishyCarry(data, me), alone = false, spent = []} = {}) {
  const best = l => l.sort((x, y) => rank(x) - rank(y))[0], mine = best(answers(data, me, foe).filter(x => !x.by.some(s => spent.includes(s)))), known = kit(data, foe).length > 0;
  let tip = mine ? tipFor(mine, me, foe, 'me') : null, own = mine?.by ?? null;
  if (!tip && !alone) {
    const mates = allies.map(a => ({a, x: best(answers(data, a, foe).filter(x => x.helps && tipFor(x, a, foe, 'ally') && !x.by.some(s => spent.includes(`${a} ${s}`))))})).filter(m => m.x).sort((p, q) => rank(p.x) - rank(q.x));
    if (mates[0]) { const [{a, x}] = mates; tip = tipFor(x, a, foe, 'ally'); own = x.by.map(s => `${a} ${s}`); }
  }
  let plain = false;
  if (!tip && known) { ({tip, own} = dodge(data, me, allies, foe, {soft, alone, spent})); plain = !own; }
  const back = best(answers(data, foe, me).filter(x => (x.id !== 'hold' || soft) && (x.id !== 'steal' || has(data, me, 'bigUlt')) && x.id !== 'see'));
  return {tip, warn: back ? tipFor(back, foe, me, 'foe') : null, own, plain};
}

/** Không chiêu nào của đội xử lý riêng được thì nói chiêu cần tránh và cách tránh. */
function dodge(data, me, allies, foe, {soft, alone, spent}) {
  const far = has(data, me, 'ranged'), all = kit(data, foe).filter(([, f]) => some(f, LOCKS)), rows = locksOf(data, foe).filter(([, f]) => !f.has('link')), say = (tip, own = null) => ({tip, own});
  const line = rows.length ? rows : locksOf(data, foe, {not: ['link']}), [s] = top(line, 1), f = line.find(r => r[0] === s)?.[1], [move] = slots(data, foe, ['dash', 'blink'], ['unstoppable', ...NEEDS_FOE]).filter(x => x !== 'P' && x !== 'R');
  if (soft && has(data, foe, 'dive') && !slots(data, foe, ['unstoppable']).length) {
    const mine = locksOf(data, me).filter(([x]) => !spent.includes(x)), near = mine.filter(([x]) => x !== 'R'), [cc] = top(near.length ? near : mine, 1), guard = alone ? null : allies.find(n => has(data, n, 'peel'));
    if (cc) return say(`Giữ ${cc} để ngăn ${foe} áp sát.`, [cc]);
    if (guard) return say(`Đứng cạnh ${guard} khi chưa rõ vị trí ${foe}.`);
  }
  if (!f) {
    const [link, how] = kit(data, foe).find(([, x]) => x.has('link')) ?? [];
    if (link) return say(how.has('cond') ? `Lùi lại ngay sau khi trúng đòn để tránh ${link} của ${foe}.` : `Tránh bước vào ${link} của ${foe}.`);
    const [hush] = slots(data, foe, ['silence']);
    if (hush) return say(`${hush} của ${foe} gây câm lặng: dùng chiêu trước khi ${foe} áp sát.`);
    if (all.some(([x]) => x === 'P')) return say(`Nội tại của ${foe} gây khống chế: không trao đổi kéo dài.`);
    if (move) return say(`${foe} đã dùng ${move} thì khó rút lui: tấn công ngay lúc đó.`);
    if (has(data, foe, 'ranged')) return say(far ? `${foe} không có khống chế: có thể trao đổi trực diện.` : `${foe} không có khống chế: áp sát ngay khi có đồng đội.`);
    return say(far ? `${foe} không có khống chế: giữ khoảng cách và lùi dần khi bị đuổi.` : `${foe} không có khống chế: rút lui ngay khi bất lợi, không đấu tay đôi kéo dài.`);
  }
  const [flee] = slots(data, me, ['dash', 'blink'], NEEDS_FOE).filter(x => x !== 'P' && x !== 'R' && !spent.includes(x));
  if (f.has('aimed')) return say(`${s} của ${foe} không né được: ${alone ? `chỉ vào tầm khi ${foe} đã dùng ${s}` : `tránh đứng một mình trong tầm của ${foe}`}.`);
  if (flee && !(f.has('group') && s === 'R')) return say(`Giữ ${flee} để né ${s} của ${foe}.`, [flee]);
  if (f.has('shot')) return say(`Không đứng thẳng hàng với ${foe} khi ${foe} còn ${s}.`);
  return say(f.has('group') && s === 'R' && !alone ? `Tránh đứng gần đồng đội khi ${foe} còn R.` : `Giữ khoảng cách khi ${foe} còn ${s}.`);
}

/** `a` và `b` cùng đội thì nối chiêu ra sao. */
export function combos(data, a, b) {
  if (!kit(data, a).length || !kit(data, b).length) return [];
  return [...oneWay(data, a, b), ...oneWay(data, b, a)].sort((x, y) => y.w - x.w);
}
function oneWay(data, a, b) {
  const out = [], add = (w, text) => out.push({w, text, who: [a, b]}), is = (n, t) => has(data, n, t), sure = kinds => top(locksOf(data, a, {kinds, not: ['cond', 'hit']}), 1)[0];
  const diver = is(a, 'engage') || is(a, 'dive'), jump = slots(data, a, ['dash', 'blink'], ['cond']).find(s => s !== 'P');
  const air = sure(['knockup']), group = kit(data, a).filter(([s, f]) => s !== 'P' && f.has('group') && some(f, LOCKS) && !some(f, ['cond', 'channel'])).sort(([x], [y]) => (y === 'R') - (x === 'R'))[0]?.[0];
  if (air && slots(data, b, ['needsAir']).length) add(3, `${a} hất tung bằng ${air}, ${b} nối R.`);
  if (slots(data, b, ['ball']).length && diver && jump) add(3, `${b} đặt quả cầu lên ${a}, dùng R khi ${a} áp sát.`);
  else if (group && (is(a, 'engage') || group === 'R') && slots(data, b, ['follow']).length) add(2.5, `${a} khống chế cả nhóm bằng ${group}, ${b} nối R.`);
  if (slots(data, b, ['escort']).length && diver && jump) add(2, is(b, 'bigUlt') ? `${a} áp sát trước, ${b} dùng R bay theo.` : `${b} dùng R bảo vệ ${a} khi áp sát.`);
  const hold = top(locksOf(data, a, {not: ['cond', 'hit', 'push']}).filter(([, f]) => f.has('long') || is(b, 'burst')), 1)[0], [link] = slots(data, b, ['link']);
  if (hold && link) add(2.5, b === 'Caitlyn' ? `${a} giữ chân bằng ${hold}, ${b} đặt bẫy ${link} nối tiếp.` : `${a} khống chế bằng ${hold}, ${b} dùng ${link} trói nối tiếp.`);
  const shooter = is(b, 'attacks') && is(b, 'dps'), needy = shooter && (is(b, 'immobile') || is(b, 'dive') || is(b, 'reset'));
  const [haste] = slots(data, a, ['haste']), [reach] = slots(data, a, ['reach']), [guard] = slots(data, a, ['guard']).filter(s => slots(data, a, ['ally']).includes(s)), [save] = slots(data, a, ['save']);
  if (haste && shooter) add(2.5, `${a} dùng ${haste} tăng tốc đánh cho ${b}.`);
  if (reach && shooter && is(b, 'ranged')) add(2.5, `${a} dùng ${reach} tăng tầm bắn cho ${b}.`);
  if (guard && is(b, 'dive') && !slots(data, b, ['guard', 'immune']).length) add(2.5, `${a} dùng ${guard} để ${b} áp sát mà không bị khống chế.`);
  if (save && needy && !slots(data, a, ['escort']).length) add(2, `${a} giữ ${save} để cứu ${b} giữa giao tranh.`);
  if (slots(data, a, ['ferry']).length && is(b, 'engage') && is(b, 'front')) add(2.5, `${a} dùng R đưa ${b} vào giữa đội hình địch.`);
  if (slots(data, a, ['proc']).length && shooter && is(b, 'ranged')) add(2, `${b} đánh nhanh, kích hoạt choáng từ nội tại của ${a}.`);
  return out;
}

const tempo = (data, n) => (has(data, n, 'early') ? 1 : 0) - (has(data, n, 'late') ? 1 : 0);
const CLOSE = [['dash', 'blink', 'pull', 'untouchable']];
const OUT = [['push'], LOCKS, ['dodge', 'blind', 'guard', 'silence'], ['dash', 'blink', 'untouchable']];
/** Chiêu `foe` dùng để đẩy mình ra hoặc thoát đi. Hết chiêu này mới là lúc trao đổi. */
function keyOf(data, foe, kinds) {
  for (const k of kinds) {
    const l = kit(data, foe).filter(([s, f]) => s !== 'P' && s !== 'R' && some(f, k) && !f.has('cond') && !f.has('link') && !(kinds === OUT && k.includes('dash') && some(f, NEEDS_FOE))).map(([s]) => s);
    if (l.length) return l[0];
  }
  return null;
}
/** `foe` đánh xa và có chiêu giữ khoảng cách, hoặc mình không có chiêu tiếp cận: đứng cùng đường là chịu thiệt. */
export const outranged = (data, me, foe) => has(data, foe, 'ranged') && !has(data, me, 'ranged') && Boolean(keyOf(data, foe, OUT) || !keyOf(data, me, CLOSE));
/** Nhịp của một tướng (data/rhythm.json): sức ở bốn mốc, kiểu trao đổi, tốc độ dọn lính, kiểu dọn rừng. Tướng chưa có thì tính theo đặc điểm. */
export function rhythm(data, n) {
  const is = t => has(data, n, t), row = data.rhythm?.[n] ?? `${is('early') === is('late') ? 3333 : is('early') ? 4433 : 2234} ${is('ranged') ? 'poke' : is('dps') ? 'long' : 'short'} 2`, [pace, style, push, clear = 'clear'] = row.split(' ');
  return {pace: [...pace].map(Number), style, push: Number(push), clear};
}
export const STAGES = ['Cấp 1–2', 'Cấp 3–4', 'Cấp 5', 'Trang bị đầu'];
const LEAN = [0, 0.5, 1, 1.5, 2, 2.5];
/** Bốn mốc của một đường: 1 là mình mạnh hơn, -1 là địch mạnh hơn. Sức của hai bên cộng với khắc chế và, ở đường Baron, tầm đánh. */
export function stages(data, us, foes, lane) {
  const mean = (l, i) => l.reduce((s, n) => s + rhythm(data, n).pace[i], 0) / l.length, few = us.length + foes.length < 4 ? 1 : 0.7, clamp = x => Math.max(-2.5, Math.min(2.5, x));
  // Khắc chế nhờ mạnh sớm (early) thì chỉ tính trước khi có trang bị đầu.
  const sum = ok => data.counters.reduce((s, c) => s + (!ok(c) ? 0 : us.includes(c.by) && foes.includes(c.vs) ? LEAN[c.power] : us.includes(c.vs) && foes.includes(c.by) ? -LEAN[c.power] : 0), 0), lasting = sum(c => !c.early), sooner = sum(c => c.early);
  const reach = lane !== 'baron' ? 0 : outranged(data, foes[0], us[0]) ? 1 : outranged(data, us[0], foes[0]) ? -1 : 0, lean = i => clamp(lasting + reach + (i < 3 ? sooner : 0)) * few;
  const marks = [0, 1, 2, 3].map(i => { const d = mean(us, i) - mean(foes, i) + lean(i), side = Math.sign(d); return Math.abs(d) >= (lean(i) * side > 0 ? 1 : 1.5) * few ? side : 0; });
  // Khắc chế rõ ràng thì muộn nhất là khi có trang bị đầu phải thấy lợi thế; khắc chế nhờ mạnh sớm thì phải thấy từ cấp 3.
  if (Math.abs(lasting) >= 1.5) marks[3] = Math.sign(lasting);
  if (Math.abs(sooner) >= 1.5) marks[1] = Math.sign(sooner);
  // Một mốc cân sức nằm giữa hai mốc cùng bên thì coi như cùng bên, tránh vẽ ra nhịp lên xuống không có thật.
  return marks.map((x, i) => !x && marks[i - 1] && marks[i - 1] === marks[i + 1] ? marks[i - 1] : x);
}
/** Bên nào có lợi thế ở đường: chênh ít nhất hai mốc, hoặc một mốc khi đã có khắc chế. */
export const edgeOf = (marks, countered) => { const s = marks.reduce((x, y) => x + y, 0); return Math.abs(s) >= (countered ? 1 : 2) ? Math.sign(s) : 0; };

const FROM = ['ngay từ đầu', 'từ cấp 3', 'từ cấp 5', 'khi có trang bị đầu'], BEFORE = ['', 'trước cấp 3', 'trước cấp 5', 'trước khi có trang bị đầu'];
/** Bốn mốc viết thành câu, cho bản chép ra chữ. Hai bên ngang nhau thì không nói. */
export function stageText(marks, foe) {
  const up = marks.indexOf(1), down = marks.indexOf(-1), end = x => marks.lastIndexOf(x) + 1;
  if (up < 0 && down < 0) return null;
  if (down < 0) return up ? `Trao đổi cầm chừng với ${foe} lúc đầu, chủ động giao tranh ${FROM[up]}.` : end(1) > 3 ? `Có lợi thế trước ${foe} ngay từ đầu, gây áp lực liên tục.` : `Gây áp lực lên ${foe} ${BEFORE[end(1)]}, sau đó hai bên cân sức.`;
  if (up < 0) return down ? `Giao tranh với ${foe} ${BEFORE[down]}, sau mốc đó ${foe} mạnh hơn.` : end(-1) > 3 ? `${foe} có lợi thế ngay từ đầu: giữ máu, chấp nhận nhường lính.` : `Nhường ${foe} ${BEFORE[end(-1)]}, sau đó hai bên cân sức.`;
  return up < down ? `Gây áp lực lên ${foe} ${BEFORE[down]}, sau đó tránh đấu tay đôi.` : `Nhường ${foe} ${BEFORE[up]}, sau đó chủ động giao tranh.`;
}

/** Trao đổi với đối thủ này bằng cách nào: tầm đánh trước, rồi tới kiểu trao đổi của hai bên, luôn gắn với chiêu cần chờ. */
export function how(data, me, foe, marks) {
  const far = n => has(data, n, 'ranged'), known = kit(data, foe).length > 0, out = keyOf(data, foe, OUT), mine = keyOf(data, me, CLOSE), strong = marks[0] + marks[1] > 0, weak = marks[0] + marks[1] < 0;
  const when = out ? `khi ${foe} đã dùng ${out}` : 'khi lính của bạn đông hơn';
  if (far(foe) && !far(me)) {
    if (strong) return `${foe} đánh xa nhưng yếu khi bị áp sát: ${mine ? `dùng ${mine} ` : 'tiến lên '}${when}.`;
    if (!mine) return `${foe} đánh xa, bạn khó tiếp cận: ăn lính gần trụ, chỉ tiến lên khi ${out ? `${foe} đã dùng ${out} hoặc ` : ''}có đồng đội.`;
    return out || !known ? `${foe} đánh xa: ăn lính an toàn, chỉ áp sát khi ${out ? `${foe} đã dùng ${out}` : 'có đồng đội hỗ trợ'}.` : `${foe} đánh xa nhưng khó giữ khoảng cách: áp sát bằng ${mine} khi ${foe} tiến lên ăn lính.`;
  }
  if (far(me) && !far(foe)) {
    const come = keyOf(data, foe, [['dash', 'blink', 'pull']]);
    if (!known) return `Cấu rỉa mỗi khi ${foe} ăn lính, lùi lại khi ${foe} áp sát.`;
    return come ? `Cấu rỉa mỗi khi ${foe} ăn lính, lùi lại nếu ${foe} còn ${come} để áp sát.` : `${foe} khó áp sát: giữ khoảng cách và cấu rỉa mỗi khi ${foe} ăn lính.`;
  }
  const a = rhythm(data, me).style, b = rhythm(data, foe).style, says = {
    long: {long: strong ? `Giao tranh ${when} và đánh dài, ${foe} khó đánh trả ở đầu trận.` : weak ? `Tránh đánh dài với ${foe} ở đầu trận, chỉ giao tranh ${when}.` : `Bạn và ${foe} đều mạnh khi đánh dài: chỉ giao tranh ${when}.`,
      short: weak ? `Tránh để ${foe} trao đổi ngắn liên tục, chỉ giao tranh ${when}.` : `${foe} chỉ có lợi khi trao đổi ngắn: giao tranh ${when} và bám sát mục tiêu.`, allin: `Giữ máu cao để chịu được loạt chiêu của ${foe}, sau đó phản công và đánh dài.`, poke: weak ? `Giữ máu trước đòn cấu rỉa của ${foe}, chỉ tiến lên ${when}.` : `${foe} yếu khi bị đánh gần: tiến lên ${when} và bám sát mục tiêu.`},
    short: {long: `Trao đổi ngắn ${when} rồi lùi ngay, ${foe} mạnh khi đánh dài.`, short: `Trao đổi ngắn ${when}, lùi trước khi ${foe} hồi chiêu.`, allin: `Trao đổi ngắn, giữ máu cao vì ${foe} chỉ lao vào khi đủ sức hạ gục.`, poke: weak ? `Né đòn cấu rỉa của ${foe}, chỉ trao đổi ngắn ${when}.` : `Áp sát trao đổi ngắn ${when}, tránh đứng xa để ${foe} cấu rỉa.`},
    allin: {long: `Tránh đánh dài với ${foe}: dồn hết chiêu ${when}, chưa hạ được thì lùi.`, short: `Chờ ${foe} mất máu rồi dồn hết chiêu ${when}.`, allin: `Bạn và ${foe} đều dồn sát thương nhanh: chỉ giao tranh ${when}.`, poke: `Giữ máu trước đòn cấu rỉa của ${foe}, dồn hết chiêu ${when}.`},
    poke: {long: `Cấu rỉa rồi lùi, tránh để ${foe} áp sát vì ${foe} mạnh khi đánh dài.`, short: `Cấu rỉa ngoài tầm chiêu của ${foe}, chỉ tiến lên ${when}.`, allin: `Cấu rỉa nhưng giữ khoảng cách, dành chiêu tự vệ cho lúc ${foe} lao vào.`, poke: `Bạn và ${foe} đều cấu rỉa: né chiêu của địch trước, đáp trả ${when}.`},
  };
  return says[a][b];
}
/** Hai tướng gặp nhau ở đường đơn. */
export const duel = (data, me, foe, lane) => how(data, me, foe, stages(data, [me], [foe], lane));

/** Xử lý đợt lính theo bốn mốc và ai dọn lính nhanh hơn. Không có gì riêng để nói thì trả về null. */
export function wave(data, us, foes, marks, lane) {
  const push = l => l.reduce((s, n) => s + rhythm(data, n).push, 0) / l.length, p = push(us) - push(foes), first = marks[0] + marks[1], later = marks[2] + marks[3], foe = join(foes);
  if (lane === 'dragon' || lane === 'support') {
    if (first < 0) return p > 0 ? 'Dọn lính sớm bằng chiêu rồi lùi, tránh đứng lại giao tranh.' : `Để lính dồn về gần trụ, lùi lại khi ${foe} sắp lên cấp 2.`;
    return p > 0 ? 'Đội dọn lính nhanh hơn: lên cấp 2 trước rồi giao tranh ngay.' : first > 0 ? 'Đẩy lính cùng nhau từ đợt đầu để lên cấp 2 trước.' : p < 0 ? `${foe} dọn lính nhanh hơn: lùi lại khi địch sắp lên cấp 2.` : null;
  }
  if (lane === 'baron') {
    if (first > 0) return `Giữ đợt lính ở phía bạn, buộc ${foe} đi xa trụ để ăn lính.`;
    if (first < 0) return p > 0 ? 'Dọn lính bằng chiêu rồi lùi, tránh đứng lại tranh từng lính.' : 'Để lính dồn về gần trụ, bỏ những lính quá xa.';
    if (later) return later > 0 ? 'Giữ lính ở giữa đường, chờ tới lúc bạn mạnh hơn.' : `Đẩy lính lấy lớp giáp trụ trước khi ${foe} mạnh lên.`;
    return p > 0 ? 'Bạn dọn lính nhanh hơn: đẩy trước rồi cắm mắt ở sông.' : p < 0 ? `${foe} dọn lính nhanh hơn: giữ máu, ăn đủ lính dưới trụ.` : null;
  }
  if (first < 0) return p > 0 ? `Dọn lính sớm bằng chiêu rồi lùi, tránh đấu tay đôi với ${foe}.` : p < 0 ? `${foe} đẩy lính nhanh và dễ rời đường: báo đồng đội khi ${foe} biến mất.` : 'Giữ lính ở gần trụ, chờ rừng hỗ trợ thay vì tự giao tranh.';
  if (first > 0) return p < 0 ? `Ép máu ${foe} khi ${foe} tiến lên dọn lính.` : `Ép máu ${foe} trước, đẩy lính khi ${foe} phải lùi rồi hỗ trợ đường bên.`;
  return p > 0 ? `Bạn dọn lính nhanh hơn ${foe}: đẩy trước rồi hỗ trợ đường bên.` : p < 0 ? `${foe} dọn lính nhanh hơn: báo đồng đội khi ${foe} rời đường.` : later ? later > 0 ? 'Giữ lính ở giữa đường, chờ tới lúc bạn mạnh hơn.' : `Đẩy lính và hỗ trợ đường bên trước khi ${foe} mạnh lên.` : null;
}

/** Đường Rồng hai đấu hai: chờ chiêu nào của ai, bên nào mạnh sớm. `mate` có thể chưa biết. */
export function botLane(data, me, lane, mate, foes, marks) {
  const first = marks[0] + marks[1], them = join(foes);
  const [foe, key] = foes.map(n => [n, keyOf(data, n, OUT)]).filter(x => x[1]).sort((a, b) => (has(data, b[0], 'cc') ? 1 : 0) - (has(data, a[0], 'cc') ? 1 : 0))[0] ?? [], when = foe ? `khi ${foe} đã dùng ${key}` : 'khi lính của đội đông hơn';
  if (first > 0) return `${mate ? `Bạn và ${mate}` : 'Bạn'} mạnh hơn ${them} ở đầu trận: giao tranh ngay ${when}.`;
  if (first < 0) return `${them} mạnh hơn ở đầu trận: ${lane === 'support' ? `đứng gần ${mate ?? 'xạ thủ'}` : 'ăn lính an toàn'}, chỉ trao đổi ${when}.`;
  return `Cân sức với ${them}: chỉ trao đổi ${when}.`;
}
/** Hai người cùng đường nối chiêu ra sao: cặp chiêu đặc biệt trước, sau đó là khống chế rồi dồn sát thương. */
export function laneCombo(data, me, mate) {
  const [best] = combos(data, me, mate), lock = n => top(locksOf(data, n, {not: ['cond', 'push']}).filter(([s]) => s !== 'R'), 1)[0], mine = lock(me), theirs = lock(mate);
  if (best) return best.text;
  if (mine && isSquishyCarry(data, mate)) return `Bạn khống chế bằng ${mine}, ${mate} dồn sát thương ngay sau đó.`;
  return theirs && isSquishyCarry(data, me) ? `${mate} khống chế bằng ${theirs}, bạn dồn sát thương ngay sau đó.` : null;
}

/** Đi lệch vị trí mà chưa biết đối thủ thì nói theo kiểu tướng, đúng việc của đường đang đi. */
export function offLane(data, me, lane) {
  const cc = top(locksOf(data, me, {not: ['cond']}).filter(([s]) => s !== 'R'), 1)[0], far = has(data, me, 'ranged');
  if (lane === 'jungle') return cc ? `Dọn rừng đều, chỉ gank khi ${cc} sẵn sàng.` : 'Dọn rừng đều, chỉ gank đường có đồng đội mang khống chế.';
  if (lane === 'support') return cc ? `Đứng trước xạ thủ, dành ${cc} cho kẻ áp sát đầu tiên.` : 'Nhường lính cho xạ thủ, cắm mắt và trao đổi khi đối thủ ăn lính.';
  return far ? 'Giữ khoảng cách, cấu rỉa khi đối thủ ăn lính và không đẩy quá sông.' : tempo(data, me) > 0 ? 'Trao đổi sớm trước khi đối thủ có trang bị, lùi lại khi thiếu chiêu.' : 'Ăn lính an toàn, chờ đủ trang bị đầu tiên rồi mới trao đổi.';
}

/** Lựa chọn này hỏng ở đâu trong trận này và xoay xở thế nào. Không có gì đáng lo thì trả về null. */
export function adapt(data, draft) {
  const {me, lane} = draft, foes = Object.values(draft.enemies), allies = Object.values(draft.allies), is = (n, t) => has(data, n, t), out = [];
  if (foes.length < 3 || !me) return null;
  const by = f => foes.filter(f), hitters = by(n => is(n, 'attacks')), dealt = t => by(n => data.champions[n].dmg === t && damageShare(data, n) > 0.2), ap = dealt('ap'), ad = dealt('ad');
  const [deny] = slots(data, me, DENY), cc = top(locksOf(data, me), 1)[0], killer = by(n => is(n, 'dive') && is(n, 'burst'))[0] ?? by(n => is(n, 'dive'))[0], add = (w, problem, fix) => out.push({w, problem, fix});
  if (deny && is(me, 'front') && hitters.length < 2 && ap.length > 2) {
    const next = killer ? is(me, 'engage') ? `, mở giao tranh xong thì quay lại chặn ${killer}` : cc ? `, dành ${cc} cho ${killer}` : '' : cc ? `, đóng góp bằng ${cc} thay vì đứng đỡ đòn đánh` : '';
    add(2 + ap.length / 2, `Địch chủ yếu gây sát thương phép nên ${slots(data, me, ['thorns']).length ? 'khả năng phản đòn của ' : ''}${label(deny)} ít tác dụng.`, `Ưu tiên kháng phép${next}.`);
  }
  if (is(me, 'resistsMagic') && ad.length > 2 && ap.length < 2) add(2.5, 'Địch chủ yếu gây sát thương vật lý, kháng phép sẵn có ít tác dụng.', `Ưu tiên giáp${cc ? `, dùng ${cc} theo đồng đội thay vì vào trước` : ' và tham gia giao tranh sau đồng đội'}.`);
  if (is(me, 'attacks')) {
    const wall = by(n => is(n, 'stopsAttacks'));
    if (wall.length) add(1.1 * wall.length, `Đòn đánh của bạn bị ${join(wall.map(n => `${label(slots(data, n, DENY)[0] ?? 'chiêu')} của ${n}`).slice(0, 2))} hạn chế.`, 'Đánh mục tiêu khác tới khi hiệu ứng hết.');
  }
  const dives = by(n => is(n, 'dive'));
  if (is(me, 'immobile') && isSquishyCarry(data, me) && dives.length > 1) {
    const guard = [draft.allies.support, ...allies].find(n => n && is(n, 'peel'));
    add(0.95 * dives.length, `${join(dives.slice(0, 3))} đều áp sát được bạn.`, guard ? `Luôn đứng cạnh ${guard}${cc ? `, giữ ${cc} để tự vệ` : ''}.` : `Đội không có tướng bảo vệ: đứng xa hơn, mua trang bị phòng thủ sớm${cc ? `, giữ ${cc} để tự vệ` : ''}.`);
  }
  const tanks = by(n => is(n, 'front'));
  if (is(me, 'burst') && is(me, 'dive') && !is(me, 'antitank') && !is(me, 'front') && tanks.length > 2) add(0.8 * tanks.length, `Địch có ${join(tanks.slice(0, 3))} đỡ đòn, khó hạ gục nhanh.`, `Đi cùng đội, ưu tiên trang bị xuyên ${data.champions[me].dmg === 'ap' ? 'kháng phép' : 'giáp'}, chỉ kết liễu mục tiêu đã thấp máu.`);
  const [channel] = slots(data, me, ['channel']).filter(s => s === 'R'), stoppers = channel ? by(n => answers(data, n, me).some(x => x.id === 'stop')) : [];
  if (stoppers.length > 2) add(0.6 * stoppers.length, `${join(stoppers.slice(0, 3))} đều ngắt được R của bạn.`, 'Chờ địch dùng hết khống chế rồi mới kích hoạt R.');
  const ground = by(n => is(n, 'stopsDashes'));
  if (ground.length && (is(me, 'dashes') || is(me, 'leap'))) {
    const x = answers(data, ground[0], me).find(y => y.id === 'ground');
    if (x) add(ground.length + (lane && facing(Object.keys(draft.enemies).find(l => draft.enemies[l] === ground[0]), lane) ? 1 : 0.4), `${upper(list(x.vs))} của bạn bị ${list(x.by)} của ${ground[0]} chặn.`, x.by[0] === 'P' ? `Chờ ${ground[0]} mất nội tại rồi mới lướt vào.` : `Buộc ${ground[0]} dùng ${list(x.by)} trước rồi mới lướt vào.`);
  }
  const [worst] = out.sort((a, b) => b.w - a.w);
  return worst && worst.w >= 1.8 ? {problem: worst.problem, fix: worst.fix, w: cap(worst.w, 5)} : null;
}
