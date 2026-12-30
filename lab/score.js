// Một tướng làm được bao nhiêu việc trong giao tranh trước một đội địch: gây sát thương nhanh tới đâu, và còn đánh được bao lâu.
// Lên đồ (gear.js) và chọn người để giúp (aid.js) đều so các trận bằng phép tính này.
import {once, known, kitOf, most, mid, unit, worth, usualOf, moved, yard} from './unit.js';
import {trouble} from './fight.js';

export const mean = l => l.reduce((a, b) => a + b, 0) / l.length;
export const LANES = ['baron', 'jungle', 'mid', 'dragon', 'support'];
const T = 8, FOCUS = 0.28, CUT = 0.45, BURN = 0.2, REFS = 61, SOULS = 5;
// CUT là phần hồi máu bị trang bị cắt bớt. Thiêu Đốt chỉ cắt được của một người trong vài giây (BURN).
// REFS là số đội trong một trận bình thường. Ít hơn thì kết luận lệch theo bảng tỉ lệ thắng: với 15 hay 31 đội, đổi bảng làm khoảng 240 trên 1.361 bộ trang bị đổi theo; với 61 đội thì khoảng 110.
// SOULS là số linh hồn của Thu Thập Hắc Ám ở giữa trận. Đây là số ước lượng, chưa có nguồn.
/** Khống chế không rút ngắn hay giải được bằng kháng hiệu ứng. */
const FIRM = ['knockup', 'suppress', 'push', 'pull'];

const chance = f => f.has.has('aimed') || (f.range ?? 0) <= 300 ? 0.95 : f.has.has('shot') ? f.has.has('first') ? 0.6 : 0.7 : 0.75;
/** Chiêu này được dùng mấy lần, và có tác dụng bao nhiêu phần thời gian trong một lượt giao tranh. Đánh mục tiêu lớn (`time` dài hơn) thì chiêu nào hồi xong cũng dùng lại ngay. */
export function rhythm({key, f}, haste, time = T) {
  if (key === 'P') return {casts: 1, share: 1};
  const cd = Math.max(1.5, (f.cd ? mid(f.cd) : T) / (1 + haste / 100)), last = most(f, 'for');
  if (time > T) return {casts: 1 + time / cd * (key === 'R' ? 0.5 : 0.8) + (f.charges - 1) * 0.5, share: Math.min(1, (last || cd * (key === 'R' ? 0.2 : 0.6)) * Math.ceil(time / cd) / time)};
  return {casts: key === 'R' ? 1 : Math.min(4, 1 + T / cd * 0.7) + (f.charges - 1) * 0.5, share: key === 'R' ? 0.7 : last ? Math.min(1, last / cd) : 0.6};
}

/** Máu của mục tiêu nhân với phần này khi một sát thương tính theo máu tối đa, máu hiện tại, máu đã mất. */
const HP = {max: 1, cur: 0.6, miss: 0.4};
/** Mọi thứ `x` gây ra trong một lượt giao tranh, trước khi biết đánh vào ai. Mỗi dòng của `rows` gom các sát thương cùng loại:
 *  `flat` cộng `part` lần máu mục tiêu; `swing` là đòn đánh, chậm lại khi mục tiêu làm chậm tốc độ đánh; `basic` là phần giáp chống đòn đánh giảm được. */
