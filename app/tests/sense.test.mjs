// Những câu từng sai khi soát lại các tướng đã làm: nói nhầm vai, chờ nhầm chiêu, giao một chiêu hai việc.
import test from 'node:test';
import assert from 'node:assert/strict';
import {data, draft, randomDraft, randomMatch, seen, stateOf, LANES} from './load.mjs';
import {runMatch, enemyCard} from '../src/match.js';
import {runLive} from '../src/live.js';
import {readTeam} from '../src/team.js';
import {suggestBans, suggestPicks} from '../src/pick.js';

const EVEN = {team: 'even', self: 'even', foe: null, ally: null, away: [], bought: []};
const match = (lane, me, us, them) => { const at = l => Object.fromEntries(LANES.map((x, i) => [x, l[i]]).filter(([, n]) => n)); return {lane, me, allies: at(us), enemies: at(them), bans: []}; };
/** Mọi câu người chơi đọc trước trận. */
const ready = d => seen(d).all.join('\n');
/** Mọi câu của bước Trong trận. */
const live = (d, state) => { const x = runLive(data, runMatch(data, stateOf(d)), {...EVEN, ...state}); return [...x.advice.map(l => l.text), ...x.clash?.lines ?? []]; };
const card = (d, foe) => { const m = runMatch(data, stateOf(d)); return enemyCard(data, m, foe).lines.map(l => l.text).join('\n'); };

test('cách thắng của địch là kế hoạch của đội địch: không dặn người chơi, không gọi đội ta là địch', () => {
  let n = 0;
  for (let i = 0; i < 250; i++) {
    const x = runMatch(data, randomMatch(i)).endings.lose.find(l => l.title === 'Cách thắng của địch');
    if (!x) continue;
    n++; assert.doesNotMatch(x.text, /bạn (?:chỉ|vào|áp sát)|^Đồng đội/, `${i}: ${x.text}`);
    assert.doesNotMatch(x.text.replace(/^Cả đội địch/, ''), /(?<!\p{L})địch(?!\p{L})/u, `${i}: ${x.text}`);
  }
  assert.ok(n > 150, `${n}`);
});
test('lời dặn của đội không bảo đồng đội để người chơi lại một mình', () => {
  for (let i = 0; i < 250; i++) for (const x of runMatch(data, randomMatch(i)).endings.lose) assert.doesNotMatch(x.text, /để bạn lại một mình/, `${i}`);
});

test('đứng vận chiêu theo khống chế của đồng đội: không đánh thức mục tiêu đang ngủ, không đánh mục tiêu đang miễn sát thương', () => {
  const sol = jungle => ready(match('mid', 'Aurelion Sol', ['Garen', jungle, null, 'Jinx', 'Lulu'], ['Ornn', 'Lee Sin', 'Lux', 'Ashe', 'Nami']));
  for (const n of ['Lillia', 'Poppy']) assert.doesNotMatch(sol(n), new RegExp(`ngay khi ${n}`), n);
  assert.doesNotMatch(ready(match('mid', 'Aurelion Sol', ['Garen', 'Vi', null, 'Jinx', 'Bard'], ['Ornn', 'Lee Sin', 'Lux', 'Ashe', 'Nami'])), /ngay khi Bard/);
  assert.match(sol('Amumu'), /Duy trì chiêu 1 ngay khi Amumu khống chế cả nhóm bằng chiêu cuối: lúc đó địch khó ngắt được chiêu/);
  // Trói chân thì vẫn dùng chiêu được: lợi ở chỗ địch không ra khỏi tầm.
  assert.doesNotMatch(sol('Maokai'), /Maokai[^.]*khó ngắt/);
});

