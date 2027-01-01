// Nói chuyện với Claude: gom kết luận của Core và Lab về trận này thành chữ, giao việc, rồi đọc lại câu trả lời.
// Hàm thuần: không gọi Claude ở đây (ai.js gọi). Chỉ có trong bản dùng với AI, bản chạy offline không dùng tới.
import {LANES, LANE_VN, LANE_NAME as LANE, lanesOf, facing, join, plain, num, date} from './base.js';
import {patchEffect} from './patch.js';
import {readTeam, gapsOf, powerOf} from './team.js';
import {duel} from './lab.js';
import {combos} from './why.js';
import {scorePick, suggestPicks, suggestBans, assignLanes} from './pick.js';
import {ORDER, mineOf, banNames, draftDone, readState} from './state.js';
import {search} from './search.js';
import {speak} from './speak.js';
import {makeBuild} from './build.js';
import {makePlan, planText} from './play.js';
import {rideLines} from './tell.js';
import {runLive} from './live.js';
import {timesOf} from './map.js';

const DMG = {ad: 'vật lý', ap: 'phép', mix: 'hỗn hợp'};
/** Nghĩa của từng từ trong abilities.json. */
const ABILITY = {
  suppress: 'áp chế', stasis: 'ngưng đọng', banish: 'đưa đi nơi khác', knockup: 'hất tung', stun: 'làm choáng', charm: 'mê hoặc', fear: 'gây sợ hãi', taunt: 'khiêu khích', sleep: 'ru ngủ', polymorph: 'biến hình', pull: 'kéo', push: 'đẩy lùi', root: 'trói chân', trap: 'giam mục tiêu', silence: 'câm lặng',
  cond: 'khống chế cần điều kiện', hit: 'kèm theo đòn đánh', aimed: 'chỉ định mục tiêu', group: 'trúng nhiều người', shot: 'đạn bay, chặn được', long: 'giữ chân lâu', lock: 'giữ chân chắc chắn', dash: 'lướt', onhit: 'chỉ lướt được khi trúng mục tiêu', blink: 'dịch chuyển tức thời', unstoppable: 'không thể bị ngắt', channel: 'phải vận chiêu, ngắt được',
  guard: 'chặn chiêu', immune: 'miễn khống chế', cleanse: 'giải khống chế', ally: 'dùng được cho đồng đội', wall: 'chặn đạn bay', ground: 'chặn lướt', dodge: 'né đòn đánh', blind: 'làm mù', weaken: 'giảm sức mạnh đòn đánh', thorns: 'phản sát thương đòn đánh', untouchable: 'không thể bị nhắm tới', save: 'cứu mạng', undying: 'giữ không chết trong vài giây', finish: 'kết liễu mục tiêu thấp máu', far: 'miễn sát thương từ ngoài vùng',
  steal: 'cướp chiêu cuối', sight: 'phát hiện tàng hình', invis: 'tàng hình', sneak: 'di chuyển trên bản đồ khi tàng hình', anchor: 'phải có địa hình ở gần để móc vào', follow: 'mạnh khi mục tiêu đã bị khống chế', escort: 'bay tới đồng đội', ferry: 'đưa đồng đội vào giao tranh', haste: 'tăng tốc đồng đội', reach: 'tăng tầm bắn cho đồng đội', link: 'nối theo khống chế của đồng đội', needsAir: 'cần mục tiêu bị hất tung', ball: 'đặt lên đồng đội rồi kích hoạt', proc: 'đồng đội cùng đánh để kích hoạt',
};
/** Nghĩa của từng nhãn trong champions.json. */
const TRAIT = {
  cc: 'có khống chế cứng', ranged: 'đánh xa', aoe: 'sát thương diện rộng', dps: 'sát thương liên tục', dashes: 'cơ động', burst: 'dồn sát thương nhanh', front: 'đỡ đòn', immobile: 'không có chiêu cơ động', dive: 'áp sát hàng sau', engage: 'mở giao tranh', late: 'mạnh cuối trận', early: 'mạnh đầu trận', attacks: 'dựa vào đòn đánh', poke: 'cấu rỉa', bigUlt: 'chiêu cuối ảnh hưởng lớn', peel: 'bảo vệ đồng đội',
  heal: 'hồi máu', projectile: 'dựa vào đạn bay', antitank: 'hạ được tướng đỡ đòn', shield: 'tạo lá chắn', leap: 'lướt vào giao tranh', pick: 'bắt lẻ', split: 'đẩy lẻ', stealth: 'tàng hình', reset: 'càng hạ gục càng mạnh', bigHeal: 'hồi máu rất nhiều', roam: 'đảo đường', stopsCC: 'chặn hoặc giải khống chế', stopsAttacks: 'vô hiệu đòn đánh', stopsProjectiles: 'chặn đạn bay', stopsDashes: 'chặn lướt', resistsMagic: 'có sẵn kháng phép', stealsUlt: 'cướp chiêu cuối', stopsPoke: 'chặn cấu rỉa',
};
const GIVES = {ad: 'sát thương vật lý', ap: 'sức mạnh phép', armor: 'giáp', mr: 'kháng phép', armorPen: 'xuyên giáp', magicPen: 'xuyên kháng phép', antiheal: 'giảm hồi máu', antishield: 'giảm lá chắn'};

const say = (list, dict) => list.map(x => dict[x] ?? x).join(', ');
const fill = s => s.replaceAll('{t}', 'mục tiêu mỏng nhất').replaceAll('{c}', 'chủ lực của đội');
const names = at => LANES.map(l => at[l]).filter(Boolean);
const sides = d => ({us: {...d.allies, ...d.me ? {[d.lane]: d.me} : {}}, them: d.enemies});
const box = (title, lines) => lines.length ? `${title}\n${lines.join('\n')}` : '';
const blocks = l => l.filter(Boolean).join('\n\n');

