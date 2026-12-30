// Đưa thay đổi của một bản cập nhật vào Core. Patch notes ghi "số cũ → số mới"; chỗ nào trong Core đang giữ đúng số cũ đó thì đổi sang số mới.
// Nhờ đối chiếu bằng số nên không cần biết tên chiêu. Không chắc thì bỏ qua: thà thiếu một thay đổi còn hơn đổi nhầm chiêu.
import {read, span, UNIT} from './read.js';
import {validTree, growthField} from './shop-patch.js';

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
const NUM = '-?[\\d.]+(?:~[\\d.]+)?', TERM = new RegExp(`^(L?)(${NUM})(/${NUM})?(${UNIT})?$`);
const show = ([a, b]) => a === b ? `${a}` : `${a}~${b}`, near = (a, b) => a.every((x, i) => Math.abs(x - b[i]) < (Math.abs(b[i]) < 10 ? 0.011 : 0.51));
const termsOf = s => { const l = s.split('+').map(p => p.match(TERM)); return l.every(Boolean) ? l.map(([, L, v, far = '', unit = '']) => ({L, v: span(v), far, unit})) : null; };
function split(token) {
  const [, when, rest] = token.match(/^((?:(?:[naso2-6ubck]|low|perm|full):)*)(.*)$/);
  let m, terms;
  if ((m = rest.match(/^(cd|r)([\d.~]+)$/))) return {when, word: m[1], terms: termsOf(m[2]), tail: ''};
  if ((m = rest.match(/^([pmtax])(L?-?[\d.].*?)((?:\*[\d.]+)?\??)$/)) && (terms = termsOf(m[2]))) return {when, word: m[1], hurts: true, terms, tail: m[3]};
  if ((m = rest.match(/^([A-Za-z]+?)(L?-?\d(?:max|[^x%?])*?)(%?)(?:x([\d.~]+))?(\??)$/)) && (terms = termsOf(m[2]))) return {when, word: m[1], terms, tail: m[3], lasts: m[4] ? span(m[4]) : null, end: m[5]};
  return null;
}
const merge = t => t.when + t.word + t.terms.map(x => x.L + show(x.v) + x.far + x.unit).join('+') + t.tail + (t.lasts ? `x${show(t.lasts)}` : '') + (t.end ?? '');

export const validShop = validTree;

// Tránh khớp giá bán vào giá mua, xuyên thẳng vào xuyên theo phần trăm hoặc giá trị của một tầng vào chỉ số gốc.
const PRICE = /^(?:(?:total|purchase) )?price$|^(?:tong )?gia(?: tien| mua)?$/;
const ITEM = [
  [PRICE, 'gold'], [/^attack damage$|^suc manh cong kich$/, 'ad'], [/^ability power$|^suc manh phep(?: thuat)?$/, 'ap'],
  [/^(?:max(?:imum)? )?health$|^mau(?: toi da)?$/, 'hp'], [/^(?:max(?:imum)? )?mana$|^nang luong(?: toi da)?$/, 'mana'],
  [/^(?:armor|giap)$/, 'armor'], [/^magic resist(?:ance)?$|^khang phep$/, 'mr'], [/^(?:ability haste|diem hoi ky nang|diem hoi chieu)$/, 'haste'],
  [/^attack speed$|^toc do (?:danh|tan cong)$/, 'as'], [/^movement speed$|^toc do di chuyen$/, 'ms', 'msp'],
  [/^(?:flat )?armor penetration$|^xuyen giap$/, 'flatpen', 'pen'], [/^(?:flat )?magic penetration$|^xuyen phep$/, 'flatmpen', 'mpen'],
  [/^critical (?:rate|(?:strike )?chance)$|^ti le chi mang$/, 'crit'], [/^lifesteal$|^hut mau(?: don danh)?$/, 'lifesteal'],
  [/^damage redirected$|^sat thuong chuyen huong$/, 'redirect'], [/^omnivamp$|^hut mau toan phan$/, 'vamp'], [/^tenacity$|^khang hieu ung$/, 'ten'], [/^heal and shield power$|^suc manh hoi mau va la chan$/, 'healout'],
  [/^(?:cooldown|(?:thoi gian )?hoi chieu)$/, 'cd'], [/^on.hit healing$|^hoi mau tren don danh$/, 'heal'],
  [/^physical damage$|^sat thuong vat ly$/, 'p'], [/^magic(?:al)? damage$|^sat thuong phep$/, 'm'], [/^true damage$|^sat thuong chuan$/, 't'],
  [/^(?:(?:melee|ranged) )?damage$|^sat thuong(?: (?:can chien|danh xa|tam xa))?$/, 'damage'],
];
const PERCENT = new Set('as msp crit pen mpen redirect lifesteal vamp ten healout'.split(' '));
const same = (a, b) => a.every((x, i) => x === b[i]);

