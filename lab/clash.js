// Vào giao tranh thế nào: việc của mình trong trận này là mở giao tranh, lao vào, ở lại giữ đồng đội, đứng xa gây sát thương hay dồn chiêu,
// giữ khống chế tới lúc nào, ai làm hỏng được khống chế đó, chiêu nào của mình hóa giải khống chế của địch. Trả về kết luận kèm nguyên nhân.
import {known, kitOf, most, mid, once, stalls, unit, usualOf} from './unit.js';
import {HARD, LOCK, isFrontline, isThin, lands, lasts, leansOnAttacks, openerOf, saverOf, swell, targetOf, trouble} from './fight.js';
import {role} from './role.js';
import {measure} from './measure.js';
import {attaches, gives, hosts} from './aid.js';
import {bowOf, braceOf, cageOf, cutOf, dragOf, duskOf, delayedMarkOf, exits, flowOf, hookOf, juggleOf, lanceOf, latchOf, leapOf, loadOf, lureOf, lurkOf, mainOf, muteOf, outranged, parryOf, primed, primeOf, reapOf, rewindOf, setOf, slipOf, spurOf, stillOf, streamOf, surgeOf, tallyOf, trapOf, tugOf, twiceOf, vitalOf, zoneOf, morphs} from './lane.js';

const has = (f, ...words) => words.some(w => f.has.has(w)), own = kit => kit.filter(k => k.key !== 'P'), coolOf = f => f.cd ? mid(f.cd) : 10;
/** Đòn đánh kế tiếp mang theo hiệu ứng: né được, và trượt khi bị mù. */
const byHit = f => has(f, 'hit') || f.damage.some(d => d.when[0] === 'n');

/** Khống chế chắc nhất của một tướng, không tính loại phải đủ điều kiện. Chỉ có loại đó thì đành dùng. `zone`: khống chế phải chuẩn bị trước vài giây, nên không ngắt hay chặn được ai. */
export function pinOf(core, me) {
  const rows = own(kitOf(core, me)).filter(({f}) => !has(f, 'needsAir')).flatMap(({key, f}) => { const [kind] = Object.keys(LOCK).filter(k => has(f, k) && !(has(f, 'guard') && has(f, 'cond'))).sort((a, b) => LOCK[b] - LOCK[a]); return kind ? [{key, kind, hit: byHit(f), bolt: has(f, 'bolt'), ...has(f, 'shot') && !has(f, 'first') && {shot: true}, group: has(f, 'group'), dash: has(f, 'dash', 'blink'), soft: has(f, 'push') && has(f, 'cond', 'primed') ? 'push' : kind, ...primed(core, me, key), ...zoneOf(core, me)?.key === key && {zone: zoneOf(core, me)}, sure: has(f, 'aimed') && has(f, 'dash', 'blink'), range: f.range ?? 300, ally: has(f, 'ally'), w: LOCK[kind] * Math.min(2, lasts(f, kind)) * lands(f) * (key === 'R' ? 0.9 : Math.min(1.2, 14 / coolOf(f)))}] : []; });
  return rows.sort((a, b) => b.w - a.w)[0] ?? null;
}
/** Khống chế tích sẵn ở nội tại là khống chế chính: chiêu cuối mang theo thì trúng cả nhóm, không thì tấn công bằng chiêu thường với xa nhất. `ult` là false: để tự vệ nên lấy chiêu chắc trúng nhất. */
export function loadPin(core, me, ult = true) {
  const load = loadOf(core, me), key = ult ? load?.ult ?? load?.far : load?.sure, f = load && kitOf(core, me).find(k => k.key === key).f;
  return load && {key, kind: load.kind, soft: load.kind, hit: false, bolt: has(f, 'bolt'), group: has(f, 'group'), dash: false, sure: false, range: f.range ?? 300, ally: false, load: true, swift: !has(f, 'shot', 'delay', 'trap'), w: LOCK[load.kind]};
}
/** Chiêu chỉ dùng được khi địch đang bị hất tung, và ai hất tung cho mình: đồng đội trước, không có thì chiêu của chính mình (`who` là null). */
export function airOf(core, me, mates) {
  const key = own(kitOf(core, me)).find(({f}) => has(f, 'needsAir'))?.key, lift = n => own(kitOf(core, n)).filter(({f}) => has(f, 'knockup') && !has(f, 'needsAir')).map(({key: by, f}) => ({by, w: lands(f) * (has(f, 'group') ? 1.4 : 1) * lasts(f, 'knockup')}));
  if (!key) return null;
  const [help] = mates.flatMap(([, who]) => lift(who).map(x => ({who, ...x}))).sort((a, b) => b.w - a.w), [self] = lift(me).sort((a, b) => b.w - a.w), x = help ?? self;
  return x ? {key, who: help?.who ?? null, by: x.by} : null;
}
/** Chạy nhanh gấp đôi trong vài giây thì tới nơi không kém gì lướt. */
const RUSH = 100;
/** Chiêu đưa mình tới mục tiêu, kể cả chiêu phải bắn trúng mới lướt tới. Chiêu cuối dùng để kết liễu thì không phải chiêu để vào, tăng tốc xong bị chậm lại (`tire`) cũng vậy. */
export function goOf(core, me) {
  const rows = own(kitOf(core, me)).filter(({key, f}) => !has(f, 'ally', 'needsAir', 'back', 'recoil', 'tire') && !(has(f, 'needshit') && !has(f, 'dash')) && !(key === 'R' && has(f, 'reset', 'finish')) && (has(f, 'dash', 'blink') && (f.range ?? 450) >= 300 || most(f, 'ms') >= 30)).map(({key, f}) => ({key, dash: has(f, 'dash', 'blink'), leap: has(f, 'dash'), ms: most(f, 'ms'), aimed: has(f, 'aimed'), bolt: has(f, 'bolt'), ...has(f, 'anchor') && {anchor: true}, firm: has(f, 'unstoppable'), ...has(f, 'farthest') && {pierce: true}, ...flowOf(core, me) && {flow: true}, ...has(f, 'push') && has(f, 'aimed') && !has(f, 'cond') && {shove: true}, ...twiceOf(core, me) === key && {again: true}, ...spurOf(core, me)?.go === key && {prime: spurOf(core, me).by}, w: (has(f, 'dash', 'blink') ? 2 + Math.min(1, (f.range ?? 450) / 1000) : most(f, 'ms') >= RUSH ? 2.5 : 0.5) * (key === 'R' ? 0.7 : 1) * (has(f, 'aimed') ? 1.2 : 1)}));
  return rows.sort((a, b) => b.w - a.w)[0] ?? null;
}
/** Chiêu giúp một tướng thoát khỏi người đang áp sát: chiêu thường dùng được trước, chiêu phải đủ điều kiện mới lướt xét sau, chiêu cuối xét cuối. */
export function fleeOf(core, who) {
  const rows = own(kitOf(core, who)).filter(({f}) => exits(f) && !has(f, 'transform')).map(({key, f}) => ({key, w: (key === 'R' ? 100 : 0) + (has(f, 'cond') ? 50 : 0) + coolOf(f)}));
  return rows.sort((a, b) => a.w - b.w)[0]?.key ?? null;
}

/** Chiêu thường mà chính người này dùng thì chiêu `tool` của mình mất tác dụng: chặn một chiêu, chắn hoặc phản đạn, biến mất trong lúc lướt tới mục tiêu. Phải chờ chiêu đó chứ không chỉ chờ chiêu thoát. */
export function barOf(core, who, tool) {
  const gone = f => has(f, 'guard') && !has(f, 'cond') && most(f, 'dr') < 80 || tool.bolt && has(f, 'wall', 'reflect') || has(f, 'untouchable') && has(f, 'aimed');
  return own(kitOf(core, who)).filter(({key, f}) => key !== 'R' && gone(f)).sort((a, b) => coolOf(b.f) - coolOf(a.f))[0]?.key ?? null;
}
/** Người áp sát còn một chiêu khác để chặn hoặc né khống chế của mình, ngoài chiêu dùng để lao tới. */
const dodgeOf = (core, who, pin) => { const go = goOf(core, who)?.key, kit = own(kitOf(core, who)).filter(({key}) => key !== 'R' && key !== go); return kit.find(({f}) => has(f, 'untouchable') && !has(f, 'ally') || has(f, 'guard') && !has(f, 'cond') && most(f, 'dr') < 80 || pin.bolt && has(f, 'wall', 'reflect'))?.key ?? null; };
/** Luôn tàng hình nhờ nội tại: không nhìn thấy từ xa để bắt, cũng không biết được đang ở gần hay xa. */
export const isHidden = (core, who) => has(kitOf(core, who)[0].f, 'sneak');

/** Ai làm hỏng khống chế `pin`, cú lướt `go` hay đòn đánh xa (`shoots`) của mình, bằng chiêu nào. Lá chắn cho đồng đội và người đang bị nhắm tới đứng trước. */
export function spoilOf(core, foes, target, pin, go, shoots = false) {
  const out = [];
  for (const [, who] of foes) for (const {key, f} of kitOf(core, who)) {
    const mine = who === target ? 0.8 : 0, add = (kind, w) => out.push({who, key, kind, w: w + mine});
    // Dịch chuyển tức thời không phải cú lướt nên không bị chặn. Nội tại thì chỉ tính loại chặn được cú lướt: những loại khác đã tính vào chiêu kích hoạt nó.
    if ((go?.flow || go?.leap && go.key !== 'R') && has(f, 'ground')) add('ground', go.flow ? 1.65 : 1.3);
    if (key === 'P') continue;
    // Chiêu chỉ làm chậm thì khiên chặn khống chế không cản được, chỉ tường chắn đạn mới cản được.
    if (pin?.kind === 'slow' && !(has(f, 'wall', 'reflect') && pin.bolt)) continue;
    if (pin && has(f, 'guard') && most(f, 'dr') < 80) add(has(f, 'ally') ? 'shield' : 'guard', has(f, 'ally') ? 1.7 : 1.1);
    if (pin && has(f, 'immune')) add('immune', 1.2);
    if (pin?.hit && has(f, 'dodge')) add('dodge', 1.2);
    if (pin?.hit && has(f, 'blind')) add('blind', 1);
    if (pin?.bolt && has(f, 'reflect')) add('mirror', 1.6);
    if ((shoots || pin?.bolt || go?.bolt) && has(f, 'wall')) add('wall', pin?.kind === 'slow' ? 1.74 : most(f, 'wall') >= 3 || most(f, 'for') >= 3 ? 1.3 : 0.9);
  }
  return out.sort((a, b) => b.w - a.w);
}

