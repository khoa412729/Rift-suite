// Một tướng làm được bao nhiêu việc trong giao tranh trước một đội địch: gây sát thương nhanh tới đâu, và còn đánh được bao lâu.
// Lên đồ (gear.js) và chọn người để giúp (aid.js) đều so các trận bằng phép tính này.
import {once, known, kitOf, most, mid, perHit, speedBonus, unit, worth, usualOf, moved, yard, rhythm, activeStats, FIGHT, coefficient, critScale, sameTrigger, revival} from './unit.js';
import {locksOf} from './fight.js';

export const mean = l => l.reduce((a, b) => a + b, 0) / l.length;
export const LANES = ['baron', 'jungle', 'mid', 'dragon', 'support'];
const T = FIGHT, FOCUS = 0.28, BURN = 0.2, REFS = 61, SOULS = 5;
// BURN là phần giao tranh được lợi từ Thiêu Đốt, chỉ giảm hồi máu của một người trong vài giây.
// REFS là số đội trong một trận bình thường. Ít hơn thì kết luận lệch theo bảng tỉ lệ thắng: với 15 hay 31 đội, đổi bảng làm khoảng 240 trên 1.361 bộ trang bị đổi theo; với 61 đội thì khoảng 110.
// SOULS là số linh hồn của Thu Thập Hắc Ám ở giữa trận. Đây là số ước lượng, chưa có nguồn.
/** Khống chế không rút ngắn hay giải được bằng kháng hiệu ứng. */
const FIRM = ['knockup', 'suppress', 'push', 'pull'];
export const fixedLock = l => FIRM.includes(l.kind) ? l.w : l.airborne ?? 0;

const chance = f => f.has.has('aimed') || (f.range ?? 0) <= 300 ? 0.95 : f.has.has('shot') ? f.has.has('first') ? 0.6 : 0.7 : 0.75;
export {rhythm};

/** Máu của mục tiêu nhân với phần này khi một sát thương tính theo máu tối đa, máu hiện tại, máu đã mất. */
const HP = {max: 1, cur: 0.6, miss: 0.4};
/** Mục tiêu đứng gần người mang hào quang nhận thêm sát thương phép. Nhiều nguồn không cộng dồn.
 *  Giữ ước lượng trong tầm 80% giao tranh. Chưa biết vị trí thực tế của từng tướng. */
export function magicExposure(u) {
  let best = 0;
  for (let i = 0; i < u.fx.length; i++) if (u.fx[i].effects.mamp && u.kept('mamp', i)) best = Math.max(best, most(u.fx[i], 'mamp'));
  return 1 + best / 100 * 0.8;
}

/** Số lần tương đương cả đợt sát thương. Cùng giả định thời gian trúng rải độc lập như Vết Thương Sâu.
 *  Khi chỉ có tỉ lệ trúng nhỏ hơn một, không làm tròn lên thành một lần. */
export function sustained(hits, span, time) {
  if (!(hits > 0 && span > 0 && time > 0)) return 0;
  const portion = Math.min(1, span / time);
  return Math.min(hits, (1 - (1 - portion) ** hits) * time / span);
}

/** Mọi thứ `x` gây ra trong một lượt giao tranh, trước khi biết đánh vào ai. Mỗi dòng của `rows` gom các sát thương cùng loại:
 *  `flat` cộng `part` lần máu mục tiêu; `swing` là đòn đánh, chậm lại khi mục tiêu làm chậm tốc độ đánh; `basic` là phần giáp chống đòn đánh giảm được. */
