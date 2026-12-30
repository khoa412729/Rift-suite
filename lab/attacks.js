// Một sự kiện cụ thể. Không suy số đòn đã trúng từ lượng vàng hoặc thời gian sở hữu.
import {read} from './read.js';
import {most, mid, worth, factsOf} from './unit.js';

const count = n => Number.isSafeInteger(n) && n >= 0;
const amount = n => Number.isFinite(n) && n >= 0;
const ready = n => count(n) && n > 0;
const monster = target => target === 'monster' || target === 'epic';

export function chargeAttack(core, name, e) {
  const f = read(factsOf(core, name));
  if (!f.effects.shave || !amount(e?.cooldown) || typeof e.critical !== 'boolean') return null;
  const cut = most(f, e.critical ? 'critshave' : 'shave');
  return {cooldown: Math.max(0, e.cooldown - cut)};
}

/** Sát thương trước giảm trừ. hits đếm lần trúng trên cùng tướng, after đếm đòn trong chu kỳ hiện tại. */
export function hitEffect(core, u, name, e) {
  const i = u.parts.indexOf(name), f = u.fx[i];
  if (!f || !e) return null;
  const d = f.damage[0];
  if (f.effects.samefoe) {
    if (!amount(e.currentHp) || !['champion', 'minion', 'monster', 'epic'].includes(e.target)) return null;
    const physical = Math.min(monster(e.target) ? most(f, 'monstercap') : Infinity, Math.max(most(f, 'minhit'), worth(u, d.terms, e)));
    const slow = e.target === 'champion' && count(e.hits) && e.hits === most(f, 'samefoe') && e.ready === true
      ? {fraction: most(f, 'slow') / 100, seconds: mid(f.effects.slow[0].for), cooldown: mid(f.cd)} : null;
    return {physical, slow};
  }
  if (f.effects.rage) {
    const extraOnHit = !count(u.state?.rage) || !ready(e.after) ? null
      : u.state.rage >= most(f, 'rage') && e.after % most(f, 'repeatattack') === 0 ? most(f, 'onhit') : 0;
    return {magic: worth(u, d.terms, e), extraOnHit};
  }
  if (f.effects.finish && d && Number(d.when[0])) {
    if (!ready(e.after) || !amount(e.hp) || !e.hp || !amount(e.currentHp) || e.currentHp > e.hp) return null;
    const more = 1 + (most(f, 'finish') - 1) * (1 - e.currentHp / e.hp);
    return {physical: e.after % Number(d.when[0]) ? 0 : worth(u, d.terms, e) * more};
  }
  return null;
}