/** Một tướng gói trong một dòng: vai trò, đặc điểm, chiêu nào làm được gì. */
export function about(data, name) {
  const c = data.champions[name], kit = Object.entries(data.abilities?.[name] ?? {}).map(([s, f]) => `${s === 'P' ? 'nội tại' : s} ${say(f.split(' '), ABILITY)}`);
  return speak(`- ${name}: ${c.role}. Sát thương ${DMG[c.dmg]}. Đặc điểm: ${say(c.tags, TRAIT)}.${kit.length ? ` Chiêu cần nhớ: ${kit.join('; ')}.` : ''}`);
}

/** Tướng hiếm lấy số ở nhóm khác (`few`), nên nói rõ nhóm nào; số nào nguồn không ghi (null) thì bỏ. */
const rate = (data, n, lane) => {
  const r = data.meta.lanes[lane]?.[n], f = data.meta.few?.[n]?.[lane], say = ([win, pick, ban]) => [['thắng', win], ['chọn', pick], ['cấm', ban]].filter(x => x[1] != null).map(([w, x]) => `${w} ${num(x)}%`).join(', ');
  return r ? say(r) : f ? `ít được chọn; số ở nhóm khác (${f[3]}): ${say(f)}` : 'ít được chọn ở vị trí này nên chưa có số liệu';
};
const patched = (data, n, lane) => { const p = patchEffect(data, n, lane); return p ? `, ${p.dir > 0 ? 'được tăng' : 'bị giảm'} sức mạnh ở bản ${p.v}` : ''; };
const buy = (data, b) => b.items.map((i, k) => `${k + 1}. ${data.items[i.name].vn}${i.note ? ` (${i.note}${i.early ? `; mua ${data.parts[i.early.name]} trước` : ''})` : ''}`).join('; ');

/** Mọi điều Core và Lab biết về trận đang có. */
export function factsText(data, draft, {red = null} = {}) {
  const {me, lane} = draft, {us, them} = sides(draft), team = at => LANES.map(l => `${LANE[l]} ${at[l] ?? 'chưa biết'}`).join(', '), all = [...names(us), ...names(them)];
  const out = [box('TRẬN NÀY', [`Người chơi: ${me ? `${me}, ${LANE_VN[lane]}` : `chưa chọn tướng, ${LANE_VN[lane]}`}${!me && draft.plan ? `, dự định chơi ${draft.plan}` : ''}`, `Đội ta: ${team(us)}`, `Đội địch: ${team(them)}`, `Đã cấm: ${draft.bans?.join(', ') || 'chưa có'}`])];
  const line = (n, foe) => `${about(data, n)} ${foe ? `Đề phòng: ${data.champions[n].threat}` : `Đầu trận: ${data.champions[n].early} Giao tranh: ${fill(data.champions[n].fight)}`}`;
  out.push(box('TƯỚNG ĐỘI TA', names(us).map(n => line(n))), box('TƯỚNG ĐỘI ĐỊCH', names(them).map(n => line(n, true))));

  const vs = [], on = (a, b) => names(a).flatMap(x => names(b).map(y => [x, y]));
  for (const [a, b] of [...on(us, them), ...on(them, us)]) for (const c of data.counters) if (c.by === a && c.vs === b) vs.push(`- ${a} khắc chế ${b} (mức ${c.power}/5): ${c.why}.`);
  for (const at of [us, them]) for (const s of data.synergies) if (names(at).includes(s.a) && names(at).includes(s.b) && (!s.bound || facing(...[s.a, s.b].map(n => LANES.find(l => at[l] === n))))) vs.push(`- ${at === us ? 'Đội ta' : 'Đội địch'}: ${s.why}.`);
  if (me) {
    for (const l of LANES) if (facing(l, lane) && them[l]) { const tip = data.duels.find(([a, b]) => a === me && b === them[l])?.[2]; vs.push(`- Đấu đường với ${them[l]}: ${tip ?? duel(data, me, them[l], lane)}`); }
    for (const l of LANES) if (draft.allies[l]) { const n = draft.allies[l], [best] = combos(data, me, n, null, facing(l, lane)); if (best) vs.push(`- Phối hợp với ${n}: ${best.text}`); }
  }
  out.push(box('TƯƠNG TÁC', [...new Set(vs)]));

  const stats = LANES.flatMap(l => [us[l], them[l]].filter(Boolean).map(n => `- ${n} (${LANE[l]}): ${rate(data, n, l)}${patched(data, n, l)}`));
  if (stats.length) out.push(box(`SỐ LIỆU ngày ${date(data.meta.date)}, ${data.meta.source}, ${data.meta.tier}`, stats));

  const mine = readTeam(data, names(us), names(them)), foe = readTeam(data, names(them), names(us)), notes = [];
  if (mine) notes.push(`- Lối chơi của đội ta: ${mine.plan}. ${mine.win}`);
  if (foe) notes.push(`- Lối chơi của đội địch: ${foe.name}. Cách đối phó: ${me ? makePlan(data, draft, {red}).theirs?.beat ?? foe.beat : foe.beat}`);
  if (me && rideLines(data, draft)) notes.push(`- ${me} bám vào đồng đội: khi đang bám thì địch không nhắm tới được. Lời khuyên về chỗ đứng, lùi hay né là của người được bám; việc của ${me} là bám ai, dùng chiêu lúc nào, rời ra lúc nào.`);
  if (names(us).length > 1) for (const g of gapsOf(data, names(us), names(them))) notes.push(`- Điểm yếu của đội ta: ${g.text}`);
  if (all.length > 5 && names(us).length > 2 && names(them).length > 2) { const p = (at, x) => powerOf(data, names(at))[x].toFixed(1); notes.push(`- Sức mạnh đầu, giữa, cuối trận (thang 3): đội ta ${[0, 1, 2].map(i => p(us, i)).join(', ')}; đội địch ${[0, 1, 2].map(i => p(them, i)).join(', ')}.`); }
  notes.push(`- Mốc thời gian: ${timesOf(data).map(t => `${t.what} ${t.at}`).join(', ')}. Rồng và Sứ Giả xuất hiện cùng lúc ở hai phía sông.`);
  if (me) {
    const p = makePlan(data, draft, {red}), edge = {1: 'đội ta có lợi thế', 0: 'cân bằng', [-1]: 'đội ta bất lợi'};
    notes.push(...planText(data, draft, p).split('\n').slice(1).map(x => `- ${x}`), ...p.threats.filter(t => t.tip).map(t => `- Trước ${t.name}: ${t.tip}`), ...p.lanes.map(l => `- ${LANE[l.lane]}: ${edge[l.edge]}${l.why ? `. ${l.why}` : '.'}`), ...p.map.times.filter(t => t.id !== 'first').map(t => `- ${t.what} (${t.at}): ${t.lines.join(' ')}`), ...[p.map.target, ...p.map.wards].filter(Boolean).map(x => `- ${x}`), `- Chỉ khi địch đang đánh Rồng hoặc Baron: ${p.map.steal}`, `- Khi bất lợi: ${p.states.behind}`, `- Khi lợi thế: ${p.states.ahead}`);
    if (!data.builds[me]?.[lane]) notes.push(`- ${me} hiếm khi đi vị trí này, trang bị bên dưới mượn từ ${LANE_VN[lanesOf(data, me)[0]]}.`);
  }
  out.push(box('NHẬN ĐỊNH SẴN', [...new Set(notes)]));
  if (me) {
    const b = makeBuild(data, draft), item = n => data.items[n]?.vn ?? n;
    out.push(box('TRANG BỊ TÍNH SẴN', [`- Theo trận: ${buy(data, b)}`, ...b.why ? [`- Lý do: ${b.why}`] : [], ...['ahead', 'behind'].map(m => `- Khi ${m === 'ahead' ? 'lợi thế' : 'bất lợi'}: ${buy(data, makeBuild(data, draft, m))}`), ...b.swaps.map(s => `- Có thể đổi: ${item(s.item)} thay ${item(s.out)}. ${s.when}`),
      `- Khởi đầu ${item(b.start)}. Phép: ${b.spells.map(s => data.spells[s]).join(', ')}. Ngọc: ${b.runes.map(r => data.runes[r].vn).join(', ')}. Ưu tiên nâng ${b.skill[0]} rồi ${b.skill[1]}.`]));
  }
  return speak(blocks(out));
}

