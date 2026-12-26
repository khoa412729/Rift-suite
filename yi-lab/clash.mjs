// Đề bài thứ ba: vào giao tranh thế nào, cho mọi lối chơi. Volibear là tướng mẫu do chủ dự án chọn, đại diện nhóm lao vào; mỗi tướng kia thử một cơ chế riêng.
// Volibear phải chạy tới đánh trúng mới làm choáng được, nên câu hỏi quan trọng nhất là mục tiêu còn chiêu thoát hay không, và ai chặn được cú choáng đó.
// Kỳ vọng viết theo dữ kiện chiêu trong Core, trước khi viết phần Lab trả lời chúng.
import {TEAMS, names} from './cases.mjs';

const ALLIES = {baron: 'Ornn', jungle: 'Vi', mid: 'Orianna', dragon: 'Jinx', support: 'Lulu'}, FOES = {baron: 'Garen', jungle: 'Lee Sin', mid: 'Ahri', dragon: "Kai'Sa", support: 'Nami'};
export const VOLI = 'Volibear';
const five = (baron, jungle, mid, dragon, support) => ({baron, jungle, mid, dragon, support});
/** `me` đi `lane`; `foes` và `mates` chỉ ghi những người khác với trận thường. */
export function clash(me, lane, foes = {}, mates = {}) {
  const allies = {...ALLIES, ...mates};
  delete allies[lane];
  return {lane, me, allies, enemies: {...FOES, ...foes}, bans: []};
}
const voli = (foes, mates, lane = 'jungle') => clash(VOLI, lane, foes, mates);
const shoot = (me, foes, mates) => clash(me, 'dragon', foes, mates), cast = (me, foes, mates) => clash(me, 'mid', foes, mates), aid = (me, foes, mates) => clash(me, 'support', foes, mates);
const STILL = five('Garen', 'Lee Sin', 'Annie', 'Ashe', 'Soraka'), QUICK = five('Garen', 'Lee Sin', 'Fizz', 'Ezreal', 'Nami'), DIVERS = five('Camille', "Kha'Zix", 'Zed', 'Samira', 'Pyke'), LONELY = five('Teemo', 'Nidalee', 'Lux', 'Ezreal', 'Soraka');
const DIVE = /Camille|Kha'Zix|Zed|Samira|Pyke/, key = k => new RegExp(`(?<![\\p{L}'])${k}(?![\\p{L}'])`, 'u');
const any = (o, l) => l.some(([who, keys]) => names(o.fight, who, keys)), CONTROL = [['Malphite', 'R'], ['Rammus', 'EQ'], ['Lissandra', 'WR'], ['Ashe', 'R'], ['Leona', 'EQR']];
/** Mỗi tướng một câu giống nhau cho mọi trận thì sai: gặp hai đội trái ngược phải nói khác nhau. */
const differs = (o, p) => o.frame !== p.frame;

export const CLASH_CASES = [
  // Volibear: vào bằng gì
  {id: 'V1', group: 'Volibear, cách vào', say: 'Tuyến sau không có chiêu cơ động: nhảy vào bằng R rồi làm choáng bằng Q, mục tiêu là Annie hoặc Ashe', d: voli(STILL), want: o => /Annie|Ashe/.test(o.title) && key('R').test(o.fight) && key('Q').test(o.fight)},
  {id: 'V2', group: 'Volibear, cách vào', say: 'Ezreal và Fizz đều có chiêu thoát: giữ Q tới khi mục tiêu đã dùng chiêu đó', d: voli(QUICK), want: o => key('Q').test(o.fight) && any(o, [['Ezreal', 'E'], ['Fizz', 'E']])},
  {id: 'V3', group: 'Volibear, cách vào', say: 'Năm tướng đỡ đòn: đánh người gần nhất, không hứa hạ mục tiêu mỏng', d: voli(TEAMS.tanks), want: o => /gần nhất/.test(o.fight) && !/Kết liễu/.test(o.title)},
  {id: 'V4', group: 'Volibear, cách vào', say: 'Đội cấu rỉa có Janna: phải chờ Janna dùng chiêu đẩy lùi', d: voli(TEAMS.kiting), want: o => names(o.fight, 'Janna', 'QR')},
  {id: 'V6', group: 'Volibear, cách vào', say: 'Bốn tướng địch chuyên áp sát, đội có Jinx: ở lại giữ Jinx, dành Q cho kẻ lao vào', d: voli(DIVERS), want: o => /Jinx/.test(o.title + o.fight) && key('Q').test(o.fight) && /Camille|Kha'Zix|Zed|Pyke/.test(o.fight)},
  {id: 'V7', group: 'Volibear, cách vào', say: 'Gặp đội cấu rỉa và gặp năm tướng đỡ đòn thì vào khác nhau', d: voli(TEAMS.kiting), other: voli(TEAMS.tanks), want: differs},
  {id: 'V8', group: 'Volibear, cách vào', say: 'Đi đường Baron cũng phải tính chiêu thoát của mục tiêu', d: voli(QUICK, {}, 'baron'), want: o => any(o, [['Ezreal', 'E'], ['Fizz', 'E']])},
  // Volibear: cú choáng bị chặn
  {id: 'C1', group: 'Volibear, ai chặn được Q', say: 'Morgana cho đồng đội khiên chống khống chế bằng E', d: voli({...STILL, support: 'Morgana'}), want: o => names(o.fight, 'Morgana', 'E')},
  {id: 'C2', group: 'Volibear, ai chặn được Q', say: 'Sivir là mục tiêu mỏng duy nhất: E của Sivir chặn được Q', d: voli(five('Garen', 'Lee Sin', 'Galio', 'Sivir', 'Braum')), want: o => names(o.fight, 'Sivir', 'E')},
  {id: 'C3', group: 'Volibear, ai chặn được Q', say: 'Olaf miễn khống chế khi dùng R: không dùng Q lúc đó', d: voli({baron: 'Olaf'}), want: o => names(o.fight, 'Olaf', 'R')},
  {id: 'C4', group: 'Volibear, ai chặn được Q', say: 'Q là đòn đánh nên trượt khi Jax bật E', d: voli({baron: 'Jax'}), want: o => names(o.fight, 'Jax', 'E')},
  {id: 'C5', group: 'Volibear, ai chặn được Q', say: 'Fiora đỡ cú choáng bằng W rồi làm choáng ngược lại', d: voli({baron: 'Fiora'}), want: o => names(o.fight, 'Fiora', 'W')},
  {id: 'C6', group: 'Volibear, ai chặn được Q', say: 'Teemo gây mù bằng Q: đòn đánh kèm choáng sẽ trượt', d: voli({baron: 'Teemo'}), want: o => names(o.fight, 'Teemo', 'Q')},
  // Volibear: khống chế của địch
  {id: 'K1', group: 'Volibear, khống chế của địch', say: 'Năm tướng khống chế: nêu ít nhất một chiêu phải chờ', d: voli(TEAMS.control), want: o => any(o, CONTROL)},
  {id: 'K2', group: 'Volibear, khống chế của địch', say: 'Địch không có khống chế cứng: không bảo chờ', d: voli(TEAMS.open), want: o => !/[Cc]hờ/.test(o.fight)},
  {id: 'K3', group: 'Volibear, khống chế của địch', say: 'Tryndamere không thể bị hạ gục khi dùng R', d: voli({baron: 'Tryndamere'}), want: o => names(o.fight, 'Tryndamere', 'R')},
  // Volibear: đồng đội
  {id: 'D1', group: 'Volibear, đồng đội', say: 'Có Malphite: để Malphite mở bằng R rồi vào', d: voli({}, {baron: 'Malphite'}), want: o => names(o.fight, 'Malphite', 'R')},
  {id: 'D2', group: 'Volibear, đồng đội', say: 'Cả đội mỏng và không ai mở giao tranh được: chính Volibear phải mở', d: voli({}, LONELY), want: o => /[Mm]ở giao tranh/.test(o.title) || /bạn[^.]*mở giao tranh/i.test(o.fight)},
  {id: 'D3', group: 'Volibear, đồng đội', say: 'Có Kayle: nhắc R của Kayle giữ mạng', d: voli({}, {mid: 'Kayle'}), want: o => names(o.fight, 'Kayle', 'R')},
  {id: 'D4', group: 'Volibear, đồng đội', say: 'Có Zilean: nhắc R của Zilean hồi sinh', d: voli({}, {mid: 'Zilean'}), want: o => names(o.fight, 'Zilean', 'R')},
  ...[['S1', STILL], ['S2', TEAMS.control], ['S3', DIVERS], ['S4', TEAMS.kiting]].map(([id, foes]) => ({id, group: 'Volibear, không nói sai', say: 'Chỉ Q làm choáng: không gọi W, E, R là khống chế, không hứa Volibear né được chiêu', d: voli(foes), want: o => !/(khống chế|choáng) bằng [WER]|bằng [WER] để (khống chế|làm choáng)|Dùng [QWER] để né/.test(o.fight)})),
  // Các tướng lao vào khác, mỗi tướng một cơ chế
  // Câu về Poppy ban đầu hỏi cú nhảy R của Volibear; chưa có nguồn nào cho biết W của Poppy có chặn được chiêu cuối đó không, nên hỏi Q của Jax, một chiêu lướt thường.
  {id: 'A0', group: 'Tướng khác', say: 'Jax gặp Poppy: W cấm lướt nên chặn cú nhảy Q', d: clash('Jax', 'baron', {jungle: 'Poppy'}), want: o => names(o.fight, 'Poppy', 'W')},
  {id: 'A1', group: 'Tướng khác', say: 'Darius: chỉ kéo bằng E khi mục tiêu đã dùng chiêu thoát', d: clash('Darius', 'baron', QUICK), want: o => any(o, [['Ezreal', 'E'], ['Fizz', 'E']])},
  {id: 'A2', group: 'Tướng khác', say: 'Darius gặp đội cấu rỉa và gặp năm tướng đỡ đòn thì vào khác nhau', d: clash('Darius', 'baron', TEAMS.kiting), other: clash('Darius', 'baron', TEAMS.tanks), want: differs},
  {id: 'A3', group: 'Tướng khác', say: 'Jax gặp ba tướng sống nhờ đòn đánh: bật E để né đòn đánh, nêu tên người bị khắc', d: clash('Jax', 'baron', five('Tryndamere', 'Master Yi', 'Ahri', 'Vayne', 'Nami')), want: o => key('E').test(o.fight) && /đòn đánh[^.]*(Tryndamere|Master Yi|Vayne)|(Tryndamere|Master Yi|Vayne)[^.]*đòn đánh/.test(o.fight)},
  {id: 'A4', group: 'Tướng khác', say: 'Jax gặp đội toàn chiêu phép: không nói E né được, vì E chỉ né đòn đánh', d: clash('Jax', 'baron', TEAMS.magic), want: o => !/né[^.]*đòn đánh/.test(o.fight)},
  {id: 'A5', group: 'Tướng khác', say: 'Olaf gặp năm tướng khống chế: dùng R để miễn khống chế, không ngồi chờ', d: clash('Olaf', 'baron', TEAMS.control), want: o => key('R').test(o.fight) && /miễn/.test(o.fight) && any(o, CONTROL) && !/^Chờ/.test(o.fight)},
  {id: 'A6', group: 'Tướng khác', say: 'Olaf gặp đội không có khống chế cứng: không bảo giữ R để miễn khống chế', d: clash('Olaf', 'baron', {...TEAMS.open, baron: 'Garen'}), want: o => !/miễn[^.]*khống chế/.test(o.fight)},
  {id: 'A7', group: 'Tướng khác', say: 'Camille gặp Malphite: dùng R để né R của Malphite', d: clash('Camille', 'baron', {baron: 'Malphite'}), want: o => names(o.fight, 'Malphite', 'R')},
  {id: 'A8', group: 'Tướng khác', say: 'Fiora gặp năm tướng khống chế: giữ W cho một chiêu cụ thể', d: clash('Fiora', 'baron', TEAMS.control), want: o => key('W').test(o.fight) && any(o, CONTROL)},
  {id: 'A9', group: 'Tướng khác', say: 'Garen không có chiêu tới xa: gặp đội cấu rỉa và gặp năm tướng đỡ đòn thì vào khác nhau', d: clash('Garen', 'baron', TEAMS.kiting), other: clash('Garen', 'baron', TEAMS.tanks), want: differs},
  {id: 'A10', group: 'Tướng khác', say: 'Vi có Amumu cùng đội: để Amumu mở bằng Q hoặc R', d: clash('Vi', 'jungle', {}, {baron: 'Amumu'}), want: o => names(o.fight, 'Amumu', 'QR')},
  // Xạ thủ: ai áp sát được mình, chiêu nào để thoát, đứng gần ai
  {id: 'X1', group: 'Xạ thủ', say: 'Jinx gặp bốn tướng áp sát: giữ E cho kẻ lao vào, nêu tên người đó', d: shoot('Jinx', DIVERS), want: o => key('E').test(o.fight) && DIVE.test(o.title + o.fight)},
  {id: 'X2', group: 'Xạ thủ', say: 'Jinx gặp năm tướng đỡ đòn: đánh người gần nhất, không hứa hạ mục tiêu mỏng', d: shoot('Jinx', TEAMS.tanks), want: o => /gần nhất/.test(o.fight) && !/Kết liễu/.test(o.title)},
  {id: 'X3', group: 'Xạ thủ', say: 'Jinx gặp Blitzcrank: tránh Q kéo', d: shoot('Jinx', {support: 'Blitzcrank'}), want: o => names(o.fight, 'Blitzcrank', 'Q')},
  {id: 'X4', group: 'Xạ thủ', say: 'Jinx gặp Malphite: giữ khoảng cách tới khi Malphite dùng R', d: shoot('Jinx', {baron: 'Malphite'}), want: o => names(o.fight, 'Malphite', 'R')},
  {id: 'X5', group: 'Xạ thủ', say: 'Jinx có Lulu cùng đội, địch nhiều tướng áp sát: đứng gần Lulu', d: shoot('Jinx', DIVERS), want: o => /Lulu/.test(o.fight)},
  {id: 'X6', group: 'Xạ thủ', say: 'Jinx gặp Rammus: ngừng đánh khi Rammus dùng W phản sát thương', d: shoot('Jinx', {jungle: 'Rammus'}), want: o => names(o.fight, 'Rammus', 'W')},
  {id: 'X7', group: 'Xạ thủ', say: 'Jinx gặp Yasuo: tường gió W chặn mọi đòn đánh và đạn', d: shoot('Jinx', {mid: 'Yasuo'}), want: o => names(o.fight, 'Yasuo', 'W')},
  {id: 'X8', group: 'Xạ thủ', say: 'Ezreal gặp bốn tướng áp sát: giữ E để thoát, không dùng E để vào', d: shoot('Ezreal', DIVERS), want: o => /[Gg]iữ E/.test(o.fight) && DIVE.test(o.title + o.fight) && !/E áp sát/.test(o.fight)},
  {id: 'X9', group: 'Xạ thủ', say: "Kog'Maw không có chiêu thoát và khống chế: phải đứng gần người bảo vệ hoặc sau tướng đỡ đòn", d: shoot("Kog'Maw", DIVERS), want: o => /(gần|sau|cạnh) (Lulu|Ornn)/.test(o.fight)},
  {id: 'X10', group: 'Xạ thủ', say: 'Vayne gặp bốn tướng áp sát: giữ E để đẩy lùi', d: shoot('Vayne', DIVERS), want: o => key('E').test(o.fight) && DIVE.test(o.title + o.fight)},
  {id: 'X11', group: 'Xạ thủ', say: 'Jhin gặp đội áp sát và gặp đội cấu rỉa thì đứng khác nhau', d: shoot('Jhin', DIVERS), other: shoot('Jhin', TEAMS.kiting), want: differs},
  {id: 'X12', group: 'Xạ thủ', say: 'Jinx không có chiêu lướt: không bảo dùng chiêu để lướt đi hay thoát thân', d: shoot('Jinx', DIVERS), want: o => !/\b[QWER] để (thoát|lướt|lùi)/.test(o.fight)},
  // Pháp sư: dồn chiêu vào ai, chiêu nào phải giữ lại
  {id: 'M1', group: 'Pháp sư', say: 'Ahri gặp tuyến sau không có chiêu cơ động: E mê hoặc Annie hoặc Ashe trước rồi dồn chiêu', d: cast('Ahri', STILL), want: o => /Annie|Ashe|Soraka/.test(o.title) && key('E').test(o.fight)},
  {id: 'M2', group: 'Pháp sư', say: 'Ahri gặp Ezreal và Fizz: giữ E tới khi mục tiêu đã dùng chiêu thoát', d: cast('Ahri', QUICK), want: o => key('E').test(o.fight) && any(o, [['Ezreal', 'E'], ['Fizz', 'E']])},
  {id: 'M3', group: 'Pháp sư', say: 'Ahri gặp Morgana: E của Morgana chặn được chiêu mê hoặc', d: cast('Ahri', {...STILL, support: 'Morgana'}), want: o => names(o.fight, 'Morgana', 'E')},
  {id: 'M4', group: 'Pháp sư', say: 'Ahri gặp Yasuo: W của Yasuo chặn đạn', d: cast('Ahri', {mid: 'Yasuo'}), want: o => names(o.fight, 'Yasuo', 'W')},
  {id: 'M5', group: 'Pháp sư', say: 'Syndra gặp năm tướng đỡ đòn: đánh người gần nhất', d: cast('Syndra', TEAMS.tanks), want: o => /gần nhất/.test(o.fight)},
  {id: 'M6', group: 'Pháp sư', say: 'Lux gặp bốn tướng áp sát: giữ Q cho kẻ lao vào', d: cast('Lux', DIVERS), want: o => key('Q').test(o.fight) && DIVE.test(o.title + o.fight)},
  {id: 'M7', group: 'Pháp sư', say: 'Lux gặp Ezreal và Fizz: chỉ dùng Q khi mục tiêu hết chiêu thoát', d: cast('Lux', QUICK), want: o => key('Q').test(o.fight) && any(o, [['Ezreal', 'E'], ['Fizz', 'E']])},
  {id: 'M8', group: 'Pháp sư', say: 'Veigar gặp đội áp sát và gặp đội cấu rỉa thì dùng E khác nhau', d: cast('Veigar', DIVERS), other: cast('Veigar', TEAMS.kiting), want: differs},
  // Sát thủ
  {id: 'S5', group: 'Sát thủ', say: 'Zed gặp tuyến sau không có chiêu cơ động: kết liễu Annie, Ashe hoặc Soraka', d: cast('Zed', STILL), want: o => /Kết liễu (Annie|Ashe|Soraka)/.test(o.title) && key('R').test(o.fight)},
  {id: 'S6', group: 'Sát thủ', say: 'Zed gặp Kayle: R của Kayle giữ mạng cho mục tiêu', d: cast('Zed', {baron: 'Kayle'}), want: o => names(o.fight, 'Kayle', 'R')},
  {id: 'S7', group: 'Sát thủ', say: 'Zed gặp Lulu: R của Lulu giữ mạng cho mục tiêu', d: cast('Zed', {support: 'Lulu'}, {support: 'Nami'}), want: o => names(o.fight, 'Lulu', 'R')},
  {id: 'S8', group: 'Sát thủ', say: 'Katarina phải đứng vận R: chờ khống chế của địch trước khi vào', d: cast('Katarina', TEAMS.control), want: o => /[Cc]hờ/.test(o.fight) && any(o, CONTROL)},
  {id: 'S9', group: 'Sát thủ', say: "Kha'Zix gặp năm tướng đỡ đòn: không hứa kết liễu ai", d: clash("Kha'Zix", 'jungle', TEAMS.tanks), want: o => !/Kết liễu/.test(o.title) && /gần nhất/.test(o.fight)},
  {id: 'S10', group: 'Sát thủ', say: 'Zed gặp năm tướng khống chế và gặp tuyến sau trống trải thì vào khác nhau', d: cast('Zed', TEAMS.control), other: cast('Zed', STILL), want: differs},
  // Mở giao tranh: mở vào ai, ai theo kịp, khi nào không nên mở
  {id: 'O1', group: 'Mở giao tranh', say: 'Leona gặp tuyến sau không có chiêu cơ động: mở vào Annie, Ashe hoặc Soraka, nêu tên đồng đội theo kịp', d: aid('Leona', STILL), want: o => /Mở giao tranh vào (Annie|Ashe|Soraka)/.test(o.title) && /Ornn|Vi|Orianna|Jinx/.test(o.fight)},
  {id: 'O2', group: 'Mở giao tranh', say: 'Leona gặp Ezreal và Fizz: chờ chiêu thoát của mục tiêu', d: aid('Leona', QUICK), want: o => any(o, [['Ezreal', 'E'], ['Fizz', 'E']])},
  {id: 'O3', group: 'Mở giao tranh', say: 'Leona gặp Janna: Q hoặc R của Janna ngắt được lượt mở', d: aid('Leona', TEAMS.kiting), want: o => names(`${o.fight} ${o.early}`, 'Janna', 'QR')}, // Janna đi cùng đường nên chiêu này có thể đã được dặn từ đầu trận, giao tranh không nhắc lại
  {id: 'O4', group: 'Mở giao tranh', say: 'Leona gặp Morgana: E của Morgana chặn khống chế', d: aid('Leona', {...STILL, support: 'Morgana'}), want: o => names(o.fight, 'Morgana', 'E')},
  {id: 'O5', group: 'Mở giao tranh', say: 'Đồng đội toàn đứng xa cấu rỉa: nhắc Leona không ai theo kịp', d: aid('Leona', {}, five('Teemo', 'Nidalee', 'Lux', 'Ezreal')), want: o => /theo/.test(o.fight)},
  {id: 'O6', group: 'Mở giao tranh', say: 'Leona gặp bốn tướng áp sát, đội có Jinx: phải quay lại hoặc ở lại giữ Jinx', d: aid('Leona', DIVERS), want: o => /Jinx/.test(o.fight) && DIVE.test(o.title + o.fight)},
  {id: 'O7', group: 'Mở giao tranh', say: 'Leona gặp năm tướng đỡ đòn và gặp tuyến sau mỏng thì mở khác nhau', d: aid('Leona', TEAMS.tanks), other: aid('Leona', STILL), want: differs},
  {id: 'O8', group: 'Mở giao tranh', say: 'Malphite gặp Yasuo và đội mỏng: mở bằng R, nêu tên mục tiêu', d: clash('Malphite', 'baron', STILL), want: o => key('R').test(o.fight) && /Mở giao tranh vào (Annie|Ashe|Soraka)/.test(o.title)},
  {id: 'O9', group: 'Mở giao tranh', say: 'Nautilus gặp Olaf: R của Olaf miễn khống chế', d: aid('Nautilus', {baron: 'Olaf'}), want: o => names(o.fight, 'Olaf', 'R')},
  // Hỗ trợ: bảo vệ ai, trước chiêu nào của ai
  {id: 'H1', group: 'Hỗ trợ', say: 'Lulu gặp bốn tướng áp sát, đội có Jinx: bảo vệ Jinx, W dành cho kẻ lao vào', d: aid('Lulu', DIVERS), want: o => /Bảo vệ Jinx/.test(o.title) && key('W').test(o.fight) && DIVE.test(o.fight)},
  {id: 'H2', group: 'Hỗ trợ', say: 'Lulu gặp năm tướng khống chế: nêu chiêu của địch để dùng R hoặc E đúng lúc', d: aid('Lulu', TEAMS.control), want: o => any(o, CONTROL) && /\b[ER]\b/.test(o.fight)},
  {id: 'H3', group: 'Hỗ trợ', say: 'Đội có Master Yi và Jhin: Lulu bảo vệ Master Yi, người tận dụng tốc độ đánh', d: aid('Lulu', {}, {jungle: 'Master Yi', dragon: 'Jhin'}), want: o => /Master Yi/.test(o.title)},
  {id: 'H4', group: 'Hỗ trợ', say: 'Janna gặp bốn tướng áp sát: Q hoặc R đẩy kẻ lao vào khỏi Jinx', d: aid('Janna', DIVERS), want: o => key('[QR]').test(o.fight) && /Jinx/.test(o.title + o.fight) && DIVE.test(o.fight)},
  {id: 'H5', group: 'Hỗ trợ', say: 'Soraka không có choáng hay hất tung: không nói Soraka làm được', d: aid('Soraka', DIVERS), want: o => /Jinx/.test(o.title + o.fight) && !/(choáng|hất tung|đẩy lùi) (bằng|Zed|Camille|Kha)/.test(o.fight)},
  {id: 'H6', group: 'Hỗ trợ', say: 'Zilean gặp bốn tướng áp sát: giữ R hồi sinh cho Jinx', d: aid('Zilean', DIVERS), want: o => key('R').test(o.fight) && /Jinx/.test(o.title + o.fight)},
  {id: 'H7', group: 'Hỗ trợ', say: 'Morgana gặp năm tướng khống chế: E dành cho một chiêu cụ thể của địch', d: aid('Morgana', TEAMS.control), want: o => key('E').test(o.fight) && any(o, CONTROL)},
  {id: 'H8', group: 'Hỗ trợ', say: 'Braum gặp bốn tướng áp sát: ở lại giữ Jinx', d: aid('Braum', DIVERS), want: o => /Jinx/.test(o.title + o.fight)},
  {id: 'H9', group: 'Hỗ trợ', say: 'Lulu gặp đội áp sát và gặp đội cấu rỉa thì dùng chiêu khác nhau', d: aid('Lulu', DIVERS), other: aid('Lulu', TEAMS.kiting), want: differs},
];
/** Tướng mẫu của từng lối chơi: câu giao tranh không được giống nhau ở quá 35% số trận. */
export const CLASH_SAMPLES = [[VOLI, 'jungle'], [VOLI, 'baron'], ['Darius', 'baron'], ['Jax', 'baron'], ['Camille', 'baron'], ['Olaf', 'baron'], ['Garen', 'baron'], ['Vi', 'jungle'],
  ['Jinx', 'dragon'], ['Jhin', 'dragon'], ['Ezreal', 'dragon'], ['Ahri', 'mid'], ['Syndra', 'mid'], ['Lux', 'mid'], ['Zed', 'mid'], ["Kha'Zix", 'jungle'], ['Leona', 'support'], ['Malphite', 'baron'], ['Nautilus', 'support'], ['Lulu', 'support'], ['Janna', 'support'], ['Soraka', 'support']];
