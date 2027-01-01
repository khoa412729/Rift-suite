import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {data, LANES, draft, randomDraft, stateOf, wordCount} from './load.mjs';
import {evaluate, explain, view} from '../src/advise.js';
import {coreOf} from '../src/tell.js';
import {measure} from '../../lab/measure.js';
import {role} from '../../lab/role.js';
import {scorePick, suggestPicks, suggestBans, assignLanes} from '../src/pick.js';
import {lanesOf} from '../src/base.js';

const cases = JSON.parse(fs.readFileSync(new URL('./rank-cases.json', import.meta.url)));
const all = r => [...r.picks, r.avoid].filter(Boolean);

test('14 mẫu xếp hạng của app cũ, cả khi tính lẫn không tính tỉ lệ thắng', () => {
  assert.equal(cases.length, 14);
  for (const c of cases) for (const metaWeight of c.want === 'ahead' ? [0] : [0, 1]) {
    const s = (side, name) => scorePick(data, draft({lane: c.lane, ...side}), name, {metaWeight}).score;
    const gap = side => s(side, c.subject) - s(side, c.comparison);
    if (c.want === 'ahead') assert.ok(gap(c.test) > 0, `${c.id} ${gap(c.test)}`);
    else assert.ok(gap(c.test) > gap(c.control) + 0.3, `${c.id} @${metaWeight}: ${gap(c.control)} → ${gap(c.test)}`);
  }
});

test('gợi ý nghiêng về tướng đang mạnh nhưng vẫn tính hợp trận (chủ dự án chọn ngày 01/01/2027)', () => {
  // Trước đây tướng đứng đầu chỉ hơn mức 50% khoảng 0,9 điểm; gợi ý mà bỏ qua đội hình địch thì cũng không đạt.
  let edge = 0, hits = 0, n = 0;
  for (let i = 0; i < 150; i++) {
    const d = randomDraft(i + 9000, {me: false, full: true}), [{name, row}] = suggestPicks(data, d).picks;
    n++; edge += row ? (row[0] - 50) * row[1] / (row[1] + 3) : -1; hits += data.counters.some(c => c.by === name && Object.values(d.enemies).includes(c.vs));
  }
  assert.ok(edge / n > 1.3, `hơn mức 50%: ${(edge / n).toFixed(2)}`); assert.ok(hits / n > 0.4, `khắc ít nhất một địch: ${hits}/${n}`);
});

test('khắc chế cùng đường nặng hơn khác đường', () => {
  const s = lane => scorePick(data, draft({lane: 'baron', enemies: {[lane]: 'Tryndamere'}}), 'Malphite').score;
  assert.ok(s('baron') > s('jungle'));
});

test('địch có Yasuo và Jinx, đội chưa có người đỡ đòn: gợi ý người đỡ đòn và nói đúng lý do', () => {
  const r = suggestPicks(data, draft({lane: 'jungle', allies: {mid: 'Orianna', dragon: 'Ezreal', support: 'Lux'}, enemies: {mid: 'Yasuo', dragon: 'Jinx'}}));
  assert.equal(r.picks.length, 3);
  assert.ok(data.champions[r.picks[0].name].tags.includes('front'), r.picks[0].name);
  // Bước chọn hiện ba lý do nặng nhất; khắc chế thẳng Jinx có thể đứng trước chỗ thiếu của đội.
  assert.match(r.picks[0].all.slice(0, 3).map(x => x.text).join(' '), /Bổ sung tướng đỡ đòn[^.]* cho đội\./);
});

test('không gợi ý tướng đã bị cấm, đã có người chọn, hoặc không đi đường đó', () => {
  const d = draft({lane: 'jungle', allies: {baron: 'Shen'}, enemies: {jungle: 'Amumu'}, bans: ['Rammus', 'Nunu & Willump']});
  for (const p of all(suggestPicks(data, d))) {
    assert.ok(!['Shen', 'Amumu', 'Rammus', 'Nunu & Willump'].includes(p.name));
    assert.ok(data.builds[p.name].jungle, p.name);
  }
  for (const b of suggestBans(data, d)) assert.ok(!['Shen', 'Amumu', 'Rammus', 'Nunu & Willump'].includes(b.name));
});

