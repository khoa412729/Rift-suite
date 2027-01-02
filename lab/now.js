// Lúc trận đang diễn ra: kém người thì rút bằng gì, tướng địch đang mạnh thì giữ chiêu nào cho người đó. Trả về kết luận kèm nguyên nhân, không viết câu.
import {baronLosses} from './epic.js';
import {known, kitOf, most} from './unit.js';
import {HARD, isFrontline, isThin, offers, strikeOf, trouble} from './fight.js';
import {answerOf, barOf, isHidden, lunges, catchOf, clashPlan, diversOf, isCalm, fleeOf, leadOf, loadPin, menaceOf, pinOf, isAfar} from './clash.js';
import {chainOf, duskOf, endsOf, flowOf, hookOf, lurkOf, mainOf, reapOf, rushOn} from './lane.js';
import {attaches, leaveOf, ridePlan} from './aid.js';
import {role} from './role.js';

const own = kit => kit.filter(k => k.key !== 'P'), here = (core, side) => Object.entries(side).filter(([, n]) => known(core, n));
/** Chiêu tăng tốc cho chính mình, nhanh nhất đứng trước. Chiêu phải lao vào địch mới tăng tốc thì không dùng để chạy. Chiêu dùng được cho đồng đội thì cũng dùng được cho mình. */
const FAST = 20;
export const rushOf = (core, me, but = []) => own(kitOf(core, me)).filter(({key, f}) => !but.includes(key) && most(f, 'ms') >= FAST && !(f.has.has('dash') && f.has.has('aimed'))).sort((a, b) => most(b.f, 'ms') - most(a.f, 'ms'))[0]?.key ?? null;

/** Rút khi kém người: chiêu nào của địch dễ bắt được mình nhất (`grab`), mình hóa giải bằng gì (`answer`), chạy bằng gì (`run`), giữ chân kẻ đuổi theo bằng gì (`stop`).
 *  Tướng bám vào đồng đội thì giúp người được bám rút (`host`), còn lại một mình thì `alone`. */
export function leavePlan(core, draft) {
  const {me, allies, enemies} = draft, foes = here(core, enemies), mates = here(core, allies);
  if (!known(core, me) || !foes.length) return null;
  if (attaches(core, me)) {
    const p = ridePlan(core, draft), slow = own(kitOf(core, me)).find(({f}) => f.has.has('slow') && f.has.has('group'))?.key ?? null;
    return p?.host ? {host: p.host, shield: p.shield, slow} : {alone: true};
  }
  // Tướng địch đang mạnh đuổi theo là nguy hiểm nhất nên chiêu giữ lại dành cho người đó trước.
  const star = foes.map(([, n]) => n).find(n => draft.strong?.includes(n)), hunt = star ? facePlan(core, {...draft, leave: true}, star) : null, [usual = null] = catchOf(core, foes.flatMap(([l, n]) => trouble(core, me, n, l)).filter(x => x.group === 'lock')).filter(x => !x.hide), grab = hunt?.evade && hunt.lock ? hunt.lock : usual, answer = hunt?.evade && hunt.lock ? {kind: 'gone', key: hunt.evade} : grab ? answerOf(core, me, foes, [grab], true).find(a => a.kind !== 'dodge') ?? null : null;
  // Chiêu cuối và chiêu lướt phải trúng địch là để lao vào, không phải để chạy.
  const flee = fleeOf(core, me), away = flee && flee !== 'R' && !kitOf(core, me).find(k => k.key === flee).f.has.has('shot'), flow = flowOf(core, me), tunnel = own(kitOf(core, me)).find(({f}) => f.has.has('roam'))?.key, run = tunnel ? {key: tunnel, tunnel: true} : away && flee !== answer?.key ? {key: flee, fast: false} : flow && flow.spend !== answer?.key ? {key: flow.spend, fast: false, flow: true, drag: flow.drag} : (key => key && {key, fast: true, ...kitOf(core, me).find(k => k.key === key).f.has.has('tire') && {tire: true}})(rushOf(core, me, [answer?.key])) ?? (answer?.key !== 'R' && reapOf(core, me)?.away ? {key: 'R', fast: false, far: true} : null), pin = loadPin(core, me, false) ?? pinOf(core, me);
  const stop = pin && !pin.zone && !pin.dash && !kitOf(core, me).find(k => k.key === pin.key)?.f.has.has('delayedmark') && !pin.ally && (HARD.includes(pin.kind) || ['root', 'push', 'stasis'].includes(pin.kind)) && ![answer?.key, run?.key].includes(pin.key) ? pin : null, {slow} = offers(core, me);
  return {grab, answer, run, stop, slow: !stop && slow && ![answer?.key, run?.key, pin?.zone?.key].includes(slow) ? slow : null, lurk: lurkOf(core, me)};
}

