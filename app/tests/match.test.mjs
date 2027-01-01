// Bước sẵn sàng: mọi khối dựng được từ mười tướng bất kỳ, chỉ nói về tướng có trong trận, chữ theo bản tiếng Việt.
import test from 'node:test';
import assert from 'node:assert/strict';
import {data, draft, LANES, randomMatch, stateOf, wordCount} from './load.mjs';
import {newState, reduce, ORDER} from '../src/state.js';
import {cureFor} from '../src/build.js';
import * as M from '../src/match.js';
import {speak} from '../src/speak.js';
import {evaluate, view} from '../src/advise.js';
import {suggestPairs} from '../src/pick.js';

const LETTER = /(?<![\p{L}\p{N}'’&.-])[PQWER](?![\p{L}\p{N}'’])/u;
const CHAMPS = Object.keys(data.champions).sort((a, b) => b.length - a.length), THINGS = [...Object.keys(data.items), ...Object.keys(data.runes), ...Object.keys(data.spells)].filter(n => /[a-z]/.test(n) && !Object.values(data.items).some(i => i.vn === n));
const names = s => { let left = s; const out = []; for (const n of CHAMPS) if (new RegExp(`(?<![\\p{L}'])${n.replace(/[.]/g, '\\.')}(?![\\p{L}'])`, 'u').test(left)) { out.push(n); left = left.replaceAll(n, ''); } return out; };
/** Mọi câu người chơi đọc được, bỏ qua mã tên để tra hình. */
function lines(m) {
  const {draft, plan, text, reminder, ...rest} = m, out = [];
  const walk = (x, k) => { if (typeof x === 'string') { if (x.includes(' ') && /^(text|title|why|note|when|act|tag|gap|fight|plan|style|lines|threat|task)$/.test(k)) out.push(x); } else if (Array.isArray(x)) x.forEach(y => walk(y, k)); else if (x && typeof x === 'object') for (const [a, b] of Object.entries(x)) walk(b, a); };
  walk(rest, '');
  return out;
}
const build = (lane, order, l) => [{type: 'SETUP', change: {draftSide: 'first', pickOrder: order, playerRole: lane}}, {type: 'CONFIRM', stage: 'setup'}, {type: 'CONFIRM', stage: 'ban'}, ...l.map(([name, role], i) => ({type: 'PICK', id: ORDER[i], name, role}))].reduce(reduce, newState());

/** Trận người dùng gửi: Yuumi đi cùng Ezreal, địch có bốn tướng đỡ đòn. */
const YUUMI = draft({lane: 'support', me: 'Yuumi', allies: {baron: 'Malphite', jungle: 'Amumu', mid: 'Yasuo', dragon: 'Ezreal'}, enemies: {baron: 'Nautilus', jungle: 'Jarvan IV', mid: 'Galio', dragon: 'Miss Fortune', support: 'Braum'}});

