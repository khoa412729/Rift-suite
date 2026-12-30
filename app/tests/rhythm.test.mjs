import test from 'node:test';
import assert from 'node:assert/strict';
import {data, LANES, draft, randomDraft, wordCount} from './load.mjs';
import {stages, stageText, how, wave} from '../src/lab.js';
import {makePlan, planText} from '../src/play.js';

const SOLO = ['baron', 'mid'], at = (me, foe, lane) => stages(data, [me], [foe], lane);
const early = m => m[0] + m[1];
const pairs = lane => { const l = Object.keys(data.builds).filter(n => data.builds[n][lane]); return l.flatMap(a => l.filter(b => b !== a).map(b => [a, b])); };

test('nhịp đường: tướng nào cũng có sức ở bốn mốc, kiểu trao đổi, tốc độ dọn lính; tướng đi rừng có thêm kiểu dọn rừng', () => {
  assert.deepEqual(Object.keys(data.rhythm).sort(), Object.keys(data.champions).sort());
  for (const [n, v] of Object.entries(data.rhythm)) {
    assert.match(v, /^[1-5]{4} (long|short|poke|allin) [123]( (gank|clear|five))?$/, n);
    assert.equal(/ (gank|clear|five)$/.test(v), Boolean(data.builds[n].jungle), `${n}: kiểu dọn rừng`);
    const [a, b, , d] = [...v].map(Number), tag = t => data.champions[n].tags.includes(t);
    if (tag('early')) assert.ok(a + b >= 6, `${n} mạnh đầu trận mà ${v}`);
    if (tag('late') && !tag('early')) assert.ok(a + b <= 6 && d >= b - 1, `${n} mạnh cuối trận mà ${v}`);
  }
});

test('bốn mốc: hai phía nhìn vào cùng một kèo thì kết luận ngược nhau', () => {
  for (const lane of SOLO) for (const [a, b] of pairs(lane)) assert.deepEqual(at(a, b, lane), at(b, a, lane).map(x => 0 - x), `${a} gặp ${b}`);
});

test('bốn mốc đúng với những kèo ai cũng biết', () => {
  assert.equal(early(at('Nasus', 'Darius', 'baron')), -2);
  assert.equal(early(at('Kassadin', 'Jayce', 'mid')), -2);
  assert.ok(at('Vladimir', 'Karma', 'mid')[3] > 0 && early(at('Vladimir', 'Karma', 'mid')) < 0, 'yếu sớm, mạnh khi có trang bị');
  assert.ok(early(at('Renekton', 'Gwen', 'baron')) > 0 && at('Renekton', 'Gwen', 'baron')[3] <= 0);
  assert.match(stageText(at('Vladimir', 'Karma', 'mid'), 'Karma'), /^Nhường Karma .*sau đó/);
});

test('khắc chế rõ thì muộn nhất là lúc có trang bị đầu phải thấy lợi thế; khắc chế nhờ mạnh sớm thì từ cấp 3', () => {
  for (const c of data.counters) assert.ok(!data.counters.some(x => x.by === c.vs && x.vs === c.by), `${c.by} và ${c.vs} không thể khắc chế lẫn nhau`);
  for (const c of data.counters) if (/đầu trận mạnh|còn yếu/.test(c.why)) assert.ok(c.early, `${c.by} khắc chế ${c.vs} chỉ nhờ mạnh sớm`);
  for (const c of data.counters) for (const lane of SOLO) if (c.power > 2 && data.builds[c.by][lane] && data.builds[c.vs][lane]) assert.equal(at(c.by, c.vs, lane)[c.early ? 1 : 3], 1, `${c.by} khắc chế ${c.vs}`);
});

test('mọi kèo đường đơn: có cách trao đổi gọi đúng tên đối thủ, câu về đợt lính không ngược với bốn mốc', () => {
  for (const lane of SOLO) for (const [a, b] of pairs(lane)) {
    const m = at(a, b, lane), h = how(data, a, b, m), w = wave(data, [a], [b], m, lane), where = `${a} gặp ${b} (${lane}, ${m})`;
    assert.ok(h.includes(b), `${where}: ${h}`);
    for (const t of [h, w, stageText(m, b)].filter(Boolean)) assert.ok(wordCount(t) <= 25 && /^[A-ZĐÀ-Ỹ].*\.$/.test(t) && !/undefined|null/.test(t), `${where}: ${t}`);
    if (early(m) < 0) assert.doesNotMatch(`${h} ${w ?? ''}`, /buộc .* đi xa|Ép máu|áp sát ngay|từ sớm/, `${where}: đang yếu mà bảo ép`);
    if (early(m) > 0) assert.doesNotMatch(`${h} ${w ?? ''}`, /gần trụ để|nhường|ăn lính an toàn/i, `${where}: đang mạnh mà bảo nhường`);
  }
});

