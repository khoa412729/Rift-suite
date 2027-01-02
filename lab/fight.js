// Giao tranh: cho bộ chiêu của mười tướng gặp nhau rồi trả lời bốn câu. Chiêu nào của địch cản được mình, phải chờ chiêu nào,
// đánh ai trước, đồng đội nào giữ mạng cho mình. Hàm thuần, chỉ đọc dữ kiện của Core, trả về kết luận kèm nguyên nhân chứ không viết câu.
import {activeStats, once, known, kitOf, most, mid, perHit, speedBonus, slowed, unit, damageValue, usualOf, yard} from './unit.js';

/** Khống chế, theo mức làm mất quyền điều khiển trong một giây. */
export const LOCK = {suppress: 1.2, stun: 1, knockup: 1, charm: 1, fear: 1, taunt: 1, sleep: 1, polymorph: 1, stasis: 0.8, banish: 0.8, push: 0.6, pull: 0.6, root: 0.5};
/** Mất hẳn quyền điều khiển: ngắt được cả lượt lao vào. */
/** Bị khống chế mà vẫn di chuyển: bỏ chạy, đi về phía người dùng chiêu, hoặc tự đi. Chưa nguồn nào của Tốc Chiến ghi bẫy mất bao lâu mới kích hoạt, nên bẫy đặt trước hướng đi: nhanh hay chậm đều trúng. */
export const DRIFT = ['fear', 'charm', 'polymorph'];
export const HARD = ['suppress', 'stun', 'knockup', 'charm', 'fear', 'taunt', 'sleep', 'polymorph'];
/** Chiêu làm đòn đánh mất tác dụng. Chỉ đáng kể với tướng sống nhờ đòn đánh. */
const DENY = {dodge: 1.6, blind: 1.3, thorns: 1.5, weaken: 0.8, guard: 1.3};
export const MOVES = ['dash', 'blink', 'untouchable', 'invis'];
const SPELL = 8, DUMMY = {hp: 3000}, SURE = 0.35;

/** Tướng ở giữa trận với ba trang bị đầu của bộ thường dùng ở đường đó. */
const firstThree = (core, name, lane) => (usualOf(core, name, lane)?.items ?? []).slice(0, 3);
export const unitOf = (core, name, lane) => once(core, `unit ${name} ${lane}`, () => unit(core, name, firstThree(core, name, lane)));

/** Sát thương trong một lượt giao tranh ngắn, tách phần từ đòn đánh và phần từ chiêu. */
const outputOf = (core, name, lane) => once(core, `output ${name} ${lane}`, () => {
  // Cùng cửa sổ 8 giây với phép so đồ. Chỉ tính phần tăng theo đòn đánh trong lượt, không cấp trước lúc vào.
  const u = activeStats(core, unit(core, name, firstThree(core, name, lane), null, {afterTrigger: true})), kit = kitOf(core, name);
  let hit = u.ad, speed = u.as, spells = 0;
  for (const {key, f} of kit) {
    const cd = f.cd ? mid(f.cd) : key === 'P' ? 0 : SPELL, last = most(f, 'for'), up = key === 'P' || !last ? 1 : Math.min(1, last / Math.max(cd, 1)), share = key === 'R' ? 0.7 : up;
    speed += u.ratio * speedBonus(f, share) / 100;
    for (const d of f.damage) {
      const v = damageValue(u, f, d, DUMMY) * d.times, every = Number(d.when[0]);
      if (d.when[0] === 'a' || every) hit += v * perHit(d, share);
      else if (key !== 'P') spells += v * (d.when[0] === 's' ? Math.min(SPELL, last || f.over || 3) : 1) * Math.min(3, 1 + Math.floor(SPELL / Math.max(cd, 1))) * (d.when[0] === 'n' ? 0.5 : 1);
    }
  }
  return {attacks: hit * Math.min(u.speedCap, speed) * SPELL * 0.7, spells};
});
export const damageOf = (core, name, lane) => { const o = outputOf(core, name, lane); return o.attacks + o.spells; };
const sharpens = f => ['as', 'onhit', 'onhitx', 'reach'].some(w => f.has.has(w)) || f.damage.some(d => ['a', 'n'].includes(d.when[0]) || Number(d.when[0]));
/** Gần như chỉ gây sát thương bằng đòn đánh, hoặc đòn đánh góp phần lớn và có ít nhất hai chiêu làm nó mạnh lên. */
export const leansOnAttacks = (core, name) => known(core, name) && once(core, `leans ${name}`, () => { const o = outputOf(core, name); const part = o.attacks / (o.attacks + o.spells); return part > 0.75 || part > 0.55 && kitOf(core, name).filter(k => sharpens(k.f)).length > 1; });

