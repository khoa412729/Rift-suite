// Lên đồ: trong trận này mỗi trang bị đáng giá hơn hay kém bình thường bao nhiêu, và do tướng địch nào.
// Không hỏi "món nào mạnh nhất" vì phép tính chưa đủ tin cho câu đó. Bộ thường dùng là mốc, Lab chỉ tính phần chênh so với trận bình thường.
import {once, known, kitOf, most, mid, unit, worth, usualOf, moved, yard} from './unit.js';
import {trouble, isFrontline} from './fight.js';

const mean = l => l.reduce((a, b) => a + b, 0) / l.length;
const LANES = ['baron', 'jungle', 'mid', 'dragon', 'support'], T = 8, FOCUS = 0.28, CUT = 0.45, BURN = 0.35, REFS = 15;
// CUT là phần hồi máu bị trang bị cắt bớt. Thiêu Đốt chỉ cắt được của một người trong vài giây (BURN).
/** Khống chế không rút ngắn hay giải được bằng kháng hiệu ứng. */
const FIRM = ['knockup', 'suppress', 'push', 'pull'];

const chance = f => f.has.has('aimed') || (f.range ?? 0) <= 300 ? 0.95 : f.has.has('shot') ? 0.6 : 0.75;
/** Chiêu này được dùng mấy lần, và có tác dụng bao nhiêu phần thời gian trong một lượt giao tranh. */
function rhythm({key, f}, haste) {
  if (key === 'P') return {casts: 1, share: 1};
  const cd = Math.max(1.5, (f.cd ? mid(f.cd) : T) / (1 + haste / 100)), last = most(f, 'for');
  return {casts: key === 'R' ? 1 : Math.min(4, 1 + T / cd * 0.7) + (f.charges - 1) * 0.5, share: key === 'R' ? 0.7 : last ? Math.min(1, last / cd) : 0.6};
}

