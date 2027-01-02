// Đọc cả một đội: lối đánh, chỗ thiếu, ai làm việc gì, mạnh lúc nào.
import {has, damageOf, isSquishyCarry, join, namesFor} from './base.js';
import {coreOf, splits} from './tell.js';
import {clashPlan, diversOf, leadOf} from '../../lab/clash.js';
import {role} from '../../lab/role.js';
import {solid} from '../../lab/team.js';

/** Mỗi lối đánh cộng điểm theo đặc điểm tướng. `rare`: ít tướng có đặc điểm này nên phải hãm bớt.
 *  Câu riêng theo việc của người chơi, nhận `seat`. `near`: đánh gần trong một đội đánh xa; `hunt`: như vậy nhưng việc là nhốt một người, không phải chờ người đó thấp máu; `post`: đỡ đòn hoặc chỉ có chiêu nhảy về đồng đội nên đứng chắn; `open`: chính mình mở giao tranh; `push`: người đẩy lẻ vẫn phải tới giao tranh bắt người; `ride`: bám vào đồng đội. */
const STYLES = {
  dive: {name: 'Áp sát tuyến sau', tags: {dive: 1.5, engage: 0.4, dashes: 0.3, burst: 0.3, poke: -0.5, peel: -0.3},
    win: 'Cả đội cùng áp sát xạ thủ và pháp sư địch, hạ gục rồi rút lui.', avoid: 'Tránh tiến vào riêng lẻ và giao tranh lâu với tướng đỡ đòn.', goal: 'Tiếp cận từ cánh hoặc phía sau khi địch đang lấy Rồng.', beat: 'Giữ đội hình gần nhau, dành khống chế cho kẻ áp sát đầu tiên.'},
  wombo: {name: 'Phối hợp chiêu cuối', tags: {aoe: 1, engage: 1, bigUlt: 0.8, front: 0.2, split: -0.6},
    win: 'Chờ đủ chiêu cuối, một tướng mở giao tranh rồi cả đội dồn chiêu vào cùng vị trí.', avoid: 'Tránh giao tranh khi tướng mở giao tranh chưa có R.', goal: 'Tới Rồng trước, giao tranh ở lối hẹp để chiêu trúng nhiều mục tiêu.', beat: 'Giữ giãn cách, buộc địch dùng chiêu cuối riêng lẻ rồi mới giao tranh lớn.', ride: {beat: 'Địch mạnh khi nhiều chiêu cuối trúng cùng lúc: chỉ giao tranh lớn khi địch đã dùng bớt chiêu cuối.'}},
  poke: {name: 'Cấu rỉa tầm xa', tags: {poke: 1.6, engage: -0.3, dive: -0.5, front: -0.1},
    win: 'Cấu rỉa địch xuống nửa máu trước Rồng hoặc trụ rồi mới giao tranh.', avoid: 'Không để địch áp sát, tránh giao tranh trong hang hẹp.', goal: 'Tới sớm, kiểm soát tầm nhìn quanh hang, cấu rỉa mọi mục tiêu tiến vào.', beat: 'Tránh giằng co tầm xa. Tiếp cận từ cánh hoặc áp sát ngay khi địch sai vị trí.',
    near: {win: 'Đồng đội cấu rỉa địch xuống nửa máu trước, bạn chỉ áp sát khi có mục tiêu thấp máu.', goal: 'Tới sớm, kiểm soát tầm nhìn quanh hang: đồng đội cấu rỉa trước, bạn chờ mục tiêu thấp máu rồi mới áp sát.'},
    hunt: {win: p => `Đồng đội cấu rỉa từ xa trước, bạn vào bắt ${p.prey} khi địch đã dùng bớt chiêu.`, goal: p => `Tới sớm, kiểm soát tầm nhìn quanh hang: đồng đội cấu rỉa trước, bạn chờ cơ hội bắt ${p.prey}.`},
    open: {win: 'Đồng đội cấu rỉa địch xuống nửa máu trước, bạn đứng chắn phía trước rồi mở giao tranh.', goal: 'Tới sớm, kiểm soát tầm nhìn quanh hang: đồng đội cấu rỉa, bạn đứng chắn phía trước rồi mở giao tranh.'},
    post: {win: 'Đồng đội cấu rỉa địch xuống nửa máu trước, bạn đứng chắn phía trước và giữ khống chế cho kẻ áp sát.', goal: 'Tới sớm, kiểm soát tầm nhìn quanh hang: đồng đội cấu rỉa, bạn đứng chắn phía trước.'},
    ride: {win: ({ride: p}) => `Cùng đồng đội cấu rỉa địch xuống nửa máu rồi mới giao tranh: bám ${p.host}, dùng ${p.poke} mỗi khi hồi xong.`, goal: ({ride: p}) => `Tới sớm cùng ${p.host}, dùng ${p.poke} cấu rỉa mọi mục tiêu tiến vào hang.`, beat: 'Tránh giằng co tầm xa: chỉ giao tranh khi địch sai vị trí, để đồng đội tiếp cận từ cánh.'}},
  pick: {name: 'Bắt lẻ', tags: {pick: 1.5, stealth: 0.5, burst: 0.4, roam: 0.5, front: -0.2},
    win: 'Kiểm soát tầm nhìn, bắt lẻ một mục tiêu rồi lấy Rồng hoặc trụ khi hơn quân số.', avoid: 'Tránh giao tranh 5 đấu 5 khi địch còn đủ máu và chiêu.', goal: 'Kiểm soát tầm nhìn quanh Rồng, phục kích trong bụi.', beat: 'Di chuyển theo cặp, không một mình vào khu vực thiếu tầm nhìn.'},
  protect: {name: 'Bảo vệ chủ lực', tags: {peel: 1.2, shield: 0.6, dps: 0.4, late: 0.4, stopsAttacks: 0.3},
    win: 'Cả đội bảo vệ chủ lực để gây sát thương liên tục.', avoid: 'Tránh truy đuổi và để chủ lực lại một mình.', goal: 'Giữ đội hình ở cửa hang, buộc địch phải chủ động áp sát.', beat: 'Buộc địch dùng hết chiêu bảo vệ rồi áp sát, hoặc đẩy lẻ để chia cắt đội hình.', ride: {beat: 'Cả đội buộc địch dùng hết chiêu bảo vệ trước, sau đó mới dồn vào chủ lực.'}},
  front: {name: 'Giao tranh chính diện', tags: {front: 1, dps: 0.7, cc: 0.2, poke: -0.2},
    win: 'Tuyến trước đỡ đòn, tuyến sau tấn công mục tiêu gần nhất rồi tiến dần.', avoid: 'Không để tuyến trước và tuyến sau cách xa nhau.', goal: 'Chiếm vị trí trước cửa hang rồi đẩy lùi địch.', beat: 'Thả diều tuyến trước, tiếp cận xạ thủ từ cánh, tránh đối đầu trực diện.'},
  split: {name: 'Đẩy lẻ', rare: 0.75, tags: {split: 1.6, roam: 0.3, dashes: 0.2, aoe: -0.3},
    win: 'Một tướng đẩy đường xa, bốn tướng giữ chân địch và tránh giao tranh.', avoid: 'Không để địch mở giao tranh 5 đấu 4.', goal: 'Đẩy đường đối diện một phút trước khi Rồng xuất hiện.', beat: 'Giao tranh ngay khi địch thiếu người, không cử hai tướng đi chặn.',
    push: {win: p => `Bạn đẩy đường xa trước, tới giao tranh ngay khi ${p.prey} lộ diện để cả đội hơn quân số.`, avoid: 'Không để địch mở giao tranh khi bạn còn ở xa.', goal: 'Đẩy đường đối diện một phút trước khi Rồng xuất hiện, sau đó hội quân ngay.'}},
  tempo: {name: 'Áp đảo đầu trận', tags: {early: 1.4, roam: 0.4, burst: 0.2, late: -0.6},
    win: 'Giành lợi thế ở đường và rừng, lấy Rồng hoặc Sứ Giả rồi kết thúc sớm.', avoid: 'Tránh kéo dài trận đấu và đổi mạng không cần thiết.', goal: 'Tập trung đủ người trước khi mục tiêu đầu xuất hiện.', beat: 'Giữ máu, nhường mục tiêu đầu khi thiếu người, chờ đủ trang bị.'},
};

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

