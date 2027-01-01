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
const built = new WeakMap(), matchOf = d => built.get(d) ?? built.set(d, runMatch(data, stateOf(d))).get(d);
/** Mọi câu của bước Trong trận. */
const live = (d, state) => { const x = runLive(data, matchOf(d), {...EVEN, ...state}); return [...x.advice.map(l => l.text), ...x.clash?.lines ?? []]; };
const card = (d, foe) => { const m = runMatch(data, stateOf(d)); return enemyCard(data, m, foe).lines.map(l => l.text).join('\n'); };

/** `count` đội hình ngẫu nhiên đầy đủ có `me` ở `lane`, mỗi lần chạy giống nhau. */
const drafts = (me, lane, count) => { const out = []; for (let i = 0; out.length < count && i < 2000; i++) { const r = randomDraft(i, {full: true}); if (r.lane === lane && ![...Object.values(r.allies), ...Object.values(r.enemies)].includes(me)) out.push({...r, me, id: `${me} ${i}`}); } return out; };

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
  for (const me of ['Aurelion Sol', 'Aurora', 'Ahri']) for (const d of drafts(me, 'mid', 30)) {
    const t = matchOf(d).verdict.title.match(/^Kết liễu (.+)$/)?.[1];
    if (!t || !Object.values(d.enemies).includes(t)) continue;
    const before = live(d), after = live(d, {foe: t}), act = l => new RegExp(`(?:[Dd]ồn chiêu vào|kéo|hoảng sợ|làm choáng|làm mê hoặc) ${t}`).test(l);
    if (!before.some(l => act(l) && new RegExp(`[Kk]hi ${t} đã dùng chiêu`).test(l))) continue;
    n++;
    for (const l of after.filter(act)) assert.match(l, new RegExp(`${t} (?:đã dùng|hết chiêu|dùng chiêu|không có)|khi ${t}`), `${d.id}: ${l}`);
  }
  assert.ok(n > 5, `${n}`);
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