/** Chọn một tướng địch rồi lướt tới, không bị chọn làm mục tiêu trong lúc đó. */
export const lunges = f => has(f, 'untouchable') && has(f, 'aimed') && has(f, 'dash');
const AIR = ['knockup', 'push', 'pull', 'banish', 'stasis'];
/** Mỗi tướng địch chỉ lấy chiêu nặng nhất. */
const byFoe = l => l.filter((x, i) => l.findIndex(y => y.who === x.who) === i);
/** Chiêu của mình hóa giải được chiêu của địch: miễn khống chế, chặn một chiêu, chắn đạn, biến mất, hay né đòn đánh. */
/** `leaving`: đang rút, nên chiêu phải chọn một tướng địch để lao tới thì không dùng để né được. */
export function answerOf(core, me, foes, locks, leaving = false) {
  // Chiêu cuối đưa mình về chỗ cũ là đường rút sau khi dồn chiêu (`rewindJob`), không tốn để né một chiêu.
  // Chiêu cuối để kết liễu rồi lùi ra xa cũng vậy, trừ lúc đang rút.
  const kit = own(kitOf(core, me)).filter(({key, f}) => !has(f, 'ally', 'rewind') && !(key === 'R' && !leaving && reapOf(core, me)?.away) && !(leaving && lunges(f))), top = byFoe(locks.filter(x => x.w >= 0.6)).slice(0, 2), shots = locks.filter(x => x.w >= 0.6 && has(kitOf(core, x.who).find(k => k.key === x.key).f, 'bolt'));
  const key = ok => kit.find(k => ok(k.f, k.key))?.key, out = [], add = (kind, k, to) => k && to.length && out.push({kind, key: k, to});
  add('immune', key(f => has(f, 'immune')), top);
  if (!out.length) add('guard', key(f => has(f, 'guard') && most(f, 'dr') < 80), top.slice(0, 1));
  if (!out.length) add('guard', key(f => has(f, 'wall')), shots.slice(0, 1));
  if (!out.length) add('gone', key((f, k) => has(f, 'untouchable') && k !== 'R') ?? key(f => has(f, 'untouchable')), top.slice(0, 1));
  // Đang ở trên không thì không dùng chiêu được, nên hất tung, đẩy và kéo không giải được. Chiêu chỉ xóa làm chậm thì không tính.
  if (!out.length) add('cleanse', key(f => has(f, 'cleanse') && !has(f, 'cond', 'noslow', 'dash')), byFoe(locks.filter(x => x.w >= 0.6 && !AIR.includes(x.kind))).slice(0, 1));
  add('dodge', key(f => has(f, 'dodge')), foes.filter(([lane, n]) => leansOnAttacks(core, n) && role(core, n, lane).harm >= 0.5).sort((a, b) => role(core, b[1], b[0]).harm - role(core, a[1], a[0]).harm).slice(0, 2).map(([, who]) => ({who})));
  return out;
}

/** Khi địch tới được tuyến sau, ưu tiên nguồn sát thương chính đứng xa mà không tự thoát được.
 *  Đồng đội đánh gần lao vào theo vẫn được tính riêng khi tìm người nối tiếp pha mở. */
function treasureOf(core, mates, divers) {
  const thin = mates.filter(([lane, n]) => isThin(core, n, lane)).map(([lane, who]) => ({who, r: role(core, who, lane)}))
    .filter(({r}) => r.harm >= 0.4).sort((a, b) => b.r.harm - a.r.harm);
  const trapped = divers.length ? thin.find(({who, r}) => !r.near && r.harm >= MAIN && !fleeOf(core, who)) : null;
  return (trapped ?? thin[0])?.who ?? null;
}
/** Chiêu lướt duy nhất là chiêu cuối để kết liễu: dùng khi mục tiêu đã thấp máu, không phải đường vào tuyến sau. */
const executes = (core, who) => { const l = own(kitOf(core, who)).filter(({f}) => has(f, 'dash', 'blink', 'untouchable')); return l.length > 0 && l.every(({key, f}) => key === 'R' && has(f, 'reset', 'finish')); };
/** Những tướng đánh gần có cách tới được tuyến sau, kể cả người gây ít sát thương: chỉ khi không có ai như vậy mới nói là địch khó áp sát. */
const COMER = 0.4;
export const comersOf = (core, foes) => foes.filter(([, who]) => !executes(core, who)).map(([lane, who]) => ({who, r: role(core, who, lane)})).filter(({r}) => r.near && r.reach >= COMER).sort((a, b) => b.r.reach - a.r.reach).map(({who}) => who);
/** Không đe dọa được người đứng sau: không tới nơi được, gây ít sát thương và không có chiêu giam, kéo hay khống chế nhắm thẳng. */
export const isCalm = (core, who, lane) => { const r = role(core, who, lane); return !comersOf(core, [[lane, who]]).length && r.harm < 0.5 && !own(kitOf(core, who)).some(({f}) => has(f, 'pull') || has(f, 'aimed') && has(f, 'lock', 'trap', ...HARD)); };
/** Những tướng đánh gần tới được tuyến sau và gây đủ sát thương khi tới nơi, nguy hiểm nhất đứng trước. */
export const diversOf = (core, foes) => foes.filter(([, who]) => !executes(core, who)).map(([lane, who]) => ({who, r: role(core, who, lane)})).filter(({r}) => r.near && r.reach >= 0.6 && r.harm >= 0.3).map(({who, r}) => ({who, w: r.harm * 0.6 + r.burst + r.reach * 0.5})).sort((a, b) => b.w - a.w);
/** Chiêu bắt được người đứng ở tuyến sau: lướt tới, kéo đi, hoặc bắn từ xa. Bị kéo vào giữa đội địch là nặng nhất. */
export function catchOf(core, locks) {
  const rows = locks.map(x => ({...x, f: kitOf(core, x.who).find(k => k.key === x.key).f})).filter(({f}) => f.range >= 600 || has(f, 'dash', 'pull')).map(({f, ...x}) => ({...x, range: f.range ?? 1000, ...has(f, 'ball') && {ball: true}, ...duskOf(core, x.who)?.ult === x.key && {hide: true}, bolt: has(f, 'bolt'), ...setOf(core, x.who, x.key) && {zone: setOf(core, x.who, x.key)}, stops: has(f, 'first', 'firstc') && !(has(f, 'group') && has(f, 'dash')), w: x.w * (has(f, 'pull') ? x.kind === 'pull' ? 4 : 1.5 : 1) * (has(f, 'dash', 'pull') ? 1.3 : 1)}));
  return byFoe(rows.filter(x => x.w >= 0.7).sort((a, b) => b.w - a.w));
}

/** Từ mức này trở lên là nguồn sát thương chính của đội, không nhận việc mở giao tranh. */
const MAIN = 0.58;
// Dưới mức này thì đi đường nào cũng chỉ góp được khống chế và sức chống chịu.
const HARMLESS = 0.1;
const OPEN = 0.75, STURDY = 0.75, GUARD = 0.85, HELP = 0.75, HEAVY = 0.8;
/** Lối chơi của một tướng ở một đường, tính từ bộ chiêu: `melee`, `guard` (hỗ trợ bảo vệ), `shoot` (sát thương đều từ xa), `cast` (dồn chiêu từ xa). */
export function styleOf(core, me, lane) {
  const r = role(core, me, lane);
  if (r.near || r.tough >= STURDY && r.open >= OPEN) return r.harm < (lane === 'support' ? 0.3 : HARMLESS) ? 'shield' : 'melee';
  return lane === 'support' && r.guard >= HELP ? 'guard' : leansOnAttacks(core, me) || r.steady >= 0.7 && r.steady >= r.burst ? 'shoot' : 'cast';
}

/** Chiêu khống chế thường thứ hai, để khi có hai người áp sát thì mỗi người chịu một chiêu. */
function spareOf(core, me, pin) {
  const rows = own(kitOf(core, me)).filter(({key, f}) => key !== 'R' && key !== pin?.key && !has(f, 'cond', 'proc', 'needsAir', 'channel', 'ally')).flatMap(({key, f}) => { const kind = Object.keys(LOCK).filter(k => has(f, k) && k !== 'pull').sort((a, b) => LOCK[b] - LOCK[a])[0]; return kind ? [{key, kind, w: LOCK[kind] * lands(f) * lasts(f, kind)}] : []; }).sort((a, b) => b.w - a.w);
  // Không có khống chế thứ hai thì câm lặng cả nhóm cũng cắt được loạt chiêu của người áp sát.
  const hush = rows[0] ? null : own(kitOf(core, me)).find(({key, f}) => key !== pin?.key && has(f, 'silence') && has(f, 'group') && !has(f, 'self', 'cond'))?.key;
  return rows[0] ? {key: rows[0].key, kind: rows[0].kind} : hush ? {key: hush, kind: 'silence'} : null;
}
const REACHED = 1600, CLOSE = 700, AFAR = 700;
/** Khống chế bay xa, trúng được cả nhóm hoặc xuyên qua người đứng trước: đứng nguyên chỗ mà bắn. */
export const isAfar = pin => Boolean(pin?.shot && pin.range >= AFAR);
/** Chiêu gây sát thương mà địch phải đứng vận, và chiêu của mình ngắt được nó. Bắn từ quá xa hay đang bám vào người khác thì không với tới.
 *  Mỗi chiêu chỉ có một việc: khống chế chính đã dành cho người áp sát khác thì lấy chiêu thứ hai, và chỉ khi đó là chiêu cuối. `hook`: chiêu móc với tới người đứng vận ở xa; `open`: móc và khống chế chính dùng để mở giao tranh nên chỉ còn chiêu thứ hai. `ult`: khống chế chính là chiêu cuối và chưa dùng để mở giao tranh, khi đó chỉ đáng dùng để ngắt một chiêu cuối khác. */
