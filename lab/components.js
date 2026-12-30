// Một lần kích hoạt riêng của thành phần. Trả số trước giảm trừ hoặc giới hạn theo máu/năng lượng còn thiếu.
// Các tỉ lệ dùng phân số như shop.effects. null khi thiếu điều kiện hoặc chưa biết giá trị tại cấp đã chọn.
import {read} from './read.js';

const nonnegative = n => Number.isFinite(n) && n >= 0;
const positive = n => Number.isFinite(n) && n > 0;
const fraction = n => positive(n) && n <= 1;
const target = t => ['champion', 'minion', 'monster'].includes(t);
const base = e => e?.terms[0]?.v[0];

// Chỉ có hai mốc, không tự nội suy hay làm tròn ở cấp giữa.
function damage(core, f, level, type, when) {
  const d = f.damage.find(d => d.type === type && d.when[0] === when);
  if (!d || d.guess || d.terms.length !== 1 || d.terms[0].unit) return null;
  const {v, level: scales} = d.terms[0];
  if (!scales) return v[0] === v[1] ? v[0] : null;
  return level === 1 ? v[0] : level && level === core.levels?.gains?.length ? v[1] : null;
}

// Riot 7.2 ghi tổng 15 trong 3 giây và ghi thêm 45 cho quái. Mặc định cộng, không suy ra nhịp từ ảnh.
export function ashTotal(r, monster) {
  if (!r || !nonnegative(r.magicAt72)) return null;
  if (!monster) return r.magicAt72;
  if (!nonnegative(r.monsterMagicAt72) || ![true, false, null].includes(r.monsterReplacesBase)) return null;
  return r.monsterMagicAt72 + (r.monsterReplacesBase ? 0 : r.magicAt72);
}

/** attack là đòn đã thực hiện, attackHit là đòn đã trúng. remaining là giây hồi còn lại trước sự kiện.
 *  Tách lần đánh giảm hồi và lần gây sát thương, chưa áp đặt thứ tự khi cả hai cùng xảy ra. */
export function componentEvent(core, name, e) {
  if (!e || typeof name !== 'string' || !core.shop?.parts || !Object.hasOwn(core.shop.parts, name) || typeof core.shop.parts[name] !== 'string') return null;
  const r = core.shop.effects?.[name], f = read(core.shop.parts[name]), cooldown = f.cd?.[0];
  switch (e.kind) {
    case 'attackHit': {
      if (!target(e.target)) return null;
      const ms = f.effects.ms?.find(x => x.when[0] === 'a');
      if (ms && typeof e.ranged === 'boolean' && typeof r?.stacks === 'boolean') {
        const speed = e.ranged ? ms.terms[0]?.far?.[0] : base(ms), duration = ms.for?.[0];
        return positive(speed) && positive(duration) ? {ms: speed, duration, stacks: r.stacks} : null;
      }
      const physical = damage(core, f, e.level, 'p', 'a');
      return nonnegative(physical) ? {physical} : null;
    }
    case 'nearby': {
      // Chỉ xét địch ở gần khi đang giao tranh. Chưa biết bán kính và thời điểm gây sát thương đầu tiên.
      if (!positive(r?.minionMonsterMultiplier) || !target(e.target) || typeof e.inCombat !== 'boolean') return null;
      if ((e.inCombat ? r.inCombat : r.outOfCombat) !== true) return null;
      const n = damage(core, f, e.level, 'm', 's');
      return nonnegative(n) ? {magicPerSecond: n * (e.target === 'champion' ? 1 : r.minionMonsterMultiplier)} : null;
    }
    case 'damage':
      if (r?.trigger !== 'damageChampion' || e.target !== 'champion' || e.remaining !== 0) return null;
      break;
    case 'attack':
      if (!nonnegative(r?.cooldownReductionPerAttack) || !nonnegative(e.remaining)) return null;
      return {remaining: Math.max(0, e.remaining - r.cooldownReductionPerAttack)};
    case 'damagingAbility':
    case 'empoweredAttack':
      if (r?.trigger === e.kind && positive(f.over) && !f.damage.length) {
        const monster = ['monster', 'largeMonster', 'epic'].includes(e.target);
        if (!monster && !target(e.target) || e.spellShieldBlocked) return null;
        if (e.damage === undefined) return {magic: null, over: f.over};
        const magic = ashTotal(r, monster);
        if (!positive(e.damage) || magic == null) return null;
        const result = {magic, over: f.over};
        if (monster && r.monsterReplacesBase == null) result.assumedAdditional = true;
        return result;
      }
      if (!r?.on?.includes(e.kind) || e.target !== r.target || e.ready !== true) return null;
      break;
    case 'levelUp':
      return fraction(r?.levelUpMana) && positive(r.duration) && nonnegative(e.maxMana) ? {mana: e.maxMana * r.levelUpMana, over: r.duration} : null;
    case 'damageTaken':
      return fraction(r?.championDamageToMana) && e.source === 'champion' && nonnegative(e.taken) ? {mana: e.taken * r.championDamageToMana} : null;
    case 'spend':
      if (!fraction(r?.spentManaToHealth) || !nonnegative(e.spent) || !nonnegative(r.healthCap)) return null;
      return {heal: Math.min(r.healthCap, e.spent * r.spentManaToHealth)};
    case 'combat': {
      const cap = base(f.effects.amp?.[0]);
      if (!fraction(r?.damageAmpStep) || r.inCombatWith !== e.target || !nonnegative(e.seconds) || !positive(r.interval) || !nonnegative(cap)) return null;
      return {amp: Math.min(cap / 100, Math.floor(e.seconds / r.interval) * r.damageAmpStep)};
    }
    case 'active': {
      const duration = base(f.effects.stasis?.[0]);
      if (!Array.isArray(r?.whileActive) || e.ready !== true || !nonnegative(e.elapsed) || !(e.elapsed < duration) || !positive(cooldown)) return null;
      return {duration, cooldown, whileActive: [...r.whileActive]};
    }
    default: return null;
  }
  const magic = damage(core, f, e.level, 'm', 'o');
  return nonnegative(magic) && positive(cooldown) ? {magic, cooldown} : null;
}
