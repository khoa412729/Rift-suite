// Viết kết luận của lab/now.js thành câu cho tab "Trong trận": rút khi kém người, lấy mục tiêu khi hơn hẳn người, đối phó tướng địch đang mạnh.
import {join} from './base.js';
import {coreOf, rideLines, isReady, brief, LANE} from './tell.js';
import {VERB} from './fight.js';
import {leavePlan, facePlan, chains, helpOf} from '../../lab/now.js';

const inCore = (data, me) => Boolean(data.core?.champions[me]);
const ANSWER = {gone: 'né', guard: 'chặn'};
/** Kém người: không có mục tiêu để hạ, chỉ có cách rút. */
export function leaveLines(data, draft) {
  const p = inCore(data, draft.me) ? leavePlan(coreOf(data), draft) : null;
  if (!p) return null;
  if (p.alone) return {title: 'Ở lại căn cứ', lines: ['Không còn ai để bám: ở lại căn cứ, bám ngay người đầu tiên trở lại.']};
  if (p.host) return {title: `Giúp ${p.host} rút lui`, lines: [`Bám ${p.host}, dùng ${p.shield} để chặn sát thương trong lúc ${p.host} rút về trụ.`, p.slow && `Địch đuổi theo thì dùng ${p.slow} để làm chậm cả nhóm, không dùng để mở giao tranh.`].filter(Boolean)};
  const {grab: g, answer: a, run, stop, slow} = p;
  return {title: 'Rút về trụ', lines: [
    g && (a ? a.kind === 'immune' ? `Giữ ${a.key} để không bị ${g.key} của ${g.who} khống chế trong lúc rút.` : `Giữ ${a.key} để ${ANSWER[a.kind]} ${g.key} của ${g.who} trong lúc rút.` : `Rút trước khi ${g.who} vào tầm: ${g.key} của ${g.who} ${VERB[g.kind]} được người đang rút.`),
    run && (run.fast ? `Dùng ${run.key} để tăng tốc và rút về trụ.` : `Dành ${run.key} để thoát thân, không dùng để lao vào địch.`),
    stop ? `Dùng ${stop.key} ${VERB[stop.kind]} người đuổi theo gần nhất.` : slow && `Dùng ${slow} làm chậm người đuổi theo gần nhất.`,
  ].filter(Boolean).slice(0, 3)};
}

/** Hơn hẳn người: lấy mục tiêu, không đuổi theo người còn lại. `prize`: mục tiêu mà phần quân số vừa nêu. `smite`: địch còn Trừng Phạt. */
export function takeLines(data, draft, prize, smite) {
  const left = Object.values(draft.enemies), ride = rideLines(data, draft), boss = prize === 'Baron';
  return {title: boss ? 'Lấy Baron' : 'Phá trụ', lines: [
    ride && (ride.hits ? `Bám ${ride.host}, dùng ${ride.shield} để tăng tốc độ đánh lên ${boss ? 'Baron' : 'trụ'}.` : `Bám ${ride.host}, giữ ${ride.shield} cho lúc địch tới tranh.`),
    boss && draft.lane === 'jungle' && (smite ? 'Giữ Trừng Phạt cho lượt kết liễu, không dùng sớm.' : 'Dùng Trừng Phạt ngay khi vào hang để lấy Baron nhanh hơn.'),
    left.length > 0 && `${join(left)} tới tranh thì hạ ngay, không đuổi theo ra xa.`,
  ].filter(Boolean)};
}

/** Đối phó một tướng địch đang mạnh, tính từ bộ chiêu. Tướng chưa dùng cách chơi do Lab tính thì trả về null. `spells`: hai phép đang mang. */
export function faceLines(data, draft, foe, spells = []) {
  const core = data.core && coreOf(data), ready = isReady(data, draft.me), p = core ? facePlan(core, draft, foe) : null;
  if (!p || !p.host && !ready) return null;
  if (p.host) {
    const near = p.near ? `áp sát ${p.host}` : 'bắt đầu gây sát thương';
    if (p.calm) return [p.other ? `${foe} khó đe dọa ${p.host}: vẫn giữ ${p.shield} cho lúc ${p.other} tấn công.` : `${foe} khó đe dọa ${p.host}: dùng ${p.shield} như bình thường.`];
    return [p.key ? `Giữ ${p.shield} để tạo lá chắn cho ${p.host} khi ${foe} dùng ${p.key}.` : p.dives ? `Giữ ${p.shield} để tạo lá chắn cho ${p.host} khi ${foe} áp sát.` : `Giữ ${p.shield} để tạo lá chắn cho ${p.host} khi ${foe} tấn công.`,
      spells.includes('Exhaust') && p.harm >= 0.5 && `Dùng Kiệt Sức lên ${foe} ngay khi ${foe} ${near}.`].filter(Boolean);
  }
  const {deny, last, evade, lock} = p;
  return [deny && LANE[deny.kind]?.(deny), last && LANE.undying(last), lock && (evade ? `Giữ ${evade} để né ${lock.key} của ${foe}${draft.leave ? ' trong lúc rút' : ', sau đó phản công'}.` : `Chỉ giao tranh khi ${foe} đã dùng ${lock.key}.`), p.rival && `Không đấu tay đôi với ${foe}, chỉ giao tranh khi có đồng đội.`].filter(Boolean).slice(0, 2);
}

/** Bạn đang yếu và đang mạnh thì đổi cách chơi ra sao: [yếu, mạnh]. Vế nào Lab chưa có kết luận riêng thì là null. */
export function selfLines(data, draft) {
  if (!isReady(data, draft.me)) return [null, null];
  const core = coreOf(data), rival = draft.enemies[draft.lane], help = helpOf(core, draft), duel = rival ? `tránh đấu tay đôi với ${rival}` : 'tránh đấu tay đôi', join2 = help ? `chỉ giao tranh khi ${help} khống chế được địch trước` : 'chỉ giao tranh cùng đội';
  return [brief(`${draft.lane === 'jungle' ? 'Dọn rừng phía mình' : draft.lane === 'support' ? 'Đi cùng đội' : 'Ăn lính gần trụ'}, ${duel}, ${join2}.`), chains(core, draft.me) ? 'Dùng R ngay khi vào giao tranh: mỗi lần hạ gục kéo dài R, chuyển liền sang mục tiêu kế tiếp.' : null];
}

/** Lời dặn viết sẵn của một tướng, bỏ phần bảo mua trang bị vì khối "Mua tiếp" đã tính món cho đúng trận này. */
export const unbuy = s => s?.replace(/, mua [^,.]*/gu, '').replace(/(^|\. )Mua [^,.]*(?:, |\.\s?)(\p{L})?/gu, (_, a, b) => a + (b ?? '').toUpperCase()).trim();
