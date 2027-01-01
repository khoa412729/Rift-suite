// Đề bài thứ hai: Yuumi, gần như ngược hẳn với Yi. Tự mình gần như không gây sát thương, bám được đồng đội thì không ai chọn làm mục tiêu,
// giá trị nằm ở lượng máu, lá chắn và tốc độ đánh trao cho người được bám. Câu hỏi quan trọng nhất là bám ai.
// Kỳ vọng viết theo dữ kiện chiêu trong Core, trước khi viết phần Lab trả lời chúng.
import {TEAMS} from './cases.mjs';

const MATES = {baron: 'Ornn', jungle: 'Vi', mid: 'Orianna', dragon: 'Jinx'}, FOES = {baron: 'Garen', jungle: 'Lee Sin', mid: 'Ahri', dragon: "Kai'Sa", support: 'Nami'};
export const YUUMI = 'Yuumi';
/** Yuumi đi hỗ trợ; `mates` và `foes` chỉ ghi những người khác với trận thường. */
export const ride = (mates = {}, foes = {}) => ({lane: 'support', me: YUUMI, allies: {...MATES, ...mates}, enemies: {...FOES, ...foes}, bans: []});
const four = (baron, jungle, mid, dragon) => ({baron, jungle, mid, dragon}), five = (baron, jungle, mid, dragon, support) => ({baron, jungle, mid, dragon, support});

const HYPER = four('Ornn', 'Amumu', 'Galio', "Kog'Maw"), MAGES = four('Malphite', 'Rammus', 'Syndra', 'Ziggs'), CALM = five('Teemo', "Kha'Zix", 'Lux', 'Ezreal', 'Janna'), DIVERS = five('Camille', "Kha'Zix", 'Zed', 'Samira', 'Pyke');
/** Tướng được bảo bám trong giao tranh: tiêu đề nhiệm vụ và câu giao tranh phải nói cùng một người. */
const rides = who => o => o.title.includes(who) && new RegExp(`[Bb]ám ${who}`).test(o.fight);
const slots = o => o.items.filter(i => !/Boots|Treads|Steelcaps/.test(i)), at = (o, n) => { const k = slots(o).indexOf(n); return k < 0 ? 9 : k; };
const uses = (text, who, keys) => new RegExp(`\\b[${keys}]\\b[^.]{0,12} của ${who}|${who}[^.]{0,30}\\b[${keys}]\\b`).test(text);
/** Câu dặn lúc nào được rời đồng đội ở đầu trận. */
const leaving = o => o.early.split(/(?<=\.)\s+/).filter(s => /[Rr]ời/.test(s)).join(' ');

