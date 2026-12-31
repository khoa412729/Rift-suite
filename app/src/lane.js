// Viết kết luận của lab/lane.js thành câu đi đường: lúc nào dùng chiêu chính, chiêu nào của đối thủ phải né hoặc phải chờ.
import {brief, coreOf, own} from './tell.js';
import {VERB} from './fight.js';
import {lanePlan, roamPlan} from '../../lab/lane.js';

const upper = s => s[0].toUpperCase() + s.slice(1);
const HURT = {silence: 'câm lặng', slow: 'làm chậm mạnh'}, WORTH = 0.3;
/** Hai chiêu cùng ô thì phải nói rõ chiêu nào của mình. */
const mine = (key, theirs) => key === theirs ? `${key} của bạn` : key;

/** Vì sao kèo này dễ hay khó, tính từ chiêu chính của mình: một câu ngắn cho lưới kèo đường. `you`: cách gọi chủ của chiêu đó. */
export function laneReason(data, me, lane, foe, you = me) {
  const p = own(data, me) ? lanePlan(coreOf(data), me, foe, lane) : null;
  if (!p?.main) return null;
  const {main: {key: tool}, block, slip, hop, gone, net, run, hide, still, later, far, first} = p, mark = `${tool} của ${you}`, none = `${later ? 'Trước cấp 5, ' : ''}${foe} không có chiêu thoát`;
  return block ? `${upper(mark)} bị ${block} của ${foe} chặn.` : first ? `Nội tại của ${foe} chặn khống chế đầu tiên.` : net ? `${net === 'P' ? 'Nội tại' : net} của ${foe} chặn chiêu lướt của ${you}.` : slip ? `${foe} dùng ${slip} ${hide ? `tàng hình để tránh ${mark}` : `${run ? 'chạy' : 'lướt'} ra khỏi ${mark}`}.` : hop ? `${foe} dùng ${hop} lướt qua lính để né ${mark}.` : gone ? `${foe} dùng ${gone} để né ${mark}.` : still ? `${none} khỏi ${mark}.` : far ? `${foe} đánh xa, khó áp sát.` : null;
}

