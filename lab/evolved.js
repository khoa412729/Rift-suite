// Kết quả trước giảm trừ, tăng hồi máu và giới hạn theo lượng máu thiếu.
// used là số lần đã kích hoạt trên đúng nạn nhân trong lần dùng chiêu hoặc đòn đánh này.
import {armorShield} from './defense.js';
import {mid, worth} from './unit.js';

const ratio = n => Number.isFinite(n) && n >= 0 && n <= 1;
const within = (elapsed, duration) => Number.isFinite(elapsed) && elapsed >= 0 && elapsed < duration;

export function afterChange(core, u, e) {
  const i = u.parts.findIndex(n => Object.values(core.shop.grown).some(g => g.from == null && g.to === n));
  if (i < 0 || !e) return null;
  const rule = core.shop.effects[u.parts[i]], f = u.fx[i];
  if (!rule || rule.target === 'champion' && rule.target !== e.target) return null;
  if (f.effects.multiguard) {
    const shield = armorShield(core, u, e);
    return shield ? {shield, duration: mid(f.effects.shield[0].for), cooldown: mid(f.cd)} : null;
  }
  if (rule.perTargetPerUse && rule.trigger.includes(e.event)) {
    if (!Number.isInteger(e.used) || e.used < 0 || e.used >= rule.perTargetPerUse || !u.kept('plain', i)) return null;
    const hit = f.damage.find(d => d.when[0] === (e.event === 'attack' ? 'a' : 'c'));
    return hit && hit.type === 'p' ? {physical: worth(u, hit.terms, u)} : null;
  }
  if (rule.trigger === 'damageLowersHealthBelow' && e.event === 'damage' && e.ready === true && u.kept('shield', i)
    && ratio(e.before) && ratio(e.after) && e.before >= rule.threshold && e.after < rule.threshold
    && within(e.elapsed ?? 0, rule.shieldSeconds)) {
    return {shield: worth(u, f.effects.shield[0].terms, u), duration: rule.shieldSeconds, cooldown: mid(f.cd)};
  }
  if (rule.trigger === 'inCombatWithChampion' && e.event === 'healTick' && rule.actor.includes(e.actor)
    && e.inChampionCombat === true && e.lowestHealthAlly === true && e.self === false && u.kept('mend', i)
    && Number.isFinite(e.distance) && e.distance >= 0 && e.distance <= rule.range
    && (e.actor === 'self' || within(e.affectedAgo, rule.recentSeconds))) {
    return {heal: worth(u, f.effects.mend[0].terms, u), interval: rule.interval};
  }
  return null;
}
