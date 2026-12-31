// Một tướng làm được bao nhiêu việc trong giao tranh trước một đội địch: gây sát thương nhanh tới đâu, và còn đánh được bao lâu.
// Lên đồ (gear.js) và chọn người để giúp (aid.js) đều so các trận bằng phép tính này.
import {once, known, kitOf, most, mid, perHit, speedBonus, unit, worth, usualOf, moved, yard, rhythm, activeStats, FIGHT, coefficient, critScale, sameTrigger, revival} from './unit.js';
import {locksOf} from './fight.js';
import {control, freedBy, residualAtUse, durationLeft, readyPurges, armorShield, purifySelf, immuneShare, afterCleanse, fixedControl} from './defense.js';
import {hasteFor, sharedCarve} from './attack-items.js';
import {energyProcs, dashEvent} from './mobility.js';
import {ashTotal} from './components.js';
import {itemProtection, shieldRate} from './item-debuffs.js';
import {combatBonus, averageShred, targetedMagic} from './magic-items.js';
import {fighterEffect} from './fighter-items.js';
import {attackWindow, criticalEvent} from './critical-items.js';

export const mean = l => l.reduce((a, b) => a + b, 0) / l.length;
export const LANES = ['baron', 'jungle', 'mid', 'dragon', 'support'];
const T = FIGHT, FOCUS = 0.28, BURN = 0.2, REFS = 61, SOULS = 5;
// BURN là phần giao tranh được lợi từ Thiêu Đốt, chỉ giảm hồi máu của một người trong vài giây.
// REFS là số đội trong một trận bình thường. Ít hơn thì kết luận lệch theo bảng tỉ lệ thắng: với 15 hay 31 đội, đổi bảng làm khoảng 240 trên 1.361 bộ trang bị đổi theo; với 61 đội thì khoảng 110.
// SOULS là số linh hồn của Thu Thập Hắc Ám ở giữa trận. Đây là số ước lượng, chưa có nguồn.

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
  // Tách sát thương chí mạng ra khỏi sát thương kèm theo đòn đánh.
  // Cùng mức máu đã mất với các công thức theo máu. Chỉ tính khi biết mốc đạt tối đa.
  const missing = f => f.has.has('capmiss') ? Math.min(1, HP.miss * 100 / most(f, 'capmiss')) : 0;
  const pct = w => x.sum(w) + x.sum(w, true), kit = kitOf(core, x.name).map(k => ({...k, ...rhythm(k, hasteFor(x, k.key), time), miss: k.f.has.has('asmiss') ? missing(k.f) * most(k.f, 'asmiss') : 0}));
  const passive = kit[0].f, rounds = most(passive, 'lastcrit');
  const crit = rounds ? x.crit + (1 - x.crit) / rounds : x.crit;
  const combat = still ? null : combatBonus(x, time);
  // Chỉ tăng dần trong giao tranh tướng. Có mốc đủ tầng thì unit đã cấp hút máu.
  const rampVamp = x.state?.combatSeconds == null ? combat?.vamp ?? 0 : 0;
  const big = x.critMultiplier * ((most(passive, 'critpower') || 100) / 100) - 1, amp = 1 + (pct('amp') * 0.8 + (combat?.amp ?? 0)) / 100;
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
  const attempts = (rounds && passive.effects.reload ? rounds / ((rounds - 1) / speed + most(passive, 'reload')) : speed) * Math.max(0, time - busy) * (still ? 0.9 : x.near ? 0.7 : 0.8);
  const {swings, basic, critical, pure} = attackWindow(x, speed, attempts, time, crit, 1 + big, !still);
  const casts = kit.reduce((s, k) => s + (k.key === 'P' ? 0 : k.casts), 0), rows = new Map(), heals = {flat: 0, part: 0, swingFlat: 0, swingPart: 0, held: 0, heldPart: 0};
  // Tách một công thức thành phần cố định và phần theo máu mục tiêu.
  const focus = 1 + x.sum('focus') / 100;
  const ultimate = pct('ampult'), wide = pct('ampwide'), boostHeal = 1 + x.sum('healout') / 100;
  let shield = 0, magic = 0;
  const boost = {Q: 1 + pct('ampabil') / 100 * 0.8, R: 1 + (wide && kit.at(-1).f.has.has('group') ? wide : ultimate) / 100};
  boost.W = boost.E = boost.Q;
  const cut = terms => ({flat: worth(x, terms.filter(t => !HP[t.unit]), x), part: terms.reduce((s, t) => s + (HP[t.unit] ? coefficient(x, t) / 100 * HP[t.unit] : 0), 0)});
  // Mốc dưới và trần trên quái chỉ áp dụng cho chính lượt trúng đó. Giữ thành dòng riêng
  // tới khi biết máu của mục tiêu. Không chặn cả sát thương của các chiêu cùng loại.
  const hurt = ({flat, part, low = 0, cap = 0, current = false, finisher = 0, feared = 0, outer = false, ability = false, itemMax = false}, n, type, {swing = false, basic = false, carried = 0, leech = 0, dot = false, attack = false} = {}) => {
    const k = type === 'a' ? x.phys ? 'p' : 'm' : type === 'x' ? 't' : type, id = low || cap || current || finisher || feared || outer || itemMax ? rows.size : `${k}${swing}${basic}${ability}`;
    if (!rows.has(id)) rows.set(id, {k, swing, basic, ability, itemMax, hits: 0, flat: 0, part: 0, carriedFlat: 0, carriedPart: 0, leechFlat: 0, leechPart: 0});
    const r = rows.get(id);
    if (flat > 0 || part > 0) r.hits += n;
    if (carried) { r.carriedFlat += flat * carried * amp; r.carriedPart += part * carried * amp; }
    if (!dot) leech += direct;
    if (attack) r.attack = true;
    if (current) { r.current = true; r.leech = leech; }
    if (finisher) { r.finisher = finisher; r.leech = leech; }
    if (low) { r.low = low * n * amp; r.leech = leech; if (carried) r.carriedLow = low * carried * amp; }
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
  let recover = 0, during = 0, hitvamp = 0, directHits = 0, enhanced = 0, magicHits = 0, enchanted = 0;
  hurt({flat: basic, part: 0}, swings, 'p', {swing: true, basic: true, attack: true});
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
    const up = focus * (boost[key] ?? 1) * critScale(x, f, 1 + big) * (still && f.effects.monsters ? most(f, 'monsters') / 100 : 1);
    const empowered = f.effects.next ? Math.min(swings, n * most(f, 'next')) : 0;
    let spell = false, next = false, magicSpell = false, magicNext = false;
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
      // Một lần kích hoạt dù có nhiều thành phần. n: là đòn kế tiếp, s: là chiêu theo giây.
      // Không suy số lần tích từ số nhịp đốt, không dùng đòn thường kèm sát thương trang bị.
      const cast = key !== 'P' && (!when || when === 's'), attack = when === 'n' || when === 'a' && empowered;
      if (flat > 0 || part > 0 || low > 0) {
        if (cast) { spell = true; if (d.type === 'm') magicSpell = true; }
        if (attack) { next = true; if (d.type === 'm') magicNext = true; }
      }
      const ability = cast ? f.effects.cancrit && crit > 0 ? 'critical' : 'spell' : attack ? 'empowered' : false;
      const v = {ability, flat: flat * up, part: part * up, low, cap: ceiling, outer: f.has.has('outer'), feared: f.effects.feared ? most(f, 'feared') / 100 : 0};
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
    if (spell) directHits += n * (still ? 1 : chance(f));
    if (next) enhanced += empowered || n;
    if (magicSpell) magicHits += n * (still ? 1 : chance(f));
    if (magicNext) enchanted += Math.min(swings, empowered || n);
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
  // Tách đòn đánh khỏi lần lặp hiệu ứng. Chỉ đòn sau khi đủ cộng dồn mới tham gia chu kỳ.
  // Với lịch tung chiêu chưa biết, giới hạn theo số lần dùng, đòn có thể mang hiệu ứng và hồi của từng món.
  const bladeCount = f => Math.min(casts, swings + procs, f.cd ? Math.ceil(time / mid(f.cd)) : Infinity);
  let repeated = 0;
  x.fx.forEach((f, i) => {
    const extra = core.shop?.effects?.[x.parts[i]]?.onHitRepeat;
    if (extra && x.kept('plain', i)) repeated += extra * bladeCount(f);
    if (!f.effects.repeatattack || !x.kept('onhit', i)) return;
    const start = Math.max(0, most(f, 'rage') - (x.state?.rage ?? 0));
    repeated += most(f, 'onhit') * Math.max(0, swings - start) / most(f, 'repeatattack');
  });
  magicHits += enchanted;
  const eligible = directHits + Math.min(swings, enhanced);
  let curse = 0, orb = null, marks = null;
  x.fx.forEach((f, i) => {
    if (f.effects.shredcap && !still && x.kept('mshred', i)) curse = averageShred(f, magicHits, time);
    if (f.effects.orb && !still && x.kept('critspell', i)) orb = {below: most(f, 'orb') / 100, extra: most(f, 'critspell') / 100};
    if (f.effects.squall || f.effects.hatefog || f.effects.hypershot) {
      if (!still) {
        const mark = targetedMagic(core, x, i, time);
        if (mark) (marks ??= []).push(mark);
      }
      return;
    }
    const cd = f.cd ? mid(f.cd) : 60, times = {a: swings + repeated, s: time * (x.near ? 0.7 : 0.3), o: Math.min(1 + Math.floor(time / cd), f.has.has('threeatk') ? swings / 3 : Infinity), b: bladeCount(f), u: 0.7, c: Math.min(4, casts) * 0.6}, swing = when => when === 'a' || Number(when) > 0;
    if (f.effects.firstcrit || still && f.effects.championsonly) return;
    // Một đòn sau mỗi chu kỳ. Chưa biết mốc ra đòn nên chỉ tính trần số lần có thể kích.
    if (f.effects.cleave) {
      const attacks = swings + fired;
      times.o = attacks ? Math.min(attacks, Math.ceil(time / cd)) * (swings + procs) / attacks : 0;
    }
    if (f.effects.energized) times.o = energyProcs(f, x.state?.energy, swings);
    if ((f.effects.shots || f.effects.stride) && x.state?.dashItem != null) {
      const hit = dashEvent(core, x, x.state.dashItem);
      if (hit && x.kept('plain', i) && (still ? ['monster', 'epic'].includes(hit.target) : hit.target === 'champion')) {
        hurt({flat: hit.physical ?? hit.magic, part: 0}, 1, hit.physical != null ? 'p' : 'm');
      }
      return;
    }
    // Luden chỉ tính phần chính khi chưa biết số đích thực sự trúng.
    if (f.effects.echo) times.o = x.state?.echoReady === false ? 0 : Math.min(eligible, Math.ceil(time / cd));
    const burn = f.effects.blackfire || f.effects.torment;
    if (burn) times.c = sustained(f.effects.blackfire ? directHits : eligible, f.over, time);
    if (f.effects.nightstrike && x.state?.nightstrike !== undefined) {
      const hit = criticalEvent(core, x, x.parts[i], x.state.nightstrike);
      if (hit?.physical && x.kept('plain', i)) hurt({flat: hit.physical, part: 0}, 1, 'p');
      return;
    }
    if (f.effects.pulse) times.o = Math.floor(time / most(f, 'pulse')) * (x.near ? 0.7 : 0.3);
    if (f.effects.defy && Number.isFinite(x.state?.damagedThenDied) && x.state.damagedThenDied >= 0 && x.state.damagedThenDied <= most(f, 'defy')) times.k = 1;
    // Chưa có diễn biến cụ thể thì giữ một lần kích hoạt tiềm năng như với đòn đánh đã tích đủ đà.
    if (f.effects.eitherlock) {
      const temporary = f.effects.armor?.find(e => e.when[0] === 'o');
      times.o = !x.state?.controlEvent || (temporary && x.enabled(f, temporary, 'armor')) ? 1 : 0;
    }
    if (f.effects.momentum && x.state?.momentum != null) times.o = x.momentum(f);
    // Một chiêu trúng nhiều lần chỉ kích một lần lên cùng tướng, không kích lên mục tiêu lớn.
    const rule = core.shop?.effects?.[x.parts[i]], single = rule?.perTargetPerUse;
    // Tro Tàn lưu tổng, không nhân thêm thời lượng như Đuốc và Liandry.
    if (rule?.trigger === 'damagingAbility' && rule.magicAt72 != null && f.over && x.kept('plain', i)) {
      const total = ashTotal(rule, still);
      if (total > 0 && directHits > 0) hurt({flat: total, part: 0}, sustained(directHits, f.over, time), 'm', {dot: true});
    }
    if (single) {
      if (still) return;
      times.c = spellHits * single;
      times.a = swings * single;
    }
    const name = x.parts[i], seen = x.state?.fighter?.[name];
    if (seen !== undefined && f.damage.length) {
      const result = fighterEffect(x, name, seen);
      // Đánh trúng lính không đồng nghĩa với đánh trúng tướng hoặc quái.
      const matches = t => (seen.selected == null || t.id === seen.selected) && result.hits.includes(t.id) &&
        (still ? ['monster', 'epic'].includes(t.type) : t.type === 'champion');
      times.o = result?.active && (!result.hits || seen.targets.some(matches)) ? 1 : 0;
    }
    for (const d of f.damage) {
      const formula = still && f.effects.monsterburn ? f.effects.monsterburn[0].terms : d.terms;
      const terms = formula.filter(t => x.kept(t.unit === 'max' || t.unit === 'cur' ? 'share' : 'plain', i)), [when] = d.when, n = when ? times[when] ?? (Number(when) ? swings / Number(when) : 0) : 1;
      if (d.type === 'x' || d.type === 'g' || !terms.length) continue;
      if (f.effects.siege && !(Number.isSafeInteger(Number(when)) && Number(when) > 0)) continue;
      const v = cut(terms);
      if (when === 'b' && rule?.damageFloorBaseAD) {
        v.low = rule.damageFloorBaseAD * x.base;
        if (still) v.cap = rule.monsterCapBaseAD * x.base;
      }
      if (!x.near && f.effects.rangedhit) v.flat *= most(f, 'rangedhit') / 100;
      if (still && f.effects.arcmagic) v.flat = most(f, 'arcmagic');
      if (burn) {
        // Một đợt trúng, nhiều giây sát thương. Không suy ra số nhịp kích hoạt hiệu ứng khác.
        v.flat *= f.over;
        v.part *= f.over;
        v.itemMax = Boolean(still && v.part);
      }
      if (still && f.effects.monsters) {
        const mult = most(f, 'monsters') / 100;
        v.flat *= mult; v.part *= mult;
      }
      if (f.effects.samefoe && terms.some(t => t.unit === 'cur')) {
        v.low = most(f, 'minhit');
        v.current = true;
        if (still) v.cap = most(f, 'monstercap');
      }
      if (f.effects.finish && Number(when)) v.finisher = most(f, 'finish') - 1;
      v.flat += most(f, 'soul') * SOULS;
      // Hiệu ứng sau khi dùng chiêu cần đánh trúng. Tách phần có thể mất vì trượt đòn
      // khỏi phần được hút máu, không cộng thêm sát thương. Tối đa một lần mỗi đòn đánh.
      const carried = when === 'b' ? d.times * Math.min(n, swings) : 0;
      hurt(v, d.times * n, d.type, {swing: swing(when), basic: swing(when), carried, dot: burn || when === 's', leech: x.kept('leech', i) ? most(f, 'leech') / 100 : 0});
      if (!single && !f.effects.siege && procs && swing(when)) hurt(v, d.times * procs * (when === 'a' ? 1 : 1 / Number(when)), d.type, {basic: true});
    }
    if (f.effects.shareheal && x.state?.ultimateElapsed != null) times.u = x.enabled(f, f.effects.heal[0], 'heal') ? 1 : 0;
    if (f.effects.perchamp) return;
    if (x.kept('heal', i)) for (const e of f.effects.heal ?? []) if (e.when.length && e.when[0] !== 'low') {
      if (e.when[0] === 'b' && rule?.healTarget === 'champion') {
        if (!still) heals.blade = {floor: rule.healFloorBaseAD[x.near ? 0 : 1] * x.base, rate: cut(e.terms).part, count: times.b};
      } else mend(cut(e.terms), times[e.when[0]] ?? 0, e.when[0] === 'a');
    }
  });
  // Giáp Thiên Nhiên tích cả sát thương phép trên đòn đánh. Mỗi chiêu và đòn đánh
  // tính tối đa một lần, không suy thêm tầng từ nhiều nguồn phép trên cùng đòn.
  let magicAttacks = 0;
  for (const row of rows.values()) if (row.k === 'm' && row.swing && !row.ability) magicAttacks += row.hits;
  const magicContacts = magicHits - enchanted + Math.min(swings, Math.max(enchanted, magicAttacks));
  return {
    // Chỉ phần vật lý của đòn đánh cơ bản có thể là đòn chí mạng.
    spellHits, magicContacts, curse, orb, marks, amp, critleech: most(passive, 'critleech') / 100, hitvamp, basic: basic * swings * amp, pure,
    rows: [...rows.values()], heals, shield, magic, recover, self, during, critical: critical * amp, vamp: (pct('vamp') + rampVamp) / 100 + fromKit('vamp') + fromKit('zonevamp'), steal: pct('lifesteal') / 100, physical: fromKit('physvamp') + kit.reduce((s, k) => s + (k.f.has.has('vampmiss') ? missing(k.f) * most(k.f, 'vampmiss') / 100 : 0), 0), giant: pct('giant') / 100, giantcap: x.sum('giantcap'),
    armor: (1 - Math.min(0.5, (still ? 0 : pct('shred') / 100 * (x.state?.carve ? 1 : 0.8)))) * x.penLeft('pen'), mr: (1 - Math.min(0.5, pct('mshred') / 100 * 0.8)) * x.penLeft('mpen'), flat: x.sum('flatpen'), mflat: x.sum('flatmpen'), magicAmp: magicExposure(x),
  };
}