/** Tối đa hai câu về đối thủ này. `losing`: đối thủ mạnh hơn ở đầu trận; `heard`: câu đã có, chiêu nhắc trong đó không nói lại; `live`: nói về giao tranh giữa trận, không nhắc chuyện ăn lính. Tướng chưa làm tới, hoặc không có trong Core, thì trả về null. */
export function laneLines(data, {me, lane}, foe, {losing = false, heard = '', live = false} = {}) {
  const p = own(data, me) ? lanePlan(coreOf(data), me, foe, lane) : null;
  if (!p?.main) return null;
  const {main: {key: tool, lock, then, stops}, step, block, wall, slip, hop, gone, net, run, hide, later, far, first, plate, sharp, kill, tied, poke, dive} = p, still = p.still && !(live && later), none = `${later ? 'Trước cấp 5, ' : ''}${foe} không có chiêu thoát`, wild = live || lane === 'jungle', told = k => new RegExp(`(?<!\\p{L})${k} của ${foe}|${foe}[^.,]*(?<!\\p{L})${k}(?!\\p{L})`, 'u').test(heard), out = [];
  // Chiêu lướt của mình đã có việc trong câu trước, hoặc bị địch chặn, thì không dặn dùng nó để né.
  // Đối thủ có chiêu cuối để thoát: trước trận nói rõ là lúc chưa có chiêu cuối, trong trận thì coi như có chiêu thoát.
  const stuck = `: ${none.replace('Trước', 'trước')}`;
  const [top] = sharp.filter(x => x.w >= WORTH && !(heard.includes(HURT[x.kind] ?? VERB[x.kind]))), free = step && step !== tool && !net && !tied && !new RegExp(`(?<!\\p{L})${step}(?!\\p{L})`, 'u').test(heard), dodge = top?.dodge && free, after = still ? `, sau đó dùng ${mine(tool, top?.key)}${stuck}` : slip === top?.key ? `, sau đó dùng ${mine(tool, top?.key)}: ${foe} không còn chiêu lướt` : ', sau đó phản công';
  // `apart`: chiêu mở đầu còn phải chờ một chiêu khác của địch, câu né không bảo ra chiêu ngay.
  const apart = Boolean(then && (block || slip && slip !== top?.key || hop || gone)), again = then && still && !apart;
  const safe = top && !told(top.key) && (top.veil ? brief(`Dùng ${mine(top.veil, top.key)} để né ${top.key} của ${foe}: chiêu này phải chọn được mục tiêu.`) : dodge ? top.swing ? brief(`Dùng ${step} để lùi khi ${foe} dùng ${top.key}${after}.`, `Dùng ${step} để lùi khi ${foe} dùng ${top.key}.`) : brief(`Dùng ${mine(step, top.key === step ? null : top.key)} để né ${top.key} của ${foe}${after}.`, `Dùng ${step} để né ${top.key} của ${foe}, sau đó phản công.`)
    : top.dodge ? heard ? null : top.stops && !wild ? `Đứng sau lính để không trúng ${top.key} của ${foe}${again ? `, bước ra dùng ${mine(tool, top.key)} khi ${foe} vừa dùng xong` : ''}.` : `Giữ khoảng cách tới khi ${foe} đã dùng ${top.key}${apart ? '' : `, sau đó dùng ${mine(tool, top.key)}`}${again ? stuck : ''}.` : `Chỉ giao tranh khi ${foe} đã dùng ${top.key}: chiêu này ${HURT[top.kind] ?? VERB[top.kind]}, không né được.`);
  // `leap`: chiêu lướt của mình dùng để áp sát người đánh xa thì không còn để né.
  const leap = Boolean(slip && slip !== top?.key && far && step), escape = slip && slip !== top?.key && slip !== block && !told(slip) ? poke && p.near ? `Khi ${foe} đã dùng ${slip}, tiến lên dùng ${mine(tool, slip)}: ${foe} không còn chiêu để áp sát.` : poke && dive && !net && !wild ? `Khi ${foe} đã dùng ${slip}, dùng ${mine(dive, slip)} áp sát rồi nối tiếp bằng ${mine(tool, slip)}: ${foe} không còn chiêu thoát.` : leap ? `Chờ ${foe} dùng ${slip}, sau đó dùng ${mine(step, slip)} áp sát rồi dùng ${mine(step === tool && then ? then : tool, slip)}.` : `Chờ ${foe} dùng ${slip} rồi mới dùng ${mine(tool, slip)}: ${then ? `chiêu này giúp ${foe} né` : hide ? `${foe} tàng hình để tránh chiêu này` : `${foe} ${run ? 'chạy' : 'lướt'} được ra khỏi chiêu này`}.`
    : hop && !wild && !told(hop) && !heard.includes('lính') ? `Dùng ${tool} khi quanh ${foe} còn ít lính: ${foe} dùng ${hop} lướt qua lính để né.` : gone && !told(gone) ? `Chờ ${foe} dùng ${gone} rồi mới dùng ${mine(tool, gone)}: chiêu này giúp ${foe} né mọi chiêu.` : null;
  if (block && !told(block)) out.push(`Chờ ${foe} dùng ${block} rồi mới dùng ${mine(tool, block)}: chiêu này chặn ${wall ? 'mọi đạn bay tới' : lock ? `được ${VERB[lock]}` : 'được một chiêu'}.`);
  else if (first) out.push(`Nội tại của ${foe} chặn khống chế đầu tiên: ${tool} trúng lần đầu chỉ phá nội tại, chưa ${VERB[lock]} được.`);
  if (net) out.push(net === 'P' ? `Chờ ${foe} dùng nội tại rồi mới dùng ${step}: nội tại này chặn chiêu lướt và làm hoảng sợ.` : `Không dùng ${step} khi ${foe} còn ${net}: chiêu này chặn mọi chiêu lướt ở gần.`);
  if (plate && !told(plate)) out.push(p.plateHit ? `Lùi lại khi ${foe} dùng ${plate} để cường hóa đòn đánh.` : `Lùi lại khi ${foe} dùng ${plate}: chiêu này tăng nhiều giáp trong vài giây.`);
  const guard = safe && !(leap && dodge) && net !== top.key ? safe : null;
  out.push(...(top?.w > 1 ? [guard, escape] : [escape, guard]).filter(Boolean));
  if (!wild && (!out.length || out.length < 2 && plate) && !heard) out.unshift(far && step && step !== tool ? `${foe} đánh xa: dùng ${step} áp sát khi ${foe} tiến lên ăn lính, sau đó dùng ${tool}.` : still && then ? `${none}: dùng ${tool} khi ${stops ? 'không có lính chắn giữa' : `${foe} tiến lên ăn lính`}, ${kill ? `từ cấp 5 nối tiếp bằng ${kill} để kết liễu` : 'trúng thì dồn mọi chiêu còn lại'}.` : still ? `${none}: dùng ${tool} mỗi khi ${foe} tiến lên ăn lính${losing ? ' rồi lùi lại' : ''}.` : `Dùng ${then ?? tool} khi ${foe} đứng lại kết liễu lính.`);
  // Chiêu cuối hạ được người không có đường thoát: cấp 5 là lúc kèo đấu đổi chiều.
  if (kill && !wild && out.length === 1 && !/cấp 5/.test(out[0])) out.push(`Từ cấp 5, ${tool} trúng ${foe} thì dùng ${kill} để kết liễu${/không có chiêu thoát/.test(out[0]) ? '' : `: ${none}`}.`);
  // Đối thủ không có đường thoát thì luôn nói, vì chiêu mở đầu trúng là dồn được cả bộ.
  if (then && still && !block && out.length === 1 && !/không có chiêu thoát|bước ra/.test(out[0]) && !told(tool)) out.push(`${none}: dùng ${tool} khi ${stops ? 'không có lính chắn giữa' : `${foe} đứng yên`}, trúng thì dồn mọi chiêu còn lại.`);
  // Cấu rỉa từ xa thì không phải đợi thời điểm, nên người không có đường thoát luôn được nhắc.
  if (poke && still && !wild && !block && out.length < 2 && !/không có chiêu thoát/.test(out[0] ?? '') && !told(tool)) out.push(`${none}: dùng ${tool} mỗi khi ${foe} tiến lên ăn lính${losing ? ' rồi lùi lại' : ''}.`);
  return out.slice(0, 2);
}

