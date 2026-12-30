// Đưa thay đổi của một bản cập nhật vào Core. Patch notes ghi "số cũ → số mới"; chỗ nào trong Core đang giữ đúng số cũ đó thì đổi sang số mới.
// Nhờ đối chiếu bằng số nên không cần biết tên chiêu. Không chắc thì bỏ qua: thà thiếu một thay đổi còn hơn đổi nhầm chiêu.
import {read, span} from './read.js';

const fold = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/[–—]/g, '-').replace(/：/g, ':');
const N = '\\d+(?:\\.\\d+)?', LIST = new RegExp(`${N}\\s*%?(?:\\s*(?:/|~|-)\\s*${N}\\s*%?)*`);
const BONUS = /bonus|cong them/, UNITS = [
  [/attack damage|\bad\b|suc manh cong kich|\bsmck\b/, 'ad', 'bad'], [/ability power|\bap\b|suc manh phep|\bsmpt\b/, 'ap', 'ap'], [/missing|da mat|\blost\b/, 'miss', 'miss'], [/current|hien tai/, 'cur', 'cur'],
  [/max\w* health|mau toi da/, 'max', 'max'], [/health|\bmau\b/, 'own', 'bhp'], [/magic resist|khang phep/, 'mr', 'bmr'], [/armor|\bgiap\b/, 'ar', 'bar'], [/\bmana\b|nang luong/, 'mana', 'bmana'],
];
const unitOf = s => { const u = UNITS.find(([re]) => re.test(s)); return u ? u[BONUS.test(s) ? 2 : 1] : ''; };

/** Một vế: "50/85/120 + 30% Ability Power" thành từng phần, mỗi phần có số ở bậc đầu, bậc cuối và chỉ số được nhân. */
function side(s) {
  const grows = /based on level|theo cap/.test(s);
  return s.replace(/\([^)]*\)/g, ' ').split('+').map(p => {
    const m = p.match(LIST);
    if (!m) return null;
    const n = m[0].match(new RegExp(N, 'g')).map(Number);
    return {L: grows && n.length === 2 ? 'L' : '', v: [n[0], n.at(-1)], unit: unitOf(p.replace(m[0], ' ')), ranks: n.length, pct: m[0].includes('%') || /^\s*%/.test(p.slice(m.index + m[0].length))};
  }).filter(Boolean);
}
// Tốc độ và tầm có thể ghi 3,4 hoặc 340. Không ghép hai thang trong cùng một dòng.
const scale = (key, x) => key === 'ms' && x < 10 || key === 'range' && x < 20 ? 100 : 1;
/** Đọc một dòng "tên: số cũ → số mới". Không có đủ hai vế số thì trả null. */
export function change(line) {
  const [left, right, extra] = line.split('→');
  if (!right || extra !== undefined || /\d[.,]\d+[.,]\d|[.,][.,]\d|(?:^|[:+→])\s*[-−]\s*\d/.test(line)) return null;
  const s = fold(left).replace(/(\d),(\d)/g, '$1.$2'), at = s.lastIndexOf(':'), from = side(at < 0 ? s : s.slice(at + 1)), to = side(fold(right).replace(/(\d),(\d)/g, '$1.$2'));
  const label = at < 0 ? '' : s.slice(0, at).trim(), named = unitOf(label), key = STAT.find(([re]) => re.test(label))?.[1];
  // Core dùng giây và vàng nguyên. Không coi dấu tách hàng nghìn là dấu thập phân.
  if (/\d\s*(?:ms\b|milli|mili giay)/.test(fold(line)) || /^(?:price|gia)\b|gia tien/.test(label) && /\d[.,]\d/.test(line)) return null;
  // Hai vế khác đơn vị không phải phép thay số. Thí dụ đổi từ 30% sức mạnh phép thuật sang 50% sức mạnh công kích.
  if (!from.length || from.length !== to.length || from.some((a, i) => {
    const b = to[i];
    const oldUnit = a.unit || (from.length === 1 && named), newUnit = b.unit || (to.length === 1 && named);
    return oldUnit && newUnit && oldUnit !== newUnit || a.pct !== b.pct || ![...a.v, ...b.v].every(Number.isFinite)
      || scale(key, a.v[0]) !== scale(key, b.v[0]);
  })) return null;
  return {label, from, to};
}