/** Sát thương `x` gây lên `y` trong một lượt giao tranh sau khi trừ giáp và kháng phép, và lượng máu `x` tự hồi được từ đó. */
export function strike(core, x, y) {
  // Nội suy theo máu cộng thêm của tướng địch. Nếu chỉ có tổng máu của mục tiêu mẫu, không đoán phần cộng thêm.
  const o = x.force ??= force(core, x), out = {p: 0, m: 0, t: 0, hits: 0, carried: 0, heal: 0, held: o.heals.held + o.heals.heldPart * y.hp}, less = Math.max(0, 1 - y.sum('weaken') / 100), amp = 1 + (o.giantcap > 0 ? o.giant * Math.min(1, Math.max(0, y.bhp ?? 0) / o.giantcap) : 0);
  // force được dùng lại giữa nhiều đích. Không mang các tầng của tướng A sang tướng B.
  const carved = x.state?.carve?.targetId, targetId = y.targetId ?? y.name;
  const onTarget = y.carve ? sharedCarve(y.carve, targetId) : null;
  // Lấy mức đã ghi trên đích thay cho dự phóng. Không trừ thêm lần nữa cho người cầm.
  const armor = onTarget != null ? (1 - onTarget) * x.penLeft('pen')
    : carved === undefined || carved === targetId ? o.armor : x.penLeft('pen');
  const taken = {p: 100 / (100 + Math.max(0, y.armor * armor - o.flat)), m: o.magicAmp * 100 / (100 + Math.max(0, y.mr * o.mr - o.mflat)), t: 1}, block = 1 - y.sum('drattack') / 100, blockedCrit = o.critical * y.sum('drcrit') / 100;
  // Các dòng kỹ năng tách riêng để không nhân nhầm lần nổ của trang bị khác.
  const spellMr = o.curse ? o.magicAmp * 100 / (100 + Math.max(0, y.mr * (1 - o.curse) * o.mr - o.mflat)) : taken.m;
  let marked = 1;
  const orb = o.orb && Number.isFinite(y.currentHp) && y.currentHp >= 0 && y.currentHp < y.hp * o.orb.below ? 1 + o.orb.extra : 1;
  if (o.marks) for (const effect of o.marks) if (effect.id === y.name && (effect.hp == null || effect.hp === y.hp)) {
    if (effect.amp) marked *= 1 + effect.amp;
    else {
      const mr = Math.max(0, (y.mr - (effect.flatMr ?? 0)) * o.mr - o.mflat);
      out.m += effect.magic * o.amp * amp * o.magicAmp * 100 / (100 + mr);
    }
  }
  for (const r of o.rows) {
    // Chỉ phần vật lý của chính đòn chí mạng bị giảm, kể cả khi dòng này còn có sát thương kèm theo đòn đánh.
    const blocked = r.attack ? blockedCrit : 0;
    const raw = r.flat + r.part * y.hp;
    let extra = r.low && raw < r.low ? r.low - raw : 0;
    if (r.current || r.finisher) {
      const ratio = Number.isFinite(y.currentHp) && y.hp > 0 && y.currentHp >= 0 && y.currentHp <= y.hp ? y.currentHp / y.hp : HP.cur;
      if (r.current) extra = Math.max(r.low ?? 0, r.flat + r.part * y.hp * ratio / HP.cur) - raw;
      else extra = raw * r.finisher * (1 - ratio);
    }
    const spellAmp = (r.ability === 'critical' ? 1 : orb) * (r.ability === 'empowered' ? 1 : marked);
    const factor = r.ability ? (r.k === 'm' ? spellMr : taken[r.k]) * spellAmp : taken[r.k];
    const by = factor * amp * (r.feared && y.recentlyFeared ? r.feared : 1) * (r.basic ? block : 1) * (r.swing ? less : 1), v = (raw + extra - blocked) * by;
    out[r.k] += v;
    if (!r.outer || y.outer !== false) out.heal += (r.leechFlat + r.leechPart * y.hp + (extra ? extra * r.leech : 0)) * by;
    if (r.basic) out.hits += v;
    if (r.carriedFlat || r.carriedPart || r.carriedLow) out.carried += Math.max(r.carriedLow ?? 0, r.carriedFlat + r.carriedPart * y.hp) * by;
  }
  // Phần chuẩn của Cung chỉ lấy đòn gốc trước giảm trừ. Không lặp với hiệu ứng trên đòn.
  out.t += o.pure * less;
  if (o.critleech || o.hitvamp) out.heal += ((o.critical - blockedCrit) * o.critleech + (o.basic - blockedCrit) * o.hitvamp) * taken.p * block * less * amp;
  out.heal += o.heals.flat + o.heals.part * y.hp + (o.heals.swingFlat + o.heals.swingPart * y.hp) * less + (out.p + out.m + out.t) * o.vamp + out.hits * o.steal + out.p * o.physical;
  const blade = o.heals.blade;
  if (blade) out.heal += blade.count * Math.max(blade.floor, blade.rate * y.hp);
  const healFactor = o.self * (1 + x.sum('healboost') / 100);
  out.heal *= healFactor; out.held *= healFactor;
  return out;
}