/** Đường hai người: người có chiêu nguy hiểm nhất được nói trước, sau đó tới người còn lại nếu có điều khác đáng nói. */
export function duoLines(data, {me, lane}, across, {losing = false, heard = ''} = {}) {
  if (!own(data, me)) return null;
  const heat = n => { const p = lanePlan(coreOf(data), me, n, lane); return (p?.sharp[0]?.w ?? 0) + (p?.still ? 0.2 : 0); }, out = [];
  for (const n of [...across].sort((a, b) => heat(b) - heat(a))) { const l = laneLines(data, {me, lane}, n, {losing, heard: [heard, ...out].join(' ').trim()}); if (l?.length) out.push(l[0]); }
  return out.length ? out : null;
}

const SIDE = {baron: 'đường Baron', dragon: 'đường Rồng'};
/** Có chiêu tàng hình để đi lại: đẩy lính xong thì đảo sang đường nào, vì ai. */
export function roamLine(data, draft) {
  const p = own(data, draft.me) ? roamPlan(coreOf(data), draft) : null;
  if (!p) return null;
  const lead = `Đẩy lính xong, dùng ${p.key} tàng hình sang ${SIDE[p.to]}`, stuck = p.still ? `${p.foe} không có chiêu cơ động` : null, help = p.mate && p.kind ? (p.still ? `có ${p.mate} ${VERB[p.kind]} trước` : `${p.mate} ${VERB[p.kind]} được ${p.foe}`) : null;
  return brief(`${lead}: ${[stuck, help].filter(Boolean).join(', ')}.`, `${lead}: ${stuck ?? help}.`);
}
