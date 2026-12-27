// Đề bài cho từng tướng, làm lần lượt theo thứ tự chữ cái. Mỗi tướng được hỏi về mọi bước của app: đi đường hoặc đi rừng, nhiệm vụ, trang bị, giao tranh, phối hợp, và lúc trận đang diễn ra.
// Kỳ vọng viết theo dữ kiện chiêu trong Core, trước khi sửa Lab. Sai đề thì sửa đề và ghi lý do, không sửa cho khớp kết quả.
import {TEAMS, names} from './cases.mjs';
import {clash} from './clash.mjs';

const five = (baron, jungle, mid, dragon, support) => ({baron, jungle, mid, dragon, support}), slots = o => o.items.filter(i => !/Greaves|Treads|Steelcaps|Boots/.test(i)), at = (o, n) => { const k = slots(o).indexOf(n); return k < 0 ? 9 : k; };
const key = k => new RegExp(`(?<![\\p{L}'])${k}(?![\\p{L}'])`, 'u'), LONG = /đánh dài|trao đổi dài|bám sát mục tiêu/, AWAY = /rồi lùi|[Tt]rao đổi ngắn|lùi lại ngay/;
/** Dùng chiêu `mine` của mình để né chiêu của `who`. */
const dodges = (text, who, mine) => new RegExp(`(?<!\\p{L})${mine}(?!\\p{L})[^.]*né [^.]*của ${who}`, 'u').test(text);
const PLATE = ["Death's Dance", "Randuin's Omen", "Dead Man's Plate", 'Guardian Angel'], STILL = five('Garen', 'Lee Sin', 'Annie', 'Ashe', 'Soraka');

