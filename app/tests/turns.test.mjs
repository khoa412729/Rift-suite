import test from 'node:test';
import assert from 'node:assert/strict';
import {data, LANES, draft, randomDraft} from './load.mjs';
import {suggestTurn, suggestPairs, suggestPicks, scorePick, chores} from '../src/pick.js';
import {readComp, bestStyle, powerOf} from '../src/team.js';
import {coreOf} from '../src/tell.js';
import {role} from '../../lab/role.js';

const tag = (n, t) => data.champions[n].tags.includes(t), names = r => r.picks.map(p => p.name);
const count = (l, f) => l.filter(f).length;
const core = coreOf(data);
const openOf = side => LANES.filter(l => !side[l]);

test('lượt đồng đội: gợi ý cho các đường còn trống, không lấn đường của mình, không dồn hết vào một đường', () => {
  const d = draft({lane: 'jungle', allies: {mid: 'Orianna'}, enemies: {mid: 'Yasuo', dragon: 'Jinx'}});
  const r = suggestTurn(data, d, 'allies', 6);
  assert.equal(r.picks.length, 6);
  assert.ok(r.picks.every(p => ['baron', 'dragon', 'support'].includes(p.lane)));
  assert.ok(new Set(r.picks.slice(0, 3).map(p => p.lane)).size > 1);
});

test('lượt địch: đoán tướng địch hay lấy ở đường còn trống, và nói mình nên đáp lại bằng ai', () => {
  const d = draft({lane: 'jungle', me: 'Master Yi', allies: {mid: 'Yasuo', dragon: 'Jinx'}, enemies: {mid: 'Ahri'}});
  const r = suggestTurn(data, d, 'enemies', 5);
  assert.ok(r.picks.every(p => p.lane !== 'mid' && !['Yasuo', 'Jinx', 'Master Yi', 'Ahri'].includes(p.name)));
  assert.ok(r.picks.every(p => (data.meta.lanes[p.lane][p.name]?.[1] ?? 0) > 1), JSON.stringify(r.picks.map(p => p.name)));
  assert.ok(r.picks.some(p => /Khắc chế (Master Yi|Yasuo|Jinx)/.test(p.reasons.map(x => x.text).join())));
  const text = r.picks.flatMap(p => p.reasons.map(x => x.text)).join(' ');
  assert.doesNotMatch(text, /^Đội | Đội (chưa|đang|thiếu)|tướng tủ/i);
  assert.ok(r.picks.some(p => p.answer && !Object.values(d.enemies).includes(p.answer)));
});

test('được chọn hai lượt liền: gợi ý một cặp đi với nhau, đúng đường còn trống, chưa ai lấy', () => {
  const d = draft({lane: 'jungle', enemies: {dragon: 'Jinx'}, bans: ['Rakan']});
  const pairs = suggestPairs(data, d, 'allies');
  assert.ok(pairs.length);
  for (const p of pairs) {
    assert.ok(!p.names.includes('Rakan') && !p.names.includes('Jinx'));
    assert.equal(new Set(p.lanes).size, 2);
    assert.ok(p.why);
  }
  assert.deepEqual(suggestPairs(data, draft({lane: 'jungle', me: 'Lee Sin', allies: {baron: 'Garen', mid: 'Ahri', dragon: 'Jinx'}}), 'allies'), []);
});

test('mọi lượt, mọi đường, chọn trước hay sau: 1.500 trận dở dang đều có gợi ý hợp lệ', () => {
  for (let i = 0; i < 1500; i++) {
    const d = randomDraft(i, {me: i % 3 === 0}), used = [d.me, ...Object.values(d.allies), ...Object.values(d.enemies), ...d.bans];
    for (const side of i % 2 ? ['allies'] : ['enemies']) {
      const open = side === 'allies' ? openOf({...d.allies, [d.lane]: true}) : openOf(d.enemies), r = suggestTurn(data, d, side, 5);
      assert.equal(r.picks.length, open.length ? 5 : 0, `#${i}`);
      for (const p of r.picks) {
        assert.ok(open.includes(p.lane) && !used.includes(p.name), `#${i} ${p.name}`);
        assert.ok(p.reasons.length && p.reasons.every(x => x.text), `#${i} ${p.name}`);
      }
      assert.equal(new Set(names(r)).size, r.picks.length);
    }
  }
});

