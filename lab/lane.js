// Đấu một với một ở đường hoặc trong rừng: chiêu chính của mình là gì, địch làm chiêu đó trượt hay mất tác dụng bằng chiêu nào,
// chiêu nào của địch đáng tránh nhất và mình né được không. Trả về kết luận kèm nguyên nhân, không viết câu.
import {attaches} from './aid.js';
import {once, known, kitOf, most, mid, stalls, unit, damageValue, usualOf} from './unit.js';
import {role} from './role.js';
import {HARD, LOCK, PRIMED, isFrontline, isThin, lands, lasts, leansOnAttacks, sprints, trouble} from './fight.js';

const has = (f, ...words) => words.some(w => f.has.has(w)), basic = kit => kit.filter(k => k.key !== 'P' && k.key !== 'R'), coolOf = f => f.cd ? mid(f.cd) : 10;
const DUMMY = {hp: 2000}, TRADE = 10, FAR = 380, BRIEF = 4;
/** Sát thương của một chiêu thường trong một lượt trao đổi, chiêu hồi nhanh được dùng lại. */
const punch = (u, {f}) => f.damage.filter(d => d.when[0] !== 'a').reduce((s, d) => s + damageValue(u, f, d, DUMMY) * d.times * (d.when[0] === 's' ? Math.min(4, most(f, 'for') || f.over || 3) : 1), 0) * Math.min(2, 1 + Math.floor(TRADE / Math.max(4, coolOf(f))) * 0.4) * lands(f);

