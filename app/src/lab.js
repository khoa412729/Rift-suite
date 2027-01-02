// Lab: cho kiến thức thô của từng chiêu (data/abilities.json) gặp nhau rồi rút ra kết luận. Chiêu nào khắc chiêu nào,
// hai tướng cùng đội nối chiêu ra sao, hai tướng gặp nhau ở đường thì chơi thế nào, lựa chọn này hỏng ở đâu trong trận này.
// Hàm thuần, chỉ nói điều suy ra được từ bộ chiêu của cả hai bên. Tướng chưa có chi tiết chiêu thì không kết luận.
import {has, join, cap, facing, isSquishyCarry, damageShare} from './base.js';
import {combos} from './why.js';
import {armed, cast, coreOf, done, keep} from './tell.js';
import {known, kitOf} from '../../lab/unit.js';
import {leansOnAttacks} from '../../lab/fight.js';
import {styleOf} from '../../lab/clash.js';
import {sides, swings} from '../../lab/role.js';
import {bleedOf, cageOf, delayedMarkOf, duskOf, hookOf, followOf, latchOf, setOf, streamOf, trapOf, zoneOf} from '../../lab/lane.js';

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
/** Khống chế đến từ nội tại, tính khi tướng đó không có chiêu khống chế nào khác. Chỉ dùng cho phía miễn hoặc giải khống chế: khiên chặn chiêu thì phải nói rõ là chặn chiêu nào. */
const orPassive = (data, b, l, kinds = LOCKS) => l.length ? l : slots(data, b, kinds).filter(s => s === 'P');
/** Sống nhờ đòn đánh: có nhãn, hoặc Core cho thấy phần lớn sát thương đáng kể đến từ đòn đánh. */
const hitter = (data, n) => has(data, n, 'attacks') || Boolean(data.core) && known(coreOf(data), n) && swings(coreOf(data), n);
const flying = (data, n) => (has(data, n, 'dashes') || kit(data, n).some(([s, f]) => s !== 'P' && s !== 'R' && f.has('blink'))) && !has(data, n, 'front') && (has(data, n, 'dps') || has(data, n, 'burst'));