function force(core, x, time = T) {
  const still = time > T;
  const crit = Math.min(1, x.sum('crit') / 100), pct = w => x.sum(w) + x.sum(w, true), kit = kitOf(core, x.name).map(k => ({...k, ...rhythm(k, x.sum('haste'), time), vamp: most(k.f, 'vamp'), leech: most(k.f, 'leech') / 100, as: k.f.has.has('ally') ? 0 : most(k.f, 'as')}));
  const big = x.fx.some((f, i) => (f.effects.crit ?? []).length > 1 && x.kept('crit', i)) ? 1.3 : 1, echo = 1 + pct('onhit') / 100, amp = 1 + pct('amp') / 100 * 0.8;
  const swings = Math.min(3, x.as + x.ratio * kit.reduce((s, k) => s + k.as / 100 * k.share, 0)) * time * (still ? 0.9 : x.near ? 0.7 : 0.8), casts = kit.reduce((s, k) => s + (k.key === 'P' ? 0 : k.casts), 0), rows = new Map(), heals = {flat: 0, part: 0, swingFlat: 0, swingPart: 0, held: 0};
  // Tách một công thức thành phần cố định và phần theo máu mục tiêu.
  const boost = {Q: 1 + pct('ampabil') / 100 * 0.8, R: 1 + pct('ampult') / 100};
  boost.W = boost.E = boost.Q;
  const cut = terms => ({flat: worth(x, terms.filter(t => !HP[t.unit]), x), part: terms.reduce((s, t) => s + (HP[t.unit] ? x.num(t) / 100 * HP[t.unit] : 0), 0)});
  const hurt = ({flat, part}, n, type, {swing = false, basic = false, leech = 0} = {}) => {
    const k = type === 'a' ? x.phys ? 'p' : 'm' : type === 'x' ? 't' : type, id = `${k}${swing}${basic}`;
    if (!rows.has(id)) rows.set(id, {k, swing, basic, flat: 0, part: 0, leechFlat: 0, leechPart: 0});
    const r = rows.get(id);
    r.flat += flat * n * amp; r.part += part * n * amp; r.leechFlat += flat * n * amp * leech; r.leechPart += part * n * amp * leech;
  };
  const mend = ({flat, part}, n, swing) => { heals[swing ? 'swingFlat' : 'flat'] += flat * n; heals[swing ? 'swingPart' : 'part'] += part * n; };
  hurt({flat: x.ad * (1 + crit * big), part: 0}, swings, 'p', {swing: true, basic: true});
  for (const {key, f, casts: n, share, leech} of kit) {
    for (const d of f.damage) {
      const [when] = d.when, up = boost[key] ?? 1, {flat, part} = cut(d.terms), v = {flat: flat * up, part: part * up}, every = Number(when);
      if (when === 'a') hurt(v, d.times * swings * share, d.type, {swing: true, basic: true});
      else if (every) hurt(v, d.times * swings / every * share, d.type, {swing: true, basic: true});
      else if (when === 's') hurt(v, d.times * time * share * 0.8, d.type, {leech});
      else if (when === 'n') hurt(v, d.times * n, d.type, {basic: true, leech});
      else if (key !== 'P') hurt(v, d.times * n * (still ? 1 : chance(f)), d.type, {leech});
    }
    for (const e of f.effects.heal ?? []) if (key !== 'P' || !e.when.length) { const v = worth(x, e.terms, x) * n * (key === 'P' ? 0.4 : key === 'R' ? boost.R : 1); heals.flat += v; if (f.has.has('channel')) heals.held += v; }
  }
  x.fx.forEach((f, i) => {
    const last = f.has.has('finish') && f.damage.length ? 1.3 : 1, cd = f.cd ? mid(f.cd) : 60, times = {a: swings * echo, s: time * (x.near ? 0.7 : 0.3), o: Math.min(1 + Math.floor(time / cd), f.has.has('threeatk') ? swings / 3 : Infinity), b: Math.min(casts, time / 1.5), u: 0.7, c: Math.min(4, casts) * 0.6}, swing = when => when === 'a' || Number(when) > 0;
    for (const d of f.damage) {
      const terms = d.terms.filter(t => x.kept(t.unit === 'max' || t.unit === 'cur' ? 'share' : 'plain', i)), [when] = d.when, n = when ? times[when] ?? (Number(when) ? swings / Number(when) : 0) : 1;
      if (d.type !== 'x' && d.type !== 'g' && terms.length) hurt({...cut(terms), flat: cut(terms).flat + most(f, 'soul') * SOULS}, d.times * n * last, d.type, {swing: swing(when), basic: swing(when)});
    }
    if (x.kept('heal', i)) for (const e of f.effects.heal ?? []) if (e.when.length && e.when[0] !== 'low') mend(cut(e.terms), times[e.when[0]] ?? 0, e.when[0] === 'a');
  });
  return {
    rows: [...rows.values()], heals, crit, vamp: pct('vamp') / 100 + kit.reduce((s, k) => s + k.vamp / 100 * k.share, 0), steal: pct('lifesteal') / 100, giant: pct('giant') / 100,
    armor: (1 - Math.min(0.5, pct('shred') / 100 * 0.8)) * (1 - Math.min(0.8, pct('pen') / 100)), mr: (1 - Math.min(0.5, (pct('mshred') + pct('mamp')) / 100 * 0.8)) * (1 - Math.min(0.8, pct('mpen') / 100)), flat: x.sum('flatpen'), mflat: x.sum('flatmpen'),
  };
}