test('mới biết một tướng thì không phán về cả đội', () => {
  for (const lane of LANES) for (const [side, name] of [['allies', 'Lux'], ['enemies', 'Zed']]) {
    const at = lane === 'mid' ? 'support' : 'mid';
    for (const p of all(suggestPicks(data, draft({lane, [side]: {[at]: name}})))) {
      assert.doesNotMatch(p.reasons.map(r => r.text).join(' '), /Đội (chưa|đang|thiếu)|Địch (nhiều|toàn|có hai|có ba)/);
    }
  }
});

test('biết gợi ý theo lượt: chưa thấy đối thủ thì trừ điểm tướng dễ bị khắc chế, thấy rồi thì tính thẳng', () => {
  const blind = draft({lane: 'baron', allies: {jungle: 'Lee Sin'}}), seen = {...blind, enemies: {baron: 'Garen'}};
  const s = (d, n) => scorePick(data, d, n, {metaWeight: 0}).score;
  assert.ok(s(blind, 'Kayle') < s(seen, 'Kayle'));
  assert.ok(s(blind, 'Shen') > s(blind, 'Kayle') + 1);
});

test('lý do nên cấm không nhắc lại tên tướng ở đầu câu', () => {
  for (const lane of LANES) for (const b of suggestBans(data, draft({lane}))) assert.ok(!b.reasons[0].text.startsWith(b.name), b.reasons[0].text);
});

test('tướng nên tránh phải là tướng hay gặp và có tên người khắc chế', () => {
  const r = suggestPicks(data, draft({lane: 'baron', enemies: {baron: 'Vayne', jungle: 'Lillia'}}));
  assert.ok(r.avoid);
  assert.match(r.avoid.reasons[0].text, /Vayne|Lillia/);
  assert.equal(suggestPicks(data, draft({lane: 'baron', allies: {mid: 'Orianna'}})).avoid, null);
});

test('tướng đi đường lạ: không có số liệu thì trả null, không phải 0', () => {
  const s = scorePick(data, draft({lane: 'mid', enemies: {mid: 'Ahri'}}), 'Garen');
  assert.equal(s.win, null);
  assert.ok(Number.isFinite(s.score));
  assert.equal(scorePick(data, draft({lane: 'baron'}), 'Garen').win, data.meta.lanes.baron.Garen[0]);
});

test('cấm: 3 tướng có lý do; đã báo tướng thì ưu tiên kẻ khắc chế tướng đó', () => {
  const open = suggestBans(data, draft({lane: 'mid'}));
  assert.equal(open.length, 3);
  for (const b of open) assert.ok(b.reasons.length && (b.win > 50 || b.ban > 20), b.name);
  const own = suggestBans(data, draft({lane: 'jungle', me: 'Master Yi'}));
  assert.ok(own.filter(b => /Master Yi/.test(b.reasons.map(r => r.text).join(' '))).length >= 2, JSON.stringify(own));
});

test('tự đoán đường cho đội địch, giữ nguyên ô đã sửa tay', () => {
  assert.deepEqual(assignLanes(data, ['Yasuo', 'Jinx', 'Leona', 'Lee Sin', 'Darius'], {}),
    {mid: 'Yasuo', dragon: 'Jinx', support: 'Leona', jungle: 'Lee Sin', baron: 'Darius'});
  assert.deepEqual(assignLanes(data, ['Yasuo', 'Galio'], {}), {mid: 'Yasuo', support: 'Galio'});
  assert.equal(assignLanes(data, ['Yasuo', 'Galio'], {mid: 'Galio'}).baron, 'Yasuo');
  assert.equal(Object.keys(assignLanes(data, ['Jinx', 'Caitlyn', 'Ezreal', 'Jhin', 'Sivir'], {})).length, 5);
  for (const n of Object.keys(data.champions)) assert.ok(lanesOf(data, n).length, n);
});