// Từng mục trong một dòng của Core, tách ra để thay số rồi ghép lại y như cũ.
const NUM = '-?[\\d.]+(?:~[\\d.]+)?', TERM = new RegExp(`^(L?)(${NUM})(/${NUM})?(bad|ad|ap|max|cur|miss|own|bhp|ar|bar|mr|bmr|mana|bmana|base)?$`);
const show = ([a, b]) => a === b ? `${a}` : `${a}~${b}`, near = (a, b) => a.every((x, i) => Math.abs(x - b[i]) < (Math.abs(b[i]) < 10 ? 0.011 : 0.51));
const termsOf = s => { const l = s.split('+').map(p => p.match(TERM)); return l.every(Boolean) ? l.map(([, L, v, far = '', unit = '']) => ({L, v: span(v), far, unit})) : null; };
function split(token) {
  const [, when, rest] = token.match(/^((?:(?:[naso2-6ubc]|low|perm):)*)(.*)$/);
  let m, terms;
  if ((m = rest.match(/^(cd|r)([\d.~]+)$/))) return {when, word: m[1], terms: termsOf(m[2]), tail: ''};
  if ((m = rest.match(/^([pmtax])(L?-?[\d.].*?)((?:\*[\d.]+)?\??)$/)) && (terms = termsOf(m[2]))) return {when, word: m[1], hurts: true, terms, tail: m[3]};
  if ((m = rest.match(/^([A-Za-z]+?)(L?-?\d(?:max|[^x%?])*?)(%?)(?:x([\d.~]+))?(\??)$/)) && (terms = termsOf(m[2]))) return {when, word: m[1], terms, tail: m[3], lasts: m[4] ? span(m[4]) : null, end: m[5]};
  return null;
}
const merge = t => t.when + t.word + t.terms.map(x => x.L + show(x.v) + x.far + x.unit).join('+') + t.tail + (t.lasts ? `x${show(t.lasts)}` : '') + (t.end ?? '');

const is = (...words) => t => words.includes(t.word), LOCKS = [[/stun|choang/, 'stun'], [/root|troi/, 'root'], [/knock|hat tung/, 'knockup'], [/charm|me hoac/, 'charm'], [/fear|hoang so/, 'fear'], [/taunt|khieu khich/, 'taunt'], [/silence|cam lang/, 'silence'], [/suppress|ap che/, 'suppress'], [/polymorph|bien hinh/, 'polymorph'], [/ground|troi chan/, 'ground']];
const COST = /mana (cost|consum)|nang luong tieu hao|tieu hao nang luong/;
/** Tên của dòng nói về loại mục nào trong Core. Dòng nào đứng trên thì xét trước. */
const KINDS = [
  [/spell vamp|ability vamp|hut mau (tu )?k[yi] nang/, is('spellvamp')], [/physical vamp|hut mau vat ly/, is('physvamp', 'vampmiss')], [/omnivamp|hut mau toan phan/, is('vamp')],
  [/cooldown|hoi chieu/, is('cd')], [COST, is('mp')], [/^price|^gia\b|gia tien/, is('gold')], [/shield|la chan/, t => /shield/i.test(t.word)], [/\bheal(?!th)|hoi mau|hoi phuc/, is('heal', 'mend', 'vamp', 'leech', 'spellvamp', 'physvamp')], [/slow|lam cham/, is('slow')],
  [/attack speed|toc do (danh|tan cong)/, is('as')], [/movement speed|toc do di chuyen/, is('ms', 'msp')], [/haste|diem hoi/, is('haste')], [/shred|penetration|xuyen|giam giap/, t => /shred|pen/.test(t.word)], ...LOCKS.map(([re, w]) => [re, is(w)]),
  [/damage reduction|giam sat thuong/, t => t.word.startsWith('dr')], [/range|\btam\b/, is('r')], [/crit|chi mang/, t => /crit/.test(t.word)], [/^(max(imum)? |bonus |base )?health$|^mau( toi da| cong them)?$/, is('hp')], [/^ability power$|^suc manh phep( thuat)?$/, is('ap')],
  [/^(bonus )?attack damage$|^suc manh cong kich( cong them)?$/, is('ad')], [/^armor and magic|^giap va khang/, is('resist', 'armor', 'mr')], [/^(bonus )?armor$|^giap( cong them)?$/, is('armor')], [/^(bonus )?magic resist\w*$|^khang phep( cong them)?$/, is('mr')], [/damage|sat thuong/, t => Boolean(t.hurts)],
];
/** Chỉ tác dụng lên quái, lính, trụ, hoặc nói về thứ Core không ghi. */
const ELSEWHERE = /monster|minion|turret|tower|\bquai\b|\blinh\b|\btru\b|\bbua\b|refund|cooldown reduc|hoan hoi|giam hoi chieu|projectile|duong dan/, LASTS = /duration|thoi gian(?! hoi)/;