/** Chiêu cuối khóa một người từ rất xa để kết liễu, nhưng người đứng chắn giữa sẽ đỡ thay. */
const SNIPE = 1500;
const snipesOf = (core, foe) => { const {key, f} = kitOf(core, foe).at(-1); return key === 'R' && f.has.has('aimed') && f.has.has('channel') && (f.has.has('first') || f.has.has('firstc')) && f.range >= SNIPE ? key : null; };
/** Giữ chiêu nào cho một tướng địch đang mạnh. Không có gì riêng để nói thì danh sách rỗng. */
const FELT = 0.6, HARMLESS = 0.35, DEADLY = 0.7, BLAST = 0.8;
export function facePlan(core, draft, foe) {
  const {me, allies, enemies} = draft, [lane] = here(core, enemies).find(([, n]) => n === foe) ?? [];
  if (!known(core, me) || !lane) return null;
  const threat = role(core, foe, lane), dives = diversOf(core, [[lane, foe]]).length > 0;
  if (attaches(core, me)) {
    const p = ridePlan(core, draft);
    if (!p?.host) return null;
    const locks = trouble(core, p.host, foe, lane).filter(x => x.group === 'lock' && x.w >= FELT), key = strikeOf(core, foe) ?? locks[0]?.key ?? null, near = dives || threat.near;
    // Rời ra thì người này làm gì được mình: hạ gục ngay (`kills`), hay bắt được bằng một chiêu (`leave`).
    return {host: p.host, shield: p.shield, key, dives, near, harm: threat.harm, kills: dives || threat.burst >= (threat.near ? DEADLY : BLAST) || threat.near && threat.harm >= DEADLY && threat.reach >= 0.5, leave: leaveOf(core, me, [foe]), calm: !key && !dives && threat.harm < HARMLESS, other: [...p.rush, p.danger?.who].find(n => n && n !== foe) ?? null};
  }
  const all = trouble(core, me, foe, lane), deny = all.find(x => x.group === 'deny' && x.w > 1) ?? null, last = all.find(x => x.kind === 'undying') ?? null, evade = own(kitOf(core, me)).find(({key, f}) => key !== 'R' && f.has.has('untouchable') && !f.has.has('ally') && !(draft.leave && lunges(f)))?.key ?? null;
  // Chiêu cuối tới từ chỗ khuất thì không kịp né lúc nó tới.
  const lock = all.find(x => x.group === 'lock' && x.w >= 0.35 && x.key !== deny?.key && x.key !== duskOf(core, foe)?.ult) ?? null, hit = strikeOf(core, foe);
  return {deny, last, evade, faint: deny ? null : all.find(x => x.group === 'deny') ?? null, flee: fleeOf(core, foe), lock: hit && (!lock || lock.key !== 'R' && lock.w < FELT) ? {who: foe, key: hit} : lock, rival: lane === draft.lane, harm: threat.harm, ends: endsOf(core, foe), snipes: snipesOf(core, foe), cover: here(core, allies).find(([l, n]) => isFrontline(core, n, l))?.[1] ?? null};
}