/** Sát thương mỗi giây `x` gây lên một mục tiêu lớn đứng yên (`armor`, `mr`) khi đánh liên tục. Khi chưa có trần hoặc chưa biết máu thực, dùng máu mục tiêu mẫu như trước. */
const LONG = 30, BODY = 3000;
// Phép tính trực tiếp dùng máu được cung cấp cho công thức đốt của trang bị.
// Dự báo tương đối có thể dùng cùng máu mẫu cho các hiệu ứng chưa rõ trần.
export function grind(core, x, {armor, mr, hp = BODY, estimateUncapped = false}) {
  const o = x.long ??= force(core, x, LONG), taken = {p: 100 / (100 + Math.max(0, armor * o.armor - o.flat)), m: 100 / (100 + Math.max(0, mr * o.mr - o.mflat)), t: 1};
  return o.rows.reduce((s, r) => {
    const amount = (r.flat + r.part * (r.cap || (r.itemMax && !estimateUncapped) ? hp : BODY)) * (1 + (r.finisher ?? 0) * HP.miss);
    return s + Math.min(r.cap ?? Infinity, Math.max(r.low ?? 0, amount)) * taken[r.k];
  }, o.pure) / LONG;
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
    const {f} = k, casts = rhythm(k, hasteFor(u, k.key)).casts * (k.key === 'R' ? 1 + u.sum('ampult') / 100 : 1);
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
  // Cùng trạng thái so sánh sau kích hoạt như phía người chơi trong gear.js.
  const b = usualOf(core, name, lane), u = unit(core, name, b ? [...b.runes, b.boots, ...b.items.slice(0, 3)] : [], null, {afterTrigger: true});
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
    const single = shieldRate(u, f, false);
    if (!f.effects.groupcut) { best = Math.max(best, single); return; }
    // Đinh Ba chỉ kích hoạt bằng sát thương chiêu. Ước lượng theo số lần trúng của từng loại chiêu.
    let hits = 0, wide = 0;
    for (const k of kitOf(core, u.name)) if (k.key !== 'P' && k.f.damage.length) {
      const n = rhythm(k, hasteFor(u, k.key)).casts * chance(k.f);
      hits += n;
      if (k.f.has.has('group')) wide += n;
    }
    if (hits) best = Math.max(best, single + (shieldRate(u, f, true) - single) * wide / hits);
  });
  return best;
}

