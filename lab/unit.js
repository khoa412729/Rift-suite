// Một tướng với một bộ trang bị và ngọc: chỉ số ở giữa trận. Mọi phần của Lab tính từ đây.
import {read, baseOf, manaOf} from './read.js';
import {itemAt} from './growth.js';
import {attackRangeAt, capSpeed} from './levels.js';

const KEYS = ['Q', 'W', 'E', 'R'], GROWN = 0.66, KILLED = 0.4;
// Mô hình giữa trận không cố định cấp tướng. GROWN lấy 66% quãng tăng chỉ số gốc từ cấp 1 tới 15.
// Các dãy hiệu ứng theo cấp hoặc bậc chiêu ở đây dùng trung bình hai đầu (mid).
// KILLED: ngọc chỉ bật sau khi hạ gục thì có tác dụng khoảng bấy nhiêu phần thời gian giao tranh.
export const mid = v => (v[0] + v[1]) / 2;

const memo = new WeakMap();
/** Kết quả tính sẵn, giữ theo bộ dữ liệu đang dùng. */
export function once(core, id, make) {
  if (!memo.has(core)) memo.set(core, new Map());
  const seen = memo.get(core);
  if (!seen.has(id)) seen.set(id, make());
  return seen.get(id);
}
/** Core trước khi áp dụng bản cập nhật. Mức thường của mọi phép so sánh lấy từ đây, để một tướng bị chỉnh không làm đổi kết luận về các tướng khác. */
export const yard = core => core.yard ?? core;
export const known = (core, name) => Boolean(name && core.champions[name]);
export const kitOf = (core, name) => once(core, `kit ${name}`, () => ['P', ...KEYS].map(key => ({key, f: read(core.champions[name][key])})));
/** Ba chiêu mở đầu, một điểm cho chiêu ưu tiên rồi đến chiêu cuối nếu nâng được. */
export function firstLevels(core, name, {open, skill}) {
  const fixed = core && known(core, name) && kitOf(core, name).find(k => k.key === 'R').f.has.has('fixedrank');
  return [...(open ?? skill), skill[0], fixed ? skill[0] : 'R'];
}
/** Con số lớn nhất của một hiệu ứng, bỏ qua phần tính theo chỉ số. */
export const most = (f, word) => Math.max(0, ...(f.effects[word] ?? []).flatMap(e => e.terms.filter(t => !t.unit).map(t => mid(t.v))));
/** Chiêu có thể vừa cho tốc đánh thường trực vừa cho thêm khi kích hoạt. */
export const speedBonus = (f, share) => f.has.has('ally') ? 0 : (f.effects.as ?? []).reduce((s, e) =>
  s + (e.when.includes('perm') ? 1 : share) * e.terms.reduce((v, t) => v + (t.unit ? 0 : mid(t.v)), 0), 0);
/** Tỷ lệ đòn đánh có kèm sát thương này. Nội tại đã học vẫn tác dụng trong lúc chờ hồi chiêu. */
export const perHit = (d, share) => (d.when.includes('perm') ? 1 : share) / (Number(d.when[0]) || 1);
/** Mức giảm tốc đánh của một chiêu, tính theo ba giây: hết trước đó thì chỉ được một phần. */
export const slowed = f => Math.max(0, ...(f.effects.weaken ?? []).map(e => mid(e.terms[0]?.v ?? [0, 0]) * (e.for ? Math.min(1, mid(e.for) / 3) : 1)));
/** Dữ kiện của một trang bị, thành phần, bản nâng cấp, ngọc, phép hoặc bùa lợi theo tên. */
export const factsOf = (core, name) => core.items[name] ?? core.shop?.parts[name] ?? once(core, 'grown', () => Object.fromEntries(Object.values(core.shop?.grown ?? {}).map(g => [g.to, g.facts])))[name] ?? core.runes?.[name] ?? core.spells?.[name] ?? core.map?.gains[name]?.facts ?? '';
/** Phần mở đầu bằng "=" là hiệu ứng viết thẳng bằng ký hiệu của Core, như những gì đồng đội trao cho. */
const partOf = (core, name) => once(core, `part ${name}`, () => read(name[0] === '=' ? name.slice(1) : factsOf(core, name)));
/** Bộ trang bị thường dùng ở đường đó. */
export const usualOf = (core, name, lane) => core.builds[name]?.[lane] ?? Object.values(core.builds[name] ?? {})[0] ?? null;

