// Viết kết luận của lab/lane.js thành câu đi đường: lúc nào dùng chiêu chính, chiêu nào của đối thủ phải né hoặc phải chờ.
import {brief, cast, coreOf, keep, own} from './tell.js';
import {COUNT, STORED, VERB, plant, spurred, zoneLine} from './fight.js';
import {attaches} from '../../lab/aid.js';
import {join} from './base.js';
import {baitPlan, botPlan, bowPlan, chainOf, followOf, lanceOf, lanceOn, lanePlan, hookPlan, jugglePlan, lurkOf, numbOf, pinchPlan, raidPlan, rallyPlan, rewindOf, roamPlan, shieldLane, spentOf, stallPlan, tallyOf, tallyPlan} from '../../lab/lane.js';
import {known} from '../../lab/unit.js';

const upper = s => s[0].toUpperCase() + s.slice(1);
/** Câu bảo mình dùng một chiêu. */
const MINE = /(?:^|[:,] |rồi mới |sau đó |ra )dùng [QWER](?![\p{L}'])/iu;
const HURT = {silence: 'câm lặng', slow: 'làm chậm mạnh'}, WORTH = 0.3, DEAR = 0.6;
/** Hai chiêu cùng ô thì phải nói rõ chiêu nào của mình. */
const mine = (key, theirs) => key === theirs ? `${key} của bạn` : key;

/** Vì sao kèo này dễ hay khó, tính từ chiêu chính của mình: một câu ngắn cho lưới kèo đường. `you`: cách gọi chủ của chiêu đó. */
export function laneReason(data, me, lane, foe, you = me) {
  const p = own(data, me) ? lanePlan(coreOf(data), me, foe, lane) : null;
  if (!p?.main) return null;
  const {main: {key: tool}, block, slip, hop, gone, net, run, hide, still, later, far, first} = p, mark = `${tool} của ${you}`, none = `${later ? 'Trước cấp 5, ' : ''}${foe} không có chiêu thoát`;
  return block ? `${upper(mark)} bị ${block} của ${foe} chặn.` : first ? `Nội tại của ${foe} chặn khống chế đầu tiên.` : net ? `${net === 'P' ? 'Nội tại' : net} của ${foe} chặn ${p.flow ? 'mọi lượt lướt' : 'chiêu lướt'} của ${you}.` : slip ? `${foe} dùng ${slip} ${hide ? `tàng hình để tránh ${mark}` : `${run ? 'chạy' : 'lướt'} ra khỏi ${mark}`}.` : hop ? `${foe} dùng ${hop} lướt qua lính để né ${mark}.` : gone ? `${foe} dùng ${gone} để né ${mark}.` : still ? `${none} khỏi ${mark}.` : far ? `${foe} đánh xa, khó áp sát.` : null;
}

/** Khống chế tích sẵn ở nội tại gặp đối thủ này: dùng lúc nào, bằng chiêu nào, phải chờ gì. Mỗi câu một chiêu của địch, câu trước quan trọng hơn. `wild`: không nhắc chuyện ăn lính. */
function loadLines({main: {key: tool, lock}, load: {open, ult, comes, slip}, block, wall, gone, still, later, first}, foe, {wild, live, told}) {
  const act = `${VERB[lock]}`, kept = STORED[lock], none = `${later && !live ? 'Trước cấp 5, ' : ''}${foe} không có chiêu thoát`, out = [], add = (key, text) => { if (!told(key)) out.push(text); };
  if (block && wall && open) add(block, `${block} của ${foe} chặn được ${tool}: tích sẵn nội tại rồi ${act} bằng ${mine(open, block)}.`);
  else if (block) add(block, `Chờ ${foe} dùng ${block} rồi mới dùng ${kept}: chiêu này chặn ${wall ? 'mọi đạn bay tới' : 'khống chế'}.`);
  else if (first) out.push(`Nội tại của ${foe} chặn khống chế đầu tiên: chỉ dồn chiêu khi ${foe} đã mất hiệu ứng này.`);
  if (gone && gone !== block) add(gone, `Chờ ${foe} dùng ${gone} rồi mới dùng ${kept}: chiêu này giúp ${foe} né mọi chiêu.`);
  if (comes && comes !== gone) add(comes, `Giữ sẵn nội tại: khi ${foe} dùng ${comes} áp sát, ${act} bằng ${mine(wall && open ? open : tool, wall && open === block ? block : comes)} rồi dồn hết chiêu.`);
  const lure = wild ? '' : ` khi ${foe} tiến lên ăn lính`, next = ult && !later ? `, từ cấp 5 nối ${ult} ngay` : ', sau đó dồn hết chiêu';
  if (still && !out.length) out.push(live ? `${none}: tích sẵn nội tại rồi ${act} bằng ${tool}, sau đó dồn hết chiêu.` : brief(`${none}: tích sẵn nội tại rồi ${act} bằng ${tool}${lure}${next}.`, `${none}: tích sẵn nội tại, ${act} bằng ${tool}${lure}${next}.`, `${none}: tích sẵn nội tại rồi ${act} bằng ${tool}${ult && !later ? next : lure}.`));
  if (!out.length) out.push(slip && !told(slip) ? `Tích sẵn nội tại rồi mới tiến lên: ${act} ${foe} bằng ${mine(tool, slip)} trước khi ${foe} kịp dùng ${slip}.` : `Tích sẵn nội tại rồi mới tiến lên: ${act} ${foe} bằng ${tool}, sau đó dồn hết chiêu.`);
  return out;
}
/** Chiêu chính phải đứng vận: đối thủ ngắt được bằng gì, áp sát bằng gì, có thoát khỏi tầm được không. `fly`: chiêu lướt của mình, chỉ dành để lùi. */
function streamLines({stream: {key, lure, kind, cut, clear, comes, out: slip}, step: fly, net, block, wall, gone, still, later}, foe, {wild, live, told}) {
  const meet = comes && !fly && lure && kind !== 'pull';
  const out = [], add = (k, text) => { if (!told(k)) out.push(text); }, hold = lure ? `dùng ${lure} ${VERB[kind]} ${foe}${kind === 'pull' ? ' lại' : ''} rồi duy trì ${key}` : `duy trì ${key}`;
  if (net && fly) add(net, `Không dùng ${fly} khi ${foe} còn ${net}: chiêu này chặn mọi chiêu lướt ở gần.`);
  else if (comes && fly) add(comes, brief(`Giữ ${mine(fly, comes)} tới khi ${foe} dùng ${comes} áp sát: lùi ra xa rồi duy trì ${mine(key, comes)}.`));
  if (gone && gone !== block) add(gone, `Chờ ${foe} dùng ${gone} rồi mới ${lure ? `dùng ${mine(lure, gone)} và ` : ''}duy trì ${mine(key, gone)}: chiêu này giúp ${foe} né mọi chiêu.`);
  if (block && lure && !wall) add(block, `Chờ ${foe} dùng ${block} rồi mới dùng ${mine(lure, block)}: chiêu này chặn khống chế.`);
  // Không có chiêu lướt để lùi thì đợi đối thủ lao tới rồi giữ họ lại ngay tại chỗ.
  if (meet) add(comes, brief(...cut?.key === comes ? [`${comes} của ${foe} ngắt được ${mine(key, comes)}: chờ ${foe} áp sát, dùng ${mine(lure, comes === lure ? null : comes)} ${VERB[kind]} rồi mới duy trì ${key}.`] : [], `Giữ ${mine(lure, comes)} tới khi ${foe} dùng ${comes} áp sát, ${VERB[kind]} rồi duy trì ${mine(key, comes)}.`));
  if (cut && cut.key !== net && !(cut.key === comes && (fly || meet))) add(cut.key, clear ? `${live ? 'Đ' : 'Từ cấp 5, đ'}ứng ngoài tầm R của ${foe} khi duy trì ${key}: chiêu này ngắt được ${key}.` : cut.key === 'R' ? `Từ cấp 5, chỉ duy trì ${key} khi ${foe} đã dùng R: chiêu này ngắt được ${key}.` : `Chờ ${foe} dùng ${cut.key} rồi mới duy trì ${mine(key, cut.key)}: chiêu này ngắt được ${mine(key, cut.key)}.`);
  if (still && !(live && later) && !(block && lure && !wall)) out.push(brief(`${later ? 'Trước cấp 5, ' : ''}${foe} không có chiêu thoát: ${hold}${wild ? '' : ` khi ${foe} tiến lên ăn lính`}.`, `${foe} không có chiêu thoát: ${hold}.`));
  else if (slip && slip !== comes && slip !== cut?.key) add(slip, lure ? `Chờ ${foe} dùng ${slip} rồi mới dùng ${lure === slip ? `${lure} của bạn` : lure} và ${key === slip ? `${key} của bạn` : key}: ${foe} dùng chiêu này để ra khỏi tầm.` : `Chờ ${foe} dùng ${slip} rồi mới duy trì ${mine(key, slip)}: ${foe} dùng chiêu này để ra khỏi tầm.`);
  // Trong trận, người chỉ có chiêu cuối để thoát vẫn phải chờ dùng hết chiêu đó.
  if (!out.length && live && later) return [`Khi ${foe} đã dùng R, ${hold}.`];
  return out.length ? out.slice(0, 2) : [`${upper(hold)}${wild ? '' : ` mỗi khi ${foe} tiến lên ăn lính`}.`];
}
/** Khống chế của địch chỉ có khi mình đứng gần tường, hoặc đứng gần tường hay ngay sau một mục tiêu khác. */
export const wallLine = ({key, wall}, foe, wild) => wall === 'slam' ? `Không đứng gần tường khi ${foe} còn ${key}: bị đẩy trúng tường là bị choáng.` : `Không đứng gần tường hoặc ngay sau ${wild ? 'người khác' : 'lính'} khi ${foe} còn ${key}: trúng tiếp mục tiêu thứ hai mới gây choáng.`;
/** Mang hiệu ứng này trên người: "choáng", "hoảng sợ", "giữ chân". */
const HELD = kind => VERB[kind].replace('làm ', '');
/** Khống chế bằng dây nối nhắm thẳng nên không né được lúc ra chiêu, nhưng ra khỏi tầm dây thì không bị gì. `step`: chiêu lướt còn rảnh của mình. */
const linkLine = ({key, kind}, foe, step = null) => brief(`Khi ${foe} dùng ${key} nối dây vào bạn, ${step ? `dùng ${mine(step, key)} ` : ''}lùi ra xa ngay để đứt dây trước khi bị ${HELD(kind)}.`, `Khi ${foe} dùng ${key} nối dây vào bạn, ${step ? `dùng ${step} ` : ''}lùi ra xa ngay để đứt dây.`);
/** Chiêu đáng tránh nhất của đối thủ, nói cho người đứng xa. */
const riskLine = (top, foe, wild) => top.zone ? zoneLine(top, foe) : top.charge ? brief(`Giữ khoảng cách khi ${foe} còn ${top.key}: chiêu này áp sát rồi ${VERB[top.charge.kind]} ngay bằng ${top.charge.then}.`) : top.wall ? wallLine(top, foe, wild) : top.stops && !wild ? `Đứng sau lính để không trúng ${top.key} của ${foe}.` : top.dodge ? `Đứng ngoài tầm ${top.key} của ${foe} tới khi chiêu này đã dùng.` : top.link ? linkLine(top, foe) : `Chỉ tiến lên khi ${foe} đã dùng ${top.key}: chiêu này ${HURT[top.kind] ?? VERB[top.kind]}, không né được.`;
/** Khống chế của mình chỉ có khi trúng tiếp tường hoặc người đứng phía sau: canh chỗ đứng của đối thủ, sau khi đối thủ hết chiêu chặn hoặc chiêu thoát. */
function backLines({main: {key: tool, lock}, block, wall, slip, still, later, first, charge, sharp}, foe, {wild, live, told}) {
  const line = wild ? 'người khác' : 'lính', spot = `${foe} đứng gần tường hoặc thẳng hàng với ${line}`, near = `lúc gần tường hoặc thẳng hàng với ${line}`, only = `lúc đó mới ${VERB[lock]}`, slow = live && later ? 'R' : slip, wait = (k, why) => brief(`Chờ ${foe} dùng ${k} rồi mới dùng ${mine(tool, k)} khi ${spot}: ${why}.`, `Chờ ${foe} dùng ${k} rồi mới dùng ${mine(tool, k)} ${near}: ${why}.`, `Chờ ${foe} dùng ${k} rồi mới dùng ${mine(tool, k)} ${near}.`);
  const act = block && !told(block) ? `Chờ ${foe} dùng ${block} rồi mới dùng ${mine(tool, block)}: chiêu này chặn ${wall ? 'mọi đạn bay tới' : `được ${VERB[lock]}`}.` : first ? `Nội tại của ${foe} chặn khống chế đầu tiên: ${tool} trúng lần đầu chỉ phá nội tại.` : slow && !told(slow) ? wait(slow, only) : still && !(live && later) ? brief(`${later ? 'Trước cấp 5, ' : ''}${foe} không có chiêu thoát: dùng ${tool} khi ${spot} để ${VERB[lock]}.`, `${foe} không có chiêu thoát: dùng ${tool} ${near} để ${VERB[lock]}.`) : `Dùng ${tool} khi ${spot}: ${only}.`;
  const top = charge ? {key: charge.key, charge, w: 2} : sharp[0], risk = top && top.w >= WORTH && !(block === top.key || slow === top.key) && !told(top.key) && riskLine(top, foe, wild);
  return (top?.w > 0.6 ? [risk, act] : [act, risk]).filter(Boolean);
}
/** Cũng loại khống chế đó ở đường hai người: hai đối thủ đứng thẳng hàng thì trúng cả hai. */
function pinchLines(data, draft, heard) {
  const p = pinchPlan(coreOf(data), draft);
  if (!p) return null;
  const {key, kind, prey: {who: prey, wait, still}, other, guard, risk, mate, stock} = p, told = x => heard.includes(`${x.key} của ${x.who}`) || heard.includes(`${x.who} dùng ${x.key}`), verb = VERB[kind], with2 = other ? other.who : 'lính', late = [p.prey, other].some(x => x?.still && x.later), soon = late ? 'Trước cấp 5, ' : '';
  const spot = `gần tường hoặc thẳng hàng với ${with2}`, act = guard && !told(guard) ? brief(`Chờ ${guard.who} dùng ${guard.key} rồi mới dùng ${mine(key, guard.key)}, nhắm ${prey} khi đứng gần tường hoặc thẳng hàng với ${guard.who === prey ? with2 : guard.who}: lúc đó mới ${verb}.`, `Chờ ${guard.who} dùng ${guard.key} rồi mới dùng ${mine(key, guard.key)}, nhắm ${prey} khi đứng gần tường hoặc thẳng hàng với ${guard.who === prey ? with2 : guard.who}.`)
    : wait ? brief(`Chờ ${prey} dùng ${wait} rồi mới dùng ${mine(key, wait)} khi ${prey} đứng ${spot}: lúc đó mới ${verb}.`, `Chờ ${prey} dùng ${wait} rồi mới dùng ${mine(key, wait)} lúc ${spot}.`) : other && !other.wait ? still && other.still ? brief(`${soon}${prey} và ${other.who} đều không có chiêu thoát: dùng ${key} khi hai người đứng thẳng hàng hoặc gần tường để ${verb}.`, `${soon}${prey} và ${other.who} đều không có chiêu thoát: dùng ${key} khi hai người đứng thẳng hàng để ${verb}.`) : `Dùng ${key} khi ${prey} và ${other.who} đứng thẳng hàng hoặc đứng gần tường để ${verb}.`
    : other?.block ? brief(`Dùng ${key} vào ${prey} khi ${spot} để ${verb}: ${other.who} còn ${other.wait} để chặn.`, `Dùng ${key} vào ${prey} khi ${spot}: ${other.who} còn ${other.wait} để chặn.`)
    : other ? brief(`Dùng ${key} vào ${prey} khi ${spot} để ${verb}, chỉ nhắm ${other.who} khi ${other.who} đã dùng ${other.wait}.`, `Dùng ${key} vào ${prey} khi ${spot}, chỉ nhắm ${other.who} khi ${other.who} đã dùng ${other.wait}.`) : still ? `${soon}${prey} không có chiêu thoát: dùng ${key} khi ${prey} đứng ${spot} để ${verb}.` : `Dùng ${key} khi ${prey} đứng ${spot} để ${verb}.`;
  const care = stock && brief(`Đặt sẵn ${stock.key} sau lưng ${mate ?? 'đồng đội'} từ trước: ${join(stock.by)} cấu rỉa mạnh, chiêu này cần ${stock.full} giây mới hồi đủ máu.`, `Đặt sẵn ${stock.key} sau lưng ${mate ?? 'đồng đội'} từ trước: chiêu này cần ${stock.full} giây mới hồi đủ máu.`);
  return [act, risk && !told(risk) && !act.includes(`${risk.who} dùng ${risk.key}`) ? riskLine(risk, risk.who, false) : null, care].filter(Boolean);
}
/** Chờ địch hết chiêu áp sát rồi mới tiến lên. Còn chiêu lướt nào thì nói chiêu đó, không nói là đã hết. */
const chaseLine = ({more, quick, ult}, foe, slip, tool) => {
  const wait = `Khi ${foe} đã dùng ${[slip, ...more].join(' và ')}, tiến lên dùng ${tool}`;
  return quick ? `${wait} rồi lùi lại ngay.` : ult ? brief(`${wait} rồi lùi lại: từ cấp 5, ${foe} còn áp sát được bằng R.`, `${wait} rồi lùi lại ngay.`) : brief(`${wait}: ${foe} không còn chiêu để áp sát.`, `${wait}.`);
};
/** Câu dặn giữ chiêu lùi lại: hai đối thủ cùng lao tới được thì gộp thành một câu. */
const KICKS = /Giữ ([QWE])(?: của bạn)? tới khi (.+?) dùng ([QWE]) áp sát: /gu;
/** Chiêu cuối đưa mình về chỗ cũ: dồn chiêu xong thì rút bằng nó trước khi đối thủ kịp làm gì. Chọn điều đáng sợ nhất của đối thủ này: chiêu kết liễu, khống chế chưa nhắc tới, chiêu cuối lao tới, hay không đuổi theo được. */
function rewindLine({key, ends, sharp, chase, still, slip}, foe, told) {
  const go = `dồn hết chiêu rồi dùng ${key} quay về chỗ cũ`, next = sharp.find(x => x.w >= WORTH && !HURT[x.kind] && !x.zone && !told(x.key));
  if (ends) return brief(...[' để hồi lại máu vừa mất', ''].map(x => `Từ cấp 5, dùng ${key} quay về chỗ cũ trước khi ${foe} kịp kết liễu bằng ${ends}${x}.`));
  if (next) return `Từ cấp 5, ${go} trước khi ${foe} kịp dùng ${next.key} ${VERB[next.kind]} bạn.`;
  if (chase.ult) return `Từ cấp 5, giữ ${key} của bạn tới khi ${foe} dùng R lao vào: quay về chỗ cũ là hồi lại máu.`;
  return `Từ cấp 5, ${go}: ${still ? `${foe} không có chiêu lướt để đuổi theo` : slip && told(slip) ? `${foe} không còn ${slip} để đuổi theo` : 'chiêu này hồi lại phần máu vừa mất'}.`;
}
/** Cách trao đổi riêng của người đánh gần: hai đòn cường hóa phải chờ nhịp, chiêu chỉ mạnh ở nửa ngoài, chiêu cuối nhốt được người còn chiêu lướt. Chọn điều hợp nhất với đối thủ này. */
function tradeLine({main, beat, rim, cage, slip, bulky, near, mute, reap, bleed, drips, stuck, hex, rewind, sharp, chase, still, run, hide, saved, delayedMark}, foe, said, told) {
  const {key, pure, foil} = beat ?? {};
  if (bleed?.foil && !told(bleed.foil.key)) return bleed.foil.kind === 'blind' ? `Chờ ${foe} dùng ${bleed.foil.key} và bạn hết mù rồi mới đánh dài: đòn đánh lúc mù không đặt được cộng dồn chảy máu.` : `Chờ ${foe} dùng ${bleed.foil.key} và hết né đòn rồi mới đánh dài: đòn đánh trượt thì không đặt được cộng dồn chảy máu.`;
  if (foil && !told(foil.key) && !said.includes(`${foe} đã dùng ${foil.key}`)) return foil.kind === 'blind' ? `Chờ ${foe} dùng ${foil.key} và bạn hết mù rồi mới đánh hai đòn ${mine(key, foil.key)}: đang mù thì đòn đánh trượt.` : `Chờ ${foe} dùng ${foil.key} và hết né đòn rồi mới đánh hai đòn ${mine(key, foil.key)}.`;
  if (rim && (!near || rim.bleed) && !new RegExp(`(?<!\\p{L}|${foe} đã dùng |${foe} dùng )${rim.key}(?!\\p{L})(?! của)`, 'u').test(said)) return brief(...['hồi máu cho bạn', 'hồi máu'].map(x => `Dùng ${rim.key} sao cho ${foe} nằm ở nửa ngoài vùng chiêu: chỉ nửa này mới ${join([rim.slow && 'làm chậm', rim.bleed && 'cộng dồn chảy máu', x].filter(Boolean))}.`));
  if (cage && slip) return brief(`Từ cấp 5, nhốt ${foe} bằng ${cage} rồi mới dồn chiêu: ${foe} còn ${slip} cũng không ra được.`);
  if (mute?.bites && !/câm lặng/.test(said)) return `${main.key} trúng ${foe} thì dùng ${mute.key} câm lặng ngay: ${foe} không kịp dùng chiêu trả đòn.`;
  if (rewind) return rewindLine({...rewind, sharp, chase, still, slip: run || hide ? null : slip}, foe, k => told(k) || new RegExp(`(?<!\\p{L})${k} của ${foe}|${foe}[^.,]*(?<!\\p{L})${k}(?!\\p{L})`, 'u').test(said));
  if (hex) return brief(...plant({...hex, zone: hex}, foe).slice(0, 2).map(x => `Từ cấp 5, ${x}${reap ? `, thấp máu thì kết liễu bằng ${reap.key}` : ''}.`), `Từ cấp 5, ${plant({...hex, zone: hex}, foe)[1]}.`);
  if (delayedMark) {
    const {key, go, wall, slip} = delayedMark, wait = wall ?? slip;
    return wait ? brief(`Từ cấp 5, chờ ${foe} dùng ${wait}, ném ${mine(key, wait)} trúng rồi áp sát${go ? ` bằng ${go}` : ''}.`) : `Từ cấp 5, dùng ${key} trúng ${foe} trước, chờ cá bám rồi mới áp sát${go ? ` bằng ${go}` : ''}.`;
  }
  if (reap && saved) return `Từ cấp 5, chờ ${foe} dùng R rồi mới dùng ${mine(reap.key, 'R')} kết liễu: chiêu cuối đó giữ mạng cho ${foe}.`;
  if (reap?.ripe) { const end = `Từ cấp 5, dùng ${reap.key} kết liễu ${foe} khi đủ ${COUNT[reap.ripe]} cộng dồn chảy máu`; return brief(...bulky && reap.pure ? [`${end}: chiêu này gây sát thương chuẩn, giáp không cản được.`] : [], `${end}.`); }
  if (reap) return bulky && reap.pure ? `Từ cấp 5, để dành ${reap.key} kết liễu ${foe}: chiêu này gây sát thương chuẩn, giáp của ${foe} không cản được.` : reap.grow ? `Từ cấp 5, để dành ${reap.key} kết liễu ${foe}: hạ gục bằng chiêu này thì bạn tăng máu vĩnh viễn.` : `Từ cấp 5, để dành ${reap.key} kết liễu ${foe} khi thấp máu.`;
  if (drips && !/chảy máu/.test(said)) return `Trao đổi ngắn rồi lùi lại: chịu đủ ${COUNT[drips.hits]} cộng dồn chảy máu thì ${foe} mạnh hẳn lên${drips.ult ? ` và ${drips.ult} kết liễu rất đau` : ''}.`;
  if (stuck && !told(stuck.by)) return `Trúng ${stuck.by} của ${foe} thì lùi ra sau lính ngay: trúng thêm một đòn là nổ, lính chỉ chắn được ${stuck.then}.`;
  if (!key) return null;
  return bulky && pure ? `Đánh đòn ${key} đầu, chờ một nhịp rồi đánh đòn thứ hai: đòn này gây sát thương chuẩn, giáp của ${foe} không cản được.` : `Trao đổi bằng ${key}: đánh đòn đầu, chờ một nhịp rồi đánh đòn thứ hai${pure ? ' gây sát thương chuẩn' : ''}, sau đó lùi lại.`;
}
export const rideLine = foe => `Không nhắm được ${foe} khi ${foe} bám vào đồng đội: đánh người được bám, chỉ dồn chiêu vào ${foe} khi ${foe} rời ra.`;
/** Tối đa hai câu về đối thủ này. `losing`: đối thủ mạnh hơn ở đầu trận; `heard`: câu đã có, chiêu nhắc trong đó không nói lại; `live`: nói về giao tranh giữa trận, không nhắc chuyện ăn lính; `guards`: chiêu chặn khống chế của mình còn dùng được cho tướng này không, hoặc chỉ dành cho đúng chiêu nào của họ; `fled`: chiêu lùi khi bị áp sát đã dành cho tướng khác; `kept`: chiêu đã giữ để ngắt một chiêu cuối nên không dùng để câm lặng trước; `taught`: `heard` là câu dạy riêng cho đúng đối thủ này, còn chỗ thì vẫn thêm cách trao đổi; `exit`: chiêu lướt (`key`) đã dành để thoát người áp sát nên chỉ còn dùng để né những chiêu trong `lets`. Tướng chưa làm tới, hoặc không có trong Core, thì trả về null. */
export function laneLines(data, {me, lane}, foe, {losing = false, heard = '', live = false, guards = true, fled = false, kept = null, exit = null, taught = false} = {}) {
  // Tướng người chơi tự thêm chưa có bộ chiêu trong Core: để lời khuyên viết sẵn lo phần này.
  if (!own(data, me) || !known(coreOf(data), foe)) return null;
  // Đang bám vào đồng đội thì không ai chọn làm mục tiêu được.
  if (attaches(coreOf(data), foe)) return [rideLine(foe)];
  const plan = lanePlan(coreOf(data), me, foe, lane), p = kept && plan?.mute?.key === kept ? {...plan, mute: null} : plan;
  if (!p?.main) return null;
  const {main: {key: tool, lock, then, stops, late}, step: hops, rush, block, wall, slip, hop, gone, net, run, hide, later, far, first, plate, sharp, kill, tied, poke, dive} = p, step = hops, still = p.still && !(live && later), none = `${later ? 'Trước cấp 5, ' : ''}${foe} không có chiêu thoát`, wild = live || lane === 'jungle', chain = chainOf(coreOf(data), me), told = k => new RegExp(`(?<!\\p{L})${k} của ${foe}|${foe}[^.,]*(?<!\\p{L})${k}(?!\\p{L})`, 'u').test(heard), out = [];
  // Khống chế phải mồi trước thì câu nào bảo dùng nó cũng nói cả chiêu mồi.
  // Một chiêu đã giữ để ngắt thì không còn "mọi chiêu": nêu đúng chiêu gây sát thương nối tiếp.
  const next = kept && [then, ...followOf(coreOf(data), me)].find(k => k && k !== tool && k !== kept);
  const all = p.mute?.bites ? [`trúng thì dùng ${p.mute.key} câm lặng ngay để ${foe} không kịp trả đòn`, `trúng thì câm lặng ngay bằng ${p.mute.key}`, `trúng thì nối ${p.mute.key}`] : p.beat && !p.beat.foil ? [`trúng thì đánh hai đòn ${p.beat.key}, đòn sau chờ một nhịp`, `trúng thì đánh hai đòn ${p.beat.key} cách một nhịp`, `trúng thì đánh hai đòn ${p.beat.key}`] : p.main.spur ? [`trúng thì lao tới bằng ${then}, ${then} hồi lại ngay để lao thêm lần nữa`, `trúng thì lao tới bằng ${then} ngay`] : p.bleed && then ? [`trúng thì nối ${then} ngay`] : [kept ? next ? `trúng thì nối ${next}` : 'trúng thì đánh thường ngay' : 'trúng thì dồn mọi chiêu còn lại'], ends = (head, tail = all) => brief(...tail.map(x => `${head}${x}.`));
  // Chiêu dính lên mục tiêu rồi mới nổ thì câu nào bảo dùng chiêu chính cũng nói dùng nó trước.
  const shot = p.latch ? {...p.main, prime: p.latch} : p.main, act = (of, bare = false) => `${cast(shot, of)}${p.main.prime && !bare ? ` ${VERB[lock]}` : ''}`, wait = of => keep(shot, of), full = of => p.main.spur ? `${act(of)} rồi ${then}${then === of ? ' của bạn' : ''}` : act(of);
  // Chiêu lướt của mình đã có việc trong câu trước, hoặc bị địch chặn, thì không dặn dùng nó để né.
  // Đối thủ có chiêu cuối để thoát: trước trận nói rõ là lúc chưa có chiêu cuối, trong trận thì coi như có chiêu thoát.
  const stuck = `: ${none.replace('Trước', 'trước')}`;
  // Đánh xa mà chỉ có một chiêu để thoát thì không tốn chiêu đó vì một chiêu chỉ làm chậm hay câm lặng.
  const spare = x => poke && step && HURT[x.kind] && x.w < DEAR;
  const [top] = sharp.filter(x => x.w >= WORTH && !spare(x) && !(heard.includes(HURT[x.kind] ?? VERB[x.kind]))), free = step && step !== tool && !(exit?.key === step && !exit.lets.includes(top?.key)) && !net && !tied && !new RegExp(`(?<!\\p{L})${step}(?!\\p{L})`, 'u').test(heard), dodge = top?.dodge && !top.trap && free, snap = Boolean(top?.link && free), clear = late && stops && !wild ? ' khi không có lính chắn giữa' : stuck, after = still && p.trio?.back && !wild ? `, sau đó đánh thường và dùng ${full(top?.key)}: đủ ba đòn cho nội tại` : still ? `, sau đó dùng ${full(top?.key)}${clear}` : slip === top?.key ? `, sau đó dùng ${full(top?.key)}${p.spent ? `: ${foe} không còn chiêu lướt` : ''}` : ', sau đó phản công';
  // `apart`: chiêu mở đầu còn phải chờ một chiêu khác của địch, câu né không bảo ra chiêu ngay.
  const apart = Boolean(then && (block || slip && slip !== top?.key || hop || gone)), again = then && still && !apart;
  // Có chiêu chặn khống chế thì dùng đúng lúc địch ra chiêu; chiêu bay thẳng chỉ gây sát thương thì tung một chiêu lấy lượt lướt để né.
  const {flow, jab, parry} = p, stand = parry && (guards === true || guards === parry.vs) && parry.vs !== block && !told(parry.vs) && brief(`Dùng ${mine(parry.key, parry.vs)} khi ${parry.vs} của ${foe} sắp trúng bạn để chặn hiệu ứng ${VERB[parry.kind]}, sau đó dùng ${act(parry.vs)} phản công.`, `Dùng ${mine(parry.key, parry.vs)} khi ${parry.vs} của ${foe} sắp trúng bạn để chặn hiệu ứng ${VERB[parry.kind]}.`), slide = flow && !net && jab && jab !== block && !told(jab) && (!top || top.key === jab || HURT[top.kind]) && `Dùng ${mine(flow.spend, jab)} rồi lướt sang bên để né ${jab} của ${foe}: chiêu này bay thẳng.`;
  const safe = stand || slide || top && !told(top.key) && (top.zone ? zoneLine(top, foe) : top.wall ? wallLine(top, foe, wild) : top.veil ? brief(`Dùng ${mine(top.veil, top.key)} để né ${top.key} của ${foe}: chiêu này phải chọn được mục tiêu.`) : top.link ? linkLine(top, foe, snap && step) : dodge && p.hook === top.key && !wild ? brief(`Đứng sau lính để không trúng ${top.key} của ${foe}, giữ ${mine(step, top.key)} để né khi không còn lính chắn.`) : dodge ? top.swing ? brief(`Dùng ${step} để lùi khi ${foe} dùng ${top.key}${after}.`, `Dùng ${step} để lùi khi ${foe} dùng ${top.key}.`) : brief(`Dùng ${mine(step, top.key === step ? null : top.key)} để né ${top.key} của ${foe}${after}.`, `Dùng ${step} để né ${top.key} của ${foe}, sau đó phản công.`)
    : top.dodge ? heard && !(!taught && p.hook === top.key && !wild && !/sau lính/.test(heard)) ? null : top.stops && !wild ? brief(...[false, true].map(bare => `Đứng sau lính để không trúng ${top.key} của ${foe}${again ? `, bước ra dùng ${act(top.key, bare)} khi ${foe} vừa dùng xong` : ''}.`)) : brief(...still && p.trio?.back && !apart && !wild ? [...p.trio.link && free ? [`Khi ${foe} đã dùng ${top.key}, dùng ${full(top.key)} rồi ${mine(p.trio.link, top.key)} áp sát: ${tool} bay về đủ ba đòn nội tại.`] : [], `Giữ khoảng cách tới khi ${foe} đã dùng ${top.key}${after}.`] : [], `Giữ khoảng cách tới khi ${foe} đã dùng ${top.key}${apart ? '' : `, sau đó dùng ${act(top.key)}`}${again ? clear : ''}.`, ...late && again ? [clear, clear.replace(' giữa', '')].map(c => `Chờ ${foe} dùng ${top.key} rồi mới lại gần, dùng ${act(top.key)}${c}.`) : [], `Giữ khoảng cách tới khi ${foe} đã dùng ${top.key}${apart ? '' : `, sau đó dùng ${act(top.key, true)}`}${again ? clear : ''}.`) : `Chỉ giao tranh khi ${foe} đã dùng ${top.key}: chiêu này ${HURT[top.kind] ?? VERB[top.kind]}, không né được.`);
  if (p.load) {
    const main = loadLines({...p, still, load: {...p.load, slip: p.load.slip ?? (live && later ? 'R' : null)}}, foe, {wild, live, told}), risk = top && ![block, gone, p.load.comes, p.load.slip].includes(top.key) && !told(top.key) && (top.zone ? zoneLine(top, foe) : top.stops && !wild ? `Đứng sau lính để không trúng ${top.key} của ${foe}.` : top.dodge ? `Đứng ngoài tầm ${top.key} của ${foe} tới khi chiêu này đã dùng.` : top.link ? linkLine(top, foe) : `Chỉ tiến lên khi ${foe} đã dùng ${top.key}: chiêu này ${HURT[top.kind] ?? VERB[top.kind]}, không né được.`);
    return [main[0], risk && (top.w > 0.6 || !main[1]) ? risk : main[1]].filter(Boolean);
  }
  if (p.stream) return streamLines(fled ? {...p, stream: {...p.stream, comes: null}} : p, foe, {wild, live, told});
  if (p.main.back) return backLines(p, foe, {wild, live, told});
  // Đánh xa mà bị áp sát thì chịu luôn chiêu khống chế nối theo: chiêu áp sát là chiêu phải tránh trước mọi chiêu khác.
  // Chiêu đó phải bắn trúng mới áp sát được thì né được: dành chiêu lướt của mình cho đúng lúc ấy.
  if (p.charge && !told(p.charge.key)) return [free && p.charge.miss ? brief(`Giữ ${mine(step, p.charge.key)} để né ${p.charge.key} của ${foe}: trúng chiêu này là bị áp sát rồi ${VERB[p.charge.kind]} ngay bằng ${p.charge.then}.`) : brief(`Giữ khoảng cách khi ${foe} còn ${p.charge.key}: chiêu này áp sát rồi ${VERB[p.charge.kind]} ngay bằng ${p.charge.then}.`)];
  // `leap`: chiêu lướt của mình dùng để áp sát người đánh xa thì không còn để né.
  const leap = Boolean(slip && slip !== top?.key && far && step), hush = Boolean(p.mute && slip && top?.key === slip && !stand && !slide), escape = slip && (slip !== top?.key || !safe || hush) && slip !== block && !told(slip) ? poke && p.near ? chaseLine(p.chase, foe, slip, act(slip)) : p.latch && p.brisk && !wild ? openShot(p, foe, slip, heard) : poke && dive && !net && !wild ? `Khi ${foe} đã dùng ${slip}, dùng ${mine(dive, slip)} áp sát rồi nối tiếp bằng ${act(slip)}${p.spent ? `: ${foe} không còn chiêu thoát` : ''}.` : p.again && !run && !hide ? `Khi ${foe} dùng ${slip} để thoát, dùng lượt ${tool} thứ hai${tool === slip ? ' của bạn' : ''} bắt lại.` : p.mute ? `Dùng ${mine(p.mute.key, slip)} câm lặng ${foe} trước rồi mới dùng ${wait(slip)}: ${foe} không dùng được ${slip} để né.` : leap ? `Chờ ${foe} dùng ${slip}, sau đó dùng ${mine(step, slip)} áp sát rồi dùng ${mine(step === tool && then ? then : tool, slip)}.` : p.long ? `Chờ ${slip} của ${foe} hết tác dụng rồi mới dùng ${wait(slip)}: đang chạy nhanh thì ${foe} dễ tránh.` : `Chờ ${foe} dùng ${slip} rồi mới dùng ${wait(slip)}: ${then ? `chiêu này giúp ${foe} né` : hide ? `${foe} tàng hình để tránh chiêu này` : `${foe} ${run ? 'chạy' : 'lướt'} được ra khỏi chiêu này`}.`
    : hop && p.mute && !told(hop) ? `Dùng ${mine(p.mute.key, hop)} câm lặng ${foe} trước rồi mới dùng ${wait(hop)}: ${foe} không dùng được ${hop} để lướt đi.` : hop && !wild && !told(hop) && !heard.includes('lính') ? `Dùng ${act()} khi quanh ${foe} còn ít lính: ${foe} dùng ${hop} lướt qua lính để né.` : gone && !told(gone) ? `Chờ ${foe} dùng ${gone} rồi mới dùng ${wait(gone)}: chiêu này giúp ${foe} né mọi chiêu.` : null;
  if (p.lob && !wild) return lobLines(p, foe, {heard, told, safe, duo: ['dragon', 'support'].includes(lane), trade: taught || !heard ? said => tradeLine(p, foe, said, told) : null});
  if (block && !told(block)) out.push(`Chờ ${foe} dùng ${block} rồi mới dùng ${wait(block)}: chiêu này chặn ${wall ? 'mọi đạn bay tới' : lock ? `được ${VERB[lock]}` : 'được một chiêu'}.`);
  else if (first) out.push(`Nội tại của ${foe} chặn khống chế đầu tiên: ${tool} trúng lần đầu chỉ phá nội tại, chưa ${VERB[lock]} được.`);
  if (net && flow) out.push(net === 'P' ? `Chỉ áp sát khi ${foe} đã dùng nội tại: nội tại này chặn mọi lượt lướt của bạn và làm hoảng sợ.` : `Chỉ áp sát khi ${foe} đã dùng ${net}: chiêu này chặn mọi lượt lướt của bạn.`);
  else if (net) out.push(net === 'P' ? `Chờ ${foe} dùng nội tại rồi mới dùng ${step ?? rush}: nội tại này chặn chiêu lướt và làm hoảng sợ.` : `Không dùng ${mine(step ?? rush, net)} khi ${foe} còn ${net}: chiêu này chặn mọi chiêu lướt ở gần.`);
  if (plate && !told(plate)) out.push(p.plateHit ? `Lùi lại khi ${foe} dùng ${plate} để cường hóa đòn đánh.` : `Lùi lại khi ${foe} dùng ${plate}: chiêu này tăng nhiều giáp trong vài giây.`);
  // Chiêu làm chậm rồi lùi dành cho lúc đối thủ lao tới, nên không dặn thêm việc né bằng chính chiêu đó.
  const hold = !fled && poke && p.kick && !net && !told(p.kick.vs) && !new RegExp(`(?<!\\p{L})${p.kick.key}(?!\\p{L})(?! của \\p{Lu})`, 'u').test(heard.replace(KICKS, '').replace(/\p{Lu}[\p{L}']*(?: đã| vừa)? (?:dùng|còn) [QWER](?!\p{L})/gu, '')) && brief(...p.kick.pinned ? [`Đứng ngoài tầm ${p.kick.vs} của ${foe}: chiêu này ${VERB[p.kick.pinned]} ngay, hết hiệu ứng mới dùng ${mine(p.kick.key, p.kick.vs)} lùi lại được.`] : p.kick.far ? [`Giữ ${mine(p.kick.key, p.kick.vs)} tới khi ${foe} dùng ${p.kick.vs} áp sát: lùi lại rồi đánh thường ngay, đòn này bắn xa gấp đôi.`] : [], `Giữ ${mine(p.kick.key, p.kick.vs)} tới khi ${foe} dùng ${p.kick.vs} áp sát: chiêu này làm chậm rồi đưa bạn lùi lại, sau đó dùng ${act(p.kick.vs)}.`, `Giữ ${mine(p.kick.key, p.kick.vs)} tới khi ${foe} dùng ${p.kick.vs} áp sát: chiêu này làm chậm rồi đưa bạn lùi lại.`);
  const hooked = dodge && p.hook === top.key && !wild;
  // Câm lặng trước thì chính chiêu đó cũng không dùng được, nên không còn phải chờ.
  const guard = !(hush && escape) && !(hold && !hooked && (dodge || snap || p.kick.pinned && top?.key === p.kick.vs) && step === p.kick.key && !top?.veil) && safe && (stand || slide || !(leap && (dodge || snap)) && net !== top.key) ? safe : null;
  out.push(...(top?.w > 1 || hooked ? [guard, !hooked && hold || escape] : [hold || escape, guard]).filter(Boolean));
  if (p.spurs && out.length < 2 && !told(p.spurs.by) && !told(p.spurs.go)) out.push(spurred(foe, p.spurs));
  if (!wild && (!out.length || out.length < 2 && plate) && !heard) out.unshift(p.trio?.back && p.trio.link && still && !net ? brief(`${none}: dùng ${tool} rồi ${p.trio.link} áp sát, ${tool} bay về trúng thêm là đủ ba đòn kích hoạt nội tại.`, `${none}: dùng ${tool} rồi ${p.trio.link} áp sát, ${tool} bay về là đủ ba đòn cho nội tại.`) : far && step && step !== tool ? `${foe} đánh xa: dùng ${step} áp sát khi ${foe} tiến lên ăn lính, sau đó dùng ${act()}.` : still && late ? brief(`${none}: dùng ${act()} khi không có lính chắn giữa, trúng thì nối ${then} ngay${kill ? `, từ cấp 5 thêm ${kill}` : ''}.`, `${none}: dùng ${act()} khi không có lính chắn giữa, trúng thì nối ${then} ngay.`) : still && then ? ends(`${none}: dùng ${act()} khi ${stops ? 'không có lính chắn giữa' : `${foe} tiến lên ăn lính`}, `, kill ? p.main.spur ? [`trúng thì lao tới bằng ${then}, từ cấp 5 thêm ${kill} để kết liễu`, `trúng thì nối ${then}, từ cấp 5 thêm ${kill}`] : [`từ cấp 5 nối tiếp bằng ${kill} để kết liễu`] : all) : still ? p.trio?.link ? `${none}: dùng ${tool}, ${p.trio.link} rồi lượt hai của ${tool}, đủ ba đòn để kích hoạt nội tại.` : `${none}: dùng ${act()}${p.spray && !losing ? ` rồi xả ${p.spray}` : ''} mỗi khi ${foe} tiến lên ăn lính${losing ? ' rồi lùi lại' : ''}.` : `Dùng ${then ?? tool} khi ${foe} đứng lại kết liễu lính.`);
  if (p.trio && !p.trio.back && still && !wild && !heard && out.length < 2 && !/nội tại/.test(out[0] ?? '')) out.push(`${tool} trúng ${foe} thì ${p.trio.link && !new RegExp(`(?<!\\p{L})${p.trio.link}(?!\\p{L})`, 'u').test(out.join(' ')) ? `dùng ${p.trio.link} rồi` : 'đánh thường rồi dùng'} lượt hai của ${tool}: đủ ba đòn để kích hoạt nội tại.`);
  // Chiêu cuối hạ được người không có đường thoát: cấp 5 là lúc kèo đấu đổi chiều.
  if (kill && !wild && (out.length === 1 || late && !out.length && heard) && !/cấp 5/.test(out[0] ?? heard)) out.push(`Từ cấp 5, ${tool} trúng ${foe} thì dùng ${late || p.main.spur ? `${then} rồi ${kill}` : kill} để kết liễu${/không có chiêu thoát/.test(out[0] ?? '') ? '' : `: ${none}`}.`);
  // Đối thủ không có đường thoát thì luôn nói, vì chiêu mở đầu trúng là dồn được cả bộ.
  // Nội tại chặn khống chế đầu tiên thì lượt dồn chiêu là lượt sau đó.
  // Câu dạy riêng đã nói dùng chiêu mở đầu lúc nào thì thôi; chưa nói tới thì vẫn phải có câu này.
  if (then && still && !block && (out.length === 1 || taught && heard && !out.length) && !/không có chiêu thoát|bước ra/.test(out[0] ?? '') && !told(tool) && !(taught && new RegExp(`(?:dùng|giữ) ${tool}(?![\\p{L}'])`, 'iu').test(heard.replaceAll(`${foe} dùng`, '').replaceAll(`${foe} đã dùng`, '')))) out.push(ends(`${first ? `Nội tại của ${foe} đã mất thì` : `${none}:`} dùng ${act()} khi ${stops ? wild ? 'không có gì chắn giữa' : 'không có lính chắn giữa' : `${foe} đứng yên`}, `, late ? [`trúng thì nối ${then} ngay`] : all));
  // Khống chế phải tích đủ đòn: một mình ở đường thì tự đánh cho đủ.
  if (p.main.tally && !wild && out.length < 2 && !MINE.test(out.join(' '))) out.push(`${p.ducks && !told(p.ducks) ? `Chờ ${foe} dùng ${p.ducks} và hết né đòn rồi mới dùng ${wait(p.ducks)}` : `Dùng ${act()}`} lên ${foe}${stops ? ' khi không có lính chắn giữa' : ''}, đánh thường thêm ${more(p.main.tally)} đòn để ${VERB[tallyOf(coreOf(data), me).kind]}.`);
  // Cấu rỉa từ xa, hoặc lướt được sau mỗi chiêu, thì không phải đợi thời điểm, nên người không có đường thoát luôn được nhắc.
  if ((poke || stand || slide) && still && !wild && !block && !first && out.length < 2 && !/không có chiêu thoát/.test(out[0] ?? '') && !told(tool)) out.push(`${none}: dùng ${act()}${p.spray && !losing ? ` rồi xả ${p.spray}` : ''} mỗi khi ${p.screen ? 'không có lính chắn giữa' : `${foe} tiến lên ăn lính`}${losing ? p.screen ? ', sau đó lùi lại' : ' rồi lùi lại' : ''}.`);
  // Người gần như không gây sát thương: áp sát chỉ có ích khi nối được khống chế.
  if (chain && !wild && !out.some(l => MINE.test(l))) out.splice(1, 1, `Dùng ${chain.go} áp sát ${foe}, nối ${chain.then} ngay khi ${foe} tiến lên ăn lính.`);
  if (p.vital && !wild && (!heard || taught) && !/điểm yếu/.test([heard, ...out].join(' '))) {
    const {go, ult, count, foil} = p.vital;
    const vitals = ult && count > 1 ? `Từ cấp 5, dùng ${ult} lên ${foe}, lướt ${go} đánh lần lượt ${COUNT[count]} điểm yếu.` : `Dùng ${go} tới phía có điểm yếu của ${foe}, rồi lùi lại.`;
    // Keep the matchup-specific warning as the first line, not a second competing movement command.
    if (foil) out.splice(0, out.length, `Chờ ${foe} dùng ${foil.key} và hết ${foil.kind === 'blind' ? 'mù' : 'né đòn'} rồi mới đánh điểm yếu bằng ${go}.`);
    else if (p.drips) out.splice(0, out.length, p.parry ? `Dùng ${p.parry.key} chặn ${p.parry.vs} của ${foe}, trao đổi ngắn rồi lùi để tránh cộng dồn chảy máu.` : `Trao đổi ngắn rồi lùi khỏi ${foe} trước khi đủ cộng dồn chảy máu.`);
    else if (out.length >= 2) out.pop();
    out.push(vitals);
  }
  const trade = !wild && (!heard || taught) && out.length < 2 && tradeLine(p, foe, [heard, ...out].join(' ').trim(), told);
  // Câu chung "dùng chiêu này lúc địch ăn lính" nhường chỗ cho câu nói rõ cách dùng chính chiêu đó.
  if (trade) out.splice(/đứng lại kết liễu lính/.test(out[0] ?? '') && p.beat?.key === then ? 0 : out.length, 1, trade);
  // Chiêu áp sát đẩy mục tiêu ra xa thì không bao giờ nhắc một mình.
  return out.slice(0, 2).map(l => chain?.shove && l.endsWith(`dùng ${chain.go}.`) ? brief(l.replace(/\.$/, ` áp sát, nối ${chain.then} ngay.`), l) : l);
}

/** Chiêu chính bay thẳng, hồi nhanh, lính chắn được thì cứ bắn mỗi khi trống; chiêu dính hồi lâu hơn thì để dành cho lúc đối thủ vừa hết chiêu lướt. */
function openShot({main, latch, run, hide, chase}, foe, slip, heard) {
  // Còn chiêu lướt khác thì phải chờ cả chiêu đó.
  const gone = [slip, ...chase.more], clash = gone.find(k => [main.key, latch].includes(k)), all = join(gone), pair = cast({key: main.key, prime: latch}, clash), said = new RegExp(`(?<!\\p{L})${main.key}(?![\\p{L}'])(?! của \\p{Lu})`, 'u').test(heard.replace(/\p{Lu}[\p{L}']*(?: đã| vừa)? (?:dùng|còn) [QWER](?!\p{L})/gu, '')), free = `Dùng ${mine(main.key, clash)} mỗi khi không có lính chắn giữa`;
  // Chạy nhanh hay tàng hình kéo dài vài giây: lúc vừa dùng là lúc khó trúng nhất, phải chờ hết.
  if (run || hide) return said ? `Chỉ dùng ${pair} khi ${slip} của ${foe} đã hết: chiêu này giúp ${foe} ${hide ? 'tàng hình' : 'chạy rất nhanh'}.` : `${free}, để dành ${latch} tới khi ${slip} của ${foe} đã hết.`;
  return said ? `Khi ${foe} vừa dùng ${all}, dùng ${pair}: lúc đó ${foe} khó né nhất.` : brief(`${free}, khi ${foe} vừa dùng ${all} thì dùng ${pair}.`, ...[free, free.replace('mỗi khi', 'khi')].map(x => `${x}, để dành ${mine(latch, clash)} cho lúc ${foe} vừa dùng ${all}.`));
}
/** Người đánh gần có chiêu ném làm chậm hồi rất nhanh (`lob`): cấu rỉa bằng nó cả buổi đi đường nên không phải đợi đối thủ hết chiêu lướt, chỉ phải tránh lính chắn và chiêu chặn. `brace`: chiêu bật quanh mình để hồi lại sát thương vừa chịu, `soak`: khống chế mà nội tại của mình chặn được. */
function lobLines({lob, brace, soak, block, wall, slip}, foe, {heard, told, safe, duo, trade}) {
  const [q, w] = [lob.key, brace].map(k => mine(k, block)), none = !new RegExp(`(?<!\\p{L})${lob.key}(?! của \\p{Lu}|[\\p{L}'])`, 'u').test(heard.replace(/\p{Lu}[\p{L}']*(?: đã| vừa)? (?:dùng|còn) [QWER](?!\p{L})/gu, '')), heals = 'hồi lại một phần sát thương vừa chịu', out = [];
  if (block && !told(block)) out.push(`Chờ ${foe} dùng ${block} rồi mới dùng ${q}: chiêu này chặn ${wall ? 'mọi đạn bay tới' : 'được một chiêu'}.`);
  else if (soak && !/nội tại/i.test(heard) && !(soak.key && told(soak.key))) out.push(brief(`Nội tại chặn được ${soak.key ?? 'khống chế đầu tiên'} của ${foe}: tiến lên khi còn nội tại, giữ khoảng cách khi đã mất.`));
  else if (safe) out.push(safe);
  else if (slip && !told(slip)) out.push(`${lob.key}${lob.key === slip ? ' của bạn' : ''} dễ trúng nhất ngay khi ${foe} vừa dùng ${slip}: lúc đó ${foe} không còn chiêu lướt để né.`);
  const free = none && !(block && !told(block));
  if (free) out.push(brace ? brief(`Dùng ${q} khi không có lính chắn giữa, bật ${w} khi ${foe} áp sát để ${heals}.`, `Dùng ${q} khi không có lính chắn giữa, bật ${w} khi ${foe} áp sát.`) : brief(`Dùng ${q} từ xa mỗi khi không có lính chắn giữa: chiêu này hồi nhanh${lob.heals ? ', trúng thì hồi máu' : ''} và làm chậm ${foe}.`, `Dùng ${q} từ xa mỗi khi không có lính chắn giữa: chiêu này hồi nhanh.`));
  else if (brace) out.push(`Bật ${w} khi ${foe} áp sát: hết giờ, chiêu này ${heals}.`);
  const more = trade && out.length < 2 && trade([heard, ...out].join(' ').trim());
  // Đường hai người chỉ lấy câu đầu cho mỗi đối thủ: đó phải là câu nói dùng chiêu nào.
  return [...duo && free ? out.reverse() : out, ...more ? [more] : []].slice(0, 2);
}
/** Đường hai người của tướng mở giao tranh: địch lao vào đồng đội mà đội không mạnh hơn thì giữ chiêu để đẩy ra, còn lại thì nói bắt ai, lúc nào. Mỗi chiêu chỉ giao một việc. */
function openerLines(data, draft, {even, heard}) {
  const p = botPlan(coreOf(data), draft);
  if (!p) return null;
  const {go, then, kind, shove, prey, mate, still, slips, guard, stop, rush} = p, who = mate ?? 'đồng đội', slip = slips.find(x => x.who === prey), told = x => heard.includes(`${x.key} của ${x.who}`) || heard.includes(`${x.who} dùng ${x.key}`), into = of => `dùng ${mine(go, of)} áp sát ${prey}, nối ${mine(then, of)} ngay`;
  if (rush && even) {
    const seen = rush.pull ? `${rush.who} kéo được ${who} bằng ${rush.key}` : `${rush.who} dùng ${rush.key} lao vào ${who}`, [key, act] = shove ? [go, `đẩy ${rush.who} ra xa`] : [then, `${VERB[kind]} ${rush.who}`];
    return [`Khi ${seen}, ${`dùng ${mine(key, rush.key)} ${act}`} ngay.`, brief(`Chưa mở giao tranh khi ${rush.who} còn ${rush.key}: ${who} cần ${key} của bạn để thoát.`)];
  }
  const block = stop && !told(stop) ? stop.kind === 'ground' ? `Chờ ${stop.who} dùng ${stop.key} rồi mới dùng ${mine(go, stop.key)} áp sát ${prey}: chiêu này chặn mọi chiêu lướt ở gần.` : brief(`Chờ ${stop.who} dùng ${stop.key} rồi mới ${into(stop.key)}: chiêu này ${VERB[stop.kind]} được bạn giữa đường.`, `Chờ ${stop.who} dùng ${stop.key} rồi mới ${into(stop.key)}.`)
    : null, veil = guard && !told(guard) ? brief(`Chờ ${guard.who} dùng ${guard.key} rồi mới ${into(guard.key)}: chiêu này chặn khống chế.`, `Chờ ${guard.who} dùng ${guard.key} rồi mới ${into(guard.key)}.`) : null;
  const flee = slip && brief(...!spentOf(coreOf(data), prey, slip.key) ? [] : [`Chờ ${prey} dùng ${slip.key} rồi mới ${into(slip.key)}: ${prey} không còn chiêu để thoát khi hết khống chế.`], `Chờ ${prey} dùng ${slip.key} rồi mới ${into(slip.key)}.`), free = still && brief(`${prey} không có chiêu thoát: ${into()} khi ${prey} tiến lên.`);
  // Câu thứ hai không dạy lại cách nối chiêu: nó nói vì sao nhắm người này, hoặc lúc nào mới bắt được người kia.
  const other = slips.find(x => x.who !== prey), why = still ? `Nhắm ${prey} trước: tướng này không có chiêu thoát.` : slip && `Chỉ bắt ${prey} khi ${prey} đã dùng ${slip.key}: còn chiêu này thì ${prey} thoát ngay khi hết khống chế.`;
  const lead = veil ?? block ?? flee ?? free, first = lead ? [lead, other ? `Chỉ bắt ${other.who} khi ${other.who} đã dùng ${other.key}.` : lead === veil || lead === block ? why : null].filter(Boolean) : [];
  if (!first.length) first.push(`${into()[0].toUpperCase()}${into().slice(1)} khi ${prey} tiến lên trước lính.`);
  return first.length < 2 && shove ? [...first, `Dùng ${go} mà không nối ${then} thì ${prey} bị đẩy ra xa ${who}: chỉ làm vậy để giữ khoảng cách.`] : first;
}
/** Ở đường, khống chế tầm gần của tướng có chiêu móc đã để dành cho người sẽ lao vào đồng đội. */
export const holds = (data, draft) => Boolean(own(data, draft.me) && hookPlan(coreOf(data), draft)?.rush);
/** Phần đi đường đã dặn cùng đồng đội đánh cho đủ đòn. */
export const tallied = (data, draft) => Boolean(own(data, draft.me) && tallyPlan(coreOf(data), draft));
/** Đường hai người của tướng có chiêu móc: kéo ai, chờ gì, và khống chế tầm gần để nối sau khi kéo hay để dành cho người sẽ lao vào đồng đội. Mỗi chiêu chỉ giao một việc. */
function hookLines(data, draft, {even, heard}) {
  const p = hookPlan(coreOf(data), draft);
  if (!p) return null;
  const {key, then, prey, other, guard, rush, mate} = p, who = mate ?? 'đồng đội', kept = Boolean(rush && then), told = x => heard.includes(`${x.key} của ${x.who}`) || heard.includes(`${x.who} dùng ${x.key}`), next = of => kept || !then ? '' : ` rồi ${VERB[then.kind]} ngay bằng ${mine(then.key, of)}`, bars = wall => `chiêu này chặn ${wall ? 'mọi đạn bay tới' : 'khống chế'}`, clear = 'khi không có lính chắn giữa';
  const pull = guard && !told(guard) ? brief(`Chờ ${guard.who} dùng ${guard.key} rồi mới dùng ${mine(key, guard.key)} kéo ${prey.who}${next(guard.key)}: ${bars(guard.wall)}.`, `Chờ ${guard.who} dùng ${guard.key} rồi mới dùng ${mine(key, guard.key)} kéo ${prey.who}: ${bars(guard.wall)}.`, `Chờ ${guard.who} dùng ${guard.key} rồi mới dùng ${mine(key, guard.key)} kéo ${prey.who}.`)
    : prey.slip ? brief(`Chờ ${prey.who} dùng ${prey.slip} rồi mới dùng ${mine(key, prey.slip)} kéo ${prey.who}${next(prey.slip)}, ${clear}.`, `Chờ ${prey.who} dùng ${prey.slip} rồi mới dùng ${mine(key, prey.slip)} kéo ${prey.who}${next(prey.slip)}.`)
    : brief(`${prey.still && !prey.later ? `${prey.who} không có chiêu thoát: d` : 'D'}ùng ${key} kéo ${prey.who} ${clear}${next(null)}.`, `Dùng ${key} kéo ${prey.who} ${clear}${next(null)}.`);
  const save = kept && (rush.pull ? brief(`Không kéo ${rush.who}: giữ ${mine(then.key, rush.key)} để ${VERB[then.kind]} khi ${rush.who} kéo trúng rồi áp sát ${who}.`) : brief(`Không kéo ${rush.who}: giữ ${mine(then.key, rush.key)} để ${VERB[then.kind]} khi ${rush.who} dùng ${rush.key} lao vào ${who}.`));
  // Chiêu chặn của chính người này đã có câu chờ ở trên thì thôi, không hạ xuống chiêu thoát.
  const rest = other && !rush && guard?.who !== other.who && (other.block ? `Chỉ kéo ${other.who} khi ${other.who} đã dùng ${other.block}: ${bars(other.wall)}.` : other.slip && `Chỉ kéo ${other.who} khi ${other.who} đã dùng ${other.slip}.`);
  return (even && save ? [save, pull] : [pull, save, rest]).filter(Boolean);
}
/** Chiêu mở đầu đã tính là một đòn nên chỉ còn phải đánh thêm phần còn lại. */
const more = hits => COUNT[hits - 1] ?? hits - 1;
/** Cách tích cho đủ đòn: cùng đồng đội dựa vào đòn đánh (`quick`) thì nêu tên người đó. */
const fillText = ({hits, kind, quick, mate}) => `cùng ${quick ? mate : 'đồng đội'} đánh ${quick ? '' : 'thường '}thêm ${more(hits)} đòn để ${VERB[kind]}`;
/** Đường hai người của tướng phải tích đủ đòn mới làm choáng: đặt đòn đầu lên ai, chắn chiêu nào cho đồng đội, và làm gì khi có người lao vào đồng đội. Yếu thế hoặc cân sức thì việc bảo vệ đứng trước. */
function tallyLines(data, draft, {even, heard}) {
  const p = tallyPlan(coreOf(data), draft);
  if (!p) return null;
  const {key, stops, prey, other, guard, parry, rush, leap, mate, net} = p, who = mate ?? 'đồng đội', fill = fillText(p), told = x => heard.includes(`${x.key} của ${x.who}`) || heard.includes(`${x.who} dùng ${x.key}`), clear = stops ? ' khi không có lính chắn giữa' : '', bars = x => x.foil ? 'chiêu này né mọi đòn đánh' : `chiêu này chặn ${x.wall ? 'mọi đạn bay tới' : 'khống chế'}`;
  const wait = x => `Chờ ${x.who} dùng ${x.key}${x.foil ? ' và hết né đòn' : ''} rồi mới dùng ${mine(key, x.key)} lên ${prey.who}`, bar = guard && !told(guard) ? guard : null, slip = !bar && prey.slip && {who: prey.who, key: prey.slip};
  const hit = bar ? brief(...bar.foil ? [`${wait(bar)}, ${fill}.`] : [], `${wait(bar)}, ${fill}: ${bars(bar)}.`, `${wait(bar)}: ${bars(bar)}.`) : slip ? brief(`${wait(slip)}${clear}, ${fill}.`, `${wait(slip)}, ${fill}.`) : brief(...prey.still && !prey.later ? [`${prey.who} không có chiêu thoát: dùng ${key}${clear}, ${fill}.`, `${prey.who} không có chiêu thoát: dùng ${key}, ${fill}.`] : [], `Dùng ${key} lên ${prey.who}${clear}, ${fill}.`, `Dùng ${key} lên ${prey.who}, ${fill}.`);
  const shield = parry && !told({who: parry.who, key: parry.vs}) ? `Đứng trước ${who}, giữ ${mine(parry.key, parry.vs)} để chặn ${parry.vs} của ${parry.who}: ${parry.pull ? `${who} bị kéo đi thì rất dễ bị hạ gục` : parry.kind ? `chiêu này ${HURT[parry.kind] ?? VERB[parry.kind]}` : 'chiêu này gây nhiều sát thương'}.` : null;
  const save = rush && leap && !rush.pull && !told(rush) ? net ? brief(`Đứng sẵn cạnh ${who}: ${net} của ${rush.who} chặn chiêu lướt, ${leap} của bạn dễ không tới kịp khi ${rush.who} lao vào.`, `Đứng sẵn cạnh ${who}: ${net} của ${rush.who} chặn chiêu lướt tới của bạn.`) : brief(`Khi ${rush.who} dùng ${rush.key} lao vào ${who}, dùng ${mine(leap, rush.key)} tới cạnh ${who} rồi cùng đánh ${rush.who} để ${VERB[p.kind]}.`, `Khi ${rush.who} dùng ${rush.key} lao vào ${who}, dùng ${mine(leap, rush.key)} tới cạnh ${who} ngay.`) : null;
  const care = save && !parry?.pull ? [save, shield] : [shield, save], rest = other && guard?.who !== other.who && (other.block ? `Chỉ dùng ${mine(key, other.block)} lên ${other.who} khi ${other.who} đã dùng ${other.block}${other.foil ? ' và hết né đòn' : ''}: ${bars(other)}.` : other.slip && !told({who: other.who, key: other.slip}) && `Chỉ dùng ${mine(key, other.slip)} lên ${other.who} khi ${other.who} đã dùng ${other.slip}.`);
  return (even ? [care[0], hit, care[1], rest] : [hit, care[0], ...rest ? [rest] : [care[1]]]).filter(Boolean);
}
/** Đường hai người: người có chiêu nguy hiểm nhất được nói trước, sau đó tới người còn lại nếu có điều khác đáng nói. */
export function duoLines(data, draft, across, said = {}) {
  const lines = own(data, draft.me) ? duoPlan(data, draft, across, said) : null;
  if (!lines) return null;
  const core = coreOf(data), [x] = across.filter(n => known(core, n)).map(who => ({who, tally: tallyOf(core, who)})).filter(x => x.tally);
  // Gặp tướng làm choáng bằng cách tích đòn: trúng đòn đầu là lúc phải lùi.
  if (!x || [said.heard, ...lines].join(' ').includes(`${x.tally.key} của ${x.who}`)) return lines;
  return [...lines.slice(0, 2), `Trúng ${x.tally.key} của ${x.who} thì lùi lại ngay: chịu thêm ${more(x.tally.hits)} đòn nữa là bị ${VERB[x.tally.kind].replace('làm ', '')}.`];
}
function duoPlan(data, draft, across, {losing = false, even = losing, heard = ''} = {}) {
  const {me, lane} = draft, open = openerLines(data, draft, {even, heard}) ?? hookLines(data, draft, {even, heard}) ?? tallyLines(data, draft, {even, heard}) ?? pinchLines(data, draft, heard);
  if (open) return open;
  const {rush = null, spread = null, ...hold} = shieldLane(coreOf(data), draft) ?? {}, ward = hold.mate ?? 'đồng đội';
  const heat = n => { const p = lanePlan(coreOf(data), me, n, lane); return (p?.sharp[0]?.w ?? 0) + (p?.still ? 0.2 : 0); }, out = [];
  for (const n of [...across].sort((a, b) => heat(b) - heat(a))) { const l = laneLines(data, {me, lane}, n, {losing, heard: [heard, ...out].join(' ').trim()}); if (l?.length) out.push(l[0]); }
  // Câu của người thứ nhất chỉ dặn né, người thứ hai thì vì thế không còn gì để nói: vẫn phải có một câu nói dùng chiêu nào của mình lên ai.
  if (out.length === 1 && !MINE.test(out[0])) { const [l] = across.filter(n => !out[0].includes(n)).flatMap(n => laneLines(data, {me, lane}, n, {losing}) ?? []).filter(l => MINE.test(l)); if (l) out.push(l); }
  // Cùng một câu cho cả hai đối thủ thì gộp lại. Hỗ trợ địch không ăn lính.
  const [a, b] = out, still = l => l?.match(/^(?:Trước cấp 5, )?(.+) không có chiêu thoát: (dùng [QWE](?: rồi (?:xả )?[QWE])? mỗi khi )(.+) (tiến lên ăn lính|lính chắn giữa)(.*)$/), [x, y] = [still(a), still(b)], main = draft.enemies.dragon;
  if (x && y) { const [one, two] = x[1] === main ? [x, y] : [y, x]; const head = `${[one, two].some(x => x[0].startsWith('Trước')) ? 'Trước cấp 5, ' : ''}${one[1]} và ${two[1]} đều không có chiêu thoát: ${one[2]}${one[3]} ${one[4]}`; out.splice(0, 2, brief(`${head}${one[5]}`, `${head}.`)); }
  const [one, two] = [a, b].map(l => l && [...l.matchAll(KICKS)][0]);
  if (one && two && one[1] === two[1]) { const head = `Giữ ${[one[3], two[3]].includes(one[1]) ? `${one[1]} của bạn` : one[1]} tới khi ${one[2]} dùng ${one[3]} hoặc ${two[2]} dùng ${two[3]} áp sát`; out.splice(0, 2, brief(`${head}: ${a.slice(one[0].length)}`, `${head}: ${a.slice(one[0].length).split(', ')[0].replace(/\.$/, '')}.`, `${head}.`)); }
  // Một người chắn được đạn cho cả đường, người kia không có chiêu thoát: gộp thành một câu, vì cả hai nói về cùng một chiêu của mình.
  const bars = l => l?.match(/^Chờ (.+) dùng ([QWE]) rồi mới dùng ([QWE](?: và [QWE])?(?: của bạn)?): chiêu này chặn mọi đạn bay tới\.$/), [wall, easy] = bars(a) && y ? [bars(a), y] : bars(b) && x ? [bars(b), x] : [];
  if (wall) out.splice(0, 2, brief(`Chờ ${wall[1]} dùng ${wall[2]} rồi mới dùng ${wall[3]} vào ${easy[1]}: chiêu này chặn mọi đạn bay tới, ${easy[1]} không có chiêu thoát.`, `Chờ ${wall[1]} dùng ${wall[2]} rồi mới dùng ${wall[3]} vào ${easy[1]}: chiêu này chặn mọi đạn bay tới.`));
  // Hỗ trợ đánh xa có khống chế cứng: ai lao vào xạ thủ thì khống chế người đó. Không có ai lao vào thì nói chiêu lan trúng cả hai.
  if (rush) out.splice(1, 1, brief(`Khi ${rush.pull ? `${rush.who} kéo được ${ward} bằng ${rush.key}` : `${rush.who} dùng ${rush.key} lao vào ${ward}`}, dùng ${cast(hold, rush.key)} ${VERB[hold.kind]} ${rush.who} ngay.`));
  else if (spread && out.length) out.splice(1, 1, `Khi ${join(spread.on)} đứng gần nhau, dùng ${spread.key} lên một người: chiêu này lan sang người còn lại.`);
  return out.length ? out.map(l => draft.enemies.support ? l.replace(`${draft.enemies.support} tiến lên ăn lính`, `${draft.enemies.support} tiến lên`) : l) : null;
}
/** Từ cấp 5, chiêu cuối khống chế bắn từ xa ở đường mình: nhắm ai, chờ chiêu gì, ai nối tiếp. */
export function bowLine(data, draft, heard = '') {
  const p = own(data, draft.me) ? bowPlan(coreOf(data), draft, ['dragon', 'support'].includes(draft.lane) ? 'dragon' : draft.lane) : null;
  if (!p) return null;
  // Câu dạy riêng đã giao việc cho chiêu này thì thôi.
  if (new RegExp(`(?<!\\p{L})${p.key}(?!\\p{L})`, 'u').test(heard)) return null;
  const {key, kind, prey, slip, stop, mate} = p, act = `bắn ${key} ${VERB[kind]} ${prey}`, along = mate ? ` cùng ${mate}` : '';
  if (stop) return brief(`Từ cấp 5, chờ ${stop.who} dùng ${stop.key} rồi mới bắn ${mine(key, stop.key)} vào ${prey}: ${BLOCK[stop.kind]}.`);
  if (slip) return brief(`Từ cấp 5, ${act} khi ${prey} đã dùng ${slip}, sau đó dồn sát thương${along}.`, `Từ cấp 5, ${act} khi ${prey} đã dùng ${slip}.`);
  return `Từ cấp 5, ${act} rồi dồn sát thương${along}.`;
}
/** Chiêu cuối chỉ gây sát thương mà bay khắp bản đồ: không có đường nào khác đáng giúp thì để dành kết liễu đối thủ của mình lúc họ chạy về trụ. */
export function lanceLine(data, draft, heard) {
  const prey = own(data, draft.me) && !bowPlan(coreOf(data), draft) ? lanceOn(coreOf(data), draft) : null;
  return prey && !new RegExp(`(?<!\\p{L})${prey.key}(?!\\p{L})`, 'u').test(heard.replace(/\p{Lu}[\p{L}']*(?: đã| vừa)? (?:dùng|còn) [QWER](?!\p{L})|[QWER] của \p{Lu}[\p{L}']*/gu, '')) ? `Từ cấp 5, bắn ${prey.key} kết liễu ${prey.who} khi ${prey.who} thấp máu chạy về trụ: chiêu này bay xuyên qua lính.` : null;
}
/** Chiêu cuối đó đã dành để giúp đường khác thì không nối theo hỗ trợ nữa. */
export const lanced = (data, draft) => Boolean(own(data, draft.me) && lanceOf(coreOf(data), draft.me) && bowPlan(coreOf(data), draft));
/** Chiêu để rơi rìu phải bắt lại: bắt lúc nào, bỏ lúc nào. Ở chiều ngược lại thì nhắm chiêu vào chỗ rìu rơi. */
export function juggleLine(data, draft, across, heard = '') {
  if (!own(data, draft.me)) return null;
  const core = coreOf(data), p = jugglePlan(core, draft.me, across, x => heard.includes(`${x.key} của ${x.who}`) || new RegExp(`${x.who}[^.,]*(?<!\\p{L})${x.key}(?!\\p{L})`, 'u').test(heard)), bait = p ? null : baitPlan(core, draft.me, draft.lane, across);
  if (bait) return `Nhắm ${mine(bait.by, bait.key)} vào chỗ rìu của ${bait.who} sắp rơi: ${bait.who} phải tới đó để bắt.`;
  if (!p) return null;
  const {risk, fuel, key} = p;
  return risk?.trap ? `Nhìn chỗ rìu rơi trước khi bắt: ${risk.who} hay đặt bẫy ${risk.key} ngay ở đó.` : risk ? `Bỏ rìu của ${key} khi ${risk.who} còn ${risk.key}: địch cũng thấy chỗ rìu rơi và nhắm sẵn vào đó.` : brief(`Bắt rìu để đòn sau vẫn mang ${key}${fuel ? ` và ${fuel} hồi lại ngay` : ''}, bỏ rìu rơi sát ${join(across)}.`, `Bắt rìu để đòn sau vẫn mang ${key}${fuel ? ` và ${fuel} hồi lại ngay` : ''}, bỏ rìu rơi sát ${across[0]}.`);
}
/** Đối thủ cùng đường có chiêu cuối đưa về chỗ cũ và hồi máu: dồn hết chiêu khi họ còn chiêu đó là phí. Dữ kiện này đúng với mọi tướng nên tướng chưa làm trọn cũng dùng. */
export const undoLine = (data, across) => { const who = data.core && across.find(n => known(coreOf(data), n) && rewindOf(coreOf(data), n)); return who ? `Từ cấp 5, để lại một chiêu tới khi ${who} đã dùng ${rewindOf(coreOf(data), who)}: chiêu này hồi lại phần máu ${who} vừa mất.` : null; };
/** Đối thủ miễn khống chế khi dùng chiêu cuối: khống chế của mình để dành trước hoặc sau lúc đó. */
export const numbLine = (data, {me}, across, heard = '') => { const x = own(data, me) && !/miễn khống chế/.test(heard) && across.map(n => numbOf(coreOf(data), me, n)).find(Boolean); return x ? `Từ cấp 5, không dùng ${mine(x.key, x.vs)} lên ${x.who} khi ${x.who} dùng ${x.vs}: chiêu này miễn khống chế.` : null; };
/** Hỗ trợ của mình giữ chân được địch: bật chiêu tăng tốc độ đánh đúng lúc đó. */
export function rallyLine(data, draft) {
  const p = own(data, draft.me) ? rallyPlan(coreOf(data), draft) : null;
  return p && brief(`Khi ${p.who} ${VERB[p.kind]} được địch bằng ${p.key}, dùng ${mine(p.by, p.key)} tiến lên rồi đánh liên tục.`);
}
/** Đối thủ cùng đường có chiêu cuối bị ngắt khi trúng khống chế. */
export function stallLine(data, draft, across) {
  const p = own(data, draft.me) ? stallPlan(coreOf(data), draft.me, draft.lane, across) : null;
  return p && `Từ cấp 5, dùng ${p.by} ngắt ${p.key} của ${p.who} ${p.wall ? `khi ${p.who} đã dùng ${p.wall}: chiêu này chặn mọi đạn bay tới` : `ngay khi ${p.who} vừa dùng chiêu này`}.`;
}
/** Chiêu cuối tới được khắp bản đồ: giúp đường nào, bắn ai. */
export function reachLine(data, draft) {
  const p = own(data, draft.me) ? bowPlan(coreOf(data), draft) : null, jungler = draft.allies.jungle;
  return p && brief(`Từ cấp 5, khi ${jungler ?? 'rừng nhà'} gank ${REACH[p.to]}, bắn ${p.key} từ xa ${p.kind ? VERB[p.kind] : 'kết liễu'} ${p.prey}${p.still ? `: ${p.prey} không có chiêu thoát` : ''}.`, `Từ cấp 5, khi ${jungler ?? 'rừng nhà'} gank ${REACH[p.to]}, bắn ${p.key} từ xa ${p.kind ? VERB[p.kind] : 'kết liễu'} ${p.prey}.`);
}
const REACH = {baron: 'đường Baron', mid: 'đường giữa', dragon: 'đường Rồng'};

const BLOCK = {shield: 'chiêu này chặn khống chế', guard: 'chiêu này chặn khống chế', ground: 'chiêu này chặn mọi chiêu lướt ở gần', wall: 'chiêu này chặn mọi đạn bay tới'};
/** Gank bằng chiêu đặt dấu rồi lướt tới: chỉ tường chắn đạn và chiêu cấm lướt mới làm hỏng. */
const spurRaid = ({key, prime, prey, slip, stop, lead}) => {
  const go = other => `dùng ${prime === other ? `${prime} của bạn` : prime} lên ${prey} trước, trúng rồi mới lao tới bằng ${key === other ? `${key} của bạn` : key}`;
  if (stop && ['ground', 'wall'].includes(stop.kind)) return brief(`Khi gank, chờ ${stop.who} dùng ${stop.key}, sau đó ${go(stop.key)}: ${BLOCK[stop.kind]}.`, `Khi gank, chờ ${stop.who} dùng ${stop.key}, sau đó ${go(stop.key)}.`);
  if (lead) { const then = `bạn nối ${prime}, trúng rồi mới lao tới bằng ${key}.`; return brief(`Khi gank, để ${lead.who} dùng ${lead.key} lên ${prey} trước, ${then}`, `Khi gank, để ${lead.who} dùng ${lead.key} trước, ${then}`); }
  return slip ? brief(`Khi gank, ${go(null)}: ${prey} thoát bằng ${slip} thì lao tới lần nữa.`, `Khi gank, ${go(null)}.`) : brief(`Khi gank, ${go(null)}: ${key} hồi lại ngay nên khó chạy thoát.`, `Khi gank, ${go(null)}.`);
};
/** Gank bằng khống chế đánh dấu trước: dùng lên ai, chờ bao lâu rồi mới đánh. `lurk`: tới gần bằng tàng hình. */
const hexRaid = ({key, kind, zone, prey, slip, stop}, lurk) => {
  const wait = other => plant({key, kind, zone}, prey, other), near = lurk ? 'tàng hình tới gần, ' : '';
  if (stop) return brief(...wait(stop.key).flatMap(x => [`Khi gank, chờ ${stop.who} dùng ${stop.key} rồi mới ${x}: ${BLOCK[stop.kind]}.`, `Khi gank, chờ ${stop.who} dùng ${stop.key} rồi mới ${x}.`]));
  return slip ? brief(...wait(slip).map(x => `Khi gank, chờ ${prey} dùng ${slip} rồi mới ${x}.`)) : brief(...wait(null).map(x => `Khi gank, ${near}${x}.`));
};
/** Gank bằng vùng phải đặt trước rồi bước vào: đặt sau lưng mục tiêu vì đó là đường lùi, đồng đội giữ mục tiêu lại trong lúc chờ vùng hiện ra. */
const zoneRaid = ({key, kind, zone: {go}, prey, slip, stop, mate, lead}) => {
  const set = other => `đặt ${mine(key, other)} sau lưng ${prey}`, enter = `${go ? `dùng ${go} ` : ''}bước vào ${VERB[kind]}`;
  if (stop) return brief(`Khi gank, chờ ${stop.who} dùng ${stop.key} rồi mới ${set(stop.key)} và ${enter}: ${BLOCK[stop.kind]}.`, `Khi gank, chờ ${stop.who} dùng ${stop.key} rồi mới ${set(stop.key)}: ${BLOCK[stop.kind]}.`);
  if (lead) return brief(`Khi gank, ${set(lead.key)} trước, để ${lead.who} dùng ${lead.key} giữ lại, bạn ${enter}.`, `Khi gank, ${set(lead.key)} trước, để ${lead.who} dùng ${lead.key}, bạn ${enter}.`);
  if (slip) return brief(`Khi gank, chờ ${prey} dùng ${slip} rồi mới ${set(slip).replace(` ${prey}`, '')}, vùng hiện ra thì ${enter}.`, `Khi gank, chờ ${prey} dùng ${slip} rồi mới ${set(slip).replace(` ${prey}`, '')} và ${enter}.`);
  return brief(`Khi gank, ${set(null)} trước, vùng hiện ra thì ${enter}${mate ? ` rồi dồn sát thương cùng ${mate}` : ''}.`, `Khi gank, ${set(null)} trước, vùng hiện ra thì ${enter}.`);
};
/** Gank từ bụi cỏ: địch chưa thấy mình thì chiêu thường cũng làm hoảng sợ, đã lộ diện thì dùng khống chế chính. */
const duskRaid = ({key, kind, prey, slip, dusk: {by, stream}}) => {
  const then = stream ? `duy trì ${stream}` : 'dồn sát thương', scared = `${prey} ${VERB[kind].replace('làm ', '')}`, hide = you => `dùng ${by} từ bụi cỏ lúc địch chưa thấy${you}`;
  return slip ? brief(...['', ' bạn'].reverse().map(you => `Khi gank, ${hide(you)}, chờ ${prey} dùng ${slip} rồi mới dùng ${keep({key}, slip)} và ${then}.`), `Khi gank, chờ ${prey} dùng ${slip} rồi mới dùng ${keep({key}, slip)} và ${then}.`) : `Khi gank, dùng ${by} từ bụi cỏ, hoặc ${key} nếu đã lộ diện: ${scared} thì ${then}.`;
};
/** Chiêu cuối vận ở chỗ khuất tầm nhìn gần đường định gank: từ cấp 5 mới có. */
export function duskLine(data, draft, side) {
  const dusk = own(data, draft.me) ? raidPlan(coreOf(data), draft, side)?.dusk : null;
  return dusk?.ult ? brief(...[' tầm nhìn', ''].map(place => `Từ cấp 5, vận ${dusk.ult} ở chỗ khuất${place} gần ${SIDE[side]} rồi dịch chuyển vào: ${dusk.on.length > 1 ? `cả ${dusk.on.join(' và ')} đều` : dusk.on[0]} hoảng sợ.`)) : null;
}
/** Người đi rừng tới đường đã chọn thì dùng chiêu nào lên ai, chờ chiêu gì. Tướng chưa làm tới hoặc không có khống chế cứng thì trả về null. */
export function raidLine(data, draft, side) {
  const p = own(data, draft.me) ? raidPlan(coreOf(data), draft, side) : null;
  if (p?.delayedMark) {
    const {key, go} = p.delayedMark, wait = p.stop ?? (p.slip ? {who:p.prey,key:p.slip} : null), act = `ném ${mine(key, wait?.key)} trúng ${p.prey} rồi áp sát${go ? ` bằng ${go}` : ''}`;
    return wait ? brief(`Từ cấp 5, khi gank, chờ ${wait.who} dùng ${wait.key} rồi ${act}.`) : `Từ cấp 5, khi gank, ${act}.`;
  }
  if (!p) return null;
  const {key, kind, prey, slip, again, stop, mate, lead, load, spur, hush} = p;
  if (spur) return spurRaid(p);
  if (p.zone) return p.zone.hex ? hexRaid(p, lurkOf(coreOf(data), draft.me)) : zoneRaid(p);
  if (p.dusk?.by && !stop) return duskRaid(p);
  const act = `${load ? 'tích sẵn nội tại rồi ' : ''}dùng ${cast(p)} ${VERB[kind]} ${prey}`, hold = of => `${keep(p, of)} ${VERB[kind]} ${prey}`;
  if (stop) return brief(`Khi gank, chờ ${stop.who} dùng ${stop.key} rồi mới dùng ${keep(p, stop.key)} lên ${prey}: ${BLOCK[stop.kind]}.`, `Khi gank, chờ ${stop.who} dùng ${stop.key} rồi mới dùng ${keep(p, stop.key)}: ${BLOCK[stop.kind]}.`);
  if (slip && again) return `Khi gank, ${act}, giữ lượt ${key} thứ hai để bắt lại sau khi ${prey} dùng ${slip}.`;
  if (lead) return brief(`Khi gank, để ${lead.who} dùng ${lead.key} lên ${prey} trước rồi mới dùng ${hold(lead.key)}: mục tiêu đang bị khống chế thì chiêu này khó trượt.`, `Khi gank, để ${lead.who} dùng ${lead.key} trước rồi mới dùng ${hold(lead.key)}.`);
  if (slip && hush) return brief(`Khi gank, dùng ${hush} câm lặng ${prey} trước rồi ${VERB[kind]} bằng ${cast(p)}: ${prey} không dùng được ${slip} để thoát.`);
  if (slip) return `Khi gank, chờ ${prey} dùng ${slip} rồi mới dùng ${keep(p, slip)}${spentOf(coreOf(data), prey, slip) ? `: ${prey} không còn chiêu để thoát` : ` ${VERB[kind]} ${prey}`}.`;
  return `Khi gank, ${act} rồi dồn sát thương${mate ? ` cùng ${mate}` : ''}${again ? `, trượt thì còn lượt ${key} thứ hai` : ''}.`;
}

const SIDE = {baron: 'đường Baron', mid: 'đường giữa', dragon: 'đường Rồng'};
/** Có chiêu tàng hình để đi lại, hoặc chiêu mở lối tắt: đẩy lính xong thì đảo sang đường nào, vì ai. */
export function roamLine(data, draft) {
  const p = own(data, draft.me) ? roamPlan(coreOf(data), draft) : null;
  if (!p) return null;
  const lead = p.tunnel ? `Khi ${draft.allies.dragon ?? 'xạ thủ'} đã đẩy lính vào trụ, dùng ${p.key} mở lối tắt sang ${SIDE[p.to]}` : `Đẩy lính xong, dùng ${p.key} tàng hình sang ${SIDE[p.to]}`, stuck = p.still ? `${p.foe} không có chiêu cơ động` : null, help = p.mate && p.kind ? (p.still ? `có ${p.mate} ${VERB[p.kind]} trước` : `${p.mate} ${VERB[p.kind]} được ${p.foe}`) : null;
  return brief(`${lead}: ${[stuck, help].filter(Boolean).join(', ')}.`, `${lead}: ${stuck ?? help}.`);
}