test('1.000 đội hình ngẫu nhiên: đủ 3 gợi ý, gợi ý nào cũng có lý do, tổng không quá 70 chữ', () => {
  for (let i = 0; i < 1000; i++) {
    const d = randomDraft(i, {me: false});
    const r = suggestPicks(data, d);
    assert.equal(r.picks.length, 3, `#${i}`);
    for (const p of all(r)) {
      assert.ok(p.reasons.length >= 1 && p.reasons.every(x => x.text), `#${i} ${p.name}`);
      assert.doesNotMatch(JSON.stringify(p), /undefined|NaN/);
    }
    const words = wordCount(all(r).map(p => `${p.name} ${p.reasons.map(x => x.text).join(' ')} ${p.win ?? 'chưa đủ số liệu'}`).join(' '));
    assert.ok(words <= 70, `#${i} ${words} chữ`);
  }
});

// Những điểm học lại từ app cũ.
const words = s => s.reasons.map(r => r.text).join(' ');
test('chọn sớm: nói đích danh tướng còn có thể ra khắc mình, đã cấm hay đã chọn thì thôi', () => {
  const d = draft({lane: 'baron', allies: {jungle: 'Lee Sin'}}), risk = x => scorePick(data, x, 'Nasus').reasons.find(r => r.kind === 'open');
  assert.match(risk(d).text, /^Dễ bị .+ khắc chế\.$/);
  const [first] = risk(d).names;
  assert.ok(data.counters.some(c => c.by === first && c.vs === 'Nasus'));
  assert.ok(!risk({...d, bans: [first]}).names.includes(first));
  assert.ok(risk({...d, bans: [first]}).score > risk(d).score);
});

test('địch càng ít lượt thì càng đỡ lo bị khắc, địch đủ năm người thì hết lo', () => {
  const at = enemies => scorePick(data, draft({lane: 'dragon', enemies}), 'Jinx').reasons.find(r => r.kind === 'open')?.score ?? 0;
  const some = {dragon: 'Ezreal', support: 'Lulu'}, more = {...some, jungle: 'Kindred'};
  assert.ok(at({}) < at(some));
  assert.ok(at(some) < at(more));
  assert.equal(at({...more, mid: 'Lux', baron: 'Garen'}), 0);
});

test('chọn sớm: tướng đi được nhiều đường được cộng một chút, thấy đối thủ rồi thì không', () => {
  const flex = d => scorePick(data, d, 'Gragas').reasons.find(r => r.kind === 'flex');
  const lane = lanesOf(data, 'Gragas')[0], d = draft({lane, allies: {}});
  const any = Object.keys(data.builds).filter(n => scorePick(data, draft({lane: lanesOf(data, n)[0]}), n).reasons.some(r => r.kind === 'flex'));
  assert.ok(any.length > 5 && any.length < 60, String(any.length));
  assert.equal(flex({...d, enemies: {[lane]: 'Garen'}}), undefined);
});

test('tướng tủ: được ưu tiên, luôn có mặt trong ba gợi ý nếu không quá tệ', () => {
  const d = draft({lane: 'jungle', allies: {mid: 'Orianna', dragon: 'Ezreal'}, enemies: {mid: 'Yasuo', dragon: 'Jinx', support: 'Leona'}});
  const plain = suggestPicks(data, d).picks.map(p => p.name);
  assert.ok(!plain.includes('Vi'));
  const mine = suggestPicks(data, {...d, pool: {Vi: 2, Ahri: 2}}).picks;
  assert.equal(mine.length, 3);
  assert.deepEqual(mine.filter(p => p.main).map(p => p.name), ['Vi']);
  assert.ok(!/tủ/.test(words(mine.find(p => p.main))));
  assert.deepEqual(suggestPicks(data, {...d, pool: {Vi: 2}, bans: ['Vi']}).picks.filter(p => p.main), []);
});