/** Tướng này, kể cả bộ trang bị và ngọc thường dùng, có bị bản cập nhật chỉnh không. */
export const moved = (core, name, lane) => Boolean(core.yard) && once(core, `moved ${name} ${lane}`, () => {
  const was = core.yard, b = usualOf(core, name, lane);
  return core.champions[name] !== was.champions[name] || Boolean(b && [...b.runes, b.boots, ...b.items].some(p => core.items[p] !== was.items[p] || core.runes[p] !== was.runes[p]));
});
/** Tính về những tướng này thì lấy Core nào: không ai bị chỉnh thì lấy Core cũ, vì kết quả y như trước và phần lớn đã tính sẵn. */
export const from = (core, ...names) => names.some(n => moved(core, n)) ? core : yard(core);

// Các chỉ số thường trực đến từ nội tại, kể cả nội tại của chiêu chưa bật. Phân biệt tăng tổng và tăng phần cộng thêm.
const defenses = (core, name) => once(core, `defenses ${name}`, () => {
  const rows = [];
  for (const {key, f} of kitOf(core, name)) for (const [k, bonus] of [['hp', 'bhp'], ['armor', 'bar'], ['mr', 'bmr']]) {
    for (const w of k === 'hp' ? [k] : [k, 'resist']) for (const e of f.effects[w] ?? []) {
      if (e.when.includes('perm')) rows.push({k, value: mid(e.terms[0].v), percent: e.percent});
    }
    if (key === 'P') for (const e of f.effects[bonus] ?? []) if (e.percent) rows.push({k, value: mid(e.terms[0].v), percent: true, bonus: true});
  }
  return rows;
});

