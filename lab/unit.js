// Một tướng với một bộ trang bị và ngọc: chỉ số ở giữa trận. Mọi phần của Lab tính từ đây.
import {fighterStacks, hasteFor, carveSpeed, overdrive} from './attack-items.js';
import {aidEvent} from './aid-items.js';
import {read, baseOf, manaOf} from './read.js';
import {itemAt} from './growth.js';
import {attackRangeAt, capSpeed, levelStats} from './levels.js';
import {supportStats} from './shop.js';
import {movementEnabled} from './mobility.js';
import {magicLayers, fullRamp} from './magic-items.js';

const KEYS = ['Q', 'W', 'E', 'R'], GROWN = 0.66, KILLED = 0.4;
// Mô hình giữa trận không cố định cấp tướng. GROWN lấy 66% quãng tăng chỉ số gốc từ cấp 1 tới 15.
// Các dãy hiệu ứng theo cấp hoặc bậc chiêu ở đây dùng trung bình hai đầu (mid).
// KILLED: ngọc chỉ bật sau khi hạ gục thì có tác dụng khoảng bấy nhiêu phần thời gian giao tranh.
export const mid = v => (v[0] + v[1]) / 2;

const memo = new WeakMap();
/** Kết quả tính sẵn, giữ theo bộ dữ liệu đang dùng. */
export function once(core, id, make) {
  if (!memo.has(core)) memo.set(core, new Map());
  const seen = memo.get(core);
  if (!seen.has(id)) seen.set(id, make());
  return seen.get(id);
}
/** Core trước khi áp dụng bản cập nhật. Mức thường của mọi phép so sánh lấy từ đây, để một tướng bị chỉnh không làm đổi kết luận về các tướng khác. */
export const yard = core => core.yard ?? core;
export const known = (core, name) => Boolean(name && core.champions[name]);
export const kitOf = (core, name) => once(core, `kit ${name}`, () => ['P', ...KEYS].map(key => ({key, f: read(core.champions[name][key])})));
/** Ba chiêu mở đầu, một điểm cho chiêu ưu tiên rồi đến chiêu cuối nếu nâng được. */
export function firstLevels(core, name, {open, skill}) {
  const fixed = core && known(core, name) && kitOf(core, name).find(k => k.key === 'R').f.has.has('fixedrank');
  return [...(open ?? skill), skill[0], fixed ? skill[0] : 'R'];
}
/** Con số lớn nhất của một hiệu ứng, bỏ qua phần tính theo chỉ số. */
export const most = (f, word) => Math.max(0, ...(f.effects[word] ?? []).flatMap(e => e.terms.filter(t => !t.unit).map(t => mid(t.v))));
/** Chiêu có thể vừa cho tốc đánh thường trực vừa cho thêm khi kích hoạt. */
export const speedBonus = (f, share) => f.has.has('ally') ? 0 : (f.effects.as ?? []).reduce((s, e) =>
  s + (e.when.includes('perm') ? 1 : share) * e.terms.reduce((v, t) => v + (t.unit ? 0 : mid(t.v)), 0), 0);
/** Tỷ lệ đòn đánh có kèm sát thương này. Nội tại đã học vẫn tác dụng trong lúc chờ hồi chiêu. */
export const perHit = (d, share) => (d.when.includes('perm') ? 1 : share) / (Number(d.when[0]) || 1);
/** Mức giảm tốc đánh của một chiêu, tính theo ba giây: hết trước đó thì chỉ được một phần. */
export const slowed = f => Math.max(0, ...(f.effects.weaken ?? []).map(e => mid(e.terms[0]?.v ?? [0, 0]) * (e.for ? Math.min(1, mid(e.for) / 3) : 1)));
/** Dữ kiện của một trang bị, thành phần, bản nâng cấp, ngọc, phép hoặc bùa lợi theo tên. */
export const factsOf = (core, name) => core.items[name] ?? core.shop?.parts[name] ?? once(core, 'grown', () => Object.fromEntries(Object.values(core.shop?.grown ?? {}).map(g => [g.to, g.facts])))[name] ?? core.runes?.[name] ?? core.spells?.[name] ?? core.map?.gains[name]?.facts ?? '';
/** Phần mở đầu bằng "=" là hiệu ứng viết thẳng bằng ký hiệu của Core, như những gì đồng đội trao cho. */
const partOf = (core, name) => once(core, `part ${name}`, () => read(name[0] === '=' ? name.slice(1) : factsOf(core, name)));
/** Bộ trang bị thường dùng ở đường đó. */
/** Địch phải đứng vận và mình nhìn thấy lúc đó nên ngắt được. Chiêu vận ở chỗ khuất rồi mới tới nơi thì khi lộ diện đã vận xong: không ngắt được nữa. */
export const stalls = f => f.has.has('channel') && !(f.has.has('windup') && f.has.has('unseen'));
export const usualOf = (core, name, lane) => core.builds[name]?.[lane] ?? Object.values(core.builds[name] ?? {})[0] ?? null;