/** Sát thương `x` gây lên `y` trong một lượt giao tranh sau khi trừ giáp và kháng phép, và lượng máu `x` tự hồi được từ đó. */
export function strike(core, x, y) {
  const o = x.force ??= force(core, x), out = {p: 0, m: 0, t: 0, hits: 0, heal: 0, held: o.heals.held}, less = y.sum('weaken') ? 0.82 : 1, amp = 1 + o.giant * Math.min(1, Math.max(0, y.hp - x.hp) / 1200);
  const taken = {p: 100 / (100 + Math.max(0, y.armor * o.armor - o.flat)), m: 100 / (100 + Math.max(0, y.mr * o.mr - o.mflat)), t: 1}, block = (1 - y.sum('drattack') / 100) * (o.crit ? 1 - y.sum('drcrit') / 100 * o.crit * 0.7 : 1);
  for (const r of o.rows) {
    const by = taken[r.k] * amp * (r.basic ? block : 1) * (r.swing ? less : 1), v = (r.flat + r.part * y.hp) * by;
    out[r.k] += v; out.heal += (r.leechFlat + r.leechPart * y.hp) * by;
    if (r.basic) out.hits += v;
  }
  out.heal += o.heals.flat + o.heals.part * y.hp + (o.heals.swingFlat + o.heals.swingPart * y.hp) * less + (out.p + out.m + out.t) * o.vamp + out.hits * o.steal;
  return out;
}

/** Sát thương mỗi giây `x` gây lên một mục tiêu lớn đứng yên (`armor`, `mr`) khi đánh liên tục. Sát thương theo máu bị game chặn trên quái, nên tính như trên một tướng. */
const LONG = 30, BODY = 3000;
export function grind(core, x, {armor, mr}) {
  const o = x.long ??= force(core, x, LONG), taken = {p: 100 / (100 + Math.max(0, armor * o.armor - o.flat)), m: 100 / (100 + Math.max(0, mr * o.mr - o.mflat)), t: 1};
  return o.rows.reduce((s, r) => s + (r.flat + r.part * BODY) * taken[r.k], 0) / LONG;
}

/** Có một trong những hiệu ứng này thì tướng đánh gần tới được tận nơi mục tiêu đang đứng. */
const DIVES = ['dash', 'blink', 'invis', 'unstoppable', 'untouchable'];
const DUMMY = {hp: 3000, armor: 90, mr: 70, sum: () => 0};
/** Máu và lá chắn một tướng tạo ra trong một lượt giao tranh: cho mình, và cho đồng đội. */
function mending(core, u) {
  const kit = kitOf(core, u.name).filter(k => k.key !== 'P'), over = w => kit.reduce((s, k) => s + (k.f.effects[w] ?? []).reduce((a, e) => a + worth(u, e.terms, u) * rhythm(k, u.sum('haste')).casts, 0), 0), ally = kit.some(k => k.f.has.has('ally') && k.f.has.has('shield'));
  const {heal, p, m, t} = strike(core, u, DUMMY);
  return {heal, force: p + m + t, dives: u.near && kitOf(core, u.name).some(k => DIVES.some(w => k.f.has.has(w))), mend: over('mend'), shield: over('shield') * (ally ? 0.5 : 1), aid: ally ? over('shield') * 0.5 : 0};
}

/** Phần máu và lá chắn thật sự cản được mình: của bản thân tướng đó, và của đồng đội dồn cho đúng người đang bị đánh. */
const OWN = 0.7, HELP = 0.6;
/** Một tướng địch ở một đường, tính sẵn những gì không phụ thuộc vào trang bị của mình. */
const foeOf = (core, me, name, lane) => once(core, `foe ${me} ${name} ${lane}`, () => {
  const b = usualOf(core, name, lane), u = unit(core, name, b ? [...b.runes, b.boots, ...b.items.slice(0, 3)] : []);
  return {core, name, id: `${name} ${lane}${moved(core, name, lane) ? ' mới' : ''}`, u, ...mending(core, u), bulk: u.hp * (1 + (u.armor + u.mr) / 200), locks: trouble(core, me, name).filter(x => x.group === 'lock')};
});
/** Một đội địch: ai hồi máu cho ai, và những chiêu khống chế, nặng nhất đứng trước. `seen`: địch của trận này; đường khác là tướng của ngày thường. */
export const teamOf = (core, me, enemies, seen = {}) => once(core, `team ${me} ${LANES.map(l => `${enemies[l]}${seen[l] ? '' : '~'}`).join()}`, () => {
  const foes = LANES.filter(l => known(core, enemies[l])).map(l => foeOf(seen[l] && moved(core, enemies[l], l) ? core : yard(core), me, enemies[l], l)), help = k => foes.reduce((s, f) => s + f[k], 0) * HELP, mend = help('mend'), aid = help('aid');
  // Địch càng bền thì giao tranh càng dài: khả năng sống lâu vẫn có ích.
  // Phần sát thương tới từ những tướng áp sát được: chúng dồn vào một người trong vài giây, nên lá chắn tức thời và ngưng đọng đáng giá hơn.
  const rush = foes.reduce((s, f) => s + (f.dives ? f.force : 0), 0) / foes.reduce((s, f) => s + f.force, 0);
  return {foes, rush, healed: foes.map(f => f.heal * OWN + mend), shielded: foes.map(f => f.shield * OWN + aid), locks: foes.flatMap(f => f.locks).sort((a, b) => b.w - a.w), length: 14 * Math.sqrt(mean(foes.map(f => f.bulk)) / 4500)};
});