/** Tướng giữa trận với những trang bị, ngọc, phép cho trước. `drop` bỏ một nhóm hiệu ứng của món cuối, dùng để hỏi món đó có ích nhờ đâu. */
export function unit(core, name, parts, drop = null, state = null) {
  const b = once(core, `base ${name}`, () => ({...baseOf(core.champions[name].base), pool: manaOf(core.champions[name].mana)?.pool}));
  // Chỉ lấy cấp đại diện cho tầm có mốc cấp. Không tự chọn dạng tướng hay cộng dồn.
  const range = once(core, `reach ${name}`, () => {
    const rule = core.levels?.champions?.[name]?.range;
    if (!rule?.at && !rule?.perLevel) return b.range[1];
    return attackRangeAt(core, name, 1 + Math.round(GROWN * (core.levels.gains.length - 1))) ?? b.range[1];
  });
  const grown = v => v[0] + (v[1] - v[0]) * GROWN, near = range <= 330, num = t => mid(near || !t.far ? t.v : t.far);
  // Không thay dữ liệu đã nhớ theo tên khi người chơi cho biết số tích hoặc thời gian mua.
  const at = state && (state.charge != null || state.rodSeconds != null) ? parts.map(p => itemAt(core, p, state)) : null;
  if (at) parts = parts.map((p, i) => at[i]?.name ?? p);
  const fx = parts.map((p, i) => at?.[i] ? read(at[i].facts) : partOf(core, p)), last = fx.length - 1, kept = (word, i) => !(drop && i === last && drop.includes(word));
  const plain = new Map(), percents = new Map(), sum = (word, percent = false) => { const seen = percent ? percents : plain; let v = seen.get(word); if (v === undefined) seen.set(word, v = total(word, percent)); return v; };
  // Chỉ cộng chỉ số tạm thời khi có dữ kiện kích hoạt. Không đoán số cộng dồn từ số giây.
  const enabled = (f, e, word) => {
    if (!e.when.length) return true;
    if (!state || e.when.length !== 1) return false;
    if (e.when[0] === 'full') return f.effects.spellstack && state.spellStacks >= most(f, 'spellstack');
    if (e.when[0] === 'low' && f.effects.magiclow) {
      if (!state.magicHit) return state.afterTrigger && word === 'vamp' && f.has.has('tillend');
      const {before, after, ready} = state.magicHit, threshold = most(f, 'magiclow') / 100;
      return ready && before >= threshold && after < threshold;
    }
    return false;
  };
  const total = (word, percent) => fx.reduce((s, f, i) => s + (kept(word, i) ? (f.effects[word] ?? []).filter(e => enabled(f, e, word) && e.percent === percent).reduce((a, e) => a + e.terms.filter(t => !t.unit).reduce((x, t) => x + num(t), 0), 0) : 0), 0);
  const up = word => 1 + sum(word, true) / 100, base = grown(b.ad), own = {hp: grown(b.hp), armor: grown(b.armor), mr: grown(b.mr)};
  // Jhin: tốc độ đánh không làm đòn đánh nhanh hơn.
  const slow = kitOf(core, name)[0].f.has.has('slowatk'), u = {name, parts, fx, drop, stacked: state?.spellStacks !== undefined, near, range, ratio: slow ? 0 : b.ratio, base, mana: b.pool ? grown(b.pool) + sum('mana') : 0, sum, kept, num};
  // Xuyên theo phần trăm từ nội tại và từng trang bị nhân vào phần giáp hay kháng phép còn lại.
  // Giữ trần xuyên 80% của mô hình. Không coi hiệu ứng cần kích hoạt là nội tại thường trực.
  u.penLeft = word => {
    const own = once(core, `pierce ${name} ${word}`, () => kitOf(core, name).flatMap(({f}) => (f.effects[word] ?? []).filter(e => e.when.length === 1 && e.when[0] === 'perm')));
    let left = 1;
    for (const e of own) left *= 1 - worth(u, e.terms, u) / 100;
    for (let i = 0; i < fx.length; i++) if (kept(word, i)) for (const e of fx[i].effects[word] ?? []) {
      if (!e.when.length) left *= 1 - worth(u, e.terms, u) / 100;
    }
    return Math.max(0.2, left);
  };
  // Máu đổi từ năng lượng tính trước phần trăm máu và các tỉ lệ theo máu cộng thêm.
  const convert = (word, from) => {
    let extra = 0;
    for (let i = 0; i < fx.length; i++) if (kept(word, i)) for (const e of fx[i].effects[word] ?? []) {
      if (!e.when.length && !e.percent) for (const t of e.terms) if (from[t.unit]) extra += num(t) / 100 * from[t.unit];
    }
    return extra;
  };
  const extra = convert('hp', {mana: u.mana});
  for (const k of ['hp', 'armor', 'mr']) u[k] = own[k] + sum(k) + (k === 'hp' ? extra : 0);
  for (const {k, value, percent, bonus} of defenses(core, name)) u[k] += percent ? (u[k] - (bonus ? own[k] : 0)) * value / 100 : value;
  // Các hệ số nhân tổng chỉ số áp dụng sau khi đã cộng nội tại.
  for (const k of ['hp', 'armor', 'mr']) u[k] *= up(k);
  const attacks = capSpeed(core, name, grown(b.as) + u.ratio * sum('as') / 100, u.ratio);
  Object.assign(u, {bhp: u.hp - own.hp, bar: u.armor - own.armor, bmr: u.mr - own.mr, bad: sum('ad') + attacks.extraAd, ap: sum('ap'), as: attacks.speed, speedCap: attacks.cap});
  // Trang bị đổi chỉ số này thành chỉ số khác, và ngọc cộng chỉ số thích ứng.
  const from = {mana: u.mana, bhp: u.bhp, base};
  u.bad += convert('ad', from); u.ap += convert('ap', from);
  // Phần cộng theo phần trăm nhân mọi nguồn sức mạnh phép thuật, kể cả phần đổi từ chỉ số khác và chỉ số thích ứng.
  const rich = up('ap');
  u.ap *= rich;
  // Nội tại đổi máu thành sức mạnh phép thuật và ngược lại: tính cùng lúc nên hai chiều không cộng dồn lẫn nhau.
  const passive = kitOf(core, name)[0].f, share = w => (passive.effects[w] ?? []).reduce((s, e) => s + mid(e.terms[0].v) / 100, 0), more = share('hpfromap') * u.ap, power = share('apfromhp') * u.bhp * rich;
  u.hp += more; u.bhp += more; u.ap += power;
  u.phys = u.bad >= u.ap * 0.6;
  for (const f of fx) for (const d of f.damage) if (d.type === 'x') {
    const ad = d.terms.reduce((s, t) => s + num(t), 0), active = 0.8 * (d.when[0] === 'k' ? KILLED : 1);
    if (u.phys) u.bad += ad * active;
    else u.ap += (f.effects.adaptap ? most(f, 'adaptap') : ad * 1.67) * active * rich;
  }
  u.bad += (base + u.bad) * sum('adp') / 100;
  // Tốc độ đánh nhận từ đồng đội cũng là tốc độ đánh cộng thêm.
  u.critMultiplier = (core.map?.rules?.fight?.crit ?? 2) + sum('critdmg') / 100;
  u.crit = Math.min(1, (sum('crit') + sum('critup')) / 100);
  if (slow) {
    const by = sum('as') * share('adr') + u.crit * 100 * share('critad');
    u.bad += (base + u.bad) * (by / 100 + (1 + GROWN * 14) * share('levelad'));
  }
  u.ad = base + u.bad;
  // Tăng năng lượng sau khi đổi chỉ số trang bị. Không cho phần tăng này quay lại cộng tiếp sức mạnh phép thuật.
  for (const e of passive.effects.mana ?? []) if (e.percent) u.mana *= 1 + worth(u, e.terms, u);
  u.bmana = u.mana - (b.pool ? grown(b.pool) : 0);
  return u;
}
/** Một lần hồi sinh từ trang bị. Máu cơ bản ở cấp hiện tại, khác máu tối đa. */
export function revival(u, {lethal, ready}) {
  if (!lethal || !ready) return null;
  const f = u.fx.find((f, i) => f.has.has('revive') && f.has.has('lethal') && u.kept('revive', i));
  if (!f?.cd || !f.effects.backhp || !f.effects.backmana || !f.effects.down) return null;
  return {hp: (u.hp - u.bhp) * most(f, 'backhp') / 100, mana: u.mana * most(f, 'backmana') / 100, delay: most(f, 'down'), cd: mid(f.cd)};
}
export const FIGHT = 8;
/** Chiêu này được dùng mấy lần, và có tác dụng bao nhiêu phần thời gian trong một lượt giao tranh. Đánh mục tiêu lớn (`time` dài hơn) thì chiêu nào hồi xong cũng dùng lại ngay. */
export function rhythm({key, f}, haste, time = FIGHT) {
  if (key === 'P') return {casts: 1, share: 1};
  const cd = Math.max(1.5, (f.cd ? mid(f.cd) : FIGHT) / (1 + haste / 100)), last = most(f, 'for');
  if (time > FIGHT) return {casts: 1 + time / cd * (key === 'R' ? 0.5 : 0.8) + (f.charges - 1) * 0.5, share: Math.min(1, (last || cd * (key === 'R' ? 0.2 : 0.6)) * Math.ceil(time / cd) / time)};
  return {casts: key === 'R' ? 1 : Math.min(4, 1 + FIGHT / cd * 0.7) + (f.charges - 1) * 0.5, share: key === 'R' ? 0.7 : last ? Math.min(1, last / cd) : 0.6};
}