function haltOf(core, me, foes, {pin, spare, diver, hook = null, open = false, ult = false}, up) {
  if (!pin || pin.zone || delayedMarkOf(core, me)?.key === pin.key || !HARD.includes(pin.kind) || pin.key === 'R' && !ult) return null;
  const rows = foes.filter(([, n]) => !attaches(core, n)).flatMap(([l, who]) => own(kitOf(core, who)).filter(({f}) => stalls(f) && f.damage.length && most(f, 'ms') === 0 && !(f.range > REACHED)).map(({key, f}) => ({who, key, far: f.range > CLOSE, w: (key === 'R' ? 1 : 0.4) * role(core, who, l).harm * up(who)})));
  const [x] = rows.filter(x => pin.key !== 'R' || x.key === 'R' && (!x.far || pin.range >= AFAR)).sort((a, b) => b.w - a.w);
  const by = !x ? null : open ? x.key === 'R' && !x.far ? spare?.key : null : hook && x.far && hook.key !== pin.key ? hook.key : !diver || diver === x.who ? pin.key : x.key === 'R' ? spare?.key : null;
  return by ? {who: x.who, key: x.key, by} : null;
}
/** Người dồn chiêu từ xa chỉ giữ khống chế để ngắt chiêu cuối. Có hai người áp sát thì khống chế dành cho họ, trừ khi chính người đứng vận là một trong hai. */
function stopFor(core, me, foes, {pin, divers}, up) {
  const x = haltOf(core, me, foes, {pin}, up);
  return x?.key === 'R' && (divers.length < 2 || divers.slice(0, 2).some(d => d.who === x.who)) ? {...x, ...primed(core, me, x.by)} : null;
}
/** Người phải đứng duy trì chiêu chính đã dùng khống chế chính để giữ mục tiêu trong tầm: chiêu còn lại, kể cả câm lặng, dành để ngắt chiêu cuối. */
function idleOf(core, me, foes, flow, pin, divers, up) {
  const rest = spareOf(core, me, pin);
  return rest && ![flow.key, flow.lure].includes(rest.key) && (HARD.includes(rest.kind) || rest.kind === 'silence') ? stopFor(core, me, foes, {pin: {key: rest.key, kind: 'stun'}, divers}, up) : null;
}
/** Chiêu cuối gọi ra thứ tự đánh được, dùng lượt sau thì khống chế riêng: lượt đó để ngắt chiêu cuối mà địch phải đứng vận, không tốn khống chế tích sẵn. */
function recastOf(core, me, foes, up) {
  const {key, f} = kitOf(core, me).at(-1), kind = key === 'R' && has(f, 'summon') ? HARD.find(k => has(f, k)) : null, x = kind ? haltOf(core, me, foes, {pin: {key: 'again', kind}}, up) : null;
  return x?.key === 'R' ? {...x, by: 'R', kind} : null;
}
/** Chiêu cuối của địch trúng cả nhóm mà phải đứng vận: đáng giữ một khống chế để ngắt. */
const channelOf = (core, foes, up) => foes.filter(([, n]) => !attaches(core, n)).flatMap(([l, who]) => { const {key, f} = kitOf(core, who).at(-1); return key === 'R' && stalls(f) && has(f, 'group') && f.damage.length && !most(f, 'ms') ? [{who, key, w: role(core, who, l).harm * up(who)}] : []; }).sort((a, b) => b.w - a.w)[0] ?? null;
/** Đồng đội nào giữ được cả nhóm tại chỗ, bằng chiêu nào: đó là lúc chiêu diện rộng của mình trúng nhiều người nhất. */
const gatherOf = (core, mates, self) => mates.flatMap(([, who]) => own(kitOf(core, who)).filter(({f}) => has(f, 'group') && !(has(f, 'oath') && pairOf([...mates, self], who) === self[1]) && !has(f, 'cond', 'primed', 'needsAir', 'proc', 'trap') && GATHER.some(k => has(f, k) && lasts(f, k) >= 0.5)).map(({key, f}) => ({who, key, w: (key === 'R' ? 1 : 0) + lasts(f, GATHER.find(k => has(f, k))) * lands(f)}))).sort((a, b) => b.w - a.w)[0] ?? null;
/** Chiêu cuối nảy giữa những người đứng gần nhau: hai người nào sẽ đứng cạnh nhau. Hai người cùng áp sát trước, rồi mục tiêu mỏng và người mỏng thứ hai, không có ai mỏng thì hai người đứng trước. `by`: đồng đội giữ được cả nhóm tại chỗ, đó là lúc nảy được nhiều nhất. `prime`: chiêu dùng trước để đánh dấu mục tiêu, lấy chiêu không phải đi kèm khống chế chính nếu có. */
function bounceJob(core, me, {lane, foes, mates, divers, target, thin}) {
  // Đạn nảy bị tường gió hay chiêu phản chặn lại: tránh người có chiêu đó, không tránh được thì chờ chiêu đó dùng xong.
  const ball = kitOf(core, me).at(-1).f, block = n => has(ball, 'bolt') ? own(kitOf(core, n)).find(({key, f}) => key !== 'R' && has(f, 'wall', 'reflect'))?.key ?? null : null, near = foes.filter(([, n]) => n !== target && !attaches(core, n)).map(([l, who]) => ({who, w: (thin === isThin(core, who, l) ? 1 : 0) + role(core, who, l).harm * 0.3 - (block(who) ? 1.5 : 0)})).sort((a, b) => b.w - a.w)[0]?.who, dive = divers.length > 1, on = dive ? divers.slice(0, 2).map(d => d.who) : [target, near];
  const hold = gatherOf(core, mates, [lane, me]);
  return on[1] ? {key: 'R', kind: null, zone: false, bounce: true, prime: (x => x && (x.alt ?? x.by))(primeOf(core, me)) ?? null, dive, on, bar: on.map(who => ({who, key: block(who)})).find(x => x.key) ?? null, by: hold ? {who: hold.who, key: hold.key} : null} : null;
}
const GATHER = ['suppress', 'stun', 'knockup', 'charm', 'fear', 'taunt', 'sleep', 'polymorph', 'pull', 'root'];
/** Chiêu cuối khống chế cả nhóm từ xa, không phải khống chế chính, cũng chỉ có một việc: ngắt (`halt`), chặn những người cùng áp sát, hoặc trúng mục tiêu cùng một người mỏng nữa (`bomb`). */
function bombJob(core, me, {lane, foes, mates, divers, target, thin, style, pin, up}) {
  const {key, f} = kitOf(core, me).at(-1), zone = has(f, 'arena'), kind = zone ? null : HARD.find(k => has(f, k));
  if (key === 'R' && has(f, 'bounce')) return style === 'cast' ? {bomb: bounceJob(core, me, {lane, foes, mates, divers, target, thin})} : {};
  if (style !== 'cast' || key !== 'R' || !zone && (pin?.key === 'R' || !kind || !has(f, 'group') || !has(f, 'shot') || has(f, 'dash', 'blink', 'channel', 'ally'))) return {};
  const x = zone ? null : channelOf(core, foes, up);
  if (x && (divers.length < 2 || divers.slice(0, 2).some(d => d.who === x.who))) return {halt: {who: x.who, key: x.key, by: key, bow: true, wall: null}};
  if (divers.length > 1) return {bomb: {key, kind, zone, dive: true, on: divers.slice(0, 2).map(d => d.who)}};
  const [next] = thin ? foes.filter(([l, n]) => n !== target && isThin(core, n, l)).sort((a, b) => role(core, b[1], b[0]).harm + (fleeOf(core, b[1]) ? 0 : 0.5) - role(core, a[1], a[0]).harm - (fleeOf(core, a[1]) ? 0 : 0.5)) : [];
  return next ? {bomb: {key, kind, zone, dive: false, on: [target, next[1]]}} : {};
}
/** Chiêu cuối nổ quanh mình, không khống chế và không kèm việc gì khác: chỉ đáng dùng khi có từ hai người đứng gần. `on`: mục tiêu và người dễ đứng cạnh nhất, `by`: đồng đội giữ được cả nhóm tại chỗ. `spur`: trúng xong thì lướt tới được thêm lần nữa bằng chiêu nào. */
const NOVA = ['shot', 'aimed', 'ally', 'trap', 'channel', 'dash', 'blink', 'untouchable', 'unstoppable', 'summon', 'transform', 'finish', 'push', 'pull', 'silence', ...HARD];
function novaOf(core, me, {lane, foes, mates, target, walls}) {
  const {key, f} = kitOf(core, me).at(-1);
  if (key !== 'R' || !has(f, 'group') || !f.damage.length || has(f, ...NOVA) || f.over || f.for) return null;
  const near = walls.length > 1 ? walls.slice(0, 2) : [walls[0] ?? target, foes.filter(([, n]) => n !== (walls[0] ?? target) && !attaches(core, n)).map(([l, n]) => ({n, r: role(core, n, l)})).sort((a, b) => b.r.near - a.r.near || b.r.reach - a.r.reach)[0]?.n];
  const spur = spurOf(core, me), hold = gatherOf(core, mates, [lane, me]);
  return near[1] ? {key, on: near, by: hold ? {who: hold.who, key: hold.key} : null, spur: spur?.ult ? spur.go : null} : null;
}
/** Chiêu cuối hồi theo phần máu đã mất: bật lúc nào (`brace`: kèm chiêu hồi lại sát thương vừa chịu), ai có chiêu kết liễu người thấp máu nên phải bật sớm (`ends`), ai đánh theo máu tối đa nên nhiều máu cũng không giúp được (`gnaw`). */
function surgeJob(core, me, foes, up) {
  const key = surgeOf(core, me);
  if (!key) return null;
  const by = l => l.sort((a, b) => b.w - a.w)[0] ?? null, ends = by(foes.filter(([, n]) => reapOf(core, n)).map(([l, who]) => ({who, key: 'R', w: role(core, who, l).harm * up(who)})));
  const gnaw = by(foes.filter(([l, n]) => !isFrontline(core, n, l)).flatMap(([l, who]) => kitOf(core, who).filter(({key, f}) => key !== 'R' && f.damage.some(d => d.terms.some(t => t.unit === 'max' && mid(t.v) >= GNAW))).map(({key, f}) => ({who, key, w: role(core, who, l).harm * up(who) * (has(f, 'perm') || f.damage.some(d => d.when[0] === 'a') ? 1.5 : 1)}))));
  return {key, brace: braceOf(core, me), ends, gnaw};
}
/** Chiêu cuối đưa mình về chỗ đã đứng vài giây trước, hồi lại phần máu vừa mất: rút trước khi ai kịp kết liễu (`ends`), trước khống chế nào (`next`, nặng nhất đứng trước), hoặc bắt đầu vào từ cạnh ai để quay về đúng chỗ đó (`home`). */
function rewindJob(core, me, foes, {locks, home, up}) {
  const key = rewindOf(core, me);
  if (!key) return null;
  const [ends] = foes.filter(([, n]) => reapOf(core, n)).map(([l, who]) => ({who, key: 'R', w: role(core, who, l).harm * up(who)})).filter(x => x.w >= REAPS).sort((a, b) => b.w - a.w);
  return {key, ends: ends ?? null, next: byFoe(locks.filter(x => x.w >= 0.6 && zoneOf(core, x.who)?.key !== x.key)).sort((a, b) => b.w * up(b.who) - a.w * up(a.who)).map(({who, key: k, kind}) => ({who, key: k, kind})), home};
}
/** Người có chiêu kết liễu phải gây đủ sát thương thì mới đáng đề phòng hơn khống chế. */
const REAPS = 0.4;
/** Mỗi lần trúng mất từng này phần trăm máu tối đa thì mới đáng kể. */
const GNAW = 2.5;
/** Khống chế chính của người bảo vệ là chiêu cuối làm cả nhóm ngưng đọng: không ai trong vùng nhận sát thương, kể cả đồng đội, nên chiêu này để câu giờ chứ không để dồn sát thương ngay. Một trận chỉ có một việc: ngắt chiêu phải đứng vận (`halt`), chặn những người cùng áp sát (`dive`), hoặc giữ hai người mỏng cho đội kịp tới. `on`: những ai phải trúng. */
function freezeOf(core, {foes, divers, style, pin, weak, up}) {
  if (style !== 'guard' || pin?.key !== 'R' || pin.kind !== 'stasis' || !pin.group) return null;
  const x = channelOf(core, foes, up), [a, b] = divers.map(d => d.who);
  if (x && (!b || [a, b].includes(x.who))) return {halt: {who: x.who, key: x.key, by: pin.key, bow: true, wall: null}, on: [x.who], dive: false};
  if (b) return {halt: null, on: [a, b], dive: true};
  const soft = weak ? [] : foes.filter(([l, n]) => n !== a && !attaches(core, n) && isThin(core, n, l)).map(([l, n]) => ({n, w: role(core, n, l).harm + (fleeOf(core, n) ? 0 : 0.5)})).sort((m, n) => n.w - m.w).slice(0, 2).map(m => m.n);
  return soft.length > 1 ? {halt: null, on: soft, dive: false} : {halt: null, on: a ? [a] : [], dive: true};
}
/** Chiêu cuối vận ở chỗ khuất tầm nhìn rồi mới tới nơi làm cả nhóm hoảng sợ: nhắm vào ai (`on`, không có ai mỏng thì người đứng trước) và trúng thêm ai (`next`). `turn`: nhiều người địch tự lao vào tuyến sau thì không đi tìm họ, nấp cạnh người họ nhắm tới (`ward`) rồi phản công. `seen`: tướng địch soi được chỗ nấp. Vào cùng lúc đồng đội mở giao tranh (`by`), đội không có ai mở được thì chính mình mở (`lead`). */
function duskJob(core, me, {foes, mates, target, thin, walls, divers, ward, crowd}) {
  const dusk = duskOf(core, me);
  if (!dusk?.ult) return null;
  const by = leadOf(core, mates), on = thin ? target : walls[0] ?? target, [next] = foes.filter(([l, n]) => n !== on && !attaches(core, n) && (!thin || isThin(core, n, l))).map(([l, n]) => ({n, w: role(core, n, l).harm + (fleeOf(core, n) ? 0 : 0.5)})).sort((a, b) => b.w - a.w);
  return {key: dusk.ult, kind: dusk.kind, on, next: next?.n ?? null, by: by && {who: by.who, key: by.key}, lead: !by, turn: crowd && divers.length > 1 && ward ? {on: divers.slice(0, 2).map(d => d.who), ward} : null, seen: foes.flatMap(([, who]) => { const k = own(kitOf(core, who)).find(({f}) => has(f, 'sight') && !has(f, 'tunnel')); return k ? [{who, key: k.key}] : []; })[0] ?? null};
}
/** Chiêu lướt hồi lại ngay khi hạ gục: hạ được một người là đi tiếp hoặc rút ra được. */
const renewOf = (core, me) => own(kitOf(core, me)).find(({key, f}) => key !== 'R' && has(f, 'takedown') && has(f, 'dash', 'blink'))?.key ?? null;
/** Phải đứng vận chiêu chính: chiêu ngắt đáng chờ nhất của địch. */
function streamJob(core, me, lane, foes, up) {
  const s = streamOf(core, me, lane), [cut] = s ? foes.flatMap(([, who]) => { const x = cutOf(core, who); return x ? [{who, key: x.key, kind: x.kind, clear: outranged(x, s.range), w: (x.key === 'R' ? x.w + 9.1 : x.w) * up(who)}] : []; }).sort((a, b) => b.w - a.w) : [];
  // `cutters`: mọi người ngắt được chiêu này từ trong tầm, nguy hiểm nhất đứng trước.
  return s && {...s, cut: cut ?? null, cutters: foes.flatMap(([, who]) => { const x = cutOf(core, who); return x && !outranged(x, s.range) ? [{who, w: x.w * up(who)}] : []; }).sort((a, b) => b.w - a.w).map(x => x.who)};
}
/** Chiêu cuối khống chế bắn từ rất xa chỉ có một việc. Địch có chiêu cuối trúng cả nhóm mà phải đứng vận thì giữ lại để ngắt (`halt`). Địch áp sát được mà không ai lo thay cho mình thì giữ cho người đó, khi ấy cả hai đều là null. Còn lại thì bắn trước vào mục tiêu mỏng (`volley`): `flee` là chiêu thoát của người này, `by` là người dễ đứng chắn nhất. */
function bowJob(core, me, {foes, mates, divers, target, thin, style, weak, up}) {
  const bow = ['shoot', 'cast'].includes(style) ? bowOf(core, me) : null, busy = divers.length > 1 || divers.length > 0 && !mates.some(([l, n]) => role(core, n, l).guard >= HELP);
  if (!bow) return {};
  const x = channelOf(core, foes, up);
  if (x && (!busy || divers.slice(0, 2).some(d => d.who === x.who))) return {halt: {who: x.who, key: x.key, by: bow.key, bow: true, wall: bow.bolt ? kitOf(core, x.who).find(({key, f}) => key !== 'P' && has(f, 'wall', 'reflect'))?.key ?? null : null}};
  return style === 'shoot' && !busy && thin && !weak ? {volley: {key: bow.key, kind: bow.kind, flee: fleeOf(core, target), by: bow.stops ? blockerOf(core, foes, target) : null}} : {};
}
/** Chiêu cuối gây sát thương cả hàng, không khống chế: nối sau đồng đội giữ được cả nhóm (`by`), không có thì kết liễu mục tiêu mỏng (`on`), địch không có ai mỏng thì chờ hai người đứng trước thẳng hàng (`row`). `mirror`: chiêu phản hoặc chặn đạn, phải chờ hết. */
function lanceJob(core, me, {lane, foes, mates, target, thin, walls, up}) {
  const x = lanceOf(core, me), hold = x ? gatherOf(core, mates, [lane, me]) : null, focus = thin && up(target) > 1;
  if (!x || !hold && !thin && walls.length < 2) return null;
  return {...x, by: hold && !focus ? {who: hold.who, key: hold.key} : null, on: thin ? target : null, row: walls.slice(0, 2), mirror: x.bolt ? ['reflect', 'wall'].flatMap(w => foes.map(([, who]) => ({who, key: own(kitOf(core, who)).find(k => k.key !== 'R' && has(k.f, w))?.key}))).find(x => x.key) ?? null : null};
}
/** Xạ thủ có chiêu đẩy lùi hay khống chế bắn từ xa: giữ để ngắt chiêu cuối phải đứng vận, trừ khi người áp sát là người khác. */
function brakeOf(core, me, foes, {pin, divers}, up) {
  if (!pin || pin.key === 'R' || !(HARD.includes(pin.kind) || pin.kind === 'push') || has(kitOf(core, me).find(k => k.key === pin.key).f, 'trap', 'cond')) return null;
  const near = divers.slice(0, 2).map(d => d.who), x = channelOf(core, near.length ? foes.filter(([, n]) => near.includes(n)) : foes, up);
  return x ? {who: x.who, key: x.key, by: pin.key} : null;
}
/** Làm chậm không giữ được người này: chiêu của họ xóa hoặc miễn làm chậm, hay chiêu thường giúp họ chạy nhanh. */
const shrugs = (core, n) => kitOf(core, n).some(({key, f}) => has(f, 'noslow', 'immune') || key !== 'R' && key !== 'P' && most(f, 'ms') > 0 && !has(f, 'ally'));
/** Đòn đánh nào cũng làm chậm: những tướng đánh gần không có chiêu lướt, đứng xa vừa lùi vừa bắn thì họ khó tới nơi. */
const chillOf = (core, me, foes) => { const {f} = kitOf(core, me)[0]; return f.effects.slow && !f.damage.length && !has(f, 'cond') && leansOnAttacks(core, me) ? foes.map(([l, who]) => ({who, r: role(core, who, l)})).filter(({who, r}) => r.near && stillOf(core, who) && !goOf(core, who)?.dash && !shrugs(core, who)).sort((a, b) => b.r.harm - a.r.harm).map(x => x.who) : []; };
/** Chiêu cuối khống chế mọi người quanh mình: ngoài mục tiêu thì nên trúng thêm ai, người mỏng và không có chiêu thoát đứng trước. */
function ringOf(core, me, foes, pin, target) {
  const f = pin?.key === 'R' && HARD.includes(pin.kind) ? kitOf(core, me).at(-1).f : null;
  if (!f || !has(f, 'group') || has(f, 'shot', 'aimed', 'dash', 'blink', 'ally', 'cond')) return null;
  const [x] = foes.filter(([l, n]) => n !== target && isThin(core, n, l)).map(([l, n]) => ({n, w: role(core, n, l).harm + (fleeOf(core, n) ? 0 : 0.5)})).sort((a, b) => b.w - a.w);
  return x ? {key: 'R', who: x.n} : null;
}
/** Nội tại làm mục tiêu trúng đòn đánh thường chịu thêm sát thương phép: những đồng đội dồn sát thương phép được lợi, mạnh nhất đứng trước. */
const markOf = (core, me, mates) => has(kitOf(core, me)[0].f, 'exposed') ? mates.map(([l, who]) => ({who, r: role(core, who, l)})).filter(({r}) => r.magic >= 0.6 && r.harm >= 0.3).sort((a, b) => b.r.harm - a.r.harm).map(x => x.who) : [];
/** Chiêu của mình làm đòn đánh của một tướng địch trượt hoặc chậm lại, và người nên nhận chiêu đó. */
function curbOf(core, me, foes) {
  const k = own(kitOf(core, me)).find(({f}) => has(f, 'aimed') && has(f, 'blind', 'weaken')), to = foes.filter(([, n]) => leansOnAttacks(core, n)).sort((a, b) => role(core, b[1], b[0]).harm - role(core, a[1], a[0]).harm)[0];
  return k && to ? {key: k.key, kind: has(k.f, 'blind') ? 'blind' : 'weaken', who: to[1]} : null;
}