/** Phần vật lý và phần phép trong sát thương của đội, theo bộ chiêu ở đúng đường; chưa biết đường thì lấy đường quen. */
export function harmOf(data, names, lanes = null) {
  const sum = {ad: 0, ap: 0}, core = data.core && coreOf(data);
  for (const n of names) {
    const r = core && role(core, n, Object.keys(lanes ?? {}).find(l => lanes[l] === n)), w = r ? Math.min(1, r.force / 3000) : 0, one = r ? null : damageOf(data, [n]);
    sum.ad += r ? w * (1 - r.magic) : one.ad; sum.ap += r ? w * r.magic : one.ap;
  }
  return sum;
}
/** Từ mức này trở xuống thì loại sát thương kia coi như không có. */
const LACK = 0.18, lacks = ({ad, ap}) => ad + ap < 1.8 ? null : ap / (ad + ap) < LACK ? 'ap' : ad / (ad + ap) < LACK ? 'ad' : null;

/** Đếm những thứ quyết định một đội đánh thế nào. */
function tally(data, names, lanes = null) {
  const is = (n, ...t) => t.every(x => has(data, n, x)), pick = ok => names.filter(ok), {ad, ap} = harmOf(data, names, lanes);
  const deals = n => is(n, 'dps') || is(n, 'burst'), dash = n => is(n, 'dashes') || is(n, 'dive');
  return {
    n: names.length, ad, ap, front: pick(n => is(n, 'front')), ranged: pick(n => is(n, 'ranged')), stealth: pick(n => is(n, 'stealth')), heal: pick(n => is(n, 'heal')), cc: pick(n => is(n, 'cc')),
    reach: pick(n => is(n, 'dive') || is(n, 'engage')), engage: pick(n => is(n, 'engage')), deals: pick(deals), peel: pick(n => is(n, 'peel') || is(n, 'shield')), late: pick(n => is(n, 'late') && !is(n, 'early')), early: pick(n => is(n, 'early')),
    slow: pick(n => is(n, 'front') && !is(n, 'ranged') && !is(n, 'dashes') && !is(n, 'engage')),
    tank: pick(n => is(n, 'front') && !deals(n) && (is(n, 'engage') || is(n, 'peel')) && !(is(n, 'dashes') && is(n, 'dive'))),
    guard: pick(n => is(n, 'peel') && !is(n, 'front')), assassin: pick(n => !is(n, 'front') && !is(n, 'ranged') && is(n, 'burst') && (dash(n) || is(n, 'stealth'))),
    soft: pick(n => isSquishyCarry(data, n)).sort((a, b) => is(b, 'immobile') - is(a, 'immobile') || is(b, 'dps') - is(a, 'dps')),
    divers: lanes && data.core ? diversOf(coreOf(data), Object.entries(lanes).filter(([, n]) => names.includes(n) && data.core.champions[n])).map(x => x.who) : [],
    carry: pick(n => is(n, 'dps') && !is(n, 'front')).sort((a, b) => is(b, 'ranged') - is(a, 'ranged') || is(b, 'late') - is(a, 'late')),
  };
}

