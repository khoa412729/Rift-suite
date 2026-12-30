// Dữ kiện đòn kế sau dùng chiêu. Không tính trùng đòn lặp on-hit với chính đòn tiêu Kiếm Phép.
import {most, mid, worth} from './unit.js';

const valid = n => Number.isFinite(n) && n >= 0;
export function bladeEvent(core, u, e) {
  if (e?.kind !== 'attackHit' || e.first !== true || e.readyAtCast !== true || !valid(e.sinceCast)) return null;
  if (!['champion','monster','epic','minion','structure'].includes(e.target)) return null;
  const slots = u.parts.filter(n => core.shop.groups.spellblade.includes(n));
  if (slots.length !== 1) return null;
  const [name] = slots, i = u.parts.indexOf(name), f = u.fx[i], r = core.shop.effects[name];
  const d = f.damage.find(d => d.when[0] === 'b');
  if (!r || !d || !f.cd || e.sinceCast >= most(f, 'hitwindow') || !(mid(f.cd) > 0)) return null;
  if (d.terms.some(t => t.unit === 'max') && !(valid(e.hp) && e.hp > 0)) return null;
  const mult = e.target === 'structure' ? r.structureRatio : 1;
  if (!valid(mult)) return null;
  const result = {cooldown: mid(f.cd), heal: 0};
  let raw = worth(u, d.terms, e);
  if (r.damageFloorBaseAD) raw = Math.max(raw, r.damageFloorBaseAD * u.base);
  if (r.monsterCapBaseAD && ['monster','epic'].includes(e.target)) raw = Math.min(raw, r.monsterCapBaseAD * u.base);
  if (r.critFlatCap) {
    const crit = worth(u, d.terms.filter(t => t.unit === 'crit'), e);
    raw -= Math.max(0, crit - r.critFlatCap);
    result.mana = valid(e.manaBasis) ? e.manaBasis * r.manaRestore : null;
  }
  result[d.type === 'm' ? 'magic' : 'physical'] = raw * mult;
  const heal = f.effects.heal?.find(h => h.when[0] === 'b');
  if (heal && (!r.healTarget || r.healTarget === e.target)) {
    result.heal = Math.max(worth(u, heal.terms, e), (r.healFloorBaseAD?.[u.near ? 0 : 1] ?? 0) * u.base);
  }
  if (r.onHitRepeat) result.repeat = {onHit:r.onHitRepeat, delay:r.delay, attack:false};
  if (r.zoneBase) Object.assign(result, {radius:r.zoneBase + r.zoneBonusArmor * u.bar, damageRadius:r.damageRadius,
    slow: most(f,'slow') / 100, seconds:mid(f.effects.slow[0].for)});
  const ms = f.effects.ms?.find(v => v.when[0] === 'a');
  if (ms) result.speed = {flat:u.num(ms.terms[0]), seconds:mid(ms.for), stacks:r.speedStacks};
  return result;
}
