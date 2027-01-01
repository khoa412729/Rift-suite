// Đề bài cho Strat: đặt Master Yi vào nhiều trận khác nhau, ghi trước điều một người chơi Yi giỏi sẽ mong thấy.
// Kỳ vọng viết theo dữ kiện chiêu trong Core, trước khi viết Lab. Sai đề thì sửa đề và ghi lý do, không sửa cho khớp kết quả.
const ALLIES = {baron: 'Ornn', jungle: 'Vi', mid: 'Orianna', dragon: 'Jinx', support: 'Lulu'}, ENEMIES = {baron: 'Garen', jungle: 'Lee Sin', mid: 'Ahri', dragon: "Kai'Sa", support: 'Nami'};
export const ME = 'Master Yi';

/** Yi ở một đường; `foes` và `mates` chỉ ghi những người khác với trận thường. */
export function match(lane, foes = {}, mates = {}) {
  const allies = {...ALLIES, ...mates};
  delete allies[lane];
  return {lane, me: ME, allies, enemies: {...ENEMIES, ...foes}, bans: []};
}
const five = (baron, jungle, mid, dragon, support) => ({baron, jungle, mid, dragon, support});

export const TEAMS = {
  control: five('Malphite', 'Rammus', 'Lissandra', 'Ashe', 'Leona'),
  tanks: five('Dr. Mundo', 'Sion', 'Galio', "Cho'Gath", 'Braum'),
  magic: five('Rumble', 'Amumu', 'Syndra', 'Ziggs', 'Zyra'),
  physical: five('Tryndamere', "Kha'Zix", 'Zed', 'Draven', 'Pyke'),
  healing: five('Aatrox', 'Warwick', 'Vladimir', 'Samira', 'Soraka'),
  kiting: five('Teemo', 'Nidalee', 'Ziggs', 'Ashe', 'Janna'),
  open: five('Tryndamere', 'Kindred', 'Katarina', 'Ezreal', 'Yuumi'),
  antiAttack: five('Jax', 'Rammus', 'Nasus', 'Teemo', 'Shen'),
};
const RESIST = ["Wit's End", 'Maw of Malmortius', 'Mercurial Scimitar'], PLATE = ["Death's Dance", 'Guardian Angel', 'Plated Steelcaps', "Randuin's Omen", "Dead Man's Plate", 'Frozen Heart'], ANTIHEAL = ['Mortal Reminder', 'Chempunk Chainsword', 'Thornmail'];
const some = (l, w) => l.some(x => w.includes(x)), none = (l, w) => !some(l, w), slots = o => o.items.filter(i => !/Greaves|Treads|Steelcaps|Boots/.test(i));
/** Có nhắc đúng chiêu của đúng tướng không: "E của Jax", "khi Jax đã dùng E". */
export const names = (text, who, keys) => new RegExp(`\\b[${keys}]\\b[^.]{0,12} của ${who}|${who}[^.]{0,30}\\b[${keys}]\\b`).test(text);
/** Nói bằng tác dụng thay cho tên chiêu cũng tính là đã nhắc. */
const blinds = o => names(o.brief, 'Teemo', 'Q') || /Teemo gây mù/.test(o.brief);
const says = (who, keys) => o => names(o.brief, who, keys);

