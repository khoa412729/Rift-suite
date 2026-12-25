// Giao tranh: cho bộ chiêu của mười tướng gặp nhau rồi trả lời bốn câu. Chiêu nào của địch cản được mình, phải chờ chiêu nào,
// đánh ai trước, đồng đội nào giữ mạng cho mình. Hàm thuần, chỉ đọc dữ kiện của Core, trả về kết luận kèm nguyên nhân chứ không viết câu.
import {read, baseOf} from './read.js';

/** Khống chế, theo mức làm mất quyền điều khiển trong một giây. */
const LOCK = {suppress: 1.2, stun: 1, knockup: 1, charm: 1, fear: 1, taunt: 1, sleep: 1, polymorph: 1, stasis: 0.8, banish: 0.8, push: 0.6, pull: 0.6, root: 0.5};
/** Mất hẳn quyền điều khiển: ngắt được cả lượt lao vào. */
const HARD = ['suppress', 'stun', 'knockup', 'charm', 'fear', 'taunt', 'sleep', 'polymorph'];
/** Chiêu làm đòn đánh mất tác dụng. Chỉ đáng kể với tướng sống nhờ đòn đánh. */
const DENY = {dodge: 1.6, blind: 1.3, thorns: 1.5, weaken: 0.8, guard: 1.3};
const KEYS = ['Q', 'W', 'E', 'R'], GROWN = 0.66, SPELL = 8, DUMMY = 3000, SURE = 0.35;

const mid = v => (v[0] + v[1]) / 2, memo = new WeakMap();
/** Kết quả tính sẵn cho từng tướng, giữ theo bộ dữ liệu đang dùng. */
function once(core, id, make) {
  if (!memo.has(core)) memo.set(core, new Map());
  const seen = memo.get(core);
  if (!seen.has(id)) seen.set(id, make());
  return seen.get(id);
}
export const known = (core, name) => Boolean(name && core.champions[name]);
const kitOf = (core, name) => once(core, `kit ${name}`, () => ['P', ...KEYS].map(key => ({key, f: read(core.champions[name][key])})));
const most = (f, word) => Math.max(0, ...(f.effects[word] ?? []).flatMap(e => e.terms.filter(t => !t.unit).map(t => mid(t.v))));

/** Tướng ở giữa trận: cấp 11, ba trang bị đầu của bộ thường dùng ở đường đó. */
const unitOf = (core, name, lane) => once(core, `unit ${name} ${lane}`, () => {
  const b = baseOf(core.champions[name].base), grown = v => v[0] + (v[1] - v[0]) * GROWN, items = ((core.builds[name]?.[lane] ?? Object.values(core.builds[name] ?? {})[0])?.items ?? []).slice(0, 3).map(i => read(core.items[i] ?? ''));
  const sum = word => items.reduce((s, f) => s + (f.effects[word] ?? []).filter(e => !e.when.length && !e.percent).reduce((a, e) => a + e.terms.filter(t => !t.unit).reduce((x, t) => x + mid(t.v), 0), 0), 0);
  const u = {hp: grown(b.hp) + sum('hp'), armor: grown(b.armor) + sum('armor'), mr: grown(b.mr) + sum('mr'), ad: grown(b.ad) + sum('ad'), ap: sum('ap'), range: b.range[1]};
  return {...u, as: grown(b.as) + b.ratio * sum('as') / 100, ratio: b.ratio, bad: sum('ad'), base: grown(b.ad), bhp: sum('hp'), bar: sum('armor'), bmr: sum('mr'), mana: 1200};
});
const worth = (u, terms) => terms.reduce((s, {v, unit}) => s + mid(v) * (unit === '' ? 1 : ({ad: u.ad, bad: u.bad, ap: u.ap, max: DUMMY, cur: DUMMY / 2, miss: DUMMY / 2, own: u.hp, bhp: u.bhp, ar: u.armor, bar: u.bar, mr: u.mr, bmr: u.bmr, mana: u.mana, base: u.base}[unit]) / 100), 0);

