// Một tướng ở một đường góp gì cho cả đội: bền tới đâu, gây sát thương kiểu gì, áp sát, mở giao tranh, bảo vệ đồng đội.
// Mỗi điều là một mức từ 0 tới 1: phần tướng mà người này hơn, so trên mọi tướng ở mọi đường. Tính từ chiêu và bộ trang bị thường dùng
// ở đúng đường đó, nên một tướng có thể đỡ đòn ở đường này mà không đỡ đòn ở đường khác. Không có nhãn nào được gán tay.
import {activeStats, once, known, kitOf, most, mid, unit, damageValue, worth, usualOf, moved, yard} from './unit.js';
import {LOCK, measure} from './measure.js';
import {magicExposure, strike} from './score.js';

const SOFT = {hp: 2700, armor: 75, mr: 50, sum: () => 0}, WALL = {hp: 5000, armor: 200, mr: 130, sum: () => 0}, STURDY = 6500, CARRY = 2700, FIGHT = 8;
const some = (f, ...words) => words.some(w => f.has.has(w)), coolOf = (f, key) => f.cd ? mid(f.cd) : key === 'P' ? 6 : 10, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const HARD = Object.keys(LOCK).filter(w => LOCK[w] >= 1), goes = f => some(f, 'dash', 'blink');

/** Độ bền trong một giao tranh, kể cả lá chắn, hồi máu và giảm sát thương từ chiêu của chính mình. */
function toughness(kit, u, near) {
  let hp = u.hp, less = 0, resist = u.armor + u.mr;
  for (const {key, f} of kit) {
    if (some(f, 'cond') && key !== 'P' && !some(f, 'shield')) continue;
    const casts = key === 'R' || key === 'P' ? 0.7 : 1 + Math.floor(FIGHT / Math.max(3, coolOf(f, key))) * 0.6, up = Math.min(1, (most(f, 'for') || 2.5) * (key === 'R' ? 1 : casts) / 10), mine = some(f, 'ally') && !near ? 0.4 : 1;
    for (const w of ['shield', 'heal', 'hp']) for (const e of f.effects[w] ?? []) {
      const target = e.terms.some(t => t.unit === 'miss') ? u : SOFT;
      hp += Math.min(u.hp * 0.6, worth(u, e.terms, target) * (w === 'hp' ? 0.7 : casts) * (some(f, 'cond') ? 0.4 : 1)) * mine;
    }
    // Hồi lại một phần sát thương đã nhận chỉ có ích khi đang bị đánh.
    less += (most(f, 'dr') + most(f, 'recover')) / 100 * up;
    // Các hệ số dùng chỉ số trước khi bật chiêu. Cùng một phần trăm kháng cho hai mức tăng khác nhau.
    for (const k of ['armor', 'mr']) for (const word of [k, 'resist']) for (const e of f.effects[word] ?? []) {
      if (!e.when.includes('perm')) resist += worth(u, e.terms, u) * (e.percent ? u[k] / 100 : 1) * up;
    }
  }
  return hp * (1 + resist / 200) / (1 - Math.min(0.5, less));
}
/** Phần sát thương còn lại sau giáp và kháng phép của một mục tiêu mỏng, đã tính xuyên. */
function through(u) {
  const pct = w => u.sum(w) + u.sum(w, true), left = (v, shred, pen, flat) => 100 / (100 + Math.max(0, v * (1 - pct(shred) / 125) * u.penLeft(pen) - u.sum(flat)));
  return {p: left(SOFT.armor, 'shred', 'pen', 'flatpen'), m: magicExposure(u) * left(SOFT.mr, 'mshred', 'mpen', 'flatmpen'), t: 1};
}
/** Sát thương của một lần dùng chiêu lên mục tiêu mỏng, chỉ tính ba giây đầu của chiêu kéo dài. */
const cast = (u, cut, {f}) => f.damage.reduce((s, d) => {
  const [when] = d.when, every = Number(when), part = cut[d.type === 'a' ? u.phys ? 'p' : 'm' : d.type];
  return part ? s + damageValue(u, f, d, SOFT) * d.times * part * (when === 'a' ? 2 : every ? 3 / every : when === 's' ? Math.min(3, most(f, 'for') || 2.5) : 1) : s;
}, 0) * (f.over > 3 ? 3 / f.over : 1);
// Nhốt riêng một người thì giữ rất chắc, nhưng đồng đội khó nối theo nên không bằng khống chế cả nhóm.
const held = f => Math.max(some(f, 'aimed') ? some(f, 'trap') ? 1.1 : some(f, 'lock') ? 0.7 : 0 : 0, ...Object.keys(LOCK).filter(w => some(f, w)).map(w => (HARD.includes(w) || w === 'pull' && some(f, 'group') ? 1 : w === 'root' ? 0.7 : 0.6) * Math.min(1.5, 0.5 + (most(f, w) || 0.8) / 2)));
/** Khống chế mở giao tranh của một chiêu. Nội tại làm choáng nhờ chiêu gây sát thương thì đi theo chiêu cuối. */
const opens = (kit, {key, f}) => { const own = held(f) * (some(f, 'cond') ? goes(f) ? 0.85 : 0.6 : 1), p = kit[0].f; return key === 'R' && f.damage.length && some(p, 'cond') && !p.range ? Math.max(own, held(p) * 0.85) : own; };