const SPRAY = 3;
/** Xả liên tục vài giây vào người đang đánh: chỉ đủ sát thương khi đứng lại đánh tiếp. */
const sprays = f => f.over >= SPRAY && f.guessRange && f.damage.length > 0;
/** Đồng đội đã giữ chân được địch thì nối bằng chiêu nào: chiêu thường tự gây sát thương ngay, tối đa hai chiêu. Nội tại, chiêu cần cộng dồn trước và chiêu đẩy địch ra xa thì không tính. Người đánh xa không dùng chiêu thoát, bẫy thì địch đang đứng yên không giẫm vào. */
export const followOf = (core, me) => once(core, `follow ${me}`, () => { const far = unit(core, me, []).range >= FAR; return basic(kitOf(core, me)).filter(({f}) => f.cd && f.damage.some(d => !d.when.length || d.when[0] === 'n') && !(far && exits(f)) && !has(f, 'trap', 'channel', 'wall', 'push', 'stepin', 'brew') && !(has(f, 'cond') && !Object.keys(LOCK).some(k => has(f, k)))).sort((a, b) => has(b.f, 'latch') - has(a.f, 'latch')).slice(0, 2).map(k => k.key); });
/** Chiêu thường gây nhiều sát thương nhất của một tướng. Người đánh xa giữ chiêu thoát để thoát: còn chiêu gây sát thương khác thì lấy chiêu đó. Chiêu xả liên tục vài giây vào người ngay trước mặt phải đứng gần mới trúng, nên cũng nhường chiêu bắn được từ xa. `loose`: địch lướt đi là trượt. `lock`: khống chế kèm theo. `back`: khống chế đó chỉ có khi trúng tiếp tường hoặc người đứng phía sau. */
export const mainOf = (core, me, lane) => once(core, `main ${me} ${lane}`, () => {
  const b = usualOf(core, me, lane), u = unit(core, me, b ? [b.items[0]] : []), rows = basic(kitOf(core, me)).map(k => ({...k, w: punch(u, k)})).filter(k => k.w > 0).sort((x, y) => y.w - x.w), far = u.range >= FAR, top = far && (rows.find(k => !exits(k.f) && !sprays(k.f)) ?? rows.find(k => !exits(k.f))) || rows[0];
  if (!top) return null;
  const {key, f} = top;
  return {key, loose: !has(f, 'aimed', 'hit') && !f.damage.some(d => ['n', 'a'].includes(d.when[0])), lock: Object.keys(LOCK).filter(k => has(f, k)).sort((a, c) => LOCK[c] - LOCK[a])[0] ?? null, ...has(f, 'backstop') && {back: true}};
});
/** Khống chế chỉ có khi mục tiêu vừa dính một chiêu thường khác của chính mình. `by`: chiêu mồi chắc trúng nhất, `alt`: chiêu mồi còn lại. */
export const primeOf = (core, me) => once(core, `prime ${me}`, () => {
  const kit = basic(kitOf(core, me)), x = kit.find(({f}) => has(f, 'primed')), kind = x && Object.keys(LOCK).filter(k => has(x.f, k)).sort((a, b) => LOCK[b] - LOCK[a])[0], [by, alt] = kit.filter(({f}) => has(f, 'prime')).sort((a, b) => lands(b.f) - lands(a.f));
  return kind && by ? {key: x.key, kind, by: by.key, alt: alt?.key ?? null} : null;
});
/** Chiêu dính lên mục tiêu mà tự nó chưa gây sát thương, phải đánh trúng thêm một lần mới nổ: luôn dùng trước chiêu chính. */
export const latchOf = (core, me) => once(core, `latch ${me}`, () => basic(kitOf(core, me)).find(({f}) => has(f, 'latch'))?.key ?? null);
/** Chiêu mồi đi kèm khi khống chế bằng chiêu `key`. */
export const primed = (core, me, key) => { const x = primeOf(core, me); return x?.key === key ? {prime: x.by} : {}; };
/** Chiêu cuối hồi theo phần máu đã mất rồi hồi dần nhiều giây, không kèm sát thương hay khống chế: bật lúc máu đã giảm nhưng chưa quá thấp. */
export const surgeOf = (core, me) => once(core, `surge ${me}`, () => { const {key, f} = kitOf(core, me).at(-1), own = (w, ...u) => (f.effects[w] ?? []).some(e => e.terms.some(t => u.includes(t.unit))); return key === 'R' && !f.damage.length && has(f, 'for') && !has(f, 'ally') && own('hp', 'miss') && own('heal', 'own', 'miss') ? key : null; });
/** Chiêu bật quanh mình, hết giờ hồi lại một phần sát thương vừa chịu, phải trúng địch mới hồi đủ: chỉ đáng bật khi đứng sát địch. */
export const braceOf = (core, me) => once(core, `brace ${me}`, () => basic(kitOf(core, me)).find(({f}) => has(f, 'recover') && has(f, 'group') && has(f, 'needshit'))?.key ?? null);
/** Người đánh gần ném được một chiêu làm chậm ở xa: không giữ chân được ai nhưng đủ để đồng đội theo kịp. `heals`: trúng thì hồi máu. */
export const dragOf = (core, me) => once(core, `drag ${me}`, () => { const x = unit(core, me, []).range < FAR && basic(kitOf(core, me)).find(({f}) => has(f, 'shot') && most(f, 'slow') >= 30 && !has(f, 'cond', 'dash', 'blink', ...Object.keys(LOCK))); return x ? {key: x.key, kind: 'slow', soft: 'slow', bolt: has(x.f, 'bolt'), first: has(x.f, 'first'), heals: has(x.f, 'heal'), often: coolOf(x.f) <= 6} : null; });
/** Chiêu lướt tới mục tiêu (`go`) hồi lại gần như ngay khi mục tiêu đang mang dấu của chiêu khác: luôn phải trúng chiêu đặt dấu (`by`) trước. `ult`: chiêu cuối cũng đặt dấu nên trúng xong lại lướt được thêm lần nữa. */
export const spurOf = (core, me) => once(core, `spur ${me}`, () => { const kit = basic(kitOf(core, me)), go = kit.find(({f}) => has(f, 'stamped') && has(f, 'dash')), by = go && kit.find(({key, f}) => key !== go.key && has(f, 'stamp')), last = kitOf(core, me).at(-1); return by ? {go: go.key, by: by.key, ult: last.key === 'R' && has(last.f, 'stamp') ? last.key : null} : null; });
/** Chiêu nối ngay sau khi áp sát: chiêu chỉ mạnh ở nửa ngoài vùng tác dụng thì đứng sát không trúng được nửa đó, nên lấy chiêu gây sát thương khác. */
const nextOf = (kit, main, open) => has(kit.find(k => k.key === main).f, 'outer') ? kit.find(({key, f}) => ![main, open].includes(key) && f.damage.length)?.key ?? main : main;
/** Chiêu mà địch phải dính thì mình mới dồn được cả bộ. Chiêu chính đã kèm khống chế thì là nó; không thì là chiêu khống chế phải bắn trúng, `then` là chiêu chính nối tiếp. Chiêu chính của người đánh gần hồi liên tục thì lúc nào cũng có, nên chiêu phải trúng mới lướt tới nơi được là chiêu mở đầu. `late`: chiêu đó nổ trễ nên chỉ chắc trúng khi địch đang bị khống chế. `stops`: dừng ở mục tiêu trúng đầu tiên, kể cả lính. */
const keyOf = (core, me, lane) => once(core, `key ${me} ${lane}`, () => {
  const main = mainOf(core, me, lane), load = loadOf(core, me), kind = f => HARD.filter(k => has(f, k)).sort((a, c) => LOCK[c] * lasts(f, c) - LOCK[a] * lasts(f, a))[0];
  if (load) return {key: load.sure, loose: false, lock: load.kind};
  const spur = spurOf(core, me);
  if (spur) return {key: spur.by, loose: true, lock: null, then: spur.go, spur: true};
  if (!main || main.lock) return main;
  const tally = tallyOf(core, me);
  if (tally?.key === main.key) return {...main, tally: tally.hits, stops: tally.stops};
  const [top] = basic(kitOf(core, me)).filter(({f}) => kind(f) && !has(f, 'aimed', 'proc', 'cond', 'needsAir', 'channel')).sort((a, b) => lasts(b.f, kind(b.f)) - lasts(a.f, kind(a.f)));
  const kit = basic(kitOf(core, me)), quick = coolOf(kit.find(k => k.key === main.key).f) < BRIEF && unit(core, me, []).range < FAR, tug = kit.find(({key}) => key === tugOf(core, me) && key !== main.key), reach = quick && kit.find(({key, f}) => key !== main.key && has(f, 'dash') && has(f, 'shot') && has(f, 'bolt') && !has(f, 'back')), open = top ?? (reach || tug);
  return open ? {key: open.key, loose: true, lock: kind(open.f) ?? (open === tug ? 'pull' : null), then: nextOf(kit, main.key, open.key), ...has(kit.find(k => k.key === main.key).f, 'slowshot') && {late: true}, stops: has(open.f, 'first'), ...primed(core, me, open.key)} : main;
});
/** Chiêu khống chế thường có hai lượt dùng: trượt, hoặc địch lướt đi mất, thì vẫn còn lượt sau. Bẫy và chiêu phải đủ điều kiện mới khống chế thì không tính. */
export const twiceOf = (core, me) => once(core, `twice ${me}`, () => basic(kitOf(core, me)).find(({f}) => f.charges > 1 && HARD.some(k => has(f, k)) && !has(f, 'trap', 'cond', 'proc', 'needsAir'))?.key ?? null);
/** Nội tại tích sẵn một khống chế từ trước, chiêu gây sát thương kế tiếp mang theo. `sure`: chiêu thường chắc trúng nhất, `far`: chiêu thường với xa nhất, `open`: chiêu thường tường chắn đạn không cản được, `ult`: chiêu cuối khi nó cũng mang theo được. */
export const loadOf = (core, me) => once(core, `load ${me}`, () => {
  const [{f}] = kitOf(core, me), kind = HARD.find(k => has(f, k)), rows = basic(kitOf(core, me)).filter(k => k.f.damage.length).sort((a, b) => lands(b.f) - lands(a.f) || coolOf(a.f) - coolOf(b.f)), last = kitOf(core, me).at(-1);
  return has(f, 'loaded') && kind && rows.length ? {kind, sure: rows[0].key, far: [...rows].sort((a, b) => (b.f.range ?? 0) - (a.f.range ?? 0))[0].key, open: rows.find(k => !has(k.f, 'bolt'))?.key ?? null, ult: has(f, 'loadult') && last.f.damage.length ? last.key : null} : null;
});
/** Khống chế ở nội tại phải trúng cùng một mục tiêu đủ `hits` đòn trong vài giây, đòn đánh của đồng đội cũng được tính. `key`: chiêu thường đặt đòn đầu tiên từ xa, `stops`: lính đứng chắn được chiêu đó. */
export const tallyOf = (core, me) => once(core, `tally ${me}`, () => {
  const [{f}] = kitOf(core, me), kind = has(f, 'tally') ? HARD.find(k => has(f, k)) : null, [x] = kind ? basic(kitOf(core, me)).filter(k => k.f.damage.length && !has(k.f, 'ally')).sort((a, b) => coolOf(a.f) - coolOf(b.f)) : [];
  return x ? {kind, key: x.key, hits: most(f, 'tally'), stops: has(x.f, 'first')} : null;
});
/** Khống chế phải chuẩn bị trước vài giây nên luôn đi đầu, không bao giờ kịp để ngắt hay chặn ai. Hai loại: vùng đặt từ xa mà chính người dùng phải bước vào (`go`: chiêu lướt để bước vào), và dấu đặt lên một người rồi chờ đủ giờ mới đánh (`hex`; `wait`: chờ mấy giây, `go`: chiêu lao tới, `shred`: dấu còn giảm kháng phép). */
export const zoneOf = (core, me) => once(core, `zone ${me}`, () => {
  const kit = basic(kitOf(core, me)), x = kit.find(({f}) => has(f, 'stepin', 'brew')), kind = x && HARD.find(k => has(x.f, k)), hex = Boolean(x) && has(x.f, 'brew');
  return kind ? {key: x.key, kind, go: kit.find(k => k.key !== x.key && (hex ? has(k.f, 'dash', 'blink') : exits(k.f)))?.key ?? null, ...hex && {hex: true, wait: most(x.f, 'brew'), shred: has(x.f, 'mshred')}} : null;
});
/** Chiêu cuối đưa người dùng về chỗ đã đứng vài giây trước và hồi lại phần máu vừa mất: đường rút sau khi dồn chiêu, không phải cách áp sát hay chạy trốn từ xa. */
export const rewindOf = (core, me) => once(core, `rewind ${me}`, () => { const {key, f} = kitOf(core, me).at(-1); return key === 'R' && has(f, 'rewind') ? key : null; });
/** Chiêu này của `who` có phải loại khống chế phải chuẩn bị trước không, và là loại nào. */
export const setOf = (core, who, key) => { const x = zoneOf(core, who); return x?.key === key ? x.hex ? 'hex' : 'step' : null; };
/** Nội tại tàng hình để đi lại: chỉ trở lại khi rời giao tranh vài giây. */
export const lurkOf = (core, me) => once(core, `lurk ${me}`, () => { const [{key, f}] = kitOf(core, me); return key === 'P' && has(f, 'invis') && has(f, 'sneak'); });
const AFAR = 1500, WORLD = 20000;
/** Chiêu cuối khống chế cứng bắn được từ ngoài tầm với của địch. `stops`: dừng ở người đầu tiên trúng phải, `world`: tới được mọi chỗ trên bản đồ. */
export const bowOf = (core, me) => once(core, `bow ${me}`, () => {
  const {key, f} = kitOf(core, me).at(-1), kind = HARD.find(k => has(f, k));
  return key === 'R' && kind && has(f, 'shot') && !has(f, 'dash', 'blink', 'channel', 'cond', 'ally') && f.range >= AFAR ? {key, kind, stops: has(f, 'first', 'firstc'), bolt: has(f, 'bolt'), world: f.range >= WORLD} : null;
});
/** Chiêu cuối gây sát thương cả hàng, tới được khắp bản đồ, không khống chế ai. `twice`: bay về nên trúng hai lượt. */
export const lanceOf = (core, me) => once(core, `lance ${me}`, () => {
  const {key, f} = kitOf(core, me).at(-1);
  return key === 'R' && has(f, 'shot') && has(f, 'group') && f.damage.length && f.range >= WORLD && !has(f, 'dash', 'blink', 'channel', 'cond', 'ally', 'first', 'firstc') && !HARD.some(k => has(f, k)) ? {key, twice: has(f, 'returns'), bolt: has(f, 'bolt')} : null;
});
/** Chiêu cường hóa đòn đánh rồi để rơi một vật phải đi bắt lại. `fuel`: chiêu hồi lại ngay khi bắt được. */
export const juggleOf = (core, me) => once(core, `juggle ${me}`, () => {
  const kit = basic(kitOf(core, me)), x = kit.find(({f}) => has(f, 'catch'));
  return x ? {key: x.key, fuel: kit.find(({f}) => has(f, 'caught'))?.key ?? null} : null;
});
/** Địch ở cùng đường nhắm được chỗ vật rơi bằng chiêu nào (`risk`): khống chế mạnh nhất không cần chọn mục tiêu, `trap` là bẫy đặt sẵn. */
export function jugglePlan(core, me, across, told = () => false) {
  const x = known(core, me) ? juggleOf(core, me) : null;
  if (!x) return null;
  const rows = across.filter(n => known(core, n) && !attaches(core, n)).flatMap(who => trouble(core, me, who).filter(t => t.group === 'lock' && !['P', 'R'].includes(t.key) && t.kind !== 'push').map(t => ({who, key: t.key, w: t.w, f: kitOf(core, who).find(k => k.key === t.key).f})));
  const [risk] = rows.filter(({f}) => !has(f, 'aimed', 'hit', 'cond', 'proc', 'primed', 'needsAir') && !f.damage.some(d => d.when[0] === 'n')).sort((a, b) => told(a) - told(b) || b.w - a.w);
  return {...x, risk: risk ? {who: risk.who, key: risk.key, trap: has(risk.f, 'trap')} : null};
}
/** Ở chiều ngược lại: địch cùng đường phải đi bắt vật rơi thì chỗ rơi là chỗ nhắm chiêu không cần chọn mục tiêu của mình. */
export function baitPlan(core, me, lane, across) {
  const who = across.find(n => known(core, n) && juggleOf(core, n)), kit = who && known(core, me) ? basic(kitOf(core, me)) : [], aims = ({f}) => has(f, 'shot', 'trap') && !has(f, 'aimed', 'ally', 'hit', 'cond', 'primed', 'dash', 'blink') || chainOf(core, me)?.go && has(f, 'dash') && has(f, 'shot') && !has(f, 'aimed'), locks = ({f}) => Object.keys(LOCK).some(k => k !== 'push' && has(f, k));
  const main = kit.length ? mainOf(core, me, lane)?.key : null, x = kit.filter(aims), by = x.find(locks) ?? x.find(k => k.key === main) ?? x[0];
  return by ? {who, key: juggleOf(core, who).key, by: by.key} : null;
}
/** Chiêu thường vừa tăng tốc độ đánh vừa giúp mình chạy nhanh: bật đúng lúc hỗ trợ của mình giữ chân được địch. Chiêu hỗ trợ còn dùng được lên đồng đội thì đã có việc khác. */
export const rushOn = (core, me) => basic(kitOf(core, me)).find(({f}) => rushing(f))?.key ?? null;
const rushing = f => has(f, 'as') && most(f, 'ms') >= 40 && !f.damage.length && !has(f, 'ally', 'cond', 'invis');
export function rallyPlan(core, {me, lane, allies}) {
  const mate = lane === 'dragon' ? allies.support : null, by = mate && known(core, me) && known(core, mate) ? rushOn(core, me) : null;
  if (!by) return null;
  const chain = chainOf(core, mate), hook = hookOf(core, mate), grip = gripOf(core, mate), lock = chain ? {key: chain.then, kind: chain.kind} : hook ? {key: hook.key, kind: 'pull'} : grip?.key !== 'R' && grip?.kind && !['slow', 'push'].includes(grip.kind) && !has(kitOf(core, mate).find(k => k.key === grip.key).f, 'ally') ? grip : null;
  return lock ? {who: mate, key: lock.key, kind: lock.kind, by} : null;
}
/** Đẩy lùi hay khống chế bắn từ xa của xạ thủ ngắt được chiêu cuối mà đối thủ cùng đường phải đứng yên để dùng. */
export function stallPlan(core, me, lane, across) {
  const pin = known(core, me) && unit(core, me, []).range >= FAR && role(core, me, lane).magic < 0.5 ? basic(kitOf(core, me)).find(({f}) => has(f, 'push', ...HARD) && has(f, 'shot') && !has(f, 'cond', 'trap', 'first', 'primed')) : null;
  const who = pin && across.find(n => known(core, n) && !attaches(core, n) && (f => stalls(f) && has(f, 'group') && f.damage.length && !most(f, 'ms'))(kitOf(core, n).at(-1).f));
  return who ? {who, key: 'R', by: pin.key, wall: has(pin.f, 'bolt') ? basic(kitOf(core, who)).find(({f}) => has(f, 'wall', 'reflect'))?.key ?? null : null} : null;
}
/** Chiêu thường đưa một tướng ra khỏi chỗ đang đứng mà không cần trúng ai: lướt, biến mất, tàng hình, hoặc chạy nhanh hẳn lên. `self`: hỏi cho chính mình, khi đó chiêu chỉ tới được chỗ đồng đội không tính, vì không phải lúc nào cũng có đồng đội đứng đúng chỗ. Tàng hình phải đủ điều kiện mới có (`cond`) thì chỉ còn trông vào phần chạy nhanh. */
export const slipOf = (core, who, self = false) => {
  const rows = basic(kitOf(core, who)).filter(({f}) => !(self && has(f, 'ally')) && !has(f, 'aimed', 'needshit', 'needsAir', 'sneak') && (has(f, 'dash', 'blink', 'untouchable', 'invis') || sprints(f)) && !(has(f, 'ally') && !has(f, 'dash', 'blink'))).map(({key, f}) => { const leap = has(f, 'dash', 'blink', 'untouchable'), veil = has(f, 'invis') && !has(f, 'cond'); return {key, fast: !leap && !veil, hide: !leap && veil, w: coolOf(f) + (has(f, 'cond') ? 100 : 0)}; });
  return rows.sort((a, b) => a.w - b.w)[0] ?? null;
};

/** Ngoài chiêu `key` ra thì tướng này không còn chiêu lướt hay chiêu biến mất nào khác, tính cả chiêu cuối và chiêu lướt tới đồng đội. */
export const spentOf = (core, who, key) => !kitOf(core, who).some(k => k.key !== key && (has(k.f, 'dash', 'blink', 'untouchable') || has(k.f, 'invis') && !has(k.f, 'sneak')));
/** Chạy nhanh suốt mấy giây thì vừa dùng chiêu xong là lúc khó trúng nhất: phải đợi hết tác dụng. */
const LINGER = 2;
const lastsLong = f => sprints(f) && Math.max(0, ...f.effects.ms.map(e => e.for ? mid(e.for) : most(f, 'for'))) >= LINGER;

