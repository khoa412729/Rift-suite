// Đề bài chung mà tướng nào đã làm xong cũng phải qua: đi lệch vị trí và lúc trận đang diễn ra. Đề riêng của từng tướng nằm ở roster.mjs.
// Kỳ vọng viết theo việc một người chơi cần biết lúc đó, không theo câu chữ đang có. Tướng bám vào đồng đội có bộ đề riêng ở live.mjs nên không dùng bộ này.
import {loadData} from '../../app/build.mjs';
import {TEAMS} from './cases.mjs';
import {clash} from './clash.mjs';

const data = loadData(), LANES = {baron: 'đường Baron', jungle: 'đi rừng', mid: 'đường giữa', dragon: 'đường Rồng', support: 'hỗ trợ'};
const SPARE = {baron: 'Garen', jungle: 'Lee Sin', mid: 'Syndra', dragon: 'Jhin', support: 'Nami'}, HOME = {baron: 'Ornn', jungle: 'Vi', mid: 'Orianna', dragon: 'Jinx', support: 'Lulu'};
/** Trận của `me`; tướng đang chơi có sẵn trong đội hình mẫu thì chỗ đó đổi sang người khác. */
const game = (me, lane, foes = {}) => { const d = clash(me, lane, foes); for (const l of Object.keys(SPARE)) if (d.enemies[l] === me) d.enemies[l] = SPARE[l]; return d; };
/** Món gỡ khống chế cho đồng đội, theo Core. */
const frees = n => /\bally cleanse\b/.test(data.core.items[n] ?? '');
const gives = kind => n => Boolean(data.items[n]?.gives.includes(kind)), GO = /Kết liễu|Dồn sát thương|Dồn chiêu|Hạ tướng/;

