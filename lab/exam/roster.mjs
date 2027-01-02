// Đề bài cho từng tướng, làm lần lượt theo thứ tự chữ cái. Mỗi tướng được hỏi về mọi bước của app: đi đường hoặc đi rừng, nhiệm vụ, trang bị, giao tranh, phối hợp, và lúc trận đang diễn ra.
// Kỳ vọng viết theo dữ kiện chiêu trong Core, trước khi sửa Lab. Sai đề thì sửa đề và ghi lý do, không sửa cho khớp kết quả.
import {TEAMS, names} from './cases.mjs';
import {clash} from './clash.mjs';
import {loadData} from '../../app/build.mjs';
import {awayCases, liveCases} from './common.mjs';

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

// Ahri: E mê hoặc là chiêu mở đầu, bay thẳng và dừng ở người hay lính trúng đầu tiên. Trúng E rồi mới dồn đủ Q, W. Đối thủ còn chiêu né, chiêu chặn đạn hay lá chắn chống khống chế thì E mất giá trị.
// R lướt ba lượt, vừa để áp sát vừa để thoát. Mọi sát thương đều đi qua chiêu, không chiêu nào tính theo máu của địch.
const mid = (foe, mates) => clash('Ahri', 'mid', {mid: foe}, mates), fox = (t, mates) => clash('Ahri', 'mid', t, mates), DASH = /chiêu lướt/, MAGES = ['Veigar', 'Annie', 'Lux', 'Orianna'];
/** Những câu nói về chiêu của mình mà không nêu tên ai: câu như vậy không được giống nhau ở mọi đối thủ. */
const plain = o => o.early.split(/(?<=\.) /).filter(l => !/^(?!Bạn )\p{Lu}[\p{L}']+ (?:dùng|giữ) /u.test(l) && /(?<![\p{L}'])[QWER](?![\p{L}'])/u.test(l) && !/\p{Lu}[\p{Ll}']+/u.test(l.replace(/^\p{L}+/u, '')));
const AHRI = [
  {id: 'Ahri 1', group: 'Ahri, đi đường', say: 'Đối thủ không có chiêu lướt thì không dặn chờ chiêu lướt', each: MAGES.map(n => mid(n)), want: o => !DASH.test(o.early)},
  {id: 'Ahri 2', group: 'Ahri, đi đường', say: 'Veigar: nhắc lồng E và cách dùng E của mình', d: mid('Veigar'), want: o => names(o.early, 'Veigar', 'E')},
  {id: 'Ahri 3', group: 'Ahri, đi đường', say: 'Yasuo: chờ tường gió W', d: mid('Yasuo'), want: o => names(o.early, 'Yasuo', 'W')},
  {id: 'Ahri 4', group: 'Ahri, đi đường', say: 'Mel: W phản lại chiêu bay tới, phải chờ W', d: mid('Mel'), want: o => names(o.early, 'Mel', 'W')},
  {id: 'Ahri 5', group: 'Ahri, đi đường', say: 'Fizz: chờ E của Fizz', d: mid('Fizz'), want: o => names(o.early, 'Fizz', 'E')},
  {id: 'Ahri 6', group: 'Ahri, đi đường', say: 'Morgana: lá chắn E chặn mê hoặc', d: mid('Morgana'), want: o => names(o.early, 'Morgana', 'E')},
  {id: 'Ahri 7', group: 'Ahri, đi đường', say: 'Zed: chờ W, chiêu đổi chỗ với bóng', d: mid('Zed'), want: o => names(o.early, 'Zed', 'W')},
  {id: 'Ahri 8', group: 'Ahri, đi đường', say: 'Vladimir: chờ W, lúc này không trúng chiêu nào', d: mid('Vladimir'), want: o => names(o.early, 'Vladimir', 'W')},
  {id: 'Ahri 9', group: 'Ahri, đi đường', say: 'Annie và Orianna không có chiêu thoát: dùng E trước rồi mới dồn chiêu', each: ['Annie', 'Orianna'].map(n => mid(n)), want: o => key('E').test(o.early) && /không có chiêu/.test(o.early)},
  {id: 'Ahri 10', group: 'Ahri, đi đường', say: 'Câu nói về chiêu của mình không giống nhau ở mọi đối thủ', d: mid('Annie'), other: mid('Zed'), want: (o, p) => !plain(o).some(l => plain(p).includes(l))},
  {id: 'Ahri 11', group: 'Ahri, đường và rừng', say: 'Rừng nhà tới gank: nói ai dùng khống chế trước', d: mid('Annie'), want: o => /gank/.test(o.brief) && names(o.brief, 'Vi', 'QR')},

  {id: 'Ahri 12', group: 'Ahri, nhiệm vụ', say: 'Địch có người mỏng, không có chiêu thoát: giao việc hạ người đó, mở đầu bằng E', d: fox(STILL), want: o => /Annie|Ashe|Soraka/.test(o.title) && key('E').test(o.fight)},
  {id: 'Ahri 13', group: 'Ahri, nhiệm vụ', say: 'Năm tướng đỡ đòn: không giao việc hạ tuyến sau', d: fox(TEAMS.tanks), want: o => !/Kết liễu/.test(o.title)},

  {id: 'Ahri 14', group: 'Ahri, trang bị', say: 'Năm tướng đỡ đòn: Trượng Hư Vô trong ba món đầu', d: fox(TEAMS.tanks), want: o => at(o, 'Void Staff') < 3},
  {id: 'Ahri 15', group: 'Ahri, trang bị', say: 'Địch toàn vật lý, nhiều người áp sát: Đồng Hồ Cát Zhonya trong bốn món đầu', d: fox(TEAMS.physical), want: o => at(o, "Zhonya's Hourglass") < 4},
  {id: 'Ahri 16', group: 'Ahri, trang bị', say: 'Địch toàn phép: Dây Chuyền Chữ Thập trong bộ chính, không có Đồng Hồ Cát Zhonya', d: fox(TEAMS.magic), want: o => at(o, "Banshee's Veil") < 9 && at(o, "Zhonya's Hourglass") > 8},
  {id: 'Ahri 17', group: 'Ahri, trang bị', say: 'Địch hồi máu nhiều: Quỷ Thư Morello trong bộ chính', d: fox(TEAMS.healing), want: o => at(o, 'Morellonomicon') < 9},
  {id: 'Ahri 18', group: 'Ahri, trang bị', say: 'Đội hình dễ bắt, không ai áp sát: ba món đầu chỉ tăng sát thương', d: fox(STILL), want: o => ["Zhonya's Hourglass", "Banshee's Veil"].every(n => at(o, n) > 2)},

  {id: 'Ahri 19', group: 'Ahri, giao tranh', say: 'Samira hoặc Braum: giữ E khi chiêu chặn đạn đang bật', d: fox(TEAMS.healing), other: fox(TEAMS.tanks), want: (o, p) => names(o.fight, 'Samira', 'W') && names(p.fight, 'Braum', 'E')},
  {id: 'Ahri 20', group: 'Ahri, giao tranh', say: 'Địch nhiều khống chế: nêu một chiêu khống chế phải tránh, không bảo dùng R áp sát', d: fox(TEAMS.control), want: o => [['Malphite', 'R'], ['Rammus', 'EQ'], ['Lissandra', 'WR'], ['Ashe', 'R'], ['Leona', 'EQR']].some(([who, k]) => names(o.fight, who, k)) && !/R (?:để )?áp sát/.test(o.fight)},
  {id: 'Ahri 21', group: 'Ahri, giao tranh', say: 'Địch nhiều người lao vào: giữ R để thoát', d: fox(five('Camille', "Kha'Zix", 'Zed', 'Samira', 'Pyke')), want: o => /R[^.]*(?:thoát|né)/.test(o.fight)},
  {id: 'Ahri 22', group: 'Ahri, giao tranh', say: 'Hai đội trái ngược thì cách vào giao tranh khác nhau', d: fox(TEAMS.control), other: fox(STILL), want: (o, p) => o.frame !== p.frame},
  {id: 'Ahri 23', group: 'Ahri, giao tranh', say: 'Việc cuối trận không phải một câu dùng cho mọi đội hình', d: fox(TEAMS.control), other: fox(TEAMS.open), want: (o, p) => !(/Hạ gục một chủ lực địch rồi rút lui/.test(o.brief) && /Hạ gục một chủ lực địch rồi rút lui/.test(p.brief))},
  {id: 'Ahri 24', group: 'Ahri, giao tranh', say: 'Gọi người chơi là "bạn", không gọi tên tướng', each: [fox({mid: 'Annie'}), fox({...TEAMS.tanks}), mid('Zed')], want: o => !/Ahri/.test(o.brief.replace(/Ahri, đường /, ''))},
];
const AHRI_LIVE = [
  {id: 'Ahri 30', group: 'Ahri, trong trận', say: 'Malphite mạnh: nhắc chiêu cuối của Malphite', d: fox(TEAMS.control), live: {foe: 'Malphite'}, want: o => names(o.now, 'Malphite', 'R')},
  {id: 'Ahri 31', group: 'Ahri, trong trận', say: 'Zed mạnh: nhắc W hoặc chiêu cuối của Zed', d: mid('Zed'), live: {foe: 'Zed'}, want: o => names(o.now, 'Zed', 'WR')},
  {id: 'Ahri 32', group: 'Ahri, trong trận', say: 'Yasuo mạnh: nhắc tường gió W', d: mid('Yasuo'), live: {foe: 'Yasuo'}, want: o => names(o.now, 'Yasuo', 'W')},
  {id: 'Ahri 33', group: 'Ahri, trong trận', say: "Kai'Sa mạnh: chờ E của Kai'Sa rồi mới dùng E", d: mid('Annie'), live: {foe: "Kai'Sa"}, want: o => names(o.now, "Kai'Sa", 'E')},
  {id: 'Ahri 34', group: 'Ahri, trong trận', say: 'Đang yếu: nêu tên đối thủ phải tránh', d: mid('Zed'), live: {self: 'behind'}, want: o => /Zed/.test(o.now)},
  {id: 'Ahri 35', group: 'Ahri, trong trận', say: 'Đang mạnh: câu dặn theo bộ chiêu của mình', d: mid('Annie'), live: {self: 'ahead'}, want: o => key('E').test(o.now) || key('R').test(o.now)},
  {id: 'Ahri 36', group: 'Ahri, trong trận', say: 'Đang mạnh gặp hai đội hình khác nhau: hai câu khác nhau', d: fox(TEAMS.tanks), other: fox(STILL), live: {self: 'ahead'}, want: (o, p) => o.now !== p.now},
];

// Akali: không có khống chế nào. Q tầm ngắn rồi đánh thêm một đòn nhờ nội tại; E phóng phi tiêu, trúng ai thì lướt tới người đó; R lướt hai lượt, lượt sau mạnh hơn khi mục tiêu còn ít máu. R có từ cấp 5.
// W tạo khói tàng hình: địch không chọn được Akali làm mục tiêu, nên né được chiêu phải chọn mục tiêu, không né được chiêu trúng cả vùng. Ai cấm lướt, giữ chân hay chặn đạn thì cản được cả bộ chiêu.
const kali = (foe, mates) => clash('Akali', 'mid', {mid: foe}, mates), fist = (t, mates) => clash('Akali', 'mid', t, mates);
const AKALI = [
  {id: 'Akali 1', group: 'Akali, đi đường', say: 'Đối thủ không có chiêu lướt thì không dặn chờ chiêu lướt', each: MAGES.map(n => kali(n)), want: o => !DASH.test(o.early)},
  {id: 'Akali 2', group: 'Akali, đi đường', say: 'Vex: lướt tới là bị nội tại làm hoảng sợ, phải nhắc nội tại của Vex', d: kali('Vex'), want: o => /[Nn]ội tại của Vex|Vex[^.]*nội tại/.test(o.early)},
  {id: 'Akali 3', group: 'Akali, đi đường', say: 'Taliyah: E làm choáng người lướt qua', d: kali('Taliyah'), want: o => names(o.early, 'Taliyah', 'E')},
  {id: 'Akali 4', group: 'Akali, đi đường', say: 'Yasuo: tường gió W chặn phi tiêu E', d: kali('Yasuo'), want: o => names(o.early, 'Yasuo', 'W')},
  {id: 'Akali 5', group: 'Akali, đi đường', say: 'Fizz: chờ E của Fizz', d: kali('Fizz'), want: o => names(o.early, 'Fizz', 'E')},
  {id: 'Akali 6', group: 'Akali, đi đường', say: 'Vladimir: chờ W, lúc này không trúng chiêu nào', d: kali('Vladimir'), want: o => names(o.early, 'Vladimir', 'W')},
  {id: 'Akali 7', group: 'Akali, đi đường', say: 'Lissandra: W giữ chân và R làm choáng đều chặn được người áp sát', d: kali('Lissandra'), want: o => names(o.early, 'Lissandra', 'WR')},
  {id: 'Akali 8', group: 'Akali, đi đường', say: 'Galio: khiêu khích W hoặc cú lao E', d: kali('Galio'), want: o => names(o.early, 'Galio', 'WE')},
  {id: 'Akali 9', group: 'Akali, đi đường', say: 'Syndra: E đẩy ra và làm choáng', d: kali('Syndra'), want: o => names(o.early, 'Syndra', 'E')},
  {id: 'Akali 10', group: 'Akali, đi đường', say: 'Twisted Fate: lá bài W phải chọn mục tiêu, dùng khói W của mình để né', d: kali('Twisted Fate'), want: o => names(o.early, 'Twisted Fate', 'W') && dodges(o.early, 'Twisted Fate', 'W')},
  {id: 'Akali 11', group: 'Akali, đi đường', say: 'Lux và Orianna: nói rõ mạnh lên từ cấp 5 hoặc khi có R', each: ['Lux', 'Orianna'].map(n => kali(n)), want: o => /cấp 5/.test(o.early) || key('R').test(o.early)},
  {id: 'Akali 12', group: 'Akali, đi đường', say: 'Câu nói về chiêu của mình không giống nhau ở mọi đối thủ', d: kali('Annie'), other: kali('Zed'), want: (o, p) => !plain(o).some(l => plain(p).includes(l))},
  {id: 'Akali 13', group: 'Akali, đường và rừng', say: 'Rừng nhà tới gank: Vi khống chế trước, không nói Akali có khống chế', d: kali('Annie'), want: o => /gank/.test(o.brief) && names(o.brief, 'Vi', 'QR') && !/khống chế của bạn|[Bb]ạn (?:có|còn|dùng|giữ) khống chế/.test(o.brief)},

  {id: 'Akali 14', group: 'Akali, nhiệm vụ', say: 'Địch có người mỏng, không có chiêu thoát: giao việc hạ người đó, vào bằng E hoặc R', d: fist(STILL), want: o => /Annie|Ashe|Soraka/.test(o.title) && (key('E').test(o.fight) || key('R').test(o.fight))},
  {id: 'Akali 15', group: 'Akali, nhiệm vụ', say: 'Năm tướng đỡ đòn: không giao việc hạ tuyến sau', d: fist(TEAMS.tanks), want: o => !/Kết liễu/.test(o.title)},

  {id: 'Akali 16', group: 'Akali, trang bị', say: 'Năm tướng đỡ đòn: Trượng Hư Vô trong ba món đầu', d: fist(TEAMS.tanks), want: o => at(o, 'Void Staff') < 3},
  {id: 'Akali 17', group: 'Akali, trang bị', say: 'Địch toàn vật lý: Đồng Hồ Cát Zhonya trong ba món đầu', d: fist(TEAMS.physical), want: o => at(o, "Zhonya's Hourglass") < 3},
  {id: 'Akali 18', group: 'Akali, trang bị', say: 'Địch toàn phép: Dây Chuyền Chữ Thập trong bộ chính', d: fist(TEAMS.magic), want: o => at(o, "Banshee's Veil") < 9},
  {id: 'Akali 19', group: 'Akali, trang bị', say: 'Địch hồi máu nhiều: Quỷ Thư Morello trong bộ chính', d: fist(TEAMS.healing), want: o => at(o, 'Morellonomicon') < 9},

  {id: 'Akali 20', group: 'Akali, giao tranh', say: 'Poppy: W cấm lướt, phải được nhắc', d: fist({jungle: 'Poppy'}), want: o => names(o.fight, 'Poppy', 'W')},
  {id: 'Akali 21', group: 'Akali, giao tranh', say: 'Samira hoặc Braum: chiêu chặn đạn làm mất phi tiêu E', d: fist(TEAMS.healing), other: fist(TEAMS.tanks), want: (o, p) => names(o.brief, 'Samira', 'W') && names(p.brief, 'Braum', 'E')},
  {id: 'Akali 22', group: 'Akali, giao tranh', say: 'Địch nhiều khống chế: nêu một chiêu khống chế phải chờ', d: fist(TEAMS.control), want: o => [['Malphite', 'R'], ['Rammus', 'EQ'], ['Lissandra', 'WR'], ['Ashe', 'R'], ['Leona', 'EQR']].some(([who, k]) => names(o.fight, who, k))},
  {id: 'Akali 23', group: 'Akali, giao tranh', say: 'Zilean: R cứu người sắp bị kết liễu, phải được nhắc', d: fist({support: 'Zilean'}), want: o => names(o.brief, 'Zilean', 'R')},
  {id: 'Akali 24', group: 'Akali, giao tranh', say: 'Hai đội trái ngược thì cách vào giao tranh khác nhau', d: fist(TEAMS.control), other: fist(STILL), want: (o, p) => o.frame !== p.frame},
  {id: 'Akali 25', group: 'Akali, giao tranh', say: 'Gọi người chơi là "bạn", không gọi tên tướng', each: [fist({mid: 'Annie'}), fist({...TEAMS.tanks}), kali('Zed')], want: o => !/Akali/.test(o.brief.replace(/Akali, đường /, ''))},
];
const AKALI_LIVE = [
  {id: 'Akali 30', group: 'Akali, trong trận', say: 'Malphite mạnh: nhắc chiêu cuối của Malphite', d: fist(TEAMS.control), live: {foe: 'Malphite'}, want: o => names(o.now, 'Malphite', 'R')},
  {id: 'Akali 31', group: 'Akali, trong trận', say: 'Lissandra mạnh: nhắc W hoặc R của Lissandra', d: kali('Lissandra'), live: {foe: 'Lissandra'}, want: o => names(o.now, 'Lissandra', 'WR')},
  {id: 'Akali 32', group: 'Akali, trong trận', say: 'Vex mạnh: nhắc nội tại của Vex', d: kali('Vex'), live: {foe: 'Vex'}, want: o => /[Nn]ội tại của Vex|Vex[^.]*nội tại/.test(o.now)},
  {id: 'Akali 33', group: 'Akali, trong trận', say: 'Zed mạnh: nhắc W hoặc chiêu cuối của Zed', d: kali('Zed'), live: {foe: 'Zed'}, want: o => names(o.now, 'Zed', 'WR')},
  {id: 'Akali 34', group: 'Akali, trong trận', say: 'Đang yếu: nêu tên đối thủ phải tránh', d: kali('Zed'), live: {self: 'behind'}, want: o => /Zed/.test(o.now)},
  {id: 'Akali 35', group: 'Akali, trong trận', say: 'Đang mạnh: câu dặn theo bộ chiêu của mình', d: kali('Annie'), live: {self: 'ahead'}, want: o => key('E').test(o.now) || key('R').test(o.now)},
  {id: 'Akali 36', group: 'Akali, trong trận', say: 'Đang mạnh gặp hai đội hình khác nhau: hai câu khác nhau', d: fist(TEAMS.tanks), other: fist(STILL), live: {self: 'ahead'}, want: (o, p) => o.now !== p.now},
];

// Akshan: đánh xa, không có khống chế nào. Q là boomerang bay đi rồi bay về, trúng cả hai lượt mới đủ sát thương; R khóa một tướng rồi bắn năm phát, ai đứng giữa cũng chắn được. Cả hai là đạn bay nên tường gió và khiên chắn đạn làm mất tác dụng.
// E móc vào địa hình rồi đu, vừa bắn vừa đổi chỗ: vừa là chiêu thoát vừa là chiêu áp sát, bị khống chế hay bị cấm lướt là rơi. W tàng hình để đảo đường, không giúp né chiêu nào.
// Nội tại của W: góp sức hạ kẻ vừa giết đồng đội thì đồng đội đó hồi sinh. Trang bị của Akshan để tới sau bản 8.0 (chủ dự án, 31/12/2026) nên bộ này không hỏi về trang bị.
const shan = (foe, mates) => clash('Akshan', 'mid', {mid: foe}, mates), hook = (t, mates) => clash('Akshan', 'mid', t, mates), RAID = five('Camille', "Kha'Zix", 'Zed', 'Samira', 'Pyke'), LOCKS = [['Malphite', 'R'], ['Rammus', 'EQ'], ['Lissandra', 'WR'], ['Ashe', 'R'], ['Leona', 'EQR']];
/** Câu nói rằng hạ `killer` thì đồng đội `mate` hồi sinh. */
const revives = (text, killer, mate) => text.split(/(?<=\.) /).some(l => /hồi sinh/.test(l) && killer.test(l) && mate.test(l));
const AKSHAN = [
  {id: 'Akshan 1', group: 'Akshan, đi đường', say: 'Đối thủ không có chiêu lướt thì không dặn chờ chiêu lướt', each: MAGES.map(n => shan(n)), want: o => !DASH.test(o.early)},
  {id: 'Akshan 2', group: 'Akshan, đi đường', say: 'Yasuo: tường gió W chặn boomerang Q', d: shan('Yasuo'), want: o => names(o.early, 'Yasuo', 'W')},
  {id: 'Akshan 3', group: 'Akshan, đi đường', say: 'Mel: W phản lại đạn bay tới, phải chờ W', d: shan('Mel'), want: o => names(o.early, 'Mel', 'W')},
  {id: 'Akshan 4', group: 'Akshan, đi đường', say: 'Vex: đu tới gần là bị nội tại làm hoảng sợ, phải nhắc nội tại của Vex', d: shan('Vex'), want: o => /[Nn]ội tại của Vex|Vex[^.]*nội tại/.test(o.early)},
  {id: 'Akshan 5', group: 'Akshan, đi đường', say: 'Lissandra: W giữ chân và R làm choáng đều chặn được người đu tới', d: shan('Lissandra'), want: o => names(o.early, 'Lissandra', 'WR')},
  {id: 'Akshan 6', group: 'Akshan, đi đường', say: 'Syndra: E đẩy ra và làm choáng', d: shan('Syndra'), want: o => names(o.early, 'Syndra', 'E')},
  {id: 'Akshan 7', group: 'Akshan, đi đường', say: 'Twisted Fate: nhắc lá bài W; W của mình không né được chiêu này', d: shan('Twisted Fate'), want: o => names(o.early, 'Twisted Fate', 'W') && !dodges(o.early, 'Twisted Fate', 'W')},
  {id: 'Akshan 8', group: 'Akshan, đi đường', say: 'Zed và Fizz: nhắc đúng chiêu áp sát của từng người', each: [shan('Zed'), shan('Fizz')], want: o => names(o.early, 'Zed', 'W') || names(o.early, 'Fizz', 'E')},
  {id: 'Akshan 9', group: 'Akshan, đi đường', say: 'Galio: khiêu khích W hoặc cú lao E', d: shan('Galio'), want: o => names(o.early, 'Galio', 'WE')},
  {id: 'Akshan 10', group: 'Akshan, đi đường', say: 'Kassadin chỉ có chiêu dịch chuyển từ cấp 5: nói rõ phải ép trước mốc đó', d: shan('Kassadin'), want: o => /cấp 5/.test(o.early)},
  {id: 'Akshan 11', group: 'Akshan, đi đường', say: 'Annie và Orianna không có chiêu thoát: nói ra và nói dùng chiêu nào', each: ['Annie', 'Orianna'].map(n => shan(n)), want: o => /không có chiêu/.test(o.early) && key('Q').test(o.early)},
  {id: 'Akshan 12', group: 'Akshan, đi đường', say: 'Câu nói về chiêu của mình không giống nhau ở mọi đối thủ', d: shan('Annie'), other: shan('Zed'), want: (o, p) => !plain(o).some(l => plain(p).includes(l))},
  {id: 'Akshan 13', group: 'Akshan, đi đường', say: 'Không lặp câu chung của tướng ở hai đối thủ khác nhau', d: shan('Annie'), other: shan('Yasuo'), want: (o, p) => !(/Bắn hai phát để nhận lá chắn/.test(o.early) && /Bắn hai phát để nhận lá chắn/.test(p.early))},
  {id: 'Akshan 28', group: 'Akshan, đi đường', say: 'Cấu rỉa bằng Q; E là chiêu thoát duy nhất, hồi 12–18 giây, nên không dùng để cấu rỉa', each: ['Annie', 'Orianna', 'Kayle', 'Zed', 'Lux'].map(n => shan(n)), want: o => key('Q').test(o.early) && !/dùng E (?:mỗi khi|khi [^,.]* (?:tiến lên|đứng lại))/i.test(o.early)},
  {id: 'Akshan 29', group: 'Akshan, đi đường', say: 'W tàng hình để đảo đường: nói rõ đảo đường nào, vì ai; đội địch khác thì đường khác', d: hook(five('Camille', 'Lee Sin', 'Annie', 'Ashe', 'Soraka')), other: hook(five('Garen', 'Lee Sin', 'Annie', 'Ezreal', 'Yuumi')), want: (o, p) => /W[^.]*đường Rồng[^.]*(?:Ashe|Soraka)/.test(o.early) && /W[^.]*đường Baron[^.]*Garen/.test(p.early)},
  {id: 'Akshan 14', group: 'Akshan, đường và rừng', say: 'Rừng nhà tới gank: Vi khống chế trước, không nói Akshan có khống chế', d: shan('Annie'), want: o => /gank/.test(o.brief) && names(o.brief, 'Vi', 'QR') && !/khống chế của bạn|[Bb]ạn (?:có|còn|dùng|giữ) khống chế/.test(o.brief)},
  {id: 'Akshan 15', group: 'Akshan, đi đường', say: 'Lời khuyên về Zed không bảo mua Đồng Hồ Cát, món dành cho pháp sư', d: shan('Zed'), want: o => !/Đồng Hồ Cát/.test(o.brief)},

  // Ban đầu đòi tên người đó nằm ở nhiệm vụ. Sửa: Lee Sin trong đội này áp sát được tuyến sau, nên nhiệm vụ của xạ thủ là giữ khoảng cách; hạ ai thì phần giao tranh nói.
  {id: 'Akshan 16', group: 'Akshan, nhiệm vụ', say: 'Địch có người mỏng, không có chiêu thoát: nói phải hạ ai và dùng chiêu nào', d: hook(STILL), want: o => /Annie|Ashe|Soraka/.test(o.fight) && ['Q', 'E', 'R'].some(k => key(k).test(o.fight))},
  {id: 'Akshan 17', group: 'Akshan, nhiệm vụ', say: 'Năm tướng đỡ đòn: không giao việc hạ tuyến sau', d: hook(TEAMS.tanks), want: o => !/Kết liễu/.test(o.title)},

  {id: 'Akshan 18', group: 'Akshan, giao tranh', say: 'Samira hoặc Braum: chiêu chặn đạn làm mất Q và R', d: hook(TEAMS.healing), other: hook(TEAMS.tanks), want: (o, p) => names(o.brief, 'Samira', 'W') && names(p.brief, 'Braum', 'E')},
  {id: 'Akshan 19', group: 'Akshan, giao tranh', say: 'Địch nhiều người lao vào: giữ E để thoát', d: hook(RAID), want: o => /(?<![\p{L}'])E(?![\p{L}'])[^.]*(?:thoát|né|rút)/u.test(o.fight)},
  {id: 'Akshan 20', group: 'Akshan, giao tranh', say: 'Địch nhiều khống chế: nêu một chiêu khống chế phải chờ', d: hook(TEAMS.control), want: o => LOCKS.some(([who, k]) => names(o.fight, who, k))},
  {id: 'Akshan 21', group: 'Akshan, giao tranh', say: 'Poppy: W cấm lướt nên cũng cắt chiêu đu dây, phải được nhắc', d: hook({jungle: 'Poppy'}), want: o => names(o.brief, 'Poppy', 'W')},
  {id: 'Akshan 22', group: 'Akshan, giao tranh', say: 'Zilean: R cứu người sắp bị kết liễu, phải được nhắc', d: hook({support: 'Zilean'}), want: o => names(o.brief, 'Zilean', 'R')},
  {id: 'Akshan 23', group: 'Akshan, giao tranh', say: 'Zed dễ hạ Jinx nhất: nói hạ Zed thì Jinx hồi sinh', d: hook(TEAMS.physical), want: o => revives(o.brief, /Zed|Kha'Zix|Pyke/, /Jinx|Lulu/)},
  {id: 'Akshan 24', group: 'Akshan, giao tranh', say: 'Đội địch khác thì người phải hạ để hồi sinh đồng đội cũng khác', d: hook({mid: 'Zed'}), other: hook(five('Fiora', 'Rengar', 'Annie', 'Ashe', 'Soraka')), want: (o, p) => revives(o.brief, /Zed|Lee Sin/, /Jinx|Lulu/) && revives(p.brief, /Rengar|Fiora/, /Jinx|Lulu/)},
  {id: 'Akshan 39', group: 'Akshan, giao tranh', say: 'R bắn từ rất xa nhưng ai đứng giữa cũng chắn được: nói kết liễu ai và ai có thể chắn', d: hook(STILL), want: o => /(?<![\p{L}'])R(?![\p{L}'])[^.]*(?:Annie|Ashe|Soraka)|(?:Annie|Ashe|Soraka)[^.]*(?<![\p{L}'])R(?![\p{L}'])/u.test(o.fight) && /Garen[^.]*chắn|chắn[^.]*Garen/.test(o.fight)},
  {id: 'Akshan 25', group: 'Akshan, giao tranh', say: 'Hai đội trái ngược thì cách vào giao tranh khác nhau', d: hook(TEAMS.control), other: hook(STILL), want: (o, p) => o.frame !== p.frame},
  {id: 'Akshan 26', group: 'Akshan, giao tranh', say: 'Việc cuối trận không phải một câu dùng cho mọi đội hình', d: hook(TEAMS.control), other: hook(TEAMS.open), want: (o, p) => !(/đi sau tướng đỡ đòn, không tự đi cắm mắt/.test(o.brief) && /đi sau tướng đỡ đòn, không tự đi cắm mắt/.test(p.brief))},
  {id: 'Akshan 27', group: 'Akshan, giao tranh', say: 'Gọi người chơi là "bạn", không gọi tên tướng', each: [hook({mid: 'Annie'}), hook({...TEAMS.tanks}), shan('Zed')], want: o => !/Akshan/.test(o.brief.replace(/Akshan, đường /, ''))},
];
const AKSHAN_LIVE = [
  {id: 'Akshan 30', group: 'Akshan, trong trận', say: 'Malphite mạnh: nhắc chiêu cuối của Malphite', d: hook(TEAMS.control), live: {foe: 'Malphite'}, want: o => names(o.now, 'Malphite', 'R')},
  {id: 'Akshan 31', group: 'Akshan, trong trận', say: 'Yasuo mạnh: nhắc tường gió W', d: shan('Yasuo'), live: {foe: 'Yasuo'}, want: o => names(o.now, 'Yasuo', 'W')},
  {id: 'Akshan 32', group: 'Akshan, trong trận', say: 'Vex mạnh: nhắc nội tại của Vex', d: shan('Vex'), live: {foe: 'Vex'}, want: o => /[Nn]ội tại của Vex|Vex[^.]*nội tại/.test(o.now)},
  {id: 'Akshan 33', group: 'Akshan, trong trận', say: 'Zed mạnh: nhắc W hoặc chiêu cuối của Zed', d: shan('Zed'), live: {foe: 'Zed'}, want: o => names(o.now, 'Zed', 'WR')},
  {id: 'Akshan 34', group: 'Akshan, trong trận', say: 'Đang yếu: nêu tên đối thủ phải tránh', d: shan('Zed'), live: {self: 'behind'}, want: o => /Zed/.test(o.now)},
  {id: 'Akshan 35', group: 'Akshan, trong trận', say: 'Đang mạnh: câu dặn theo bộ chiêu của mình', d: shan('Annie'), live: {self: 'ahead'}, want: o => ['Q', 'E', 'R'].some(k => key(k).test(o.now))},
  {id: 'Akshan 36', group: 'Akshan, trong trận', say: 'Đang mạnh gặp hai đội hình khác nhau: hai câu khác nhau', d: hook(TEAMS.tanks), other: hook(STILL), live: {self: 'ahead'}, want: (o, p) => o.now !== p.now},
  // Ban đầu đòi nhắc hồi sinh khi Jinx vắng mặt. Sửa: kém người thì chỉ dặn cách rút, không giao mục tiêu để hạ; lời nhắc này thuộc về lúc đủ người giao tranh.
  {id: 'Akshan 37', group: 'Akshan, trong trận', say: 'Zed mạnh, đủ người: Zed hạ Jinx thì hạ Zed để Jinx hồi sinh', d: shan('Zed'), live: {foe: 'Zed'}, want: o => revives(`${o.now} ${o.fight}`, /Zed/, /Jinx/)},
  {id: 'Akshan 38', group: 'Akshan, trong trận', say: 'Zed mạnh, Jinx vắng mặt: kém người thì rút, không bảo dồn hạ ai', d: shan('Zed'), live: {self: 'ahead', foe: 'Zed', away: ['Jinx']}, want: o => !/hồi sinh|dồn hạ|[Bb]ắt Zed/.test(`${o.now} ${o.fight}`)},
];

// Alistar: hỗ trợ đánh gần, gần như không gây sát thương. W nhắm thẳng, húc tới rồi đẩy mục tiêu ra xa; Q hất tung mọi người đứng quanh mình. W nối Q ngay thì mục tiêu bị hất tung tại chỗ, W một mình thì đẩy mục tiêu về phía địch.
// Vì vậy mỗi trận chỉ có hai cách dùng: W nối Q để mở giao tranh, hoặc giữ Q và W để đẩy kẻ áp sát khỏi xạ thủ. E phải đánh trúng nhiều lần mới làm choáng. R giải khống chế và giảm 55–75% sát thương trong 7 giây.
// Trang bị để tới sau bản 8.0 (chủ dự án, 31/12/2026) nên bộ này không hỏi về trang bị.
const cow = (dragon, support, foes, mates) => clash('Alistar', 'support', {dragon, support, ...foes}, mates), herd = (t, mates) => clash('Alistar', 'support', t, mates);
/** Đội không có ai khác mở giao tranh được: việc đó là của Alistar. */
const LONE = {baron: 'Teemo', jungle: 'Kindred', mid: 'Ziggs', dragon: 'Jinx'}, COMBO = /(?<![\p{L}'])W(?![\p{L}'])[^.]*(?<![\p{L}'])Q(?![\p{L}'])/u;
/** Một câu có nhắc chiêu của mình (Q hoặc W) và tên `who`. */
const using = (text, who, keys = ['Q', 'W']) => text.split(/(?<=\.) /).some(l => l.includes(who) && keys.some(k => key(k).test(l.replace(new RegExp(`(?<![\\p{L}'])[QWER](?![\\p{L}']) của ${who}|${who}(?: đã| vừa)? (?:dùng|còn) [QWER](?![\\p{L}'])`, 'gu'), ''))));
const ALISTAR = [
  {id: 'Alistar 1', group: 'Alistar, đi đường', say: 'Xạ thủ địch không có chiêu thoát: nói rõ húc ai bằng W nối Q', each: [cow('Ashe', 'Lulu'), cow('Jhin', 'Soraka'), cow('Varus', 'Nami')], want: o => o.early.split(/(?<=\.) /).some(l => COMBO.test(l) && /Ashe|Jhin|Varus|Lulu|Soraka|Nami/.test(l))},
  {id: 'Alistar 2', group: 'Alistar, đi đường', say: 'Ezreal, Lucian, Tristana: chờ chiêu lướt rồi mới vào, vì hết hất tung là họ thoát ngay', each: [cow('Ezreal', 'Karma'), cow('Lucian', 'Nami'), cow('Tristana', 'Lulu')], want: o => names(o.early, 'Ezreal', 'E') || names(o.early, 'Lucian', 'E') || names(o.early, 'Tristana', 'W')},
  {id: 'Alistar 3', group: 'Alistar, đi đường', say: 'Janna: Q hất tung chặn được cú húc, phải chờ Q', d: cow('Ashe', 'Janna'), want: o => names(o.early, 'Janna', 'Q')},
  {id: 'Alistar 4', group: 'Alistar, đi đường', say: 'Morgana: E chặn khống chế cho xạ thủ, phải chờ E', d: cow('Jhin', 'Morgana'), want: o => names(o.early, 'Morgana', 'E')},
  {id: 'Alistar 5', group: 'Alistar, đi đường', say: 'Poppy: W chặn chiêu lướt nên chặn cú húc', d: cow('Jhin', 'Poppy'), want: o => names(o.early, 'Poppy', 'W')},
  {id: 'Alistar 6', group: 'Alistar, đi đường', say: 'Sivir: E chặn một chiêu, phải chờ E hoặc húc người còn lại', d: cow('Sivir', 'Lulu'), want: o => names(o.early, 'Sivir', 'E')},
  {id: 'Alistar 7', group: 'Alistar, đi đường', say: 'Leona, Nautilus, Pyke lao vào Jinx: nói dùng Q hoặc W đẩy họ ra', each: [['Leona', cow('Draven', 'Leona')], ['Nautilus', cow('Lucian', 'Nautilus')], ['Pyke', cow('Draven', 'Pyke')]].map(x => x[1]), want: o => ['Leona', 'Nautilus', 'Pyke'].some(n => using(o.early, n))},
  {id: 'Alistar 8', group: 'Alistar, đi đường', say: 'Samira: Q hoặc W ngắt chiêu cuối', d: cow('Samira', 'Lulu'), want: o => using(o.brief, 'Samira') && /ngắt/.test(o.brief)},
  {id: 'Alistar 9', group: 'Alistar, đi đường', say: 'Không bảo dọn lính bằng chiêu: Alistar là hỗ trợ, lính là của Jinx', each: [cow('Ashe', 'Leona'), cow('Draven', 'Pyke'), cow('Ashe', 'Janna')], want: o => !/(^|\. )Dọn lính/.test(o.early)},
  {id: 'Alistar 10', group: 'Alistar, đi đường', say: 'Không lặp câu chung "W nối Q khi xạ thủ địch tiến lên ăn lính" ở hai cặp khác nhau', d: cow('Ashe', 'Lulu'), other: cow('Ezreal', 'Karma'), want: (o, p) => !(/khi xạ thủ địch tiến lên ăn lính/.test(o.early) || /khi xạ thủ địch tiến lên ăn lính/.test(p.early))},
  // Đề sửa một lần: bản đầu tính cả câu phối hợp với Jinx (Q rồi bẫy E). Câu đó nói về đồng đội, hai trận này vẫn là Jinx nên giống nhau là đúng.
  {id: 'Alistar 11', group: 'Alistar, đi đường', say: 'Cặp đối thủ khác thì câu nói về Q và W của mình khác', d: cow('Ashe', 'Lulu'), other: cow('Draven', 'Leona'), want: (o, p) => { const l = x => x.early.split(/(?<=\.) /).filter(t => (key('W').test(t) || key('Q').test(t)) && !/^Bạn .*Jinx .*nối tiếp/.test(t)); return l(o).length > 0 && l(p).length > 0 && !l(o).some(t => l(p).includes(t)); }},
  {id: 'Alistar 12', group: 'Alistar, đường và rừng', say: 'Rừng nhà tới gank: nói thứ tự khống chế của hai người', d: cow('Ashe', 'Lulu'), want: o => o.brief.split(/(?<=\.) /).some(l => /gank/.test(l) && /Vi/.test(l) && (key('Q').test(l) || key('W').test(l)))},

  {id: 'Alistar 13', group: 'Alistar, nhiệm vụ', say: 'Không ai khác mở giao tranh được: việc của bạn là mở giao tranh', d: herd(STILL, LONE), want: o => /[Mm]ở giao tranh/.test(o.title)},
  {id: 'Alistar 14', group: 'Alistar, nhiệm vụ', say: 'Đội đã có Ornn mở giao tranh, địch có ba người lao vào: ở lại giữ Jinx', d: herd(TEAMS.physical), want: o => /Jinx/.test(o.title)},
  {id: 'Alistar 15', group: 'Alistar, nhiệm vụ', say: 'Không giao việc kết liễu hay gây sát thương', each: [herd({}), herd(TEAMS.tanks), herd(STILL), herd(STILL, LONE)], want: o => !/Kết liễu|Dồn sát thương|Hạ tướng/.test(o.title)},

  {id: 'Alistar 16', group: 'Alistar, giao tranh', say: 'Mở giao tranh: W nối Q lên người không có chiêu thoát', d: herd(STILL, LONE), want: o => o.fight.split(/(?<=\.) /).some(l => COMBO.test(l) && /Annie|Ashe|Soraka/.test(l))},
  {id: 'Alistar 17', group: 'Alistar, giao tranh', say: 'Giữ Jinx: chia Q và W cho hai kẻ áp sát, không chỉ nhắc Q', d: herd(TEAMS.physical), want: o => key('Q').test(o.fight) && key('W').test(o.fight) && /Zed|Kha'Zix|Pyke/.test(o.fight)},
  {id: 'Alistar 18', group: 'Alistar, giao tranh', say: 'W một mình đẩy mục tiêu ra xa đồng đội: phải dặn nối Q ngay khi mở giao tranh', d: herd(STILL, LONE), want: o => /nối[^.]*Q|Q[^.]*(?:ngay|liền)/.test(o.fight)},
  {id: 'Alistar 19', group: 'Alistar, giao tranh', say: 'Địch nhiều khống chế: giữ R để giải khống chế, nêu chiêu nào của ai', d: herd(TEAMS.control), want: o => o.brief.split(/(?<=\.) /).some(l => key('R').test(l) && /giải/.test(l) && LOCKS.some(([who, k]) => names(l, who, k)))},
  {id: 'Alistar 20', group: 'Alistar, giao tranh', say: 'Katarina, Samira, Nunu & Willump: giữ Q hoặc W để ngắt chiêu cuối', each: [herd({mid: 'Katarina'}), herd({dragon: 'Samira'}), herd({jungle: 'Nunu & Willump'})], want: o => o.brief.split(/(?<=\.) /).some(l => /ngắt/.test(l) && (key('Q').test(l) || key('W').test(l)) && /Katarina|Samira|Nunu & Willump/.test(l))},
  {id: 'Alistar 21', group: 'Alistar, giao tranh', say: 'Poppy và Janna: chiêu chặn được cú húc phải được nhắc khi mở giao tranh', d: herd({...STILL, support: 'Janna'}, LONE), other: herd({...STILL, jungle: 'Poppy'}, LONE), want: (o, p) => names(o.brief, 'Janna', 'QR') && names(p.brief, 'Poppy', 'W')},
  {id: 'Alistar 22', group: 'Alistar, giao tranh', say: 'Yasuo cùng đội: hất tung thì Yasuo dùng R nối tiếp', d: herd({}, {mid: 'Yasuo'}), want: o => /Yasuo/.test(o.brief) && /hất tung/.test(o.brief)},
  {id: 'Alistar 23', group: 'Alistar, giao tranh', say: 'Được giao ở lại giữ Jinx thì không câu nào nói bạn áp sát địch', d: herd(TEAMS.physical), want: o => !/khi bạn áp sát/.test(o.fight)},
  {id: 'Alistar 24', group: 'Alistar, giao tranh', say: 'Hai đội trái ngược thì cách vào giao tranh khác nhau', d: herd(TEAMS.physical), other: herd(STILL, LONE), want: (o, p) => o.frame !== p.frame && o.title !== p.title},
  {id: 'Alistar 25', group: 'Alistar, giao tranh', say: 'Câu cuối trận không phải một câu dùng cho mọi đội hình', d: herd(TEAMS.physical), other: herd(TEAMS.kiting), want: (o, p) => !(/Luôn ở cạnh chủ lực/.test(o.brief) && /Luôn ở cạnh chủ lực/.test(p.brief))},
  {id: 'Alistar 26', group: 'Alistar, giao tranh', say: 'Gọi người chơi là "bạn", không gọi tên tướng', each: [herd({}), herd(TEAMS.tanks), herd(STILL, LONE)], want: o => !/Alistar/.test(o.brief.replace(/Alistar, hỗ trợ/, ''))},
];
const ALISTAR_LIVE = [
  {id: 'Alistar 30', group: 'Alistar, trong trận', say: 'Zed mạnh: dùng Q hoặc W đẩy Zed khỏi Jinx, không bảo tránh đấu tay đôi', d: herd({mid: 'Zed'}), live: {foe: 'Zed'}, want: o => using(`${o.now} ${o.fight}`, 'Zed') && !/đấu tay đôi/.test(o.now)},
  {id: 'Alistar 31', group: 'Alistar, trong trận', say: 'Malphite mạnh: nhắc chiêu cuối của Malphite', d: herd(TEAMS.control), live: {foe: 'Malphite'}, want: o => names(o.now, 'Malphite', 'R')},
  {id: 'Alistar 32', group: 'Alistar, trong trận', say: 'Katarina mạnh: giữ Q hoặc W để ngắt chiêu cuối', d: herd({mid: 'Katarina'}), live: {foe: 'Katarina'}, want: o => using(`${o.now} ${o.fight}`, 'Katarina') && /ngắt/.test(`${o.now} ${o.fight}`)},
  {id: 'Alistar 33', group: 'Alistar, trong trận', say: 'Xạ thủ Ashe mạnh: nói cách bắt Ashe bằng W nối Q cùng đồng đội', d: herd(STILL), live: {foe: 'Ashe'}, want: o => using(o.now, 'Ashe')},
  {id: 'Alistar 34', group: 'Alistar, trong trận', say: 'Đang yếu: không tự mở giao tranh, đứng cạnh ai', d: herd(STILL, LONE), live: {self: 'behind'}, want: o => /Jinx/.test(o.now + o.fight) && !/Mở giao tranh khi/.test(o.fight)},
  {id: 'Alistar 35', group: 'Alistar, trong trận', say: 'Đang mạnh: câu dặn theo bộ chiêu của mình, có nhắc chiêu', d: herd({}), live: {self: 'ahead'}, want: o => ['Q', 'W', 'R'].some(k => key(k).test(o.now))},
  {id: 'Alistar 36', group: 'Alistar, trong trận', say: 'Đang mạnh gặp hai đội hình khác nhau: hai câu khác nhau', d: herd(TEAMS.tanks), other: herd(STILL), live: {self: 'ahead'}, want: (o, p) => o.now !== p.now},
  {id: 'Alistar 37', group: 'Alistar, trong trận', say: 'Kém hai người: chỉ có cách rút, dùng Q hoặc W chặn kẻ đuổi theo, không mở giao tranh', d: herd({}), live: {away: ['Ornn', 'Vi']}, want: o => (key('Q').test(o.fight) || key('W').test(o.fight)) && !/[Mm]ở giao tranh/.test(o.fight)},
];

// Ambessa: không có chiêu lướt riêng. Nội tại cho lướt ngắn ngay sau khi tung bất kỳ chiêu nào, nên muốn né hay muốn thoát thì phải còn một chiêu để tung; ai cấm lướt thì cản được cả bộ chiêu.
// Q là nguồn sát thương chính. W chặn mọi khống chế nhưng chỉ trong nửa giây, chặn trúng thì nổ mạnh hơn, nên phải dùng đúng lúc địch ra chiêu. E làm chậm mạnh quanh mình. Chiêu thường không có khống chế nào.
// R nhắm theo đường thẳng, đi xuyên qua người đứng trước và bắt tướng xa nhất; trong lúc bắt thì không bị cản. Trang bị để tới sau bản 8.0 (chủ dự án, 31/12/2026) nên bộ này không hỏi về trang bị.
const hound = (foe, mates) => clash('Ambessa', 'baron', {baron: foe}, mates), prowl = (foes, mates) => clash('Ambessa', 'jungle', foes, mates), pack = (t, mates) => clash('Ambessa', 'baron', t, mates);
/** Dùng W của mình để chặn chiêu `keys` của `who`. */
const blocks = (text, who, keys) => new RegExp(`(?<!\\p{L})W(?!\\p{L})[^.]*(?:chặn [^.]*[${keys}] của ${who}|[${keys}] của ${who}[^.]*chặn)|${who}[^.]*(?<!\\p{L})[${keys}](?!\\p{L})[^.]*(?<!\\p{L})W(?!\\p{L})[^.]*chặn`, 'u').test(text);
const AMBESSA = [
  {id: 'Ambessa 1', group: 'Ambessa, đi đường', say: 'Poppy: W cấm lướt, phải chờ W rồi mới áp sát', d: hound('Poppy'), want: o => names(o.early, 'Poppy', 'W') && /lướt/.test(o.early)},
  {id: 'Ambessa 2', group: 'Ambessa, đi đường', say: 'Sett: dùng W chặn cú kéo choáng E', d: hound('Sett'), want: o => blocks(o.early, 'Sett', 'E')},
  {id: 'Ambessa 3', group: 'Ambessa, đi đường', say: 'Renekton: choáng W nhắm thẳng nên không né được, dùng W của mình để chặn', d: hound('Renekton'), want: o => blocks(o.early, 'Renekton', 'W')},
  {id: 'Ambessa 4', group: 'Ambessa, đi đường', say: 'Volibear: dùng W chặn cú choáng Q', d: hound('Volibear'), want: o => blocks(o.early, 'Volibear', 'Q')},
  {id: 'Ambessa 5', group: 'Ambessa, đi đường', say: 'Garen: Q câm lặng làm mất cả chiêu lẫn lượt lướt, phải nhắc Q', d: hound('Garen'), want: o => names(o.early, 'Garen', 'Q')},
  {id: 'Ambessa 6', group: 'Ambessa, đi đường', say: 'Jax: nhắc cú choáng E', d: hound('Jax'), want: o => names(o.early, 'Jax', 'E')},
  {id: 'Ambessa 7', group: 'Ambessa, đi đường', say: 'Fiora: W đỡ được cả lượt chiêu, phải chờ W', d: hound('Fiora'), want: o => names(o.early, 'Fiora', 'W')},
  {id: 'Ambessa 8', group: 'Ambessa, đi đường', say: 'Darius: nhắc cú kéo E hoặc vòng chém Q', d: hound('Darius'), want: o => names(o.early, 'Darius', 'EQ')},
  {id: 'Ambessa 9', group: 'Ambessa, đi đường', say: 'Teemo: sát thương đến từ chiêu nên gây mù không phải điều cần chờ', d: hound('Teemo'), want: o => /Teemo/.test(o.early) && !/Q của Teemo|Teemo (?:đã )?dùng Q/.test(o.early)},
  {id: 'Ambessa 10', group: 'Ambessa, đi đường', say: 'Dr. Mundo, Olaf, Kennen: chiêu bay thẳng thì tung một chiêu rồi lướt sang bên để né', each: ['Dr. Mundo', 'Olaf', 'Kennen'].map(n => hound(n)), want: o => /lướt[^.]*né|né[^.]*lướt/.test(o.early) && ['Dr. Mundo', 'Olaf', 'Kennen'].some(n => names(o.early, n, 'Q'))},
  {id: 'Ambessa 11', group: 'Ambessa, đi đường', say: 'Câu nói về chiêu của mình không giống nhau ở mọi đối thủ', d: hound('Garen'), other: hound('Fiora'), want: (o, p) => !plain(o).some(l => plain(p).includes(l)) && !/Mỗi chiêu đi kèm một lần lướt/.test(o.early)},
  {id: 'Ambessa 12', group: 'Ambessa, đi đường', say: 'Đối thủ không có chiêu lướt thì không dặn chờ người đó lướt', each: ['Garen', 'Nasus', 'Sett'].map(n => hound(n)), want: o => !/(Garen|Nasus|Sett) [^.,]*lướt/.test(o.early)},
  {id: 'Ambessa 13', group: 'Ambessa, đường và rừng', say: 'Rừng nhà tới gank: Vi khống chế trước, mình nối tiếp; chiêu thường của mình không khống chế được ai', d: hound('Garen'), want: o => /gank/.test(o.brief) && names(o.brief, 'Vi', 'QR') && !/[Bb]ạn (?:có|còn) khống chế/.test(o.brief)},
  {id: 'Ambessa 14', group: 'Ambessa, đi rừng', say: 'Rammus: dùng W chặn khiêu khích E', d: prowl({jungle: 'Rammus'}), want: o => blocks(o.brief, 'Rammus', 'E')},
  {id: 'Ambessa 15', group: 'Ambessa, đi rừng', say: 'Amumu: Q là dây quấn bay thẳng làm choáng, phải nhắc Q', d: prowl({jungle: 'Amumu'}), want: o => names(o.early, 'Amumu', 'Q')},
  {id: 'Ambessa 16', group: 'Ambessa, đi rừng', say: 'Fiddlesticks: chiêu thường không ngắt được W, chỉ R ngắt được', d: prowl({jungle: 'Fiddlesticks'}), want: o => !/[QWE] (?:để |của bạn )?ngắt/.test(o.brief) && !/giữ khống chế để ngắt/i.test(o.brief)},
  {id: 'Ambessa 17', group: 'Ambessa, đi rừng', say: 'Hai người đi rừng khác nhau thì câu dặn khác nhau', d: prowl({jungle: 'Rammus'}), other: prowl({jungle: "Kha'Zix"}), want: (o, p) => !plain(o).some(l => plain(p).includes(l))},

  {id: 'Ambessa 18', group: 'Ambessa, nhiệm vụ', say: 'Tuyến sau mỏng và không có chiêu thoát: hạ người ở tuyến sau, vào bằng R', d: pack(STILL), want: o => /Annie|Ashe|Soraka/.test(o.title) && key('R').test(o.fight)},
  {id: 'Ambessa 19', group: 'Ambessa, nhiệm vụ', say: 'Năm tướng đỡ đòn: không giao việc hạ mục tiêu mỏng ở tuyến sau', d: pack(TEAMS.tanks), want: o => !/Kết liễu/.test(o.title) && !/mục tiêu mỏng/i.test(o.fight)},

  {id: 'Ambessa 20', group: 'Ambessa, giao tranh', say: 'R bắt tướng xa nhất trên đường thẳng: nói cách nhắm để trúng đúng người', each: [pack({}), pack(STILL), pack(TEAMS.kiting)], want: o => /xa nhất/.test(o.fight)},
  {id: 'Ambessa 21', group: 'Ambessa, giao tranh', say: 'Câu giao tranh phải nói tới Q, nguồn sát thương chính', each: [pack({}), pack(STILL), pack(TEAMS.kiting)], want: o => key('Q').test(o.fight)},
  {id: 'Ambessa 22', group: 'Ambessa, giao tranh', say: 'Địch nhiều khống chế: nêu W dành để chặn chiêu nào của ai', d: pack(TEAMS.control), want: o => LOCKS.some(([who, k]) => blocks(o.fight, who, k))},
  {id: 'Ambessa 23', group: 'Ambessa, giao tranh', say: 'Poppy: W cấm lướt, phải được nhắc', d: pack({jungle: 'Poppy'}), want: o => names(o.fight, 'Poppy', 'W')},
  {id: 'Ambessa 24', group: 'Ambessa, giao tranh', say: 'Morgana: E che khống chế nên R mất tác dụng, phải được nhắc', d: pack({support: 'Morgana'}), want: o => names(o.brief, 'Morgana', 'E')},
  {id: 'Ambessa 25', group: 'Ambessa, giao tranh', say: 'Zilean: R cứu người sắp bị kết liễu, phải được nhắc', d: pack({support: 'Zilean'}), want: o => names(o.brief, 'Zilean', 'R')},
  {id: 'Ambessa 26', group: 'Ambessa, giao tranh', say: 'Hai đội trái ngược thì cách vào giao tranh khác nhau', d: pack(TEAMS.control), other: pack(STILL), want: (o, p) => o.frame !== p.frame},
  {id: 'Ambessa 27', group: 'Ambessa, giao tranh', say: 'Đồng đội là Lulu: không nhắc tăng tốc độ đánh, vì sát thương đến từ chiêu', d: pack({}), want: o => !/tốc độ đánh/.test(o.brief)},
  {id: 'Ambessa 28', group: 'Ambessa, giao tranh', say: 'Gọi người chơi là "bạn", không gọi tên tướng', each: [pack({}), pack(TEAMS.tanks), prowl({})], want: o => !/Ambessa/.test(o.brief.replace(/Ambessa, (đường|đi) /, ''))},
  {id: 'Ambessa 29', group: 'Ambessa ở đội địch', say: 'Gặp Ambessa: lướt được sau mỗi chiêu nên không nói là không có chiêu thoát, và phải nhắc W chặn khống chế', d: top('Ambessa'), want: o => !/Ambessa không có chiêu/.test(o.brief) && names(o.brief, 'Ambessa', 'W')},
];
const AMBESSA_LIVE = [
  {id: 'Ambessa 40', group: 'Ambessa, trong trận', say: 'Malphite mạnh: nhắc chiêu cuối của Malphite', d: pack(TEAMS.control), live: {foe: 'Malphite'}, want: o => names(o.now, 'Malphite', 'R')},
  {id: 'Ambessa 41', group: 'Ambessa, trong trận', say: 'Rammus mạnh: W chặn khiêu khích E', d: pack(TEAMS.control), live: {foe: 'Rammus'}, want: o => blocks(o.now, 'Rammus', 'E')},
  {id: 'Ambessa 42', group: 'Ambessa, trong trận', say: 'Poppy mạnh: chờ W cấm lướt', d: hound('Poppy'), live: {foe: 'Poppy'}, want: o => names(o.now, 'Poppy', 'W')},
  {id: 'Ambessa 43', group: 'Ambessa, trong trận', say: "Kai'Sa mạnh: nhắc đúng chiêu của Kai'Sa", d: pack({}), live: {foe: "Kai'Sa"}, want: o => names(o.now, "Kai'Sa", 'ER')},
  {id: 'Ambessa 44', group: 'Ambessa, trong trận', say: 'Đang yếu: nêu tên đối thủ phải tránh và người khống chế giúp mình', d: pack({}), live: {self: 'behind'}, want: o => /Garen/.test(o.now) && /Vi|Orianna|Lulu/.test(o.now)},
  {id: 'Ambessa 45', group: 'Ambessa, trong trận', say: 'Đang mạnh: câu dặn theo bộ chiêu của mình, có nhắc chiêu', d: pack({}), live: {self: 'ahead'}, want: o => ['Q', 'W', 'E', 'R'].some(k => key(k).test(o.now))},
  {id: 'Ambessa 46', group: 'Ambessa, trong trận', say: 'Đang mạnh gặp hai đội hình khác nhau: hai câu khác nhau', d: pack(TEAMS.tanks), other: pack(STILL), live: {self: 'ahead'}, want: (o, p) => o.now !== p.now},
  {id: 'Ambessa 47', group: 'Ambessa, trong trận', say: 'Kém hai người: tung chiêu để lướt đi, không mở giao tranh', d: pack({}), live: {away: ['Vi', 'Orianna']}, want: o => /lướt/.test(o.fight) && ['Q', 'E'].some(k => key(k).test(o.fight)) && !/[Mm]ở giao tranh/.test(o.fight)},
];

// Amumu: Q là dải băng bay thẳng, dừng ở đơn vị đầu tiên trúng phải, trúng mới kéo mình tới; có hai lượt nên lượt sau bắt lại được người vừa lướt đi. R choáng mọi người quanh mình, không phải hất tung.
// Nội tại làm mục tiêu mình đánh thường chịu thêm sát thương từ chiêu phép của đồng đội. Đầu trận dọn rừng tốt nhưng đấu tay đôi kém. Trang bị để tới sau bản 8.0.
const wrap = (foes, mates) => clash('Amumu', 'jungle', foes, mates), SLIPPERY = five('Riven', 'Lee Sin', 'Ahri', 'Ezreal', 'Rakan'), SECOND = /lượt (?:Q )?(?:thứ hai|còn lại|sau)/;
/** Dấu chấm trong "Dr. Mundo" không phải hết câu. */
const says = (text, ...tests) => text.split(/(?<=(?<!Dr)\.) /).some(l => tests.every(t => t.test(l)));
const AMUMU = [
  {id: 'Amumu 1', group: 'Amumu, đi rừng', say: 'Gank người không có chiêu thoát: nói dùng Q lên ai', each: [wrap({dragon: 'Ashe'}), wrap(STILL), wrap(TEAMS.control)], want: o => says(o.early, /gank/, key('Q'), /Ashe|Annie|Soraka/)},
  {id: 'Amumu 2', group: 'Amumu, đi rừng', say: 'Đường nào cũng có chiêu thoát: giữ lượt Q thứ hai tới khi đối thủ dùng chiêu đó', d: wrap(SLIPPERY), want: o => says(o.early, SECOND, /Riven|Ahri|Ezreal|Rakan/)},
  {id: 'Amumu 3', group: 'Amumu, đi rừng', say: 'Câu "Dọn rừng đều, giữ hai lượt Q để gank" không lặp lại ở mọi trận', d: wrap({}), other: wrap({jungle: 'Olaf'}), want: (o, p) => !(/giữ hai lượt Q để gank/.test(o.early) || /giữ hai lượt Q để gank/.test(p.early))},
  {id: 'Amumu 4', group: 'Amumu, đi rừng', say: 'Lee Sin và Xin Zhao mạnh hơn hẳn ở đầu trận: không bảo chủ động đánh nhau trong rừng', each: [wrap({}), wrap({jungle: 'Xin Zhao'})], want: o => !/Chủ động giao tranh với (Lee Sin|Xin Zhao)/.test(o.early)},
  {id: 'Amumu 5', group: 'Amumu, đi rừng', say: "Kha'Zix, Nidalee, Olaf: tránh đối đầu trong rừng", each: ["Kha'Zix", 'Nidalee', 'Olaf'].map(n => wrap({jungle: n})), want: o => /[Tt]ránh đối đầu/.test(o.early) && !/xâm nhập rừng địch/.test(o.early)},
  {id: 'Amumu 6', group: 'Amumu, đi rừng', say: 'Fiddlesticks: Q ngắt được W', d: wrap({jungle: 'Fiddlesticks'}), want: o => says(o.brief, key('Q'), /Fiddlesticks/, /ngắt/)},
  {id: 'Amumu 7', group: 'Amumu, đi rừng', say: 'Morgana ở đường định gank: E che khống chế, phải được nhắc', d: wrap({dragon: 'Jhin', support: 'Morgana', mid: 'Ahri', baron: 'Riven'}), want: o => names(o.early, 'Morgana', 'E')},
  {id: 'Amumu 8', group: 'Amumu, đi rừng', say: 'Hai người đi rừng khác nhau thì câu dặn khác nhau', d: wrap({jungle: 'Rammus'}), other: wrap({jungle: "Kha'Zix"}), want: (o, p) => !plain(o).some(l => plain(p).includes(l))},

  {id: 'Amumu 9', group: 'Amumu, nhiệm vụ', say: 'Tuyến sau không có chiêu thoát: việc của bạn là mở giao tranh', d: wrap(STILL), want: o => /[Mm]ở giao tranh/.test(o.title) && /Annie|Ashe|Soraka/.test(o.title)},
  {id: 'Amumu 10', group: 'Amumu, nhiệm vụ', say: 'Ba người lao vào Jinx: ở lại giữ Jinx, chờ họ tới rồi mới dùng R', d: wrap(TEAMS.physical), want: o => /Jinx/.test(o.title) && says(o.fight, key('R'), /Zed|Kha'Zix|Pyke/)},
  {id: 'Amumu 11', group: 'Amumu, nhiệm vụ', say: 'Không giao việc kết liễu hay gây sát thương', each: [wrap({}), wrap(TEAMS.tanks), wrap(STILL), wrap(TEAMS.kiting), wrap(TEAMS.open)], want: o => !/Kết liễu|Dồn sát thương|Hạ tướng/.test(o.title)},

  {id: 'Amumu 12', group: 'Amumu, giao tranh', say: 'Q để tới nơi, R để giữ chân: cả hai đều được nhắc', each: [wrap(STILL), wrap({}), wrap(TEAMS.kiting)], want: o => key('Q').test(o.fight) && key('R').test(o.fight)},
  {id: 'Amumu 13', group: 'Amumu, giao tranh', say: 'R choáng cả nhóm: nói nên trúng thêm ai ngoài mục tiêu', d: wrap(STILL), want: o => o.fight.split(/(?<=\.) /).some(l => key('R').test(l) && ['Annie', 'Ashe', 'Soraka', 'Garen', 'Lee Sin'].filter(n => l.includes(n)).length > 1)},
  {id: 'Amumu 14', group: 'Amumu, giao tranh', say: 'Mục tiêu còn chiêu thoát: giữ lượt Q thứ hai để bắt lại sau khi họ lướt đi', d: wrap(SLIPPERY), want: o => says(o.fight, SECOND, /Riven|Ahri|Ezreal|Rakan|Lee Sin/)},
  {id: 'Amumu 15', group: 'Amumu, giao tranh', say: 'Ornn đánh gần và theo được: không nói đồng đội đều đánh từ xa', each: [wrap({}), wrap(STILL)], want: o => !/đều đánh từ xa/.test(o.fight)},
  // Màn hình nói mỗi điều một lần: chiêu đã nhắc ở phần gank hay phần rủi ro thì phần giao tranh không lặp lại, nên đề 16 và 17 chấm trên mọi phần.
  {id: 'Amumu 16', group: 'Amumu, giao tranh', say: 'Poppy: W cấm lướt nên Q không kéo tới nơi', d: wrap({jungle: 'Poppy'}), want: o => names(o.brief, 'Poppy', 'W')},
  {id: 'Amumu 17', group: 'Amumu, giao tranh', say: 'Yasuo, Samira, Braum: tường gió, vòng kiếm và khiên chặn Q', each: [wrap({mid: 'Yasuo'}), wrap({dragon: 'Samira'}), wrap({support: 'Braum'})], want: o => names(o.brief, 'Yasuo', 'W') || names(o.brief, 'Samira', 'W') || names(o.brief, 'Braum', 'E')},
  {id: 'Amumu 18', group: 'Amumu, giao tranh', say: 'Morgana: E che khống chế, phải chờ E', d: wrap({support: 'Morgana'}), want: o => names(o.fight, 'Morgana', 'E')},
  {id: 'Amumu 19', group: 'Amumu, giao tranh', say: 'Olaf: R miễn khống chế, không trông vào choáng để giữ Olaf', d: wrap({jungle: 'Olaf'}), want: o => names(o.brief, 'Olaf', 'R')},
  {id: 'Amumu 20', group: 'Amumu, giao tranh', say: 'Janna: Q hất tung chặn được cú lao tới', d: wrap(TEAMS.kiting), want: o => names(o.brief, 'Janna', 'QR')},
  {id: 'Amumu 21', group: 'Amumu, giao tranh', say: 'Katarina, Samira: giữ Q hoặc R để ngắt chiêu cuối', each: [wrap({mid: 'Katarina'}), wrap({dragon: 'Samira'})], want: o => o.brief.split(/(?<=\.) /).some(l => /ngắt/.test(l) && (key('Q').test(l) || key('R').test(l)) && /Katarina|Samira/.test(l))},
  {id: 'Amumu 22', group: 'Amumu, giao tranh', say: 'Miss Fortune cùng đội: R của mình giữ cả nhóm để Miss Fortune dùng R', d: wrap({}, {dragon: 'Miss Fortune'}), want: o => says(o.brief, /Miss Fortune/, key('R'))},
  {id: 'Amumu 23', group: 'Amumu, giao tranh', say: 'Yasuo cùng đội: khống chế của Amumu là choáng, không nói hất tung để Yasuo nối chiêu', d: wrap({}, {mid: 'Yasuo'}), want: o => !says(o.brief, /Yasuo/, /[Bb]ạn/, /hất tung/)},
  // Đặt trước đội địch không có chiêu thoát: khi mục tiêu còn chiêu thoát và địch còn chiêu chặn giữa đường thì hai điều đó phải nói trước, phần giao tranh chỉ có ba câu.
  {id: 'Amumu 24', group: 'Amumu, giao tranh', say: 'Đội nhiều sát thương phép: đánh thường để mục tiêu chịu thêm sát thương phép; đội vật lý thì không nhắc', d: wrap(STILL, {mid: 'Syndra', dragon: 'Ziggs'}), other: wrap(STILL, {baron: 'Darius', mid: 'Zed', dragon: 'Jinx', support: 'Thresh'}), want: (o, p) => says(o.brief, /[Đđ]ánh thường/, /Syndra|Ziggs/) && !/sát thương phép của (Darius|Zed|Jinx)/.test(p.brief)},
  {id: 'Amumu 25', group: 'Amumu, giao tranh', say: 'Hai đội trái ngược thì cách vào giao tranh khác nhau', d: wrap(TEAMS.physical), other: wrap(STILL), want: (o, p) => o.frame !== p.frame && o.title !== p.title},
  {id: 'Amumu 26', group: 'Amumu, giao tranh', say: 'Gọi người chơi là "bạn", không gọi tên tướng', each: [wrap({}), wrap(TEAMS.tanks), wrap(STILL)], want: o => !/Amumu/.test(o.brief.replace(/Amumu, (đường|đi) /, ''))},
  {id: 'Amumu 27', group: 'Amumu ở đội địch', say: 'Gặp Amumu ở rừng địch: nhắc hai lượt Q hoặc chiêu cuối', each: [kali('Lux'), top('Garen')].map(d => ({...d, enemies: {...d.enemies, jungle: 'Amumu'}})), want: o => names(o.brief, 'Amumu', 'QR')},
];
const AMUMU_LIVE = [
  {id: 'Amumu 40', group: 'Amumu, trong trận', say: 'Zed mạnh: nói dùng Q hoặc R khống chế Zed', d: wrap({mid: 'Zed'}), live: {foe: 'Zed'}, want: o => using(`${o.now} ${o.fight}`, 'Zed', ['Q', 'R'])},
  {id: 'Amumu 41', group: 'Amumu, trong trận', say: 'Ashe mạnh và không có chiêu thoát: nói cách bắt Ashe bằng Q hoặc R', d: wrap(STILL), live: {foe: 'Ashe'}, want: o => using(`${o.now} ${o.fight}`, 'Ashe', ['Q', 'R'])},
  {id: 'Amumu 42', group: 'Amumu, trong trận', say: 'Olaf mạnh: nhắc chiêu cuối miễn khống chế', d: wrap({jungle: 'Olaf'}), live: {foe: 'Olaf'}, want: o => names(o.now, 'Olaf', 'R')},
  {id: 'Amumu 43', group: 'Amumu, trong trận', say: 'Katarina mạnh: giữ Q hoặc R để ngắt chiêu cuối', d: wrap({mid: 'Katarina'}), live: {foe: 'Katarina'}, want: o => using(`${o.now} ${o.fight}`, 'Katarina', ['Q', 'R']) && /ngắt/.test(`${o.now} ${o.fight}`)},
  {id: 'Amumu 44', group: 'Amumu, trong trận', say: 'Đang yếu: không tự mở giao tranh, giữ R cho lúc địch lao vào hoặc đồng đội vào trước', d: wrap(STILL), live: {self: 'behind'}, want: o => !/^Mở giao tranh/.test(o.title) && key('R').test(`${o.now} ${o.fight}`)},
  {id: 'Amumu 45', group: 'Amumu, trong trận', say: 'Đang mạnh: câu dặn theo bộ chiêu của mình, có nhắc chiêu', d: wrap({}), live: {self: 'ahead'}, want: o => ['Q', 'E', 'R'].some(k => key(k).test(o.now))},
  {id: 'Amumu 46', group: 'Amumu, trong trận', say: 'Đang mạnh gặp hai đội hình khác nhau: hai câu khác nhau', d: wrap(TEAMS.tanks), other: wrap(STILL), live: {self: 'ahead'}, want: (o, p) => o.now !== p.now},
  {id: 'Amumu 47', group: 'Amumu, trong trận', say: 'Kém hai người: Q đưa mình về phía địch nên không dùng để chạy, R choáng người đuổi sát', d: wrap({}), live: {away: ['Ornn', 'Orianna']}, want: o => key('R').test(o.fight) && !/(Dùng|dùng) Q/.test(o.fight.replace(/[^. ]+ dùng Q/g, '')) && !/[Mm]ở giao tranh/.test(o.fight)},
];

// Annie: nội tại tích đủ bốn lần dùng chiêu thì chiêu gây sát thương kế tiếp làm choáng; tích được từ trước, cả bằng E, nên là khống chế chắc chắn khi đã sẵn sàng. Q chọn thẳng mục tiêu nhưng là đạn bay, W là vùng lửa trước mặt nên tường chắn đạn không cản được, R rơi xuống cả nhóm.
// Annie không có chiêu thoát và tầm chiêu ngắn hơn nhiều pháp sư: ai tới gần thì dành choáng cho người đó. E là lá chắn kèm tăng tốc. Trang bị để tới sau bản 8.0.
const bear = (foe, mates) => clash('Annie', 'mid', {mid: foe}, mates), tibbers = (t, mates) => clash('Annie', 'mid', t, mates), STAND = five('Garen', 'Lee Sin', 'Orianna', 'Ashe', 'Soraka'), STORED = /[Nn]ội tại/;
/** Câu nói `who` chặn được W hay R của mình, hoặc bảo giữ hai chiêu đó lại vì tường chắn đạn: tường này chỉ cản Q. */
const wrongWall = (text, who) => text.split(/(?<=\.) /).some(l => l.includes(who) && /(chặn|chắn)(?: được)? [WR](?![\p{L}'])|[Gg]iữ [WR] lại/u.test(l));
const ANNIE = [
  {id: 'Annie 1', group: 'Annie, đi đường', say: 'Đối thủ không có chiêu lướt thì không dặn chờ chiêu lướt', each: ['Veigar', 'Lux', 'Orianna', 'Syndra'].map(n => bear(n)), want: o => !DASH.test(o.early)},
  {id: 'Annie 2', group: 'Annie, đi đường', say: 'Đối thủ không có chiêu thoát: nói tích sẵn nội tại rồi làm choáng bằng chiêu nào', each: ['Orianna', 'Veigar', 'Lux'].map(n => bear(n)), want: (o) => says(o.early, STORED, /choáng/, /(?<![\p{L}'])[QW](?![\p{L}'])/u)},
  {id: 'Annie 3', group: 'Annie, đi đường', say: 'Yasuo và Mel: W của họ cản Q, còn W của mình thì không', each: [bear('Yasuo'), bear('Mel')], want: o => says(o.early, /W của (Yasuo|Mel)|(Yasuo|Mel)[^.]* W/, key('Q')) && !wrongWall(o.early, 'Yasuo') && !wrongWall(o.early, 'Mel')},
  {id: 'Annie 4', group: 'Annie, đi đường', say: 'Fizz: chờ E của Fizz rồi mới dùng choáng', d: bear('Fizz'), want: o => names(o.early, 'Fizz', 'E')},
  {id: 'Annie 5', group: 'Annie, đi đường', say: 'Vladimir: chờ W, lúc này không trúng chiêu nào', d: bear('Vladimir'), want: o => names(o.early, 'Vladimir', 'W')},
  {id: 'Annie 6', group: 'Annie, đi đường', say: 'Morgana: khiên E chặn choáng', d: bear('Morgana'), want: o => names(o.early, 'Morgana', 'E')},
  {id: 'Annie 7', group: 'Annie, đi đường', say: 'Zed, Akali, Fizz lao tới được: giữ sẵn nội tại để làm choáng khi họ áp sát', each: [bear('Zed'), bear('Akali'), bear('Fizz')], want: o => says(o.early, STORED, /Zed|Akali|Fizz/)},
  {id: 'Annie 8', group: 'Annie, đi đường', say: 'Katarina: giữ choáng để ngắt chiêu cuối', d: bear('Katarina'), want: o => says(o.brief, /Katarina/, /ngắt/, /[Nn]ội tại|choáng|(?<![\p{L}'])R(?![\p{L}'])/u)},
  {id: 'Annie 9', group: 'Annie, đi đường', say: 'Syndra, Veigar, Lux có tầm chiêu xa hơn: nói giữ máu hoặc né chiêu nào trước khi tới gần', each: ['Syndra', 'Veigar', 'Lux'].map(n => bear(n)), want: o => /tầm|cấu rỉa|xa hơn|né /.test(o.early)},
  {id: 'Annie 10', group: 'Annie, đi đường', say: 'Cấp 5 có R: người mỏng không có chiêu thoát thì đây là mốc dồn hết chiêu', d: bear('Orianna'), want: o => says(o.early, /cấp 5/, key('R'))},
  {id: 'Annie 11', group: 'Annie, đi đường', say: 'Trước cấp 5 chưa có R: không dặn giữ R để tự vệ ở đường khi còn choáng của nội tại', each: [bear('Zed'), bear('Akali')], want: o => !/Giữ R để ngăn/.test(o.early)},
  {id: 'Annie 12', group: 'Annie, đi đường', say: 'Câu nói về chiêu của mình không giống nhau ở mọi đối thủ', d: bear('Orianna'), other: bear('Zed'), want: (o, p) => !plain(o).some(l => plain(p).includes(l))},
  {id: 'Annie 13', group: 'Annie, đi đường', say: 'Câu chung về nội tại không lặp lại ở hai đối thủ khác nhau', d: bear('Orianna'), other: bear('Yasuo'), want: (o, p) => !(/Tích đủ nội tại rồi mới trao đổi chiêu/.test(o.early) && /Tích đủ nội tại rồi mới trao đổi chiêu/.test(p.early))},
  {id: 'Annie 14', group: 'Annie, đường và rừng', say: 'Rừng nhà tới gank: choáng của nội tại chắc trúng nên được nhắc cùng Vi', d: bear('Orianna'), want: o => says(o.brief, /gank/, /Vi/, /[Nn]ội tại|choáng/)},

  {id: 'Annie 15', group: 'Annie, nhiệm vụ', say: 'Tuyến sau mỏng, không có chiêu thoát: giao việc hạ người đó, dùng R kèm choáng đã tích sẵn', d: tibbers(STAND), want: o => /Orianna|Ashe|Soraka/.test(o.title) && says(o.fight, key('R'), STORED)},
  {id: 'Annie 16', group: 'Annie, nhiệm vụ', say: 'Năm tướng đỡ đòn: không giao việc hạ tuyến sau', d: tibbers(TEAMS.tanks), want: o => !/Kết liễu/.test(o.title)},

  {id: 'Annie 17', group: 'Annie, giao tranh', say: 'R kèm nội tại làm choáng cả nhóm: nói nên trúng thêm ai ngoài mục tiêu', d: tibbers(STAND), want: o => o.fight.split(/(?<=\.) /).some(l => key('R').test(l) && ['Orianna', 'Ashe', 'Soraka', 'Garen', 'Lee Sin'].filter(n => l.includes(n)).length > 1)},
  {id: 'Annie 18', group: 'Annie, giao tranh', say: 'Tích sẵn nội tại trước giao tranh là việc quyết định: mọi trận đều nhắc', each: [tibbers({}), tibbers(STAND), tibbers(TEAMS.kiting), tibbers(TEAMS.control)], want: o => STORED.test(o.fight)},
  {id: 'Annie 19', group: 'Annie, giao tranh', say: 'Samira, Braum, Yasuo: chiêu chắn đạn chỉ cản Q, không nói cản W hay R', each: [['Samira', {dragon: 'Samira'}], ['Braum', {support: 'Braum'}], ['Yasuo', {mid: 'Yasuo'}]].map(([, f]) => tibbers(f)), want: o => !['Samira', 'Braum', 'Yasuo'].some(n => wrongWall(o.brief, n))},
  {id: 'Annie 20', group: 'Annie, giao tranh', say: 'Morgana: E che khống chế, phải chờ E', d: tibbers({support: 'Morgana'}), want: o => names(o.fight, 'Morgana', 'E')},
  {id: 'Annie 21', group: 'Annie, giao tranh', say: 'Olaf: R miễn khống chế, không trông vào choáng để giữ Olaf', d: tibbers({jungle: 'Olaf'}), want: o => names(o.brief, 'Olaf', 'R')},
  {id: 'Annie 22', group: 'Annie, giao tranh', say: 'Địch nhiều người lao vào: giữ choáng cho người áp sát, nêu tên', d: tibbers(RAID), want: o => says(o.fight, /[Nn]ội tại|choáng/, /Camille|Kha'Zix|Zed|Samira|Pyke/)},
  {id: 'Annie 23', group: 'Annie, giao tranh', say: 'Tầm chiêu ngắn và không có chiêu lướt: địch đứng gần nhau và không có chiêu thoát thì dùng Tốc Biến rồi R', d: tibbers(STAND), want: o => says(o.brief, /Tốc Biến/, key('R'))},
  // Ban đầu để Ornn trong đội. Sửa: có Ornn thì R của Ornn khống chế cả nhóm chắc hơn và chính bạn nối theo, nên câu phối hợp nói việc đó là đúng.
  {id: 'Annie 24', group: 'Annie, giao tranh', say: 'Miss Fortune cùng đội, không ai khác khống chế được cả nhóm: bạn làm choáng để Miss Fortune dùng R', d: tibbers(STAND, {baron: 'Teemo', jungle: 'Kindred', dragon: 'Miss Fortune'}), want: o => says(o.brief, /Miss Fortune/, key('R'))},
  {id: 'Annie 25', group: 'Annie, giao tranh', say: 'Hai đội trái ngược thì cách vào giao tranh khác nhau', d: tibbers(TEAMS.control), other: tibbers(STAND), want: (o, p) => o.frame !== p.frame},
  {id: 'Annie 26', group: 'Annie, giao tranh', say: 'Gọi người chơi là "bạn", không gọi tên tướng', each: [tibbers({}), tibbers(TEAMS.tanks), bear('Zed')], want: o => !/Annie/.test(o.brief.replace(/Annie, đường /, ''))},
  {id: 'Annie 27', group: 'Annie ở đội địch', say: 'Gặp Annie: nhắc choáng của nội tại hoặc chiêu cuối', each: [mid('Annie'), kali('Annie'), shan('Annie')], want: o => /[Nn]ội tại của Annie|Annie[^.]*nội tại/.test(o.brief) || names(o.brief, 'Annie', 'R')},
];
const ANNIE_LIVE = [
  {id: 'Annie 40', group: 'Annie, trong trận', say: 'Zed mạnh: giữ choáng cho Zed', d: bear('Zed'), live: {foe: 'Zed'}, want: o => says(`${o.now} ${o.fight}`, /Zed/, /[Nn]ội tại|choáng/)},
  {id: 'Annie 41', group: 'Annie, trong trận', say: 'Ashe mạnh và không có chiêu thoát: nói cách bắt Ashe bằng choáng hoặc R', d: tibbers(STAND), live: {foe: 'Ashe'}, want: o => says(`${o.now} ${o.fight}`, /Ashe/, /[Nn]ội tại|choáng|(?<![\p{L}'])R(?![\p{L}'])/u)},
  {id: 'Annie 42', group: 'Annie, trong trận', say: 'Katarina mạnh: giữ choáng để ngắt chiêu cuối', d: bear('Katarina'), live: {foe: 'Katarina'}, want: o => says(`${o.now} ${o.fight}`, /Katarina/, /ngắt/)},
  {id: 'Annie 43', group: 'Annie, trong trận', say: 'Olaf mạnh: nhắc chiêu cuối miễn khống chế', d: tibbers({jungle: 'Olaf'}), live: {foe: 'Olaf'}, want: o => names(o.now, 'Olaf', 'R')},
  {id: 'Annie 44', group: 'Annie, trong trận', say: 'Đang yếu: nêu tên đối thủ phải tránh', d: bear('Zed'), live: {self: 'behind'}, want: o => /Zed/.test(o.now)},
  {id: 'Annie 45', group: 'Annie, trong trận', say: 'Đang mạnh: câu dặn theo bộ chiêu của mình', d: bear('Orianna'), live: {self: 'ahead'}, want: o => STORED.test(o.now) || ['Q', 'W', 'R'].some(k => key(k).test(o.now))},
  {id: 'Annie 46', group: 'Annie, trong trận', say: 'Đang mạnh gặp hai đội hình khác nhau: hai câu khác nhau', d: tibbers(TEAMS.tanks), other: tibbers(STAND), live: {self: 'ahead'}, want: (o, p) => o.now !== p.now},
  {id: 'Annie 47', group: 'Annie, trong trận', say: 'Kém hai người: E tăng tốc để rút, choáng người đuổi sát', d: tibbers({}), live: {away: ['Ornn', 'Jinx']}, want: o => key('E').test(o.fight) && /[Nn]ội tại|choáng/.test(o.fight) && !/[Mm]ở giao tranh/.test(o.fight)},
];

// Ashe: xạ thủ không có chiêu cơ động. Mọi đòn đánh làm chậm, W là loạt tên cấu rỉa từ xa, E soi được bất cứ chỗ nào trên bản đồ, R bay khắp bản đồ và làm choáng tướng đầu tiên trúng phải.
// W và R là đạn bay: Yasuo, Samira, Braum, Mel chặn được; lính chặn W nhưng không chặn R. Tướng địch đứng giữa thì hứng R thay.
const bow = (t, mates) => clash('Ashe', 'dragon', t, mates), duo = (dragon, support, mates) => bow({dragon, support}, mates), FIRM = five('Garen', 'Lee Sin', 'Veigar', 'Jhin', 'Soraka');
const ASHE = [
  {id: 'Ashe 1', group: 'Ashe, đi đường', say: 'Leona, Nautilus, Alistar lao tới được: nhắc đúng chiêu áp sát', each: [['Leona', 'E'], ['Nautilus', 'Q'], ['Alistar', 'W']].map(([n]) => duo('Jhin', n)), want: o => names(o.early, 'Leona', 'E') || names(o.early, 'Nautilus', 'QR') || names(o.early, 'Alistar', 'WQ')},
  {id: 'Ashe 2', group: 'Ashe, đi đường', say: 'Blitzcrank và Thresh: đứng sau lính để không trúng chiêu kéo', each: ['Blitzcrank', 'Thresh'].map(n => duo('Jhin', n)), want: o => says(o.early, /sau lính/, /Q của (Blitzcrank|Thresh)/)},
  {id: 'Ashe 3', group: 'Ashe, đi đường', say: 'Đối thủ không có chiêu thoát: cấu rỉa bằng W, nêu tên người nên nhắm', each: [duo('Jhin', 'Soraka'), duo('Jinx', 'Lulu', {support: 'Nami'})], want: o => says(o.early, key('W'), /Jhin|Soraka|Jinx|Lulu/)},
  {id: 'Ashe 4', group: 'Ashe, đi đường', say: 'Samira, Braum: chiêu chặn đạn làm mất W và R, phải chờ', each: [duo('Samira', 'Nami'), duo('Jhin', 'Braum')], want: o => names(o.early, 'Samira', 'W') || names(o.early, 'Braum', 'E')},
  {id: 'Ashe 5', group: 'Ashe, đi đường', say: 'Morgana và Sivir: khiên E chặn R, phải chờ E', each: [duo('Jhin', 'Morgana'), duo('Sivir', 'Nami')], want: o => names(o.brief, 'Morgana', 'E') || names(o.brief, 'Sivir', 'E')},
  {id: 'Ashe 6', group: 'Ashe, đi đường', say: 'Ezreal, Tristana, Lucian có chiêu cơ động: chờ chiêu đó rồi mới bắn R', each: ['Ezreal', 'Tristana', 'Lucian'].map(n => duo(n, 'Soraka')), want: o => /(Ezreal|Lucian)[^.]*(?<![\p{L}'])E(?![\p{L}'])|Tristana[^.]*(?<![\p{L}'])W(?![\p{L}'])|[EW] của (Ezreal|Tristana|Lucian)/u.test(o.early)},
  {id: 'Ashe 7', group: 'Ashe, đi đường', say: 'Cấp 5 có R: đối thủ không có chiêu thoát thì đây là mốc bắt người', d: duo('Jhin', 'Soraka'), want: o => says(o.early, /cấp 5/, key('R'))},
  {id: 'Ashe 8', group: 'Ashe, đi đường', say: 'Leona cùng đội: nói ai khống chế trước, ai nối theo', d: duo('Jhin', 'Soraka', {support: 'Leona'}), want: o => says(o.brief, /Leona/, /choáng|khống chế|nối|giữ chân/, /(?<![\p{L}'])[WER](?![\p{L}'])/u)},
  {id: 'Ashe 9', group: 'Ashe, đi đường', say: 'Câu nói về chiêu của mình không giống nhau ở mọi đối thủ', d: duo('Jhin', 'Soraka'), other: duo('Samira', 'Leona'), want: (o, p) => !plain(o).some(l => plain(p).includes(l))},
  {id: 'Ashe 10', group: 'Ashe, đi đường', say: 'Không có chiêu cơ động: không bảo dùng chiêu nào của mình để thoát hay lướt', each: [duo('Jhin', 'Leona'), duo('Samira', 'Nautilus'), bow(RAID)], want: o => !/(dùng|giữ) [QWE] (để )?(thoát|né|lướt|rút)/i.test(o.brief)},
  {id: 'Ashe 11', group: 'Ashe, đường và rừng', say: 'Rừng nhà tới gank: nói ai khống chế trước, Ashe góp chiêu nào', d: duo('Jhin', 'Soraka'), want: o => says(o.brief, /gank/, /Vi/) && says(o.brief, /Vi/, /(?<![\p{L}'])[WR](?![\p{L}'])/u)},
  {id: 'Ashe 12', group: 'Ashe, đường và rừng', say: 'E soi được từ xa: nói soi chỗ nào trước mục tiêu lớn', each: [bow({}), bow(FIRM)], want: o => says(o.brief, key('E'), /soi/, /Rồng|Baron|bụi|hang/)},
  {id: 'Ashe 13', group: 'Ashe, đường và rừng', say: 'R bay khắp bản đồ: nói giúp được đường nào và nhắm ai; người nên nhắm khác thì câu khác', d: bow(FIRM), other: bow({baron: 'Nasus', jungle: 'Lee Sin', mid: 'Zed', dragon: 'Jhin', support: 'Soraka'}), want: (o, p) => says(o.brief, key('R'), /đường giữa/, /Veigar/) && says(p.brief, key('R'), /đường Baron/, /Nasus/)},

  {id: 'Ashe 14', group: 'Ashe, nhiệm vụ', say: 'Năm tướng đỡ đòn: không giao việc hạ tuyến sau', d: bow(TEAMS.tanks), want: o => !/Kết liễu/.test(o.title)},
  {id: 'Ashe 15', group: 'Ashe, nhiệm vụ', say: 'Địch nhiều người lao vào: nhiệm vụ là giữ khoảng cách', d: bow(RAID), want: o => /[Gg]iữ khoảng cách|[Đđ]ứng (gần|cạnh|sau)/.test(o.title)},
  {id: 'Ashe 16', group: 'Ashe, nhiệm vụ', say: 'Không bao giờ bảo Ashe áp sát', each: [bow({}), bow(FIRM), bow(TEAMS.tanks), bow({...TEAMS.kiting, dragon: 'Jhin'})], want: o => !/[Bb]ạn áp sát|^Áp sát|[Ll]ao vào (Jhin|Orianna|Soraka)/.test(`${o.title} ${o.fight}`)},

  {id: 'Ashe 17', group: 'Ashe, giao tranh', say: 'Tuyến sau không có chiêu thoát: bắn R từ xa để mở giao tranh, nói nhắm ai', d: bow(FIRM), want: o => says(o.fight.replace(/R của \p{Lu}[\p{L}' .]*/gu, ''), key('R'), /Veigar|Jhin|Soraka/)},
  {id: 'Ashe 18', group: 'Ashe, giao tranh', say: 'R dừng ở tướng đầu tiên: nói ai có thể đứng chắn', d: bow(FIRM), want: o => says(o.fight, key('R'), /Garen|Lee Sin/, /chắn|đứng giữa|phía trước/)},
  {id: 'Ashe 19', group: 'Ashe, giao tranh', say: 'Địch nhiều người lao vào: giữ R để làm choáng người áp sát, nêu tên', d: bow(RAID), want: o => says(o.fight, key('R'), /choáng/, /Camille|Kha'Zix|Zed/)},
  {id: 'Ashe 20', group: 'Ashe, giao tranh', say: 'Một chiêu một việc: đã giữ R cho người áp sát thì không bảo mở giao tranh bằng R', d: bow(RAID), want: o => !/(mở giao tranh|bắn trước)[^.]*(?<![\p{L}'])R(?![\p{L}'])/u.test(o.fight.replace(/(Ornn|Vi)[^.]*mở giao tranh[^.]*/g, ''))},
  {id: 'Ashe 21', group: 'Ashe, giao tranh', say: 'Địch đánh gần không có chiêu lướt: đòn đánh làm chậm đủ để vừa lùi vừa bắn', d: bow(five('Nasus', 'Dr. Mundo', 'Galio', "Kog'Maw", 'Braum')), want: o => says(o.brief, /chậm/, /Nasus|Dr\. Mundo/)},
  {id: 'Ashe 22', group: 'Ashe, giao tranh', say: 'Người áp sát có chiêu lướt: làm chậm không đủ, không bảo chỉ cần vừa lùi vừa bắn', d: bow(RAID), other: bow(five('Nasus', 'Dr. Mundo', 'Galio', "Kog'Maw", 'Braum')), want: (o, p) => o.frame !== p.frame},
  {id: 'Ashe 23', group: 'Ashe, giao tranh', say: 'Samira, Braum, Yasuo, Mel: chiêu chặn đạn cản R', each: [{dragon: 'Samira'}, {support: 'Braum'}, {mid: 'Yasuo'}, {mid: 'Mel'}].map(f => bow(f)), want: o => names(o.brief, 'Samira', 'W') || names(o.brief, 'Braum', 'E') || names(o.brief, 'Yasuo', 'W') || names(o.brief, 'Mel', 'W')},
  {id: 'Ashe 24', group: 'Ashe, giao tranh', say: 'Olaf: R miễn khống chế, không trông vào R để giữ Olaf', d: bow({jungle: 'Olaf'}), want: o => names(o.brief, 'Olaf', 'R')},
  {id: 'Ashe 25', group: 'Ashe, giao tranh', say: 'Katarina, Miss Fortune: giữ R để ngắt chiêu cuối', each: [bow({mid: 'Katarina'}), duo('Miss Fortune', 'Soraka')], want: o => says(o.brief, /ngắt/, key('R'), /Katarina|Miss Fortune/)},
  {id: 'Ashe 26', group: 'Ashe, giao tranh', say: 'Hai đội trái ngược thì cách vào giao tranh khác nhau', d: bow(TEAMS.kiting.dragon === 'Ashe' ? {...TEAMS.kiting, dragon: 'Ezreal'} : TEAMS.kiting), other: bow(RAID), want: (o, p) => o.frame !== p.frame},
  {id: 'Ashe 27', group: 'Ashe, giao tranh', say: 'Gọi người chơi là "bạn", không gọi tên tướng', each: [bow({}), bow(TEAMS.tanks), duo('Samira', 'Leona')], want: o => !/Ashe/.test(o.brief.replace(/Ashe, đường /, ''))},
  {id: 'Ashe 28', group: 'Ashe ở đội địch', say: 'Gặp Ashe: nhắc mũi tên R', each: [hook({dragon: 'Ashe'}), fist({dragon: 'Ashe'}), fox({mid: 'Veigar', dragon: 'Ashe'})], want: o => names(o.brief, 'Ashe', 'R')},
];
const ASHE_LIVE = [
  {id: 'Ashe 40', group: 'Ashe, trong trận', say: 'Zed mạnh: giữ R cho Zed', d: bow({mid: 'Zed'}), live: {foe: 'Zed'}, want: o => says(`${o.now} ${o.fight}`, /Zed/, key('R'), /choáng|giữ/i)},
  {id: 'Ashe 41', group: 'Ashe, trong trận', say: 'Jhin mạnh và không có chiêu thoát: nói cách bắt Jhin bằng R', d: bow(FIRM), live: {foe: 'Jhin'}, want: o => says(`${o.now} ${o.fight}`, /Jhin/, key('R'))},
  {id: 'Ashe 42', group: 'Ashe, trong trận', say: 'Katarina mạnh: giữ R để ngắt chiêu cuối', d: bow({mid: 'Katarina'}), live: {foe: 'Katarina'}, want: o => says(`${o.now} ${o.fight}`, /Katarina/, /ngắt/)},
  {id: 'Ashe 43', group: 'Ashe, trong trận', say: 'Olaf mạnh: nhắc chiêu cuối miễn khống chế', d: bow({jungle: 'Olaf'}), live: {foe: 'Olaf'}, want: o => names(`${o.now} ${o.fight}`, 'Olaf', 'R')},
  {id: 'Ashe 44', group: 'Ashe, trong trận', say: 'Samira mạnh: W của Samira chặn R', d: duo('Samira', 'Nami'), live: {foe: 'Samira'}, want: o => names(`${o.now} ${o.fight}`, 'Samira', 'W')},
  {id: 'Ashe 45', group: 'Ashe, trong trận', say: 'Đang yếu: nêu tên đối thủ phải tránh', d: duo('Samira', 'Leona'), live: {self: 'behind'}, want: o => /Samira|Leona/.test(o.now)},
  {id: 'Ashe 46', group: 'Ashe, trong trận', say: 'Đang mạnh: câu dặn theo bộ chiêu của mình', d: bow(FIRM), live: {self: 'ahead'}, want: o => ['Q', 'W', 'E', 'R'].some(k => key(k).test(o.now))},
  {id: 'Ashe 47', group: 'Ashe, trong trận', say: 'Đang mạnh gặp hai đội hình khác nhau: hai câu khác nhau', d: bow(TEAMS.tanks), other: bow(FIRM), live: {self: 'ahead'}, want: (o, p) => o.now !== p.now},
  {id: 'Ashe 48', group: 'Ashe, trong trận', say: 'Kém hai người: làm chậm hoặc làm choáng người đuổi sát rồi rút', d: bow({}), live: {away: ['Ornn', 'Vi']}, want: o => /(?<![\p{L}'])[WR](?![\p{L}'])/u.test(o.fight) && !/[Mm]ở giao tranh/.test(o.fight)},
];

/** Những tướng đã làm xong, theo thứ tự chữ cái, và những đường tướng đó hay đi. Master Yi và Yuumi có bộ đề riêng ở cases.mjs, yuumi.mjs và live.mjs. */
export const ROSTER = {Aatrox: ['baron', 'jungle'], Ahri: ['mid'], Akali: ['mid'], Akshan: ['mid'], Alistar: ['support'], Ambessa: ['baron', 'jungle'], Amumu: ['jungle'], Annie: ['mid'], Ashe: ['dragon'], 'Aurelion Sol': ['mid'], Aurora: ['mid'], Bard: ['support'], Blitzcrank: ['support'], Brand: ['mid', 'jungle', 'support'], Braum: ['support'], Caitlyn: ['dragon'], Camille: ['baron'], "Cho'Gath": ['baron', 'jungle'], Corki: ['dragon'], Darius: ['baron', 'jungle'], Diana: ['jungle', 'mid'], 'Dr. Mundo': ['baron', 'jungle'], Draven: ['dragon'], Ekko: ['mid', 'jungle'], Evelynn: ['jungle'], Ezreal: ['dragon', 'mid'], Fiddlesticks: ['jungle'], Fiora: ['baron'], Fizz: ['mid', 'jungle'], 'Master Yi': ['jungle']};
/** Đề chung về đi lệch vị trí và lúc trận đang diễn ra: tướng nào làm xong cũng phải qua. */
// Aurelion Sol phun Q liên tục hơn ba giây: bị khống chế là mất chiêu, dừng ở người đầu tiên nên lính cũng chắn. W bay xa, vừa để thoát vừa để giữ Q không hết giờ. E hút địch vào giữa, R choáng cả nhóm. Bụi Sao tích suốt trận nên đầu trận yếu, càng về cuối càng mạnh. Trang bị để tới sau bản 8.0.
const star = (foe, mates) => clash('Aurelion Sol', 'mid', {mid: foe}, mates), sky = (t, mates) => clash('Aurelion Sol', 'mid', t, mates);
/** Câu bảo mình lao vào hay áp sát bằng W: W là đường thoát duy nhất. Câu kể Zed áp sát bằng W của Zed thì không tính. */
const FLIES = /(?:^|[.,:;] |rồi |sau đó )dùng W(?: của bạn)?(?: để)? (?:áp sát|lao vào|tới gần|mở giao tranh)/iu;
const SOL = [
  {id: 'Aurelion Sol 1', group: 'Aurelion Sol, đi đường', say: 'Đối thủ không có chiêu lướt thì không dặn chờ chiêu lướt', each: ['Veigar', 'Lux', 'Orianna', 'Syndra'].map(n => star(n)), want: o => !DASH.test(o.early)},
  {id: 'Aurelion Sol 2', group: 'Aurelion Sol, đi đường', say: 'Q phải phun liên tục: nói chiêu nào của đối thủ ngắt được Q', each: [['Ahri', 'E'], ['Syndra', 'E'], ['Veigar', 'E'], ['Kassadin', 'Q']].map(([n]) => star(n)), want: o => [['Ahri', 'E'], ['Syndra', 'E'], ['Veigar', 'E'], ['Kassadin', 'Q']].some(([n, k]) => o.early.split(/(?<=\.) /).some(l => names(l, n, k) && /ngắt/.test(l)))},
  {id: 'Aurelion Sol 3', group: 'Aurelion Sol, đi đường', say: 'Zed, Fizz, Akali lao tới được: giữ W để bay ra, nêu tên', each: ['Zed', 'Fizz', 'Akali'].map(n => star(n)), want: o => says(o.early, key('W'), /Zed|Fizz|Akali/) || dodges(o.early, 'Zed', 'W') || dodges(o.early, 'Fizz', 'W') || dodges(o.early, 'Akali', 'W')},
  {id: 'Aurelion Sol 4', group: 'Aurelion Sol, đi đường', say: 'Đầu trận yếu hơn: nói giữ lính gần trụ hoặc tránh trao đổi, không giục giao tranh', each: ['Zed', 'Pantheon', 'Talon'].map(n => star(n)), want: o => /gần trụ|lùi|tránh|ăn lính|an toàn/i.test(o.early) && !/giao tranh ngay|[Cc]hủ động giao tranh/.test(o.early)},
  {id: 'Aurelion Sol 5', group: 'Aurelion Sol, đi đường', say: 'Đối thủ không có chiêu thoát: nói phun Q lúc nào', each: ['Veigar', 'Orianna', 'Lux'].map(n => star(n)), want: o => says(o.early, key('Q'), /Veigar|Orianna|Lux/)},
  {id: 'Aurelion Sol 6', group: 'Aurelion Sol, đi đường', say: 'Yasuo và Mel: W của họ không chặn được Q hay E, đừng bảo chờ', each: [star('Yasuo'), star('Mel')], want: o => !/W của (Yasuo|Mel)[^.]*chặn|(Yasuo|Mel) (đã )?dùng W[^.]*(rồi mới|chặn)/.test(o.brief)},
  {id: 'Aurelion Sol 7', group: 'Aurelion Sol, đi đường', say: 'E hút địch vào giữa rồi mới phun Q thì Q trúng lâu hơn: nói thứ tự này với người không có chiêu thoát', each: ['Veigar', 'Orianna', 'Lux'].map(n => star(n)), want: o => says(o.brief, key('E'), key('Q'), /trước|rồi|sau đó/)},
  {id: 'Aurelion Sol 8', group: 'Aurelion Sol, đi đường', say: 'Câu nói về chiêu của mình không giống nhau ở mọi đối thủ', d: star('Orianna'), other: star('Zed'), want: (o, p) => !plain(o).some(l => plain(p).includes(l))},
  {id: 'Aurelion Sol 9', group: 'Aurelion Sol, đi đường', say: 'Mạnh dần suốt trận: nói tích Bụi Sao hoặc kéo dài tới cuối trận', each: [star('Orianna'), star('Zed')], want: o => /Bụi Sao|cuối trận|kéo dài/.test(o.brief)},
  {id: 'Aurelion Sol 10', group: 'Aurelion Sol, đường và rừng', say: 'Rừng nhà tới gank: nói ai khống chế trước, Aurelion Sol góp chiêu nào', d: star('Orianna'), want: o => says(o.brief, /gank/, /Vi/) && says(o.brief, /Vi/, /(?<![\p{L}'])[QER](?![\p{L}'])/u)},

  {id: 'Aurelion Sol 11', group: 'Aurelion Sol, nhiệm vụ', say: 'Năm tướng đỡ đòn: không giao việc hạ tuyến sau', d: sky(TEAMS.tanks), want: o => !/Kết liễu/.test(o.title)},
  {id: 'Aurelion Sol 12', group: 'Aurelion Sol, nhiệm vụ', say: 'Không bao giờ bảo dùng W để lao vào địch', each: [sky({}), sky(STAND), sky(RAID), sky(TEAMS.kiting), star('Zed')], want: o => !FLIES.test(o.brief)},

  {id: 'Aurelion Sol 13', group: 'Aurelion Sol, giao tranh', say: 'Địch nhiều người lao vào: giữ một chiêu để thoát hoặc để làm choáng, nêu tên người áp sát', d: sky(RAID), want: o => says(o.fight, /(?<![\p{L}'])[WR](?![\p{L}'])/u, /Camille|Kha'Zix|Zed|Samira|Pyke/)},
  {id: 'Aurelion Sol 14', group: 'Aurelion Sol, giao tranh', say: 'Một chiêu một việc: đã giữ R cho người áp sát thì không bảo bắn R vào tuyến sau', d: sky(RAID), want: o => !(says(o.fight, /[Gg]iữ R/) && /(Dùng|dùng) R (làm choáng|lên)(?![^.]*áp sát)/.test(o.fight.replace(/[Gg]iữ R[^.]*\./, '')))},
  {id: 'Aurelion Sol 15', group: 'Aurelion Sol, giao tranh', say: 'Tuyến sau không có chiêu thoát: E hút lại rồi phun Q, nói nhắm ai', d: sky(STAND), want: o => says(o.fight, key('E'), key('Q'), /Orianna|Ashe|Soraka/)},
  {id: 'Aurelion Sol 16', group: 'Aurelion Sol, giao tranh', say: 'R làm choáng cả nhóm: nói nên trúng thêm ai ngoài mục tiêu', d: sky(STAND), want: o => o.fight.split(/(?<=\.) /).some(l => key('R').test(l) && ['Orianna', 'Ashe', 'Soraka', 'Garen', 'Lee Sin'].filter(n => l.includes(n)).length > 1)},
  {id: 'Aurelion Sol 17', group: 'Aurelion Sol, giao tranh', say: 'Q phun lâu nên bị khống chế là mất: nêu chiêu phải chờ địch dùng trước', d: sky(TEAMS.control), want: o => says(o.fight, key('Q'), /ngắt|đã dùng/)},
  {id: 'Aurelion Sol 18', group: 'Aurelion Sol, giao tranh', say: 'Katarina, Miss Fortune: giữ R để ngắt chiêu cuối', each: [star('Katarina'), sky({dragon: 'Miss Fortune'})], want: o => says(o.brief, /ngắt/, key('R'), /Katarina|Miss Fortune/)},
  {id: 'Aurelion Sol 19', group: 'Aurelion Sol, giao tranh', say: 'Morgana: khiên E chặn cả choáng lẫn hút, phải chờ E', d: sky({support: 'Morgana'}), want: o => names(o.fight, 'Morgana', 'E')},
  {id: 'Aurelion Sol 20', group: 'Aurelion Sol, giao tranh', say: 'Olaf: R miễn khống chế, không trông vào R để giữ Olaf', d: sky({jungle: 'Olaf'}), want: o => names(o.brief, 'Olaf', 'R')},
  {id: 'Aurelion Sol 21', group: 'Aurelion Sol, giao tranh', say: 'Ornn, Vi cùng đội: để họ khống chế trước rồi mới phun Q', d: sky(STAND), want: o => says(o.brief, /Ornn|Vi(?!\p{L})/u, /(?<![\p{L}'])[QE](?![\p{L}'])|dồn (chiêu|sát thương)/u)},
  {id: 'Aurelion Sol 22', group: 'Aurelion Sol, giao tranh', say: 'Hai đội trái ngược thì cách vào giao tranh khác nhau', d: sky(TEAMS.control), other: sky(STAND), want: (o, p) => o.frame !== p.frame},
  {id: 'Aurelion Sol 23', group: 'Aurelion Sol, giao tranh', say: 'Gọi người chơi là "bạn", không gọi tên tướng', each: [sky({}), sky(TEAMS.tanks), star('Zed')], want: o => !/Aurelion/.test(o.brief.replace(/Aurelion Sol, đường /, ''))},
  {id: 'Aurelion Sol 24', group: 'Aurelion Sol ở đội địch', say: 'Gặp Aurelion Sol: nhắc ngắt Q, né R hoặc buộc dùng W trước', each: [mid('Aurelion Sol'), kali('Aurelion Sol'), bear('Aurelion Sol')], want: o => names(o.brief, 'Aurelion Sol', 'QWER')},
];
const SOL_LIVE = [
  {id: 'Aurelion Sol 40', group: 'Aurelion Sol, trong trận', say: 'Zed mạnh: giữ W hoặc R cho Zed', d: star('Zed'), live: {foe: 'Zed'}, want: o => says(`${o.now} ${o.fight}`, /Zed/, /(?<![\p{L}'])[WR](?![\p{L}'])/u)},
  {id: 'Aurelion Sol 41', group: 'Aurelion Sol, trong trận', say: 'Ashe mạnh và không có chiêu thoát: nói cách bắt Ashe', d: sky(STAND), live: {foe: 'Ashe'}, want: o => says(`${o.now} ${o.fight}`, /Ashe/, /(?<![\p{L}'])[QER](?![\p{L}'])/u)},
  {id: 'Aurelion Sol 42', group: 'Aurelion Sol, trong trận', say: 'Katarina mạnh: giữ R để ngắt chiêu cuối', d: star('Katarina'), live: {foe: 'Katarina'}, want: o => says(`${o.now} ${o.fight}`, /Katarina/, /ngắt/)},
  {id: 'Aurelion Sol 43', group: 'Aurelion Sol, trong trận', say: 'Olaf mạnh: nhắc chiêu cuối miễn khống chế', d: sky({jungle: 'Olaf'}), live: {foe: 'Olaf'}, want: o => names(o.now, 'Olaf', 'R')},
  {id: 'Aurelion Sol 44', group: 'Aurelion Sol, trong trận', say: 'Đang yếu: nêu tên đối thủ phải tránh', d: star('Zed'), live: {self: 'behind'}, want: o => /Zed/.test(o.now)},
  {id: 'Aurelion Sol 45', group: 'Aurelion Sol, trong trận', say: 'Đang mạnh: câu dặn theo bộ chiêu của mình', d: star('Orianna'), live: {self: 'ahead'}, want: o => ['Q', 'W', 'E', 'R'].some(k => key(k).test(o.now))},
  {id: 'Aurelion Sol 46', group: 'Aurelion Sol, trong trận', say: 'Đang mạnh gặp hai đội hình khác nhau: hai câu khác nhau', d: sky(TEAMS.tanks), other: sky(STAND), live: {self: 'ahead'}, want: (o, p) => o.now !== p.now},
  {id: 'Aurelion Sol 47', group: 'Aurelion Sol, trong trận', say: 'Kém hai người: bay ra bằng W, không mở giao tranh', d: sky({}), live: {away: ['Ornn', 'Jinx']}, want: o => key('W').test(o.fight) && !/[Mm]ở giao tranh/.test(o.fight)},
];
// Aurora không có khống chế cứng: E làm chậm mạnh rồi nhảy lùi, W lướt và tàng hình một nhịp, hạ gục xong thì hồi lại ngay. Q có hai lượt, lượt hai kéo lời nguyền về và mạnh hơn khi mục tiêu mất máu; đủ ba đòn thì nội tại kích hoạt. R nhảy vào tạo vùng, trong vùng được tàng hình và nhảy giữa hai rìa. Trang bị để tới sau bản 8.0.
const hare = (foe, mates) => clash('Aurora', 'mid', {mid: foe}, mates), veil = (t, mates) => clash('Aurora', 'mid', t, mates);
/** Câu giao cho mình một khống chế mà Aurora không có, hay bảo mình ngắt chiêu của địch. */
const GRABS = /bạn (?:khống chế|làm choáng|hất tung|trói)|[Gg]iữ [QWER] để ngắt|[Dd]ùng [QWER] (?:làm choáng|hất tung|trói|để khống chế)/u;
const AURORA = [
  {id: 'Aurora 1', group: 'Aurora, đi đường', say: 'Đối thủ không có chiêu lướt thì không dặn chờ chiêu lướt', each: ['Veigar', 'Lux', 'Orianna', 'Syndra'].map(n => hare(n)), want: o => !DASH.test(o.early)},
  {id: 'Aurora 2', group: 'Aurora, đi đường', say: 'Zed, Fizz, Akali lao tới: dùng E làm chậm rồi nhảy lùi, nêu tên', each: ['Zed', 'Fizz', 'Akali'].map(n => hare(n)), want: o => says(o.early, key('E'), /Zed|Fizz|Akali/)},
  {id: 'Aurora 3', group: 'Aurora, đi đường', say: 'Khống chế bay tới hay đặt vùng của đối thủ né được bằng W hoặc E: nói né chiêu nào', each: [['Ahri', 'E'], ['Veigar', 'E'], ['Lux', 'Q'], ['Morgana', 'Q']].map(([n]) => hare(n)), want: o => [['Ahri', 'E'], ['Veigar', 'E'], ['Lux', 'Q'], ['Morgana', 'Q']].some(([n, k]) => names(o.early, n, k))},
  {id: 'Aurora 4', group: 'Aurora, đi đường', say: 'Q có hai lượt: nói lượt hai dùng lúc nào', each: ['Veigar', 'Orianna', 'Lux'].map(n => hare(n)), want: o => says(o.brief, key('Q'), /lượt (?:hai|sau|thứ hai)|lần (?:hai|thứ hai)/)},
  {id: 'Aurora 5', group: 'Aurora, đi đường', say: 'Q, một đòn nữa rồi lượt hai của Q là đủ ba đòn cho nội tại: nói thứ tự này với người không có chiêu thoát. Đòn ở giữa là E, hoặc đánh thường khi E đã dùng để né', each: ['Veigar', 'Orianna', 'Lux'].map(n => hare(n)), want: o => says(o.early, key('Q'), /(?<![\p{L}'])E(?![\p{L}'])|đánh thường/u, /lượt hai/, /[Nn]ội tại/)},
  {id: 'Aurora 6', group: 'Aurora, đi đường', say: 'Yasuo dựng tường chắn Q, Mel phản Q: chờ W của họ', each: [hare('Yasuo'), hare('Mel')], want: o => names(o.early, 'Yasuo', 'W') || names(o.early, 'Mel', 'W')},
  {id: 'Aurora 7', group: 'Aurora, đi đường', say: 'Vex: nội tại chặn chiêu lướt, W và E đều dính', d: hare('Vex'), want: o => says(o.early, /Vex/, /[Nn]ội tại/)},
  {id: 'Aurora 8', group: 'Aurora, đi đường', say: 'Câu nói về chiêu của mình không giống nhau ở mọi đối thủ', d: hare('Orianna'), other: hare('Zed'), want: (o, p) => !plain(o).some(l => plain(p).includes(l))},
  {id: 'Aurora 9', group: 'Aurora, đường và rừng', say: 'Rừng nhà tới gank: để đồng đội khống chế trước, Aurora không có khống chế để mở đầu', each: [hare('Orianna'), hare('Veigar')], want: o => says(o.brief, /gank/, /Vi/, /Vi (?:dùng|khống chế)[^.]*trước/) && !/bạn dùng [QWER] trước/.test(o.brief)},

  {id: 'Aurora 10', group: 'Aurora, nhiệm vụ', say: 'Năm tướng đỡ đòn: không giao việc hạ tuyến sau', d: veil(TEAMS.tanks), want: o => !/Kết liễu/.test(o.title)},
  {id: 'Aurora 11', group: 'Aurora, nhiệm vụ', say: 'Không giao việc khống chế hay ngắt chiêu: Aurora chỉ làm chậm', each: [hare('Katarina'), veil({dragon: 'Miss Fortune'}), veil(STAND), veil(RAID), veil(TEAMS.control)], want: o => !GRABS.test(o.brief)},

  {id: 'Aurora 12', group: 'Aurora, giao tranh', say: 'Tuyến sau không có chiêu thoát: nói vào bằng chiêu nào, nhắm ai', d: veil(STAND), want: o => says(o.fight, /[Dd]ùng [QWER](?![\p{L}'])(?! của (?!bạn))/u, /Orianna|Ashe|Soraka/)},
  {id: 'Aurora 13', group: 'Aurora, giao tranh', say: 'Vùng R trúng cả nhóm: nói nên trúng thêm ai ngoài mục tiêu', d: veil(STAND), want: o => o.fight.split(/(?<=\.) /).some(l => /[Dd]ùng R(?![\p{L}'])(?! của (?!bạn))/u.test(l) && ['Orianna', 'Ashe', 'Soraka', 'Garen', 'Lee Sin'].filter(n => l.includes(n)).length > 1)},
  {id: 'Aurora 14', group: 'Aurora, giao tranh', say: 'Hạ gục xong W hồi lại ngay: nói chuyển sang ai hoặc rút ra', each: [veil(STAND), veil(TEAMS.kiting)], want: o => says(o.brief, key('W'), /hạ gục|kết liễu/i, /hồi|dùng lại|lần nữa/)},
  {id: 'Aurora 15', group: 'Aurora, giao tranh', say: 'Địch nhiều người lao vào: giữ E hoặc W cho người áp sát, nêu tên', d: veil(RAID), want: o => says(o.fight, /(?<![\p{L}'])[WE](?![\p{L}'])/u, /Camille|Kha'Zix|Zed|Samira|Pyke/)},
  {id: 'Aurora 16', group: 'Aurora, giao tranh', say: 'Một chiêu một việc: đã giữ W để thoát thì không bảo dùng W để vào', each: [veil(RAID), veil({}), veil(STAND)], want: o => !(/[Gg]iữ W để (?:thoát|né)/.test(o.fight) && /dùng W (?:áp sát|lao vào|tiếp cận|tới gần)/.test(o.fight))},
  {id: 'Aurora 17', group: 'Aurora, giao tranh', say: 'Địch nhiều khống chế: nêu chiêu phải chờ địch dùng trước rồi mới vào', d: veil(TEAMS.control), want: o => LOCKS.some(([n, k]) => names(o.fight, n, k))},
  {id: 'Aurora 18', group: 'Aurora, giao tranh', say: 'Poppy chặn mọi chiêu lướt: W, E và R đều hỏng, phải chờ W của Poppy', d: veil({baron: 'Poppy'}), want: o => names(o.fight, 'Poppy', 'W')},
  {id: 'Aurora 19', group: 'Aurora, giao tranh', say: 'Mục tiêu có chiêu thoát thì chờ chiêu đó trước khi dồn chiêu', each: [veil({mid: 'Ezreal', dragon: "Kai'Sa"}), veil({dragon: 'Ezreal'})], want: o => names(o.fight, 'Ezreal', 'E') || names(o.fight, "Kai'Sa", 'ER') || names(o.fight, 'Ahri', 'R')},
  {id: 'Aurora 20', group: 'Aurora, giao tranh', say: 'Olaf và Morgana chống khống chế: Aurora không có khống chế nên không cần dặn', each: [veil({jungle: 'Olaf'}), veil({support: 'Morgana'})], want: o => !/miễn khống chế|chặn khống chế/.test(o.fight)},
  {id: 'Aurora 21', group: 'Aurora, giao tranh', say: 'Ornn, Vi cùng đội: để họ khống chế trước rồi mới dồn chiêu', d: veil(STAND), want: o => says(o.brief, /Ornn|Vi(?!\p{L})/u, /(?<![\p{L}'])[QER](?![\p{L}'])|dồn (?:chiêu|sát thương)/u)},
  {id: 'Aurora 22', group: 'Aurora, giao tranh', say: 'Hai đội trái ngược thì cách vào giao tranh khác nhau', d: veil(TEAMS.control), other: veil(STAND), want: (o, p) => o.frame !== p.frame},
  {id: 'Aurora 23', group: 'Aurora, giao tranh', say: 'Gọi người chơi là "bạn", không gọi tên tướng', each: [veil({}), veil(TEAMS.tanks), hare('Zed')], want: o => !/Aurora/.test(o.brief.replace(/Aurora, đường /, ''))},
  {id: 'Aurora 24', group: 'Aurora ở đội địch', say: 'Gặp Aurora: nhắc W, E hoặc R của Aurora', each: [mid('Aurora'), kali('Aurora'), bear('Aurora'), star('Aurora')], want: o => names(o.brief, 'Aurora', 'WER')},
];
const AURORA_LIVE = [
  {id: 'Aurora 40', group: 'Aurora, trong trận', say: 'Zed mạnh: giữ E hoặc W cho Zed', d: hare('Zed'), live: {foe: 'Zed'}, want: o => says(`${o.now} ${o.fight}`, /Zed/, /(?<![\p{L}'])[WE](?![\p{L}'])/u)},
  {id: 'Aurora 41', group: 'Aurora, trong trận', say: 'Ashe mạnh và không có chiêu thoát: nói cách bắt Ashe', d: veil(STAND), live: {foe: 'Ashe'}, want: o => says(`${o.now} ${o.fight}`, /Ashe/, /(?<![\p{L}'])[QWER](?![\p{L}'])/u)},
  {id: 'Aurora 42', group: 'Aurora, trong trận', say: 'Vex mạnh: nhắc nội tại chặn chiêu lướt', d: hare('Vex'), live: {foe: 'Vex'}, want: o => says(o.now, /Vex/, /[Nn]ội tại/)},
  {id: 'Aurora 43', group: 'Aurora, trong trận', say: 'Katarina mạnh: không bảo mình ngắt chiêu cuối', d: hare('Katarina'), live: {foe: 'Katarina'}, want: o => /Katarina/.test(o.now) && !GRABS.test(`${o.now} ${o.fight}`)},
  {id: 'Aurora 44', group: 'Aurora, trong trận', say: 'Đang yếu: nêu tên đối thủ phải tránh', d: hare('Zed'), live: {self: 'behind'}, want: o => /Zed/.test(o.now)},
  {id: 'Aurora 45', group: 'Aurora, trong trận', say: 'Đang mạnh: câu dặn theo bộ chiêu của mình', d: hare('Orianna'), live: {self: 'ahead'}, want: o => ['Q', 'W', 'E', 'R'].some(k => key(k).test(o.now))},
  {id: 'Aurora 46', group: 'Aurora, trong trận', say: 'Đang mạnh gặp hai đội hình khác nhau: hai câu khác nhau', d: veil(TEAMS.tanks), other: veil(STAND), live: {self: 'ahead'}, want: (o, p) => o.now !== p.now},
  {id: 'Aurora 47', group: 'Aurora, trong trận', say: 'Kém hai người: thoát bằng W hoặc E, không mở giao tranh', d: veil({}), live: {away: ['Ornn', 'Jinx']}, want: o => /(?<![\p{L}'])[WE](?![\p{L}'])/u.test(o.fight) && !/[Mm]ở giao tranh/.test(o.fight)},
];
// Bard: hỗ trợ đánh xa, mỏng, không có chiêu lướt. Q là tia bay thẳng, chỉ làm choáng khi chạm tiếp người thứ hai hoặc tường, nếu không thì chỉ làm chậm; vì vậy phải canh chỗ đứng của địch.
// W đặt điện hồi máu, để đủ 5 giây mới hồi nhiều, nên đặt sẵn sau lưng đồng đội. E mở đường hầm xuyên tường cho cả đội. R đóng băng mọi người trong vùng, kể cả đồng đội: lúc đó không ai nhận sát thương, nên chỉ dồn chiêu khi vùng vừa tan.
// Mỗi trận R chỉ nên có một việc: ngắt chiêu phải đứng vận, chặn nhiều người áp sát, hoặc giữ hai người mỏng cho cả đội tới. Trang bị để tới sau bản 8.0.
const bell = (dragon, support, foes, mates) => clash('Bard', 'support', {dragon, support, ...foes}, mates), chime = (t, mates) => clash('Bard', 'support', t, mates);
/** Có một câu nhắc chiêu `keys` của mình (bỏ chiêu của người khác ra) và thỏa mọi điều kiện `tests`. */
const own = l => l.replace(/(?<![\p{L}'])[QWER](?:(?:, | và | hoặc )[QWER])* của (?=\p{Lu})/gu, '').replace(/(?<![\p{L}'])(?!Bạn )\p{Lu}[\p{L}'.]*(?: (?:&|\p{Lu}[\p{L}'.]*))*(?: đã| vừa| chưa)? (?:dùng|còn|có|mất|tung) [QWER](?:(?:, | và | hoặc )[QWER])*(?![\p{L}'])/gu, '');
const mineIs = (text, keys, ...tests) => text.split(/(?<=(?<!Dr)\.) /).some(l => [...keys].some(k => key(k).test(own(l))) && tests.every(t => t.test(l)));
const PINNED = /tường|thẳng hàng|phía sau|đứng sau|sau lưng/;
const BARD = [
  {id: 'Bard 1', group: 'Bard, đi đường', say: 'Q chỉ làm choáng khi trúng thêm tường hoặc người thứ hai: phải nói canh chỗ đứng', each: [bell('Ashe', 'Lulu'), bell('Jhin', 'Soraka'), bell('Varus', 'Nami')], want: o => mineIs(o.early, 'Q', PINNED)},
  {id: 'Bard 2', group: 'Bard, đi đường', say: 'Ezreal, Lucian, Tristana: chờ chiêu lướt rồi mới bắn Q', each: [['Ezreal', 'E'], ['Lucian', 'E'], ['Tristana', 'W']].map(([n]) => bell(n, 'Soraka')), want: o => names(o.early, 'Ezreal', 'E') || names(o.early, 'Lucian', 'E') || names(o.early, 'Tristana', 'W')},
  {id: 'Bard 3', group: 'Bard, đi đường', say: 'Morgana: E chặn choáng của Q', d: bell('Jhin', 'Morgana'), want: o => names(o.early, 'Morgana', 'E')},
  {id: 'Bard 4', group: 'Bard, đi đường', say: 'Sivir: E chặn một chiêu', d: bell('Sivir', 'Lulu'), want: o => names(o.early, 'Sivir', 'E')},
  {id: 'Bard 5', group: 'Bard, đi đường', say: 'Q là đạn bay: khiên E của Braum chắn mất', d: bell('Ashe', 'Braum'), want: o => names(o.early, 'Braum', 'E')},
  {id: 'Bard 6', group: 'Bard, đi đường', say: 'Leona, Nautilus, Blitzcrank, Thresh bắt được Bard: nhắc đúng chiêu bắt', each: [['Leona', 'E'], ['Nautilus', 'Q'], ['Blitzcrank', 'Q'], ['Thresh', 'Q']].map(([n]) => bell('Draven', n)), want: o => names(o.early, 'Leona', 'E') || names(o.early, 'Nautilus', 'Q') || names(o.early, 'Blitzcrank', 'Q') || names(o.early, 'Thresh', 'Q')},
  {id: 'Bard 7', group: 'Bard, đi đường', say: 'Nêu tên người dễ bắt bằng Q', each: [bell('Ashe', 'Soraka'), bell('Jhin', 'Nami')], want: o => mineIs(o.early, 'Q', /Ashe|Soraka|Jhin|Nami/)},
  {id: 'Bard 8', group: 'Bard, đi đường', say: 'Đường bị cấu rỉa: đặt sẵn W cho Jinx', each: [bell('Caitlyn', 'Karma'), bell('Ezreal', 'Lux')], want: o => mineIs(o.early, 'W', /Jinx/, /sẵn|trước/)},
  {id: 'Bard 9', group: 'Bard, đi đường', say: 'Không bảo dọn lính: lính là của Jinx', each: [bell('Ashe', 'Leona'), bell('Draven', 'Pyke'), bell('Ashe', 'Janna')], want: o => !/(^|\. )Dọn lính/.test(o.early)},
  {id: 'Bard 10', group: 'Bard, đi đường', say: 'Cặp đối thủ khác thì câu nói về Q của mình khác', d: bell('Ashe', 'Lulu'), other: bell('Ezreal', 'Morgana'), want: (o, p) => { const l = x => x.early.split(/(?<=\.) /).filter(t => key('Q').test(own(t))); return l(o).length > 0 && l(p).length > 0 && !l(o).some(t => l(p).includes(t)); }},
  {id: 'Bard 11', group: 'Bard, đường và rừng', say: 'Vi tới gank: Vi khống chế trước, Q nối tiếp vì người bị giữ chân dễ trúng', d: bell('Ashe', 'Lulu'), want: o => mineIs(o.brief, 'Q', /gank/, /Vi/) && !/[Bb]ạn khống chế trước/.test(o.brief)},
  {id: 'Bard 12', group: 'Bard, đảo đường', say: 'Annie ở đường giữa không có chiêu thoát: nói nên đảo sang giữa vì ai', d: bell('Ashe', 'Lulu', {mid: 'Annie'}), want: o => o.brief.split(/(?<=\.) /).some(l => /đường giữa/.test(l) && /Annie/.test(l))},

  {id: 'Bard 13', group: 'Bard, nhiệm vụ', say: 'Địch nhiều người áp sát: việc của bạn là giữ Jinx', d: chime(TEAMS.physical), want: o => /Jinx/.test(o.title)},
  {id: 'Bard 14', group: 'Bard, nhiệm vụ', say: 'Không giao việc kết liễu hay dồn sát thương', each: [chime({}), chime(TEAMS.tanks), chime(STILL), chime(STILL, LONE)], want: o => !/Kết liễu|Dồn sát thương|Dồn chiêu|Hạ tướng/.test(o.title)},

  {id: 'Bard 15', group: 'Bard, giao tranh', say: 'Katarina, Miss Fortune, Nunu & Willump: giữ R hoặc Q để ngắt chiêu cuối', each: [chime({mid: 'Katarina'}), chime({dragon: 'Miss Fortune'}), chime({jungle: 'Nunu & Willump'})], want: o => mineIs(o.brief, 'QR', /ngắt/, /Katarina|Miss Fortune|Nunu & Willump/)},
  {id: 'Bard 16', group: 'Bard, giao tranh', say: 'Nhiều người áp sát: R đóng băng họ lại, nêu tên', d: chime(TEAMS.physical), want: o => mineIs(o.fight, 'R', /Zed|Kha'Zix|Tryndamere|Pyke/)},
  {id: 'Bard 17', group: 'Bard, giao tranh', say: 'Tuyến sau đứng yên: R trúng hai người mỏng, nêu cả hai tên', d: chime(STILL, LONE), want: o => o.fight.split(/(?<=\.) /).some(l => key('R').test(own(l)) && ['Annie', 'Ashe', 'Soraka'].filter(n => l.includes(n)).length > 1)},
  {id: 'Bard 18', group: 'Bard, giao tranh', say: 'Đang đóng băng thì không nhận sát thương: nói dồn chiêu khi vùng vừa tan', d: chime(STILL, LONE), want: o => /tan|hết đóng băng|hết hiệu lực/.test(o.brief)},
  {id: 'Bard 19', group: 'Bard, giao tranh', say: 'Giao tranh vẫn có việc cho Q, đúng điều kiện của nó', each: [chime(STILL, LONE), chime({})], want: o => mineIs(o.brief, 'Q', PINNED)},
  {id: 'Bard 20', group: 'Bard, giao tranh', say: 'R không phải choáng hay hất tung, Q không chắc trúng', each: [chime({}), chime(STILL, LONE), chime(TEAMS.physical), chime(TEAMS.control)], want: o => !/(?<![\p{L}'])R(?: của bạn)? (?:làm choáng|hất tung|trói)|(?:làm choáng|hất tung) [^.]{0,30}bằng R(?! của \p{Lu})/u.test(o.brief)},
  {id: 'Bard 21', group: 'Bard, giao tranh', say: 'Mỏng và không có chiêu lướt: không câu nào bảo áp sát hay lao vào', each: [chime({}), chime(TEAMS.tanks), chime(TEAMS.kiting), chime(STILL, LONE)], want: o => !/(?:^|[.,:;] |rồi |sau đó )(?:áp sát|lao vào)|(?<!\p{L})bạn (?:áp sát|lao vào)/iu.test(o.fight)},
  {id: 'Bard 22', group: 'Bard, phối hợp', say: 'Chiêu có trễ của đồng đội trúng chắc khi R vừa tan: nêu một đồng đội', d: chime({}), want: o => mineIs(o.brief, 'R', /Ornn|Orianna|Jinx|Vi/)},
  {id: 'Bard 23', group: 'Bard, giao tranh', say: 'Morgana ở đội địch: nhắc E che khống chế', d: chime({support: 'Morgana'}), want: o => names(o.brief, 'Morgana', 'E')},
  {id: 'Bard 24', group: 'Bard, giao tranh', say: 'Hai đội trái ngược thì nhiệm vụ và cách giao tranh khác nhau', d: chime(TEAMS.physical), other: chime(STILL, LONE), want: (o, p) => o.frame !== p.frame && o.title !== p.title},
  {id: 'Bard 25', group: 'Bard, giao tranh', say: 'Gọi người chơi là "bạn", không gọi tên tướng', each: [chime({}), chime(TEAMS.tanks), chime(STILL, LONE)], want: o => !/Bard/.test(o.brief.replace(/Bard, hỗ trợ/, ''))},
  {id: 'Bard 26', group: 'Bard ở đội địch', say: 'Gặp Bard: choáng của Q cần tường hoặc người thứ hai, nên dặn đứng xa tường', d: clash('Ashe', 'dragon', {support: 'Bard'}), want: o => o.brief.split(/(?<=\.) /).some(l => /Bard/.test(l) && /tường/.test(l))},
];
const BARD_LIVE = [
  {id: 'Bard 40', group: 'Bard, trong trận', say: 'Zed mạnh: nói dùng chiêu nào giữ Zed khỏi Jinx, không bảo tránh đấu tay đôi', d: chime({mid: 'Zed'}), live: {foe: 'Zed'}, want: o => mineIs(`${o.now} ${o.fight}`, 'QR', /Zed/) && !/đấu tay đôi/.test(o.now)},
  {id: 'Bard 41', group: 'Bard, trong trận', say: 'Malphite mạnh: nhắc chiêu cuối của Malphite', d: chime(TEAMS.control), live: {foe: 'Malphite'}, want: o => names(o.now, 'Malphite', 'R')},
  {id: 'Bard 42', group: 'Bard, trong trận', say: 'Katarina mạnh: giữ R hoặc Q để ngắt chiêu cuối', d: chime({mid: 'Katarina'}), live: {foe: 'Katarina'}, want: o => mineIs(`${o.now} ${o.fight}`, 'QR', /Katarina/, /ngắt/)},
  {id: 'Bard 43', group: 'Bard, trong trận', say: 'Ashe mạnh: nói cách bắt Ashe bằng Q hoặc R cùng đồng đội', d: chime(STILL), live: {foe: 'Ashe'}, want: o => mineIs(o.now, 'QR', /Ashe/)},
  {id: 'Bard 44', group: 'Bard, trong trận', say: 'Đang yếu: đứng cạnh Jinx, không tự mở giao tranh', d: chime(STILL, LONE), live: {self: 'behind'}, want: o => /Jinx/.test(o.now + o.fight) && !/Mở giao tranh khi/.test(o.fight)},
  {id: 'Bard 45', group: 'Bard, trong trận', say: 'Đang mạnh: câu dặn theo bộ chiêu của mình', d: chime({}), live: {self: 'ahead'}, want: o => mineIs(o.now, 'QWER')},
  {id: 'Bard 46', group: 'Bard, trong trận', say: 'Đang mạnh gặp hai đội hình khác nhau: hai câu khác nhau', d: chime(TEAMS.tanks), other: chime(STILL), live: {self: 'ahead'}, want: (o, p) => o.now !== p.now},
  {id: 'Bard 47', group: 'Bard, trong trận', say: 'Kém hai người: mở đường hầm E để cả đội rút', d: chime({}), live: {away: ['Vi', 'Orianna']}, want: o => mineIs(o.fight, 'E', /rút|thoát|đường hầm/)},
  {id: 'Bard 48', group: 'Bard, trong trận', say: 'Jinx mạnh: nói chiêu nào dành cho Jinx', d: chime({}), live: {ally: 'Jinx'}, want: o => mineIs(`${o.now} ${o.fight}`, 'QWER', /Jinx/)},
];

// Blitzcrank: hỗ trợ đỡ đòn bắt người từ xa. Q bay thẳng, dừng ở kẻ địch đầu tiên (kể cả lính) rồi kéo người đó về trước mặt mình; đạn bay nên tường chắn đạn cản được, khiên phép cũng cản được. Hồi 18–15 giây, trượt là mất cơ hội.
// Chiêu kéo đưa địch vào giữa đội ta: kéo người mỏng, không có chiêu thoát thì lợi; kéo Malphite, Leona, Amumu là mở giao tranh giúp địch. Kéo tới nơi thì E hất tung ngay (đòn đánh gần, 1 giây), rồi R câm lặng nửa giây để mục tiêu không kịp dùng chiêu thoát.
// W chỉ tăng tốc chạy, không phải chiêu lướt, hết tác dụng thì chính mình bị làm chậm. R ngắt được chiêu đứng vận nhưng không làm choáng và ở Wild Rift không phá lá chắn. Khi phải giữ xạ thủ: E cho người áp sát nguy hiểm nhất, R cho người thứ hai hoặc để ngắt chiêu đứng vận.
// Trang bị để tới sau bản 8.0 (chủ dự án, 31/12/2026) nên bộ này không hỏi về trang bị.
const claw = (t, mates) => clash('Blitzcrank', 'support', t, mates), grab = (dragon, support, mates) => claw({dragon, support}, mates);
/** Bảo kéo `who` bằng Q của mình. Câu "không kéo …", "đừng kéo …" và "chiêu kéo của …" không tính. */
const pullsAt = (text, who) => text.split(/(?<=(?<!Dr)\.) /).some(l => new RegExp(`(?<!(?:[Kk]hông|[Đđ]ừng|[Tt]ránh)(?: nên| được)? )(?:[Kk]éo|(?<![\\p{L}'])Q(?![\\p{L}']))(?:(?!không|đừng|tránh|của|khi |[.;:,]).){0,40}(?:${who})`, 'u').test(own(l)));
/** Đội không có ai khác mở giao tranh được: việc đó là của Blitzcrank. */
const ALONE = {baron: 'Teemo', jungle: 'Kindred', mid: 'Ziggs', dragon: 'Jinx'};
const BLITZ = [
  {id: 'Blitzcrank 1', group: 'Blitzcrank, đi đường', say: 'Xạ thủ địch không có chiêu thoát: nói rõ dùng Q kéo ai', each: [grab('Ashe', 'Nami'), grab('Jhin', 'Soraka'), grab('Varus', 'Sona')], want: o => mineIs(o.early, 'Q', /Ashe|Jhin|Varus|Nami|Soraka|Sona/)},
  {id: 'Blitzcrank 2', group: 'Blitzcrank, đi đường', say: 'Kéo trúng rồi phải E hất tung ngay: nói thứ tự Q rồi E', each: [grab('Jhin', 'Soraka'), grab('Ashe', 'Nami')], want: o => o.early.split(/(?<=(?<!Dr)\.) /).some(l => /(?<![\p{L}'])Q(?![\p{L}'])[^.]*(?<![\p{L}'])E(?![\p{L}'])/u.test(own(l)))},
  {id: 'Blitzcrank 3', group: 'Blitzcrank, đi đường', say: 'Ezreal, Lucian, Tristana, Caitlyn: còn chiêu cơ động thì né được Q hoặc thoát ngay sau khi bị kéo, phải chờ chiêu đó', each: [['Ezreal', 'E'], ['Lucian', 'E'], ['Tristana', 'W'], ['Caitlyn', 'E']].map(([n]) => grab(n, 'Nami')), want: o => names(o.early, 'Ezreal', 'E') || names(o.early, 'Lucian', 'E') || names(o.early, 'Tristana', 'W') || names(o.early, 'Caitlyn', 'E')},
  {id: 'Blitzcrank 4', group: 'Blitzcrank, đi đường', say: 'Xạ thủ có chiêu thoát đi cùng hỗ trợ mỏng không có chiêu thoát: kéo người hỗ trợ', each: [grab('Ezreal', 'Soraka'), grab('Tristana', 'Sona')], want: o => mineIs(o.early, 'Q', /Soraka|Sona/) || pullsAt(o.early, 'Soraka|Sona')},
  {id: 'Blitzcrank 5', group: 'Blitzcrank, đi đường', say: 'Morgana và Sivir: khiên E chặn chiêu kéo, phải chờ E', each: [grab('Jhin', 'Morgana'), grab('Sivir', 'Nami')], want: o => names(o.early, 'Morgana', 'E') || names(o.early, 'Sivir', 'E')},
  {id: 'Blitzcrank 6', group: 'Blitzcrank, đi đường', say: 'Samira và Braum: chiêu chặn đạn làm mất Q, phải chờ', each: [grab('Samira', 'Nami'), grab('Jhin', 'Braum')], want: o => names(o.early, 'Samira', 'W') || names(o.early, 'Braum', 'E')},
  {id: 'Blitzcrank 7', group: 'Blitzcrank, đi đường', say: 'Q dừng ở lính: dặn đứng lệch khỏi lính hoặc chờ lúc không còn lính chắn', each: [grab('Ashe', 'Nami'), grab('Jhin', 'Thresh'), grab('Ezreal', 'Karma')], want: o => mineIs(o.early, 'Q', /(?<!\p{L})lính(?!\p{L})/u)},
  {id: 'Blitzcrank 8', group: 'Blitzcrank, đi đường', say: 'Leona, Alistar, Rell muốn vào gần Jinx: không bảo kéo họ, kéo xạ thủ đứng sau', each: [grab('Jhin', 'Leona'), grab('Ashe', 'Alistar'), grab('Varus', 'Rell')], want: o => !pullsAt(o.early, 'Leona|Alistar|Rell') && mineIs(o.early, 'Q', /Jhin|Ashe|Varus/)},
  {id: 'Blitzcrank 9', group: 'Blitzcrank, đi đường', say: 'Leona, Nautilus, Pyke lao vào Jinx: giữ E hất tung họ', each: [grab('Draven', 'Leona'), grab('Lucian', 'Nautilus'), grab('Draven', 'Pyke')], want: o => mineIs(o.early, 'E', /Leona|Nautilus|Pyke/)},
  {id: 'Blitzcrank 10', group: 'Blitzcrank, đi đường', say: 'Yuumi bám trên Ashe thì không kéo được: kéo Ashe', d: grab('Ashe', 'Yuumi'), want: o => !pullsAt(o.early, 'Yuumi') && mineIs(o.early, 'Q', /Ashe/)},
  {id: 'Blitzcrank 11', group: 'Blitzcrank, đi đường', say: 'Poppy: W chặn chiêu lướt, Blitzcrank không có chiêu lướt nên không bảo chờ W của Poppy', d: grab('Jhin', 'Poppy'), want: o => !o.early.split(/(?<=(?<!Dr)\.) /).some(l => names(l, 'Poppy', 'W') && !/Vi(?!\p{L})/u.test(l))},
  {id: 'Blitzcrank 12', group: 'Blitzcrank, đi đường', say: 'Cặp đối thủ khác thì câu nói về Q và E của mình khác', d: grab('Ashe', 'Nami'), other: grab('Draven', 'Leona'), want: (o, p) => { const l = x => x.early.split(/(?<=(?<!Dr)\.) /).filter(t => (key('Q').test(own(t)) || key('E').test(own(t))) && !/Jinx/.test(t)); return l(o).length > 0 && l(p).length > 0 && !l(o).some(t => l(p).includes(t)); }},
  // Đề 13 và 14 đòi có Q (sửa sau lần chấm đầu): E là đòn đánh tầm 300, đi đường không tự chạm được tới ai nếu chưa kéo, nên câu chỉ nêu E là chỉ sai cách đánh.
  {id: 'Blitzcrank 13', group: 'Blitzcrank, đường và rừng', say: 'Rừng nhà tới gank: nói thứ tự khống chế của bạn và Vi, bắt đầu bằng Q', each: [grab('Ashe', 'Nami'), grab('Ezreal', 'Karma')], want: o => mineIs(o.brief, 'Q', /gank/, /Vi(?!\p{L})/u)},
  {id: 'Blitzcrank 14', group: 'Blitzcrank, đường và rừng', say: 'Xạ thủ nhà khác nhau thì nối chiêu khác nhau: Jhin trói bằng W, Caitlyn đặt bẫy W dưới chân người bị kéo', d: grab('Ashe', 'Nami', {dragon: 'Jhin'}), other: grab('Ashe', 'Nami', {dragon: 'Caitlyn'}), want: (o, p) => names(o.brief, 'Jhin', 'W') && names(p.brief, 'Caitlyn', 'W') && mineIs(o.brief, 'Q', /Jhin/) && mineIs(p.brief, 'Q', /Caitlyn/)},

  {id: 'Blitzcrank 15', group: 'Blitzcrank, nhiệm vụ', say: 'Không ai khác mở giao tranh được, tuyến sau địch không có chiêu thoát: việc của bạn là kéo người mở giao tranh, không phải kết liễu', d: claw(STILL, ALONE), want: o => /[Mm]ở giao tranh|[Kk]éo/.test(o.title) && !/Kết liễu|Dồn sát thương|Hạ tướng/.test(o.title)},
  {id: 'Blitzcrank 16', group: 'Blitzcrank, nhiệm vụ', say: 'Đội đã có Ornn mở giao tranh, địch có bốn người lao vào: ở lại giữ Jinx', d: claw(TEAMS.physical), want: o => /Jinx/.test(o.title)},

  {id: 'Blitzcrank 17', group: 'Blitzcrank, giao tranh', say: 'Mở giao tranh bằng Q: nêu tên người nên kéo ở tuyến sau', d: claw(STILL, ALONE), want: o => mineIs(o.fight, 'Q', /Annie|Ashe|Soraka/) && !pullsAt(o.fight, 'Garen')},
  {id: 'Blitzcrank 18', group: 'Blitzcrank, giao tranh', say: 'Malphite, Rammus, Leona muốn vào giữa đội ta: kéo Ashe hoặc Lissandra, không kéo ba người kia', d: claw(TEAMS.control), want: o => !pullsAt(o.brief, 'Malphite|Rammus|Leona') && mineIs(o.brief, 'Q', /Ashe|Lissandra/)},
  {id: 'Blitzcrank 19', group: 'Blitzcrank, giao tranh', say: 'Amumu, Kennen, Galio có khống chế diện rộng quanh mình: dặn rõ không kéo họ vào đội ta', each: [claw({jungle: 'Amumu'}), claw({baron: 'Kennen'}), claw({mid: 'Galio'})], want: o => /(?:[Kk]hông|[Đđ]ừng|[Tt]ránh)(?: nên)? kéo[^.]*(?:Amumu|Kennen|Galio)|(?:Amumu|Kennen|Galio)[^.]*(?:không|đừng)(?: nên)? kéo/.test(o.brief)},
  // Ban đầu có Nocturne và chỉ đọc phần giao tranh. Sửa: khiên phép của Nocturne chỉ che chính Nocturne, người không nên kéo, nên đổi sang Sivir; chiêu phải chờ đã nói ở phần đi đường thì giao tranh không giải thích lại.
  {id: 'Blitzcrank 20', group: 'Blitzcrank, giao tranh', say: 'Yasuo, Braum, Samira chắn đạn; Morgana, Sivir có khiên phép: nêu chiêu phải chờ trước khi kéo', each: [{mid: 'Yasuo'}, {support: 'Braum'}, {dragon: 'Samira'}, {support: 'Morgana'}, {dragon: 'Sivir'}].map(t => claw(t)), want: o => [['Yasuo', 'W'], ['Braum', 'E'], ['Samira', 'W'], ['Morgana', 'E'], ['Sivir', 'E']].some(([n, k]) => names(`${o.early} ${o.brief}`, n, k))},
  {id: 'Blitzcrank 21', group: 'Blitzcrank, giao tranh', say: 'Katarina, Miss Fortune, Nunu & Willump: giữ một chiêu để ngắt chiêu cuối', each: [claw({mid: 'Katarina'}), claw({dragon: 'Miss Fortune'}), claw({jungle: 'Nunu & Willump'})], want: o => mineIs(o.brief, 'QER', /ngắt/, /Katarina|Miss Fortune|Nunu & Willump/)},
  {id: 'Blitzcrank 22', group: 'Blitzcrank, giao tranh', say: 'R chỉ có một việc: đã giữ R để ngắt Katarina thì không câu nào bảo dùng R ngay khi kéo hay khi mở giao tranh', each: [claw({mid: 'Katarina'}), claw({...STILL, mid: 'Katarina'}, ALONE)], want: o => { const r = o.brief.split(/(?<=(?<!Dr)\.) /).filter(l => key('R').test(own(l))); return r.length > 0 && !(r.some(l => /ngắt/.test(l)) && r.some(l => !/ngắt/.test(l) && /ngay sau|sau khi kéo|vừa kéo|[Mm]ở giao tranh/.test(l))); }},
  {id: 'Blitzcrank 23', group: 'Blitzcrank, giao tranh', say: 'Ezreal, Lucian: kéo trúng rồi R câm lặng ngay để họ không lướt đi', each: [claw({...STILL, dragon: 'Ezreal'}, ALONE), claw({...STILL, dragon: 'Lucian'}, ALONE)], want: o => mineIs(o.brief, 'R', /câm lặng/, /Ezreal|Lucian/)},
  {id: 'Blitzcrank 24', group: 'Blitzcrank, giao tranh', say: "Giữ Jinx trước Zed, Kha'Zix, Tryndamere: E cho một người, R hoặc Q cho người khác, đều có tên", d: claw(TEAMS.physical), want: o => mineIs(o.fight, 'E', /Zed|Kha'Zix|Tryndamere|Pyke/) && mineIs(o.fight, 'RQ', /Zed|Kha'Zix|Tryndamere|Pyke|Draven/)},
  {id: 'Blitzcrank 25', group: 'Blitzcrank, giao tranh', say: 'Yasuo cùng đội: E hất tung thì Yasuo dùng R nối tiếp', d: claw({}, {mid: 'Yasuo'}), want: o => mineIs(o.brief, 'E', /Yasuo/) && names(o.brief, 'Yasuo', 'R')},
  {id: 'Blitzcrank 26', group: 'Blitzcrank, giao tranh', say: 'Hai đội trái ngược thì nhiệm vụ, cách vào giao tranh và cách thắng đều khác', d: claw(TEAMS.physical), other: claw(STILL, ALONE), want: (o, p) => o.frame !== p.frame && o.title !== p.title && o.win !== p.win},
  {id: 'Blitzcrank 27', group: 'Blitzcrank, giao tranh', say: 'Đúng cơ chế: Q kéo địch về chứ không đưa mình tới địch, Q và E không đẩy địch ra xa', each: [claw({}), claw(TEAMS.physical), claw(STILL, ALONE), grab('Draven', 'Leona'), grab('Jhin', 'Poppy')], want: o => !/(?<![\p{L}'])Q (?:để )?(?:áp sát|lao vào|lướt|tiếp cận)|(?:[Áá]p sát|[Ll]ao vào|[Ll]ướt)[^.,;]{0,20} bằng [QE](?![\p{L}'])|(?<![\p{L}'])[QE] (?:để )?(?:đẩy|hất văng)|(?<![\p{L}])đẩy[^.,;]{0,25} bằng [QE](?![\p{L}'])/u.test(own(o.brief))},
  {id: 'Blitzcrank 28', group: 'Blitzcrank, giao tranh', say: 'Đúng cơ chế: R chỉ câm lặng, không phá lá chắn, không làm choáng hay hất tung', each: [claw({support: 'Karma'}), claw({baron: 'Shen', support: 'Janna'}), claw({baron: 'Sett'}), claw(STILL, ALONE)], want: o => !mineIs(o.brief, 'R', /phá (?:\p{L}+ )?lá chắn/u) && !/(?<![\p{L}'])R (?:để )?(?:làm choáng|hất tung|trói|giữ chân)/u.test(own(o.brief))},
];
const BLITZ_LIVE = [
  {id: 'Blitzcrank 40', group: 'Blitzcrank, trong trận', say: 'Zed mạnh: dùng E hoặc R chặn Zed cho Jinx, không bảo tránh đấu tay đôi', d: claw({mid: 'Zed'}), live: {foe: 'Zed'}, want: o => mineIs(`${o.now} ${o.fight}`, 'ER', /Zed/) && !/đấu tay đôi/.test(o.now)},
  {id: 'Blitzcrank 41', group: 'Blitzcrank, trong trận', say: 'Malphite mạnh: nhắc chiêu cuối của Malphite, không bảo kéo Malphite vào đội ta', d: claw(TEAMS.control), live: {foe: 'Malphite'}, want: o => names(o.now, 'Malphite', 'R') && !pullsAt(`${o.now} ${o.fight}`, 'Malphite')},
  {id: 'Blitzcrank 42', group: 'Blitzcrank, trong trận', say: 'Katarina mạnh: giữ một chiêu để ngắt chiêu cuối', d: claw({mid: 'Katarina'}), live: {foe: 'Katarina'}, want: o => mineIs(`${o.now} ${o.fight}`, 'QER', /Katarina/, /ngắt/)},
  {id: 'Blitzcrank 43', group: 'Blitzcrank, trong trận', say: 'Ashe mạnh và không có chiêu thoát: nói cách bắt Ashe bằng Q cùng đồng đội', d: claw(STILL), live: {foe: 'Ashe'}, want: o => mineIs(o.now, 'Q', /Ashe/)},
  {id: 'Blitzcrank 44', group: 'Blitzcrank, trong trận', say: 'Ezreal mạnh: chờ Ezreal dùng E rồi mới kéo', d: claw({dragon: 'Ezreal'}), live: {foe: 'Ezreal'}, want: o => names(`${o.now} ${o.fight}`, 'Ezreal', 'E')},
  {id: 'Blitzcrank 45', group: 'Blitzcrank, trong trận', say: 'Đang yếu: đứng cạnh Jinx, không tự mở giao tranh', d: claw(STILL, ALONE), live: {self: 'behind'}, want: o => /Jinx/.test(o.now + o.fight) && !/Mở giao tranh khi|[Bb]ạn mở giao tranh/.test(o.fight)},
  {id: 'Blitzcrank 46', group: 'Blitzcrank, trong trận', say: 'Đang mạnh: câu dặn nhắc Q của mình, và gặp toàn tướng đỡ đòn thì khác gặp tuyến sau không có chiêu thoát', d: claw(STILL), other: claw(TEAMS.tanks), live: {self: 'ahead'}, want: (o, p) => key('Q').test(own(o.now)) && o.now !== p.now},
  {id: 'Blitzcrank 47', group: 'Blitzcrank, trong trận', say: 'Kém hai người: E hoặc R chặn người đuổi theo rồi rút, không kéo thêm địch lại gần', d: claw({}), live: {away: ['Ornn', 'Vi']}, want: o => mineIs(o.fight, 'ER') && !/[Mm]ở giao tranh/.test(o.fight) && !pullsAt(`${o.now} ${o.fight}`, "Garen|Lee Sin|Ahri|Kai'Sa|Nami")},
  {id: 'Blitzcrank 48', group: 'Blitzcrank, trong trận', say: 'Garen và Lee Sin vắng mặt, tuyến sau địch hết người chắn: kéo Annie, Ashe hoặc Soraka', d: claw(STILL), live: {away: ['Garen', 'Lee Sin']}, want: o => mineIs(`${o.now} ${o.fight}`, 'Q', /Annie|Ashe|Soraka/) && !/Garen|Lee Sin/.test(o.fight)},
];

// Brand: pháp sư đánh xa, không có chiêu cơ động. Mọi chiêu trúng đích đều châm lửa: mỗi cộng dồn đốt 3% máu tối đa trong 4 giây, đủ ba cộng dồn trên một tướng thì hai giây sau nổ thêm 10% máu tối đa lên người đó và mọi địch đứng quanh. Vì tính theo máu tối đa nên đánh tướng đỡ đòn cũng đau.
// Q chỉ làm choáng khi mục tiêu đang cháy và dừng ở đơn vị đầu tiên, lính chắn được: phải châm bằng E (chọn thẳng, chắc trúng) hoặc W rồi mới Q. W nổ trễ nửa giây nên chỉ chắc trúng người đang đứng yên hay đang choáng; E lan sang người đứng gần, mục tiêu đang cháy thì lan xa gấp đôi.
// R nảy tối đa năm lượt giữa các địch đứng gần nhau, kể cả lính, quái và chính Brand; ưu tiên tướng đang cháy. Còn một mình một địch thì phải đứng gần để lửa nảy qua lại. Q và R là đạn bay nên tường chắn đạn cản được, W và E thì không. Trang bị để tới sau bản 8.0.
const sear = (foe, mates) => clash('Brand', 'mid', {mid: foe}, mates), pyre = (t, mates) => clash('Brand', 'mid', t, mates), torch = (foes, mates) => clash('Brand', 'jungle', foes, mates), kindle = (dragon, support, foes, mates) => clash('Brand', 'support', {dragon, support, ...foes}, mates);
/** Mọi tướng có mặt trong các trận dưới đây, để bỏ chiêu của người khác ra khỏi câu trước khi dò chiêu của mình. */
const CROWD = [...new Set([...Object.values(TEAMS), STAND, STILL, RAID, SLIPPERY, clash('Aatrox', 'baron').allies, clash('Aatrox', 'baron').enemies].flatMap(t => Object.values(t)).concat(['Ornn', 'Yasuo', 'Mel', 'Morgana', 'Fizz', 'Vladimir', 'Veigar', 'Lux', 'Syndra', 'Akali', 'Vex', 'Poppy', 'Jhin', 'Xin Zhao', 'Olaf', 'Nautilus', 'Alistar', 'Miss Fortune', 'Fiddlesticks', 'Katarina', 'Amumu', 'Malphite']))].sort((a, b) => b.length - a.length).map(n => n.replace('.', '\\.')).join('|');
const CASTS = `(?<![\\p{L}'])[QWER](?:(?:, | và | hoặc )[QWER])*(?![\\p{L}'])`, WHOSE = `(?<![\\p{L}'])(${CROWD})(?![\\p{L}'])`;
/** Chữ còn lại sau khi bỏ "E của Ahri", "Ahri đã dùng E", "Vi áp sát bằng Q": phím nào còn là chiêu của Brand. Tên tướng vẫn giữ. */
const bare = text => text.replace(new RegExp(`(?:[Nn]ội tại|${CASTS}) của ${WHOSE}`, 'gu'), '$1')
  .replace(new RegExp(`${WHOSE}((?: (?:đã|vừa|đang|chưa|sẽ|không|phải|lại))* (?:dùng|còn|có|tung|bật|giữ|hết|trượt|đặt bẫy|đặt|nối)) ${CASTS}`, 'gu'), '$1$2')
  .replace(new RegExp(`${WHOSE}((?: (?!rồi |bạn |thì |để |hãy |mới |bằng )\\p{Ll}+){1,5} bằng) ${CASTS}`, 'gu'), '$1$2');
const SEAR = key('Q'), GROUND = key('W'), SPREAD = key('E'), PYRO = key('R'), MATE_VI = /(?<!\p{L})Vi(?!\p{L})/u;
/** Câu nói đủ điều kiện của cú choáng: châm lửa bằng E hay W trước rồi mới Q, hoặc nói rõ mục tiêu phải đang cháy. */
const LIT = {test: l => /(?<![\p{L}'])[WE](?![\p{L}'])[^.]*(?<![\p{L}'])Q(?![\p{L}'])/u.test(l) || /đang (?:cháy|bị đốt)|đã (?:cháy|bén lửa)|đốt (?:trước|sẵn)|châm lửa/u.test(l) && SEAR.test(l)};
/** Tường chắn đạn chỉ cản Q và R của Brand, không cản W và E. */
const wallsGround = (text, who) => text.split(/(?<=\.) /).some(l => l.includes(who) && /(?:chặn|chắn|cản)(?: được| cả)* [WE](?![\p{L}'])(?! của)/u.test(l));
const BRAND = [
  {id: 'Brand 1', group: 'Brand, đi đường', say: 'Đối thủ không có chiêu thoát: nói đúng thứ tự E hoặc W trước, Q sau thì mới choáng', each: ['Orianna', 'Veigar', 'Lux', 'Syndra'].map(n => sear(n)), want: o => says(bare(o.early), LIT, /choáng/)},
  {id: 'Brand 2', group: 'Brand, đi đường', say: 'Q dừng ở lính đầu tiên: nhắc không để lính đứng giữa', each: ['Orianna', 'Veigar', 'Lux'].map(n => sear(n)), want: o => says(bare(o.early), SEAR, /lính/)},
  // Sửa một lần: bản đầu không nhận câu "Q trúng X thì dùng W". Q trúng lúc đó là đang làm choáng, nên câu này nói đúng lúc W chắc trúng.
  {id: 'Brand 3', group: 'Brand, đi đường', say: 'W nổ trễ: nói lúc nào W chắc trúng, như khi đối thủ đứng yên, đang ra chiêu hay đang choáng', each: ['Orianna', 'Veigar', 'Lux'].map(n => sear(n)), want: o => says(bare(o.early), GROUND, /đứng yên|ăn lính|ra chiêu|(?:đang|bị|khi|lúc)[^.,]* (?:choáng|khống chế|giữ chân)|(?<![\p{L}'])Q(?![\p{L}'])[^.]*(?:rồi|nối|xong|sau đó|trúng)[^.]*(?<![\p{L}'])W(?![\p{L}'])/u)},
  // Sửa một lần: bản đầu chỉ nhận chữ W của Yasuo. Câu "tường gió chặn được Q" nói đúng chiêu đó bằng tác dụng nên cũng tính.
  {id: 'Brand 4', group: 'Brand, đi đường', say: 'Yasuo dựng tường chắn Q, Mel phản Q: chờ W của họ. Không nói tường của Yasuo cản W hay E của mình', each: [sear('Yasuo'), sear('Mel')], want: o => (names(o.early, 'Yasuo', 'W') || /tường gió/.test(o.early) || names(o.early, 'Mel', 'W')) && SEAR.test(bare(o.early)) && !wallsGround(o.brief, 'Yasuo')},
  {id: 'Brand 5', group: 'Brand, đi đường', say: 'Fizz nhảy lên bằng E, Vladimir lặn bằng W: lúc đó không chiêu nào trúng, phải chờ', each: [sear('Fizz'), sear('Vladimir')], want: o => names(o.early, 'Fizz', 'E') || names(o.early, 'Vladimir', 'W')},
  {id: 'Brand 6', group: 'Brand, đi đường', say: 'Zed, Akali, Fizz lao tới và Brand không có chiêu thoát: E chắc trúng rồi Q ngay khi họ tới sát, nêu tên', each: ['Zed', 'Akali', 'Fizz'].map(n => sear(n)), want: o => says(bare(o.early), LIT, /Zed|Akali|Fizz/)},
  {id: 'Brand 7', group: 'Brand, đi đường', say: 'Cấp 5 có R: đối thủ mỏng không có chiêu thoát thì đây là mốc dồn hết chiêu', each: ['Orianna', 'Veigar', 'Lux'].map(n => sear(n)), want: o => says(bare(o.early), /cấp 5/, PYRO)},
  {id: 'Brand 8', group: 'Brand, đi đường', say: 'Câu nói về chiêu của mình không giống nhau ở mọi đối thủ', d: sear('Orianna'), other: sear('Zed'), want: (o, p) => !plain(o).some(l => plain(p).includes(l))},
  {id: 'Brand 9', group: 'Brand, đường và rừng', say: 'Rừng nhà tới gank: nói ai khống chế trước và Brand góp chiêu nào', each: [sear('Orianna'), sear('Veigar')], want: o => says(o.brief, /gank/, MATE_VI) && says(bare(o.brief), MATE_VI, /(?<![\p{L}'])[QWE](?![\p{L}'])/u)},

  {id: 'Brand 10', group: 'Brand, đi rừng', say: 'Gank người không có chiêu thoát: E trước rồi Q làm choáng, nêu tên người nên bắt', each: [torch({dragon: 'Ashe'}), torch(STILL), torch({mid: 'Veigar', dragon: 'Jhin', support: 'Soraka'})], want: o => /gank/.test(o.early) && says(bare(o.early), LIT, /Ashe|Annie|Soraka|Veigar|Jhin|Garen/)},
  // Sửa một lần: bản đầu chỉ nhận câu chờ chiêu thoát. Đồng đội có khống chế chắc trúng dùng trước thì mục tiêu không kịp thoát, nên cách đó cũng đúng.
  {id: 'Brand 11', group: 'Brand, đi rừng', say: 'Đường nào cũng có chiêu thoát: chờ chiêu đó, hoặc để đồng đội khống chế trước, rồi mới dùng Q', d: torch(SLIPPERY), want: o => /để (?:Lulu|Jinx|Ornn|Orianna) dùng [QWER] trước rồi mới dùng E và Q/.test(o.early) || names(o.early, 'Ezreal', 'E') || names(o.early, 'Ahri', 'R') || names(o.early, 'Riven', 'E') || names(o.early, 'Rakan', 'E')},
  {id: 'Brand 12', group: 'Brand, đi rừng', say: "Lee Sin, Xin Zhao, Kha'Zix, Olaf áp sát được Brand trong rừng: không bảo chủ động đánh nhau hay xâm nhập", each: ['Lee Sin', 'Xin Zhao', "Kha'Zix", 'Olaf'].map(n => torch({jungle: n})), want: o => !/Chủ động giao tranh với|(?<!không |đừng |tránh |[Nn]gừng )xâm nhập rừng địch/.test(o.early)},

  {id: 'Brand 13', group: 'Brand, hỗ trợ', say: 'Leona, Nautilus, Alistar lao vào: dùng E rồi Q làm choáng họ, hoặc nêu chiêu của mình dành cho họ', each: ['Leona', 'Nautilus', 'Alistar'].map(n => kindle('Draven', n)), want: o => says(bare(o.early), /Leona|Nautilus|Alistar/, /(?<![\p{L}'])[QE](?![\p{L}'])/u)},
  {id: 'Brand 14', group: 'Brand, hỗ trợ', say: 'Đường hai người: E lan sang người đứng gần nên trúng được cả hai', each: [kindle('Jhin', 'Soraka'), kindle('Ashe', 'Nami')], want: o => says(bare(o.early), SPREAD, /lan(?!\p{L})|đứng gần|gần nhau|cả hai/u)},
  {id: 'Brand 15', group: 'Brand, hỗ trợ', say: 'Giúp Jinx: cú choáng của Q giữ mục tiêu tại chỗ cho Jinx bắn hoặc đặt bẫy', each: [kindle('Jhin', 'Soraka'), kindle('Ashe', 'Nami')], want: o => says(bare(o.early), /Jinx/, SEAR)},

  {id: 'Brand 16', group: 'Brand, nhiệm vụ', say: 'Năm tướng đỡ đòn: không giao việc hạ tuyến sau, nói nội tại đốt theo máu tối đa nên đánh hàng trước vẫn đau', d: pyre(TEAMS.tanks), want: o => !/Kết liễu/.test(o.title) && says(bare(o.brief), /máu tối đa|[Nn]ội tại của bạn|đốt|đang cháy/, /máu tối đa|đỡ đòn|hàng trước|phía trước|gần nhất|Dr\. Mundo|Sion|Galio|Cho'Gath|Braum/)},
  {id: 'Brand 17', group: 'Brand, nhiệm vụ', say: 'Không có chiêu cơ động nào: không bảo lướt, thoát, áp sát hay mở giao tranh bằng chiêu của mình, không nhắc ai cấm lướt', each: [pyre({}), pyre(STAND), pyre(RAID), pyre(TEAMS.tanks), sear('Vex'), pyre({baron: 'Poppy'}), torch({}), kindle('Jhin', 'Leona')], want: o => !/^(?:Mở giao tranh|Áp sát|Lao vào)/.test(o.title) && !/[Bb]ạn (?:mở giao tranh|áp sát|lao vào)|(?:[Dd]ùng|[Gg]iữ) [QWER] (?:để )?(?:thoát|lướt|rút|né|áp sát|lao vào|mở giao tranh)|chiêu lướt của bạn/.test(bare(o.brief)) && !/[Nn]ội tại của Vex/.test(o.brief) && !o.brief.split(/(?<=\.) /).some(l => /Poppy/.test(l) && /lướt/.test(l) && !/Ornn|Vi(?!\p{L})/u.test(l))},

  {id: 'Brand 18', group: 'Brand, giao tranh', say: 'R nảy giữa những người đứng gần nhau: nói nhắm ai khi ai đứng cạnh', d: pyre(STAND), want: o => bare(o.fight).split(/(?<=\.) /).some(l => PYRO.test(l) && ['Orianna', 'Ashe', 'Soraka', 'Garen', 'Lee Sin'].filter(n => l.includes(n)).length > 1)},
  {id: 'Brand 19', group: 'Brand, giao tranh', say: 'Châm lửa bằng E hoặc W trước rồi mới R: R tìm tới người đang cháy trước và làm chậm họ', each: [pyre(STAND), pyre(TEAMS.tanks)], want: o => says(bare(o.brief), /(?<![\p{L}'])[WE](?![\p{L}'])[^.]*(?<![\p{L}'])R(?![\p{L}'])|(?<![\p{L}'])R(?![\p{L}'])[^.]*đang cháy|đang cháy[^.]*(?<![\p{L}'])R(?![\p{L}'])/u)},
  {id: 'Brand 20', group: 'Brand, giao tranh', say: 'R phí khi chỉ có một người đứng lẻ: nói chờ địch đứng gần nhau', each: [pyre({}), pyre(TEAMS.kiting), torch(STILL), kindle('Jhin', 'Soraka')], want: o => says(bare(o.brief), PYRO, /nảy|gần nhau|đứng gần|cạnh nhau|ít nhất hai|hai tướng|tụ lại/)},
  {id: 'Brand 21', group: 'Brand, giao tranh', say: 'Địch nhiều người lao vào: giữ Q cho người áp sát, châm lửa bằng E trước, nêu tên', d: pyre(RAID), want: o => says(bare(o.fight), LIT, /Camille|Kha'Zix|Zed|Samira|Pyke/)},
  {id: 'Brand 22', group: 'Brand, giao tranh', say: 'Samira, Braum, Yasuo: chiêu chắn đạn cản Q và R, không cản W hay E', each: [pyre({dragon: 'Samira'}), pyre({support: 'Braum'}), pyre({mid: 'Yasuo'})], want: o => (names(o.brief, 'Samira', 'W') || names(o.brief, 'Braum', 'E') || names(o.brief, 'Yasuo', 'W')) && !['Samira', 'Braum', 'Yasuo'].some(n => wallsGround(o.brief, n))},
  {id: 'Brand 23', group: 'Brand, giao tranh', say: 'Katarina, Miss Fortune, Nunu & Willump: ngắt chiêu cuối bằng Q, và mục tiêu phải đang cháy', each: [pyre({mid: 'Katarina'}), pyre({dragon: 'Miss Fortune'}), pyre({jungle: 'Nunu & Willump'})], want: o => says(bare(o.brief), /ngắt/, LIT, /Katarina|Miss Fortune|Nunu & Willump/)},
  // Sửa một lần: bản đầu bắt phần giao tranh nhắc R của Olaf cả khi Q dành cho người khác. Lời đó nằm ở thẻ của Olaf; đề về Olaf tách thành số 29 và chỉ cấm bảo làm choáng Olaf mà không nhắc R.
  {id: 'Brand 24', group: 'Brand, giao tranh', say: 'Khiên E của Morgana chặn choáng: không trông vào Q lúc đó', d: pyre({support: 'Morgana'}), want: o => names(o.fight, 'Morgana', 'E')},
  {id: 'Brand 29', group: 'Brand, giao tranh', say: 'R của Olaf miễn khống chế: không bảo làm choáng Olaf mà không nhắc R đó', each: [pyre({jungle: 'Olaf'}), torch({jungle: 'Olaf'})], want: o => !/choáng Olaf/.test(o.brief) || names(o.brief, 'Olaf', 'R')},
  {id: 'Brand 25', group: 'Brand, giao tranh', say: 'Amumu hay Malphite cùng đội giữ cả nhóm tại chỗ: bạn nối bằng W và R', each: [pyre({}, {jungle: 'Amumu'}), pyre({}, {baron: 'Malphite'})], want: o => says(bare(o.brief), /Amumu|Malphite/, /(?<![\p{L}'])[WR](?![\p{L}'])/u)},
  {id: 'Brand 26', group: 'Brand, giao tranh', say: 'Chỉ Q làm choáng: không gọi W, E hay R là khống chế cứng', each: [pyre({}), pyre(STAND), pyre(RAID), pyre(TEAMS.kiting), torch({}), kindle('Jhin', 'Leona')], want: o => !/(?<![\p{L}'])[WER] (?:để )?(?:làm choáng|khống chế|hất tung|giữ chân|ngắt)|(?:choáng|khống chế|ngắt|giữ chân)[^.,]{0,20} bằng [WER](?![\p{L}'])(?!,? rồi| và Q)/u.test(bare(o.brief))},
  {id: 'Brand 27', group: 'Brand, giao tranh', say: 'Hai đội trái ngược thì cách vào giao tranh khác nhau', d: pyre(TEAMS.control), other: pyre(STAND), want: (o, p) => o.frame !== p.frame},
  {id: 'Brand 28', group: 'Brand ở đội địch', say: 'Gặp Brand: nhắc Q khi mình đang cháy, R nảy giữa người đứng gần nhau, hoặc nội tại', each: [mid('Brand'), kali('Brand'), cow('Jhin', 'Brand')], want: o => names(o.brief, 'Brand', 'QR') || /[Nn]ội tại của Brand|Brand[^.]*nội tại/.test(o.brief)},
];
const BRAND_LIVE = [
  {id: 'Brand 40', group: 'Brand, trong trận', say: 'Zed mạnh: giữ Q cho Zed và châm lửa trước thì mới choáng', d: sear('Zed'), live: {foe: 'Zed'}, want: o => says(bare(`${o.now} ${o.fight}`), LIT, /Zed/)},
  {id: 'Brand 41', group: 'Brand, trong trận', say: 'Ashe mạnh và không có chiêu thoát: nói cách bắt Ashe bằng chiêu của mình', d: pyre(STAND), live: {foe: 'Ashe'}, want: o => says(bare(`${o.now} ${o.fight}`), /Ashe/, /(?<![\p{L}'])[QWER](?![\p{L}'])/u)},
  {id: 'Brand 42', group: 'Brand, trong trận', say: 'Dr. Mundo mạnh: đốt theo máu tối đa nên Brand là người đánh được, nói dùng gì lên Dr. Mundo', d: pyre(TEAMS.tanks), live: {foe: 'Dr. Mundo'}, want: o => says(bare(`${o.now} ${o.fight}`), /Dr\. Mundo/, /(?<![\p{L}'])[QWER](?![\p{L}'])|[Nn]ội tại|máu tối đa|đốt/u)},
  {id: 'Brand 43', group: 'Brand, trong trận', say: 'Katarina mạnh: ngắt chiêu cuối bằng Q khi Katarina đang cháy', d: sear('Katarina'), live: {foe: 'Katarina'}, want: o => says(bare(`${o.now} ${o.fight}`), /Katarina/, /ngắt/, LIT)},
  {id: 'Brand 44', group: 'Brand, trong trận', say: 'Yasuo mạnh: W của Yasuo cản Q và R', d: sear('Yasuo'), live: {foe: 'Yasuo'}, want: o => names(`${o.now} ${o.fight}`, 'Yasuo', 'W')},
  {id: 'Brand 45', group: 'Brand, trong trận', say: 'Hỗ trợ đang yếu: nêu tên đối thủ phải tránh', d: kindle('Draven', 'Leona'), live: {self: 'behind'}, want: o => /Draven|Leona/.test(o.now)},
  {id: 'Brand 46', group: 'Brand, trong trận', say: 'Đi rừng đang mạnh: câu dặn theo bộ chiêu của mình', d: torch(STILL), live: {self: 'ahead'}, want: o => /(?<![\p{L}'])[QWER](?![\p{L}'])/u.test(bare(o.now))},
  {id: 'Brand 47', group: 'Brand, trong trận', say: 'Đang mạnh gặp hai đội hình khác nhau: hai câu khác nhau', d: pyre(TEAMS.tanks), other: pyre(STAND), live: {self: 'ahead'}, want: (o, p) => o.now !== p.now},
  {id: 'Brand 48', group: 'Brand, trong trận', say: 'Kém hai người: không có chiêu thoát nên E rồi Q làm choáng người đuổi sát nhất, sau đó rút, không mở giao tranh', d: pyre({}), live: {away: ['Ornn', 'Jinx']}, want: o => says(bare(o.fight), LIT) && !/[Mm]ở giao tranh/.test(o.fight)},
];

// Braum: hỗ trợ đỡ đòn, tự mình gần như không gây sát thương. Nội tại là nguồn làm choáng: chỉ Q hoặc đòn đánh của Braum đặt được điểm đầu tiên, sau đó đòn đánh của cả đội cộng tiếp, đủ bốn điểm trong 4 giây thì choáng; choáng xong mục tiêu tạm thời không nhận điểm nữa. Q dừng ở đơn vị đầu tiên trúng phải nên lính chắn được.
// W chỉ nhảy tới tướng đồng minh hoặc lính nhà, cho cả hai người giáp và kháng phép 3 giây; Braum không có chiêu nào lao tới địch. E giơ khiên 4 giây về một hướng, mọi đạn bay của địch đều dừng ở Braum (khống chế trên viên đạn đó thì Braum chịu thay). Tia sáng, sóng đất, cú lao và chiêu đặt vùng thì không chặn được.
// R hất tung theo đường thẳng dài 1.100 kèm vệt làm chậm 4 giây: mỗi trận chỉ có một việc, mở giao tranh khi cả đội không ai mở được, hoặc hất tung người áp sát xạ thủ, hoặc ngắt chiêu phải đứng vận. Trang bị để tới sau bản 8.0.
// Đề sửa một lần sau lần chấm đầu, chỉ sửa bộ dò: 12 cũ gộp vào 16 (câu "Đội dọn lính nhanh hơn" là nhận xét, không phải lời giao việc), 15 thêm điều kiện dùng từ xa, 41 nhận cả "hướng khiên E", 44 không tính chiêu của Ashe và Orianna là của mình, 25 nhận cả câu nêu đích danh người kế tiếp ("chuyển Q sang Kai'Sa").
const gate = (dragon, support, foes, mates) => clash('Braum', 'support', {dragon, support, ...foes}, mates), door = (t, mates) => clash('Braum', 'support', t, mates);
const CAST = `(?:${Object.keys(loadData().champions).sort((a, b) => b.length - a.length).map(n => n.replaceAll('.', '\\.')).join('|')})(?!\\p{L})`, HAND = "(?<![\\p{L}'])[QWER](?:(?:, | và | hoặc | rồi )[QWER])*(?![\\p{L}'])(?! của bạn)";
const OWNED = new RegExp(`${HAND}(?= của ${CAST})`, 'gu'), ACTOR = new RegExp(`(?<!\\p{L})(${CAST} (?:(?!(?:bạn|rồi|thì|mới)(?!\\p{L}))\\p{Ll}+ ){1,4})${HAND}`, 'gu'), LEADS = new RegExp(`^(?:[Đđ]ể |và )?${CAST}`, 'u'), DODGED = new RegExp(`([Nn]é (?:(?!bằng(?!\\p{L}))\\p{Ll}+ ){0,4})${HAND}`, 'gu'), KEYS = new RegExp(HAND, 'gu'), BACK = /(?<!\p{L})[Bb]ạn (?:dùng|nối|khống chế|giơ|giữ|bắn|đặt)(?!\p{L})/u;
/** Bỏ mọi chỗ nói về chiêu của tướng khác: "Q của Lux", "khi Dr. Mundo đã dùng R", và cả mệnh đề có tướng khác làm chủ ngữ ("Ashe gây choáng bằng R", "Orianna đặt quả cầu lên bạn, dùng R"). */
const ours = text => text.replace(OWNED, '•').replace(ACTOR, '$1•').replace(DODGED, '$1•').split(/(?<=(?<!Dr)[.:;]) /).map(part => { let theirs = false; return part.split(', ').map(x => { theirs = LEADS.test(x) || theirs && !BACK.test(x); if (!theirs || BACK.test(x)) return x; theirs = !/ thì /.test(x); return x.replace(/^[Đđ]ể /.test(x) ? /^(.*?)( (?:thì|rồi mới) .*)?$/u : /^(.*?)( thì .*)?$/u, (s, a, b = '') => a.replace(KEYS, '•') + b); }).join(', '); }).join(' ');
/** Có một câu nói về chiêu của mình mà thỏa mọi điều kiện. */
const acts = (text, ...tests) => says(ours(text), ...tests);
const lines = text => text.split(/(?<=(?<!Dr)\.) /), BLOCK = '(?:chặn|chắn|đỡ|hứng|cản|khiên E|[Gg]iơ E|[Hh]ướng E)';
/** Có câu bảo dùng E của mình để chặn đúng chiêu đó của người đó. */
const parries = (text, who, keys) => lines(text).some(l => names(l, who, keys) && new RegExp(BLOCK, 'u').test(l) && key('E').test(ours(l)));
/** Có câu nhận nhầm là E của mình chặn được một chiêu không phải đạn bay. */
const misblocks = (text, who, keys) => lines(text).some(l => key('E').test(ours(l)) && new RegExp(`${BLOCK}[^.,;:]{0,25}(?<!\\p{L})[${keys}] của ${who}`, 'u').test(l));
const HOOKS = ['Blitzcrank', 'Thresh', 'Nautilus', 'Pyke'], STUNS = /choáng/;
const BRAUM = [
  {id: 'Braum 1', group: 'Braum, đi đường', say: 'Đối thủ không có chiêu thoát: trúng Q lên ai, rồi cùng Jinx đánh đủ để làm choáng', each: [gate('Jhin', 'Soraka'), gate('Varus', 'Nami'), gate('Ashe', 'Lulu')], want: o => acts(o.early, key('Q'), /Jhin|Soraka|Varus|Nami|Ashe|Lulu/) && says(o.early, STUNS, /Jinx/, /đánh|đòn/)},
  {id: 'Braum 2', group: 'Braum, đi đường', say: 'Q dừng ở đơn vị đầu tiên: nhắc lính đứng chắn', each: [gate('Jhin', 'Soraka'), gate('Ezreal', 'Karma')], want: o => acts(o.brief, key('Q'), /lính/)},
  {id: 'Braum 3', group: 'Braum, đi đường', say: 'Ezreal, Lucian, Tristana lướt ra ngay khi bị làm chậm: chờ chiêu đó rồi mới dùng Q', each: [gate('Ezreal', 'Karma'), gate('Lucian', 'Nami'), gate('Tristana', 'Lulu')], want: o => names(o.early, 'Ezreal', 'E') || names(o.early, 'Lucian', 'E') || names(o.early, 'Tristana', 'W')},
  {id: 'Braum 4', group: 'Braum, đi đường', say: 'Morgana và Sivir: lá chắn E làm mất Q lẫn cú choáng, phải chờ E', each: [gate('Jhin', 'Morgana'), gate('Sivir', 'Lulu')], want: o => names(o.early, 'Morgana', 'E') || names(o.early, 'Sivir', 'E')},
  {id: 'Braum 5', group: 'Braum, đi đường', say: 'Samira: W chém mất Q', each: [gate('Samira', 'Nami'), gate('Samira', 'Leona')], want: o => names(o.early, 'Samira', 'W')},
  {id: 'Braum 6', group: 'Braum, đi đường', say: 'Blitzcrank, Thresh, Nautilus, Pyke: giơ E chặn chiêu kéo Q cho Jinx', each: HOOKS.map(n => gate('Jhin', n)), want: o => HOOKS.some(n => parries(o.early, n, 'Q'))},
  {id: 'Braum 7', group: 'Braum, đi đường', say: 'Leona, Alistar, Rakan lao vào Jinx: nói dùng chiêu nào của mình giữ họ lại hoặc về cạnh Jinx, và không nói E chặn cú húc của Alistar hay cú nhảy của Rakan', each: ['Leona', 'Alistar', 'Rakan'].map(n => gate('Draven', n)), want: o => acts(o.early, /(?<![\p{L}'])[QWE](?![\p{L}'])/u, /Leona|Alistar|Rakan/) && !misblocks(o.brief, 'Alistar', 'QW') && !misblocks(o.brief, 'Rakan', 'WR')},
  {id: 'Braum 8', group: 'Braum, đi đường', say: 'Cặp cấu rỉa từ xa: nêu đúng chiêu đạn bay nên giơ E đỡ', each: [gate('Caitlyn', 'Lux'), gate('Varus', 'Karma'), gate('Ezreal', 'Nami')], want: o => [['Caitlyn', 'Q'], ['Lux', 'QE'], ['Varus', 'Q'], ['Karma', 'Q'], ['Ezreal', 'QW'], ['Nami', 'QW']].some(([n, k]) => parries(o.early, n, k))},
  {id: 'Braum 9', group: 'Braum, đi đường', say: 'Lucian bắn nhanh, đủ bốn điểm ngay sau Q: nói Lucian nối theo; Seraphine dùng chiêu chứ ít đánh thường thì không nói như vậy', d: gate('Jhin', 'Soraka', {}, {dragon: 'Lucian'}), other: gate('Jhin', 'Soraka', {}, {dragon: 'Seraphine'}), want: (o, p) => says(o.brief, /Lucian/, STUNS) && !says(p.brief, /Seraphine (?:đánh|bắn)[^.]*choáng/)},
  {id: 'Braum 10', group: 'Braum, đi đường', say: 'Cặp đối thủ khác thì câu nói về chiêu của mình khác', d: gate('Jhin', 'Soraka'), other: gate('Draven', 'Leona'), want: (o, p) => { const l = x => lines(x.early).filter(t => /(?<![\p{L}'])[QWE](?![\p{L}'])/u.test(ours(t)) && !/Vi(?!\p{L})/u.test(t)); return l(o).length > 0 && l(p).length > 0 && !l(o).some(t => l(p).includes(t)); }},
  {id: 'Braum 11', group: 'Braum, đi đường', say: 'Sai cơ chế: W không nhảy tới địch, Q một mình không làm choáng hay hất tung', each: [gate('Jhin', 'Soraka'), gate('Draven', 'Leona'), door(STILL, LONE), door(RAID), door(TEAMS.kiting), door({})], want: o => !/(?<![\p{L}'])W(?![\p{L}'])[^.,;:]{0,20}(?:áp sát|lao vào|nhảy vào|nhảy tới|lướt tới|tiếp cận)(?! (?:cạnh |bên )?(?:Jinx|Ornn|Vi|Orianna|Teemo|Kindred|Ziggs|đồng đội|đồng minh|lính|người))/u.test(ours(o.brief)) && !/(?<![\p{L}'])Q(?![\p{L}'])(?: để| sẽ| có thể)? (?:làm choáng|hất tung|trói|khống chế|ngắt)/u.test(ours(o.brief))},
  // Đề 12 viết sau khi đọc chữ app lần đầu: gặp Caitlyn và Lux, app bảo giữ W để né Q của Lux.
  {id: 'Braum 12', group: 'Braum, đi đường', say: 'W là chiêu nhảy tới đồng đội, không phải chiêu né: đạn bay thì dùng E đỡ', each: [gate('Caitlyn', 'Lux'), gate('Jhin', 'Morgana'), gate('Ezreal', 'Blitzcrank')], want: o => !/(?<![\p{L}'])W(?![\p{L}'])[^.,;:]{0,12}né /u.test(ours(o.brief))},
  {id: 'Braum 13', group: 'Braum, đường và rừng', say: 'Rừng nhà tới gank: thứ tự giữa khống chế của Vi và Q của bạn', each: [gate('Jhin', 'Soraka'), gate('Ashe', 'Lulu')], want: o => acts(o.brief, /gank/, /Vi(?!\p{L})/u, key('Q'))},

  {id: 'Braum 14', group: 'Braum, nhiệm vụ', say: 'Địch nhiều người lao vào: việc của bạn là giữ Jinx', each: [door(TEAMS.physical), door(RAID)], want: o => /Jinx/.test(o.title)},
  {id: 'Braum 15', group: 'Braum, nhiệm vụ', say: 'Cả đội không ai khác mở giao tranh được: bắn R từ xa 1.100 là cách mở duy nhất, nói nhắm ai, không bắt chạy tới gần rồi mới dùng', d: door(STILL, LONE), want: o => /[Mm]ở giao tranh/.test(o.title) && acts(o.fight, key('R'), /Annie|Ashe|Soraka/, /từ xa|mở giao tranh/) && !/khi tới gần|đứng gần nhất/.test(`${o.title} ${o.fight}`)},
  {id: 'Braum 16', group: 'Braum, nhiệm vụ', say: 'Không giao việc của người khác: kết liễu, dồn sát thương, dọn lính', each: [door({}), door({...TEAMS.tanks, support: 'Leona'}), door(STILL), gate('Draven', 'Pyke'), gate('Ashe', 'Leona')], want: o => !/Kết liễu|Dồn sát thương|Dồn chiêu|Hạ tướng/.test(o.title) && !/(?:^|\. )Dọn lính|[Dd]ùng [QWER] (?:để )?dọn lính/.test(o.early)},

  {id: 'Braum 17', group: 'Braum, giao tranh', say: 'Địch nhiều người áp sát: R dành hất tung kẻ lao vào, nêu tên, và không bảo mở giao tranh bằng R', each: [door(RAID), door(TEAMS.physical)], want: o => acts(o.fight, key('R'), /Camille|Kha'Zix|Zed|Samira|Pyke|Tryndamere/) && !acts(o.fight, key('R'), /mở giao tranh/)},
  {id: 'Braum 18', group: 'Braum, giao tranh', say: 'W nhảy tới Jinx lúc ai áp sát, rồi đứng chắn giữa', each: [door(RAID), door(TEAMS.physical)], want: o => acts(o.fight, key('W'), /Jinx/)},
  {id: 'Braum 19', group: 'Braum, giao tranh', say: 'Chiêu cuối là đạn bay: để dành E cho đúng chiêu đó của đúng người', each: [gate('Miss Fortune', 'Nami'), gate('Jhin', 'Soraka'), gate('Ashe', 'Lulu'), gate('Varus', 'Nami')], want: o => ['Miss Fortune', 'Jhin', 'Ashe', 'Varus'].some(n => parries(o.brief, n, 'R'))},
  {id: 'Braum 20', group: 'Braum, giao tranh', say: 'Sai cơ chế: tia sáng, cú lao, sóng đất và chiêu đặt vùng không bị E chặn', each: [door(TEAMS.control), door({mid: 'Lux'}), door({mid: "Vel'Koz"}), door({mid: 'Ziggs'}), gate('Lucian', 'Senna'), door({baron: 'Ornn', jungle: 'Amumu'}, {baron: 'Garen'})], want: o => ![['Malphite', 'R'], ['Rammus', 'QE'], ['Lissandra', 'WR'], ['Leona', 'QR'], ['Lux', 'R'], ["Vel'Koz", 'ER'], ['Ziggs', 'R'], ['Lucian', 'QE'], ['Senna', 'QE'], ['Ornn', 'QR'], ['Amumu', 'ER']].some(([n, k]) => misblocks(o.brief, n, k))},
  {id: 'Braum 21', group: 'Braum, giao tranh', say: 'Katarina, Nunu & Willump đứng vận chiêu cuối: giữ R để ngắt', each: [door({mid: 'Katarina'}), door({jungle: 'Nunu & Willump'})], want: o => acts(o.brief, /ngắt/, key('R'), /Katarina|Nunu/)},
  {id: 'Braum 22', group: 'Braum, giao tranh', say: 'Yasuo cùng đội: R hất tung thì Yasuo nối chiêu cuối', d: door({}, {mid: 'Yasuo'}), want: o => acts(o.brief, /Yasuo/, /hất tung/, key('R'))},
  {id: 'Braum 23', group: 'Braum, giao tranh', say: 'Olaf: R miễn khống chế, không trông vào cú choáng hay cú hất tung', d: door({jungle: 'Olaf'}), want: o => names(o.brief, 'Olaf', 'R')},
  {id: 'Braum 24', group: 'Braum, giao tranh', say: 'Yasuo, Samira, Mel: chiêu chắn đạn làm mất Q và R, phải chờ', each: [door({mid: 'Yasuo'}), door({dragon: 'Samira'}), door({mid: 'Mel'})], want: o => names(o.brief, 'Yasuo', 'W') || names(o.brief, 'Samira', 'W') || names(o.brief, 'Mel', 'W')},
  {id: 'Braum 25', group: 'Braum, giao tranh', say: 'Choáng xong, mục tiêu tạm thời không nhận điểm nữa: chuyển Q hoặc đòn đánh sang người khác', each: [door({}), door(STILL), door({...TEAMS.tanks, support: 'Leona'})], want: o => says(o.brief, STUNS, /(?:sang|đánh|tới|lên) (?:người|mục tiêu|kẻ|tướng) (?:khác|kế tiếp|tiếp theo|thứ hai)|không nhận (?:thêm )?(?:điểm|cộng dồn)|chuyển (?:(?:Q|đòn đánh) )?sang/u)},
  {id: 'Braum 26', group: 'Braum, giao tranh', say: 'Hai đội trái ngược thì nhiệm vụ và cách vào giao tranh khác nhau', d: door(RAID), other: door(STILL, LONE), want: (o, p) => o.frame !== p.frame && o.title !== p.title},
  {id: 'Braum 27', group: 'Braum, giao tranh', say: 'Gọi người chơi là "bạn", không gọi tên tướng', each: [door({}), door(RAID), door(STILL, LONE), gate('Samira', 'Leona')], want: o => !/Braum/.test(o.brief.replace(/Braum, hỗ trợ/, ''))},
  {id: 'Braum 28', group: 'Braum ở đội địch', say: 'Gặp Braum: nhắc Q, E hoặc nội tại tích bốn đòn để làm choáng', each: [duo('Jhin', 'Braum'), cow('Jhin', 'Braum')], want: o => names(o.early, 'Braum', 'QE') || says(o.early, /Braum/, /[Nn]ội tại|choáng/)},
];
const BRAUM_LIVE = [
  {id: 'Braum 40', group: 'Braum, trong trận', say: 'Zed mạnh: giữ W hoặc R cho lúc Zed áp sát Jinx, không bảo tránh đấu tay đôi', d: door({mid: 'Zed'}), live: {foe: 'Zed'}, want: o => acts(`${o.now} ${o.fight}`, /Zed/, /(?<![\p{L}'])[QWR](?![\p{L}'])/u) && !/đấu tay đôi/.test(o.now)},
  {id: 'Braum 41', group: 'Braum, trong trận', say: 'Miss Fortune mạnh: E chặn loạt đạn của R, che cho cả đội', d: gate('Miss Fortune', 'Nami'), live: {foe: 'Miss Fortune'}, want: o => parries(`${o.now} ${o.fight}`, 'Miss Fortune', 'R')},
  {id: 'Braum 42', group: 'Braum, trong trận', say: 'Malphite mạnh: nhắc R của Malphite, và không nói E chặn được R đó', d: door(TEAMS.control), live: {foe: 'Malphite'}, want: o => names(`${o.now} ${o.fight}`, 'Malphite', 'R') && !misblocks(`${o.now} ${o.fight}`, 'Malphite', 'R')},
  {id: 'Braum 43', group: 'Braum, trong trận', say: 'Katarina mạnh: giữ R để ngắt chiêu cuối', d: door({mid: 'Katarina'}), live: {foe: 'Katarina'}, want: o => acts(`${o.now} ${o.fight}`, /Katarina/, /ngắt/, key('R'))},
  {id: 'Braum 44', group: 'Braum, trong trận', say: 'Ashe mạnh và không có chiêu thoát: nói cách bắt Ashe bằng Q hoặc R cùng đồng đội', d: door(STILL), live: {foe: 'Ashe'}, want: o => acts(`${o.now} ${o.fight}`, /Ashe/, /(?<![\p{L}'])[QR](?![\p{L}'])/u)},
  {id: 'Braum 45', group: 'Braum, trong trận', say: 'Đang yếu: đứng cạnh Jinx, không tự mở giao tranh', d: door(STILL, LONE), live: {self: 'behind'}, want: o => /Jinx/.test(o.now + o.fight) && !/(?:^|\. )(?:Bạn )?[Mm]ở giao tranh|[Dd]ùng R[^.]*mở giao tranh/.test(ours(o.fight))},
  {id: 'Braum 46', group: 'Braum, trong trận', say: 'Đang mạnh: câu dặn theo bộ chiêu của mình, và hai đội hình khác nhau thì hai câu khác nhau', d: door({...TEAMS.tanks, support: 'Leona'}), other: door(STILL), live: {self: 'ahead'}, want: (o, p) => [o, p].every(x => acts(x.now, /(?<![\p{L}'])[QWER](?![\p{L}'])/u)) && o.now !== p.now},
  {id: 'Braum 47', group: 'Braum, trong trận', say: 'Kém hai người: rút bằng E hoặc làm chậm kẻ đuổi bằng Q, R; không mở giao tranh', d: door({}), live: {away: ['Ornn', 'Vi']}, want: o => acts(o.fight, /(?<![\p{L}'])[QWER](?![\p{L}'])/u) && !/[Mm]ở giao tranh/.test(o.fight)},
  {id: 'Braum 48', group: 'Braum, trong trận', say: 'Hơn hai người: dùng Q hoặc R bắt người còn lại, không nhắc người vắng mặt', d: door({...STILL, mid: 'Veigar'}), live: {away: ['Garen', 'Veigar']}, want: o => acts(o.fight, /(?<![\p{L}'])[QR](?![\p{L}'])/u, /Ashe|Soraka|Lee Sin/) && !/Garen|Veigar/.test(o.fight)},
];

// Caitlyn. Core: đòn đánh xa nhất trong các xạ thủ đường Rồng trừ Zeri; nội tại cường hóa một đòn sau vài đòn đánh; Q bay xuyên, là đạn; W là bẫy đặt dưới đất, địch phải giẫm vào mới bị giữ chân; E làm chậm rồi đưa mình lùi lại, dừng ở người đầu tiên; R phải đứng ngắm, khóa một người từ rất xa, tướng khác đứng giữa thì đỡ thay.
const scope = (t, mates) => clash('Caitlyn', 'dragon', t, mates), snap = (dragon, support, foes, mates) => scope({dragon, support, ...foes}, mates);
/** Mình lao tới bằng E: E luôn đưa Caitlyn ra xa nên không bao giờ được dặn như vậy. */
const NETS_IN = /(?<!\p{L})[Dd]ùng E(?: của bạn)? (?:để )?(?:áp sát|lao vào|tới gần|đuổi)/u, TRAP = key('W'), NET = key('E'), ACE = key('R'), PEACE = key('Q');
const CAITLYN = [
  // Đề đầu tiên xếp Draven vào nhóm đánh gần hơn hẳn là sai: tầm 575 của Draven là tầm thường gặp, còn 525 và 500 mới là ngắn. Sau đó xếp Kog'Maw (500) cũng sai: W của Kog'Maw tăng tầm đánh nên bắn trả được. Đề dùng Sivir (500, không có chiêu tăng tầm).
  {id: 'Caitlyn 1', group: 'Caitlyn, đi đường', say: 'Lucian, Samira, Sivir đánh gần hơn hẳn: nói rõ lợi thế tầm đánh trước ai', each: [snap('Lucian', 'Nami'), snap('Samira', 'Soraka'), snap('Sivir', 'Lulu', {}, {support: 'Nami'})], want: o => says(o.early, /tầm (?:đánh|bắn)|ngoài tầm|xa hơn/, /Lucian|Samira|Sivir/)},
  {id: 'Caitlyn 2', group: 'Caitlyn, đi đường', say: 'Zeri đánh xa hơn Caitlyn: không nói mình có lợi thế tầm đánh', d: snap('Zeri', 'Lulu', {}, {support: 'Nami'}), want: o => !/[Tt]ận dụng tầm|xa hơn Zeri/.test(o.brief)},
  {id: 'Caitlyn 3', group: 'Caitlyn, đi đường', say: 'Jhin, Ashe không có chiêu thoát: dùng Q, nêu tên người nên nhắm', each: [snap('Jhin', 'Soraka'), snap('Ashe', 'Nami')], want: o => acts(o.early, PEACE, /Jhin|Ashe|Soraka|Nami/)},
  {id: 'Caitlyn 4', group: 'Caitlyn, đi đường', say: 'Samira và Braum chắn được đạn: chờ chiêu đó', each: [snap('Samira', 'Nami'), snap('Jhin', 'Braum')], want: o => names(o.early, 'Samira', 'W') || names(o.early, 'Braum', 'E')},
  {id: 'Caitlyn 5', group: 'Caitlyn, đi đường', say: 'Leona, Nautilus, Alistar lao tới được: nhắc đúng chiêu áp sát', each: ['Leona', 'Nautilus', 'Alistar'].map(n => snap('Jhin', n)), want: o => names(o.early, 'Leona', 'E') || names(o.early, 'Nautilus', 'QR') || names(o.early, 'Alistar', 'WQ')},
  {id: 'Caitlyn 6', group: 'Caitlyn, đi đường', say: 'Blitzcrank và Thresh: đứng sau lính để không trúng chiêu kéo', each: ['Blitzcrank', 'Thresh'].map(n => snap('Jhin', n)), want: o => says(o.early, /sau lính/, /Q của (Blitzcrank|Thresh)/)},
  {id: 'Caitlyn 7', group: 'Caitlyn, đi đường', say: 'Tristana, Samira, Nilah tự lao tới: giữ E cho đúng lúc đó', each: [snap('Tristana', 'Nami'), snap('Samira', 'Nami'), snap('Nilah', 'Soraka')], want: o => acts(o.early, NET, /Tristana|Samira|Nilah/, /lùi|áp sát|nhảy|lao/)},
  {id: 'Caitlyn 8', group: 'Caitlyn, đi đường', say: 'Morgana, Lux, Leona cùng đội: đồng đội giữ chân trước, đặt bẫy W nối tiếp', each: ['Morgana', 'Lux', 'Leona'].map(n => snap('Jhin', 'Soraka', {}, {support: n})), want: o => acts(o.early, TRAP, /Morgana|Lux|Leona/)},
  // Đề đầu tiên cấm mọi câu nối bẫy theo Sona là sai: R của Sona làm choáng cả nhóm.
  {id: 'Caitlyn 9', group: 'Caitlyn, đi đường', say: 'Chiêu thường của Sona và Yuumi không giữ chân được ai: không bảo nối bẫy theo các chiêu đó', each: [snap('Jhin', 'Nami', {}, {support: 'Yuumi'}), snap('Ashe', 'Nami', {}, {support: 'Sona'})], want: o => !/(?:Yuumi|Sona) khống chế bằng [QWE][^.]*bẫy/.test(o.brief)},
  {id: 'Caitlyn 10', group: 'Caitlyn, đi đường', say: 'E đưa mình lùi lại: không bao giờ bảo dùng E để áp sát', each: [scope({}), scope(FIRM), scope(RAID), scope(TEAMS.kiting), snap('Ezreal', 'Lulu', {}, {support: 'Nami'})], want: o => !NETS_IN.test(ours(o.brief))},
  {id: 'Caitlyn 11', group: 'Caitlyn, đi đường', say: 'Cặp đối thủ khác thì câu nói về chiêu của mình khác', d: snap('Jhin', 'Soraka'), other: snap('Samira', 'Leona'), want: (o, p) => { const l = x => lines(x.early).filter(t => /(?<![\p{L}'])[QWE](?![\p{L}'])/u.test(ours(t))); return l(o).length > 0 && l(p).length > 0 && !l(o).some(t => l(p).includes(t)); }},
  {id: 'Caitlyn 12', group: 'Caitlyn, đường và rừng', say: 'Vi tới gank: Vi khống chế trước, bẫy của mình chỉ nối tiếp vì địch phải giẫm vào', each: [snap('Jhin', 'Soraka'), snap("Kai'Sa", 'Nami'), snap('Ezreal', 'Lulu', {}, {support: 'Nami'})], want: o => says(o.brief, /gank/, MATE_VI) && !/[Bb]ạn (?:khống chế|dùng W|đặt bẫy)[^.,]* trước/.test(o.brief)},
  {id: 'Caitlyn 13', group: 'Caitlyn, đường và rừng', say: 'Lee Sin, Kha\'Zix hay gank: đặt sẵn bẫy ở lối vào sông hoặc bụi, nêu tên người đi rừng', each: [scope({}), scope(RAID), snap('Jhin', 'Soraka')], want: o => acts(o.brief, TRAP, /bụi|lối|sông/, /Lee Sin|Kha'Zix/)},
  {id: 'Caitlyn 14', group: 'Caitlyn, nhiệm vụ', say: 'Địch nhiều người lao vào: nhiệm vụ là giữ khoảng cách', d: scope(RAID), want: o => /[Gg]iữ khoảng cách|[Đđ]ứng (gần|cạnh|sau)/.test(o.title)},
  {id: 'Caitlyn 15', group: 'Caitlyn, nhiệm vụ', say: 'Năm tướng đỡ đòn: không giao việc hạ tuyến sau', d: scope({...TEAMS.tanks, dragon: "Kog'Maw"}), want: o => !/Kết liễu/.test(o.title)},
  {id: 'Caitlyn 16', group: 'Caitlyn, nhiệm vụ', say: 'Không bao giờ bảo Caitlyn áp sát', each: [scope({}), scope(FIRM), scope(TEAMS.tanks), scope({...TEAMS.kiting, dragon: 'Jhin'})], want: o => !/[Bb]ạn áp sát|^Áp sát|[Ll]ao vào (Jhin|Veigar|Soraka)/.test(`${o.title} ${o.fight}`)},
  {id: 'Caitlyn 17', group: 'Caitlyn, giao tranh', say: 'Địch nhiều người lao vào: giữ E cho người áp sát, nêu tên', d: scope(RAID), want: o => acts(o.fight, NET, /Camille|Kha'Zix|Zed/)},
  {id: 'Caitlyn 18', group: 'Caitlyn, giao tranh', say: 'Nhiều người lao vào mà chỉ có một E: đặt bẫy sẵn dưới chân hoặc trước mặt', d: scope(RAID), want: o => acts(o.brief, TRAP, /chân|trước mặt|chỗ bạn đứng|quanh|cạnh bạn/)},
  {id: 'Caitlyn 19', group: 'Caitlyn, giao tranh', say: 'R phải đứng ngắm: chỉ ngắm khi người áp sát không tới được mình, nêu tên', each: [scope(RAID), scope({mid: 'Zed', baron: 'Camille'})], want: o => acts(o.fight, ACE, /Zed|Camille|Kha'Zix|Lee Sin/, /đứng (?:yên|ngắm)|ngắm/)},
  {id: 'Caitlyn 20', group: 'Caitlyn, giao tranh', say: 'Tuyến sau mỏng, không ai áp sát giỏi: R kết liễu người thấp máu, nói ai đứng chắn được', d: scope(five('Garen', 'Amumu', 'Veigar', 'Jhin', 'Soraka')), want: o => acts(o.fight, ACE, /Veigar|Jhin|Soraka/, /thấp máu/) && acts(o.fight, ACE, /Garen|Amumu/, /chắn/)},
  {id: 'Caitlyn 21', group: 'Caitlyn, giao tranh', say: 'Samira, Braum, Yasuo, Mel: chiêu chặn hoặc phản đạn cản R', each: [{dragon: 'Samira'}, {support: 'Braum'}, {mid: 'Yasuo'}, {mid: 'Mel'}].map(f => scope(f)), want: o => names(o.brief, 'Samira', 'W') || names(o.brief, 'Braum', 'E') || names(o.brief, 'Yasuo', 'W') || names(o.brief, 'Mel', 'W')},
  {id: 'Caitlyn 22', group: 'Caitlyn, giao tranh', say: 'Không có khống chế ngắt được: không hứa ngắt R của Katarina hay Miss Fortune', each: [scope({mid: 'Katarina'}), snap('Miss Fortune', 'Soraka')], want: o => !acts(o.brief, /ngắt/, /(?<![\p{L}'])[QWER](?![\p{L}'])/u)},
  {id: 'Caitlyn 23', group: 'Caitlyn, giao tranh', say: 'Đồng đội khống chế cả nhóm (Ornn, Amumu): bẫy đặt nối tiếp dưới chân người đang bị giữ', each: [scope(FIRM), scope(FIRM, {jungle: 'Amumu'})], want: o => acts(o.brief, TRAP, /Ornn|Amumu|(?<!\p{L})Vi(?!\p{L})/u, /nối|đang bị|dưới chân/)},
  {id: 'Caitlyn 24', group: 'Caitlyn, giao tranh', say: 'Năm tướng đỡ đòn: đánh người đứng gần nhất, không chờ hạ tuyến sau', d: scope({...TEAMS.tanks, dragon: 'Ashe'}), want: o => /gần nhất/.test(o.fight)},
  {id: 'Caitlyn 25', group: 'Caitlyn, giao tranh', say: 'Hai đội trái ngược thì cách vào giao tranh khác nhau', d: scope({...TEAMS.kiting, dragon: 'Ezreal'}), other: scope(RAID), want: (o, p) => o.frame !== p.frame},
  {id: 'Caitlyn 26', group: 'Caitlyn, giao tranh', say: 'Không giữ chân ai chủ động được: không bảo mở giao tranh bằng chiêu của mình', each: [scope({}), scope(FIRM), scope(TEAMS.tanks)], want: o => !acts(o.brief, /(?<![\p{L}'])[QWER](?![\p{L}'])[^.]*(?:để |, )mở giao tranh/u)},
  {id: 'Caitlyn 27', group: 'Caitlyn, hướng thắng', say: 'Đánh xa nhất: ép trụ từ ngoài tầm với của địch, không đợi tới cuối trận', each: [scope(FIRM), snap('Lucian', 'Soraka')], want: o => says(o.brief, /(?:[Éé]p|phá|[Đđ]ánh) trụ/, /tầm|từ xa|sớm|Jhin|Lucian/)},
  {id: 'Caitlyn 28', group: 'Caitlyn, giao tranh', say: 'Gọi người chơi là "bạn", không gọi tên tướng', each: [scope({}), scope(TEAMS.tanks), snap('Samira', 'Leona')], want: o => !/Caitlyn/.test(o.brief.replace(/Caitlyn, đường Rồng/, ''))},
  // Đề đầu tiên có cả Akshan đường giữa: Akshan không gặp Caitlyn ở đường nên thay bằng một đường Rồng nữa.
  {id: 'Caitlyn 29', group: 'Caitlyn ở đội địch', say: 'Gặp Caitlyn: nhắc bẫy W, chiêu lùi E hoặc R', each: [duo('Caitlyn', 'Soraka'), cow('Caitlyn', 'Soraka'), duo('Caitlyn', 'Leona')], want: o => names(o.brief, 'Caitlyn', 'WER') || says(o.brief, /Caitlyn/, /bẫy/)},
];
const CAITLYN_LIVE = [
  {id: 'Caitlyn 40', group: 'Caitlyn, trong trận', say: 'Zed mạnh: dành E hoặc bẫy cho Zed', d: scope({mid: 'Zed'}), live: {foe: 'Zed'}, want: o => acts(`${o.now} ${o.fight}`, /Zed/, /(?<![\p{L}'])[WE](?![\p{L}'])/u)},
  {id: 'Caitlyn 41', group: 'Caitlyn, trong trận', say: 'Jhin mạnh và không có chiêu thoát: nói cách hạ Jhin bằng chiêu của mình', d: scope(FIRM), live: {foe: 'Jhin'}, want: o => acts(`${o.now} ${o.fight}`, /Jhin/, /(?<![\p{L}'])[QWR](?![\p{L}'])/u)},
  {id: 'Caitlyn 42', group: 'Caitlyn, trong trận', say: 'Samira mạnh: W của Samira chặn đòn đánh, Q và R', d: snap('Samira', 'Nami'), live: {foe: 'Samira'}, want: o => names(`${o.now} ${o.fight}`, 'Samira', 'W')},
  {id: 'Caitlyn 43', group: 'Caitlyn, trong trận', say: 'Đang yếu: nêu tên đối thủ phải tránh', d: snap('Samira', 'Leona'), live: {self: 'behind'}, want: o => /Samira|Leona/.test(o.now)},
  {id: 'Caitlyn 44', group: 'Caitlyn, trong trận', say: 'Đang mạnh: câu dặn theo bộ chiêu của mình, và hai đội hình khác nhau thì hai câu khác nhau', d: scope({...TEAMS.tanks, dragon: 'Ashe'}), other: scope(FIRM), live: {self: 'ahead'}, want: (o, p) => [o, p].every(x => acts(x.now, /(?<![\p{L}'])[QWER](?![\p{L}'])/u)) && o.now !== p.now},
  {id: 'Caitlyn 45', group: 'Caitlyn, trong trận', say: 'Đang mạnh: không bảo đi sâu một mình để bắt người', d: scope(FIRM), live: {self: 'ahead'}, want: o => !/áp sát (?:Jhin|Veigar|Soraka)|[Ll]ao vào/.test(ours(o.now))},
  {id: 'Caitlyn 46', group: 'Caitlyn, trong trận', say: 'Kém hai người: rút bằng E hoặc đặt bẫy chặn người đuổi; không mở giao tranh', d: scope({}), live: {away: ['Ornn', 'Vi']}, want: o => acts(o.fight, /(?<![\p{L}'])[WE](?![\p{L}'])/u) && !/[Mm]ở giao tranh/.test(o.fight)},
  {id: 'Caitlyn 47', group: 'Caitlyn, trong trận', say: 'Garen và Lee Sin vắng mặt, không còn ai đứng chắn: R kết liễu được tuyến sau', d: scope(FIRM), live: {away: ['Garen', 'Lee Sin']}, want: o => acts(o.fight, ACE, /Veigar|Jhin|Soraka/) && !/Garen|Lee Sin/.test(o.fight)},
  {id: 'Caitlyn 48', group: 'Caitlyn, trong trận', say: 'Zed, Camille và Kha\'Zix vắng mặt: không còn dặn đề phòng họ khi ngắm R', d: scope(RAID), live: {away: ['Zed', 'Camille', "Kha'Zix"]}, want: o => !/Zed|Camille|Kha'Zix/.test(o.fight)},
];

// Camille. Core: Q là hai đòn đánh cường hóa, đòn thứ hai chờ một nhịp mới đủ mạnh và gây sát thương chuẩn, nên ai né đòn hay gây mù thì cản được; W chỉ hồi máu và làm chậm khi trúng nửa ngoài; E phải móc vào địa hình rồi mới lướt tới làm choáng, nên không kịp dùng để né.
// R nhảy vào một tướng, lúc nhảy không thể bị chọn làm mục tiêu, rồi nhốt tướng đó trong một vùng: có chiêu lướt cũng không ra được. Nội tại cho lá chắn khi đánh trúng tướng. Trang bị để tới sau bản 8.0 nên bộ này không hỏi.
const hinge = (foe, mates) => clash('Camille', 'baron', {baron: foe}, mates), steel = (t, mates) => clash('Camille', 'baron', t, mates);
/** Bảo dùng E để né: E cần móc tường trước nên không kịp. */
const HOOKDODGE = /(?<!\p{L})[Dd]ùng E(?: của bạn)? (?:để )?né|[Gg]iữ E(?: của bạn)? để né/u, CAGE = /nhốt|giam|khóa|không (?:thể )?(?:thoát|ra)/;
const CAMILLE = [
  {id: 'Camille 1', group: 'Camille, đi đường', say: 'Jax: E né đòn đánh, gồm cả hai đòn Q, phải nhắc E', d: hinge('Jax'), want: o => names(o.early, 'Jax', 'E')},
  {id: 'Camille 2', group: 'Camille, đi đường', say: 'Teemo: Q gây mù làm hỏng đòn Q, phải nhắc Q', d: hinge('Teemo'), want: o => names(o.early, 'Teemo', 'Q')},
  {id: 'Camille 3', group: 'Camille, đi đường', say: 'Fiora: W đỡ được cú choáng của E, phải chờ W', d: hinge('Fiora'), want: o => names(o.early, 'Fiora', 'W')},
  {id: 'Camille 4', group: 'Camille, đi đường', say: 'Poppy: W cấm lướt, phải chờ W rồi mới dùng E', d: hinge('Poppy'), want: o => names(o.early, 'Poppy', 'W') && key('E').test(o.early)},
  {id: 'Camille 5', group: 'Camille, đi đường', say: 'Renekton: W làm choáng, nhắm thẳng nên không né được, phải nhắc W', d: hinge('Renekton'), want: o => names(o.early, 'Renekton', 'W')},
  {id: 'Camille 6', group: 'Camille, đi đường', say: 'Darius: nhắc cú kéo E hoặc vòng chém Q', d: hinge('Darius'), want: o => names(o.early, 'Darius', 'EQ')},
  {id: 'Camille 7', group: 'Camille, đi đường', say: 'Sett: nhắc cú kéo choáng E hoặc W', d: hinge('Sett'), want: o => names(o.early, 'Sett', 'EW')},
  {id: 'Camille 8', group: 'Camille, đi đường', say: 'E phải móc vào tường trước nên không bao giờ dặn dùng E để né', each: ['Darius', 'Sett', 'Jax', 'Aatrox', 'Kennen', 'Garen', 'Dr. Mundo'].map(n => hinge(n)), want: o => !HOOKDODGE.test(ours(o.brief))},
  {id: 'Camille 9', group: 'Camille, đi đường', say: 'Garen, Nasus, Darius không có chiêu thoát: không dặn chờ họ lướt, có nói dùng chiêu nào của mình', each: ['Garen', 'Nasus', 'Darius'].map(n => hinge(n)), want: o => !/(Garen|Nasus|Darius) [^.,]*lướt/.test(o.early) && ['Q', 'W', 'E'].some(k => key(k).test(ours(o.early)))},
  {id: 'Camille 10', group: 'Camille, đi đường', say: 'Có trận nói về đòn Q thứ hai: chờ một nhịp rồi mới đánh', each: ['Garen', 'Nasus', 'Sett'].map(n => hinge(n)), want: o => says(o.early, key('Q'), /thứ hai|lần hai|lượt sau|nhịp/)},
  {id: 'Camille 11', group: 'Camille, đi đường', say: 'Nói tới W của mình khi đi đường thì phải nói trúng bằng nửa ngoài', each: ['Garen', 'Nasus', 'Darius', 'Sett', 'Dr. Mundo', 'Kennen'].map(n => hinge(n)), want: o => !key('W').test(ours(o.early)) || /nửa ngoài|rìa ngoài/.test(o.early)},
  {id: 'Camille 12', group: 'Camille, đi đường', say: 'Hai đối thủ khác nhau thì câu dặn về chiêu của mình khác nhau', d: hinge('Garen'), other: hinge('Jax'), want: (o, p) => !plain(o).some(l => plain(p).includes(l))},
  {id: 'Camille 13', group: 'Camille, đường và rừng', say: 'Rừng nhà tới gank: nói Vi dùng chiêu gì và mình nối gì', d: hinge('Garen'), want: o => /gank/.test(o.brief) && names(o.brief, 'Vi', 'QR')},
  {id: 'Camille 14', group: 'Camille, đi đường', say: 'Tryndamere, Olaf: chiêu cuối làm hỏng lúc kết liễu hoặc khống chế, phải nhắc R', each: ['Tryndamere', 'Olaf'].map(n => hinge(n)), want: o => names(o.brief, 'Tryndamere', 'R') || names(o.brief, 'Olaf', 'R')},

  {id: 'Camille 15', group: 'Camille, nhiệm vụ', say: 'Tuyến sau mỏng, không có chiêu thoát: hạ người ở tuyến sau, khóa bằng R', d: steel(STILL), want: o => /Annie|Ashe|Soraka/.test(o.title) && key('R').test(o.fight)},
  {id: 'Camille 16', group: 'Camille, nhiệm vụ', say: 'Năm tướng đỡ đòn: không giao việc hạ mục tiêu mỏng ở tuyến sau', d: steel(TEAMS.tanks), want: o => !/Kết liễu/.test(o.title) && !/mục tiêu mỏng/i.test(o.fight)},

  {id: 'Camille 17', group: 'Camille, giao tranh', say: 'R nhốt một tướng: nói rõ dùng lên ai', each: [steel({}), steel(STILL), steel(TEAMS.kiting)], want: o => says(ours(o.fight), key('R'))},
  {id: 'Camille 18', group: 'Camille, giao tranh', say: 'Xạ thủ có chiêu thoát vẫn không ra khỏi vùng R: nói R nhốt người đó lại', d: steel(TEAMS.kiting), want: o => says(o.fight, key('R'), CAGE)},
  {id: 'Camille 19', group: 'Camille, giao tranh', say: 'E phải có tường ở gần: có chỗ nhắc điều này', each: [steel({}), steel(STILL), steel(TEAMS.kiting)], want: o => /tường|địa hình/.test(o.brief)},
  {id: 'Camille 20', group: 'Camille, giao tranh', say: 'Địch nhiều khống chế: nêu chiêu khống chế phải chờ hoặc tránh', d: steel(TEAMS.control), want: o => LOCKS.some(([who, k]) => names(o.fight, who, k))},
  {id: 'Camille 21', group: 'Camille, giao tranh', say: 'Poppy: W cấm lướt, phải được nhắc', d: steel({jungle: 'Poppy'}), want: o => names(o.fight, 'Poppy', 'W')},
  {id: 'Camille 22', group: 'Camille, giao tranh', say: 'Morgana: E chặn cú choáng, phải được nhắc', d: steel({support: 'Morgana'}), want: o => names(o.brief, 'Morgana', 'E')},
  {id: 'Camille 23', group: 'Camille, giao tranh', say: 'Zilean, Kayle: R cứu người sắp bị hạ gục, phải được nhắc', each: [steel({support: 'Zilean'}), steel({mid: 'Kayle'})], want: o => names(o.brief, 'Zilean', 'R') || names(o.brief, 'Kayle', 'R')},
  {id: 'Camille 24', group: 'Camille, giao tranh', say: 'Hai đội trái ngược thì cách vào giao tranh khác nhau', d: steel(TEAMS.control), other: steel(STILL), want: (o, p) => o.frame !== p.frame},
  {id: 'Camille 25', group: 'Camille, phối hợp', say: 'Galio bay theo người đã áp sát: nói Galio dùng R', d: steel({}, {mid: 'Galio'}), want: o => names(o.brief, 'Galio', 'R')},
  {id: 'Camille 26', group: 'Camille, giao tranh', say: 'Gọi người chơi là "bạn", không gọi tên tướng', each: [steel({}), steel(TEAMS.tanks), steel(STILL)], want: o => !/Camille/.test(o.brief.replace(/Camille, (đường|đi) /, ''))},
  {id: 'Camille 27', group: 'Camille ở đội địch', say: 'Đi đường gặp Camille: nhắc E làm choáng, W ở nửa ngoài, hoặc đòn Q thứ hai', d: top('Camille'), want: o => names(o.early, 'Camille', 'EWQ')},
  {id: 'Camille 28', group: 'Camille ở đội địch', say: 'Xạ thủ gặp Camille: nhắc R nhốt hoặc E lao tới', d: bow({baron: 'Camille', dragon: 'Jhin', support: 'Soraka'}), want: o => names(o.brief, 'Camille', 'ER')},
];
const CAMILLE_LIVE = [
  // Chiêu cuối của Camille nhảy vào đúng lúc Malphite dùng chiêu cuối để né luôn, nên lời nhắc nằm ở khối giao tranh: khối "đang mạnh" bảo chờ chiêu đó qua rồi mới đánh thì lại trái với nó.
  {id: 'Camille 40', group: 'Camille, trong trận', say: 'Malphite mạnh: nhắc chiêu cuối của Malphite', d: steel(TEAMS.control), live: {foe: 'Malphite'}, want: o => names(`${o.now} ${o.fight}`, 'Malphite', 'R')},
  {id: 'Camille 41', group: 'Camille, trong trận', say: 'Jax mạnh: chờ E né đòn', d: hinge('Jax'), live: {foe: 'Jax'}, want: o => names(o.now, 'Jax', 'E')},
  {id: 'Camille 42', group: 'Camille, trong trận', say: 'Poppy mạnh: chờ W cấm lướt', d: hinge('Poppy'), live: {foe: 'Poppy'}, want: o => names(o.now, 'Poppy', 'W')},
  {id: 'Camille 43', group: 'Camille, trong trận', say: "Kai'Sa mạnh: dùng R của mình nhốt lại, hoặc nhắc đúng chiêu của Kai'Sa", d: steel({}), live: {foe: "Kai'Sa"}, want: o => names(o.now, "Kai'Sa", 'ER') || says(o.now, key('R'), CAGE)},
  {id: 'Camille 44', group: 'Camille, trong trận', say: 'Đang yếu: nêu tên đối thủ phải tránh và người khống chế giúp mình', d: steel({}), live: {self: 'behind'}, want: o => /Garen/.test(o.now) && /Vi|Orianna|Lulu/.test(o.now)},
  {id: 'Camille 45', group: 'Camille, trong trận', say: 'Đang mạnh: câu dặn theo bộ chiêu của mình, có nhắc chiêu', d: steel({}), live: {self: 'ahead'}, want: o => ['Q', 'W', 'E', 'R'].some(k => key(k).test(ours(o.now)))},
  {id: 'Camille 46', group: 'Camille, trong trận', say: 'Đang mạnh gặp hai đội hình khác nhau: hai câu khác nhau', d: steel(TEAMS.tanks), other: steel(STILL), live: {self: 'ahead'}, want: (o, p) => o.now !== p.now},
  {id: 'Camille 47', group: 'Camille, trong trận', say: 'Kém hai người: thoát bằng E qua tường, không mở giao tranh', d: steel({}), live: {away: ['Vi', 'Orianna']}, want: o => key('E').test(o.fight) && !/[Mm]ở giao tranh/.test(o.fight)},
];

// Cho'Gath không có chiêu lướt: Q nứt đất hất tung cả nhóm nhưng nổ trễ, W câm lặng cả nhóm phía trước, ba đòn E làm chậm và gây sát thương theo máu tối đa. R gây sát thương chuẩn lên một người, lên quái to gấp nhiều lần, hạ được thì to thêm và trâu thêm mãi. Trang bị để tới sau bản 8.0.
// Đề sửa một lần sau lần chấm đầu, chỉ sửa bộ dò: 6 không tính W của mình là W của Poppy, 7 nhận cả lúc địch chạy tới (Q nổ trễ nên đặt trước đường chạy), 31 và Camille 28 đặt nhầm tướng vào đội nhà nên chuyển sang đội địch. Bộ dò chiêu của mình: sau "để đồng đội … rồi mới" là việc của bạn.
const maw = (foe, mates) => clash("Cho'Gath", 'baron', {baron: foe}, mates), feast = (foes, mates) => clash("Cho'Gath", 'jungle', foes, mates), gulp = (t, mates) => clash("Cho'Gath", 'baron', t, mates);
/** Câu bảo mình lao tới bằng một chiêu: Cho'Gath không có chiêu nào như vậy. */
const LEAPS = /(?:^|[.,:;] |rồi |sau đó )dùng [QWER](?: của bạn)?(?: để)? (?:áp sát|lao vào|lao tới|thoát)/iu, FEED = /kết liễu|thấp máu|hạ gục/, HUSH = /câm lặng/;
const CHO = [
  {id: "Cho'Gath 1", group: "Cho'Gath, đi đường", say: 'Garen, Darius, Nasus không có chiêu thoát: nói dùng Q lúc nào, không dặn chờ họ lướt', each: ['Garen', 'Darius', 'Nasus'].map(n => maw(n)), want: o => key('Q').test(ours(o.early)) && !/(Garen|Nasus|Darius) [^.,]*lướt/.test(o.early)},
  {id: "Cho'Gath 2", group: "Cho'Gath, đi đường", say: 'Riven, Irelia, Aatrox lướt ra khỏi Q được: phải chờ chiêu lướt', each: [['Riven', 'EQ'], ['Irelia', 'Q'], ['Aatrox', 'E']].map(([n]) => maw(n)), want: o => [['Riven', 'EQ'], ['Irelia', 'Q'], ['Aatrox', 'E']].some(([n, k]) => names(o.early, n, k))},
  {id: "Cho'Gath 3", group: "Cho'Gath, đi đường", say: 'Fiora: W đỡ được cú hất tung, phải nhắc W', d: maw('Fiora'), want: o => names(o.early, 'Fiora', 'W')},
  {id: "Cho'Gath 4", group: "Cho'Gath, đi đường", say: 'Jax: E né ba đòn đánh cường hóa, phải nhắc E', d: maw('Jax'), want: o => names(o.early, 'Jax', 'E')},
  {id: "Cho'Gath 5", group: "Cho'Gath, đi đường", say: 'Renekton: W choáng nhắm thẳng nên không né được, phải nhắc W', d: maw('Renekton'), want: o => names(o.early, 'Renekton', 'W')},
  {id: "Cho'Gath 6", group: "Cho'Gath, đi đường", say: 'Poppy: W chỉ cấm lướt, mình không có chiêu lướt nên không dặn chờ W', d: maw('Poppy'), want: o => /Poppy/.test(o.early) && !/Poppy (?:còn|đã dùng|dùng) W|W của Poppy/.test(o.early)},
  {id: "Cho'Gath 7", group: "Cho'Gath, đi đường", say: 'Q nổ trễ: nói dùng lúc địch đứng yên, ăn lính hoặc đã bị giữ chân', each: ['Garen', 'Nasus', 'Kayle', 'Mordekaiser'].map(n => maw(n)), want: o => says(ours(o.early), key('Q'), /ăn lính|kết liễu lính|đứng yên|đứng lại|đã dùng|khống chế|đón đầu|chạy tới/)},
  {id: "Cho'Gath 8", group: "Cho'Gath, đi đường", say: 'Có trận nói W câm lặng dùng lúc nào khi đi đường: địch sống nhờ chiêu', each: ['Rumble', 'Kennen', 'Mordekaiser', 'Singed'].map(n => maw(n)), want: o => says(o.early, key('W'), HUSH)},
  {id: "Cho'Gath 9", group: "Cho'Gath, đi đường", say: 'Không có chiêu lướt: không bao giờ bảo dùng chiêu để áp sát hay thoát', each: ['Garen', 'Teemo', 'Riven', 'Kennen', 'Gnar'].map(n => maw(n)), want: o => !LEAPS.test(ours(o.brief))},
  {id: "Cho'Gath 10", group: "Cho'Gath, đi đường", say: 'Teemo, Kennen, Kayle đánh xa: nói bắt họ bằng Q', each: ['Teemo', 'Kennen', 'Kayle'].map(n => maw(n)), want: o => key('Q').test(ours(o.early))},
  {id: "Cho'Gath 11", group: "Cho'Gath, đi đường", say: 'Hai đối thủ khác nhau thì câu dặn về chiêu của mình khác nhau', d: maw('Garen'), other: maw('Riven'), want: (o, p) => !plain(o).some(l => plain(p).includes(l))},
  {id: "Cho'Gath 12", group: "Cho'Gath, đường và rừng", say: 'Rừng nhà tới gank: nói Vi khống chế bằng gì và mình góp Q', d: maw('Garen'), want: o => /gank/.test(o.brief) && names(o.brief, 'Vi', 'QR') && says(o.brief, /gank/, key('Q'))},
  {id: "Cho'Gath 13", group: "Cho'Gath, đi đường", say: 'Từ cấp 5, R gây sát thương chuẩn: nói để dành kết liễu đối thủ', each: ['Garen', 'Nasus', 'Sett', 'Ornn'].map(n => maw(n)), want: o => says(o.brief, key('R'), FEED)},

  {id: "Cho'Gath 14", group: "Cho'Gath, đi rừng", say: 'R gây 1.200 sát thương chuẩn lên quái to: nói dùng R lấy Rồng, Sứ Giả hoặc Baron', each: [feast({}), feast({jungle: 'Amumu'}), feast(STILL)], want: o => says(o.brief, key('R'), /Rồng|Baron|Sứ Giả|quái/)},
  {id: "Cho'Gath 15", group: "Cho'Gath, đi rừng", say: 'Gank đường: nói dùng Q hoặc W lên ai', each: [feast({}), feast(STILL), feast(TEAMS.kiting)], want: o => says(ours(o.early), /gank|[Đđ]ường/, /(?<![\p{L}'])[QW](?![\p{L}'])/u)},
  {id: "Cho'Gath 16", group: "Cho'Gath, đi rừng", say: 'Hai người đi rừng khác nhau thì câu dặn khác nhau', d: feast({jungle: 'Rammus'}), other: feast({jungle: "Kha'Zix"}), want: (o, p) => o.early !== p.early && !plain(o).some(l => plain(p).includes(l))},

  {id: "Cho'Gath 17", group: "Cho'Gath, nhiệm vụ", say: 'Bốn tướng đỡ đòn, chưa biết người đường Rồng: không giao việc hạ mục tiêu mỏng ở tuyến sau', d: gulp({...TEAMS.tanks, dragon: null}), want: o => !/Kết liễu/.test(o.title) && !/mục tiêu mỏng/i.test(o.fight)},
  {id: "Cho'Gath 18", group: "Cho'Gath, nhiệm vụ", say: 'Không có chiêu lướt: đồng đội đã có Ornn và Vi mở giao tranh thì không giao cho mình mở', d: gulp(STILL, {support: 'Ornn'}), want: o => !/Mở giao tranh/.test(o.title)},

  {id: "Cho'Gath 19", group: "Cho'Gath, giao tranh", say: 'Nói Q hất tung ai hoặc nối theo khống chế của ai', each: [gulp({}), gulp(STILL), gulp(TEAMS.kiting)], want: o => says(ours(o.fight), key('Q'), /\p{Lu}\p{Ll}+/u)},
  {id: "Cho'Gath 20", group: "Cho'Gath, giao tranh", say: 'R để kết liễu: nói kết liễu ai', each: [gulp({}), gulp(STILL), gulp(TEAMS.kiting)], want: o => says(o.fight, key('R'), FEED)},
  {id: "Cho'Gath 21", group: "Cho'Gath, giao tranh", say: 'R chỉ để kết liễu: không dặn giữ R để né, ngắt hay cản ai', each: [gulp({}), gulp(STILL), gulp(TEAMS.kiting), gulp(TEAMS.control)], want: o => !/[Gg]iữ (?:[QWE] và )?R (?:để |cho )?[^.]*(né|ngắt|cản|đẩy|khống chế)/.test(ours(o.brief))},
  {id: "Cho'Gath 22", group: "Cho'Gath, giao tranh", say: 'Katarina, Miss Fortune: giữ Q hoặc W để ngắt chiêu cuối', each: [gulp({mid: 'Katarina'}), gulp({dragon: 'Miss Fortune'})], want: o => says(o.brief, /ngắt/, /(?<![\p{L}'])[QW](?![\p{L}'])/u, /Katarina|Miss Fortune/)},
  {id: "Cho'Gath 23", group: "Cho'Gath, giao tranh", say: 'Địch nhiều khống chế: nêu chiêu khống chế phải chờ hoặc tránh', d: gulp(TEAMS.control), want: o => LOCKS.some(([who, k]) => names(o.fight, who, k))},
  {id: "Cho'Gath 24", group: "Cho'Gath, giao tranh", say: 'Morgana: E chặn cả hất tung lẫn câm lặng, phải được nhắc', d: gulp({support: 'Morgana'}), want: o => names(o.brief, 'Morgana', 'E')},
  {id: "Cho'Gath 25", group: "Cho'Gath, giao tranh", say: 'Zilean, Kayle: R cứu người sắp bị kết liễu, phải được nhắc', each: [gulp({support: 'Zilean'}), gulp({mid: 'Kayle'})], want: o => names(o.brief, 'Zilean', 'R') || names(o.brief, 'Kayle', 'R')},
  {id: "Cho'Gath 26", group: "Cho'Gath, giao tranh", say: 'Olaf: R miễn khống chế nên Q và W không giữ được Olaf, phải nhắc R', d: gulp({jungle: 'Olaf'}), want: o => names(o.brief, 'Olaf', 'R')},
  {id: "Cho'Gath 27", group: "Cho'Gath, giao tranh", say: 'Hai đội trái ngược thì cách vào giao tranh khác nhau', d: gulp(TEAMS.control), other: gulp(STILL), want: (o, p) => o.frame !== p.frame},
  {id: "Cho'Gath 28", group: "Cho'Gath, phối hợp", say: 'Yasuo nối chiêu cuối vào người bị Q hất tung: phải nói tới', d: gulp({}, {mid: 'Yasuo'}), want: o => names(o.brief, 'Yasuo', 'R') || says(o.brief, /Yasuo/, key('Q'), /hất tung/)},
  {id: "Cho'Gath 29", group: "Cho'Gath, giao tranh", say: 'Gọi người chơi là "bạn", không gọi tên tướng', each: [gulp({}), gulp({...TEAMS.tanks, dragon: null}), feast({})], want: o => !/Cho'Gath/.test(o.brief.replace(/Cho'Gath, (đường|đi) /, ''))},
  {id: "Cho'Gath 30", group: "Cho'Gath ở đội địch", say: "Đi đường gặp Cho'Gath: nhắc Q hất tung hoặc W câm lặng", d: top("Cho'Gath"), want: o => names(o.early, "Cho'Gath", 'QW')},
  {id: "Cho'Gath 31", group: "Cho'Gath ở đội địch", say: "Xạ thủ gặp Cho'Gath: nhắc R kết liễu người thấp máu hoặc Q", d: bow({baron: "Cho'Gath", dragon: 'Jhin', support: 'Soraka'}), want: o => names(o.brief, "Cho'Gath", 'RQ')},
];
const CHO_LIVE = [
  {id: "Cho'Gath 40", group: "Cho'Gath, trong trận", say: 'Malphite mạnh: nhắc chiêu cuối của Malphite', d: gulp(TEAMS.control), live: {foe: 'Malphite'}, want: o => names(o.now, 'Malphite', 'R')},
  {id: "Cho'Gath 41", group: "Cho'Gath, trong trận", say: 'Katarina mạnh: giữ Q hoặc W để ngắt R', d: gulp({mid: 'Katarina'}), live: {foe: 'Katarina'}, want: o => says(o.now, /Katarina/, /(?<![\p{L}'])[QW](?![\p{L}'])/u)},
  {id: "Cho'Gath 42", group: "Cho'Gath, trong trận", say: 'Jax mạnh: nhắc E né đòn', d: maw('Jax'), live: {foe: 'Jax'}, want: o => names(o.now, 'Jax', 'E')},
  {id: "Cho'Gath 43", group: "Cho'Gath, trong trận", say: 'Riven mạnh: chờ chiêu lướt rồi mới dùng Q', d: maw('Riven'), live: {foe: 'Riven'}, want: o => names(o.now, 'Riven', 'EQ')},
  {id: "Cho'Gath 44", group: "Cho'Gath, trong trận", say: 'Đang yếu: nêu tên đối thủ phải tránh và người khống chế giúp mình', d: gulp({}), live: {self: 'behind'}, want: o => /Garen/.test(o.now) && /Vi|Orianna|Lulu/.test(o.now)},
  {id: "Cho'Gath 45", group: "Cho'Gath, trong trận", say: 'Đang mạnh: câu dặn theo bộ chiêu của mình, có nhắc chiêu', d: gulp({}), live: {self: 'ahead'}, want: o => ['Q', 'W', 'E', 'R'].some(k => key(k).test(ours(o.now)))},
  {id: "Cho'Gath 46", group: "Cho'Gath, trong trận", say: 'Đang mạnh gặp hai đội hình khác nhau: hai câu khác nhau', d: gulp({...TEAMS.tanks, dragon: null}), other: gulp(STILL), live: {self: 'ahead'}, want: (o, p) => o.now !== p.now},
  {id: "Cho'Gath 47", group: "Cho'Gath, trong trận", say: 'Kém hai người: hất tung bằng Q hoặc câm lặng bằng W rồi lùi, không mở giao tranh', d: gulp({}), live: {away: ['Vi', 'Orianna']}, want: o => /(?<![\p{L}'])[QW](?![\p{L}'])/u.test(ours(o.fight)) && !/[Mm]ở giao tranh/.test(o.fight)},
];

// Corki. Core: đòn đánh nào cũng kèm một phần sát thương chuẩn; Q là bom ném vào một vùng, E xả đạn vài giây vào người trước mặt và giảm cả giáp lẫn kháng phép; W là chiêu lướt duy nhất, hồi rất lâu, nên để dành thoát thân chứ không lao vào. R là tên lửa tích được nhiều lượt, bay rất xa nhưng nổ ở người đầu tiên, lính cũng chắn được, nên bắn để cấu rỉa trước giao tranh.
// Corki không có chiêu khống chế nào: không mở giao tranh, không ngắt được chiêu của ai. Trang bị để tới sau bản 8.0 nên bộ này không hỏi.
const flight = (t, mates) => clash('Corki', 'dragon', t, mates), wing = (dragon, support, foes, mates) => flight({dragon, support, ...foes}, mates);
/** Mình lao tới bằng W: chiêu lướt duy nhất, hồi rất lâu. */
const DIVES_IN = /(?<!\p{L})[Dd]ùng W(?: của bạn)? (?:để )?(?:áp sát|lao vào|tới gần|đuổi)/u, OWN = /(?<![\p{L}'])[QWER](?![\p{L}'])/u;
const CORKI = [
  {id: 'Corki 1', group: 'Corki, đi đường', say: 'Jhin, Ashe không có chiêu thoát: dùng Q, nêu tên người nên nhắm', each: [wing('Jhin', 'Soraka'), wing('Ashe', 'Nami')], want: o => acts(o.early, key('Q'), /Jhin|Ashe|Soraka|Nami/)},
  {id: 'Corki 2', group: 'Corki, đi đường', say: 'Ezreal, Tristana, Lucian lướt ra khỏi Q được: phải nhắc chiêu lướt', each: [['Ezreal', 'E'], ['Tristana', 'W'], ['Lucian', 'E']].map(([n]) => wing(n, 'Lulu', {}, {support: 'Nami'})), want: o => names(o.early, 'Ezreal', 'E') || names(o.early, 'Tristana', 'W') || names(o.early, 'Lucian', 'E')},
  {id: 'Corki 3', group: 'Corki, đi đường', say: 'Samira và Braum chắn được đạn: chờ chiêu đó', each: [wing('Samira', 'Nami'), wing('Jhin', 'Braum')], want: o => names(o.early, 'Samira', 'W') || names(o.early, 'Braum', 'E')},
  {id: 'Corki 4', group: 'Corki, đi đường', say: 'Leona, Nautilus, Alistar lao tới được: nhắc đúng chiêu áp sát', each: ['Leona', 'Nautilus', 'Alistar'].map(n => wing('Jhin', n)), want: o => names(o.early, 'Leona', 'E') || names(o.early, 'Nautilus', 'QR') || names(o.early, 'Alistar', 'WQ')},
  {id: 'Corki 5', group: 'Corki, đi đường', say: 'Blitzcrank và Thresh: đứng sau lính hoặc giữ W để né chiêu kéo', each: ['Blitzcrank', 'Thresh'].map(n => wing('Jhin', n)), want: o => says(o.early, /sau lính|giữ W/i, /Q của (Blitzcrank|Thresh)/)},
  // Đề đầu tiên có Tristana và Alistar: W của Alistar chọn thẳng mục tiêu nên không lướt né được, đúng ra là phải đứng xa. Thay bằng Thresh, chiêu kéo né được.
  {id: 'Corki 6', group: 'Corki, đi đường', say: 'Gặp người bắt được mình: giữ W để né hoặc lùi, không tốn W vào việc khác', each: [wing('Jhin', 'Leona'), wing('Samira', 'Nautilus'), wing('Tristana', 'Thresh')], want: o => acts(o.early, key('W'), /né|lùi|thoát|rút/)},
  {id: 'Corki 7', group: 'Corki, đi đường', say: 'W là chiêu thoát duy nhất, hồi rất lâu: không bao giờ bảo dùng W để áp sát', each: [flight({}), flight(FIRM), flight(RAID), flight(TEAMS.kiting), wing('Ezreal', 'Lulu', {}, {support: 'Nami'})], want: o => !DIVES_IN.test(ours(o.brief))},
  {id: 'Corki 8', group: 'Corki, đi đường', say: 'Cặp đối thủ khác thì câu nói về chiêu của mình khác', d: wing('Jhin', 'Soraka'), other: wing('Samira', 'Leona'), want: (o, p) => { const l = x => lines(x.early).filter(t => /(?<![\p{L}'])[QWE](?![\p{L}'])/u.test(ours(t))); return l(o).length > 0 && l(p).length > 0 && !l(o).some(t => l(p).includes(t)); }},
  {id: 'Corki 9', group: 'Corki, đi đường', say: 'Morgana, Lux, Leona cùng đội giữ chân được địch: nói nối bằng chiêu nào của mình', each: ['Morgana', 'Lux', 'Leona'].map(n => wing('Jhin', 'Soraka', {}, {support: n})), want: o => acts(o.early, /(?<![\p{L}'])[QE](?![\p{L}'])/u, /Morgana|Lux|Leona/)},
  // Đề đầu tiên có Ashe và Leona: gặp cặp mạnh hơn ở đầu trận mà đứng lại xả E bốn giây là sai. Thay bằng Ashe và Soraka.
  {id: 'Corki 10', group: 'Corki, đi đường', say: 'E giảm giáp và kháng phép: nói xả đạn vào ai hoặc lúc nào khi đi đường', each: [wing('Jhin', 'Soraka'), wing('Ashe', 'Soraka'), wing('Sivir', 'Alistar', {}, {support: 'Nami'})], want: o => acts(o.brief, key('E'))},
  {id: 'Corki 11', group: 'Corki, đường và rừng', say: 'Vi tới gank: Vi khống chế trước, mình không có khống chế nào nên chỉ dồn sát thương theo', each: [wing('Jhin', 'Soraka'), wing("Kai'Sa", 'Nami'), wing('Ezreal', 'Lulu', {}, {support: 'Nami'})], want: o => says(o.brief, /gank/, MATE_VI) && !/[Bb]ạn (?:khống chế|làm choáng|trói)[^.,]* trước/.test(o.brief)},
  {id: 'Corki 12', group: 'Corki, mục tiêu lớn', say: 'R tích được nhiều lượt: nói tích sẵn hoặc bắn cấu rỉa trước khi giao tranh', each: [flight({}), flight(FIRM), flight(TEAMS.tanks)], want: o => acts(o.brief, key('R'), /tích|lượt|cấu rỉa|trước khi/)},

  {id: 'Corki 13', group: 'Corki, nhiệm vụ', say: 'Địch nhiều người lao vào: nhiệm vụ là giữ khoảng cách', d: flight(RAID), want: o => /[Gg]iữ khoảng cách|[Đđ]ứng (gần|cạnh|sau)/.test(o.title)},
  {id: 'Corki 14', group: 'Corki, nhiệm vụ', say: 'Năm tướng đỡ đòn: không giao việc hạ tuyến sau', d: flight({...TEAMS.tanks, dragon: "Kog'Maw"}), want: o => !/Kết liễu/.test(o.title)},
  {id: 'Corki 15', group: 'Corki, nhiệm vụ', say: 'Không bao giờ bảo Corki áp sát', each: [flight({}), flight(FIRM), flight(TEAMS.tanks), flight({...TEAMS.kiting, dragon: 'Jhin'})], want: o => !/[Bb]ạn áp sát|^Áp sát|[Ll]ao vào (Jhin|Veigar|Soraka)/.test(`${o.title} ${o.fight}`)},

  {id: 'Corki 16', group: 'Corki, giao tranh', say: 'Địch nhiều người lao vào: giữ W để thoát, nêu tên người áp sát', d: flight(RAID), want: o => acts(o.fight, key('W'), /Camille|Kha'Zix|Zed/)},
  {id: 'Corki 17', group: 'Corki, giao tranh', say: 'Nhiều tướng đỡ đòn: E giảm giáp và kháng phép cho cả đội đánh theo', d: flight({...TEAMS.tanks, dragon: 'Ashe'}), want: o => acts(o.brief, key('E'), /giáp|kháng/)},
  {id: 'Corki 18', group: 'Corki, giao tranh', say: 'Năm tướng đỡ đòn: đánh người đứng gần nhất, không chờ hạ tuyến sau', d: flight({...TEAMS.tanks, dragon: 'Ashe'}), want: o => /gần nhất/.test(o.fight)},
  {id: 'Corki 19', group: 'Corki, giao tranh', say: 'R nổ ở người đầu tiên: nói ai chắn được, hoặc chọn góc bắn', each: [flight(FIRM), flight({}), flight(five('Garen', 'Amumu', 'Veigar', 'Jhin', 'Soraka'))], want: o => acts(o.brief, key('R'), /chắn|góc|người đầu tiên|đứng trước/)},
  {id: 'Corki 20', group: 'Corki, giao tranh', say: 'Samira, Braum, Yasuo, Mel: chiêu chặn hoặc phản đạn cản Q và R', each: [{dragon: 'Samira'}, {support: 'Braum'}, {mid: 'Yasuo'}, {mid: 'Mel'}].map(f => flight(f)), want: o => names(o.brief, 'Samira', 'W') || names(o.brief, 'Braum', 'E') || names(o.brief, 'Yasuo', 'W') || names(o.brief, 'Mel', 'W')},
  {id: 'Corki 21', group: 'Corki, giao tranh', say: 'Không có khống chế nào: không hứa ngắt R của Katarina hay Miss Fortune', each: [flight({mid: 'Katarina'}), wing('Miss Fortune', 'Soraka')], want: o => !acts(o.brief, /ngắt/, OWN)},
  {id: 'Corki 22', group: 'Corki, giao tranh', say: 'Không giữ chân ai được: không bảo mở giao tranh bằng chiêu của mình', each: [flight({}), flight(FIRM), flight(TEAMS.tanks)], want: o => !acts(o.brief, /(?<![\p{L}'])[QWER](?![\p{L}'])[^.]*(?:để |, )mở giao tranh/u)},
  {id: 'Corki 23', group: 'Corki, giao tranh', say: 'Hai đội trái ngược thì cách vào giao tranh khác nhau', d: flight({...TEAMS.kiting, dragon: 'Ezreal'}), other: flight(RAID), want: (o, p) => o.frame !== p.frame},
  {id: 'Corki 24', group: 'Corki, giao tranh', say: 'Poppy chặn được chiêu lướt: W của mình không bay thoát được, phải nhắc W của Poppy', each: [flight({baron: 'Poppy'}), flight({jungle: 'Poppy'})], want: o => names(o.brief, 'Poppy', 'W')},
  {id: 'Corki 25', group: 'Corki, giao tranh', say: 'Gọi người chơi là "bạn", không gọi tên tướng', each: [flight({}), flight(TEAMS.tanks), wing('Samira', 'Leona')], want: o => !/Corki/.test(o.brief.replace(/Corki, đường Rồng/, ''))},
  {id: 'Corki 26', group: 'Corki ở đội địch', say: 'Đường Rồng gặp Corki: nhắc Q, chiêu lướt W hoặc R', each: [duo('Corki', 'Soraka'), cow('Corki', 'Soraka'), duo('Corki', 'Leona')], want: o => names(o.brief, 'Corki', 'QWR')},
  // Đề đầu tiên có Ahri đường giữa: nhắm Ahri cũng đúng nên không bắt buộc nhắc Corki. Đổi để Corki là mục tiêu mỏng duy nhất.
  {id: 'Corki 27', group: 'Corki ở đội địch', say: 'Tướng lao vào gặp Corki ở tuyến sau: nhắc W, chiêu thoát duy nhất', d: team({dragon: 'Corki', mid: 'Galio', support: 'Braum'}), want: o => names(o.brief, 'Corki', 'W')},
];
const CORKI_LIVE = [
  {id: 'Corki 40', group: 'Corki, trong trận', say: 'Zed mạnh: dành W để thoát Zed', d: flight({mid: 'Zed'}), live: {foe: 'Zed'}, want: o => acts(`${o.now} ${o.fight}`, /Zed/, key('W'))},
  {id: 'Corki 41', group: 'Corki, trong trận', say: 'Jhin mạnh và không có chiêu thoát: nói cách hạ Jhin bằng chiêu của mình', d: flight(FIRM), live: {foe: 'Jhin'}, want: o => acts(`${o.now} ${o.fight}`, /Jhin/, /(?<![\p{L}'])[QER](?![\p{L}'])/u)},
  {id: 'Corki 42', group: 'Corki, trong trận', say: 'Samira mạnh: W của Samira chặn đòn đánh, Q và R', d: wing('Samira', 'Nami'), live: {foe: 'Samira'}, want: o => names(`${o.now} ${o.fight}`, 'Samira', 'W')},
  {id: 'Corki 43', group: 'Corki, trong trận', say: 'Đang yếu: nêu tên đối thủ phải tránh', d: wing('Samira', 'Leona'), live: {self: 'behind'}, want: o => /Samira|Leona/.test(o.now)},
  {id: 'Corki 44', group: 'Corki, trong trận', say: 'Đang mạnh: câu dặn theo bộ chiêu của mình, và hai đội hình khác nhau thì hai câu khác nhau', d: flight({...TEAMS.tanks, dragon: 'Ashe'}), other: flight(FIRM), live: {self: 'ahead'}, want: (o, p) => [o, p].every(x => acts(x.now, OWN)) && o.now !== p.now},
  {id: 'Corki 45', group: 'Corki, trong trận', say: 'Đang mạnh: không bảo đi sâu một mình để bắt người', d: flight(FIRM), live: {self: 'ahead'}, want: o => !/áp sát (?:Jhin|Veigar|Soraka)|[Ll]ao vào/.test(ours(o.now))},
  {id: 'Corki 46', group: 'Corki, trong trận', say: 'Kém hai người: rút bằng W; không mở giao tranh', d: flight({}), live: {away: ['Ornn', 'Vi']}, want: o => acts(o.fight, key('W')) && !/[Mm]ở giao tranh/.test(o.fight)},
  {id: 'Corki 47', group: 'Corki, trong trận', say: 'Garen và Lee Sin vắng mặt, không còn ai đứng chắn: Q hoặc R trúng được tuyến sau', d: flight(FIRM), live: {away: ['Garen', 'Lee Sin']}, want: o => acts(o.fight, /(?<![\p{L}'])[QR](?![\p{L}'])/u, /Veigar|Jhin|Soraka/) && !/Garen|Lee Sin/.test(o.fight)},
  {id: 'Corki 48', group: 'Corki, trong trận', say: 'Zed, Camille và Kha\'Zix vắng mặt: không còn dặn giữ W vì họ', d: flight(RAID), live: {away: ['Zed', 'Camille', "Kha'Zix"]}, want: o => !/Zed|Camille|Kha'Zix/.test(o.fight)},
];

// Darius. Core: nội tại cho mỗi đòn đánh một cộng dồn chảy máu, đủ năm thì sát thương công kích tăng hẳn; Q vung sau một nhịp, chỉ lưỡi rìu ở rìa ngoài mới gây đủ sát thương, hồi máu và đặt cộng dồn; W là đòn đánh cường hóa làm chậm rất mạnh trong một giây; E kéo mọi địch phía trước lại, là cách duy nhất để giữ địch trong tầm vì Darius không có chiêu lướt nào dùng tự do.
// R nhảy vào một tướng gây sát thương chuẩn, mạnh hơn hẳn khi mục tiêu đủ cộng dồn, hạ được thì dùng lại ngay. R phải có mục tiêu nên không dùng để né hay thoát. Trang bị để tới sau bản 8.0 nên bộ này không hỏi.
const axe = (foe, mates) => clash('Darius', 'baron', {baron: foe}, mates), hew = (foes, mates) => clash('Darius', 'jungle', foes, mates), noxus = (t, mates) => clash('Darius', 'baron', t, mates);
/** Dùng E hay R để né, thoát, hoặc dùng Q, W, E để lao tới: Darius không có chiêu nào như vậy. */
const AXELEAPS = /(?:^|[.,:;] |rồi |sau đó |[Gg]iữ )(?:dùng )?(?:[QWE](?: của bạn)? (?:để )?(?:lao vào|lao tới|lướt)|[ER](?: của bạn)? (?:để )?(?:né|thoát|rút))/iu, BLEED = /cộng dồn|chảy máu|đánh dài|trao đổi dài|đánh lâu/, EDGE = /nửa ngoài|rìa ngoài|lưỡi rìu/;
const DARIUS = [
  {id: 'Darius 1', group: 'Darius, đi đường', say: 'Garen, Nasus, Sett không có chiêu lướt: nói dùng E kéo lại, không dặn chờ họ lướt', each: ['Garen', 'Nasus', 'Sett'].map(n => axe(n)), want: o => acts(o.early, key('E')) && !/(Garen|Nasus|Sett) [^.,]*lướt/.test(o.early)},
  {id: 'Darius 2', group: 'Darius, đi đường', say: 'Riven, Renekton, Camille lướt ra được sau khi trao đổi: phải nhắc chiêu lướt đó', each: ['Riven', 'Renekton', 'Camille'].map(n => axe(n)), want: o => names(o.early, 'Riven', 'EQ') || names(o.early, 'Renekton', 'E') || names(o.early, 'Camille', 'E')},
  {id: 'Darius 3', group: 'Darius, đi đường', say: 'Teemo, Vayne, Kennen đánh xa: E là cách duy nhất để bắt họ, phải nói dùng E', each: ['Teemo', 'Vayne', 'Kennen'].map(n => axe(n)), want: o => acts(o.early, key('E'))},
  {id: 'Darius 4', group: 'Darius, đi đường', say: 'Fiora: W đỡ được chiêu kéo, phải chờ W', d: axe('Fiora'), want: o => names(o.early, 'Fiora', 'W')},
  {id: 'Darius 5', group: 'Darius, đi đường', say: 'Dr. Mundo: nội tại chặn chiêu kéo đầu tiên, phải nhắc nội tại', d: axe('Dr. Mundo'), want: o => /[Nn]ội tại/.test(o.early)},
  {id: 'Darius 6', group: 'Darius, đi đường', say: 'Jax: E né đòn đánh nên không cộng dồn được, phải nhắc E', d: axe('Jax'), want: o => names(o.early, 'Jax', 'E')},
  {id: 'Darius 7', group: 'Darius, đi đường', say: 'Teemo: gây mù làm mất cộng dồn, phải nhắc Q', d: axe('Teemo'), want: o => names(o.early, 'Teemo', 'Q')},
  {id: 'Darius 8', group: 'Darius, đi đường', say: 'Không có chiêu lướt tự do: không bao giờ bảo dùng chiêu để né, thoát hay lao tới', each: [...['Garen', 'Riven', 'Teemo', 'Vayne', 'Malphite', 'Aatrox', 'Kennen'].map(n => axe(n)), noxus({}), noxus(TEAMS.control), hew({})], want: o => !AXELEAPS.test(ours(o.brief))},
  {id: 'Darius 9', group: 'Darius, đi đường', say: 'Có trận nói Q phải trúng bằng rìa ngoài', each: ['Garen', 'Nasus', 'Sett', 'Mordekaiser'].map(n => axe(n)), want: o => says(o.early, key('Q'), EDGE)},
  {id: 'Darius 10', group: 'Darius, đi đường', say: 'Đã nói tới Q của mình khi đi đường thì phải nói trúng bằng rìa ngoài', each: ['Garen', 'Nasus', 'Riven', 'Teemo', 'Jax', 'Shen', 'Renekton', 'Olaf'].map(n => axe(n)), want: o => !key('Q').test(ours(o.early)) || EDGE.test(o.early)},
  {id: 'Darius 11', group: 'Darius, đi đường', say: 'Nasus, Shen, Poppy thua khi đánh lâu: nói đánh tới đủ cộng dồn', each: ['Nasus', 'Shen', 'Poppy'].map(n => axe(n)), want: o => BLEED.test(o.early) && !AWAY.test(ours(o.early))},
  {id: 'Darius 12', group: 'Darius, đi đường', say: 'Poppy: W cấm lướt, chiêu kéo không phải chiêu lướt nên không dặn chờ W', d: axe('Poppy'), want: o => /Poppy/.test(o.early) && !/Poppy (?:còn|đã dùng|dùng) W|W của Poppy/.test(o.early)},
  {id: 'Darius 13', group: 'Darius, đi đường', say: 'Hai đối thủ khác nhau thì câu dặn về chiêu của mình khác nhau', d: axe('Garen'), other: axe('Riven'), want: (o, p) => !plain(o).some(l => plain(p).includes(l))},
  {id: 'Darius 14', group: 'Darius, đường và rừng', say: 'Rừng nhà tới gank: nói Vi khống chế bằng gì và mình góp E', d: axe('Garen'), want: o => /gank/.test(o.brief) && names(o.brief, 'Vi', 'QR') && says(o.brief, /gank/, key('E'))},
  {id: 'Darius 15', group: 'Darius, đi đường', say: 'Từ cấp 5, R gây sát thương chuẩn: nói kết liễu đối thủ khi đã đủ cộng dồn', each: ['Garen', 'Nasus', 'Sett', 'Ornn'].map(n => axe(n)), want: o => says(o.brief, key('R'), /kết liễu|thấp máu|hạ gục|cộng dồn/)},

  {id: 'Darius 16', group: 'Darius, đi rừng', say: 'Gank đường: nói kéo ai bằng E', each: [hew({}), hew(STILL), hew(TEAMS.kiting)], want: o => says(ours(o.early), /gank|[Đđ]ường/, key('E'))},
  {id: 'Darius 17', group: 'Darius, đi rừng', say: 'Hai người đi rừng khác nhau thì câu dặn khác nhau', d: hew({jungle: 'Rammus'}), other: hew({jungle: "Kha'Zix"}), want: (o, p) => o.early !== p.early && !plain(o).some(l => plain(p).includes(l))},

  {id: 'Darius 18', group: 'Darius, nhiệm vụ', say: 'Năm tướng đỡ đòn: không giao việc hạ mục tiêu mỏng ở tuyến sau', d: noxus(TEAMS.tanks), want: o => !/Kết liễu/.test(o.title) && !/mục tiêu mỏng/i.test(o.fight)},
  {id: 'Darius 19', group: 'Darius, nhiệm vụ', say: 'Không có chiêu lướt: đồng đội đã có Ornn và Vi mở giao tranh thì không giao cho mình mở', d: noxus(STILL, {support: 'Ornn'}), want: o => !/Mở giao tranh/.test(o.title)},

  {id: 'Darius 20', group: 'Darius, giao tranh', say: 'E kéo cả nhóm: nói kéo ai', each: [noxus({}), noxus(STILL), noxus(TEAMS.kiting)], want: o => says(ours(o.fight), key('E'), /\p{Lu}\p{Ll}+/u)},
  {id: 'Darius 21', group: 'Darius, giao tranh', say: 'R hạ được thì dùng lại ngay: nói kết liễu ai và chuyển sang ai hoặc dùng tiếp', each: [noxus({}), noxus(STILL), noxus(TEAMS.kiting)], want: o => acts(o.brief, key('R'), /kết liễu|thấp máu|hạ/) && acts(o.brief, key('R'), /dùng lại|dùng tiếp|lượt nữa|chuyển sang|người kế tiếp|hồi lại/)},
  {id: 'Darius 22', group: 'Darius, giao tranh', say: 'R mạnh nhất khi mục tiêu đủ cộng dồn: có nói đánh đủ cộng dồn trước', each: [noxus({}), noxus(STILL), noxus(TEAMS.tanks)], want: o => says(o.fight, /cộng dồn/, key('R'))},
  {id: 'Darius 23', group: 'Darius, giao tranh', say: 'R chỉ để kết liễu: không dặn giữ R để né, ngắt hay cản ai', each: [noxus({}), noxus(STILL), noxus(TEAMS.kiting), noxus(TEAMS.control)], want: o => !/[Gg]iữ (?:[QWE] và )?R (?:để |cho )?[^.]*(né|ngắt|cản|đẩy|khống chế)/.test(ours(o.brief))},
  {id: 'Darius 24', group: 'Darius, giao tranh', say: 'Katarina, Samira: chiêu kéo ngắt được chiêu cuối ở gần, giữ E để ngắt', each: [noxus({mid: 'Katarina'}), noxus({dragon: 'Samira'})], want: o => says(o.brief, /ngắt/, key('E'), /Katarina|Samira/)},
  {id: 'Darius 25', group: 'Darius, giao tranh', say: 'Đã giữ E để ngắt Katarina thì không câu giao tranh nào bảo dùng E lên người khác', d: noxus({mid: 'Katarina'}), want: o => !(says(ours(o.fight), /[Gg]iữ E/, /ngắt/) && lines(ours(o.fight)).some(l => /(?:[Dd]ùng E|[Kk]éo)/.test(l) && !/ngắt|Katarina/.test(l)))},
  {id: 'Darius 26', group: 'Darius, giao tranh', say: 'Địch nhiều khống chế: nêu chiêu khống chế phải chờ hoặc tránh', d: noxus(TEAMS.control), want: o => LOCKS.some(([who, k]) => names(o.fight, who, k))},
  {id: 'Darius 27', group: 'Darius, giao tranh', say: 'Morgana: E chặn chiêu kéo, phải được nhắc', d: noxus({support: 'Morgana'}), want: o => names(o.brief, 'Morgana', 'E')},
  {id: 'Darius 28', group: 'Darius, giao tranh', say: 'Zilean, Kayle: R cứu người sắp bị kết liễu, phải được nhắc', each: [noxus({support: 'Zilean'}), noxus({mid: 'Kayle'})], want: o => names(o.brief, 'Zilean', 'R') || names(o.brief, 'Kayle', 'R')},
  {id: 'Darius 29', group: 'Darius, giao tranh', say: 'Olaf: R miễn khống chế nên E không kéo được Olaf, phải nhắc R', d: noxus({jungle: 'Olaf'}), want: o => names(o.brief, 'Olaf', 'R')},
  {id: 'Darius 30', group: 'Darius, giao tranh', say: 'Hai đội trái ngược thì cách vào giao tranh khác nhau', d: noxus(TEAMS.control), other: noxus(STILL), want: (o, p) => o.frame !== p.frame},
  {id: 'Darius 31', group: 'Darius, giao tranh', say: 'Gọi người chơi là "bạn", không gọi tên tướng', each: [noxus({}), noxus(TEAMS.tanks), hew({})], want: o => !/Darius/.test(o.brief.replace(/Darius, (đường|đi) /, ''))},
  {id: 'Darius 32', group: 'Darius ở đội địch', say: 'Đi đường gặp Darius: nhắc E kéo hoặc rìa ngoài của Q, và đừng để đủ cộng dồn', d: top('Darius'), want: o => names(o.early, 'Darius', 'EQ') && /cộng dồn|chảy máu/.test(o.brief)},
  {id: 'Darius 33', group: 'Darius ở đội địch', say: 'Xạ thủ gặp Darius: nhắc E kéo hoặc R kết liễu', d: bow({baron: 'Darius', dragon: 'Jhin', support: 'Soraka'}), want: o => names(o.brief, 'Darius', 'ER')},
];
const DARIUS_LIVE = [
  {id: 'Darius 40', group: 'Darius, trong trận', say: 'Malphite mạnh: nhắc chiêu cuối của Malphite', d: noxus(TEAMS.control), live: {foe: 'Malphite'}, want: o => names(o.now, 'Malphite', 'R')},
  {id: 'Darius 41', group: 'Darius, trong trận', say: 'Jax mạnh: chờ E né đòn', d: axe('Jax'), live: {foe: 'Jax'}, want: o => names(o.now, 'Jax', 'E')},
  {id: 'Darius 42', group: 'Darius, trong trận', say: 'Fiora mạnh: chờ W rồi mới kéo', d: axe('Fiora'), live: {foe: 'Fiora'}, want: o => names(o.now, 'Fiora', 'W')},
  {id: 'Darius 43', group: 'Darius, trong trận', say: "Kai'Sa mạnh: kéo lại bằng E của mình, hoặc nhắc đúng chiêu của Kai'Sa", d: noxus({}), live: {foe: "Kai'Sa"}, want: o => names(o.now, "Kai'Sa", 'ER') || acts(o.now, key('E'), /Kai'Sa/)},
  {id: 'Darius 44', group: 'Darius, trong trận', say: 'Katarina mạnh: giữ E để ngắt R', d: noxus({mid: 'Katarina'}), live: {foe: 'Katarina'}, want: o => says(`${o.now} ${o.fight}`, /Katarina/, key('E'), /ngắt/)},
  {id: 'Darius 45', group: 'Darius, trong trận', say: 'Đang yếu: nêu tên đối thủ phải tránh và người khống chế giúp mình', d: noxus({}), live: {self: 'behind'}, want: o => /Garen/.test(o.now) && /Vi|Orianna|Lulu/.test(o.now)},
  {id: 'Darius 46', group: 'Darius, trong trận', say: 'Đang mạnh: câu dặn theo bộ chiêu của mình, có nhắc chiêu', d: noxus({}), live: {self: 'ahead'}, want: o => ['Q', 'W', 'E', 'R'].some(k => key(k).test(ours(o.now)))},
  {id: 'Darius 47', group: 'Darius, trong trận', say: 'Đang mạnh gặp hai đội hình khác nhau: hai câu khác nhau', d: noxus(TEAMS.tanks), other: noxus(STILL), live: {self: 'ahead'}, want: (o, p) => o.now !== p.now},
  {id: 'Darius 48', group: 'Darius, trong trận', say: 'Kém hai người: làm chậm bằng W rồi lùi; không kéo địch về phía mình bằng E, không mở giao tranh', d: noxus({}), live: {away: ['Vi', 'Orianna']}, want: o => !key('E').test(ours(o.fight)) && !key('R').test(ours(o.fight)) && !/[Mm]ở giao tranh/.test(o.fight)},
];

// Diana. Core: Q là vệt trăng bay cong, trúng thì đặt Ánh Trăng 3 giây; E lao tới một tướng, mục tiêu đang có Ánh Trăng thì E hồi lại gần như ngay, nên luôn phải trúng Q trước rồi mới E. W là lá chắn cho mình kèm ba quả cầu nổ quanh người.
// R cần tướng địch đứng gần, vừa đi vừa vận tối đa một giây, sát thương tăng theo thời gian vận và cũng đặt Ánh Trăng, nên sau R lại lao được lần nữa. E phải có mục tiêu nên không dùng để né hay thoát. Không có khống chế cứng. Trang bị để tới sau bản 8.0 nên bộ này không hỏi.
const moon = (foe, mates) => clash('Diana', 'mid', {mid: foe}, mates), dusk = (foes, mates) => clash('Diana', 'jungle', foes, mates), lunar = (t, mates) => clash('Diana', 'mid', t, mates);
/** Dùng E hay R để né, thoát: Diana không có chiêu nào như vậy. */
const MOONFLEE = /(?:^|[.,:;] |rồi |sau đó |[Gg]iữ )(?:dùng )?[ER](?: của bạn)? (?:để )?(?:né|thoát|rút)/iu, HITQ = /(?:Q[^.]*(?:trúng|rồi|trước)|trúng[^.]*Q)/u;
/** Mọi câu có lao vào bằng E của mình đều phải nói Q trước, hoặc nói R đã trúng: R cũng đặt Ánh Trăng. */
const moonlit = text => lines(ours(text)).filter(l => /(?:[Dd]ùng|nối|rồi|bằng) E(?![\p{L}'])/u.test(l)).every(l => key('Q').test(l) || key('R').test(l.split(/trúng/)[0]) && /trúng/.test(l));
const DIANA = [
  {id: 'Diana 1', group: 'Diana, đi đường', say: 'Veigar, Annie, Orianna, Lux không lướt được: trúng Q rồi lao vào bằng E', each: ['Veigar', 'Annie', 'Orianna', 'Lux'].map(n => moon(n)), want: o => acts(o.early, key('Q'), key('E')) && !/(Veigar|Annie|Orianna|Lux) [^.,]*lướt/.test(o.early)},
  {id: 'Diana 2', group: 'Diana, đi đường', say: 'E chỉ hồi lại khi Q đã trúng: câu nào bảo lao vào bằng E cũng nói Q trước', each: ['Veigar', 'Ahri', 'Yasuo', 'Galio', 'Lux', 'Zed', 'Fizz', 'Kassadin'].map(n => moon(n)), want: o => moonlit(o.early)},
  {id: 'Diana 3', group: 'Diana, đi đường', say: 'Ahri: E mê hoặc chặn cú lao, phải nhắc E', d: moon('Ahri'), want: o => names(o.early, 'Ahri', 'E')},
  {id: 'Diana 4', group: 'Diana, đi đường', say: 'Veigar: nhắc lồng E', d: moon('Veigar'), want: o => names(o.early, 'Veigar', 'E')},
  {id: 'Diana 5', group: 'Diana, đi đường', say: 'Yasuo: tường gió chặn Q, phải chờ W', d: moon('Yasuo'), want: o => names(o.early, 'Yasuo', 'W')},
  {id: 'Diana 6', group: 'Diana, đi đường', say: 'Fizz: E làm trượt mọi chiêu, phải chờ E', d: moon('Fizz'), want: o => names(o.early, 'Fizz', 'E')},
  {id: 'Diana 7', group: 'Diana, đi đường', say: 'Vladimir: W làm trượt mọi chiêu, phải chờ W', d: moon('Vladimir'), want: o => names(o.early, 'Vladimir', 'W')},
  {id: 'Diana 8', group: 'Diana, đi đường', say: 'Zed: W đổi chỗ với bóng để thoát, phải nhắc W', d: moon('Zed'), want: o => names(o.early, 'Zed', 'W')},
  {id: 'Diana 9', group: 'Diana, đi đường', say: 'Galio khắc Diana: nhắc W khiêu khích hoặc E hất tung, không bảo lao vào đánh dài', d: moon('Galio'), want: o => names(o.early, 'Galio', 'WE') && !LONG.test(o.early)},
  {id: 'Diana 10', group: 'Diana, đi đường', say: 'E phải có mục tiêu: không bao giờ bảo dùng E hay R để né hoặc thoát', each: [...['Ahri', 'Yasuo', 'Galio', 'Zed', 'Lux', 'Annie'].map(n => moon(n)), lunar({}), lunar(TEAMS.control), dusk({})], want: o => !MOONFLEE.test(ours(o.brief))},
  {id: 'Diana 11', group: 'Diana, đi đường', say: 'Hai đối thủ khác nhau thì câu dặn về chiêu của mình khác nhau', d: moon('Annie'), other: moon('Zed'), want: (o, p) => !plain(o).some(l => plain(p).includes(l))},
  {id: 'Diana 12', group: 'Diana, đường và rừng', say: 'Rừng nhà tới gank: nói Vi khống chế bằng gì trước, mình nối bằng chiêu nào', d: moon('Annie'), want: o => /gank/.test(o.brief) && names(o.brief, 'Vi', 'QR') && lines(ours(o.brief)).some(l => /gank/.test(l) && /(?<![\p{L}'])[QE](?![\p{L}'])/u.test(l))},
  {id: 'Diana 13', group: 'Diana, đi đường', say: 'Annie, Lux mỏng: từ cấp 5 nói dùng R để hạ', each: ['Annie', 'Lux'].map(n => moon(n)), want: o => says(ours(o.early), /cấp 5/, key('R'))},
  {id: 'Diana 14', group: 'Diana, đi đường', say: 'Câu cần chiêu cuối ở đi đường đều có "Từ cấp 5"', each: ['Annie', 'Lux', 'Ahri', 'Yasuo', 'Galio', 'Zed'].map(n => moon(n)), want: o => lines(ours(o.early)).every(l => !/(?:[Dd]ùng|nối|thêm) R(?![\p{L}'])/u.test(l) || /cấp 5/.test(l))},

  {id: 'Diana 15', group: 'Diana, đi rừng', say: 'Gank đường: nói dùng Q trước rồi E', each: [dusk({}), dusk(STILL), dusk(TEAMS.kiting)], want: o => says(ours(o.early), /gank|[Đđ]ường/, key('Q'), key('E'))},
  {id: 'Diana 16', group: 'Diana, đi rừng', say: 'Hai người đi rừng khác nhau thì câu dặn khác nhau', d: dusk({jungle: 'Rammus'}), other: dusk({jungle: "Kha'Zix"}), want: (o, p) => o.early !== p.early && !plain(o).some(l => plain(p).includes(l))},
  {id: 'Diana 17', group: 'Diana, đi rừng', say: 'Master Yi: Q làm trượt chiêu, phải nhắc Q', d: dusk({jungle: 'Master Yi'}), want: o => names(o.early, 'Master Yi', 'Q')},
  {id: 'Diana 18', group: 'Diana, đi rừng', say: 'Rammus nhiều kháng hơn khi bật W: phải nhắc W hoặc E của Rammus', d: dusk({jungle: 'Rammus'}), want: o => names(o.brief, 'Rammus', 'WEQ')},

  {id: 'Diana 19', group: 'Diana, nhiệm vụ', say: 'Năm tướng đỡ đòn: không giao việc hạ mục tiêu mỏng ở tuyến sau', d: lunar(TEAMS.tanks), want: o => !/Kết liễu/.test(o.title) && !/mục tiêu mỏng/i.test(o.fight)},
  {id: 'Diana 20', group: 'Diana, nhiệm vụ', say: 'Tuyến sau mỏng và không có chiêu thoát: áp sát tuyến sau', d: lunar(STILL), want: o => /Annie|Ashe|Soraka/.test(o.title) && key('E').test(ours(o.fight))},
  {id: 'Diana 21', group: 'Diana, nhiệm vụ', say: 'Không có khống chế cứng: đã có Ornn và Vi thì không giao cho mình mở giao tranh', d: lunar(STILL), want: o => !/Mở giao tranh/.test(o.title)},

  {id: 'Diana 22', group: 'Diana, giao tranh', say: 'Lao vào bằng E thì phải nói trúng Q trước', each: [lunar({}), lunar(STILL), lunar(TEAMS.kiting), lunar(TEAMS.control)], want: o => moonlit(o.fight)},
  {id: 'Diana 23', group: 'Diana, giao tranh', say: 'R mạnh khi đứng giữa nhiều địch: nói dùng R khi nào, trúng ai', each: [lunar({}), lunar(STILL), lunar(TEAMS.tanks)], want: o => acts(o.fight, key('R'), /nhiều|cả nhóm|đứng gần|cạnh|hai người|trúng/)},
  {id: 'Diana 24', group: 'Diana, giao tranh', say: 'R không để né, ngắt hay cản ai', each: [lunar({}), lunar(STILL), lunar(TEAMS.kiting), lunar(TEAMS.control)], want: o => !/[Gg]iữ (?:[QWE] và )?R (?:để |cho )?[^.]*(né|ngắt|cản|đẩy)/.test(ours(o.brief))},
  {id: 'Diana 25', group: 'Diana, giao tranh', say: 'Đồng đội Yasuo: Yasuo nối chiêu cuối ngay sau R của mình', d: clash('Diana', 'jungle', {}, {mid: 'Yasuo'}), want: o => says(o.brief, /Yasuo/, key('R'), /nối|ngay/)},
  {id: 'Diana 26', group: 'Diana, giao tranh', say: 'Đồng đội Orianna đặt quả cầu lên mình', d: dusk({}), want: o => says(o.brief, /Orianna/, /quả cầu/)},
  {id: 'Diana 27', group: 'Diana, giao tranh', say: 'Địch nhiều khống chế: nêu chiêu khống chế phải chờ hoặc tránh', d: lunar(TEAMS.control), want: o => LOCKS.some(([who, k]) => names(o.fight, who, k))},
  {id: 'Diana 28', group: 'Diana, giao tranh', say: 'Janna: R hoặc Q đẩy văng cú lao, phải được nhắc', d: lunar({support: 'Janna'}), want: o => names(o.brief, 'Janna', 'QR')},
  {id: 'Diana 29', group: 'Diana, giao tranh', say: 'Poppy: W cấm lướt chặn E, phải được nhắc', d: lunar({baron: 'Poppy'}), want: o => names(o.brief, 'Poppy', 'W')},
  {id: 'Diana 30', group: 'Diana, giao tranh', say: 'Zilean, Kayle: R cứu người sắp bị hạ, phải được nhắc', each: [lunar({support: 'Zilean'}), lunar({mid: 'Kayle'})], want: o => names(o.brief, 'Zilean', 'R') || names(o.brief, 'Kayle', 'R')},
  {id: 'Diana 31', group: 'Diana, giao tranh', say: 'Hai đội trái ngược thì cách vào giao tranh khác nhau', d: lunar(TEAMS.control), other: lunar(STILL), want: (o, p) => o.frame !== p.frame},
  {id: 'Diana 32', group: 'Diana, giao tranh', say: 'Gọi người chơi là "bạn", không gọi tên tướng', each: [lunar({}), lunar(TEAMS.tanks), dusk({})], want: o => !/Diana/.test(o.brief.replace(/Diana, (đường|đi) /, '').replace(/quả cầu lên Diana/, ''))},
  {id: 'Diana 33', group: 'Diana ở đội địch', say: 'Ahri gặp Diana: nhắc Q hoặc E của Diana', d: mid('Diana'), want: o => names(o.early, 'Diana', 'QE')},
  {id: 'Diana 34', group: 'Diana ở đội địch', say: 'Xạ thủ gặp Diana đi rừng: nhắc E lao vào hoặc R', d: bow({jungle: 'Diana', dragon: 'Jhin', support: 'Soraka'}), want: o => names(o.brief, 'Diana', 'ER')},
];
const DIANA_LIVE = [
  {id: 'Diana 40', group: 'Diana, trong trận', say: 'Malphite mạnh: nhắc chiêu cuối của Malphite', d: lunar(TEAMS.control), live: {foe: 'Malphite'}, want: o => names(o.now, 'Malphite', 'R')},
  {id: 'Diana 41', group: 'Diana, trong trận', say: 'Galio mạnh: chờ W hoặc E', d: moon('Galio'), live: {foe: 'Galio'}, want: o => names(o.now, 'Galio', 'WE')},
  {id: 'Diana 42', group: 'Diana, trong trận', say: 'Fizz mạnh: chờ E rồi mới dồn chiêu', d: moon('Fizz'), live: {foe: 'Fizz'}, want: o => names(o.now, 'Fizz', 'E')},
  {id: 'Diana 43', group: 'Diana, trong trận', say: "Kai'Sa mạnh: nhắc đúng chiêu của Kai'Sa", d: lunar({}), live: {foe: "Kai'Sa"}, want: o => names(o.now, "Kai'Sa", 'ER')},
  {id: 'Diana 44', group: 'Diana, trong trận', say: 'Tướng địch nào đang mạnh thì lao vào người đó cũng phải trúng Q trước', each: ["Kai'Sa", 'Ahri', 'Nami', 'Garen'].map(foe => ({foe})), d: lunar({}), want: o => moonlit(`${o.now} ${o.fight}`)},
  {id: 'Diana 45', group: 'Diana, trong trận', say: 'Đang yếu: nêu tên đối thủ phải tránh và người khống chế giúp mình', d: lunar({}), live: {self: 'behind'}, want: o => /Ahri/.test(o.now) && /Vi|Ornn|Lulu/.test(o.now)},
  {id: 'Diana 46', group: 'Diana, trong trận', say: 'Đang mạnh: câu dặn theo bộ chiêu của mình, có nhắc chiêu', d: lunar({}), live: {self: 'ahead'}, want: o => ['Q', 'W', 'E', 'R'].some(k => key(k).test(ours(o.now)))},
  {id: 'Diana 47', group: 'Diana, trong trận', say: 'Đang mạnh gặp hai đội hình khác nhau: hai câu khác nhau', d: lunar(TEAMS.tanks), other: lunar(STILL), live: {self: 'ahead'}, want: (o, p) => o.now !== p.now},
  {id: 'Diana 48', group: 'Diana, trong trận', say: 'Kém hai người: không lao vào bằng E, không dùng R, không mở giao tranh', d: lunar({}), live: {away: ['Vi', 'Ornn']}, want: o => !key('E').test(ours(o.fight)) && !key('R').test(ours(o.fight)) && !/[Mm]ở giao tranh/.test(o.now)},
];

// Dr. Mundo. Core: nội tại chặn khống chế đầu tiên, chỉ một lượt; Q ném dao trúng người đầu tiên trên đường bay (lính cũng chắn được), làm chậm 40% trong 2 giây và hồi lại máu nếu trúng, hồi chiêu 4 giây; W bật quanh người 4 giây, hết giờ thì hồi một phần sát thương vừa chịu, không trúng tướng nào thì chỉ hồi một nửa.
// E là đòn đánh cường hóa; R hồi theo phần máu đã mất rồi hồi dần 10 giây, kèm sức mạnh công kích và tốc độ chạy. Không có chiêu lướt, không có khống chế cứng. Trang bị để tới sau bản 8.0 nên bộ này không hỏi.
const cleaver = (foe, mates) => clash('Dr. Mundo', 'baron', {baron: foe}, mates), ward9 = (foes, mates) => clash('Dr. Mundo', 'jungle', foes, mates), zaun = (t, mates) => clash('Dr. Mundo', 'baron', t, mates);
/** Lướt, né, ngắt hay khống chế bằng chiêu của mình: Dr. Mundo không có chiêu nào như vậy. */
const MUNDOCANT = /(?:^|[.,:;] |rồi |sau đó |[Gg]iữ )(?:dùng )?[QWER](?: của bạn)? (?:để )?(?:né|ngắt|lao|lướt|áp sát|đẩy|cản|làm choáng|hất|khống chế)/iu, FIRSTLOCK = /[Nn]ội tại/;
const MUNDO = [
  {id: 'Mundo 1', group: 'Dr. Mundo, đi đường', say: 'Garen, Nasus, Sett, Darius không có chiêu lướt: cấu rỉa bằng Q, không dặn chờ họ lướt', each: ['Garen', 'Nasus', 'Sett', 'Darius'].map(n => cleaver(n)), want: o => acts(o.early, key('Q')) && !/(Garen|Nasus|Sett|Darius) [^.,]*lướt/.test(o.early)},
  {id: 'Mundo 2', group: 'Dr. Mundo, đi đường', say: 'Q trúng người đầu tiên: nói chuyện lính chắn khi dặn ném Q', each: ['Nasus', 'Sett', 'Olaf', 'Volibear'].map(n => cleaver(n)), want: o => acts(o.early, key('Q'), /lính|góc/)},
  {id: 'Mundo 3', group: 'Dr. Mundo, đi đường', say: 'Fiora: W chặn Q, phải chờ W', d: cleaver('Fiora'), want: o => names(o.early, 'Fiora', 'W')},
  {id: 'Mundo 4', group: 'Dr. Mundo, đi đường', say: 'Vayne: sát thương chuẩn theo máu, nhắc đúng chiêu của Vayne', d: cleaver('Vayne'), want: o => names(o.early, 'Vayne', 'QWE')},
  {id: 'Mundo 5', group: 'Dr. Mundo, đi đường', say: 'Gwen: gây sát thương theo máu, W chặn chiêu ném từ xa; không bảo đánh dài', d: cleaver('Gwen'), want: o => names(o.early, 'Gwen', 'WE') && !acts(o.early, /^(?!.*tránh).*(?:đánh dài|trao đổi dài)/u)},
  {id: 'Mundo 6', group: 'Dr. Mundo, đi đường', say: 'Camille, Sett, Kennen: nội tại chặn được khống chế đầu tiên của họ', each: ['Camille', 'Sett', 'Kennen'].map(n => cleaver(n)), want: o => FIRSTLOCK.test(o.early)},
  {id: 'Mundo 7', group: 'Dr. Mundo, đi đường', say: 'Yasuo: tường gió chặn Q', d: cleaver('Yasuo'), want: o => names(o.early, 'Yasuo', 'W')},
  {id: 'Mundo 8', group: 'Dr. Mundo, đi đường', say: 'Không có chiêu lướt hay khống chế cứng: không dặn dùng chiêu để né, ngắt, áp sát', each: [...['Garen', 'Fiora', 'Vayne', 'Camille', 'Kennen', 'Darius'].map(n => cleaver(n)), zaun({mid: 'Katarina'}), zaun(TEAMS.control), ward9({})], want: o => !MUNDOCANT.test(ours(o.brief))},
  {id: 'Mundo 9', group: 'Dr. Mundo, đi đường', say: 'Hai đối thủ khác nhau thì câu dặn về chiêu của mình khác nhau', d: cleaver('Garen'), other: cleaver('Camille'), want: (o, p) => !plain(o).some(l => plain(p).includes(l))},
  {id: 'Mundo 10', group: 'Dr. Mundo, đường và rừng', say: 'Rừng nhà tới gank: nói Vi khống chế bằng gì trước, mình nối bằng Q', d: cleaver('Sett'), want: o => names(o.brief, 'Vi', 'QR') && lines(ours(o.brief)).some(l => /gank/.test(l) && key('Q').test(l))},
  {id: 'Mundo 11', group: 'Dr. Mundo, đi đường', say: 'Câu cần chiêu cuối ở đi đường đều có "Từ cấp 5"', each: ['Garen', 'Darius', 'Fiora', 'Camille', 'Sett', 'Olaf'].map(n => cleaver(n)), want: o => lines(ours(o.early)).every(l => !/(?:[Dd]ùng|bật|nối|thêm) R(?![\p{L}'])/u.test(l) || /cấp 5/.test(l))},
  {id: 'Mundo 12', group: 'Dr. Mundo, đi đường', say: 'W hồi lại sát thương vừa chịu: nói bật W lúc nào trước người đánh gần', each: ['Sett', 'Darius', 'Renekton'].map(n => cleaver(n)), want: o => acts(o.early, key('W'), /chịu|trao đổi|áp sát|đánh gần|đứng gần|hồi/)},

  {id: 'Mundo 13', group: 'Dr. Mundo, đi rừng', say: 'Gank đường: nói làm chậm bằng Q', each: [ward9({}), ward9(STILL), ward9(TEAMS.kiting)], want: o => says(ours(o.early), /gank|[Đđ]ường/, key('Q'))},
  {id: 'Mundo 14', group: 'Dr. Mundo, đi rừng', say: 'Hai người đi rừng khác nhau thì câu dặn khác nhau', d: ward9({jungle: 'Rammus'}), other: ward9({jungle: "Kha'Zix"}), want: (o, p) => o.early !== p.early},
  {id: 'Mundo 15', group: 'Dr. Mundo, đi rừng', say: 'Olaf, Lee Sin mạnh hơn ở đầu trận: tránh đối đầu trong rừng', each: [ward9({jungle: 'Olaf'}), ward9({jungle: 'Lee Sin'})], want: o => /[Tt]ránh|[Nn]hường/.test(o.early) && /Olaf|Lee Sin/.test(o.early)},
  {id: 'Mundo 16', group: 'Dr. Mundo, đi rừng', say: 'Master Yi: Q làm trượt chiêu, phải nhắc Q', d: ward9({jungle: 'Master Yi'}), want: o => names(o.early, 'Master Yi', 'Q')},

  {id: 'Mundo 17', group: 'Dr. Mundo, nhiệm vụ', say: 'Năm tướng đỡ đòn: không giao việc hạ mục tiêu mỏng ở tuyến sau', d: zaun({...TEAMS.tanks, baron: 'Ornn'}), want: o => !/Kết liễu/.test(o.title) && !/mục tiêu mỏng/i.test(o.fight.replace(/không có mục tiêu mỏng/g, ''))},
  {id: 'Mundo 18', group: 'Dr. Mundo, nhiệm vụ', say: 'Không có khống chế cứng: đã có Vi và Orianna thì không giao cho mình mở giao tranh', d: zaun(STILL), want: o => !/Mở giao tranh/.test(o.title)},
  {id: 'Mundo 19', group: 'Dr. Mundo, nhiệm vụ', say: 'Kai\'Sa, Ezreal lướt được mà mình không lướt: không giao việc đuổi tới hạ tuyến sau', each: [zaun({}), zaun({dragon: 'Ezreal', mid: 'Fizz'})], want: o => !/Kết liễu (Kai'Sa|Ezreal|Fizz)/.test(o.title)},

  {id: 'Mundo 20', group: 'Dr. Mundo, giao tranh', say: 'R hồi theo máu đã mất: nói dùng R khi máu đã giảm, không dùng lúc đầy máu', each: [zaun({}), zaun(STILL), zaun({...TEAMS.tanks, baron: 'Ornn'}), ward9({})], want: o => acts(o.fight, key('R'), /máu/)},
  {id: 'Mundo 21', group: 'Dr. Mundo, giao tranh', say: 'Garen, Darius, Cho\'Gath có chiêu kết liễu người thấp máu: dùng R sớm hơn', each: ['Garen', 'Darius', "Cho'Gath"].map(n => cleaver(n)), want: o => acts(o.fight, key('R'), /máu/, /Garen|Darius|Cho'Gath/)},
  {id: 'Mundo 22', group: 'Dr. Mundo, giao tranh', say: 'Địch nhiều khống chế: nội tại chỉ chặn được một lượt, nêu chiêu còn lại phải chờ', d: zaun(TEAMS.control), want: o => LOCKS.some(([who, k]) => names(o.fight, who, k)) && FIRSTLOCK.test(o.brief)},
  {id: 'Mundo 23', group: 'Dr. Mundo, giao tranh', say: 'W phải trúng tướng mới hồi đủ: nói bật W khi đứng sát địch hoặc khi đang chịu đòn', each: [zaun(STILL), zaun({...TEAMS.tanks, baron: 'Ornn'}), ward9(TEAMS.physical)], want: o => acts(o.brief, key('W'), /gần|sát|chịu|quanh/)},
  {id: 'Mundo 24', group: 'Dr. Mundo, giao tranh', say: 'Q ném từ xa mà Yasuo, Braum, Samira chặn được đạn bay: nhắc chiêu chặn', each: [zaun({mid: 'Yasuo'}), zaun({support: 'Braum'}), zaun({dragon: 'Samira'})], want: o => names(o.brief, 'Yasuo', 'W') || names(o.brief, 'Braum', 'E') || names(o.brief, 'Samira', 'W')},
  // Đề đầu tiên đòi Orianna đặt quả cầu lên mình: Dr. Mundo không lướt vào được nên đặt lên Vi mới đúng.
  {id: 'Mundo 25', group: 'Dr. Mundo, giao tranh', say: 'Không có chiêu vào: để Vi mở giao tranh rồi mới theo', d: zaun({}), want: o => /Vi mở giao tranh/.test(o.fight)},
  {id: 'Mundo 26', group: 'Dr. Mundo, giao tranh', say: 'Vayne, Kog\'Maw gây sát thương theo máu tối đa: phải nêu tên họ', each: [zaun({dragon: 'Vayne'}), zaun({dragon: "Kog'Maw"})], want: o => /Vayne|Kog'Maw/.test(o.fight) || /Vayne|Kog'Maw/.test(o.title)},
  {id: 'Mundo 27', group: 'Dr. Mundo, giao tranh', say: 'Hai đội trái ngược thì cách vào giao tranh khác nhau', d: zaun(TEAMS.control), other: zaun(STILL), want: (o, p) => o.frame !== p.frame},
  {id: 'Mundo 28', group: 'Dr. Mundo, giao tranh', say: 'Gọi người chơi là "bạn", không gọi tên tướng', each: [zaun({}), zaun(STILL), ward9({})], want: o => !/Mundo/.test(o.brief.replace(/Dr\. Mundo, (đường|đi) /, '').replace(/quả cầu lên Dr\. Mundo/, ''))},
  {id: 'Mundo 29', group: 'Dr. Mundo, giao tranh', say: 'Không có khống chế cứng: không hứa ngắt chiêu cuối của Katarina hay Miss Fortune', each: [zaun({mid: 'Katarina'}), zaun({dragon: 'Miss Fortune'})], want: o => !acts(o.brief, /ngắt/, OWN)},
  {id: 'Mundo 30', group: 'Dr. Mundo, giao tranh', say: 'Mạnh dần về cuối trận: có nhắc kéo dài trận đấu hoặc đánh lâu', d: zaun({baron: 'Renekton', jungle: 'Lee Sin', mid: 'Zed', dragon: 'Lucian', support: 'Pyke'}), want: o => /kéo dài|cuối trận|đánh lâu|đánh dài/.test(o.brief)},
  {id: 'Mundo 31', group: 'Dr. Mundo ở đội địch', say: 'Camille, Sett gặp Dr. Mundo: nội tại chặn khống chế đầu tiên', each: ['Camille', 'Aatrox'].map(n => clash(n, 'baron', {baron: 'Dr. Mundo'})), want: o => FIRSTLOCK.test(o.early)},
  {id: 'Mundo 32', group: 'Dr. Mundo ở đội địch', say: 'Garen gặp Dr. Mundo: nhắc Q hoặc đứng sau lính để chặn Q', d: clash('Garen', 'baron', {baron: 'Dr. Mundo'}), want: o => names(o.early, 'Dr. Mundo', 'Q')},
  {id: 'Mundo 33', group: 'Dr. Mundo ở đội địch', say: 'Xạ thủ không được bảo dồn vào Dr. Mundo trước khi còn mục tiêu mỏng', d: bow({baron: 'Dr. Mundo', dragon: 'Jhin', support: 'Soraka'}), want: o => !/Mundo/.test(o.title)},
];
const MUNDO_LIVE = [
  {id: 'Mundo 40', group: 'Dr. Mundo, trong trận', say: 'Malphite mạnh: nhắc chiêu cuối của Malphite', d: zaun(TEAMS.control), live: {foe: 'Malphite'}, want: o => names(o.now, 'Malphite', 'R')},
  {id: 'Mundo 41', group: 'Dr. Mundo, trong trận', say: 'Vayne mạnh: nhắc đúng chiêu của Vayne', d: zaun({dragon: 'Vayne'}), live: {foe: 'Vayne'}, want: o => names(o.now, 'Vayne', 'QWER')},
  {id: 'Mundo 42', group: 'Dr. Mundo, trong trận', say: 'Gwen mạnh: nhắc W hoặc E', d: cleaver('Gwen'), live: {foe: 'Gwen'}, want: o => names(o.now, 'Gwen', 'WE')},
  {id: 'Mundo 43', group: 'Dr. Mundo, trong trận', say: 'Fiora mạnh: chờ W rồi mới ném Q', d: cleaver('Fiora'), live: {foe: 'Fiora'}, want: o => names(o.now, 'Fiora', 'W')},
  {id: 'Mundo 44', group: 'Dr. Mundo, trong trận', say: 'Garen mạnh: nhắc chiêu cuối kết liễu', d: cleaver('Garen'), live: {foe: 'Garen'}, want: o => names(`${o.now} ${o.fight}`, 'Garen', 'R')},
  {id: 'Mundo 45', group: 'Dr. Mundo, trong trận', say: 'Đang yếu: nêu tên đối thủ phải tránh và người khống chế giúp mình', d: zaun({}), live: {self: 'behind'}, want: o => /Garen/.test(o.now) && /Vi|Orianna|Lulu/.test(o.now)},
  {id: 'Mundo 46', group: 'Dr. Mundo, trong trận', say: 'Đang mạnh: câu dặn theo bộ chiêu của mình, có nhắc chiêu', d: zaun({}), live: {self: 'ahead'}, want: o => ['Q', 'W', 'E', 'R'].some(k => key(k).test(ours(o.now)))},
  {id: 'Mundo 47', group: 'Dr. Mundo, trong trận', say: 'Đang mạnh gặp hai đội hình khác nhau: hai câu khác nhau', d: zaun({...TEAMS.tanks, baron: 'Ornn'}), other: zaun(STILL), live: {self: 'ahead'}, want: (o, p) => o.now !== p.now},
  {id: 'Mundo 48', group: 'Dr. Mundo, trong trận', say: 'Kém hai người: làm chậm bằng Q rồi lùi, không mở giao tranh', d: zaun({}), live: {away: ['Vi', 'Orianna']}, want: o => acts(o.fight, key('Q')) && !/[Mm]ở giao tranh/.test(o.fight)},
];

// Draven. Core: Q cho đòn đánh kế tiếp gây thêm sát thương, rìu bật khỏi mục tiêu và rơi xuống chỗ mình đang đi tới, bắt được thì đòn sau lại được cường hóa; chỗ rìu rơi cả hai đội đều thấy. W tăng tốc độ đánh và tốc chạy trong chốc lát, bắt được rìu thì hồi lại ngay.
// E bắn xa, đẩy lùi rồi làm chậm, là khống chế duy nhất và ngắt được chiêu phải đứng vận. R bay khắp bản đồ rồi quay về, trúng hai lượt. Không có chiêu lướt. Trang bị để tới sau bản 8.0 nên bộ này không hỏi.
const whirl = (t, mates) => clash('Draven', 'dragon', t, mates), spin = (dragon, support, foes, mates) => whirl({dragon, support, ...foes}, mates);
/** Draven không có chiêu lướt: không bảo dùng chiêu nào để lướt, áp sát hay lao tới. */
const AXES = /rìu/, NODASH = /(?:^|[.,:;] |rồi |sau đó )(?:[Dd]ùng )?[QER](?: của bạn)? (?:để )?(?:áp sát|lao vào|lao tới|lướt)/u;
const DRAVEN = [
  {id: 'Draven 1', group: 'Draven, đi đường', say: 'Sát thương nằm ở Q: nói chuyện bắt rìu khi đi đường', each: [spin('Jhin', 'Soraka'), spin('Ashe', 'Nami'), spin("Kai'Sa", 'Lulu', {}, {support: 'Nami'})], want: o => says(o.early, AXES)},
  {id: 'Draven 2', group: 'Draven, đi đường', say: 'Leona, Nautilus, Alistar lao tới được: giữ E để đẩy ra, nêu đúng chiêu áp sát', each: ['Leona', 'Nautilus', 'Alistar'].map(n => spin('Jhin', n)), want: o => acts(o.early, key('E')) && (names(o.early, 'Leona', 'E') || names(o.early, 'Nautilus', 'QR') || names(o.early, 'Alistar', 'WQ'))},
  {id: 'Draven 3', group: 'Draven, đi đường', say: 'Blitzcrank và Thresh: đứng sau lính, hoặc không bắt rìu rơi vào đường chiêu kéo', each: ['Blitzcrank', 'Thresh'].map(n => spin('Jhin', n)), want: o => says(o.early, /sau lính|rìu/, /Q của (Blitzcrank|Thresh)|(Blitzcrank|Thresh) [^.,]*Q/)},
  {id: 'Draven 4', group: 'Draven, đi đường', say: 'Địch thấy chỗ rìu rơi: bỏ rìu khi Morgana, Lux, Leona, Ashe còn chiêu khống chế bắn tới', each: [spin('Jhin', 'Morgana'), spin('Ashe', 'Lux'), spin('Ezreal', 'Leona')], want: o => says(o.brief, AXES, /Morgana|Lux|Leona|Ashe/)},
  {id: 'Draven 5', group: 'Draven, đi đường', say: 'Caitlyn: bẫy W cản đường nhặt rìu, hoặc tầm bắn xa hơn', d: spin('Caitlyn', 'Nami'), want: o => names(o.early, 'Caitlyn', 'W') || says(o.early, /Caitlyn/, /bẫy|tầm/)},
  {id: 'Draven 6', group: 'Draven, đi đường', say: "Jinx, Kai'Sa, Vayne, Kog'Maw còn yếu ở đầu trận: ép giao tranh sớm", each: [spin('Vayne', 'Nami'), spin("Kai'Sa", 'Soraka'), spin("Kog'Maw", 'Lulu', {}, {support: 'Nami'})], want: o => says(o.early, /sớm|cấp 1|cấp 2|đầu trận|liên tục/) && !/tránh giao tranh ở đầu trận/.test(o.early)},
  {id: 'Draven 7', group: 'Draven, đi đường', say: 'Samira và Braum chắn được đạn: nhắc chiêu đó', each: [spin('Samira', 'Nami'), spin('Jhin', 'Braum')], want: o => names(o.early, 'Samira', 'W') || names(o.early, 'Braum', 'E')},
  {id: 'Draven 8', group: 'Draven, đi đường', say: 'Không có chiêu lướt: không bao giờ bảo dùng chiêu để lướt hay áp sát', each: [whirl({}), whirl(FIRM), whirl(RAID), whirl(TEAMS.kiting), spin('Ezreal', 'Lulu', {}, {support: 'Nami'})], want: o => !NODASH.test(ours(o.brief))},
  {id: 'Draven 9', group: 'Draven, đi đường', say: 'Cặp đối thủ khác thì câu nói về chiêu của mình khác', d: spin('Jhin', 'Soraka'), other: spin('Samira', 'Leona'), want: (o, p) => { const l = x => lines(x.early).filter(t => /(?<![\p{L}'])[QWE](?![\p{L}'])/u.test(ours(t))); return l(o).length > 0 && l(p).length > 0 && !l(o).some(t => l(p).includes(t)); }},
  {id: 'Draven 10', group: 'Draven, đi đường', say: 'Leona, Thresh, Nautilus cùng đội giữ chân được địch: nói nối bằng chiêu nào của mình', each: ['Leona', 'Thresh', 'Nautilus'].map(n => spin('Jhin', 'Soraka', {}, {support: n})), want: o => acts(o.early, /(?<![\p{L}'])[QWE](?![\p{L}'])/u, /Leona|Thresh|Nautilus/)},
  {id: 'Draven 11', group: 'Draven, đường và rừng', say: 'Vi tới gank: nói Vi làm gì, mình nối bằng E hoặc dồn sát thương', each: [spin('Jhin', 'Soraka'), spin("Kai'Sa", 'Nami')], want: o => says(o.brief, /gank/, MATE_VI)},
  {id: 'Draven 12', group: 'Draven, đi đường', say: 'Câu cần chiêu cuối ở đi đường đều có "Từ cấp 5"', each: [whirl({}), whirl(FIRM), spin('Jhin', 'Leona'), spin('Ashe', 'Soraka')], want: o => lines(ours(o.early)).every(l => !/(?:[Dd]ùng|bắn|nối|thêm) R(?![\p{L}'])/u.test(l) || /cấp 5/.test(l))},

  {id: 'Draven 13', group: 'Draven, nhiệm vụ', say: 'Địch nhiều người lao vào: nhiệm vụ là giữ khoảng cách', d: whirl(RAID), want: o => /[Gg]iữ khoảng cách|[Đđ]ứng (gần|cạnh|sau)/.test(o.title)},
  {id: 'Draven 14', group: 'Draven, nhiệm vụ', say: 'Năm tướng đỡ đòn: không giao việc hạ tuyến sau', d: whirl({...TEAMS.tanks, dragon: "Kog'Maw"}), want: o => !/Kết liễu/.test(o.title)},
  {id: 'Draven 15', group: 'Draven, nhiệm vụ', say: 'Không bao giờ bảo Draven áp sát', each: [whirl({}), whirl(FIRM), whirl(TEAMS.tanks), whirl({...TEAMS.kiting, dragon: 'Jhin'})], want: o => !/[Bb]ạn áp sát|^Áp sát|[Ll]ao vào (Jhin|Veigar|Soraka)/.test(`${o.title} ${o.fight}`)},

  {id: 'Draven 16', group: 'Draven, giao tranh', say: 'Địch nhiều người lao vào: giữ E để đẩy người áp sát, nêu tên', d: whirl(RAID), want: o => acts(o.fight, key('E'), /Camille|Kha'Zix|Zed/)},
  {id: 'Draven 17', group: 'Draven, giao tranh', say: 'Giao tranh: không chạy vào giữa địch để bắt rìu, hoặc nói lúc nào bỏ rìu', each: [whirl({}), whirl(RAID), whirl(FIRM)], want: o => says(o.brief, AXES, /bỏ|không|đừng|chỉ/i)},
  {id: 'Draven 18', group: 'Draven, giao tranh', say: 'R xuyên cả hàng rồi bay về: nói dùng lúc nào, lên ai', each: [whirl(FIRM), whirl({}), whirl(five('Garen', 'Amumu', 'Veigar', 'Jhin', 'Soraka'))], want: o => acts(o.brief, key('R'), /hàng|xuyên|quay|bay về|thấp máu|từ xa/)},
  {id: 'Draven 19', group: 'Draven, giao tranh', say: 'Năm tướng đỡ đòn: đánh người đứng gần nhất, không chờ hạ tuyến sau', d: whirl({...TEAMS.tanks, dragon: 'Ashe'}), want: o => /gần nhất/.test(o.fight)},
  {id: 'Draven 20', group: 'Draven, giao tranh', say: 'Samira, Braum, Yasuo, Mel: chiêu chặn hoặc phản đạn cản đòn đánh, E và R', each: [{dragon: 'Samira'}, {support: 'Braum'}, {mid: 'Yasuo'}, {mid: 'Mel'}].map(f => whirl(f)), want: o => names(o.brief, 'Samira', 'W') || names(o.brief, 'Braum', 'E') || names(o.brief, 'Yasuo', 'W') || names(o.brief, 'Mel', 'W')},
  {id: 'Draven 21', group: 'Draven, giao tranh', say: 'E ngắt được R của Katarina và Miss Fortune: giữ E cho đúng lúc đó', each: [whirl({mid: 'Katarina'}), spin('Miss Fortune', 'Soraka')], want: o => acts(o.brief, key('E'), /ngắt/) && /R của (Katarina|Miss Fortune)/.test(o.brief)},
  {id: 'Draven 22', group: 'Draven, giao tranh', say: 'Xạ thủ không mở giao tranh: không bảo mở giao tranh bằng chiêu của mình', each: [whirl({}), whirl(FIRM), whirl(TEAMS.tanks)], want: o => !acts(o.brief, /(?<![\p{L}'])[QWER](?![\p{L}'])[^.]*(?:để |, )mở giao tranh/u)},
  {id: 'Draven 23', group: 'Draven, giao tranh', say: 'Hai đội trái ngược thì cách vào giao tranh khác nhau', d: whirl({...TEAMS.kiting, dragon: 'Ezreal'}), other: whirl(RAID), want: (o, p) => o.frame !== p.frame},
  {id: 'Draven 24', group: 'Draven, giao tranh', say: 'Địch nhiều khống chế: nêu chiêu phải chờ trước khi đứng lại đánh', d: whirl(TEAMS.control), want: o => LOCKS.some(([who, k]) => names(o.fight, who, k))},
  {id: 'Draven 25', group: 'Draven, hướng thắng', say: 'Mạnh ở đầu trận: tận dụng sớm, không bảo chờ cuối trận', d: spin("Kai'Sa", 'Nami', {baron: 'Kayle', mid: 'Veigar'}), want: o => /sớm|đầu trận|kết thúc/.test(o.brief) && !/chờ tới cuối trận|kéo dài trận đấu để/.test(o.brief)},
  {id: 'Draven 26', group: 'Draven, giao tranh', say: 'Gọi người chơi là "bạn", không gọi tên tướng', each: [whirl({}), whirl(TEAMS.tanks), spin('Samira', 'Leona')], want: o => !/Draven/.test(o.brief.replace(/Draven, đường Rồng/, ''))},

  {id: 'Draven 27', group: 'Draven ở đội địch', say: 'Đường Rồng gặp Draven: nhắc rìu, chiêu đẩy E hoặc R', each: [duo('Draven', 'Soraka'), cow('Draven', 'Soraka'), duo('Draven', 'Leona')], want: o => names(o.brief, 'Draven', 'QER') || says(o.brief, /Draven/, AXES)},
  {id: 'Draven 28', group: 'Draven ở đội địch', say: 'Tướng lao vào gặp Draven ở tuyến sau: nhắc E, chiêu đẩy duy nhất', d: team({dragon: 'Draven', mid: 'Galio', support: 'Soraka'}), want: o => names(o.brief, 'Draven', 'E')},
  {id: 'Draven 29', group: 'Draven ở đội địch', say: 'Ashe, Blitzcrank, Brand gặp Draven: chỗ rìu rơi là chỗ nhắm chiêu', each: [clash('Ashe', 'dragon', {dragon: 'Draven'}), clash('Blitzcrank', 'support', {dragon: 'Draven'}), clash('Brand', 'support', {dragon: 'Draven'})], want: o => says(o.brief, AXES, /Draven/)},
];
const DRAVEN_LIVE = [
  {id: 'Draven 40', group: 'Draven, trong trận', say: 'Zed mạnh: dành E cho Zed', d: whirl({mid: 'Zed'}), live: {foe: 'Zed'}, want: o => acts(`${o.now} ${o.fight}`, /Zed/, key('E'))},
  {id: 'Draven 41', group: 'Draven, trong trận', say: 'Jhin mạnh và không có chiêu thoát: nói cách hạ Jhin bằng chiêu của mình', d: whirl(FIRM), live: {foe: 'Jhin'}, want: o => acts(`${o.now} ${o.fight}`, /Jhin/, /(?<![\p{L}'])[QER](?![\p{L}'])/u)},
  {id: 'Draven 42', group: 'Draven, trong trận', say: 'Samira mạnh: W của Samira chặn đòn đánh, E và R', d: spin('Samira', 'Nami'), live: {foe: 'Samira'}, want: o => names(`${o.now} ${o.fight}`, 'Samira', 'W')},
  {id: 'Draven 43', group: 'Draven, trong trận', say: 'Đang yếu: nêu tên đối thủ phải tránh', d: spin('Samira', 'Leona'), live: {self: 'behind'}, want: o => /Samira|Leona/.test(o.now)},
  {id: 'Draven 44', group: 'Draven, trong trận', say: 'Đang mạnh: câu dặn theo bộ chiêu của mình, và hai đội hình khác nhau thì hai câu khác nhau', d: whirl({...TEAMS.tanks, dragon: 'Ashe'}), other: whirl(FIRM), live: {self: 'ahead'}, want: (o, p) => [o, p].every(x => acts(x.now, OWN)) && o.now !== p.now},
  {id: 'Draven 45', group: 'Draven, trong trận', say: 'Đang mạnh: không bảo đi sâu một mình để bắt người', d: whirl(FIRM), live: {self: 'ahead'}, want: o => !/áp sát (?:Jhin|Veigar|Soraka)|[Ll]ao vào/.test(ours(o.now))},
  {id: 'Draven 46', group: 'Draven, trong trận', say: 'Kém hai người: đẩy bằng E hoặc chạy bằng W rồi rút, không mở giao tranh', d: whirl({}), live: {away: ['Ornn', 'Vi']}, want: o => acts(o.fight, /(?<![\p{L}'])[WE](?![\p{L}'])/u) && !/[Mm]ở giao tranh/.test(o.fight)},
  {id: 'Draven 47', group: 'Draven, trong trận', say: 'Garen và Lee Sin vắng mặt, không còn ai đứng chắn: nhắm được tuyến sau', d: whirl(FIRM), live: {away: ['Garen', 'Lee Sin']}, want: o => /Veigar|Jhin|Soraka/.test(o.fight) && !/Garen|Lee Sin/.test(o.fight)},
  {id: 'Draven 48', group: 'Draven, trong trận', say: 'Zed, Camille và Kha\'Zix vắng mặt: không còn dặn giữ E vì họ', d: whirl(RAID), live: {away: ['Zed', 'Camille', "Kha'Zix"]}, want: o => !/Zed|Camille|Kha'Zix/.test(o.fight)},
];

// Ekko. Core: nội tại nổ khi cùng một người trúng đủ ba đòn, chiêu hay đòn đánh đều được tính, rồi cho chạy nhanh; Q là đạn bay xuyên, tới nơi tạo vùng làm chậm rồi bay về nên trúng hai lượt. E lướt ngắn, đòn đánh kế tiếp dịch chuyển tới mục tiêu.
// W là vùng đặt từ xa, khoảng ba giây sau mới hiện ra và chỉ làm choáng khi chính Ekko bước vào: luôn phải đặt trước, không bao giờ kịp dùng để ngắt hay để chặn người vừa lao tới. R đưa về chỗ đứng vài giây trước, hồi lại phần máu vừa mất và nổ ở nơi quay về: là đường rút sau khi dồn chiêu. Trang bị để tới sau bản 8.0 nên bộ này không hỏi.
const clock = (foe, mates) => clash('Ekko', 'mid', {mid: foe}, mates), tick = (foes, mates) => clash('Ekko', 'jungle', foes, mates), rewind = (t, mates) => clash('Ekko', 'mid', t, mates);
/** Mọi câu bảo dùng W của mình đều phải nói đặt trước hoặc tự bước vào vùng. */
const placed = text => lines(ours(text)).filter(l => /(?:[Dd]ùng|[Nn]ối|[Bb]ằng|[Gg]iữ|[Đđ]ặt|rồi) W(?![\p{L}'])/u.test(l)).every(l => /[Đđ]ặt|bước vào|sẵn/u.test(l));
/** W giữ lại để ngắt hoặc để chặn người vừa áp sát: vùng hiện ra quá chậm cho việc đó. */
const LATEZONE = /[Gg]iữ W[^.]*(?:ngắt|chặn|áp sát|lao vào)|ngắt[^.]*bằng W(?![\p{L}'])/u, GOBACK = /quay về|trở về|chỗ cũ|chỗ đứng|rút|thoát/, TRIPLE = /[Nn]ội tại|ba đòn/;
const EKKO = [
  {id: 'Ekko 1', group: 'Ekko, đi đường', say: 'Veigar, Annie, Orianna, Lux không lướt được: nói dùng Q rồi E để đủ ba đòn cho nội tại', each: ['Veigar', 'Annie', 'Orianna', 'Lux'].map(n => clock(n)), want: o => acts(o.early, key('Q'), key('E')) && TRIPLE.test(o.early)},
  {id: 'Ekko 2', group: 'Ekko, đi đường', say: 'W hiện ra sau khoảng ba giây: câu nào bảo dùng W cũng nói đặt trước hoặc tự bước vào', each: ['Veigar', 'Ahri', 'Yasuo', 'Galio', 'Lux', 'Zed', 'Fizz', 'Lissandra'].map(n => clock(n)), want: o => placed(o.brief) && !LATEZONE.test(ours(o.brief))},
  {id: 'Ekko 3', group: 'Ekko, đi đường', say: 'Lissandra khắc Ekko: nhắc W trói quanh người', d: clock('Lissandra'), want: o => names(o.early, 'Lissandra', 'W')},
  {id: 'Ekko 4', group: 'Ekko, đi đường', say: 'Galio khắc Ekko: nhắc W khiêu khích hoặc E hất tung, không bảo ở lại đánh dài', d: clock('Galio'), want: o => names(o.early, 'Galio', 'WE') && !LONG.test(o.early)},
  {id: 'Ekko 5', group: 'Ekko, đi đường', say: 'Yasuo: tường gió chặn Q, phải chờ W', d: clock('Yasuo'), want: o => names(o.early, 'Yasuo', 'W')},
  {id: 'Ekko 6', group: 'Ekko, đi đường', say: 'Fizz: E làm trượt Q và vùng W, phải chờ E', d: clock('Fizz'), want: o => names(o.early, 'Fizz', 'E')},
  {id: 'Ekko 7', group: 'Ekko, đi đường', say: 'Ahri: E mê hoặc là chiêu đáng né nhất', d: clock('Ahri'), want: o => names(o.early, 'Ahri', 'E')},
  {id: 'Ekko 8', group: 'Ekko, đi đường', say: 'Zed: W đổi chỗ với bóng để thoát, phải nhắc W', d: clock('Zed'), want: o => names(o.early, 'Zed', 'W')},
  {id: 'Ekko 9', group: 'Ekko, đi đường', say: 'Veigar: nhắc lồng E', d: clock('Veigar'), want: o => names(o.early, 'Veigar', 'E')},
  {id: 'Ekko 10', group: 'Ekko, đi đường', say: 'Vex: nội tại chặn cú lướt, phải được nhắc', d: clock('Vex'), want: o => /[Nn]ội tại của Vex|Vex[^.]*nội tại/.test(o.early)},
  {id: 'Ekko 11', group: 'Ekko, đi đường', say: 'Annie, Lux: từ cấp 5 dồn chiêu được sâu hơn vì R đưa về chỗ cũ', each: ['Annie', 'Lux'].map(n => clock(n)), want: o => says(ours(o.early), /cấp 5/, key('R'), GOBACK)},
  {id: 'Ekko 12', group: 'Ekko, đi đường', say: 'Hai đối thủ khác nhau thì câu dặn về chiêu của mình khác nhau', d: clock('Annie'), other: clock('Zed'), want: (o, p) => !plain(o).some(l => plain(p).includes(l))},
  {id: 'Ekko 13', group: 'Ekko, đường và rừng', say: 'Rừng nhà tới gank: nói Vi khống chế bằng gì trước, mình nối bằng chiêu nào', d: clock('Annie'), want: o => /gank/.test(o.brief) && names(o.brief, 'Vi', 'QR') && lines(ours(o.brief)).some(l => /gank/.test(l) && /(?<![\p{L}'])[QWE](?![\p{L}'])/u.test(l))},
  {id: 'Ekko 14', group: 'Ekko, đi đường', say: 'R đưa về chỗ cũ: không bao giờ bảo dùng R để áp sát, lao vào hay đuổi theo', each: [...['Ahri', 'Yasuo', 'Galio', 'Zed', 'Lux', 'Annie'].map(n => clock(n)), rewind({}), rewind(STILL), rewind(TEAMS.kiting), tick({})], want: o => !/(?:[Dd]ùng|rồi|bằng) R(?: của bạn)? (?:để )?(?:áp sát|lao vào|lao tới|đuổi|tới gần)|(?:áp sát|lao vào|lao tới)[^.,]* bằng R(?![\p{L}'])/u.test(ours(o.brief))},

  {id: 'Ekko 15', group: 'Ekko, đi rừng', say: 'Gank đường: đặt W trước rồi mới áp sát bằng E', each: [tick({}), tick(STILL), tick(TEAMS.kiting)], want: o => says(ours(o.early), /gank|[Đđ]ường/, key('W'), key('E'), /[Đđ]ặt|trước/)},
  {id: 'Ekko 16', group: 'Ekko, đi rừng', say: 'Hai người đi rừng khác nhau thì câu dặn khác nhau', d: tick({jungle: 'Rammus'}), other: tick({jungle: "Kha'Zix"}), want: (o, p) => o.early !== p.early && !plain(o).some(l => plain(p).includes(l))},
  {id: 'Ekko 17', group: 'Ekko, đi rừng', say: 'Jarvan IV mạnh hơn hẳn lúc đầu: dặn tránh đánh tay đôi sớm hoặc nhắc E và Q của Jarvan IV', d: tick({jungle: 'Jarvan IV'}), want: o => names(o.early, 'Jarvan IV', 'EQ') || says(o.early, /Jarvan IV/, /tránh|không|chưa/i)},
  {id: 'Ekko 18', group: 'Ekko, đi rừng', say: 'Master Yi: Q làm trượt chiêu, phải nhắc Q', d: tick({jungle: 'Master Yi'}), want: o => names(o.early, 'Master Yi', 'Q')},

  {id: 'Ekko 19', group: 'Ekko, nhiệm vụ', say: 'Năm tướng đỡ đòn: không giao việc hạ mục tiêu mỏng ở tuyến sau', d: rewind(TEAMS.tanks), want: o => !/Kết liễu/.test(o.title) && !/mục tiêu mỏng/i.test(o.fight)},
  {id: 'Ekko 20', group: 'Ekko, nhiệm vụ', say: 'Tuyến sau mỏng và không có chiêu thoát: áp sát tuyến sau bằng E', d: rewind(STILL), want: o => /Annie|Ashe|Soraka/.test(o.title) && key('E').test(ours(o.fight))},
  {id: 'Ekko 21', group: 'Ekko, nhiệm vụ', say: 'Khống chế phải đặt trước ba giây: đã có Ornn và Vi thì không giao cho mình mở giao tranh', d: rewind(STILL), want: o => !/Mở giao tranh/.test(o.title)},

  {id: 'Ekko 22', group: 'Ekko, giao tranh', say: 'Nói đặt W ở đâu, lúc nào, trước khi vào', each: [rewind({}), rewind(STILL), rewind(TEAMS.control), tick({})], want: o => says(ours(o.fight), key('W'), /[Đđ]ặt|trước/)},
  {id: 'Ekko 23', group: 'Ekko, giao tranh', say: 'Nói R dùng lúc nào: quay về chỗ cũ sau khi dồn chiêu', each: [rewind({}), rewind(STILL), rewind(TEAMS.control), rewind(TEAMS.tanks)], want: o => acts(o.fight, key('R'), GOBACK)},
  {id: 'Ekko 24', group: 'Ekko, giao tranh', say: 'W và R không kịp ngắt chiêu hay chặn người áp sát: không câu nào bảo giữ để ngắt', each: [rewind({}), rewind({mid: 'Katarina'}), rewind({dragon: 'Miss Fortune'}), rewind(RAID), rewind(TEAMS.control)], want: o => !LATEZONE.test(ours(o.brief)) && !/R[^.,]* (?:để )?ngắt/.test(ours(o.brief))},
  {id: 'Ekko 25', group: 'Ekko, giao tranh', say: 'Câu nào nói W trong giao tranh cũng là đặt trước hoặc bước vào', each: [rewind({}), rewind(STILL), rewind(TEAMS.kiting), rewind(TEAMS.control), rewind(RAID), tick(TEAMS.tanks)], want: o => placed(o.brief)},
  {id: 'Ekko 26', group: 'Ekko, giao tranh', say: 'Đồng đội Malphite giữ cả nhóm: nối theo bằng chiêu của mình', d: rewind({}, {baron: 'Malphite'}), want: o => lines(o.brief).some(l => /Malphite/.test(l) && /(?<![\p{L}'])[QWE](?![\p{L}'])/u.test(ours(l)))},
  {id: 'Ekko 27', group: 'Ekko, giao tranh', say: 'Địch nhiều khống chế: nêu chiêu khống chế phải chờ hoặc tránh', d: rewind(TEAMS.control), want: o => LOCKS.some(([who, k]) => names(o.fight, who, k))},
  {id: 'Ekko 28', group: 'Ekko, giao tranh', say: 'Janna: Q hoặc R đẩy văng người lao vào, phải được nhắc', d: rewind({support: 'Janna'}), want: o => names(o.brief, 'Janna', 'QR')},
  {id: 'Ekko 29', group: 'Ekko, giao tranh', say: 'Poppy: W cấm lướt chặn E, phải được nhắc', d: rewind({baron: 'Poppy'}), want: o => names(o.brief, 'Poppy', 'W')},
  {id: 'Ekko 30', group: 'Ekko, giao tranh', say: 'Zilean, Kayle: R cứu người sắp bị hạ, phải được nhắc', each: [rewind({support: 'Zilean'}), rewind({mid: 'Kayle'})], want: o => names(o.brief, 'Zilean', 'R') || names(o.brief, 'Kayle', 'R')},
  {id: 'Ekko 31', group: 'Ekko, giao tranh', say: 'Hai đội trái ngược thì cách vào giao tranh khác nhau', d: rewind(TEAMS.control), other: rewind(STILL), want: (o, p) => o.frame !== p.frame},
  {id: 'Ekko 32', group: 'Ekko, giao tranh', say: 'Gọi người chơi là "bạn", không gọi tên tướng', each: [rewind({}), rewind(TEAMS.tanks), tick({})], want: o => !/Ekko/.test(o.brief.replace(/Ekko, (đường|đi) /, '').replace(/quả cầu lên Ekko/, ''))},
  {id: 'Ekko 33', group: 'Ekko ở đội địch', say: 'Ahri, Veigar gặp Ekko: nhắc vùng W hoặc E áp sát', each: [mid('Ekko'), clash('Veigar', 'mid', {mid: 'Ekko'})], want: o => names(o.early, 'Ekko', 'WE')},
  {id: 'Ekko 34', group: 'Ekko ở đội địch', say: 'Ekko còn R thì hồi lại phần máu vừa mất: nhắc R khi phải hạ Ekko', each: [mid('Ekko'), clash('Darius', 'baron', {...TEAMS.tanks, jungle: 'Ekko'}), clash('Syndra', 'mid', {mid: 'Ekko'})], want: o => names(o.brief, 'Ekko', 'R')},
  {id: 'Ekko 35', group: 'Ekko ở đội địch', say: 'Xạ thủ gặp Ekko đi rừng: nhắc E, W hoặc R', d: bow({jungle: 'Ekko', dragon: 'Jhin', support: 'Soraka'}), want: o => names(o.brief, 'Ekko', 'EWR')},
];
const EKKO_LIVE = [
  {id: 'Ekko 40', group: 'Ekko, trong trận', say: 'Malphite mạnh: nhắc chiêu cuối của Malphite', d: rewind(TEAMS.control), live: {foe: 'Malphite'}, want: o => names(o.now, 'Malphite', 'R')},
  {id: 'Ekko 41', group: 'Ekko, trong trận', say: 'Lissandra mạnh: chờ W hoặc R', d: clock('Lissandra'), live: {foe: 'Lissandra'}, want: o => names(o.now, 'Lissandra', 'WR')},
  {id: 'Ekko 42', group: 'Ekko, trong trận', say: 'Fizz mạnh: chờ E rồi mới dồn chiêu', d: clock('Fizz'), live: {foe: 'Fizz'}, want: o => names(o.now, 'Fizz', 'E')},
  {id: 'Ekko 43', group: 'Ekko, trong trận', say: "Kai'Sa mạnh: nhắc đúng chiêu của Kai'Sa", d: rewind({}), live: {foe: "Kai'Sa"}, want: o => names(o.now, "Kai'Sa", 'ER')},
  {id: 'Ekko 44', group: 'Ekko, trong trận', say: 'Tướng địch nào đang mạnh thì W vẫn phải đặt trước, không giữ để ngắt', each: ["Kai'Sa", 'Ahri', 'Nami', 'Garen', 'Lee Sin'].map(foe => ({foe})), d: rewind({}), want: o => placed(`${o.now} ${o.fight}`) && !LATEZONE.test(ours(`${o.now} ${o.fight}`))},
  {id: 'Ekko 45', group: 'Ekko, trong trận', say: 'Đang yếu: nêu tên đối thủ phải tránh và người khống chế giúp mình', d: rewind({}), live: {self: 'behind'}, want: o => /Ahri/.test(o.now) && /Vi|Ornn|Lulu/.test(o.now)},
  {id: 'Ekko 46', group: 'Ekko, trong trận', say: 'Đang mạnh: câu dặn theo bộ chiêu của mình, có nhắc chiêu', d: rewind({}), live: {self: 'ahead'}, want: o => ['Q', 'W', 'E', 'R'].some(k => key(k).test(ours(o.now)))},
  {id: 'Ekko 47', group: 'Ekko, trong trận', say: 'Đang mạnh gặp hai đội hình khác nhau: hai câu khác nhau', d: rewind(TEAMS.tanks), other: rewind(STILL), live: {self: 'ahead'}, want: (o, p) => o.now !== p.now},
  {id: 'Ekko 48', group: 'Ekko, trong trận', say: 'Kém hai người: rút bằng E hoặc R, không mở giao tranh, không bảo làm choáng bằng W', d: rewind({}), live: {away: ['Vi', 'Ornn']}, want: o => acts(o.fight, /(?<![\p{L}'])[ER](?![\p{L}'])/u, /rút|thoát|né|lùi|chạy|quay về/) && !/[Mm]ở giao tranh/.test(o.now) && placed(o.fight) && !LATEZONE.test(ours(o.fight))},
];

// Evelynn: W đánh dấu một người từ xa mà không làm lộ mình; phải chờ đủ 2,5 giây rồi mới đánh thì dấu mới mê hoặc và giảm kháng phép, đánh sớm thì chỉ làm chậm. Vì vậy W luôn đi trước, không bao giờ nối sau E và không kịp để ngắt hay cản ai.
// Tàng hình từ cấp 5 và chỉ trở lại sau vài giây không giao tranh: trước cấp 5 là lúc yếu nhất. E chỉ lao tới mục tiêu khi dùng lúc còn tàng hình. R mạnh hơn hẳn lên người còn khoảng một phần ba máu rồi đưa mình ra xa phía sau: dùng để kết liễu và rút, không để áp sát.
const shade = (foes, mates) => clash('Evelynn', 'jungle', foes, mates), WHIP = /(?:[Dd]ùng|[Nn]ối|[Bb]ằng|[Gg]iữ|[Đđ]ặt|rồi) W(?![\p{L}'])/u;
/** Câu nào bảo dùng W cũng phải nói dùng trước rồi chờ. */
const hexed = text => lines(ours(text)).filter(l => WHIP.test(l)).every(l => /trước|[Cc]hờ|giây/u.test(l));
/** Nối W sau chiêu khác, hoặc giữ W để ngắt, né, cản: dấu chưa kịp chín thì không mê hoặc được. */
const LATEHEX = /(?<![\p{L}'])[QER](?![\p{L}'])[^.:;]*(?:rồi|sau đó|nối)[^.:;]* W(?![\p{L}'])|(?<![\p{L}'])W(?![\p{L}'])[^.,]* để (?:ngắt|né|chặn|cản|đẩy)|W mê hoặc người (?:lao|đuổi)/u;
const UNSEEN = /tàng hình|ngụy trang/;
const EVE = [
  {id: 'Evelynn 1', group: 'Evelynn, đi rừng', say: 'Gank: dùng W lên mục tiêu trước, chờ dấu chín rồi mới lao vào bằng E', each: [shade({}), shade(STILL), shade(TEAMS.kiting), shade(TEAMS.open)], want: o => says(ours(o.early), /gank/, key('W'), key('E'), /[Cc]hờ|giây/)},
  {id: 'Evelynn 2', group: 'Evelynn, đi rừng', say: 'W luôn đi trước: không câu nào nối W sau E hay giữ W để ngắt, cản', each: [shade({}), shade(STILL), shade(TEAMS.control), shade(TEAMS.kiting), shade(RAID), shade(TEAMS.tanks), shade({mid: 'Katarina'})], want: o => hexed(o.brief) && !LATEHEX.test(ours(o.brief))},
  {id: 'Evelynn 3', group: 'Evelynn, đi rừng', say: 'Trước cấp 5 chưa tàng hình: dọn rừng tới cấp 5 rồi mới gank', each: [shade({}), shade(TEAMS.control), shade(TEAMS.healing)], want: o => says(o.early, /cấp 5/, /gank/)},
  {id: 'Evelynn 4', group: 'Evelynn, đi rừng', say: 'Từ cấp 5 tới gank bằng tàng hình: nói ra ít nhất một lần', each: [shade({}), shade(STILL), shade(TEAMS.tanks)], want: o => UNSEEN.test(o.brief)},
  {id: 'Evelynn 5', group: 'Evelynn, đi rừng', say: 'Lee Sin, Olaf, Xin Zhao, Jarvan IV mạnh hơn lúc đầu: dặn tránh đối đầu sớm', each: ['Lee Sin', 'Olaf', 'Xin Zhao', 'Jarvan IV'].map(n => shade({jungle: n})), want: o => says(o.early, /Lee Sin|Olaf|Xin Zhao|Jarvan IV/, /tránh|không|chưa|nhường/i)},
  {id: 'Evelynn 6', group: 'Evelynn, đi rừng', say: 'Hai người đi rừng khác nhau thì câu dặn khác nhau', d: shade({jungle: 'Rammus'}), other: shade({jungle: "Kha'Zix"}), want: (o, p) => o.early !== p.early && !plain(o).some(l => plain(p).includes(l))},
  {id: 'Evelynn 7', group: 'Evelynn, đi rừng', say: 'Master Yi: Q làm trượt chiêu, phải nhắc Q', d: shade({jungle: 'Master Yi'}), want: o => names(o.early, 'Master Yi', 'Q')},
  {id: 'Evelynn 8', group: 'Evelynn, đi rừng', say: 'Dấu W hiện ra là mục tiêu biết trước: Ezreal còn E thì phải chờ E hoặc gank chỗ khác', d: shade(TEAMS.open), want: o => names(o.brief, 'Ezreal', 'E')},

  {id: 'Evelynn 9', group: 'Evelynn, nhiệm vụ', say: 'Năm tướng đỡ đòn: không giao việc hạ mục tiêu mỏng ở tuyến sau', d: shade(TEAMS.tanks), want: o => !/Kết liễu/.test(o.title) && !/mục tiêu mỏng/i.test(o.fight)},
  {id: 'Evelynn 10', group: 'Evelynn, nhiệm vụ', say: 'Tuyến sau mỏng và không có chiêu thoát: hạ tuyến sau, W trước rồi E', d: shade(STILL), want: o => /Annie|Ashe|Soraka/.test(o.title) && acts(o.fight, key('W'), key('E'))},
  {id: 'Evelynn 11', group: 'Evelynn, nhiệm vụ', say: 'Khống chế một người sau 2,5 giây: không bao giờ được giao mở giao tranh cho cả đội', each: [shade({}), shade(STILL), shade(TEAMS.tanks), shade(TEAMS.control)], want: o => !/Mở giao tranh/.test(o.title)},

  {id: 'Evelynn 12', group: 'Evelynn, giao tranh', say: 'Nói dùng W lên ai và chờ bao lâu', each: [shade({}), shade(STILL), shade(TEAMS.control), shade(TEAMS.kiting)], want: o => acts(o.fight, key('W'), /[Cc]hờ|giây/)},
  {id: 'Evelynn 13', group: 'Evelynn, giao tranh', say: 'R để kết liễu người còn ít máu', each: [shade({}), shade(STILL), shade(TEAMS.control), shade(TEAMS.healing)], want: o => acts(o.fight, key('R'), /kết liễu|thấp máu|phần ba|hạ/)},
  {id: 'Evelynn 14', group: 'Evelynn, giao tranh', say: 'R chỉ được giao một việc: đã để kết liễu thì không câu nào bảo giữ để né', each: [shade({}), shade(STILL), shade(TEAMS.control), shade(TEAMS.kiting), shade(TEAMS.healing), shade(TEAMS.physical)], want: o => !(acts(o.brief, key('R'), /kết liễu|phần ba/) && acts(o.brief, /(?<![\p{L}'])R(?![\p{L}'])[^.,:]*né/u))},
  {id: 'Evelynn 15', group: 'Evelynn, giao tranh', say: 'R đưa ra xa phía sau: không bao giờ bảo dùng R để áp sát, lao vào hay đuổi theo', each: [shade({}), shade(STILL), shade(TEAMS.kiting), shade(TEAMS.tanks)], want: o => !/(?:[Dd]ùng|rồi|bằng) R(?: của bạn)? (?:để )?(?:áp sát|lao vào|lao tới|đuổi|tới gần)|(?:áp sát|lao vào|lao tới)[^.,]* bằng R(?![\p{L}'])/u.test(ours(o.brief))},
  {id: 'Evelynn 16', group: 'Evelynn, giao tranh', say: 'E cần mục tiêu: không bao giờ bảo dùng E để né hay thoát', each: [shade({}), shade(TEAMS.control), shade(RAID), shade(TEAMS.kiting)], want: o => !/(?<![\p{L}'])E(?![\p{L}'])[^.,]* (?:né|thoát|lùi|rút)/u.test(ours(o.brief))},
  {id: 'Evelynn 17', group: 'Evelynn, giao tranh', say: 'Đội địch nhiều máu: dấu W chín thì giảm kháng phép, phải nói trước khi dồn sát thương', d: shade(TEAMS.tanks), want: o => acts(o.fight, key('W'), /kháng phép/)},
  {id: 'Evelynn 18', group: 'Evelynn, giao tranh', say: 'Lá chắn chống khống chế của Sivir, Morgana phải được nhắc', each: [shade({dragon: 'Sivir'}), shade({support: 'Morgana'})], want: o => names(o.brief, 'Sivir', 'E') || names(o.brief, 'Morgana', 'E')},
  {id: 'Evelynn 19', group: 'Evelynn, giao tranh', say: 'Đồng đội Malphite giữ cả nhóm: nối bằng Q, E hoặc R, không phải W', d: shade({}, {baron: 'Malphite'}), want: o => lines(o.brief).some(l => /Malphite/.test(l) && /(?<![\p{L}'])[QER](?![\p{L}'])/u.test(ours(l)))},
  {id: 'Evelynn 20', group: 'Evelynn, giao tranh', say: 'Địch nhiều khống chế: nêu chiêu khống chế phải chờ hoặc tránh', d: shade(TEAMS.control), want: o => LOCKS.some(([who, k]) => names(o.fight, who, k))},
  {id: 'Evelynn 21', group: 'Evelynn, giao tranh', say: 'Poppy: W cấm lướt chặn cú lao của E, phải được nhắc', d: shade({baron: 'Poppy'}), want: o => names(o.brief, 'Poppy', 'W')},
  {id: 'Evelynn 22', group: 'Evelynn, giao tranh', say: 'Zilean, Kayle: R cứu người sắp bị hạ, phải được nhắc', each: [shade({support: 'Zilean'}), shade({mid: 'Kayle'})], want: o => names(o.brief, 'Zilean', 'R') || names(o.brief, 'Kayle', 'R')},
  {id: 'Evelynn 23', group: 'Evelynn, giao tranh', say: 'Hai đội trái ngược thì cách vào giao tranh khác nhau', d: shade(TEAMS.control), other: shade(STILL), want: (o, p) => o.frame !== p.frame},
  {id: 'Evelynn 24', group: 'Evelynn, giao tranh', say: 'Gọi người chơi là "bạn", không gọi tên tướng', each: [shade({}), shade(TEAMS.tanks), shade(TEAMS.control)], want: o => !/Evelynn/.test(o.brief.replace(/Evelynn, (đường|đi) /, '').replace(/quả cầu lên Evelynn/, ''))},

  {id: 'Evelynn 25', group: 'Evelynn ở đội địch', say: 'Bị Evelynn đánh dấu: nói W và cách rời ra trước khi dấu chín', each: [clash('Ahri', 'mid', {jungle: 'Evelynn', mid: 'Veigar'}), bow({jungle: 'Evelynn'}), clash('Syndra', 'mid', {jungle: 'Evelynn'})], want: o => says(o.brief, /Evelynn/, key('W'), /lùi|rời|đồng đội|giây/)},
  {id: 'Evelynn 26', group: 'Evelynn ở đội địch', say: 'Evelynn tàng hình từ cấp 5: người đi đường phải được báo', each: [clash('Ahri', 'mid', {jungle: 'Evelynn', mid: 'Veigar'}), bow({jungle: 'Evelynn'}), clash('Darius', 'baron', {jungle: 'Evelynn'})], want: o => says(o.brief, /Evelynn/, UNSEEN)},
  {id: 'Evelynn 27', group: 'Evelynn ở đội địch', say: 'Người đi rừng gặp Evelynn: trước cấp 5 là lúc Evelynn yếu nhất, phải nói ra', each: [clash('Diana', 'jungle', {jungle: 'Evelynn'}), clash('Ambessa', 'jungle', {jungle: 'Evelynn'}), clash('Darius', 'jungle', {jungle: 'Evelynn'})], want: o => says(o.early, /Evelynn/, /cấp 5|đầu trận|sớm/)},
  {id: 'Evelynn 28', group: 'Evelynn ở đội địch', say: 'Tướng mỏng gặp Evelynn: R kết liễu người thấp máu, phải được nhắc hoặc dặn đứng gần đồng đội', each: [clash('Annie', 'mid', {jungle: 'Evelynn'}), bow({jungle: 'Evelynn', dragon: 'Jhin', support: 'Soraka'})], want: o => says(o.brief, /Evelynn/, /(?<![\p{L}'])R(?![\p{L}'])|đồng đội/u)},
];
const EVE_LIVE = [
  {id: 'Evelynn 40', group: 'Evelynn, trong trận', say: 'Malphite mạnh: nhắc chiêu cuối của Malphite', d: shade(TEAMS.control), live: {foe: 'Malphite'}, want: o => names(o.now, 'Malphite', 'R')},
  {id: 'Evelynn 41', group: 'Evelynn, trong trận', say: "Kai'Sa mạnh: nhắc đúng chiêu của Kai'Sa", d: shade({}), live: {foe: "Kai'Sa"}, want: o => names(o.now, "Kai'Sa", 'ER')},
  {id: 'Evelynn 42', group: 'Evelynn, trong trận', say: 'Tướng địch nào đang mạnh thì W vẫn đi trước, không giữ để ngắt hay cản', each: ["Kai'Sa", 'Ahri', 'Nami', 'Garen', 'Lee Sin'].map(foe => ({foe})), d: shade({}), want: o => hexed(`${o.now} ${o.fight}`) && !LATEHEX.test(ours(`${o.now} ${o.fight}`))},
  {id: 'Evelynn 43', group: 'Evelynn, trong trận', say: 'Ahri mạnh và mỏng: nói cách bắt lẻ Ahri bằng W trước', d: shade({}), live: {foe: 'Ahri'}, want: o => says(ours(`${o.now} ${o.fight}`), /Ahri/, key('W'))},
  {id: 'Evelynn 44', group: 'Evelynn, trong trận', say: 'Đang yếu: nêu tên đối thủ phải tránh và người khống chế giúp mình', d: shade({}), live: {self: 'behind'}, want: o => /Lee Sin|Ahri|Kai'Sa/.test(o.now) && /Ornn|Orianna|Lulu/.test(o.now)},
  {id: 'Evelynn 45', group: 'Evelynn, trong trận', say: 'Đang mạnh: câu dặn theo bộ chiêu của mình, có nhắc chiêu', d: shade({}), live: {self: 'ahead'}, want: o => ['Q', 'W', 'E', 'R'].some(k => key(k).test(ours(o.now)))},
  {id: 'Evelynn 46', group: 'Evelynn, trong trận', say: 'Đang mạnh gặp hai đội hình khác nhau: hai câu khác nhau', d: shade(TEAMS.tanks), other: shade(STILL), live: {self: 'ahead'}, want: (o, p) => o.now !== p.now},
  {id: 'Evelynn 47', group: 'Evelynn, trong trận', say: 'Kém hai người: rút bằng R hoặc tàng hình, không mở giao tranh, không bảo mê hoặc bằng W hay chạy bằng E', d: shade({}), live: {away: ['Orianna', 'Ornn']}, want: o => (acts(o.fight, key('R'), /rút|thoát|né|lùi|chạy/) || says(o.fight, UNSEEN, /rút|thoát|lùi/)) && !/[Mm]ở giao tranh/.test(o.now) && !/(?:[Dd]ùng|bằng) [EW](?![\p{L}'])/u.test(ours(o.fight))},
];

// Ezreal: Q bay thẳng và dừng ở địch đầu tiên, lính cũng chắn được, nên phải bắn qua khoảng trống giữa lính. W dính lên tướng trúng đầu tiên, tự nó chưa gây sát thương: phải đánh trúng người đó thêm một đòn hay một chiêu nữa mới nổ, vì vậy W luôn đi trước Q.
// E là chiêu thoát duy nhất, hồi rất lâu: để dành, không dùng để áp sát. R bay khắp bản đồ và xuyên qua mọi người nhưng phải đứng yên một giây: bắn theo khống chế của đồng đội, kết liễu người thấp máu, hoặc giúp đường khác. Ezreal không có chiêu khống chế nào.
const arcane = (t, mates) => clash('Ezreal', 'dragon', t, mates), flux = (dragon, support, foes, mates) => arcane({dragon, support, ...foes}, mates), mystic = (foe, mates) => clash('Ezreal', 'mid', {mid: foe}, mates);
/** Mình lao tới bằng E: chiêu thoát duy nhất, hồi rất lâu. */
const SHIFTS_IN = /(?<!\p{L})[Dd]ùng E(?: của bạn)? (?:để )?(?:áp sát|lao vào|lao tới|tới gần|tiến lên|đuổi)/u;
/** Câu nào bảo dùng cả W lẫn Q thì W phải đứng trước. */
const latched = text => lines(ours(text)).filter(l => /(?:[Dd]ùng|[Bb]ắn|[Nn]ối|rồi|bằng) W(?![\p{L}'])/u.test(l) && key('Q').test(l)).every(l => l.search(/(?<![\p{L}'])W(?![\p{L}'])/u) < l.search(/(?<![\p{L}'])Q(?![\p{L}'])/u));
/** Hứa khống chế, làm chậm, ngắt chiêu: Ezreal không làm được việc nào. */
const NOHOLD = /(?<![\p{L}'])[QWER](?![\p{L}'])[^.,:]*(?:làm choáng|trói|làm chậm|hất tung|giữ chân|đẩy lùi|(?<!\p{L})ngắt)|[Bb]ạn (?:khống chế|giữ chân|trói|làm choáng|làm chậm)/u;
const EZ = [
  {id: 'Ezreal 1', group: 'Ezreal, đi đường', say: 'Q bị lính chắn: nói bắn lúc không có lính chắn giữa', each: [flux('Ashe', 'Soraka'), flux('Jhin', 'Nami'), flux('Jinx', 'Lulu', {}, {support: 'Nami', dragon: null})], want: o => acts(o.early, key('Q'), /lính/)},
  {id: 'Ezreal 2', group: 'Ezreal, đi đường', say: 'W phải có đòn nối mới nổ: nói dùng W trước rồi nối Q', each: [flux('Ashe', 'Soraka'), flux('Jhin', 'Soraka'), flux('Sivir', 'Alistar'), flux('Draven', 'Janna')], want: o => acts(o.brief, key('W'), key('Q')) && latched(o.brief)},
  {id: 'Ezreal 3', group: 'Ezreal, đi đường', say: 'Không câu nào bảo dùng W một mình để gây sát thương, cũng không bảo Q trước rồi W', each: [flux('Ashe', 'Soraka'), flux('Samira', 'Leona'), arcane({}), arcane(FIRM), arcane(TEAMS.kiting)], want: o => lines(ours(o.brief)).filter(l => /(?:[Dd]ùng|[Bb]ắn) W(?![\p{L}'])/u.test(l)).every(l => /(?<![\p{L}'])[QER](?![\p{L}'])|đánh/u.test(l.replace(/^.*? W(?![\p{L}'])/u, ''))) && latched(o.brief)},
  {id: 'Ezreal 4', group: 'Ezreal, đi đường', say: 'Samira, Braum, Sivir chặn được Q: chờ chiêu đó', each: [flux('Samira', 'Nami'), flux('Jhin', 'Braum'), flux('Sivir', 'Nami')], want: o => names(o.early, 'Samira', 'W') || names(o.early, 'Braum', 'E') || names(o.early, 'Sivir', 'E')},
  {id: 'Ezreal 5', group: 'Ezreal, đi đường', say: 'Leona, Nautilus, Alistar lao tới được: nhắc đúng chiêu áp sát', each: ['Leona', 'Nautilus', 'Alistar'].map(n => flux('Jhin', n)), want: o => names(o.early, 'Leona', 'E') || names(o.early, 'Nautilus', 'QR') || names(o.early, 'Alistar', 'WQ')},
  {id: 'Ezreal 6', group: 'Ezreal, đi đường', say: 'Blitzcrank và Thresh: đứng sau lính hoặc giữ E để né chiêu kéo', each: ['Blitzcrank', 'Thresh'].map(n => flux('Jhin', n)), want: o => says(o.early, /sau lính|giữ E|[Dd]ùng E/i, /Q của (Blitzcrank|Thresh)/)},
  {id: 'Ezreal 7', group: 'Ezreal, đi đường', say: 'E là chiêu thoát duy nhất, hồi rất lâu: không bao giờ bảo dùng E để áp sát', each: [arcane({}), arcane(FIRM), arcane(RAID), arcane(TEAMS.kiting), flux('Corki', 'Lulu', {}, {support: 'Nami'}), mystic('Annie'), mystic('Veigar')], want: o => !SHIFTS_IN.test(ours(o.brief))},
  {id: 'Ezreal 8', group: 'Ezreal, đi đường', say: 'Gặp người bắt được mình: giữ E để né hoặc lùi', each: [flux('Jhin', 'Leona'), flux('Samira', 'Nautilus'), flux('Tristana', 'Thresh')], want: o => acts(o.early, key('E'), /né|lùi|thoát|rút/)},
  {id: 'Ezreal 9', group: 'Ezreal, đi đường', say: 'Cặp đối thủ khác thì câu nói về chiêu của mình khác', d: flux('Jhin', 'Soraka'), other: flux('Samira', 'Leona'), want: (o, p) => { const l = x => lines(x.early).filter(t => /(?<![\p{L}'])[QWE](?![\p{L}'])/u.test(ours(t))); return l(o).length > 0 && l(p).length > 0 && !l(o).some(t => l(p).includes(t)); }},
  {id: 'Ezreal 10', group: 'Ezreal, đi đường', say: 'Lucian, Corki lướt ra khỏi Q được: phải nhắc chiêu lướt', each: [['Corki', 'W'], ['Lucian', 'E']].map(([n]) => flux(n, 'Soraka')), want: o => names(o.early, 'Corki', 'W') || names(o.early, 'Lucian', 'E')},
  {id: 'Ezreal 11', group: 'Ezreal, đi đường', say: 'Morgana, Lux, Leona cùng đội giữ chân được địch: nói nối bằng chiêu nào của mình', each: ['Morgana', 'Lux', 'Leona'].map(n => flux('Jhin', 'Soraka', {}, {support: n})), want: o => acts(o.early, /(?<![\p{L}'])[QW](?![\p{L}'])/u, /Morgana|Lux|Leona/)},
  {id: 'Ezreal 12', group: 'Ezreal, đường và rừng', say: 'Vi tới gank: Vi khống chế trước, mình không có khống chế nào nên chỉ dồn sát thương theo', each: [flux('Jhin', 'Soraka'), flux("Kai'Sa", 'Nami')], want: o => says(o.brief, /gank/, MATE_VI) && !/[Bb]ạn (?:khống chế|làm choáng|trói)[^.,]* trước/.test(o.brief)},
  {id: 'Ezreal 13', group: 'Ezreal, đi đường', say: 'R bay khắp bản đồ: từ cấp 5 nói giúp đường khác hoặc kết liễu ai', each: [arcane({}), arcane(FIRM), flux('Ashe', 'Soraka')], want: o => acts(o.brief, key('R'), /đường|kết liễu|xa|gank/)},
  {id: 'Ezreal 14', group: 'Ezreal, đi đường', say: 'Câu cần chiêu cuối ở đi đường đều có "Từ cấp 5"', each: [flux('Jhin', 'Soraka'), flux('Ashe', 'Nami'), flux('Samira', 'Leona'), mystic('Annie'), mystic('Zed')], want: o => lines(ours(o.early)).every(l => !/(?:[Dd]ùng|nối|thêm|bắn) R(?![\p{L}'])/u.test(l) || /cấp 5/.test(l))},

  {id: 'Ezreal 15', group: 'Ezreal, đường giữa', say: 'Zed, Fizz, Yasuo: nhắc đúng chiêu áp sát hoặc chiêu chặn Q', each: [mystic('Zed'), mystic('Fizz'), mystic('Yasuo')], want: o => names(o.early, 'Zed', 'WR') || names(o.early, 'Fizz', 'ER') || names(o.early, 'Yasuo', 'WE')},
  {id: 'Ezreal 16', group: 'Ezreal, đường giữa', say: 'Veigar, Annie, Lux không lướt được: nói bắn Q lúc nào', each: ['Veigar', 'Annie', 'Lux'].map(n => mystic(n)), want: o => acts(o.early, key('Q'), /Veigar|Annie|Lux|lính/)},
  {id: 'Ezreal 17', group: 'Ezreal, đường giữa', say: 'Hai đối thủ khác nhau thì câu dặn về chiêu của mình khác nhau', d: mystic('Annie'), other: mystic('Zed'), want: (o, p) => !plain(o).some(l => plain(p).includes(l))},

  {id: 'Ezreal 18', group: 'Ezreal, nhiệm vụ', say: 'Địch nhiều người lao vào: nhiệm vụ là giữ khoảng cách', d: arcane(RAID), want: o => /[Gg]iữ khoảng cách|[Đđ]ứng (gần|cạnh|sau)/.test(o.title)},
  {id: 'Ezreal 19', group: 'Ezreal, nhiệm vụ', say: 'Năm tướng đỡ đòn: không giao việc hạ tuyến sau, đánh người đứng gần nhất', d: arcane({...TEAMS.tanks, dragon: "Kog'Maw"}), want: o => !/Kết liễu/.test(o.title) && /gần nhất/.test(o.fight)},
  {id: 'Ezreal 20', group: 'Ezreal, nhiệm vụ', say: 'Không bao giờ bảo Ezreal áp sát hay mở giao tranh', each: [arcane({}), arcane(FIRM), arcane(TEAMS.tanks), arcane({...TEAMS.kiting, dragon: 'Jhin'})], want: o => !/[Bb]ạn áp sát|^Áp sát|[Ll]ao vào (Jhin|Veigar|Soraka)|Mở giao tranh/.test(`${o.title} ${o.fight}`)},

  {id: 'Ezreal 21', group: 'Ezreal, giao tranh', say: 'Địch nhiều người lao vào: giữ E để thoát, nêu tên người áp sát', d: arcane(RAID), want: o => acts(o.fight, key('E'), /Camille|Kha'Zix|Zed|Samira/)},
  {id: 'Ezreal 22', group: 'Ezreal, giao tranh', say: 'E chỉ có một việc: không vừa dùng để né chiêu này vừa giữ để thoát người kia', each: [arcane({}), arcane(RAID), arcane(FIRM), arcane(TEAMS.control), arcane(TEAMS.physical)], want: o => lines(ours(o.fight)).filter(l => /(?:[Dd]ùng|[Gg]iữ) E(?![\p{L}'])/u.test(l)).length < 2},
  {id: 'Ezreal 23', group: 'Ezreal, giao tranh', say: 'R: nối theo đồng đội khống chế cả nhóm, hoặc kết liễu người thấp máu, nêu tên', each: [arcane({}, {baron: 'Malphite'}), arcane(FIRM), arcane({}, {jungle: 'Amumu'})], want: o => acts(o.brief, key('R'), /Malphite|Ornn|Amumu|Vi|kết liễu|thấp máu/)},
  {id: 'Ezreal 24', group: 'Ezreal, giao tranh', say: 'Mel phản đạn, Yasuo và Samira chắn đạn: phải nhắc trước khi dùng Q hay R', each: [{dragon: 'Samira'}, {support: 'Braum'}, {mid: 'Yasuo'}, {mid: 'Mel'}].map(f => arcane(f)), want: o => names(o.brief, 'Samira', 'W') || names(o.brief, 'Braum', 'E') || names(o.brief, 'Yasuo', 'W') || names(o.brief, 'Mel', 'W')},
  {id: 'Ezreal 25', group: 'Ezreal, giao tranh', say: 'Không có khống chế nào: không hứa ngắt, làm chậm hay giữ chân ai', each: [arcane({}), arcane({mid: 'Katarina'}), flux('Miss Fortune', 'Soraka'), arcane(RAID), arcane(TEAMS.healing), mystic('Zed')], want: o => !NOHOLD.test(ours(o.brief))},
  {id: 'Ezreal 26', group: 'Ezreal, giao tranh', say: 'Hai đội trái ngược thì cách vào giao tranh khác nhau', d: arcane({...TEAMS.kiting, dragon: 'Jhin'}), other: arcane(RAID), want: (o, p) => o.frame !== p.frame},
  {id: 'Ezreal 27', group: 'Ezreal, giao tranh', say: 'Gọi người chơi là "bạn", không gọi tên tướng', each: [arcane({}), arcane(TEAMS.tanks), flux('Samira', 'Leona'), mystic('Zed')], want: o => !/Ezreal/.test(o.brief.replace(/Ezreal, đường (Rồng|giữa)/, '').replace(/quả cầu lên Ezreal/, ''))},

  {id: 'Ezreal 28', group: 'Ezreal ở đội địch', say: 'Xạ thủ gặp Ezreal: đứng sau lính vì Q dừng ở mục tiêu đầu tiên, hoặc chờ E', each: [duo('Ezreal', 'Soraka'), snap('Ezreal', 'Nami'), spin('Ezreal', 'Nami')], want: o => says(o.early, /sau lính/, /Ezreal/) || names(o.early, 'Ezreal', 'EQ')},
  {id: 'Ezreal 29', group: 'Ezreal ở đội địch', say: 'Tướng lao vào gặp Ezreal là mục tiêu mỏng duy nhất: chờ E', d: clash('Diana', 'jungle', {...TEAMS.tanks, dragon: 'Ezreal'}), want: o => names(o.brief, 'Ezreal', 'E')},
  {id: 'Ezreal 30', group: 'Ezreal ở đội địch', say: 'Trúng W của Ezreal là sắp chịu thêm sát thương: nhắc Q hoặc W ở đường', each: [duo('Ezreal', 'Nami'), mid('Ezreal')], want: o => names(o.early, 'Ezreal', 'QWE')},
];
const EZ_LIVE = [
  {id: 'Ezreal 40', group: 'Ezreal, trong trận', say: 'Malphite mạnh: nhắc chiêu cuối của Malphite', d: arcane(TEAMS.control), live: {foe: 'Malphite'}, want: o => names(o.now, 'Malphite', 'R')},
  {id: 'Ezreal 41', group: 'Ezreal, trong trận', say: 'Zed mạnh: nhắc W hoặc R của Zed, giữ E', d: arcane(TEAMS.physical), live: {foe: 'Zed'}, want: o => names(o.now, 'Zed', 'WR') || acts(`${o.now} ${o.fight}`, key('E'), /Zed/)},
  {id: 'Ezreal 42', group: 'Ezreal, trong trận', say: "Kai'Sa mạnh: nhắc đúng chiêu của Kai'Sa", d: arcane({}), live: {foe: "Kai'Sa"}, want: o => names(o.now, "Kai'Sa", 'ER')},
  {id: 'Ezreal 43', group: 'Ezreal, trong trận', say: 'Tướng địch nào đang mạnh thì cũng không hứa khống chế, không bảo E áp sát, W vẫn đi trước Q', each: ["Kai'Sa", 'Ahri', 'Nami', 'Garen', 'Lee Sin'].map(foe => ({foe})), d: arcane({}), want: o => { const t = `${o.now} ${o.fight}`; return !NOHOLD.test(ours(t)) && !SHIFTS_IN.test(ours(t)) && latched(t); }},
  {id: 'Ezreal 44', group: 'Ezreal, trong trận', say: 'Đang yếu: nêu tên đối thủ phải tránh và đồng đội bảo vệ mình', d: arcane({}), live: {self: 'behind'}, want: o => /Kai'Sa|Nami|Lee Sin/.test(o.now) && /Vi|Ornn|Orianna|Lulu/.test(o.now)},
  {id: 'Ezreal 45', group: 'Ezreal, trong trận', say: 'Đang mạnh: câu dặn theo bộ chiêu của mình, có nhắc chiêu', d: arcane({}), live: {self: 'ahead'}, want: o => ['Q', 'W', 'E', 'R'].some(k => key(k).test(ours(o.now)))},
  {id: 'Ezreal 46', group: 'Ezreal, trong trận', say: 'Đang mạnh gặp hai đội hình khác nhau: hai câu khác nhau', d: arcane({...TEAMS.tanks, dragon: 'Jhin'}), other: arcane(FIRM), live: {self: 'ahead'}, want: (o, p) => o.now !== p.now},
  {id: 'Ezreal 47', group: 'Ezreal, trong trận', say: 'Kém hai người: rút bằng E, không mở giao tranh, không đứng yên bắn R', d: arcane({}), live: {away: ['Vi', 'Ornn']}, want: o => acts(o.fight, key('E'), /rút|thoát|né|lùi|chạy/) && !/[Mm]ở giao tranh/.test(o.now) && !/(?:[Dd]ùng|bắn) R(?![\p{L}'])/u.test(ours(o.fight))},
];

// Fiddlesticks. Core: Q làm hoảng sợ thẳng một người, người vừa bị hoảng sợ thì chịu gấp đôi sát thương thay vì bị hoảng sợ tiếp. Khi địch chưa nhìn thấy mình, chiêu gây sát thương nào cũng làm hoảng sợ: đánh từ chỗ khuất tầm nhìn là cách vào giao tranh tốt nhất, và chiêu cuối từ chỗ khuất làm cả nhóm hoảng sợ.
// W phải đứng yên hút hai giây, R phải vận 1,5 giây rồi mới dịch chuyển: cả hai đều mất nếu bị khống chế, nên phải nói chiêu nào của địch ngắt được. E làm câm lặng người đứng giữa. Không có chiêu lướt nào và R vận quá lâu nên không bao giờ dùng để thoát hay để né. Trang bị để tới sau bản 8.0.
const crow = (foes, mates) => clash('Fiddlesticks', 'jungle', foes, mates), HIDDEN = /khuất|bụi cỏ|tầm nhìn|sau tường|chưa (?:nhìn )?thấy/, SCARED = /hoảng sợ/;
/** Câu nào bảo dùng cả Q lẫn W thì Q đứng trước: W chỉ trọn khi mục tiêu bị giữ lại. */
const feared = text => lines(ours(text)).filter(l => /(?:[Dd]ùng|[Nn]ối|[Hh]út|[Vv]ận|rồi|bằng) W(?![\p{L}'])/u.test(l) && key('Q').test(l)).every(l => l.search(/(?<![\p{L}'])Q(?![\p{L}'])/u) < l.search(/(?<![\p{L}'])W(?![\p{L}'])/u));
/** R vận 1,5 giây: không kịp né, không kịp thoát, không kịp ngắt. */
const SLOWFLEE = /(?<![\p{L}'])R(?![\p{L}'])[^.,:]* (?:né|thoát|rút|lùi|ngắt)(?!\p{L})|(?:[Nn]é|[Tt]hoát|[Rr]út|[Nn]gắt)[^.,:]* bằng R(?![\p{L}'])/u;
const FIDDLE = [
  {id: 'Fiddlesticks 1', group: 'Fiddlesticks, đi rừng', say: 'Gank: nói làm hoảng sợ bằng Q trước rồi mới hút W', each: [crow({}), crow(STILL), crow(TEAMS.open), crow(TEAMS.healing)], want: o => says(ours(o.early), /gank/, key('Q'), key('W')) && feared(o.early)},
  {id: 'Fiddlesticks 2', group: 'Fiddlesticks, đi rừng', say: 'Đánh từ chỗ khuất tầm nhìn thì chiêu đầu làm hoảng sợ: phần đi rừng phải nói tới gank từ chỗ khuất', each: [crow({}), crow(STILL), crow(TEAMS.kiting), crow(TEAMS.tanks)], want: o => says(o.early, /gank|áp sát|vào/, HIDDEN)},
  {id: 'Fiddlesticks 3', group: 'Fiddlesticks, đi rừng', say: 'Dọn rừng nhanh và cần chiêu cuối: gank lớn từ cấp 5 bằng R', each: [crow({}), crow(TEAMS.control), crow(STILL)], want: o => acts(o.early, /cấp 5/, key('R'))},
  {id: 'Fiddlesticks 4', group: 'Fiddlesticks, đi rừng', say: 'Lee Sin, Olaf, Xin Zhao mạnh hơn lúc đầu: dặn tránh đối đầu sớm', each: ['Lee Sin', 'Olaf', 'Xin Zhao'].map(n => crow({jungle: n})), want: o => says(o.early, /Lee Sin|Olaf|Xin Zhao/, /tránh|không|chưa|nhường/i)},
  {id: 'Fiddlesticks 5', group: 'Fiddlesticks, đi rừng', say: 'Hai người đi rừng khác nhau thì câu dặn khác nhau', d: crow({jungle: 'Rammus'}), other: crow({jungle: "Kha'Zix"}), want: (o, p) => o.early !== p.early && !plain(o).some(l => plain(p).includes(l))},
  {id: 'Fiddlesticks 6', group: 'Fiddlesticks, đi rừng', say: 'Master Yi: Q làm trượt W và R, phải nhắc Q', d: crow({jungle: 'Master Yi'}), want: o => names(o.early, 'Master Yi', 'Q')},
  {id: 'Fiddlesticks 7', group: 'Fiddlesticks, đi rừng', say: 'W phải đứng yên hút: nói chiêu nào của người đi rừng địch ngắt được W', each: [crow({jungle: 'Vi'}, {jungle: null}), crow({jungle: 'Amumu'}), crow({jungle: 'Rammus'}), crow({jungle: 'Xin Zhao'})], want: o => says(o.early, /ngắt|mất|dở/, key('W'), /Vi|Amumu|Rammus|Xin Zhao/)},
  {id: 'Fiddlesticks 8', group: 'Fiddlesticks, đi rừng', say: 'Câu cần chiêu cuối trong phần đi rừng đều có "cấp 5"', each: [crow({}), crow(STILL), crow(TEAMS.control), crow(TEAMS.kiting)], want: o => lines(ours(o.early)).every(l => !/(?:[Dd]ùng|nối|thêm|bằng|vận) R(?![\p{L}'])/u.test(l) || /cấp 5/.test(l))},

  {id: 'Fiddlesticks 9', group: 'Fiddlesticks, nhiệm vụ', say: 'Cả đội không ai mở được giao tranh: R từ chỗ khuất làm cả nhóm hoảng sợ nên mình mở', d: crow({}, {baron: 'Fiora', mid: 'Ziggs', dragon: 'Ezreal', support: 'Soraka'}), want: o => /Mở giao tranh/.test(o.title) && acts(`${o.title} ${o.fight}`, key('R'))},
  {id: 'Fiddlesticks 10', group: 'Fiddlesticks, nhiệm vụ', say: 'Năm tướng đỡ đòn: không giao việc hạ mục tiêu mỏng ở tuyến sau', d: crow(TEAMS.tanks), want: o => !/Kết liễu/.test(o.title) && !/mục tiêu mỏng/i.test(o.fight)},
  {id: 'Fiddlesticks 11', group: 'Fiddlesticks, nhiệm vụ', say: 'Tuyến sau mỏng và không có chiêu thoát: R nhắm vào tuyến sau, nêu tên', each: [crow(STILL), crow(FIRM)], want: o => /Annie|Ashe|Soraka|Veigar|Jhin/.test(`${o.title} ${o.fight}`) && key('R').test(ours(o.fight))},

  {id: 'Fiddlesticks 12', group: 'Fiddlesticks, giao tranh', say: 'R bắt đầu vận ở chỗ khuất tầm nhìn: phần giao tranh phải nói ra', each: [crow({}), crow(STILL), crow(TEAMS.control), crow(TEAMS.kiting), crow(TEAMS.tanks)], want: o => acts(o.fight, key('R'), HIDDEN)},
  {id: 'Fiddlesticks 13', group: 'Fiddlesticks, giao tranh', say: 'R từ chỗ khuất làm cả nhóm hoảng sợ: nói ra tác dụng này', each: [crow({}), crow(STILL), crow(TEAMS.healing)], want: o => says(o.fight, key('R'), SCARED)},
  {id: 'Fiddlesticks 14', group: 'Fiddlesticks, giao tranh', say: 'Địch nhiều khống chế: nêu chiêu khống chế làm mất W hoặc R', d: crow(TEAMS.control), want: o => LOCKS.some(([who, k]) => names(o.fight, who, k))},
  {id: 'Fiddlesticks 15', group: 'Fiddlesticks, giao tranh', say: 'R vận quá lâu: không bao giờ dùng để né, thoát hay ngắt', each: [crow({}), crow(STILL), crow(TEAMS.control), crow(TEAMS.kiting), crow(RAID), crow({mid: 'Katarina'}), crow({dragon: 'Miss Fortune'})], want: o => !SLOWFLEE.test(ours(o.brief))},
  {id: 'Fiddlesticks 16', group: 'Fiddlesticks, giao tranh', say: 'Katarina, Miss Fortune phải đứng vận chiêu cuối: giữ Q hoặc E để ngắt', each: [crow({mid: 'Katarina'}), crow({dragon: 'Miss Fortune'})], want: o => acts(o.brief, /(?<![\p{L}'])[QE](?![\p{L}'])/u, /ngắt/)},
  {id: 'Fiddlesticks 17', group: 'Fiddlesticks, giao tranh', say: 'Q chỉ có một việc: đã giữ để ngắt thì không câu giao tranh nào khác bảo dùng Q mở đầu', each: [crow({mid: 'Katarina'}), crow({dragon: 'Miss Fortune'}), crow(TEAMS.control), crow(RAID)], want: o => !(/[Gg]iữ Q[^.]*ngắt|[Nn]gắt[^.]*bằng Q/.test(ours(o.fight)) && /(?:[Mm]ở đầu|[Mm]ở giao tranh|[Bb]ắt đầu)[^.]* Q(?![\p{L}'])/u.test(ours(o.fight)))},
  {id: 'Fiddlesticks 18', group: 'Fiddlesticks, giao tranh', say: 'Sivir, Morgana: lá chắn chặn hoảng sợ, phải được nhắc', each: [crow({dragon: 'Sivir'}), crow({support: 'Morgana'})], want: o => names(o.brief, 'Sivir', 'E') || names(o.brief, 'Morgana', 'E')},
  {id: 'Fiddlesticks 19', group: 'Fiddlesticks, giao tranh', say: 'Olaf: R miễn khống chế, không dùng Q lên Olaf lúc đó', each: [crow({jungle: 'Olaf'}), crow({baron: 'Olaf'})], want: o => names(o.brief, 'Olaf', 'R')},
  {id: 'Fiddlesticks 20', group: 'Fiddlesticks, giao tranh', say: 'R là dịch chuyển, không phải cú lướt: không nói W của Poppy chặn được R', d: crow({baron: 'Poppy'}), want: o => !lines(o.brief).some(l => names(l, 'Poppy', 'W') && key('R').test(ours(l)))},
  {id: 'Fiddlesticks 22', group: 'Fiddlesticks, giao tranh', say: 'Đồng đội Malphite, Miss Fortune có chiêu cuối diện rộng: nói phối hợp với R của mình', each: [crow({}, {baron: 'Malphite'}), crow({}, {dragon: 'Miss Fortune'})], want: o => lines(o.brief).some(l => /Malphite|Miss Fortune/.test(l) && /(?<![\p{L}'])[QWER](?![\p{L}'])/u.test(ours(l)))},
  {id: 'Fiddlesticks 23', group: 'Fiddlesticks, giao tranh', say: 'Hai đội trái ngược thì cách vào giao tranh khác nhau', d: crow(TEAMS.control), other: crow(STILL), want: (o, p) => o.frame !== p.frame},
  {id: 'Fiddlesticks 24', group: 'Fiddlesticks, giao tranh', say: 'Gọi người chơi là "bạn", không gọi tên tướng', each: [crow({}), crow(TEAMS.tanks), crow(TEAMS.control)], want: o => !/Fiddlesticks/.test(o.brief.replace(/Fiddlesticks, (đường|đi) /, '').replace(/quả cầu lên Fiddlesticks/, ''))},

  {id: 'Fiddlesticks 25', group: 'Fiddlesticks ở đội địch', say: 'Fiddlesticks tới từ chỗ khuất: người đi đường được dặn cắm mắt hoặc giữ tầm nhìn ở bụi cỏ', each: [clash('Ahri', 'mid', {jungle: 'Fiddlesticks', mid: 'Veigar'}), bow({jungle: 'Fiddlesticks'}), clash('Darius', 'baron', {jungle: 'Fiddlesticks'})], want: o => says(o.brief, /Fiddlesticks/, /mắt|bụi|tầm nhìn|khuất/)},
  {id: 'Fiddlesticks 26', group: 'Fiddlesticks ở đội địch', say: 'Có khống chế thì giữ một chiêu để ngắt W; R vận xong từ chỗ khuất rồi mới lộ diện nên không hứa ngắt được R', each: [clash('Alistar', 'support', {jungle: 'Fiddlesticks'}), clash('Darius', 'jungle', {jungle: 'Fiddlesticks'}), clash('Amumu', 'jungle', {jungle: 'Fiddlesticks'})], want: o => says(o.brief, /ngắt/, /W của Fiddlesticks/) && !says(o.brief, /ngắt[^.]*R của Fiddlesticks/)},
  {id: 'Fiddlesticks 27', group: 'Fiddlesticks ở đội địch', say: 'Chiêu cuối của Fiddlesticks làm cả nhóm hoảng sợ: nhắc R với người đứng sau', each: [bow({jungle: 'Fiddlesticks'}), clash('Annie', 'mid', {jungle: 'Fiddlesticks'}), clash('Ezreal', 'dragon', {jungle: 'Fiddlesticks'})], want: o => names(o.brief, 'Fiddlesticks', 'R')},
  {id: 'Fiddlesticks 28', group: 'Fiddlesticks ở đội địch', say: 'Người đi rừng mạnh đầu trận gặp Fiddlesticks: trước cấp 5 là lúc ép được, phải nói ra', each: [clash('Darius', 'jungle', {jungle: 'Fiddlesticks'}), clash('Ambessa', 'jungle', {jungle: 'Fiddlesticks'})], want: o => says(o.early, /Fiddlesticks/, /cấp 5|cấp 1|đầu trận|sớm|[Pp]hút 3/)},
];
const FIDDLE_LIVE = [
  {id: 'Fiddlesticks 40', group: 'Fiddlesticks, trong trận', say: 'Malphite mạnh: nhắc chiêu cuối của Malphite', d: crow(TEAMS.control), live: {foe: 'Malphite'}, want: o => names(o.now, 'Malphite', 'R')},
  {id: 'Fiddlesticks 41', group: 'Fiddlesticks, trong trận', say: "Kai'Sa mạnh: nhắc đúng chiêu của Kai'Sa", d: crow({}), live: {foe: "Kai'Sa"}, want: o => names(o.now, "Kai'Sa", 'ER')},
  {id: 'Fiddlesticks 42', group: 'Fiddlesticks, trong trận', say: 'Tướng địch nào đang mạnh thì Q vẫn đi trước W, R không dùng để né hay thoát', each: ["Kai'Sa", 'Ahri', 'Nami', 'Garen', 'Lee Sin'].map(foe => ({foe})), d: crow({}), want: o => { const t = `${o.now} ${o.fight}`; return feared(t) && !SLOWFLEE.test(ours(t)); }},
  {id: 'Fiddlesticks 43', group: 'Fiddlesticks, trong trận', say: 'Ahri mạnh và mỏng: nói cách bắt Ahri bằng Q hoặc R', d: crow({}), live: {foe: 'Ahri'}, want: o => says(`${o.now} ${o.fight}`, /Ahri/) && lines(ours(`${o.now} ${o.fight}`)).some(l => /Ahri/.test(l) && /(?<![\p{L}'])[QR](?![\p{L}'])/u.test(l))},
  {id: 'Fiddlesticks 44', group: 'Fiddlesticks, trong trận', say: 'Đang yếu: nêu tên đối thủ phải tránh và người khống chế giúp mình', d: crow({}), live: {self: 'behind'}, want: o => /Lee Sin|Ahri|Kai'Sa/.test(o.now) && /Ornn|Orianna|Lulu/.test(o.now)},
  {id: 'Fiddlesticks 45', group: 'Fiddlesticks, trong trận', say: 'Đang mạnh: câu dặn theo bộ chiêu của mình, có nhắc chiêu', d: crow({}), live: {self: 'ahead'}, want: o => ['Q', 'W', 'E', 'R'].some(k => key(k).test(ours(o.now)))},
  {id: 'Fiddlesticks 46', group: 'Fiddlesticks, trong trận', say: 'Đang mạnh gặp hai đội hình khác nhau: hai câu khác nhau', d: crow(TEAMS.tanks), other: crow(STILL), live: {self: 'ahead'}, want: (o, p) => o.now !== p.now},
  {id: 'Fiddlesticks 47', group: 'Fiddlesticks, trong trận', say: 'Kém hai người: rút bằng Q hoặc E lên người đuổi, không đứng hút W, không vận R, không mở giao tranh', d: crow({}), live: {away: ['Orianna', 'Ornn']}, want: o => acts(o.fight, /(?<![\p{L}'])[QE](?![\p{L}'])/u, /rút|thoát|né|lùi|chạy|đuổi/) && !/[Mm]ở giao tranh/.test(o.now) && !/(?:[Dd]ùng|[Hh]út|[Vv]ận|bằng) [WR](?![\p{L}'])/u.test(ours(o.fight))},
];


// Fiora: nội tại đánh điểm yếu theo phần trăm máu tối đa, chiêu 1 lướt gây hiệu ứng đòn đánh, chiêu 2 chặn đòn và phản choáng khi chặn khống chế; chiêu cuối đánh bốn điểm yếu, không phải kết liễu.
const fencer = (foe = {}, mates = {}) => clash('Fiora', 'baron', foe, mates);
const FIORA = [
  {id:'Fiora 1',group:'Fiora, đi đường',say:'Jax né đòn đánh bằng E; chờ hoặc né E, không dồn sát thương trong lúc né đòn',d:fencer({baron:'Jax'}),want:o=>names(o.early,'Jax','E')},
  {id:'Fiora 2',group:'Fiora, đi đường',say:'Teemo gây mù bằng Q; nhắc chiêu và tránh đánh thường lúc mù',d:fencer({baron:'Teemo'}),want:o=>names(o.early,'Teemo','Q')},
  {id:'Fiora 3',group:'Fiora, đi đường',say:'Malphite R là khống chế mạnh có thể dùng W chặn',d:fencer({baron:'Malphite'}),want:o=>names(o.brief,'Malphite','R')},
  {id:'Fiora 4',group:'Fiora, đi đường',say:'Darius phải tránh cộng dồn chảy máu',d:fencer({baron:'Darius'}),want:o=>says(o.early,/Darius/,/chảy máu|cộng dồn/)},
  {id:'Fiora 5',group:'Fiora, đi đường',say:'Tấn công điểm yếu đối thủ bằng Q, không chỉ nói là chiêu lướt',d:fencer({baron:'Garen'}),want:o=>says(o.early,key('Q'),/điểm yếu/)},
  {id:'Fiora 6',group:'Fiora, đi đường',say:'Chiêu cuối đặt điểm yếu quanh đối thủ từ cấp 5',d:fencer({baron:'Garen'}),want:o=>says(o.early,key('R'),/cấp 5/,/điểm yếu/)},
  {id:'Fiora 7',group:'Fiora, nhiệm vụ',say:'Có thể đẩy đường xa nếu đội địch dễ đấu tay đôi',d:fencer({}),want:o=>/Đẩy đường xa/.test(o.title)},
  {id:'Fiora 8',group:'Fiora, giao tranh',say:'Tank nhiều giáp vẫn chịu sát thương chuẩn của điểm yếu',d:fencer(TEAMS.tanks),want:o=>says(o.brief,/điểm yếu/,/sát thương chuẩn/)},
  {id:'Fiora 9',group:'Fiora, giao tranh',say:'R không phải chiêu kết liễu theo máu đã mất',each:[fencer({}),fencer(TEAMS.tanks),fencer(TEAMS.control)],want:o=>!says(ours(o.fight),key('R'),/kết liễu/)},
  {id:'Fiora 10',group:'Fiora, giao tranh',say:'Địch ít chiêu thoát và nhóm khống chế lớn cần hai kế hoạch khác nhau',d:fencer(STILL),other:fencer(TEAMS.control),want:(o,p)=>o.frame!==p.frame},
  {id:'Fiora 11',group:'Fiora, giao tranh',say:'Nêu cách dùng một chiêu phòng thủ theo mối nguy',d:fencer(TEAMS.control),want:o=>says(o.brief,key('W'),/chặn|đỡ|giữ/)},
  {id:'Fiora 12',group:'Fiora, giao tranh',say:'Không gọi người chơi bằng tên tướng',each:[fencer({}),fencer(TEAMS.control)],want:o=>!/Fiora/.test(o.brief.replace(/Fiora, (đường|đi) /,''))},
  {id:'Fiora 13',group:'Fiora ở đội địch',say:'Fiora có thể chặn một khống chế bằng W, cần nói rõ cho đấu sĩ',d:clash('Aatrox','baron',{baron:'Fiora'}),want:o=>names(o.early,'Fiora','W')},
  {id:'Fiora 14',group:'Fiora ở đội địch',say:'Fiora có W; không được khuyên dùng ngay khống chế trước khi chiêu hết',d:clash('Darius','baron',{baron:'Fiora'}),want:o=>names(o.brief,'Fiora','W')},
  {id:'Fiora 15',group:'Fiora, đi đường',say:'Cách trao đổi khác nhau khi gặp Jax và Darius',d:fencer({baron:'Jax'}),other:fencer({baron:'Darius'}),want:(o,p)=>o.early!==p.early},
  {id:'Fiora 16',group:'Fiora, giao tranh',say:'Không có nhiệm vụ dành R để thoát chạy',each:[fencer({}),fencer(TEAMS.control)],want:o=>!says(ours(o.fight),key('R'),/thoát|rút lui/)},
];
const FIORA_LIVE = [
  {id:'Fiora 40',group:'Fiora, trong trận',say:'Malphite mạnh: nhắc R',d:fencer(TEAMS.control),live:{foe:'Malphite'},want:o=>names(o.now,'Malphite','R')},
  {id:'Fiora 41',group:'Fiora, trong trận',say:'Kai’Sa mạnh: nhắc đúng chiêu',d:fencer({}),live:{foe:"Kai'Sa"},want:o=>names(o.now,"Kai'Sa",'ER')},
  {id:'Fiora 42',group:'Fiora, trong trận',say:'Đang yếu: không mở giao tranh trước và có cách điều chỉnh',d:fencer({}),live:{self:'behind'},want:o=>!/Mở giao tranh/.test(o.now)&&/Garen|Lee Sin|Ahri|Kai'Sa/.test(o.now)},
  {id:'Fiora 43',group:'Fiora, trong trận',say:'Đang mạnh: có chiêu cụ thể',d:fencer({}),live:{self:'ahead'},want:o=>/[QWER](?![\p{L}])/u.test(ours(o.now))},
  {id:'Fiora 44',group:'Fiora, trong trận',say:'Kế hoạch khi hơn đối với hai đội khác nhau',d:fencer(STILL),other:fencer(TEAMS.tanks),live:{self:'ahead'},want:(o,p)=>o.now!==p.now},
  {id:'Fiora 45',group:'Fiora, trong trận',say:'Kém người: không mở giao tranh',d:fencer({}),live:{away:['Orianna','Vi']},want:o=>!/Mở giao tranh/.test(o.now)},
];

// Fizz: Q cần chọn đích, W cường hóa đòn, E không thể bị chọn khi nhảy và gây sát thương/khống chế, R ném cá trước khi áp sát.
const fish = (foe = {}, mates = {}, lane = 'mid') => clash('Fizz', lane, foe, mates);
const FIZZ = [
  {id:'Fizz 1',group:'Fizz, đi đường',say:'Ahri E có thể né bằng E',d:fish({mid:'Ahri'}),want:o=>names(o.early,'Ahri','E')},
  {id:'Fizz 2',group:'Fizz, đi đường',say:'Annie có nội tại choáng: không tốn E sớm',d:fish({mid:'Annie'}),want:o=>says(o.brief,key('E'),/choáng|khống chế|né|giữ/)},
  {id:'Fizz 3',group:'Fizz, đi đường',say:'Lướt Q cần chọn mục tiêu, không dùng như chiêu né tự do',d:fish({mid:'Lux'}),want:o=>!dodges(o.early,'Lux','Q')},
  {id:'Fizz 4',group:'Fizz, đi đường',say:'Yasuo W chắn được cá của R',d:fish({mid:'Yasuo'}),want:o=>names(o.brief,'Yasuo','W')},
  {id:'Fizz 5',group:'Fizz, đi đường',say:'Zed có bóng để thoát; lời khuyên nhắc W hoặc R',d:fish({mid:'Zed'}),want:o=>names(o.early,'Zed','WR')},
  {id:'Fizz 6',group:'Fizz, đi đường',say:'Từ cấp 5 mở bằng R đối với người không có đường thoát',d:fish({mid:'Veigar'}),want:o=>says(o.early,key('R'),/cấp 5/)},
  {id:'Fizz 7',group:'Fizz, đi đường',say:'Lời dặn khác giữa Lux và Zed',d:fish({mid:'Lux'}),other:fish({mid:'Zed'}),want:(o,p)=>o.early!==p.early},
  {id:'Fizz 8',group:'Fizz, đi rừng',say:'Có cách gank cụ thể khi đi rừng',d:fish({}, {}, 'jungle'),want:o=>says(o.early,/gank/,/(?<![\p{L}'])[QWER](?![\p{L}'])/u)},
  {id:'Fizz 9',group:'Fizz, giao tranh',say:'R ném cá phải được dùng để mở dồn sát thương, không phải để chạy',d:fish(STILL),want:o=>key('R').test(ours(o.fight))&&!says(ours(o.fight),key('R'),/thoát|rút lui/)},
  {id:'Fizz 10',group:'Fizz, giao tranh',say:'Không chọn người đỡ đòn cả đội để kết liễu tuyến sau',d:fish(TEAMS.tanks),want:o=>!/Kết liễu/.test(o.title)},
  {id:'Fizz 11',group:'Fizz, giao tranh',say:'Đội hình nhiều khóa chân khác với dễ bắt',d:fish(TEAMS.control),other:fish(STILL),want:(o,p)=>o.frame!==p.frame},
  {id:'Fizz 12',group:'Fizz, giao tranh',say:'E giữ để né khi có khống chế nguy hiểm',d:fish(TEAMS.control),want:o=>says(o.brief,key('E'),/né|giữ|thoát/)},
  {id:'Fizz 13',group:'Fizz, giao tranh',say:'Không gọi người chơi bằng tên Fizz',each:[fish({}),fish(TEAMS.control)],want:o=>!/Fizz/.test(o.brief.replace(/Fizz, (đường|đi) /,''))},
  {id:'Fizz 14',group:'Fizz ở đội địch',say:'Ahri chờ Fizz dùng E rồi mới dồn chiêu',d:clash('Ahri','mid',{mid:'Fizz'}),want:o=>names(o.early,'Fizz','E')},
  {id:'Fizz 15',group:'Fizz ở đội địch',say:'Xạ thủ phải đề phòng Fizz áp sát bằng R hoặc E',d:clash('Ashe','dragon',{mid:'Fizz'}),want:o=>names(o.brief,'Fizz','ER')},
  {id:'Fizz 16',group:'Fizz, giao tranh',say:'Không dùng R để né hay thoát',each:[fish({}),fish(TEAMS.control)],want:o=>!says(ours(o.fight),key('R'),/thoát|rút lui|né(?![\p{L}])/u)},
];
const FIZZ_LIVE = [
  {id:'Fizz 40',group:'Fizz, trong trận',say:'Malphite mạnh: nhắc R',d:fish(TEAMS.control),live:{foe:'Malphite'},want:o=>names(o.now,'Malphite','R')},
  {id:'Fizz 41',group:'Fizz, trong trận',say:'Kai’Sa mạnh: nhắc đúng chiêu',d:fish({}),live:{foe:"Kai'Sa"},want:o=>names(o.now,"Kai'Sa",'ER')},
  {id:'Fizz 42',group:'Fizz, trong trận',say:'Đang yếu: tránh mở giao tranh',d:fish({}),live:{self:'behind'},want:o=>!/Mở giao tranh/.test(o.now)&&/Lee Sin|Ahri|Kai'Sa/.test(o.now)},
  {id:'Fizz 43',group:'Fizz, trong trận',say:'Đang mạnh: có chiêu cụ thể',d:fish({}),live:{self:'ahead'},want:o=>/[QWER](?![\p{L}])/u.test(ours(o.now))},
  {id:'Fizz 44',group:'Fizz, trong trận',say:'Hai đội khác nhau, cách đánh khi hơn phải khác',d:fish(STILL),other:fish(TEAMS.tanks),live:{self:'ahead'},want:(o,p)=>o.now!==p.now},
  {id:'Fizz 45',group:'Fizz, trong trận',say:'Kém người: không mở giao tranh',d:fish({}),live:{away:['Ornn','Vi']},want:o=>!/Mở giao tranh/.test(o.now)},
];

export const ROSTER_CASES = [...AATROX, ...AHRI, ...AKALI, ...AKSHAN, ...ALISTAR, ...AMBESSA, ...AMUMU, ...ANNIE, ...ASHE, ...SOL, ...AURORA, ...BARD, ...BLITZ, ...BRAND, ...BRAUM, ...CAITLYN, ...CAMILLE, ...CHO, ...CORKI, ...DARIUS, ...DIANA, ...MUNDO, ...DRAVEN, ...EKKO, ...EVE, ...EZ, ...FIDDLE, ...FIORA, ...FIZZ, ...Object.entries(ROSTER).flatMap(([n]) => awayCases(n))], ROSTER_LIVE = [...AATROX_LIVE, ...AHRI_LIVE, ...AKALI_LIVE, ...AKSHAN_LIVE, ...ALISTAR_LIVE, ...AMBESSA_LIVE, ...AMUMU_LIVE, ...ANNIE_LIVE, ...ASHE_LIVE, ...SOL_LIVE, ...AURORA_LIVE, ...BARD_LIVE, ...BLITZ_LIVE, ...BRAND_LIVE, ...BRAUM_LIVE, ...CAITLYN_LIVE, ...CAMILLE_LIVE, ...CHO_LIVE, ...CORKI_LIVE, ...DARIUS_LIVE, ...DIANA_LIVE, ...MUNDO_LIVE, ...DRAVEN_LIVE, ...EKKO_LIVE, ...EVE_LIVE, ...EZ_LIVE, ...FIDDLE_LIVE, ...FIORA_LIVE, ...FIZZ_LIVE, ...Object.entries(ROSTER).flatMap(([n, [lane]]) => liveCases(n, lane))];