const SPOKEN = 'đừng, hay (nghĩa là thường), tung chiêu, cú lướt, lên đồ, nhé, cô ấy, anh ấy, nó';
const RULES = `Bạn là trợ lý trước trận cho một người chơi Liên Minh Huyền Thoại: Tốc Chiến (Wild Rift). Người chơi đang ở màn hình cấm chọn hoặc tải trận, đọc trên điện thoại và chỉ có dưới một phút.

Cách suy nghĩ
- Xét cả mười tướng cùng lúc: ai mở giao tranh, ai gây sát thương chính, chiêu nào của bên này vô hiệu chiêu nào của bên kia, đội hình có gì khác thường.
- Mỗi lời khuyên phải gắn với trận này, nêu rõ tên tướng, chiêu hoặc trang bị. Câu nào đúng với mọi trận thì bỏ.
- Phần dữ liệu bên dưới đúng với phiên bản đang chơi. Nhiều tướng trong Tốc Chiến có bộ chiêu và trang bị khác bản máy tính, nên khi trí nhớ của bạn khác dữ liệu thì theo dữ liệu.
- Phần NHẬN ĐỊNH SẴN và TRANG BỊ TÍNH SẴN do một bộ luật viết tay tạo ra. Dùng làm điểm xuất phát, kiểm tra lại, và chọn khác đi khi trận này có lý do cụ thể.
- Chỗ chưa biết, chẳng hạn địch chưa chọn đủ, thì nói theo khả năng dễ xảy ra nhất và ghi rõ là dự đoán.
- Chỉ nói một tướng áp sát, lướt, kéo hay khống chế được khi dòng của tướng đó có ghi, và gọi đúng số chiêu ghi ở đó. Tướng hỗ trợ không ăn lính.
- Chỉ nhắc phép bổ trợ có trong TRANG BỊ TÍNH SẴN: người chơi không mang phép nào khác.
- Mỗi ý chỉ viết một lần trong cả bài: phần sau không nhắc lại điều phần trước đã nói. Không có gì mới thì viết ít dòng hơn.
- Không tự đặt ra con số: chỉ nêu tỉ lệ thắng, sát thương, thời gian hồi chiêu khi con số đó có trong dữ liệu.

Cách viết
- Tiếng Việt, văn viết, câu ngắn, mỗi dòng tối đa 25 từ. Gọi người chơi là "bạn".
- Không dùng từ văn nói như ${SPOKEN}. Nhắc tới tướng thì gọi tên, không dùng đại từ.
- Dùng thống nhất: đội ta, đội địch, tướng đỡ đòn, chiêu cơ động, cấu rỉa, áp sát, khống chế, trang bị, giao tranh, lợi thế, bất lợi. Giữ nguyên tên tướng tiếng Anh.
- Gọi chiêu theo bản tiếng Việt của trò chơi: nội tại, chiêu 1, chiêu 2, chiêu 3, chiêu cuối. Không viết Q, W, E, R.
- Không mở đầu, không kết luận, không nhắc tới dữ liệu, bộ luật hay chính bạn.
- Tên trang bị, ngọc và phép chỉ lấy trong DANH MỤC, chép đúng từng chữ và đặt trong hai lớp ngoặc vuông, ví dụ [[Giáp Gai]].`;