const most = t => Math.max(3, t.n - 1), few = t => t.n < 5 ? 'chưa có' : 'không có', they = t => t.n < 5 ? 'Địch hiện' : 'Địch';
/** Người gây sát thương duy nhất không phải tướng đỡ đòn hay bảo vệ, nếu đội chỉ có đúng một người như vậy. */
const lone = t => { const l = t.deals.filter(n => !t.front.includes(n) && !t.guard.includes(n)); return l.length === 1 ? l[0] : null; };
/** Đội nghiêng hẳn về một phía thì cách đánh do chính điều đó quyết định, không theo lối đánh thông thường. Xét từ trên xuống.
 *  `like`: gần với lối đánh nào. `beat(u, t, we)`: cách đội u thắng đội t này, `we` là lối đánh và lúc mạnh của đội u.
 *  `win`: cách đội này thắng. */
const SHAPES = [
  {id: 'wall', like: 'front', name: 'Bền bỉ, ít sát thương', is: t => t.tank.length >= most(t) && t.deals.length < 2,
    beat: (u, t, we) => lone(t) ? `${they(t)} chỉ có ${lone(t)} gây sát thương chính: khống chế ${lone(t)} trước, sau đó hạ lần lượt tướng đỡ đòn.` : `${they(t)} bền nhưng ít sát thương: kéo dài giao tranh, hạ lần lượt tướng gần nhất${we.ride ? '' : ', đứng giãn cách'}.`,
    win: 'Khống chế liên tiếp từng mục tiêu, dùng lợi thế sau giao tranh để lấy Rồng và trụ.', avoid: 'Tránh truy đuổi, đội ít sát thương nên khó hạ gục mục tiêu bỏ chạy.'},
  {id: 'heavy', like: 'front', name: 'Cận chiến, kém cơ động', is: t => t.slow.length >= most(t),
    beat: (u, t, we) => `${they(t)} ${t.ranged.length ? 'chủ yếu' : 'chỉ'} đánh gần, kém cơ động: ${u.ranged.length > 1 && we.way !== 'front' ? we.near || we.ride ? 'để đồng đội đánh xa thả diều trước, không giao tranh ở lối hẹp.' : 'giữ khoảng cách và thả diều, không giao tranh ở lối hẹp.' : we.way === 'front' ? 'giao tranh ở nơi rộng, dồn sát thương vào từng mục tiêu.' : 'không đối đầu cả nhóm, đẩy nhiều đường để kéo giãn đội hình.'}`,
    win: 'Buộc địch giao tranh trong hang hoặc lối hẹp, cùng tiến một lúc để không bị thả diều.', avoid: 'Tránh truy đuổi tướng cơ động và giằng co tầm xa.'},
  {id: 'bulky', like: 'front', name: 'Toàn tướng đỡ đòn', is: t => t.front.length >= most(t),
    beat: (u, t, we) => lone(t) ? `${they(t)} nhiều tướng đỡ đòn che cho ${lone(t)}: ${we.flank ?? u.reach.length > 0 ? `tiếp cận ${lone(t)} từ cánh, không để tuyến trước giữ chân` : `khống chế ${lone(t)} khi ${lone(t)} tiến lên đánh`}.` : `${they(t)} gần như toàn tướng đỡ đòn: hạ lần lượt tướng gần nhất, cần xuyên giáp hoặc xuyên kháng phép.`,
    win: 'Cùng tiến một lúc, dồn vào mục tiêu gần nhất rồi lấy ngay Rồng hoặc trụ.', avoid: 'Tránh giằng co tầm xa và để địch thả diều.'},
  {id: 'guard', like: 'protect', name: 'Nhiều bảo vệ, ít sát thương', is: t => t.n > 3 && t.guard.length > 2 && t.front.length < 2 && t.deals.filter(n => !t.guard.includes(n)).length < 2,
    beat: (u, t, we) => we.late ? `${they(t)} nhiều bảo vệ nhưng ít sát thương: phát triển an toàn, giao tranh khi đã có đủ trang bị.` : lone(t) ? `${they(t)} dồn bảo vệ cho ${lone(t)}: giao tranh từ sớm, buộc địch dùng hết chiêu rồi hạ ${lone(t)}.` : `${they(t)} nhiều bảo vệ nhưng ít sát thương: chủ động giao tranh từ sớm, dồn cả đội vào từng mục tiêu.`,
    win: 'Đi sát nhau và kéo dài giao tranh để hồi máu, lá chắn phát huy hết tác dụng.', avoid: 'Tránh đi lẻ, đội khó tự hạ gục mục tiêu khi tách nhóm.'},
  {id: 'assassin', like: 'pick', name: 'Dồn sát thương cận chiến', is: t => t.assassin.length > 2 && t.front.length < 2,
    beat: () => 'Địch có nhiều tướng dồn sát thương: luôn đi theo nhóm, giữ khống chế cho kẻ lao vào đầu tiên.',
    win: 'Bắt lẻ liên tục từ sớm, mỗi mạng hạ gục đổi thành trụ hoặc Rồng.', avoid: 'Tránh giao tranh chính diện 5 đấu 5 khi địch còn đủ khống chế.'},
  {id: 'glass', like: 'poke', name: 'Đánh xa, không có đỡ đòn', is: t => t.n > 3 && !t.front.length && t.ranged.length >= most(t),
    beat: (u, t, we) => we.way === 'poke' ? `Địch ${few(t)} tướng đỡ đòn: ${we.near || we.ride ? 'đồng đội ' : ''}gây sát thương từ xa trước, ${we.ride || we.post ? 'cả đội dồn vào' : we.near ? 'bạn áp sát' : 'áp sát'} ngay khi có mục tiêu thấp máu.` : u.reach.length ? `Địch ${few(t)} tướng đỡ đòn: áp sát nhanh từ cánh, không giằng co tầm xa.` : `Địch ${few(t)} tướng đỡ đòn: phục kích trong bụi hoặc sau tường, không giằng co tầm xa.`,
    near: {win: 'Đồng đội gây sát thương từ xa trước, bạn vào khi địch đã thấp máu hoặc vừa áp sát đồng đội.'}, hunt: {win: p => `Đồng đội gây sát thương từ xa trước, bạn vào bắt ${p.prey} khi địch đã dùng bớt chiêu.`}, open: {win: 'Đồng đội gây sát thương từ xa trước, bạn đứng chắn phía trước rồi mở giao tranh.'}, post: {win: 'Đồng đội gây sát thương từ xa, bạn đứng chắn phía trước và giữ khống chế cho kẻ áp sát.'}, ride: {win: ({ride: p}) => `Đồng đội gây sát thương từ xa: bám ${p.host}, dùng ${p.poke} cùng lúc, chỉ tiến lên khi hơn quân số.`},
    win: 'Gây sát thương từ xa, lùi dần khi địch áp sát, chỉ tiến lên khi hơn quân số.', avoid: 'Tránh vào khu vực thiếu tầm nhìn, đội không có người đỡ đòn.'},
  {id: 'late', like: 'late', name: 'Mạnh về cuối trận', is: t => t.n > 3 && t.late.length >= most(t),
    beat: (u, t, we) => we.late ? 'Hai đội đều mạnh về cuối trận: không đổi mạng, giành từng mục tiêu, giữ lượng vàng ngang địch.' : 'Địch cần nhiều thời gian để phát triển: ép giao tranh, lấy Rồng và trụ từ sớm.',
    win: 'Giữ trụ, trao đổi mục tiêu, chờ đủ trang bị rồi mới giao tranh lớn.', avoid: 'Tránh giao tranh sớm, nhường Rồng đầu khi thiếu người.', goal: 'Chỉ tranh Rồng khi đủ người, nếu không thì đẩy trụ ở phía đối diện.'},
];
/** Địch gần như chỉ có một loại sát thương. Biết từ bốn tướng trở lên mới nói. */
const oneType = t => t.n < 4 ? null : {ap: 'ad', ad: 'ap'}[lacks(t)] ?? null;

