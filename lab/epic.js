// Mục tiêu lớn: đội này hạ Baron nhanh hay chậm, mỗi loại Rồng có lợi cho đội nào hơn, và địa hình mới giúp chiêu nào.
import {once, known, kitOf, mid, most, unit, usualOf, yard} from './unit.js';
import {HARD, LOCK, isFrontline, lands, lasts, sworn} from './fight.js';
import {read} from './read.js';
import {role} from './role.js';
import {LANES, effort, grind, mean, score, teamOf} from './score.js';
import {diversOf} from './clash.js';
import {attaches, gift, gives, hosted, ownerBlessing} from './aid.js';

const kitted = (core, name, lane, extra = []) => { const b = usualOf(core, name, lane); return unit(core, name, [...b ? [...b.runes, b.boots, ...b.items.slice(0, 3)] : [], ...extra]); };
const rowsOf = (core, team) => LANES.filter(l => known(core, team[l])).map(l => [l, team[l]]);
const hideOf = (core, name) => once(core, `hide ${name}`, () => { const {hp, armor, mr} = read(core.map.epics[name].facts).effects; return {hp: mid(hp[0].terms[0].v), armor: mid(armor[0].terms[0].v), mr: mid(mr[0].terms[0].v)}; });
/** Phần giáp và kháng phép tướng này làm mục tiêu mất đi. Cả đội cùng hưởng. */
const rend = (core, name, lane) => once(core, `rend ${name} ${lane}`, () => { const u = kitted(core, name, lane), of = w => 1 - Math.min(0.5, Math.max(u.sum(w), ...kitOf(core, name).map(({f}) => most(f, w))) / 100 * 0.8); return {armor: of('shred'), mr: of('mshred')}; });
const harm = (core, name, lane, given = '', worn = {armor: 1, mr: 1}) => once(core, `grind ${name} ${lane} ${given} ${worn.armor} ${worn.mr}`, () => { const {hp, armor, mr} = hideOf(core, 'Baron Nashor'); return grind(core, given ? hosted(core, name, lane, given) : kitted(core, name, lane), {hp, estimateUncapped: true, armor: armor * worn.armor, mr: mr * worn.mr}); });
/** Sát thương thường gặp của một đường lên Baron, tính theo tỉ lệ được chọn. Luôn lấy từ Core lúc chưa chỉnh, để bản vá của tướng không có mặt không làm đổi lời khuyên. */
const usual = (now, lane) => once(yard(now), `grind usual ${lane}`, () => {
  const core = yard(now), rows = Object.entries(core.meta.lanes[lane]).filter(([n, r]) => r[1] > 0 && known(core, n) && core.builds[n]?.[lane]);
  const total = rows.reduce((s, [, r]) => s + r[1], 0);
  return total ? rows.reduce((s, [n, r]) => s + harm(core, n, lane, '', rend(core, n, lane)) * r[1], 0) / total : null;
});

/** Tốc độ hạ Baron so với một đội năm người thường gặp (`rate`), so với chính những vị trí đang có mặt (`par`), và ai góp nhiều nhất. */
export function baronOf(core, team) {
  const rows = rowsOf(core, team), worn = rows.map(([l, n]) => rend(core, n, l)).reduce((a, b) => ({armor: Math.max(0.5, a.armor * b.armor), mr: Math.max(0.5, a.mr * b.mr)}), {armor: 1, mr: 1});
  const blessing = (lane, who) => rows.length > 1 && gives(core, who) ? ownerBlessing(core, kitted(core, who, lane)) : '';
  const top = rows.map(([lane, who]) => ({who, lane, by: harm(core, who, lane, blessing(lane, who), worn)})).sort((a, b) => b.by - a.by);
  // Tốc độ đánh và sát thương mà hỗ trợ trao cho đồng đội dồn vào người đánh nhanh nhất.
  const [first] = top, given = first ? top.slice(1).filter(x => gives(core, x.who)).map(x => gift(core, kitted(core, x.who, x.lane), first.lane === 'dragon')).filter(Boolean).join(' ') : '';
  if (given) first.by = Math.max(first.by, harm(core, first.who, first.lane, [blessing(first.lane, first.who), given].filter(Boolean).join(' '), worn));
  const by = top.reduce((s, x) => s + x.by, 0);
  const ratio = lanes => {
    const values = lanes.map(l => usual(core, l));
    return values.every(v => v > 0) ? by / values.reduce((a, b) => a + b, 0) : null;
  };
  return {rate: ratio(LANES), par: rows.length ? ratio(rows.map(([l]) => l)) : 0, top: top.map(x => ({who: x.who, part: by ? x.by / by : 0}))};
}

/** SIDE: phần lợi ích một đội phải chiếm để nói Rồng này có lợi cho đội đó hơn, và GAP là mức chênh ít nhất mỗi người: dưới mức đó thì hai đội được lợi như nhau.
 *  OPEN: từ mức nào thì địa hình đáng được nhắc tới. */
