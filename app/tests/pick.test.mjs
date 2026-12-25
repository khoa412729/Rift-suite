import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {data, LANES, draft, randomDraft, wordCount} from './load.mjs';
import {scorePick, suggestPicks, suggestBans, assignLanes, lanesOf, turnNote} from '../src/pick.js';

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

test('khắc chế cùng đường nặng hơn khác đường', () => {
  const s = lane => scorePick(data, draft({lane: 'baron', enemies: {[lane]: 'Tryndamere'}}), 'Malphite').score;
  assert.ok(s('baron') > s('jungle'));
});

test('địch có Yasuo và Jinx, đội chưa có người đỡ đòn: gợi ý người đỡ đòn và nói đúng lý do', () => {
  const r = suggestPicks(data, draft({lane: 'jungle', allies: {mid: 'Orianna', dragon: 'Ezreal', support: 'Lux'}, enemies: {mid: 'Yasuo', dragon: 'Jinx'}}));
  assert.equal(r.picks.length, 3);
  assert.ok(data.champions[r.picks[0].name].tags.includes('front'), r.picks[0].name);
  assert.match(r.picks[0].reasons.map(x => x.text).join(' '), /đỡ đòn/);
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
  assert.match(turnNote(blind), /^Chưa thấy/);
  assert.equal(turnNote(seen), 'Đã thấy Garen, gợi ý theo khắc chế.');
  assert.match(turnNote(draft({lane: 'support', enemies: {dragon: 'Jinx'}})), /Jinx/);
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
  assert.equal(scorePick(data, draft({lane: 'baron'}), 'Garen').win, 51.25);
});

test('cấm: 3 tướng có lý do; đã báo tướng thì ưu tiên kẻ khắc chế tướng đó', () => {
  const open = suggestBans(data, draft({lane: 'mid'}));
  assert.equal(open.length, 3);
  for (const b of open) assert.ok(b.reasons.length && b.win > 50, b.name);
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
    const words = wordCount(`${turnNote(d)} ` + all(r).map(p => `${p.name} ${p.reasons.map(x => x.text).join(' ')} ${p.win ?? 'chưa đủ số liệu'}`).join(' '));
    assert.ok(words <= 70, `#${i} ${words} chữ`);
  }
});