/** Câu của từng lối đánh chỉ dùng được khi thứ nó nhắc tới có thật trong trận. Trả về null thì phải tìm lối khác. */
const TRUE = {
  // Người đánh từ xa không áp sát cùng đội: nêu ai áp sát và việc của mình. Không ai áp sát được thì đội không đánh lối này.
  dive: (t, u, {me, far, lanes, keep}) => {
    const who = far ? (lanes ? t.divers : t.reach).filter(n => n !== me).slice(0, 2) : [], prey = u.soft.slice(0, 2);
    if (u.n > 2 && !prey.length || far && !who.length) return null;
    return {
      win: far ? `${join(who)} áp sát ${join(prey) || 'tuyến sau của địch'}, bạn ${keep && !who.includes(keep) ? `ở lại bảo vệ ${keep}` : 'gây sát thương theo từ phía sau'}.` : `Cả đội cùng áp sát ${u.n < 3 ? 'tuyến sau của địch' : join(prey)}, hạ gục rồi rút lui.`,
      ...u.n < 3 || u.front.length ? {} : {avoid: far ? 'Tránh tiến lên trước đồng đội, không đi lẻ.' : 'Tránh tiến vào riêng lẻ, chờ cả đội cùng áp sát.'},
    };
  },
  // Biết ai mở giao tranh thì gọi đúng người đó.
  wombo: (t, u, {me, engage}) => { const who = engage === me ? 'bạn' : engage; return !t.engage.length ? null : who ? {win: `Chờ đủ chiêu cuối, ${who} mở giao tranh rồi cả đội dồn chiêu vào cùng vị trí.`, avoid: `Tránh giao tranh khi ${who} chưa có R.`} : {}; },
  poke: t => t.ranged.length > 1 ? {} : null,
  // Bắt lẻ thì nói rõ bắt ai: người mỏng, ưu tiên người không có chiêu cơ động.
  pick: (t, u) => u.n < 3 || !u.soft.length ? {} : {win: `Kiểm soát tầm nhìn, bắt lẻ ${u.soft.slice(0, 2).join(' hoặc ')} rồi lấy Rồng hoặc trụ khi hơn quân số.`, goal: `Kiểm soát tầm nhìn quanh Rồng, phục kích ${u.soft[0]} trong bụi.`},
  // Việc của mình là hạ một người thì phần bảo vệ là của đồng đội.
  protect: (t, u, {me, hits, prey}) => t.carry.length && t.peel.length ? {win: hits && t.carry[0] !== me ? `Đồng đội bảo vệ ${t.carry[0]} để gây sát thương liên tục, bạn lo hạ ${prey}.` : `Cả đội bảo vệ ${t.carry[0]} để gây sát thương liên tục.`, avoid: t.carry[0] === me ? 'Tránh truy đuổi một mình, luôn đứng gần đồng đội.' : hits ? `Hạ được ${prey} thì dừng, không kéo cả đội truy đuổi và để ${t.carry[0]} lại một mình.` : `Tránh truy đuổi và để ${t.carry[0]} lại một mình.`} : null,
  // Đồng đội đẩy lẻ thì nêu tên, bốn người còn lại vẫn có lúc giao tranh. Không ai đẩy lẻ được thì đội không đánh lối này.
  split: (t, u, {me, lanes, pusher, push}) => !lanes || push || pusher === me ? {} : pusher ? {win: `${pusher} đẩy đường xa, cả đội giữ chân địch rồi giao tranh ngay khi địch cử người đi chặn ${pusher}.`} : null,
  front: t => t.front.length && t.deals.some(n => !t.front.includes(n)) ? {} : null,
  // Nói rõ ai mạnh sớm và phải kết thúc trước ai. Người đang thua ở đường của mình thì không tính là mạnh sớm trong trận này.
  tempo: (t, u, {me, losing}) => {
    const able = t.early.filter(n => !losing.includes(n)), early = [...able.filter(n => n === me), ...able.filter(n => n !== me)], who = early.length ? namesFor(me)(early) : null;
    return !who ? null : {win: `${who} mạnh ở đầu trận: giành mục tiêu đầu tiên, ép trụ rồi kết thúc sớm.`, goal: `Tận dụng lúc ${early[0] === me ? who[0].toLowerCase() + who.slice(1) : who} đang mạnh để ép trụ từ sớm, không chờ giao tranh tổng.`, avoid: `Tránh kéo dài trận đấu: ${u.late.length ? `${join(u.late.slice(0, 2))} mạnh dần về cuối trận` : `lợi thế đầu trận của ${early[0] === me ? who[0].toLowerCase() + who.slice(1) : who} giảm dần`}.`};
  },
};
/** Lối đánh thông thường thì đối phó thế nào khi câu chung không hợp với trận này: thứ nó nhắc tới không có, hoặc đội mình cũng đánh lối đó. */
const FACE = {
  wombo: (t, u, we) => we.way === 'wombo' ? 'Hai đội đều mạnh khi giao tranh tổng: chờ địch dùng chiêu cuối trước rồi phản công.' : null,
  poke: (t, u, we) => we.way === 'poke' ? 'Hai đội đều đánh từ xa: giữ tầm nhìn hai bên cánh, tiến lên khi địch vừa dùng chiêu.' : null,
  pick: (t, u, we) => we.way === 'split' ? 'Người đẩy lẻ cần mắt canh hai bên đường, bốn người còn lại đi cùng nhau.' : null,
  tempo: (t, u, we) => we.way === 'tempo' || we.early ? 'Hai đội đều mạnh ở đầu trận: tới Rồng trước địch, tránh đổi mạng khi thiếu người.' : null,
  protect: t => t.peel.length ? null : 'Tiếp cận chủ lực địch từ sớm, trước khi địch đủ trang bị.',
  front: (t, u, we) => we.way === 'front' ? 'Hai đội đều mạnh khi đối đầu: giữ khống chế cho kẻ tiến lên trước, dồn vào một mục tiêu.' : u.ranged.length ? t.soft.length ? `Thả diều tuyến trước, tiếp cận ${t.soft[0]} từ cánh, tránh đối đầu trực diện.` : 'Thả diều tuyến trước, hạ lần lượt tướng gần nhất, tránh đối đầu trực diện.'
    : t.soft.length ? `Tránh đối đầu trực diện, tiếp cận ${t.soft[0]} từ cánh.` : 'Tránh đối đầu trực diện, tách từng tướng ra để hạ gục.',
};

