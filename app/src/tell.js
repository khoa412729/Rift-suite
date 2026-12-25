// Viết kết luận của Lab thành câu cho người chơi. Không tự thêm lời khuyên: câu nào cũng ứng với một kết luận của Lab.
import {join, wordCount} from './base.js';
import {fightPlan, duelPlan, offers, trouble} from '../../lab/fight.js';

/** Những tướng đã dùng cách chơi do Lab tính. Tướng khác giữ câu viết sẵn. */
const READY = ['Master Yi'];
const cores = new WeakMap();
/** Dữ kiện cho Lab, một bản cho mỗi bộ dữ liệu, để Lab chỉ phải tính mỗi tướng một lần. */
export function coreOf(data) {
  if (!cores.has(data)) cores.set(data, {...data.core, builds: data.builds});
  return cores.get(data);
}
const ready = (data, me) => Boolean(data.core) && READY.includes(me);

const MAX = 25, WHY = {thin: 'mỏng', still: 'không có chiêu cơ động', damage: 'gây nhiều sát thương nhất'};
const because = why => why.length < 2 && why[0] === 'thin' ? 'mục tiêu mỏng' : Object.keys(WHY).filter(k => why.includes(k)).map(k => WHY[k]).join(', ');
/** Câu đầu tiên trong các cách viết, từ đủ nhất tới gọn nhất, còn nằm trong giới hạn chữ. */
const brief = (...l) => l.find(s => wordCount(s) <= MAX) ?? l.at(-1);
const uses = l => join(l.map(x => `${x.who} dùng ${x.key}`));

/** Điều phải làm khi địch có chiêu làm đòn đánh mất tác dụng, nói trong giao tranh. */
const HALT = {
  dodge: x => x.wide ? `Ngừng đánh khi ${x.who} dùng ${x.key}: đòn đánh vào cả nhóm địch đều trượt.` : `Khi ${x.who} dùng ${x.key}, đánh mục tiêu khác: đòn đánh vào ${x.who} đều trượt.`,
  thorns: x => `Khi ${x.who} dùng ${x.key}, đánh mục tiêu khác: sát thương bị phản lại.`, guard: x => `Khi ${x.who} dùng ${x.key}, đánh mục tiêu khác: chiêu này chặn gần hết sát thương.`,
  blind: x => `Khi trúng ${x.key} của ${x.who}, lùi lại: đòn đánh của bạn sẽ trượt.`, weaken: x => `Khi trúng ${x.key} của ${x.who}, lùi lại tới khi tốc độ đánh hồi phục.`,
};
const SAVES = {
  save: x => `Đứng gần ${x.who}: ${x.key} của ${x.who} giữ mạng cho bạn khi bị dồn sát thương.`, guard: x => `Vào giao tranh cùng ${x.who}: ${x.key} của ${x.who} chặn khống chế cho bạn.`, dodge: x => `Vào giao tranh cùng ${x.who}: ${x.key} của ${x.who} chặn đòn đánh cho bạn.`,
  cleanse: x => `Đứng gần ${x.who}: ${x.key} của ${x.who} giải khống chế cho bạn.`, immune: x => `Vào giao tranh cùng ${x.who}: ${x.key} của ${x.who} giúp bạn miễn khống chế.`,
};

/** Cách đánh giao tranh: câu đầu là lúc vào và mục tiêu, các câu sau là điều đáng nhớ, quan trọng nhất đứng trước. Chiêu đã nhắc trong `covered`, tức phần khác của kế hoạch, thì không nhắc lại. */
export function fightLines(data, draft, covered = '') {
  const p = ready(data, draft.me) ? fightPlan(coreOf(data), draft) : null;
  if (!p) return null;
  const {who, thin, why} = p.target, go = p.reach ? `${p.reach} tới ${who}` : `đánh ${who}`, fronts = Object.values(draft.allies).some(n => data.champions[n].tags.includes('front'));
  const wait = (l, k) => `Chờ ${uses(p.wait.slice(0, l))}, sau đó ${thin ? `${go}: ${because(why.slice(0, k))}` : 'đánh tướng đứng gần nhất: địch không có mục tiêu mỏng'}.`;
  const first = p.wait.length ? brief(wait(2, 2), wait(2, 1), wait(1, 1))
    : thin ? `Địch khó giữ chân bạn: vào giao tranh ngay sau đồng đội, ${go} trước.` : 'Địch khó giữ chân bạn nhưng không có mục tiêu mỏng: vào sau đồng đội, đánh tướng đứng gần nhất.';
  const heard = x => new RegExp(`(?<![\\p{L}])${x.key} của ${x.who}|${x.who} (đã )?(dùng|còn|bật) [QWER, và]*${x.key}`, 'u').test(covered), deny = p.deny.find(x => x.w > 1 && !heard(x)), {last, saver, opener} = p;
  const more = [
    p.known > 2 && !p.front && !fronts && 'Đội không có tướng đỡ đòn: không vào trước, chỉ dọn mục tiêu đã thấp máu.',
    last?.kind === 'undying' && !heard(last) && `Khi ${last.who} dùng ${last.key}, chuyển sang mục tiêu khác tới khi chiêu kết thúc.`,
    deny && HALT[deny.kind](deny), saver && SAVES[saver.kind](saver), opener && `Để ${opener.who} mở giao tranh bằng ${opener.key}, sau đó bạn mới vào.`,
  ].filter(Boolean);
  return {lines: [first, ...more].slice(0, 3), target: who, thin};
}

