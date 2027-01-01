// Lên đồ: trong trận này mỗi trang bị đáng giá hơn hay kém bình thường bao nhiêu, và do ai.
// Không hỏi "món nào mạnh nhất" vì phép tính chưa đủ tin cho câu đó. Bộ thường dùng là mốc, Lab chỉ tính phần chênh so với trận bình thường.
import {resistancePressure} from './gear-pressure.js';
import {read} from './read.js';
import {once, known, most, unit, usualOf, factsOf} from './unit.js';
import {isFrontline} from './fight.js';
import {lockResponse} from './defense.js';
import {mean, LANES, teamOf, usualTeams, fillTeam, effort, score} from './score.js';
import {role, sides, damageRank} from './role.js';
import {edge as laneEdge} from './meet.js';
import {gives, shared, attaches, gift, hosts, hosted, dived} from './aid.js';

/** Một món có ích nhờ những hiệu ứng nào, gom theo điều nó đối phó, và theo điều nó giúp cho đồng đội (`TOWARD`). */
const AGAINST = {magic: ['mr', 'mshield', 'mdr'], physical: ['armor', 'drattack', 'drcrit', 'delay'], lock: ['ten', 'cleanse', 'guard'], heal: ['grievous'], tough: ['pen', 'mpen', 'giant', 'shred', 'mshred', 'share'], shield: ['antishield'], burst: ['stasis', 'revive', 'aegis', 'weakall']};
/** Chênh dưới một phần mười bậc mua sớm (0,02) là sai số của phép tính. */
const NOISE = 0.002;
const DEFENSE = [...AGAINST.magic, ...AGAINST.physical, ...AGAINST.lock];
const HEAL = 0.02, TOWARD = {hits: ['hits'], spells: ['spells']};
/** Bỏ một nhóm hiệu ứng không có trên món thì chênh lệch bằng 0. Đừng đánh lại 61 đội chỉ để có số 0 đó.
 *  `share` do score.js tách ra từ sát thương theo máu. Phần trao cho đồng đội do aid.js tính riêng. */