/** Lối đánh mà cách đối phó đội dị đã loại: gặp đội cận chiến kém cơ động thì không lao vào, gặp đội dồn sát thương thì không đi lẻ. */
const UNFIT = {heavy: ['dive', 'front', 'wombo'], late: ['protect'], assassin: ['split'], wall: ['pick']};

/** Đội mạnh lúc nào so với đội kia. Biết từ bốn tướng mỗi bên mới nói. */
export function peakOf(data, us, them) {
  if (us.length < 4 || them.length < 4) return null;
  const a = powerOf(data, us), b = powerOf(data, them), d = a.map((x, i) => x - b[i]);
  return d[0] - d[2] > 0.55 ? 'early' : d[2] - d[0] > 0.55 ? 'late' : null;
}

/** Lối đánh đội này dùng được trong trận: thứ câu đó nhắc tới phải có thật và không bị đội kia hóa giải sẵn. */
function wayOf(data, names, others, lead = null, {me = null, losing = [], ...seat} = {}) {
  if (!names.includes(me)) seat = {};
  const t = tally(data, names, seat.lanes); if (t.deals.includes(lead)) t.carry = [lead, ...t.carry.filter(n => n !== lead)];
  const u = tally(data, others), shape = SHAPES.find(s => s.is(t)), foe = others.length > 2 ? SHAPES.find(s => s.is(u)) : null, order = lean(data, names);
  const fits = order.map(({id}) => ({id, more: TRUE[id] ? TRUE[id](t, u, {me, losing, ...seat}) : {}})).filter(x => x.more), slow = peakOf(data, names, others) === 'late', found = fits.find(x => !UNFIT[foe?.id]?.includes(x.id) && !(slow && x.id === 'tempo')) ?? fits[0];
  return {t, shape, top: order[0], style: {...STYLES[found.id], ...found.more}, plan: shape?.name ?? STYLES[found.id].name, way: shape?.like ?? found.id};
}

