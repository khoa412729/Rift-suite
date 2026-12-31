// Sự kiện của một đối tượng đã biết. Thiếu điều kiện thì không tự cấp tầng hay đoán thứ tự.
const basic = key => key === 'Q' || key === 'W' || key === 'E';
const term = (f, w) => f.effects[w][0].terms[0];
const value = (f, w) => term(f, w).v[0];
const active = (u, w) => u.fx.find((f, i) => f.effects[w] && u.kept(w, i));
const valid = n => Number.isFinite(n) && n >= 0;
export const hasteFor = (u, key) => u.sum('haste') + (key === 'R' ? u.sum('ultah') : basic(key) ? u.sum('basicah') : 0);

/** Navori chỉ xử lý một đòn thật. Không đổi giảm % thời gian còn lại thành điểm hồi chiêu cố định. */
export function remainingAfterAttack(u, event) {
  const f = active(u, 'onattack'), before = event?.cooldowns;
  if (!f?.effects.cdr || event?.kind !== 'attack' || !before || typeof before !== 'object' || Array.isArray(before)) return null;
  const after = {...before};
  for (const key of Object.keys(before)) if (basic(key)) {
    if (!valid(before[key])) return null;
    after[key] *= 1 - value(f, 'cdr') / 100;
  }
  return after;
}

// Khoảng cách giữa hai lần kích tính tại thời điểm tung R. Thời gian từ R tính tới lúc quan sát.
export function overdrive(f, e, s) {
  const ready = s.previousOverdriveAgo == null ? s.overdriveReady === true : s.overdriveReady !== false &&
    valid(s.previousOverdriveAgo) && s.previousOverdriveAgo >= f.cd[0];
  return ready && valid(s.ultimateElapsed) && s.ultimateElapsed < e.for[0];
}

export function fighterStacks(f, word, cap, state) {
  if (!Number.isSafeInteger(state?.stacks) || state.stacks < 0 || !valid(state.elapsed) ||
      state.elapsed >= f.effects[word][0].for[0]) return 0;
  return Math.min(value(f, cap), state.stacks);
}
const observed = s => Number.isSafeInteger(s?.stacks) && s.stacks >= 0 && (valid(s.elapsed) || s.stacks === 0 && s.elapsed == null);
const gain = (f, w, cap, s) => ({stacks: Math.min(value(f, cap), fighterStacks(f, w, cap, s) + 1), elapsed: 0});

/** sameCastAgo đo từ lần nhận tầng của chính lần tung chiêu này, không khóa chiêu thứ hai. */
export function nextFocus(u, s, e) {
  const f = active(u, 'focus');
  if (!f || !observed(s) || !e) return null;
  if (e.kind !== 'abilityDamage' || !['champion', 'monster', 'epic'].includes(e.target)) return s;
  if (e.firstInCast === true && e.sameCastAgo != null) return null;
  if (e.firstInCast !== true) {
    if (!valid(e.sameCastAgo)) return null;
    if (e.sameCastAgo < value(f, 'castlock')) return s;
  }
  return gain(f, 'focus', 'focuscap', s);
}

const identified = id => Number.isSafeInteger(id) || typeof id === 'string' && id.length > 0;
export function nextCarve(u, s, e) {
  const f = active(u, 'carve');
  if (!f || !observed(s) || !e) return null;
  if (e.type !== 'p' || e.target !== 'champion') return s;
  // Mỗi s là lịch sử của một đích. Không lấy lịch sử A để suy số tầng B đang có.
  if (s.targetId !== undefined && e.targetId !== s.targetId) return null;
  const next = gain(f, 'shred', 'carve', s);
  if (e.targetId === undefined) return next;
  const id = e.targetId;
  if (!identified(id)) return null;
  return {...next, targetId: id};
}

// Một bản ghi đặt trên chính mục tiêu. Tướng đồng minh đọc cùng mức giảm giáp,
// mỗi người vẫn có xuyên giáp riêng. Không suy số tầng từ bộ đồ của đồng đội.
export function sharedCarve(s, id) {
  if (!identified(id) || s?.targetId !== id || !Array.isArray(s.source?.fx) ||
      typeof s.source.kept !== 'function' || !observed(s)) return null;
  const f = active(s.source, 'carve');
  if (!f?.effects.shred?.[0].for) return null;
  return fighterStacks(f, 'shred', 'carve', s) * value(f, 'shred') / 100;
}

/** physical là hiệu ứng tốc chạy đang còn, toward là đang đi về phía chính địch này. Chưa biết cách gộp. */
export function carveSpeed(f, s, num) {
  const full = s?.toward === true && fighterStacks(f, 'shred', 'carve', s) === value(f, 'carve');
  if (full && s.physical) return null;
  return full ? num(f.effects.ms.find(e => e.when[0] === 'full').terms[0]) : s?.physical === true ? num(term(f, 'ms')) : 0;
}

/** Hai đầu số liệu cho lính ở gần. Chưa nội suy thành chỉ số của một cấp cụ thể. */
export function boardingParty(u, e) {
  const f = active(u, 'boarding');
  if (!f || e?.near !== true || e.ally !== true || !['siege', 'super'].includes(e.target)) return null;
  const range = w => term(f, w).v.map(n => u.near ? n : n * value(f, 'boarding') / 100);
  return {armor: range('siegearmor'), mr: range('siegemr')};
}
