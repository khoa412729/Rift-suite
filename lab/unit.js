// Một tướng với một bộ trang bị và ngọc: chỉ số ở giữa trận. Mọi phần của Lab tính từ đây.
import {read, baseOf} from './read.js';

const KEYS = ['Q', 'W', 'E', 'R'], GROWN = 0.66, KILLED = 0.4;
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

/** Tướng cấp 11 với những trang bị, ngọc, phép cho trước. `drop` bỏ một nhóm hiệu ứng của món cuối, dùng để hỏi món đó có ích nhờ đâu. */
export function unit(core, name, parts, drop = null) {
  const b = baseOf(core.champions[name].base), grown = v => v[0] + (v[1] - v[0]) * GROWN, near = b.range[1] <= 330, num = t => mid(near || !t.far ? t.v : t.far);
  const fx = parts.map(p => partOf(core, p)), last = fx.length - 1, kept = (word, i) => !(drop && i === last && drop.includes(word));
  const plain = new Map(), percents = new Map(), sum = (word, percent = false) => { const seen = percent ? percents : plain; let v = seen.get(word); if (v === undefined) seen.set(word, v = total(word, percent)); return v; };
  const total = (word, percent) => fx.reduce((s, f, i) => s + (kept(word, i) ? (f.effects[word] ?? []).filter(e => !e.when.length && e.percent === percent).reduce((a, e) => a + e.terms.filter(t => !t.unit).reduce((x, t) => x + num(t), 0), 0) : 0), 0);
  const up = word => 1 + sum(word, true) / 100, base = grown(b.ad), own = {hp: grown(b.hp), armor: grown(b.armor), mr: grown(b.mr)};
  // Jhin: tốc độ đánh không làm đòn đánh nhanh hơn.
  const slow = kitOf(core, name)[0].f.has.has('slowatk'), u = {name, parts, fx, drop, near, range: b.range[1], ratio: slow ? 0 : b.ratio, base, mana: 900 + sum('mana'), sum, kept, num};
  for (const k of ['hp', 'armor', 'mr']) u[k] = (own[k] + sum(k)) * up(k);
  Object.assign(u, {bhp: u.hp - own.hp, bar: u.armor - own.armor, bmr: u.mr - own.mr, bad: sum('ad'), ap: sum('ap'), as: grown(b.as) + (slow ? 0 : b.ratio * sum('as') / 100)});
  // Trang bị đổi chỉ số này thành chỉ số khác, và ngọc cộng chỉ số thích ứng.
  const from = {mana: u.mana, bhp: u.bhp, base};
  for (const f of fx) for (const k of ['ad', 'ap']) for (const t of (f.effects[k] ?? []).filter(e => !e.when.length).flatMap(e => e.terms)) if (from[t.unit]) u[k === 'ad' ? 'bad' : 'ap'] += mid(t.v) / 100 * from[t.unit];
  // Phần cộng theo phần trăm nhân mọi nguồn sức mạnh phép thuật, kể cả phần đổi từ chỉ số khác và chỉ số thích ứng.
  const rich = up('ap');
  u.ap *= rich;
  // Nội tại đổi máu thành sức mạnh phép thuật và ngược lại: tính cùng lúc nên hai chiều không cộng dồn lẫn nhau.
  const passive = kitOf(core, name)[0].f, share = w => (passive.effects[w] ?? []).reduce((s, e) => s + mid(e.terms[0].v) / 100, 0), more = share('hpfromap') * u.ap, power = share('apfromhp') * u.bhp * rich;
  u.hp += more; u.bhp += more; u.ap += power;
  u.phys = u.bad >= u.ap * 0.6;
  for (const f of fx) for (const d of f.damage) if (d.type === 'x') { const v = d.terms.reduce((s, t) => s + num(t), 0) * 0.8 * (d.when[0] === 'k' ? KILLED : 1); if (u.phys) u.bad += v; else u.ap += v * 1.67 * rich; }
  u.bad += (base + u.bad) * sum('adp') / 100;
  u.ad = base + u.bad;
  return u;
}
/** Giá trị của "60+80ad" khi `u` đánh vào `foe`. */
export const worth = (u, terms, foe) => terms.reduce((s, t) => s + u.num(t) * (t.unit === '' ? 1 : ({ad: u.ad, bad: u.bad, ap: u.ap, max: foe.hp, cur: foe.hp * 0.6, miss: foe.hp * 0.4, own: u.hp, bhp: u.bhp, ar: u.armor, bar: u.bar, mr: u.mr, bmr: u.bmr, mana: u.mana, base: u.base}[t.unit]) / 100), 0);