/** Đọc đội `names` khi gặp đội `others`: nghiêng về đâu (`name`), nên đánh lối nào trong trận này (`plan`), thắng bằng cách nào, đội kia nên đối phó ra sao và cần lưu ý gì. `lead`: người cả đội dồn sự bảo vệ vào, khi đã biết; `seat.me`: người đang chơi, được gọi là "bạn"; `seat.losing`: những người yếu hơn ở đường của mình; `seat.facing`: lối đánh đội kia đã chọn, để hai phía không nói trái nhau;
 *  `seat.near`: người chơi đánh gần; `seat.post`: đánh gần nhưng không có chiêu nào đưa tới địch, chỉ có chiêu nhảy về đồng đội; `seat.ride`: người chơi bám vào đồng đội (kết quả của `rideLines`); phần còn lại của `seat` do `dutyOf` tính từ nhiệm vụ. */
export function readTeam(data, names, others = [], lead = null, seat = {}) {
  if (names.length < 3) return null;
  const {t, shape, top, style, plan, way} = wayOf(data, names, others, lead, seat), u = tally(data, others, seat.lanes && others.includes(seat.me) ? seat.lanes : null), peak = peakOf(data, others, names);
  const we = {way: seat.facing ?? (others.length > 2 ? wayOf(data, others, names).way : null), early: peak === 'early', late: peak === 'late'};
  if (we.way === 'late') we.late = true;
  Object.assign(we, {near: seat.near, ride: seat.ride, post: seat.post || seat.open});
  if (seat.lanes && others.includes(seat.me)) we.flank = u.divers.length > 0;
  // Phần việc riêng của người chơi chỉ có ở đội mình và ở cách đối phó; cách thắng của đội kia thì nói về đội kia.
  const ours = names.includes(seat.me), jobs = ['push', 'open', 'post', 'hunt', seat.ride ? 'ride' : 'near'].filter(k => seat[k]), say = (x, part) => { const own = ours || part === 'beat' ? jobs.map(k => x?.[k]?.[part]).find(Boolean) : null; return typeof own === 'function' ? own(seat) : own ?? x?.[part]; };
  const type = oneType(t), hidden = t.stealth;
  const note = hidden.length > 2 ? `Địch có ${join(hidden.slice(0, 3))} tàng hình: giữ chiêu diện rộng cho lúc địch lộ diện.`
    : t.heal.length > 2 ? 'Địch hồi máu nhiều: ít nhất hai người cần mua trang bị giảm hồi máu.'
    : type ? `Địch gần như chỉ có sát thương ${type === 'ad' ? 'vật lý: cả đội ưu tiên giáp' : 'phép: cả đội ưu tiên kháng phép'}.`
    : t.n > 4 && t.cc.length < 2 && u.reach.length ? `Địch gần như không có khống chế: ${u.reach[0]} có thể áp sát trước.` : null;
  return {
    way, shape: shape?.id ?? null, id: top.id, by: top.by, name: shape?.name ?? STYLES[top.id].name, plan, goal: shape ? say(STYLES[shape.like], 'goal') ?? shape.goal : say(style, 'goal'), note,
    win: say(shape, 'win') ?? say(style, 'win'), avoid: shape?.avoid ?? say(style, 'avoid'), beat: shape?.beat(u, t, we) ?? FACE[top.id]?.(t, u, we) ?? say(STYLES[top.id], 'beat'),
  };
}