// Đội hình lệch: gợi ý phải bù đúng chỗ thiếu hoặc trị đúng lối đánh của địch.
const LOPSIDED = [
  ['đội toàn vật lý, còn đường giữa', {lane: 'mid', allies: {baron: 'Riven', jungle: 'Lee Sin', dragon: 'Jinx', support: 'Pyke'}, enemies: {mid: 'Ahri'}}, n => data.champions[n].dmg !== 'ad', 3],
  ['đội toàn phép, còn xạ thủ', {lane: 'dragon', allies: {baron: 'Mordekaiser', jungle: 'Lillia', mid: 'Syndra', support: 'Brand'}, enemies: {}}, n => data.champions[n].dmg !== 'ap', 3],
  ['không ai đỡ đòn, còn đi rừng', {lane: 'jungle', allies: {baron: 'Teemo', mid: 'Lux', dragon: 'Jhin', support: 'Nami'}, enemies: {}}, n => tag(n, 'front'), 2],
  ['không ai đỡ đòn, còn hỗ trợ', {lane: 'support', allies: {baron: 'Fiora', jungle: 'Master Yi', mid: 'Zed', dragon: 'Vayne'}, enemies: {}}, n => tag(n, 'front') || tag(n, 'engage'), 2],
  ['không ai đỡ đòn, còn Baron', {lane: 'baron', allies: {jungle: "Kha'Zix", mid: 'Ahri', dragon: 'Ezreal', support: 'Lulu'}, enemies: {}}, n => tag(n, 'front'), 2],
  // Ba tướng này lên giáp là chính nên sát thương phép cũng là câu trả lời đúng.
  ['địch ba tướng trâu, còn xạ thủ', {lane: 'dragon', allies: {baron: 'Shen'}, enemies: {baron: 'Ornn', jungle: 'Rammus', support: 'Leona'}}, n => tag(n, 'antitank') || tag(n, 'dps') || data.champions[n].dmg === 'ap', 3],
  ['địch ba tướng trâu, còn Baron', {lane: 'baron', allies: {mid: 'Ahri'}, enemies: {baron: 'Malphite', jungle: 'Amumu', support: 'Nautilus'}}, n => tag(n, 'antitank'), 2],
  ['địch toàn đánh thường', {lane: 'jungle', allies: {mid: 'Orianna'}, enemies: {baron: 'Tryndamere', jungle: 'Master Yi', mid: 'Yasuo', dragon: 'Jinx'}}, n => tag(n, 'stopsAttacks') || tag(n, 'front'), 2],
  ['địch chuyên lao vào xạ thủ mình', {lane: 'support', allies: {dragon: 'Jinx', mid: 'Lux'}, enemies: {baron: 'Camille', jungle: 'Vi', mid: 'Zed'}}, n => tag(n, 'peel') || tag(n, 'shield'), 2],
  ['địch rỉa từ xa', {lane: 'jungle', allies: {baron: 'Garen'}, enemies: {mid: 'Lux', dragon: 'Ezreal', support: 'Karma', baron: 'Jayce'}}, n => tag(n, 'engage') || tag(n, 'dive'), 2],
  ['đội đã có bốn người, thiếu người mở', {lane: 'support', allies: {baron: 'Gwen', jungle: 'Kindred', mid: 'Hwei', dragon: 'Ashe'}, enemies: {}}, n => tag(n, 'engage') || tag(n, 'front'), 2],
  ['ba khống chế nặng, chọn đi rừng hay nhập xác', {lane: 'jungle', allies: {mid: 'Ahri'}, enemies: {baron: 'Malphite', support: 'Leona', mid: 'Lissandra'}}, n => !tag(n, 'reset') || tag(n, 'stopsCC'), 2],
];
for (const [title, d, good, least] of LOPSIDED) test(`đội hình lệch: ${title}`, () => {
  const picks = suggestPicks(data, draft(d)).picks.map(p => p.name);
  assert.ok(count(picks, good) >= least, picks.join(', '));
});