/** Những thứ có thật trong trò chơi, để Claude không khuyên mua món không tồn tại. */
function catalog(data) {
  const goods = Object.values(data.items).filter(i => !i.start), one = ([n, i]) => `${i.vn} (${n})${i.gives?.length ? `: ${say(i.gives, GIVES)}` : ''}`, rows = Object.entries(data.items).filter(([, i]) => !i.start && !i.boots && i.group !== 'quest');
  const groups = [...new Set(goods.map(i => i.group).filter(g => g && g !== 'quest'))].map(g => goods.filter(i => i.group === g).map(i => i.vn).join(', '));
  return blocks([box('DANH MỤC TRANG BỊ', rows.map(one)), box('GIÀY, mỗi bộ có đúng một đôi', Object.entries(data.items).filter(([, i]) => i.boots).map(one)), `TRANG BỊ HỖ TRỢ, chỉ dành cho vị trí hỗ trợ: ${goods.filter(i => i.group === 'quest').map(i => i.vn).join(', ')}`,
    box('KHÔNG MUA HAI TRANG BỊ TRONG CÙNG MỘT DÒNG', groups), `NGỌC: ${Object.values(data.runes).map(r => r.vn).join(', ')}`, `PHÉP: ${Object.values(data.spells).join(', ')}`]);
}
const brief = (data, draft, opt) => blocks([RULES, catalog(data), factsText(data, draft, opt)]);

const FORMAT = 'Trả lời bằng đúng các phần sau, đúng thứ tự. Mỗi phần mở bằng một dòng "## mã phần", mỗi ý một dòng, các ô trong một dòng cách nhau bằng dấu |. Không thêm phần khác, không dùng định dạng khác.';

/** Bản phân tích đầy đủ cho ba trang Trước trận, Trang bị và Kế hoạch. Phần cần đọc trước được viết trước. */
export function analysisPrompt(data, draft, opt) {
  const {lane, enemies} = draft, foes = names(enemies), across = LANES.filter(l => facing(l, lane) && enemies[l]).map(l => enemies[l]);
  const start = lane === 'jungle' ? 'Hai tới ba dòng: hướng đi rừng, đường nên gank đầu tiên và lý do, cách xử lý tướng rừng địch.' : `Hai tới ba dòng: cách đấu đường với ${across.length ? join(across) : 'đối thủ dễ gặp nhất'}, thời điểm trao đổi và chiêu cần chờ.`;
  return blocks([brief(data, draft, opt), `VIỆC CẦN LÀM: viết kế hoạch cho ${draft.me ?? 'người chơi'} trong trận này. ${FORMAT}`,
    ['## thang', 'Một tới hai dòng: đội ta thắng trận này bằng cách nào và phần việc của bạn trong đó.', '## duong', start, '## giao-tranh', 'Hai dòng: nhắm vào ai, vào giao tranh lúc nào, dùng chiêu theo thứ tự nào, phối hợp với ai.',
      '## doi-thu', `${foes.length ? `Mỗi tướng địch một dòng (${foes.join(', ')})` : 'Mỗi tướng địch một dòng'}, nguy hiểm nhất đứng trước: Tên tướng | chiêu cần chú ý và việc bạn cần làm`,
      '## trang-bi', 'Đúng sáu dòng theo thứ tự mua, trong đó có đúng một đôi giày: [[Tên trang bị]] | lý do gắn với trận này, tối đa 12 từ', '## loi-the', 'Dòng đầu chỉ ghi hai trang bị nên mua ngay sau trang bị đầu tiên khi lợi thế: [[Tên]] [[Tên]]. Dòng sau: cách chơi khi lợi thế.', '## bat-loi', 'Như phần trên, cho lúc bất lợi.',
      '## doi-do', 'Một tới ba dòng: [[Trang bị mua thêm]] | [[Trang bị bỏ ra]] | tình huống cần đổi', '## dau-tran', 'Một tới hai dòng.', '## giua-tran', 'Một tới hai dòng.', '## cuoi-tran', 'Một tới hai dòng.', '## muc-tieu', 'Ba tới năm dòng theo thời gian, việc của bạn ở từng mốc với hai đội hình này: Phút 1:30, Phút 6, Phút 11, Phút 19 hoặc Cắm mắt | việc cần làm. Mốc nào không có gì riêng thì bỏ.'].join('\n')]);
}

/** Gợi ý chọn hoặc gợi ý cấm cho người chơi. */
export function picksPrompt(data, draft, kind) {
  const pool = Object.entries(draft.pool ?? {}), main = pool.filter(([, l]) => l === 2).map(([n]) => n), can = pool.filter(([, l]) => l === 1).map(([n]) => n);
  if (kind === 'ban') {
    const l = suggestBans(data, draft, 12);
    return blocks([brief(data, draft), speak(box('TƯỚNG ĐÁNG CẤM THEO BỘ LUẬT', l.map(s => `${about(data, s.name)} ${LANE[s.lane]}, ${rate(data, s.name, s.lane)}. ${s.reasons[0].text}`))), ...main.length ? [`Người chơi dự định chọn: ${main.join(', ')}.`] : [],
      `VIỆC CẦN LÀM: người chơi chỉ được cấm một tướng. Chọn tướng người chơi nên cấm, vừa nguy hiểm với riêng trận này vừa hay gặp. Viết đúng ba dòng: dòng đầu là tướng nên cấm, hai dòng sau là dự phòng khi tướng đó đã bị cấm. Không chọn tướng đã cấm hoặc đã chọn, không nói về việc đội địch nên cấm ai. ${FORMAT}`, `## nen-cam\nTên tướng | lý do gắn với ${draft.me ?? draft.plan ?? 'vị trí của bạn'} và đội hình đang có, tối đa 18 từ`]);
  }
  const list = suggestPicks(data, draft, 12).picks;
  return blocks([brief(data, draft), speak(box('ỨNG VIÊN THEO BỘ LUẬT', list.map(s => `${about(data, s.name)} ${rate(data, s.name, draft.lane)}. ${s.all.filter(r => r.kind !== 'meta').slice(0, 5).map(r => r.text).join(' ')}`))),
    ...main.length ? [`Người chơi dự định chọn: ${main.join(', ')}. Đưa tướng này vào ba gợi ý nếu hợp trận.`] : [], ...can.length ? [`Tướng người chơi thường dùng: ${can.join(', ')}.`] : [],
    `VIỆC CẦN LÀM: chọn ba tướng hợp nhất cho người chơi ở vị trí ${LANE[draft.lane]}, hợp nhất đứng trước. Tính cả những tướng địch và đồng đội chưa chọn. Được chọn ngoài danh sách ứng viên. Không chọn tướng đã cấm hoặc đã chọn. ${FORMAT}`,
    '## nen-chon\nTên tướng | lý do chính gắn với đội hình hai bên, tối đa 18 từ | điều cần lưu ý khi chọn, tối đa 14 từ\n## nen-tranh\nMột dòng: Tên tướng phổ biến ở vị trí này nhưng không hợp trận | lý do']);
}

