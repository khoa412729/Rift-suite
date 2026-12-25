import test from 'node:test';
import assert from 'node:assert/strict';
import {data, LANES, draft, randomDraft, wordCount} from './load.mjs';
import {makePlan, makeBrief, planText} from '../src/play.js';
import {lanesOf} from '../src/base.js';

const five = l => Object.fromEntries(LANES.map((k, i) => [k, l[i]]).filter(([, n]) => n));
const plan = (lane, me, allies, enemies, opt) => makePlan(data, draft({lane, me, allies: five(allies), enemies: five(enemies)}), opt);
const lines = p => [p.win, p.job, p.dont, ...p.phases.flatMap(x => x.lines), ...p.map.times.flatMap(t => t.lines), p.map.steal, p.power?.text, ...p.threats.map(t => t.text), ...p.lanes.map(l => l.why), p.states.behind, p.states.even, p.states.ahead].filter(Boolean);

test('kế hoạch đủ phần như app cũ: cách thắng, việc của mình, vai trò, năm giai đoạn, mục tiêu, tướng nguy hiểm, các đường, ba thế trận', () => {
  const p = plan('jungle', 'Rammus', ['Gragas', null, 'Orianna', 'Ezreal', 'Thresh'], ['Garen', 'Lee Sin', 'Yasuo', 'Jinx', 'Leona']);
  assert.ok(p.win && p.job && p.dont);
  assert.deepEqual(p.phases.map(x => x.id), ['early', 'gank', 'mid', 'fight', 'late']);
  assert.ok(p.phases.every(x => x.lines.length));
  assert.equal(p.roles.carry, 'Ezreal');
  assert.ok(['Rammus', 'Gragas', 'Thresh'].includes(p.roles.engage));
  assert.equal(p.threats.length, 5);
  assert.equal(p.lanes.length, 4);
  assert.ok(p.map.times.length > 2 && p.power.us.length === 3);
});

test('mẹo đánh đúng cặp cùng đường được đưa vào đầu trận', () => {
  const early = p => p.phases[0].lines.join(' ');
  assert.match(early(plan('mid', 'Ahri', [], [null, null, 'Yasuo'])), /tường gió/);
  assert.match(early(plan('support', 'Braum', [], [null, null, null, 'Miss Fortune'])), /khiên E/);
  for (const [me, vs, text] of data.duels) {
    const lane = LANES.find(l => data.builds[me][l]);
    assert.ok(data.champions[me] && data.champions[vs] && lane && wordCount(text) <= 25, `${me} ${vs}`);
  }
});

test('đi rừng: đổi phía bùa Đỏ thì đổi bùa bắt đầu, cùng một đường muốn gank', () => {
  const at = red => plan('jungle', 'Vi', ['Garen', null, 'Orianna', 'Jhin', 'Leona'], ['Shen', 'Lee Sin', 'Ahri', 'Jinx', 'Soraka'], {red}).path;
  assert.equal(at('baron').start, 'Đỏ');
  assert.equal(at('dragon').start, 'Xanh');
  assert.equal(at('baron').gank, at('dragon').gank);
  assert.match(at('baron').text, /đường Rồng/);
  assert.equal(plan('mid', 'Ahri', [], []).path, null);
});

test('các đường: khắc chế thật thì nói lợi hay khó cho đúng bên', () => {
  const p = plan('mid', 'Orianna', ['Nasus', 'Lee Sin', null, 'Jinx', 'Lulu'], ['Darius', 'Master Yi', 'Zed', 'Ezreal', 'Karma']);
  const at = l => p.lanes.find(x => x.lane === l);
  assert.equal(at('baron').edge, -1);
  assert.match(at('baron').why, /Darius/);
  assert.equal(at('jungle').edge, 1);
  assert.match(at('jungle').why, /Master Yi/);
});