/** Sức đầu, giữa, cuối trận, thang 1 tới 3. */
export function powerOf(data, names) {
  if (!names.length) return null;
  const one = n => has(data, n, 'early') ? has(data, n, 'late') ? [2.5, 1.6, 2.8] : [3, 2.2, 1.4] : has(data, n, 'late') ? [1.2, 2, 3] : [2, 2.2, 2];
  return [0, 1, 2].map(i => names.reduce((s, n) => s + one(n)[i], 0) / names.length);
}

/** Người gây sát thương chính, người mở giao tranh, người bảo vệ. Không có thì null. */
export function rolesOf(data, names, lanes = {}, lead = null) {
  const is = (n, t) => has(data, n, t), best = (rate, ok) => names.filter(ok).sort((a, b) => rate(b) - rate(a))[0] ?? null;
  const carry = ['dps', 'burst', 'poke'].some(t => lead && is(lead, t)) ? lead : best(n => (is(n, 'dps') ? 2 : 0) + (is(n, 'late') ? 1 : 0) + (lanes.dragon === n ? 1.5 : 0) + (is(n, 'front') ? -1.5 : 0) + (is(n, 'burst') ? 0.6 : 0), n => is(n, 'dps') || is(n, 'burst') || is(n, 'poke'));
  const engage = [n => is(n, 'engage'), n => n !== carry && ableToOpen(data, n)].reduce((who, ok) => who ?? best(n => (is(n, 'front') ? 2 : 0) + (is(n, 'bigUlt') ? 1 : 0) + (is(n, 'cc') ? 1 : 0) + (n === carry ? -2 : 0), ok), null);
  const peel = best(n => (is(n, 'shield') ? 1 : 0) + (lanes.support === n ? 1 : 0) + (n === engage ? -1.5 : 0), n => n !== carry && is(n, 'peel'));
  return {carry, engage, peel};
}