const effectsOf = (core, n) => once(core, `effects ${n}`, () => {
  const f = read(factsOf(core, n));
  if (f.damage.some(d => d.terms.some(t => t.unit === 'max' || t.unit === 'cur'))) f.has.add('share');
  return f.has;
});
/** Hai công dụng đối nhau: địch thiên về sát thương phép thì giáp kém hữu ích, người được giúp đánh bằng chiêu thì tốc độ đánh kém hữu ích. */
const TWIN = {magic: 'physical', physical: 'magic', hits: 'spells', spells: 'hits'};
/** Món này giúp đồng đội đánh thường hay dùng chiêu tốt hơn. */
const toward = (core, n) => { const f = read(core.items[n] ?? ''); return !f.has.has('ally') || !f.has.has('healout') ? null : f.effects.as ? 'hits' : (f.effects.ap ?? []).length > 1 ? 'spells' : null; };
/** Món chỉ kèm một ít giáp thì không ai mua vì giáp. */
const plates = (core, n) => once(core, `plates ${n}`, () => { const f = read(core.items[n] ?? ''); return Math.max(most(f, 'armor'), most(f, 'mr')); });
/** Giáp hoặc kháng phép đủ nhiều để tính là món trị loại sát thương đó, và món có kèm sát thương. */
const covers = (core, n, kind) => once(core, `covers ${n} ${kind}`, () => most(read(core.items[n] ?? ''), kind === 'magic' ? 'mr' : 'armor') >= 25), armed = (core, n) => once(core, `armed ${n}`, () => { const {effects} = read(core.items[n] ?? ''); return Boolean(effects.ad || effects.ap); }), plain = kind => kind === 'magic' || kind === 'physical';
const isBoots = (core, n) => effectsOf(core, n).has('boots');
/** Món mua vì hiệu ứng nhắm vào địch, như giảm hồi máu hay xuyên giáp, không phải để chịu đòn. */
const special = (core, n) => { const {has} = read(core.items[n] ?? ''); return [...AGAINST.heal, ...AGAINST.tough, ...AGAINST.shield].some(w => has.has(w)); };
/** Hỏi vắng một người thì sao: mỗi chừng này đội lấy một, vì câu trả lời chỉ dùng để xếp thứ tự. */
const FEW = 11;
/** Giá trị của tướng hỗ trợ nằm ở mình bao nhiêu phần, và ở hai đồng đội được giúp nhiều nhất bao nhiêu phần. Bám được vào đồng đội thì chỉ tính người được bám. */
const SELF = 0.35, FRONT = 0.7, MATES = [0.6, 0.3], EVEN = 0.95;
/** Có chiêu giúp đồng đội và thường mua trang bị cho đồng đội thì mới tính giá trị qua đồng đội. */
const helper = (core, me, base) => gives(core, me) && (attaches(core, me) || base.items.filter(n => shared(core, n)).length > 1);
/** Phép tính cho một người chơi trong một trận. Đường nào chưa biết là ai thì coi như gặp tướng hay gặp ở đường đó. */
export function scale(core, {me, lane, enemies, allies = {}, strong = [], bans = []}, base) {
  const front = isFrontline(core, me, lane), usual = usualTeams(core, me), only = m => Object.fromEntries(Object.entries(m).filter(([, n]) => known(core, n))), seen = only(enemies), near = only(allies), aids = helper(core, me, base), rides = aids && attaches(core, me), memo = new Map();
  // Không so với bảng thiếu nguyên một đường. Bước nhập của Strat cũng chặn bảng này.
  if (!usual.length) return null;
  // Một trận: đội địch, và hai đồng đội được giúp nhiều nhất nếu tướng này giúp được đồng đội.
  const plain = aids ? unit(core, me, [...base.runes, base.boots, ...base.items.slice(0, 3)]) : null;
  // Bộ ngọc và ba món đầu của hỗ trợ ảnh hưởng tới việc chọn người được giúp, kể cả trong đội mẫu.
  const context = `${me} ${lane} ${plain?.parts ?? ''}`;
  const matesOf = (i, foes, have, skip) => { const out = {}, used = new Set([me, ...Object.values(foes), ...Object.values(have), ...skip]); for (const l of LANES) if (l !== lane) { out[l] = have[l] ?? Array.from({length: usual.length}, (_, k) => usual[(i * 4 + 7 + k) % usual.length][l]).find(n => !used.has(n)); used.add(out[l]); } return out; };
  // Người đi cùng đường luôn được tính: cả giai đoạn đi đường chỉ giúp được người đó.
  // Đồng đội đang mạnh hơn hẳn là người được bám, dù bình thường người khác hợp hơn.
  // Hai người được lợi ngang nhau thì tính cho người đánh xa: người đánh gần còn tự trụ được.
  const even = ([a, b, c, ...rest]) => b?.near && c && !c.near && c.gain > b.gain * EVEN ? [a, c, b, ...rest] : [a, b, c, ...rest].filter(Boolean);
  const helped = list => rides ? [list.find(h => h.present && strong.includes(h.who)) ?? list[0]].filter(Boolean) : lane !== 'support' || list.findIndex(h => h.lane === 'dragon') < 2 ? even(list).slice(0, 2) : [list.find(h => h.lane === 'dragon'), list[0]];
  const match = (i, foes, have, real, skip = []) => ({team: teamOf(core, me, foes, real), mates: aids ? helped(hosts(core, plain, matesOf(i, foes, have, skip), foes, real, have)).map((h, k) => ({...h, part: rides ? 1 : MATES[k], team: teamOf(core, h.who, foes, real)})) : []});
  // Khi thử bỏ một người để tìm lý do mua, cũng không được đưa người đó trở lại ở ô giả định.
  const skip = [me, ...bans, ...Object.values(seen), ...Object.values(near)];
  const teams = (left, step = 1) => LANES.every(l => left[l]) ? [match(0, left, near, left, skip)] : usual.flatMap((_, i) => {
    if (i % step) return [];
    const foes = fillTeam(usual, i, left, skip, core);
    return LANES.some(l => foes[l]) ? [match(i, foes, near, left, skip)] : [];
  });
  // Một đường bỏ đi dùng cùng những đội thay thế khi so các món và khi tìm nguyên nhân.
  const trials = new Map(), without = lane => {
    if (!trials.has(lane)) trials.set(lane, teams({...seen, [lane]: null}, FEW));
    return trials.get(lane);
  };
  const now = teams(seen);
  if (!now.length) return null;
  const refs = once(core, `refs ${context}`, () => usual.map((t, i) => match(i, t, {}, {})));
  const units = new Map(), id = (parts, drop) => `${parts.join()}|${drop ?? ''}`;
  // Mỗi cặp tướng chỉ đánh thử một lần với một bộ trang bị, rồi dùng lại cho mọi đội có tướng đó.
  const over = (list, parts, drop) => {
    const k = id(parts, drop);
    // So tiềm năng hút máu đến hết giao tranh ở thời điểm đã kích hoạt như trước.
    // Chưa có chuỗi đòn trúng để biết lúc nào hiệu ứng bắt đầu.
    if (!units.has(k)) { const u = unit(core, me, parts, drop, {afterTrigger: true}); units.set(k, {u: {...u, met: new Map()}, given: aids ? gift(core, u) : '', close: aids ? gift(core, u, true) : ''}); }
    const {u, given, close} = units.get(k);
    return list.map(({team, mates}) => (rides ? 0 : (aids ? front ? FRONT : SELF : 1) * score(effort(core, u, team, front), front)) + mates.reduce((s, m) => { const x = hosted(core, m.who, m.lane, m.lane === 'dragon' ? close : given, m.present, units); return s + m.part * score(effort(x.core, x, m.team, m.front), m.front); }, 0));
  };
  const here = (parts, drop) => { const k = id(parts, drop); if (!memo.has(k)) memo.set(k, over(now, parts, drop)); return memo.get(k); }, normal = (parts, drop) => once(core, `normal ${context} ${id(parts, drop)}`, () => over(refs, parts, drop));
  const beside = (have, name) => have.filter(n => n !== name && !(isBoots(core, name) && isBoots(core, n)));
  /** Thêm `name` vào những món đã có thì trong trận này được lợi hơn bình thường bao nhiêu (`shift`). `runs` là phần lợi trong từng trận bình thường. */
  const weigh = (have, name) => {
    const from = beside(have, name), gain = (a, b) => a.map((v, i) => v - b[i]), runs = gain(normal([...from, name], null), normal(from, null)), got = mean(gain(here([...from, name], null), here(from, null)));
    return {name, got, plates: plates(core, name), special: special(core, name), shift: got - mean(runs), runs};
  };
  /** Một nhóm hiệu ứng của món đáng giá hơn trận bình thường bao nhiêu. */
  const worth = (have, n, kind) => {
    const words = AGAINST[kind] ?? TOWARD[kind];
    if (AGAINST[kind] && !words.some(w => effectsOf(core, n).has(w))) return 0;
    const parts = [...beside(have, n), n];
    return mean(here(parts, null)) - mean(here(parts, words)) - mean(normal(parts, null)) + mean(normal(parts, words));
  };
  /** Sức phòng thủ còn đáng đổi khi bớt hẳn một địch? So đúng bốn người còn lại với
   *  61 đội cùng thiếu đường đó. Thêm một người ngẫu nhiên có thể đổi cả loại sát thương. */
  const holds = (have, n, old, words) => {
    if (!LANES.every(l => seen[l])) return false;
    const from = beside(have, n), add = [...from, n], keep = [...beside(have, old), old], boots = isBoots(core, n);
    const oldEffects = effectsOf(core, old);
    for (const lane of LANES) {
      const short = team => ({...team, [lane]: null}), left = short(seen);
      const active = [match(0, left, near, left, skip)], key = `four ${context} ${lane}`;
      const relative = (parts, drop = null) => {
        const usualScore = once(core, `${key} ${id(parts, drop)}`, () => {
          const teams = once(core, key, () => usual.map((t, i) => match(i, short(t), {}, {})));
          return mean(over(teams, parts, drop));
        });
        return over(active, parts, drop)[0] - usualScore;
      };
      const full = relative(add);
      if (full <= relative(from)) return false;
      const previous = relative(keep);
      if (boots && full <= previous) return false;
      const gain = tags => full - relative(add, tags) - (tags.some(w => oldEffects.has(w)) ? previous - relative(keep, tags) : 0);
      if (gain(words) <= 0 || gain(DEFENSE) <= 0) return false;
    }
    return true;
  };
  /** Một món có cả máu lẫn giảm hồi máu: máu có thể dao động theo sức đánh của địch mà chẳng liên quan tới
   *  việc họ hồi được bao nhiêu. Chỉ dùng độ dao động của riêng một hiệu ứng nếu nó vẫn đáng hơn bình thường
   *  khi thay bất kỳ một địch nào bằng người thường gặp cùng đường. */
  const steady = (have, n, kind, old = null) => {
    if (Object.keys(seen).length < 2) return Infinity;
    const words = AGAINST[kind], parts = [...beside(have, n), n];
    // Khi hai món cùng công dụng, chẳng hạn giải choáng và kháng hiệu ứng, chỉ tính phần lợi hơn.
    const before = old && words.some(w => effectsOf(core, old).has(w)) ? [...beside(have, old), old] : null;
    const gains = (items, list) => {
      const whole = list ? over(list, items, null) : normal(items, null), bare = list ? over(list, items, words) : normal(items, words);
      return whole.map((x, i) => x - bare[i]);
    };
    const benefit = list => {
      const add = gains(parts, list);
      if (!before) return add;
      const remove = gains(before, list);
      return add.map((x, i) => x - remove[i]);
    };
    if (before && mean(benefit(now)) <= 0) return Infinity;
    const normalGain = benefit(), usual = mean(normalGain);
    if (old) return holds(have, n, old, words) ? spreadOf(normalGain) : Infinity;
    for (const lane of Object.keys(seen)) {
      const left = without(lane);
      if (!left.length || mean(benefit(left)) <= usual) return Infinity;
    }
    return spreadOf(normalGain);
  };
  /** Món tăng giá trị là do điều gì của địch: bỏ từng nhóm hiệu ứng của món, nhóm nào làm mất giá trị nhiều nhất.
   *  Chọn một món thay cho món đối nghịch `old`, như kháng phép thay cho giáp, còn có lý do thứ hai: món kia kém hữu ích hơn bình thường. */
  // Đội nào cũng hồi được một ít máu nên phải đáng hơn hẳn mới dành một ô trang bị cho giảm hồi máu.
  const why = (have, name, least = 0.015, old = null) => {
    const [best] = Object.keys(aids ? {...AGAINST, ...TOWARD} : AGAINST).filter(kind => !['magic', 'physical'].includes(kind) || !plates(core, name) || plates(core, name) >= 25).map(kind => { const by = worth(have, name, kind); return {kind, by: by - (by > (TOWARD[kind] ? 0.006 : 0) && old && TWIN[kind] ? Math.min(0, worth(have, old, TWIN[kind])) : 0)}; }).sort((a, b) => b.by - a.by);
    // Hỗ trợ lúc nào cũng mang Thiêu Đốt hoặc Kiệt Sức, chọn phép nào cũng không mất gì, nên mức cần đạt thấp hơn một chút.
    return best.by < (best.kind === 'heal' && core.items[name] ? Math.max(least, HEAL) : best.kind === 'tough' || TOWARD[best.kind] ? Math.min(least, 0.007) : core.items[name] || lane !== 'support' ? least : Math.min(least, 0.012)) ? null : best;
  };
  /** Kèm tên những tướng gây ra: thay từng tướng địch bằng tướng hay gặp ở đường đó, thay ai mà món mất giá nhiều nhất thì do người đó. */
  const cause = (have, name, old) => {
    const found = why(have, name, undefined, old);
    if (!found) return null;
    const parts = [...beside(have, name), name], words = {...AGAINST, ...TOWARD}[found.kind];
    if (TOWARD[found.kind]) {
      // Chỉ nêu đồng đội có thật trong trận: người mà nhóm hiệu ứng này giúp được nhiều nhất.
      const from = who => { const list = now.map(m => ({...m, mates: m.mates.filter(x => x.who === who)})).filter(m => m.mates.length); return list.length ? mean(over(list, parts, null)) - mean(over(list, parts, words)) : 0; };
      const [top] = Object.values(near).map(who => ({who, by: from(who)})).filter(x => x.by > 0).sort((a, b) => b.by - a.by);
      return top ? {...found, who: [top.who]} : null;
    }
    const part = list => mean(over(list, parts, null)) - mean(over(list, parts, words));
    // Thay một người có thể đổi giá trị món gián tiếp. Chỉ nêu nguồn có cơ chế mà món thực sự khắc chế.
    const foes = now[0].team.foes, effects = effectsOf(core, name);
    const spell = found.kind === 'lock' && effects.has('quicksilver') && have.find(n => effectsOf(core, n).has('summonerpurge'));
    const answer = lock => lockResponse(core, effects, lock, spell && effectsOf(core, spell));
    const deals = ([lane, who]) => {
      if (found.kind === 'magic') return role(core, who, lane).magic > 0.4;
      if (found.kind === 'physical') return role(core, who, lane).magic < 0.6;
      const f = foes.find(x => x.name === who);
      if (!f) return false;
      if (found.kind === 'burst' && effects.has('weakall')) return f.dives;
      if (found.kind === 'heal') return f.heal > 0 || f.mend > 0 || f.u.force?.recover > 0;
      if (found.kind === 'shield') return f.shield > 0 || f.aid > 0;
      if (found.kind === 'lock') return f.locks.some(answer);
      return true;
    };
    const whole = part(now), rows = Object.entries(seen).filter(deals).flatMap(([lane, who]) => {
      const left = without(lane);
      return left.length ? [{who, lost: whole - part(left)}] : [];
    }).sort((a, b) => b.lost - a.lost);
    // Thay ai cũng không làm hiệu ứng mất giá thì chưa có căn cứ nêu tên người đứng đầu.
    if (!rows.length || rows[0].lost <= 0) return null;
    // Vắng người đó mà cả món lại đáng giá hơn thì nhóm hiệu ứng này không phải lý do mua. Đã biết món bị thay thì so với món đó.
    const bare = old ? [...beside(have, name), old] : beside(have, name), sum = list => mean(over(list, parts, null)) - mean(over(list, bare, null)), full = sum(now), blamed = rows.filter(x => x.lost > rows[0].lost * 0.4).slice(0, 3).map(x => x.who);
    const real = n => { const [lane] = Object.entries(seen).find(([, x]) => x === n); return sum(without(lane)) < full + NOISE; };
    let who = blamed.filter(real);
    // Người góp nhiều nhất bị loại vì lẽ đó thì nêu những người còn lại cũng góp vào.
    if (!who.length) who = rows.filter(x => x.lost > 0 && !blamed.includes(x.who)).map(x => x.who).filter(real).slice(0, 2);
    // Xuyên giáp hay sát thương theo máu: trong những người làm món này đáng giá, nêu người dày nhất trước.
    if (found.kind === 'tough') {
      const via = ['pen', 'shred', 'mpen', 'mshred'].find(w => effects.has(w));
      if (via) found.via = via;
      const thick = n => {
        const u = foes.find(x => x.name === n)?.u;
        return !u ? 0 : !via ? u.hp : via === 'pen' || via === 'shred' ? u.armor : u.mr;
      };
      who.sort((a, b) => thick(b) - thick(a));
    }
    if (found.kind === 'lock' && effects.has('quicksilver') && who.length) {
      const before = who.filter(n => !foes.find(f => f.name === n).locks.some(l => answer(l) === 'after'));
      // Câu về người đầu tiên chỉ được đi cùng những người có cùng cách xử lý.
      if (before.includes(who[0])) { found.via = 'anticipate'; who = before; }
      else who = who.filter(n => !before.includes(n));
    }
    return who.length ? {...found, who} : null;
  };
  return {weigh, worth, why, cause, steady, front, rush: now.every(({team}) => dived(team))};
}