/** Chỉ số khi giao tranh. Chỉ tính chiêu tự tăng sức mạnh có thời gian rõ ràng.
 *  Dùng chỉ số trước khi bật chiêu, lấy phần thời gian có hiệu lực như khi tính tốc độ đánh. */
export function activeStats(core, u, time = FIGHT) {
  const spells = once(core, `power ${u.name}`, () => kitOf(core, u.name).filter(({key, f}) =>
    key !== 'P' && (f.effects.adp || f.effects.ad || f.effects.ap) && f.effects.for && !f.has.has('ally') && !f.has.has('cond')));
  if (!spells.length) return u;
  let ad = 0, ap = 0;
  for (const k of spells) {
    const {casts, share} = rhythm(k, u.sum('haste'), time), up = Math.min(share, most(k.f, 'for') * casts / time);
    const gain = word => (k.f.effects[word] ?? []).reduce((s, e) =>
      s + (!e.when.length && !e.percent ? worth(u, e.terms, u) : 0), 0);
    // Phần nhân tổng của trang bị đã có trong u.ad và u.ap. Chỉ nhân vào phần cộng mới.
    ad += (u.ad * gain('adp') / 100 + gain('ad') * (1 + u.sum('adp') / 100)) * up;
    ap += gain('ap') * (1 + u.sum('ap', true) / 100) * up;
  }
  return {...u, ad: u.ad + ad, bad: u.bad + ad, ap: u.ap + ap};
}

/** Điểm phần trăm theo máu cho mỗi 100 điểm chỉ số của người dùng. */
export const coefficient = (u, t) => t.scale ? u.num(t) * u[t.scale] / 100 : u.num(t);
/** Giá trị của "60+80ad" khi `u` đánh vào `foe`. */
export const worth = (u, terms, foe) => terms.reduce((s, t) => s + coefficient(u, t) * (t.unit === '' ? 1 : ({ad: u.ad, bad: u.bad, ap: u.ap, max: foe.hp, cur: foe.hp * 0.6, miss: foe.hp * 0.4, own: u.hp, bhp: u.bhp, ar: u.armor, bar: u.bar, mr: u.mr, bmr: u.bmr, mana: u.mana, bmana: u.bmana, base: u.base, crit: u.crit * 100}[t.unit]) / 100), 0);

/** Phần tăng ghi theo tỉ lệ chí mạng và phần tăng phụ thuộc cả sát thương chí mạng. */
export function critScale(u, f, multiplier = u.critMultiplier) {
  if (f.effects.critamp) return 1 + u.crit * most(f, 'critamp') / 100;
  if (f.effects.critbonus) return 1 + u.crit * most(f, 'critbonus') / 100 * (multiplier - 1);
  return 1;
}

/** Tiền tố của hiệu ứng khoanh đúng thành phần có cùng điều kiện, như a:perm: hay b:. */
export const sameTrigger = (e, d) => e.when.length === d.when.length && e.when.every((w, i) => w === d.when[i]);

/** Sát thương mỗi lượt trước khi trừ kháng trên một mục tiêu tướng đã biết. */
export function damageValue(u, f, d, foe) {
  const min = f.effects.minhit?.find(e => !e.when.length || sameTrigger(e, d));
  return Math.max(min ? worth(u, min.terms, u) : 0, worth(u, d.terms, foe)) * critScale(u, f);
}