function force(core, x, time = T) {
  const still = time > T;
  x = activeStats(core, x, time);
  // Trang bị tăng dần tính ở mức đủ cộng dồn như các món cộng năng lượng. Sát thương chí mạng tính riêng, chỉ áp dụng khi chí mạng.
  // Cùng mức máu đã mất với các công thức theo máu. Chỉ tính khi biết mốc đạt tối đa.
  const missing = f => f.has.has('capmiss') ? Math.min(1, HP.miss * 100 / most(f, 'capmiss')) : 0;
  const pct = w => x.sum(w) + x.sum(w, true), kit = kitOf(core, x.name).map(k => ({...k, ...rhythm(k, x.sum('haste'), time), miss: k.f.has.has('asmiss') ? missing(k.f) * most(k.f, 'asmiss') : 0}));
  const passive = kit[0].f, rounds = most(passive, 'lastcrit');
  const crit = rounds ? x.crit + (1 - x.crit) / rounds : x.crit;
  const big = x.critMultiplier * ((most(passive, 'critpower') || 100) / 100) - 1, echo = 1 + pct('onhit') / 100, amp = 1 + pct('amp') / 100 * 0.8;
  // Viên đầu bắn ngay. Khi hết đạn, thời gian nạp thay cho khoảng cách tới đòn kế.
  const speed = Math.min(x.speedCap ?? core.map?.rules?.fight?.as ?? 3, x.as + x.ratio * kit.reduce((s, k) => s + (speedBonus(k.f, k.share) + k.miss * k.share) / 100, 0));
  // Chỉ trừ thời gian không đánh được khi Core ghi rõ. Sát thương kéo dài tự nó không cản đánh.
  const busy = kit.reduce((s, k) => s + (k.f.has.has('noaa') ? (most(k.f, 'windup') || k.f.over) * k.casts : 0), 0);
  // Khi chiêu thay đòn đánh bằng một loạt đạn, số đạn có ích cho nội tại. Hiệu ứng trang bị có thể yếu hơn.
  let fired = 0, procs = 0;
  if (busy) for (const k of kit) if (k.f.has.has('noaa') && k.f.over) {
    if (busy > time) k.casts *= time / busy;
    if (!k.f.effects.onhitx) continue;
    const shots = Math.max(0, ...k.f.damage.map(d => d.times)) * k.casts * (still ? 1 : chance(k.f));
    fired += shots;
    procs += shots * most(k.f, 'onhitx') / 100;
  }
  const swings = (rounds && passive.effects.reload ? rounds / ((rounds - 1) / speed + most(passive, 'reload')) : speed) * Math.max(0, time - busy) * (still ? 0.9 : x.near ? 0.7 : 0.8), casts = kit.reduce((s, k) => s + (k.key === 'P' ? 0 : k.casts), 0), rows = new Map(), heals = {flat: 0, part: 0, swingFlat: 0, swingPart: 0, held: 0, heldPart: 0};
  // Tách một công thức thành phần cố định và phần theo máu mục tiêu.
  const ultimate = pct('ampult'), wide = pct('ampwide'), boostHeal = 1 + x.sum('healout') / 100;
  let shield = 0, magic = 0;
  const boost = {Q: 1 + pct('ampabil') / 100 * 0.8, R: 1 + (wide && kit.at(-1).f.has.has('group') ? wide : ultimate) / 100};
  boost.W = boost.E = boost.Q;
  const cut = terms => ({flat: worth(x, terms.filter(t => !HP[t.unit]), x), part: terms.reduce((s, t) => s + (HP[t.unit] ? coefficient(x, t) / 100 * HP[t.unit] : 0), 0)});
  // Mốc dưới và trần trên quái chỉ áp dụng cho chính lượt trúng đó. Giữ thành dòng riêng
  // tới khi biết máu của mục tiêu. Không chặn cả sát thương của các chiêu cùng loại.
  const hurt = ({flat, part, low = 0, cap = 0, feared = 0, outer = false}, n, type, {swing = false, basic = false, carried = 0, leech = 0, dot = false} = {}) => {
    const k = type === 'a' ? x.phys ? 'p' : 'm' : type === 'x' ? 't' : type, id = low || cap || feared || outer ? rows.size : `${k}${swing}${basic}`;
    if (!rows.has(id)) rows.set(id, {k, swing, basic, hits: 0, flat: 0, part: 0, carriedFlat: 0, carriedPart: 0, leechFlat: 0, leechPart: 0});
    const r = rows.get(id);
    if (flat > 0 || part > 0) r.hits += n;
    if (carried) { r.carriedFlat += flat * carried * amp; r.carriedPart += part * carried * amp; }
    if (!dot) leech += direct;
    if (low) { r.low = low * n * amp; r.leech = leech; }
    if (cap) r.cap = cap * n * amp;
    if (feared) r.feared = feared;
    if (outer) r.outer = outer;
    r.flat += flat * n * amp; r.part += part * n * amp; r.leechFlat += flat * n * amp * leech; r.leechPart += part * n * amp * leech;
  };
  const mend = ({flat, part}, n, swing) => { heals[swing ? 'swingFlat' : 'flat'] += flat * n; heals[swing ? 'swingPart' : 'part'] += part * n; };
  // Tướng hồi theo sát thương kỹ năng thì không tính đòn đánh cùng các hiệu ứng kèm đòn.
  // Phần thường trực của một chiêu không phụ thuộc thời gian bật chiêu.
  const ult = kit.at(-1), up = Math.min(ult.share, most(ult.f, 'for') * ult.casts / time);
  const fromKit = word => kit.reduce((s, k) => {
    const effects = k.f.effects[word];
    if (!effects) return s;
    // Mức khi dùng chiêu cuối thay cho nội tại thường trực trong lúc biến hình.
    const altered = effects.some(e => e.when.includes('u'));
    for (const e of effects) {
      const fraction = e.when.includes('u') ? up : e.when.includes('perm') ? altered ? 1 - up : 1 : k.share;
      s += worth(x, e.terms, x) / 100 * fraction;
    }
    return s;
  }, 0);
  // Với phần đã nêu riêng mức hồi cao hơn trong chiêu cuối, chưa nhân thêm một lần nữa.
  const self = 1 + most(ult.f, 'selfamp') / 100 * up, direct = fromKit('directvamp') / self, spells = fromKit('spellvamp');
  hurt({flat: x.ad * (1 + crit * big), part: 0}, swings, 'p', {swing: true, basic: true});
  let recover = 0, during = 0, hitvamp = 0;
  // Một chiêu có hai phần sát thương vẫn chỉ để lại một dấu mỗi lần trúng.
  const spellHits = kit.reduce((s, k) =>
    s + (k.key !== 'P' && k.f.damage.some(d => !d.when.length) ? k.casts * (still ? 1 : chance(k.f)) : 0), 0);
  for (const {key, f, casts: n, share} of kit) {
    // Hồi theo sát thương nhận vào cần biết đối thủ. Chỉ tính tỉ lệ ở đây, tới effort mới có lượng sát thương.
    if (f.has.has('recover')) {
      const land = chance(f);
      recover += most(f, 'recover') / 100 * Math.min(1, most(f, 'for') * n / time) * (f.has.has('halfmiss') ? (1 + land) / 2 : land);
    }
    // Chỉ giảm sát thương khi đã áp chế được đối phương và trong đúng khoảng đó.
    if (f.effects.drduring?.[0].for && f.effects.suppress) {
      const e = f.effects.drduring[0];
      during += most(f, 'drduring') / 100 * Math.min(1, Math.min(mid(e.for), most(f, 'suppress')) * n / time) * chance(f);
    }
    const up = (boost[key] ?? 1) * critScale(x, f, 1 + big) * (still && f.effects.monsters ? most(f, 'monsters') / 100 : 1);
    const empowered = f.effects.next ? Math.min(swings, n * most(f, 'next')) : 0;
    if (empowered) hitvamp += most(f, 'hitvamp') / 100 * empowered / swings;
    const drain = f.effects.zonevamp ? worth(x, f.effects.zonevamp[0].terms, x) / 100 : 0;
    const steal = f.effects.lifefactor ? pct('lifesteal') * most(f, 'lifefactor') / 10000 : 0;
    const cap = still && f.effects.monstercap && f.damage.length === 1 ? most(f, 'monstercap') : 0;
    for (const d of f.damage) {
      const [when] = d.when, {flat, part} = cut(d.terms), every = Number(when);
      const min = f.effects.minhit?.find(e => !e.when.length || sameTrigger(e, d));
      const low = min ? worth(x, min.terms, x) * up : 0;
      const heal = f.effects.leech?.find(e => !e.when.length || sameTrigger(e, d));
      // Phần sát thương của chính vùng luôn xảy ra trong lúc vùng đó còn hiệu lực.
      const leech = (heal ? worth(x, heal.terms, x) / 100 : 0) + drain * (1 - share) + steal;
      const ceiling = still && part && f.effects.monsterhp ? flat * up + most(f, 'monsterhp') : cap;
      const v = {flat: flat * up, part: part * up, low, cap: ceiling, outer: f.has.has('outer'), feared: f.effects.feared ? most(f, 'feared') / 100 : 0};
      if (every && f.has.has('legs') && most(f, 'legcd')) {
        // Hướng bắn chưa biết. Giữ tần suất ước lượng trong Core, giới hạn bằng số lần tối đa mỗi chân có thể bắn.
        const limit = most(f, 'legs') * Math.ceil(time / most(f, 'legcd'));
        hurt(v, d.times * Math.min(limit, (swings + fired) / every) * share, d.type, {basic: true});
      }
      else if (when === 'a' && f.effects.next) hurt(v, d.times * empowered, d.type, {swing: true, basic: true, leech: most(f, 'hitvamp') / 100});
      else if (when === 'a' || every) hurt(v, d.times * swings * perHit(d, share), d.type, {swing: true, basic: true, leech});
      else if (when === 'b' && f.effects.skillmark) hurt(v, d.times * Math.min(spellHits, swings), d.type, {swing: true, basic: true, leech});
      else if (when === 'c' && f.has.has('refreshdot')) {
        const uses = sustained(spellHits, f.over, time);
        hurt(v, d.times * uses, d.type, {dot: true});
        for (const e of (still ? f.effects.largeheal : f.effects.heal) ?? []) heals.flat += worth(x, e.terms, x) * uses * boostHeal;
      }
      else if (when === 's') hurt(v, d.times * time * share * 0.8, d.type, {leech: leech + spells, dot: true});
      else if (when === 'n') hurt(v, d.times * n, d.type, {basic: true, leech});
      else if (key !== 'P') {
        const basic = f.has.has('noaa') && f.has.has('onhitx');
        const landed = d.times * n * (still ? 1 : chance(f));
        hurt(v, landed, d.type, {leech: basic ? leech : leech + spells, basic});
        if (f.effects.tickheal) heals.flat += worth(x, f.effects.tickheal[0].terms, x) * landed * boostHeal;
        if (f.effects.rawleech) {
          const raw = most(f, 'rawleech') / 100 * landed * amp;
          mend(v, raw, false);
          if (f.has.has('channel')) { heals.held += v.flat * raw; heals.heldPart += v.part * raw; }
        }
      }
    }
    // Chỉ nhận phần tự tạo rõ ràng. Với lá chắn trao cho đồng đội, chưa biết có thể tự dùng hay không.
    const care = n * boostHeal * (key === 'R' ? 1 + ultimate / 100 : 1);
    if (!f.has.has('ally')) {
      for (const e of f.effects.shield ?? []) shield += worth(x, e.terms, x) * care;
      for (const e of f.effects.mshield ?? []) magic += worth(x, e.terms, x) * care;
    }
    for (const e of f.effects.heal ?? []) if (key !== 'P' || !e.when.length) {
      const used = e.for ? Math.min(1, time / mid(e.for)) : 1;
      const v = worth(x, e.terms, x) * care * used * (key === 'P' ? 0.4 : 1);
      heals.flat += v;
      if (f.has.has('channel')) heals.held += v;
    }
  }
  x.fx.forEach((f, i) => {
    const last = f.has.has('finish') && f.damage.length ? 1.3 : 1, cd = f.cd ? mid(f.cd) : 60, times = {a: swings * echo, s: time * (x.near ? 0.7 : 0.3), o: Math.min(1 + Math.floor(time / cd), f.has.has('threeatk') ? swings / 3 : Infinity), b: Math.min(casts, time / 1.5, swings + procs), u: 0.7, c: Math.min(4, casts) * 0.6}, swing = when => when === 'a' || Number(when) > 0;
    // Một chiêu trúng nhiều lần chỉ kích một lần lên cùng tướng, không kích lên mục tiêu lớn.
    const single = core.shop?.effects?.[x.parts[i]]?.perTargetPerUse;
    if (single) {
      if (still) return;
      times.c = spellHits * single;
      times.a = swings * single;
    }
    for (const d of f.damage) {
      const terms = d.terms.filter(t => x.kept(t.unit === 'max' || t.unit === 'cur' ? 'share' : 'plain', i)), [when] = d.when, n = when ? times[when] ?? (Number(when) ? swings / Number(when) : 0) : 1;
      if (d.type === 'x' || d.type === 'g' || !terms.length) continue;
      const v = cut(terms);
      v.flat += most(f, 'soul') * SOULS;
      // Hiệu ứng sau khi dùng chiêu cần đánh trúng. Tách phần có thể mất vì trượt đòn
      // khỏi phần được hút máu, không cộng thêm sát thương. Tối đa một lần mỗi đòn đánh.
      const carried = when === 'b' ? d.times * Math.min(n, swings) * last : 0;
      hurt(v, d.times * n * last, d.type, {swing: swing(when), basic: swing(when), carried, dot: when === 's'});
      if (!single && procs && swing(when)) hurt(v, d.times * procs * (when === 'a' ? echo : 1 / Number(when)) * last, d.type, {basic: true});
    }
    if (x.kept('heal', i)) for (const e of f.effects.heal ?? []) if (e.when.length && e.when[0] !== 'low') mend(cut(e.terms), times[e.when[0]] ?? 0, e.when[0] === 'a');
  });
  return {
    // Chỉ phần vật lý của đòn đánh cơ bản có thể là đòn chí mạng.
    spellHits, critleech: most(passive, 'critleech') / 100, hitvamp, basic: x.ad * (1 + crit * big) * swings * amp,
    rows: [...rows.values()], heals, shield, magic, recover, self, during, critical: x.ad * crit * (1 + big) * swings * amp, vamp: pct('vamp') / 100 + fromKit('vamp') + fromKit('zonevamp'), steal: pct('lifesteal') / 100, physical: fromKit('physvamp') + kit.reduce((s, k) => s + (k.f.has.has('vampmiss') ? missing(k.f) * most(k.f, 'vampmiss') / 100 : 0), 0), giant: pct('giant') / 100, giantcap: x.sum('giantcap'),
    armor: (1 - Math.min(0.5, pct('shred') / 100 * 0.8)) * x.penLeft('pen'), mr: (1 - Math.min(0.5, pct('mshred') / 100 * 0.8)) * x.penLeft('mpen'), flat: x.sum('flatpen'), mflat: x.sum('flatmpen'), magicAmp: magicExposure(x),
  };
}