/** Người mở giao tranh, người có khống chế tích sẵn, hoặc người phải giữ mục tiêu lại để đứng vận chiêu, trước một tướng địch: giữ lượt sau để ngắt chiêu của người này (`halt`) hay chiêu nào của người này làm khống chế mất tác dụng (`bar`). Không thuộc các loại này thì trả về null. */
export function openPlan(core, draft, foe) {
  const p = known(core, draft.me) && known(core, foe) ? clashPlan(core, draft) : null;
  return p?.pin && (p.job === 'open' && p.style !== 'shield' || p.load || p.stream?.lure) ? {pin: p.pin, halt: p.halt?.who === foe ? p.halt : null, again: Boolean(p.go?.again) && p.halt?.by === p.go.key, bar: p.spoil.find(x => x.who === foe && x.kind === 'immune') ?? null} : null;
}

/** Hai chiêu khống chế của hỗ trợ đỡ đòn đang dành cho ai, trừ `foe`: người áp sát và người có chiêu phải ngắt, hoặc mục tiêu khi được giao mở giao tranh. */
function heldBy(p, foe) {
  const spare = p.spare?.key ?? null, [a, b] = p.divers.map(x => x.who), by = k => p.halt && p.halt.by === k ? p.halt.who : null, split = b && spare && !p.tools?.save;
  return p.job === 'open' ? [p.target].filter(n => n !== foe) : [...new Set([a ?? by(p.pin?.key), spare && (by(spare) ?? (split ? b : a))])].filter(n => n && n !== foe);
}
/** Chiêu móc đang giữ để ngắt chiêu của người khác: chưa ngắt xong thì không dùng để kéo `foe`. */
const hooked = (p, foe) => p.reel && p.halt?.by === p.reel.key && p.halt.who !== foe ? p.halt : null;
/** Hỗ trợ đỡ đòn trước một tướng địch: ngắt chiêu nào, đẩy ra khỏi ai, bắt bằng gì, hay để dành chiêu cho người khác (`other`).
 *  `use`: chiêu khống chế dành cho chính tướng này khi áp sát, `taken`: những người đã nhận các chiêu đó khi tướng này cũng áp sát, `held`: ai đang giữ hai chiêu, để biết lúc nào được dùng chúng đi bắt tướng này. Mỗi chiêu chỉ hứa cho một người. Không phải kiểu tướng này thì trả về null. */
export function shieldPlan(core, draft, foe) {
  const {me, enemies} = draft, foes = here(core, enemies), row = foes.find(([, n]) => n === foe), p = row && known(core, me) ? clashPlan(core, draft) : null;
  if (p?.style !== 'shield' || !p.pin) return null;
  // Chiêu tự giải chỉ có một lượt: giao tranh đã dành cho chiêu nào của ai thì ở đây cũng vậy.
  const all = trouble(core, me, foe, row[0]), freed = p.answers.find(a => a.kind === 'cleanse'), mine = freed?.to[0].who === foe ? all.find(x => x.group === 'lock' && x.key === freed.to[0].key) : null, lock = mine ?? all.find(x => x.group === 'lock' && x.w >= FELT) ?? null, free = mine ? freed.key : null;
  const at = p.divers.findIndex(x => x.who === foe), spare = p.spare?.key ?? null, other = p.halt && p.halt.by === spare ? p.halt.who : null, split = p.divers.length > 1 && spare && !p.tools?.save;
  const use = at === 0 ? [p.pin.key, !split && !other && spare].filter(Boolean) : at === 1 && split && !other ? [spare] : [], taken = at < 0 || use.length ? [] : [...new Set([p.divers[0].who, other ?? (split ? p.divers[1].who : null)])].filter(n => n && n !== foe);
  // `parry`: khiên hay tường đang giữ cho một chiêu của chính người này; `jump`: chiêu nhảy về cạnh đồng đội dành cho người này.
  return {use, taken, parry: p.parry?.who === foe ? p.parry : null, jump: p.jump?.who === foe && p.jump.apart ? p.jump.key : null, held: heldBy(p, foe), open: p.job === 'open', heed: p.heed, hidden: isHidden(core, foe), hush: p.hush?.who === foe ? p.hush : null, cutter: hooked(p, foe), prey: p.job === 'open' && p.target === foe, ward: p.ward, pin: p.pin, spare: p.spare, chain: chainOf(core, me), reel: p.reel, lure: p.reel?.lures.find(x => x.who === foe) ?? null, halt: p.halt?.who === foe ? p.halt : null, dives: diversOf(core, [row]).length > 0, calm: isCalm(core, foe, row[0]), last: all.find(x => x.kind === 'undying') ?? null, lock, free, thin: isThin(core, foe, row[0]), flee: barOf(core, foe, p.reel ?? p.pin) ?? (p.hush?.who === foe ? null : fleeOf(core, foe)), other: p.divers.map(x => x.who).find(n => n !== foe) ?? null};
}