/** Trận đang diễn ra: những gì người chơi vừa ghi ở bước trong trận, kèm phần Lab tính từ đó. */
function situation(data, draft, live, red) {
  const {advice, clash, kit, dragon} = runLive(data, {draft, plan: makePlan(data, draft, {red}), them: names(draft.enemies)}, live), item = n => data.items[n].vn, foes = names(draft.enemies), of = l => live.away.filter(n => foes.includes(n) === l).join(', ');
  return speak(box('TÌNH HÌNH LÚC NÀY', [
    '- Trận đấu đang diễn ra: chỉ trả lời việc cần làm từ lúc này.',
    `- Đội ta ${{ahead: 'có lợi thế', even: 'cân bằng với địch', behind: 'bất lợi'}[live.team]}. Người chơi ${{ahead: 'đang mạnh', even: 'có sức mạnh bình thường', behind: 'đang yếu'}[live.self]}.`,
    live.foe && `- Đang mạnh nhất đội địch: ${live.foe}.`, live.ally && `- Đang mạnh nhất đội ta: ${live.ally}.`,
    live.away.length && `- Vắng mặt: ${[of(true) && `${of(true)} của đội địch`, of(false) && `${of(false)} của đội ta`].filter(Boolean).join('; ')}.`,
    live.dragon && `- Rồng kế tiếp: ${data.map.dragons.find(d => d.id === live.dragon).vn}.`,
    live.bought.length && `- Đã mua: ${live.bought.map(item).join(', ')}.`,
    `- Tính sẵn: ${[...advice.map(l => l.text), clash?.verdict, ...clash?.lines ?? [], ...dragon].filter(Boolean).join(' ')}`,
    kit.next && `- Món mua tiếp tính sẵn: ${item(kit.next.name)}.${[kit.next.why, kit.next.early?.text].filter(Boolean).map(s => ` ${s}`).join('')}`,
  ].filter(Boolean)));
}

/** Hỏi thêm: giữ bản phân tích và những câu đã hỏi để câu trả lời sau không ngược với câu trước. `live`: đang hỏi giữa trận. */
export function askTurns(data, draft, {analysis = '', past = [], question, image = false, red = null, live = null}) {
  const clip = s => s.length > 6000 ? s.slice(0, 6000) : s, turns = [{role: 'user', content: blocks([brief(data, draft, {red}), analysis ? 'Viết kế hoạch cho trận này.' : 'Trả lời các câu hỏi sau về trận này.'])}];
  if (analysis) turns.push({role: 'assistant', content: clip(analysis)});
  for (const {q, a} of past.slice(-6)) turns.push({role: 'user', content: q}, {role: 'assistant', content: clip(a)});
  turns.push({role: 'user', content: `${question}${image ? '\nẢnh đính kèm là màn hình trò chơi của người hỏi.' : ''}${live ? `\n\n${situation(data, draft, live, red)}` : ''}\n\nCách trả lời: dòng đầu trả lời thẳng câu hỏi, sau đó tối đa bốn dòng mở bằng "- ", tổng cộng không quá 90 từ. Không dùng "##".`});
  return turns;
}

/** Đọc ảnh màn hình cấm chọn hoặc màn hình tải trận. */
export function readPrompt(data, s) {
  const mine = mineOf(s);
  return `Ảnh đính kèm là màn hình Liên Minh Huyền Thoại: Tốc Chiến (Wild Rift), thường là màn hình cấm chọn hoặc màn hình tải trận. Nhận ra các tướng trong ảnh và ghi lại đội hình.

- Ở màn hình cấm chọn, đội của người chơi thường nằm bên trái, đội địch bên phải, tướng bị cấm là các ảnh nhỏ phía trên. Đọc theo thứ tự từ trên xuống.
- Ở màn hình tải trận, hai đội là hai hàng năm ô, đọc từ trái sang phải. Trong mỗi ô, dòng trên là tên tướng hoặc tên trang phục, dòng dưới là tên người chơi. Ô có tên người chơi khác màu với chín ô còn lại là của người chơi: ghi tướng đó vào "me", hàng đó là "allies". Ô mang phép Trừng Phạt là người đi rừng, ghi "lane" là jungle.
- Chỉ ghi tướng đã được chọn hoặc bị cấm. Bỏ qua ô trống và lưới tướng dùng để chọn.
- Nhận tướng theo ảnh, theo tên hiện trên màn hình, kể cả khi đang mặc trang phục. Tên người chơi không phải tên tướng.
- Chưa chắc chắn về tướng nào thì vẫn ghi khả năng cao nhất và thêm tên đó vào "unsure". Hoàn toàn không nhận ra thì bỏ qua.
- "lane" là một trong ${LANES.join(', ')} khi ảnh cho thấy vị trí, không thì null. baron là đường đơn, jungle là đi rừng, mid là đường giữa, dragon là xạ thủ, support là hỗ trợ.
- "me" là tướng của người chơi khi ảnh đánh dấu rõ, không thì null.${mine ? ` Trước ảnh này người chơi đã chọn ${mine}.` : ''}${s.playerRole ? ` Người chơi đi vị trí ${s.playerRole}.` : ''}

Tên tướng chỉ lấy trong danh sách: ${Object.keys(data.champions).join(', ')}.

Chỉ trả lời một đối tượng JSON đúng dạng sau, không kèm chữ nào khác:
{"allies":[{"name":"Garen","lane":"baron"}],"enemies":[{"name":"Ahri","lane":null}],"bans":{"allies":["Zed"],"enemies":[]},"me":null,"unsure":["Ahri"]}`;
}

