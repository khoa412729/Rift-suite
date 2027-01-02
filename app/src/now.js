// Viết kết luận của lab/now.js thành câu cho tab "Trong trận": rút khi kém người, lấy mục tiêu khi hơn hẳn người, đối phó tướng địch đang mạnh.
import {join} from './base.js';
import {coreOf, rideLines, isReady, own, brief, cast, keep, fightLines as chase, heardIn, LANE} from './tell.js';
import {HOLDS, NEXT, SPOIL, STORED, VERB, catches, doing, melt, parryText, plant} from './fight.js';
import {laneLines, rideLine} from './lane.js';
import {attaches} from '../../lab/aid.js';
import {clashPlan} from '../../lab/clash.js';
import {morphs} from '../../lab/lane.js';
import {leavePlan, facePlan, openPlan, shieldPlan, carePlan, cutFor, peelFor, exitFor, chains, helpOf, pressPlan} from '../../lab/now.js';

const inCore = (data, me) => Boolean(data.core?.champions[me]);
const upper = s => s[0].toUpperCase() + s.slice(1), ANSWER = {gone: 'né', guard: 'chặn', cleanse: 'giải'};
/** Hai chiêu khống chế đang dành cho người khác thì phải chờ gì mới được dùng để đi bắt. */
const away = (held, open) => `${join(held)} ${held.length > 1 ? 'đều ' : ''}${open ? 'đã bị hạ gục' : 'không ở gần'}`;
/** Kém người: không có mục tiêu để hạ, chỉ có cách rút. */
export function leaveLines(data, draft) {
  const p = inCore(data, draft.me) ? leavePlan(coreOf(data), draft) : null;
  if (!p) return null;
  if (p.alone) return {title: 'Ở lại căn cứ', lines: ['Không còn ai để bám: ở lại căn cứ, bám ngay người đầu tiên trở lại.']};
  if (p.host) return {title: `Giúp ${p.host} rút lui`, lines: [`Bám ${p.host}, dùng ${p.shield} để chặn sát thương trong lúc ${p.host} rút về trụ.`, p.slow && `Địch đuổi theo thì dùng ${p.slow} để làm chậm cả nhóm, không dùng để mở giao tranh.`].filter(Boolean)};
  const {grab: g, answer: a, run, stop, slow, lurk} = p;
  return {title: 'Rút về trụ', lines: [
    g && (a ? a.kind === 'immune' ? `Giữ ${a.key} để không bị ${g.key} của ${g.who} khống chế trong lúc rút.` : `Giữ ${a.key} để ${ANSWER[a.kind]} ${g.key} của ${g.who} trong lúc rút.` : g.range > 1500 ? `Di chuyển liên tục trong lúc rút để né ${g.key} của ${g.who}.` : g.ball ? `Tránh xa quả cầu của ${g.who} trong lúc rút: ${g.key} ${catches(g.kind, 'mọi người quanh quả cầu')}.` : `Rút trước khi ${g.who} vào tầm: ${g.key} của ${g.who} ${catches(g.kind, 'người đang rút')}.`),
    run && (run.far ? `Dùng ${run.key} để rút: chiêu này đưa bạn ra xa và không ai chọn bạn làm mục tiêu được.` : run.tunnel ? `Dùng ${run.key} mở lối tắt xuyên tường để cả đội rút về trụ: địch đi theo thì chậm hơn.` : run.flow ? `Dùng ${run.key} vào người đuổi theo rồi lướt về phía trụ${run.drag ? ': chiêu này làm chậm mạnh' : ''}.` : run.tire ? `Chỉ dùng ${run.key} khi một lượt chạy đủ về tới trụ: hết tăng tốc thì chính bạn bị làm chậm.` : run.fast ? `Dùng ${run.key} để tăng tốc và rút về trụ.` : `Dành ${run.key} để thoát thân, không dùng để lao vào địch.`),
    lurk && 'Rời giao tranh được vài giây thì bạn tàng hình lại: đổi hướng rồi mới về trụ.',
    stop ? stop.load ? `Giữ sẵn nội tại để ${VERB[stop.kind]} người đuổi theo gần nhất bằng ${stop.key}.` : `Dùng ${stop.soft === stop.kind ? cast(stop) : stop.key} ${VERB[stop.soft]} người đuổi theo gần nhất.` : slow && `Dùng ${slow} làm chậm người đuổi theo gần nhất.`,
  ].filter(Boolean).slice(0, 3)};
}