/** Sát thương `x` gây lên `y` trong một lượt giao tranh sau khi trừ giáp và kháng phép, và lượng máu `x` tự hồi được từ đó. */
export function strike(core, x, y) {
  // Nội suy theo máu cộng thêm của tướng địch. Nếu chỉ có tổng máu của mục tiêu mẫu, không đoán phần cộng thêm.
  const o = x.force ??= force(core, x), out = {p: 0, m: 0, t: 0, hits: 0, carried: 0, heal: 0, held: o.heals.held + o.heals.heldPart * y.hp}, less = Math.max(0, 1 - y.sum('weaken') / 100), amp = 1 + (o.giantcap > 0 ? o.giant * Math.min(1, Math.max(0, y.bhp ?? 0) / o.giantcap) : 0);
  const taken = {p: 100 / (100 + Math.max(0, y.armor * o.armor - o.flat)), m: o.magicAmp * 100 / (100 + Math.max(0, y.mr * o.mr - o.mflat)), t: 1}, block = 1 - y.sum('drattack') / 100, blockedCrit = o.critical * y.sum('drcrit') / 100;
  for (const r of o.rows) {
    // Chỉ phần vật lý của chính đòn chí mạng bị giảm, kể cả khi dòng này còn có sát thương kèm theo đòn đánh.
    const blocked = r.k === 'p' && r.basic && r.swing && !r.low ? blockedCrit : 0;
    const raw = r.flat + r.part * y.hp, extra = r.low && raw < r.low ? r.low - raw : 0;
    const by = taken[r.k] * amp * (r.feared && y.recentlyFeared ? r.feared : 1) * (r.basic ? block : 1) * (r.swing ? less : 1), v = (raw + extra - blocked) * by;
    out[r.k] += v;
    if (!r.outer || y.outer !== false) out.heal += (r.leechFlat + r.leechPart * y.hp + (extra ? extra * r.leech : 0)) * by;
    if (r.basic) out.hits += v;
    if (r.carriedFlat || r.carriedPart) out.carried += (r.carriedFlat + r.carriedPart * y.hp) * by;
  }
  if (o.critleech || o.hitvamp) out.heal += ((o.critical - blockedCrit) * o.critleech + (o.basic - blockedCrit) * o.hitvamp) * taken.p * block * less * amp;
  out.heal += o.heals.flat + o.heals.part * y.hp + (o.heals.swingFlat + o.heals.swingPart * y.hp) * less + (out.p + out.m + out.t) * o.vamp + out.hits * o.steal + out.p * o.physical;
  out.heal *= o.self; out.held *= o.self;
  return out;
}