/** Hỗ trợ bảo vệ trước một tướng địch: chiêu nào dành cho người này khi áp sát (`use`), phải ngắt chiêu nào (`halt`), hay trúng cùng ai thì đáng dùng chiêu cuối (`pair`). `taken`: các chiêu đó đã dành cho ai, khi người này cũng áp sát. Không phải kiểu tướng này thì trả về null. */
export function carePlan(core, draft, foe) {
  const p = known(core, draft.me) ? clashPlan(core, draft) : null;
  if (p?.style !== 'guard' || !p.pin || attaches(core, draft.me)) return null;
  const at = p.divers.findIndex(x => x.who === foe), z = p.freeze, mine = z ? z.dive && z.on.includes(foe) : at === 0, left = z ? p.divers.find(d => !z.on.includes(d.who) && z.halt?.who !== d.who)?.who : null;
  const use = mine ? p.pin : left === foe && p.turn ? {key: p.turn.key, kind: 'slow'} : null;
  // `held`: chiêu chậm hơn đã dành cho một người áp sát khác.
  const held = p.turn && left && left !== foe ? {key: p.turn.key, who: left} : null;
  return {ward: p.ward, pin: p.pin, use, held, halt: z?.halt?.who === foe ? z.halt : null, pair: z && !z.dive && !z.halt && z.on.includes(foe) ? z.on.find(n => n !== foe) : null, taken: at >= 0 && !use && z?.halt?.who !== foe ? (z?.on.length ? z.on : [p.divers[0].who]) : []};
}

/** Chiêu chính của người bắn từ xa cũng là chiêu duy nhất đẩy được địch ra: giao tranh đã giữ nó cho ai (`who`). Giữ để ngắt chiêu cuối (`vs`) thì gặp chính người đó cũng không được dùng sớm. Trước trận thì đối thủ cùng đường vẫn gặp riêng nhau nên không tính. */
export function peelFor(core, draft, foe = null) {
  const p = known(core, draft.me) ? clashPlan(core, draft) : null, on = p?.style === 'shoot' && p.pin && p.pin.key !== 'R' && p.pin.key === mainOf(core, draft.me, draft.lane)?.key;
  if (!on || !draft.live && foe && ['dragon', 'support'].some(l => draft.enemies[l] === foe)) return null;
  if (p.halt?.by === p.pin.key) return {key: p.pin.key, who: p.halt.who, vs: p.halt.key};
  const to = menaceOf(p).divers.slice(0, 2).map(d => d.who);
  return to.length && !to.includes(foe) ? {key: p.pin.key, who: to[0]} : null;
}
/** Người đánh gần giữ khống chế thứ hai, hay câm lặng, để ngắt chiêu cuối của ai: chiêu đó không còn để dùng lên người khác. Chiêu có hai lượt thì chỉ giữ lượt sau, lượt đầu vẫn dùng bình thường. */
export const cutFor = (core, draft, foe = null) => {
  const p = known(core, draft.me) ? clashPlan(core, draft) : null;
  // Người dồn chiêu từ xa giữ khống chế chính để ngắt: gặp đối thủ cùng đường trước trận thì vẫn dùng ở đường.
  if (p?.style === 'cast' && p.halt && p.halt.by === p.pin?.key && p.halt.by !== 'R' && foe) return draft.live || draft.enemies[draft.lane] !== foe ? {key: p.halt.by, who: p.halt.who, vs: p.halt.key} : null;
  return p?.melee && !['shield', 'guard'].includes(p.style) && p.halt && (p.halt.by !== p.pin?.key || p.held) && p.halt.by !== 'R' && !(p.go?.again && p.halt.by === p.go.key) ? {key: p.halt.by, who: p.halt.who, vs: p.halt.key} : null;
};