/** Có chiêu thường nào giúp rời chỗ hay biến mất không, kể cả chiêu phải trúng địch hoặc cần điều kiện. */
const leaves = kit => kit.some(({key, f}) => key !== 'R' && (has(f, 'dash', 'blink', 'untouchable') || has(f, 'invis') && !has(f, 'sneak')));

/** Chiêu này tự đưa mình ra khỏi chỗ nguy hiểm được ngay: không cần trúng ai, không phải đứng vận. */
export const exits = f => has(f, 'dash', 'blink', 'untouchable') && !has(f, 'aimed', 'needshit', 'needsAir', 'ally', 'back', 'channel') || has(f, 'invis') && !has(f, 'sneak');

/** Chiêu thường làm địch không chọn được mình làm mục tiêu: tàng hình ngay, hoặc biến mất trong chốc lát. */
const veilOf = (core, who) => basic(kitOf(core, who)).filter(({f}) => !has(f, 'ally', 'cond') && (has(f, 'untouchable') || has(f, 'invis') && !has(f, 'sneak'))).sort((a, b) => coolOf(a.f) - coolOf(b.f))[0]?.key ?? null;
/** Chiêu cuối vừa lướt tới vừa mạnh hơn khi mục tiêu còn ít máu: có nó thì hạ được người không có chiêu thoát. */
const killOf = (core, who, lane) => { const {f} = kitOf(core, who).at(-1); return spurOf(core, who)?.ult || has(f, 'dash', 'blink') && has(f, 'finish') && !has(f, 'ally') || has(f, 'aimed') && f.damage.length && !has(f, 'dash', 'blink', 'ally', 'channel') && unit(core, who, []).range >= FAR && !loadOf(core, who) && keyOf(core, who, lane)?.lock ? 'R' : null; };

/** Đòn vào đúng hướng điểm yếu gây sát thương chuẩn; chiêu cuối mở nhiều điểm yếu quanh cùng một mục tiêu. */
export const vitalOf = (core, me) => once(core, `vital ${me}`, () => {
  const [p, ...rest] = kitOf(core, me), last = rest.at(-1), dash = basic(kitOf(core, me)).find(({f}) => has(f, 'dash', 'onhitx'));
  return has(p.f, 'vital') && dash ? {go: dash.key, ult: has(last.f, 'vital') ? last.key : null, count: most(last.f, 'vital'), pure: p.f.damage.some(d => d.type === 't')} : null;
});
/** Chiêu cuối bám vào tướng rồi mới khống chế: ném trước khi áp sát, không dùng để ngắt ngay. */
export const delayedMarkOf = (core, me) => once(core, `delayed mark ${me}`, () => {
  const {key, f} = kitOf(core, me).at(-1);
  return key === 'R' && has(f, 'delayedmark') ? {key, go: basic(kitOf(core, me)).find(({f}) => has(f, 'dash') && has(f,'aimed'))?.key ?? null} : null;
});
/** Chiêu cuối chọn một tướng rồi nhốt lại trong một vùng: còn chiêu lướt cũng không ra được, nên không phải đợi người đó hết chiêu thoát. */
export const cageOf = (core, me) => once(core, `cage ${me}`, () => { const {key, f} = (known(core, me) ? kitOf(core, me).at(-1) : null) ?? {}; return key === 'R' && has(f, 'lock') && has(f, 'aimed') ? key : null; });
/** Chiêu cuối kết liễu người còn ít máu và nhắm thẳng nên không né được: mạnh hơn khi mục tiêu thấp máu, hồi lại khi hạ gục, hoặc gây sát thương chuẩn. */
export const endsOf = (core, who) => once(core, `ends ${who}`, () => { const {key, f} = kitOf(core, who).at(-1); return key === 'R' && has(f, 'aimed') && !has(f, 'channel', 'untouchable') && (has(f, 'finish', 'reset') || f.damage.some(d => d.terms.some(t => t.unit === 'miss' || d.type === 't' && !t.unit))) ? key : null; });
/** Chiêu cuối chỉ để kết liễu, không kèm khống chế nên không có việc nào khác; có kèm lướt thì phải là loại hạ gục xong dùng lại được, vì khi đó lướt chỉ là cách ra đòn. `pure`: sát thương chuẩn; `grow`: hạ gục bằng chiêu này thì mạnh lên mãi; `beast`: lên quái to còn mạnh hơn. Chiêu mạnh hơn gấp đôi lên người ít máu rồi đưa mình ra xa (`away`) cũng chỉ có việc này. */
export const reapOf = (core, me) => once(core, `reap ${me}`, () => { const {key, f} = kitOf(core, me).at(-1); return key === 'R' && has(f, 'recoil') && most(f, 'finish') >= 2 ? {key, pure: false, grow: false, beast: false, away: true} : endsOf(core, me) && !(has(f, 'dash', 'blink') && !has(f, 'reset')) && !has(f, 'lock', 'ally', ...HARD) ? {key: 'R', pure: f.damage.some(d => d.type === 't'), grow: has(f, 'grow'), beast: has(f, 'beast'), ...has(f, 'reset') && {again: true}, ...bleedOf(core, me)?.ult && {ripe: bleedOf(core, me).hits}} : null; });
/** Câm lặng cả nhóm ngay trước mặt, không phải ngắm: dùng trước thì địch không lướt hay chắn được chiêu theo sau. */
export const muteOf = (core, me) => once(core, `mute ${me}`, () => basic(kitOf(core, me)).find(({f}) => has(f, 'silence') && has(f, 'group') && !has(f, 'self', 'cond', 'aimed', 'shot'))?.key ?? null);
/** Chiêu cuối của đối thủ làm họ không bị khống chế, và khống chế chính của mình sẽ phí nếu dùng lúc đó. */
export const numbOf = (core, me, foe) => { const ult = known(core, foe) && kitOf(core, foe).at(-1), main = known(core, me) && basic(kitOf(core, me)).find(({key, f}) => key !== 'P' && !has(f, 'ally', 'self') && ['stun', 'knockup', 'taunt', 'charm', 'fear', 'sleep', 'suppress'].some(w => has(f, w))); return ult && main && has(ult.f, 'immune') && !has(ult.f, 'ally') ? {who: foe, vs: ult.key, key: main.key} : null; };
/** Chiêu của `foe` làm đòn đánh thường hỏng: né đòn hay gây mù. */
const foilOf = (core, foe) => { const x = basic(kitOf(core, foe)).find(({f}) => has(f, 'dodge', 'blind')); return x ? {key: x.key, kind: has(x.f, 'blind') ? 'blind' : 'dodge'} : null; };
/** Hai đòn đánh cường hóa mà đòn sau phải chờ một nhịp (`pure`: đòn sau gây sát thương chuẩn), và chiêu của `foe` làm đòn đánh hỏng (`foil`). */
const beatOf = (core, me, foe) => { const x = basic(kitOf(core, me)).find(({f}) => has(f, 'paced')); return x ? {key: x.key, pure: x.f.damage.some(d => d.type === 't'), foil: foilOf(core, foe)} : null; };
/** Chiêu chỉ đủ tác dụng ở nửa ngoài vùng: `slow`, `bleed` là những gì nửa trong không có, ngoài hồi máu. */
const rimOf = (core, me) => { const x = basic(kitOf(core, me)).find(({f}) => has(f, 'outer')); return x ? {key: x.key, slow: has(x.f, 'slow'), bleed: Boolean(bleedOf(core, me))} : null; };
/** Nội tại đặt cộng dồn chảy máu lên mục tiêu, đủ `hits` thì mạnh hẳn: đánh dài là có lợi. `ult`: chiêu cuối cũng mạnh theo số cộng dồn đó, `again`: hạ gục thì dùng lại được ngay, `pure`: gây sát thương chuẩn. */
export const bleedOf = (core, me) => once(core, `bleed ${me}`, () => { const [{f}] = kitOf(core, me), {key, f: last} = kitOf(core, me).at(-1); return has(f, 'bleed') ? {hits: most(f, 'bleed'), ult: key === 'R' && has(last, 'ripe') ? key : null, again: has(last, 'reset'), pure: last.damage.some(d => d.type === 't')} : null; });
/** Người đánh gần kéo mọi địch ngay trước mặt lại: đó là cách mở đầu khi không có khống chế nào chắc hơn. Chiêu bắn từ xa hay dừng ở người đầu tiên là chiêu móc, không tính. */
export const tugOf = (core, me) => once(core, `tug ${me}`, () => unit(core, me, []).range < FAR ? basic(kitOf(core, me)).find(({f}) => has(f, 'pull') && has(f, 'group') && !has(f, 'shot', 'first', 'dash', 'push', 'cond', ...HARD))?.key ?? null : null);

/** Nội tại của mình chặn khống chế đầu tiên: chiêu khống chế nào của `foe` dễ trúng mình nhất, không rõ chiêu nào thì `key` là null. */
const soakOf = (core, me, foe) => { const x = sharpOf(core, me, foe).find(x => LOCK[x.kind]); return x ? {key: x.key} : kitOf(core, foe).some(({key, f}) => key !== 'R' && Object.keys(LOCK).some(k => has(f, k))) ? {key: null} : null; };
/** Chiêu của chính mình chặn được một khống chế, không tính chiêu dùng cho đồng đội. */
const guardOf = (core, me) => basic(kitOf(core, me)).find(({f}) => has(f, 'guard') && !has(f, 'ally') && most(f, 'dr') < 80)?.key ?? null;
/** Nội tại cho lướt ngay sau mỗi chiêu. `spend`: chiêu tung ra để lấy lượt lướt mà vẫn giữ được chiêu chính và chiêu chặn khống chế; `drag`: chiêu đó còn làm chậm mạnh. */
export const flowOf = (core, me) => once(core, `flow ${me}`, () => {
  const [passive] = kitOf(core, me), main = mainOf(core, me)?.key, ward = guardOf(core, me);
  if (!has(passive.f, 'aftercast') || !has(passive.f, 'dash', 'blink')) return null;
  const rows = basic(kitOf(core, me)).sort((a, b) => (a.key === main) - (b.key === main) + 2 * ((a.key === ward) - (b.key === ward)) || coolOf(a.f) - coolOf(b.f)), [x] = rows;
  return {spend: x.key, drag: most(x.f, 'slow') >= 60};
});

/** Không có cách nào rời chỗ bằng chiêu thường, kể cả lướt qua lính hay qua tướng khác. */
export const stillOf = (core, who) => !slipOf(core, who) && !leaves(kitOf(core, who));
/** Chiêu cuối đổi dạng rồi mới lướt được (Yunara): không có chiêu nào để chờ dùng xong, nhưng cũng không được nói là không có chiêu thoát. */
export const morphs = (core, who) => { if (!known(core, who)) return false; const {f} = kitOf(core, who).at(-1); return has(f, 'transform') && exits(f); };