/** Chiêu khống chế phải chuẩn bị trước vài giây: đặt thành vùng, hay đánh dấu rồi chờ. */
/** Chiêu phải vận ở chỗ khuất rồi mới khống chế được thì tới muộn, không dùng để ngắt chiêu (Fiddlesticks). */
const duskKey = (data, n) => data.core && known(coreOf(data), n) ? duskOf(coreOf(data), n)?.ult ?? null : null;
/** Chiêu giữ mục tiêu trong tầm để đứng vận chiêu chính: còn chiêu khác ngắt được thì để dành chiêu này. */
const lureKey = (data, n) => data.core && known(coreOf(data), n) ? streamOf(coreOf(data), n, Object.keys(data.builds[n] ?? {})[0])?.lure ?? null : null;
const lateStop = (data, n, key) => {
  if (!data.core || !known(coreOf(data), n)) return false;
  const f = kitOf(coreOf(data), n).find(k => k.key === key)?.f;
  return delayedMarkOf(coreOf(data), n)?.key === key || Boolean(f?.has.has('guard') && f.has.has('cond'));
};
const plantOf = (data, n) => data.core && known(coreOf(data), n) ? zoneOf(coreOf(data), n)?.key ?? null : null;
/** Những khống chế gỡ được. Hất tung thì chỉ tự gỡ được cho mình. */
const FREED = ['stun', 'root', 'charm', 'fear', 'taunt', 'sleep', 'polymorph', 'suppress'];
/** Mỗi luật: `by` là chiêu của mình, `vs` là chiêu của họ mà nó xử lý được; `w` là trọng số khi tính gợi ý. */
/** Chiêu cuối nhốt người thì không phải đợi người đó dùng chiêu né; bẫy đặt sẵn cũng vậy. */
const jail = (data, n) => data.core ? cageOf(coreOf(data), n) : null;
/** Bẫy đặt dưới đất: đặt sẵn từ trước, không phải chiêu khống chế bắn ra khi cần. */
const laid = (data, n) => data.core?.champions[n] ? trapOf(coreOf(data), n)?.key ?? null : null;
// Chiêu thường của địch thì ngắt bằng chiêu thường, giữ chiêu cuối cho việc lớn hơn. Vùng phải đặt trước vài giây thì không kịp ngắt.
const RULES = [
  {id: 'stop', w: 0.5, by: (d, a, b) => { const rows = [...locksOf(d, a, {kinds: [...STOPS, 'silence'], not: ['cond']}), ...locksOf(d, a, {kinds: STOPS, not: ['hit']}).filter(([, f]) => f.has('cond'))].filter(([s]) => s !== plantOf(d, a) && s !== duskKey(d, a) && !lateStop(d, a, s)).filter(([s], _, l) => l.length < 2 || s !== lureKey(d, a)), cheap = slots(d, b, ['channel']).includes('R') ? [] : rows.filter(([s, f]) => s !== 'R' && !f.has('cond')); return top(cheap.length ? cheap : rows, 1); }, vs: (d, b) => slots(d, b, ['channel'])},
  {id: 'guard', w: 0.6, by: (d, a) => slots(d, a, ['guard']), vs: (d, b) => top(locksOf(d, b))},
  {id: 'ground', w: 0.7, by: (d, a) => slots(d, a, ['ground'], ['cond']), vs: (d, b) => slots(d, b, ['dash'], ['unstoppable', 'untouchable']).filter(s => s !== 'P').slice(0, 2)},
  {id: 'deny', w: 0.8, by: (d, a) => slots(d, a, DENY), vs: () => [], ok: (d, a, b) => hitter(d, b)},
  {id: 'wall', w: 0.4, by: (d, a) => slots(d, a, ['wall']), vs: shotsOf},
  {id: 'immune', w: 0.6, by: (d, a) => slots(d, a, ['immune']), vs: (d, b) => orPassive(d, b, top(locksOf(d, b, {not: []})))},
  {id: 'cleanse', w: 0.6, by: (d, a) => slots(d, a, ['cleanse']), vs: (d, b, a) => orPassive(d, b, top(locksOf(d, b, {not: ['push', 'pull', ...slots(d, a, ['ally']).length ? ['knockup'] : []], kinds: FREED})), FREED)},
  {id: 'evade', w: 0.35, by: (d, a) => kit(d, a).filter(([s, f]) => f.has('untouchable') && !(s === 'R' && f.has('dash'))).map(([s]) => s).slice(0, 1), vs: (d, b) => top(locksOf(d, b).filter(([s, f]) => !f.has('trap') && ![jail(d, b), laid(d, b), duskKey(d, b)].includes(s)), 1)},
  {id: 'hold', w: 0.5, by: (d, a) => slots(d, a, ['lock']), vs: () => [], ok: (d, a, b) => flying(d, b)},
  {id: 'outlast', w: 0.5, by: (d, a) => slots(d, a, ['undying']), vs: (d, b) => slots(d, b, ['finish'])},
  {id: 'far', w: 0.4, by: (d, a) => slots(d, a, ['far']), vs: () => [], ok: (d, a, b) => has(d, b, 'ranged') && (has(d, b, 'dps') || has(d, b, 'burst') || has(d, b, 'poke'))},
  {id: 'save', w: 0.5, by: (d, a) => slots(d, a, ['save']), vs: () => [], ok: (d, a, b) => has(d, b, 'burst') && has(d, b, 'dive')},
  {id: 'see', w: 0.3, by: (d, a) => slots(d, a, ['sight']), vs: (d, b) => slots(d, b, ['invis'])},
  {id: 'steal', w: 0.8, by: (d, a) => slots(d, a, ['steal']), vs: () => ['R'], ok: (d, a, b) => has(d, b, 'bigUlt')},
];
const LINKED = new Set(['stop', 'outlast', 'guard', 'ground', 'wall', 'immune', 'cleanse', 'evade', 'see']);