/** Những gì giúp `u` sống lâu hơn và thoát khống chế, trước khi biết gặp đội nào. */
function safety(core, u) {
  const has = w => u.fx.some((f, i) => f.has.has(w) && u.kept(w, i));
  const steady = w => u.fx.reduce((s, f, i) => {
    if (!u.kept(w, i) || !f.effects[w]) return s;
    // Phép so không có trạng thái chỉ ước lượng tiềm năng một lần hồi hoặc một khiên.
    // Khi đã có sự kiện, không lấy lại trần khi thiếu máu đã mất hay chưa đủ điều kiện.
    if ((w === 'heal' || w === 'shield') && (f.effects.excess || f.effects.firstcrit || f.effects.pairwindow || f.effects.perchamp)) {
      const name = u.parts[i], seen = u.state?.fighter?.[name];
      if (seen === undefined) return s + worth(u, f.effects[w][0].terms, u);
      return s + (fighterEffect(u, name, seen)?.[w] ?? 0);
    }
    if (w === 'mshield' && f.effects.magicquiet && u.state?.magicQuiet < most(f, 'magicquiet')) return s;
    let value = 0;
    for (const e of f.effects[w]) {
      if (e.percent || (e.when.length && !(e.when[0] === 'o' && u.enabled(f, e, w)))) continue;
      value += worth(u, e.terms, u);
    }
    if (w === 'aegis' && f.effects.otheraegis && u.state?.otherAegisAgo < mid(f.effects.otheraegis[0].for)) value *= 1 - most(f, 'otheraegis') / 100;
    return s + value;
  }, 0);
  // Khi chưa có diễn biến cụ thể, so cả tiềm năng của lần kích hoạt lúc sắp gục.
  // Nếu đã biết cú đánh, chỉ tính phần thật sự bật. Máu tạm thời đã bật nằm trong u.hp.
  const potential = w => u.fx.reduce((s, f, i) => {
    if (!u.kept(w, i)) return s;
    const observed = (f.effects.lifeline && u.state?.lifeHit) || (f.effects.magiclow && u.state?.magicHit);
    if (w === 'shield' && f.effects.decay && f.effects.lifeline) {
      const seen = observed || u.state?.fighter?.[u.parts[i]];
      if (seen !== undefined) return s + (fighterEffect(u, u.parts[i], seen)?.shield ?? 0);
    }
    for (const e of f.effects[w] ?? []) if (e.when[0] === 'low' && !e.percent && (!observed || (w !== 'hp' && u.enabled(f, e, w)))) s += worth(u, e.terms, u);
    return s;
  }, 0);
  const selfMend = u.state?.purify?.self ? u.fx.reduce((s, f, i) =>
    s + (purifySelf(f, u.state.purify) && u.kept('mend', i) ? worth(u, f.effects.mend[0].terms, u) : 0), 0) * (1 + u.sum('healout') / 100) : 0;
  const late = w => steady(w) + potential(w), gain = received(u), cut = wounds(u) / 100, spells = u.force ??= force(core, u);
  const available = readyPurges(u);
  const charged = u.fx.find((f, i) => f.effects.spellstack && u.kept('mr', i));
  const added = charged?.effects.mr?.find(e => e.when.includes('full'));
  const spellGuard = added && !u.stacked && charged.effects.spellstack[0].for ? {mr: worth(u, added.terms, u) * (1 + u.sum('mr', true) / 100), count: most(charged, 'spellstack'), duration: mid(charged.effects.spellstack[0].for)} : null;
  return {
    immune: immuneShare(core, u, T),
    spellGuard, stay: durationLeft(u),
    ...available, after: available.cleanse ? afterCleanse(u, T, available.cleanse) : null,
    guard: has('guard'), stasis: has('stasis'), revive: revival(u, {lethal: true, ready: true}), gain,
    solid: u.hp + potential('hp') + steady('block') + gain * (late('shield') + late('heal') + selfMend + OWN * spells.shield + (u.state?.impair ? armorShield(core, u, u.state.impair) : 0)),
    magic: gain * (late('mshield') + OWN * spells.magic), physical: gain * steady('pshield'), aegis: gain * steady('aegis'),
    redirect: u.fx.reduce((s, f) => f.effects.redirect && !f.effects.ally ? Math.max(s, most(f, 'redirect') / 100) : s, 0),
    cut, activeCut: cut ? wounds(u, core) / 100 : 0, leak: shieldCut(core, u) / 100, tame: u.sum('weakall') / 100 * 0.9, deferred: u.sum('delay') / 100 * 0.6, spread: 1 - spells.during,
  };
}