test('cách trao đổi khác nhau theo đối thủ, không phải một câu cho mọi kèo', () => {
  for (const me of ['Garen', 'Darius', 'Ahri', 'Yasuo']) {
    const lane = SOLO.find(l => data.builds[me][l]), foes = pairs(lane).filter(p => p[0] === me).map(p => p[1]);
    const said = new Set(foes.map(f => { const m = at(me, f, lane); return `${how(data, me, f, m)} ${wave(data, [me], [f], m, lane)}`.replaceAll(f, 'X'); }));
    assert.ok(said.size >= 10, `${me}: chỉ có ${said.size} kiểu lời khuyên cho ${foes.length} đối thủ`);
  }
});

test('kế hoạch: bốn mốc đi cùng tương quan đường của mình, bản chép ra chữ cũng có', () => {
  let seen = 0;
  for (let i = 0; i < 1500; i++) {
    const d = randomDraft(i), p = makePlan(data, d), mine = p.lanes.find(l => l.lane === (d.lane === 'support' ? 'dragon' : d.lane));
    if (!mine) { assert.equal(p.beat, null); continue; }
    seen++;
    const sum = p.beat.marks.reduce((s, x) => s + x, 0);
    assert.equal(p.beat.marks.length, 4);
    assert.ok(mine.edge * sum >= 0 && !(mine.edge && !sum), `#${i}: ${mine.edge} nhưng ${p.beat.marks}`);
    if (sum) assert.ok(planText(data, d, p).includes(p.beat.text), `#${i}`);
  }
  assert.ok(seen > 700);
});

test('tướng tự thêm chưa có nhịp đường thì tính theo đặc điểm mạnh đầu hay cuối trận', () => {
  const own = {...data, champions: {...data.champions, Mới: {...data.champions.Darius}}, builds: {...data.builds, Mới: data.builds.Darius}};
  assert.ok(early(stages(own, ['Mới'], ['Nasus'], 'baron')) > 0);
});

test('lợi thế ngắn hoặc đứt quãng thì chỉ khuyên ở đúng mốc đó', () => {
  const window = at('Aatrox', "Cho'Gath", 'baron');
  assert.deepEqual(window, [0, 1, 0, 0]);
  assert.match(stageText(window, "Cho'Gath"), /cấp 3–4/);
  assert.match(stageText(at("Cho'Gath", 'Aatrox', 'baron'), 'Aatrox'), /cấp 3–4/);
  assert.doesNotMatch(stageText(window, "Cho'Gath"), /từ cấp 3/);
  const earlyLate = at('Fiora', 'Mordekaiser', 'baron');
  assert.deepEqual(earlyLate, [1, 0, 0, 1]);
  for (const side of [1, -1]) {
    const line = stageText(earlyLate.map(x => side * x), 'Mordekaiser');
    assert.match(line, /cấp 1–2.*trang bị đầu/);
    assert.doesNotMatch(line, /liên tục|từ đầu/);
  }
  assert.match(stageText([0, 0, -1, 0], 'Diana'), /cấp 5/);
  assert.doesNotMatch(stageText([0, 0, -1, 0], 'Diana'), /Giao tranh với Diana trước|sau mốc đó/);
  assert.match(stageText([-1, -1, 0, 1], 'Karma'), /trước cấp 5.*trang bị đầu/);
});

test('cả 81 dải điểm đều diễn đạt được trong một câu, kể cả hai tên dài ở đường đôi', () => {
  const foe = 'Nunu & Willump và Twisted Fate';
  for (let i = 0; i < 81; i++) {
    const marks = [1, 3, 9, 27].map(k => Math.floor(i / k) % 3 - 1), line = stageText(marks, foe);
    if (!marks.some(Boolean)) assert.equal(line, null);
    else assert.ok(line.includes(foe) && wordCount(line) <= 25 && !/undefined|null/.test(line), `${marks} ${line}`);
  }
});