/** Các mức thô, chưa so với tướng khác. */
export const amounts = (now, name, lane) => { const core = moved(now, name, lane) ? now : yard(now); return once(core, `amounts ${name} ${lane}`, () => {
  const m = measure(core, name, lane), b = usualOf(core, name, lane), kit = kitOf(core, name), own = kit.filter(k => k.key !== 'P');
  // So sức gây sát thương trong cùng lượt giao tranh với gear, gồm hiệu ứng lên tầng từ đòn đánh.
  const u = unit(core, name, b ? [...b.runes, b.boots, ...b.items.slice(0, 4)] : [], null, {afterTrigger: true}), cut = through(u), hit = strike(core, u, SOFT), hard = strike(core, u, WALL), harm = hit.p + hit.m + hit.t, haste = 1 + u.sum('haste') / 100;
  // Kháng cần đánh trúng địch chỉ giúp sau khi đã áp sát, không giúp hứng đòn trên đường vào.
  const body = unit(core, name, b ? b.items : []), tough = toughness(kit, body, m.near);
  const before = kit.filter(({f}) => !some(f, 'needshit')), entry = before.length === kit.length ? tough : toughness(before, body, m.near);
  const active = activeStats(core, u);
  const one = own.map(k => ({...k, v: cast(active, cut, k) * Math.min(2, k.f.charges), cool: coolOf(k.f, k.key)}));
  // Loạt chiêu đầu: mỗi chiêu một lần, chiêu hồi nhanh được dùng lại.
  const rush = one.reduce((s, k) => s + k.v * (k.key !== 'R' && k.cool <= 4 ? 1.5 : 1) * (some(k.f, 'finish') ? 1.25 : 1) * (some(k.f, 'reset') && k.key !== 'R' ? 1.3 : 1), 0);
  const lasting = one.filter(k => k.key !== 'R').reduce((s, k) => s + k.f.damage.filter(d => !['a', 'n'].includes(d.when[0]) && !Number(d.when[0])).reduce((x, d) => x + damageValue(active, k.f, d, SOFT) * d.times * (d.when[0] === 's' ? Math.min(k.cool, 5) : 1), 0) / Math.max(1.5, k.cool / haste), 0);
  // Chiêu đưa mình tới nơi mà không ai cản được thì chắc hơn chiêu lướt thường, kể cả khi khống chế nằm ở chiêu khác, như Volibear nhảy tới rồi mới làm choáng.
  const sure = f => some(f, 'unstoppable') ? 1.15 : 1, leaps = [{far: own.some(({f}) => most(f, 'ms') >= 40) ? 550 : 0, safe: 1}, ...kit.filter(({f}) => goes(f) && !some(f, 'ally') || some(f, 'unstoppable')).map(({f}) => ({far: Math.min(1100, f.range ?? 450), safe: sure(f)}))];
  const arrive = Math.max(0, ...own.filter(({key, f}) => (goes(f) || some(f, 'untouchable')) && !(key === 'R' && some(f, 'ally'))).map(({key, f}) => Math.min(1000, f.range ?? 450) * (key === 'R' ? 0.8 : 1) * (some(f, 'aimed', 'unstoppable', 'blink') ? 1.2 : 1)));
  // Tướng đánh gần gây nhiều sát thương, không có chiêu nào cho đồng đội: khống chế dùng để hạ mục tiêu, ít khi giữ lại cho người khác.
  const brave = clamp(entry / STURDY, 0.55, 1.4), lone = m.near && harm > CARRY && !own.some(({f}) => some(f, 'ally', 'mend'));
  return {
    // Sát thương lên tướng đỡ đòn đã đủ giáp, và phần giữ được so với khi đánh mục tiêu mỏng: cao nhờ sát thương chuẩn, theo máu hoặc xuyên giáp.
    grind: (hard.p + hard.m + hard.t) * (m.near ? 0.85 : 1), pierce: (hard.p + hard.m + hard.t) / harm,
    tough, entry, harm, attacks: hit.hits + hit.carried, magic: hit.m / harm, steady: (hit.hits / FIGHT + lasting * 0.55) * (m.near ? 0.85 : 1),
    burst: rush * (1 - Math.max(0, hit.hits / harm - 0.35) * 0.7) * (m.near && !m.moves.length ? 0.7 : 1) * (tough > 7500 ? 0.7 : 1),
    far: m.near ? 0 : one.filter(k => k.key !== 'R' && !goes(k.f) && (k.f.range ?? 0) >= 700).reduce((s, k) => s + k.v * Math.min(1, FIGHT / k.cool), 0) / 700 + Math.max(0, m.range - 600) / 200,
    reach: arrive * (m.near ? 1 : 0.55) * Math.sqrt(Math.min(1.6, harm / 3000)),
    // Khống chế cần kết liễu không có ở đầu giao tranh, dù sát thương trang bị thay đổi.
    open: Math.max(0, ...own.filter(({f}) => !some(f, 'needsAir', 'proc') && !(some(f, 'finish') && some(f, 'cond'))).map(k => {
      const {key, f} = k, self = Math.min(1300, f.range ?? 300);
      // Ra chiêu từ chỗ địch chưa nhìn thấy thì không phải hứng đòn trên đường vào.
      return opens(kit, k) * (some(f, 'group') ? 1.4 : 1) * (key === 'R' ? 1.25 : 1) * Math.max(self * sure(f), ...leaps.map(l => Math.min(1200, l.far + self * 0.4) * Math.max(l.safe, sure(f)))) * (some(f, 'unseen') ? Math.max(1, brave) : brave);
    })),
    guard: own.reduce((s, {key, f}) => {
      const aid = some(f, 'ally') ? 0.1 + (some(f, 'save') ? 1.5 : 0) + (some(f, 'guard', 'cleanse', 'immune') ? 1 : 0) + (some(f, 'shield', 'mshield') ? 0.8 : 0) + (some(f, 'mend') ? 0.6 : 0) + (some(f, 'untouchable', 'stasis') ? 0.8 : 0) : some(f, 'mend') ? 0.6 : 0;
      const stop = some(f, 'unseen') ? 0 : some(f, ...HARD, 'push') ? (some(f, 'aimed', 'group') ? 0.5 : 0.35) * Math.min(1.3, 14 / coolOf(f, key)) : some(f, 'root', 'pull', 'ground') ? 0.3 : 0;
      return s + aid * (key === 'R' ? 0.8 : 1) + (some(f, 'wall') ? 0.8 : 0) + stop * (some(f, 'cond') ? 0.4 : 1) * (lone ? 0.6 : 1);
    }, 0) - (rush > CARRY * 0.75 ? 0.6 : 0),
    grip: m.locks.reduce((s, l) => s + l.w, 0),
    // Sát thương của chiêu cuối diện rộng.
    flood: some(kit[4].f, 'group') ? one[3].v : 0,
    // Chiêu cuối trúng cả nhóm: khống chế hoặc sát thương lớn.
    wide: (({f}, k) => (some(f, 'group') ? 1 : 0.3) * (held(f) * 0.8 + (some(kit[0].f, 'cond') ? held(kit[0].f) * 0.3 : 0) + k.v / 1500) + Math.min(1, (f.range ?? 400) / 1300) * 0.2)(kit[4], one[3]),
  };
}); };
const PARTS = ['tough', 'entry', 'harm', 'grind', 'pierce', 'steady', 'burst', 'far', 'reach', 'open', 'guard', 'grip', 'flood', 'wide'];
const seats = core => once(core, 'seats', () => Object.entries(core.builds).filter(([n]) => known(core, n)).flatMap(([n, lanes]) => Object.keys(lanes).map(l => amounts(core, n, l))));
const scale = (now, part) => { const core = yard(now); return once(core, `scale ${part}`, () => seats(core).map(x => x[part]).sort((a, b) => a - b)); };