test('chỉ gợi ý tướng chơi được; hết người chơi được thì gợi ý như thường', () => {
  const d = draft({lane: 'jungle', pool: {Vi: 1, 'Lee Sin': 2, Ahri: 2}, onlyPool: true});
  assert.deepEqual(suggestPicks(data, d, 10).picks.map(p => p.name).sort(), ['Lee Sin', 'Vi']);
  assert.equal(suggestPicks(data, {...d, bans: ['Vi', 'Lee Sin']}).picks.length, 3);
});

test('tướng tủ bị khắc nặng: không ép chọn, mà nhắc nên tránh', () => {
  const d = draft({lane: 'jungle', enemies: {jungle: 'Rammus', baron: 'Jax', support: 'Nautilus', mid: 'Lissandra'}, pool: {'Master Yi': 2}});
  const r = suggestPicks(data, d);
  assert.ok(!r.picks.some(p => p.name === 'Master Yi'));
  assert.equal(r.avoid.name, 'Master Yi');
});

test('cấm: không khuyên cấm tướng tủ của mình, ưu tiên kẻ khắc tướng tủ', () => {
  const open = suggestBans(data, draft({lane: 'jungle'})).map(b => b.name).filter(n => data.builds[n].jungle);
  assert.ok(open.length);
  assert.ok(!suggestBans(data, draft({lane: 'jungle', pool: Object.fromEntries(open.map(n => [n, 2]))})).some(b => open.includes(b.name)));
  assert.match(suggestBans(data, draft({lane: 'jungle', pool: {'Master Yi': 2}})).map(words).join(' '), /Khắc chế Master Yi/);
});

test('các cặp khắc chế và phối hợp của app cũ đều còn', () => {
  for (const [by, vs] of [['Teemo', 'Garen'], ['Lee Sin', 'Master Yi'], ['Milio', 'Leona'], ['Kassadin', 'Lux'], ['Darius', 'Shen'], ['Xin Zhao', 'Evelynn'], ['Lulu', 'Samira']]) assert.ok(data.counters.some(c => c.by === by && c.vs === vs), `${by} ${vs}`);
  for (const [a, b] of [['Draven', 'Nautilus'], ['Nilah', 'Milio'], ['Jhin', 'Nautilus']]) assert.ok(data.synergies.some(s => [s.a, s.b].sort().join() === [a, b].sort().join()), `${a} ${b}`);
});

test('cấm: chỉ có một lượt cấm nên tướng đứng đầu phải là tướng hay gặp; đã có tướng dự định thì lý do nói tới tướng đó', () => {
  for (const [lane, at] of Object.entries(data.meta.lanes)) for (const plan of [null, ...Object.keys(at)]) {
    const [top] = suggestBans(data, {...draft({lane}), plan}), pick = LANES.reduce((s, l) => s + (data.meta.lanes[l][top.name]?.[1] ?? 0), 0);
    assert.ok(pick >= 3 || top.ban >= 15, `${lane} ${plan}: ${top.name} được chọn ${pick}%, bị cấm ${top.ban}%`);
  }
  for (const [lane, plan, by] of [['mid', 'Yasuo', 'Malphite'], ['baron', 'Garen', 'Teemo'], ['jungle', 'Master Yi', 'Rammus']]) {
    // Ai đứng đầu còn tùy bảng tỉ lệ thắng, nhưng tướng khắc chế quen thuộc phải có mặt và lý do của tướng đứng đầu phải nói tới tướng đã dự định.
    const bans = suggestBans(data, {...draft({lane}), plan});
    assert.match(bans.find(b => b.name === by)?.reasons[0].text ?? '', new RegExp(`^Khắc chế ${plan}: `), `${plan}: ${bans.map(b => b.name)}`);
    assert.match(bans[0].reasons[0].text, new RegExp(`^(Khắc chế|Gây khó cho) ${plan}: `));
  }
});