/** Sát thương mỗi giây `x` gây lên một mục tiêu lớn đứng yên (`armor`, `mr`) khi đánh liên tục. Khi chưa có trần hoặc chưa biết máu thực, dùng máu mục tiêu mẫu như trước. */
const LONG = 30, BODY = 3000;
export function grind(core, x, {armor, mr, hp = BODY}) {
  const o = x.long ??= force(core, x, LONG), taken = {p: 100 / (100 + Math.max(0, armor * o.armor - o.flat)), m: 100 / (100 + Math.max(0, mr * o.mr - o.mflat)), t: 1};
  return o.rows.reduce((s, r) => {
    const amount = r.flat + r.part * (r.cap ? hp : BODY);
    return s + Math.min(r.cap ?? Infinity, Math.max(r.low ?? 0, amount)) * taken[r.k];
  }, 0) / LONG;
}

/** Có một trong những hiệu ứng này thì tướng đánh gần tới được tận nơi mục tiêu đang đứng. */
const DIVES = ['dash', 'blink', 'invis', 'unstoppable', 'untouchable'];
const DUMMY = {hp: 3000, armor: 90, mr: 70, sum: () => 0};
const received = u => 1 + u.sum('healin') / 100;
// Vọng Âm có thể đến một đồng đội khác ít máu hơn. Ước lượng một nửa tới đúng người đang cần giúp.
export const aidBonus = (u, word) => u.sum(word, true) * 0.5;
/** Máu và lá chắn một tướng tạo ra trong một lượt giao tranh cho mình và cho đồng đội. */
function mending(core, u) {
  // Cả lá chắn nội tại lẫn lá chắn từ chiêu đều cản sát thương. Chỉ chia phần cho đội từ đúng chiêu trao được lá chắn.
  const kit = kitOf(core, u.name), boost = 1 + u.sum('healout') / 100, withAid = w => boost + aidBonus(u, w) / 100;
  let shield = 0, aid = 0, mend = 0, separate = 0;
  for (const k of kit) {
    const {f} = k, casts = rhythm(k, u.sum('haste')).casts * (k.key === 'R' ? 1 + u.sum('ampult') / 100 : 1);
    const total = w => (f.effects[w] ?? []).reduce((s, e) => s + worth(u, e.terms, u) * casts, 0);
    const block = total('shield'), shared = f.has.has('ally') ? block * 0.5 : 0, other = total('mend') * withAid('mend');
    shield += (block - shared) * boost;
    aid += shared * withAid('shield');
    mend += other;
    // Nếu máu tự hồi đã tính ở strike thì phần hồi cho đồng đội không dùng lại cho chính mình.
    if (f.effects.heal) separate += other;
  }
  const {heal, p, m, t} = strike(core, u, DUMMY);
  return {heal, received: received(u), force: p + m + t, dives: u.near && kit.some(k => DIVES.some(w => k.f.has.has(w))), mend, separate, shield, aid};
}