test('mới biết một phần đội hình: không phán bừa, không trống trang', () => {
  const p = plan('baron', 'Garen', [], []);
  assert.equal(p.power, null);
  assert.deepEqual([p.threats, p.lanes], [[], []]);
  assert.ok(p.job && p.phases[0].lines.length && p.phases.find(x => x.id === 'fight').lines.length);
  assert.doesNotMatch(lines(p).join(' '), /Đội (bạn )?(toàn|thiếu|mạnh)|Địch (nhiều|mạnh)/);
});

test('1.500 đội hình: câu nào cũng ngắn, trọn câu, không lặp lại nhau', () => {
  for (let i = 0; i < 1500; i++) {
    const d = randomDraft(i, {full: i % 2 === 0}), p = makePlan(data, d, {red: i % 3 ? 'baron' : 'dragon'}), all = lines(p), at = `#${i} ${d.me}`;
    for (const l of all) {
      assert.ok(wordCount(l) <= 25, `${at} ${wordCount(l)}: ${l}`);
      assert.match(l, /^[A-ZĐÀ-Ỹ].*[.!]$/, `${at}: ${l}`);
      assert.doesNotMatch(l, /undefined|NaN|null|[{}]|\.\.|\s[.,]/, `${at}: ${l}`);
    }
    const flow = p.phases.flatMap(x => x.lines);
    assert.equal(new Set(flow).size, flow.length, `${at} lặp: ${flow.join(' | ')}`);
    const t = planText(data, d, p);
    assert.ok(t.includes(d.me) && t.length < 1500, at);
  }
});

test('lời khuyên hợp với vị trí: chỉ người đi rừng dùng Trừng Phạt, mẹo đầu trận không lẫn giữa đi rừng và đi đường', () => {
  for (let i = 0; i < 400; i++) {
    const d = randomDraft(i + 3000, {full: true}), p = makePlan(data, d);
    if (d.lane !== 'jungle') assert.doesNotMatch([...p.map.times.flatMap(t => t.lines), ...p.map.wards, p.map.steal].join(' '), /Trừng Phạt/, `#${i} ${d.me} ${d.lane}`);
    const names = planText(data, d, p).match(/^Vai trò: (.*)\.$/m)?.[1].replace(/\([^)]*\)/g, '').split(',').map(x => x.trim()) ?? [];
    assert.equal(new Set(names).size, names.length, `#${i} mỗi người chỉ nêu một lần: ${names}`);
  }
  for (const [n, c] of Object.entries(data.champions)) {
    const lanes = lanesOf(data, n);
    if (lanes.includes('jungle') && lanes.length > 1) assert.doesNotMatch(c.early, /ăn lính|rừng tới|gank|dọn rừng/, `${n}: ${c.early}`);
  }
});

const brief = (lane, me, allies, enemies) => { const d = draft({lane, me, allies: five(allies), enemies: five(enemies)}); return makeBrief(data, d, makePlan(data, d)); };

test('tóm tắt trước trận: đấu đường với ai, giao tranh, đề phòng ai và vì sao, hướng thắng', () => {
  const b = brief('baron', 'Garen', [null, 'Vi', 'Orianna', 'Jinx', 'Lulu'], ['Darius', 'Lee Sin', 'Zed', 'Ezreal', 'Leona']);
  assert.deepEqual(b.map(x => x.title), ['Đấu đường', 'Giao tranh', 'Đề phòng', 'Hướng thắng']);
  assert.deepEqual(b[0].who, ['Darius']);
  assert.match(b[0].lines.join(' '), /Darius/);
  assert.ok(b[2].who.length === 1 && b[2].who[0] !== 'Darius' && b[2].lines[0].includes(b[2].who[0]), 'nói rõ đề phòng điều gì, không nhắc lại đối thủ cùng đường');
  const j = brief('jungle', 'Vi', ['Garen', null, 'Orianna', 'Jhin', 'Leona'], ['Shen', 'Lee Sin', 'Ahri', 'Jinx', 'Soraka']);
  assert.equal(j[0].title, 'Đi rừng');
  assert.match(j[0].lines[0], /^Bắt đầu từ bùa/);
  const alone = brief('baron', 'Garen', [], []);
  assert.deepEqual(alone.map(x => x.title), ['Đấu đường', 'Giao tranh'], 'chưa biết đội hình thì chỉ nói phần của tướng mình');
});

