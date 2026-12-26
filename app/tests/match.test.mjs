// Bước sẵn sàng: mọi khối dựng được từ mười tướng bất kỳ, chỉ nói về tướng có trong trận, chữ theo bản tiếng Việt.
import test from 'node:test';
import assert from 'node:assert/strict';
import {data, draft, randomMatch, stateOf, wordCount} from './load.mjs';
import {newState, reduce, ORDER} from '../src/state.js';
import * as M from '../src/match.js';
import {speak} from '../src/speak.js';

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

test('thử tình huống không đổi trận thật, và nói rõ món nào vào, món nào ra', () => {
  for (let i = 0; i < 200; i++) {
    const m = M.runMatch(data, randomMatch(i + 300)), before = JSON.stringify(m.loadout);
    for (const lens of [{state: 'behind'}, {state: 'ahead'}, {armor: true}, {pressure: 'ap'}, {pressure: 'ad'}, {alt: true}, {fed: m.them[i % 5].name}, {state: 'behind', fed: m.them[0].name, armor: true}]) {
      const x = M.sandbox(data, m, {...M.LENS, ...lens});
      assert.ok(x.lines.length, `#${i} ${JSON.stringify(lens)}`);
      assert.equal(new Set(x.loadout.items.map(y => y.name)).size, 6, `#${i} ${JSON.stringify(lens)}`);
      assert.equal(x.diff.into.length, x.diff.out.length);
      for (const l of x.lines) assert.doesNotMatch(l.text, LETTER, l.text);
    }
    assert.equal(JSON.stringify(m.loadout), before);
  }
});