/** Từ của văn nói mà Claude vẫn hay viết dù đã được dặn. */
const WRITTEN = [[/(?<!\p{L})đừng(?!\p{L})/gu, 'không'], [/(?<!\p{L})Đừng(?!\p{L})/gu, 'Không'], [/(?<!\p{L})hay (?=gank|đi |áp sát|xâm nhập|bắt )/gu, 'thường '], [/(?<!\p{L})tung (?=chiêu)/gu, 'dùng '], [/tăng tốc đánh/g, 'tăng tốc độ đánh'], [/(?<!\p{L})cú lướt/gu, 'chiêu lướt'], [/lên đồ/g, 'mua trang bị'], [/(?<!\p{L})(?:món|bộ) đồ/gu, 'trang bị'], [/đội mình/g, 'đội ta'], [/(?<![Cc]ấu )(?<!\p{L})rỉa(?!\p{L})/gu, 'cấu rỉa'], [/ (?:nhé|nha)(?=[.!,]|$)/g, '']];
const THEM = /(?<!\p{L})(?:cô ấy|anh ấy|cô ta|anh ta|gã này|hắn)(?!\p{L})/giu;
/** Sửa chữ của Claude trước khi hiện. `spells` là phép bổ trợ người chơi mang theo: vế nào bảo dùng phép khác thì bỏ. `who` là tướng mà dòng đó nói tới. */
export function proof(data, spells = []) {
  const lost = Object.entries(data.spells).filter(([k, vn]) => !spells.includes(k) && !spells.includes(vn)).map(([, vn]) => vn), uses = lost.length && spells.length ? new RegExp(`^(?!.*(?:địch|đối thủ)).*(?:giữ|dùng|dành|còn|tiết kiệm|kích hoạt)[^,]*(?:${lost.join('|')})`, 'iu') : null, up = s => s.replace(/^\p{Ll}/u, c => c.toUpperCase());
  const keep = line => line.split(/(?<=[.!?])\s+/).map(one => { const end = one.match(/[.!?]$/)?.[0] ?? '', bits = one.slice(0, one.length - end.length).split(/, /), left = bits.filter(b => !uses.test(b)); return left.length === bits.length ? one : left.length ? up(left.join(', ')) + end : ''; }).filter(Boolean).join(' ');
  return (text, who = null) => WRITTEN.reduce((s, [bad, good]) => s.replace(bad, good), uses ? text.split('\n').map(keep).join('\n') : text).replace(THEM, m => who ?? (m[0] === m[0].toUpperCase() ? 'Tướng này' : 'tướng này'));
}

/** Tách câu trả lời thành từng phần; mỗi phần là danh sách dòng, mỗi dòng là danh sách ô. `done`: đã viết xong chưa. */
export function parse(text, {done = true, fix = s => s} = {}) {
  const out = {}, lines = text.split('\n');
  let key = null;
  lines.forEach((raw, i) => {
    const line = raw.replaceAll('**', '').trim(), head = line.match(/^#{1,4}\s*(.+?):?$/);
    if (head) { key = plain(head[1]).replace(/\s+/g, '-'); return; }
    // Còn đang viết thì chờ hết dòng mới hiện, để màn hình không nhảy theo từng chữ.
    if (!key || !line || !done && i === lines.length - 1) return;
    const cells = line.replace(/^(?:[-*•]|\d+[.)])\s+/, '').split('|').map(s => s.trim()).filter(Boolean);
    if (cells.length) { const clean = cells.map((c, k) => k || key !== 'doi-thu' ? fix(c, key === 'doi-thu' ? cells[0] : null) : c).filter(Boolean); if (clean.length) (out[key] ??= []).push(speak(clean)); }
  });
  return out;
}

const bare = s => plain(s.replace(/\(.*?\)/g, '')).replace(/&/g, ' ').replace(/\s+/g, ' ').trim();
/** Trang bị, ngọc hoặc phép theo tên Việt hay tên Anh; không có trong dữ liệu thì trả về null. */
export function goodOf(data, name) {
  const want = bare(name), hit = (dict, vn) => Object.entries(dict).find(([k, v]) => bare(vn(v)) === want || bare(k) === want);
  const item = hit(data.items, v => v.vn), rune = item ? null : hit(data.runes, v => v.vn), spell = item || rune ? null : hit(data.spells, v => v);
  return item ? {kind: 'item', key: item[0], vn: item[1].vn} : rune ? {kind: 'rune', key: rune[0], vn: rune[1].vn} : spell ? {kind: 'spell', key: spell[0], vn: spell[1]} : null;
}
const marked = s => [...s.matchAll(/\[\[([^\]]+)\]\]/g)].map(m => m[1].trim());
export const itemsOf = (data, s) => marked(s).map(n => goodOf(data, n)).filter(g => g?.kind === 'item').map(g => g.key);

/** Tên tướng theo cách người ta hay ghi. Không nhận ra thì trả về null, không đoán. */
export function nameOf(data, said) {
  const want = bare(String(said ?? '').replace(/’/g, "'"));
  if (want.length < 2) return null;
  const list = Object.keys(data.champions), tight = want.replace(/ /g, '');
  return list.find(n => bare(n).replace(/ /g, '') === tight) ?? list.find(n => data.champions[n].alias.includes(tight)) ?? (tight.length > 3 ? search(data, want, 1).find(n => bare(n).replace(/ /g, '').startsWith(tight)) : null) ?? null;
}

