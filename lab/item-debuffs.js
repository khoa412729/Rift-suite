import {mid, worth} from './unit.js';

const amount = n => Number.isFinite(n) && n >= 0;
const outgoing = e => ['attack', 'ability', 'empowered', 'passive', 'item'].includes(e.source) && Number.isFinite(e.damage) && e.damage > 0;

// Điểm phần trăm. Đinh Ba phân biệt loại chiêu, không phải số tướng thật sự trúng.
export function shieldRate(u, f, group) {
  const {antishield, shieldcap, groupcut, groupcap} = f.effects;
  const area = group && groupcut, limit = area ? groupcap : shieldcap;
  return Math.min(limit ? u.num(limit[0].terms[0]) : 100, worth(u, (area ? groupcut : antishield)[0].terms, u));
}

/** Một lần tác động của món lên tướng địch. receivedAttack là đòn của tướng đó vào người mặc. */
export function itemDebuff(core, u, name, e) {
  const i = u.parts.indexOf(name), f = u.fx[i];
  if (!f || e?.target !== 'champion' || e.spellShieldBlocked) return null;
  const {grievous, antishield, physhit, magichit, tradehit, groupcut} = f.effects;
  if (grievous && u.kept('grievous', i)) {
    const applied = tradehit && e.source === 'receivedAttack' || outgoing(e) && (tradehit || physhit && e.type === 'p' || magichit && e.type === 'm');
    if (applied) return {grievous: u.num(grievous[0].terms[0]), seconds: mid(grievous[0].for)};
  }
  if (!antishield || !u.kept('antishield', i) || !outgoing(e)) return null;
  const rule = core.shop?.effects?.[name];
  if (rule?.target !== e.target || rule.on && !rule.on.includes(e.source) || groupcut && typeof e.group !== 'boolean') return null;
  return {antishield: shieldRate(u, f, e.group), seconds: mid(antishield[0].for), cutsExisting: rule.cutsExisting};
}

/** existing là lượng còn lại ngay trước lần trúng. fresh và heal là lượng chưa giảm phát sinh sau elapsed giây.
 * Không tự suy ra thứ tự làm mới hay ghép hai nguồn phá khiên cùng lúc. */
export function itemProtection(core, u, e, values) {
  const elapsed = e?.elapsed ?? 0, {existing, fresh, heal} = values ?? {};
  if (e?.target !== 'champion' || ![elapsed, existing, fresh, heal].every(amount)) return null;
  if (e.spellShieldBlocked === true) {
    // Đòn bị chặn không làm mới lần kích trước của cùng Kiếm Ác Xà.
    if (e.previousHitAgo != null && !amount(e.previousHitAgo)) return null;
    let rate = 0;
    if (fresh && e.previousHitAgo != null) {
      const i = u.parts.findIndex(n => core.shop?.effects?.[n]?.blockedBySpellShield);
      const span = u.fx[i]?.effects.antishield?.[0].for;
      if (span && u.kept('antishield', i) && elapsed + e.previousHitAgo < mid(span)) {
        rate = shieldRate(u, u.fx[i], false);
      }
    }
    return {existing, fresh: fresh * (1 - rate / 100), heal};
  }
  const dealt = e.source !== 'receivedAttack';
  if (dealt && !outgoing(e)) return null;
  let before = 0, after = 0, wounds = 0, cut = false;
  for (let i = 0; i < u.parts.length; i++) {
    const name = u.parts[i], f = u.fx[i].effects;
    if (dealt && heal && (f.physhit || f.magichit) && u.kept('grievous', i) && !['p', 'm', 't'].includes(e.type)) return null;
    if (dealt && (existing || fresh) && f.groupcut && u.kept('antishield', i) &&
      core.shop?.effects?.[name]?.on?.includes(e.source) && typeof e.group !== 'boolean') return null;
    const effect = itemDebuff(core, u, name, e);
    if (!effect) continue;
    if (effect.grievous && elapsed < effect.seconds) wounds = Math.max(wounds, effect.grievous);
    if (!effect.antishield || !(existing || fresh)) continue;
    // previousHitAgo là lần kích trước của cùng nội tại trên chính đích này.
    let affected = e.alreadyAffected;
    if (e.previousHitAgo != null && core.shop?.effects?.[name]?.refreshes) {
      if (!amount(e.previousHitAgo)) return null;
      const prior = e.previousHitAgo < effect.seconds;
      if (affected != null && affected !== prior) return null;
      affected = prior;
    }
    if (cut || existing && typeof affected !== 'boolean') return null;
    cut = true;
    if (effect.cutsExisting && !affected) before = effect.antishield;
    if (elapsed < effect.seconds) after = effect.antishield;
  }
  return {existing: existing * (1 - before / 100), fresh: fresh * (1 - after / 100), heal: heal * (1 - wounds / 100)};
}

/** Một khiên hấp thụ được loại sát thương này. damage đã qua kháng, chưa trừ lá chắn.
 * Tách phần bị phá với phần chính đòn trúng đã tiêu hao. Không suy thứ tự của Đinh Ba. */
export function shieldImpact(core, u, name, e) {
  const rule = core.shop?.effects?.[name];
  if (!rule?.beforeDamage || !u.parts.includes(name) || !amount(e?.existing) || e.target !== rule.target || !outgoing(e)) return null;
  if (e.spellShieldBlocked && rule.blockedBySpellShield) return {removed: 0, absorbed: 0, remaining: e.existing, through: 0};
  if (!itemDebuff(core, u, name, e)?.antishield) return null;
  const net = itemProtection(core, u, e, {existing: e.existing, fresh: 0, heal: 0});
  if (!net) return null;
  const absorbed = Math.min(net.existing, e.damage);
  return {removed: e.existing - net.existing, absorbed, remaining: net.existing - absorbed, through: e.damage - absorbed};
}