// Aatrox: gần hết sát thương nằm ở ba lượt Q, chiêu này không nhắm thẳng nên địch lướt đi là trượt. Q chỉ hất tung ở rìa ngoài, W kéo địch lại, E lướt ngắn, R tăng tốc và sát thương.
// Đòn đánh không phải nguồn sát thương chính nên gây mù, né đòn hay tăng tốc độ đánh gần như không ảnh hưởng tới Aatrox.
const top = (foe, mates) => clash('Aatrox', 'baron', {baron: foe}, mates), wood = (foes, mates) => clash('Aatrox', 'jungle', foes, mates), team = (t, mates) => clash('Aatrox', 'baron', t, mates);
const AATROX = [
  {id: 'Aatrox 1', group: 'Aatrox, đi đường', say: 'Riven: chờ Riven lướt xong mới dùng Q', d: top('Riven'), want: o => names(o.early, 'Riven', 'EQ') && key('Q').test(o.early)},
  {id: 'Aatrox 2', group: 'Aatrox, đi đường', say: 'Teemo: gây mù không cản được Q, nên phải chờ W là chiêu bỏ chạy, không phải Q', d: top('Teemo'), want: o => names(o.early, 'Teemo', 'W') && !names(o.early, 'Teemo', 'Q')},
  {id: 'Aatrox 3', group: 'Aatrox, đi đường', say: 'Dr. Mundo: không có chiêu thoát, nội tại chặn khống chế đầu tiên; không gọi Dr. Mundo là yếu khi bị đánh gần', d: top('Dr. Mundo'), want: o => /[Nn]ội tại/.test(o.early) && !/yếu khi bị/.test(o.early)},
  {id: 'Aatrox 4', group: 'Aatrox, đi đường', say: 'Malphite khắc Aatrox: không bảo bám sát đánh dài, không gọi Malphite là yếu khi bị đánh gần', d: top('Malphite'), want: o => !/yếu khi bị/.test(o.early) && !LONG.test(o.early) && /Malphite/.test(o.early)},
  {id: 'Aatrox 5', group: 'Aatrox, đi đường', say: 'Fiora: chờ W của Fiora vì chiêu này chặn hất tung', d: top('Fiora'), want: o => names(o.early, 'Fiora', 'W') && !LONG.test(o.early)},
  {id: 'Aatrox 6', group: 'Aatrox, đi đường', say: 'Jax: dùng E để ra khỏi tầm choáng của E, không nhắc chuyện đòn đánh bị né', d: top('Jax'), want: o => dodges(o.early, 'Jax', 'E') && !/[Đđ]òn đánh/.test(o.early)},
  {id: 'Aatrox 7', group: 'Aatrox, đi đường', say: 'Sett: nhắc E hoặc W của Sett', d: top('Sett'), want: o => names(o.early, 'Sett', 'EW')},
  {id: 'Aatrox 8', group: 'Aatrox, đi đường', say: 'Không câu nào bảo đánh dài khi câu khác bảo đánh xong thì lùi', each: ['Teemo', 'Fiora', 'Irelia', 'Darius', 'Gnar', 'Jayce', 'Olaf', 'Vayne'].map(n => top(n)), want: o => !(LONG.test(o.early) && AWAY.test(o.early))},
  {id: 'Aatrox 9', group: 'Aatrox, đi đường', say: 'Câu chung của tướng không lặp lại ở mọi đối thủ', d: top('Sett'), other: top('Camille'), want: (o, p) => !/rìa ngoài mới hất tung/.test(o.early) || !/rìa ngoài mới hất tung/.test(p.early)},
  {id: 'Aatrox 10', group: 'Aatrox, đi rừng', say: 'Fiddlesticks: giữ khống chế để ngắt W', d: wood({jungle: 'Fiddlesticks'}), want: o => names(o.early, 'Fiddlesticks', 'W')},
  {id: 'Aatrox 11', group: 'Aatrox, đi rừng', say: 'Rammus nhiều giáp: không vào rừng địch tranh, nói rõ lý do', d: wood({jungle: 'Rammus'}), want: o => !/xâm nhập rừng địch/.test(o.early) && /giáp/.test(o.early)},
  {id: 'Aatrox 12', group: 'Aatrox, đường và rừng', say: 'Rừng nhà tới gank: nói ai dùng khống chế trước', d: top('Garen'), want: o => names(o.brief, 'Vi', 'QR') && /gank/.test(o.brief) && !/Bạn có khống chế: gọi/.test(o.brief)},

  {id: 'Aatrox 13', group: 'Aatrox, nhiệm vụ', say: 'Sát thương lên trụ thấp, chiêu cuối dành cho giao tranh: không giao việc đẩy đường xa', each: [team({}), team(TEAMS.tanks), team({baron: 'Fiora'}), team(TEAMS.control)], want: o => !/Đẩy đường xa/.test(o.title) && !/đẩy lẻ/.test(o.brief)},
  {id: 'Aatrox 14', group: 'Aatrox, nhiệm vụ', say: 'Tuyến sau mỏng và không có chiêu thoát: áp sát tuyến sau', d: team(STILL), want: o => /Annie|Ashe/.test(o.title) && key('R').test(o.fight)},
  {id: 'Aatrox 15', group: 'Aatrox, nhiệm vụ', say: 'Fiora đi cùng đội hình đó vẫn được giao đẩy đường xa', d: clash('Fiora', 'baron'), want: o => /Đẩy đường xa/.test(o.title)},

  {id: 'Aatrox 16', group: 'Aatrox, trang bị', say: 'Năm tướng đỡ đòn: Rìu Đen trong ba món đầu', d: team(TEAMS.tanks), want: o => at(o, 'Black Cleaver') < 3},
  {id: 'Aatrox 17', group: 'Aatrox, trang bị', say: 'Địch toàn vật lý: Vũ Điệu Tử Thần đứng trước mọi món giáp khác, Giày Thép Gai', d: team(TEAMS.physical), want: o => at(o, "Death's Dance") < 4 && PLATE.every(n => at(o, "Death's Dance") <= at(o, n)) && o.items.includes('Plated Steelcaps')},
  {id: 'Aatrox 18', group: 'Aatrox, trang bị', say: 'Địch nhiều sát thương phép: Giày Thủy Ngân và Chùy Gai Malmortius', d: team(TEAMS.magic), want: o => o.items.includes("Mercury's Treads") && at(o, 'Maw of Malmortius') < 3},
  {id: 'Aatrox 19', group: 'Aatrox, trang bị', say: 'Địch hồi máu nhiều: Cưa Xích Hóa Kỹ trong bộ chính', d: team({...TEAMS.healing, baron: 'Fiora'}), want: o => at(o, 'Chempunk Chainsword') < 9},

  {id: 'Aatrox 20', group: 'Aatrox, giao tranh', say: 'Câu giao tranh phải nói tới Q, nguồn sát thương chính', each: [team({}), team(STILL), team(TEAMS.kiting)], want: o => key('Q').test(o.fight)},
  {id: 'Aatrox 21', group: 'Aatrox, giao tranh', say: 'Năm tướng khống chế và đội hình dễ bắt: vào khác nhau', d: team(TEAMS.control), other: team(STILL), want: (o, p) => o.frame !== p.frame},
  {id: 'Aatrox 22', group: 'Aatrox, giao tranh', say: 'Đồng đội là Lulu: không nhắc tăng tốc độ đánh, vì sát thương đến từ chiêu', d: team({}), want: o => !/tốc độ đánh/.test(o.brief)},
  {id: 'Aatrox 23', group: 'Aatrox, giao tranh', say: 'Gọi người chơi là "bạn", không gọi tên tướng', each: [team({}), team(TEAMS.tanks), wood({})], want: o => !/Aatrox/.test(o.brief.replace(/Aatrox, (đường|đi) /, ''))},
];
const AATROX_LIVE = [
  {id: 'Aatrox 30', group: 'Aatrox, trong trận', say: 'Malphite mạnh: nhắc chiêu cuối của Malphite', d: team(TEAMS.control), live: {foe: 'Malphite'}, want: o => names(o.now, 'Malphite', 'R')},
  {id: 'Aatrox 31', group: 'Aatrox, trong trận', say: 'Rammus mạnh: dùng E né hoặc chờ khiêu khích, không dặn ngừng đánh thường', d: team(TEAMS.control), live: {foe: 'Rammus'}, want: o => names(o.now, 'Rammus', 'EQ') && !/đánh thường|[Đđ]òn đánh|xạ thủ/.test(o.now)},
  {id: 'Aatrox 32', group: 'Aatrox, trong trận', say: 'Fiora mạnh: chờ W, không đấu tay đôi', d: team({baron: 'Fiora'}), live: {foe: 'Fiora'}, want: o => names(o.now, 'Fiora', 'W')},
  {id: 'Aatrox 33', group: 'Aatrox, trong trận', say: "Kai'Sa mạnh: nhắc đúng chiêu của Kai'Sa", d: team({}), live: {foe: "Kai'Sa"}, want: o => names(o.now, "Kai'Sa", 'ER')},
  {id: 'Aatrox 34', group: 'Aatrox, trong trận', say: 'Đang yếu: nêu tên đối thủ phải tránh và người khống chế giúp mình', d: team({}), live: {self: 'behind'}, want: o => /Garen/.test(o.now) && /Vi|Orianna|Lulu/.test(o.now)},
  {id: 'Aatrox 35', group: 'Aatrox, trong trận', say: 'Đang mạnh: câu dặn theo bộ chiêu của mình, có nhắc chiêu', d: team({}), live: {self: 'ahead'}, want: o => /(?<![\p{L}'])[QWER](?![\p{L}'])/u.test(o.now)},
  {id: 'Aatrox 36', group: 'Aatrox, trong trận', say: 'Đang mạnh gặp hai đội hình khác nhau: hai câu khác nhau', d: team(TEAMS.tanks), other: team(STILL), live: {self: 'ahead'}, want: (o, p) => o.now !== p.now},
];

/** Những tướng đã làm xong, theo thứ tự chữ cái. */
export const ROSTER = {Aatrox: ['baron', 'jungle']};
export const ROSTER_CASES = [...AATROX], ROSTER_LIVE = [...AATROX_LIVE];