test('tướng có chiêu soi bản đồ vẫn được nhắc Mắt Kiểm Soát, và chỉ khi địch có chiêu tàng hình', () => {
  const sneaky = ready(match('dragon', 'Ashe', ['Garen', 'Lee Sin', 'Lux', null, 'Nami'], ['Ornn', 'Evelynn', 'Syndra', 'Twitch', 'Leona']));
  assert.match(sneaky, /Đặt Mắt Kiểm Soát[^.]*Evelynn/); assert.match(sneaky, /dùng chiêu 3 soi/); assert.match(sneaky, /Cắm mắt bụi sông/);
  for (let i = 0; i < 200; i++) {
    const hidden = runMatch(data, randomMatch(i)).phases.flatMap(p => p.lines).filter(r => r.tag === 'Tàng hình').map(r => r.text);
    for (const t of hidden) assert.match(t, /Mắt Kiểm Soát/, `${i}: ${t}`);
  }
});

test('chiêu thoát của Yone là chiêu 3: lượt lướt của chiêu 1 chỉ có khi đủ điều kiện và hồi sau bốn giây', () => {
  for (const [lane, me] of [['mid', 'Ahri'], ['dragon', 'Ashe'], ['jungle', 'Amumu'], ['support', 'Alistar'], ['mid', 'Akshan']]) {
    const us = ['Garen', 'Lee Sin', 'Lux', 'Jinx', 'Nami']; us[LANES.indexOf(lane)] = null;
    const d = match(lane, me, us, ['Malphite', 'Rammus', 'Yone', 'Ashe', 'Leona']), text = [ready(d), ...live(d, {foe: 'Yone'}), ...live(d, {self: 'ahead'})].join('\n');
    assert.doesNotMatch(text, /Yone[^.]*đã dùng chiêu 1|[Cc]hờ Yone dùng chiêu 1|Yone dùng chiêu 1 để thoát/, me);
  }
});
test('địch đang mạnh thì câu dồn chiêu vẫn nhắc chờ địch hết chiêu thoát', () => {
  let n = 0;
  for (const me of ['Aurelion Sol', 'Aurora', 'Ahri']) for (let i = 0; i < 300; i++) {
    const r = randomDraft(i, {full: true}), names = [...Object.values(r.allies), ...Object.values(r.enemies)];
    if (r.lane !== 'mid' || names.includes(me)) continue;
    const d = {...r, me}, t = runMatch(data, stateOf(d)).verdict.title.match(/^Kết liễu (.+)$/)?.[1];
    if (!t || !Object.values(d.enemies).includes(t)) continue;
    const before = live(d), after = live(d, {foe: t}), act = l => new RegExp(`(?:[Dd]ồn chiêu vào|kéo|hoảng sợ|làm choáng|làm mê hoặc) ${t}`).test(l);
    if (!before.some(l => act(l) && new RegExp(`[Kk]hi ${t} đã dùng chiêu`).test(l))) continue;
    n++;
    for (const l of after.filter(act)) assert.match(l, new RegExp(`${t} (?:đã dùng|hết chiêu|dùng chiêu|không có)|khi ${t}`), `${me} ${i}: ${l}`);
  }
  assert.ok(n > 20, `${n}`);
});
test('không nói địch hết chiêu áp sát khi địch còn chiêu lướt khác', () => {
  const ashe = foe => { const d = match('dragon', 'Ashe', ['Garen', 'Lee Sin', 'Lux', null, 'Nami'], [foe, 'Rammus', 'Syndra', 'Jinx', 'Lulu']); return [card(d, foe), ...live(d, {foe})].join('\n'); };
  for (const n of ['Yone', 'Jarvan IV', 'Zed', 'Akali']) assert.doesNotMatch(ashe(n), new RegExp(`${n} không còn chiêu để áp sát`), n);
  assert.match(ashe('Riven'), /Khi Riven đã dùng chiêu 3 và chiêu 1, tiến lên dùng chiêu 2: Riven không còn chiêu để áp sát/);
  for (const n of ['Tryndamere', 'Renekton']) assert.match(ashe(n), new RegExp(`${n} không còn chiêu để áp sát`), n);
});
test('khiên chặn khống chế: chỉ phải chờ khi khống chế của mình đáng kể, kể cả chiêu kéo giữ mục tiêu lại', () => {
  const d = (me, foe) => match('mid', me, ['Garen', 'Lee Sin', null, 'Jinx', 'Nami'], ['Ornn', 'Rammus', foe, 'Ashe', 'Lulu']);
  // Chiêu 1 của Aatrox hất tung rất ngắn, mất khống chế vẫn đủ sát thương.
  const aatrox = foe => match('baron', 'Aatrox', [null, 'Lee Sin', 'Lux', 'Jinx', 'Nami'], [foe, 'Rammus', 'Syndra', 'Ashe', 'Lulu']);
  for (const foe of ['Morgana', 'Ambessa']) assert.doesNotMatch([ready(aatrox(foe)), card(aatrox(foe), foe)].join('\n'), new RegExp(`Chờ ${foe} dùng chiêu \\d rồi mới dùng chiêu 1`), foe);
  assert.match(card(aatrox('Sivir'), 'Sivir'), /Chờ Sivir dùng chiêu 3/);
  const sol = [ready(d('Aurelion Sol', 'Morgana')), card(d('Aurelion Sol', 'Morgana'), 'Morgana')].join('\n');
  assert.match(card(d('Aurelion Sol', 'Morgana'), 'Morgana'), /Chờ Morgana dùng chiêu 3/); assert.doesNotMatch(sol, /Morgana không có chiêu thoát: dùng chiêu 3/);
});
test('chiêu vận lâu: không chờ chiêu hồi lại trước khi mình vận xong, và đứng ngoài tầm chiêu cuối ngắn hơn tầm của mình', () => {
  const sol = foe => { const d = match('mid', 'Aurelion Sol', ['Garen', 'Lee Sin', null, 'Jinx', 'Nami'], ['Ornn', 'Rammus', foe, 'Ashe', 'Lulu']); return [ready(d), card(d, foe)].join('\n'); };
  for (const n of ['Yasuo', 'Yone', "K'Santé"]) assert.doesNotMatch(sol(n), new RegExp(`[Cc]hờ ${n} dùng chiêu 1 rồi mới duy trì`), n);
  assert.match(sol('Tristana'), /ngoài tầm chiêu cuối của Tristana/); assert.doesNotMatch(sol('Tristana'), /chỉ duy trì chiêu 1 khi Tristana đã dùng chiêu cuối/);
});
test('Yuumi bám vào đồng đội thì không chọn làm mục tiêu được: không dặn kéo hay né Yuumi', () => {
  for (const me of ['Aurelion Sol', 'Aurora', 'Ahri']) {
    const text = card(match('mid', me, ['Garen', 'Lee Sin', null, 'Jinx', 'Nami'], ['Ornn', 'Rammus', 'Lux', 'Ashe', 'Yuumi']), 'Yuumi');
    assert.match(text, /bám/, me); assert.doesNotMatch(text, /dùng chiêu \d (?:kéo|của bạn|lên|để né)|[Dd]ùng chiêu \d để né/, `${me}: ${text}`);
  }
});
test('bẫy đặt sẵn không phải chiêu để né bằng chiêu lướt rồi phản công', () => {
  for (const [lane, me, foe] of [['dragon', 'Ashe', 'Caitlyn'], ['mid', 'Aurora', 'Caitlyn'], ['mid', 'Ahri', 'Caitlyn']]) {
    const us = ['Garen', 'Lee Sin', 'Lux', 'Jhin', 'Nami']; us[LANES.indexOf(lane)] = null;
    const d = match(lane, me, us, ['Ornn', 'Rammus', 'Syndra', foe, 'Lulu']);
    assert.doesNotMatch([card(d, foe), ...live(d, {foe})].join('\n'), new RegExp(`né chiêu 2 của ${foe}|khi ${foe} đã dùng chiêu 2`), `${me} ${foe}`);
  }
});
