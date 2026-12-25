// Đọc cả một đội: lối đánh, chỗ thiếu, ai làm việc gì, mạnh lúc nào.
import {has, damageOf, isSquishyCarry, cap, join} from './base.js';

/** Mỗi lối đánh cộng điểm theo đặc điểm tướng. `answer`: đặc điểm trị được lối đó. `rare`: ít tướng có đặc điểm này nên phải hãm bớt. */
const STYLES = {
  dive: {name: 'Lao vào tuyến sau', tags: {dive: 1.5, engage: 0.4, dashes: 0.3, burst: 0.3, poke: -0.5, peel: -0.3}, answer: ['peel', 'stopsDashes', 'stopsAttacks'], good: 'Cản được lối lao vào của địch.',
    win: 'Cả nhóm cùng nhảy vào xạ thủ và pháp sư địch một lúc, giết xong rồi rút.', avoid: 'Đừng vào lẻ tẻ từng người, đừng đứng đánh lâu với tướng trâu.', goal: 'Vào từ cạnh hoặc sau lưng khi địch đang đánh Rồng.', beat: 'Đứng sát nhau, giữ khống chế cho người nhảy vào đầu tiên.'},
  wombo: {name: 'Combo cả nhóm', tags: {aoe: 1, engage: 1, bigUlt: 0.8, front: 0.2, split: -0.6}, answer: ['stopsCC', 'poke', 'shield'], good: 'Giảm được combo cả nhóm của địch.',
    win: 'Đợi đủ chiêu cuối, một người mở rồi tất cả ném chiêu vào cùng một chỗ.', avoid: 'Đừng đánh khi thiếu R của người mở, đừng tản ra nhiều đường.', goal: 'Tới Rồng trước, đánh ở lối hẹp để chiêu trúng nhiều người.', beat: 'Đứng tản ra, ép họ dùng chiêu cuối lẻ rồi mới đánh lớn.'},
  poke: {name: 'Rỉa máu từ xa', tags: {poke: 1.6, engage: -0.3, dive: -0.5, front: -0.1}, answer: ['engage', 'dive'], good: 'Áp sát được đội rỉa của địch.',
    win: 'Rỉa cho địch mất nửa máu trước Rồng hoặc trụ, rồi mới đánh thật.', avoid: 'Đừng để địch áp sát, đừng đánh trong hang hẹp.', goal: 'Tới sớm, giữ mắt quanh hang, rỉa ai bước vào.', beat: 'Đừng đứng nhìn nhau. Vòng cạnh hoặc mở thẳng ngay khi có người lệch.'},
  pick: {name: 'Bắt lẻ', tags: {pick: 1.5, stealth: 0.5, burst: 0.4, roam: 0.5, front: -0.2}, answer: ['shield', 'stopsCC', 'front'], good: 'Khó bị địch bắt lẻ.',
    win: 'Kiểm soát mắt, bắt một người đi lẻ rồi lấy mục tiêu lúc hơn người.', avoid: 'Đừng đánh 5 chọi 5 khi địch còn đủ máu và đủ chiêu.', goal: 'Dọn mắt quanh Rồng, nấp bụi chờ người đi dò.', beat: 'Đi theo cặp, không ai một mình vào chỗ không có mắt.'},
  protect: {name: 'Bảo vệ chủ lực', tags: {peel: 1.2, shield: 0.6, dps: 0.4, late: 0.4, stopsAttacks: 0.3}, answer: ['antitank', 'pick', 'poke'], good: 'Phá được lối bảo vệ chủ lực của địch.',
    win: 'Cả đội giữ cho người gây sát thương chính sống và bắn liên tục.', avoid: 'Đừng đuổi theo địch mà bỏ chủ lực lại một mình.', goal: 'Đứng thành khối ở cửa hang, để địch phải tự lao vào.', beat: 'Dụ hết chiêu bảo vệ rồi mới vào, hoặc đẩy lẻ để tách họ ra.'},
  front: {name: 'Đánh chính diện', tags: {front: 1, dps: 0.7, cc: 0.2, poke: -0.2}, answer: ['antitank', 'dps'], good: 'Hạ được tuyến trước của địch.',
    win: 'Tuyến trước đỡ đòn, tuyến sau đánh người gần nhất rồi đẩy dần lên.', avoid: 'Đừng để tuyến trước và tuyến sau cách xa nhau.', goal: 'Chiếm chỗ đứng trước cửa hang rồi ép địch ra xa.', beat: 'Thả diều tuyến trước, vòng cạnh tìm xạ thủ, đừng đâm thẳng.'},
  split: {name: 'Đẩy lẻ', rare: 0.75, tags: {split: 1.6, roam: 0.3, dashes: 0.2, aoe: -0.3}, answer: ['engage', 'pick', 'roam'], good: 'Ép được đánh khi địch đẩy lẻ.',
    win: 'Một người đẩy đường xa, bốn người giữ chân địch mà không đánh.', avoid: 'Đừng để địch mở giao tranh 5 chọi 4.', goal: 'Đẩy đường bên kia trước khi Rồng ra một phút.', beat: 'Mở đánh ngay lúc họ thiếu người, đừng cử hai người đi chặn.'},
  tempo: {name: 'Ép sớm', tags: {early: 1.4, roam: 0.4, burst: 0.2, late: -0.6}, answer: ['peel', 'heal', 'front'], good: 'Trụ được lúc địch ép sớm.',
    win: 'Thắng đường và rừng từ đầu, lấy Rồng và Sứ Giả rồi kết thúc nhanh.', avoid: 'Đừng để trận kéo dài, đừng đổi mạng vô ích khi đang hơn.', goal: 'Có mặt đủ người ở Rồng đầu và Sứ Giả đầu.', beat: 'Giữ máu, nhường mục tiêu đầu nếu thiếu người, chờ có đồ.'},
};
const PLAIN = ['front', 'dps'];