/** Sát thương `x` gây lên `y` trong một lượt giao tranh sau khi trừ giáp và kháng phép, và lượng máu `x` tự hồi được từ đó. */
export function strike(core, x, y) {
  const out = {p: 0, m: 0, t: 0, hits: 0, heal: 0}, crit = Math.min(1, x.sum('crit') / 100), pct = w => x.sum(w) + x.sum(w, true), kit = x.kit ??= kitOf(core, x.name).map(k => ({...k, ...rhythm(k, x.sum('haste')), vamp: most(k.f, 'vamp'), leech: most(k.f, 'leech'), as: k.f.has.has('ally') ? 0 : most(k.f, 'as')}));
  const big = x.fx.some((f, i) => (f.effects.crit ?? []).length > 1 && x.kept('crit', i)) ? 1.3 : 1, echo = 1 + pct('onhit') / 100, less = y.sum('weaken') ? 0.82 : 1;
  const speed = Math.min(3, x.as + x.ratio * kit.reduce((s, k) => s + k.as / 100 * k.share, 0)) * less, swings = speed * T * (x.near ? 0.7 : 0.8), casts = kit.reduce((s, k) => s + (k.key === 'P' ? 0 : k.casts), 0);
  const armor = Math.max(0, y.armor * (1 - Math.min(0.5, pct('shred') / 100 * 0.8)) * (1 - Math.min(0.8, pct('pen') / 100)) - x.sum('flatpen')), mr = Math.max(0, y.mr * (1 - Math.min(0.5, (pct('mshred') + pct('mamp')) / 100 * 0.8)) * (1 - Math.min(0.8, pct('mpen') / 100)) - x.sum('flatmpen'));
  const amp = (1 + pct('amp') / 100 * 0.8) * (1 + pct('giant') / 100 * Math.min(1, Math.max(0, y.hp - x.hp) / 1200)), taken = {p: 100 / (100 + armor), m: 100 / (100 + mr), t: 1};
  const hurt = (raw, type, basic) => { const k = type === 'a' ? x.phys ? 'p' : 'm' : type === 'x' ? 't' : type, v = raw * taken[k] * amp * (basic ? (1 - y.sum('drattack') / 100) * (crit ? 1 - y.sum('drcrit') / 100 * crit * 0.7 : 1) : 1); out[k] += v; if (basic) out.hits += v; return v; };
  hurt(x.ad * (1 + crit * big) * swings, 'p', true);
  for (const {key, f, casts: n, share, leech} of kit) {
    let mine = 0;
    for (const d of f.damage) {
      const [when] = d.when, v = worth(x, d.terms, y) * d.times, every = Number(when);
      if (when === 'a') hurt(v * swings * share, d.type, true);
      else if (every) hurt(v * swings / every * share, d.type, true);
      else if (when === 's') mine += hurt(v * T * share * 0.8, d.type);
      else if (when === 'n') mine += hurt(v * n, d.type, true);
      else if (key !== 'P') mine += hurt(v * n * chance(f), d.type);
    }
    for (const e of f.effects.heal ?? []) if (key !== 'P' || !e.when.length) out.heal += worth(x, e.terms, x) * n * (key === 'P' ? 0.4 : 1);
    out.heal += mine * leech / 100;
  }
  x.fx.forEach((f, i) => {
    const last = f.has.has('finish') && f.damage.length ? 1.3 : 1, cd = f.cd ? mid(f.cd) : 60, times = {a: swings * echo, s: T * (x.near ? 0.7 : 0.3), o: 1 + Math.floor(T / cd), b: Math.min(casts, T / 1.5), u: 0.7, c: Math.min(4, casts) * 0.6};
    for (const d of f.damage) {
      const terms = d.terms.filter(t => x.kept(t.unit === 'max' || t.unit === 'cur' ? 'share' : 'plain', i)), [when] = d.when, n = when ? times[when] ?? (Number(when) ? swings / Number(when) : 0) : 1;
      if (d.type !== 'x' && d.type !== 'g' && terms.length) hurt(worth(x, terms, y) * d.times * n * last, d.type, when === 'a' || Number(when) > 0);
    }
    if (x.kept('heal', i)) for (const e of f.effects.heal ?? []) if (e.when.length && e.when[0] !== 'low') out.heal += worth(x, e.terms, y) * (times[e.when[0]] ?? 0);
  });
  out.heal += (out.p + out.m + out.t) * (pct('vamp') / 100 + kit.reduce((s, k) => s + k.vamp / 100 * k.share, 0)) + out.hits * pct('lifesteal') / 100;
  return out;
}

const DUMMY = {hp: 3000, armor: 90, mr: 70, sum: () => 0};
/** Máu và lá chắn một tướng tạo ra trong một lượt giao tranh: cho mình, và cho đồng đội. */
function mending(core, u) {
  const kit = kitOf(core, u.name).filter(k => k.key !== 'P'), over = w => kit.reduce((s, k) => s + (k.f.effects[w] ?? []).reduce((a, e) => a + worth(u, e.terms, u) * rhythm(k, u.sum('haste')).casts, 0), 0), ally = kit.some(k => k.f.has.has('ally') && k.f.has.has('shield'));
  return {heal: strike(core, u, DUMMY).heal, mend: over('mend'), shield: over('shield') * (ally ? 0.5 : 1), aid: ally ? over('shield') * 0.5 : 0};
}