/** Bộ trang bị AI viết: giữ món có thật, chỉ ra chỗ sai luật mua. */
export function readBuild(data, rows, {done = true} = {}) {
  const items = [], odd = [], issues = [];
  for (const [first, note = null] of rows) {
    const said = marked(first)[0] ?? first, good = goodOf(data, said);
    if (good?.kind !== 'item') odd.push(said); else if (!items.some(i => i.name === good.key)) items.push({name: good.key, note});
  }
  if (odd.length) issues.push(`Không có trong dữ liệu: ${odd.join(', ')}.`);
  const group = i => data.items[i.name].group, clash = items.filter((i, k) => group(i) && items.some((j, l) => l < k && group(j) === group(i)));
  for (const c of clash) issues.push(`Không mua cùng lúc ${data.items[items.find(i => group(i) === group(c)).name].vn} và ${data.items[c.name].vn}.`);
  const boots = items.filter(i => data.items[i.name].boots).length;
  if (done && boots !== 1) issues.push(boots ? 'Chỉ mua một đôi giày.' : 'Chưa có giày trong danh sách.');
  return {items: items.slice(0, 6), issues};
}

/** Gợi ý chọn hoặc cấm của AI, theo đúng dạng mà thẻ gợi ý của Strategist đang dùng. */
export function readPicks(data, draft, parts, kind) {
  const {us, them} = sides(draft), used = new Set([...names(us), ...names(them), ...draft.bans ?? []]), seen = new Set(), free = n => n && !used.has(n) && !seen.has(n) && Boolean(seen.add(n));
  const rows = (key, max) => (parts[key] ?? []).map(([n, ...why]) => ({name: nameOf(data, n), why: why.map(tidy)})).filter(r => r.why.length && free(r.name)).slice(0, max);
  if (kind === 'ban') return {avoid: null, list: rows('nen-cam', 3).map(({name, why}) => { const lane = lanesOf(data, name).find(l => data.meta.lanes[l][name]) ?? lanesOf(data, name)[0] ?? draft.lane; return {name, lane, ban: Math.max(0, ...LANES.map(l => data.meta.lanes[l][name]?.[2] ?? 0)), reasons: [{score: 1, text: why[0]}]}; })};
  const list = rows('nen-chon', 3).map(({name, why: [good, care]}) => { const s = scorePick(data, draft, name); return {...s, all: s.reasons, reasons: [{score: 1, text: good}, ...care ? [{score: -1, text: care}] : []]}; });
  const avoid = rows('nen-tranh', 1).map(({name, why}) => ({name, reasons: [{score: -1, text: why[0]}]}))[0] ?? null;
  return {list, avoid};
}

/** Đưa đội hình đọc từ ảnh vào trận. Đội nào có trong ảnh thì thay, đội nào không có thì giữ nguyên. */
export function applyReading(data, s, raw) {
  const list = x => Array.isArray(x) ? x : [], unknown = [], seen = new Set();
  const read = x => {
    const said = String(x?.name ?? (typeof x === 'string' ? x : '')).trim(), name = nameOf(data, said);
    if (said && !name) unknown.push(said.slice(0, 30));
    return name && !seen.has(name) && seen.add(name) ? {name, lane: LANES.includes(x?.lane) ? x.lane : null} : null;
  };
  const side = l => list(l).map(read).filter(Boolean).slice(0, 5), us = side(raw?.allies), them = side(raw?.enemies), said = nameOf(data, raw?.me);
  if (said && us.length && us.length < 5 && !seen.has(said)) { seen.add(said); us.push({name: said, lane: null}); }
  const ours = side(raw?.bans?.allies), theirs = side(raw?.bans?.enemies), count = us.length + them.length + ours.length + theirs.length;
  if (!count) return {state: s, unknown, unsure: [], guessed: false, lane: false, side: false, who: [], count};

  const has = n => n && us.some(x => x.name === n), old = mineOf(s), told = has(said) ? us.find(x => x.name === said).lane ?? (LANES.includes(raw?.lane) ? raw.lane : s.playerRole) : s.playerRole;
  const sure = [said, old].find(has) ?? us.find(x => x.lane && x.lane === told)?.name ?? null;
  // Màn hình tải trận không ghi vị trí của ai: tính từ cả đội, giữ những vị trí ảnh có ghi.
  const spots = assignLanes(data, us.map(x => x.name), Object.fromEntries(us.filter(x => x.lane).map(x => [x.lane, x.name])), LANES);
  const guess = !sure && told && us.length === 5 ? spots[told] ?? null : null, me = sure ?? guess, lane = told ?? (me ? LANES.find(l => spots[l] === me) ?? null : null);
  const draftSide = s.draftSide ?? 'first', pickOrder = me ? us.findIndex(x => x.name === me) + 1 : s.pickOrder, [a, b] = draftSide === 'first' ? ['B', 'R'] : ['R', 'B'], draft = {...s.draft}, none = {champion: null, role: null};
  // Chưa biết đâu là tướng của người chơi thì chừa đúng lượt của người chơi.
  const put = (team, key, skip) => { const rest = [...team]; for (const i of [1, 2, 3, 4, 5]) { const x = i === skip ? null : rest.shift(); draft[key + i] = x ? {champion: x.name, role: x.lane} : none; } };
  if (us.length) put(us, a, me ? null : pickOrder);
  if (them.length) put(them, b, null);
  const fresh = new Set([...us, ...them].map(x => x.name)), free = x => fresh.has(x.champion) ? none : x;
  for (const i of [1, 2, 3, 4, 5]) { if (!us.length) draft[a + i] = free(draft[a + i]); if (!them.length) draft[b + i] = free(draft[b + i]); }
  if (me && lane) draft[a + pickOrder] = {champion: me, role: lane};
  // Ảnh không cho biết tướng nào do chính người chơi cấm, nên giữ tướng đã ghi từ trước.
  const five = l => [0, 1, 2, 3, 4].map(i => l[i] ?? null), keep = l => l.map(n => fresh.has(n) ? null : n), foes = theirs.map(x => x.name), mine = s.myBan && !seen.has(s.myBan) ? s.myBan : ours.some(x => x.name === s.myBan) ? s.myBan : null;
  const allyBans = ours.length ? five([...new Set([...mine ? [mine] : [], ...ours.map(x => x.name)])]) : keep(s.allyBans).map(n => foes.includes(n) ? null : n), enemyBans = foes.length ? five(foes) : keep(s.enemyBans).map(n => ours.some(x => x.name === n) ? null : n);
  const {state: filled} = readState({...s, draftSide, sideGuessed: s.sideGuessed || !s.draftSide, pickOrder, playerRole: lane, draft, allyBans, enemyBans, myBan: mine, confirmed: {setup: true, ban: true, pick: false}, stage: 'pick'}, data);
  const here = new Set([...ORDER.map(id => filled.draft[id].champion), ...banNames(filled)]), unsure = [...new Set(list(raw?.unsure).map(n => nameOf(data, n?.name ?? n)))].filter(n => here.has(n));
  // Đủ mười tướng, biết ai là bạn và không còn tướng nào phải xem lại thì mở thẳng kế hoạch: ở màn hình tải trận không còn thời gian đi qua từng bước.
  const state = me && filled.stage === 'pick' && draftDone(filled) && !unsure.length ? {...filled, confirmed: {...filled.confirmed, pick: true}, stage: 'ready'} : filled;
  return {state, unknown, unsure, guessed: Boolean(guess), lane: Boolean(me && !told), side: state.sideGuessed, who: me || us.length < 5 ? [] : us.map(x => x.name), count};
}