test('chỗ thiếu của đội được bù tốt hơn hẳn so với khi không biết đồng đội là ai', () => {
  let need = 0, ours = 0, blind = 0;
  for (let i = 0; i < 700; i++) {
    const d = randomDraft(i + 5000, {me: false, full: true});
    if (d.lane === 'dragon') continue;
    const wants = [];
    const level = side => Object.entries(side).map(([l, n]) => role(core, n, l)), mates = level(d.allies), foes = level(d.enemies);
    if (!mates.some(r => r.tough > 0.7)) wants.push(r => r.tough > 0.7);
    if (!mates.some(r => r.open > 0.7)) wants.push(r => r.open > 0.7);
    if (count(foes, r => r.tough > 0.7) > 2) wants.push(r => r.grind > 0.6 && r.pierce > 0.4);
    if (!wants.length) continue;
    const best = suggestPicks(data, d).picks[0].name, alone = suggestPicks(data, {...d, allies: {}, bans: [...d.bans, ...Object.values(d.allies)]}).picks[0].name;
    for (const w of wants) { need++; ours += w(role(core, best, d.lane)); blind += w(role(core, alone, d.lane)); }
  }
  // Trên 2.100 đội hình khác, tỉ lệ này là 1,5; riêng 700 đội hình ở đây thấp hơn, khoảng 1,4.
  assert.ok(need > 300 && ours / need > 0.65 && ours > blind * 1.35, `${ours} so với ${blind} trên ${need}`);
});

test('đọc lối đánh của cả đội, chưa đủ ba tướng thì chưa phán', () => {
  const style = l => bestStyle(data, l)?.id ?? null;
  assert.equal(style(['Malphite', 'Orianna']), null);
  assert.equal(style(['Jayce', 'Nidalee', 'Hwei', 'Ezreal', 'Karma']), 'poke');
  assert.equal(style(['Malphite', 'Amumu', 'Orianna', 'Miss Fortune', 'Leona']), 'wombo');
  assert.equal(style(['Camille', 'Vi', 'Akali', "Kai'Sa", 'Rakan']), 'dive');
  assert.equal(style(['Shen', 'Braum', 'Lulu', 'Jinx', 'Orianna']), 'protect');
  assert.ok(['split', 'pick'].includes(style(['Fiora', 'Tryndamere', 'Twisted Fate', 'Shen', 'Ashe'])));
  for (let i = 0; i < 300; i++) {
    const c = readComp(data, Object.values(randomDraft(i, {full: true}).enemies));
    for (const k of ['name', 'win', 'avoid', 'goal', 'beat']) assert.ok(c.style[k], `#${i} ${k}`);
    assert.doesNotMatch(JSON.stringify(c), /undefined|NaN/);
  }
});

test('đội nghiêng lao vào: gợi ý nghe theo lối đánh của đội; địch rỉa: gợi ý người áp sát', () => {
  const at = (d, n) => scorePick(data, draft(d), n).reasons.map(r => r.kind);
  assert.ok(at({lane: 'jungle', allies: {baron: 'Camille', mid: 'Akali', dragon: "Kai'Sa"}}, 'Vi').includes('style'));
  assert.ok(at({lane: 'jungle', enemies: {baron: 'Jayce', mid: 'Lux', dragon: 'Ezreal', support: 'Karma'}}, 'Vi').includes('answer'));
});

test('so sức đầu, giữa, cuối trận', () => {
  const p = powerOf(data, ['Lee Sin', 'Renekton', 'Draven']), q = powerOf(data, ['Kayle', 'Nasus', 'Smolder']);
  assert.ok(p[0] > q[0] && p[2] < q[2]);
  assert.equal(powerOf(data, []), null);
});

test('đoán lượt địch: câu lý do nói từ phía mình, không gọi đội mình là "địch"', () => {
  for (let i = 0; i < 200; i++) {
    for (const p of suggestTurn(data, randomDraft(i, {full: false}), 'enemies', 10).picks) for (const r of [...p.all, ...p.reasons]) assert.doesNotMatch(r.text, /địch|Địch|^Đội (?!ta)| của đội\./, r.text);
  }
});

test('tính sẵn lúc rảnh: chia thành việc nhỏ, làm xong thì lượt chọn đầu tiên nhanh hơn hẳn và lời khuyên không đổi', () => {
  const time = f => { const t = performance.now(), out = f(); return [performance.now() - t, out]; }, fresh = () => ({...data, core: {...data.core}}), d = randomDraft(5, {me: false, full: true});
  const ratios = [1, 2, 3].map(() => {
    const cold = fresh(), warm = fresh(), jobs = chores(warm);
    assert.ok(jobs.length >= 100, `${jobs.length} việc`);
    for (const j of jobs) j();
    const [slow, a] = time(() => suggestPicks(cold, d)), [quick, b] = time(() => suggestPicks(warm, d));
    assert.deepEqual(b, a);
    return quick / slow;
  }).sort((a, b) => a - b);
  assert.ok(ratios[0] < 0.7, `còn ${ratios.map(x => x.toFixed(2))}`);
  assert.deepEqual(chores({...data, core: undefined}), []);
});