/** Nhãn gán tay bỏ sót vài tướng mở giao tranh được như Braum, Poppy, Volibear: hỏi thêm Lab ở những đường tướng này hay đi. */
export const ableToOpen = (data, n) => Boolean(data.core) && Object.keys(data.builds[n] ?? {}).some(l => leadOf(coreOf(data), [[l, n]]));
/** Những chỗ đội còn thiếu, kèm việc nên làm để đỡ. Chưa đủ ba tướng thì chưa nói. */
export function gapsOf(data, names, others = [], seat = {}) {
  if (names.length < 3) return [];
  const wall = others.length > 2 && SHAPES.find(s => s.is(tally(data, others)))?.id === 'wall';
  const none = t => !names.some(n => has(data, n, t)), many = t => names.filter(n => has(data, n, t)), type = lacks(harmOf(data, names, seat.lanes)), out = [], at = n => Object.keys(seat.lanes ?? {}).find(l => seat.lanes[l] === n);
  // Người không có nhãn đỡ đòn nhưng ở đường này đủ bền để đứng chắn thì đội không thiếu việc đó.
  if (none('front') && !(data.core && names.some(n => solid(role(coreOf(data), n, at(n)))))) out.push({id: 'front', text: wall && !seat.ride ? seat.near ? 'Không có tướng đỡ đòn: không cùng tiến vào một chỗ, tránh để địch khống chế cả nhóm.' : 'Không có tướng đỡ đòn: giữ khoảng cách, không để địch khống chế cả nhóm.' : 'Không có tướng đỡ đòn: giao tranh nhanh rồi rút, tránh kéo dài.'});
  if (none('engage') && !names.some(n => ableToOpen(data, n))) out.push({id: 'engage', text: 'Thiếu tướng mở giao tranh: chiếm vị trí trước, buộc địch chủ động.'});
  if (many('cc').length < 2) out.push({id: 'cc', text: 'Ít khống chế: khó giữ chân mục tiêu, chỉ truy đuổi khi hơn quân số.'});
  if (type === 'ap') out.push({id: 'ap', text: 'Gần như chỉ có sát thương vật lý, địch dễ lên giáp.'});
  if (type === 'ad') out.push({id: 'ad', text: 'Gần như chỉ có sát thương phép, địch dễ lên kháng phép.'});
  if (none('dps')) out.push({id: 'dps', text: `Thiếu sát thương liên tục: khó hạ ${others.length > 4 && !others.some(n => has(data, n, 'front')) ? '' : 'tướng đỡ đòn và '}Baron.`});
  // Chỉ người trong nhóm này mới cần đứng xa hơn; người khác thì được dặn giúp họ.
  const weak = names.filter(n => has(data, n, 'immobile') && isSquishyCarry(data, n)), own = weak.includes(seat.me), soft = own ? [seat.me, ...weak.filter(n => n !== seat.me)] : weak;
  if (none('peel') && soft.length) out.push({id: 'peel', text: `Không có tướng bảo vệ ${join(soft.slice(0, 2).map(n => n === seat.me ? 'bạn' : n))}: ${!seat.me || own ? 'giữ khoảng cách xa hơn' : seat.near ? 'quay lại ngay khi có kẻ áp sát tuyến sau' : 'đứng gần để đánh ngay kẻ áp sát'}.`});
  return out;
}

/** Việc của người chơi, để câu về cả đội không trái với nhiệm vụ. `lab`: phần giao tranh của Lab; `hunts`: người đẩy lẻ vẫn tới giao tranh bắt người (`joins` trong play.js). */
export function dutyOf(data, {me, lane, allies}, {lab, kind, prey, near, tough, hunts, engage, keep}) {
  const lanes = {...allies, [lane]: me}, core = Boolean(data.core && lab), close = core && near && lab.thin, hits = close && !tough && ['enter', undefined].includes(lab.job) && ['burst', 'brawl', 'split'].includes(kind);
  return {lanes, engage, keep, prey, hits, push: hunts, hunt: hits && Boolean(lab.cage), open: near && kind === 'open', post: near && tough, far: core && !near, pusher: kind === 'split' ? me : Object.keys(allies).filter(l => splits(data, allies[l], l)).map(l => allies[l])[0] ?? null};
}
/** Người mà câu giao tranh dặn phải giữ: người bảo vệ thì Lab nói thẳng, người đỡ đòn và người mở giao tranh thì quay về cạnh người này. Chỉ tính người gây sát thương, vì cả đội giữ họ. */
export function keptOf(data, draft, lab, tough) {
  const who = !lab || draft.live && !lab.job ? null : lab.ward ?? (lab.job === 'open' || tough && lab.job === 'enter' ? clashPlan(coreOf(data), draft)?.ward : null);
  return who && ['dps', 'burst', 'poke'].some(t => has(data, who, t)) ? who : null;
}
/** Mục tiêu đầu tiên đã chọn là Sứ Giả thì lối đánh cùng mốc không kéo cả đội tới hang Rồng. Người ở đường Rồng được dặn giữ trụ nên câu này nói về các mục tiêu sau. */
export const goalAt = (text, side, lane) => side !== 'baron' ? text : ['dragon', 'support'].includes(lane) ? text.replace('ở cửa hang', 'quanh mục tiêu lớn').replace('cửa hang', 'mục tiêu lớn').replace(/Tới Rồng trước/, 'Tới mục tiêu lớn trước địch').replace('nhiều mục tiêu', 'nhiều người').replaceAll('Rồng', 'mục tiêu lớn') : text.replace('cửa hang', 'hang Sứ Giả').replaceAll('Rồng', 'Sứ Giả');

export function readComp(data, names, lanes = {}, others = []) {
  const {ad, ap} = harmOf(data, names, lanes);
  return {known: names.length, style: readTeam(data, names, others), gaps: gapsOf(data, names, others), ad: ad + ap ? ad / (ad + ap) : null, power: powerOf(data, names), roles: rolesOf(data, names, lanes)};
}