/** Nhãn phải có nghĩa rõ ràng và mỗi hạng tử phải đọc hết cả đơn vị. */
export function itemChange(line) {
  const clean = fold(line).replace(/(\d),(\d)/g, '$1.$2'), m = clean.match(/^([^:→]+):([^→]+)→([^→]+)$/);
  if (!m) return null;
  const label = m[1].trim();
  if (PRICE.test(label) && /\d[.,]\d/.test(line)) return null;
  const terms = text => text.split('+').map(s => {
    const x = /^(\d+(?:\.\d+)?)\s*(%?)\s*(.*)$/.exec(s.trim());
    if (!x || Number(x[1]) > Number.MAX_SAFE_INTEGER) return null;
    const n = Number(x[1]), pct = Boolean(x[2]), suffix = x[3];
    let unit = '';
    if (pct && suffix) {
      if (!/^(?:(?:bonus|base|total) )?(?:attack damage|ad|ability power|ap|armor|magic resist(?:ance)?|health|mana|suc manh cong kich|smck|suc manh phep(?: thuat)?|smpt|giap|khang phep|mau|nang luong)(?: cong them| co ban)?$|^(?:target's )?(?:current|missing|max(?:imum)?) health$|^mau (?:hien tai|da mat|toi da)$|^crit(?:ical (?:rate|strike chance))?$|^ti le chi mang$/.test(suffix)) return null;
      unit = /crit|chi mang/.test(suffix) ? 'crit' : /base|co ban/.test(suffix) ? 'base' : unitOf(suffix);
      if (!unit || unit === 'base' && unitOf(suffix) !== 'ad') return null;
    } else if (suffix && !(PRICE.test(label) && /^(gold|vang)$/.test(suffix)) && !(/hoi chieu|cooldown/.test(label) && /^(giay|s|seconds?)$/.test(suffix))) return null;
    return {v: [n, n], unit, pct, ranks: 1};
  });
  const from = terms(m[2]), to = terms(m[3]);
  return from.length !== to.length || from.some((v, i) => !v || !to[i] || v.pct !== to[i].pct || v.unit !== to[i].unit) ? null : {label, from, to};
}

function itemWay(tokens, {label, from, to}) {
  const type = ITEM.find(([re]) => re.test(label));
  if (!type || from.length !== to.length || [...from, ...to].some(x => x.ranks !== 1)) return [];
  const word = from[0].pct && type[2] ? type[2] : type[1], far = /ranged|danh xa|tam xa/.test(label), close = /melee|can chien/.test(label);
  if (/^flat /.test(label) && from[0].pct || word === 'gold' && !Number.isSafeInteger(to[0].v[0])) return [];
  const ways = [];
  for (const was of tokens) {
    const t = split(was);
    if (!t?.terms || !(word === 'damage' ? t.hurts : t.word === word) || t.terms.length !== from.length || t.tail === '%') continue;
    if (!t.hurts && (word === 'heal' ? t.when !== 'a:' : t.when !== '')) continue;
    if (t.hurts && (t.when.includes('s:') || t.word === 'x')) continue;
    if (!from.every((x, i) => {
      const y = t.terms[i], side = Boolean(y.far);
      if (side !== (far || close) || !same(x.v, far ? span(y.far.slice(1)) : y.v)) return false;
      if (t.hurts) return x.pct === Boolean(y.unit) && (x.unit === y.unit || side && x.pct && !x.unit);
      return !y.unit && !x.unit && x.pct === PERCENT.has(word);
    })) continue;
    const terms = t.terms.map((x, i) => far ? {...x, far: '/' + show(to[i].v)} : {...x, v: to[i].v});
    const fact = {key: '', was, now: merge({...t, terms})};
    if (sound(false, fact)) ways.push(fact);
  }
  return ways;
}

/** Đối chiếu từng dòng với món trước bản, không lấy số vừa thay làm căn cứ cho dòng sau cùng bản. */
function itemFacts(entry, blocks) {
  const tokens = entry.split(' '), lines = blocks.flatMap(b => b.lines), byToken = new Map();
  for (const x of lines) {
    if (!x) continue;
    const ways = itemWay(tokens, x);
    if (ways.length !== 1) continue;
    const [f] = ways;
    if (!byToken.has(f.was)) byToken.set(f.was, []);
    byToken.get(f.was).push(f);
  }
  const facts = [];
  let changed = 0;
  for (const [was, group] of byToken) {
    const [first, second] = group;
    if (group.length === 1) { facts.push(first); changed++; continue; }
    // Hai dòng cận và xa có thể cùng đổi một ký hiệu. Gộp thành một lần thay nguyên cả hai nhánh.
    if (group.length !== 2) continue;
    const before = split(was), a = split(first.now), b = split(second.now);
    const side = t => t.terms.some((v, i) => v.far !== before.terms[i].far);
    if (side(a) === side(b)) continue;
    const [near, far] = side(a) ? [b, a] : [a, b];
    const terms = near.terms.map((v, i) => ({...v, far: far.terms[i].far}));
    facts.push({key: '', was, now: merge({...near, terms})});
    changed += 2;
  }
  return {facts, missed: lines.length - changed};
}

const is = (...words) => t => words.includes(t.word), LOCKS = [[/stun|choang/, 'stun'], [/root|troi/, 'root'], [/knock|hat tung/, 'knockup'], [/charm|me hoac/, 'charm'], [/fear|hoang so/, 'fear'], [/taunt|khieu khich/, 'taunt'], [/silence|cam lang/, 'silence'], [/suppress|ap che/, 'suppress'], [/polymorph|bien hinh/, 'polymorph'], [/ground|troi chan/, 'ground']];
const COST = /mana (cost|consum)|nang luong tieu hao|tieu hao nang luong/;
/** Tên của dòng nói về loại mục nào trong Core. Dòng nào đứng trên thì xét trước. */
const KINDS = [
  // Ba loại hút máu xét trước dòng "hồi máu" chung, vì cùng con số mà khác loại là hai dữ kiện khác nhau.
  [/spell vamp|ability vamp|hut mau (tu )?k[yi] nang/, is('spellvamp')], [/physical vamp|hut mau vat ly/, is('physvamp', 'vampmiss')], [/omnivamp|hut mau toan phan/, is('vamp')],
  [/cooldown|hoi chieu/, is('cd')], [COST, is('mp')], [/^price|^gia\b|gia tien/, is('gold')], [/shield|la chan/, t => /shield/i.test(t.word)], [/\bheal(?!th)|hoi mau|hoi phuc/, t => ['heal', 'mend', 'leech', 'rawleech'].includes(t.word) || /vamp$|^vampmiss$/.test(t.word)], [/slow|lam cham/, is('slow')],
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
        const want = unit(x), j = t.terms.findIndex(y => (want === null ? ours && !/(?:ad|ap|bar|bmr)(?:cur|max|miss|own)$/.test(y.unit) : want === y.unit || want === 'max' && y.unit === 'own' || want === 'own' && y.unit === 'bhp') && matches(k, y.v) && (x.L === y.L || !x.L));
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
  if (typeof entry === 'string' && /^gold\d/.test(entry)) return itemFacts(entry, blocks);
  const now = typeof entry === 'string' ? {'': entry} : {...entry}, facts = [], keys = Object.keys(now).filter(k => k !== 'base' && typeof now[k] === 'string');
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
  if (!champion) {
    const a = split(f.was), b = split(f.now);
    if (!a?.terms || !b?.terms || b.word in Object.prototype || a.when !== b.when || a.tail !== b.tail) return false;
    if (['crit', 'pen', 'mpen', 'slow', 'ten', 'redirect'].includes(b.word) && b.terms.some(t => !t.unit && t.v.some(v => v > 100))) return false;
    // Dấu ~ là dữ kiện tăng theo cấp, ở cả hai nhánh cận và xa, kể cả thời lượng.
    const parts = x => x.replace(/\d+(?:\.\d+)?/g, '#');
    if (parts(f.was) !== parts(f.now)) return false;
  }
  if (!champion && (f.was === f.now || /^gold/.test(f.was) && !/^gold[1-9]\d*$/.test(f.now) ||
    /^(?:cd|refill)0(?:~|$)/.test(f.now) || (f.now.match(/[\d.]+/g) ?? []).some(x => !Number.isFinite(Number(x)) || Number(x) > Number.MAX_SAFE_INTEGER))) return false;
  return (champion ? ['P', 'Q', 'W', 'E', 'R'].includes(f.key) : f.key === '') && shape(f.was) === shape(f.now)
    && (f.now.match(/[\d.~]+/g) ?? []).every(n => SPAN.test(n)) && !read(f.now).unknown.length;
}

/**
 * Core mới sau khi đổi `list` = {champions, items, runes, parts}, mỗi phần là [{name, facts}]. Chỗ nào không còn đúng số cũ thì giữ nguyên, nên áp dụng hai lần cũng như một.
 * `yard` là Core trước khi đổi: mức thường của Lab luôn tính từ đó, nên tướng không bị chỉnh thì kết luận giữ nguyên.
 */
export function revised(core, list, skipped = []) {
  const out = {...core, yard: core.yard ?? core, champions: {...core.champions}, items: {...core.items}, runes: {...core.runes}};
  for (const {name, facts = []} of list.champions ?? []) {
    const c = out.champions[name];
    if (c) out.champions[name] = facts.reduce((x, f) => f.key in x && f.key !== 'base' ? {...x, [f.key]: swap(x[f.key], f.was, f.now)} : BASE.includes(f.key) ? {...x, base: place(x.base, f)} : x, c);
  }
  if (core.shop) out.shop = {...core.shop, parts: {...core.shop.parts}};
  const shopOK = validShop(core, list);
  for (const [kind, all] of [['items', out.items], ['runes', out.runes], ['parts', out.shop?.parts ?? {}]]) {
    const edits = new Map();
    for (const {name, facts = []} of list[kind] ?? []) {
      if (!Object.hasOwn(all, name) || typeof all[name] !== 'string') { skipped.push(name); continue; }
      if (!edits.has(name)) edits.set(name, []);
      edits.get(name).push(...facts);
    }
    for (const [name, facts] of edits) {
      // Một bản chỉ so với số gốc. Hai lượt nối đuôi nhau hay hai số mới cho cùng một mục đều mơ hồ.
      const tokens = all[name].split(' '), next = [...tokens], before = new Set(), after = new Set(), clash = new Set();
      for (const f of facts) {
        if (before.has(f?.was) || after.has(f?.was)) clash.add(f?.was);
        if (before.has(f?.now) || after.has(f?.now)) clash.add(f?.now);
        before.add(f?.was);
        after.add(f?.now);
      }
      for (const f of facts) {
        const i = tokens.indexOf(f?.was);
        if (i < 0 || i !== tokens.lastIndexOf(f.was) || clash.has(f.was) || clash.has(f.now) || tokens.includes(f.now) ||
          !sound(false, f) || !shopOK && (f.was.startsWith('gold') || growthField(core.shop, name, f))) {
          skipped.push(name);
          continue;
        }
        next[i] = f.now;
      }
      all[name] = next.join(' ');
    }
  }
  if (list.recipes?.length && shopOK) out.shop.paths = {...out.shop.paths, ...Object.fromEntries(list.recipes.map(r => [r.name, [...r.now]]))};
  if (!shopOK && Array.isArray(list.recipes)) skipped.push(...list.recipes.map(r => r?.name));
  return out;
}