/** Tướng này, kể cả bộ trang bị và ngọc thường dùng, có bị bản cập nhật chỉnh không. */
export const moved = (core, name, lane) => Boolean(core.yard) && once(core, `moved ${name} ${lane}`, () => {
  const was = core.yard, b = usualOf(core, name, lane);
  return core.champions[name] !== was.champions[name] || Boolean(b && [...b.runes, b.boots, ...b.items].some(p => core.items[p] !== was.items[p] || core.runes[p] !== was.runes[p]));
});
/** Tính về những tướng này thì lấy Core nào: không ai bị chỉnh thì lấy Core cũ, vì kết quả y như trước và phần lớn đã tính sẵn. */
export const from = (core, ...names) => names.some(n => moved(core, n)) ? core : yard(core);

// Các chỉ số thường trực đến từ nội tại, kể cả nội tại của chiêu chưa bật. Phân biệt tăng tổng và tăng phần cộng thêm.
const defenses = (core, name) => once(core, `defenses ${name}`, () => {
  const rows = [];
  for (const {key, f} of kitOf(core, name)) for (const [k, bonus] of [['hp', 'bhp'], ['armor', 'bar'], ['mr', 'bmr']]) {
    for (const w of k === 'hp' ? [k] : [k, 'resist']) for (const e of f.effects[w] ?? []) {
      if (e.when.includes('perm')) rows.push({k, value: mid(e.terms[0].v), percent: e.percent});
    }
    if (key === 'P') for (const e of f.effects[bonus] ?? []) if (e.percent) rows.push({k, value: mid(e.terms[0].v), percent: true, bonus: true});
  }
  return rows;
});

/** Mỗi đích trong vùng chỉ được ghi một lần. Bản ghi hỏng khác với vùng trống. */
export function nearbyTargets(targets, range) {
  const amount = n => Number.isFinite(n) && n >= 0;
  const target = id => typeof id === 'string' && id.length > 0 || Number.isSafeInteger(id);
  const kinds = ['champion', 'minion', 'monster', 'epic'];
  if (!Array.isArray(targets) || !amount(range)) return null;
  const reached = [], seen = new Set();
  for (const t of targets) {
    if (!target(t?.id) || seen.has(t.id) || !kinds.includes(t.type) || !amount(t.distance)) return null;
    seen.add(t.id);
    if (t.distance <= range) reached.push(t);
  }
  return reached;
}