const BOT = ['dragon', 'support'];
/** Người đứng xa giữ chiêu lướt (`key`) để thoát những ai áp sát: với tướng khác thì không dùng chiêu đó để né nữa, với chính người áp sát thì chỉ dùng để né cú lao của họ (`lets`). Còn khống chế để chặn người áp sát thì chiêu lướt vẫn rảnh. Trước trận, đối thủ cùng đường còn gặp riêng ở đầu trận nên không tính. */
export const exitFor = (core, draft, foe) => {
  const across = (BOT.includes(draft.lane) ? BOT : [draft.lane]).map(l => draft.enemies[l]);
  if (!draft.live && across.includes(foe)) return null;
  const p = known(core, draft.me) ? clashPlan(core, draft) : null, divers = p && !p.melee && p.away && !p.load ? menaceOf(p).divers.slice(0, 2).map(d => d.who) : [];
  return divers.length && !(p.pin && !['root', 'pull'].includes(p.pin.soft)) ? {key: p.away, lets: divers.includes(foe) ? kitOf(core, foe).filter(({key, f}) => key !== 'P' && (f.has.has('dash') || f.has.has('blink'))).map(k => k.key) : []} : null;
};

/** Chiêu cuối còn tác dụng một lúc và được làm mới khi hạ gục: hạ được người đầu tiên thì đánh tiếp. */
export const chains = (core, me) => known(core, me) && own(kitOf(core, me)).some(({key, f}) => key === 'R' && f.has.has('reset') && f.has.has('for'));
/** Đang yếu thì chờ ai khống chế địch trước. */
export const helpOf = (core, draft) => leadOf(core, here(core, draft.allies))?.who ?? null;