test('600 trận đủ mười tướng: chỉ nhắc tướng có trong trận, câu gọn, không còn chữ Q, W, E, R và tên trang bị tiếng Anh', () => {
  for (let i = 0; i < 600; i++) {
    const s = randomMatch(i + 5000), m = M.runMatch(data, s), there = new Set([...m.us, ...m.them].map(x => x.name)), said = [...lines(m), ...m.them.flatMap(x => M.enemyCard(data, m, x.name).lines.map(l => l.text)), ...M.field(data, m).links.map(l => l.text), m.reminder, m.text], tag = `#${i} ${m.me}`;
    for (const l of said) {
      assert.doesNotMatch(l, LETTER, `${tag}: ${l}`);
      for (const n of names(l)) assert.ok(there.has(n), `${tag} nhắc ${n}: ${l}`);
      assert.ok(!THINGS.some(n => l.includes(n) && n.includes(' ')), `${tag}: ${l}`);
      assert.doesNotMatch(l, /undefined|null|NaN|\[object/, `${tag}: ${l}`);
    }
    for (const l of lines(m)) assert.ok(l.split(/(?<=[.!?]) /).every(p => wordCount(p) <= 25), `${tag}: ${l}`);
    const n = wordCount(m.reminder);
    assert.ok(n >= 85 && n <= 140, `${tag}: ${n} chữ`);
    if (m.plan.worry) for (const x of [m.reminder, m.endings.lose.map(l => l.text).join(' ')]) assert.ok(x.includes(speak(m.plan.worry.fix)), `${tag} nêu rủi ro mà không nói cách điều chỉnh`);
    assert.ok(m.endings.win.length >= 2 && m.endings.lose.length >= 2, tag);
    assert.equal(m.loadout.items.length, 6);
    assert.equal(new Set([...m.endings.win, ...m.endings.lose].map(x => x.text)).size, m.endings.win.length + m.endings.lose.length);
    assert.ok(m.phases.every(p => p.lines.length && p.lines[0].tag), tag);
  }
});

test('sơ đồ giao tranh: đủ mười người, không ai chồng lên ai, mọi mũi tên nối hai người khác đội hoặc đồng đội có việc', () => {
  for (let i = 0; i < 400; i++) {
    const m = M.runMatch(data, randomMatch(i + 9000)), f = M.field(data, m), at = Object.fromEntries(f.nodes.map(n => [n.name, n]));
    assert.equal(f.nodes.length, 10, `#${i}`);
    for (const n of f.nodes) assert.ok(n.x >= 28 && n.x <= f.W - 28 && n.y >= 30 && n.y <= f.H - 30, `#${i} ${n.name} ${n.x},${n.y}`);
    for (const a of f.nodes) for (const b of f.nodes) if (a.name < b.name) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= 44, `#${i} ${a.name} ${b.name} ${Math.hypot(a.x - b.x, a.y - b.y)}`);
    assert.ok(f.links.length, `#${i}`);
    for (const l of f.links) assert.ok(at[l.from] && at[l.to], `#${i} ${l.from} ${l.to}`);
  }
});

test('đội hình chưa đủ vẫn xem trước được, chưa chọn tướng thì không', () => {
  for (let i = 0; i < 150; i++) {
    const s = randomMatch(i, {upTo: 10}), few = {...s, draft: Object.fromEntries(ORDER.map((id, k) => [id, id[1] === String(s.pickOrder) && (id[0] === 'B') === (s.draftSide === 'first') || (k + i) % 3 === 0 ? s.draft[id] : {champion: null, role: null}]))}, m = M.runMatch(data, few);
    assert.ok(m && !m.full);
    for (const l of lines(m)) assert.doesNotMatch(l, /undefined|null|NaN/, `#${i} ${l}`);
    M.field(data, m);
    for (const x of m.them) M.enemyCard(data, m, x.name);
  }
  assert.equal(M.runMatch(data, newState()), null);
});

test('Master Yi dùng kết luận của Lab: mục tiêu trên sơ đồ, trong bảng thứ tự và trong nhiệm vụ là một', () => {
  const s = build('jungle', 3, [['Garen', 'baron'], ['Malphite', 'baron'], ['Zed', 'jungle'], ['Vayne', 'dragon'], ['Master Yi', 'jungle'], ['Orianna', 'mid'], ['Jinx', 'dragon'], ['Lulu', 'support'], ['Ahri', 'mid'], ['Leona', 'support']]), m = M.runMatch(data, s), aim = m.targets[0].name;
  assert.match(m.verdict.title, new RegExp(aim));
  assert.ok(M.field(data, m).links.some(l => l.kind === 'mine' && l.to === aim));
  assert.match(m.phases[2].lines[0].text, /^Chờ Malphite/);
});

test('xem tướng khác thì tính đúng phía của tướng đó', () => {
  const s = randomMatch(77), foe = M.runMatch(data, s).them[0], x = M.lookAt(data, s, foe.name);
  assert.equal(x.side, 'enemy');
  assert.equal(x.lane, foe.role);
  assert.equal(x.loadout.items.length, 6);
  const out = M.lookAt(data, newState(), 'Ahri');
  assert.equal(out.lane, 'mid');
  assert.equal(out.task, null);
});

