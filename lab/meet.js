// Hai tướng ở hai đội gặp nhau: ai có lợi, nhờ chiêu nào. Mỗi điều dưới đây là một câu hỏi về dữ kiện chiêu của cả hai bên,
// trả lời bằng một con số kèm tên chiêu gây ra. Trọng số của từng điều được khớp với các cặp khắc chế đã đối chiếu (lab/fit.mjs).
import {once, known, kitOf, most, slowed, stalls, moved, yard, from} from './unit.js';
import {isFrontline, lands, sworn} from './fight.js';
import {measure} from './measure.js';
import {hookOf} from './lane.js';
import {attaches} from './aid.js';

const has = (k, w) => k.f.has.has(w), of = (m, ...words) => m.kit.filter(k => words.some(w => has(k, w))), keys = l => l.map(k => k.key), sum = (l, f) => l.reduce((s, x) => s + f(x), 0), top = (l, f) => Math.max(0, ...l.map(f));
const HARD = l => l.kind !== 'root' && !l.drag, NOCLEAR = ['knockup', 'push', 'pull', 'suppress'], DENY = {dodge: 1.6, blind: 1.3, thorns: 1.8}, DEEP = 0.12;
/** Tướng cận chiến có chiêu lao tới. Chỉ tính quãng vượt quá tầm đánh: lao ngắn hơn thế thì vẫn phải đi bộ tới. */
const comes = m => m.near ? Math.min(1, Math.max(0, m.gap - m.range) / 325) : 0;
/** Chiêu lướt tới được địch, xa nhất đứng trước: chiêu chỉ nhảy về đồng đội thì không tính. */
const leaps = m => m.moves.filter(x => !x.ally).sort((x, y) => y.range - x.range);
/** Chiêu móc chạm trước, khống chế tầm gần chỉ nối theo sau: chiêu thật sự phải trúng là chiêu móc. */
const firstHit = (core, m, key) => { const hook = hookOf(core, m.name); return hook?.then?.key === key ? hook.key : key; };
/** Khống chế dùng được ngay khi địch lao tới: không cần lao theo, hoặc húc thẳng vào người vừa tới để đẩy ra. */
const stopping = m => m.locks.filter(l => HARD(l) && l.key !== 'P' && (!l.dash || l.shove));
const taken = {p: m => 100 / (100 + m.armor), m: m => 100 / (100 + m.mr), t: () => 1}, TYPES = Object.keys(taken);
const mix = now => { const core = yard(now); return once(core, 'usual mix', () => { const l = Object.keys(core.champions).map(n => measure(core, n)); return {deal: TYPES.map(k => sum(l, m => m.deal[k] / m.deal.all) / l.length), taken: TYPES.map(k => sum(l, m => taken[k](m)) / l.length)}; }); };