/** Món nào tăng giá trị trong trận này: `shift` dương là đáng giá hơn bình thường. */
export function gearShift(core, draft, names) {
  const usual = usualOf(core, draft.me, draft.lane);
  if (!known(core, draft.me) || !usual || !Object.values(draft.enemies).some(n => known(core, n))) return null;
  const by = scale(core, draft, usual), have = [...usual.runes, usual.boots, usual.items[0]];
  return by ? names.map(n => by.weigh(have, n)) : null;
}

/** Hơn nhau dưới chừng này thì không đáng đổi món, dù trận nào cũng cho kết quả như nhau. Tướng đỡ đòn đổi được gần hết bộ trang bị nên cần chênh rõ hơn (WALL). */
const LEAST = 0.01, WALL = 0.035;
const spreadOf = l => { const m = mean(l); return Math.sqrt(mean(l.map(v => (v - m) ** 2))); };
/** Đổi món phải có lý do rõ: `x` hơn `o` nhiều hơn mức bình thường vẫn dao động giữa trận này với trận khác. Trả về phần hơn, 0 là không đáng đổi.
 *  Món bị thay có dao động mạnh cũng không cản được một món mà riêng nó đã tăng giá trị khác thường. */
function edge(x, o, sure, wall) {
  // Tướng đỡ đòn chọn giữa giáp và kháng phép: đã nhiều kháng phép thì phần còn lại phải chịu là sát thương vật lý, nên món mới không được kém món cũ trong chính trận này.
  if (wall && o.plates && !x.special && x.got < o.got - 0.01) return 0;
  const more = x.shift - o.shift, spread = Math.min(spreadOf(x.runs.map((v, i) => v - o.runs[i])), Math.max(x.shift > 0 ? spreadOf(x.runs) : Infinity, 0.01));
  return more > Math.max(wall ? WALL : LEAST, spread * (x.special ? Math.min(sure, SAFE) : sure)) ? more : 0;
}
// SAFE: đổi giày thì rẻ, còn món nhắm vào một điều của địch, như hồi máu hay giáp dày, phải qua mức riêng ở `why`. Hai việc này không cần chắc bằng đổi món khác.
// HARM: tướng tuyến trước gây sát thương từ mức này trở lên thì lên đồ như tướng gây sát thương. Các vị trí đồng hạng cùng lấy thứ hạng ở giữa.
// Phép và ngọc còn có ích lúc đấu đường mà phép tính này chỉ xét giao tranh, nên đổi khó hơn (KEEP). Riêng hỗ trợ chọn giữa Thiêu Đốt và Kiệt Sức, hai phép đều dành cho giao tranh.
const PART = 0.6, TOWER = 0.72, SLOT = 0.02, MOVE = 2, AGAIN = 0.3, PAIR = 0.01, SURE = 1, CLEAR = 1.3, SAFE = 0.85, KEEP = 2.5, HARM = 0.47, ARMED = 1.5, RUNES = ['Bone Plating', 'Second Wind', 'Perseverance'], SPELLS = lane => lane === 'support' ? ['Ignite', 'Exhaust'] : ['Ignite', 'Barrier', 'Cleanse'], BOOTS = ["Mercury's Treads", 'Plated Steelcaps'];