/** Tướng giữa trận với những trang bị, ngọc, phép cho trước. `drop` bỏ một nhóm hiệu ứng của món cuối, dùng để hỏi món đó có ích nhờ đâu. */
export function unit(core, name, parts, drop = null, state = null) {
  const b = once(core, `base ${name}`, () => ({...baseOf(core.champions[name].base), pool: manaOf(core.champions[name].mana)?.pool}));
  // Chỉ lấy cấp đại diện cho tầm có mốc cấp. Không tự chọn dạng tướng hay cộng dồn.
  const range = once(core, `reach ${name}`, () => {
    const rule = core.levels?.champions?.[name]?.range;
    if (!rule?.at && !rule?.perLevel) return b.range[1];
    return attackRangeAt(core, name, 1 + Math.round(GROWN * (core.levels.gains.length - 1))) ?? b.range[1];
  });
  const grown = v => v[0] + (v[1] - v[0]) * GROWN, near = range <= 330, num = t => mid(near || !t.far ? t.v : t.far);
  // Không thay dữ liệu đã nhớ theo tên khi người chơi cho biết số tích hoặc thời gian mua.
  const at = state && (state.charge != null || state.rodSeconds != null) ? parts.map(p => itemAt(core, p, state)) : null;
  if (at) parts = parts.map((p, i) => at[i]?.name ?? p);
  const fx = parts.map((p, i) => at?.[i] ? read(at[i].facts) : partOf(core, p)), last = fx.length - 1, kept = (word, i) => !(drop && i === last && drop.includes(word));
  // Cả người mang và người nhận ban đầu đều có hiệu lực. Không sửa đối tượng đọc sẵn dùng chung.
  if (state?.aid) fx.forEach((f, i) => {
    if (!f.effects.bless) return;
    const buff = aidEvent(core, f, state.aid)?.owner;
    if (!buff || !kept(buff.as != null ? 'hits' : 'spells', i)) return;
    const extra = buff.onHitMagic ? read('a:m' + buff.onHitMagic).damage : [];
    fx[i] = {...f, blessActive: true, damage: f.damage.concat(extra)};
  });
  const plain = new Map(), percents = new Map(), sum = (word, percent = false) => { const seen = percent ? percents : plain; let v = seen.get(word); if (v === undefined) seen.set(word, v = total(word, percent)); return v; };
  // Chỉ cộng chỉ số tạm thời khi có dữ kiện kích hoạt. Số giây chỉ đổi thành cộng dồn khi có chu kỳ rõ.
  const momentum = f => Math.max(0, Math.min(1, (state?.momentum ?? 0) / most(f, 'momentum')));
  // Ở phép so đồ, ước lượng số lần đánh trong một lượt từ tốc độ chưa nhận tầng.
  // Giả sử các đòn rải đều. Tính diện tích tới trần, không cấp sẵn mức tối đa cho cả lượt.
  let potential;
  const count = n => Number.isSafeInteger(n) && n >= 0;
  const average = (cap, cycle = 1) => {
    if (potential === undefined) {
      let speed = grown(b.as);
      for (let i = 0; i < fx.length; i++) if (kept('as', i)) {
        for (const e of fx[i].effects.as ?? []) if (!e.when.length) speed += b.ratio * num(e.terms[0]) / 100;
      }
      potential = capSpeed(core, name, speed, b.ratio).speed * FIGHT * (near ? 0.7 : 0.8);
    }
    const end = potential / cycle;
    return end > cap ? cap * (1 - cap / (2 * end)) : end / 2;
  };
  // null nghĩa là hiệu ứng khác, 0 là có điều kiện nhưng chưa kích hoạt.
  const layers = (f, e, w, i) => {
    if (w === 'shred' && f.effects.carve) return !state?.carve && state?.afterTrigger ? most(f, 'carve') : fighterStacks(f, w, 'carve', state?.carve);
    if (w === 'focus' && f.effects.focuscap) return fighterStacks(f, w, 'focuscap', state?.focus);
    if (e.when[0] === 'full' && f.effects.combatstack) return combatShare(f, state);
    if (e.when[0] !== 'o') return null;
    const show = state?.afterTrigger;
    if (f.effects.alternate) {
      const a = state?.alternating, cap = most(f, 'alternate');
      if (!a) return show ? average(cap, 2) : 0;
      if (!['light', 'dark'].includes(a.first) || !count(a.hits) || !(a.elapsed >= 0 && a.elapsed < mid(f.effects.alternate[0].for))) return 0;
      const light = w === 'armor' || w === 'mr';
      return Math.min(cap, Math.floor((a.hits + (light === (a.first === 'light') ? 1 : 0)) / 2));
    }
    if (f.effects.rage) return count(state?.rage) ? Math.min(state.rage, most(f, 'rage')) : show ? average(most(f, 'rage')) : 0;
    if (f.effects.dance) {
      const d = state?.dance;
      if (!d) return show ? average(most(f, 'dance')) : 0;
      return count(d.count) && d.elapsed >= 0 && d.elapsed < mid(f.effects.dance[0].for) ? Math.min(d.count, most(f, 'dance')) : 0;
    }
    if (f.effects.critgain) {
      if (w === 'as') return state?.flurryElapsed == null ? show ? Math.min(1, mid(e.for) / FIGHT) : 0
        : Number(state.flurryElapsed >= 0 && state.flurryElapsed < mid(e.for));
      if (w === 'critup') return count(state?.permanentHits) ? Math.min(1, state.permanentHits * num(f.effects.critgain[0].terms[0]) / num(e.terms[0])) : Number(Boolean(show));
    }
    return magicLayers(core.shop?.effects?.[parts[i]], f, w, e, state);
  };
  const enabled = (f, e, word) => {
    if (word === 'manaregen' && !b.pool) return false;
    if (word === 'hpregen' && f.has.has('manaless') && b.pool) return false;
    if (word === 'weaken' && f.effects.aura && f.range && state?.distance > f.range) return false;
    if (word === 'weaken' && f.effects.attacked && state?.attackedAgo != null) return state.attackedAgo >= 0 && state.attackedAgo < mid(e.for);
    if (!e.when.length) return true;
    if (!state || e.when.length !== 1) return false;
    if (e.when[0] === 'u' && f.effects.overdrive) return overdrive(f, e, state);
    if (word === 'ms' && f.effects.carve) return carveSpeed(f, state.carve, num) === num(e.terms[0]);
    if (f.effects.bless && e.when[0] === 'o') return Boolean(f.blessActive);
    if (e.when[0] === 'o' && (f.effects.aftercombat || f.effects.energized || f.effects.stride)) return movementEnabled(f, e, word, state);
    if (f.effects.momentum) return e.when[0] === 'full' ? momentum(f) === 1 : momentum(f) > 0;
    if (e.when[0] === 'o' && (f.effects.catcher || f.effects.eitherlock)) {
      const observed = f.effects.eitherlock && state.fighter?.[parts[fx.indexOf(f)]];
      const event = observed === undefined ? state.controlEvent : observed;
      if (!event) return observed === undefined && Boolean(state.afterTrigger);
      const {kind, distance, elapsed = 0, ready, champion, sinceUse} = event;
      if (f.effects.catcher) return ['slow', 'immobilize'].includes(kind) && elapsed >= 0 && elapsed < num(f.effects.catcher[0].terms[0]);
      const close = observed ? champion === true && (ready === true || sinceUse != null) &&
        nearbyTargets(event.targets, f.range)?.some(t => t.type === 'champion')
        : Number.isFinite(distance) && distance >= 0 && distance <= f.range;
      return Boolean(close && ready !== false && champion !== false && (sinceUse == null || Number.isFinite(sinceUse) && f.cd && sinceUse >= mid(f.cd))
        && ['received', 'immobilize'].includes(kind) && Number.isFinite(elapsed) && elapsed >= 0 && e.for && elapsed < mid(e.for));
    }
    if (e.when[0] === 'full') {
      if (f.effects.combatamp) return fullRamp(f, state.combatSeconds);
      if (f.effects.combatstack) return combatShare(f, state) === 1;
      return f.effects.spellstack && state.spellStacks >= most(f, 'spellstack');
    }
    if (e.when[0] === 'u' && f.effects.shareheal) return state.ultimateElapsed >= 0 && state.ultimateElapsed < mid(e.for);
    if (e.when[0] === 'o' && f.effects.afterhit) return state.damagedAgo >= 0 && state.damagedAgo < mid(e.for);
    if (e.when[0] === 'o' && f.effects.critstack) return Number.isInteger(state.critStacks) && state.critStacks > 0;
    if (f.effects.healthgate) {
      const threshold = most(f, 'healthgate') / 100;
      return e.when[0] === 'o' ? state.health > threshold : e.when[0] === 'low' && state.health < threshold;
    }
    if (e.when[0] === 'o' && (f.effects.magicguard || f.effects.physguard)) {
      const {type, ready, elapsed = 0, champion} = state.championHit ?? {};
      return champion && ready && type === (f.effects.magicguard ? 'm' : 'p') && elapsed >= 0 && elapsed < mid(e.for);
    }
    if (e.when[0] === 'o' && (f.effects.castorhelp || f.effects.championhit)) {
      const {on, source, target, elapsed = 0, sincePrevious = Infinity} = state.bootEvent ?? {};
      if (!(elapsed >= 0 && elapsed < mid(e.for))) return false;
      if (f.effects.championhit) return on === 'hit' && target === 'enemyChampion';
      const use = on === 'cast' && source === 'summoner';
      const deals = on === 'damage' && target === 'enemyChampion' && source === 'ability';
      const aids = (on === 'heal' || on === 'shield') && target === 'allyChampion';
      return (use || deals || aids) && sincePrevious >= most(f, 'castorhelp');
    }
    if (e.when[0] === 'o' && f.has.has('quicksilver')) {
      const since = state.quickElapsed - most(f, 'immune');
      return since >= 0 && e.for && since < mid(e.for);
    }
    if (e.when[0] === 'low' && f.effects.bloodlimit) return Number.isFinite(state.health) && state.health >= 0 && state.health < most(f, 'bloodlimit') / 100;
    if (e.when[0] === 'low' && f.effects.lifeline) {
      const {before, after, ready, elapsed = 0} = state.lifeHit ?? {}, threshold = most(f, 'lifeline') / 100;
      return ready && before >= threshold && after < threshold && elapsed >= 0 && (!e.for || elapsed < mid(e.for));
    }
    if (e.when[0] === 'low' && f.effects.magiclow) {
      if (!state.magicHit) return state.afterTrigger && word === 'vamp' && f.has.has('tillend');
      const {before, after, ready} = state.magicHit, threshold = most(f, 'magiclow') / 100;
      return ready && before >= threshold && after < threshold;
    }
    return false;
  };
  const total = (word, percent) => {
    let value = 0;
    for (let i = 0; i < fx.length; i++) if (kept(word, i)) {
      const f = fx[i];
      for (const e of f.effects[word] ?? []) if (e.percent === percent) {
        const factor = layers(f, e, word, i);
        if (factor == null && !enabled(f, e, word)) continue;
        const stacks = factor ?? (e.when[0] === 'o' && f.effects.critstack ? Math.min(state.critStacks, most(f, 'critstack')) : 1);
        const share = f.effects.momentum && word === 'ms' ? momentum(f) : 1;
        for (const t of e.terms) if (!t.unit) value += num(t) * stacks * share;
      }
      if (word === 'vamp' && !percent && f.effects.vampstack && Number.isInteger(state?.takedowns) && state.takedowns > 0) {
        value += Math.min(most(f, 'vampcap'), most(f, 'vampstack') * state.takedowns);
      }
    }
    return value;
  };
  const up = word => 1 + sum(word, true) / 100, base = grown(b.ad), own = {hp: grown(b.hp), armor: grown(b.armor), mr: grown(b.mr)};
  // Jhin: tốc độ đánh không làm đòn đánh nhanh hơn.
  const slow = kitOf(core, name)[0].f.has.has('slowatk'), u = {name, parts, fx, drop, enabled, momentum, state, stacked: state?.spellStacks !== undefined, near, range, ratio: slow ? 0 : b.ratio, base, mana: b.pool ? grown(b.pool) + sum('mana') : 0, sum, kept, num};
  if (state?.energy) u.range += Math.min(sum('reachcap'), range * sum('reach') / 100);
  // Xuyên theo phần trăm từ nội tại và từng trang bị nhân vào phần giáp hay kháng phép còn lại.
  // Giữ trần xuyên 80% của mô hình. Không coi hiệu ứng cần kích hoạt là nội tại thường trực.
  u.penLeft = word => {
    const own = once(core, `pierce ${name} ${word}`, () => kitOf(core, name).flatMap(({f}) => (f.effects[word] ?? []).filter(e => e.when.length === 1 && e.when[0] === 'perm')));
    let left = 1;
    for (const e of own) left *= 1 - worth(u, e.terms, u) / 100;
    for (let i = 0; i < fx.length; i++) if (kept(word, i)) for (const e of fx[i].effects[word] ?? []) {
      const stacks = layers(fx[i], e, word, i) ?? (e.when.length ? 0 : 1);
      if (stacks) left *= 1 - stacks * worth(u, e.terms, u) / 100;
    }
    return Math.max(0.2, left);
  };
  // Máu đổi từ năng lượng tính trước phần trăm máu và các tỉ lệ theo máu cộng thêm.
  const convert = (word, from) => {
    let extra = 0;
    for (let i = 0; i < fx.length; i++) if (kept(word, i)) for (const e of fx[i].effects[word] ?? []) {
      if (!e.when.length && !e.percent) for (const t of e.terms) if (from[t.unit]) extra += num(t) / 100 * from[t.unit];
    }
    return extra;
  };
  // Chỉ tính tăng trưởng từ lúc hoàn thành nhiệm vụ, không dùng thời gian từ đầu trận.
  const slot = fx.findIndex(f => f.has.has('support')), support = slot >= 0 ? parts[slot] : null;
  const quest = support && supportStats(core, support, null, state?.questSeconds);
  const extra = convert('hp', {mana: u.mana}) + (quest && kept('hp', slot) ? quest.hp : 0);
  for (const k of ['hp', 'armor', 'mr']) u[k] = own[k] + sum(k) + (k === 'hp' ? extra : 0);
  for (const {k, value, percent, bonus} of defenses(core, name)) u[k] += percent ? (u[k] - (bonus ? own[k] : 0)) * value / 100 : value;
  // Tăng phần kháng cộng thêm không được nhân cả chỉ số gốc.
  for (const [k, bonus] of [['armor', 'bar'], ['mr', 'bmr']]) u[k] += (u[k] - own[k]) * sum(bonus, true) / 100;
  // Các hệ số nhân tổng chỉ số áp dụng sau khi đã cộng nội tại.
  for (const k of ['hp', 'armor', 'mr']) u[k] *= up(k);
  const attacks = capSpeed(core, name, grown(b.as) + u.ratio * sum('as') / 100, u.ratio);
  Object.assign(u, {bhp: u.hp - own.hp, bar: u.armor - own.armor, bmr: u.mr - own.mr, bad: sum('ad') + attacks.extraAd, ap: sum('ap'), as: attacks.speed, speedCap: attacks.cap});
  // Trang bị đổi chỉ số này thành chỉ số khác, và ngọc cộng chỉ số thích ứng.
  const from = {mana: u.mana, bhp: u.bhp, base};
  u.bad += convert('ad', from); u.ap += convert('ap', from);
  // Phần cộng theo phần trăm nhân mọi nguồn sức mạnh phép thuật, kể cả phần đổi từ chỉ số khác và chỉ số thích ứng.
  const rich = up('ap');
  u.ap *= rich;
  // Nội tại đổi máu thành sức mạnh phép thuật và ngược lại: tính cùng lúc nên hai chiều không cộng dồn lẫn nhau.
  const passive = kitOf(core, name)[0].f, share = w => (passive.effects[w] ?? []).reduce((s, e) => s + mid(e.terms[0].v) / 100, 0), more = share('hpfromap') * u.ap, power = share('apfromhp') * u.bhp * rich;
  u.hp += more; u.bhp += more; u.ap += power;
  u.phys = u.bad >= u.ap * 0.6;
  if (support) {
    const stat = u.phys ? 'ad' : 'ap';
    const grant = supportStats(core, support, stat, state?.questSeconds);
    if (kept(stat, slot)) {
      if (u.phys) u.bad += grant.ad;
      else u.ap += grant.ap * rich;
    }
  }
  for (const f of fx) for (const d of f.damage) if (d.type === 'x') {
    const ad = d.terms.reduce((s, t) => s + num(t), 0), active = d.when[0] === 'perm' ? 1 : 0.8 * (d.when[0] === 'k' ? KILLED : 1);
    if (u.phys) u.bad += ad * active;
    else u.ap += (f.effects.adaptap ? most(f, 'adaptap') : ad * 1.67) * active * rich;
  }
  u.bad += (base + u.bad) * sum('adp') / 100;
  // Tốc độ đánh nhận từ đồng đội cũng là tốc độ đánh cộng thêm.
  u.critMultiplier = (core.map?.rules?.fight?.crit ?? 2) + sum('critdmg') / 100;
  u.crit = Math.min(1, (sum('crit') + sum('critup')) / 100);
  if (slow) {
    const by = sum('as') * share('adr') + u.crit * 100 * share('critad');
    u.bad += (base + u.bad) * (by / 100 + (1 + GROWN * 14) * share('levelad'));
  }
  u.ad = base + u.bad;
  // Tăng tầm đánh tạm thời không đổi phân loại cận chiến hay đánh xa.
  if (state?.scope?.champion === true) {
    const {damagedAgo, elapsed} = state.scope;
    if (Number.isFinite(damagedAgo) && Number.isFinite(elapsed)) fx.forEach((f, i) => {
      if (!f.effects.credit || !kept('reach', i) || !(damagedAgo >= 0 && damagedAgo <= most(f, 'credit'))) return;
      const e = f.effects.reach?.find(e => e.when[0] === 'k' && e.for);
      if (e && elapsed >= 0 && elapsed < mid(e.for)) u.range += num(e.terms[0]);
    });
  }
  // Tăng năng lượng sau khi đổi chỉ số trang bị. Không cho phần tăng này quay lại cộng tiếp sức mạnh phép thuật.
  for (const e of passive.effects.mana ?? []) if (e.percent) u.mana *= 1 + worth(u, e.terms, u);
  u.bmana = u.mana - (b.pool ? grown(b.pool) : 0);
  return u;
}
/** Một lần hồi sinh từ trang bị. Máu cơ bản ở cấp hiện tại, khác máu tối đa. */
export function revival(u, {lethal, ready}) {
  if (!lethal || !ready) return null;
  const f = u.fx.find((f, i) => f.has.has('revive') && f.has.has('lethal') && u.kept('revive', i));
  if (!f?.cd || !f.effects.backhp || !f.effects.backmana || !f.effects.down) return null;
  return {hp: (u.hp - u.bhp) * most(f, 'backhp') / 100, mana: u.mana * most(f, 'backmana') / 100, delay: most(f, 'down'), cd: mid(f.cd)};
}
/** Hồi mặc định mỗi 5 giây. Không đổi thành lượng hồi thực nhận khi chưa biết máu và năng lượng thiếu. */
export function equippedRegen(core, name, level, parts) {
  const natural = levelStats(core, name, level);
  if (!natural || !Array.isArray(parts) || parts.some(n => typeof n !== 'string' || !factsOf(core, n))) return null;
  const u = unit(core, name, parts);
  const rate = (value, word) => value == null ? null : value * (1 + u.sum(word) / 100);
  return {hp5: rate(natural.hp5, 'hpregen'), mp5: rate(natural.mp5, 'manaregen')};
}
export const FIGHT = 8;