/** Hơn hẳn người: lấy mục tiêu, không đuổi theo người còn lại. `prize`: mục tiêu mà phần quân số vừa nêu. `smite`: địch còn Trừng Phạt. */
export function takeLines(data, draft, prize, smite) {
  const left = Object.values(draft.enemies), ride = rideLines(data, draft), boss = prize === 'Baron';
  return {title: boss ? 'Lấy Baron' : 'Phá trụ', lines: [
    ride && (ride.hits ? `Bám ${ride.host}, dùng ${ride.shield} để tăng tốc độ đánh lên ${boss ? 'Baron' : 'trụ'}.` : `Bám ${ride.host}, giữ ${ride.shield} cho lúc địch tới tranh.`),
    boss && draft.lane === 'jungle' && (smite ? 'Giữ Trừng Phạt cho lượt kết liễu, không dùng sớm.' : 'Chừa một lượt Trừng Phạt để kết liễu Baron, đề phòng địch còn chiêu cướp.'),
    left.length > 0 && `${join(left)} tới tranh thì ${ride ? 'cả đội ' : ''}hạ ngay, không đuổi theo ra xa.`,
  ].filter(Boolean)};
}

/** Kéo mục tiêu về chỗ đồng đội. Khống chế tầm gần đang dành cho người khác (`held`) thì không nối sau khi kéo. */
const reelHow = ({key, then}, held, flee, hush = null) => `dùng ${key === flee ? `${key} của bạn` : key} kéo về${hush ? `, trúng thì dùng ${hush.key} câm lặng ngay` : then && !held.length ? `, nối ${then.key} ngay` : ' cho đồng đội hạ gục'}`;
/** Hỗ trợ đỡ đòn: ngắt chiêu, đẩy kẻ áp sát khỏi người đang giữ, hoặc bắt mục tiêu mỏng cùng đồng đội. `busy`: chiêu giải khống chế đã dành cho tướng khác. */
function shieldLines({parry, jump, ward, pin, spare, use, taken, held, open, heed, hidden, hush, prey, chain, reel, lure, halt, cutter, dives, calm, last, lock, free, thin, flee, other}, foe, busy) {
  // Chiêu đã dành để ngắt thì không giao thêm việc khống chế lúc áp sát.
  const who = ward ?? 'đồng đội', mine = use.filter(k => k !== halt?.by), push = spare && mine.includes(spare.key) ? ['push', 'knockup'].includes(spare.kind) ? `đẩy ${foe} ra xa` : doing(spare.kind) : null, keys = spare ? `${pin.key} và ${spare.key}` : pin.key, how = reel ? reelHow(reel, held, flee, hush) : chain ? `dùng ${chain.go} áp sát, nối ${chain.then} ngay` : `dùng ${pin.key} ${VERB[pin.kind]}`;
  return [
    halt && `Giữ ${halt.by} để ngắt ${halt.key} của ${foe}.`, last && (push && spare.kind !== 'silence' ? `${foe} không thể bị hạ gục trong lúc dùng ${last.key}: dùng ${spare.key} ${push}.` : LANE.undying(last)),
    // Mình là người mở giao tranh: khống chế dùng để mở thì lúc đó không còn để đỡ cho ai.
    open && dives && !halt ? hidden ? `Đứng cạnh ${who}, dùng ${(spare ?? pin).key} ${doing((spare ?? pin).kind)} ${foe} ngay khi lộ diện.` : prey ? `Mở giao tranh thẳng vào ${foe}: hạ ${foe} trước thì ${who} an toàn.` : `Chỉ mở giao tranh khi ${foe} ở xa ${who}: mở xong thì ${pin.key} đang hồi, không đỡ được cho ${who}.` : mine.includes(pin.key) ? `Khi ${foe} áp sát ${who}, dùng ${pin.key} ${VERB[pin.kind]}${push && !last ? ` rồi dùng ${spare.key} ${push}` : ''}.` : push && !last ? `Khi ${foe} áp sát ${who}, dùng ${spare.key} ${push}.`
      : jump && !halt ? `Khi ${foe} áp sát ${who}, dùng ${jump} tới cạnh ${who} rồi đứng chắn giữa.` : taken.length > 0 && !halt && `${keys} đã dành cho ${join(taken)}: ${who} phải tự giữ khoảng cách với ${foe}.`,
    parry && `${upper(parryText(parry, ward))}.`,
    lock && !(parry && parry.vs === lock.key) && !(open && !(heed?.who === foe && heed.key === lock.key) && !(free && !busy)) && (free && !busy ? `Giữ ${free} để tự giải ${lock.key} của ${foe}.` : lock.key === 'R' ? `Chỉ giao tranh khi ${foe} đã dùng R.` : !thin && `Chỉ giao tranh khi ${foe} đã dùng ${lock.key}: chiêu này ${catches(lock.kind, 'bạn')}.`),
    lure && !dives ? `Không kéo ${foe} vào đội ta: ${lure.key} của ${foe} ${VERB[lure.kind]} cả nhóm.` : thin && !dives && !halt && (held.length && !reel ? brief(`Chỉ bắt ${foe} cùng đồng đội khi ${flee ? `${foe} đã dùng ${flee} và ` : ''}${away(held, open)}: ${how}.`, `Chỉ bắt ${foe} cùng đồng đội khi ${away(held, open)}: ${how}.`, `Bắt ${foe} cùng đồng đội khi ${away(held, open)}: ${how}.`) : cutter ? brief(`Chỉ bắt ${foe} cùng đồng đội khi ${flee ? `${foe} đã dùng ${flee} và ` : ''}${cutter.who} đã dùng ${cutter.key}: ${how}.`, `Chỉ kéo ${foe} khi ${cutter.who} đã dùng ${cutter.key}.`) : `Bắt ${foe} cùng đồng đội${flee ? ` khi ${foe} đã dùng ${flee}` : ''}: ${how}.`),
    // Tới được hay khống chế được người đứng sau thì không coi là vô hại, dù gây ít sát thương.
    !thin && !dives && !lock && !lure && !calm && !halt && (open ? `Mở giao tranh xong thì quay lại đứng giữa ${foe} và ${who}.` : other ? `Dành ${keys} cho ${other}, chỉ dùng lên ${foe} khi ${other} còn ở xa.` : `Khi ${foe} tới gần ${who}, dùng ${pin.key} ${VERB[pin.kind]}.`),
    !thin && !dives && !lock && !lure && calm && (other ? `${foe} khó đe dọa ${who}: dành ${keys} cho ${other}.` : `${foe} khó đe dọa ${who}: không dùng ${keys} lên ${foe}.`),
  ].filter(Boolean).slice(0, 2);
}
/** Hỗ trợ bảo vệ: chiêu nào dành cho tướng này. Các chiêu đã dành cho người khác thì nói rõ. */
const careLine = ({ward, pin, use, halt, pair, taken}, foe) => halt ? HOLDS.bow(halt) : use ? `Khi ${foe} áp sát ${ward ?? 'đồng đội'}, dùng ${use.key} ${use.kind === 'slow' ? 'làm chậm' : VERB[use.kind]} ${foe}.` : pair ? `Dùng ${pin.key} khi ${foe} và ${pair} đứng gần nhau: cả hai ngưng đọng, đồng đội kịp vào tầm.` : taken.length ? `${pin.key} đã dành cho ${join(taken)}: ${ward ?? 'đồng đội'} phải tự giữ khoảng cách với ${foe}.` : null;
/** Chiêu đã dành cho người khác (`held`) thì bỏ phần bảo dùng chiêu đó lên `foe`; không còn gì để nói thì trả về null. */
function spared(line, held, foe) {
  const use = new RegExp(`(?<!${foe} (?:đã |vừa )?)(?:dùng|giữ) (?:lượt )?${held.key}(?!\\p{L})(?! của ${foe})`, 'iu'), short = line.replace(/, sau đó .+$/u, m => use.test(m) ? '.' : m);
  return use.test(short) ? null : short;
}
/** Nhiệm vụ bảo chờ chiêu `key` của người này rồi mới dồn chiêu: thẻ chờ chiêu khác thì chỉ giữ phần giữ khoảng cách, không bảo dồn chiêu sớm hơn. Không né được chiêu đó thì nhắc đề phòng, không cấm giao tranh. */
const sameWait = (line, foe, key) => { const m = new RegExp(`^(Giữ khoảng cách tới khi ${foe} đã dùng ([QWER])), sau đó `, 'u').exec(line); return key && m && m[2] !== key ? `${m[1]}.` : line.replace(new RegExp(`^Chỉ giao tranh khi ${foe} đã dùng ([QWE]): `, 'u'), (all, k) => k === key ? all : `Đề phòng ${k} của ${foe} khi giao tranh: `); };
/** Chiêu chặn khống chế chỉ dành được cho một chiêu của một người trong giao tranh (trả về chiêu đó); trước trận thì thêm đối thủ cùng đường, vì hai bên còn gặp riêng nhau. */
const guards = (core, draft, foe) => { const to = clashPlan(core, draft)?.answers.find(a => a.kind === 'guard')?.to[0]; return !draft.live && draft.enemies[draft.lane] === foe ? true : to?.who === foe ? to.key : false; };
/** Mình là người mở giao tranh: giữ chiêu nào để ngắt chiêu của tướng địch này, hay lúc nào khống chế không có tác dụng lên người này. */
function openerFace(core, draft, foe) {
  const p = openPlan(core, draft, foe);
  if (!p) return [];
  return [p.halt && (p.halt.bow ? HOLDS.bow(p.halt) : p.halt.by === 'R' ? HOLDS.recast(p.halt) : HOLDS[p.again ? 'halt' : 'keep'](p.halt)), p.bar && SPOIL.immune(p.bar, p.pin.load ? STORED[p.pin.kind] : p.pin.key)].filter(Boolean);
}
/** Rời người đang bám để đánh một đòn: tướng địch này cho phép lúc nào. */
const outLine = (p, foe) => p.kills ? `Không rời ${p.host} khi ${foe} ở gần: ${foe} hạ gục bạn rất nhanh.` : p.leave ? `Chỉ rời ${p.host} khi ${foe} đã dùng ${p.leave.key}.` : `${foe} khó bắt được bạn: có thể rời ${p.host} đánh một đòn khi chỉ có ${foe} ở gần.`;
/** Đối phó một tướng địch, tính từ bộ chiêu. Tướng chưa dùng cách chơi do Lab tính thì trả về null. `spells`: hai phép đang mang; `lead`: câu đầu của phần giao tranh, đã dặn chờ chiêu nào thì không dặn né chiêu đó; `busy`: chiêu né đã dành cho tướng khác; `fled`: chiêu lùi khi bị áp sát đã dành cho tướng khác. */
export function faceLines(data, draft, foe, spells = [], lead = '', busy = false, fled = false) {
  const core = data.core && coreOf(data), ready = isReady(data, draft.me), p = core ? facePlan(core, draft, foe) : null;
  if (!p || !p.host && !ready) return null;
  if (p.host) {
    const near = p.near ? `áp sát ${p.host}` : 'bắt đầu gây sát thương', out = outLine(p, foe), {guard} = rideLines(data, draft), first = guard.who.includes(foe) ? [] : guard.who;
    if (p.calm) return [p.other ? `${foe} khó đe dọa ${p.host}: vẫn giữ ${p.shield} cho lúc ${p.other} tấn công.` : `${foe} khó đe dọa ${p.host}: dùng ${p.shield} như bình thường.`, out];
    // Lá chắn chỉ dành được cho một, hai người: gặp người khác thì nói rõ ai được ưu tiên.
    if (first.length) return [out, `Giữ ${p.shield} để đối phó ${join(first)} trước, chỉ dùng trước ${foe} khi ${p.host} sắp bị hạ gục.`];
    return [p.key ? `Giữ ${p.shield} để tạo lá chắn cho ${p.host} khi ${foe} dùng ${p.key}.` : p.dives ? `Giữ ${p.shield} để tạo lá chắn cho ${p.host} khi ${foe} áp sát.` : `Giữ ${p.shield} để tạo lá chắn cho ${p.host} khi ${foe} tấn công.`,
      spells.includes('Exhaust') && p.harm >= 0.5 ? `Dùng Kiệt Sức lên ${foe} ngay khi ${foe} ${near}.` : out];
  }
  // Đang bám vào đồng đội thì không ai chọn làm mục tiêu được: không bảo bắt hay ngắt chiêu của người đó.
  if (own(data, draft.me) && !draft.leave && attaches(core, foe)) return [rideLine(foe)];
  const aid = own(data, draft.me) && !draft.leave ? shieldPlan(core, draft, foe) : null;
  if (aid) return shieldLines(aid, foe, busy);
  const {deny, last, evade, faint, flee, lock, ends, snipes, cover} = p;
  // Chiêu cuối của người này đáng chờ nhất; sau đó là chiêu nào làm hỏng chiêu chính của mình, chiêu nào né được.
  if (own(data, draft.me) && !draft.leave) {
    // Nhiệm vụ bảo dồn chiêu vào chính người này, hoặc bảo mở giao tranh khi chỉ chờ một người khác, thì thẻ không đặt thêm điều kiện: chỉ nhắc đề phòng.
    const fight = clashPlan(core, draft), aimed = fight && !fight.melee && fight.target === foe && fight.thin, free = aimed || fight?.job === 'open' && !(fight.heed?.who === foe && fight.heed.key === 'R'), wait = lock?.key === 'R' && lock.kind && lock.w >= 0.8 && fight?.cage?.over !== foe ? free ? `Đề phòng R của ${foe} khi giao tranh: chiêu này ${catches(lock.kind, 'bạn')}.` : `Chỉ giao tranh khi ${foe} đã dùng R.` : null, care = carePlan(core, draft, foe), kept = care ? null : peelFor(core, draft, foe), cut = cutFor(core, draft, foe) ?? (kept?.vs ? kept : null), peel = kept?.vs ? null : kept, held = care?.held ?? cut ?? peel, all = laneLines(data, draft, foe, {live: true, heard: wait ?? '', guards: guards(core, draft, foe), fled, kept: cut?.key, exit: exitFor(core, draft, foe)}) ?? [], talk = held ? all.map(l => spared(l, held, foe)).filter(Boolean) : all, met = aimed ? talk.map(l => sameWait(l, foe, fight.bar ?? fight.flee)) : talk;
    const said = care && careLine(care, foe);
    const other = care?.held ?? peel;
    if (other && !said && !met.length) met.push(`Giữ ${other.key} để đối phó ${other.who} trước, chỉ dùng lên ${foe} khi ${other.who} còn ở xa.`);
    // Chiêu chính đã giữ để ngắt một chiêu cuối: nói rõ giữ cho ai thay vì để trống.
    if (cut && all.length && !met.length) met.push(cut.who === foe ? HOLDS.keep({by: cut.key, key: cut.vs, who: foe}) : `Giữ ${cut.key} để ngắt ${cut.vs} của ${cut.who}, chỉ dùng lên ${foe} khi chiêu cuối đó đã dùng.`);
    return [said, ...openerFace(core, draft, foe), last && LANE.undying(last), wait, ...met.slice(0, wait || last ? 1 : 2), ends && `Rút khi máu xuống thấp: ${ends} của ${foe} kết liễu và không né được.`, snipes && `Khi thấp máu, ${cover ? `đứng sau ${cover}` : 'lùi hẳn về sau'}: ${snipes} của ${foe} bắn từ rất xa, trúng người đứng chắn trước.`, p.rival && !care && `Không đấu tay đôi với ${foe}, chỉ giao tranh khi có đồng đội.`].filter(Boolean).slice(0, 3);
  }
  // Phần giao tranh đã dặn chờ chiêu này thì chiêu né phải còn để vào ngay sau đó.
  const waited = lock && !draft.leave && (busy || lock.kind && heardIn(lead)(lock));
  if (!deny && !last && !lock && !draft.leave) return [faint && LANE[faint.kind] ? LANE[faint.kind](faint) : flee ? `${foe} khó giữ chân bạn nhưng còn ${flee} để thoát: chờ ${foe} dùng chiêu này rồi mới đuổi theo.` : `${foe} khó giữ chân bạn${morphs(core, foe) ? '' : ' và không có chiêu thoát'}: ${evade ? `dùng ${evade} tới ${foe}` : `áp sát ${foe}`} ngay khi có cơ hội.`, p.rival && draft.live && `Không đấu tay đôi với ${foe}, chỉ giao tranh khi có đồng đội.`].filter(Boolean);
  return [deny && LANE[deny.kind]?.(deny), last && LANE.undying(last), waited ? lock.kind ? `Chỉ giao tranh khi ${foe} đã dùng ${lock.key}: chiêu này ${catches(lock.kind, 'bạn')}.` : `Lùi khỏi tầm của ${foe} khi máu xuống thấp: ${lock.key} của ${foe} gây rất nhiều sát thương.` : lock && busy ? `Tránh xa ${foe} trong lúc rút khi ${foe} còn ${lock.key}.` : lock && (evade ? `Giữ ${evade} để né ${lock.key} của ${foe}${draft.leave ? ' trong lúc rút' : ', sau đó phản công'}.` : `Chỉ giao tranh khi ${foe} đã dùng ${lock.key}.`), p.rival && `Không đấu tay đôi với ${foe}, chỉ giao tranh khi có đồng đội.`].filter(Boolean).slice(0, 2);
}