/** Bộ chiêu của `a` xử lý được gì của `b`. Kết luận mạnh nhất đứng trước. */
export function answers(data, a, b) {
  if (!kit(data, a).length) return [];
  const out = [];
  for (const r of RULES) {
    if (r.ok && !r.ok(data, a, b)) continue;
    const by = r.by(data, a, b), vs = by.length ? r.vs(data, b, a) : [];
    if (!by.length || LINKED.has(r.id) && !vs.length) continue;
    const how = r.id === 'deny' ? DENY.find(x => slots(data, a, [x]).length) : null;
    out.push({id: r.id, ...r.id === 'stop' && {prime: armed(data, a, by[0]).prime}, by: r.id === 'deny' ? slots(data, a, [how]) : by, vs, how, ...r.id === 'evade' && vs[0] === plantOf(data, b) && setOf(coreOf(data), b, vs[0]) === 'step' && {plant: true}, w: how === 'weaken' && !has(data, a, 'stopsAttacks') ? 0.5 : r.w, self: !slots(data, a, ['ally']).some(s => by.includes(s)), helps: slots(data, a, ['ally']).some(s => by.includes(s)) || ['stop', 'ground', 'wall', 'hold', 'see'].includes(r.id) || how === 'blind'});
  }
  return out;
}

const DENIED = {dodge: 'vô hiệu hóa', blind: 'vô hiệu hóa', thorns: 'phản lại', weaken: 'làm yếu'};
/** Việc cần làm trong trận. `who`: 'me' là chiêu của bạn, 'ally' là chiêu của đồng đội `a`, 'foe' là chiêu của địch `a` khắc bạn (`b`). */
export function tipFor(x, a, b, who) {
  const by = x.prime ? (who === 'me' ? keep : cast)({key: x.by[0], prime: x.prime}) : list(x.by), vs = list(x.vs), passive = x.by[0] === 'P';
  if (who === 'me') return {
    stop: () => `Giữ ${by} để ngắt ${vs} của ${b}.`, guard: () => `Giữ ${by} để chặn ${vs} của ${b}.`, wall: () => `Giữ ${by} để chặn ${vs} của ${b}.`, evade: () => `Giữ ${by} để né ${vs} của ${b}.`,
    ground: () => passive ? `Nội tại sẵn sàng thì chặn được ${vs} của ${b}.` : `Giữ ${by} để chặn ${vs} của ${b}.`, deny: () => `Dùng ${by} khi ${b} đánh thường để ${DENIED[x.how]} đòn đánh.`,
    immune: () => passive ? `Nội tại chặn được khống chế đầu tiên của ${b}.` : `Dùng ${by} để không bị ${vs} của ${b} khống chế.`, cleanse: () => `Giữ ${by} để giải ${vs} của ${b}.`,
    hold: () => `Dùng ${by} để giữ chân ${b}, không cần đuổi theo.`, save: () => x.self ? `Giữ ${by} cho lúc ${b} dồn sát thương vào bạn.` : `Giữ ${by} cho người bị ${b} dồn sát thương.`, outlast: () => `Giữ ${by} cho lúc ${b} dùng ${vs} để kết liễu.`,
    far: () => `Dùng ${by} để chặn sát thương ${b} gây ra từ ngoài vùng.`, see: () => `Dùng ${by} để phát hiện ${b} khi tàng hình.`, steal: () => `Đánh cắp R của ${b} ngay khi có R.`,
  }[x.id]();
  if (who === 'ally') return {
    stop: () => `${a} có ${by} ngắt được ${vs} của ${b}.`, guard: () => `${a} có ${by} chặn được ${vs} của ${b}.`, wall: () => `${a} có ${by} chặn được ${vs} của ${b}.`, ground: () => `${a} có ${by} chặn được ${vs} của ${b}.`,
    deny: () => `${a} có ${by} ${DENIED[x.how]} đòn đánh của ${b}.`, cleanse: () => `${a} có ${by} giải được ${vs} của ${b}.`, hold: () => `Để ${a} dùng ${by} giữ chân ${b}.`, save: () => `${a} có ${by} cứu mục tiêu của ${b}.`, see: () => `${a} có ${by} phát hiện ${b} khi tàng hình.`,
  }[x.id]?.() ?? null;
  const its = passive ? `nội tại của ${a}` : `${by} của ${a}`;
  return {
    stop: () => `${upper(vs)} của bạn dễ bị ${its} ngắt.`, guard: () => `${upper(vs)} của bạn bị ${its} chặn.`, wall: () => `${upper(vs)} của bạn bị ${its} chặn.`, ground: () => `${upper(vs)} của bạn bị ${its} chặn.`,
    deny: () => x.how === 'weaken' ? `Bạn đánh chậm lại khi trúng ${its}.` : x.how === 'blind' ? `Đòn đánh của bạn trượt khi trúng ${its}.` : `Ngừng đánh thường khi ${its} đang hoạt động.`,
    immune: () => passive ? `${upper(its)} chặn khống chế đầu tiên của bạn.` : `Khống chế không có tác dụng khi ${its} hoạt động.`, cleanse: () => x.few ? `Chờ ${a} dùng ${by} rồi mới khống chế: chiêu này xóa khống chế.` : `Giữ thêm một khống chế cho lúc ${a} đã dùng ${by}.`, evade: () => `Chờ ${a} dùng ${by} rồi mới ${x.plant ? 'đặt' : 'dùng'} ${vs} của bạn.`,
    hold: () => `Khó thoát khỏi ${its}: không đứng một mình.`, save: () => `Chờ ${its} hết hiệu lực rồi mới dồn sát thương.`, outlast: () => `Không dùng ${vs} khi ${its} còn hiệu lực: không kết liễu được.`,
    far: () => `Đợi ${its} kết thúc: đánh từ ngoài vùng vô hiệu.`, steal: () => `R của bạn có thể bị ${a} đánh cắp.`,
  }[x.id]?.() ?? null;
}