/** Xạ thủ mà tướng hỗ trợ này phải giữ mạng, khi chiêu của mình không giúp đồng đội trực tiếp. */
const guarded = (core, {me, lane, allies}, base) => lane === 'support' && !helper(core, me, base) && known(core, allies?.dragon) ? allies.dragon : null;

/** Bộ trang bị cho trận này, đi từ bộ thường dùng `base`. Món nào khác đi hoặc mua sớm hơn đều kèm nguyên nhân. `clash` cho biết hai món không mua cùng nhau được.
 *  `base.pool` là những món người chơi tướng này hay mua thêm: Lab chỉ chọn trong đó. `keep` món đầu là bộ lõi của lối chơi: có thể đổi thứ tự, chỉ thay bằng món cùng công dụng; tướng đỡ đòn chỉ giữ món mở đầu, còn lại chọn theo sát thương phải chịu. `limit` là số món được đổi. `base.first` là những món mở đầu khác, chỉ có ở tướng đỡ đòn. Món mở đầu giữ nguyên chỗ. */
export function gearPlan(core, draft, base, {clash = () => false, keep = 3, limit = 3, sure = SURE} = {}) {
  const aids = known(core, draft.me) && helper(core, draft.me, base);
  if (!known(core, draft.me) || !Object.values(draft.enemies).some(n => known(core, n)) && !(aids && Object.values(draft.allies ?? {}).some(n => known(core, n)))) return null;
  // Cùng tên tướng chưa đủ để dùng lại kết quả: danh sách được mua, xung đột giữa các món và số ô được đổi đều có thể khác.
  const options = [...new Set([...base.items, ...base.pool ?? [], ...base.first ?? []])], conflicts = [];
  for (let i = 0; i < options.length; i++) for (let j = 0; j < i; j++) if (clash(options[i], options[j])) conflicts.push([i, j]);
  const mates = LANES.map(l => draft.allies?.[l]), strong = aids && attaches(core, draft.me) ? mates.filter(n => draft.strong?.includes(n)) : null;
  const key = JSON.stringify([draft.me, draft.lane, LANES.map(l => draft.enemies[l]), mates, strong, draft.bans, base.items, base.boots, base.runes, base.spells, base.pool, base.first, conflicts, keep, limit, sure]);
  return once(core, `plan ${key}`, () => choose(core, draft, base, clash, keep, limit, sure));
}
function choose(core, draft, base, clash, keep, limit, sure) {
  const by = scale(core, draft, base);
  if (!by) return null;
  const wall = keep < 2, {weigh, worth, why, cause, steady, front, rush} = by, [opener] = base.items, out = {items: base.items.map((name, at) => ({name, at, cause: null})), boots: {name: base.boots, cause: null}, runes: [...base.runes], spells: [...base.spells], causes: {}, changes: 0};
  // Đấu sĩ đủ bền để tính là tuyến trước vẫn sống bằng sát thương của mình, nên theo thứ tự của tướng gây sát thương. Món phòng thủ chỉ thay được món kém hơn nó trong chính trận này và chưa trị điều đó; món có kèm sát thương được ưu tiên.
  const hits = !front || damageRank(core, draft.me, draft.lane) >= HARM, around = but => [...out.runes, out.boots.name, out.spells[1], out.items[0].name, ...out.items.filter(i => i.at && i.cause).map(i => i.name)].filter(n => n !== but);
  // Món thủ nằm trong bộ lõi của tướng gây sát thương chỉ giữ chỗ cho việc sống sót: loại sát thương của địch đổi thì món đổi theo. Món thủ có kèm sát thương thì món thay cũng phải kèm sát thương.
  const shelter = (a, b) => hits && [a, b].every(n => plates(core, n) >= 25) && (armed(core, b) || !armed(core, a)) && covers(core, a, 'magic') !== covers(core, b, 'magic');
  // Hai đôi giày hoặc hai món cùng đối phó một nguy cơ. Chỉ bỏ nhiễu của phần công dụng khác
  // khi món mới hơn cả trong trận lẫn so với bình thường, và lợi thế còn rõ khi thay từng người địch.
  const protect = (have, x, o, sure) => {
    const more = x.shift - o.shift;
    if (Math.min(more, x.shift, x.got - o.got) <= LEAST) return 0;
    const use = why(have, x.name);
    if (!use || !(plain(use.kind) || use.kind === 'lock')) return 0;
    if (!isBoots(core, x.name) && !AGAINST[use.kind].some(w => effectsOf(core, o.name).has(w))) return 0;
    const gain = use.by - worth(have, o.name, use.kind);
    return gain > LEAST && Math.min(more, x.shift, gain) > steady(have, x.name, use.kind, o.name) * sure ? more : 0;
  };
  /** Trong những lựa chọn thay cho `old`, cái nào tăng giá trị hơn hẳn. */
  const pick = (by, have, old, options, least) => {
    const was = by.weigh(have, old), [top] = options.filter(n => n !== old).map(n => by.weigh(have, n)).map(x => ({x, more: edge(x, was, least, by.wall) || (isBoots(core, x.name) ? protect(have, x, was, least) : 0)})).sort((a, b) => b.more - a.more), found = top?.more && by.cause(have, top.x.name, by.wall ? old : null);
    return found ? {name: top.x.name, cause: found} : null;
  }, better = (old, options, least = sure) => pick({weigh, cause, wall}, around(old), old, options, least);
  // Hỗ trợ mượn bộ đỡ đòn vẫn cần món nhiệm vụ ở ô đầu khi đổi thế trận.
  const start = draft.lane !== 'support' && base.first && limit > 0 ? better(opener, base.first) : null;
  if (start) {
    out.items[0] = {...start, at: 0}; out.changes++;
    // Món mở đầu mới không mua cùng được với một món phía sau thì món mở đầu cũ vào chỗ đó.
    const twin = out.items.findIndex((i, k) => k && (i.name === start.name || clash(i.name, start.name)));
    if (twin > 0) out.items[twin] = {name: opener, at: twin, cause: null};
  }
  const shoes = out.changes < limit ? better(base.boots, BOOTS.filter(n => core.items[n]), SAFE) : null;
  if (shoes) { out.boots = shoes; out.changes++; }
  // Phép của hỗ trợ dùng để giữ mạng cho xạ thủ, nên tính theo xạ thủ. Người giúp được đồng đội thì phép tính ở trên đã gồm việc đó.
  const shooter = guarded(core, draft, base), kept = shooter && usualOf(core, shooter, 'dragon'), aid = kept && scale(core, {...draft, me: shooter, lane: 'dragon', allies: {...draft.allies, dragon: null, support: draft.me}}, kept);
  // Phép bảo vệ xạ thủ dùng suốt trận. Ghép đúng cùng đối thủ ở hai mốc
  // rồi mới đo độ lệch, tránh quyết định chỉ theo món thứ ba của xạ thủ.
  const forCarry = (old, options, least) => {
    const stages = [3,5].map(k => [...kept.runes, kept.boots, ...kept.items.slice(0,k)]);
    const weighBoth = (_, name) => {
      const [a,b] = stages.map(h => aid.weigh(h,name));
      return {...a, got:(a.got+b.got)/2, shift:(a.shift+b.shift)/2,
        runs:a.runs.map((v,i) => (v+b.runs[i])/2)};
    };
    const whyBoth = (_, name) => {
      const [a,b] = stages.map(h => aid.cause(h,name));
      if (!a || a.kind !== b?.kind) return null;
      const who = a.who.filter(n => b.who.includes(n));
      return who.length ? {...a,who,by:(a.by+b.by)/2} : null;
    };
    return pick({weigh:weighBoth,cause:whyBoth},stages[0],old,options,least);
  };
  for (const [list, options] of [[out.spells, SPELLS(draft.lane)], [out.runes, RUNES]]) {
    const at = list.findIndex(n => options.includes(n)), won = at >= 0 && (aid && list === out.spells ? forCarry : better)(list[at], options === RUNES ? ['Perseverance'] : options, list === out.spells && draft.lane === 'support' ? 1 : KEEP);
    if (won) { list[at] = won.name; out.causes[won.name] = won.cause; }
  }
  // Giữ một ô xuyên kháng khi cả hai mốc mua đồ cho thấy địch đặc biệt bền.
  const pressure = keep >= 3 && limit > 0 && resistancePressure(core,draft);
  let priority;
  if (pressure) {
    const stat = pressure.key === 'mr' ? 'mpen' : 'shred';
    // Tính riêng phần kháng bỏ qua, kể cả trần xuyên và số cộng dồn khi đã kích hoạt.
    const pen = stat === 'mpen' ? 'mpen' : 'pen';
    const power = n => {
      if (!most(read(core.items[n] ?? ''),stat)) return 0;
      const other = around(n);
      const left = items => {
        const u = unit(core,draft.me,items,null,{afterTrigger:true});
        return u.penLeft(pen) * (stat === 'shred' ? 1 - u.sum('shred') / 100 : 1);
      };
      return Math.max(0,left(other) - left([...other,n]));
    };
    const owned = out.items.map(i => i.name);
    const reason = n => ({kind:'tough',via:stat,who:pressure.who,by:pressure.by * power(n)});
    const current = owned.find(n => power(n));
    if (current) priority = {name:current,cause:reason(current)};
    else if (out.changes < limit && !owned.some(n => effectsOf(core,n).has(pressure.key === 'mr' ? 'mshred' : 'pen'))) {
      const name = (base.pool ?? []).filter(n => power(n) && !owned.some(k => clash(k,n))).sort((a,b) => power(b)-power(a))[0];
      const free = out.items.filter(i => i.at >= keep && !i.cause);
      if (name && free.length) {
        const old = free.sort((a,b) => weigh(around(),a.name).shift - weigh(around(),b.name).shift)[0];
        priority = {name,cause:reason(name),at:old.at};
        out.items[old.at] = priority;
        out.changes++;
      }
    }
  }
  for (; out.changes < limit; out.changes++) {
    const have = around(), owned = out.items.map(i => i.name), late = out.items.filter(i => i.at && !i.cause && i.name !== priority?.name).map(i => ({...weigh(have, i.name), at: i.at}));
    // Xếp theo phần tăng giá trị giải thích được bằng đội hình địch, không theo tổng: phần còn lại là sai số của phép tính.
    // Trừ tướng đỡ đòn, món thứ hai cùng một lý do kém cần thiết hơn món đầu.
    const checks = new Map(), compare = (x, o) => {
      const ok = edge(x, o, sure, wall) || (!wall && !x.special ? protect(have, x, o, sure) : 0), more = x.shift - o.shift;
      if (!x.special || more <= (wall ? WALL : LEAST) || (ok ? x.shift > LEAST : x.shift <= 0)) return ok;
      if (!checks.has(x.name)) {
        const use = why(have, x.name), check = use && ['heal', 'shield'].includes(use.kind);
        const need = check ? steady(have, x.name, use.kind) * sure : Infinity;
        checks.set(x.name, {clear: !check || Number.isFinite(need), need: use && Math.min(x.shift, use.by) > need ? need : Infinity});
      }
      // Món cũ có thể tự mất giá vì nguyên nhân khác. Nếu món mới tăng chưa qua sàn,
      // đừng đổi chỉ vì một người mà khi vắng họ, tác dụng khắc chế không còn trên mức thường.
      const {clear, need} = checks.get(x.name);
      if (ok) return clear ? ok : 0;
      return more > need ? more : 0;
    };
    // Đổi giáp lấy kháng phép hay ngược lại cho người gây sát thương. Hai món cũ mất giá
    // cách nhau chưa tới LEAST thì nhường món thuần thủ trước, tránh mất cả sát thương.
    const loss = p => p.o.shift + (hits && plain(p.why.kind) && !armed(core, p.x.name) && armed(core, p.o.name) && covers(core, p.o.name, TWIN[p.why.kind]) ? LEAST : 0);
    const ranked = (base.pool ?? []).filter(n => !owned.includes(n)).map(n => weigh(have, n)).flatMap(x => late.filter(o => (o.at >= keep || clash(o.name, x.name) || shelter(o.name, x.name)) && !owned.some(n => n !== o.name && clash(n, x.name))).map(o => ({x, o, by: compare(x, o)}))).filter(p => p.by).sort((a, b) => b.x.shift - a.x.shift).map(p => ({...p, why: why(have, p.x.name, undefined, wall ? p.o.name : null)})).filter(p => p.why && !(hits && plain(p.why.kind) && (p.o.got >= p.x.got + 0.01 || covers(core, p.o.name, p.why.kind)))).map(p => ({...p, part: p.why.by * (hits && plain(p.why.kind) && armed(core, p.x.name) ? ARMED : 1) * AGAIN ** (wall ? 0 : out.items.filter(i => i.cause?.kind === p.why.kind).length)})).sort((a, b) => b.part - a.part || loss(a) - loss(b));
    // Không nêu được địch nào làm món đó đáng mua thì không đổi: người chơi phải thấy lý do của từng món khác bộ quen dùng.
    let best = null, found = null;
    for (const p of ranked) if (found = cause(have, p.x.name, wall ? p.o.name : null)) { best = p; break; }
    if (!best) break;
    out.items[best.o.at] = {name: best.x.name, at: best.o.at, cause: found};
  }
  /** Mua sớm hơn mấy bậc: theo phần tăng giá trị, hoặc theo mức khác thường nếu món đó trận nào cũng có giá gần như nhau. Tướng gây sát thương mua món phòng thủ sau hai món đầu. */
  const have = [...out.runes, out.boots.name, out.spells[1], out.items[0].name];
  // Món tăng tốc độ đánh và món tăng sức mạnh phép cho đồng đội: món nào hợp với người được giúp hơn thì đứng ở chỗ sớm hơn của hai món.
  const slot = new Map(out.items.map(i => [i.name, i.at])), pair = helper(core, draft.me, base) ? ['hits', 'spells'].map(kind => out.items.find(i => toward(core, i.name) === kind)?.name) : [], twin = name => pair[0] && pair[1] && pair.includes(name) ? pair.find(n => n !== name) : null;
  if (twin(pair[0])) {
    const [hits, spells] = pair, lean = worth(have, hits, 'hits') - worth(have, spells, 'spells'), places = pair.map(n => slot.get(n)).sort((a, b) => a - b);
    if (Math.abs(lean) > PAIR) (lean > 0 ? [hits, spells] : [spells, hits]).forEach((n, k) => slot.set(n, places[k]));
  }
  // Chênh nhau dưới nửa bậc là sai số của phép tính: coi như ngang nhau, món trị đúng điều địch có được mua trước.
  const place = i => {
    const at = slot.get(i.name), part = why(have, i.name, 0.007, twin(i.name)), x = weigh(have, i.name), up = part ? Math.max(part.by / SLOT, x.shift > 0 ? Math.min(MOVE, x.shift / spreadOf(x.runs)) : 0) : 0, late = hits && ['magic', 'physical', 'lock', 'burst'].includes(part?.kind);
    return {...i, key: Math.round(Math.max(Math.min(at, late ? 2 : 1), at - up) * 2) / 2, rank: up ? late ? 1 : 0 : 2, late: late && up ? part.kind : null, kind: up ? part.kind : null, by: part?.by ?? 0, got: x.got, shift: x.shift};
  };
  // Hai món cùng trị một điều, một món quen dùng và một món vừa đổi vào. Món phòng thủ: món nào lợi hơn trong trận này thì mua trước. Món tấn công: món quen dùng mua trước, trừ khi món mới hơn hẳn.
  const first = (a, b) => {
    if (!a.kind || a.kind !== b.kind || a.late !== b.late || !a.cause === !b.cause) return 0;
    if (a.late) return b.got - a.got;
    if (!hits) return 0;
    const [old, fresh] = a.cause ? [b, a] : [a, b];
    // Chênh dưới nửa bậc mua vẫn là sai số, dù tỉ lệ lớn khi mức tăng của món cũ gần 0.
    return fresh.shift > Math.max(old.shift * CLEAR, old.shift + SLOT / 2) ? 0 : old === a ? -1 : 1;
  };
  // Món tăng giá trị thì mua sớm hơn, nhưng không dồn hai món tình huống lên trước món lõi thứ hai.
  const placed = out.items.slice(1).map(place), left = placed.map(i => ({...i, key: Math.min(i.key, ...placed.filter(x => first(i, x) < 0 && !i.cause).map(x => x.key))}));
  // Nhiều tướng áp sát cùng lúc thì sau hai món đầu mới ưu tiên món chống dồn sát thương cùng bậc.
  // Cả chênh lệch của món lẫn phần giải thích được đều phải hơn nửa bậc mới đảo thứ tự.
  for (const i of left) if (rush && i.rank === 1 && i.key >= 2 && AGAINST.burst.some(w => effectsOf(core, i.name).has(w))) {
    const attack = left.filter(x => !x.rank && x.key === i.key);
    if (attack.length && attack.every(x => Math.min(i.shift - x.shift, i.by - x.by) > SLOT / 2)) i.rank = -1;
  }
  left.sort((a, b) => a.key - b.key || a.rank - b.rank || first(a, b) || a.at - b.at);
  const advance = left.findIndex(i => i.name === priority?.name);
  if (advance >= 2) {
    const [next] = left.splice(advance,1);
    if (next.at >= keep && left[0].at >= keep) left.unshift(...left.splice(left.findIndex(i => i.at < keep),1));
    left.splice(1,0,next);
  }
  const order = [out.items[0]];
  // Khi chỉ giữ món mở đầu thì không còn món lõi nào cần chen lên. splice(-1, 1) sẽ lấy nhầm món cuối.
  while (left.length) {
    const k = order.length === 2 && order[1].at >= keep ? left.findIndex(i => i.at < keep) : 0;
    order.push(...left.splice(Math.max(0, k), 1));
  }
  out.items = order.map((i, k) => ({name: i.name, cause: i.cause ?? (k < i.at ? (i.name === priority?.name ? priority.cause : cause(have, i.name, twin(i.name))) : null)}));
  return out;
}