test('thẻ từng tướng địch: một chiêu không dành cho hai người', () => {
  for (let seed = 1; seed <= 150; seed++) {
    const m = M.runMatch(data, randomMatch(seed)), kept = {};
    for (const {name} of m.them) for (const l of M.enemyCard(data, m, name).lines) {
      // Lá chắn cho người đang bám dùng lại được nhiều lần trong một giao tranh.
      const held = l.tag === 'Cách đối phó' && /^Giữ (chiêu \w+) (?!để tạo lá chắn cho )/.exec(l.text)?.[1];
      if (held) (kept[held] ??= []).push(name);
    }
    for (const [k, l] of Object.entries(kept)) assert.equal(l.length, 1, `${m.me}: ${k} dành cho ${l.join(', ')} (trận ${seed})`);
  }
});

test('người đi rừng thấy ngay nên bắt đầu từ bùa nào: chọn trước và chọn sau cho hai câu khác nhau', () => {
  const team = [['Garen', 'baron'], ['Zed', 'mid'], ['Yasuo', 'mid'], ['Master Yi', 'jungle'], ['Jinx', 'dragon'], ['Lucian', 'dragon'], ['Vi', 'jungle'], ['Ahri', 'mid'], ['Leona', 'support'], ['Malphite', 'baron']];
  const at = draftSide => M.runMatch(data, {...build('jungle', 3, team), draftSide}).plan.path;
  const first = at('first'), second = at('second'), color = p => (p.from === 'dragon') === (p === first) ? 'Đỏ' : 'Xanh';
  for (const p of [first, second]) { assert.equal(p.start, color(p)); assert.match(p.text, new RegExp(`Bắt đầu từ Bùa ${p.start} phía (Rồng|Baron)`)); }
});

test('điều nhìn đội hình là biết thì nằm sẵn ở khu trang bị: món giảm hồi máu và món xuyên giáp', () => {
  let healing = 0, late = 0;
  for (let i = 0; i < 150; i++) {
    const m = M.runMatch(data, randomMatch(i + 60)), {items, swaps, spells, type} = m.loadout, shown = [...items.map(x => x.name), ...swaps.map(x => x.item)], has = (...g) => shown.some(n => g.some(x => data.items[n].gives?.includes(x))), foes = Object.values(m.draft.enemies), tag = `#${i} ${m.me} gặp ${foes.join(', ')}`;
    if (foes.some(n => ['heal', 'bigHeal'].some(t => data.champions[n].tags.includes(t)))) { healing++; assert.ok(has('antiheal') || spells.includes('Ignite'), `${tag}: thiếu món giảm hồi máu`); }
    if (cureFor(data, type, 'front')) assert.ok(has('armorPen', 'magicPen'), `${tag}: thiếu món xuyên giáp hoặc xuyên kháng phép`);
    const row = swaps.find(x => /^Địch mua thêm/.test(x.when));
    if (!row) continue;
    late++;
    assert.equal(row.when, data.items[row.item].gives.includes('magicPen') ? 'Địch mua thêm kháng phép.' : 'Địch mua thêm giáp.', tag);
    assert.ok(!items.some(x => ['armorPen', 'magicPen'].includes(data.items[x.name].group)), `${tag}: bộ đã có món xuyên thì không nhắc`);
  }
  assert.ok(healing > 40 && late > 2, `${healing} trận có tướng hồi máu, ${late} trận nhắc món xuyên`);
});