/** Mình giúp được đồng đội bằng chiêu nào: giữ mạng, chặn hoặc giải khống chế, lá chắn, hồi máu, tăng tốc độ đánh. */
function toolsOf(core, me) {
  const kit = own(kitOf(core, me)), find = ok => kit.find(k => ok(k.f, k.key))?.key ?? null, ally = f => has(f, 'ally');
  return {save: find(f => ally(f) && has(f, 'save')), back: kit.some(({f}) => ally(f) && has(f, 'revive')), guard: find(f => ally(f) && has(f, 'guard')), cleanse: find(f => ally(f) && has(f, 'cleanse')), wall: find(f => has(f, 'wall')), shield: find((f, k) => ally(f) && has(f, 'shield') && k !== 'R') ?? find(f => ally(f) && has(f, 'shield')), mend: find((f, k) => has(f, 'mend') && k !== 'R'), haste: find(f => ally(f) && has(f, 'as'))};
}
/** Tướng đánh gần tự lao được vào địch: vào cùng hoặc giúp từ phía sau, không đứng cạnh để giữ. Người đi đường Rồng là chủ lực nên vẫn được giữ. */
const plunges = (core, lane, who) => { const r = role(core, who, lane); return lane !== 'dragon' && r.near && r.reach >= COMER; };
/** Giữ ai: người nhận sự giúp đỡ mà đội được lợi nhất. Khi không có chiêu trợ giúp, xét ai cần được giữ trước người lao vào. */
/** Chiêu nhắm vào đồng đội, tăng tốc độ đánh cho người đó. */
const hastes = (core, me) => own(kitOf(core, me)).some(({key, f}) => key !== 'P' && has(f, 'ally') && !has(f, 'group') && most(f, 'as') > 0);
function wardOf(core, me, lane, all, foes, divers) {
  if (!all.length) return null;
  // Không bám theo, cũng không nhảy được tới cạnh đồng đội thì ưu tiên giữ người không lao vào địch. Tăng được tốc độ đánh từ xa cho một người sống bằng đòn đánh thì vẫn theo sau người đó (Lulu và Master Yi).
  const calm = attaches(core, me) || leapOf(core, me) ? all : all.filter(([l, n]) => !plunges(core, l, n) || hastes(core, me) && leansOnAttacks(core, n)), mates = calm.length ? calm : all;
  const b = usualOf(core, me, lane), only = l => Object.fromEntries(l), top = gives(core, me) && foes.length > 2 ? hosts(core, unit(core, me, b ? [...b.runes, b.boots, ...b.items.slice(0, 3)] : []), only(mates), only(foes))[0]?.who : null;
  return top ?? treasureOf(core, mates, divers) ?? [...mates].sort((a, c) => role(core, c[1], c[0]).harm - role(core, a[1], a[0]).harm)[0][1];
}