/** Phần lượt giao tranh có đủ tầng khi chưa có đồng hồ riêng của món.
 * Có số giây thực thì xét đúng mốc kích hoạt, kể cả khi vừa bắt đầu giao tranh. */
export function combatShare(f, state) {
  const interval = f.effects.combatstack?.[0].for, limit = most(f, 'combatstack');
  if (!interval || !(mid(interval) > 0 && limit > 0)) return 0;
  const start = limit * mid(interval), seconds = state?.combatSeconds;
  if (seconds != null) return Number(Number.isFinite(seconds) && seconds >= start);
  return state?.afterTrigger ? Math.max(0, 1 - start / FIGHT) : 0;
}
/** Chiêu này được dùng mấy lần, và có tác dụng bao nhiêu phần thời gian trong một lượt giao tranh. Đánh mục tiêu lớn (`time` dài hơn) thì chiêu nào hồi xong cũng dùng lại ngay. */
export function rhythm({key, f}, haste, time = FIGHT) {
  if (key === 'P') return {casts: 1, share: 1};
  const cd = Math.max(1.5, (f.cd ? mid(f.cd) : FIGHT) / (1 + haste / 100)), last = most(f, 'for');
  if (time > FIGHT) return {casts: 1 + time / cd * (key === 'R' ? 0.5 : 0.8) + (f.charges - 1) * 0.5, share: Math.min(1, (last || cd * (key === 'R' ? 0.2 : 0.6)) * Math.ceil(time / cd) / time)};
  return {casts: key === 'R' ? 1 : Math.min(4, 1 + FIGHT / cd * 0.7) + (f.charges - 1) * 0.5, share: key === 'R' ? 0.7 : last ? Math.min(1, last / cd) : 0.6};
}