const LANE = {
  dodge: x => `Đòn đánh của bạn trượt hết khi ${x.who} dùng ${x.key}: lùi lại, chỉ giao tranh khi ${x.key} đã hết.`, blind: x => `${x.key} của ${x.who} làm đòn đánh của bạn trượt: chỉ áp sát khi ${x.who} đã dùng ${x.key}.`,
  thorns: x => `${x.key} của ${x.who} phản sát thương đòn đánh: ngừng đánh tới khi ${x.key} kết thúc.`, weaken: x => `${x.key} của ${x.who} làm chậm tốc độ đánh: chỉ giao tranh khi ${x.who} đã dùng ${x.key}.`,
  guard: x => `${x.key} của ${x.who} chặn gần hết sát thương: ngừng đánh tới khi ${x.key} kết thúc.`, undying: x => `${x.who} không thể bị hạ gục trong lúc dùng ${x.key}: lùi lại, quay lại khi chiêu kết thúc.`,
};
/** Điều cản trở lớn nhất khi đấu với một người. Không có gì đáng nói, hoặc `usual` đã nhắc chờ đúng khống chế đó, thì trả về null. */
export function laneLine(data, me, foe, usual = '') {
  const x = ready(data, me) ? duelPlan(coreOf(data), me, foe) : null;
  if (!x || x.group === 'lock' && usual.includes(`${foe} đã dùng ${x.key}`)) return null;
  return LANE[x.kind]?.(x) ?? (x.evade ? `Giữ ${x.evade} để né ${x.key} của ${foe}, sau đó phản công.` : `Chỉ giao tranh khi ${foe} đã dùng ${x.key}.`);
}
const REASON = {dodge: 'vô hiệu hóa mọi đòn đánh', blind: 'làm đòn đánh của bạn trượt', thorns: 'phản sát thương đòn đánh', weaken: 'làm chậm tốc độ đánh của bạn', guard: 'chặn gần hết sát thương', undying: 'giúp tướng này không thể bị hạ gục'};
/** Vì sao gặp tướng rừng này là bất lợi: chỉ nói khi có chiêu làm đòn đánh mất tác dụng. */
export function jungleReason(data, me, foe) {
  const x = ready(data, me) ? duelPlan(coreOf(data), me, foe) : null;
  return x && REASON[x.kind] ? `${x.key} của ${foe} ${REASON[x.kind]}` : null;
}
/** Chiêu còn tác dụng một lúc sau khi dùng thì phải chờ chiêu hết: sửa câu "đã dùng" có sẵn cho đúng, không thêm câu thứ hai về cùng một chiêu. */
export function untilOver(data, me, foes, line) {
  for (const n of foes) {
    const x = ready(data, me) ? duelPlan(coreOf(data), me, n) : null;
    if (x && ['dodge', 'thorns', 'guard', 'undying'].includes(x.kind)) line = line.replace(`${n} đã dùng ${x.key}`, `${x.key} của ${n} đã hết`);
  }
  return line;
}
/** Đi hỗ trợ mà không có khống chế và chiêu bảo vệ thì phải nói rõ, vì đồng đội sẽ trông chờ hai thứ đó. */
export function supportLine(data, me, mate, across) {
  const o = ready(data, me) ? offers(coreOf(data), me) : null;
  if (!o?.known || o.lock || o.guard) return null;
  const [lock] = across.flatMap(n => trouble(coreOf(data), me, n)).filter(x => x.group === 'lock').sort((a, b) => b.w - a.w), lack = `Bạn không có khống chế và chiêu bảo vệ ${mate ?? 'xạ thủ'}`;
  return lock ? `${lack}: chỉ giao tranh khi ${lock.who} đã dùng ${lock.key}.` : brief(`${lack}: chỉ giao tranh với ${join(across)} khi lính của đội đông hơn.`, `${lack}: chỉ giao tranh với ${across[0]} khi lính đông hơn.`);
}