/** Các cách đổi `text` theo một dòng, tốt nhất đứng trước: [{i, was, now, score}]. */
function ways(text, {label, from, to}) {
  if (ELSEWHERE.test(label) || from.length !== to.length) return [];
  const kind = KINDS.find(([re]) => re.test(label))?.[1], tokens = text.split(' '), out = [], moved = from.map((x, k) => x.v.some((v, i) => v !== to[k].v[i]));
  if (!moved.includes(true)) return [];
  // Dung sai chỉ dành cho số cũ đã làm tròn. Nếu chính thay đổi nhỏ đến mức cùng nằm trong dung sai,
  // phải khớp đúng số cũ, tránh áp lên một phiên bản gần giống.
  const matches = (k, values) => moved[k] && near(from[k].v, to[k].v) ? from[k].v.every((v, i) => v === values[i]) : near(from[k].v, values);
  const put = (i, score, next) => { const now = merge(next); if (now !== tokens[i]) out.push({i, was: tokens[i], now, score}); };
  // Đơn vị: đúng như dòng ghi; dòng chỉ ghi đơn vị ở tên; hoặc quên ghi thì chỉ nhận khi là phần trăm hay đủ số theo bậc chiêu.
  const named = unitOf(label), loose = from.length === 1 && !from[0].unit && !named && (from[0].pct || from[0].ranks > 2), tries = [x => x.unit, ...from.length === 1 && !from[0].unit && named ? [() => named] : [], ...loose ? [() => null] : []];
  tokens.forEach((raw, i) => {
    const t = split(raw), ours = t && Boolean(kind?.(t));
    // Dòng đã nói rõ loại mục mà mục này không thuộc loại đó thì con số trùng nhau chỉ là tình cờ.
    if (!t || !ours && (COST.test(label) || kind && !(t.hurts && named) || ['cd', 'r', 'gold'].includes(t.word))) return;
    if (LASTS.test(label) && ours && t.lasts) { if (from.length === 1 && matches(0, t.lasts)) put(i, 3, {...t, lasts: to[0].v}); return; }
    tries.some((unit, stage) => {
      const terms = t.terms.map(x => ({...x}));
      let hit = 0;
      for (const [k, x] of from.entries()) {
        const want = unit(x), j = t.terms.findIndex(y => (want === null ? ours : want === y.unit || want === 'max' && y.unit === 'own' || want === 'own' && y.unit === 'bhp') && matches(k, y.v) && (x.L === y.L || !x.L));
        if (j >= 0) { hit++; terms[j].v = to[k].v; } else if (moved[k]) return false;
      }
      // Không đúng loại mục mà cũng không có gì riêng (đơn vị hay đủ số theo bậc) thì một con số trùng nhau chưa nói lên điều gì.
      if (!ours && !from.some(x => x.ranks > 2 || x.unit) && stage !== 1) return false;
      put(i, hit + (ours ? 2 : 0) + Math.max(...from.map(x => x.ranks > 2 ? 0.5 : 0)) - stage * 0.25, {...t, terms});
      return true;
    });
  });
  return out.sort((a, b) => b.score - a.score);
}
const best = l => l.length && !(l[1]?.score === l[0].score && l[1].was !== l[0].was) ? l[0] : null;