test('chọn: hợp vì loại sát thương và hợp vì tính theo máu trên cùng một địch thì gộp thành một câu', () => {
  const l = scorePick(data, draft({lane: 'support', enemies: {baron: 'Shen'}}), 'Galio').reasons.filter(r => /hiệu quả lên/.test(r.text));
  assert.deepEqual(l.map(r => r.text), ['Sát thương phép và theo máu hiệu quả lên Shen.']);
});
test('chọn: không chê một chiêu khống chế là kém giá trị chỉ vì địch ít chiêu để ngắt, không gọi sát thương chuẩn là sát thương theo máu', () => {
  for (const enemies of [{baron: 'Tryndamere', jungle: "Kha'Zix", mid: 'Zed', dragon: 'Draven', support: 'Pyke'}, {baron: 'Teemo', jungle: 'Nidalee', mid: 'Ziggs', dragon: 'Ashe', support: 'Janna'}, {baron: 'Malphite', jungle: 'Rammus', mid: 'Lissandra', dragon: 'Ashe', support: 'Leona'}]) {
    const said = scorePick(data, draft({lane: 'mid', enemies}), 'Ahri').reasons.filter(r => !r.vague).map(r => r.text).join(' ');
    assert.doesNotMatch(said, /E kém giá trị|theo máu/);
    if (enemies.mid !== 'Lissandra') assert.doesNotMatch(said, /Sát thương phép kém hiệu quả/);
  }
});
test('cấm: cặp chưa có trong bảng khắc chế thì Lab nói chiêu nào gây khó cho tướng dự định', () => {
  const known = new Set(data.counters.map(c => `${c.by}|${c.vs}`)), ban = plan => suggestBans(data, {...draft({lane: 'mid'}), plan}, 8);
  assert.ok(!known.has('Morgana|Ahri'));
  assert.match(ban('Ahri').find(b => b.name === 'Morgana').reasons[0].text, /^Gây khó cho Ahri: E .*E của Morgana chặn/);
  for (const plan of ['Ahri', 'Orianna', 'Zed', 'Yasuo']) for (const b of ban(plan)) if (/^Gây khó/.test(b.reasons[0].text)) assert.ok(b.reasons[0].text.includes(plan) && !known.has(`${b.name}|${plan}`), b.reasons[0].text);
});
test('cấm: tướng bị cấm nhiều nhất phải được nhắc tới, kể cả khi tỉ lệ thắng của nó chỉ quanh 50%', () => {
  const most = Object.keys(data.champions).map(n => [n, Math.max(0, ...LANES.map(l => data.meta.lanes[l][n]?.[2] ?? 0))]).sort((a, b) => b[1] - a[1]).slice(0, 3);
  for (const lane of LANES) {
    const list = suggestBans(data, draft({lane}), 8), top = list.slice(0, 5).map(b => b.name);
    assert.ok(top.includes(most[0][0]), `${lane}: ${top}`);
    for (const [n] of most) assert.ok(list.some(b => b.name === n), `${lane}: thiếu ${n} trong ${list.map(b => b.name)}`);
    for (const b of list) assert.equal(b.ban, Math.max(...LANES.map(l => data.meta.lanes[l][b.name]?.[2] ?? 0)));
  }
});

test('cấm: lý do là câu trọn vẹn cho mọi tướng, kể cả tên có dấu chấm như Dr. Mundo', () => {
  const left = Object.keys(data.champions), seen = new Set();
  for (const bans = []; bans.length < left.length;) {
    const list = suggestBans(data, draft({lane: 'mid', bans: [...bans]}));
    if (!list.length) break;
    for (const s of list) {
      seen.add(s.name); bans.push(s.name);
      assert.ok(wordCount(s.reasons[0].text) >= 3, `${s.name}: ${s.reasons[0].text}`);
    }
  }
  assert.ok(seen.has('Dr. Mundo'));
});

test('lý do không nhắc lại con số thắng đã hiện sẵn, và không gọi tỉ lệ thấp là cao', () => {
  for (let i = 0; i < 200; i++) {
    const d = {...randomDraft(i), me: null};
    for (const s of suggestPicks(data, d, 10).picks) {
      assert.ok(!s.reasons.some(r => /Tỉ lệ thắng cao/.test(r.text)), `${s.name}: ${s.reasons.map(r => r.text)}`);
      for (const r of s.all) if (/Tỉ lệ thắng (cao|thấp)/.test(r.text)) assert.equal(/cao/.test(r.text), r.score > 0, `${s.name} ${s.win}`);
    }
  }
});