/** Đang mạnh thì dồn vào ai: mục tiêu mỏng tới được, hoặc người đứng gần nhất khi không vòng qua được tuyến trước. */
export function pressPlan(core, draft) {
  // `fed`: chính mục tiêu đó cũng đang mạnh nên không đi bắt một mình.
  const p = clashPlan(core, draft), fed = n => Boolean(draft.strong?.includes(n)), main = p && mainOf(core, draft.me, draft.lane);
  // Dồn chiêu từ xa: bắt người mỏng bằng chiêu khống chế; không có ai mỏng thì dọn đường bằng chiêu chính.
  // `mind`: giao tranh dặn đứng ngoài tầm chiêu này của chính mục tiêu, nên phải chờ dùng xong rồi mới đi bắt. `comes`: mục tiêu tự lao vào mình.
  const peril = p ? menaceOf(p) : null, mind = peril?.catcher?.who === p?.target && peril?.catcher ? peril.catcher.key : null, comes = Boolean(peril?.divers.some(d => d.who === p.target));
  // `bar`: chiêu mà chính mục tiêu dùng để chặn hoặc né chiêu của mình. `gone`: mục tiêu tự lao vào mà không bị chọn làm mục tiêu trong lúc đó thì phải chờ hết chiêu này.
  const gone = comes ? own(kitOf(core, p.target)).find(({key, f}) => key !== 'R' && f.has.has('untouchable') && !f.has.has('ally'))?.key ?? null : null, bar = p ? p.bar ?? (main && !p.melee ? barOf(core, p.target, {bolt: kitOf(core, draft.me).find(k => k.key === main.key).f.has.has('bolt')}) : null) : null;
  // Chiêu chính phải đứng duy trì thì vây trụ bằng chiêu bắn được từ chỗ khuất, và đi bắt người cũng từ chỗ khuất (`dusk`).
  const dusk = p?.dusk ? duskOf(core, draft.me) : null;
  if (main && p.style === 'cast') return {cast: true, mind, bar, gone, comes, target: p.target, thin: p.thin, dusk: dusk?.by && {by: dusk.by, stream: main.key}, tool: dusk?.by ?? main.key, pin: p.halt && p.halt.by === p.pin?.key || p.crowd && !p.away && !comes && peril.divers.length ? null : p.pin, flee: p.flee, sturdy: p.sturdy, renew: p.renew, second: p.second, fed: fed(p.target)};
  // Gây sát thương đều từ xa: vẫn giữ chiêu thoát khi đi bắt người.
  // Chiêu chính đã giữ cho người khác thì đi bắt bằng chiêu tăng tốc, vây trụ bằng chiêu cường hóa đòn đánh.
  const busy = main && p.style === 'shoot' && peelFor(core, {...draft, live: true}, p.target), dash = busy && p.thin ? rushOn(core, draft.me) : null;
  if (main && p.style === 'shoot') return {shoot: true, latch: !dash && p.latch?.key === (busy && p.juggle?.key || main.key) ? p.latch.prime : null, mind, bar, gone, comes, target: p.target, thin: p.thin, run: Boolean(dash), tool: dash ?? (busy && p.juggle?.key || main.key), away: p.away, flee: p.flee, sturdy: p.sturdy, fed: fed(p.target)};
  // Hỗ trợ bảo vệ: đi bắt người cùng đồng đội, mở lối tắt nếu có.
  if (main && p.style === 'guard' && p.pin) return {care: true, target: p.target, thin: p.thin, tool: main.key, turn: p.turn, pin: p.pin, flee: p.bar ?? p.flee, mate: p.opener?.who ?? null, ward: p.ward, tunnel: own(kitOf(core, draft.me)).find(({f}) => f.has.has('roam'))?.key ?? null, fed: fed(p.target)};
  if (!main || !p.melee) return null;
  // Việc trong giao tranh là ở lại giữ đồng đội thì lúc mạnh cũng không bỏ đi bắt người khác.
  // Người sẽ tự lao vào đồng đội đang giữ thì chờ họ tới, không bỏ vị trí để đi bắt.
  if (p.job === 'stay' || p.job === 'guard' && p.pin && p.ward && p.divers.some(d => d.who === p.target)) return {stay: true, ward: p.ward, pin: p.pin, divers: p.divers.slice(0, 2).map(d => d.who)};
  const wall = p.near ? p.walls[0] ?? p.target : null, {target, go, flee} = p, pin = p.pin && p.pin.key !== go?.key ? p.pin : null;
  // Còn người đứng chắn mà muốn dành khống chế cho người phía sau (`behind`) thì hỏi chiêu đó đã giữ cho ai khác chưa.
  const behind = wall && wall !== target && p.thin ? target : null;
  // `afar`: khống chế chính bắn được từ xa nên không phải tiến tới gần.
  // `save`: khống chế duy nhất đã giữ để ngắt chiêu cuối của ai, nên không dùng để bắt người.
  // Đi bắt lẻ: chỉ chờ khống chế của chính người đó, và chiêu chặn lướt của bất kỳ ai ở gần.
  const theirs = p.wait.find(x => x.who === (wall ?? target))?.key ?? null;
  return {delayedMark: p.delayedMark, save: p.held ? {who: p.halt.who, key: p.halt.key, by: p.halt.by} : null, mind: theirs, net: p.net, cutter: hooked(p, wall ?? target), reel: p.reel, aid: p.style === 'shield', held: p.style === 'shield' ? heldBy(p, behind ?? wall ?? target) : [], ward: p.ward, target: wall ?? target, wall: Boolean(wall), behind, afar: isAfar(pin), tool: main.key, go: go?.key ?? null, prime: go?.prime ?? null, pin, flee: p.style === 'shield' ? barOf(core, behind ?? wall ?? target, p.reel ?? p.pin) ?? (p.hush?.who === target ? null : flee) : flee, hush: p.hush?.who === target ? p.hush : null, lasts: p.lasts, fed: fed(wall ?? target)};
}