/** Sát thương trong một lượt giao tranh ngắn, tách phần từ đòn đánh và phần từ chiêu. */
const outputOf = (core, name, lane) => once(core, `output ${name} ${lane}`, () => {
  const u = unitOf(core, name, lane), kit = kitOf(core, name);
  let hit = u.ad, speed = u.as, spells = 0;
  for (const {key, f} of kit) {
    const cd = f.cd ? mid(f.cd) : key === 'P' ? 0 : SPELL, last = most(f, 'for'), up = key === 'P' || !last ? 1 : Math.min(1, last / Math.max(cd, 1)), share = key === 'R' ? 0.7 : up;
    speed += u.ratio * most(f, 'as') / 100 * share;
    for (const d of f.damage) {
      const v = worth(u, d.terms) * d.times, every = Number(d.when[0]);
      if (d.when[0] === 'a') hit += v * share; else if (every) hit += v / every * share;
      else if (key !== 'P') spells += v * (d.when[0] === 's' ? Math.min(SPELL, last || f.over || 3) : 1) * Math.min(3, 1 + Math.floor(SPELL / Math.max(cd, 1))) * (d.when[0] === 'n' ? 0.5 : 1);
    }
  }
  return {attacks: hit * Math.min(3, speed) * SPELL * 0.7, spells};
});
const damageOf = (core, name, lane) => { const o = outputOf(core, name, lane); return o.attacks + o.spells; };
const sharpens = f => ['as', 'onhit', 'onhitx', 'reach'].some(w => f.has.has(w)) || f.damage.some(d => ['a', 'n'].includes(d.when[0]) || Number(d.when[0]));
/** Gần như chỉ gây sát thương bằng đòn đánh, hoặc đòn đánh góp phần lớn và có ít nhất hai chiêu làm nó mạnh lên. */
export const leansOnAttacks = (core, name) => known(core, name) && once(core, `leans ${name}`, () => { const o = outputOf(core, name); const part = o.attacks / (o.attacks + o.spells); return part > 0.75 || part > 0.55 && kitOf(core, name).filter(k => sharpens(k.f)).length > 1; });

/** Lượng sát thương phải gây ra để hạ một tướng. */
export const bulk = (core, name, lane) => { const u = unitOf(core, name, lane); return u.hp * (1 + (u.armor + u.mr) / 200); };
const ranked = core => once(core, 'bulks', () => Object.keys(core.champions).map(n => bulk(core, n)).sort((a, b) => a - b));
/** Vị trí về độ bền trong 144 tướng: 0 là mỏng nhất, 1 là bền nhất. */
const rankOf = (core, name, lane) => { const at = ranked(core).findIndex(x => x >= bulk(core, name, lane)); return (at < 0 ? ranked(core).length : at) / ranked(core).length; };
export const isThin = (core, name, lane) => rankOf(core, name, lane) < 0.55;
const isFront = (core, name, lane) => known(core, name) && rankOf(core, name, lane) > 0.65;

/** Khả năng trúng mình khi mình lao vào: nhắm thẳng thì chắc, phải bắn trúng hay đủ điều kiện thì bớt đi. */
const lands = f => (f.has.has('aimed') ? 1 : f.has.has('shot') ? 0.7 : f.has.has('trap') ? 0.6 : 0.85) * (f.has.has('cond') || f.has.has('proc') || f.has.has('needsAir') ? 0.4 : 1);
const lasts = (f, kind) => Math.max(0, ...(f.effects[kind] ?? []).map(e => e.terms.length ? mid(e.terms[0].v) : 0)) || (kind === 'push' || kind === 'pull' ? 0.8 : 1);