/** Khống chế phải tích đủ đòn: đặt đòn đầu lên ai (`on`), choáng xong người đó không tích thêm được ngay nên chuyển sang ai (`next`). Người áp sát thứ hai đứng trước vì người thứ nhất đã có khống chế chính. */
function tallyJob(core, me, foes, {divers, target, job}) {
  const tally = tallyOf(core, me), worth = ([l, n]) => role(core, n, l).harm + (isThin(core, n, l) ? 0.5 : 0);
  if (!tally) return null;
  const on = job === 'open' ? target : divers[1]?.who ?? divers[0]?.who ?? target, [next] = foes.filter(([, n]) => n !== on && !attaches(core, n)).sort((a, b) => (b[1] === target) - (a[1] === target) || worth(b) - worth(a));
  return {...tally, on, next: next?.[1] ?? null};
}

/** Hỗ trợ đỡ đòn có chiêu móc kéo địch về chỗ mình: bắt được người từ xa mà không phải tự áp sát. Người bay theo chiêu móc thì tính như chiêu lướt. */
const REELS = 0.55;
const reelOf = (core, me, lane) => { const hook = hookOf(core, me); return hook && !hook.carries && styleOf(core, me, lane) === 'shield' ? hook : null; };
/** Tướng này có tự mở giao tranh được cho đội không: tới được đội hình địch và khống chế ngay khi tới. Tướng gây sát thương chính thì không nhận việc này, trừ khi chiêu mở giao tranh thuộc hàng mạnh nhất. */
export function canOpen(core, name, lane) {
  if (!known(core, name)) return false;
  const r = role(core, name, lane), pin = pinOf(core, name);
  return Boolean(pin) && !pin.zone && styleOf(core, name, lane) !== 'guard' && (r.open >= OPEN && (r.harm < MAIN || r.open >= 0.85) && ((go => go && (go.dash || go.ms >= RUSH))(goOf(core, name)) || pin.range >= 800 && r.open >= 0.9) || Boolean(reelOf(core, name, lane)) && r.open >= REELS);
}

/** Người trong đội mở giao tranh được cho mình vào sau, và chiêu người đó dùng. */
export function leadOf(core, mates) {
  const rows = mates.filter(([, n]) => known(core, n)).map(([lane, who]) => { const r = role(core, who, lane), key = openerOf(core, [[lane, who]])?.key ?? null, can = canOpen(core, who, lane); return {who, key: key ?? (can ? reelOf(core, who, lane)?.key ?? goOf(core, who)?.key ?? pinOf(core, who).key : null), w: can || key && r.open >= 0.7 && r.harm < MAIN ? r.open : 0}; });
  return rows.filter(x => x.w && x.key).sort((a, b) => b.w - a.w)[0] ?? null;
}

/** Chiêu chính của mình trượt khi địch lướt đi: `stuck` là những người không có chiêu thoát, người dễ gặp nhất đứng trước. Chiêu nhắm thẳng thì trả về null. */
function aimOf(core, me, lane, foes) {
  const main = mainOf(core, me, lane);
  if (!main?.loose) return null;
  const near = ([l, n]) => { const r = role(core, n, l); return (r.near ? 1 : 0) + r.harm; };
  return {key: main.key, stuck: foes.filter(([, n]) => stillOf(core, n) && !fleeOf(core, n) && !exits(kitOf(core, n).at(-1).f)).sort((a, b) => near(b) - near(a)).map(([, n]) => n)};
}