const ORDER = ['stop', 'outlast', 'guard', 'evade', 'wall', 'far', 'ground', 'cleanse', 'deny', 'immune', 'hold', 'save', 'steal', 'see'];
const rank = x => ORDER.indexOf(x.id);
/** Chiêu cuối chỉ đáng giữ để ngắt một chiêu cuối khác. */
const aimHigh = x => x.id !== 'stop' || !x.by.includes('R') ? x : x.vs.includes('R') ? {...x, vs: ['R']} : null;
/** Một địch, gọn trong hai câu: đội ta xử lý chiêu nào của họ, và chiêu nào của mình bị họ khắc. `alone`: đang đấu đường một mình; `spent`: các chiêu của mình đã dành cho địch khác. Trả về thêm `own`: các chiêu của mình được nhắc tới; `plain`: câu né tránh chung, chỉ dùng khi không có lời khuyên viết riêng. `team`: việc của mình đã nói ở chỗ khác, chỉ nêu việc của đồng đội và chiêu nào của mình ngắt được chiêu của họ. */
export function handle(data, me, allies, foe, {soft = isSquishyCarry(data, me), alone = false, spent = [], team = false, beside = null} = {}) {
  const best = l => l.sort((x, y) => rank(x) - rank(y))[0], mine = best(answers(data, me, foe).map(aimHigh).filter(x => x && (!team || x.id === 'stop') && !x.by.some(s => spent.includes(s)))), known = kit(data, foe).length > 0;
  let tip = mine ? tipFor(mine, me, foe, 'me') : null, own = mine?.by ?? null;
  if (!tip && !alone) {
    const mates = allies.map(a => ({a, x: best(answers(data, a, foe).filter(x => x.helps && tipFor(x, a, foe, 'ally') && !x.by.some(s => spent.includes(`${a} ${s}`))))})).filter(m => m.x).sort((p, q) => rank(p.x) - rank(q.x));
    if (mates[0]) { const [{a, x}] = mates; tip = tipFor(x, a, foe, 'ally'); own = x.by.map(s => `${a} ${s}`); }
  }
  let plain = false;
  if (!tip && known) { ({tip, own} = dodge(data, me, allies, foe, {soft, alone, spent, beside})); plain = !own; if (team && own) { tip = null; own = null; } }
  // A finished spell-based champion can still land a basic attack, but must not be told to stop attacking solely because of that.
  const attackDependent = !done(data, me) || !data.core?.champions[me] || leansOnAttacks(coreOf(data), me) || Boolean(bleedOf(coreOf(data), me)) || Object.keys(data.builds[me] ?? {}).some(l => ['baron','jungle','mid','dragon','support'].includes(l) && (sides(coreOf(data), me, l) || styleOf(coreOf(data), me, l) === 'shoot'));
  const back = best(answers(data, foe, me).filter(x => (x.id !== 'deny' || attackDependent) && (x.id !== 'hold' || soft) && (x.id !== 'steal' || has(data, me, 'bigUlt')) && x.id !== 'see'));
  return {tip, warn: back ? tipFor({...back, few: locksOf(data, me, {kinds: STOPS}).filter(([s]) => s !== jail(data, me)).length < 2}, foe, me, 'foe') : null, own, plain};
}