/** Lượng sát thương phải gây ra để hạ một tướng. */
export const bulk = (core, name, lane) => { const u = unitOf(core, name, lane); return u.hp * (1 + (u.armor + u.mr) / 200); };
const ranked = now => { const core = yard(now); return once(core, 'bulks', () => Object.keys(core.champions).map(n => bulk(core, n)).sort((a, b) => a - b)); };
/** Vị trí về độ bền trong 144 tướng: 0 là mỏng nhất, 1 là bền nhất. */
const rankOf = (core, name, lane) => { const at = ranked(core).findIndex(x => x >= bulk(core, name, lane)); return (at < 0 ? ranked(core).length : at) / ranked(core).length; };
export const isThin = (core, name, lane) => rankOf(core, name, lane) < 0.55;
export const isFrontline = (core, name, lane) => known(core, name) && rankOf(core, name, lane) > 0.65;

/** Khả năng trúng mình khi mình lao vào: nhắm thẳng thì chắc, phải bắn trúng hay đủ điều kiện thì bớt đi. */
/** Khống chế phải mồi trước thì cần trúng hai chiêu liền. */
export const PRIMED = 0.5;
export const lands = f => (f.has.has('aimed') ? 1 : f.has.has('shot') ? f.has.has('first') ? 0.7 : 0.8 : f.has.has('trap') ? 0.6 : 0.85) * (f.has.has('cond') || f.has.has('proc') || f.has.has('needsAir') ? 0.4 : f.has.has('primed') ? PRIMED : 1);
export const lasts = (f, kind) => Math.max(0, ...(f.effects[kind] ?? []).map(e => e.terms.length ? mid(e.terms[0].v) : 0)) || (kind === 'push' || kind === 'pull' ? 0.8 : 1);

/** Chiêu chỉ dùng được với đồng đội đã kết ước (`oath`) cần có người đi cùng đường Rồng: đi đường khác thì coi như không có ai để dùng. Chưa biết đường thì vẫn tính. */
export const sworn = (f, lane) => !f.has.has('oath') || !lane || BOT.includes(lane);
/** Chiêu của `foe` cản trở `me`, nặng nhất đứng trước. `group`: lock là khống chế, deny là làm đòn đánh mất tác dụng, last là không thể hạ gục. `lane`: đường của `foe`. */
export function trouble(core, me, foe, lane = null) {
  if (!known(core, me) || !known(core, foe)) return [];
  const kit = kitOf(core, foe);
  return obstacles(core, foe, leansOnAttacks(core, me)).filter(x => sworn(kit.find(k => k.key === x.key).f, lane));
}