/** Chỉ số khi giao tranh. Chỉ tính chiêu tự tăng sức mạnh có thời gian rõ ràng.
 *  Dùng chỉ số trước khi bật chiêu, lấy phần thời gian có hiệu lực như khi tính tốc độ đánh. */
export function activeStats(core, u, time = FIGHT) {
  const spells = once(core, `power ${u.name}`, () => kitOf(core, u.name).filter(({key, f}) =>
    key !== 'P' && (f.effects.adp || f.effects.ad || f.effects.ap) && f.effects.for && !f.has.has('ally') && !f.has.has('cond')));
  if (!spells.length) return u;
  let ad = 0, ap = 0;
  for (const k of spells) {
    const {casts, share} = rhythm(k, hasteFor(u, k.key), time), up = Math.min(share, most(k.f, 'for') * casts / time);
    const gain = word => (k.f.effects[word] ?? []).reduce((s, e) =>
      s + (!e.when.length && !e.percent ? worth(u, e.terms, u) : 0), 0);
    // Phần nhân tổng của trang bị đã có trong u.ad và u.ap. Chỉ nhân vào phần cộng mới.
    ad += (u.ad * gain('adp') / 100 + gain('ad') * (1 + u.sum('adp') / 100)) * up;
    ap += gain('ap') * (1 + u.sum('ap', true) / 100) * up;
  }
  return {...u, ad: u.ad + ad, bad: u.bad + ad, ap: u.ap + ap};
}