/** `a` có gì trước `b`. Trả về [mức, chiêu của a, chiêu của b, kiểu] hoặc null. */
const FACETS = {
  // Khống chế của b bị chặn, bị miễn hoặc được giải. Khiên giảm gần hết sát thương thì chỉ chặn sát thương, không chặn khống chế (`deny`).
  shrug(a, b, core) {
    const locks = b.locks.filter(l => l.key !== 'P');
    if (!locks.length) return null;
    const rows = [...of(a, 'guard').filter(k => most(k.f, 'dr') < 80).map(k => ['guard', k, locks[0].w * (k.key === 'P' ? 0.6 : 1), [firstHit(core, b, locks[0].key)]]), ...of(a, 'immune').map(k => ['immune', k, sum(b.locks, l => l.w) * (k.key === 'R' ? 0.6 : 1), locks.map(l => l.key)]),
      ...of(a, 'cleanse').map(k => { const l = locks.find(x => !NOCLEAR.includes(x.kind)); return ['cleanse', k, l ? l.w * 0.6 : 0, l ? [l.key] : []]; })].filter(r => r[2] > 0).sort((x, y) => y[2] - x[2]);
    return rows.length ? [rows[0][2], [rows[0][1].key], rows[0][3], rows[0][0]] : null;
  },
  evade(a, b) { const [k] = a.kit.filter(k => k.key !== 'P' && has(k, 'untouchable') && !has(k, 'ally')), l = b.locks.find(l => l.key !== 'P'); return k && l ? [l.w, [k.key], [l.key]] : null; },
  ground(a, b) { const k = of(a, 'ground'), m = b.moves.filter(m => !m.firm && !has(b.kit.find(x => x.key === m.key), 'unseen')); return k.length && m.length ? [Math.min(1, m.length / 2) * (1 + b.deal.move / b.deal.all), keys(k), m.map(x => x.key)] : null; },
  deny(a, b) {
    const rows = a.kit.map(k => { const how = Object.keys(DENY).find(w => has(k, w)) ?? (has(k, 'guard') && most(k.f, 'dr') >= 80 ? 'guard' : has(k, 'weaken') ? 'weaken' : has(k, 'drattack') ? 'drattack' : null); return how && {key: k.key, how, w: DENY[how] ?? (how === 'weaken' ? slowed(k.f) * lands(k.f) / 30 : how === 'guard' ? 1 : 0.5)}; }).filter(Boolean).sort((x, y) => y.w - x.w), part = b.deal.hits / b.deal.all;
    return rows.length && part > 0.45 ? [sum(rows, r => r.w) * (part - 0.45) * 2, [rows[0].key], [], rows[0].how] : null;
  },
  // Người đang bám vào đồng đội không thể bị nhắm tới: không ngắt, giữ chân hay áp sát được.
  stop(a, b, core) { const k = of(b, 'channel').filter(k => k.key !== 'P' && stalls(k.f)), l = a.locks.filter(l => HARD(l) && !l.cond); return k.length && l.length && !attaches(core, b.name) ? [Math.min(1, sum(l, x => x.w)) * Math.min(1, 0.25 + b.deal.channel / b.deal.all), [l[0].key], keys(k)] : null; },
  // Chặn đạn, hoặc không chịu sát thương từ ngoài một vòng tròn.
  wall(a, b) {
    const k = of(a, 'wall', 'reflect'), [ring] = of(a, 'guardfar', 'untargetfar'), shots = keys(of(b, 'bolt')).filter(x => x !== 'P').slice(0, 2);
    return k.length ? [b.deal.bolt / b.deal.all + (b.near ? 0 : b.deal.hits / b.deal.all * 0.5), keys(k).slice(0, 1), shots] : ring && !b.near ? [0.6, [ring.key], [], 'far'] : null;
  },
  // Lấy chiêu cuối của b: đáng giá khi chiêu đó trúng cả nhóm hoặc khống chế.
  steal(a, b) { const {f} = a.kit[4], r = b.kit[4]; return f.effects.steal?.some(e => !e.terms.length) ? [(has(r, 'group') ? 1 : 0.3) * (0.4 + (b.locks.find(l => l.key === 'R')?.w ?? 0)), ['R'], ['R']] : null; },
  silence(a, b) { const k = of(a, 'silence').filter(k => !has(k, 'self')); return k.length ? [1 - b.deal.hits / b.deal.all, keys(k).slice(0, 1), []] : null; },
  outrange: (a, b) => !a.near && !b.near && a.range > b.range ? [(a.range - b.range) / 100, [], []] : null,
  // Sát thương theo máu và sát thương chuẩn trước mục tiêu bền.
  tank(a, b) { const part = (a.deal.share + a.deal.t - a.deal.trueShare) / a.deal.all; return b.bulk > 5500 && part > DEEP / 2 ? [(b.bulk - 5500) / 2000 * Math.min(1, part / DEEP), [], [], a.deal.share >= a.deal.t ? 'share' : 'true'] : null; },
  mshield(a, b) { const k = of(a, 'mshield', 'mdr'); return k.length ? [b.deal.m / b.deal.all, keys(k).slice(0, 1), []] : null; },
  // Loại sát thương của a có hợp với giáp và kháng phép của b hơn mức thường không.
  suits(a, b, core) {
    const u = mix(core), dot = (x, y) => TYPES.reduce((s, _, i) => s + x[i] * y[i], 0), deal = TYPES.map(k => a.deal[k] / a.deal.all), hurt = TYPES.map(k => taken[k](b));
    return [Math.log(dot(deal, hurt) * dot(u.deal, u.taken) / dot(deal, u.taken) / dot(u.deal, hurt)), [], [], a.deal.m > a.deal.p ? 'm' : 'p'];
  },
  repel(a, b) { const l = stopping(a), w = comes(b) * sum(l, x => x.grip * (['push', 'knockup', 'polymorph'].includes(x.kind) ? 1.4 : 1)); return w ? [w, [l.sort((x, y) => y.grip - x.grip)[0].key], leaps(b).map(m => m.key)] : null; },
  grab(a, b, core) { const l = a.locks.filter(HARD); return l.length && !attaches(core, b.name) ? [sum(l, x => x.w) * (b.stays ? 1 : 0.2) * (b.near ? 0.3 : 1), [firstHit(core, a, l[0].key)], []] : null; },
  dive: (a, b, core) => b.near || !comes(a) || attaches(core, b.name) ? null : [comes(a) * (b.stays ? 1 : 0.35) * 5500 / b.bulk * Math.max(0.2, 1 - sum(stopping(b), l => l.grip) * 0.4), [leaps(a)[0].key], []],
};
export const FACET_IDS = Object.keys(FACETS);