/** Phần máu và lá chắn thật sự cản được mình: của bản thân tướng đó, và của đồng đội dồn cho đúng người đang bị đánh. */
const OWN = 0.7, HELP = 0.6;
/** Một tướng địch ở một đường, tính sẵn những gì không phụ thuộc vào trang bị của mình. */
const foeOf = (core, name, lane) => once(core, `foe ${name} ${lane}`, () => {
  const b = usualOf(core, name, lane), u = unit(core, name, b ? [...b.runes, b.boots, ...b.items.slice(0, 3)] : []);
  return {core, name, id: `${name} ${lane}${moved(core, name, lane) ? ' mới' : ''}`, u, ...mending(core, u), bulk: u.hp * (1 + (u.armor + u.mr) / 200), locks: locksOf(core, name)};
});
/** Một đội địch: ai hồi máu cho ai, và những chiêu khống chế, nặng nhất đứng trước. `seen`: địch của trận này; đường khác là tướng của ngày thường. */
export const teamOf = (core, me, enemies, seen = {}) => once(core, `team ${known(core, me)} ${LANES.map(l => `${enemies[l]}${seen[l] ? '' : '~'}`).join()}`, () => {
  const foes = LANES.filter(l => known(core, enemies[l])).map(l => foeOf(seen[l] && moved(core, enemies[l], l) ? core : yard(core), enemies[l], l)), help = k => foes.reduce((s, f) => s + f[k], 0) * HELP, mend = help('mend'), aid = help('aid');
  // Địch càng bền thì giao tranh càng dài: khả năng sống lâu vẫn có ích.
  // Phần sát thương tới từ những tướng áp sát được: chúng dồn vào một người trong vài giây, nên lá chắn tức thời và ngưng đọng đáng giá hơn.
  const rush = foes.reduce((s, f) => s + (f.dives ? f.force : 0), 0) / foes.reduce((s, f) => s + f.force, 0);
  return {foes, rush, healed: foes.map(f => f.received * (f.heal * OWN + (mend - f.separate * HELP))), shielded: foes.map(f => f.received * (f.shield * OWN + aid)), locks: known(core, me) ? foes.flatMap(f => f.locks).sort((a, b) => b.w - a.w) : [], length: 14 * Math.sqrt(mean(foes.map(f => f.bulk)) / 4500)};
});