/** Chiêu của `foe` cản trở `me`, nặng nhất đứng trước. `group`: lock là khống chế, deny là làm đòn đánh mất tác dụng, last là không thể hạ gục. */
export function trouble(core, me, foe) {
  if (!known(core, me) || !known(core, foe)) return [];
  const out = [], attacks = leansOnAttacks(core, me);
  for (const {key, f} of kitOf(core, foe)) {
    const [lock] = Object.keys(LOCK).filter(k => f.has.has(k)).map(kind => ({kind, w: LOCK[kind] * Math.min(2.5, lasts(f, kind)) * lands(f) * (key === 'R' ? 1.25 : 1)})).sort((a, b) => b.w - a.w);
    if (lock && key !== 'P') out.push({who: foe, key, group: 'lock', ...lock});
    const deny = attacks && key !== 'P' && Object.keys(DENY).find(k => f.has.has(k));
    // Chiêu đỡ đòn chỉ đáng kể khi chặn được cả loạt đòn đánh; chỉ chặn một chiêu thì không cản được tướng đánh thường.
    if (deny && (deny !== 'guard' || most(f, 'dr') >= 80)) out.push({who: foe, key, group: 'deny', kind: deny, wide: f.has.has('ally'), w: deny === 'weaken' ? most(f, deny) / 30 : DENY[deny] * (deny === 'thorns' ? 2 : lasts(f, deny))});
    const last = ['undying', 'save'].find(k => f.has.has(k));
    if (last && key !== 'P') out.push({who: foe, key, group: 'last', kind: last, w: 0.3});
  }
  // Khống chế ở nội tại, đủ điều kiện mới có: chiêu cuối trúng nhiều người chính là lúc nó được kích hoạt lên cả nhóm.
  const [{f: own}, ult] = [kitOf(core, foe)[0], kitOf(core, foe).at(-1)], kind = HARD.find(k => own.has.has(k));
  if (kind && own.has.has('cond') && ult.f.damage.length && ['group', 'summon'].some(w => ult.f.has.has(w)) && !out.some(x => x.key === 'R' && x.group === 'lock' && x.w > 1)) out.push({who: foe, key: 'R', via: 'P', group: 'lock', kind, w: LOCK[kind] * lasts(own, kind) * 1.05});
  return out.sort((a, b) => b.w - a.w);
}
/** Chiêu của mình né được chiêu nhắm thẳng: biến mất trong chốc lát rồi hiện ra. */
const evadeOf = (core, me) => kitOf(core, me).find(({key, f}) => key !== 'P' && key !== 'R' && f.has.has('untouchable') && !f.has.has('ally'))?.key ?? null;
/** Chiêu cuối nhắm thẳng vào một người và gây sát thương: thứ đáng để dành chiêu né nhất. */
const strike = (core, foe) => { const {f} = kitOf(core, foe).at(-1); return f.has.has('aimed') && f.damage.length ? 'R' : null; };

/** Đấu với một người: điều cản trở lớn nhất, và chiêu của mình dùng để né nó nếu có. Không có gì đáng nói thì trả về null. */
export function duelPlan(core, me, foe) {
  if (!known(core, me) || !known(core, foe)) return null;
  const all = trouble(core, me, foe), [deny] = all.filter(x => x.group === 'deny'), [lock] = all.filter(x => x.group === 'lock' && x.w >= SURE), last = all.find(x => x.kind === 'undying'), evade = evadeOf(core, me), hit = evade && strike(core, foe);
  const top = deny ?? last ?? (lock && !(hit && lock.key !== 'R' && lock.w < 0.6) ? lock : hit ? {who: foe, key: hit, group: 'strike', kind: 'aimed', w: 0.5} : lock);
  return top ? {...top, evade: top.group === 'lock' || top.group === 'strike' ? evade : null} : null;
}

/** Mình góp được gì cho đồng đội ngoài sát thương. */
export function offers(core, me) {
  const kit = known(core, me) ? kitOf(core, me).filter(k => k.key !== 'P') : [];
  return {lock: kit.some(({f}) => Object.keys(LOCK).some(w => f.has.has(w))), guard: kit.some(({f}) => f.has.has('ally')), known: kit.length > 0};
}

/** Chiêu đưa mình tới thẳng một mục tiêu đã chọn. */
const reachOf = (core, me) => kitOf(core, me).find(({key, f}) => key !== 'P' && key !== 'R' && f.has.has('aimed') && ['dash', 'blink', 'untouchable'].some(w => f.has.has(w)))?.key ?? null;