/** Mức của từng điều khi `a` gặp `b`, chưa nhân trọng số. */
export const facets = (core, a, b) => compare(core, measure(core, a), measure(core, b));
const compare = (core, x, y) => FACET_IDS.map(id => FACETS[id](x, y, core));
/** Đơn vị: logit. Chép từ kết quả của lab/fit.mjs; đổi cách tính một điều ở trên thì phải khớp lại. */
const WEIGHTS = {shrug: 1.23, evade: 0.36, ground: 1.97, deny: 2.04, stop: 1.50, wall: 1.94, steal: 0.79, silence: 1.32, outrange: 0.24, tank: 1.31, mshield: 1.25, suits: 5.60, repel: 0.71, grab: 0.06, dive: 0.18};
const SCALES = FACET_IDS.map(id => WEIGHTS[id]);
const weigh = rows => { const out = []; rows.forEach((x, i) => { const w = x ? x[0] * SCALES[i] : 0; if (w) out.push({id: FACET_IDS[i], w, by: x[1], vs: x[2], how: x[3] ?? null}); }); return out; };
const gains = (now, a, b) => { const core = from(now, a, b); return once(core, `gains ${a} ${b}`, () => weigh(facets(core, a, b))); };
/** `a` hiện nay gặp `n` của ngày thường: `mine` là phần lợi của `a`, còn lại là của `n`. */
const often = (core, a, n, mine) => !moved(core, a) && !moved(core, n) ? gains(core, ...mine ? [a, n] : [n, a]) : once(core, `often ${a} ${n} ${mine}`, () => { const x = measure(core, a), y = measure(yard(core), n); return weigh(mine ? compare(core, x, y) : compare(core, y, x)); });

/** `a` gặp `b`: những điều có lợi (`gain`) và bất lợi (`loss`) cho `a`, mỗi điều kèm chiêu gây ra. Loại sát thương không hợp thì mang số âm nên được tính cho bên kia. */
export function meet(core, a, b) {
  if (!known(core, a) || !known(core, b)) return {gain: [], loss: []};
  const [x, y] = [gains(core, a, b), gains(core, b, a)], good = l => l.filter(g => g.w > 0), bad = l => l.filter(g => g.w < 0).map(g => ({...g, id: 'suits', w: -g.w, off: true}));
  return {gain: [...good(x), ...bad(y)], loss: [...good(y), ...bad(x)]};
}
const raw = (core, a, b) => sum(gains(core, a, b), g => g.w) - sum(gains(core, b, a), g => g.w);
/** Tướng hay gặp trong các trận bình thường, kèm tỉ lệ được chọn. */
const crowd = now => once(yard(now), 'crowd', () => { const core = yard(now); const use = {}; for (const rows of Object.values(core.meta.lanes)) for (const [n, r] of Object.entries(rows)) if (known(core, n)) use[n] = (use[n] ?? 0) + r[1]; return Object.entries(use).sort((a, b) => b[1] - a[1]).slice(0, 60); });
const level = (core, a) => once(from(core, a), `level ${a}`, () => { const l = crowd(core).filter(([n]) => n !== a); return sum(l, ([n, w]) => w * (sum(often(core, a, n, true), g => g.w) - sum(often(core, a, n, false), g => g.w))) / sum(l, x => x[1]); });
/** `a` có lợi trước `b` hơn mức bình thường bao nhiêu. Tướng nào nhìn chung mạnh thì tỉ lệ thắng đã nói rồi, ở đây chỉ tính phần do riêng cặp này. */
export const edge = (core, a, b) => known(core, a) && known(core, b) && a !== b ? raw(core, a, b) - level(core, a) + level(core, b) : 0;

