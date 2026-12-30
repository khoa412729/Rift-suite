// Một sự kiện của một trang bị. Các giá trị trả về chưa áp hệ số hồi, lá chắn hay giảm hồi.
// ally là tướng đồng minh khác, enemy là tướng địch. null khi thiếu điều kiện hoặc chưa đủ dữ liệu tính.
const amount = v => Number.isFinite(v) && v >= 0;
const value = e => e?.terms[0]?.v[0];
const stat = (f, key) => value(f.effects[key]?.[0]);
const active = (f, key) => f.effects[key]?.find(e => e.when.includes('o'));

// Chỉ biết hai đầu. Ở cấp giữa vẫn tính được lượng tích nếu chưa chạm cả trần thấp nhất.
function endpoints(core, span, level) {
  if (!span?.every(amount)) return null;
  const max = core.levels?.gains?.length;
  return level === 1 ? span[0] : max && level === max ? span[1] : null;
}

function siphon(core, f, e, aid) {
  const span = f.effects.soulcap?.[0].terms[0]?.v;
  if (!span?.every(amount) || !amount(stat(f, 'siphon'))) return null;
  const cap = endpoints(core, span, e.ownerLevel);
  if (e.ownerLevel != null && (!Number.isInteger(e.ownerLevel) || e.ownerLevel < 1 || e.ownerLevel > core.levels?.gains?.length)) return null;
  if (!amount(e.stored) || e.stored > (cap ?? span[1])) return null;
  if (aid) return {stored: 0, ally: {heal: e.stored}};
  if (e.kind !== 'damage' || e.target !== 'enemy' || !amount(e.rawDamage)) return null;
  const stored = e.stored + e.rawDamage * stat(f, 'siphon') / 100;
  if (cap == null && stored > span[0]) return null;
  return {stored: Math.min(stored, cap ?? span[0])};
}

function relay(f, e) {
  if (!amount(f.range) || !amount(e.amount) || !Array.isArray(e.others)) return null;
  const others = e.others.filter(a => !a?.self && !a?.initial);
  if (others.some(a => !a?.id || !amount(a.distance))) return null;
  const near = others.filter(a => a.distance <= f.range);
  if (near.some(a => !amount(a.hpFraction) || a.hpFraction > 1)) return null;
  // Chỉ chọn khi cùng một người thỏa cả hai tiêu chí. Chưa có thứ tự phá hòa.
  const best = near.filter(a => near.every(b => a.distance <= b.distance && a.hpFraction <= b.hpFraction));
  if (near.length && best.length !== 1) return null;
  const share = stat(f, e.kind === 'heal' ? 'mend' : 'shield');
  return amount(share) ? {recipient: best[0]?.id ?? 'initial', ally: {[e.kind]: e.amount * share / 100}} : null;
}

/** f là dòng đã đọc bằng read(). elapsed là giây từ lúc kích hoạt. inArea lấy từ sự kiện thực, không đoán bán kính. */
export function aidEvent(core, f, e) {
  if (!e || !f.has.has('ally')) return null;
  const {kind, target, elapsed = 0} = e, aid = target === 'ally' && (kind === 'heal' || kind === 'shield');
  if (!amount(elapsed)) return null;
  if (e.recipient && e.recipient !== 'initial' && (f.effects.bless || f.effects.siphon)) return null;
  if (f.effects.bless) {
    const duration = stat(f, 'bless');
    if (!aid || !amount(duration) || elapsed >= duration) return null;
    const stats = {};
    for (const k of ['as', 'ap', 'haste']) {
      const v = value(active(f, k));
      if (v != null) stats[k] = v;
    }
    if (f.effects.aidmagic) stats.onHitMagic = stat(f, 'aidmagic');
    return Object.keys(stats).length ? {owner: {...stats}, ally: stats, duration} : null;
  }
  if (f.effects.siphon) return siphon(core, f, e, aid);
  if (f.effects.relay) return aid ? relay(f, e) : null;
  if (f.effects.controlhaste) {
    if (kind === 'ability' && e.control === true) return {haste: stat(f, 'controlhaste')};
    const duration = f.effects.mark?.[0].for?.[0];
    return kind === 'control' && target === 'enemy' && elapsed < duration ? {takenPct: stat(f, 'mark'), duration} : null;
  }
  if (e.ready !== true || e.inArea !== true) return null;
  const cooldown = f.cd?.[0];
  if (!amount(cooldown)) return null;
  if (f.effects.nova) {
    const terms = f.effects.mend?.[0].terms;
    if (kind !== 'enemyDeath' || target != null && target !== 'ally' || !terms?.length || !amount(e.ownerAP)) return null;
    if (!amount(e.sinceDamage) || e.sinceDamage > stat(f, 'nova') || terms.some(t => t.unit && t.unit !== 'ap')) return null;
    const heal = terms.reduce((s, t) => s + t.v[0] * (t.unit === 'ap' ? e.ownerAP / 100 : 1), 0);
    return {ally: {heal}, cooldown};
  }
  if (kind !== 'active' || e.dead && !f.has.has('afterdeath')) return null;
  if (f.effects.nearallies && target === 'ally') {
    const speed = active(f, 'msp'), duration = speed?.for?.[0];
    return elapsed < duration ? {ally: {msp: value(speed)}, duration, cooldown} : null;
  }
  if (f.effects.targetlevel && f.effects.windup && elapsed >= stat(f, 'windup')) {
    if (target === 'ally') {
      const heal = endpoints(core, f.effects.mend?.[0].terms[0]?.v, e.targetLevel);
      if (heal != null) return {ally: {heal}, cooldown};
    }
    const burn = f.damage.find(d => d.type === 't')?.terms.find(t => t.unit === 'max');
    if (target === 'enemy' && amount(e.maxHealth) && burn) return {trueDamage: e.maxHealth * burn.v[0] / 100, cooldown};
  }
  return null;
}
