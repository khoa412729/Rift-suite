// Số liệu của một tướng ở giữa trận: gây sát thương kiểu gì, bền tới đâu, khống chế và di chuyển bằng chiêu nào.
// Mọi con số đều tính từ chiêu, chỉ số gốc và ba trang bị đầu của bộ thường dùng. Không có nhãn nào được gán tay ở đây.
import {activeStats, once, known, kitOf, most, mid, perHit, speedBonus, unit, damageValue, usualOf, moved, yard} from './unit.js';
import {PRIMED} from './fight.js';

/** Khống chế, theo mức làm mất quyền điều khiển trong một giây. */
export const LOCK = {suppress: 1.2, stun: 1, knockup: 1, charm: 1, fear: 1, taunt: 1, sleep: 1, polymorph: 1, stasis: 0.8, banish: 0.8, push: 0.6, pull: 0.6, root: 0.5};
export const MOVE = ['dash', 'blink', 'untouchable'];
/** Một lượt giao tranh dài chừng này giây. Sát thương theo máu tính trên một mục tiêu nhiều máu vừa phải. */
const T = 8, DUMMY = {hp: 3000}, FAR = 750;

/** Chiêu nhắm thẳng luôn trúng; chiêu phải bắn trúng hay cần điều kiện thì bớt đi. */
const lands = f => (f.has.has('aimed') ? 1 : f.has.has('shot') ? f.has.has('first') ? 0.7 : 0.8 : f.has.has('trap') ? 0.6 : 0.85) * (['cond', 'proc', 'needsAir'].some(w => f.has.has(w)) ? 0.4 : f.has.has('primed') ? PRIMED : 1);
const lasts = (f, kind) => Math.max(0, ...(f.effects[kind] ?? []).map(e => e.terms.length ? mid(e.terms[0].v) : 0)) || (kind === 'push' || kind === 'pull' ? 0.8 : 1);
const coolOf = (f, key) => f.cd ? mid(f.cd) : key === 'P' ? 6 : 10;

/** Sát thương trong một lượt giao tranh, tách theo loại và theo cách gây ra. */
function dealt(u, kit) {
  const out = {p: 0, m: 0, t: 0, hits: 0, bolt: 0, channel: 0, far: 0, move: 0, share: 0, trueShare: 0, burn: {}};
  let hit = u.ad, speed = u.as;
  const rows = kit.map(({key, f}) => { const cool = coolOf(f, key); return {key, f, casts: key === 'R' ? 0.8 : key === 'P' ? Math.min(1, T / (f.cd ? mid(f.cd) : T)) : Math.min(4, 1 + Math.floor(T / Math.max(cool, 1)) * 0.7) + (f.charges - 1) * 0.5, up: key === 'P' ? 1 : key === 'R' ? 0.7 : Math.min(1, (most(f, 'for') || cool * 0.6) / cool)}; });
  for (const {f, up} of rows) speed += u.ratio * speedBonus(f, up) / 100;
  for (const {key, f, casts, up} of rows) for (const d of f.damage) {
    const type = d.type === 'a' ? u.phys ? 'p' : 'm' : d.type, [when] = d.when, every = Number(when), onHit = when === 'a' || every > 0;
    if (!'pmt'.includes(type)) continue;
    const v = damageValue(u, f, d, DUMMY) * d.times * (onHit ? perHit(d, up) * T * 0.6 : when === 's' ? up * T * 0.5 : casts);
    out[type] += v;
    if (d.terms.some(t => t.unit === 'max' || t.unit === 'cur')) {
      out.share += v; out.burn[key] = (out.burn[key] ?? 0) + v;
      if (type === 't') out.trueShare += v;
    }
    if (onHit || when === 'n') { out.hits += v; continue; }
    if (key === 'P') continue;
    if (f.has.has('bolt')) out.bolt += v;
    if (f.has.has('channel')) out.channel += v;
    if (f.range >= FAR) out.far += v;
    if (f.has.has('dash') || f.has.has('blink')) out.move += v;
  }
  const basic = hit * Math.min(u.speedCap, speed) * T * 0.65;
  out.p += basic; out.hits += basic; out.all = out.p + out.m + out.t;
  return out;
}

/** Hồ sơ của một tướng ở một đường. Không có trong Core thì trả về null. */
export const measure = (now, name, lane) => { const core = moved(now, name, lane) ? now : yard(now); return !known(core, name) ? null : once(core, `measure ${name} ${lane ?? ''}`, () => {
  const u = unit(core, name, (usualOf(core, name, lane)?.items ?? []).slice(0, 3)), kit = kitOf(core, name), own = kit.filter(k => k.key !== 'P'), near = u.range < 400;
  const locks = kit.filter(({key, f}) => key !== 'P' || f.has.has('cond')).flatMap(({key, f}) => Object.keys(LOCK).filter(k => f.has.has(k)).map(kind => {
    // `grip`: khống chế này bắt được một mục tiêu đang di chuyển tới mức nào. `drag`: vùng kéo dần vào tâm, địch vẫn dùng chiêu được.
    const w = LOCK[kind] * Math.min(2.5, lasts(f, kind)) * lands(f) * (key === 'R' ? 0.8 : Math.min(1.2, 14 / coolOf(f, key))), sure = f.has.has('aimed') ? 1 : ['shot', 'trap', 'delay'].some(x => f.has.has(x)) ? 0.3 : (f.range ?? 400) <= 500 ? 0.85 : 0.55;
    return {key, kind, w, grip: w * sure, aimed: f.has.has('aimed'), dash: f.has.has('dash'), shove: f.has.has('push') && f.has.has('aimed'), group: f.has.has('group'), cond: f.has.has('cond'), time: lasts(f, kind), ...kind === 'pull' && f.over > 1 && {drag: true}};
  }).sort((a, b) => b.w - a.w).slice(0, 1)).sort((a, b) => b.w - a.w);
  const moves = own.filter(({f}) => MOVE.some(w => f.has.has(w))).map(({key, f}) => ({key, range: f.range ?? 450, free: !['aimed', 'needshit', 'unstoppable', 'back'].some(w => f.has.has(w)), firm: f.has.has('unstoppable'), ...f.has.has('ally') && {ally: true}}));
  return {
    name, kit, near, range: u.range, armor: u.armor, mr: u.mr, bulk: u.hp * (1 + (u.armor + u.mr) / 200), deal: dealt(activeStats(core, u), kit), locks, moves,
    // Chiêu chỉ nhảy về đồng đội (`ally`) không đưa mình tới gần địch.
    gap: near ? Math.max(0, ...moves.filter(m => !m.ally).map(m => m.range)) : 0, slow: Math.max(0, ...kit.map(k => most(k.f, 'slow'))), stays: !moves.some(m => m.free),
  };
}); };