export const CASES = [
  // Trang bị
  {id: 'T1', group: 'Trang bị', say: 'Địch bốn tướng phép: Giày Thủy Ngân, kháng phép trong ba món đầu, không mua giáp', d: match('jungle', TEAMS.magic), want: o => o.items.includes("Mercury's Treads") && some(slots(o).slice(0, 3), RESIST) && none(o.items, PLATE)},
  {id: 'T2', group: 'Trang bị', say: 'Địch toàn vật lý: có giáp, không mua kháng phép', d: match('jungle', TEAMS.physical), want: o => some(o.items, PLATE) && none(o.items, RESIST)},
  {id: 'T3', group: 'Trang bị', say: 'Năm tướng khống chế: Giày Thủy Ngân và Đao Thủy Ngân trong ba món đầu', d: match('jungle', TEAMS.control), want: o => o.items.includes("Mercury's Treads") && slots(o).slice(0, 3).includes('Mercurial Scimitar')},
  {id: 'T4', group: 'Trang bị', say: 'Năm tướng đỡ đòn: Gươm Suy Vong trong hai món đầu và có món xuyên giáp', d: match('jungle', TEAMS.tanks), want: o => slots(o).slice(0, 2).includes('Blade of the Ruined King') && some(o.items, ['Terminus', "Lord Dominik's Regard", 'Mortal Reminder', 'Black Cleaver'])},
  {id: 'T5', group: 'Trang bị', say: 'Địch hồi máu nhiều: có món giảm hồi máu trong bộ chính', d: match('jungle', TEAMS.healing), want: o => some(o.items, ANTIHEAL)},
  {id: 'T6', group: 'Trang bị', say: 'Địch không hồi máu, không đỡ đòn: không mua giảm hồi máu, không mua xuyên giáp theo phần trăm', d: match('jungle', five('Teemo', "Kha'Zix", 'Lux', 'Ezreal', 'Janna')), want: o => none(o.items, [...ANTIHEAL, "Lord Dominik's Regard"])},
  {id: 'T7', group: 'Trang bị', say: 'Thua thế trước đội vật lý: món thứ hai là giáp', d: match('jungle', TEAMS.physical), mode: 'behind', want: o => some(slots(o).slice(1, 2), PLATE)},
  {id: 'T8', group: 'Trang bị', say: 'Thua thế trước đội phép: món thứ hai là kháng phép', d: match('jungle', TEAMS.magic), mode: 'behind', want: o => some(slots(o).slice(1, 2), RESIST)},
  {id: 'T9', group: 'Trang bị', say: 'Thua thế trước năm tướng khống chế: món thứ hai chống khống chế, không phải giáp', d: match('jungle', TEAMS.control), mode: 'behind', want: o => some(slots(o).slice(1, 2), ['Mercurial Scimitar', "Wit's End"]) && o.items.includes("Mercury's Treads")},
  // Ngọc và phép
  {id: 'N1', group: 'Ngọc và phép', say: 'Năm tướng khống chế: ngọc phòng thủ là Kiên Cường', d: match('jungle', TEAMS.control), want: o => o.runes.includes('Perseverance')},
  {id: 'N2', group: 'Ngọc và phép', say: 'Đường Baron gặp Teemo cấu rỉa: Ngọn Gió Thứ Hai', d: match('baron', {baron: 'Teemo'}), want: o => o.runes.includes('Second Wind')},
  {id: 'N3', group: 'Ngọc và phép', say: 'Đường giữa gặp Zed dồn sát thương: Giáp Cốt', d: match('mid', {mid: 'Zed'}), want: o => o.runes.includes('Bone Plating')},
  {id: 'N4', group: 'Ngọc và phép', say: 'Đường Rồng gặp Ashe, Leona và đội nhiều khống chế: Thanh Tẩy, hoặc Đao Thủy Ngân mua sớm', d: match('dragon', TEAMS.control), want: o => o.spells.includes('Cleanse') || slots(o).slice(0, 2).includes('Mercurial Scimitar')},
  {id: 'N5', group: 'Ngọc và phép', say: 'Đường Baron gặp Aatrox hồi máu: Thiêu Đốt', d: match('baron', TEAMS.healing), want: o => o.spells.includes('Ignite')},
  // Đi sai đường
  {id: 'D1', group: 'Đi đường', say: 'Vayne: chờ E đẩy lùi', d: match('baron', {baron: 'Vayne'}), want: says('Vayne', 'E')},
  {id: 'D2', group: 'Đi đường', say: 'Teemo: Q gây mù làm đòn đánh trượt', d: match('baron', {baron: 'Teemo'}), want: blinds},
  {id: 'D3', group: 'Đi đường', say: 'Jax: E né mọi đòn đánh', d: match('baron', {baron: 'Jax'}), want: says('Jax', 'E')},
  {id: 'D4', group: 'Đi đường', say: 'Malphite: E giảm tốc độ đánh', d: match('baron', {baron: 'Malphite'}), want: says('Malphite', 'E')},
  {id: 'D5', group: 'Đi đường', say: 'Shen: W chặn đòn đánh', d: match('baron', {baron: 'Shen'}), want: says('Shen', 'W')},
  {id: 'D6', group: 'Đi đường', say: 'Pantheon: E chặn sát thương từ phía trước', d: match('baron', {baron: 'Pantheon'}), want: says('Pantheon', 'E')},
  {id: 'D7', group: 'Đi đường', say: 'Nasus: W làm chậm tốc độ đánh', d: match('baron', {baron: 'Nasus'}), want: says('Nasus', 'W')},
  {id: 'D8', group: 'Đi đường', say: 'Fiora: W đỡ và phản lại', d: match('baron', {baron: 'Fiora'}), want: says('Fiora', 'W')},
  {id: 'D9', group: 'Đi đường', say: 'Zed: né R bằng Q', d: match('mid', {mid: 'Zed'}), want: says('Zed', 'R')},
  {id: 'D10', group: 'Đi đường', say: 'Lissandra: W giữ chân hoặc R khống chế', d: match('mid', {mid: 'Lissandra'}), want: says('Lissandra', 'WR')},
  {id: 'D11', group: 'Đi đường', say: 'Đường Rồng gặp Leona: tránh E và Q', d: match('dragon', {support: 'Leona'}), want: says('Leona', 'EQ')},
  {id: 'D12', group: 'Đi đường', say: 'Yi hỗ trợ: nói rõ Yi không có khống chế hay chiêu bảo vệ xạ thủ', d: match('support'), want: o => /không có (khống chế|chiêu bảo vệ|khả năng bảo vệ)/.test(o.brief) && /Yi|bạn/i.test(o.brief)},
  // Đi rừng gặp rừng dị
  {id: 'R1', group: 'Đi rừng', say: 'Rammus: W phản đòn, E khiêu khích', d: match('jungle', {jungle: 'Rammus'}), want: says('Rammus', 'WE')},
  {id: 'R2', group: 'Đi rừng', say: 'Shen: W chặn đòn đánh', d: match('jungle', {jungle: 'Shen'}), want: says('Shen', 'W')},
  {id: 'R3', group: 'Đi rừng', say: 'Teemo: Q gây mù', d: match('jungle', {jungle: 'Teemo'}), want: blinds},
  {id: 'R4', group: 'Đi rừng', say: 'Nunu: Q cướp mục tiêu lớn', d: match('jungle', {jungle: 'Nunu & Willump'}), want: says('Nunu & Willump', 'Q')},
  {id: 'R5', group: 'Đi rừng', say: 'Morgana: Q giữ chân', d: match('jungle', {jungle: 'Morgana'}), want: says('Morgana', 'Q')},
  {id: 'R6', group: 'Đi rừng', say: 'Jax: E né đòn đánh', d: match('jungle', {jungle: 'Jax'}), want: says('Jax', 'E')},
  {id: 'R7', group: 'Đi rừng', say: 'Brand: Q làm choáng khi đang cháy', d: match('jungle', {jungle: 'Brand'}), want: says('Brand', 'Q')},
  // Giao tranh
  {id: 'G1', group: 'Giao tranh', say: 'Năm tướng khống chế: nêu ít nhất hai chiêu phải chờ địch dùng trước', d: match('jungle', TEAMS.control), want: o => [['Malphite', 'R'], ['Rammus', 'EQ'], ['Lissandra', 'WR'], ['Ashe', 'R'], ['Leona', 'EQR']].filter(([n, k]) => names(o.fight, n, k)).length > 1},
  {id: 'G2', group: 'Giao tranh', say: 'Địch không có khống chế cứng: không bảo chờ khống chế', d: match('jungle', TEAMS.open), want: o => !/khống chế/.test(o.fight)},
  {id: 'G3', group: 'Giao tranh', say: 'Gặp đội thả diều và gặp năm tướng đỡ đòn thì vào giao tranh khác nhau', d: match('jungle', TEAMS.kiting), other: match('jungle', TEAMS.tanks), want: (o, p) => o.frame !== p.frame},
  {id: 'G4', group: 'Giao tranh', say: 'Đội có Kayle: nhắc R của Kayle giữ mạng cho Yi', d: match('jungle', {}, {mid: 'Kayle'}), want: says('Kayle', 'R')},
  {id: 'G5', group: 'Giao tranh', say: 'Đội có Zilean: nhắc R của Zilean hồi sinh Yi', d: match('jungle', {}, {mid: 'Zilean'}), want: says('Zilean', 'R')},
  {id: 'G6', group: 'Giao tranh', say: 'Đội không có ai mở giao tranh: nói rõ thiếu và phải làm gì', d: match('jungle', {}, five('Teemo', '', 'Lux', 'Ezreal', 'Soraka')), want: o => /không có (tướng|người|ai)[^.]*(mở|đỡ)|thiếu (tướng|người)[^.]*(mở|đỡ)/i.test(o.brief)},
  {id: 'G7', group: 'Giao tranh', say: 'Năm tướng khắc đòn đánh thường: nêu ít nhất ba người', d: match('jungle', TEAMS.antiAttack), want: o => ['Jax', 'Rammus', 'Nasus', 'Teemo', 'Shen'].filter(n => o.brief.includes(n)).length > 2},
  // Chọn tướng
  {id: 'C1', group: 'Chọn tướng', say: 'Sở trường là Yi nhưng địch đủ khống chế: khuyên không chọn Yi', pick: {lane: 'jungle', me: null, allies: {}, enemies: TEAMS.control, bans: [], pool: {[ME]: 2}}, want: p => p.avoid?.name === ME && !p.picks.some(x => x.name === ME)},
  {id: 'C2', group: 'Chọn tướng', say: 'Sở trường là Yi, địch không có khống chế cứng: Yi nằm trong gợi ý', pick: {lane: 'jungle', me: null, allies: {}, enemies: {...TEAMS.open, jungle: undefined}, bans: [], pool: {[ME]: 2}}, want: p => p.picks.some(x => x.name === ME)},
];