/** Mục tiêu cũng đang mạnh thì đi bắt cùng đồng đội. */
const hunt = (t, fed) => `${fed ? 'Cùng đồng đội bắt' : 'Bắt'} ${t}`;
/** Chiêu của bạn trùng phím với chiêu vừa nhắc của địch thì nói rõ là của ai. */
const yours = (key, said) => said.includes(key) ? `${key} của bạn` : key;
/** Chờ địch dùng xong những chiêu nào. */
const past = (t, ...keys) => { const l = [...new Set(keys.filter(Boolean))]; return l.length ? ` khi ${t} đã dùng ${l.join(' và ')}` : ''; };
/** Đang mạnh với bộ chiêu dồn sát thương từ xa. */
function castLine({target: t, thin, tool, dusk, pin, flee, mind, bar, gone, comes, sturdy, renew, second, fed}, trail) {
  const how = pin ? `${pin.load ? 'tích sẵn nội tại, ' : ''}dùng ${cast(pin)} ${VERB[pin.kind]}${NEXT(pin.kind, pin.prime)}` : 'dồn chiêu ngay khi vào tầm';
  if (!thin) return trail ? `Dọn lính dưới trụ bằng ${tool}, dồn chiêu vào ${t} khi ${t} tiến quá sâu.` : `Vây trụ cùng đội, dùng ${tool} lên ${t} mỗi khi ${t} ra dọn lính${sturdy ? `, không đứng trước ${sturdy}` : ''}.`;
  // Giao tranh dặn giữ khống chế chờ chính người này lao vào thì không bảo đi bắt.
  const late = gone ? ` và dùng hết ${gone}` : '';
  if (comes && pin && !trail && !renew) return brief(`Không cần đuổi theo ${t}: chờ ${t} lao vào${late}, ${how}, sau đó lấy trụ hoặc Rồng.`, `Không cần đuổi theo ${t}: chờ ${t} lao vào${late}, ${how}.`, `Không cần đuổi theo ${t}: chờ ${t} lao vào${late} rồi mới dồn chiêu.`);
  const start = trail ? `${hunt(t, fed)} khi ${t} đi lẻ hoặc tiến quá sâu` : `${fed ? hunt(t, fed) : `Chủ động bắt ${t}`}${past(t, bar ?? flee, mind)}`;
  if (renew && second) return brief(`${start}: ${how}, hạ gục xong ${renew} hồi lại ngay, dùng ${renew} chuyển sang ${second}.`, `${start}, hạ gục xong ${renew} hồi lại ngay, dùng ${renew} chuyển sang ${second}.`);
  if (dusk) return brief(`${start}: nấp ở bụi cỏ, dùng ${yours(dusk.by, [bar ?? flee, mind])} lúc ${t} chưa thấy bạn rồi duy trì ${yours(dusk.stream, [bar ?? flee, mind])}.`, `${start}: dùng ${yours(dusk.by, [bar ?? flee, mind])} từ bụi cỏ rồi duy trì ${yours(dusk.stream, [bar ?? flee, mind])}.`, `${start}: ${how}.`);
  return brief(`${start}: ${how}, sau đó lấy trụ hoặc Rồng.`, `${start}: ${how}.`);
}
/** Đang mạnh với bộ chiêu gây sát thương đều từ xa: vẫn phải giữ chiêu thoát. */
function shootLine({target: t, thin, tool, latch, run, away, flee, mind, bar, gone, comes, sturdy, fed}, trail) {
  const safe = away && away !== tool ? `, giữ ${away} để thoát` : '', act = of => cast({key: tool, prime: latch}, of), how = `dùng ${act(flee)}${latch ? ', ' : ` ${run && !comes ? 'tiến lên ' : ''}rồi `}đánh liên tục${safe}`;
  if (!thin) return trail ? `Dọn lính dưới trụ bằng ${tool}, chỉ đánh ${t} khi ${t} tiến quá sâu${safe}.` : brief(`Vây trụ cùng đội từ sau ${sturdy ?? 'đồng đội'}, dùng ${act()} lên ${t} mỗi khi ${t} ra dọn lính${safe}.`, `Vây trụ cùng đội, dùng ${act()} lên ${t} mỗi khi ${t} ra dọn lính.`);
  if (trail) return brief(`${hunt(t, fed)} khi ${t} đi lẻ hoặc tiến quá sâu: ${how}.`, `${hunt(t, fed)} khi ${t} đi lẻ hoặc tiến quá sâu.`);
  const lead = fed ? hunt(t, fed) : `Chủ động bắt ${t}`, when = past(t, bar ?? flee, mind), late = gone ? ` và dùng hết ${gone}` : '';
  if (comes) return brief(`Không cần đuổi theo ${t}: chờ ${t} lao vào${late}, ${how}, sau đó lấy trụ hoặc Rồng.`, `Không cần đuổi theo ${t}: chờ ${t} lao vào${late}, ${how}.`, `Không cần đuổi theo ${t}: chờ ${t} lao vào${late} rồi dùng ${tool} và đánh liên tục.`);
  return brief(`${lead}${when}: ${how}, sau đó lấy trụ hoặc Rồng.`, `${lead}${when}: ${how}.`, `${lead}: ${how}.`);
}
/** Hỗ trợ đỡ đòn đang mạnh: đi trước giành tầm nhìn, khống chế để đồng đội hạ gục. */
function aidLine({target: t, ward, held: busy, wall, behind, afar, go, pin, flee, hush, reel, cutter}, trail) {
  const held = reel ? [] : busy, how = reel ? reelHow(reel, busy, flee, hush) : !go && afar ? `bắn ${pin.key} từ xa để ${VERB[pin.kind]}` : `${go ? `dùng ${go} áp sát` : 'tiến tới'}${pin ? `, nối ${pin.key} ngay` : ''}`;
  if (wall && (!behind || held.length)) return `Đi trước cắm mắt cùng đội, giữ ${pin?.key ?? go} để bảo vệ ${ward ?? 'đồng đội'}${behind ? `, không đuổi theo ${behind}` : ': chưa có mục tiêu mỏng nào dễ bắt'}.`;
  if (wall) return `Đi trước cắm mắt cùng đội, giữ ${pin?.key ?? go} cho ${behind} thay vì tướng đỡ đòn đứng trước.`;
  if (held.length) return brief(`Cùng đồng đội bắt ${t} khi ${flee ? `${t} đã dùng ${flee} và ` : ''}${away(held)}: ${how}.`, `Cùng đồng đội bắt ${t} khi ${away(held)}: ${how}.`);
  if (cutter) return brief(`Cùng đồng đội bắt ${t} khi ${flee ? `${t} đã dùng ${flee} và ` : ''}${cutter.who} đã dùng ${cutter.key}: ${how}.`, `Cùng đồng đội bắt ${t} khi ${cutter.who} đã dùng ${cutter.key}: ${how}.`);
  return trail ? `Cùng đồng đội bắt ${t} khi ${t} đi lẻ hoặc tiến quá sâu: ${how}.` : brief(`Cùng đồng đội bắt ${t}${flee ? ` khi ${t} đã dùng ${flee}` : ''}: ${how}, sau đó lấy trụ hoặc Rồng.`, `Cùng đồng đội bắt ${t}${flee ? ` khi ${t} đã dùng ${flee}` : ''}: ${how}.`);
}
/** Hỗ trợ bảo vệ đang mạnh: cùng ai đi bắt người nào, bằng lối nào. */
function careMove({target: t, thin, tool, turn, pin, flee, mate, ward, tunnel, fed}, trail) {
  const who = mate ?? 'đồng đội', act = turn ? `dùng ${turn.key} khi ${t} đứng gần tường` : `dùng ${pin.key} ${VERB[pin.kind]}`, way = tunnel ? `dùng ${tunnel === flee ? `${tunnel} của bạn` : tunnel} mở lối tắt, ` : '';
  if (!thin) return trail ? `Ở cạnh ${ward ?? 'đồng đội'} giữ trụ, dùng ${tool} lên ${t} khi ${t} tiến quá sâu.` : `Cùng ${who} cắm mắt quanh mục tiêu kế tiếp${tunnel ? `, giữ ${tunnel} để cả đội rút khi bị vây` : ''}, dùng ${tool} lên ${t} khi ${t} tới gần.`;
  const start = trail ? `Cùng ${who} bắt ${t} khi ${t} đi lẻ` : `Cùng ${who} bắt ${t}${past(t, flee)}`;
  return brief(`${start}: ${way}${act}, sau đó lấy trụ hoặc Rồng.`, `${start}: ${way}${act}.`, `${start}: ${act}.`);
}
/** Đang mạnh: dồn vào ai, bằng chiêu nào, xong thì lấy gì. */
function pressLine(p, trail) {
  if (!p) return null;
  if (p.cast) return castLine(p, trail);
  if (p.care) return careMove(p, trail);
  if (p.shoot) return shootLine(p, trail);
  if (p.aid) return aidLine(p, trail);
  if (p.stay) return `Đi cùng ${p.ward} ép trụ và mục tiêu: giữ ${p.pin.key} cho lúc ${p.divers.join(' hoặc ')} áp sát, sau đó phản công.`;
  const {target: t, wall, behind, tool, pin, flee, fed, save, mind, net} = p, go = p.go && !pin?.zone && cast({key: p.go, prime: p.prime}), way = pin?.zone ? plant(pin, t, flee)[1] : 'tiến tới', hold = pin?.zone ? '' : save ? `, giữ ${save.by} để ngắt ${save.key} của ${save.who}` : pin ? ` rồi ${VERB[pin.kind]} bằng ${pin.key}` : '';
  if (p.delayedMark && !wall) {
    const {key, go: leap} = p.delayedMark, start = trail ? `${hunt(t,fed)} khi tiến quá sâu` : `${fed ? hunt(t,fed) : `Chủ động bắt ${t}`}${past(t,flee,mind)}`;
    return brief(`${start}: ném ${yours(key,[flee,mind])} trúng rồi áp sát${leap ? ` bằng ${leap}` : ''}.`, `${hunt(t,fed)}: ném ${key} trúng rồi áp sát${leap ? ` bằng ${leap}` : ''}.`);
  }
  // Đội đang giữ trụ thì chờ địch tiến tới rồi phản công, không lao ra trước.
  if (trail) return wall ? `Khi địch tiến tới trụ, dùng ${tool} hạ ${t} trước, sau đó phản công lấy trụ hoặc Rồng.` : brief(`${hunt(t, fed)} khi ${t} đi lẻ hoặc tiến quá sâu: ${go ? `dùng ${go} áp sát` : way}${hold}, sau đó lấy trụ hoặc Rồng.`, `${hunt(t, fed)} khi ${t} đi lẻ hoặc tiến quá sâu${go ? `: dùng ${go} áp sát` : ''}.`);
  if (wall) return brief(`Chủ động giao tranh cùng đội: dùng ${tool} hạ ${t}, buộc ${behind ?? 'tuyến sau'} lùi lại, sau đó lấy trụ hoặc Rồng.`, `Dùng ${tool} hạ ${t} trước, sau đó lấy trụ hoặc Rồng.`);
  const lead = fed ? hunt(t, fed) : `Chủ động bắt ${t}`;
  const theirs = past(t, save ? null : flee, mind), when = net && net.who !== t ? `${theirs ? `${theirs} và` : ' khi'} ${net.who} đã dùng ${net.key === 'P' ? 'nội tại' : net.key}` : net ? past(t, save ? null : flee, mind, net.key) : theirs, act = `${go ? `dùng ${yours(go, [save ? null : flee, mind, net?.key])} áp sát` : way}${hold}`;
  return brief(`${lead}${when}: ${act}, sau đó lấy trụ hoặc Rồng.`, `${lead}${when}: ${act}.`, `${lead}${when}${go ? `: dùng ${go} áp sát` : pin?.zone ? `: ${way}` : ''}.`, `${lead}${theirs}${pin?.zone ? `: ${way}` : ''}.`);
}
/** Đang mạnh với chiêu cuối được làm mới sau mỗi lần hạ gục: bắt ai trước, xong thì chuyển sang ai. */
function chainLine(data, draft) {
  const p = chase(data, draft);
  if (!p) return 'Dùng R ngay khi vào giao tranh: mỗi lần hạ gục kéo dài R, chuyển liền sang mục tiêu kế tiếp.';
  const {target: t, second, thin} = p, fed = draft.strong?.includes(t), then = second ? `hạ gục xong chuyển ngay sang ${second}` : 'hạ gục xong thì lấy trụ hoặc Rồng', go = thin ? `dùng R rồi Q tới ${t}` : 'dùng R khi địch đã vào tầm';
  return draft.trail ? thin ? `${hunt(t, fed)} khi ${t} đi lẻ hoặc tiến quá sâu: ${go}, ${then}.` : `Khi địch tiến tới trụ, dùng R và hạ ${t} trước, ${then}.` : thin ? `${fed ? hunt(t, fed) : `Chủ động bắt ${t}`}: ${go}, ${then}.` : `Chủ động giao tranh cùng đội: dùng R, hạ ${t} trước, ${then}.`;
}
/** Bạn đang yếu và đang mạnh thì đổi cách chơi ra sao: [yếu, mạnh]. Vế nào Lab chưa có kết luận riêng thì là null. */
export function selfLines(data, draft) {
  if (!isReady(data, draft.me)) return [null, null];
  const core = coreOf(data), rival = draft.enemies[draft.lane], help = helpOf(core, draft), duel = rival ? `tránh đấu tay đôi với ${rival}` : 'tránh đấu tay đôi', join2 = help ? `chỉ giao tranh khi ${help} khống chế được địch trước` : 'chỉ giao tranh cùng đội';
  const aid = own(data, draft.me) && rival ? shieldPlan(core, draft, rival) : null, keys = aid && [aid.pin.key, aid.spare?.key].filter(Boolean).join(' và '), care = own(data, draft.me) && rival ? carePlan(core, draft, rival) : null;
  return [care?.ward ? `Đi cùng ${care.ward}, giữ ${care.pin.key} để bảo vệ ${care.ward}, không tự tiến lên trước.` : aid?.ward ? `Đi cùng ${aid.ward}, giữ ${keys} để bảo vệ ${aid.ward}, không tự mở giao tranh.` : brief(`${draft.lane === 'jungle' ? 'Dọn rừng phía mình' : draft.lane === 'support' ? 'Đi cùng đội' : 'Ăn lính gần trụ'}, ${duel}, ${join2}.`), own(data, draft.me) ? pressLine(pressPlan(core, draft), draft.trail) : chains(core, draft.me) ? chainLine(data, draft) : null];
}