/** Không chiêu nào của đội xử lý riêng được thì nói chiêu cần tránh và cách tránh. */
function dodge(data, me, allies, foe, {soft, alone, spent, beside}) {
  const far = has(data, me, 'ranged'), all = kit(data, foe).filter(([, f]) => some(f, LOCKS)), rows = locksOf(data, foe).filter(([, f]) => !f.has('link')), say = (tip, own = null) => ({tip, own});
  const line = rows.length ? rows : locksOf(data, foe, {not: ['link']}), [s] = top(line, 1), f = line.find(r => r[0] === s)?.[1], [move] = slots(data, foe, ['dash', 'blink'], ['unstoppable', ...NEEDS_FOE]).filter(x => x !== 'P' && x !== 'R');
  if (soft && has(data, foe, 'dive') && !slots(data, foe, ['unstoppable']).length) {
    const mine = locksOf(data, me).filter(([x]) => !spent.includes(x)), near = mine.filter(([x]) => x !== 'R'), [cc] = top(near.length ? near : mine, 1), guard = alone ? null : allies.find(n => has(data, n, 'peel'));
    if (cc) return say(`Giữ ${keep(armed(data, me, cc))} để ngăn ${foe} áp sát.`, [cc]);
    if (guard) return say(`Đứng cạnh ${guard} khi chưa rõ vị trí ${foe}.`);
  }
  if (!f) {
    const [link, how] = kit(data, foe).find(([, x]) => x.has('link')) ?? [];
    if (link) return say(how.has('cond') ? `Lùi lại ngay sau khi trúng đòn để tránh ${link} của ${foe}.` : `Tránh bước vào ${link} của ${foe}.`);
    const [hush] = slots(data, foe, ['silence'], ['self']);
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
  return say(f.has('group') && s === 'R' && !alone ? beside && beside !== foe ? `Khi ${foe} còn R, chỉ đứng cạnh ${beside}, không tụ thêm người.` : `Tránh đứng gần đồng đội khi ${foe} còn R.` : `Giữ khoảng cách khi ${foe} còn ${s}.`);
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
/** Khắc chế (`power`) về lâu dài nhưng ở cấp 3–4 tính cả khắc chế vẫn yếu hơn: tới mốc nào mới không còn thua kém. Đầu trận không yếu hơn thì trả về null. */
export function lags(data, me, foe, power) {
  const [us, them] = [me, foe].map(n => rhythm(data, n).pace), weak = i => us[i] - them[i] + LEAN[power] < 0;
  return !weak(1) ? null : !weak(2) ? 'cấp 5' : !weak(3) ? 'khi có trang bị đầu' : 'cuối trận';
}
/** Bên nào có lợi thế ở đường: chênh ít nhất hai mốc, hoặc một mốc khi đã có khắc chế. */
export const edgeOf = (marks, countered) => { const s = marks.reduce((x, y) => x + y, 0); return Math.abs(s) >= (countered ? 1 : 2) ? Math.sign(s) : 0; };

const FROM = ['ngay từ đầu', 'từ cấp 3', 'từ cấp 5', 'khi có trang bị đầu'], BEFORE = ['', 'trước cấp 3', 'trước cấp 5', 'trước khi có trang bị đầu'];
/** Các đoạn liên tiếp cùng dấu. Mốc cân sức chấm dứt đoạn chứ không tự kéo dài lợi thế. */
const windows = marks => {
  const out = [];
  marks.forEach((side, i) => {
    if (!side) return;
    if (i && marks[i - 1] === side) out.at(-1).end = i;
    else out.push({side, start: i, end: i});
  });
  return out;
};
const span = ({start, end}) => {
  if (end === 3) return FROM[start];
  if (!start) return BEFORE[end + 1];
  return start === end ? `ở ${STAGES[start].toLowerCase()}` : 'ở cấp 3–5';
};
export const stageSpan = (marks, side) => windows(marks).filter(w => w.side === side).map(w => w.start === 0 && w.end === 0 ? 'ở cấp 1–2' : span(w)).join(' và ');

/** Bốn mốc viết thành câu cho kèo đối đầu và bản chép ra chữ. */
export function stageText(marks, foe) {
  const parts = windows(marks);
  if (!parts.length) return null;
  const [a, b] = parts, press = a.side > 0, first = press ? `Gây áp lực lên ${foe}` : `Nhường ${foe}`;
  if (parts.length === 1) {
    if (!a.start && a.end === 3) return press ? `Có lợi thế trước ${foe} ngay từ đầu, gây áp lực liên tục.` : `${foe} có lợi thế ngay từ đầu: giữ máu, chấp nhận nhường lính.`;
    return `${first} ${span(a)}${a.end < 3 ? ', sau đó hai bên cân sức' : ''}.`;
  }
  if (parts.every(w => w.side === a.side)) return `${first} ${stageSpan(marks, a.side)}.`;
  if (parts.length === 2) {
    const next = a.end + 1 === b.start && b.end === 3 ? press ? 'tránh đấu tay đôi' : 'chủ động giao tranh' : `${press ? 'lùi' : 'ép lại'} ${span(b)}`;
    return `${first} ${span(a)}, sau đó ${next}.`;
  }
  const at = ['cấp 1–2', 'cấp 3–4', 'cấp 5', 'có trang bị đầu'];
  return `Gặp ${foe}, ${marks.flatMap((x, i) => x ? [`${at[i]} ${x > 0 ? 'ép' : 'nhường'}`] : []).join(', ')}.`;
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
/** `hands`: người dọn lính khi bạn bám vào đồng đội; `calm`: phần đi đường đã dặn chờ một chiêu của địch nên không giục giao tranh ngay. */
export function wave(data, us, foes, marks, lane, {hands = null, calm = false} = {}) {
  const push = l => l.reduce((s, n) => s + rhythm(data, n).push, 0) / l.length, p = push(us) - push(foes), first = marks[0] + marks[1], later = marks[2] + marks[3], foe = join(foes);
  if (lane === 'dragon' || lane === 'support') {
    if (first < 0) return p > 0 ? hands ? `Để ${hands} dọn lính sớm rồi cùng lùi, tránh ở lại giao tranh.` : 'Dọn lính sớm bằng chiêu rồi lùi, tránh đứng lại giao tranh.' : `Để lính dồn về gần trụ, lùi lại khi ${foe} sắp lên cấp 2.`;
    return p > 0 ? calm ? 'Đội dọn lính nhanh hơn: lên cấp 2 trước để buộc địch lùi lại.' : 'Đội dọn lính nhanh hơn: lên cấp 2 trước rồi giao tranh ngay.' : first > 0 ? 'Đẩy lính cùng nhau từ đợt đầu để lên cấp 2 trước.' : p < 0 ? `${foe} dọn lính nhanh hơn: lùi lại khi địch sắp lên cấp 2.` : null;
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
/** Hai người cùng đường nối chiêu ra sao: cặp chiêu đặc biệt trước, sau đó là khống chế rồi dồn sát thương. `skip`: cách phối hợp mà phần đi đường đã nói. */
export function laneCombo(data, me, mate, kept = false, skip = []) {
  const [best] = combos(data, me, mate, me).filter(x => !skip.includes(x.id)), lock = n => top(locksOf(data, n, {not: ['cond', 'push']}).filter(([s]) => s !== 'R'), 1)[0], hook = n => data.core?.champions[n] ? (x => x?.then && {key: x.key, then: x.then.key})(hookOf(coreOf(data), n)) : null, mine = lock(me), theirs = lock(mate), pull = hook(me), follow = known(data.core ? coreOf(data) : null, me) ? followOf(coreOf(data), me) : [];
  if (best && kept && best.alone && best.who[0] === me) return best.alone;
  const after = `bạn ${follow.length ? `dùng ${follow.join(follow[0] === latchOf(coreOf(data), me) ? ' rồi ' : ' và ')}` : 'dồn sát thương'} ngay sau đó.`;
  // Đồng đội giữ chân trước: nói rõ bạn nối bằng chiêu nào.
  const line = best?.id === 'hold' && follow.length ? best.text.replace(/ để bạn dồn sát thương\.$/, `, ${after}`) : best?.text;
  // Hai người mạnh nhất khi nối chiêu cuối, nhưng đồng đội có khống chế thường thì từ đầu trận đã nối được: phần giao tranh đã nói về chiêu cuối.
  if (best?.id === 'follow' && best.who[1] === me && theirs && follow.length && isSquishyCarry(data, me)) return `${mate} khống chế bằng ${cast(armed(data, mate, theirs))}, ${after}`;
  // Ở đường, cặp chiêu cần chiêu cuối chỉ dùng được từ cấp 5.
  if (line) return /(?<![\p{L}'])R(?![\p{L}'])/u.test(line) ? `Từ cấp 5, ${line.replace(/^Bạn /, 'bạn ')}` : line;
  if (pull && isSquishyCarry(data, mate)) return `Bạn kéo địch bằng ${pull.key}${kept ? '' : ` rồi nối ${pull.then}`}, ${mate} dồn sát thương ngay sau đó.`;
  if (mine && isSquishyCarry(data, mate)) return `Bạn khống chế bằng ${cast(armed(data, me, mine))}, ${mate} dồn sát thương ngay sau đó.`;
  return theirs && isSquishyCarry(data, me) ? `${mate} khống chế bằng ${cast(armed(data, mate, theirs))}, ${after}` : null;
}

/** Đi lệch vị trí mà chưa biết đối thủ thì nói theo kiểu tướng, đúng việc của đường đang đi. */
export function offLane(data, me, lane) {
  const cc = top(locksOf(data, me, {not: ['cond']}).filter(([s]) => s !== 'R'), 1)[0], far = has(data, me, 'ranged');
  if (lane === 'jungle') return cc ? `Dọn rừng đều, chỉ gank khi ${cc} sẵn sàng.` : 'Dọn rừng đều, chỉ gank đường có đồng đội mang khống chế.';
  if (lane === 'support') return cc ? `Đứng trước xạ thủ, dành ${cc} cho kẻ áp sát đầu tiên.` : 'Nhường lính cho xạ thủ, cắm mắt và trao đổi khi đối thủ ăn lính.';
  return far ? 'Giữ khoảng cách, cấu rỉa khi đối thủ ăn lính và không đẩy quá sông.' : tempo(data, me) > 0 ? 'Trao đổi sớm trước khi đối thủ có trang bị, lùi lại khi thiếu chiêu.' : 'Ăn lính an toàn, chờ đủ trang bị đầu tiên rồi mới trao đổi.';
}

/** `spent`: các chiêu khống chế đã có việc khác trong giao tranh nên không dặn giữ lại; tự vệ bằng chiêu lướt của mình nếu có. Lựa chọn này hỏng ở đâu trong trận này và xoay xở thế nào. Không có gì đáng lo thì trả về null. */
export function adapt(data, draft, spent = null) {
  const {me, lane} = draft, foes = Object.values(draft.enemies), allies = Object.values(draft.allies), is = (n, t) => has(data, n, t), out = [];
  if (foes.length < 3 || !me) return null;
  const by = f => foes.filter(f), hitters = by(n => is(n, 'attacks')), dealt = t => by(n => data.champions[n].dmg === t && damageShare(data, n) > 0.2), ap = dealt('ap'), ad = dealt('ad');
  const [deny] = slots(data, me, DENY), cc = top(locksOf(data, me).filter(([s]) => s !== laid(data, me) && ![spent].flat().includes(s)), 1)[0], lay = laid(data, me), [flee] = spent || !cc ? slots(data, me, ['dash', 'blink'], NEEDS_FOE).filter(s => s !== 'P' && s !== 'R') : [], save = flee ? `, giữ ${flee} để thoát` : cc ? `, giữ ${keep(armed(data, me, cc))} để tự vệ` : lay ? `, đặt sẵn bẫy ${lay} dưới chân` : '', killer = by(n => is(n, 'dive') && is(n, 'burst'))[0] ?? by(n => is(n, 'dive'))[0], add = (w, problem, fix) => out.push({w, problem, fix});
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
  // Có một chiêu để thoát thì hai người áp sát còn xoay được, ba người thì không.
  if (isSquishyCarry(data, me) && (is(me, 'immobile') ? dives.length > 1 : is(me, 'ranged') && !is(me, 'dashes') && dives.length > 2)) {
    const guard = [draft.allies.support, ...allies].find(n => n && is(n, 'peel'));
    add(0.95 * dives.length, `${join(dives.slice(0, 3))} đều áp sát được bạn.`, guard ? `Luôn đứng cạnh ${guard}${save}.` : `Đội không có tướng bảo vệ: đứng xa hơn, mua trang bị phòng thủ sớm${save}.`);
  }
  const tanks = by(n => is(n, 'front'));
  if (is(me, 'burst') && is(me, 'dive') && !is(me, 'antitank') && !is(me, 'front') && tanks.length > 2) add(0.8 * tanks.length, `Địch có ${join(tanks.slice(0, 3))} đỡ đòn, khó hạ gục nhanh.`, `Đi cùng đội, ưu tiên trang bị xuyên ${data.champions[me].dmg === 'ap' ? 'kháng phép' : 'giáp'}, chỉ kết liễu mục tiêu đã thấp máu.`);
  const [channel] = slots(data, me, ['channel']).filter(s => s === 'R'), stoppers = channel ? by(n => answers(data, n, me).some(x => x.id === 'stop')) : [];
  if (stoppers.length > 2) add(0.6 * stoppers.length, `${join(stoppers.slice(0, 3))} đều ngắt được R của bạn.`, 'Chờ địch dùng hết khống chế rồi mới kích hoạt R.');
  const ground = by(n => is(n, 'stopsDashes'));
  if (ground.length && (is(me, 'dashes') || is(me, 'leap'))) {
    const x = answers(data, ground[0], me).find(y => y.id === 'ground');
    if (x) add(ground.length + (lane && facing(Object.keys(draft.enemies).find(l => draft.enemies[l] === ground[0]), lane) ? 1 : 0.4), `${upper(list(x.vs))} của bạn bị ${list(x.by)} của ${ground[0]} chặn.`, x.by[0] === 'P' ? `Chờ ${ground[0]} dùng nội tại rồi mới lướt vào.` : `Buộc ${ground[0]} dùng ${list(x.by)} trước rồi mới lướt vào.`);
  }
  const [worst] = out.sort((a, b) => b.w - a.w);
  return worst && worst.w >= 1.8 ? {problem: worst.problem, fix: worst.fix, w: cap(worst.w, 5)} : null;
}