/** Kỳ vọng thời gian gỡ được nếu dùng đúng vào hiệu ứng nặng nhất đã trúng. */
function longest(list, focus) {
  return list.sort((a, b) => b - a).reduce((sum, w, i) => sum + w * focus * (1 - focus) ** i, 0);
}

// Nếu có cả chiêu và trang bị thì dùng vào hai lần trúng khác nhau.
// Trước mỗi hiệu ứng, xác suất còn lượt bằng xác suất đã trúng ít hơn số lượt đang có.
export function cleansedTime(list, focus, uses, quickOnly = []) {
  if (!Number.isSafeInteger(uses) || uses < 1) return 0;
  if (!list.length) return quickOnly.length ? longest(quickOnly, focus) : 0;
  if (uses === 1) return longest(quickOnly.length ? list.concat(quickOnly) : list, focus);
  // Hiệu ứng riêng của Khăn/Đao chỉ dùng được một nút. Khi đã trúng một
  // hiệu ứng như vậy, số lượt còn dành cho khống chế thông thường giảm một.
  const count = Math.min(list.length + quickOnly.length, uses), chance = Array(count).fill(0);
  chance[0] = 1;
  let total = 0, unused = 1, at = 0;
  quickOnly.sort((a, b) => b - a);
  for (const w of list.sort((a, b) => b - a).concat(0)) {
    const left = chance.reduce((s, p) => s + p, 0);
    while (at < quickOnly.length && quickOnly[at] >= w) {
      total += quickOnly[at++] * focus * left * unused;
      unused *= 1 - focus;
    }
    total += w * focus * (left - chance[count - 1] * (1 - unused));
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
  const {foes, healed, shielded, locks, length, rush} = team, own = u.safety ??= safety(core, u), {aim, sum, held, firm} = frame(core, team, u.near && !front, focus), count = foes.length, met = new Array(count);
  // Ước lượng thời gian tích đủ từ những lần chịu sát thương phép, cùng mức tập trung với sát thương.
  // Mỗi lần tung chiêu tính một lần. Ảnh chưa cho biết một chiêu nhiều lượt có tích nhiều lần hay không.
  const guard = own.spellGuard;
  const wait = guard ? T * guard.count / (foes.reduce((s, f) => s + f.u.force.magicContacts, 0) * focus) : T;
  const active = guard && wait <= guard.duration ? Math.max(0, 1 - wait / T) : 0;
  let total = 0, magic = 0, physical = 0, heal = 0;
  for (let i = 0; i < count; i++) {
    const f = foes[i], m = u.met.get(f.id) ?? u.met.set(f.id, [strike(f.core, f.u, u), strike(core, u, f.u)]).get(f.id), [o, d] = met[i] = m;
    let taken = o.m;
    if (active && taken) {
      const left = v => 100 + Math.max(0, v * f.u.force.mr - f.u.force.mflat);
      taken *= 1 - active + active * left(u.mr) / left(u.mr + guard.mr);
    }
    total += o.p + taken + o.t; magic += taken; physical += o.p; heal += (d.heal - d.held * held) * aim[i] / sum;
  }
  total ||= 1; magic /= total; physical /= total;
  // Địch chỉ dồn vào mình một phần chiêu, nhưng đã trúng một khống chế thì các chiêu sau dễ trúng hơn (`chain`).
  // Kháng hiệu ứng làm đổi thứ tự nặng nhẹ. Chặn chiêu tránh cả hất tung, còn giải khống chế
  // chỉ gỡ phần vượt quá thời gian hất tung. Xếp theo phần thực sự gỡ được trước khi tính xác suất.
  const loose = own.cleanse ? [] : null, full = own.guard ? [] : null;
  const after = own.after, follow = after ? [] : null, quickOnly = own.other ? [] : undefined;
  let all = 0, delayed = 0, prevent = 0;
  for (let i = 0; i < locks.length; i++) {
    const exposed = own.immune && control(core, 'immune', locks[i].kind) ? 1 - own.immune : 1;
    const w = exposed * Math.max(firm[i], locks[i].w * own.stay);
    all += w;
    if (full) full.push(w);
    if (!loose) continue;
    const released = freedBy(core, own.cleanse, locks[i]) ? w - exposed * (locks[i].airborne ?? 0) : 0;
    const blocked = after && control(core, 'immune', locks[i].kind) ? w * after.immune : 0;
    // So đồ khi có thể canh bấm trước một chiêu chỉ định đang tới. Cùng một lượt miễn
    // và gỡ, không cộng hai lần. Không hứa phản ứng kịp ở trạng thái chưa biết.
    const early = u.state?.afterTrigger && own.cleanse === 'quicksilver' && locks[i].approach && blocked > 0 && released < w;
    const saved = early ? w : released;
    if (saved <= 0) { prevent += blocked; continue; }
    if (quickOnly && (early || !freedBy(core, own.other, locks[i]))) quickOnly.push(saved);
    else loose.push(saved);
    if (after) {
      // Khi gỡ tất cả cùng lúc, phần còn lại của một hiệu ứng đã trúng trước đó cũng hết.
      // Chỉ dùng thời gian có căn cứ, loại trừ phần trùng với hất tung.
      const d = locks[i].seconds * released / locks[i].w;
      const active = core.map?.rules?.control?.[own.cleanse]?.all ? released * residualAtUse(d, T) : 0;
      const part = active + blocked + Math.min(saved, Math.max(0, w - exposed * firm[i]), w * after.ten) * after.resist;
      follow.push(part);
      delayed += part;
    }
  }
  // Chỉ tính thêm phần về sau trên những lần trúng còn lại. Trừ trước cả lượt có
  // thể bị chặn và các lượt được gỡ, ưu tiên trừ phần lợi nhất để tránh đếm đôi.
  const reserve = own.purges + (full ? 1 : 0);
  const later = follow && follow.length > reserve ? Math.max(0, delayed * focus - cleansedTime(follow, focus, reserve)) : 0;
  // Không thể dùng khi bị hất tung. Có thể miễn cú hất tung khác sau khi đã gỡ một chiêu.
  const eligible = (loose?.length ?? 0) + (quickOnly?.length ?? 0);
  const next = !full && prevent && eligible ? prevent * focus * (1 - (1 - focus) ** eligible) : 0;
  const cleared = loose ? cleansedTime(loose, focus, own.purges, quickOnly) + later + next : 0;
  const chain = 1 - Math.min(0.6, all * (1 - focus) * 0.5 / length), stuck = Math.max(0, all * focus - cleared * 0.8 - (full ? longest(full, focus) * 0.5 : 0)) / chain;
  // Kiệt Sức làm một tướng địch yếu đi trong vài giây: có ích khi người gây nhiều sát thương áp sát được, và địch càng nhiều người như thế thì càng dễ có lúc dùng.
  let top = 0;
  if (own.tame) for (let i = 0; i < count; i++) if (foes[i].dives) { const [o] = met[i]; top = Math.max(top, (o.p + o.m + o.t) / total); }
  const tame = own.tame * top * (0.5 + rush), rate = total * focus / T * own.spread * (1 - tame)
    * (1 - (physical + magic) * own.deferred) * (1 - own.redirect);
  heal += rate * T * (u.force?.recover ?? 0);
  const pool = own.solid + own.physical * Math.min(1, physical * 1.2) + own.magic * Math.min(1, magic * 1.2) + own.aegis * (0.3 + 1.4 * rush) + Math.min(heal * own.gain, u.hp * 0.8);
  // Mốc 1,2 giây cũ là ước lượng trần thời gian đánh thêm khi chưa biết đội còn ở vị trí hồi sinh hay không.
  const live = pool / rate, up = length * (1 - Math.exp(-live / (length * 0.65))) + (own.stasis ? u.near ? 1 : 0.4 + 2.4 * rush : 0) + Math.min(1.2, afterRevival(own.revive, live, length, rate)), act = up - stuck - (u.near ? 1 : 0.3), real = act > 1 ? act : Math.exp(act - 1);
  let pace = 0;
  for (let i = 0; i < count; i++) {
    const d = met[i][1], dealt = d.p + d.m + d.t;
    const actualHeal = healed[i] + foes[i].received * OWN * dealt * (foes[i].u.force?.recover ?? 0);
    // shielded chỉ gồm khiên từ bộ chiêu. Khiên trang bị cần lượng đã quan sát trên đúng đích.
    const shield = u.state?.equipmentShield;
    // Thiếu lịch sử hoặc nhiều nguồn chưa biết thứ tự thì vẫn giữ khiên quan sát được.
    let extra = 0;
    if (shield && shield.id === foes[i].name && [shield.existing, shield.fresh].every(n => Number.isFinite(n) && n >= 0)) {
      const net = itemProtection(core, u, shield.hit, {existing: shield.existing, fresh: shield.fresh, heal: 0}) ?? shield;
      extra = net.existing + net.fresh;
    }
    pace += aim[i] / sum * dealt / T / (foes[i].u.hp + actualHeal * (1 - own.activeCut) + shielded[i] * (1 - own.leak) + extra);
  }
  return {pace, real};
}
/** Phần chỉ phụ thuộc vào đội địch: ai dễ bị nhắm tới (`aim`), chiêu nào không giải được, và khả năng một lần hồi máu phải đứng yên bị cắt ngang. */
function frame(core, team, close, focus) {
  const key = `${close}${focus}`, seen = team.frames ??= {};
  if (seen[key]) return seen[key];
  const aim = team.foes.map(f => f.bulk ** (close ? -0.8 : -0.3));
  // Máu hồi trong lúc đứng vận sẽ mất khi bị khống chế: càng nhiều tướng địch có khống chế thì càng khó vận trọn vẹn.
  return seen[key] = {aim, sum: aim.reduce((a, b) => a + b, 0), held: 1 - (1 - focus) ** new Set(team.locks.map(l => l.who)).size, firm: team.locks.map(l => fixedControl(core, l))};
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