/** Quân số lúc này bảo rút, bảo lấy mục tiêu trước hay bảo chờ thì lời dặn lúc bạn đang mạnh hay đang yếu phải theo việc đó. Không có gì khác thường thì trả về null. */
export function heldLine(data, draft, mode, prize, trail) {
  if (draft.weak) return mode === 'take' && !rideLines(data, draft) ? `Đi cùng đội để lấy ${prize ?? 'mục tiêu'}, đứng sau đồng đội khi địch tới tranh.` : null;
  if (mode === 'leave') return 'Không ở lại giao tranh dù đang mạnh: bị hạ gục lúc này là mất cả tiền thưởng lẫn mục tiêu.';
  const p = own(data, draft.me) && mode === 'take' ? pressPlan(coreOf(data), draft) : null;
  if (p?.run) return `Đứng sau đồng đội, dùng ${p.tool} tiến lên đánh ${p.target} khi ${p.target} tới tranh ${prize ?? 'mục tiêu'}.`;
  if (p?.cast || p?.shoot || p?.care) return `Đứng sau đồng đội, dùng ${p.pin ? cast(p.pin) : p.tool} ${p.pin ? VERB[p.pin.kind] : 'lên'} ${p.target} khi ${p.target} tới tranh ${prize ?? 'mục tiêu'}.`;
  if (p?.reel && !p.wall) return `Đứng trước đồng đội, dùng ${p.reel.key} kéo ${p.target} khi ${p.target} tới tranh ${prize ?? 'mục tiêu'}.`;
  if (p) return `Đứng chắn giữa ${p.target} và đồng đội, dùng ${p.tool} cản ${p.target} trong lúc đội lấy ${prize ?? 'mục tiêu'}.`;
  const prey = mode === 'take' && isReady(data, draft.me) ? chase(data, draft)?.target : null;
  if (prey) return `Cùng đội lấy ${prize ?? 'mục tiêu'}, chỉ rời ra hạ ${prey} khi ${prey} tới tranh.`;
  return trail || mode === 'wait' ? selfLines(data, {...draft, trail: true})[1] : null;
}

/** Lời dặn viết sẵn của một tướng, bỏ phần bảo mua trang bị vì khối "Mua tiếp" đã tính món cho đúng trận này. */
export const unbuy = s => s?.replace(/, mua [^,.]*/gu, '').replace(/(^|\. )Mua [^,.]*(?:, |\.\s?)(\p{L})?/gu, (_, a, b) => a + (b ?? '').toUpperCase()).trim();