test('lý do nói địch không có hoặc có ít thứ gì thì đúng như vậy, kể cả thứ nằm ở tướng đã ghi trong bảng khắc chế', () => {
  const core = coreOf(data), m = n => measure(core, n), can = (n, ...words) => m(n).kit.some(k => !k.f.has.has('self') && words.some(w => k.f.has.has(w))), said = new Set();
  const further = (a, b) => !m(a).near && !m(b).near && m(b).range > m(a).range, stuns = n => m(n).locks.filter(l => l.key !== 'P' && !l.cond && l.w >= 0.5).length > 0;
  const rules = (me, enemies) => [
    [/^Chưa thấy tướng đỡ đòn bên địch/, f => role(core, f, LANES.find(l => enemies[l] === f)).tough > 0.75, 0],
    [/^Địch không có câm lặng/, f => can(f, 'silence'), 0], [/^Địch ít câm lặng/, f => can(f, 'silence'), 1],
    [/^Địch không có tướng đánh xa hơn/, f => further(me, f), 0], [/^Địch ít tướng đánh xa hơn/, f => further(me, f), 1], [/^Không có lợi thế về tầm đánh/, f => further(f, me), 0], [/^Ít có lợi thế về tầm đánh/, f => further(f, me), 1],
    [/^Địch không đánh cắp được/, f => f === 'Sylas', 0], [/^Địch ít tướng bền/, f => m(f).bulk > 7000, 1], [/^Địch ít khống chế, /, stuns, 2], [/^Địch ít chiêu cản được áp sát/, f => m(f).locks.some(l => l.key !== 'P' && !l.dash && l.kind !== 'root' && l.grip >= 0.7), 1], [/^Địch ít tướng áp sát/, f => m(f).near && m(f).gap >= 500, 2],
  ];
  for (let i = 0; i < 700; i++) {
    const d = randomDraft(i, {full: true}), foes = Object.values(d.enemies);
    for (const {text} of scorePick(data, d, d.me).reasons) for (const [re, ok, most] of rules(d.me, d.enemies)) if (re.test(text)) {
      said.add(String(re));
      assert.ok(foes.filter(ok).length <= most, `${d.me} gặp ${foes.join(', ')}: ${text} Nhưng có ${foes.filter(ok).join(', ')}`);
    }
  }
  assert.ok(said.size >= 6, [...said].join(' '));
});

test('không vừa khen vừa chê sát thương của một tướng lên cùng một địch', () => {
  let both = 0;
  for (let i = 0; i < 700; i++) {
    const d = randomDraft(i, {full: true}), l = scorePick(data, d, d.me).reasons, good = l.find(r => r.id === 'tank' && r.mine && r.score > 0), bad = l.find(r => r.id === 'suits' && r.mine && r.score < 0);
    if (good && bad) { both++; assert.ok(!good.names.some(n => bad.names.includes(n)), `${d.me}: ${good.text} ${bad.text}`); }
  }
});