/** Dấu của một trận: đội hình hoặc bên chọn đổi thì nội dung AI đã viết không còn dùng được, vì bùa của hai đội đổi phía. */
export const matchKey = (d, red = null) => JSON.stringify([d.lane, d.me ?? null, red, ...['allies', 'enemies'].map(k => LANES.map(l => d[k][l] ?? null))]);

/** Câu hỏi thường gặp, hỏi đúng người đang có trong trận. Giữa trận thì tình hình đổi liên tục, nên câu đã hỏi vẫn hỏi lại được. */
export function questions(data, draft, asked = [], live = null) {
  if (live && draft.me) return ['Lúc này nên làm gì?', 'Nên mua gì tiếp?', live.away.length ? 'Nên giao tranh, lấy mục tiêu hay lùi?' : 'Có nên giao tranh lúc này không?', ...live.foe ? [`Đối phó ${live.foe} đang mạnh thế nào?`] : [], ...live.ally ? [`Phối hợp với ${live.ally} thế nào?`] : [], live.team === 'behind' ? 'Lật ngược thế trận bằng cách nào?' : live.team === 'ahead' ? 'Kết thúc trận sớm bằng cách nào?' : 'Mục tiêu nào nên lấy trước?'];
  const {me, lane, allies, enemies} = draft, foes = names(enemies), across = LANES.filter(l => facing(l, lane) && enemies[l]).map(l => enemies[l]), out = [];
  if (!me) out.push('Đội ta còn thiếu gì?', ...foes.length ? ['Đội địch định chơi theo lối nào?', 'Vị trí của tôi nên tránh chọn kiểu tướng nào?'] : [`Vị trí ${LANE[lane]} nên ưu tiên kiểu tướng nào lúc này?`]);
  else {
    if (lane === 'jungle') out.push('Nên gank đường nào trước?', ...enemies.jungle ? [`${enemies.jungle} vào rừng đội ta thì xử lý thế nào?`] : []);
    else if (across.length) out.push(`Đấu đường với ${join(across)} thế nào?`);
    out.push('Thua đường thì xoay xở thế nào?', 'Thắng sớm thì làm gì tiếp?');
    if (foes.length) out.push('Giao tranh nên nhắm vào ai?');
    const threat = makePlan(data, draft).threats.find(t => !across.includes(t.name))?.name;
    if (threat) out.push(`Đối phó ${threat} thế nào?`);
    if (names(allies).length) out.push('Phối hợp với đồng đội nào hiệu quả nhất?');
    out.push('Khi nào cần đổi trang bị?');
  }
  return [...new Set(out)].filter(q => !asked.includes(q)).slice(0, 8);
}

const OFF = {not_granted: 'Trang này chưa được phép dùng Claude. Tải lại trang rồi chọn cho phép để bật AI.', sampling_disabled: 'Tài khoản này chưa dùng được Claude trong trang.', not_declared: 'Trang này chưa được cấp quyền dùng Claude.', capability_disabled: 'Claude không dùng được trong cửa sổ này.', capability_removed: 'Phiên bản Claude đang mở chưa hỗ trợ tính năng này.'};
const FAIL = {rate_limited: 'Claude đang nhận quá nhiều yêu cầu. Thử lại sau ít phút.', session_expired: 'Phiên đăng nhập đã hết hạn. Đăng nhập lại Claude rồi tải lại trang.', image_rejected: 'Không đọc được tệp này. Dùng ảnh JPEG, PNG hoặc WebP nhỏ hơn 20 MB.', images_unavailable: 'Cửa sổ này chưa gửi được ảnh cho Claude. Chọn tướng từ lưới.', invalid_json: 'Không nhận ra đội hình trong ảnh. Thử ảnh rõ hơn hoặc chọn tướng từ lưới.'};
/** Lời báo khi gọi Claude không thành công. `off`: tắt hẳn AI trong lần mở này. Người dùng tự dừng thì không báo gì. */
export function failure(e) {
  if (e?.code === 'cancelled') return null;
  if (OFF[e?.code]) return {text: OFF[e.code], off: true};
  return {text: e?.code === 'rate_limited' && e.reason === 'usage_limit' ? 'Đã hết hạn mức sử dụng Claude. Thử lại sau, trong lúc chờ có thể dùng bản nhanh.' : FAIL[e?.code] ?? 'Claude chưa trả lời được lần này. Thử lại.'};
}

/** Bỏ mã phần và dấu định dạng, để chép ra hoặc hiện như chữ thường. */
export const tidy = s => s.split('\n').filter(l => !/^\s*(\*\*)?#{1,4}\s/.test(l)).join('\n').replaceAll('**', '').replace(/\[\[([^\]]+)\]\]/g, '$1').replace(/ *\| */g, ': ').trim();