test('1.500 trận: tóm tắt trước trận ngắn, không lặp, đủ mười tướng thì luôn nói đúng người trong trận', () => {
  let longest = 0;
  for (let i = 0; i < 1500; i++) {
    const full = i % 2 === 0, d = randomDraft(i, {full}), b = makeBrief(data, d, makePlan(data, d)), all = b.flatMap(x => x.lines), at = `#${i} ${d.me}`;
    assert.equal(new Set(all).size, all.length, at);
    for (const l of all) assert.match(l, /^[A-ZĐÀ-Ỹ].*[.!]$/, `${at}: ${l}`);
    assert.doesNotMatch(all.join(' '), /tương đương|undefined|null/, at);
    longest = Math.max(longest, wordCount(all.join(' ')));
    if (!full) continue;
    assert.equal(b.length, 4, at);
    assert.ok(b[0].who.some(n => b[0].lines.join(' ').includes(n)) || data.duels.some(x => x[0] === d.me && b[0].lines.includes(x[2])), `${at}: phần đầu trận phải nói tới đối thủ`);
  }
  assert.ok(longest <= 125, `dài nhất ${longest} chữ`);
});

test('câu trận nào cũng giống nhau thì bỏ', () => {
  const seen = {};
  for (let i = 0; i < 400; i++) {
    const p = makePlan(data, randomDraft(i, {full: true}));
    for (const l of new Set(lines(p))) seen[l] = (seen[l] ?? 0) + 1;
    assert.ok(!p.phases.flatMap(x => x.lines).some(l => /^Đề phòng nhất/.test(l)), 'chỉ nêu tên mà không nói đề phòng điều gì thì vô ích');
  }
  assert.deepEqual(Object.entries(seen).filter(([l, n]) => n > 300), []);
});

test('đội thiếu tướng mở giao tranh thì không câu nào bảo mở giao tranh', () => {
  let seen = 0;
  for (let i = 0; i < 1500; i++) {
    const d = randomDraft(i), p = makePlan(data, d);
    if (!p.gaps.some(g => g.id === 'engage')) continue;
    seen++;
    const about = new Set(p.threats.map(t => t.text)), said = [...lines(p), p.goal, p.worry?.fix, p.pair, ...makeBrief(data, d, p).flatMap(x => x.lines)].filter(t => t && !about.has(t) && !/hiếu tướng mở giao tranh|chiêu cuối mở giao tranh của địch/.test(t));
    for (const t of said) assert.doesNotMatch(t, /mở giao tranh/i, `#${i} ${d.me}: ${t}`);
    assert.equal(p.roles.engage, null, `#${i}: không được chỉ định ${p.roles.engage} mở giao tranh`);
  }
  assert.ok(seen > 300);
});

test('tướng đỡ đòn không có chiêu mở giao tranh: nhường việc đó cho đồng đội, còn mình đứng trước đỡ đòn', () => {
  const p = plan('baron', 'Garen', [null, 'Vi', 'Orianna', 'Jhin', 'Leona'], ['Shen', 'Lee Sin', 'Ahri', 'Jinx', 'Soraka']);
  assert.equal(p.kind, 'hold');
  assert.notEqual(p.roles.engage, 'Garen');
  assert.match(p.job, /đỡ đòn/);
  assert.equal(plan('baron', 'Malphite', [null, 'Vi', 'Orianna', 'Jhin', 'Lulu'], ['Shen', 'Lee Sin', 'Ahri', 'Jinx', 'Soraka']).kind, 'open');
});
