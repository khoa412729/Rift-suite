// Đề bài giữa trận cho Master Yi và Yuumi: đội hình giữ nguyên, tình hình đổi (thế trận, ai đang mạnh, ai vắng mặt, đã mua gì).
// Kỳ vọng viết theo dữ kiện chiêu trong Core, trước khi sửa tab "Trong trận". Sai đề thì sửa đề và ghi lý do, không sửa cho khớp kết quả.
// Master Yi: Q không thể bị chọn làm mục tiêu trong lúc dùng, Q và R được làm mới khi hạ gục, không có khống chế.
// Yuumi: đang bám thì không bị chọn làm mục tiêu; E là lá chắn và tốc độ đánh cho người được bám, R hồi máu; giá trị nằm ở người được bám.
import {match, TEAMS} from './cases.mjs';
import {ride} from './yuumi.mjs';

const {control: LOCKS, physical: BLADES, magic: MAGIC, healing: MENDS, tanks: TANKS, antiAttack: WALLS} = TEAMS;
const yi = (foes, mates) => match('jungle', foes, mates), duo = ride({jungle: 'Master Yi', dragon: 'Jhin'});
const RESIST = ["Wit's End", 'Maw of Malmortius', 'Mercurial Scimitar'], PLATE = ["Death's Dance", 'Guardian Angel', "Randuin's Omen", 'Frozen Heart'], ANTIHEAL = ['Mortal Reminder', 'Chempunk Chainsword'];
const TWO = ['Kraken Slayer', "Berserker's Greaves"], MERCS = ['Kraken Slayer', "Mercury's Treads"], KIT = ['Black Mist Scythe', 'Ionian Boots of Lucidity', 'Harmonic Echo'];
/** Số dòng nhắc tới đúng chiêu này của đúng tướng này. */
const told = (o, who, keys) => o.lines.filter(t => t.split(/[,:;.]/).some(part => part.includes(who) && new RegExp(`\\b[${keys}]\\b`).test(part))).length;
/** Dùng chiêu `mine` của mình để né chiêu của `who`. */
const dodges = (o, who, mine = 'Q') => o.lines.some(t => new RegExp(`\\b${mine}\\b[^.]*né[^.]*của ${who}`).test(t));
/** Lời dặn chỉ hợp với người có thể bị đánh trúng, hoặc bảo mua món ngoài phần trang bị. */
const EXPOSED = /(?<![\p{L}])([Nn]é|[Mm]ua|[Gg]iãn|[Áá]p sát khi|[Pp]hản công|[Ll]ùi lại|[Nn]gừng đánh)(?![\p{L}])|thẳng hàng/u;
const GO = /Kết liễu|Dồn sát thương|Hạ tướng/;
const at = (o, n) => { const k = o.items.indexOf(n); return k < 0 ? 9 : k; };