/** Phần máu và lá chắn thật sự cản được mình: của bản thân tướng đó, và của đồng đội dồn cho đúng người đang bị đánh. */
const OWN = 0.7, HELP = 0.6;
/** Một tướng địch ở một đường, tính sẵn những gì không phụ thuộc vào trang bị của mình. */
const foeOf = (core, me, name, lane) => once(core, `foe ${me} ${name} ${lane}`, () => {
  const b = usualOf(core, name, lane), u = unit(core, name, b ? [...b.runes, b.boots, ...b.items.slice(0, 3)] : []);
  return {core, name, id: `${name} ${lane}${moved(core, name, lane) ? ' mới' : ''}`, u, ...mending(core, u), bulk: u.hp * (1 + (u.armor + u.mr) / 200), locks: trouble(core, me, name).filter(x => x.group === 'lock')};
});
/** Một đội địch: ai hồi máu cho ai, và những chiêu khống chế, nặng nhất đứng trước. `seen`: địch của trận này; đường khác là tướng của ngày thường. */
const teamOf = (core, me, enemies, seen = {}) => once(core, `team ${me} ${LANES.map(l => `${enemies[l]}${seen[l] ? '' : '~'}`).join()}`, () => {
  const foes = LANES.filter(l => known(core, enemies[l])).map(l => foeOf(seen[l] && moved(core, enemies[l], l) ? core : yard(core), me, enemies[l], l)), help = k => foes.reduce((s, f) => s + f[k], 0) * HELP, mend = help('mend'), aid = help('aid');
  // Địch càng bền thì giao tranh càng dài: khả năng sống lâu vẫn có ích.
  return {foes, healed: foes.map(f => f.heal * OWN + mend), shielded: foes.map(f => f.shield * OWN + aid), locks: foes.flatMap(f => f.locks).sort((a, b) => b.w - a.w), length: 14 * Math.sqrt(mean(foes.map(f => f.bulk)) / 4500)};
});

/** Mình làm được bao nhiêu việc trước khi gục: tốc độ hạ địch nhân với thời gian còn đánh được. Tính theo thang log để phần chênh của các món cộng được với nhau. */
function score(core, u, {foes, healed, shielded, locks, length}, front) {
  const met = foes.map(f => { if (!u.met.has(f.id)) u.met.set(f.id, [strike(f.core, f.u, u), strike(core, u, f.u)]); return u.met.get(f.id); }), inc = met.map(x => x[0]), total = inc.reduce((s, o) => s + o.p + o.m + o.t, 0) || 1, magic = inc.reduce((s, o) => s + o.m, 0) / total, has = w => u.fx.some((f, i) => f.has.has(w) && u.kept(w, i));
  const extra = (w, when) => u.fx.reduce((s, f, i) => s + (u.kept(w, i) ? (f.effects[w] ?? []).filter(e => (e.when[0] ?? null) === when).reduce((a, e) => a + worth(u, e.terms, u), 0) : 0), 0);
  const stay = u.fx.reduce((s, f, i) => s * (1 - (u.kept('ten', i) ? (f.effects.ten ?? []).filter(e => !e.when.length).reduce((a, e) => a + u.num(e.terms[0]), 0) : 0) / 100), 1);
  // Địch chỉ dồn vào mình một phần chiêu, nhưng đã trúng một khống chế thì các chiêu sau dễ trúng hơn (`chain`).
  // Giải khống chế gỡ đúng chiêu nặng nhất đã trúng, nên không chia nhỏ theo phần đó.
  const heavy = locks.map(l => ({firm: FIRM.includes(l.kind), w: l.w * (FIRM.includes(l.kind) ? 1 : stay)})), all = heavy.reduce((s, l) => s + l.w, 0), chain = 1 - Math.min(0.6, all * (1 - FOCUS) * 0.5 / length), worst = l => l.reduce((s, x, i) => s + x.w * FOCUS * (1 - FOCUS) ** i, 0);
  const stuck = Math.max(0, all * FOCUS - (has('cleanse') ? worst(heavy.filter(l => !l.firm)) * 0.8 : 0) - (has('guard') ? worst(heavy) * 0.5 : 0)) / chain;
  const deal = met.map(x => x[1]), aim = foes.map(f => f.bulk ** (u.near && !front ? -0.8 : -0.3)), sum = aim.reduce((a, b) => a + b, 0), cut = CUT * Math.max(0, ...u.fx.map((f, i) => f.has.has('grievous') && u.kept('grievous', i) ? f.has.has('gold') ? 1 : BURN : 0)), leak = u.sum('antishield') / 100;
  const heal = deal.reduce((s, d, i) => s + d.heal * aim[i] / sum, 0), rate = total * FOCUS / T * (1 - u.sum('delay') / 100 * 0.6), pool = u.hp + extra('shield', null) + extra('shield', 'low') + (extra('mshield', null) + extra('mshield', 'low')) * Math.min(1, magic * 1.2) + extra('block', null) * 2 + extra('heal', null) + Math.min(heal, u.hp * 0.8);
  const live = pool / rate, up = length * (1 - Math.exp(-live / (length * 0.65))) + (has('stasis') ? u.near ? 1 : 1.6 : 0) + (has('revive') ? 1.2 : 0), act = up - stuck - (u.near ? 1 : 0.3), real = act > 1 ? act : Math.exp(act - 1);
  const pace = foes.reduce((s, f, i) => s + aim[i] / sum * (deal[i].p + deal[i].m + deal[i].t) / T / (f.u.hp + healed[i] * (1 - cut) + shielded[i] * (1 - leak)), 0);
  return Math.log(pace) * (front ? 0.35 : 0.8) + Math.log(real);
}