/** Chiêu hồi sinh đồng đội khi hạ được kẻ vừa hạ gục họ. */
export const avenges = (core, me) => known(core, me) ? own(kitOf(core, me)).find(({f}) => has(f, 'avenge'))?.key ?? null : null;
/** Tướng địch dễ hạ gục người đứng sau nhất: người áp sát được tuyến sau đứng trước, không có thì người dồn sát thương mạnh nhất, tính cả việc tự tới được nơi hay không. */
function killerOf(core, foes, up = () => 1) {
  const [diver] = diversOf(core, foes).sort((a, b) => b.w * up(b.who) - a.w * up(a.who));
  return diver?.who ?? foes.map(([l, n]) => ({n, r: role(core, n, l)})).map(({n, r}) => ({n, w: (r.burst + r.harm * 0.6) * (0.5 + r.reach) * up(n)})).sort((a, b) => b.w - a.w)[0]?.n ?? null;
}
/** Ai dễ bị hạ gục nhất, bởi ai: hạ kẻ đó thì đồng đội hồi sinh. */
function avengeOf(core, me, mates, foes, divers, up) {
  const key = avenges(core, me), mate = key ? treasureOf(core, mates, divers) : null, who = mate && killerOf(core, foes, up);
  return who ? {key, who, mate} : null;
}
/** Chiêu chặn được cú lướt để thoát của người đứng xa. */
const snareOf = (core, me, foes, away) => { const f = away && kitOf(core, me).find(k => k.key === away).f; return f && has(f, 'dash') ? foes.flatMap(([, who]) => kitOf(core, who).filter(k => has(k.f, 'ground')).map(({key}) => ({who, key})))[0] ?? null : null; };
/** Chiêu cuối khóa một người từ rất xa nhưng ai đứng giữa cũng chắn được (`by`: tướng địch dễ chắn nhất). */
const SNIPE = 1500;
const blockerOf = (core, foes, target) => foes.filter(([l, n]) => n !== target && isFrontline(core, n, l)).sort((a, b) => role(core, b[1], b[0]).tough - role(core, a[1], a[0]).tough)[0]?.[1] ?? null;
function snipeOf(core, me, foes, target) {
  const {key, f} = kitOf(core, me).at(-1);
  if (key !== 'R' || !has(f, 'aimed') || !has(f, 'first', 'firstc') || !(f.range >= SNIPE)) return null;
  // Chiêu mà chính mục tiêu dùng để chặn hoặc biến mất, kể cả chiêu cuối: bắn lúc đó là mất trắng.
  const [shun] = own(kitOf(core, target)).filter(({f: x}) => has(x, 'guard') && !has(x, 'cond') && most(x, 'dr') < 80 || has(x, 'untouchable') && !(has(x, 'aimed') && has(x, 'ally')));
  return {key, still: has(f, 'channel'), wait: shun ? {key: shun.key, block: has(shun.f, 'guard')} : null, by: blockerOf(core, foes, target), wall: has(f, 'bolt') ? foes.map(([, who]) => ({who, key: kitOf(core, who).find(k => k.key !== 'P' && k.key !== 'R' && has(k.f, 'wall', 'reflect'))?.key})).find(x => x.key) ?? null : null};
}

/** Chiêu cuối tích được nhiều lượt bắn, bay rất xa và không phải đứng ngắm. */
export const volleys = (core, me) => { const {key, f} = kitOf(core, me).at(-1); return key === 'R' && f.charges > 1 && has(f, 'shot') && f.damage.length > 0 && !has(f, 'channel') ? key : null; };
/** Chiêu cuối nhiều lượt bắn thì bắn dần để cấu rỉa trước giao tranh. `by`: tướng địch dễ chắn nhất khi đạn nổ ở người đầu tiên. `mirror`: chiêu phản lại đạn, phải chờ hết. */
function salvoOf(core, me, foes, target) {
  const key = volleys(core, me), {f} = kitOf(core, me).at(-1);
  if (!key) return null;
  return {key, by: has(f, 'first', 'firstc') ? blockerOf(core, foes, target) : null, mirror: has(f, 'bolt') ? foes.map(([, who]) => ({who, key: own(kitOf(core, who)).find(k => has(k.f, 'reflect'))?.key})).find(x => x.key) ?? null : null};
}
/** Chiêu thường giảm giáp, kháng phép của người trúng: cả đội cùng được lợi khi phải hạ tướng đỡ đòn. */
const softenOf = (core, me) => { const x = own(kitOf(core, me)).find(({key, f}) => key !== 'R' && has(f, 'shred', 'mshred')); return x ? {key: x.key, armor: has(x.f, 'shred'), magic: has(x.f, 'mshred')} : null; };

/** Chiêu cuối lướt tới hai lượt, lượt sau gây thêm sát thương khi mục tiêu ít máu: để dành lượt đó mà kết liễu. */
const closesOf = (core, me) => { const {key, f} = kitOf(core, me).at(-1); return key === 'R' && has(f, 'finish') && has(f, 'dash') && f.damage.length > 1 ? key : null; };
/** Chiêu chỉ cứu được đúng người đã kết ước: coi là người đi cùng đường Rồng. */
const pairOf = (side, who) => { const l = side.find(([, n]) => n === who)?.[0], to = {dragon: 'support', support: 'dragon'}[l]; return side.find(([x]) => x === to)?.[1] ?? null; };
/** Chiêu giữ mạng `x` có cứu được `who` không: chiêu kết ước chỉ cứu người đã chọn, không cứu chính người dùng. */
const savesFor = (core, side, x, who) => !has(kitOf(core, x.who).find(k => k.key === x.key).f, 'oath') || who === pairOf(side, x.who);
/** Người đứng xa sợ ai: bắt được mình bằng một chiêu từ xa thì phải tránh chiêu đó (`catcher`), giữ khống chế chờ họ là đã muộn; còn lại là người áp sát (`divers`). */
export function menaceOf({divers: all, grabs}) {
  const divers = all.filter(d => !grabs.some(g => g.who === d.who && g.w >= 1.5));
  return {divers, catcher: grabs.find(x => !divers.some(d => d.who === x.who)) ?? null};
}