const worth = (data, n, id) => Object.entries(STYLES[id].tags).reduce((s, [t, w]) => s + (has(data, n, t) ? w : 0), 0);
const scales = new WeakMap();
/** Mức trung bình của cả 144 tướng cho từng lối đánh, để biết đội này nghiêng hẳn về lối nào. */
function scaleOf(data) {
  let s = scales.get(data.champions);
  if (!s) {
    const all = Object.keys(data.champions);
    s = Object.fromEntries(Object.keys(STYLES).map(id => {
      const l = all.map(n => worth(data, n, id)), mean = l.reduce((a, b) => a + b, 0) / l.length;
      return [id, {mean, sd: Math.sqrt(l.reduce((a, b) => a + (b - mean) ** 2, 0) / l.length)}];
    }));
    scales.set(data.champions, s);
  }
  return s;
}

/** Các lối đánh của đội, nghiêng nhiều nhất đứng trước. */
function lean(data, names) {
  const s = scaleOf(data);
  return Object.keys(STYLES).map(id => ({id, by: (names.reduce((x, n) => x + worth(data, n, id), 0) - names.length * s[id].mean) / (Math.sqrt(names.length) * s[id].sd) * (STYLES[id].rare ?? 1)})).sort((a, b) => b.by - a.by);
}

/** Lối đánh rõ nhất của đội. Chưa đủ ba tướng thì chưa phán. */
export function bestStyle(data, names, least = 3) {
  if (names.length < least) return null;
  const [top] = lean(data, names);
  return {...STYLES[top.id], ...top};
}

/** Thêm tướng này thì hợp lối đánh của đội mình tới đâu, trị lối đánh của địch tới đâu. */
export function styleReasons(data, name, mates, enemies) {
  const out = [], ours = bestStyle(data, mates, 2), theirs = bestStyle(data, enemies), s = scaleOf(data);
  if (ours && ours.by > 0.9) {
    const fit = (worth(data, name, ours.id) - s[ours.id].mean) / s[ours.id].sd;
    if (fit > 0.8) out.push({score: cap(0.35 * ours.by * cap(fit, 1.6), 1.2), text: `Hợp lối ${ours.name.toLowerCase()} của đội.`, kind: 'style'});
  }
  if (theirs && theirs.by > 0.9 && !PLAIN.includes(theirs.id)) {
    const hits = theirs.answer.filter(t => has(data, name, t)).length;
    if (hits) out.push({score: cap(0.55 * theirs.by * (hits > 1 ? 1.3 : 1), 1.5), text: theirs.good, kind: 'answer'});
  }
  return out;
}