/** Còn lại chiêu của chính mình sau khi bỏ mọi chỗ nói về chiêu của người khác. */
export function mine(text, d) {
  const names = [...Object.values(d.allies), ...Object.values(d.enemies)].sort((a, b) => b.length - a.length).map(n => n.replace(/[.']/g, '\\$&')).join('|'), keys = '[QWER](?:(?:, | và | hoặc )[QWER])*';
  return text.replace(new RegExp(`${keys} của (?:${names})`, 'g'), '').replace(new RegExp(`(?:${names})(?: đã| vừa)? (?:dùng|còn) ${keys}`, 'g'), '').match(/(?<![\p{L}'])[QWE](?![\p{L}'])/gu) ?? [];
}

/** Đi lệch vị trí: những đường mà tướng này ít đi vẫn phải có lời khuyên theo bộ chiêu của chính mình. */
export function awayCases(me) {
  const usual = Object.keys(data.builds[me]), out = [], add = (id, say, rest) => out.push({id: `${me} L${id}`, group: `${me}, đi lệch vị trí`, say, ...rest});
  for (const lane of Object.keys(LANES).filter(l => !usual.includes(l))) {
    const d = game(me, lane), bot = ['dragon', 'support'].includes(lane);
    // Ban đầu chỉ dò chữ "rừng". Sửa: lộ trình nêu bùa bắt đầu và đường nên gank là đủ, câu dặn cách gank nay thay câu nhắc người đi rừng địch.
    if (lane === 'jungle') { add(lane, 'đi rừng: có lộ trình, không nhắc chuyện ăn lính', {d, want: o => /rừng|Bùa [^.]*gank/.test(o.early) && !/ăn lính|đợt lính|đẩy lính/.test(o.early)}); continue; }
    add(lane, `${LANES[lane]}: phần đi đường nhắc ít nhất một chiêu của mình`, {d, want: o => mine(o.early, d).length > 0});
    const other = game(me, lane, bot ? {dragon: 'Ashe', support: 'Soraka'} : {[lane]: lane === 'mid' ? 'Annie' : 'Darius'});
    add(`${lane} khác`, `${LANES[lane]}: đối thủ khác thì câu đầu khác`, {d, other, want: (o, p) => o.early.split(/(?<=\.) /)[0] !== p.early.split(/(?<=\.) /)[0]});
    if (bot) for (const [k, x] of [['', d], [' khác', other], [' ép', game(me, lane, {dragon: 'Draven', support: 'Leona'})]]) add(`${lane} lên ai${k}`, `${LANES[lane]}, gặp ${x.enemies.dragon} và ${x.enemies.support}: có câu nói rõ dùng chiêu nào của mình trước ai`, {d: x, want: o => o.early.split(/(?<=\.) /).some(l => mine(l, x).length > 0 && ['dragon', 'support'].some(k2 => l.includes(x.enemies[k2])))});
    if (lane === 'support') add('giúp', 'hỗ trợ: nói rõ mình làm được gì cho Jinx, hoặc thiếu gì', {d, want: o => /Jinx/.test(o.early) && (mine(o.early, d).length > 0 || /không có (khống chế|chiêu bảo vệ)/.test(o.early))});
    if (lane !== 'baron') add(`${lane} việc`, `${LANES[lane]}: không giao việc đẩy đường xa`, {d, want: o => !/Đẩy đường xa/.test(o.title)});
  }
  return out;
}

/** Giữa trận: mua món nào kế tiếp, ai vắng mặt, đồng đội nào đang mạnh. */
export function liveCases(me, lane) {
  const {items, boots} = data.builds[me][lane], first = items.find(n => !data.items[n].boots && data.items[n].group !== 'quest'), one = [first, boots ?? items.find(n => data.items[n].boots)].filter(Boolean), d = foes => game(me, lane, foes), us = Object.entries(HOME).filter(([l]) => l !== lane).map(x => x[1]), star = us.includes('Jinx') ? 'Jinx' : 'Orianna';
  const strong = foes => Object.values(d(foes).enemies), healer = ['Vladimir', 'Aatrox'].find(n => n !== me), heals = {...TEAMS.healing}, heal = o => o.items.filter(gives('antiheal'));
  const say = (id, group, text, team, live, want, other) => ({id: `${me} T${id}`, group: `${me}, ${group}`, say: text, d: d(team), live, want, ...other ? {other: d(other)} : {}});
  // Bộ đồ gốc đã có món giảm hồi máu làm món đầu thì đề về món đó không còn ý nghĩa.
  const cures = !gives('antiheal')(first);
  return [
    // Ban đầu chỉ nhận món có kháng phép. Sửa: hỗ trợ hồi máu không phải mục tiêu của Syndra, nên món gỡ choáng của Syndra cho xạ thủ cũng đúng.
    say(1, 'mua tiếp', 'Syndra mạnh: món kế tiếp có kháng phép, hoặc gỡ được khống chế cho đồng đội', TEAMS.magic, {foe: 'Syndra', bought: one}, o => gives('mr')(o.next) || frees(o.next)),
    say(2, 'mua tiếp', 'Zed mạnh: món kế tiếp có giáp', TEAMS.physical, {foe: 'Zed', bought: one}, o => gives('armor')(o.next)),
    cures && say(3, 'mua tiếp', `${healer} mạnh: món kế tiếp giảm hồi máu`, heals, {foe: healer, bought: one}, o => gives('antiheal')(o.next)),
    cures && say(4, 'mua tiếp', 'Đã có món giảm hồi máu thì không khuyên món thứ hai', heals, {foe: healer, bought: [...one, Object.keys(data.items).find(n => gives('antiheal')(n) && gives(data.champions[me].dmg === 'ap' ? 'ap' : 'ad')(n))]}, o => heal(o).length === 1 && !gives('antiheal')(o.next)),
    say(5, 'vắng mặt', 'Ba tướng khống chế vắng mặt: lấy mục tiêu lớn, không nhắc họ trong giao tranh', TEAMS.control, {away: ['Malphite', 'Leona', 'Lissandra']}, o => /Baron/.test(o.verdict) && !/Malphite|Leona|Lissandra/.test(o.fight)),
    say(6, 'vắng mặt', 'Tướng đi rừng của địch vắng mặt: nhắc Trừng Phạt', {}, {away: ['Lee Sin']}, o => /Trừng Phạt/.test(o.verdict + o.fight)),
    say(7, 'vắng mặt', 'Kém hai người: không giao việc hạ gục, nói cách rút', {}, {away: us.slice(0, 2)}, o => !GO.test(o.title) && !o.targets.length && /rút|né|lùi/i.test(o.fight)),
    say(8, 'vắng mặt', 'Còn một mình: không giao việc hạ gục ai', {}, {away: us}, o => !GO.test(o.title) && !o.targets.length),
    say(9, 'vắng mặt', 'Địch chỉ còn một tướng: lấy Baron, không chờ đồng đội mở giao tranh', {}, {away: strong({}).slice(1)}, o => /Baron/.test(o.verdict) && !/mở giao tranh/.test(o.fight)),
    say(10, 'vắng mặt', "Pyke và Kha'Zix vắng mặt: không chờ chiêu của họ", TEAMS.physical, {away: ['Pyke', "Kha'Zix"]}, o => !/chờ[^.]*(Pyke|Kha'Zix)/i.test(o.fight)),
    say(11, 'vắng mặt', 'Kém hai người, Zed mạnh: nhắc Zed, không bảo phản công', TEAMS.physical, {foe: 'Zed', away: us.slice(-2)}, o => !/phản công/.test(o.now + o.fight) && /Zed/.test(o.now + o.fight)),
    say(12, 'đồng đội mạnh', `${star} mạnh: nói việc cụ thể cùng ${star}`, {}, {ally: star}, o => o.now.includes(star)),
    say(13, 'đồng đội mạnh', `${star} mạnh nhưng vắng mặt: không bảo đi cùng ${star}`, {}, {ally: star, away: [star]}, o => !new RegExp(`(cùng|gần|cạnh) ${star}`).test(o.now + o.fight)),
    say(14, 'đồng đội mạnh', `${star} mạnh, kém hai người: rút cùng ${star}`, {}, {ally: star, away: us.filter(n => n !== star).slice(0, 2)}, o => o.now.includes(star) && !/[Hh]ạ |[Đđ]ánh |[Vv]ào giao tranh/.test(o.now)),
    ...[['', {}], [', địch toàn tướng đỡ đòn', TEAMS.tanks], [', địch thả diều', TEAMS.kiting]].map(([k, t], i) => say(16 + i, 'thế trận', `Bạn đang yếu${k}: để đồng đội đi trước hoặc đứng cạnh đồng đội, không tự lao vào`, t, {self: 'behind'}, o => /đồng đội giao tranh trước|(Đứng|Đi) (cạnh|sau|gần)|giữ khoảng cách/i.test(o.fight.split(/(?<=\.) /)[0]))),
    say(15, 'thế trận', 'Bạn đang mạnh gặp hai đội hình trái ngược: hai lời khuyên khác nhau', TEAMS.tanks, {self: 'ahead'}, (o, p) => o.now + o.fight !== p.now + p.fight, TEAMS.kiting),
  ].filter(Boolean);
}