const BASE = ['hp', 'ad', 'armor', 'mr', 'as', 'ms', 'range', 'ratio'], LEVELS = 14, BASIC = /^(base stats?|chi so co ban)/, STEP = /(per|moi|theo|each) (level|cap)/;
const STAT = [[/regen|hoi phuc|mana|nang luong/, null], [/health|\bmau\b/, 'hp'], [/magic resist|khang phep/, 'mr'], [/armor|\bgiap\b/, 'armor'], [/attack range|tam (danh|tan cong)/, 'range'], [/movement|di chuyen/, 'ms'], [/attack speed|toc do danh/, 'as'], [/attack damage|suc manh cong kich/, 'ad']];
const tidy = x => Math.round(x * 1000) / 1000;
/** Một dòng về chỉ số cơ bản: đổi số ở cấp 1 thì cả đường tăng dời theo, đổi mức tăng mỗi cấp thì chỉ số cấp 15 đổi. */
function stat(base, {label, from, to}) {
  const key = STAT.find(([re]) => re.test(label))?.[1], at = BASE.indexOf(key), was = base.split(' ')[at];
  if (!key || /\?/.test(was) || from.length !== 1 || to.length !== 1 || from[0].ranks !== 1 || to[0].ranks !== 1) return null;
  const v = span(was), k = scale(key, from[0].v[0]), [x, y] = [from[0].v[0] * k, to[0].v[0] * k];
  if (STEP.test(label)) {
    // Mức tăng tốc độ đánh là phần của hệ số tốc độ đánh. Dòng ghi mấy chữ số thì chỉ chính xác tới đó.
    const unit = key === 'as' ? Number(base.split(' ')[7]) * LEVELS : LEVELS, off = to => Math.abs(v[1] - v[0] - to * unit), slack = (key === 'as' ? 0.0051 : 0.051) * unit;
    return Number.isFinite(unit) && off(x) < slack && off(x) < off(y) ? {key, was, now: show([v[0], tidy(v[0] + y * unit)])} : null;
  }
  if (key === 'as') return null;
  if (key === 'range' && v[0] !== v[1]) return Math.abs(v[1] - x) < 0.5 ? {key, was, now: show([v[0], y])} : null;
  return Math.abs(v[0] - x) < 0.5 ? {key, was, now: show([tidy(y), tidy(v[1] + y - v[0])].map((z, i) => v[0] === v[1] && i ? tidy(y) : z))} : null;
}
const place = (base, {key, was, now}) => { const p = base.split(' '), i = BASE.indexOf(key); if (p[i] !== was) return base; p[i] = now; return p.join(' '); };
const swap = (text, was, now) => { const p = text.split(' '), i = p.indexOf(was); if (i < 0) return text; p[i] = now; return p.join(' '); };

/**
 * Các đoạn [{title, lines}] của một tướng (`entry` là {base, P, Q, W, E, R}) hay một món (`entry` là một dòng) ứng với dữ kiện nào trong Core.
 * `facts`: [{key, was, now}] theo thứ tự phải đổi; `missed`: số dòng không ứng với dữ kiện nào.
 */