test('đủ bốn lý do đổi trang bị khác thì món xuyên giáp vẫn có mặt; tướng có hai lối lên trang bị thì khu trang bị có sẵn lối kia', () => {
  const at = (me, allies) => M.runMatch(data, stateOf({lane: 'baron', me, allies: {jungle: 'Vi', mid: 'Ahri', dragon: 'Lucian', support: 'Thresh', ...allies}, enemies: {baron: 'Darius', jungle: 'Maokai', mid: 'Yasuo', dragon: 'Jinx', support: 'Seraphine'}})).loadout, sett = at('Sett'), jarvan = at('Jarvan IV');
  assert.equal(sett.swaps.length, 5);
  assert.deepEqual([sett.swaps[4].item, sett.swaps[4].when], ['Black Cleaver', 'Không hạ được Darius và Maokai.']);
  assert.equal(sett.alt, null);
  assert.equal(new Set(jarvan.alt.items.map(x => x.name)).size, 6);
  assert.notDeepEqual(jarvan.alt.items.map(x => x.name), jarvan.items.map(x => x.name));
  assert.notEqual(jarvan.alt.rune, jarvan.runes[0], 'lối kia dùng ngọc chính khác thì phải nói');
});

test('người không tự tiếp cận được thì không bị bảo tiếp cận từ cánh: việc đó giao cho đồng đội làm được', () => {
  const text = M.runMatch(data, stateOf(YUUMI)).phases.flatMap(p => p.lines).join(' ');
  assert.doesNotMatch(text, /(^|[:.] |, )tiếp cận [^.]*từ cánh/i, text);
  for (let i = 0; i < 150; i++) {
    const m = M.runMatch(data, randomMatch(i + 60)), l = m.phases.flatMap(p => p.lines).filter(t => /từ cánh/.test(t));
    if (['dragon', 'support'].includes(m.draft.lane) && data.champions[m.me].tags.includes('ranged')) for (const t of l) assert.match(t, new RegExp(`để (${Object.values(m.draft.allies).join('|')}) `), `#${i} ${m.me}: ${t}`);
  }
});

test('đã dặn đánh người gần nhất thì không xếp tuyến sau phía trên mục tiêu trên sơ đồ', () => {
  for (const seed of [81647, 81675, 81844, 81869, 81887, 81905, 81942]) {
    const m = M.runMatch(data, randomMatch(seed, {roles: true})), aim = M.field(data, m).links.find(l => l.kind === 'mine');
    assert.match(m.verdict.title, /gần nhất/, String(seed));
    assert.equal(m.targets[0].name, aim.to, String(seed));
    assert.match(m.targets[0].act, /gần nhất/);
    assert.ok(!m.targets.some(t => /Ưu tiên hạ gục/.test(t.act)));
  }
});

test('đích có chiêu thoát hoặc tự vệ thì không gán là đứng yên chỉ vì nhãn tay', () => {
  for (const [seed, name] of [[81600, 'Ziggs'], [81614, 'Aurelion Sol'], [81625, 'Teemo'], [81630, 'Mel']]) {
    const m = M.runMatch(data, randomMatch(seed, {roles: true})), t = m.targets.find(t => t.name === name);
    assert.doesNotMatch(t.why, /không có chiêu cơ động/, name);
    assert.match(t.why, /chiêu 2/, name);
  }
});

test('chọn để xem một tướng đánh xa không khiến họ biết áp sát', () => {
  const m = M.runMatch(data, randomMatch(81600, {roles: true}));
  const focus = M.field(data, m, 'Ziggs');
  assert.ok(!focus.links.some(l => l.from === 'Ziggs' && l.text.includes('áp sát')));
});
test('chiêu cuối đã có việc riêng thì cách thắng cũng không giao thêm việc nối theo đồng đội', () => {
  const m = M.runMatch(data, stateOf({me: 'Aurelion Sol', lane: 'mid', allies: {baron: 'Maokai', jungle: 'Kindred', dragon: 'Varus', support: 'Seraphine'}, enemies: {baron: 'Smolder', jungle: 'Olaf', mid: 'Viktor', dragon: 'Draven', support: 'Jarvan IV'}})), said = [...m.endings.win.map(l => l.text), ...m.team.pairs.map(p => p.text), m.reminder].join(' ');
  assert.doesNotMatch(said, /(?:bạn|Aurelion Sol) nối (?:R|chiêu cuối)/, said); assert.match(said, /uy trì (?:Q|chiêu 1) ngay khi (?:Maokai|Seraphine)/, said);
});