/** Người đẩy lẻ gặp đối thủ cùng đường khó cản mình: ngọc phá trụ đáng hơn ngọc giảm sát thương lúc đấu đường. Trả về đối thủ đó. */
export const towerFoe = (core, {me, lane, enemies}) => known(core, me) && known(core, enemies[lane]) && core.runes.Demolish && sides(core, me, lane) && laneEdge(core, me, enemies[lane]) > TOWER ? enemies[lane] : null;

export const goldOf = (core, name) => most(read(factsOf(core, name)), 'gold');
/** Thành phần đã có sẵn điều khiến người chơi mua `item` (`kind` là nhóm trong AGAINST) mà rẻ hơn hẳn: mua trước thì có tác dụng sớm hơn nhiều phút.
 *  `whole`: hiệu ứng bật tắt như ngưng đọng, giảm hồi máu, có là đủ dùng; còn giáp hay xuyên giáp thì chỉ được một phần. */
export function firstPart(core, item, kind) {
  const strong = f => Math.max(0, ...(AGAINST[kind] ?? []).filter(w => f.has.has(w) || f.effects[w]).map(w => most(f, w) || 1)), cap = goldOf(core, item) * PART;
  const [top] = (core.shop?.paths[item] ?? []).map(name => ({name, f: read(factsOf(core, name)), gold: goldOf(core, name)})).map(x => ({...x, by: strong(x.f)})).filter(x => x.by && x.gold <= cap).sort((a, b) => b.by - a.by || a.gold - b.gold);
  return top ? {name: top.name, gold: top.gold, by: top.by, whole: !['magic', 'physical', 'tough'].includes(kind)} : null;
}