/** Mức thường thấy của từng điều khi `a` gặp địch bình thường, cộng chiêu hay dùng nhất cho điều đó. */
const usual = (core, a) => once(from(core, a), `usual gains ${a}`, () => {
  const out = {true: {}, false: {}}, all = sum(crowd(core), x => x[1]);
  for (const [n, use] of crowd(core)) for (const mine of n === a ? [] : [true, false]) for (const g of often(core, a, n, mine)) {
    const row = out[mine][g.id] ??= {w: 0, by: null, how: g.how, best: 0, sum: 0, use: 0};
    row.w += g.w * use / all;
    if (g.w > 0) { row.sum += g.w * use; row.use += use; }
    if (mine ? g.w > row.best && g.by.length : g.w > row.best && g.vs.length) Object.assign(row, {best: g.w, by: mine ? g.by : g.vs, how: g.how});
  }
  return out;
});
const TEAM = 3;
/** Có bao nhiêu địch thật sự có điều `id`: mức ít nhất bằng nửa mức thường gặp ở những tướng có điều đó. Tầm đánh thì hơn bao nhiêu cũng tính. */
const HALF = 0.5, holders = (core, a, foes, mine, id, {sum: s, use}) => foes.filter(f => gains(core, ...mine ? [a, f.name] : [f.name, a]).some(g => g.id === id && g.w > (id === 'outrange' ? 0 : HALF * s / use))).length;
/** Giáp (hoặc kháng phép) của `a` cao hơn hẳn mức thường của các tướng. */
const plated = (core, a, type) => taken[type](measure(core, a)) < mix(core).taken[TYPES.indexOf(type)] * 0.95;
/** Loại sát thương không hợp: chỉ nêu những địch có giáp hoặc kháng phép cao thật. Địch mỏng đều cả hai thì phần thua kém chỉ đáng tính điểm. */
const hard = (core, side) => { const l = side.filter(f => plated(core, f.name, f.how)); return l.length ? {foes: l, how: l[0].how} : {faint: true}; };
/** Địch thiếu thứ `id` để mình trị, nhưng thứ dùng để trị vẫn có giá trị như thường: khống chế mạnh dùng được lên mọi người, sát thương chuẩn cũng đau với người mỏng. */
const spare = (x, id, {by = [], how}) => how === 'true' || ['stop', 'repel'].includes(id) && by.length > 0 && by.every(k => x.locks.some(l => l.key === k && HARD(l)));
/** Chiêu cần đồng đội đã kết ước (`oath`) mà người dùng không đi đường Rồng hay hỗ trợ thì không có ai để dùng cùng. `f.lane` chỉ có khi đã biết đường. */
const idle = (core, f, keys) => [keys].flat().some(key => key && kitOf(core, f.name).some(k => k.key === key && !sworn(k.f, f.lane)));
/**
 * `a` gặp cả đội `foes` ([{name, near}], `near` là mức tiếp xúc: cùng đường thì lớn hơn). Mỗi kết quả là một điều `a` có trước địch (`mine`) hoặc địch có trước `a`,
 * `w` dương là có lợi cho `a`, tính phần hơn kém so với gặp một đội bình thường. `foes` là những địch gây ra; để trống nghĩa là địch thiếu thứ đó:
 * chỉ nói khi đã xét từ ba địch, khi nhiều nhất một địch thật sự có, và tính cả những cặp đã ghi tay. `none`: không địch nào có dù chỉ một chút.
 * `faint`: chỉ đáng tính điểm, không đáng nêu thành lý do: chiêu cản đòn đánh khi `a` gây sát thương chủ yếu bằng chiêu, hoặc chiêu ngăn áp sát khi `a` cũng muốn đánh gần.
 * Địch thiếu thứ để trị mà chiêu dùng để trị vẫn có việc khác thì cũng vậy (`spare`).
 * Sát thương của `a` kém hợp mà không địch nào có giáp hay kháng phép cao thì cũng là `faint`.
 * Địch ít chiêu cản áp sát mà tuyến sau vẫn khó áp sát là hai điều ngược nhau: điều nhẹ hơn cũng là `faint`.
 * `high`: giáp hoặc kháng phép của `a` cao thật, chỉ có ở điều về loại sát thương.
 * `skip`: các cặp "a|b" đã được ghi tay là a khắc b nên không tính lại.
 */