/** Mức của một tướng ở một đường. Đường chưa rõ thì lấy đường quen. */
export const role = (core, name, lane) => !known(core, name) ? null : once(moved(core, name, lane) ? core : yard(core), `role ${name} ${lane}`, () => {
  const x = amounts(core, name, lane), m = measure(core, name, lane), out = {name, lane, near: m.near, post: m.near && m.moves.length > 0 && m.moves.every(k => k.ally), magic: x.magic, moves: m.moves.filter(k => k.key !== 'R').map(k => k.key), lock: m.locks.find(l => l.key !== 'P' && !l.cond)?.key ?? null, force: x.harm};
  for (const p of PARTS) { const l = scale(core, p); let a = 0, b = l.length; while (a < b) { const c = a + b >> 1; if (l[c] < x[p]) a = c + 1; else b = c; } out[p] = a / l.length; }
  return out;
});

/** Khi xếp đồ lấy thứ hạng trung bình của các vị trí bằng sát thương. Mỗi đường của cùng một tướng
 *  có thể dùng đúng một bộ đồ. Gán cả nhóm vào vị trí thấp nhất có thể đẩy cả nhóm xuống dưới ngưỡng. */
export const damageRank = (core, name, lane) => {
  const {harm, force} = role(core, name, lane), list = scale(core, 'harm');
  const first = list.indexOf(force);
  // Số đã sửa theo bản cập nhật có thể không trùng lực đánh nào trong mẫu cũ.
  return first < 0 ? harm : (first + list.lastIndexOf(force)) / (2 * list.length);
};

/** Đẩy lẻ được một mình: đánh gần, sát thương lên trụ tới từ đòn đánh, và khi vắng mặt thì đội không mất chiêu mở giao tranh hay chiêu cuối diện rộng. */
export const sides = (core, name, lane) => {
  const r = role(core, name, lane), m = r && measure(core, name, lane), part = m && m.deal.hits / m.deal.all;
  return Boolean(r?.near) && r.open < 0.7 && r.wide < 0.5 && (part >= 0.65 || part >= 0.55 && m.deal.hits >= 1400);
};

/** Hơn nửa sát thương trong bộ chiêu đến từ đòn đánh. Với trang bị thường dùng, ước tính đòn đánh
 *  lấy được ít nhất nửa máu mục tiêu mỏng trong một giao tranh. Không phụ thuộc thứ hạng của tướng khác. */
export const swings = (core, name) => {
  const {hits, all} = measure(core, name).deal;
  return hits / all > 0.55 && amounts(core, name).attacks >= SOFT.hp / 2;
};