/** Sức đầu, giữa, cuối trận, thang 1 tới 3. */
export function powerOf(data, names) {
  if (!names.length) return null;
  const one = n => has(data, n, 'early') ? has(data, n, 'late') ? [2.5, 1.6, 2.8] : [3, 2.2, 1.4] : has(data, n, 'late') ? [1.2, 2, 3] : [2, 2.2, 2];
  return [0, 1, 2].map(i => names.reduce((s, n) => s + one(n)[i], 0) / names.length);
}

/** Người gây sát thương chính, người mở giao tranh, người bảo vệ. Không có thì null. */
export function rolesOf(data, names, lanes = {}) {
  const is = (n, t) => has(data, n, t), best = (rate, ok) => names.filter(ok).sort((a, b) => rate(b) - rate(a))[0] ?? null;
  const carry = best(n => (is(n, 'dps') ? 2 : 0) + (is(n, 'late') ? 1 : 0) + (lanes.dragon === n ? 1.5 : 0) + (is(n, 'front') ? -1.5 : 0) + (is(n, 'burst') ? 0.6 : 0), n => is(n, 'dps') || is(n, 'burst') || is(n, 'poke'));
  const engage = best(n => (is(n, 'front') ? 2 : 0) + (is(n, 'bigUlt') ? 1 : 0) + (is(n, 'cc') ? 1 : 0) + (n === carry ? -2 : 0), n => is(n, 'engage')) ?? best(n => (is(n, 'front') ? 1 : 0), n => n !== carry && is(n, 'cc') && is(n, 'front'));
  const peel = best(n => (is(n, 'shield') ? 1 : 0) + (lanes.support === n ? 1 : 0) + (n === engage ? -1.5 : 0), n => n !== carry && is(n, 'peel'));
  return {carry, engage, peel};
}

/** Những chỗ đội còn thiếu, kèm việc nên làm để đỡ. Chưa đủ ba tướng thì chưa nói. */
export function gapsOf(data, names) {
  if (names.length < 3) return [];
  const none = t => !names.some(n => has(data, n, t)), many = t => names.filter(n => has(data, n, t)), {ad, ap} = damageOf(data, names), out = [];
  if (none('front')) out.push({id: 'front', text: 'Không ai đỡ đòn: đánh nhanh rồi rút, đừng đứng đánh lâu.'});
  if (none('engage')) out.push({id: 'engage', text: 'Thiếu người mở giao tranh: tới trước, để địch phải vào.'});
  if (many('cc').length < 2) out.push({id: 'cc', text: 'Ít khống chế: khó giữ người, chỉ đuổi khi hơn quân.'});
  if (ad + ap > 1.8 && ap < 0.6) out.push({id: 'ap', text: 'Gần như toàn sát thương vật lý, địch chỉ cần lên giáp.'});
  if (ad + ap > 1.8 && ad < 0.6) out.push({id: 'ad', text: 'Gần như toàn sát thương phép, địch chỉ cần lên kháng phép.'});
  if (none('dps')) out.push({id: 'dps', text: 'Thiếu sát thương bền: khó hạ tướng trâu và Baron.'});
  const soft = names.filter(n => has(data, n, 'immobile') && isSquishyCarry(data, n));
  if (none('peel') && soft.length) out.push({id: 'peel', text: `Không ai bảo vệ ${join(soft.slice(0, 2))}: đứng xa hơn bình thường.`});
  return out;
}

export function readComp(data, names, lanes = {}) {
  const {ad, ap} = damageOf(data, names);
  return {known: names.length, style: bestStyle(data, names), gaps: gapsOf(data, names), ad: ad + ap ? ad / (ad + ap) : null, power: powerOf(data, names), roles: rolesOf(data, names, lanes)};
}