/** Những đội địch hay gặp, theo tỉ lệ được chọn ở từng đường. Cùng một dữ liệu thì luôn ra cùng những đội này. */
const usualTeams = (core, me) => once(core, `usual ${me}`, () => Array.from({length: REFS}, (_, i) => {
  const used = new Set([me]), team = {};
  LANES.forEach((lane, n) => {
    const rows = Object.entries(core.meta.lanes[lane]).filter(([name]) => known(core, name) && core.builds[name]?.[lane] && !used.has(name)), all = rows.reduce((s, [, r]) => s + r[1], 0);
    let left = ((i * [1, 2, 4, 7, 8][n] + n * 3) % REFS + 0.5) / REFS * all;
    team[lane] = (rows.find(([, r]) => (left -= r[1]) <= 0) ?? rows[0])[0];
    used.add(team[lane]);
  });
  return team;
}));

/** Một món có ích nhờ những hiệu ứng nào, gom theo điều nó đối phó. */
const AGAINST = {magic: ['mr', 'mshield', 'mdr'], physical: ['armor', 'drattack', 'drcrit', 'delay'], lock: ['ten', 'cleanse', 'guard'], heal: ['grievous'], tough: ['pen', 'giant', 'shred', 'share']};
const isBoots = (core, n) => core.items[n]?.includes('ms45') ?? false;
/** Phép tính cho một người chơi trong một trận. Đường nào chưa biết địch là ai thì coi như gặp tướng hay gặp ở đường đó. */
function scale(core, {me, lane, enemies}) {
  const front = isFrontline(core, me, lane), usual = usualTeams(core, me), seen = Object.fromEntries(Object.entries(enemies).filter(([, n]) => known(core, n))), memo = new Map();
  const teams = (left, step = 1) => LANES.every(l => left[l]) ? [teamOf(core, me, left, left)] : usual.filter((t, i) => i % step === 0).map(t => teamOf(core, me, Object.fromEntries(LANES.map(l => [l, left[l] ?? t[l]])), left)), now = teams(seen), refs = usual.map(t => teamOf(core, me, t));
  const units = new Map(), id = (parts, drop) => `${parts.join()}|${drop ?? ''}`;
  // Mỗi cặp tướng chỉ đánh thử một lần với một bộ trang bị, rồi dùng lại cho mọi đội có tướng đó.
  const over = (list, parts, drop) => { const k = id(parts, drop); if (!units.has(k)) units.set(k, {...unit(core, me, parts, drop), met: new Map()}); return list.map(t => score(core, units.get(k), t, front)); };
  const here = (parts, drop) => { const k = id(parts, drop); if (!memo.has(k)) memo.set(k, over(now, parts, drop)); return memo.get(k); }, normal = (parts, drop) => once(core, `normal ${me} ${lane} ${id(parts, drop)}`, () => over(refs, parts, drop));
  const beside = (have, name) => have.filter(n => n !== name && !(isBoots(core, name) && isBoots(core, n)));
  /** Thêm `name` vào những món đã có thì trong trận này được lợi hơn bình thường bao nhiêu (`shift`). `runs` là phần lợi trong từng trận bình thường. */
  const weigh = (have, name) => {
    const from = beside(have, name), gain = (a, b) => a.map((v, i) => v - b[i]), runs = gain(normal([...from, name], null), normal(from, null)), got = mean(gain(here([...from, name], null), here(from, null)));
    return {name, shift: got - mean(runs), runs};
  };
  /** Món tăng giá trị là do điều gì của địch: bỏ từng nhóm hiệu ứng của món, nhóm nào làm mất giá trị nhiều nhất. */
  const why = (have, name) => {
    const parts = [...beside(have, name), name], [best] = Object.entries(AGAINST).map(([kind, words]) => ({kind, by: mean(here(parts, null)) - mean(here(parts, words)) - mean(normal(parts, null)) + mean(normal(parts, words))})).sort((a, b) => b.by - a.by);
    return best.by < 0.015 ? null : best;
  };
  /** Kèm tên những tướng gây ra: thay từng tướng địch bằng tướng hay gặp ở đường đó, thay ai mà món mất giá nhiều nhất thì do người đó. */
  const cause = (have, name) => {
    const found = why(have, name);
    if (!found) return null;
    const parts = [...beside(have, name), name], part = list => mean(over(list, parts, null)) - mean(over(list, parts, AGAINST[found.kind]));
    const whole = part(now), rows = Object.entries(seen).map(([lane, who]) => ({who, lost: whole - part(teams({...seen, [lane]: null}, 3))})).sort((a, b) => b.lost - a.lost);
    return {...found, who: rows.filter((x, i) => !i || x.lost > rows[0].lost * 0.4).slice(0, 3).map(x => x.who)};
  };
  return {weigh, why, cause};
}