/** Những gì giúp `u` sống lâu hơn và thoát khống chế, trước khi biết gặp đội nào. */
function safety(u) {
  const has = w => u.fx.some((f, i) => f.has.has(w) && u.kept(w, i)), when = (...ok) => w => u.fx.reduce((s, f, i) => s + (u.kept(w, i) ? (f.effects[w] ?? []).filter(e => ok.includes(e.when[0])).reduce((a, e) => a + worth(u, e.terms, u), 0) : 0), 0);
  // Lá chắn tự bật lúc sắp gục cũng tính là máu có thêm.
  const steady = when(undefined), late = when(undefined, 'low');
  return {
    stay: u.fx.reduce((s, f, i) => s * (1 - (u.kept('ten', i) ? (f.effects.ten ?? []).filter(e => !e.when.length).reduce((a, e) => a + u.num(e.terms[0]), 0) : 0) / 100), 1),
    cleanse: has('cleanse'), guard: has('guard'), stasis: has('stasis'), revive: has('revive'), solid: u.hp + late('shield') + steady('block') * 2 + steady('heal'), magic: late('mshield'), aegis: steady('aegis'),
    cut: CUT * Math.max(0, ...u.fx.map((f, i) => f.has.has('grievous') && u.kept('grievous', i) ? f.has.has('gold') ? 1 : BURN : 0)), leak: u.sum('antishield') / 100, tame: u.sum('weakall') / 100 * 0.9, spread: 1 - u.sum('delay') / 100 * 0.6,
  };
}

/** Mình làm được bao nhiêu việc trước khi gục: `pace` là phần máu địch hạ được mỗi giây, `real` là số giây còn đánh được. */
export function effort(core, u, team, front, focus = FOCUS) {
  // Hàm này chạy hàng chục nghìn lần mỗi trận nên cộng bằng vòng lặp, và phần chỉ phụ thuộc vào đội địch thì tính một lần (`frame`).
  const {foes, healed, shielded, locks, length, rush} = team, own = u.safety ??= safety(u), {aim, sum, held, firm} = frame(team, u.near && !front, focus), count = foes.length, met = new Array(count);
  let total = 0, magic = 0, heal = 0;
  for (let i = 0; i < count; i++) {
    const f = foes[i], m = u.met.get(f.id) ?? u.met.set(f.id, [strike(f.core, f.u, u), strike(core, u, f.u)]).get(f.id), [o, d] = met[i] = m;
    total += o.p + o.m + o.t; magic += o.m; heal += (d.heal - d.held * held) * aim[i] / sum;
  }
  total ||= 1; magic /= total;
  // Địch chỉ dồn vào mình một phần chiêu, nhưng đã trúng một khống chế thì các chiêu sau dễ trúng hơn (`chain`).
  // Giải khống chế gỡ đúng chiêu nặng nhất đã trúng, nên không chia nhỏ theo phần đó.
  let all = 0, loose = 0, worst = 0, k = 0;
  for (let i = 0; i < locks.length; i++) {
    const w = locks[i].w * (firm[i] ? 1 : own.stay);
    all += w; worst += w * focus * (1 - focus) ** i;
    if (!firm[i]) loose += w * focus * (1 - focus) ** k++;
  }
  const chain = 1 - Math.min(0.6, all * (1 - focus) * 0.5 / length), stuck = Math.max(0, all * focus - (own.cleanse ? loose * 0.8 : 0) - (own.guard ? worst * 0.5 : 0)) / chain;
  // Kiệt Sức làm một tướng địch yếu đi trong vài giây: có ích khi người gây nhiều sát thương áp sát được, và địch càng nhiều người như thế thì càng dễ có lúc dùng.
  let top = 0;
  if (own.tame) for (let i = 0; i < count; i++) if (foes[i].dives) { const [o] = met[i]; top = Math.max(top, (o.p + o.m + o.t) / total); }
  const tame = own.tame * top * (0.5 + rush), rate = total * focus / T * own.spread * (1 - tame);
  const pool = own.solid + own.magic * Math.min(1, magic * 1.2) + own.aegis * (0.3 + 1.4 * rush) + Math.min(heal, u.hp * 0.8);
  const live = pool / rate, up = length * (1 - Math.exp(-live / (length * 0.65))) + (own.stasis ? u.near ? 1 : 0.4 + 2.4 * rush : 0) + (own.revive ? 1.2 : 0), act = up - stuck - (u.near ? 1 : 0.3), real = act > 1 ? act : Math.exp(act - 1);
  let pace = 0;
  for (let i = 0; i < count; i++) { const d = met[i][1]; pace += aim[i] / sum * (d.p + d.m + d.t) / T / (foes[i].u.hp + healed[i] * (1 - own.cut) + shielded[i] * (1 - own.leak)); }
  return {pace, real};
}
/** Phần chỉ phụ thuộc vào đội địch: ai dễ bị nhắm tới (`aim`), chiêu nào không giải được, và khả năng một lần hồi máu phải đứng yên bị cắt ngang. */
function frame(team, close, focus) {
  const key = `${close}${focus}`, seen = team.frames ??= {};
  if (seen[key]) return seen[key];
  const aim = team.foes.map(f => f.bulk ** (close ? -0.8 : -0.3));
  // Máu hồi trong lúc đứng vận sẽ mất khi bị khống chế: càng nhiều tướng địch có khống chế thì càng khó vận trọn vẹn.
  return seen[key] = {aim, sum: aim.reduce((a, b) => a + b, 0), held: 1 - (1 - focus) ** new Set(team.locks.map(l => l.who)).size, firm: team.locks.map(l => FIRM.includes(l.kind))};
}
/** Hai phần trên gộp theo thang log, để phần chênh của các món cộng được với nhau. Tướng đỡ đòn sống lâu quan trọng hơn gây sát thương. */
export const score = ({pace, real}, front) => Math.log(pace) * (front ? 0.35 : 0.8) + Math.log(real);