export function locate(entry, blocks) {
  const now = typeof entry === 'string' ? {'': entry} : {...entry}, facts = [], keys = Object.keys(now).filter(k => k !== 'base');
  let missed = 0;
  for (const {title, lines: all} of blocks) {
    const lines = all.filter(Boolean), basic = now.base && BASIC.test(fold(title)), rest = [];
    missed += all.length - lines.length;
    for (const x of lines) {
      const hit = now.base && (basic || /attack range|tam danh/.test(x.label)) ? stat(now.base, x) : null;
      if (hit) { if (hit.was !== hit.now) facts.push(hit); now.base = place(now.base, hit); }
      else if (basic) missed++;
      else rest.push(x);
    }
    if (!rest.length) continue;
    // Thử cả đoạn với từng chiêu: chiêu nào khớp nhiều nhất là chiêu đang nói tới, hai chiêu khớp ngang nhau thì thôi.
    const tried = keys.map(key => {
      let text = now[key], sum = 0;
      const hits = rest.map(x => { const h = best(ways(text, x)); if (h) { text = swap(text, h.was, h.now); sum += h.score; } return h && {key, was: h.was, now: h.now}; });
      return {key, text, sum, hits};
    }).sort((a, b) => b.sum - a.sum);
    const [first, second] = tried, sure = first?.sum > 0 && !(second?.sum === first.sum) ? first : null;
    if (sure) { facts.push(...sure.hits.filter(Boolean)); now[sure.key] = sure.text; }
    missed += sure ? sure.hits.filter(h => !h).length : rest.length;
  }
  return {facts, missed};
}

const SPAN = /^\d+(?:\.\d+)?(?:~\d+(?:\.\d+)?)?$/, shape = s => s.replace(/[\d.~]+(?!:)/g, '#');
/** Dữ kiện đọc từ chỗ lưu chỉ được thay số. Giữ nguyên loại, điều kiện, đơn vị và các phần khác của ký hiệu. */
export function sound(champion, f) {
  if (![f?.key, f?.was, f?.now].every(x => typeof x === 'string' && x.length < 80) || /\s|^$/.test(f.was) || /\s|^$/.test(f.now)) return false;
  if (champion && BASE.includes(f.key)) return SPAN.test(f.now) && (!['ms', 'ratio'].includes(f.key) || !f.now.includes('~'));
  if (/^(?:gold|r)\d/.test(f.was) && !/^(?:gold|r)\d+$/.test(f.now)) return false;
  return (champion ? ['P', 'Q', 'W', 'E', 'R'].includes(f.key) : f.key === '') && shape(f.was) === shape(f.now)
    && (f.now.match(/[\d.~]+/g) ?? []).every(n => SPAN.test(n)) && !read(f.now).unknown.length;
}

/**
 * Core mới sau khi đổi `list` = {champions, items, runes, parts}, mỗi phần là [{name, facts}]. Chỗ nào không còn đúng số cũ thì giữ nguyên, nên áp dụng hai lần cũng như một.
 * `yard` là Core trước khi đổi: mức thường của Lab luôn tính từ đó, nên tướng không bị chỉnh thì kết luận giữ nguyên.
 */
export function revised(core, list) {
  const out = {...core, yard: core.yard ?? core, champions: {...core.champions}, items: {...core.items}, runes: {...core.runes}};
  for (const {name, facts = []} of list.champions ?? []) {
    const c = out.champions[name];
    if (c) out.champions[name] = facts.reduce((x, f) => f.key in x && f.key !== 'base' ? {...x, [f.key]: swap(x[f.key], f.was, f.now)} : BASE.includes(f.key) ? {...x, base: place(x.base, f)} : x, c);
  }
  if (core.shop) out.shop = {...core.shop, parts: {...core.shop.parts}};
  for (const [kind, all] of [['items', out.items], ['runes', out.runes], ['parts', out.shop?.parts ?? {}]]) for (const {name, facts = []} of list[kind] ?? []) if (typeof all[name] === 'string') all[name] = facts.reduce((x, f) => swap(x, f.was, f.now), all[name]);
  return out;
}