test('chiêu tự giải khống chế của hỗ trợ: nói rõ là tự giải, không đặt làm cách bảo vệ đồng đội', () => {
  for (const them of [['Ornn', 'Rammus', 'Syndra', 'Ashe', 'Nautilus'], ['Malphite', 'Amumu', 'Annie', 'Jhin', 'Leona']]) {
    const d = match('support', 'Alistar', ['Garen', 'Lee Sin', 'Lux', 'Graves', null], them), text = [ready(d), ...live(d), ...live(d, {foe: them[4]})].join('\n');
    for (const l of text.split('\n').filter(l => /giữ chiêu cuối/i.test(l))) assert.match(l, /tự giải/, l);
    assert.doesNotMatch(text, /Đứng cạnh Graves, giữ chiêu cuối/);
  }
});
/** Chiêu của mình được giữ cho việc gì: mỗi chiêu chỉ một việc với một chiêu của địch. */
const jobsOf = lines => { const out = {}; for (const l of lines) for (const [, key, a, who] of l.matchAll(/(?:[Gg]iữ|[Dd]ành|[Dd]ùng) (chiêu (?:\d|cuối))(?: của bạn)? (?:để |khi [^.]*? )?(?:ngắt|chặn|tự giải|giải|né) (chiêu (?:\d|cuối)) của ([^.,:]+)/gu)) (out[key] ??= new Set()).add(`${a} của ${who.trim()}`); for (const l of lines) for (const [, key, a, who] of l.matchAll(/Dùng (chiêu (?:\d|cuối))(?: của bạn)? khi (chiêu (?:\d|cuối)) của ([^.,:]+?) sắp trúng bạn/gu)) (out[key] ??= new Set()).add(`${a} của ${who}`); return out; };
test('trong trận: một chiêu không được giữ cho hai chiêu khác nhau của địch', () => {
  const bad = []; let n = 0;
  for (const [me, lane] of [['Ambessa', 'baron'], ['Alistar', 'support'], ['Amumu', 'jungle'], ['Aurora', 'mid'], ['Ahri', 'mid']]) for (const d of drafts(me, lane, 20)) {
    for (const foe of Object.values(d.enemies)) { n++; const lines = live(d, {foe}); for (const [key, set] of Object.entries(jobsOf(lines))) if (set.size > 1) bad.push(`${d.id} ${foe}: ${key} → ${[...set].join(' | ')}`); }
  }
  assert.ok(n > 200); assert.deepEqual(bad.slice(0, 8), [], `${bad.length}/${n}`);
});
test('người mở giao tranh không giữ chính chiêu mở giao tranh để đỡ người khác', () => {
  let n = 0;
  for (const d of drafts('Alistar', 'support', 30)) {
    for (const foe of Object.values(d.enemies)) {
      const lines = live(d, {foe}), open = lines.find(l => /^Mở giao tranh khi/.test(l)), prey = open?.match(/áp sát ([^,.]+?) rồi nối|áp sát ([^,.]+?),/)?.slice(1).find(Boolean);
      if (!open) continue;
      n++; assert.ok(!lines.some(l => new RegExp(`^Khi ${foe} áp sát .+ dùng chiêu 1`).test(l)), `${d.id} ${foe}: ${lines.join(' / ')}`);
      if (prey) assert.ok(!lines.some(l => new RegExp(`quay lại giữ .+: ${prey} tới được`).test(l)), `${d.id} ${foe}: ${lines.join(' / ')}`);
    }
  }
  assert.ok(n > 30, `${n}`);
});
test('đang mạnh: câu đi bắt không ngược với câu giao tranh ngay dưới', () => {
  const bad = []; let n = 0;
  for (const [me, lane] of [['Akshan', 'mid'], ['Annie', 'mid'], ['Ashe', 'dragon'], ['Amumu', 'jungle']]) for (const d of drafts(me, lane, 30)) {
    const lines = live(d, {self: 'ahead'}), hunt = lines.find(l => /^Chủ động bắt /.test(l)), t = hunt?.match(/^Chủ động bắt (.+?)(?: khi|:)/)?.[1];
    if (!t) continue;
    n++;
    const far = lines.find(l => l.includes(`của ${t} tới khi chiêu này đã dùng`))?.match(/Đứng ngoài tầm (chiêu \S+)/)?.[1];
    if (far && !new RegExp(`${t} đã dùng [^:]*${far}`).test(hunt)) bad.push(`${d.id}: ${hunt} / ngoài tầm ${far}`);
    if (lines.some(l => new RegExp(`giữ chiêu cuối để làm choáng [^.]*${t}`).test(l)) && /chiêu cuối/.test(hunt)) bad.push(`${d.id}: ${hunt} / giữ chiêu cuối`);
  }
  assert.ok(n > 60, `${n}`); assert.deepEqual(bad.slice(0, 6), [], `${bad.length}/${n}`);
});
test('Annie: chiêu cuối đã dùng để tấn công thì không dặn giữ để tự vệ, và khống chế tức thì không phải chờ chiêu thoát', () => {
  for (const d of drafts('Annie', 'mid', 40)) {
    const text = ready(d), more = [...live(d), ...live(d, {self: 'ahead'})].join('\n');
    if (/(?:dùng|bằng) chiêu cuối[^.]*(?:làm choáng|rồi dồn)|làm choáng bằng chiêu cuối/.test(text)) assert.doesNotMatch(text, /giữ chiêu cuối để tự vệ/, d.id);
    assert.doesNotMatch(`${text}\n${more}`, /khi .+ đã dùng chiêu \S+ thì làm choáng bằng chiêu cuối/, d.id);
    const [, alone] = more.match(/ngay khi (\S+(?: \S+)?) đứng gần nhau/) ?? []; assert.ok(!alone || / và /.test(alone), `${d.id}: ${alone}`);
  }
});
test('đội không có tướng đỡ đòn: không dặn vừa áp sát vừa không vào trước; hơn hẳn người thì không dặn lùi', () => {
  for (let i = 0; i < 120; i++) { const r = randomDraft(i, {full: true}), x = seen(r); assert.ok(!x.all.some(l => /không vào trước, chỉ dọn mục tiêu/.test(l)), `${i}`); }
  const d = match('mid', 'Annie', ['Akali', 'Evelynn', null, 'Jinx', 'Nami'], ['Garen', 'Rammus', 'Lux', 'Ashe', 'Lulu']);
  assert.match(live(d).join('\n'), /không có tướng đỡ đòn/); assert.doesNotMatch(live(d, {away: ['Garen', 'Rammus']}).join('\n'), /lùi lại khi địch tiến lên/);
});
