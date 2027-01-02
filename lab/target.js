// Thứ tự mục tiêu của sơ đồ và bảng giao tranh. Các nhãn chỉ mô tả lối chơi thường thấy.
// Khi Lab đã xét cách tiếp cận ở trận này thì nhãn không được đẩy một người đứng ngoài tầm lên đầu.
import {known, kitOf} from './unit.js';
import {fleeOf} from './clash.js';
import {stillOf} from './lane.js';

/** Có chiêu giúp được đồng đội: lá chắn, hồi máu, chặn đạn, cứu mạng. Người chỉ có khống chế thì không có gì để buộc dùng hết trước. */
const AID = ['shield', 'save', 'guard', 'mshield', 'cleanse', 'untouchable', 'stasis', 'immune'], aids = (core, name) => kitOf(core, name).some(({f}) => f.has.has('mend') || f.has.has('wall') || f.has.has('ally') && AID.some(w => f.has.has(w)));
/** Khi giữ chủ lực, người áp sát cần bị chặn trước. Khi mắc ở tuyến trước, lấy người trong tầm
 *  trước rồi mới so người mỏng. Chỉ dùng điểm tương đối để xếp trong từng nhóm. */
export function targetOrder(core, foes, {prey, near, walls, thin, protect, ward, held, rush, ranged, antitank}) {
  const one = ({name, frail, fixed, front, dps, peel}) => {
    const main = name === prey, first = rush[0] === name;
    if (protect && ward && rush.includes(name)) return {kind: 'protect', first, held: held.includes(name), rank: first ? 5 : held.includes(name) ? 4.5 : 4};
    // Mục tiêu mỏng không được bảo vệ tối đa 2 + 1 + 0,6 điểm. Hai bậc 4 và 5 giữ người trong tầm ở trên.
    if (near && !protect && (main || walls?.includes(name) || front)) return {kind: 'near', main, front: front || walls?.includes(name), rank: main ? 5 : 4};
    // Mục tiêu chính của nhiệm vụ thì bảng cũng nói là mục tiêu chính, trừ khi việc của mình là giữ người. Người đánh xa chờ kẻ áp sát tự lao vào.
    if (main && !protect && !frail) return {kind: ranged && rush.includes(name) ? 'diver' : 'main', rank: 7};
    if (front && !(main && thin)) return {kind: 'front', rank: antitank ? 1.6 : 0.4};
    if (!protect && ranged && rush.includes(name) && !main) return {kind: 'diver', rank: 2.4};
    const check = core && known(core, name), escape = check ? fleeOf(core, name) : null;
    const stuck = fixed && (!check || !escape && stillOf(core, name));
    const rank = (frail ? 2 : 0) + (stuck ? 1 : 0) + (dps ? 0.6 : 0) + (peel ? 0.7 : 0) + (main ? protect ? 1 : 6 : 0);
    return {kind: frail ? 'frail' : peel && (!check || aids(core, name)) ? 'peel' : 'other', rank, main, stuck, escape};
  };
  return foes.map(foe => ({name: foe.name, ...one(foe)})).sort((a, b) => b.rank - a.rank);
}