// Các nguồn cùng hiệu ứng không cộng dồn. Trong một lượt giao tranh, dùng mức mạnh nhất đủ điều kiện.
/** Cường độ khi trúng và mức cắt trung bình trong T giây. Ước lượng các lần trúng rải độc lập:
 *  Không truyền core thì giữ mức tối đa của món. Với core, một lần trúng chỉ phủ được tối đa thời gian của hiệu ứng, các lần sau có thể chồng lên lần trước.
 *  Giáp Gai có thể kích hoạt cả khi chịu đòn. Không biết ai đánh người mặc, chỉ tính các đòn người mặc gây ra. */
export function wounds(u, core, overlap = 1) {
  let best = 0;
  u.fx.forEach((f, i) => {
    if (!f.effects.grievous || !u.kept('grievous', i)) return;
    const span = f.effects.grievous[0].for, amount = most(f, 'grievous');
    const type = f.has.has('magichit') ? 'm' : f.has.has('physhit') ? 'p' : f.has.has('tradehit') ? 'all' : null;
    let active = 1;
    if (f.has.has('aimed')) active = BURN;
    else if (core && span) {
      const portion = Math.min(1, mid(span) / T);
      if (type) {
        const rows = (u.force ??= force(core, u)).rows;
        const hits = rows.reduce((s, r) => s + (type === 'all' || r.k === type ? r.hits : 0), 0);
        active = overlap * (1 - (1 - portion) ** hits);
      } else active = portion;
    }
    best = Math.max(best, amount * active);
  });
  return best;
}
/** Đồng đội hưởng đúng hiệu ứng mình đã kích hoạt. Không lấy đòn của người nhận để làm mới. */
export function sharedWound(core, u, overlap) {
  const amount = wounds(u);
  return amount ? `grievous${amount}x${T * wounds(u, core, overlap) / amount}` : null;
}
export function shieldCut(core, u) {
  let best = 0;
  u.fx.forEach((f, i) => {
    if (!f.effects.antishield || !u.kept('antishield', i)) return;
    const cut = (word, cap) => Math.min(f.effects[cap] ? u.num(f.effects[cap][0].terms[0]) : 100, worth(u, f.effects[word][0].terms, u));
    const single = cut('antishield', 'shieldcap');
    if (!f.effects.groupcut) { best = Math.max(best, single); return; }
    // Đinh Ba chỉ kích hoạt bằng sát thương chiêu. Ước lượng theo số lần trúng của từng loại chiêu.
    let hits = 0, wide = 0;
    for (const k of kitOf(core, u.name)) if (k.key !== 'P' && k.f.damage.length) {
      const n = rhythm(k, u.sum('haste')).casts * chance(k.f);
      hits += n;
      if (k.f.has.has('group')) wide += n;
    }
    if (hits) best = Math.max(best, single + (cut('groupcut', 'groupcap') - single) * wide / hits);
  });
  return best;
}

/** Những gì giúp `u` sống lâu hơn và thoát khống chế, trước khi biết gặp đội nào. */
function safety(core, u) {
  const has = w => u.fx.some((f, i) => f.has.has(w) && u.kept(w, i)), when = (...ok) => w => u.fx.reduce((s, f, i) => s + (u.kept(w, i) ? (f.effects[w] ?? []).filter(e => !e.percent && ok.includes(e.when[0])).reduce((a, e) => a + worth(u, e.terms, u), 0) : 0), 0);
  // Lá chắn tự bật lúc sắp gục cũng tính là máu có thêm.
  const steady = when(undefined), late = when(undefined, 'low'), gain = received(u), cut = wounds(u) / 100, spells = u.force ??= force(core, u);
  const charged = u.fx.find((f, i) => f.effects.spellstack && u.kept('mr', i));
  const added = charged?.effects.mr?.find(e => e.when.includes('full'));
  const spellGuard = added && !u.stacked && charged.effects.spellstack[0].for ? {mr: worth(u, added.terms, u) * (1 + u.sum('mr', true) / 100), count: most(charged, 'spellstack'), duration: mid(charged.effects.spellstack[0].for)} : null;
  return {
    spellGuard, stay: u.fx.reduce((s, f, i) => s * (1 - (u.kept('ten', i) ? (f.effects.ten ?? []).filter(e => !e.when.length).reduce((a, e) => a + u.num(e.terms[0]), 0) : 0) / 100), 1),
    cleanse: has('cleanse'), purges: Math.max(1, steady('cleanse')), guard: has('guard'), stasis: has('stasis'), revive: revival(u, {lethal: true, ready: true}), gain, solid: u.hp + steady('block') + gain * (late('shield') + steady('heal') + OWN * spells.shield), magic: gain * (late('mshield') + OWN * spells.magic), aegis: gain * steady('aegis'),
    cut, activeCut: cut ? wounds(u, core) / 100 : 0, leak: shieldCut(core, u) / 100, tame: u.sum('weakall') / 100 * 0.9, spread: (1 - u.sum('delay') / 100 * 0.6) * (1 - spells.during),
  };
}