/** Món nào tăng giá trị trong trận này: `shift` dương là đáng giá hơn bình thường. */
export function gearShift(core, draft, names) {
  const usual = usualOf(core, draft.me, draft.lane);
  if (!known(core, draft.me) || !usual || !Object.values(draft.enemies).some(n => known(core, n))) return null;
  const {weigh} = scale(core, draft), have = [...usual.runes, usual.boots, usual.items[0]];
  return names.map(n => weigh(have, n));
}

/** Đổi món phải có lý do rõ: `x` hơn `o` nhiều hơn mức bình thường vẫn dao động giữa trận này với trận khác. Trả về phần hơn, 0 là không đáng đổi. */
function edge(x, o, sure = SURE) {
  const d = x.runs.map((v, i) => v - o.runs[i]), m = mean(d), spread = Math.sqrt(mean(d.map(v => (v - m) ** 2))), more = x.shift - o.shift;
  return more > Math.max(0.03, spread * sure) ? more : 0;
}
// Phép và ngọc còn có ích lúc đấu đường mà phép tính này chỉ xét giao tranh, nên đổi khó hơn (KEEP).
const SLOT = 0.04, MOST = 3, SURE = 1.5, KEEP = 2.5, RUNES = ['Bone Plating', 'Second Wind', 'Perseverance'], SPELLS = ['Ignite', 'Barrier', 'Cleanse'], BOOTS = ["Mercury's Treads", 'Plated Steelcaps'];

