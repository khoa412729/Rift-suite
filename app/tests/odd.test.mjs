// Đội hình dị: năm đấu sĩ nặng, năm sát thủ, năm xạ thủ... Lời khuyên cho cả đội phải nhận ra và nói đúng.
import test from 'node:test';
import assert from 'node:assert/strict';
import {data, LANES, draft, wordCount, seen} from './load.mjs';
import {suggestPicks} from '../src/pick.js';
import {laneLines} from '../src/lane.js';
import {makeBuild} from '../src/build.js';
import {makePlan, planText} from '../src/play.js';
import {readTeam} from '../src/team.js';
import {isSquishyCarry, damageOf} from '../src/base.js';
import {coreOf} from '../src/tell.js';
import {role} from '../../lab/role.js';
import {isThin} from '../../lab/fight.js';

const team = l => Object.fromEntries(LANES.map((x, i) => [x, l[i]]).filter(x => x[1]));
const tag = (n, t) => data.champions[n].tags.includes(t), some = (l, t) => l.some(n => tag(n, t));
const US = ['Camille', 'Lee Sin', 'Syndra', 'Caitlyn', 'Thresh'];
const against = (them, lane = 'dragon', us = US) => {
  const all = team(us), me = all[lane];
  delete all[lane];
  const d = draft({lane, me, allies: all, enemies: team(them)});
  return {d, plan: makePlan(data, d), ...seen(d)};
};
/** Cách đối phó cả đội địch: dòng "Đối phó" ở giữa trận và lưu ý trong bảng hai đội hình. */
const how = x => [...x.of('Đối phó'), x.m.comps.them.note].filter(Boolean).join(' ');

const ODD = [
  // Người chơi đánh gần trong một đội đánh xa thì việc thả diều là của đồng đội.
  ['heavy', ['Darius', 'Volibear', 'Mordekaiser', 'Garen', 'Sett'], /chỉ đánh gần[\s\S]*(giữ khoảng cách|để đồng đội đánh xa thả diều)/],
  ['wall', ['Malphite', 'Amumu', 'Galio', 'Ornn', 'Leona'], /ít sát thương[\s\S]*kéo dài giao tranh/],
  ['bulky', ['Darius', 'Amumu', 'Swain', 'Garen', 'Leona'], /toàn tướng đỡ đòn[\s\S]*xuyên giáp/],
  ['guard', ['Lulu', 'Janna', 'Karma', 'Soraka', 'Nami'], /ít sát thương[\s\S]*từ sớm/],
  // Khống chế của mình đã dành cho mục tiêu thì việc cản kẻ lao vào là của đồng đội.
  ['assassin', ['Akali', 'Zed', "Kha'Zix", 'Talon', 'Pyke'], /đi theo nhóm[\s\S]*(giữ khống chế cho|để đồng đội khống chế) kẻ lao vào/],
  ['glass', ['Vayne', 'Graves', 'Tristana', 'Jinx', 'Senna'], /không có tướng đỡ đòn[\s\S]*từ cánh/],
  ['glass', ['Vladimir', 'Lillia', 'Orianna', 'Ziggs', 'Lux'], /không có tướng đỡ đòn/],
  ['late', ['Nasus', 'Master Yi', 'Kassadin', 'Jinx', 'Sion'], /thời gian[\s\S]*từ sớm/],
];

test('đội hình dị nào cũng được nhận ra và phần trước trận nói đúng cách đối phó', () => {
  for (const [id, them, text] of ODD) {
    assert.equal(readTeam(data, them, US).shape, id, them.join(', '));
    for (const lane of LANES) assert.match(how(against(them, lane)), text, `${id} ${lane}`);
  }
  assert.equal(readTeam(data, ['Garen', 'Lee Sin', 'Ahri', 'Jinx', 'Thresh'], US).shape, null, 'đội bình thường thì không gán là đội dị');
});