/** Kỳ vọng thời gian gỡ được nếu dùng đúng vào hiệu ứng nặng nhất đã trúng. */
function longest(list, focus) {
  return list.sort((a, b) => b - a).reduce((sum, w, i) => sum + w * focus * (1 - focus) ** i, 0);
}

// Nếu có cả chiêu và trang bị thì dùng vào hai lần trúng khác nhau.
// Trước mỗi hiệu ứng, xác suất còn lượt bằng xác suất đã trúng ít hơn số lượt đang có.
export function cleansedTime(list, focus, uses) {
  if (!list.length || !Number.isSafeInteger(uses) || uses < 1) return 0;
  if (uses === 1) return longest(list, focus);
  const count = Math.min(list.length, uses), chance = Array(count).fill(0);
  chance[0] = 1;
  let total = 0;
  for (const w of list.sort((a, b) => b - a)) {
    total += w * focus * chance.reduce((s, p) => s + p, 0);
    for (let i = count - 1; i >= 0; i--) chance[i] += focus * ((chance[i - 1] ?? 0) - chance[i]);
  }
  return total;
}

/** Tình huống món đang sẵn sàng. Trận phải kéo dài qua cả thời điểm gục và thời gian nằm chờ.
 *  Chưa có chuỗi đòn sau hồi sinh nên giữ tốc độ mất máu của lần đầu. */
export const afterRevival = (revive, live, length, rate) => revive && rate > 0 ? Math.max(0, Math.min(length - live - revive.delay, revive.hp / rate)) : 0;

/** Mình làm được bao nhiêu việc trước khi gục: `pace` là phần máu địch hạ được mỗi giây, `real` là số giây còn đánh được. */
export function effort(core, u, team, front, focus = FOCUS) {
  // Hàm này chạy hàng chục nghìn lần mỗi trận nên cộng bằng vòng lặp, và phần chỉ phụ thuộc vào đội địch thì tính một lần (`frame`).
  const {foes, healed, shielded, locks, length, rush} = team, own = u.safety ??= safety(core, u), {aim, sum, held, firm} = frame(team, u.near && !front, focus), count = foes.length, met = new Array(count);
  // Ước lượng thời gian tích đủ từ số chiêu gây sát thương trúng mình, cùng mức tập trung với sát thương.
  // Mỗi lần tung chiêu tính một lần. Ảnh chưa cho biết một chiêu nhiều lượt có tích nhiều lần hay không.
  const guard = own.spellGuard;
  const wait = guard ? T * guard.count / (foes.reduce((s, f) => s + f.u.force.spellHits, 0) * focus) : T;
  const active = guard && wait <= guard.duration ? Math.max(0, 1 - wait / T) : 0;
  let total = 0, magic = 0, heal = 0;
  for (let i = 0; i < count; i++) {
    const f = foes[i], m = u.met.get(f.id) ?? u.met.set(f.id, [strike(f.core, f.u, u), strike(core, u, f.u)]).get(f.id), [o, d] = met[i] = m;
    let taken = o.m;
    if (active && taken) {
      const left = v => 100 + Math.max(0, v * f.u.force.mr - f.u.force.mflat);
      taken *= 1 - active + active * left(u.mr) / left(u.mr + guard.mr);
    }
    total += o.p + taken + o.t; magic += taken; heal += (d.heal - d.held * held) * aim[i] / sum;
  }
  total ||= 1; magic /= total;
  // Địch chỉ dồn vào mình một phần chiêu, nhưng đã trúng một khống chế thì các chiêu sau dễ trúng hơn (`chain`).
  // Kháng hiệu ứng làm đổi thứ tự nặng nhẹ. Chặn chiêu tránh cả hất tung, còn giải khống chế
  // chỉ gỡ phần vượt quá thời gian hất tung. Xếp theo phần thực sự gỡ được trước khi tính xác suất.
  const loose = own.cleanse ? [] : null, full = own.guard ? [] : null;
  let all = 0;
  for (let i = 0; i < locks.length; i++) {
    const w = Math.max(firm[i], locks[i].w * own.stay);
    all += w;
    if (full) full.push(w);
    if (loose && w > firm[i]) loose.push(w - firm[i]);
  }
  const chain = 1 - Math.min(0.6, all * (1 - focus) * 0.5 / length), stuck = Math.max(0, all * focus - (loose ? cleansedTime(loose, focus, own.purges) * 0.8 : 0) - (full ? longest(full, focus) * 0.5 : 0)) / chain;
  // Kiệt Sức làm một tướng địch yếu đi trong vài giây: có ích khi người gây nhiều sát thương áp sát được, và địch càng nhiều người như thế thì càng dễ có lúc dùng.
  let top = 0;
  if (own.tame) for (let i = 0; i < count; i++) if (foes[i].dives) { const [o] = met[i]; top = Math.max(top, (o.p + o.m + o.t) / total); }
  const tame = own.tame * top * (0.5 + rush), rate = total * focus / T * own.spread * (1 - tame);
  heal += rate * T * (u.force?.recover ?? 0);
  const pool = own.solid + own.magic * Math.min(1, magic * 1.2) + own.aegis * (0.3 + 1.4 * rush) + Math.min(heal * own.gain, u.hp * 0.8);
  // Mốc 1,2 giây cũ là ước lượng trần thời gian đánh thêm khi chưa biết đội còn ở vị trí hồi sinh hay không.
  const live = pool / rate, up = length * (1 - Math.exp(-live / (length * 0.65))) + (own.stasis ? u.near ? 1 : 0.4 + 2.4 * rush : 0) + Math.min(1.2, afterRevival(own.revive, live, length, rate)), act = up - stuck - (u.near ? 1 : 0.3), real = act > 1 ? act : Math.exp(act - 1);
  let pace = 0;
  for (let i = 0; i < count; i++) {
    const d = met[i][1], dealt = d.p + d.m + d.t;
    const actualHeal = healed[i] + foes[i].received * OWN * dealt * (foes[i].u.force?.recover ?? 0);
    pace += aim[i] / sum * dealt / T / (foes[i].u.hp + actualHeal * (1 - own.activeCut) + shielded[i] * (1 - own.leak));
  }
  return {pace, real};
}
/** Phần chỉ phụ thuộc vào đội địch: ai dễ bị nhắm tới (`aim`), chiêu nào không giải được, và khả năng một lần hồi máu phải đứng yên bị cắt ngang. */
function frame(team, close, focus) {
  const key = `${close}${focus}`, seen = team.frames ??= {};
  if (seen[key]) return seen[key];
  const aim = team.foes.map(f => f.bulk ** (close ? -0.8 : -0.3));
  // Máu hồi trong lúc đứng vận sẽ mất khi bị khống chế: càng nhiều tướng địch có khống chế thì càng khó vận trọn vẹn.
  return seen[key] = {aim, sum: aim.reduce((a, b) => a + b, 0), held: 1 - (1 - focus) ** new Set(team.locks.map(l => l.who)).size, firm: team.locks.map(fixedLock)};
}
/** Hai phần trên gộp theo thang log, để phần chênh của các món cộng được với nhau. Tướng đỡ đòn sống lâu quan trọng hơn gây sát thương. */
export const score = ({pace, real}, front) => Math.log(pace) * (front ? 0.35 : 0.8) + Math.log(real);