export function against(core, a, foes, skip = new Set()) {
  if (!known(core, a)) return [];
  const met = foes.filter(f => known(core, f.name) && f.name !== a), x = measure(core, a), out = [];
  for (const mine of [true, false]) {
    // Loại sát thương hợp hay không là một điều nhìn từ hai phía: cặp đã ghi tay ở phía nào thì cũng thôi nhắc ở phía kia.
    const told = (id, f) => id === 'suits' && skip.has(mine ? `${f.name}|${a}` : `${a}|${f.name}`);
    const list = met.filter(f => !skip.has(mine ? `${a}|${f.name}` : `${f.name}|${a}`)), rows = {}, base = usual(core, a)[mine], reach = l => sum(l, f => f.near), sign = mine ? 1 : -1;
    for (const f of list) for (const g of gains(core, ...mine ? [a, f.name] : [f.name, a])) if (!told(g.id, f) && !idle(core, f, mine ? g.vs : g.by)) (rows[g.id] ??= []).push({name: f.name, w: g.w * f.near, by: g.by, vs: g.vs, how: g.how});
    for (const id of FACET_IDS) {
      const l = (rows[id] ?? []).sort((x, y) => y.w - x.w), w = sum(l, x => x.w) - (base[id]?.w ?? 0) * reach(list.filter(f => !told(id, f))), side = l.filter(x => x.w * w > 0 && Math.abs(x.w) > Math.abs(l[w > 0 ? 0 : l.length - 1].w) * 0.25);
      if (Math.abs(w) < 0.02 || !list.length) continue;
      // Loại sát thương hợp hay không hợp thì địch nào cũng có một mức; những điều khác chỉ có hoặc không.
      if (w > 0 || id === 'suits') { if (side.length) out.push({id, mine, w: w * sign, foes: w > 0 ? side : side.reverse(), how: side[0].how, by: base[id]?.by ?? side[0].by, ...id === 'suits' && !mine ? {high: !plated(core, a, side[0].how) ? null : isFrontline(core, a) ? 'firm' : 'some'} : {}, ...id === 'suits' && mine && w < 0 ? hard(core, side) : {}, ...id === 'deny' && !mine && x.deal.hits < x.deal.all * 0.55 || id === 'repel' && mine && x.near ? {faint: true} : {}}); }
      else if (list.length >= TEAM && holders(core, a, met, mine, id, base[id]) < 2) out.push({id, mine, w: w * sign, foes: [], partial: met.length < 5, how: base[id].how, by: base[id].by ?? [], ...mine && (id === 'repel' && x.near || spare(x, id, base[id])) ? {faint: true} : {}, none: !met.some(f => gains(core, ...mine ? [a, f.name] : [f.name, a]).some(g => g.id === id && g.w > 0))});
    }
  }
  const [free, far] = [['repel', false], ['dive', true]].map(([id, mine]) => out.find(x => x.id === id && x.mine === mine && !x.foes.length));
  if (free && far) (Math.abs(free.w) < Math.abs(far.w) ? free : far).faint = true;
  return out;
}