test('đấu sĩ đánh gần không được khen là ngăn địch áp sát hay bảo vệ đồng đội', () => {
  const d = draft({lane: 'baron', allies: {jungle: 'Vi', mid: 'Orianna', dragon: 'Jinx', support: 'Lulu'}, enemies: {baron: 'Tryndamere', jungle: "Kha'Zix", mid: 'Zed', dragon: 'Draven', support: 'Pyke'}}), shown = scorePick(data, d, 'Aatrox').reasons.filter(r => !r.vague).map(r => r.text).join(' ');
  assert.doesNotMatch(shown, /ngăn được|Bảo vệ được/);
});
test('lý do chọn không vừa khen dễ áp sát vừa chê khó áp sát: đội địch ít sát thương nhưng nhiều khống chế', () => {
  let hard = 0;
  for (const me of ['Ambessa', 'Aatrox', 'Camille', 'Irelia', 'Riven']) for (const enemies of [{baron: 'Poppy', jungle: 'Rammus', mid: 'Lissandra', dragon: 'Ashe', support: 'Leona'}, {baron: 'Ornn', jungle: 'Sion', mid: 'Galio', dragon: "Cho'Gath", support: 'Braum'}]) {
    const base = stateOf({me: null, lane: 'baron', allies: {jungle: 'Amumu', mid: 'Ziggs', dragon: 'Ashe', support: 'Janna'}, enemies, bans: []}), {good, bad} = explain(data, evaluate(data, view(data, base, 'full'), me));
    if (!bad.some(r => /^Khó áp sát/.test(r.text))) continue;
    hard++; assert.ok(!good.some(r => /dễ áp sát/.test(r.text)), [me, ...good, ...bad].map(r => r.text ?? r).join(' ‖ '));
  }
  assert.ok(hard > 3, `${hard}`);
});
test('người có chiêu móc giữ chân địch bằng chiêu móc, không phải bằng chiêu chỉ với tới sau khi đã kéo', () => {
  const r = scorePick(data, draft({lane: 'support', allies: {dragon: 'Jinx'}, enemies: {baron: 'Garen', jungle: 'Amumu', mid: 'Annie', dragon: 'Ashe', support: 'Soraka'}}), 'Blitzcrank').reasons.map(x => x.text);
  for (const t of r) assert.doesNotMatch(t, /E giữ chân|[Kk]hó giữ chân địch bằng E/);
  const all = ['Ahri', 'Yasuo', 'Zed', 'Fizz'].flatMap(mid => scorePick(data, draft({lane: 'support', allies: {dragon: 'Jinx'}, enemies: {baron: 'Camille', jungle: "Kha'Zix", mid, dragon: 'Ezreal', support: 'Rakan'}}), 'Blitzcrank').reasons.map(x => x.text)).concat(r);
  assert.ok(all.some(t => /Q giữ chân|giữ chân địch bằng Q/.test(t)), all.join('\n'));
});

test('câu về đội khớp với điểm: khoản trừ nói điều thiếu, khoản cộng nói điều được bổ sung, ở đội hình bất kỳ', () => {
  const seen = new Set();
  for (let seed = 1; seed <= 250; seed++) {
    const d = randomDraft(seed), r = scorePick(data, d, d.me ?? Object.values(d.allies).find(Boolean) ?? 'Ahri');
    for (const x of r.reasons.filter(x => ['magic', 'physical', 'surplus', 'melee'].includes(x.id))) {
      seen.add(x.id);
      assert.equal(x.score > 0, ['magic', 'physical'].includes(x.id), `${seed} ${x.id} ${x.score}`);
      assert.ok(wordCount(x.text) <= 25 && /thiên về|đánh gần/.test(x.text) === x.score < 0, x.text);
    }
  }
  assert.ok(seen.has('surplus') && (seen.has('magic') || seen.has('physical')), [...seen].join());
});

test('câu "đã thiên về" chỉ nói khi đội đang lệch sẵn; người mới vào làm lệch thì nói "sẽ"', () => {
  const core = coreOf(data), told = {đã: 0, hơi: 0, sẽ: 0};
  for (let seed = 1; seed <= 400; seed++) {
    const d = randomDraft(seed, {full: true}), mates = Object.values(d.allies).filter(Boolean), x = scorePick(data, d, d.me).reasons.find(r => r.id === 'surplus');
    if (!x) continue;
    const word = x.text.split(' ')[1], magic = / phép/.test(x.text), same = Object.entries(d.allies).filter(([, n]) => n).filter(([l, n]) => role(core, n, l).magic > 0.45 === magic).length;
    told[word]++;
    if (word === 'đã') assert.ok(same * 2 >= mates.length, `${seed} ${mates}: ${x.text}`);
  }
  assert.ok(Object.values(told).every(Boolean), JSON.stringify(told));
});