// Khống chế do bộ chiêu của địch quyết định. Chỉ nhóm chặn đòn đánh phụ thuộc vào lối đánh của mình.
export function locksOf(core, foe) {
  if (!known(core, foe)) return [];
  const kit = kitOf(core, foe), {f} = kit[0], kind = Object.keys(LOCK).find(k => f.effects[k]);
  // Khống chế trên đòn đánh cần đòn đánh, không tự gắn vào chiêu cuối trúng nhiều người.
  const list = obstacles(core, foe, false).filter(x => x.group === 'lock' && !(x.via === 'P' && f.effects.hit));
  if (kind && f.effects.hit) {
    list.push({who: foe, key: 'P', group: 'lock', kind, w: LOCK[kind] * Math.min(2.5, lasts(f, kind)) * lands(f)});
  }
  for (const l of list) {
    const source = kit.find(k => k.key === (l.via ?? l.key)).f;
    const approach = core.map?.rules?.control?.approach?.[foe]?.[l.key];
    if (approach && source.effects.aimed && !l.via) l.approach = approach;
    const constraint = core.map?.rules?.control?.suppression?.[foe];
    if (l.kind === 'suppress' && constraint?.skill === l.key) l.restraint = constraint;
    // Giữ riêng số giây có dữ kiện. Không dùng trọng số hay thời gian mặc định làm số giây gốc.
    if (source.effects[l.kind]?.some(e => e.terms.length)) l.seconds = lasts(source, l.kind);
  }
  return list;
}
function obstacles(core, foe, attacks) {
  const out = [];
  for (const {key, f} of kitOf(core, foe)) {
    const locks = Object.keys(LOCK).filter(k => f.has.has(k)).map(kind => ({kind, w: LOCK[kind] * Math.min(2.5, lasts(f, kind)) * lands(f) * (key === 'R' ? 1.25 : 1)})).sort((a, b) => b.w - a.w);
    const [lock] = locks;
    // Hai hiệu ứng bắt đầu cùng lúc. Khi giảm được choáng, vẫn phải chờ hết hất tung.
    if (lock && f.has.has('overlap')) lock.airborne = locks.find(l => l.kind === 'knockup')?.w ?? 0;
    if (lock && key !== 'P') out.push({who: foe, key, group: 'lock', ...lock});
    const deny = attacks && key !== 'P' && Object.keys(DENY).find(k => f.has.has(k));
    // Chiêu đỡ đòn chỉ đáng kể khi chặn được cả loạt đòn đánh; chỉ chặn một chiêu thì không cản được tướng đánh thường.
    if (deny && (deny !== 'guard' || most(f, 'dr') >= 80)) out.push({who: foe, key, group: 'deny', kind: deny, wide: f.has.has('ally'), w: deny === 'weaken' ? slowed(f) * lands(f) / 26 : DENY[deny] * (deny === 'thorns' ? 2 : lasts(f, deny))});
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
export const strikeOf = (core, foe) => { const {f} = kitOf(core, foe).at(-1); return f.has.has('aimed') && f.damage.length ? 'R' : null; };

/** Đấu với một người: điều cản trở lớn nhất, và chiêu của mình dùng để né nó nếu có. Không có gì đáng nói thì trả về null. */
export function duelPlan(core, me, foe) {
  if (!known(core, me) || !known(core, foe)) return null;
  const all = trouble(core, me, foe), [deny] = all.filter(x => x.group === 'deny'), [lock] = all.filter(x => x.group === 'lock' && x.w >= SURE), last = all.find(x => x.kind === 'undying'), evade = evadeOf(core, me), hit = evade && strikeOf(core, foe);
  const top = deny ?? last ?? (lock && !(hit && lock.key !== 'R' && lock.w < 0.6) ? lock : hit ? {who: foe, key: hit, group: 'strike', kind: 'aimed', w: 0.5} : lock);
  return top ? {...top, evade: top.group === 'lock' || top.group === 'strike' ? evade : null} : null;
}

/** Mình góp được gì cho đồng đội ngoài sát thương. `slow` là chiêu thường làm chậm được địch, `move` là có chiêu thường giúp tự mình di chuyển nhanh. */
export function offers(core, me) {
  const all = known(core, me) ? kitOf(core, me) : [], kit = all.filter(k => k.key !== 'P'), rides = kit.some(({f}) => f.has.has('untouchable') && f.has.has('ally')), own = ({key, f}) => key !== 'R' && !f.has.has('ferry') && !(rides && f.has.has('ally')) && [...MOVES, 'ms'].some(w => f.has.has(w));
  return {lock: kit.some(({f}) => Object.keys(LOCK).some(w => f.has.has(w))) || all.some(({f}) => HARD.some(w => f.has.has(w))), guard: kit.some(({f}) => f.has.has('ally')), slow: kit.find(({key, f}) => key !== 'R' && f.has.has('slow'))?.key ?? null, move: kit.some(own), known: kit.length > 0};
}

/** Chiêu đưa mình tới thẳng một mục tiêu đã chọn. */
const reachOf = (core, me) => kitOf(core, me).find(({key, f}) => key !== 'P' && key !== 'R' && f.has.has('aimed') && ['dash', 'blink', 'untouchable'].some(w => f.has.has(w)))?.key ?? null;

/** Chiêu làm chạy nhanh hẳn lên cũng đưa được mình ra khỏi chỗ nguy hiểm: cả phần đi đường lẫn phần chọn mục tiêu dùng chung mức này. */
export const sprints = f => most(f, 'ms') >= 60;
const mobile = (core, name) => kitOf(core, name).some(({key, f}) => key !== 'P' && (MOVES.some(w => f.has.has(w)) || key !== 'R' && sprints(f)));
const escapes = (core, name) => kitOf(core, name).some(({key, f}) => key !== 'P' && (MOVES.some(w => f.has.has(w)) || key !== 'R' && sprints(f)) && !f.has.has('aimed') && !f.has.has('needshit') && !f.has.has('back'));
/** Đáng đánh trước hay không: gây nhiều sát thương, nhanh hạ, khó thoát, và không có chiêu làm mình phí sát thương. `skew` là phần cân thêm của từng lối đánh, như tường chặn đạn với người bắn từ xa. Kèm những lý do nổi bật so với cả đội địch; `thin` cho biết đội địch có ai mỏng không. */
/** Tướng đang mạnh hơn hẳn phần còn lại, tức hơn khoảng hai món trang bị: đáng hạ hơn, đáng đề phòng hơn và đáng bảo vệ hơn chừng này. */
export const swell = strong => n => strong.includes(n) ? 1.6 : 1;
export function targetOf(core, me, foes, skew = () => 1) {
  const rows = foes.map(([lane, who]) => {
    const stuck = trouble(core, me, who, lane), deny = Math.max(0, ...stuck.filter(x => x.group === 'deny').map(x => x.w)), last = stuck.some(x => x.kind === 'undying'), still = !escapes(core, who);
    return {who, bulk: bulk(core, who, lane), damage: damageOf(core, who, lane), still, thin: isThin(core, who, lane), w: damageOf(core, who, lane) ** 0.6 / bulk(core, who, lane) * (still ? 1.25 : 1) / (1 + deny * 0.5) * (last ? 0.6 : 1) * skew(who)};
  }).sort((a, b) => b.w - a.w), soft = rows.find(r => r.thin), top = r => rows.every(x => x.damage <= r.damage);
  // Người không mỏng chỉ đáng đánh trước người mỏng khi gây nhiều sát thương hơn hẳn.
  const best = rows[0].thin || !soft || top(rows[0]) && rows[0].damage > soft.damage * 1.15 ? rows[0] : soft, mean = k => rows.reduce((s, r) => s + r[k], 0) / rows.length;
  const why = [best.thin && ['thin', mean('bulk') / best.bulk], rows.length > 1 && top(best) && ['damage', best.damage / mean('damage')], best.still && !mobile(core, best.who) && rows.some(r => !r.still) && ['still', 1.25]].filter(Boolean).sort((a, b) => b[1] - a[1]).map(x => x[0]);
  return {who: best.who, thin: Boolean(soft), why};
}

/** Khống chế đủ xa hoặc kèm lướt, do một tướng bền dùng: người mở giao tranh. */
export function openerOf(core, mates) {
  const rows = mates.filter(([lane, n]) => isFrontline(core, n, lane)).flatMap(([, who]) => kitOf(core, who).filter(({key, f}) => key !== 'P' && HARD.some(k => f.has.has(k)) && !f.has.has('cond') && (f.has.has('unstoppable') || f.has.has('dash') || f.range >= 850)).map(({key, f}) => ({who, key, w: Math.max(...HARD.filter(k => f.has.has(k)).map(k => lasts(f, k))) * (f.has.has('group') ? 1.4 : 1) * (key === 'R' ? 1.3 : 1)})));
  return rows.sort((a, b) => b.w - a.w)[0] ?? null;
}
const CARE = [['save', 3], ['guard', 2], ['cleanse', 2], ['immune', 2], ['dodge', 1.6]];
const BOT = ['dragon', 'support'];
/** Chiêu này dùng được cho mình không: chiêu chỉ dành cho người đã chọn từ đầu trận (`oath`) thì coi như chọn người đi cùng đường. */
const mineToo = (f, at, lane) => !f.has.has('oath') || at !== lane && BOT.includes(at) && BOT.includes(lane);
/** Đồng đội giữ được mạng cho mình bằng chiêu nào. `lane`: đường của mình. */
export function saverOf(core, mates, lane) {
  const rows = mates.flatMap(([at, who]) => kitOf(core, who).filter(({key, f}) => key !== 'P' && f.has.has('ally') && mineToo(f, at, lane)).flatMap(({key, f}) => CARE.filter(([k]) => f.has.has(k)).map(([kind, w]) => ({who, key, kind, far: f.range > 5000, w: w + Math.min(3, most(f, kind)) / 3}))));
  return rows.sort((a, b) => b.w - a.w)[0] ?? null;
}

/** Cách đánh giao tranh của `me` trong trận này. Không có trong Core hoặc chưa biết địch là ai thì trả về null. */
export function fightPlan(core, {me, lane, allies, enemies, strong = []}) {
  const [foes, mates] = [enemies, allies].map(side => Object.entries(side).filter(([, n]) => known(core, n)));
  if (!known(core, me) || !foes.length) return null;
  const all = foes.flatMap(([l, n]) => trouble(core, me, n, l)), first = g => all.filter(x => x.group === g).sort((a, b) => b.w - a.w);
  const target = targetOf(core, me, foes, swell(strong)), wait = first('lock').filter((x, i, l) => x.w >= 0.6 && l.findIndex(y => y.who === x.who) === i);
  return {
    when: wait.length ? 'wait' : 'early', wait: wait.slice(0, 2), locks: wait, reach: reachOf(core, me), target,
    // Hạ xong mục tiêu đầu thì chuyển sang ai.
    second: foes.length > 1 ? targetOf(core, me, foes.filter(([, n]) => n !== target.who), swell(strong)).who : null, front: mates.some(([lane, n]) => isFrontline(core, n, lane)), known: mates.length,
    opener: openerOf(core, mates), saver: saverOf(core, mates, lane), other: kitOf(core, me).filter(({key, f}) => key !== 'P' && !f.has.has('ally') && most(f, 'ms') >= 30)[0]?.key ?? null, deny: first('deny'), last: first('last').sort((a, b) => (b.kind === 'undying') - (a.kind === 'undying'))[0] ?? null,
  };
}