const SIDE = 0.59, GAP = 0.006, OPEN = 0.9, LEAST = 3;
/** Địa hình của từng loại Rồng giúp loại chiêu nào: hang hẹp giúp khống chế cả nhóm, bụi cỏ giúp phục kích, hang rộng thêm lối cho người áp sát. */
const GROUND = {
  Mountain: (core, team) => team.flatMap(([lane, who]) => kitOf(core, who).filter(({key, f}) => key !== 'P' && f.has.has('group') && sworn(f, lane)).flatMap(({key, f}) => HARD.filter(k => f.has.has(k)).map(k => ({who, key, w: LOCK[k] * lasts(f, k) * lands(f)})))),
  Ocean: (core, team) => team.flatMap(([, who]) => kitOf(core, who).filter(({f}) => f.has.has('sneak') || f.has.has('pull') && f.has.has('shot')).map(({key, f}) => ({who, key: f.has.has('pull') ? key : null, w: f.has.has('pull') ? 2 * lands(f) : 1}))),
  Infernal: (core, team) => diversOf(core, team).map(({who, w}) => ({who, key: null, w: w * 1.5})),
};
const best = l => l.filter(x => x.w >= OPEN).sort((a, b) => b.w - a.w)[0] ?? null;

/** Địa hình của loại Rồng này có lợi cho ai nhất: {side, who, key}, `key` là chiêu được lợi. Không ai được lợi rõ thì trả về null. */
export function groundOf(core, ours, theirs, kind) {
  const [m, t] = [ours, theirs].map(x => best(GROUND[kind](core, rowsOf(core, x))));
  return m?.w === t?.w ? null : m && (!t || m.w > t.w) ? {side: 'us', ...m} : {side: 'them', ...t};
}

/** Bùa lợi của một loại Rồng giúp mỗi đội thêm bao nhiêu sức đánh. `side`: đội được lợi hơn, null là như nhau. `star`, `foe`: người được lợi nhất mỗi bên. */
export function dragonOf(core, ours, theirs, kind) {
  const [us, them] = [ours, theirs].map(t => rowsOf(core, t));
  if (us.length < LEAST || them.length < LEAST) return null;
  const gains = (team, foes) => team.map(([lane, who]) => {
    const front = isFrontline(core, who, lane), t = teamOf(core, who, foes, foes), of = extra => { const u = kitted(core, who, lane, extra); u.met = new Map(); return score(effort(core, u, t, front), front); };
    // Người gây sát thương, đỡ đòn hay mở giao tranh nhiều hơn thì phần tăng thêm đáng giá hơn với cả đội.
    const r = role(core, who, lane), part = r ? r.harm + (r.tough + r.open + r.guard) * 0.4 : 0.6;
    return {who, by: (of([`${kind} Dragon`]) - of([])) * part};
  }).sort((a, b) => b.by - a.by);
  // Hai đội chưa chắc đủ người như nhau nên so mức trung bình mỗi người.
  const mine = gains(us, theirs), others = gains(them, ours), chief = l => (l.find(x => !attaches(core, x.who)) ?? l[0]).who, [a, b] = [mine, others].map(l => mean(l.map(x => x.by))), part = a / (a + b);
  return {side: Math.abs(a - b) < GAP ? null : part >= SIDE ? 'us' : part <= 1 - SIDE ? 'them' : null, star: chief(mine), foe: chief(others)};
}

/** Ngưỡng ước lượng so với tốc độ của một đội đủ năm người. */
export const SLOW_BARON = 0.8;
// Nếu không có mốc so sánh, giữ điều kiện thận trọng nhưng không kết luận đội đánh chậm.
export const baronLosses = (core, team) => {
  const {rate} = baronOf(core, team);
  return rate !== null && rate >= SLOW_BARON ? 2 : 3;
};

/** Lấy giờ từ bản đồ hiện hành. Chỉ so hai cánh ở lượt đầu nếu hai mục tiêu xuất hiện cùng lúc. */
export function firstObjectives(core) {
  const dragon = core.map.epics['Elemental Dragon'].first, herald = core.map.epics['Rift Herald'].first;
  const first = Math.min(dragon, herald);
  return {dragon, herald, first, together: dragon === herald, prepare: Math.max(0, first - 60)};
}

/** Khống chế được nhiều người trong hang và khả năng tiếp cận khi ngụy trang. `seats`: đường của từng người địch, khi đã biết. */
export function riverThreats(core, foes, seats = {}) {
  // Làm chậm gần như đứng yên cũng giữ được cả nhóm trong hang; bẫy chỉ làm chậm nhẹ thì không.
  const power = f => Math.max(0, ...Object.keys(LOCK).filter(w => f.has.has(w)).map(w => LOCK[w] * lasts(f, w)), most(f, 'slow') >= 90 ? 0.5 : 0);
  const list = foes.filter(n => known(core, n)), check = (n, test) => kitOf(core, n).some(test), laneOf = n => Object.keys(seats).find(l => seats[l] === n);
  const catches = ({key, f}) => key === 'R' && f.has.has('group') && !f.has.has('self') && power(f) > 0;
  return {
    caught: list.filter(n => check(n, k => catches(k) && sworn(k.f, laneOf(n)))).sort((a, b) => power(kitOf(core, b).at(-1).f) - power(kitOf(core, a).at(-1).f)),
    sneak: list.filter(n => check(n, ({f}) => f.has.has('sneak'))),
  };
}

/** Chiêu soi được một chỗ ở rất xa, dùng được bất cứ lúc nào. */
export const scoutOf = (core, me) => known(core, me) ? kitOf(core, me).find(({key, f}) => key !== 'P' && key !== 'R' && f.has.has('sight') && !f.has.has('cond') && !(f.range && f.range < 2000))?.key ?? null : null;
