// Một sự kiện cụ thể. Không suy số đòn đã trúng từ lượng vàng hoặc thời gian sở hữu.
import {read} from './read.js';
import {most, mid, worth, factsOf} from './unit.js';

const count = n => Number.isSafeInteger(n) && n >= 0;
const amount = n => Number.isFinite(n) && n >= 0;
const ready = n => count(n) && n > 0;
const monster = target => target === 'monster' || target === 'epic';

export function chargeAttack(core, name, e) {
  const f = read(factsOf(core, name));
  if (!f.effects.shave || (e?.kind !== undefined && e.kind !== 'attack') || !amount(e?.cooldown) || typeof e.critical !== 'boolean') return null;
  const cut = most(f, e.critical ? 'critshave' : 'shave');
  return {cooldown: Math.max(0, e.cooldown - cut)};
}

/** Sát thương trước giảm trừ. hits đếm lần trúng trên cùng tướng, after đếm đòn trong chu kỳ hiện tại. */
export function hitEffect(core, u, name, e) {
  const i = u.parts.indexOf(name), f = u.fx[i];
  if (!f || !e) return null;
  const d = f.damage[0];
  if (f.effects.siege || f.effects.cleave) {
    if (e.kind !== 'attack' || !d) return null;
    const rate = u.near ? 1 : most(f, 'rangedhit') / 100;
    if (f.effects.siege) {
      // after đếm riêng các đòn hợp lệ, không đoán cách chuyển bộ đếm giữa hai đích.
      const structure = ['turret', 'structure'].includes(e.target);
      const every = Number(d.when[0]);
      if (!ready(every) || !ready(e.after) || !(structure || e.target === 'champion' || e.target === 'epic')) return null;
      const terms = structure ? f.effects.siege[0].terms : d.terms;
      return {physical: e.after % every ? 0 : worth(u, terms, e) * rate};
    }
    if (!['champion', 'minion', 'monster', 'epic'].includes(e.target) && !(e.target === 'turret' && f.effects.turret)) return null;
    if (e.sinceLast == null ? e.ready !== true : e.ready === false || !amount(e.sinceLast) || e.sinceLast < mid(f.cd)) return null;
    // behind xác nhận mục tiêu phụ trong sóng. Nếu biết cả khoảng cách theo hướng sóng, kiểm tra tầm riêng của nó.
    const known = e.waveDistance == null || amount(e.waveDistance) && f.range != null;
    const outside = e.behind === false || known && e.waveDistance != null && e.waveDistance > f.range;
    const wave = outside ? 0 : e.behind === true && known ? worth(u, f.effects.g[0].terms, e) * rate : null;
    return {physical: worth(u, d.terms, e) * rate, wave};
  }
  if (f.effects.samefoe) {
    if (!amount(e.currentHp) || !['champion', 'minion', 'monster', 'epic'].includes(e.target)) return null;
    const physical = Math.min(monster(e.target) ? most(f, 'monstercap') : Infinity, Math.max(most(f, 'minhit'), worth(u, d.terms, e)));
    const slow = e.target === 'champion' && count(e.hits) && e.hits === most(f, 'samefoe') && e.ready === true
      ? {fraction: most(f, 'slow') / 100, seconds: mid(f.effects.slow[0].for), cooldown: mid(f.cd)} : null;
    return {physical, slow};
  }
  if (f.effects.rage) {
    // Lần lặp vẫn có sát thương trên đòn nhưng không tự sinh lần lặp kế tiếp.
    if (e.kind !== undefined && !['attack', 'onHit'].includes(e.kind)) return null;
    const extraOnHit = e.kind === 'onHit' ? 0 : !count(u.state?.rage) || !ready(e.after) ? null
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