test('cả đội che cho một chủ lực thì lời khuyên phải nhắm vào chủ lực đó', () => {
  const beat = l => readTeam(data, l, US).beat;
  assert.match(beat(['Malphite', 'Amumu', 'Galio', 'Jinx', 'Leona']), /Jinx/);
  assert.match(beat(['Shen', 'Karma', 'Lulu', "Kog'Maw", 'Janna']), /Kog'Maw/);
  assert.match(beat(['Darius', 'Sett', 'Swain', 'Vayne', 'Leona']), /Vayne/);
  assert.notEqual(readTeam(data, ['Shen', 'Zed', 'Karma', 'Jinx', 'Lulu'], US).shape, 'guard', 'còn hai nguồn sát thương thì không gọi là ít sát thương');
});

test('mới biết một phần đội địch, hoặc có tướng đánh xa xen vào thì không nói quá', () => {
  const beat = l => readTeam(data, l, US).beat;
  assert.match(beat(['Darius', 'Garen', 'Sett', 'Jinx', 'Nasus']), /chủ yếu đánh gần/);
  assert.match(beat(['Darius', 'Garen', 'Sett']), /^Địch hiện/);
  assert.doesNotMatch(beat(['Darius', 'Garen', 'Sett', 'Mordekaiser', 'Nasus']), /hiện/);
});

test('đội mình không ai đánh xa thì không khuyên thả diều', () => {
  const melee = ['Fiora', 'Lee Sin', 'Akali', 'Yasuo', 'Leona'];
  const said = how(against(ODD[0][1], 'mid', melee));
  assert.doesNotMatch(said, /thả diều|giữ khoảng cách/i);
  assert.match(said, /đẩy nhiều đường/);
});

test('một loại sát thương, nhiều hồi máu, nhiều tàng hình đều có lưu ý riêng', () => {
  const note = l => readTeam(data, l, US).note;
  assert.match(note(['Fiora', 'Lee Sin', 'Graves', 'Draven', 'Leona']), /vật lý[\s\S]*giáp/);
  assert.match(note(['Rumble', 'Lillia', 'Orianna', 'Ziggs', 'Lux']), /phép[\s\S]*kháng phép/);
  assert.match(note(['Aatrox', 'Warwick', 'Vladimir', 'Samira', 'Soraka']), /giảm hồi máu/);
  assert.match(note(['Teemo', 'Evelynn', 'Akali', 'Twitch', 'Pyke']), /tàng hình/);
});

test('gợi ý chọn tướng đổi theo đội dị và nói vì sao', () => {
  const top = (them, lane) => suggestPicks(data, draft({lane, enemies: team(them)}), 3).picks;
  const heavy = top(ODD[0][1], 'mid');
  assert.ok(heavy.some(p => tag(p.name, 'ranged') && p.all.some(r => /khoảng cách với đội hình đánh gần/.test(r.text))), heavy.map(p => p.name).join(', '));
  assert.ok(top(ODD[5][1], 'jungle').every(p => { const r = role(coreOf(data), p.name, 'jungle'); return r.reach > 0.7 || r.open > 0.7; }), 'địch không có người cản thì chọn tướng áp sát được');
  assert.ok(top(ODD[4][1], 'baron').some(p => tag(p.name, 'front')), 'nhiều sát thủ thì cần tướng bền');
  for (const [id, them] of ODD) for (const lane of LANES) for (const p of top(them, lane)) assert.ok(p.reasons.length, `${id} ${lane} ${p.name} phải có lý do`);
  assert.ok(top(ODD[4][1], 'dragon').every(p => tag(p.name, 'dashes') || tag(p.name, 'peel') || !tag(p.name, 'immobile')), 'gặp sát thủ thì xạ thủ phải tự thoát thân được');
});

test('tên lối đánh của đội mình khớp với cách thắng đang khuyên', () => {
  const mine = readTeam(data, US, ODD[0][1]);
  assert.equal(mine.plan, 'Bắt lẻ', 'gặp đội đấu sĩ nặng thì không đề tên lối áp sát rồi lại khuyên cách khác');
  assert.match(mine.win, /bắt lẻ/);
});

test('ba gợi ý cạnh nhau không lặp cùng một lý do khi vẫn còn lý do khác để nói', () => {
  for (const [id, them] of ODD) for (const lane of LANES) {
    const picks = suggestPicks(data, draft({lane, enemies: team(them)}), 3).picks, seen = new Set();
    for (const p of picks) {
      const first = p.reasons[0].text, other = p.all.filter(r => r.score >= 0.4 && !['meta', 'main'].includes(r.kind) && !seen.has(r.text));
      assert.ok(!seen.has(first) || !other.length, `${id} ${lane} ${p.name}: ${first}`);
      seen.add(first);
    }
  }
});

/** Mỗi câu nói về một thứ thì thứ đó phải có thật trong trận. */
function claims(text, us, them, at) {
  const hit = text.match(/Lùi lại khi (.+?) dùng (Q|W|E|chiêu [123]) để cường hóa đòn đánh/);
  if (hit) {
    const [, foe, key] = hit, k = key.length === 1 ? key : 'QWE'[Number(key.at(-1)) - 1];
    assert.ok(them.includes(foe) && /(?:^| )[an]:/.test(data.core.champions[foe][k]), `${at}: ${text}`);
  }
  // Mỏng hay không là do Lab tính từ chiêu và trang bị; nhãn gán tay bỏ sót vài tướng như Fiddlesticks.
  const thin = them.some(n => isSquishyCarry(data, n) || LANES.some(l => isThin(coreOf(data), n, l)));
  const say = (re, ok, why) => { if (re.test(text)) assert.ok(ok, `${at}: "${text}" nhưng ${why}`); };
  say(/xạ thủ và pháp sư địch|tiếp cận xạ thủ|mục tiêu mỏng rồi/i, them.some(n => isSquishyCarry(data, n)), 'địch không có tướng mỏng');
  say(/giao tranh lâu với tướng đỡ đòn/, some(them, 'front'), 'địch không có tướng đỡ đòn');
  say(/đi sau tướng đỡ đòn|Tuyến trước đỡ đòn/, some(us, 'front'), 'đội mình không có tướng đỡ đòn');
  say(/tuyến sau tấn công/, us.some(n => !tag(n, 'front')), 'đội mình không có tuyến sau');
  say(/^Thả diều|giữ khoảng cách và thả diều/, some(us, 'ranged'), 'đội mình không ai đánh xa');
  say(/một tướng mở giao tranh rồi/, some(us, 'engage'), 'đội mình không ai mở giao tranh');
  say(/^Địch không có tướng đỡ đòn/, !some(them, 'front'), 'địch có tướng đỡ đòn');
  say(/chỉ đánh gần/, !some(them, 'ranged'), 'địch có tướng đánh xa');
  say(/chủ yếu đánh gần/, them.filter(n => !tag(n, 'ranged')).length > them.length / 2, 'phần lớn địch đánh xa');
  say(/Buộc địch dùng hết chiêu bảo vệ/, some(them, 'peel') || some(them, 'shield'), 'địch không có chiêu bảo vệ');
  say(/^Địch gần như chỉ có sát thương vật lý/, damageOf(data, them).ap < damageOf(data, them).ad / 2, 'địch có sát thương phép');
  say(/^Địch gần như chỉ có sát thương phép/, damageOf(data, them).ad < damageOf(data, them).ap / 2, 'địch có sát thương vật lý');
  say(/Hạ gục một chủ lực địch/, thin, 'địch không có chủ lực mỏng');
  say(/Kết liễu/, thin, 'địch không có mục tiêu mỏng');
}

/** Hai câu trong cùng một kế hoạch không được bảo làm hai việc ngược nhau. */
const CLASH = [
  [/giữ khoảng cách và thả diều|tướng gần nhất, tránh đối đầu/, /^Cả đội cùng áp sát|^Cùng tiến một lúc|^Buộc địch giao tranh trong hang|^Tuyến trước đỡ đòn/],
  [/giằng co tầm xa\.? ?(?!và để)/, /^Gây sát thương từ xa|^Cấu rỉa địch xuống|cấu rỉa mọi mục tiêu/],
  [/ít sát thương: kéo dài giao tranh/, /tránh kéo dài\.$/],
  [/ép giao tranh, lấy Rồng|giao tranh từ sớm/, /chờ đủ trang bị/],
  [/^Giữ máu, nhường mục tiêu đầu/, /kết thúc sớm|Có đủ người tại Rồng đầu|^Đội ta mạnh hơn ở đầu trận/],
  [/luôn đi theo nhóm|^Di chuyển theo cặp/, /^Một tướng đẩy đường xa/],
  [/đối đầu trực diện|không đối đầu cả nhóm/, /^Tuyến trước đỡ đòn|^Chiếm vị trí trước cửa hang|^Cùng tiến một lúc/],
  [/^Giữ giãn cách, buộc địch/, /giao tranh ở lối hẹp để chiêu trúng/],
];
function agree(plan, x, at) {
  const said = [plan.win, plan.dont, plan.power?.text, ...plan.gaps.map(g => g.text), ...plan.phases.find(p => p.id === 'mid').lines, ...x.m.endings.win.map(l => l.text), x.m.comps.them.note].filter(Boolean);
  for (const [a, b] of CLASH) { const x = said.find(l => a.test(l)), y = said.find(l => b.test(l)); assert.ok(!x || !y, `${at}: "${x}" trái với "${y}"`); }
}

test('mọi đội ghép từ tướng bất kỳ, kể cả năm tướng cùng một đặc điểm: không câu nào nói về thứ không có trong trận', () => {
  const names = Object.keys(data.champions), tags = [...new Set(names.flatMap(n => data.champions[n].tags))];
  let s = 11;
  const rnd = n => { s = (s * 1103515245 + 12345) % 2147483648; return Math.floor(s / 2147483648 * n); };
  const five = (pool, used) => { const l = pool.filter(n => !used.has(n)), out = []; while (out.length < 5) { const from = l.length ? l : names.filter(n => !used.has(n)), n = from.splice(rnd(from.length), 1)[0]; used.add(n); out.push(n); } return out; };
  const kind = i => i % 3 ? names.filter(n => tag(n, tags[Math.floor(i / 3) % tags.length])) : names;
  const wins = new Set();
  for (let i = 0; i < 2500; i++) {
    const used = new Set(), them = five(kind(i), used), us = five(i % 5 ? names : kind(i + 1), used), lane = LANES[i % 5], at = `${us.join(', ')} gặp ${them.join(', ')}`;
    const x = against(them, lane, us), {d, plan} = x, build = makeBuild(data, d);
    assert.equal(build.items.length, 6, at);
    // Cách thắng của địch nói về đội địch nên xét theo phía bên kia.
    const theirs = x.m.endings.lose.find(l => l.title === 'Cách thắng của địch');
    if (theirs) claims(theirs.text, them, us, at);
    const said = [plan.win, plan.job, plan.dont, ...plan.phases.flatMap(p => p.lines), ...plan.map.times.flatMap(t => t.lines), ...[plan.map.target].filter(Boolean), ...plan.map.wards, plan.map.steal, ...Object.values(plan.states), ...[...x.all].filter(l => l !== theirs?.text).flatMap(l => l.split(/(?<=[.!?]) /))];
    for (const line of said) {
      assert.ok(line && !/undefined|null|\{/.test(line), `${at}: ${line}`);
      // "chiêu 2" là một tên gọi nên tính là một chữ, như W trước đây.
      const n = wordCount(line.replace(/chiêu (?:[123]|cuối)/gi, 'chiêu'));
      assert.ok(n <= 25, `${n} chữ: ${line}`);
      claims(line, us, them, at);
    }
    agree(plan, x, at);
    assert.ok(planText(data, d, plan).length > 100);
    assert.ok(wordCount(x.m.reminder) <= 140, `${at}: ${x.m.reminder}`);
    wins.add(`${how(x)} ${plan.win}`);
  }
  assert.ok(wins.size > 400, `chỉ có ${wins.size} cách đánh khác nhau`);
});

test('đặc điểm của tướng khớp với chiêu thật trong trò chơi', () => {
  // Đối chiếu với mô tả từng chiêu ở nhánh archive/before-strategist-only, tệp core/knowledge/champion_mechanics.json.
  for (const n of ['Mordekaiser', 'Darius', 'Jax', 'Fiddlesticks', 'Brand', 'Irelia', 'Hecarim', 'Yasuo']) assert.ok(tag(n, 'cc'), `${n} có khống chế cứng`);
  for (const n of ['Alistar', 'Sivir', 'Fiora', 'Dr. Mundo', 'Morgana']) assert.ok(tag(n, 'stopsCC'), `${n} chặn hoặc gỡ được khống chế`);
  assert.ok(!tag('Zed', 'stealth'), 'Zed không tàng hình');
  assert.equal(Object.keys(data.champions).filter(n => tag(n, 'ranged')).length, 71);
});

test('đội mình là đội dị thì hướng thắng cũng theo đúng đội đó', () => {
  const win = us => readTeam(data, us, ['Garen', 'Lee Sin', 'Ahri', 'Jinx', 'Thresh']).win;
  assert.match(win(ODD[0][1]), /hang|lối hẹp/);
  assert.match(win(ODD[4][1]), /[Bb]ắt lẻ/);
  assert.match(win(ODD[3][1]), /kéo dài giao tranh/);
  assert.match(win(ODD[5][1]), /từ xa/);
  assert.equal(new Set(ODD.map(x => win(x[1]))).size, 7);
});

test('lời đi đường phân biệt đòn đánh cường hóa với lượng giáp chỉ có sau khi bật chiêu', () => {
  const advice = foe => laneLines(data, {me: 'Aatrox', lane: 'baron'}, foe).join(' ');
  assert.match(advice('Malphite'), /cường hóa đòn đánh/);
  assert.doesNotMatch(advice('Malphite'), /tăng nhiều giáp trong vài giây/);
  assert.match(advice('Leona'), /tăng nhiều giáp trong vài giây/);
});