/** Bộ trang bị cho trận này, đi từ bộ thường dùng `base`. Món nào khác đi hoặc mua sớm hơn đều kèm nguyên nhân. `clash` cho biết hai món không mua cùng nhau được.
 *  `base.pool` là những món người chơi tướng này hay mua thêm: Lab chỉ chọn trong đó. Ba món đầu là bộ lõi của lối chơi: có thể đổi thứ tự, không thay. Món mở đầu giữ nguyên chỗ. */
export function gearPlan(core, draft, base, {clash = () => false, keep = 3} = {}) {
  if (!known(core, draft.me) || !Object.values(draft.enemies).some(n => known(core, n))) return null;
  return once(core, `plan ${draft.me} ${draft.lane} ${LANES.map(l => draft.enemies[l]).join()} ${[base.items, base.boots, base.runes, base.spells].join()}`, () => choose(core, draft, base, clash, keep));
}
function choose(core, draft, base, clash, keep) {
  const {weigh, why, cause} = scale(core, draft), [opener] = base.items, out = {items: base.items.map((name, at) => ({name, at, cause: null})), boots: {name: base.boots, cause: null}, runes: [...base.runes], spells: [...base.spells], causes: {}, changes: 0};
  const around = but => [...out.runes, out.boots.name, out.spells[1], opener, ...out.items.filter(i => i.cause).map(i => i.name)].filter(n => n !== but);
  /** Trong những lựa chọn thay cho `old`, cái nào tăng giá trị hơn hẳn. */
  const better = (old, options, sure) => {
    const have = around(old), was = weigh(have, old), [top] = options.filter(n => n !== old).map(n => weigh(have, n)).map(x => ({x, by: edge(x, was, sure)})).sort((a, b) => b.by - a.by), found = top.by && cause(have, top.x.name);
    return found ? {name: top.x.name, cause: found} : null;
  };
  const shoes = better(base.boots, BOOTS);
  if (shoes) { out.boots = shoes; out.changes++; }
  for (const [list, options] of [[out.spells, SPELLS], [out.runes, RUNES]]) {
    const at = list.findIndex(n => options.includes(n)), won = at >= 0 && better(list[at], options === RUNES ? ['Perseverance'] : options, KEEP);
    if (won) { list[at] = won.name; out.causes[won.name] = won.cause; }
  }
  for (; out.changes < MOST; out.changes++) {
    const have = around(), owned = out.items.map(i => i.name), late = out.items.filter(i => i.at >= keep && !i.cause).map(i => ({...weigh(have, i.name), at: i.at}));
    // Xếp theo phần tăng giá trị giải thích được bằng đội hình địch, không theo tổng: phần còn lại là sai số của phép tính.
    const [best] = (base.pool ?? []).filter(n => !owned.includes(n)).map(n => weigh(have, n)).flatMap(x => late.filter(o => !owned.some(n => n !== o.name && clash(n, x.name))).map(o => ({x, o, by: edge(x, o)}))).filter(p => p.by).sort((a, b) => b.x.shift - a.x.shift).map(p => ({...p, part: why(have, p.x.name)?.by})).filter(p => p.part).sort((a, b) => b.part - a.part || a.o.shift - b.o.shift);
    if (!best) break;
    out.items[best.o.at] = {name: best.x.name, at: best.o.at, cause: cause(have, best.x.name)};
  }
  // Món tăng giá trị thì mua sớm hơn, nhưng không dồn hai món tình huống lên trước món lõi thứ hai.
  const have = [...out.runes, out.boots.name, out.spells[1], opener], left = out.items.slice(1).map(i => ({...i, key: i.at - (why(have, i.name)?.by ?? 0) / SLOT})).sort((a, b) => a.key - b.key), order = [out.items[0]];
  while (left.length) { const k = order.length === 2 && order[1].at >= keep ? left.findIndex(i => i.at < keep) : 0; order.push(...left.splice(k, 1)); }
  out.items = order.map((i, k) => ({name: i.name, cause: i.cause ?? (k < i.at ? cause(have, i.name) : null)}));
  return out;
}