export const YUUMI_CASES = [
  {id: 'B1', group: 'Bám ai', say: 'Đội có Master Yi và Jhin: giao tranh bám Master Yi, không phải Jhin', d: ride({jungle: 'Master Yi', dragon: 'Jhin'}), want: rides('Master Yi')},
  {id: 'B2', group: 'Bám ai', say: "Ba tướng đỡ đòn và Kog'Maw: bám Kog'Maw", d: ride(HYPER), want: rides("Kog'Maw")},
  {id: 'B3', group: 'Bám ai', say: 'Đội có Twitch: bám Twitch', d: ride({baron: 'Malphite', dragon: 'Twitch'}), want: rides('Twitch')},
  {id: 'B4', group: 'Bám ai', say: 'Hecarim đi rừng, Ziggs đường Rồng: bám Hecarim', d: ride({jungle: 'Hecarim', dragon: 'Ziggs'}), want: rides('Hecarim')},
  {id: 'B5', group: 'Bám ai', say: 'Olaf cùng ba tướng đánh bằng chiêu: bám Olaf', d: ride(four('Olaf', 'Amumu', 'Lux', 'Seraphine')), want: rides('Olaf')},
  {id: 'B6', group: 'Bám ai', say: 'Ezreal là nguồn sát thương duy nhất: bám Ezreal', d: ride(four('Malphite', 'Rammus', 'Lissandra', 'Ezreal')), want: rides('Ezreal')},
  {id: 'B7', group: 'Bám ai', say: 'Địch năm tướng khống chế, đội có cả Master Yi và Jinx: bám Jinx vì Yi lao vào là bị giữ chân', d: ride({jungle: 'Master Yi'}, TEAMS.control), want: rides('Jinx')},
  {id: 'T1', group: 'Trang bị', say: "Bám Kog'Maw: Lư Hương Sôi Sục mua trước Trượng Lưu Thủy", d: ride(HYPER), want: o => at(o, 'Ardent Censer') < at(o, 'Staff of Flowing Water')},
  {id: 'T2', group: 'Trang bị', say: 'Đội dùng phép: Trượng Lưu Thủy mua trước Lư Hương Sôi Sục', d: ride(MAGES), want: o => at(o, 'Staff of Flowing Water') < at(o, 'Ardent Censer')},
  {id: 'T3', group: 'Trang bị', say: 'Đội có Master Yi và Jhin: chọn trang bị theo Master Yi, Lư Hương trước Trượng', d: ride({jungle: 'Master Yi', dragon: 'Jhin'}), want: o => at(o, 'Ardent Censer') < at(o, 'Staff of Flowing Water')},
  {id: 'T4', group: 'Trang bị', say: 'Năm tướng khống chế: có Chuông Bảo Hộ Mikael', d: ride({}, TEAMS.control), want: o => o.items.includes("Mikael's Blessing")},
  {id: 'T5', group: 'Trang bị', say: 'Địch hồi máu nhiều: có Quỷ Thư Morello', d: ride({}, TEAMS.healing), want: o => o.items.includes('Morellonomicon')},
  {id: 'T6', group: 'Trang bị', say: 'Địch không hồi máu, ít khống chế: không mua Morello, không mua Mikael', d: ride({}, CALM), want: o => !o.items.includes('Morellonomicon') && !o.items.includes("Mikael's Blessing")},
  {id: 'T7', group: 'Trang bị', say: 'Bám đồng đội thì không ai đánh trúng: không đổi sang giày phòng thủ, không mua giáp cho mình', d: ride({}, TEAMS.physical), other: ride({}, TEAMS.magic), want: (o, p) => [o, p].every(x => x.items.includes('Ionian Boots of Lucidity') && !x.items.some(i => ["Knight's Vow", "Zeke's Convergence", 'Dawnshroud'].includes(i)))},
  {id: 'N1', group: 'Ngọc và phép', say: 'Không mang Tốc Biến: đang bám thì không bị chọn làm mục tiêu', d: ride(), want: o => !o.spells.includes('Flash')},
  {id: 'N2', group: 'Ngọc và phép', say: 'Địch nhiều tướng lao vào: có Kiệt Sức', d: ride({}, DIVERS), want: o => o.spells.includes('Exhaust')},
  {id: 'N3', group: 'Ngọc và phép', say: 'Địch hồi máu nhiều: có Thiêu Đốt', d: ride({}, TEAMS.healing), want: o => o.spells.includes('Ignite')},
  {id: 'D1', group: 'Đi đường', say: 'Gặp Leona: chỉ rời đồng đội khi Leona đã dùng E hoặc Q', d: ride({}, {support: 'Leona'}), want: o => uses(leaving(o), 'Leona', 'EQ')},
  {id: 'D2', group: 'Đi đường', say: 'Gặp Blitzcrank: chỉ rời đồng đội khi Blitzcrank đã dùng Q', d: ride({}, {support: 'Blitzcrank'}), want: o => uses(leaving(o), 'Blitzcrank', 'Q')},
  {id: 'D3', group: 'Đi đường', say: 'Đối thủ không có khống chế ở chiêu thường: cứ hồi nội tại là rời ra đánh, không bắt chờ', d: ride({}, {dragon: 'Sivir', support: 'Sona'}), want: o => leaving(o).length > 0 && !/đã dùng/.test(leaving(o))},
  {id: 'G1', group: 'Giao tranh', say: "Người được bám gục thì phải biết chuyển sang ai: nêu tên cả Master Yi và Kog'Maw", d: ride({jungle: 'Master Yi', dragon: "Kog'Maw"}), want: o => /Master Yi/.test(o.fight) && /Kog'Maw/.test(o.fight) && /chuyển sang/.test(o.fight)},
  {id: 'G2', group: 'Giao tranh', say: 'Malphite hất tung được cả nhóm: dùng chiêu cuối ngay sau R của Malphite', d: ride({baron: 'Malphite', dragon: 'Twitch'}), want: o => uses(o.fight, 'Malphite', 'R')},
  {id: 'G3', group: 'Giao tranh', say: "Địch năm tướng khống chế: nêu chiêu nguy hiểm nhất với Kog'Maw để giữ lá chắn", d: ride(HYPER, five('Garen', 'Rammus', 'Lissandra', 'Ashe', 'Leona')), want: o => [['Rammus', 'EQ'], ['Lissandra', 'WR'], ['Ashe', 'R'], ['Leona', 'EQR']].some(([n, k]) => uses(o.fight, n, k))},
  {id: 'G4', group: 'Giao tranh', say: 'Gặp đội lao vào và gặp đội cấu rỉa thì cách đánh khác nhau', d: ride({}, DIVERS), other: ride({}, TEAMS.kiting), want: (o, p) => o.frame !== p.frame},
  ...[['K1', {jungle: 'Master Yi', dragon: 'Jhin'}, TEAMS.control], ['K2', HYPER, DIVERS], ['K3', {}, TEAMS.kiting]].map(([id, us, them]) => ({id, group: 'Không nói sai', say: 'Không nhắc khống chế, chiêu cơ động, đứng chắn hay lá chắn từ nội tại: Yuumi không có những thứ đó', d: ride(us, them), want: o => !/giữ khống chế|chiêu cơ động cho|chặn đường|đỡ đòn cho|nhận lá chắn rồi/i.test(o.brief)})),
  {id: 'C1', group: 'Chọn tướng', say: "Đội có Master Yi và Kog'Maw, sở trường là Yuumi: có trong gợi ý", pick: {lane: 'support', me: null, allies: four('Ornn', 'Master Yi', 'Orianna', "Kog'Maw"), enemies: {}, bans: [], pool: {[YUUMI]: 2}}, want: p => p.picks.some(x => x.name === YUUMI)},
];