// Giáp từ nội tại không mất khi chiêu hết tác dụng. Chỉ dặn lùi nếu chiêu vẫn cường hóa đòn đánh.
function plateOf(kit) {
  for (const {key, f} of basic(kit)) {
    if (has(f, 'ally')) continue;
    const armor = [...(f.effects.armor ?? []), ...(f.effects.resist ?? [])].filter(e => e.terms.some(t => !t.unit && mid(t.v) >= 25));
    if (armor.some(e => !e.when.includes('perm'))) return {key, hit: false};
    if (armor.length && f.damage.some(d => ['a', 'n'].includes(d.when[0]))) return {key, hit: true};
  }
  return null;
}
/** Chiêu thường của `foe` đáng tránh nhất với `me`. `dodge`: không nhắm thẳng nên né được bằng cách di chuyển; `swing`: đi kèm đòn đánh kế tiếp, lùi ra khỏi tầm đánh là thoát; `veil`: chiêu phải chọn mục tiêu, và chiêu của mình làm địch không chọn được; `stops`: dừng ở mục tiêu trúng đầu tiên nên lính chắn được; `link`: nhắm thẳng nhưng là dây nối, lùi ra xa là mất khống chế; `trap`: bẫy nằm chờ dưới đất, đứng ngoài là được, không phải chiêu để lướt né; `wall`: chỉ khống chế khi mình đứng gần tường (`slam`), hoặc gần tường hay ngay sau một mục tiêu khác (`back`). */
const PULLED = 2.5, AFTER = 0.5, FELT = 0.3;
function sharpOf(core, me, foe) {
  const hush = leansOnAttacks(core, me) ? 0.35 : 0.9, free = basic(kitOf(core, me)).some(({f}) => has(f, 'noslow')) ? 0.4 : 1, rows = trouble(core, me, foe).filter(x => x.group === 'lock' && x.key !== 'R' && x.key !== 'P').map(({key, kind, w}) => ({key, kind, w}));
  for (const {key, f} of basic(kitOf(core, foe))) {
    if (has(f, 'silence') && !has(f, 'self')) rows.push({key, kind: 'silence', w: hush * lasts(f, 'silence') * lands(f)});
    // Không né được nhưng hết ngay sau một giây thì không đáng phải chờ.
    if (most(f, 'slow') >= 30 && (!has(f, 'aimed') || f.effects.slow.some(e => e.for && mid(e.for) >= 2))) rows.push({key, kind: 'slow', w: most(f, 'slow') / 100 * lands(f) * 0.9 * free});
  }
  // Bị kéo tới nơi thì chịu luôn mọi chiêu còn lại; chiêu đi kèm đòn đánh của người có chiêu kéo chỉ là phần nối tiếp.
  const veil = veilOf(core, me), kit = kitOf(core, foe), of = key => kit.find(k => k.key === key).f, reels = x => LOCK[x.kind] && has(of(x.key), 'pull'), pulls = rows.some(reels), swings = key => has(of(key), 'hit') || of(key).damage.some(d => d.when[0] === 'n');
  // Chiêu hồi dưới bốn giây thì không có lúc nào để chờ.
  // Bẫy tích nhiều lượt được đặt sẵn từ trước nên cũng không có lúc nào là đã dùng xong.
  return rows.filter(x => coolOf(of(x.key)) >= BRIEF && !(has(of(x.key), 'trap') && of(x.key).charges > 1)).map(x => ({...x, w: x.w * (reels(x) ? PULLED : pulls && swings(x.key) ? AFTER : 1), dodge: !has(of(x.key), 'aimed'), swing: swings(x.key), veil: has(of(x.key), 'aimed') || swings(x.key) ? veil : null, stops: has(of(x.key), 'first'), ...setOf(core, foe, x.key) && {zone: setOf(core, foe, x.key)}, ...has(of(x.key), 'aimed') && has(of(x.key), 'link') && {link: true}, ...has(of(x.key), 'trap') && !has(of(x.key), 'aimed', 'shot', 'dash') && {trap: true}, ...has(of(x.key), 'backstop', 'slam') && {wall: has(of(x.key), 'slam') ? 'slam' : 'back'}})).sort((a, b) => b.w - a.w);
}