test('sẵn sàng: lý do quá yếu để nêu ở bước chọn thì cũng không hiện lại ở đây', () => {
  for (let i = 0; i < 60; i++) {
    const s = randomMatch(i), m = M.runMatch(data, s), faint = evaluate(data, view(data, s, 'full'), m.me).reasons.filter(r => r.vague).map(r => r.text);
    for (const r of m.fit.reasons) assert.ok(!faint.includes(r.text), `${i} ${m.me}: ${r.text}`);
  }
});

test('chiêu cuối của Kalista chỉ dùng được với một đồng đội đã chọn từ đầu trận: chỉ nói về người đi cùng đường', () => {
  const five = (...l) => Object.fromEntries(LANES.map((lane, i) => [lane, l[i]]).filter(([, n]) => n));
  const said = (lane, me, allies, enemies = five('Garen', 'Vi', 'Lux', 'Jinx', 'Leona')) => [...new Set(lines(M.runMatch(data, stateOf({lane, me, allies, enemies, bans: []}))))].filter(t => /Kalista dùng (?:R|chiêu cuối) (?:đưa|để cứu|bảo vệ)|^Bạn dùng (?:R|chiêu cuối) đưa|(?:R|chiêu cuối) của Kalista giữ mạng/.test(t));
  assert.ok(said('support', 'Alistar', five('Ornn', 'Amumu', 'Annie', 'Kalista')).some(t => /đưa (?:bạn|Alistar)/.test(t)));
  for (const [lane, me, allies] of [['baron', 'Ambessa', five(null, 'Amumu', 'Annie', 'Kalista', 'Leona')], ['jungle', 'Ambessa', five('Ornn', null, 'Annie', 'Kalista', 'Leona')], ['mid', 'Ahri', five('Ornn', 'Amumu', null, 'Kalista', 'Leona')]]) assert.deepEqual(said(lane, me, allies).filter(t => !t.includes('Leona')), [], lane);
  // Kalista đi đường khác thì chưa biết người được chọn là ai.
  assert.deepEqual(said('support', 'Alistar', five('Kalista', 'Amumu', 'Annie', 'Jinx')), []);
  assert.deepEqual(said('dragon', 'Kalista', five('Ornn', 'Ambessa', 'Annie', null, 'Leona')).filter(t => !t.includes('Leona')), []);
  // Lượt chọn hai tướng cũng chỉ gợi ý cặp này khi đi cùng đường.
  for (const p of suggestPairs(data, draft({lane: 'mid'}), 'allies', 500)) if (/Kalista dùng R đưa/.test(p.why)) assert.deepEqual([...p.lanes].sort(), ['dragon', 'support'], JSON.stringify(p));
  // Đội địch cũng vậy.
  assert.deepEqual(said('mid', 'Ahri', five('Ornn', 'Amumu', null, 'Jinx', 'Leona'), five('Ambessa', 'Jarvan IV', 'Lux', 'Kalista', 'Nami')).filter(t => !t.includes('Nami')), []);
});

test('sẵn sàng: điểm mạnh nói tướng này bổ sung gì, không nói đội còn thiếu thứ đã có', () => {
  let n = 0;
  for (let i = 0; i < 200; i++) {
    const m = M.runMatch(data, randomMatch(i + 300));
    for (const r of m.fit.reasons) { if (r.score > 0) assert.doesNotMatch(r.text, /^Đội (?:đang |vẫn )?(?:thiếu|chưa có)/, `${i} ${m.me}`); if (/^Bổ sung/.test(r.text)) n++; }
  }
  assert.ok(n > 5, `${n}`);
});