/** Người còn chiêu thoát thì dễ né chiêu móc hơn. */
const SLIPS = 0.75;
/** Người sẽ tự lao vào đội mình thì không cần kéo: để dành chiêu móc cho người đứng sau. */
const COMES = 0.7;
/** Chiêu cuối câm lặng ngay khi kéo trúng người còn chiêu thoát: trong những người mỏng thì ai đáng kéo nhất. `skip`: người đang phải chặn khỏi đồng đội thì không kéo về. Người chặn hoặc phản được chiêu móc thì phải chờ chiêu đó, không phải câm lặng. */
function hushOf(core, foes, hook, up, skip = []) {
  const [x] = foes.filter(([l, n]) => isThin(core, n, l) && !attaches(core, n) && !skip.includes(n) && !barOf(core, n, hook)).map(([l, n]) => ({who: n, flee: fleeOf(core, n), w: role(core, n, l).harm * up(n)})).filter(x => x.flee && x.flee !== 'R').sort((a, b) => b.w - a.w);
  return hook?.hush && x ? {key: hook.hush, who: x.who, flee: x.flee} : null;
}
const MELTS = 0.12;
const meltsOf = (core, me, lane) => { const {deal} = measure(core, me, lane); return deal.share / deal.all >= MELTS ? Object.entries(deal.burn).sort((a, b) => b[1] - a[1])[0][0] : null; };
/** Việc của `me` trong giao tranh này. `strong`: những người đang mạnh hơn hẳn phần còn lại, chỉ biết khi trận đã bắt đầu. Chưa biết địch, hoặc tướng không có trong Core, thì trả về null. */
export function clashPlan(core, {me, lane, allies, enemies, strong = [], weak = false}) {
  // Một trận hỏi việc này nhiều lần với cùng dữ kiện: mỗi thẻ địch, mỗi dòng dặn giữ chiêu. Chỉ giữ kết quả của câu hỏi gần nhất.
  const id = JSON.stringify([me, lane, allies, enemies, strong, weak]), last = once(core, 'clash', () => ({}));
  if (last.id !== id) { last.plan = workOut(core, {me, lane, allies, enemies, strong, weak}); last.id = id; }
  return last.plan;
}
function workOut(core, {me, lane, allies, enemies, strong, weak}) {
  const [foes, mates] = [enemies, allies].map(side => Object.entries(side).filter(([, n]) => known(core, n)));
  if (!known(core, me) || !foes.length) return null;
  // Khi sức đánh lâu nhỉnh hơn loạt chiêu đầu, chỉ tướng mỏng mới ưu tiên dồn chiêu rồi rút.
  // Chiêu móc: bỏ hẳn những người không nên kéo về (`pull`), chỉ xét lại họ khi không còn ai khác.
  const mine = role(core, me, lane), bursts = mine.burst >= 0.6 && mine.burst > mine.steady - (isThin(core, me, lane) ? 0.1 : 0), style = styleOf(core, me, lane), melee = ['melee', 'shield'].includes(style), load = loadOf(core, me), pin = loadPin(core, me) ?? pinOf(core, me) ?? (melee ? dragOf(core, me) : null), go = goOf(core, me), bolts = !melee && (style === 'shoot' || pin?.bolt), up = swell(strong), hook = reelOf(core, me, lane), lures = lureOf(core, foes, hook), rushes = hook ? diversOf(core, foes).map(d => d.who) : [], pull = hook ? foes.filter(([, n]) => !lures.some(x => x.who === n) && !attaches(core, n) && !isHidden(core, n)) : foes.filter(([, n]) => !attaches(core, n)), aim = targetOf(core, me, pull.length ? pull : foes, n => (bolts && kitOf(core, n).some(({f}) => has(f, 'wall')) ? 0.6 : 1) * (!hook ? 1 : (slipOf(core, n) ? SLIPS : 1) * (rushes.includes(n) ? COMES : 1)) * up(n)), target = aim.who, tough = mine.tough >= STURDY;
  const walls = foes.filter(([l, n]) => isFrontline(core, n, l)).map(([, n]) => n), stuns = foes.flatMap(([l, n]) => trouble(core, me, n, l)), of = g => stuns.filter(x => x.group === g).sort((a, b) => b.w - a.w), locks = of('lock'), answers = answerOf(core, me, foes, locks.map(x => ({...x, w: x.w * up(x.who)})).sort((a, b) => b.w - a.w));
  const divers = diversOf(core, foes).sort((a, b) => b.w * up(b.who) - a.w * up(a.who)), star = mates.find(([l, n]) => strong.includes(n) && (!plunges(core, l, n) || ['shield', 'guard'].includes(style) && (Boolean(leapOf(core, me)) || hastes(core, me) && leansOnAttacks(core, n)))), first = Math.max(0, ...mates.map(([l, n]) => role(core, n, l).open)), helper = mates.filter(([, n]) => !attaches(core, n)).map(([l, who]) => ({who, w: role(core, who, l).guard})).filter(x => x.w >= GUARD).sort((a, b) => b.w - a.w)[0]?.who ?? null;
  const helps = ['shield', 'guard'].includes(style), ward = star && (helps || isThin(core, star[1], star[0])) ? star[1] : helps ? wardOf(core, me, lane, mates, foes, divers) : treasureOf(core, mates, divers), stops = pin && !pin.zone && (HARD.includes(pin.kind) || pin.kind === 'push' || pin.kind === 'root');
  // Ở lại khi quá nửa đội địch tới được tuyến sau, hoặc có hai người như vậy mà đội chưa có ai chuyên bảo vệ. Người được giữ đang mạnh thì một người áp sát cũng đủ.
  const hold = Boolean(ward && stops && !pin.dash && mine.harm < 0.5 && (divers.length > 2 || divers.length > 1 && (!helper || helper === ward) || divers.length && star?.[1] === ward));
  // Hỗ trợ đang yếu thì không tự mở giao tranh.
  const best = melee && !weak && mates.length > 1 && mine.open >= first && canOpen(core, me, lane) && (!hook || aim.thin);
  const spare = helps ? spareOf(core, me, pin) : null, job = !melee ? style : best && !(hold && (divers.length > 2 || !go?.dash && !hook || star?.[1] === ward)) ? 'open' : style === 'shield' ? 'guard' : hold ? 'stay' : 'enter';
  // Chiêu cuối nhốt được một người thì dành để bắt mục tiêu, không tính là chiêu để né. Địch mở giao tranh bằng chiêu cuối thì nhảy vào đúng lúc đó để né luôn (`over`) nên không phải chờ; chiêu khác không đáng để giữ.
  const cage = melee ? cageOf(core, me) : null, starter = cage ? leadOf(core, foes.filter(([, n]) => n !== target)) : null, over = starter?.key === 'R' && answerOf(core, me, [], locks.filter(x => x.who === starter.who && x.key === 'R')).some(a => a.key === cage) ? starter.who : null, free = cage ? answers.filter(a => !(a.kind === 'gone' && a.key === cage)) : answers;
  const done = x => x.who === over && x.key === 'R' || free.some(a => a.kind !== 'dodge' && a.to.some(t => t.who === x.who && t.key === x.key)), queue = answers.some(x => x.kind === 'immune') ? [] : byFoe(locks.filter(x => x.w >= (tough ? HEAVY : 0.6))).filter(x => !done(x)).slice(0, 2);
  // Nội tại chặn được khống chế đầu tiên thì người thứ hai trong danh sách không còn phải chờ: bỏ hẳn khỏi danh sách để câu nào cũng theo đó.
  const soak = melee && !weak && has(kitOf(core, me)[0].f, 'guard') && queue.length > 1 ? queue[1] : null, wait = soak ? queue.filter(x => x !== soak) : queue;
  // Không có chiêu lướt mà địch có từ hai tướng đỡ đòn: không tới được tuyến sau, đánh người đứng gần nhất.
  // Chạy nhanh hẳn lên thì vòng qua được hai người chắn, nếu mục tiêu không còn đường thoát.
  const round = go?.ms >= 50 && walls.length < 3 && !fleeOf(core, target), stuck = melee && !go?.dash && !hook && !round && walls.length > 1 && !walls.includes(target), sturdy = [...mates].filter(([l, n]) => isFrontline(core, n, l)).sort((a, b) => role(core, b[1], b[0]).tough - role(core, a[1], a[0]).tough)[0]?.[1] ?? null;
  const nearby = mates.map(([l, who]) => ({who, r: role(core, who, l)})).filter(({r}) => r.near), chase = nearby.filter(({r}) => r.reach >= 0.5 && r.harm >= 0.3).sort((a, b) => (b.r.harm + b.r.reach) * up(b.who) - (a.r.harm + a.r.reach) * up(a.who));
  const freeze = freezeOf(core, {foes, divers, style, pin, weak, up}), turn = mainOf(core, me, lane);
  const bow = bowJob(core, me, {foes, mates, divers, target, thin: aim.thin, style, weak, up}), bomb = bombJob(core, me, {lane, foes, mates, divers, target, thin: aim.thin, style, pin, up});
  const afar = job === 'open' && !go && !hook && isAfar(pin);
  // Chiêu dùng để lao vào mở giao tranh thì không còn để giữ cho việc ngắt chiêu.
  const kept = helps ? haltOf(core, me, foes, {pin, spare, diver: divers[0]?.who, hook, open: Boolean(hook) && job === 'open', ult: job !== 'open'}, up) : null, flow = style === 'cast' && !load ? streamOf(core, me, lane) : null, halt = helps ? (job === 'open' && !hook && kept && [go?.key, pin?.key].includes(kept.by) ? null : kept) : flow ? idleOf(core, me, foes, flow, pin, divers, up) : style === 'cast' && !load ? stopFor(core, me, foes, {pin, divers}, up) : null, split = helps && divers.length > 1 && job !== 'open' && spare && halt?.by !== spare.key;
  // Chiêu nhảy về cạnh đồng đội dành cho người áp sát mà khống chế chính không giữ: khống chế chính đã để ngắt ai thì tính người đó trước. `apart`: có hai việc cho hai người khác nhau.
  const leap = helps && job !== 'open' && divers.length && ward ? leapOf(core, me) : null, held = halt?.by === pin?.key && halt ? halt.who : divers[0]?.who, late = divers.find(d => d.who !== held)?.who, jump = leap ? {key: leap, who: late ?? divers[0].who, apart: Boolean(late)} : null;
  // Chiêu đã có người ngắt thì không cần chắn nữa; `lift` là đồng đội chỉ dùng được chiêu cuối khi mình hất tung địch.
  // Đang giữ một người cụ thể thì chắn đúng chiêu nguy hiểm nhất với người đó, trừ khi có loạt đạn dài che được cho cả đội.
  const shot = helps ? parryOf(core, me, foes.filter(([, n]) => n !== halt?.who), {up}) : null, [dread] = shot && !shot.stream && star?.[1] === ward && ward ? clashPlan(core, {me: ward, lane: star[0], allies: {...Object.fromEntries(mates.filter(([, n]) => n !== ward)), [lane]: me}, enemies}).wait : [], danger = dread && dread.who !== halt?.who ? kitOf(core, dread.who).find(k => k.key === dread.key).f : null, parry = danger && has(danger, 'bolt') ? {...shot, who: dread.who, vs: dread.key, kind: dread.kind, pull: has(danger, 'pull')} : shot, lift = pin?.kind === 'knockup' ? mates.find(([, n]) => own(kitOf(core, n)).some(({key, f}) => key === 'R' && has(f, 'needsAir')))?.[1] ?? null : null;
  // Người mở giao tranh sợ nhất chiêu ngắt được cú lướt, nhất là của tướng chuyên bảo vệ.
  const cut = go?.firm ? null : foes.flatMap(([l, n]) => role(core, n, l).guard >= GUARD ? locks.filter(x => x.who === n && x.kind !== 'root' && x.w >= 0.5 && !has(kitOf(core, n).find(k => k.key === x.key).f, 'cond')) : [])[0] ?? null;
  // Người lao vào còn khống chế thứ hai, hay câm lặng, không dùng để áp sát và không phải chiêu gây sát thương chính: giữ lại để ngắt chiêu cuối mà địch phải đứng vận.
  const loose = melee && !helps ? spareOf(core, me, pin) : null, stray = loose && loose.key !== go?.key && loose.key !== turn?.key && (HARD.includes(loose.kind) || loose.kind === 'silence') ? haltOf(core, me, foes, {pin: {key: loose.key, kind: 'stun'}}, up) : null, tug = melee && !helps && !stray && pin?.key === tugOf(core, me) ? haltOf(core, me, foes, {pin: {key: pin.key, kind: 'stun'}}, up) : null, cuts = stray?.key === 'R' ? stray : tug?.key === 'R' && !tug.far ? tug : null;
  // Câm lặng trước thì mục tiêu không dùng được chiêu để né khống chế chính, nên không phải đợi chiêu đó nữa. Chiêu câm lặng đã giữ để ngắt thì thôi.
  const hushed = melee && pin && !pin.sure && !pin.swift && !cuts && !spoilOf(core, foes, target, pin, null).some(x => x.kind === 'shield') ? muteOf(core, me) : null, slipAway = fleeOf(core, target), mute = hushed && hushed !== pin.key && slipAway ? {key: hushed, slip: slipAway} : null;
  const reap = melee && pin?.key !== 'R' ? reapOf(core, me) : null, reaped = stuck && !afar ? walls[0] ?? target : target, keeper = reap ? stuns.find(x => x.kind === 'save' && savesFor(core, foes, x, reaped)) ?? null : null, others = foes.filter(([, n]) => n !== target && !attaches(core, n)), blasts = own(kitOf(core, me)).filter(({f}) => f.damage.some(d => !['a', 'n'].includes(d.when[0]) && !Number(d.when[0]))).map(k => k.key);
  // Cả trận chờ nhiều nhất một khống chế rồi mới mở giao tranh, không phải của chính mục tiêu. Bắn từ xa thì khống chế thường tầm ngắn không cản được mình.
  const heed = wait.find(x => x.who !== target && !((afar || hook) && x.key !== 'R' && !((kitOf(core, x.who).find(k => k.key === x.key).f.range ?? 300) >= (hook?.range ?? pin.range)))) ?? null;
  // Chiêu chặn lướt của địch làm hỏng cú lướt dùng để vào (`net`). `leaps`: mọi chiêu lướt dùng để vào, kể cả chiêu cuối.
  const spoil = spoilOf(core, foes, target, pin, melee ? go : null, style === 'shoot'), net = spoil.find(x => x.kind === 'ground') ?? null, leaps = net ? [...new Set([go.key, ...own(kitOf(core, me)).filter(({key, f}) => key === 'R' && has(f, 'dash') && has(f, 'aimed') && !has(f, 'ally', 'finish', 'reset')).map(k => k.key)])] : [];
  return {
    job, style, pin, go, vital: vitalOf(core, me), delayedMark: delayedMarkOf(core, me), lurk: lurkOf(core, me), latch: (by => by && turn && by !== turn.key ? {key: turn.key, prime: by} : null)(latchOf(core, me)), renew: renewOf(core, me), target, thin: aim.thin, why: aim.why, near: !aim.thin || stuck && !afar, afar, walls: stuck && !afar ? walls : [], flee: pin?.sure || pin?.swift || cage || mute ? null : fleeOf(core, target), mute, reap: reap && {...reap, stop: keeper && {who: keeper.who, key: keeper.key, others: has(kitOf(core, keeper.who).find(k => k.key === keeper.key).f, 'escort')}}, spurs: melee ? null : foes.flatMap(([, who]) => { const x = spurOf(core, who); return x ? [{who, ...x}] : []; })[0] ?? null, ...(who => ({doom: who, sweep: Boolean(who && reapOf(core, who).away)}))(melee ? null : foes.find(([, n]) => reapOf(core, n))?.[1] ?? null), cage: cage && {key: cage, slip: fleeOf(core, target), loose: !pin?.sure, hook: go?.key === pin?.key && Boolean(go?.anchor), alone: has(kitOf(core, me).at(-1).f, 'scatter'), over}, ample: mates.length + 1 - foes.length > 1, wait, parts: pin && !pin.zone ? divers.slice(0, 2).map(d => ({who: d.who, key: dodgeOf(core, d.who, pin)})).filter(x => x.key) : [], divers, comers: comersOf(core, foes).sort((a, b) => up(b) - up(a)), ward, helper, sturdy, answers: parry ? [...answers.filter(a => a.key !== parry.key), {kind: 'guard', key: parry.key, to: [{who: parry.who, key: parry.vs, w: parry.w}]}] : free, parry, jump, lift, tally: tallyJob(core, me, foes, {divers, target, job}), burst: bursts, lasts: melee && !bursts && mine.steady >= 0.5, melee, locks: byFoe(locks.filter(x => x.w >= 0.6)),
    bar: hook ? barOf(core, target, hook) : pin && !cage ? barOf(core, target, pin) : null, heed: job === 'open' ? heed : null, still: stillOf(core, target) && !morphs(core, target),
    // `trails`: người cần giữ tự lao vào địch nên đi theo sau, không phải đứng cạnh.
    trails: mates.some(([l, n]) => n === ward && plunges(core, l, n)),
    // `held`: khống chế chính đã giữ để ngắt một chiêu cuối nên không còn để mở loạt chiêu của mình.
    surge: melee ? surgeJob(core, me, foes, up) : null, soak, rewind: rewindJob(core, me, foes, {locks, home: sturdy ?? helper ?? ward, up}), undo: rewindOf(core, target) ? {who: target, key: rewindOf(core, target)} : null,
    nova: melee ? novaOf(core, me, {lane, foes, mates, target, walls: !aim.thin || stuck && !afar ? walls : []}) : null, held: Boolean(tug && cuts === tug), spoil, net, leaps, deny: of('deny'), last: stuns.find(x => x.kind === 'undying') ?? null, rescue: blasts.length > 1 && stuns.find(x => x.kind === 'save' && x.who !== target && savesFor(core, foes, x, target) && !['guard', 'shield'].includes(style)) || null,
    opener: job === 'open' ? null : leadOf(core, mates), saver: saverOf(core, mates, lane), front: Boolean(sturdy), tough, known: mates.length, follow: job === 'open' ? (chase[0] ?? nearby.sort((a, b) => b.r.reach - a.r.reach)[0])?.who ?? null : null, ring: job === 'open' || load?.ult ? ringOf(core, me, foes, pin, target) : null, mark: job === 'open' ? markOf(core, me, mates) : [], cut: afar || !go || hook ? null : cut, grabs: catchOf(core, locks), curb: curbOf(core, me, foes), crowd: divers.length > 2 || divers.length > 1 && !helper,
    // Hạ gục mục tiêu đầu xong thì còn ai mỏng để chuyển sang.
    second: (style === 'cast' || melee && bursts) && aim.thin && others.length ? (x => x.thin ? x.who : null)(targetOf(core, me, others, up)) : null, air: airOf(core, me, mates), shot: aimOf(core, me, lane, foes),
    // Chiêu đi xuyên tuyến trước: ai đứng chắn cũng không cản được, trúng rồi thì nối chiêu chính.
    pierce: go?.pierce && aim.thin ? {key: go.key, over: walls.find(n => n !== target) ?? null, then: mainOf(core, me, lane)?.key ?? null} : null,
    // Tầm chiêu ngắn, không có chiêu lướt: mục tiêu mỏng không còn đường thoát thì Tốc Biến tới rồi ra chiêu cuối.
    load: load && {...load, flash: Boolean(load.ult && !weak && aim.thin && !go?.dash && !fleeOf(core, me) && !fleeOf(core, target) && usualOf(core, me, lane)?.spells?.includes('Flash'))},
    // Sát thương theo máu tối đa nằm ở chiêu nào, khi phần đó đủ lớn: tướng đỡ đòn cũng chịu không lâu.
    melts: melee ? null : meltsOf(core, me, lane), bolts: own(kitOf(core, me)).filter(({f}) => has(f, 'bolt') && f.damage.length).map(k => k.key),
    // Các chiêu gây sát thương: khống chế đã giữ cho việc khác thì dồn chiêu bằng những chiêu còn lại.
    blasts, undying: Boolean(ward) && own(kitOf(core, ward)).some(({f}) => has(f, 'undying') && !has(f, 'ally')),
    // Chiêu cuối chỉ có tác dụng quanh mình.
    around: (f => has(f, 'group') && !has(f, 'shot', 'aimed', 'dash', 'blink', 'ally', 'trap') && f.range <= 700)(kitOf(core, me).at(-1).f),
    // Chiêu móc: kéo mục tiêu bằng chiêu nào, ai cản được, không nên kéo ai. Chiêu cuối câm lặng chưa có việc gì khác thì dành cho người còn chiêu thoát vừa bị kéo.
    reel: hook && {...hook, lure: lures[0] ?? null, lures, spoil: spoilOf(core, foes, target, {bolt: hook.bolt}, null)}, hush: hook && !split && halt?.by !== hook.hush ? hushOf(core, foes, hook, up, ward ? divers.map(d => d.who).filter(n => job !== 'open' || n !== target) : []) : null,
    // Chiêu chính chỉ khống chế khi trúng tiếp tường hoặc người đứng phía sau.
    freeze, turn: turn?.back ? {key: turn.key, kind: turn.lock} : null,
    close: melee && closesOf(core, me), bow: Boolean(!melee && bowOf(core, me)), volley: bow.volley ?? null, bomb: bomb.bomb ?? null, stream: melee ? null : streamJob(core, me, lane, foes, up), dusk: melee ? null : duskJob(core, me, {foes, mates, target, thin: aim.thin, walls, divers, ward, crowd: divers.length > 2 || divers.length > 1 && !helper}), chill: melee ? [] : chillOf(core, me, foes),
    juggle: melee || !juggleOf(core, me) ? null : {...juggleOf(core, me), wall: walls[0] ?? null}, prop: juggleOf(core, target) ? {key: juggleOf(core, target).key, stop: own(kitOf(core, target)).find(({key, f}) => key !== 'R' && has(f, 'push'))?.key ?? null} : null, lance: melee || weak ? null : lanceJob(core, me, {lane, foes, mates, target, thin: aim.thin, walls, up}),
    // Chiêu tự thoát thân của người đứng xa.
    // Một chiêu thoát không đủ cho hai người áp sát: bẫy đặt sẵn dưới chân lo người còn lại. `many`: quá nửa đội địch là tướng đỡ đòn.
    lay: !melee && divers.length > 1 ? trapOf(core, me) : null, many: walls.length > 2,
    away: melee ? null : fleeOf(core, me), snare: melee ? null : snareOf(core, me, foes, fleeOf(core, me)), snipe: melee ? null : snipeOf(core, me, foes, target), salvo: melee ? null : salvoOf(core, me, foes, target), soften: melee ? null : softenOf(core, me), avenge: avengeOf(core, me, mates, foes, divers, up), tools: helps ? toolsOf(core, me) : null, spare, halt: helps ? halt : go?.again ? haltOf(core, me, foes, {pin: {key: go.key, kind: 'stun'}}, up) : load?.ult ? recastOf(core, me, foes, up) : bow.halt ?? bomb.halt ?? halt ?? cuts ?? (style === 'shoot' && !bowOf(core, me) ? brakeOf(core, me, foes, {pin, divers}, up) : null), hits: ward ? leansOnAttacks(core, ward) : false, heavy: locks.find(x => x.w >= HEAVY) ?? null,
  };
}