/** Kèo giữa `me` và `foe`: `block` là chiêu chặn được khống chế của mình (`wall`: chỉ chặn đạn bay tới), `slip` là chiêu giúp địch ra khỏi chiêu chính của mình, `hop` là chiêu lướt qua lính, `gone` là chiêu biến mất trong chốc lát, `net` là chiêu chặn mình lướt (P là nội tại), `kill` là chiêu cuối hạ được địch mỏng không có chiêu thoát, `saved`: chiêu cuối của địch giữ mạng được cho chính họ nên chưa kết liễu được, `first` là nội tại chặn khống chế đầu tiên. `tied`: chiêu lướt của mình phải móc vào địa hình nên không kịp dùng để né; `poke`: đánh xa, chiêu chính dùng để cấu rỉa nên không phải đợi địch hết chiêu thoát; `dive`: chiêu lướt của mình cũng gây sát thương nên áp sát được khi địch hết đường thoát, người đánh xa thì chỉ khi chiêu đó được hồi lại sau khi hạ gục, vì nhảy vào rồi là hết đường lui; `spray`: chiêu xả liên tục, chỉ dùng khi đứng lại đánh tiếp được; `flow`: lướt nhờ nội tại sau mỗi chiêu, khi đó `jab` là chiêu bay thẳng gây nhiều sát thương nhất của địch, lướt sang bên là né được; `parry`: chiêu của mình chặn khống chế nào của địch; `load`: khống chế tích sẵn ở nội tại, `comes` là chiêu đối thủ đánh gần dùng để áp sát, `slip` là chiêu giúp địch thoát trước khi bị khống chế; `charge`: mình đánh xa còn địch áp sát bằng chiêu `key` rồi khống chế ngay bằng `then`. Không có trong Core thì trả về null. */
/** Chỉ không trúng chiêu trong chốc lát rồi vẫn đứng nguyên chỗ cũ: chưa ra khỏi tầm của một chiêu đứng vận. */
const lingers = f => !has(f, 'dash', 'blink', 'invis') && has(f, 'untouchable') && most(f, 'untouchable') < 1.5;
/** Chiêu cuối có tầm ngắn hơn hẳn chiêu đang vận thì đứng ngoài tầm là đủ, không phải chờ cả phút. */
export const outranged = (cut, range) => Boolean(cut?.key === 'R' && cut.range && range && cut.range + 100 <= range);
/** Chiêu chính phải đứng vận mới gây đủ sát thương (Aurelion Sol, Fiddlesticks). `lure`: chiêu của mình giữ mục tiêu lại trong tầm. */
export const streamOf = (core, me, lane) => once(core, `stream ${me} ${lane}`, () => {
  const m = known(core, me) ? mainOf(core, me, lane) : null;
  if (!m || m.lock || !has(kitOf(core, me).find(k => k.key === m.key).f, 'channel')) return null;
  const [x] = basic(kitOf(core, me)).filter(({key, f}) => key !== m.key && !has(f, 'dash', 'blink', 'ally')).flatMap(({key, f}) => { const kind = Object.keys(LOCK).filter(k => has(f, k)).sort((a, b) => LOCK[b] - LOCK[a])[0]; return kind ? [{key, kind, w: LOCK[kind] * lands(f)}] : []; }).sort((a, b) => b.w - a.w);
  return {key: m.key, lure: x?.key ?? null, kind: x?.kind ?? null, range: kitOf(core, me).find(k => k.key === m.key).f.range ?? null};
});
const CUTS = [...HARD, 'banish', 'stasis', 'push', 'pull', 'silence'];
const REEL = 850, JOINS = 0.75;
/** Chiêu móc từ xa: bay thẳng, dừng ở người đầu tiên trúng phải rồi kéo về. `carries`: mình cũng bay tới chỗ người đó nên không đưa địch vào giữa đội mình. `then`: khống chế cứng ở tầm gần, chỉ với tới sau khi đã kéo. `hush`: chiêu cuối làm câm lặng. */
export const hookOf = (core, me) => once(core, `hook ${me}`, () => {
  const kit = basic(kitOf(core, me)), hook = kit.find(({f}) => has(f, 'pull') && has(f, 'shot') && has(f, 'first') && f.range >= REEL), kind = f => HARD.find(k => has(f, k)), last = kitOf(core, me).at(-1);
  if (!hook) return null;
  const then = kit.find(({key, f}) => key !== hook.key && kind(f) && !has(f, 'cond', 'proc', 'needsAir', 'channel'));
  return {key: hook.key, range: hook.f.range, bolt: has(hook.f, 'bolt'), carries: has(hook.f, 'dash'), then: then ? {key: then.key, kind: kind(then.f)} : null, hush: last.key === 'R' && has(last.f, 'silence') && !has(last.f, 'self') ? last.key : null};
});
/** Kéo những tướng này về là đưa khống chế diện rộng vào giữa đội mình: họ muốn áp sát và khống chế được mọi người quanh mình. Nặng nhất đứng trước. */
export function lureOf(core, foes, hook) {
  if (!hook || hook.carries) return [];
  return foes.flatMap(([lane, who]) => {
    const kit = kitOf(core, who), r = role(core, who, lane), last = kit.at(-1), mark = HARD.find(k => has(kit[0].f, k)), around = f => has(f, 'group') && !has(f, 'shot', 'aimed', 'cond', 'ally');
    const rows = r.near && r.open >= JOINS ? kit.filter(({key, f}) => key !== 'P' && around(f) && !(has(f, 'channel') && key !== 'R')).flatMap(({key, f}) => { const kind = HARD.find(k => has(f, k)); return kind ? [{who, key, kind, w: LOCK[kind] * lasts(f, kind) * (key === 'R' ? 2 : 1)}] : []; }) : [];
    // Chiêu cuối đánh liên tục quanh mình, cộng với khống chế tích dần ở nội tại.
    if (mark && around(last.f) && last.f.over >= 2 && has(last.f, 'for')) rows.push({who, key: last.key, kind: mark, w: LOCK[mark] * lasts(kit[0].f, mark) * 2});
    return rows.sort((a, b) => b.w - a.w).slice(0, 1);
  }).sort((a, b) => b.w - a.w);
}
/** Chiêu nào của tướng này ngắt được một chiêu đang vận: chiêu thường trước, không có mới tới chiêu cuối. Trói chân không ngắt được. Chiêu hồi lại trước khi mình vận xong thì chờ cũng vô ích; khống chế phải chuẩn bị trước thì dùng rồi vẫn chưa ngắt, chờ nó chỉ làm mình dính. */
export const cutOf = (core, foe) => once(core, `cut ${foe}`, () => kitOf(core, foe).filter(({key, f}) => key !== 'P' && !has(f, 'needsAir', 'stepin', 'brew') && (key === 'R' || coolOf(f) > BRIEF) && CUTS.some(k => has(f, k)) && !(has(f, 'silence') && has(f, 'self'))).map(({key, f}) => ({key, kind: CUTS.find(k => has(f, k)), range: f.range ?? null, w: lands(f) * Math.min(1.2, 14 / coolOf(f)) * (has(f, 'cond') ? 0.5 : 1) - (key === 'R' ? 9 : 0)})).sort((a, b) => b.w - a.w)[0] ?? null);
/** Ngoài chiêu `but`, địch còn áp sát được bằng gì: `more` là chiêu thường phải chờ thêm, `quick`: có chiêu hồi quá nhanh hoặc phải đủ điều kiện nên không chờ được, `ult`: chiêu cuối cũng lướt tới được. */
const chaseOf = (kit, but) => {
  const leaps = f => has(f, 'dash', 'blink') && !has(f, 'ally', 'back', 'wallwalk', 'recoil', 'needsAir'), rows = basic(kit).filter(({key, f}) => key !== but && leaps(f)), slow = ({f}) => coolOf(f) > BRIEF && !has(f, 'cond');
  return {more: rows.filter(slow).map(k => k.key), quick: rows.some(k => !slow(k)), ult: leaps(kit.at(-1).f)};
};
/** Chiêu cuối giữ được mạng cho chính người dùng: còn chiêu đó thì không hạ gục được. Chiêu chỉ cứu đồng đội thì không tính. */
const savesSelf = (core, who) => { const {f} = kitOf(core, who).at(-1); return has(f, 'save', 'undying') && !has(f, 'oath', 'ferry', 'escort'); };
export function lanePlan(core, me, foe, lane) {
  if (!known(core, me) || !known(core, foe)) return null;
  const main = keyOf(core, me, lane), theirs = kitOf(core, foe), slip = slipOf(core, foe), step = slipOf(core, me, true), [passive] = theirs, chase = unit(core, me, []).range >= FAR ? chainOf(core, foe) : null, ranged = n => unit(core, n, []).range >= FAR, far = ranged(foe) && !ranged(me);
  // Chiêu chặn được đúng một chiêu hay một khống chế: phải đợi địch dùng rồi mới ra chiêu chính.
  // Lá chắn kèm chặn khống chế vẫn để sát thương đi qua lớp khiên: chỉ đáng chờ khi khống chế của mình đủ lâu, hoặc mình cần nó để giữ mục tiêu lại.
  const load = loadOf(core, me), stream = streamOf(core, me, lane), firm = main?.tally || main?.lock && (load || lasts(kitOf(core, me).find(k => k.key === main.key).f, main.lock) >= 0.5) || stream?.lure;
  const guard = main ? basic(theirs).find(({f}) => has(f, 'guard', 'immune') && !(has(f, 'ally') && !has(f, 'shield', 'mshield')) && most(f, 'dr') < 80 && (firm || most(f, 'guard') > 0 && !has(f, 'shield', 'mshield')))?.key ?? null : null;
  const wall = !guard && main && has(kitOf(core, me).find(k => k.key === main.key).f, 'bolt') ? basic(theirs).find(({f}) => has(f, 'wall', 'reflect'))?.key ?? null : null, block = guard ?? wall;
  // Lướt bằng cách chọn mục tiêu và hồi nhanh: còn lính đứng gần là còn chỗ để lướt đi.
  const hop = !slip && basic(theirs).find(({f}) => has(f, 'dash') && has(f, 'aimed') && (has(f, 'reset') || coolOf(f) <= 7))?.key || null;
  const flow = flowOf(core, me), edge = sharpOf(core, me, foe), ward = guardOf(core, me), lock = ward ? edge.find(x => LOCK[x.kind] && x.w >= FELT && !x.zone) : null;
  // Đứng ở tầm móc thì chiêu ngắn hơn của địch không tới được mình, nên không phải chờ.
  const hook = hookOf(core, me), sharp = hook && main?.key === hook.key ? edge.filter(x => (theirs.find(k => k.key === x.key).f.range ?? 300) >= hook.range || has(theirs.find(k => k.key === x.key).f, 'dash')) : edge;
  const jab = flow ? basic(theirs).filter(({f}) => has(f, 'shot') && f.damage.length && coolOf(f) >= BRIEF).map(k => ({key: k.key, w: punch(unit(core, foe, []), k)})).sort((a, b) => b.w - a.w)[0]?.key ?? null : null;
  // Chiêu chính cũng lướt, kể cả chiêu phải trúng địch mới lướt tới: bị chặn lướt thì hỏng cả chiêu.
  const rush = main && !(step && !step.fast && step.key !== main.key) && has(kitOf(core, me).find(k => k.key === main.key).f, 'dash') ? main.key : null;
  const comes = (load || stream) && !ranged(foe) ? closeOf(core, foe) : null;
  const plate = role(core, me, lane).magic < 0.3 ? plateOf(theirs) : null, leap = step && !step.fast ? kitOf(core, me).find(k => k.key === step.key).f : null;
  const mute = muteOf(core, me), latch = latchOf(core, me), poke = Boolean(main && ranged(me) && !main.lock && !main.then && main.key !== step?.key), own = main && kitOf(core, me).find(k => k.key === main.key).f, saved = savesSelf(core, foe);
  return {
    saved, vital: vitalOf(core, me) && {...vitalOf(core, me), foil: foilOf(core, foe)}, delayedMark: delayedMarkOf(core, me) && {...delayedMarkOf(core, me), wall: basic(theirs).find(({f}) => has(f, 'wall', 'reflect'))?.key ?? null, slip: slip?.key ?? null}, latch: main && latch !== main.key ? latch : null, stuck: (by => { const x = by && mainOf(core, foe, lane); return x && x.key !== by && has(theirs.find(k => k.key === x.key).f, 'first') ? {by, then: x.key} : null; })(latchOf(core, foe)), screen: poke && has(own, 'first'), brisk: poke && main.loose && coolOf(own) <= 6,
    mute: mute && main?.loose && main.key !== mute ? {key: mute, bites: !leansOnAttacks(core, foe)} : null, reap: reapOf(core, me), brace: !ranged(foe) ? braceOf(core, me) : null, lob: (x => x?.often && x.key === main?.key && !main.lock ? x : null)(dragOf(core, me)), soak: has(kitOf(core, me)[0].f, 'guard') ? soakOf(core, me, foe) : null, spurs: spurOf(core, foe),
    main, stream: stream && {...stream, comes, cut: cutOf(core, foe), clear: outranged(cutOf(core, foe), stream.range), out: slip && !lingers(theirs.find(k => k.key === slip.key).f) ? slip.key : null}, charge: chase && {key: chase.go, then: chase.then, kind: chase.kind, miss: !has(theirs.find(k => k.key === chase.go).f, 'aimed')}, again: Boolean(main) && twiceOf(core, me) === main.key, hop: main?.loose ? hop : null, load: load && {...load, comes, slip: slip && !slip.fast ? slip.key : null}, gone: load ? basic(theirs).find(({f}) => has(f, 'untouchable') && !has(f, 'ally'))?.key ?? null : main?.loose && !slip ? basic(theirs).find(({f}) => has(f, 'untouchable') && has(f, 'aimed'))?.key ?? null : null, step: step && !step.fast ? step.key : null, tied: Boolean(leap && has(leap, 'anchor')), poke, dive: leap && has(leap, 'dash') && !has(leap, 'recoil') && leap.damage.length && (!ranged(me) || has(leap, 'reset')) ? step.key : null, spray: ranged(me) ? basic(kitOf(core, me)).find(({key, f}) => key !== main?.key && sprays(f))?.key ?? null : null, near: !ranged(foe), cage: cageOf(core, me), beat: beatOf(core, me, foe), rim: rimOf(core, me), bleed: bleedOf(core, me) && {...bleedOf(core, me), foil: foilOf(core, foe)}, drips: bleedOf(core, foe), bulky: isFrontline(core, foe, lane), chase: chaseOf(theirs, slip?.key), kick: ranged(me) ? kickOf(core, me, foe) : null, hook: hookOf(core, foe)?.key ?? null, trio: trioOf(core, me, lane), hex: zoneOf(core, me)?.hex ? zoneOf(core, me) : null, rewind: rewindOf(core, me) && {key: 'R', ends: reapOf(core, foe)?.key ?? null}, block, wall: Boolean(wall), slip: main?.loose && slip ? slip.key : null, run: Boolean(slip?.fast), long: Boolean(slip?.fast && lastsLong(theirs.find(k => k.key === slip.key).f)), spent: Boolean(slip && spentOf(core, foe, slip.key)), hide: Boolean(slip?.hide), still: stillOf(core, foe), later: stillOf(core, foe) && exits(theirs.at(-1).f), far,
    flow, jab, parry: lock ? {key: ward, vs: lock.key, kind: lock.kind} : null, net: flow || step && !step.fast && has(kitOf(core, me).find(k => k.key === step.key).f, 'dash') || rush ? [...basic(theirs), passive].find(({f}) => has(f, 'ground'))?.key ?? null : null, rush, kill: !saved && stillOf(core, foe) && !exits(theirs.at(-1).f) && isThin(core, foe, lane) ? killOf(core, me, lane) : null,
    ducks: main?.tally ? basic(theirs).find(({f}) => has(f, 'dodge'))?.key ?? null : null, plate: plate?.key ?? null, plateHit: plate?.hit ?? false,
    first: main?.lock && has(passive.f, 'guard', 'immune') ? HARD.includes(main.lock) || ['push', 'pull'].includes(main.lock) ? main.lock : null : null, sharp,
  };
}