/** Những đội địch hay gặp, theo tỉ lệ được chọn ở từng đường. Cùng một dữ liệu thì luôn ra cùng những đội này. */
export const usualTeams = (core, me) => once(core, `usual ${me}`, () => Array.from({length: REFS}, (_, i) => {
  const used = new Set([me]), team = {};
  LANES.forEach((lane, n) => {
    const rows = Object.entries(core.meta.lanes[lane]).filter(([name]) => known(core, name) && core.builds[name]?.[lane] && !used.has(name)), all = rows.reduce((s, [, r]) => s + r[1], 0);
    let left = ((i * [1, 2, 4, 7, 8][n] + n * 3) % REFS + 0.5) / REFS * all;
    team[lane] = (rows.find(([, r]) => (left -= r[1]) <= 0) ?? rows[0])[0];
    used.add(team[lane]);
  });
  return team;
}));

/** Bù chỗ còn trống ở đội địch bằng người thường gặp ở đúng đường đó. Giữ những ô mẫu còn hợp lệ trước
 *  để một tướng đi được nhiều đường không chiếm hai chỗ. Hết người để bù thì để trống. */
export function fillTeam(teams, i, foes, skip, core) {
  const out = {...foes}, used = new Set([...Object.values(foes), ...skip]);
  for (const lane of LANES) if (!out[lane] && teams[i][lane] && !used.has(teams[i][lane])) {
    out[lane] = teams[i][lane];
    used.add(out[lane]);
  }
  for (const lane of LANES) if (!out[lane]) {
    for (let k = 1; k < teams.length; k++) {
      const name = teams[(i + k) % teams.length][lane];
      if (name && !used.has(name)) { out[lane] = name; used.add(name); break; }
    }
    // Một bảng quá lệch có thể chỉ sinh ra một người mỗi đường trong cả 61 đội.
    // Hết người trong mẫu thì xét những tướng còn tỉ lệ chọn dương ở đường đó.
    if (!out[lane] && core) {
      const rest = Object.entries(core.meta.lanes[lane]).filter(([n, r]) => r[1] > 0 && known(core, n) && core.builds[n]?.[lane] && !used.has(n));
      const [name] = rest.sort((a, b) => b[1][1] - a[1][1])[0] ?? [];
      if (name) { out[lane] = name; used.add(name); }
    }
  }
  return out;
}
