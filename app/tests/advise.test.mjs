// Bước cấm và bước chọn: gợi ý đúng người, đúng lượt, không lộ thông tin của lượt sau.
import test from 'node:test';
import assert from 'node:assert/strict';
import {data, LANES, randomMatch, wordCount} from './load.mjs';
import {ORDER, newState, reduce, slotOf, banNames, mineOf} from '../src/state.js';
import * as A from '../src/advise.js';

const POOL = ['Brand', 'Braum', 'Blitzcrank', 'Alistar', 'Hwei', 'Janna', 'Karma'];
const from = championPool => (...steps) => steps.reduce(reduce, newState({championPool})), play = from(POOL), bare = from([]);
const setup = (change = {}) => [{type: 'SETUP', change: {draftSide: 'second', pickOrder: 3, playerRole: 'support', intendedPrimary: 'Brand', ...change}}, {type: 'CONFIRM', stage: 'setup'}];
const LETTER = /(?<![\p{L}\p{N}'’&.-])[PQWER](?![\p{L}\p{N}'’])/u;

test('cấm: bỏ tướng đã cấm và tướng của chính bạn, nêu lý do gắn với tướng dự định', () => {
  const s = play(...setup(), {type: 'BAN', side: 'enemy', name: 'Leona'}), l = A.rankBans(data, s);
  assert.equal(l.length, 3);
  for (const x of l) { assert.ok(!['Leona', 'Brand', ...s.championPool].includes(x.name), x.name); assert.ok(x.why.length && x.why.every(w => w.src && w.text && !LETTER.test(w.text)), x.name); }
  assert.match(l[0].why[0].text, /Brand/);
  assert.equal(new Set(l[0].why.map(w => w.text)).size, l[0].why.length);
  const done = play(...setup(), {type: 'BAN', side: 'ally', name: l[0].name, mine: true});
  assert.ok(!A.rankBans(data, done).some(x => x.name === l[0].name), 'cấm rồi thì không gợi ý nữa');
});

test('cấm: chưa có tướng dự định thì tính theo tướng thường dùng', () => {
  const s = play(...setup({intendedPrimary: null})), [x] = A.rankBans(data, s);
  assert.ok(x.hurt.length > 1 && x.hurt.every(h => s.championPool.includes(h.name)));
  assert.equal(A.counterMatrix(data, s, [x.name]).cols.length, s.championPool.length);
});

test('ảnh hưởng của lượt cấm: biết tướng nào hết đáng lo, tướng nào của bạn không còn dùng được', () => {
  const s = play(...setup({intendedPrimary: 'Brand'}), {type: 'BAN', side: 'enemy', name: 'Morgana'}, {type: 'BAN', side: 'enemy', name: 'Janna'}, {type: 'BAN', side: 'ally', name: '?'}), x = A.banImpact(data, s);
  assert.ok(x.removed.some(r => r.name === 'Morgana' && r.eases.includes('Brand')));
  assert.deepEqual(x.lost, ['Janna']);
  assert.match(x.lines.join(' '), /Morgana[\s\S]*Janna[\s\S]*1 lượt cấm không rõ/);
  const gone = A.banImpact(data, play(...setup(), {type: 'BAN', side: 'enemy', name: 'Brand'}));
  assert.ok(gone.gone);
  assert.match(gone.lines[0], /^Brand đã bị cấm/);
});

test('chưa có tướng thường dùng: vẫn có gợi ý cấm và chọn, không nhắc tới danh sách trống', () => {
  for (const intendedPrimary of [null, 'Brand']) {
    const s = bare(...setup({intendedPrimary}), {type: 'BAN', side: 'enemy', name: 'Brand'}, {type: 'CONFIRM', stage: 'ban'}), bans = A.rankBans(data, s), t = A.pickTurn(data, s);
    assert.equal(bans.length, 3);
    assert.doesNotMatch(JSON.stringify([bans.map(b => b.why), A.banImpact(data, s).lines]), /thường dùng/);
    assert.ok(t.best && t.others.length >= 4 && !t.others.includes(t.best), 'tướng đã đứng đầu thì không nhắc lại ở phần lựa chọn khác');
  }
  assert.match(A.banImpact(data, bare(...setup(), {type: 'BAN', side: 'enemy', name: 'Brand'})).lines[0], /^Brand đã bị cấm\. Cần chọn tướng dự định khác\.$/);
});

test('chọn: theo lượt của bạn thì không tính các lượt sau, xem cả đội hình thì có', () => {
  const s = play(...setup(), {type: 'CONFIRM', stage: 'ban'}, ...['Yasuo', 'Jinx', 'Malphite', 'Zed'].map((name, i) => ({type: 'PICK', id: ORDER[i], name})), {type: 'PICK', id: 'B4', name: 'Leona'}), v = A.view(data, s), full = A.view(data, s, 'full');
  assert.ok(!v.seen.some(x => x.champion === 'Leona') && v.hidden.some(x => x.champion === 'Leona'));
  assert.ok(full.seen.some(x => x.champion === 'Leona'));
  const t = A.pickTurn(data, s);
  assert.ok(!JSON.stringify(t.why).includes('Leona'), 'lý do không được nhắc lượt chưa diễn ra');
  assert.ok(t.why.good.length && t.best.inPool !== false);
});