/** Bộ chiêu mở giao tranh của người đánh gần: `go` nhắm thẳng hoặc bắn trúng rồi lướt tới, `then` khống chế ngay tại chỗ (`kind`). `shove`: `go` còn đẩy mục tiêu ra xa nên phải nối `then` liền. */
export const chainOf = (core, me) => once(core, `chain ${me}`, () => {
  const kit = basic(kitOf(core, me)), kind = f => HARD.filter(k => has(f, k)).sort((a, b) => LOCK[b] * lasts(f, b) - LOCK[a] * lasts(f, a))[0];
  const go = unit(core, me, []).range < FAR && kit.find(({f}) => has(f, 'dash') && has(f, 'aimed', 'needshit') && !has(f, 'ally', 'back', 'needsAir', 'reset'));
  const [then] = go ? kit.filter(({key, f}) => key !== go.key && kind(f) && !has(f, 'cond', 'proc', 'needsAir', 'channel', 'dash')).sort((a, b) => lasts(b.f, kind(b.f)) - lasts(a.f, kind(a.f))) : [];
  return then ? {go: go.key, then: then.key, kind: kind(then.f), shove: has(go.f, 'push')} : null;
});
/** Trúng chiêu `key` rồi thì đòn đánh thường kế tiếp bắn được từ xa gấp đôi. */
export const farHit = (core, me, key) => { const kit = kitOf(core, me); return has(kit[0].f, 'farhit') && has(kit.find(k => k.key === key).f, 'netted'); };
/** Chiêu thường làm chậm mạnh rồi đưa mình lùi lại: giữ cho lúc đối thủ dùng `vs` để lao tới. Chiêu nhảy tường hay tới chỗ đồng đội thì không tính. Người đánh xa chỉ lao thẳng vào mình khi chiêu đó làm chậm hoặc khống chế nơi đáp xuống. `pinned`: cú lao nhắm thẳng và khống chế ngay, nên chiêu lùi chỉ dùng được sau khi hết khống chế. */
const HEAVY = 50;
const kickOf = (core, me, foe) => {
  const key = basic(kitOf(core, me)).find(({f}) => has(f, 'recoil') && most(f, 'slow') >= HEAVY)?.key, vs = key && closeOf(core, foe), f = vs && kitOf(core, foe).find(k => k.key === vs).f, lands = vs && (unit(core, foe, []).range < FAR || most(f, 'slow') > 0 || HARD.some(k => has(f, k))), pinned = lands && has(f, 'aimed') && !has(f, 'cond') && [...HARD, 'root'].find(k => has(f, k));
  return lands ? {key, vs, ...farHit(core, me, key) && {far: true}, ...pinned && {pinned}} : null;
};
/** Xạ thủ đánh thường xa hơn hẳn xạ thủ địch: đứng ngoài tầm của họ mà vẫn đánh được mỗi khi họ tiến lên. Hầu hết xạ thủ hơn kém nhau dưới mức này nên lợi thế nhỏ hơn không đáng nói; người có chiêu tăng tầm đánh thì bắn trả được nên cũng không tính. Pháp sư đi đường Rồng sống nhờ chiêu nên không tính. */
const OUTREACH = 125;
export const outreaches = (core, me, foe) => known(core, me) && known(core, foe) && role(core, me, 'dragon').magic < 0.5 && unit(core, me, []).range - unit(core, foe, []).range >= OUTREACH && !kitOf(core, foe).some(({f}) => has(f, 'reach'));
/** Nội tại kích hoạt khi đủ ba đòn, chiêu nào cũng được tính, mà chiêu chính có hai lượt: `link` là chiêu chen vào giữa cho đủ. `back`: lượt hai tự bay về, không phải bấm. */
const trioOf = (core, me, lane) => {
  const [passive] = kitOf(core, me), main = mainOf(core, me, lane), kit = basic(kitOf(core, me)), f = main && kit.find(k => k.key === main.key).f, zone = zoneOf(core, me)?.key;
  return main && has(passive.f, 'anyhit') && has(f, 'recall', 'returns') ? {key: main.key, link: kit.find(k => k.key !== main.key && k.key !== zone && k.f.damage.length)?.key ?? null, ...has(f, 'returns') && {back: true}} : null;
};
/** Chiêu thường địch dùng để lao vào hoặc kéo người bên mình ngay từ đầu trận. */
const rushOf = (core, who) => { const x = basic(kitOf(core, who)).find(({f}) => has(f, 'pull') && has(f, 'shot') || has(f, 'dash') && !has(f, 'ally', 'back') && (has(f, 'aimed', 'needshit') || HARD.some(k => has(f, k)))); return x ? {who, key: x.key, pull: has(x.f, 'pull')} : null; };
/** Chiêu thường đối thủ dùng để tự lao tới. Chiêu hồi vài giây mà chỉ lướt khi đủ điều kiện thì không đợi được, nên nhường cho chiêu lướt khác. Chiêu kéo từ xa, nhảy tường, tới chỗ đồng đội hay lùi lại thì không tính. */
const closeOf = (core, who) => {
  const all = basic(kitOf(core, who)), slip = slipOf(core, who), leaps = ({f}) => has(f, 'dash', 'blink') && !has(f, 'ally', 'back', 'recoil', 'wallwalk'), flicker = ({f}) => has(f, 'cond') && coolOf(f) < BRIEF, kit = all.some(x => leaps(x) && !flicker(x)) ? all.filter(x => !flicker(x)) : all, sure = kit.find(x => leaps(x) && (has(x.f, 'aimed', 'needshit') || HARD.some(k => has(x.f, k)))), way = slip && !slip.fast && !slip.hide ? kit.find(x => x.key === slip.key && leaps(x)) : null;
  return (sure ?? way ?? kit.find(leaps))?.key ?? null;
};
const STOP = 0.6;
/** Đường hai người của tướng mở giao tranh gần như không gây sát thương: nhắm ai (`prey`), ai chặn được khống chế cho mục tiêu (`guard`), ai chặn được mình giữa đường (`stop`), ai lao vào đồng đội (`rush`). `slips`: chiêu thoát của từng đối thủ. */
export function botPlan(core, {me, lane, allies, enemies}) {
  const chain = known(core, me) && ['dragon', 'support'].includes(lane) && role(core, me, lane).harm < 0.3 ? chainOf(core, me) : null, foes = ['dragon', 'support'].map(l => [l, enemies[l]]).filter(([, n]) => n && known(core, n) && !attaches(core, n));
  if (!chain || !foes.length) return null;
  const find = (n, ok) => basic(kitOf(core, n)).find(({f}) => ok(f))?.key, veil = f => has(f, 'guard', 'immune') && most(f, 'dr') < 80, slips = foes.flatMap(([, who]) => { const x = slipOf(core, who); return x ? [{who, key: x.key}] : []; });
  const shield = foes.map(([, who]) => ({who, key: find(who, f => veil(f) && has(f, 'ally'))})).find(x => x.key) ?? null, own = n => { const key = find(n, f => veil(f) && !has(f, 'ally')); return key ? {who: n, key} : null; };
  const prey = foes.map(([l, n]) => ({n, w: (slips.some(x => x.who === n) ? 0 : 1) + (isThin(core, n, l) ? 0.6 : 0) + role(core, n, l).harm - (own(n) ? 0.3 : 0)})).sort((a, b) => b.w - a.w)[0].n;
  const ground = foes.map(([, who]) => ({who, key: find(who, f => has(f, 'ground')), kind: 'ground'})).find(x => x.key), block = foes.flatMap(([, n]) => trouble(core, me, n)).filter(x => {
    const f = x.group === 'lock' && !['P', 'R'].includes(x.key) && kitOf(core, x.who).find(k => k.key === x.key).f;
    return f && HARD.includes(x.kind) && x.w >= STOP && !has(f, 'hit', 'cond', 'pull');
  }).sort((a, b) => b.w - a.w)[0], rush = foes.map(([, n]) => rushOf(core, n)).filter(Boolean).sort((a, b) => b.pull - a.pull)[0] ?? null;
  return {...chain, prey, mate: allies[lane === 'support' ? 'dragon' : 'support'] ?? null, still: stillOf(core, prey) && !morphs(core, prey), slips, guard: shield ?? own(prey), stop: ground ?? (block ? {who: block.who, key: block.key, kind: block.kind} : null), rush};
}

/** Đường hai người của tướng có khống chế chỉ thành công khi trúng tiếp tường hoặc người đứng phía sau (`back`): nhắm ai (`prey`), đứng cùng ai (`other`), ai chặn được cho mục tiêu (`guard`, `wall`: chỉ chặn đạn bay), chiêu nào của địch phải tránh trước (`risk`), và chiêu đặt sẵn cho đồng đội khi đường bị cấu rỉa (`stock`). */
const POKED = 1.5;
export function pinchPlan(core, {me, lane, allies, enemies}) {
  const main = known(core, me) && ['dragon', 'support'].includes(lane) ? keyOf(core, me, lane) : null, foes = ['dragon', 'support'].map(l => [l, enemies[l]]).filter(([, n]) => n && known(core, n) && !attaches(core, n));
  if (!main?.back || !foes.length) return null;
  const find = (n, ok) => basic(kitOf(core, n)).find(({f}) => ok(f))?.key, veil = f => has(f, 'guard', 'immune') && most(f, 'dr') < 80, bolt = has(kitOf(core, me).find(k => k.key === main.key).f, 'bolt');
  const rows = foes.map(([l, who]) => { const slip = slipOf(core, who)?.key ?? null, own = find(who, f => veil(f) && !has(f, 'ally')) ?? null, still = stillOf(core, who); return {who, wait: own ?? slip, block: Boolean(own), still, later: still && exits(kitOf(core, who).at(-1).f), w: (slip ? 0 : still ? 1 : 0.5) - (own ? 0.5 : 0) + (isThin(core, who, l) ? 0.3 : 0) + role(core, who, l).harm * 0.3}; }).sort((a, b) => b.w - a.w);
  const [guard] = foes.flatMap(([, who]) => [[f => veil(f) && has(f, 'ally'), false], [f => bolt && has(f, 'wall', 'reflect'), true]].map(([ok, wall]) => ({who, key: find(who, ok), wall}))).filter(x => x.key), mate = allies[lane === 'support' ? 'dragon' : 'support'] ?? null;
  const [risk] = foes.flatMap(([, who]) => { const go = unit(core, me, []).range >= FAR ? chainOf(core, who) : null, [top] = sharpOf(core, me, who); return [go && {who, key: go.go, charge: go, w: 2}, top && top.w >= FELT && {who, ...top}]; }).filter(Boolean).sort((a, b) => b.w - a.w);
  const stock = basic(kitOf(core, me)).find(({f}) => has(f, 'ripen') && has(f, 'ally')), poke = foes.length > 1 && foes.reduce((s, [l, who]) => s + role(core, who, l).far, 0) >= POKED;
  return {key: main.key, kind: main.lock, prey: rows[0], other: rows[1] ?? null, guard: guard ?? null, risk: risk ?? null, mate, stock: stock && poke ? {key: stock.key, full: most(stock.f, 'ripen'), by: foes.map(x => x[1])} : null};
}

/** Hai đối thủ ở đường dưới, người dễ trúng chiêu nhất đứng trước: còn chiêu thoát (`slip`) hay chiêu chặn (`block`, `wall`: chỉ chặn đạn bay) nào phải chờ, và chiêu dùng để lao vào đồng đội (`rush`). `guard(prey)`: ai chặn được chiêu của mình cho mục tiêu. `bolt`: chiêu của mình là đạn bay; `hits`: khống chế phải tích bằng đòn đánh, nên chiêu né đòn đánh (`foil`) cũng phải chờ. */
function huntOf(core, foes, bolt, hits = false) {
  const find = (n, ok) => basic(kitOf(core, n)).find(({f}) => ok(f))?.key ?? null, veil = f => has(f, 'guard', 'immune') && most(f, 'dr') < 80, bars = f => bolt && has(f, 'wall', 'reflect'), ducks = f => hits && has(f, 'dodge');
  const rows = foes.map(([l, who]) => { const slip = slipOf(core, who), own = find(who, f => veil(f) && !has(f, 'ally')), foil = own ? null : find(who, ducks), wall = own || foil ? null : find(who, bars), thin = isThin(core, who, l), rush = thin && !role(core, who, l).near ? null : rushOf(core, who); return {who, thin, slip: slip && !slip.fast ? slip.key : null, block: own ?? foil ?? wall, wall: Boolean(wall), ...foil && {foil: true}, still: stillOf(core, who), later: stillOf(core, who) && exits(kitOf(core, who).at(-1).f), rush, w: (slip && !slip.fast ? 0 : 1) + (thin ? 0.6 : 0) + role(core, who, l).harm - (own || foil || wall ? 0.3 : 0)}; }).sort((a, b) => b.w - a.w);
  const others = prey => foes.flatMap(([, who]) => [[f => veil(f) && has(f, 'ally'), false], [f => ducks(f) && has(f, 'ally') && who !== prey.who, false, true], [f => bars(f) && who !== prey.who, true]].map(([ok, wall, foil]) => ({who, key: find(who, ok), wall, ...foil && {foil}}))).filter(x => x.key);
  // Mục tiêu tự né được đòn đánh thì chờ chiêu đó trước, rồi mới tới chiêu né của người đứng cạnh.
  const guard = prey => { const own = prey.block ? {who: prey.who, key: prey.block, wall: prey.wall, ...prey.foil && {foil: true}} : null, [x = null] = others(prey); return own?.foil && (x?.foil || x?.wall) ? own : x ?? own; };
  return {rows, guard};
}
/** Đường hai người của tướng có chiêu móc: kéo ai (`prey`), ai chặn được chiêu móc cho người đó (`guard`, `wall`: chỉ chặn đạn bay), người còn lại (`other`) phải chờ gì, và ai sẽ tự lao vào đồng đội (`rush`): khống chế tầm gần khi đó để dành cho người này, không nối sau chiêu móc nữa. */
export function hookPlan(core, {me, lane, allies, enemies}) {
  const hook = known(core, me) && ['dragon', 'support'].includes(lane) ? hookOf(core, me) : null, foes = ['dragon', 'support'].map(l => [l, enemies[l]]).filter(([, n]) => n && known(core, n) && !attaches(core, n));
  if (!hook || !foes.length) return null;
  // Người sẽ tự lao vào thì không cần kéo.
  const {rows, guard} = huntOf(core, foes, hook.bolt), [prey, other = null] = rows.map(x => ({...x, w: x.w - (x.rush && !x.thin ? 2 : 0)})).sort((a, b) => b.w - a.w);
  return {...hook, prey, other, guard: guard(prey), rush: other?.rush ?? null, mate: allies[lane === 'support' ? 'dragon' : 'support'] ?? null};
}