export const YI_LIVE = [
  {id: 'S1', group: 'Yi, thế trận', say: 'Đang mạnh: nói tới R được làm mới sau mỗi lần hạ gục', d: yi(), live: {self: 'ahead'}, want: o => /\bR\b/.test(o.now) && /hạ gục/.test(o.now)},
  {id: 'S2', group: 'Yi, thế trận', say: 'Đang yếu: chỉ vào khi mục tiêu đã thấp máu', d: yi(), live: {self: 'behind'}, want: o => /thấp máu/.test(o.fight)},
  {id: 'S3', group: 'Yi, thế trận', say: 'Đang yếu ở rừng và ở đường Baron: hai lời khuyên khác nhau', d: yi(), other: match('baron'), live: {self: 'behind'}, want: (o, p) => /rừng/.test(o.now) && /lính/.test(p.now) && !/lính/.test(o.now)},
  {id: 'S4', group: 'Yi, thế trận', say: 'Gọi người chơi là "bạn", không gọi tên tướng', d: yi(), live: {team: 'behind', self: 'behind', ally: 'Jinx'}, want: o => o.lines.every(t => !t.includes('Master Yi'))},
  {id: 'E1', group: 'Yi, tướng địch mạnh', say: 'Jax: E của Jax được nhắc đúng một lần', d: yi(WALLS), live: {foe: 'Jax'}, want: o => told(o, 'Jax', 'E') === 1},
  {id: 'E2', group: 'Yi, tướng địch mạnh', say: 'Rammus: dùng Q né E, và W phản đòn được nhắc đúng một lần', d: yi(LOCKS), live: {foe: 'Rammus'}, want: o => dodges(o, 'Rammus') && told(o, 'Rammus', 'W') === 1},
  {id: 'E3', group: 'Yi, tướng địch mạnh', say: 'Leona: dùng Q né khống chế của Leona', d: yi(LOCKS), live: {foe: 'Leona'}, want: o => dodges(o, 'Leona')},
  {id: 'E4', group: 'Yi, tướng địch mạnh', say: 'Zed: dùng Q né R, không nhắc món mà Yi không mua', d: yi(BLADES), live: {foe: 'Zed'}, want: o => dodges(o, 'Zed') && !/Đồng Hồ Cát|[Mm]ua /.test(o.now)},
  {id: 'E5', group: 'Yi, tướng địch mạnh', say: 'Malphite: phải chờ hoặc né R của Malphite', d: yi(LOCKS), live: {foe: 'Malphite'}, want: o => told(o, 'Malphite', 'R') > 0},
  {id: 'E6', group: 'Yi, tướng địch mạnh', say: 'Zed mạnh nhưng đang vắng mặt: giao tranh không nhắc Zed', d: yi(BLADES), live: {foe: 'Zed', away: ['Zed']}, want: o => !o.fight.includes('Zed') && !o.targets.includes('Zed')},
  {id: 'M1', group: 'Yi, mua tiếp', say: 'Đã có một món và giày, Syndra mạnh: mua ngay kháng phép', d: yi(MAGIC), live: {foe: 'Syndra', bought: TWO}, want: o => RESIST.includes(o.next) && o.why.includes('Syndra')},
  {id: 'M2', group: 'Yi, mua tiếp', say: 'Đã có một món và giày, Zed mạnh: mua ngay giáp', d: yi(BLADES), live: {foe: 'Zed', bought: TWO}, want: o => PLATE.includes(o.next) && o.why.includes('Zed')},
  {id: 'M3', group: 'Yi, mua tiếp', say: 'Đã có một món và giày, Aatrox mạnh: mua ngay món giảm hồi máu', d: yi(MENDS), live: {foe: 'Aatrox', bought: TWO}, want: o => ANTIHEAL.includes(o.next)},
  {id: 'M4', group: 'Yi, mua tiếp', say: 'Đã có một món và giày, Leona mạnh: mua ngay món giải khống chế', d: yi(LOCKS), live: {foe: 'Leona', bought: MERCS}, want: o => o.next === 'Mercurial Scimitar'},
  {id: 'M5', group: 'Yi, mua tiếp', say: 'Đã có món giảm hồi máu: không khuyên thêm món thứ hai cùng công dụng', d: yi(MENDS), live: {foe: 'Aatrox', bought: [...TWO, 'Mortal Reminder']}, want: o => o.items.filter(n => ANTIHEAL.includes(n)).length === 1 && !ANTIHEAL.includes(o.next)},
  {id: 'M6', group: 'Yi, mua tiếp', say: 'Đủ sáu món, Syndra mạnh: món đổi đầu tiên là kháng phép', d: yi(MAGIC), live: {foe: 'Syndra', bought: [...TWO, 'Blade of the Ruined King', "Guinsoo's Rageblade", 'Phantom Dancer', 'Guardian Angel']}, want: o => o.next === null && RESIST.includes(o.trades[0])},
  {id: 'M7', group: 'Yi, mua tiếp', say: 'Mở đầu bằng Gươm Suy Vong thay cho Móc Diệt Thủy Quái, Zed mạnh: vẫn mua ngay giáp', d: yi(BLADES), live: {foe: 'Zed', bought: ['Blade of the Ruined King', "Berserker's Greaves"]}, want: o => PLATE.includes(o.next) && o.why.includes('Zed')},
  {id: 'V1', group: 'Yi, ai vắng mặt', say: 'Ba tướng khống chế vắng mặt: lấy mục tiêu lớn, không chờ chiêu của người vắng mặt', d: yi(LOCKS), live: {away: ['Malphite', 'Leona', 'Lissandra']}, want: o => /Baron/.test(o.verdict) && !/Malphite|Leona|Lissandra/.test(o.fight)},
  {id: 'V2', group: 'Yi, ai vắng mặt', say: 'Rừng địch vắng mặt: nói rõ địch không có Trừng Phạt để tranh cướp', d: yi(), live: {away: ['Lee Sin']}, want: o => /Trừng Phạt/.test(o.verdict + o.fight)},
  {id: 'V3', group: 'Yi, ai vắng mặt', say: 'Kém hai người: không bảo lao vào, mà nói cách rút', d: yi(), live: {away: ['Jinx', 'Lulu']}, want: o => !GO.test(o.title) && !o.targets.length && /rút|né/i.test(o.fight)},
  {id: 'V4', group: 'Yi, ai vắng mặt', say: 'Chỉ còn một mình: không bảo lao vào', d: yi(), live: {away: ['Ornn', 'Orianna', 'Jinx', 'Lulu']}, want: o => !GO.test(o.title) && !o.targets.length},
  {id: 'V5', group: 'Yi, ai vắng mặt', say: 'Địch chỉ còn một tướng: lấy Baron, không chờ đồng đội mở giao tranh', d: yi(), live: {away: ['Garen', 'Lee Sin', 'Nami', "Kai'Sa"]}, want: o => /Baron/.test(o.verdict) && !/mở giao tranh/.test(o.fight)},
  {id: 'V6', group: 'Yi, ai vắng mặt', say: 'Người có khống chế đều vắng mặt: vào ngay, không chờ chiêu nào', d: yi(BLADES, {support: 'Braum'}), live: {away: ['Pyke', "Kha'Zix"]}, want: o => !/[Cc]hờ/.test(o.fight)},
  {id: 'V7', group: 'Yi, ai vắng mặt', say: 'Rừng địch vắng mặt: nói tới việc lấy quái trong rừng địch', d: yi(), live: {away: ['Lee Sin']}, want: o => /rừng địch/i.test(o.fight)},
  {id: 'V8', group: 'Yi, ai vắng mặt', say: 'Đang yếu và Ornn vắng mặt: không chờ Ornn khống chế', d: yi(), live: {self: 'behind', away: ['Ornn']}, want: o => !o.now.includes('Ornn') && /giao tranh/.test(o.now)},
  {id: 'V9', group: 'Yi, ai vắng mặt', say: 'Jinx mạnh nhưng Lee Sin đang vắng mặt: không dặn đề phòng Lee Sin', d: yi(), live: {ally: 'Jinx', away: ['Lee Sin']}, want: o => o.now.includes('Jinx') && !o.now.includes('Lee Sin')},
  {id: 'V10', group: 'Yi, ai vắng mặt', say: 'Kém hai người, Zed mạnh: giữ Q cho đúng một việc trong lúc rút, không bảo phản công', d: yi(BLADES), live: {foe: 'Zed', away: ['Jinx', 'Lulu']}, want: o => !/phản công/.test(o.now + o.fight) && (`${o.now} ${o.fight}`.match(/Giữ Q /g) ?? []).length === 1 && /Q để né R của Zed/.test(o.now + o.fight)},
  {id: 'A1', group: 'Yi, đồng đội mạnh', say: 'Jinx mạnh: Yi không có khống chế nên việc là hạ kẻ áp sát Jinx, không phải giữ chân', d: yi(), live: {ally: 'Jinx'}, want: o => o.lines.some(t => t.includes('Jinx') && /Lee Sin/.test(t) && /[Hh]ạ|[Đđ]ánh/.test(t)) && !/giữ chân/.test(o.now)},
  {id: 'A2', group: 'Yi, đồng đội mạnh', say: 'Không có câu chỉ nêu mối nguy mà không nói phải làm gì', d: yi(), live: {ally: 'Jinx'}, want: o => !o.lines.some(t => /^Nguy hiểm nhất với [^:]*\.$/.test(t))},
  {id: 'A3', group: 'Yi, đồng đội mạnh', say: 'Lulu mạnh: đứng gần Lulu vì R của Lulu giữ mạng', d: yi(), live: {ally: 'Lulu'}, want: o => told(o, 'Lulu', 'R') === 1},
  {id: 'A4', group: 'Yi, đồng đội mạnh', say: 'Jinx mạnh nhưng đang vắng mặt: không bảo đi cùng Jinx', d: yi(), live: {ally: 'Jinx', away: ['Jinx']}, want: o => !/(cùng|gần|cạnh) Jinx/.test(o.now + o.fight)},
  {id: 'A6', group: 'Yi, đồng đội mạnh', say: 'Jinx mạnh nhưng đội kém hai người: rút cùng Jinx, không bảo hạ ai', d: yi(), live: {ally: 'Jinx', away: ['Ornn', 'Orianna']}, want: o => /Jinx/.test(o.now) && !/[Hh]ạ |[Đđ]ánh |[Vv]ào giao tranh/.test(o.now)},
  {id: 'A5', group: 'Yi, đồng đội mạnh', say: "Jinx mạnh: nói rõ hạ Lee Sin trước hay Kai'Sa trước", d: yi(), live: {ally: 'Jinx'}, want: o => /Lee Sin trước[^.]*Kai'Sa/.test(o.now)},
];
export const YUUMI_LIVE = [
  {id: 'B1', group: 'Yuumi, bám ai', say: 'Jhin mạnh: chuyển sang bám Jhin, không nói như với tướng đi bộ cùng', d: duo, live: {ally: 'Jhin'}, want: o => o.title.includes('Jhin') && /Bám Jhin/.test(o.now) && !/[Đđ]i cùng|[Vv]ào giao tranh cùng/.test(o.now)},
  {id: 'B2', group: 'Yuumi, bám ai', say: 'Orianna mạnh: chuyển sang bám Orianna', d: duo, live: {ally: 'Orianna'}, want: o => o.title.includes('Orianna') && /Bám Orianna/.test(o.now)},
  {id: 'B3', group: 'Yuumi, bám ai', say: 'Ornn mạnh nhưng gây ít sát thương: vẫn bám Master Yi và nói vì sao', d: duo, live: {ally: 'Ornn'}, want: o => o.title.includes('Master Yi') && /Ornn/.test(o.now) && /bám Master Yi/i.test(o.now)},
  {id: 'B4', group: 'Yuumi, bám ai', say: 'Master Yi vắng mặt: bám Jhin, không nhắc Master Yi trong giao tranh', d: duo, live: {away: ['Master Yi']}, want: o => o.title.includes('Jhin') && !o.fight.includes('Master Yi')},
  {id: 'B5', group: 'Yuumi, bám ai', say: 'Master Yi mạnh nhưng vắng mặt: tạm bám Jhin, Master Yi trở lại thì chuyển sang', d: duo, live: {ally: 'Master Yi', away: ['Master Yi']}, want: o => o.title.includes('Jhin') && /Master Yi trở lại/.test(o.now) && !/cùng Master Yi/.test(o.now)},
  {id: 'B6', group: 'Yuumi, bám ai', say: 'Chỉ còn Ornn: giúp Ornn rút, không dùng R để giao tranh', d: duo, live: {away: ['Master Yi', 'Jhin', 'Orianna']}, want: o => /Ornn/.test(o.fight) && /rút|lùi/i.test(o.fight) && !/ngay sau/.test(o.fight)},
  {id: 'B7', group: 'Yuumi, bám ai', say: 'Không còn ai để bám: ở lại căn cứ, không nói tới đồng đội đang đứng cạnh', d: duo, live: {away: ['Master Yi', 'Jhin', 'Orianna', 'Ornn']}, want: o => /căn cứ/.test(o.verdict + o.fight) && !/[Cc]ạnh đồng đội|[Đđ]ứng gần/.test(o.fight) && !o.targets.length},
  {id: 'E1', group: 'Yuumi, tướng địch mạnh', say: 'Zed: giữ E cho Jinx lúc Zed dùng R', d: ride({}, BLADES), live: {foe: 'Zed'}, want: o => told(o, 'Zed', 'E') > 0 && told(o, 'Zed', 'R') > 0 && o.now.includes('Jinx')},
  {id: 'E2', group: 'Yuumi, tướng địch mạnh', say: 'Zed áp sát, có mang Kiệt Sức: dùng Kiệt Sức lên Zed', d: ride({}, BLADES), live: {foe: 'Zed'}, want: o => !o.spells.includes('Exhaust') || /Kiệt Sức[^.]*Zed/.test(o.now)},
  {id: 'E3', group: 'Yuumi, tướng địch mạnh', say: 'Leona: giữ E cho lúc Leona khống chế người được bám', d: ride({}, LOCKS), live: {foe: 'Leona'}, want: o => o.lines.some(t => /\bE\b[^.]*lá chắn[^.]*Leona dùng/.test(t))},
  {id: 'E4', group: 'Yuumi, tướng địch mạnh', say: 'Zed mạnh: giao tranh nêu Zed trước những kẻ áp sát khác', d: ride({}, BLADES), live: {foe: 'Zed'}, want: o => o.targets[0] === 'Zed' && !/Tryndamere hoặc Zed/.test(o.fight)},
  {id: 'E5', group: 'Yuumi, tướng địch mạnh', say: 'Aatrox mạnh, Warwick có khống chế nặng: câu bám nói rõ lá chắn dành cho ai trước', d: ride({}, MENDS), live: {foe: 'Aatrox'}, want: o => /\bE\b[^.]*Aatrox trước/.test(o.fight) && o.targets.includes('Aatrox')},
  ...Object.entries({N1: LOCKS, N2: BLADES, N3: MAGIC, N4: MENDS, N5: TANKS, N6: WALLS}).map(([id, foes]) => ({id, group: 'Yuumi, không nói sai', say: `Bất kỳ ai trong ${Object.values(foes).join(', ')} mạnh: không bảo né, lùi lại, phản công hay mua món`, d: ride({}, foes), each: Object.values(foes).map(foe => ({foe})), want: o => o.now.split(/(?<=\.) /).every(t => !EXPOSED.test(t))})),
  {id: 'B8', group: 'Yuumi, bám ai', say: 'Bất lợi, Ornn và Jhin vắng mặt: lùi về trụ, không bảo để Ornn mở giao tranh tranh mục tiêu', d: duo, live: {team: 'behind', away: ['Ornn', 'Jhin']}, want: o => /lùi/.test(o.verdict) && !/Ornn/.test(o.now + o.fight) && !/mở giao tranh/.test(o.now)},
  {id: 'B9', group: 'Yuumi, bám ai', say: 'Ornn mạnh nhưng đội kém hai người: giúp Master Yi rút, không bảo vào giao tranh sau Ornn', d: duo, live: {ally: 'Ornn', away: ['Jhin', 'Orianna']}, want: o => /Master Yi/.test(o.now + o.fight) && !/[Vv]ào giao tranh/.test(o.now + o.fight)},
  {id: 'M1', group: 'Yuumi, mua tiếp', say: 'Món nhiệm vụ của hỗ trợ tự nâng cấp: không bao giờ là món mua tiếp', d: duo, live: {}, want: o => o.next !== 'Black Mist Scythe' && o.items.includes('Black Mist Scythe')},
  {id: 'M2', group: 'Yuumi, mua tiếp', say: 'Orianna mạnh: Trượng Lưu Thủy mua trước Lư Hương Sôi Sục', d: duo, live: {ally: 'Orianna', bought: KIT}, want: o => at(o, 'Staff of Flowing Water') < at(o, 'Ardent Censer')},
  {id: 'M3', group: 'Yuumi, mua tiếp', say: 'Master Yi mạnh: Lư Hương Sôi Sục mua trước Trượng Lưu Thủy', d: duo, live: {ally: 'Master Yi', bought: KIT}, want: o => at(o, 'Ardent Censer') < at(o, 'Staff of Flowing Water') && o.next === 'Ardent Censer'},
  {id: 'M4', group: 'Yuumi, mua tiếp', say: 'Leona mạnh, đã có một món và giày: mua ngay Chuông Bảo Hộ Mikael', d: ride({}, LOCKS), live: {foe: 'Leona', bought: KIT}, want: o => o.next === "Mikael's Blessing"},
  {id: 'M5', group: 'Yuumi, mua tiếp', say: 'Aatrox mạnh, đã có một món và giày: mua ngay Quỷ Thư Morello', d: ride({}, MENDS), live: {foe: 'Aatrox', bought: KIT}, want: o => o.next === 'Morellonomicon'},
  {id: 'M6', group: 'Yuumi, mua tiếp', say: 'Đang yếu: trang bị bảo vệ đúng người được bám, không phải người khác', d: duo, live: {self: 'behind'}, want: o => o.kitWhy.includes('Master Yi') && !o.kitWhy.includes('Jhin')},
  {id: 'V1', group: 'Yuumi, ai vắng mặt', say: 'Kém một người: việc là giúp người được bám rút, không phải mở giao tranh', d: duo, live: {away: ['Orianna']}, want: o => /rút|lùi/i.test(o.fight) && !/ngay sau/.test(o.fight)},
  {id: 'V2', group: 'Yuumi, ai vắng mặt', say: 'Người khống chế nguy hiểm nhất vắng mặt: không giữ lá chắn chờ người đó', d: duo, live: {away: ['Nami', 'Lee Sin']}, want: o => !/Nami|Lee Sin/.test(o.fight)},
  {id: 'V3', group: 'Yuumi, ai vắng mặt', say: 'Ornn vắng mặt: không chờ R của Ornn', d: duo, live: {away: ['Ornn', 'Garen']}, want: o => !o.fight.includes('Ornn')},
];