const ESCAPE = ['dash', 'blink', 'untouchable', 'invis'];
const escapes = (core, name) => kitOf(core, name).some(({key, f}) => key !== 'P' && ESCAPE.some(w => f.has.has(w)) && !f.has.has('aimed') && !f.has.has('needshit'));
/** Đáng đánh trước hay không: gây nhiều sát thương, nhanh hạ, khó thoát, và không có chiêu làm mình phí sát thương. Kèm những lý do nổi bật so với cả đội địch. */
function targetOf(core, me, foes) {
  const rows = foes.map(([lane, who]) => {
    const stuck = trouble(core, me, who), deny = Math.max(0, ...stuck.filter(x => x.group === 'deny').map(x => x.w)), last = stuck.some(x => x.kind === 'undying'), still = !escapes(core, who);
    return {who, bulk: bulk(core, who, lane), damage: damageOf(core, who, lane), still, thin: isThin(core, who, lane), w: damageOf(core, who, lane) ** 0.6 / bulk(core, who, lane) * (still ? 1.25 : 1) / (1 + deny * 0.5) * (last ? 0.6 : 1)};
  }).sort((a, b) => b.w - a.w), [best] = rows, mean = k => rows.reduce((s, r) => s + r[k], 0) / rows.length;
  const why = [best.thin && ['thin', mean('bulk') / best.bulk], rows.length > 1 && rows.every(r => r.damage <= best.damage) && ['damage', best.damage / mean('damage')], best.still && rows.some(r => !r.still) && ['still', 1.25]].filter(Boolean).sort((a, b) => b[1] - a[1]).map(x => x[0]);
  return {who: best.who, thin: best.thin, why};
}

/** Khống chế đủ xa hoặc kèm lướt, do một tướng bền dùng: người mở giao tranh. */
function openerOf(core, mates) {
  const rows = mates.filter(([lane, n]) => isFront(core, n, lane)).flatMap(([, who]) => kitOf(core, who).filter(({key, f}) => key !== 'P' && HARD.some(k => f.has.has(k)) && !f.has.has('cond') && (f.has.has('unstoppable') || f.has.has('dash') || f.range >= 850)).map(({key, f}) => ({who, key, w: Math.max(...HARD.filter(k => f.has.has(k)).map(k => lasts(f, k))) * (f.has.has('group') ? 1.4 : 1) * (key === 'R' ? 1.3 : 1)})));
  return rows.sort((a, b) => b.w - a.w)[0] ?? null;
}
const CARE = [['save', 3], ['guard', 2], ['cleanse', 2], ['immune', 2], ['dodge', 1.6]];
/** Đồng đội giữ được mạng cho mình bằng chiêu nào. */
function saverOf(core, mates) {
  const rows = mates.flatMap(([, who]) => kitOf(core, who).filter(({key, f}) => key !== 'P' && f.has.has('ally')).flatMap(({key, f}) => CARE.filter(([k]) => f.has.has(k)).map(([kind, w]) => ({who, key, kind, w: w + Math.min(3, most(f, kind)) / 3}))));
  return rows.sort((a, b) => b.w - a.w)[0] ?? null;
}

/** Cách đánh giao tranh của `me` trong trận này. Không có trong Core hoặc chưa biết địch là ai thì trả về null. */
export function fightPlan(core, {me, allies, enemies}) {
  const [foes, mates] = [enemies, allies].map(side => Object.entries(side).filter(([, n]) => known(core, n)));
  if (!known(core, me) || !foes.length) return null;
  const all = foes.flatMap(([, n]) => trouble(core, me, n)), first = g => all.filter(x => x.group === g).sort((a, b) => b.w - a.w);
  const wait = first('lock').filter((x, i, l) => x.w >= 0.6 && l.findIndex(y => y.who === x.who) === i);
  return {
    when: wait.length ? 'wait' : 'early', wait: wait.slice(0, 2), reach: reachOf(core, me), target: targetOf(core, me, foes), front: mates.some(([lane, n]) => isFront(core, n, lane)), known: mates.length,
    opener: openerOf(core, mates), saver: saverOf(core, mates), deny: first('deny'), last: first('last').sort((a, b) => (b.kind === 'undying') - (a.kind === 'undying'))[0] ?? null,
  };
}