test('chọn: lượt kế tiếp không phải của bạn thì gợi ý cho đúng đội', () => {
  const s = play(...setup(), {type: 'CONFIRM', stage: 'ban'}, {type: 'PICK', id: 'B1', name: 'Yasuo'}), t = A.pickTurn(data, s);
  assert.equal(t.next.id, 'R1');
  assert.equal(t.next.side, 'ally');
  assert.ok(t.next.picks.length && t.next.picks.every(p => p.name !== 'Yasuo' && p.lane !== 'support'));
  const foe = A.pickTurn(data, play(...setup(), {type: 'CONFIRM', stage: 'ban'}));
  assert.equal(foe.next.side, 'enemy');
});

test('chọn: các lựa chọn khác chỉ nêu điểm khác với tướng đứng đầu, không lặp lại câu đã nói', () => {
  let told = 0, options = 0;
  for (let i = 0; i < 80; i++) {
    const t = A.pickTurn(data, randomMatch(i, {upTo: 3 + i % 7, mine: false})), said = new Set([...t.why.good, ...t.why.bad].map(r => r.text));
    for (const x of [...t.alternatives, ...t.ranks.outside].filter(x => x !== t.best)) {
      const {good, risk} = A.brief(x, t.why); options++;
      assert.ok(good.length <= 2 && new Set(good.map(r => r.text)).size === good.length);
      if (good.length && !said.has(good[0].text)) told++;
      if (risk) assert.ok(risk.score < 0 && !said.has(risk.text), risk.text);
      if (good.some(r => said.has(r.text))) assert.fail(`#${i} ${x.name}: ${good.map(r => r.text).join(' ')}`);
    }
  }
  assert.ok(told > options * 0.8, `${told}/${options} lựa chọn có điểm riêng`);
});

test('500 trận ở mọi lượt: không gợi ý tướng đã cấm hoặc đã chọn, câu gọn, không còn chữ Q, W, E, R', () => {
  for (let i = 0; i < 500; i++) {
    const s = randomMatch(i, {upTo: i % 11, mine: i % 3 > 0}), t = A.pickTurn(data, s), out = new Set([...banNames(s), ...A.view(data, s).seen.map(x => x.champion)]), tag = `#${i}`;
    for (const x of [...t.ranks.outside, ...t.ranks.pool, ...t.alternatives]) assert.ok(!out.has(x.name), `${tag} ${x.name}`);
    const lines = [...t.why?.good ?? [], ...t.why?.bad ?? [], ...t.warnings, ...t.synergies, t.avoid, ...t.next?.picks ?? []].filter(Boolean).map(x => x.text);
    for (const l of lines) { assert.ok(wordCount(l) <= 25 || l.split('. ').every(p => wordCount(p) <= 25), `${tag} ${l}`); assert.doesNotMatch(l, LETTER, `${tag} ${l}`); }
    assert.equal(new Set(t.why ? [...t.why.good, ...t.why.bad].map(r => r.text) : []).size, t.why ? t.why.good.length + t.why.bad.length : 0);
    if (t.next) { const used = ORDER.map(id => s.draft[id].champion).filter(Boolean); for (const p of t.next.picks) assert.ok(!used.includes(p.name) && !banNames(s).includes(p.name), `${tag} ${p.name}`); assert.notEqual(t.next.id, slotOf(s)); }
  }
});

test('vị trí suy ra không trùng nhau và không chiếm vị trí của bạn', () => {
  for (let i = 0; i < 200; i++) {
    const s = randomMatch(i), at = A.resolveRoles(data, s, A.seats(s));
    for (const side of ['ally', 'enemy']) { const l = A.seats(s).filter(x => x.side === side && x.champion).map(x => at[x.id].role); assert.equal(new Set(l).size, 5, `#${i} ${l}`); assert.ok(l.every(r => LANES.includes(r))); }
    assert.equal(at[slotOf(s)].role, s.playerRole);
    assert.ok(mineOf(s));
  }
});

test('mối lo còn lại sau các lượt cấm: nói rõ gây khó cho ai, không đếm ra số 0', () => {
  for (const intendedPrimary of A.roster(data)) {
    const primary = intendedPrimary, s = bare(...setup({intendedPrimary, playerRole: LANES.find(l => data.builds[primary][l])})), {remain} = A.banImpact(data, s);
    for (const r of remain) assert.match(r.note, new RegExp(`^(khắc chế|gây khó cho) ${primary}$`), `${primary}: ${r.name} ${r.note}`);
  }
});