/** Điểm phần trăm theo máu cho mỗi 100 điểm chỉ số của người dùng. */
export const coefficient = (u, t) => t.scale ? u.num(t) * u[t.scale] / 100 : u.num(t);
/** Giá trị của "60+80ad" khi `u` đánh vào `foe`. */
export const worth = (u, terms, foe) => terms.reduce((s, t) => s + coefficient(u, t) * (t.unit === '' ? 1 : ({ad: u.ad, bad: u.bad, ap: u.ap, max: foe.hp, cur: foe.currentHp ?? foe.hp * 0.6, miss: foe.currentHp == null ? foe.hp * 0.4 : foe.hp - foe.currentHp, own: u.hp, bhp: u.bhp, ar: u.armor, bar: u.bar, mr: u.mr, bmr: u.bmr, mana: u.mana, bmana: u.bmana, base: u.base, crit: u.crit * 100}[t.unit]) / 100), 0);

/** Phần tăng ghi theo tỉ lệ chí mạng và phần tăng phụ thuộc cả sát thương chí mạng. */
export function critScale(u, f, multiplier = u.critMultiplier) {
  if (f.effects.critamp) return 1 + u.crit * most(f, 'critamp') / 100;
  if (f.effects.critbonus) return 1 + u.crit * most(f, 'critbonus') / 100 * (multiplier - 1);
  return 1;
}

/** Tiền tố của hiệu ứng khoanh đúng thành phần có cùng điều kiện, như a:perm: hay b:. */
export const sameTrigger = (e, d) => e.when.length === d.when.length && e.when.every((w, i) => w === d.when[i]);

/** Sát thương mỗi lượt trước khi trừ kháng trên một mục tiêu tướng đã biết. */
export function damageValue(u, f, d, foe) {
  const min = f.effects.minhit?.find(e => !e.when.length || sameTrigger(e, d));
  return Math.max(min ? worth(u, min.terms, u) : 0, worth(u, d.terms, foe)) * critScale(u, f);
}