/** Đường hai người của tướng có khống chế phải tích đủ đòn (`tallyOf`): đặt đòn đầu lên ai (`prey`, `other`, `guard` như ở `hookPlan`), cùng ai đánh cho đủ (`quick`: đồng đội này gây sát thương bằng đòn đánh nên tích rất nhanh), giơ chiêu chắn đạn đỡ chiêu nào (`parry`), ai lao vào đồng đội bằng chiêu không chắn được (`rush`) và chiêu đưa mình tới cạnh đồng đội lúc đó (`leap`); `net`: chiêu của chính kẻ lao vào chặn được lượt lướt ấy. */
export function tallyPlan(core, {me, lane, allies, enemies}) {
  const tally = known(core, me) && ['dragon', 'support'].includes(lane) ? tallyOf(core, me) : null, foes = ['dragon', 'support'].map(l => [l, enemies[l]]).filter(([, n]) => n && known(core, n) && !attaches(core, n));
  if (!tally || !foes.length) return null;
  const mate = allies[lane === 'support' ? 'dragon' : 'support'] ?? null, {rows, guard} = huntOf(core, foes, has(kitOf(core, me).find(k => k.key === tally.key).f, 'bolt'), true), parry = parryOf(core, me, foes, {early: true}), [prey, other = null] = rows;
  const rush = rows.map(x => x.rush).find(x => x && !(parry?.who === x.who && parry.vs === x.key)) ?? null;
  return {...tally, prey, other, guard: guard(prey), mate, quick: Boolean(mate && known(core, mate) && leansOnAttacks(core, mate)), parry, rush, leap: leapOf(core, me), net: rush ? basic(kitOf(core, rush.who)).find(({f}) => has(f, 'ground') && !has(f, 'cond'))?.key ?? null : null};
}
/** Chiêu thường đưa mình tới cạnh đồng đội và cho cả hai thêm sức chống chịu. */
export const leapOf = (core, me) => basic(kitOf(core, me)).find(({f}) => has(f, 'ally') && has(f, 'dash', 'blink') && has(f, 'armor', 'mr', 'shield', 'guard'))?.key ?? null;
/** Chiêu chắn mọi đạn bay chỉ dành được cho một chiêu của địch (`vs` của `who`). Lúc đi đường (`early`) là chiêu kéo, rồi khống chế, rồi chiêu cấu rỉa mạnh nhất; trong giao tranh là loạt đạn của chiêu cuối (`stream`), rồi chiêu cuối khống chế được đồng đội. Tia sáng, sóng đất và cú lao không phải đạn bay nên không xét. `up`: người đang mạnh thì nặng hơn. */
export function parryOf(core, me, foes, {early = false, up = () => 1} = {}) {
  const wall = basic(kitOf(core, me)).find(({f}) => has(f, 'wall'))?.key;
  if (!wall) return null;
  const rows = foes.flatMap(([l, who]) => { const u = unit(core, who, []), {harm} = role(core, who, l); return kitOf(core, who).filter(({key, f}) => key !== 'P' && has(f, 'bolt') && !has(f, 'ally') && (key === 'R' ? !early : coolOf(f) >= BRIEF)).map(({key, f}) => {
    const [kind = null] = Object.keys(LOCK).filter(k => has(f, k)).sort((a, b) => LOCK[b] - LOCK[a]), last = key === 'R', pull = has(f, 'pull'), stream = last && f.damage.length > 0 && (has(f, 'channel') || f.damage.some(d => d.times >= VOLLEY)), lock = kind ? LOCK[kind] * Math.min(1.5, lasts(f, kind)) * lands(f) * (has(f, 'group') ? 1.2 : 1) : 0;
    return {key: wall, who, vs: key, kind, pull, stream, w: (pull ? 3 : last ? (stream ? 1.5 : 0) + lock * 1.5 + harm : lock) * up(who) + (early ? Math.min(0.5, punch(u, {f}) / 800) : 0)};
  }); });
  return rows.filter(x => x.w >= 0.2).sort((a, b) => b.w - a.w)[0] ?? null;
}
const VOLLEY = 4;
/** Đường hai người của hỗ trợ đánh xa có khống chế cứng ở chiêu thường: ai bên địch sẽ lao vào xạ thủ của mình (`rush`) thì khống chế dành cho người đó. `spread`: chiêu nhắm một người rồi lan sang người đứng cạnh, trúng được cả hai. */
export function shieldLane(core, {me, lane, allies, enemies}) {
  if (lane !== 'support' || !known(core, me) || unit(core, me, []).range < FAR || loadOf(core, me)) return null;
  const foes = ['support', 'dragon'].map(l => [l, enemies[l]]).filter(([, n]) => n && known(core, n) && !attaches(core, n)), hold = holdOf(core, me), wide = basic(kitOf(core, me)).find(({f}) => has(f, 'aimed') && has(f, 'group') && f.damage.length && !has(f, 'ally'));
  const rush = HARD.includes(hold?.kind) ? foes.filter(([l, n]) => !isThin(core, n, l) || role(core, n, l).near).map(([, n]) => rushOf(core, n)).find(Boolean) ?? null : null;
  return {key: hold?.key ?? null, kind: hold?.kind ?? null, ...hold?.prime && {prime: hold.prime}, rush, mate: allies?.dragon ?? null, spread: wide && foes.length > 1 ? {key: wide.key, on: foes.map(([, n]) => n).reverse()} : null};
}