test('thử nhiều tình huống cùng lúc: bộ trang bị đang hiện luôn đúng với lời khuyên bên trên', () => {
  const VN = Object.fromEntries(Object.entries(data.items).map(([n, x]) => [x.vn, n])), combos = [];
  for (const state of ['even', 'ahead', 'behind']) for (const alt of [false, true]) for (const armor of [false, true]) for (const pressure of [null, 'ad', 'ap']) combos.push({state, alt, armor, pressure});
  for (let i = 0; i < 90; i++) {
    const m = M.runMatch(data, randomMatch(i + 900));
    combos.forEach((c, k) => {
      const lens = {...M.LENS, ...c, fed: (i + k) % 3 ? m.them[(i + k) % 5].name : null}, x = M.sandbox(data, m, lens), have = x.loadout.items.map(y => y.name), tag = `#${i} ${m.me} ${JSON.stringify(lens)} ${have.join(', ')}`;
      const real = (vn, said) => { assert.ok(VN[vn], `${tag}: không rõ món "${vn}" trong "${said}"`); return VN[vn]; };
      assert.equal(new Set(have).size, 6, tag);
      const groups = have.map(n => data.items[n].group).filter(Boolean);
      assert.equal(new Set(groups).size, groups.length, `${tag}: hai món cùng nhóm`);
      // Câu về tướng địch là lời dặn chung, chỉ câu trả lời của khu thử mới gắn với bộ đang hiện.
      for (const {text} of x.lines.filter(l => /^(Địch |Trang bị$)/.test(l.tag))) {
        for (const [, buy, , out] of text.matchAll(/Mua (.+?)( thay (.+?))?\.(?= |$)/g)) {
          assert.ok(have.includes(real(buy, text)), `${tag}: khuyên mua mà bộ không có: ${text}`);
          if (out) assert.ok(!have.includes(real(out, text)), `${tag}: khuyên bỏ mà bộ vẫn còn: ${text}`);
        }
        for (const [, kept] of text.matchAll(/(?:^|\. )([^.]+?) (?:đã có trong bộ|cũng đáp ứng)/g)) assert.ok(have.includes(real(kept, text)), `${tag}: khuyên giữ mà bộ không có: ${text}`);
      }
      assert.equal(Boolean(x.buys), Boolean(lens.fed) && lens.state !== 'even', tag);
      if (!x.buys) return;
      assert.equal(new Set(x.buys).size, 2, `${tag}: ${x.buys}`);
      for (const vn of x.buys) assert.ok(have.includes(real(vn, 'mua tiếp')), `${tag}: mua tiếp ${vn}`);
      const answer = x.lines.find(l => l.tag === 'Trang bị')?.text;
      if (answer) assert.ok(answer.includes(x.buys[0]), `${tag}: món đối phó tướng vượt trội phải đứng đầu, ${x.buys}`);
    });
  }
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
      const held = l.tag === 'Cách đối phó' && /^Giữ (chiêu \w+) /.exec(l.text)?.[1];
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

test('khu tình huống: điều đội hình địch đã có sẵn, hoặc không làm đổi trang bị, thì không đem ra hỏi', () => {
  const m = M.runMatch(data, stateOf(YUUMI)), ask = M.lensChoices(data, m), all = m => { const {more, damage} = M.lensChoices(data, m); return [...more.map(x => x.id), ...damage.map(x => x.id)]; };
  assert.ok(!ask.more.some(x => x.id === 'armor'), 'địch đã có Nautilus, Jarvan IV, Galio và Braum');
  const seen = {armor: 0, ad: 0, ap: 0};
  for (let i = 0; i < 150; i++) {
    const m = M.runMatch(data, randomMatch(i + 60)), dmg = m.comps.them.damage;
    for (const id of all(m).filter(k => k && k !== 'alt')) {
      seen[id]++;
      const x = M.sandbox(data, m, {...M.LENS, ...id === 'ad' || id === 'ap' ? {pressure: id} : {[id]: true}});
      assert.ok(x.diff.into.length, `#${i} ${m.me}: bật "${id}" mà không đổi trang bị`);
      if (id === 'ad' || id === 'ap') assert.ok(dmg[id] < 70, `#${i} ${m.me}: địch vốn đã dồn ${id} ${dmg[id]}%`);
    }
  }
  for (const [k, n] of Object.entries(seen)) assert.ok(n > 5, `${k} chỉ hiện ${n} lần`);
});

test('địch hồi máu nhiều hay không đã thấy từ đội hình: trang bị tự tính, không đem ra hỏi', () => {
  assert.ok(!('heal' in M.LENS));
  let healing = 0;
  for (let i = 0; i < 120; i++) {
    const m = M.runMatch(data, randomMatch(i + 60)), who = Object.values(m.draft.enemies).filter(n => ['heal', 'bigHeal'].some(t => data.champions[n].tags.includes(t)));
    assert.ok(!M.lensChoices(data, m).more.some(x => /hồi máu/.test(x.name)), `#${i}`);
    if (!who.length) continue;
    healing++;
    assert.ok([...m.loadout.items.map(x => x.name), ...m.loadout.swaps.map(x => x.item)].some(n => data.items[n].gives.includes('antiheal')) || m.loadout.spells.includes('Ignite'), `#${i} ${m.me} gặp ${who.join(', ')}`);
  }
  assert.ok(healing > 40, `chỉ ${healing} trận có tướng hồi máu`);
});

test('người không tự tiếp cận được thì không bị bảo tiếp cận từ cánh: việc đó giao cho đồng đội làm được', () => {
  const text = M.runMatch(data, stateOf(YUUMI)).phases.flatMap(p => p.lines).join(' ');
  assert.doesNotMatch(text, /(^|[:.] |, )tiếp cận [^.]*từ cánh/i, text);
  for (let i = 0; i < 150; i++) {
    const m = M.runMatch(data, randomMatch(i + 60)), l = m.phases.flatMap(p => p.lines).filter(t => /từ cánh/.test(t));
    if (['dragon', 'support'].includes(m.draft.lane) && data.champions[m.me].tags.includes('ranged')) for (const t of l) assert.match(t, new RegExp(`để (${Object.values(m.draft.allies).join('|')}) `), `#${i} ${m.me}: ${t}`);
  }
});