/** Người vắng mặt vẫn ảnh hưởng đến mua đồ, nhưng không tham gia giao tranh hiện tại.
 * Khi ngang quân số, so phần sức mạnh bị mất. Chênh lệch 0,35 và hệ số 1,6
 * là ước lượng của Lab, không dùng chúng để dự đoán thắng một trận đấu tay đôi. */
const GAP_NOW = 0.35, STRONG_NOW = 1.6;
export function numbersPlan(core, draft, away) {
  const gone = side => Object.values(draft[side]).filter(n => away.includes(n));
  const lost = gone('allies'), down = gone('enemies'), a = 5 - lost.length, b = 5 - down.length;
  const base = {a, b, lost, down};
  if (!lost.length && !down.length) return {...base, reason: 'full'};
  if (!b) return {...base, reason: 'clear', mode: 'take'};
  if (a < b) return {...base, reason: 'less', mode: 'leave'};
  if (a === 1) return {...base, reason: 'solo', mode: 'wait'};
  if (a === b) {
    const missing = side => Object.entries(draft[side]).filter(([, n]) => away.includes(n)).map(([lane, n]) => {
      const r = role(core, n, lane);
      return {n, w: (r ? r.harm + (r.tough + r.open + r.guard) * 0.4 : 1) * (draft.strong?.includes(n) ? STRONG_NOW : 1)};
    }).sort((x, y) => y.w - x.w);
    const mine = missing('allies'), other = missing('enemies'), worth = l => l.reduce((s, x) => s + x.w, 0), gap = worth(other) - worth(mine);
    const mode = gap > GAP_NOW ? 'fight' : gap < -GAP_NOW ? 'wait' : null;
    return {...base, reason: 'equal', mode, who: mode === 'fight' ? other[0].n : mine[0].n};
  }
  const foe = draft.enemies.jungle, mate = draft.lane === 'jungle' ? draft.me : draft.allies.jungle;
  const mode = b < 3 && a - b > 1 ? 'take' : null, more = {...base, mode, mate, foe, smite: Boolean(foe && !down.includes(foe))};
  // Chưa nhập một trong hai người đi rừng thì không biết bên nào có thể kết liễu mục tiêu.
  if (!mate || !foe) return {...more, reason: 'unknown'};
  if (lost.includes(mate) && more.smite && a > 2 && down.length > 1) return {...more, reason: 'noSmite'};
  if (a < 3) return {...more, reason: 'few'};
  // Người chưa nhập không phải người đã rời giao tranh. Chưa biết sức đánh thì không nêu ngưỡng Baron.
  if ([draft.me, ...Object.values(draft.allies), ...Object.values(draft.enemies)].filter(n => known(core, n)).length < 10) return {...more, reason: 'missing'};
  const team = Object.fromEntries([[draft.lane, draft.me], ...Object.entries(draft.allies).filter(([, n]) => !lost.includes(n))]);
  const need = baronLosses(core, team) - down.length;
  return need > 0 ? {...more, reason: 'dragon', need} : {...more, reason: 'baron', prize: 'Baron'};
}

/** Giá trị của bùa Rồng vẫn hữu ích khi đã có chỉ thị khác, nhưng không ra hai lệnh tranh mục tiêu cùng lúc. */
export function dragonCall({reason, mode}, team) {
  const info = mode === 'wait' || mode === 'leave' || ['baron', 'noSmite', 'unknown', 'missing', 'few', 'clear'].includes(reason);
  const short = info || team === 'behind';
  return {info, short, press: !short};
}