/** Những đội địch hay gặp, theo tỉ lệ được chọn ở từng đường. Cùng một dữ liệu thì luôn ra cùng những đội này. */
export const usualTeams = (core, me) => once(core, `usual ${me}`, () => Array.from({length: REFS}, (_, i) => {
  const used = new Set([me]), team = {};
  LANES.forEach((lane, n) => {
    const rows = Object.entries(core.meta.lanes[lane]).filter(([name]) => known(core, name) && core.builds[name]?.[lane] && !used.has(name)), all = rows.reduce((s, [, r]) => s + r[1], 0);
    if (!all) return;
    let left = ((i * [1, 2, 4, 7, 8][n] + n * 3) % REFS + 0.5) / REFS * all;
    team[lane] = (rows.find(([, r]) => (left -= r[1]) <= 0) ?? rows[0])[0];
    used.add(team[lane]);
  });
  return team;
}).filter(team => LANES.every(l => team[l])));

/** Bù chỗ còn trống ở đội địch bằng người thường gặp ở đúng đường đó. Giữ những ô mẫu còn hợp lệ trước
 *  để một tướng đi được nhiều đường không chiếm hai chỗ. Hết người để bù thì để trống. */
export function fillTeam(teams, i, foes, skip, core) {
  const out = {...foes}, used = new Set([...Object.values(foes), ...skip]);
  for (const lane of LANES) if (!out[lane] && teams[i][lane] && !used.has(teams[i][lane])) {
    out[lane] = teams[i][lane];
    used.add(out[lane]);
  }
  for (const lane of LANES) if (!out[lane]) {
    for (let k = 1; k < teams.length; k++) {
      const name = teams[(i + k) % teams.length][lane];
      if (name && !used.has(name)) { out[lane] = name; used.add(name); break; }
    }
    // Một bảng quá lệch có thể chỉ sinh ra một người mỗi đường trong cả 61 đội.
    // Hết người trong mẫu thì xét những tướng còn tỉ lệ chọn dương ở đường đó.
    if (!out[lane] && core) {
      const rest = Object.entries(core.meta.lanes[lane]).filter(([n, r]) => r[1] > 0 && known(core, n) && core.builds[n]?.[lane] && !used.has(n));
      const [name] = rest.sort((a, b) => b[1][1] - a[1][1])[0] ?? [];
      if (name) { out[lane] = name; used.add(name); }
    }
  }
  return out;
}
