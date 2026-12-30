// Một sự kiện đã quan sát của người mang trang bị. Sát thương trước kháng và hồi trước giới hạn máu.
// null là thiếu dữ kiện. active:false là đã biết không kích hoạt.
import {most, mid, worth, nearbyTargets} from './unit.js';

const amount = n => Number.isFinite(n) && n >= 0;
const target = id => typeof id === 'string' && id.length > 0 || Number.isSafeInteger(id);
const kinds = ['champion', 'minion', 'monster', 'epic'];
const inactive = {active: false};

// Hai đầu cấp có trong ảnh. Không nội suy một mức trần ở giữa khi chưa biết quy tắc.
function excess(u, f, e) {
  if (e.level != null && !(Number.isInteger(e.level) && e.level >= 1 && e.level <= 15)) return null;
  const [low, high] = f.effects.shield[0].terms[0].v;
  const maximum = e.level === 1 ? low : e.level === 15 ? high : e.cap;
  if (![e.lifesteal, e.currentHp, e.previous].every(amount) || e.currentHp > u.hp || e.previous > high ||
      (maximum != null && !(amount(maximum) && maximum >= low && maximum <= high && e.previous <= maximum))) return null;
  const added = Math.max(0, e.lifesteal - (u.hp - e.currentHp));
  const total = e.previous + added;
  return {active: added > 0, shield: maximum != null ? Math.min(maximum, total) : total <= low ? total : null};
}

export function fighterEffect(u, name, e) {
  const f = u.fx[u.parts.indexOf(name)];
  if (!f || !e) return null;
  const k = f.effects;
  if (k.excess) return k.shield?.[0].terms.length ? excess(u, f, e) : null;
  if (!f.cd || !(mid(f.cd) > 0)) return null;
  if ((k.firstcrit || k.gainhp || k.eitherlock || k.pairwindow || k.perchamp) && !f.damage.length) return null;
  if ((k.firstcrit || k.perchamp) && !k.heal?.[0].terms.length) return null;
  if ((k.decay || k.pairwindow) && !k.shield?.[0].for) return null;
  const cooldown = mid(f.cd), perTarget = Boolean(k.pertarget);
  const since = perTarget ? e.sinceTarget : e.sinceUse, age = e.elapsed === undefined ? 0 : e.elapsed;
  if (!amount(age) || (since != null && !amount(since))) return null;
  if (e.ready === false || (since != null && since < cooldown)) return inactive;
  if (e.ready !== true && since == null) return null;
  const active = {active: true, cooldown, perTarget};
  const damage = () => worth(u, f.damage[0].terms, {hp: e.targetHp});
  const heal = count => !count ? 0 : amount(e.currentHp) && e.currentHp <= u.hp
    ? count * worth(u, k.heal[0].terms, {hp: u.hp, currentHp: e.currentHp}) : null;
  if (k.firstcrit || k.gainhp) {
    if (!kinds.includes(e.target) || typeof e.attack !== 'boolean') return null;
    if (e.target !== 'champion' || !e.attack) return inactive;
    if (k.firstcrit) return {...active, physical: damage(), heal: heal(1)};
    if (!amount(e.chargedFor) || !amount(e.distance)) return null;
    if (e.chargedFor < most(f, 'windup') || e.distance > f.range) return inactive;
    // Ảnh không cho biết lấy sát thương trước hay sau giáp.
    const physical = damage(), permanentHp = amount(e.basisDamage) ? e.basisDamage * most(f, 'gainhp') / 100 : null;
    return {...active, physical, permanentHp};
  }
  if (k.pairwindow) {
    const a = e.first, b = e.second;
    if (![a, b].every(h => target(h?.champion) && target(h.action) && amount(h.time)) || b.time < a.time) return null;
    if (a.champion !== b.champion || a.action === b.action || b.time - a.time > most(f, 'pairwindow')) return inactive;
    const duration = mid(k.shield[0].for);
    return {...active, physical: amount(e.targetHp) ? damage() : null, duration, shield: age < duration ? worth(u, k.shield[0].terms, u) : 0};
  }
  if (k.perchamp || k.eitherlock) {
    const all = nearbyTargets(e.targets, f.range);
    if (!all) return null;
    const champions = all.filter(t => t.type === 'champion');
    if (k.perchamp) return {...active, hits: all.map(t => t.id), physical: damage(), heal: heal(champions.length)};
    if (typeof e.champion !== 'boolean' || !e.kind) return null;
    if (!e.champion || !champions.length || !['immobilize', 'received'].includes(e.kind)) return inactive;
    const boost = k.armor?.find(p => p.percent);
    if (!boost?.for) return null;
    const resist = age < mid(boost.for) ? u.num(boost.terms[0]) / 100 : 0;
    return {...active, hits: champions.map(t => t.id), magic: damage(), sight: Math.max(0, most(f, 'sight') - age), resist};
  }
  if (k.lifeline && k.decay) {
    const threshold = most(f, 'lifeline') / 100;
    if (!amount(e.before) || e.before > 1 || !Number.isFinite(e.after)) return null;
    if (e.before < threshold || e.after >= threshold) return inactive;
    const initial = worth(u, k.shield[0].terms, u), duration = mid(k.shield[0].for);
    // Trong lúc suy giảm cần biết khiên còn lại, không tự áp đường thẳng sau khi đã đỡ một đòn.
    const shield = age >= duration ? 0 : amount(e.remaining) && e.remaining <= initial ? e.remaining : age === 0 ? initial : null;
    return {...active, shield, duration, empoweredFor: most(f, 'enlarge')};
  }
  return null;
}