/** Bẫy có nhiều lượt thì đặt sẵn được từ trước: canh lối rừng địch tới, hoặc đặt dưới chân để chặn người áp sát. */
export const trapOf = (core, me) => once(core, `trap ${me}`, () => { const x = known(core, me) ? basic(kitOf(core, me)).find(({f}) => has(f, 'trap') && f.charges > 1) : null; return x ? {key: x.key, kind: Object.keys(LOCK).find(k => has(x.f, k)) ?? null} : null; });
/** Chiêu thường bắt được một mục tiêu đang chạy: nhắm thẳng hay kèm lướt thì chắc, phải bắn trúng thì bớt đi, chỉ làm chậm thì yếu nhất, làm chậm nằm ở đòn đánh kế tiếp thì phải áp sát xong mới có (`TOUCH`). */
const TOUCH = 0.6;
const holdOf = (core, who) => basic(kitOf(core, who)).filter(({f}) => !has(f, 'needsAir', 'proc', 'channel')).map(({key, f}) => {
  // Làm chậm chưa tới một giây thì người đi rừng chưa kịp nối tiếp.
  const kind = Object.keys(LOCK).filter(k => has(f, k) && !(has(f, 'guard') && has(f, 'cond'))).sort((a, b) => LOCK[b] - LOCK[a])[0] ?? null, long = (f.effects.slow ?? []).some(e => !e.for || mid(e.for) >= 1), sure = (has(f, 'aimed') ? 1 : key === tugOf(core, who) ? 0.85 : has(f, 'dash') && !has(f, 'recoil') ? 0.9 : has(f, 'shot', 'trap') ? 0.6 : 0.7) * (has(f, 'cond') ? 0.4 : has(f, 'primed') ? PRIMED : 1);
  return {key, kind, ...primed(core, who, key), w: kind ? LOCK[kind] * Math.min(1.5, lasts(f, kind)) * sure : has(f, 'ally') || !long ? 0 : most(f, 'slow') / 100 * sure * 0.6 * (f.damage.some(d => d.when[0] === 'n') ? TOUCH : 1)};
}).filter(x => x.w >= 0.1).sort((a, b) => b.w - a.w)[0] ?? null;
/** Ra chiêu lúc địch chưa nhìn thấy mình thì làm hoảng sợ: mở đầu bằng chiêu thường nào với xa nhất (`by`, `wide`: trúng cả nhóm), và chiêu cuối vận ở chỗ khuất rồi mới tới nơi (`ult`). */
export const duskOf = (core, me) => once(core, `dusk ${me}`, () => {
  const kit = known(core, me) ? kitOf(core, me).filter(({f}) => has(f, 'unseen')) : [], [by] = basic(kit).filter(({f}) => !has(f, 'channel')).sort((a, b) => (b.f.range ?? 0) - (a.f.range ?? 0));
  return kit.length ? {by: by?.key ?? null, wide: Boolean(by) && has(by.f, 'group'), kind: 'fear', ult: kit.find(({key, f}) => key === 'R' && has(f, 'windup'))?.key ?? null} : null;
});
/** Khống chế để gank: có loại tích sẵn ở nội tại thì đó là loại chắc nhất. */
const gripOf = (core, who) => { const load = loadOf(core, who); return load ? {key: load.sure, kind: load.kind, load: true, w: LOCK[load.kind] * lasts(kitOf(core, who)[0].f, load.kind)} : holdOf(core, who); };
/** Mình đi rừng và tới gank đường `side`: khống chế ai (`prey`), bằng chiêu nào, chiêu nào của địch phải chờ (`stop`: khiên hay tường của người chặn được, `slip`: chiêu thoát của mục tiêu), còn lượt sau hay không (`again`), ai trong đường đó gây sát thương nối tiếp (`mate`), ai có khống chế chắc trúng để dùng trước chiêu phải bắn trúng của mình (`lead`), chiêu câm lặng của mình dùng trước để khỏi chờ chiêu thoát (`hush`). Không có khống chế cứng thì trả về null. */
export function raidPlan(core, draft, side) {
  const mark = known(core, draft.me) ? delayedMarkOf(core, draft.me) : null;
  if (mark) { const p = raidOf(core, draft, side, {key: mark.key, kind: 'knockup'}); return p && {...p, delayedMark: mark}; }
  const plan = raidOf(core, draft, side, known(core, draft.me) ? (x => x?.kind ? x : spurGrip(core, draft.me) ?? dragOf(core, draft.me) ?? x)(gripOf(core, draft.me)) : null), dusk = plan && duskOf(core, draft.me);
  // Gank từ chỗ khuất tầm nhìn: những ai trong đường đó cùng hoảng sợ, và chiêu chính phải đứng duy trì ngay sau đó.
  return dusk ? {...plan, dusk: {...dusk, on: (side === 'dragon' ? ['dragon', 'support'] : [side]).map(l => draft.enemies[l]).filter(n => n && known(core, n) && !attaches(core, n)), stream: streamOf(core, draft.me, draft.lane)?.key ?? null}} : plan;
}
/** Không khống chế được ai nhưng có chiêu lướt hồi lại nhờ dấu: gank bằng chiêu đặt dấu rồi lướt tới. */
const spurGrip = (core, me) => { const x = spurOf(core, me); return x && {key: x.go, prime: x.by, kind: null, spur: true}; };
function raidOf(core, {me, allies, enemies}, side, hold) {
  const lanes = side === 'dragon' ? ['dragon', 'support'] : [side], at = team => lanes.map(l => [l, team[l]]).filter(([, n]) => n && known(core, n)), foes = at(enemies).filter(([, n]) => !attaches(core, n));
  if (!hold || !HARD.includes(hold.kind) && !hold.spur && hold.kind !== 'slow' && hold.key !== tugOf(core, me) || !foes.length) return null;
  const mine = kitOf(core, me).find(k => k.key === hold.key).f, last = hold.key === 'R', zone = zoneOf(core, me)?.key === hold.key ? zoneOf(core, me) : null, find = (n, ok) => basic(kitOf(core, n)).find(({f}) => ok(f))?.key, veil = f => has(f, 'guard', 'immune') && most(f, 'dr') < 80;
  const prey = foes.map(([l, n]) => ({n, w: (slipOf(core, n) || last && exits(kitOf(core, n).at(-1).f) ? 0 : 1) + (isThin(core, n, l) ? 0.6 : 0) + role(core, n, l).harm - (find(n, f => veil(f) && !has(f, 'ally')) ? 0.3 : 0)})).sort((a, b) => b.w - a.w)[0].n;
  // Chỉ lướt tới hay làm chậm thì chiêu chặn khống chế không cản được.
  const rows = foes.flatMap(([, who]) => [['shield', f => veil(f) && has(f, 'ally')], ['guard', f => who === prey && veil(f) && !has(f, 'ally')], ['ground', f => (has(mine, 'dash') || zone?.go) && has(f, 'ground')], ['wall', f => (has(mine, 'bolt') || hold.spur && has(kitOf(core, me).find(k => k.key === hold.prime).f, 'bolt')) && has(f, 'wall', 'reflect')]].map(([kind, ok]) => ({who, key: find(who, ok), kind}))).filter(x => x.key && !((hold.spur || hold.kind === 'slow') && ['shield', 'guard'].includes(x.kind))), order = ['shield', 'guard', 'ground', 'wall'], mute = last ? null : muteOf(core, me);
  const [mate] = at(allies).map(([l, who]) => ({who, w: role(core, who, l).harm})).sort((a, b) => b.w - a.w), sure = has(mine, 'aimed') ? [] : at(allies).flatMap(([, who]) => basic(kitOf(core, who)).filter(({f}) => has(f, 'aimed', 'dash') && !has(f, 'cond', 'primed', 'needsAir', 'proc', 'channel')).flatMap(({key, f}) => { const kind = Object.keys(LOCK).filter(k => k !== 'push' && has(f, k)).sort((a, b) => LOCK[b] * lasts(f, b) - LOCK[a] * lasts(f, a))[0]; return kind ? [{who, key, w: LOCK[kind] * lasts(f, kind)}] : []; })).sort((a, b) => b.w - a.w);
  return {hush: mute === hold.key ? null : mute, lead: sure[0] ? {who: sure[0].who, key: sure[0].key} : null, key: hold.key, kind: hold.kind, ...zone && {zone}, ...primed(core, me, hold.key), ...hold.spur && {spur: true, prime: hold.prime}, leap: has(mine, 'dash', 'blink'), prey, slip: slipOf(core, prey)?.key ?? (last && exits(kitOf(core, prey).at(-1).f) ? 'R' : null), still: stillOf(core, prey) && !exits(kitOf(core, prey).at(-1).f), again: twiceOf(core, me) === hold.key, load: Boolean(hold.load), stop: rows.sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind))[0] ?? null, mate: mate?.who ?? null};
}
/** Chiêu cuối chỉ gây sát thương nhưng tới được khắp bản đồ: đường khác nào có người mỏng, không có chiêu thoát mà không ai chặn được đạn. */
function lancePlan(core, {me, allies, enemies}, home) {
  const lance = lanceOf(core, me), rows = lance ? ['baron', 'mid', 'dragon'].filter(l => l !== home && allies[l]).flatMap(to => {
    const foes = (to === 'dragon' ? ['dragon', 'support'] : [to]).map(l => [l, enemies[l]]).filter(([, n]) => n && known(core, n) && !attaches(core, n));
    if (lance.bolt && foes.some(([, n]) => basic(kitOf(core, n)).some(({f}) => has(f, 'wall', 'reflect')))) return [];
    return foes.filter(([l, n]) => isThin(core, n, l) && stillOf(core, n) && !exits(kitOf(core, n).at(-1).f)).map(([l, n]) => ({to, key: lance.key, kind: null, prey: n, still: true, w: role(core, n, l).harm}));
  }) : [];
  return rows.sort((a, b) => b.w - a.w)[0] ?? null;
}
/** Chiêu cuối đó ở đường của mình: kết liễu ai lúc họ chạy về trụ. Trong hai đối thủ có người chặn được đạn thì thôi. */
export function lanceOn(core, {me, lane, enemies}) {
  const lance = known(core, me) ? lanceOf(core, me) : null, at = ['dragon', 'support'].includes(lane) ? ['dragon', 'support'] : [lane], foes = lance && lane !== 'jungle' ? at.map(l => [l, enemies[l]]).filter(([, n]) => n && known(core, n) && !attaches(core, n)) : [];
  if (lance?.bolt && foes.some(([, n]) => basic(kitOf(core, n)).some(({f}) => has(f, 'wall', 'reflect')))) return null;
  const [who] = foes.filter(([l, n]) => isThin(core, n, l)).map(([l, n]) => ({n, w: role(core, n, l).harm})).sort((a, b) => b.w - a.w).map(x => x.n);
  return who ? {key: lance.key, who} : null;
}
/** Chiêu cuối khống chế bắn từ rất xa: ở đường của mình (`side`) nhắm ai, chờ gì. Không ghi `side` thì chọn đường khác đáng giúp nhất (`to`), chỉ khi chiêu tới được khắp bản đồ và ở đó có đồng đội, có người địch không có chiêu thoát mà không ai chặn được cho. */
export function bowPlan(core, draft, side = null) {
  const bow = known(core, draft.me) ? bowOf(core, draft.me) : null, home = ['dragon', 'support'].includes(draft.lane) ? 'dragon' : draft.lane;
  if (!bow && !side && known(core, draft.me)) return lancePlan(core, draft, home);
  if (!bow || side) return bow && raidOf(core, draft, side, bow);
  const worth = ({to, prey}) => { const l = Object.keys(draft.enemies).find(k => draft.enemies[k] === prey); return (isThin(core, prey, l) ? 0.6 : 0) + role(core, prey, l).harm; };
  return bow.world ? ['baron', 'mid', 'dragon'].filter(l => l !== home && draft.allies[l]).map(to => ({to, ...raidOf(core, draft, to, bow)})).filter(x => x.prey && x.still && !x.stop).sort((a, b) => worth(b) - worth(a))[0] ?? null : null;
}
/** Đồng đội đi rừng tới gank: ai khống chế trước, ai nối tiếp, và đối thủ còn chiêu nào để thoát (`slip`). `stop`: chiêu chặn được đúng khống chế mở đầu, của đối thủ hoặc của người đứng cùng đường (`beside`), phải chờ trước chiêu thoát. `hush`: mình mở đầu và câm lặng được trước thì không phải chờ chiêu thoát nữa. */
export function gankPlan(core, me, mate, foe, beside = []) {
  if (!known(core, me) || !known(core, mate)) return null;
  // Không giữ được ai thì nối tiếp bằng chiêu mở đầu của mình.
  const [hold, theirs] = [me, mate].map(n => { const grip = gripOf(core, n), hook = hookOf(core, n); const zone = zoneOf(core, n); return hook?.then && grip?.key === hook.then.key ? {...grip, key: hook.key, then: hook.then} : zone && grip?.key === zone.key ? {...grip, zone} : grip; }), open = keyOf(core, me), mine = hold ?? (theirs && open?.then ? open.spur ? {key: open.then, prime: open.key, kind: null, w: 0} : {key: open.key, kind: null, w: 0} : null), slip = known(core, foe) ? slipOf(core, foe) : null;
  // Chiêu mở đầu của mình là chiêu lướt mà đối thủ chặn được lướt: gọi gank khi họ đã dùng chiêu chặn.
  const net = mine && known(core, foe) && has(kitOf(core, me).find(k => k.key === mine.key).f, 'dash') ? basic(kitOf(core, foe)).find(({f}) => has(f, 'ground'))?.key ?? null : null;
  // Bẫy nằm chờ dưới đất nên chỉ chắc trúng người đang bị giữ: ai đặt bẫy thì nối theo khống chế của người kia. `set`: bẫy trói chân, khác với lồng hay vùng làm choáng.
  const waits = (n, x) => Boolean(x) && !x.load && has(kitOf(core, n).find(k => k.key === x.key).f, 'trap'), late = waits(me, mine), soon = waits(mate, theirs), set = late && !HARD.includes(mine.kind);
  const lead = !mine && !theirs ? null : mine && theirs && late !== soon ? late ? 'mate' : 'me' : (theirs?.w ?? 0) >= (mine?.w ?? 0) ? 'mate' : 'me', [who, first] = lead === 'mate' ? [mate, theirs] : [me, mine], opens = first?.kind ? kitOf(core, who).find(k => k.key === first.key).f : null;
  const near = [foe, ...beside].filter(n => known(core, n)), veil = f => has(f, 'guard', 'immune') && most(f, 'dr') < 80, bars = (l, ok) => l.map(n => ({who: n, key: basic(kitOf(core, n)).find(({f}) => ok(f))?.key})).find(x => x.key);
  const stop = opens && (bars(near, f => veil(f) && has(f, 'ally')) ?? bars([foe].filter(n => known(core, n)), f => veil(f) && !has(f, 'ally')) ?? (has(opens, 'bolt') && bars(near, f => has(f, 'wall', 'reflect')))) || null;
  const mute = lead === 'me' && !stop ? muteOf(core, me) : null;
  return {mine: set ? {...mine, set} : mine, theirs, lead, stop, hush: mute && mute !== mine?.key && (net ?? slip) ? mute : null, slip: net ?? slip?.key ?? null, still: known(core, foe) && stillOf(core, foe), later: known(core, foe) && stillOf(core, foe) && exits(kitOf(core, foe).at(-1).f)};
}
/** Chiêu tàng hình để đi lại trên bản đồ, chỉ tính người đi đường giữa vì từ đó tới được cả hai bên, hoặc chiêu mở lối tắt (`tunnel`) của hỗ trợ, khi đó chỉ đảo sang đường giữa: đảo tới đường nào (`to`) thì dễ hạ gục nhất, nhắm ai (`foe`), đồng đội nào ở đó khống chế trước (`mate`). */
export function roamPlan(core, {me, lane, allies, enemies}) {
  const tunnel = lane === 'support', key = known(core, me) && ['mid', 'support'].includes(lane) ? basic(kitOf(core, me)).find(({f}) => has(f, tunnel ? 'roam' : 'sneak'))?.key : null;
  if (!key) return null;
  const at = (side, l) => l.map(k => [k, side[k]]).filter(([, n]) => n && known(core, n));
  const rows = (tunnel ? [['mid', ['mid']]] : [['baron', ['baron']], ['dragon', ['dragon', 'support']]]).flatMap(([to, l]) => {
    const [help] = at(allies, l).map(([, who]) => ({who, hold: holdOf(core, who)})).filter(x => x.hold).sort((a, b) => b.hold.w - a.hold.w);
    return at(enemies, l).map(([k, foe]) => { const still = stillOf(core, foe) && !exits(kitOf(core, foe).at(-1).f); return {key, to, tunnel, foe, still, slip: slipOf(core, foe)?.key ?? null, mate: help?.who ?? null, by: help?.hold.key ?? null, kind: help?.hold.kind ?? null, w: (still ? 1 : 0) + (isThin(core, foe, k) ? 0.6 : 0) + Math.min(1, help?.hold.w ?? 0) * 0.5}; });
  }).sort((a, b) => b.w - a.w);
  return rows[0] && (rows[0].still || rows[0].kind) ? (({w, ...x}) => x)(rows[0]) : null;
}
