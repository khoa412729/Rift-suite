// Những câu từng sai khi soát lại các tướng đã làm: nói nhầm vai, chờ nhầm chiêu, giao một chiêu hai việc.
import test from 'node:test';
import assert from 'node:assert/strict';
import {data, draft, randomDraft, randomMatch, seen, stateOf, LANES} from './load.mjs';
import {runMatch, enemyCard} from '../src/match.js';
import {runLive} from '../src/live.js';
import {readTeam} from '../src/team.js';
import {suggestBans, suggestPicks, versus} from '../src/pick.js';
import {rhythm} from '../src/lab.js';
import {speak as speakOf} from '../src/speak.js';
import {coreOf} from '../src/tell.js';
import {laneReason, raidLine} from '../src/lane.js';
import {clashPlan, diversOf, fleeOf} from '../../lab/clash.js';
import {makePlan, makePlay, whenFed} from '../src/play.js';
import {lanesOf} from '../src/base.js';
import {riverThreats} from '../../lab/epic.js';
import {meet, against} from '../../lab/meet.js';
import {pair} from '../../lab/pair.js';
import {trouble} from '../../lab/fight.js';
import {combos} from '../src/why.js';
import {exits} from '../../lab/lane.js';
import {kitOf} from '../../lab/unit.js';
import {isThin} from '../../lab/fight.js';
import {measure} from '../../lab/measure.js';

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

test('tướng có chiêu thường để lướt đi thì không được ghi là không có chiêu cơ động', () => {
  const bad = Object.entries(data.champions).filter(([n, c]) => c.tags.includes('immobile') && kitOf(coreOf(data), n).some(({key, f}) => key !== 'P' && key !== 'R' && exits(f) && ['dash', 'blink'].some(k => f.has.has(k)))).map(([n]) => n);
  assert.deepEqual(bad, []);
});
test('bắn chiêu cuối từ xa ở cấp 5: mục tiêu còn chiêu cuối để né thì chờ chiêu đó', () => {
  const t = ready(match('dragon', 'Ashe', ['Garen', 'Lee Sin', 'Ahri', null, 'Nami'], ['Shen', 'Vi', 'Annie', 'Xayah', 'Yuumi']));
  assert.match(t, /Từ cấp 5, bắn chiêu cuối làm choáng Xayah khi Xayah đã dùng chiêu cuối/);
});
test('đối thủ chặn được chiêu lướt: không dùng chính chiêu lướt đó để mở đầu lúc rừng nhà tới gank', () => {
  const t = ready(match('mid', 'Aurora', ['Garen', 'Lee Sin', null, 'Jinx', 'Nami'], ['Shen', 'Vi', 'Taliyah', 'Xayah', 'Lulu'])), call = t.split('\n').find(l => /Lee Sin gank/.test(l));
  assert.match(call, /khi Taliyah đã dùng chiêu 3/); assert.doesNotMatch(t, /gank sớm: bạn dùng chiêu 3 trước/);
});
test('chiêu lướt phải trúng địch cũng bị chiêu chặn lướt khắc, và đi rừng thì không có lính chắn', () => {
  assert.match(card(match('jungle', 'Amumu', ['Garen', null, 'Lux', 'Jinx', 'Nami'], ['Ornn', 'Poppy', 'Ahri', 'Samira', 'Lulu']), 'Poppy'), /Không dùng chiêu 1 khi Poppy còn chiêu 2|Chiêu 1 của bạn bị chiêu 2 của Poppy chặn/);
  const d = match('jungle', 'Amumu', ['Garen', null, 'Lux', 'Jinx', 'Nami'], ['Ornn', 'Volibear', 'Ahri', 'Samira', 'Lulu']), early = matchOf(d).phases.find(p => p.id === 'early').lines.map(l => l.text ?? l).join('\n');
  assert.doesNotMatch(early, /lính chắn/);
});
test('chiêu cuối bắn từ xa bị tường chắn đạn cản thì nói tới tường đó', () => {
  const line = ready(match('mid', 'Akshan', ['Garen', 'Lee Sin', null, 'Jinx', 'Nami'], ['Shen', 'Vi', 'Yasuo', 'Xayah', 'Lulu'])).split('\n').find(l => /ùng chiêu cuối (?:của bạn )?kết liễu/.test(l));
  assert.match(line, /Yasuo/);
});
test('chiêu trúng người xa nhất: lúc nào cũng nói mục tiêu phải đứng xa nhất, kể cả khi còn phải chờ chiêu thoát', () => {
  const d = match('baron', 'Ambessa', [null, 'Lee Sin', 'Ahri', 'Jinx', 'Nami'], ['Shen', 'Vi', 'Lux', 'Ezreal', 'Lulu']);
  assert.match(ready(d), /xa nhất/); assert.match(live(d, {self: 'ahead'}).join('\n'), /xa nhất/);
});
test('chiêu cuối có hai lượt, lượt sau mạnh hơn khi mục tiêu ít máu: phần giao tranh có nhắc', () => {
  assert.match(seen(match('mid', 'Akali', ['Garen', 'Lee Sin', null, 'Jinx', 'Nami'], ['Ornn', 'Vi', 'Lux', 'Ashe', 'Sona'])).fight.join('\n'), /lượt chiêu cuối thứ hai để kết liễu/);
});
test('Kalista địch chỉ cứu được người đi cùng đường', () => {
  const at = mid => live(match('mid', 'Ahri', ['Garen', 'Lee Sin', null, 'Jinx', 'Nami'], [mid, 'Vi', 'Ornn', 'Kalista', 'Nautilus']), {foe: mid}).join('\n');
  assert.doesNotMatch(at('Kayle'), /chiêu cuối của Kalista giữ mạng/);
});
test('hang hẹp: chỉ tính chiêu cuối khống chế thật, chiêu mạnh nhất đứng trước', () => {
  assert.deepEqual(riverThreats(coreOf(data), ['Thresh', 'Teemo', 'Amumu']).caught, ['Amumu', 'Thresh']);
});
test('chỉ nói khó đẩy lính khi đối thủ thật sự dọn lính nhanh hơn', () => {
  for (const me of ['Ahri', 'Aurora', 'Annie']) for (const d of drafts(me, 'mid', 30)) { const l = ready(d).split('\n').find(l => /^Khó đẩy lính trước/.test(l)); if (l) assert.ok(rhythm(data, d.enemies.mid).push > rhythm(data, me).push, `${d.id} ${d.enemies.mid}: ${l}`); }
});
test('tướng mạnh về cuối trận mà lúc này đã mạnh thì không dặn gây áp lực từ đầu trận', () => {
  for (const foe of ['Kayle', 'Nasus']) for (const me of ['Ahri', 'Amumu']) {
    const d = match(me === 'Ahri' ? 'mid' : 'jungle', me, ['Garen', me === 'Ahri' ? 'Lee Sin' : null, me === 'Ahri' ? null : 'Lux', 'Jinx', 'Nami'], [foe, 'Vi', 'Orianna', 'Ashe', 'Lulu']), x = runLive(data, matchOf(d), {...EVEN, foe}).advice.filter(a => a.tag?.includes(foe));
    assert.ok(x.length); for (const a of x) assert.doesNotMatch(a.text, /đầu trận|áp lực sớm|kéo dài/, `${me} ${foe}: ${a.text}`);
  }
});
test('chỉ gọi là mối đe dọa lớn nhất khi đúng là người đó', () => {
  for (const me of ['Ahri', 'Annie', 'Akali']) for (const d of drafts(me, 'mid', 20)) { const m = matchOf(d); for (const e of m.endings.lose) if (/^Mối đe dọa lớn nhất/.test(e.title)) assert.ok(e.title.endsWith(m.plan.threats[0].name), `${d.id}: ${e.title}`); }
});
test('địch ai cũng có chiêu thoát: Aatrox ưu tiên lúc địch đã lướt, không phải chỉ dùng chiêu 1 lúc đó', () => {
  for (const d of drafts('Aatrox', 'baron', 30)) assert.doesNotMatch(ready(d), /chỉ dùng chiêu 1 khi địch đã lướt/, d.id);
});
test('ngắt một chiêu cuối chỉ giao cho một chiêu của mình', () => {
  const bad = [];
  for (const [me, lane] of [['Amumu', 'jungle'], ['Alistar', 'support'], ['Annie', 'mid'], ['Ashe', 'dragon']]) for (const d of drafts(me, lane, 30)) {
    const by = {}; for (const [, x, who] of ready(d).matchAll(/[Gg]iữ (?:lượt )?(chiêu (?:\d|cuối))(?: thứ hai)? để ngắt chiêu cuối của ([^.,:\n]+)/gu)) (by[who] ??= new Set()).add(x);
    for (const [who, l] of Object.entries(by)) if (l.size > 1) bad.push(`${d.id} ${who}: ${[...l].join(' và ')}`);
  }
  assert.deepEqual(bad, []);
});
test('tên chiêu của mình cần để cứu đồng đội ghi rõ là của bạn', () => {
  for (const d of drafts('Alistar', 'support', 40)) assert.doesNotMatch(ready(d), /cần chiêu \d để thoát/, d.id);
});
test('khống chế có hai lượt: gặp chiêu thoát thì để dành lượt sau, không phải chờ rồi mới dùng lượt đầu', () => {
  for (const foe of ['Lee Sin', 'Graves', 'Kindred']) { const t = card(match('jungle', 'Amumu', ['Garen', null, 'Lux', 'Jinx', 'Nami'], ['Ornn', foe, 'Ahri', 'Ashe', 'Lulu']), foe); assert.doesNotMatch(t, new RegExp(`Chờ ${foe} dùng chiêu \\d rồi mới dùng chiêu 1: chiêu này giúp`), t); }
});
test('lượt thứ hai của chiêu viết đúng thứ tự khi trùng tên chiêu của địch', () => {
  const t = live(match('jungle', 'Amumu', ['Garen', null, 'Lux', 'Jinx', 'Nami'], ['Ornn', 'Vi', 'Ahri', 'Ashe', 'Lulu']), {foe: 'Vi'}).join('\n');
  assert.doesNotMatch(t, /của bạn thứ hai/); assert.match(t, /lượt chiêu 1 thứ hai của bạn/);
});
test('Ambessa: câu mở giao tranh giữ lời dặn chờ chiêu thoát của mục tiêu', () => {
  let n = 0;
  for (const d of drafts('Ambessa', 'baron', 40)) { const p = clashPlan(coreOf(data), d), [first] = seen(d).fight; if (!p?.flee || p.near || !p.pierce || p.go?.key !== p.pin?.key) continue; n++; assert.match(seen(d).fight.join('\n'), new RegExp(`${p.target} (?:đã )?dùng chiêu`), `${d.id}: ${first}`); assert.match(seen(d).fight.join('\n'), /xa nhất/, d.id); }
  assert.ok(n > 5, `${n}`);
});
test('đang mạnh mà việc là đứng cạnh giữ đồng đội: không dặn lao vào chính người sẽ tự áp sát', () => {
  let n = 0;
  for (const d of drafts('Alistar', 'support', 40)) { const lines = live(d, {self: 'ahead'}), stay = lines.find(l => /^Đứng cạnh /.test(l)), hunt = lines.find(l => /^(?:Cùng đồng đội bắt|Bắt|Chủ động bắt) /.test(l)); if (!stay || !hunt) continue; n++; const t = hunt.match(/bắt (.+?)(?: khi|:)/i)[1]; assert.doesNotMatch(stay, new RegExp(`(?:tung|choáng|chân) [^.]*${t}[^.]* khi áp sát`), `${d.id}: ${hunt} / ${stay}`); }
});
test('bạn và một tướng địch cùng mạnh: cách bắt người đó chỉ nói một lần', () => {
  let n = 0;
  for (const d of drafts('Alistar', 'support', 30)) for (const foe of Object.values(d.enemies)) {
    const lines = live(d, {self: 'ahead', foe}), hunt = lines.filter(l => l.startsWith(`Cùng đồng đội bắt ${foe}`) || l.startsWith(`Chỉ bắt ${foe} cùng đồng đội`));
    if (hunt.length) n++; assert.ok(hunt.length < 2, `${d.id} ${foe}: ${hunt.join(' / ')}`);
  }
  assert.ok(n > 5, `${n}`);
});
test('tướng mỏng đánh xa chỉ có một chiêu thoát: ba người áp sát được thì vẫn phải cảnh báo, hai người thì chiêu đó đủ', () => {
  const sol = foes => matchOf(match('mid', 'Aurelion Sol', ['Ornn', 'Vi', null, 'Jinx', 'Lulu'], foes)).plan.worry;
  assert.match(sol(["Kha'Zix", 'Lee Sin', 'Katarina', "Kai'Sa", 'Nami'])?.problem ?? '', /đều áp sát được bạn/);
  assert.equal(sol(['Garen', 'Nocturne', 'Diana', 'Jhin', 'Nami']), null);
});
test('đánh gần hay đánh xa tính theo tầm đánh, không suy từ việc thiếu chiêu cơ động: tướng đánh xa được cảnh báo về người áp sát', () => {
  const watch = (us, them) => makePlay(data, match('mid', 'Aurelion Sol', us, them)).watch;
  assert.match(watch(['Kayle', 'Olaf', null, 'Vayne', 'Milio'], ['Mordekaiser', 'Jarvan IV', 'Norra', 'Seraphine', 'Poppy']), /^Jarvan IV/);
  assert.match(watch(['Shen', 'Nasus', null, 'Corki', 'Galio'], ['Olaf', 'Vi', 'Annie', 'Varus', 'Karma']), /^Vi /);
});
test('lý do hạ một tướng mỏng: còn chiêu để thoát thì nêu chiêu đó', () => {
  const bad = [];
  for (const d of drafts('Annie', 'mid', 12)) for (const t of matchOf(d).targets) if (t.why === 'Mỏng, gây nhiều sát thương.' && fleeOf(coreOf(data), t.name)) bad.push(t.name);
  assert.deepEqual([...new Set(bad)], []);
});
test('Bard mở lối tắt sang đường giữa: luôn nói vì sao, không có lý do thì bỏ câu đó', () => {
  let n = 0;
  for (const d of [match('support', 'Bard', ['Olaf', 'Maokai', 'Orianna', "Kog'Maw", null], ['Kennen', 'Poppy', 'Mel', "Kai'Sa", 'Ornn']), ...drafts('Bard', 'support', 40)]) for (const l of seen(d).all.filter(x => /lối tắt sang/.test(x))) { n++; assert.match(l, /: [^.]{8,}\.$/, `${d.id}: ${l}`); }
  assert.ok(n > 10, `${n}`);
});
test('chiêu 1 của Bard chỉ làm choáng khi trúng tiếp mục tiêu thứ hai: đứng ngay sau lính là tự rơi vào thế đó', () => {
  for (const [lane, me] of [['dragon', 'Ashe'], ['support', 'Alistar']]) {
    const t = ready(match(lane, me, lane === 'dragon' ? ['Ornn', 'Vi', 'Orianna', null, 'Lulu'] : ['Ornn', 'Vi', 'Orianna', 'Jinx', null], ['Garen', 'Lee Sin', 'Annie', 'Jhin', 'Bard']));
    assert.doesNotMatch(t, /[Đđ]ứng sau (?:lính|\p{Lu}[^.]*) để không trúng chiêu 1 của Bard/u, me);
  }
  assert.match(ready(match('dragon', 'Ashe', ['Ornn', 'Vi', 'Orianna', null, 'Lulu'], ['Garen', 'Lee Sin', 'Annie', 'Jhin', 'Bard'])), /Không đứng gần tường hoặc ngay sau lính khi Bard còn chiêu 1/);
});
test('chiêu đẩy vào tường mới choáng (Vayne, Poppy): dặn tránh tường, không dặn né', () => {
  for (const [lane, us, them, who] of [['dragon', ['Ornn', 'Vi', 'Orianna', null, 'Lulu'], ['Garen', 'Lee Sin', 'Annie', 'Vayne', 'Soraka'], 'Vayne'], ['baron', [null, 'Vi', 'Orianna', 'Jinx', 'Lulu'], ['Poppy', 'Lee Sin', 'Annie', 'Jhin', 'Soraka'], 'Poppy']]) {
    const d = match(lane, lane === 'baron' ? 'Aatrox' : 'Ashe', us, them), t = `${ready(d)}\n${card(d, who)}`;
    assert.match(t, new RegExp(`[Kk]hông đứng gần tường[^.]*${who}`), t);
  }
});
test('ngưng đọng thì không ai nhận sát thương: không câu nào bảo dồn chiêu vào người đang ngưng đọng', () => {
  const bad = [];
  const look = (d, l) => { for (const x of l) if (/ngưng đọng/.test(x) && /(?:rồi|và) dồn|nối tiếp|để [^.]*dồn sát thương/.test(x)) bad.push(`${d.id}: ${x}`); };
  for (const d of drafts('Bard', 'support', 40)) { look(d, seen(d).all); for (const state of [{self: 'ahead'}, {self: 'behind'}, {foe: Object.values(d.enemies)[1]}]) look(d, live(d, state)); }
  for (const [me, lane] of [['Ashe', 'dragon'], ['Annie', 'mid'], ['Amumu', 'jungle']]) for (const d of drafts(me, lane, 12)) { const x = {...d, allies: {...d.allies, support: 'Bard'}}; if (![...Object.values(d.allies), ...Object.values(d.enemies)].includes('Bard')) look(x, seen(x).all); }
  assert.deepEqual(bad, []);
});
test('đi đường mà cần chiêu cuối thì nói rõ từ cấp 5', () => {
  const bad = [];
  for (const [me, lane] of [['Bard', 'support'], ['Alistar', 'support'], ['Ashe', 'dragon']]) for (const d of drafts(me, lane, 30)) for (const l of seen(d).early) if (/đặt bẫy|trói ngay|nối tiếp/.test(l) && /chiêu cuối/.test(l) && !/cấp 5|gank/.test(l)) bad.push(`${d.id}: ${l}`);
  assert.deepEqual(bad, []);
});
test('làm choáng cả hai sau khi ngưng đọng: phải thẳng hàng, đứng gần nhau chưa đủ', () => {
  const t = ready(match('support', 'Bard', ['Ornn', 'Vi', 'Orianna', 'Jinx'], ['Garen', 'Amumu', 'Annie', 'Ashe', 'Soraka']));
  assert.match(t, /vừa tan, dùng chiêu 1 lúc [^.]* thẳng hàng để làm choáng cả hai/); assert.doesNotMatch(t, /dùng chiêu 1 lúc [^.]*gần nhau/);
});
test('chiêu đã dành cho người áp sát thì không bảo dùng lên tướng khác', () => {
  const bad = [], use = /(?<!(?:đã|vừa|khi [^.,:]{1,16}) )dùng chiêu 1(?! của)/iu, d = match('support', 'Bard', ['Ornn', 'Vi', 'Orianna', 'Jinx'], ['Garen', 'Lee Sin', 'Katarina', 'Ashe', 'Soraka']);
  let met = 0;
  for (const x of [d, ...drafts('Bard', 'support', 60)]) for (const foe of Object.values(x.enemies)) {
    const r = runLive(data, matchOf(x), {...EVEN, foe}), to = (r.clash?.lines ?? []).map(l => l.match(/Dùng chiêu 1 làm chậm (.+?) khi áp sát/)?.[1]).find(Boolean);
    if (!to || to === foe) continue;
    for (const l of r.advice.filter(l => l.about === foe)) { met++; if (use.test(l.text) && !l.text.includes(to)) bad.push(`${Object.values(x.enemies)} | ${foe}: ${l.text}`); }
  }
  assert.ok(met > 20, `${met}`); assert.deepEqual(bad.slice(0, 6), []);
});
const PULL = /(?:dùng chiêu 1 kéo|kéo trúng|^Kéo|[.:] Kéo)/iu;
test('người không nên kéo về giữa đội mình thì không câu nào bảo kéo', () => {
  const bad = []; let met = 0;
  // Trận viết sẵn: người không nên kéo lại là người mỏng duy nhất kéo được.
  for (const d of [match('support', 'Blitzcrank', ['Teemo', 'Kindred', 'Ziggs', 'Jinx'], ['Garen', 'Lee Sin', 'Kennen', 'Dr. Mundo', 'Yuumi']), ...drafts('Blitzcrank', 'support', 60)]) {
    const p = clashPlan(coreOf(data), d), foe = p?.reel?.lure?.who; if (!foe) continue; met++;
    for (const l of [...seen(d).all, ...live(d, {foe}), ...live(d, {self: 'ahead', foe}), ...card(d, foe).split('\n')]) if (PULL.test(l) && new RegExp(`(?<!không )kéo ${foe}|Bắt ${foe}.*kéo`, 'iu').test(l)) bad.push(`${foe}: ${l}`);
  }
  assert.ok(met > 8, `${met}`); assert.deepEqual([...new Set(bad)].slice(0, 6), []);
});
test('đi đường: khống chế tầm gần đã để dành cho người lao vào thì không nối sau chiêu móc nữa', () => {
  const bad = []; let met = 0;
  for (const d of [...drafts('Blitzcrank', 'support', 60), ...['Leona', 'Pyke', 'Rakan', 'Alistar'].map(n => match('support', 'Blitzcrank', ['Ornn', 'Vi', 'Ahri', 'Seraphine'], ['Garen', 'Lee Sin', 'Orianna', 'Ashe', n]))]) {
    const l = makePlay(data, d, runMatch(data, stateOf(d)).loadout.spells).phases?.[0]?.lines ?? seen(d).early; if (!l.some(x => /giữ chiêu 3/.test(x))) continue; met++;
    for (const x of l) if (/nối chiêu 3|ngay bằng chiêu 3/.test(x)) bad.push(x);
  }
  assert.ok(met > 5, `${met}`); assert.deepEqual(bad.slice(0, 6), []);
});
test('đã dặn chờ chiêu nào trước khi kéo thì phần giao tranh không bảo kéo ngay', () => {
  const t = seen(match('support', 'Blitzcrank', ['Ornn', 'Vi', 'Ahri', 'Jinx'], ['Garen', 'Lee Sin', 'Orianna', 'Samira', 'Nami'])).all;
  assert.ok(t.some(l => /Chờ Samira dùng chiêu 2/.test(l))); assert.ok(!t.some(l => /kéo Samira khi Samira tiến lên/.test(l)), t.filter(l => /Samira/.test(l)).join('\n'));
});
test('giao tranh: khống chế tầm gần đang giữ cho người áp sát thì phần phối hợp không bảo nối sau chiêu móc', () => {
  const bad = []; let met = 0;
  for (const d of drafts('Blitzcrank', 'support', 80)) {
    const p = clashPlan(coreOf(data), d); if (p?.job !== 'guard') continue;
    const m = matchOf(d), l = [...m.team.pairs.map(x => x.text), ...m.plan.phases.find(x => /[Gg]iao tranh/.test(x.title ?? x.name ?? ''))?.lines ?? []], on = p.divers.length > 0; met++;
    for (const x of l) if (on && /nối chiêu 3|nối E(?![\p{L}])/u.test(x)) bad.push(x);
    if (!on && seen(d).all.some(x => /chiêu 3 nối tiếp chiêu cuối của/.test(x))) bad.push(`${d.id}: chiêu 3 vừa nối sau khi kéo vừa nối chiêu cuối của đồng đội`);
  }
  assert.ok(met > 20, `${met}`); assert.deepEqual([...new Set(bad)].slice(0, 6), []);
});
test('khống chế chính đã để dành để ngắt một chiêu thì lời dặn giữ chiêu đó phải hiện ra, kể cả khi chiêu cuối của mình và câu né cũng cần chỗ', () => {
  const kata = match('mid', 'Brand', ['Ornn', 'Vi', null, 'Jinx', 'Soraka'], ['Garen', 'Lee Sin', 'Katarina', 'Ashe', 'Nami']);
  assert.match(seen(kata).fight.join(' '), /Giữ chiêu 3 và chiêu 1 để ngắt chiêu cuối của Katarina/); assert.match(seen(kata).fight.join(' '), /dùng chiêu 2 rồi chiêu cuối của bạn/);
  const bad = []; let met = 0;
  for (const me of ['Brand', 'Lux', 'Syndra', 'Ahri', 'Orianna', 'Veigar', 'Zoe']) for (const d of drafts(me, 'mid', 40)) {
    const p = clashPlan(coreOf(data), d); if (p?.job !== 'cast' || !p.halt || p.halt.by !== p.pin?.key) continue; met++;
    const {who, key} = p.halt, name = key === 'R' ? 'chiêu cuối' : `chiêu ${'QWE'.indexOf(key) + 1}`;
    if (!seen(d).all.some(l => l.includes(`ngắt ${name} của ${who}`) || l.includes(`${name} của ${who}`) && /ngắt/.test(l))) bad.push(`${me} ‖ ${who} ${key} ‖ ${seen(d).fight.join(' ')}`);
  }
  assert.ok(met > 15, `${met}`); assert.deepEqual(bad.slice(0, 4), []);
});
test('khống chế chính đã có việc trong giao tranh thì lời dặn về chỗ khó của lựa chọn không bảo giữ chính chiêu đó để tự vệ', () => {
  const bad = []; let met = 0;
  for (const me of ['Brand', 'Lux']) for (const d of drafts(me, 'mid', 80)) {
    const {all, fight} = seen(d), save = all.find(l => /giữ [^.,]+ để tự vệ/.test(l)); if (!all.some(l => /đều áp sát được bạn/.test(l))) continue; met++;
    const keys = save?.match(/giữ ([^.,]+) để tự vệ/)[1].match(/chiêu \d|chiêu cuối/g) ?? [];
    for (const l of fight) if (!/khi (áp sát|.+ áp sát)/.test(l) && /làm choáng|giữ chân|để ngắt/.test(l) && keys.some(k => l.includes(k))) bad.push(`${me}: ${save} ‖ ${l}`);
  }
  assert.ok(met > 15, `${met}`); assert.deepEqual(bad.slice(0, 4), []);
});
test('hỗ trợ có chiêu nhảy về đồng đội và khiên chắn đạn: thẻ từng tướng địch nói đúng việc mà giao tranh đã giao cho chiêu đó', () => {
  const bad = []; let jumps = 0, blocks = 0;
  for (const d of drafts('Braum', 'support', 40)) {
    const p = clashPlan(coreOf(data), d), m = runMatch(data, stateOf(d)), card = n => enemyCard(data, m, n).lines.filter(x => x.tag !== 'Trang bị' && x.tag !== 'Giao tranh').map(x => x.text).join(' ');
    if (p.jump?.apart) { jumps++; if (!card(p.jump.who).includes(`dùng chiêu 2 tới cạnh ${p.ward}`)) bad.push(`${p.jump.who}: ${card(p.jump.who)}`); }
    if (p.parry) { blocks++; if (!/chiêu 3(?: của bạn)? (?:để chặn|về phía)/.test(card(p.parry.who))) bad.push(`${p.parry.who} ${p.parry.vs}: ${card(p.parry.who)}`); }
  }
  assert.ok(jumps > 5 && blocks > 15, `${jumps} ${blocks}`); assert.deepEqual(bad.slice(0, 5), []);
});
test('chiêu lướt chỉ tới được đồng đội thì không câu nào bảo giữ để né hay để thoát', () => {
  const bad = [];
  for (const lane of ['support', 'mid', 'baron']) for (const d of drafts('Braum', lane, 25)) {
    const m = runMatch(data, stateOf(d)), all = [...seen(d).all, ...[m.reminder].flat(), ...Object.values(d.enemies).flatMap(n => [...enemyCard(data, m, n).lines.map(x => x.text), ...runLive(data, m, {...EVEN, foe: n, team: 'behind', self: 'behind'}).advice.map(x => x.text)])];
    for (const l of all) if (/chiêu 2 (?:của bạn )?(?:để (?:né|thoát|lùi)|áp sát)/.test(l)) bad.push(l);
  }
  assert.deepEqual([...new Set(bad)].slice(0, 6), []);
});
test('tướng đánh gần chỉ có chiêu nhảy về đồng đội: không câu nào nói bạn áp sát địch, đồng đội không chờ bạn áp sát để nối chiêu cuối', () => {
  const bad = [];
  for (const d of drafts('Braum', 'support', 80)) for (const l of [...seen(d).all, ...matchOf(d).team.pairs.map(x => x.text)]) if (/[Bb]ạn (?:chỉ )?áp sát|bạn chờ [^.]* áp sát|quả cầu lên bạn/.test(l)) bad.push(l);
  assert.deepEqual([...new Set(bad)].slice(0, 6), []);
});
test('đi đường đã dặn cùng ai đánh cho đủ đòn để làm choáng thì không thêm câu phối hợp nói lại đúng việc đó', () => {
  const bad = []; let met = 0;
  for (const d of drafts('Braum', 'support', 60)) { const {early} = seen(d), text = [early].flat().join(' '); if (!/thêm ba đòn để làm choáng/.test(text)) continue; met++; if (/đủ đòn làm choáng rất sớm|kích hoạt choáng/.test(text)) bad.push(text); }
  assert.ok(met > 20, `${met}`); assert.deepEqual(bad.slice(0, 3), []);
});
test('khống chế mở giao tranh bay từ xa: lúc đang mạnh không bảo tiến tới, và không nói đồng đội đánh xa thì không ai theo kịp', () => {
  const bad = []; let met = 0;
  for (const d of drafts('Braum', 'support', 60)) {
    const m = runMatch(data, stateOf(d)), strong = runLive(data, m, {...EVEN, self: 'ahead'}), all = [...seen(d).all, ...strong.advice.map(x => x.text), ...strong.clash?.lines ?? []];
    if (strong.advice.some(x => /^Cùng đồng đội bắt/.test(x.text))) met++;
    for (const l of all) if (/tiến tới, nối|không ai theo kịp/.test(l)) bad.push(l);
  }
  assert.ok(met > 15, `${met}`); assert.deepEqual([...new Set(bad)].slice(0, 4), []);
});
test('hỗ trợ đỡ đòn đang mạnh: khống chế đã giữ cho người áp sát thì không câu nào bảo để dành cho người đứng sau tuyến trước', () => {
  const bad = []; let met = 0;
  for (const me of ['Braum', 'Alistar']) for (const d of drafts(me, 'support', 60)) {
    const m = runMatch(data, stateOf(d)), x = runLive(data, m, {...EVEN, self: 'ahead'}), l = x.advice.map(a => a.text).find(t => /thay vì tướng đỡ đòn đứng trước/.test(t)), p = clashPlan(coreOf(data), {...d, live: true});
    met++; if (l && p.job !== 'open' && p.divers.length && !l.includes(p.divers[0].who)) bad.push(`${me}: ${l} ‖ ${x.clash?.lines?.[0]}`);
  }
  assert.ok(met > 60); assert.deepEqual(bad.slice(0, 4), []);
});

const camille = (us, them, me = 'Camille') => match('baron', me, us.split(',').map(n => n === '-' ? null : n), them.split(','));
test('chiêu cuối nhốt người: khống chế nặng nhất của địch vẫn phải chờ, trừ chiêu cuối mà bạn nhảy vào đúng lúc đó để né', () => {
  const heavy = ready(camille('-,Ekko,Brand,Sivir,Maokai', 'Smolder,Vi,Tristana,Draven,Nautilus'));
  assert.match(heavy, /Chờ [^.]*Nautilus[^.]*dùng chiêu cuối[^.]*, sau đó móc chiêu 3/);
  const d = camille('-,Vi,Orianna,Jinx,Lulu', 'Garen,Lee Sin,Ahri,Kalista,Leona'), over = ready(d);
  assert.match(over, /nhốt Kalista đúng lúc Leona dùng chiêu cuối/); assert.doesNotMatch(over, /Chờ [^.]*Leona[^.]*dùng chiêu cuối/); assert.doesNotMatch(card(d, 'Leona'), /Chỉ giao tranh khi Leona đã dùng chiêu cuối/);
});
test('lao vào bằng chiêu lướt: chiêu chặn lướt của địch đứng đầu danh sách phải chờ, và câu riêng kể đủ các chiêu lướt dùng để vào', () => {
  const poppy = ready(camille('-,Olaf,Orianna,Jinx,Leona', 'Poppy,Amumu,Syndra,Ashe,Thresh')), taliyah = ready(camille('-,Olaf,Orianna,Jinx,Leona', 'Garen,Amumu,Taliyah,Ashe,Thresh'));
  assert.match(poppy, /Chờ Poppy dùng chiêu 2 và [^.]+, sau đó móc chiêu 3/); assert.match(taliyah, /Chờ Taliyah dùng chiêu 3 và [^.]+, sau đó móc chiêu 3/);
  assert.match([poppy, ...live(camille('-,Olaf,Orianna,Jinx,Leona', 'Poppy,Amumu,Syndra,Ashe,Thresh'), {})].join('\n'), /chiêu 3 và chiêu cuối(?: của bạn)? khi Poppy còn chiêu 2/);
  assert.match(ready(camille('-,Olaf,Orianna,Jinx,Leona', 'Garen,Amumu,Syndra,Ashe,Thresh')), /Chờ \S+ [^.]*, sau đó móc chiêu 3/);
});
test('chiêu cuối nhốt người còn chiêu thoát: không đòi choáng trúng trước, và không câu nào bảo chờ chiêu cuối của người đó', () => {
  const d = camille('-,Viego,Vel\'Koz,Seraphine,Morgana', 'Maokai,Fiddlesticks,Teemo,Ezreal,Brand'), all = ready(d);
  assert.doesNotMatch(all, /Làm choáng Ezreal xong thì nhốt/); assert.match(all, /tới gần Ezreal rồi nhốt lại bằng chiêu cuối ngay: Ezreal còn chiêu 3 cũng không ra được/);
  assert.match(ready(camille('-,Vi,Orianna,Jinx,Lulu', 'Garen,Lee Sin,Ahri,Ashe,Nami')), /Làm choáng Ashe xong thì nhốt lại bằng chiêu cuối ngay/);
  const x = camille('-,Vi,Orianna,Jinx,Lulu', 'Garen,Lee Sin,Ahri,Xayah,Nami'), said = [ready(x), card(x, 'Xayah'), ...live(x, {foe: 'Xayah'})].join('\n');
  assert.doesNotMatch(said, /rồi mới dùng chiêu cuối của bạn/); assert.match(said, /nhốt lại bằng chiêu cuối/);
});
test('đang mạnh mà đi bắt người bằng chiêu áp sát: vẫn chờ khống chế của chính người đó và chiêu chặn lướt của địch', () => {
  const l = live(camille('-,Vi,Orianna,Jinx,Lulu', 'Garen,Poppy,Ahri,Varus,Nami'), {self: 'ahead'}).filter(t => /^Chủ động bắt Varus/.test(t));
  assert.ok(l.length > 0); for (const t of l) assert.match(t, /Varus đã dùng chiêu cuối|Poppy đã dùng chiêu 2/);
});
test('lúc rút không giữ chiêu phải chọn một tướng địch để lao tới mà né', () => {
  const away = ['Ahri', 'Janna'], d = camille('-,Ahri,Brand,Ashe,Janna', 'Renekton,Lee Sin,Orianna,Jinx,Leona'), l = live(d, {away}).join('\n');
  assert.doesNotMatch(l, /Giữ chiêu cuối để né/); assert.match(l, /Dành chiêu 3 để thoát thân/);
  const other = (lane, me, us) => live(match(lane, me, us, ['Renekton', 'Lee Sin', 'Orianna', 'Jinx', 'Leona']), {away}).join('\n');
  assert.doesNotMatch(other('support', 'Maokai', ['Garen', 'Ahri', 'Janna', 'Ashe', null]), /Giữ chiêu 2 để né/);
  assert.match(other('mid', 'Fizz', ['Garen', 'Ahri', null, 'Ashe', 'Janna']), /Giữ chiêu 3 để né/);
});
test('đội không có tướng đỡ đòn: người mỏng đánh lâu có lợi vẫn không được dặn ở lại tới cùng', () => {
  const stay = /ở lại tới cùng|không rút giữa chừng/, bare = ready(camille('-,Ahri,Brand,Ashe,Janna', 'Renekton,Lee Sin,Orianna,Jinx,Leona'));
  assert.match(bare, /rút ra ngay|tránh kéo dài/); assert.doesNotMatch(bare, stay); assert.match(ready(camille('-,Ahri,Brand,Ashe,Leona', 'Renekton,Lee Sin,Orianna,Jinx,Leona')), stay);
});
test('lao vào một người: chiêu địch chỉ tự che cho mình không chen vào câu giao tranh khi người đó không phải mục tiêu', () => {
  const d = camille('-,Vi,Orianna,Jinx,Lulu', 'Fiora,Lee Sin,Ahri,Ashe,Nami'), clash = d => matchOf(d).plan.phases.find(p => p.id === 'fight').lines.join('\n');
  assert.doesNotMatch(clash(d), /lên Fiora/); assert.match(live(camille('-,Vi,Orianna,Jinx,Lulu', 'Garen,Lee Sin,Ahri,Sivir,Nami'), {foe: 'Sivir'}).join('\n'), /Chờ Sivir dùng chiêu 3|lên Sivir/);
});
test('đồng đội dùng một chiêu để mở giao tranh thì chiêu đó không được giao thêm việc giữ chân người khác', () => {
  const all = ready(camille('-,Ekko,Brand,Sivir,Maokai', "Garen,Vi,Tristana,Kog'Maw,Nautilus"));
  assert.match(all, /Để Maokai mở giao tranh bằng chiêu 2/); assert.doesNotMatch(all, /Để Maokai dùng chiêu 2 giữ chân/);
});

const team = s => s.split(',').map(n => n === '-' ? null : n);
/** Mọi câu trước trận và ở mọi trạng thái của bước Trong trận. */
const whole = d => [ready(d), ...(matchOf(d).fight?.saves ?? []).map(x => x.text), ...Object.values(d.enemies).map(n => card(d, n)), ...live(d, {}), ...live(d, {self: 'ahead'}), ...live(d, {self: 'behind'}), ...Object.values(d.allies).flatMap(ally => live(d, {ally})), ...Object.values(d.enemies).flatMap(foe => live(d, {foe}))].join('\n');
test('chỉ nói địch khó áp sát một người khi không ai bên địch tới được người đó, kể cả tướng gây ít sát thương', () => {
  const cho = match('baron', "Cho'Gath", team('-,Amumu,Syndra,Jinx,Nami'), team('Garen,Nocturne,Ahri,Caitlyn,Malphite')), said = whole(cho);
  assert.doesNotMatch(said, /không có ai áp sát được Jinx|Địch khó áp sát Jinx/); assert.match(said, /quay lại giữ Jinx khi (?:Nocturne|Malphite) áp sát/);
  assert.match(whole(match('baron', "Cho'Gath", team('-,Amumu,Syndra,Jinx,Nami'), team('Nasus,Graves,Ziggs,Ashe,Soraka'))), /Địch không có ai áp sát được Jinx/);
  assert.doesNotMatch(whole(match('dragon', 'Corki', team('Ornn,Lee Sin,Zyra,-,Nami'), team('Riven,Ekko,Lux,Jinx,Lulu'))), /Địch khó áp sát (?:Zyra|bạn)/);
  for (const l of ['Orianna', 'Yasuo']) assert.doesNotMatch(whole(match('support', 'Braum', team(`Ornn,Poppy,${l},Jinx,-`), team('Garen,Warwick,Ahri,Ashe,Lulu'))), /Địch khó áp sát Jinx/);
  assert.match(live(match('dragon', 'Caitlyn', team('Ornn,Lee Sin,Zyra,-,Nami'), team('Garen,Graves,Lux,Jinx,Thresh')), {ally: 'Zyra'}).join('\n'), /Đi cùng Zyra, đề phòng chiêu 1 của Thresh/);
});
test('hỗ trợ đỡ đòn: đã dặn giữ khống chế cho người áp sát thì không dùng chính chiêu đó nối tiếp đồng đội, và không đứng ngoài tầm khi phải đi trước', () => {
  const d = match('support', 'Braum', team('Ornn,Poppy,Yasuo,Jinx,-'), team('Garen,Warwick,Ahri,Ashe,Lulu')), all = ready(d), weak = live(d, {self: 'behind'}).join('\n');
  assert.ok(!(/giữ khống chế cho Warwick/.test(all) && /[Dd]ùng chiêu cuối nối tiếp/.test(all)), all); assert.doesNotMatch(weak, /[Dd]ùng chiêu cuối nối tiếp/);
  for (const t of [all, weak, ...Object.values(d.allies).map(ally => live(d, {ally}).join('\n'))]) assert.ok(!(/[Đđ]ứng ngoài tầm/.test(t) && /(?:Đi trước|Đứng cạnh) Jinx/.test(t)), t);
});
test('tướng địch khống chế hay tiếp cận thẳng được đồng đội thì không bị coi là khó đe dọa', () => {
  const about = (me, foes, foe) => { const d = match('support', me, team('Ornn,Vi,Jax,Kog\'Maw,-'), team(foes)); return card(d, foe) + live(d, {foe}).join('\n'); };
  assert.doesNotMatch(about('Braum', 'Garen,Lee Sin,Ahri,Ashe,Jarvan IV', 'Jarvan IV'), /khó đe dọa/); assert.doesNotMatch(about('Braum', 'Mordekaiser,Lee Sin,Ahri,Ashe,Lulu', 'Mordekaiser'), /khó đe dọa/); assert.doesNotMatch(about('Blitzcrank', 'Olaf,Lee Sin,Ahri,Ashe,Lulu', 'Olaf'), /khó đe dọa/);
  assert.match(about('Braum', 'Garen,Lee Sin,Ahri,Ashe,Lulu', 'Garen'), /Garen khó đe dọa/);
});
test('chiêu lướt duy nhất là chiêu cuối kết liễu thì không phải người áp sát tuyến sau', () => {
  const core = coreOf(data), names = l => diversOf(core, l.map(n => ['baron', n])).map(x => x.who);
  assert.deepEqual(names(['Darius']), []); assert.deepEqual(names(['Yone', 'Camille', 'Tryndamere', 'Pyke']).sort(), ['Camille', 'Pyke', 'Tryndamere', 'Yone']);
});
test('ở lại giữ đồng đội: chỉ rời đi khi người áp sát đã bị hạ gục hoặc đã rút, không phải khi họ vừa lao vào', () => {
  const l = live(match('baron', "Cho'Gath", team('-,Amumu,Ziggs,Jinx,Nami'), team('Camille,Vi,Ahri,Caitlyn,Soraka')), {ally: 'Jinx'}).filter(t => /^Chỉ rời Jinx/.test(t));
  assert.ok(l.length > 0); for (const t of l) { assert.doesNotMatch(t, /đã lao vào/); assert.match(t, /đã bị hạ gục hoặc đã rút lui/); }
});
/** Những câu "Giữ … để ngắt …" ở mục Dành chiêu cho ai. */
const stops = d => (matchOf(d).fight?.saves ?? []).map(x => x.text).filter(t => /^Giữ .*để ngắt/.test(t)), plan = d => clashPlan(coreOf(data), d);
test('mỗi chiêu khống chế một việc: mục Dành chiêu cho ai ngắt đúng chiêu mà giao tranh đã chọn, bằng đúng chiêu đã chọn', () => {
  const cho = match('baron', "Cho'Gath", team('-,Amumu,Syndra,Jinx,Nami'), team('Garen,Rammus,Ahri,Miss Fortune,Soraka')), all = whole(cho);
  assert.match(all, /Giữ chiêu 2 để ngắt chiêu cuối của Miss Fortune/); assert.doesNotMatch(all, /Giữ chiêu 1 để ngắt/);
  assert.deepEqual(stops(match('support', 'Braum', team('Urgot,Rek\'Sai,Kassadin,Zeri,-'), team('Garen,Amumu,Fiddlesticks,Kalista,Lulu'))), []);
  for (const me of ['Braum', 'Bard']) { const said = whole(match('support', me, team('Ornn,Vi,Lux,Jinx,-'), team('Garen,Fiddlesticks,Ziggs,Ashe,Soraka'))); assert.doesNotMatch(said, /chiêu cuối để ngắt chiêu 2 của Fiddlesticks|ngắt chiêu cuối của Fiddlesticks/, me); }
  assert.match(whole(match('support', 'Bard', team('Ornn,Vi,Lux,Jinx,-'), team('Garen,Nunu & Willump,Ziggs,Ashe,Soraka'))), /ngắt chiêu cuối của Nunu & Willump/);
  assert.deepEqual(stops(match('support', 'Bard', team('Ornn,Vi,Lux,Jinx,-'), team('Garen,Rammus,Aurelion Sol,Ashe,Soraka'))), []);
  assert.deepEqual(stops(camille('-,Vi,Orianna,Jinx,Lulu', 'Garen,Lee Sin,Ahri,Samira,Nami')), []);
  const bad = [];
  for (const [me, lane] of [['Brand', 'mid'], ['Lux', 'mid'], ['Syndra', 'mid'], ['Blitzcrank', 'support'], ['Braum', 'support'], ['Bard', 'support'], ["Cho'Gath", 'baron'], ['Camille', 'baron'], ['Thresh', 'support']]) for (const d of drafts(me, lane, 14)) {
    const p = plan(d), busy = [p.job === 'open' || p.job === 'enter' ? p.go?.key : null, p.pin?.key, p.reel?.key, p.hush?.key].filter(Boolean);
    for (const t of stops(d)) { const same = p.halt && t.toLowerCase().includes(speakOf(`${p.halt.key} của ${p.halt.who}`).toLowerCase()); if (!same && busy.some(k => speakOf(t).startsWith(speakOf(`Giữ ${k} `)))) bad.push(`${d.id}: ${t}`); }
  }
  assert.deepEqual(bad.slice(0, 5), []);
});
test('chiêu móc đang giữ để ngắt thì không câu nào bảo kéo người khác', () => {
  const bad = []; let met = 0;
  for (const d of [match('support', 'Blitzcrank', team('Ornn,Vi,Orianna,Miss Fortune,-'), team('Garen,Nunu & Willump,Ziggs,Kalista,Lulu')), ...drafts('Blitzcrank', 'support', 130)]) {
    const p = plan(d); if (!p.halt || p.halt.by !== p.reel.key || p.job === 'open') continue;
    met++; for (const l of matchOf(d).plan.phases.find(x => x.id === 'fight').lines) if (/[Kk]éo trúng|kéo \S+ (?:về|khi|ngay)/.test(l)) bad.push(l);
  }
  assert.ok(met > 3, `${met}`); assert.deepEqual(bad.slice(0, 4), []);
});
test('dồn chiêu từ xa: khống chế đang giữ cho người áp sát hoặc để ngắt thì không câu nào bảo dùng nó đi bắt người khác', () => {
  const bad = [];
  for (const me of ['Brand', 'Lux', 'Syndra']) for (const lane of ['mid', 'support']) for (const d of drafts(me, lane, 25)) {
    const strong = live(d, {self: 'ahead'}), hold = strong.find(t => /giữ (?:chiêu [\dcuối]+(?: và chiêu [\dcuối]+)?|.*) để \S+ .* khi áp sát/.test(t)), go = strong.find(t => /^Chủ động bắt /.test(t)), name = go?.match(/^Chủ động bắt (.+?)(?: khi|:)/)?.[1];
    if (hold && go && !hold.includes(name) && /làm choáng|trói|giữ chân|hất tung|ru ngủ/.test(go)) bad.push(`${d.id}: ${go} ‖ ${hold}`);
    const f = matchOf(d).plan.phases.find(x => x.id === 'fight').lines, keep = f.find(l => /không dùng sớm hơn/.test(l)); if (keep && f.some(l => /^Dồn chiêu vào \S+ ngay khi/.test(l))) bad.push(`${d.id}: ${f.join(' | ')}`);
  }
  assert.deepEqual(bad.slice(0, 4), []);
});
test('khống chế hay chiêu móc nhắm vào người có chiêu chặn, phản hoặc né được: câu nào bảo dùng cũng phải chờ chiêu đó', () => {
  const braum = whole(match('support', 'Braum', team("Urgot,Rek'Sai,Kassadin,Zeri,-"), team('Rumble,Brand,Sylas,Samira,Alistar')));
  for (const l of braum.split('\n')) if (/(?:bắn|dùng) chiêu cuối .*(?:hất tung|kéo).* Samira|Bắt Samira cùng đồng đội/.test(l)) assert.match(l, /đã dùng chiêu 2/, l);
  const bad = [];
  for (const d of drafts('Blitzcrank', 'support', 60)) for (const l of whole(d).split('\n')) { const who = l.match(/(?:kéo|[Bb]ắt) (Samira|Sivir|Mel|Yasuo|Braum|Nocturne|Morgana)(?= về| khi| cùng|:|,| rồi)/)?.[1]; if (who && !new RegExp(`${who} (?:đã )?dùng|Không kéo|không kéo ${who}`).test(l)) bad.push(l); }
  assert.deepEqual([...new Set(bad)].slice(0, 5), []);
  const yi = match('mid', 'Brand', team('Garen,Vi,-,Jinx,Lulu'), team('Ornn,Master Yi,Galio,Ashe,Nautilus')), p = plan(yi); if (p.target === 'Master Yi') assert.match(matchOf(yi).plan.bare, /đã dùng Q/);
});
test('chiêu cuối nảy giữa hai người: nhắc chờ chiêu chặn hoặc phản đạn của người trong cặp', () => {
  const bad = []; let met = 0;
  for (const lane of ['mid', 'support']) for (const d of drafts('Brand', lane, 120)) for (const l of matchOf(d).plan.phases.find(x => x.id === 'fight').lines) if (/nảy qua lại/.test(l)) { const who = ['Mel', 'Samira', 'Yasuo', 'Braum'].find(n => Object.values(d.enemies).includes(n) && l.includes(n)); if (!who) continue; met++; if (!new RegExp(`${who} đã dùng`).test(l)) bad.push(l); }
  assert.ok(met > 2, `${met}`); assert.deepEqual(bad.slice(0, 4), []);
});
test('câm lặng sau khi kéo: không nhắm người đang phải chặn khỏi đồng đội, không vừa chờ chiêu thoát vừa câm lặng để chặn chiêu đó', () => {
  const bad = [];
  for (const d of drafts('Blitzcrank', 'support', 70)) {
    const p = plan(d), l = matchOf(d).plan.phases.find(x => x.id === 'fight').lines;
    if (p.job === 'guard' && p.hush && p.divers.some(x => x.who === p.hush.who)) bad.push(`${d.id}: ${p.hush.who}`);
    for (const t of l) if (/đã dùng [QWE][^.]*câm lặng ngay|tới nơi thì/.test(t)) bad.push(t);
    if (/Kalista không có chiêu thoát/.test(whole(d))) bad.push(`${d.id}: Kalista`);
  }
  assert.deepEqual(bad.slice(0, 5), []);
});
test('người mở giao tranh: cả trận chờ nhiều nhất một chiêu, không chờ chiêu của chính mục tiêu, và đứng yên kéo thì không có chiêu nào chặn giữa đường', () => {
  const bad = [];
  for (const foes of ['Garen,Brand,Annie,Ashe,Alistar', 'Garen,Brand,Annie,Kalista,Alistar']) { const d = match('support', 'Braum', team("Urgot,Rek'Sai,Kassadin,Zeri,-"), team(foes)), t = plan(d).target, said = [...Object.values(d.enemies).map(n => card(d, n)), ready(d)].join('\n'); assert.doesNotMatch(said, /Chỉ giao tranh khi Alistar đã dùng chiêu 1/); assert.ok(!said.includes(`Chỉ giao tranh khi ${t}`), said); assert.ok(new Set(said.match(/Chỉ giao tranh khi [^.]*/g)).size < 2, said); }
  for (const d of drafts('Blitzcrank', 'support', 60)) if (/giữa đường/.test(ready(d))) bad.push(d.id);
  assert.deepEqual(bad.slice(0, 3), []);
  assert.ok(drafts('Nautilus', 'support', 60).some(d => /giữa đường/.test(ready(d))));
});
test('câm lặng không cản được người không thể bị hạ gục; người luôn tàng hình không phải mục tiêu để kéo', () => {
  const bad = [];
  for (const d of drafts('Blitzcrank', 'support', 100)) { const foes = Object.values(d.enemies); for (const n of ['Tryndamere', 'Evelynn']) if (foes.includes(n)) { const t = card(d, n) + '\n' + live(d, {foe: n}).join('\n'); if (/dùng chiêu cuối câm lặng\./.test(t) && n === 'Tryndamere' || /Kéo Evelynn để mở|khi Evelynn ở xa|thẳng vào Evelynn/.test(t)) bad.push(`${d.id}: ${t}`); } }
  assert.deepEqual(bad.slice(0, 2), []);
});
test('dồn chiêu từ xa: thẻ của chính mục tiêu không bảo chờ chiêu cuối của người đó khi nhiệm vụ không có điều kiện ấy', () => {
  const bad = [];
  for (const me of ['Brand', 'Syndra']) for (const d of drafts(me, 'mid', 45)) { const p = plan(d); if (!p.near && card(d, p.target).includes(`Chỉ giao tranh khi ${p.target} đã dùng`)) bad.push(`${d.id}: ${card(d, p.target)}`); }
  assert.deepEqual(bad.slice(0, 2), []);
});
test('giữ khống chế cho người áp sát mà người đó có chiêu né hoặc chặn riêng: phải nói chờ chiêu đó', () => {
  // Brand khống chế bằng đạn nên tường gió của Yasuo chặn được; chiêu lao vào của Fizz không phải chiêu né.
  for (const [foe, key, foes] of [['Fizz', 'E', 'Camille,Vi,Fizz,Jinx,Lulu'], ['Fizz', 'E', 'Ornn,Yone,Fizz,Jinx,Lulu'], ['Yasuo', 'W', 'Camille,Vi,Yasuo,Jinx,Lulu'], ['Yasuo', 'W', 'Ornn,Yone,Yasuo,Jinx,Lulu']]) {
    const l = matchOf(match('mid', 'Brand', team('Ornn,Lee Sin,-,Ashe,Nami'), team(foes))).plan.bare;
    if (l.includes(foe)) assert.match(l, new RegExp(`${foe} (?:áp sát và đã dùng|(?:thì )?chờ dùng xong) ${key}`));
  }
  assert.match(matchOf(match('mid', 'Brand', team('Ornn,Lee Sin,-,Ashe,Nami'), team('Camille,Vi,Yone,Jinx,Lulu'))).plan.bare, /khi áp sát[,.]/);
});
test('chiêu cuối khóa mục tiêu từ rất xa: chờ khiên hoặc chiêu né của chính mục tiêu', () => {
  const cait = foe => { const d = match('dragon', 'Caitlyn', team('Camille,Dr. Mundo,Brand,-,Galio'), team(`Jarvan IV,Rammus,Ziggs,${foe},Maokai`)); return [ready(d), ...live(d, {foe})].join('\n').split('\n').filter(l => new RegExp(`kết liễu ${foe}|lên ${foe} khi`).test(l)).join('\n'); };
  assert.match(cait('Sivir'), /đã dùng chiêu 3/); assert.match(cait('Xayah'), /đã dùng chiêu cuối/); assert.doesNotMatch(cait('Jinx'), /Jinx đã dùng/);
});
test('địch tự lao vào mà không bị chọn làm mục tiêu trong lúc đó: chờ hết chiêu đó rồi mới đánh', () => {
  const l = live(match('dragon', 'Corki', team('Ornn,Lee Sin,Ahri,-,Nami'), team('Garen,Amumu,Fizz,Sion,Braum')), {self: 'ahead'}).filter(t => /Fizz lao vào/.test(t));
  assert.ok(l.length); for (const t of l) assert.match(t, /chiêu 3/);
});
test('đồng đội đang mạnh mà tự lao vào được thì vào cùng, không đứng cạnh giữ; đồng đội đứng xa thì vẫn đi cùng', () => {
  const d = match('baron', "Cho'Gath", team('-,Ekko,Syndra,Jinx,Nami'), team('Garen,Vi,Ahri,Caitlyn,Soraka'));
  assert.doesNotMatch(live(d, {ally: 'Ekko'}).join('\n'), /Đứng cạnh Ekko/); assert.match(live(d, {ally: 'Jinx'}).join('\n'), /(?:Đứng cạnh|Đi cùng) Jinx/);
  const bard = match('support', 'Bard', team('Shen,Vi,Fizz,Xayah,-'), team("Aatrox,Yone,Ekko,Kog'Maw,Soraka")), said = ready(bard);
  assert.doesNotMatch(said, /(?:Đứng cạnh|Không rời) Fizz/); assert.match(said, /Đứng cạnh Xayah/);
  for (const t of live(match('support', 'Bard', team('Ornn,Jarvan IV,Lux,Jinx,-'), team('Garen,Vi,Heimerdinger,Caitlyn,Soraka')), {ally: 'Jarvan IV'})) assert.doesNotMatch(t, /Đứng cạnh Jarvan IV/);
});
test('ngưng đọng cả nhóm: đội đánh xa thì kịp vào tầm chứ không kịp áp sát; đồng đội không thể bị hạ gục thì không cứu lúc sắp bị hạ gục', () => {
  assert.doesNotMatch(whole(match('support', 'Bard', team('Vayne,Graves,Ziggs,Jinx,-'), team('Garen,Rammus,Ahri,Ashe,Soraka'))), /(?:cả đội|đồng đội) kịp áp sát/);
  assert.match(ready(match('support', 'Bard', team('Ornn,Graves,Ziggs,Jinx,-'), team('Garen,Rammus,Ahri,Ashe,Soraka'))), /Ornn kịp áp sát/);
  assert.doesNotMatch(live(match('support', 'Bard', team('Tryndamere,Viego,Veigar,Varus,-'), team('Gnar,Yone,Akshan,Samira,Pantheon')), {ally: 'Tryndamere'}).join('\n'), /khi Tryndamere sắp bị hạ gục/);
});
test('để lại một chiêu để kết liễu chỉ khi có từ hai chiêu gây sát thương', () => {
  assert.doesNotMatch(whole(match('baron', 'Bard', team('-,Vi,Lux,Jinx,Nami'), team('Garen,Rammus,Ahri,Caitlyn,Lulu'))), /Để lại một chiêu để kết liễu/);
  assert.match(whole(match('mid', 'Lux', team('Ornn,Vi,-,Jinx,Nami'), team('Garen,Rammus,Ahri,Caitlyn,Lulu'))), /Để lại một chiêu để kết liễu/);
});
test('đồng đội bám vào người khác không phải chỗ để đứng cạnh', () => {
  const at = s => match('dragon', 'Caitlyn', team(`Aatrox,Lillia,Orianna,-,${s}`), team('Volibear,Fizz,Veigar,Zeri,Seraphine')), said = whole(at('Yuumi'));
  assert.doesNotMatch(said, /(?:gần|cạnh) Yuumi|Yuumi ở gần/); assert.match(said, /[Đđ]ứng sau Aatrox/); assert.match(whole(at('Lulu')), /[Đđ]ứng gần Lulu/);
});
test('đã giao đứng cạnh một người thì thẻ tướng địch không bảo tránh đứng gần đồng đội', () => {
  const said = whole(match('dragon', 'Caitlyn', team('Garen,Gragas,Ahri,-,Lulu'), team('Nautilus,Tryndamere,Orianna,Smolder,Braum')));
  assert.match(said, /[Đđ]ứng gần Lulu/); assert.doesNotMatch(said, /Tránh đứng gần đồng đội/);
});
test('bẫy đặt dưới đất không phải chiêu giữ trong tay để tự vệ', () => {
  for (const s of ['Alistar', 'Lulu']) assert.doesNotMatch(whole(match('dragon', 'Caitlyn', team(`Garen,Graves,Lux,-,${s}`), team('Camille,Vi,Fizz,Jinx,Leona'))), /giữ chiêu 2 để tự vệ/);
});
test('đồng đội làm địch ngưng đọng thì chờ hết ngưng đọng rồi mới dồn sát thương', () => {
  const at = s => live(match('dragon', 'Caitlyn', team(`Nautilus,Cho'Gath,Lux,-,${s}`), team('Gwen,Vi,Tristana,Jinx,Maokai')), {ally: s}).join('\n');
  assert.doesNotMatch(at('Bard'), /Đánh ngay mục tiêu trúng/); assert.match(at('Bard'), /hết ngưng đọng/); assert.match(at('Nami'), /Đánh ngay mục tiêu trúng chiêu 1 của Nami/);
});
test('chiêu chắn đạn dành cho đúng chiêu nguy hiểm nhất với đồng đội đang mạnh', () => {
  const l = live(match('support', 'Braum', team('Irelia,Diana,Veigar,Draven,-'), team('Darius,Warwick,Zoe,Jinx,Sona')), {ally: 'Irelia'}), worst = l.find(t => /^Nguy hiểm nhất/.test(t))?.match(/là (chiêu \S+ của \S+):/)?.[1], kept = l.join('\n').match(/[Gg]iữ chiêu 3 để chặn (chiêu \S+ của [^\s,]+)/)?.[1];
  assert.ok(kept, l.join('\n')); assert.equal(kept, worst);
});
test('chiêu cuối chỉ cứu người đã kết ước: không chờ chiêu đó khi kết liễu người khác hay chính người dùng', () => {
  const at = s => whole(match('baron', "Cho'Gath", team('-,Amumu,Syndra,Jinx,Nami'), team(s)));
  assert.doesNotMatch(at('Garen,Lee Sin,Ahri,Kalista,Leona'), /chờ Kalista dùng chiêu cuối/); assert.match(at('Garen,Lee Sin,Ahri,Ashe,Lulu'), /chờ Lulu dùng chiêu cuối/);
});
test('tướng địch bám vào đồng đội, kể cả khi đang mạnh, không phải mục tiêu', () => {
  for (const [me, lane] of [['Brand', 'mid'], ['Syndra', 'mid'], ['Caitlyn', 'dragon'], ['Camille', 'baron']]) assert.doesNotMatch(live(match(lane, me, team('Ornn,Lee Sin,Ahri,Jinx,Nami').map((n, i) => ['baron', 'jungle', 'mid', 'dragon', 'support'][i] === lane ? null : n), team('Kayle,Amumu,Galio,Sivir,Yuumi')), {foe: 'Yuumi'}).join('\n'), /(?:Kết liễu|bắt|giữa|lên) Yuumi|vào Yuumi (?!khi Yuumi rời)/, me);
});
test('chiêu cuối đánh quanh một quả cầu: tránh quả cầu, không phải đứng xa người điều khiển', () => {
  const said = whole(match('dragon', 'Corki', team('Ornn,Lee Sin,Ahri,-,Nami'), team('Garen,Maokai,Orianna,Jinx,Lulu')));
  assert.doesNotMatch(said, /ngoài tầm chiêu cuối của Orianna|khi Orianna vào tầm/); assert.match(said, /quả cầu/);
});
test('chỉ có một khống chế thì không dặn giữ thêm một khống chế', () => {
  const at = (me, foes) => { const d = match('baron', me, team('-,Vi,Orianna,Jinx,Lulu'), team(foes)); return [card(d, 'Rengar'), ready(d)].join('\n'); };
  assert.doesNotMatch(at('Camille', 'Yasuo,Rengar,Ahri,Samira,Nami'), /Giữ thêm một khống chế/);
});

test('chỉ nói hai đối thủ "không có chiêu thoát" khi cả hai thật sự không còn chiêu nào rời chỗ, và nói rõ cấp 5 khi chiêu cuối giúp thoát', () => {
  const bard = (dragon, support) => seen(match('support', 'Bard', ['Ornn', 'Vi', 'Lux', 'Jinx', null], ['Garen', 'Lee Sin', 'Ahri', dragon, support])).early.join(' ');
  for (const n of ['Nilah', 'Kalista']) { const text = bard(n, 'Soraka'); assert.doesNotMatch(text, new RegExp(`${n}[^.:]* không có chiêu thoát`), text); assert.match(text, /dùng chiêu 1/i, 'vẫn phải nói dùng chiêu 1 lúc nào'); }
  assert.match(bard('Xayah', 'Soraka'), /Trước cấp 5, [^.:]*Xayah[^.:]* không có chiêu thoát/); assert.match(bard('Ashe', 'Soraka'), /(?<!5, )Ashe và Soraka đều không có chiêu thoát/);
});
test('địch còn một chiêu lướt khác thì không nói đã hết chiêu lướt', () => {
  const corki = (jungle, mid, support) => ready(match('dragon', 'Corki', ['Ornn', 'Lee Sin', 'Ahri', null, 'Nami'], ['Garen', jungle, mid, 'Jinx', support])) + ['Garen', jungle, mid, support].map(n => card(match('dragon', 'Corki', ['Ornn', 'Lee Sin', 'Ahri', null, 'Nami'], ['Garen', jungle, mid, 'Jinx', support]), n)).join('\n');
  const text = corki('Vi', 'Gragas', 'Rakan');
  for (const n of ['Vi', 'Rakan']) assert.doesNotMatch(text, new RegExp(`${n} không còn chiêu lướt`), n);
  assert.match(text, /Gragas không còn chiêu lướt/);
  assert.match(text, /né chiêu 2 của Rakan, sau đó dùng chiêu 1/, 'vẫn phản công sau khi né');
  const raid = foe => raidLine(data, match('jungle', 'Blitzcrank', ['Garen', null, 'Zoe', 'Jinx', 'Sona'], [foe, 'Lee Sin', 'Ahri', 'Tristana', 'Soraka']), 'baron');
  assert.doesNotMatch(raid('Camille'), /không còn chiêu để thoát/); assert.match(raid('Gragas'), /Gragas không còn chiêu để thoát/);
});
test('chạy nhanh hẳn lên cũng là chiêu cơ động: không vừa gọi là không có chiêu cơ động vừa nói chạy thoát được', () => {
  const d = match('dragon', 'Corki', ['Ornn', 'Lee Sin', 'Ahri', null, 'Nami'], ['Kennen', 'Amumu', 'Galio', 'Sion', 'Braum']), why = x => matchOf(x).targets.map(t => `${t.name}: ${t.act}. ${t.why}`).join('\n');
  assert.doesNotMatch(why(d), /Kennen[^\n]*không có chiêu cơ động/); assert.match(why({...d, enemies: {...d.enemies, baron: 'Varus'}}), /Varus[^\n]*không có chiêu cơ động/);
  // Chạy nhanh suốt ba giây: phải đợi hết tăng tốc, không phải đợi vừa bấm chiêu.
  assert.match(card(d, 'Kennen'), /Chờ chiêu 3 của Kennen hết tác dụng rồi mới dùng chiêu 1/);
});
test('tàng hình phải đủ điều kiện mới có thì không nói địch tàng hình để tránh chiêu', () => {
  const zoe = foe => { const d = match('dragon', 'Corki', ['Ornn', 'Lee Sin', 'Zoe', null, 'Nami'], ['Garen', 'Amumu', 'Lux', foe, 'Lulu']); return ready(d) + card(d, foe); };
  assert.doesNotMatch(zoe("Kai'Sa"), /tàng hình để tránh/); assert.match(zoe("Kai'Sa"), /Kai'Sa chạy được ra khỏi chiêu này/);
  assert.equal(laneReason(data, 'Blitzcrank', 'support', "Kai'Sa", 'bạn'), "Kai'Sa dùng E chạy ra khỏi Q của bạn.");
});
test('chiêu áp sát phải giữ chiêu để đáp trả là chiêu lướt dùng được ngay, không phải chiêu hồi vài giây và chỉ lướt khi đủ điều kiện', () => {
  const cait = foe => { const d = match('dragon', 'Caitlyn', ['Ornn', 'Vi', 'Ahri', null, 'Nami'], [foe, 'Amumu', 'Lux', 'Jinx', 'Lulu']); return ready(d) + card(d, foe); };
  assert.doesNotMatch(cait('Yone'), /Yone dùng chiêu 1 áp sát/); assert.match(cait('Yone'), /Yone dùng chiêu 3 áp sát/); assert.match(cait('Jarvan IV'), /Jarvan IV dùng chiêu 1 áp sát/);
});
test('khống chế bằng dây nối chỉ có khi còn ở trong tầm dây: dặn lùi ra xa, không nói là không né được', () => {
  const of = (me, lane, us, them, foe) => { const d = match(lane, me, us, them); return ready(d) + card(d, foe); };
  const corki = (jungle, support, foe) => of('Corki', 'dragon', ['Ornn', 'Lee Sin', 'Ahri', null, 'Nami'], ['Garen', jungle, 'Lux', 'Jinx', support], foe), links = [corki('Amumu', 'Karma', 'Karma'), corki('Nocturne', 'Lulu', 'Nocturne'), of('Brand', 'mid', ['Ornn', 'Vi', null, 'Jinx', 'Lulu'], ['Garen', 'Lee Sin', 'Karma', 'Ashe', 'Nami'], 'Karma')];
  for (const text of links) { assert.doesNotMatch(text, /(?:Karma đã dùng chiêu 2|Nocturne đã dùng chiêu 3): chiêu này [^.]*không né được/); assert.match(text, /(?:Karma dùng chiêu 2|Nocturne dùng chiêu 3) nối dây[^.]*lùi ra xa/, text); }
  assert.match(corki('Fiddlesticks', 'Lulu', 'Fiddlesticks'), /Fiddlesticks đã dùng chiêu 1: chiêu này làm hoảng sợ, không né được/);
});
test('bẫy đặt sẵn không phải chiêu để lướt né', () => {
  for (const [me, lane] of [['Caitlyn', 'dragon'], ['Ashe', 'dragon'], ['Ahri', 'mid'], ['Aurora', 'mid']]) for (const foe of ['Jinx', 'Veigar']) {
    const d = match(lane, me, ['Ornn', 'Vi', 'Orianna', 'Sivir', 'Nami'].map((n, i) => LANES[i] === lane ? null : n), ['Garen', 'Amumu', 'Lux', foe, 'Soraka']), text = ready(d) + card(d, foe);
    assert.doesNotMatch(text, new RegExp(`né chiêu 3 của ${foe}`), `${me}: ${text}`);
  }
  const lux = match('dragon', 'Caitlyn', ['Ornn', 'Vi', 'Orianna', null, 'Nami'], ['Garen', 'Amumu', 'Lux', 'Jinx', 'Soraka']); assert.match(card(lux, 'Lux'), /Dùng chiêu 3 để né chiêu 1 của Lux/);
});
test('cú lao chọn thẳng mục tiêu và khống chế ngay thì không đáp trả kịp bằng chiêu lùi: đứng ngoài tầm, hết khống chế mới lùi', () => {
  const cait = foe => { const d = match('dragon', 'Caitlyn', ['Ornn', 'Vi', 'Ahri', null, 'Nami'], ['Garen', 'Amumu', 'Lux', 'Jinx', foe]); return ready(d) + card(d, foe) + live(d, {foe, ally: null}).join('\n'); };
  assert.doesNotMatch(cait('Pantheon'), /Pantheon dùng chiêu 2 áp sát: lùi lại/); assert.match(cait('Pantheon'), /ngoài tầm chiêu 2 của Pantheon[^.]*hết hiệu ứng mới dùng chiêu 3/);
  assert.doesNotMatch(cait('Maokai'), /Maokai dùng chiêu 2 áp sát: lùi lại/); assert.match(cait('Maokai'), /ngoài tầm chiêu 2 của Maokai[^.]*hết hiệu ứng mới dùng chiêu 3/);
  const gragas = match('dragon', 'Caitlyn', ['Ornn', 'Vi', 'Ahri', null, 'Nami'], ['Garen', 'Amumu', 'Gragas', 'Jinx', 'Soraka']); assert.match(ready(gragas) + card(gragas, 'Gragas'), /(?:khi Gragas dùng chiêu 3 áp sát: lùi lại|né chiêu 3 của Gragas)/);
});
test('chiêu đã giữ để thoát người áp sát chỉ được dùng để né chính cú lao của người đó, không né chiêu khác của họ', () => {
  const of = (me, baron, jungle, mid, foe) => { const d = match('dragon', me, ['Garen', 'Lee Sin', 'Ahri', null, 'Nami'], [baron, jungle, mid, 'Jinx', 'Lulu']); return [ready(d), card(d, foe)]; };
  for (const [me, step, baron, jungle, foe, key] of [['Corki', 2, 'Irelia', 'Amumu', 'Irelia', 3], ['Caitlyn', 3, 'Ornn', 'Kayn', 'Kayn', 2], ['Corki', 2, 'Ornn', 'Kayn', 'Kayn', 2]]) {
    const [plan, own] = of(me, baron, jungle, 'Lux', foe); assert.match(plan, new RegExp(`giữ chiêu ${step} để thoát khi ${foe} áp sát`)); assert.doesNotMatch(own, new RegExp(`Dùng chiêu ${step}(?: của bạn)? để né chiêu ${key} của ${foe}`), own); assert.match(own, new RegExp(`chiêu ${key}`), 'vẫn phải nói về chiêu đó');
  }
  assert.match(of('Corki', 'Ornn', 'Amumu', 'Gragas', 'Gragas')[1], /Dùng chiêu 2 để né chiêu 3 của Gragas/);
});
test('gọi gank: đối thủ có chiêu chặn khống chế hay chặn đạn thì chờ chiêu đó, không rủ gank sớm vì "không có chiêu thoát"', () => {
  const early = (lane, me, us, them) => ready(match(lane, me, us, them)), top = foe => early('baron', 'Camille', [null, 'Vi', 'Orianna', 'Jinx', 'Lulu'], [foe, 'Lee Sin', 'Ahri', 'Ashe', 'Nami']), bot = (foe, mate) => early('dragon', 'Corki', ['Ornn', 'Brand', 'Ahri', null, 'Nami'], ['Garen', 'Amumu', 'Lux', foe, mate]);
  assert.match(top('Fiora'), /Gọi Vi gank khi Fiora đã dùng chiêu 2/); assert.match(top('Poppy'), /Gọi Vi gank khi Poppy đã dùng chiêu 2/); assert.match(top('Kennen'), /Gọi Vi gank khi Kennen đã dùng chiêu 3/);
  assert.doesNotMatch(bot('Sivir', 'Lulu'), /Sivir không có chiêu thoát, gọi Brand gank sớm/); assert.match(bot('Sivir', 'Lulu'), /Gọi Brand gank khi Sivir đã dùng chiêu 3/);
  assert.match(bot('Jinx', 'Morgana'), /Gọi Brand gank khi Morgana đã dùng chiêu 3/); assert.match(bot('Jinx', 'Braum'), /Gọi Brand gank khi Braum đã dùng chiêu 3/); assert.match(bot('Jinx', 'Lulu'), /gọi Brand gank sớm/i);
});
test('tích choáng bằng đòn đánh: đối thủ né được đòn đánh thì phải chờ hết né', () => {
  const braum = foe => seen(match('support', 'Braum', ['Ornn', 'Vi', 'Orianna', 'Jinx', null], ['Garen', 'Lee Sin', 'Ahri', foe, 'Lulu'])).early.join(' ');
  assert.match(braum('Nilah'), /Chờ Nilah dùng chiêu 2 và hết né đòn rồi mới dùng chiêu 1/); assert.doesNotMatch(braum('Ashe'), /né đòn/);
});
test('kẻ lao vào chặn được chiêu lướt thì dặn đứng sẵn cạnh đồng đội, không dặn lướt tới lúc đó', () => {
  const braum = foe => seen(match('support', 'Braum', ['Ornn', 'Vi', 'Orianna', 'Jinx', null], ['Garen', 'Lee Sin', 'Ahri', 'Ashe', foe])).early.join(' ');
  assert.doesNotMatch(braum('Poppy'), /dùng chiêu 2(?: của bạn)? tới cạnh/); assert.match(braum('Poppy'), /Đứng sẵn cạnh Jinx: chiêu 2 của Poppy chặn chiêu lướt/); assert.match(braum('Alistar'), /dùng chiêu 2(?: của bạn)? tới cạnh Jinx/);
});
test('đã nói chờ tường chắn đạn của một người thì không đặt thêm điều kiện yếu hơn cho chính người đó', () => {
  const hook = (dragon, foe) => seen(match('support', 'Blitzcrank', ['Ornn', 'Vi', 'Orianna', 'Jinx', null], ['Garen', 'Lee Sin', 'Ahri', dragon, foe])).early.join(' ');
  assert.match(hook('Draven', 'Braum'), /Chờ Braum dùng chiêu 3 rồi mới dùng chiêu 1/); assert.doesNotMatch(hook('Draven', 'Braum'), /Braum đã dùng chiêu 2/);
  assert.match(hook('Ezreal', 'Sona'), /Chỉ kéo Ezreal khi Ezreal đã dùng chiêu 3/);
});
test('người đi rừng có khống chế bắt được từ xa thì gank mở bằng chiêu đó, không phải đòn đánh làm chậm phải đứng sát', () => {
  const gank = jungle => ready(match('dragon', 'Corki', ['Ornn', jungle, 'Ahri', null, 'Nami'], ['Garen', 'Amumu', 'Lux', 'Jinx', 'Lulu']));
  assert.match(gank('Darius'), /Darius dùng chiêu 3 trước/); assert.match(gank('Nasus'), /Nasus dùng chiêu 2 trước/);
});
test('câm lặng trước thì không phải đợi địch dùng chiêu thoát, kể cả khi chiêu đó cũng là chiêu nguy hiểm nhất; đã giữ câm lặng để ngắt thì mới chờ', () => {
  const cho = (jungle, foe = 'Garen') => match('baron', "Cho'Gath", [null, 'Darius', 'Syndra', 'Jinx', 'Nami'], [foe, jungle, 'Ahri', 'Caitlyn', 'Soraka']);
  assert.match(card(cho('Amumu'), 'Caitlyn'), /câm lặng Caitlyn trước/); assert.doesNotMatch(card(cho('Amumu'), 'Caitlyn'), /tới khi Caitlyn đã dùng chiêu 3/);
  // Chiêu cuối của Nunu & Willump phải đứng vận nên câm lặng đã giữ cho chiêu đó.
  assert.match(card(cho('Nunu & Willump'), 'Caitlyn'), /tới khi Caitlyn đã dùng chiêu 3/);
  const gank = ready(cho('Amumu', 'Jarvan IV')); assert.doesNotMatch(gank, /gank khi Jarvan IV đã dùng chiêu 1/); assert.match(gank, /Khi Darius tới gank: bạn dùng chiêu 2 câm lặng Jarvan IV rồi dùng chiêu 1 trước/);
  const raid = raidLine(data, match('jungle', "Cho'Gath", ['Garen', null, 'Zoe', 'Jinx', 'Sona'], ['Jarvan IV', 'Amumu', 'Ahri', 'Tristana', 'Soraka']), 'baron'); assert.match(raid, /^Khi gank, dùng W câm lặng Jarvan IV trước rồi hất tung bằng Q/);
});
test('nội tại chặn khống chế đầu tiên: câu dặn dồn chiêu phải nói là sau khi nội tại đó đã mất', () => {
  const near = match('mid', 'Brand', ['Ornn', 'Vi', null, 'Jinx', 'Lulu'], ['Dr. Mundo', 'Lee Sin', 'Ahri', 'Ashe', 'Nami']), cards = [near, match('mid', 'Ahri', ['Ornn', 'Vi', null, 'Jinx', 'Lulu'], ['Dr. Mundo', 'Lee Sin', 'Lux', 'Ashe', 'Nami']), match('baron', "Cho'Gath", [null, 'Vi', 'Orianna', 'Jinx', 'Lulu'], ['Dr. Mundo', 'Lee Sin', 'Ahri', 'Ashe', 'Nami'])].map(d => `${ready(d)}\n${card(d, 'Dr. Mundo')}`);
  for (const text of cards) { assert.match(text, /Nội tại của Dr\. Mundo chặn khống chế đầu tiên/); for (const l of text.split('\n')) if (/Mundo/.test(l) && /trúng thì/.test(l)) assert.match(l, /[Nn]ội tại/, l); }
  assert.match(cards[0], /Nội tại của Dr\. Mundo đã mất thì dùng chiêu 3 rồi chiêu 1 làm choáng/);
  const other = {...near, enemies: {...near.enemies, baron: 'Nasus'}}; assert.match(card(other, 'Nasus'), /Nasus không có chiêu thoát[^.]*trúng thì nối chiêu 2/);
});
test('đối thủ có chiêu cuối giữ mạng cho chính mình thì không hứa kết liễu khi chiêu đó còn', () => {
  const of = (me, lane, foe) => { const at = LANES.map((l, i) => l === lane ? foe : ['Garen', 'Lee Sin', 'Lux', 'Ashe', 'Nami'][i]), d = match(lane, me, LANES.map((l, i) => l === lane ? null : ['Ornn', 'Vi', 'Orianna', 'Jinx', 'Braum'][i]), at); return `${ready(d)}\n${card(d, foe)}`.split('\n').filter(l => /kết liễu/.test(l) && l.includes(foe) && !/^Không dùng|của \S+ kết liễu|kết liễu lính/.test(l)); };
  for (const foe of ['Kayle', 'Zilean', 'Lulu']) for (const l of of('Brand', 'mid', foe)) assert.match(l, new RegExp(`${foe} (?:đã )?dùng chiêu cuối`), l);
  for (const l of of("Cho'Gath", 'baron', 'Kayle')) assert.match(l, /Kayle (?:đã )?dùng chiêu cuối/, l);
  assert.ok(of('Brand', 'mid', 'Seraphine').some(l => /để kết liễu/.test(l)), 'không có chiêu giữ mạng thì vẫn nói'); assert.ok(of("Cho'Gath", 'baron', 'Ashe').length);
});
test('gặp Thresh, người kéo từ xa chờ đúng chiêu kéo của Thresh chứ không chờ chiêu đẩy tầm gần', () => {
  const d = match('support', 'Blitzcrank', ['Ornn', 'Vi', 'Orianna', 'Jinx', null], ['Garen', 'Lee Sin', 'Ahri', 'Ashe', 'Thresh']); assert.doesNotMatch(ready(d) + card(d, 'Thresh'), /Thresh đã dùng chiêu 3/); assert.match(ready(d), /chiêu 1 của Thresh/);
});
test('đối thủ cùng đường biết tàng hình thì không gọi là tới gank đường mình; đường khác vẫn phải đề phòng', () => {
  const us = ['Ornn', 'Vi', 'Orianna', 'Jinx', 'Lulu'], them = ['Garen', 'Lee Sin', 'Ahri', 'Ashe', 'Senna'], at = (lane, me) => ready(match(lane, me, us.map((n, i) => LANES[i] === lane ? null : n), them));
  assert.doesNotMatch(at('support', 'Blitzcrank'), /Senna tàng hình tới gank/); assert.doesNotMatch(at('dragon', 'Corki'), /Senna tàng hình tới gank/); assert.match(at('mid', 'Brand'), /đề phòng Senna tàng hình tới gank/);
});
test('chiêu vừa trói vừa kéo nặng hơn chiêu chỉ làm chậm: chờ đúng chiêu kéo', () => {
  const d = match('baron', "Cho'Gath", [null, 'Amumu', 'Syndra', 'Jinx', 'Nami'], ['Garen', 'Lee Sin', 'Swain', 'Caitlyn', 'Soraka']), text = card(d, 'Swain'); assert.match(text, /Swain đã dùng chiêu 3/); assert.doesNotMatch(text, /Swain đã dùng chiêu 2/);
});
test('người không đi rừng không được dặn thay Trừng Phạt khi gặp rừng địch', () => {
  const d = match('baron', "Cho'Gath", [null, 'Darius', 'Syndra', 'Jinx', 'Nami'], ['Garen', 'Lee Sin', 'Ahri', 'Caitlyn', 'Soraka']); assert.doesNotMatch(card(d, 'Lee Sin'), /Trừng Phạt|Rồng/); assert.match(card(d, 'Lee Sin'), /Lee Sin bay tới/);
});
test('đã giữ một chiêu để ngắt thì không bảo dồn mọi chiêu còn lại, mà nêu chiêu nối tiếp', () => {
  const at = dragon => match('jungle', "Cho'Gath", ['Ornn', null, 'Orianna', 'Jinx', 'Lulu'], ['Garen', 'Amumu', 'Ahri', dragon, 'Karma']), held = card(at('Miss Fortune'), 'Karma'), free = card(at('Jinx'), 'Karma');
  assert.doesNotMatch(held, /mọi chiêu còn lại/); assert.match(held, /trúng thì nối chiêu 3/); assert.match(free, /câm lặng/);
});
test('câu mô tả tướng địch nói phải đứng gần thì chiêu được nêu phải có tầm ngắn thật', () => {
  const d = match('dragon', 'Corki', ['Ornn', 'Lee Sin', 'Ahri', null, 'Nami'], ['Garen', 'Amumu', 'Aurelion Sol', 'Jinx', 'Lulu']); assert.doesNotMatch(ready(d) + card(d, 'Aurelion Sol') + runMatch(data, stateOf(d)).threat, /phải ở gần mục tiêu/);
  for (const [n, {threat}] of Object.entries(data.champions)) { const [, key] = threat?.match(/phải ở gần[^.]*dùng ([QWER])(?!\p{L})/u) ?? []; if (key) assert.ok(kitOf(coreOf(data), n).find(k => k.key === key).f.range < 600, threat); }
});
test('chiêu lướt duy nhất đã để dành để thoát thì không bảo giữ cho lúc đồng đội tới gank', () => {
  const gank = (me, lane, jungle) => ready(match(lane, me, LANES.map((l, i) => l === lane ? null : ['Ornn', jungle, 'Ahri', 'Jinx', 'Nami'][i]), ['Garen', 'Amumu', 'Lux', 'Jhin', 'Lulu']));
  const corki = gank('Corki', 'dragon', 'Gwen'); assert.match(corki, /Phối hợp ngay khi Gwen tới gank\./); assert.doesNotMatch(corki, /giữ chiêu cơ động/); assert.match(gank('Master Yi', 'baron', 'Gwen'), /giữ chiêu cơ động/, 'chiêu lướt để áp sát thì vẫn giữ cho lúc gank');
});

/** Như `drafts`, nhưng các đề bên dưới dùng chung một danh sách để khỏi tính lại. */
const pools = new Map(), some = (me, lane, n) => { const k = `${me}|${lane}`; if ((pools.get(k)?.length ?? 0) < n) { const old = pools.get(k) ?? []; pools.set(k, [...old, ...drafts(me, lane, n).slice(old.length)]); } return pools.get(k).slice(0, n); };
/** Đội hình ngẫu nhiên số `i`, người chơi là `me`; vị trí do số đó quyết định. */
const numbered = (me, i) => ({...randomDraft(i, {full: true}), me, id: `${me} ${i}`});
const wins = d => matchOf(d).endings.win.find(x => x.title === 'Cách thắng của đội')?.text ?? '', styleLine = d => seen(d).of('Lối đánh').join(' '), why = d => matchOf(d).fit.reasons.map(r => r.text), board = (d, n) => matchOf(d).targets.find(t => t.name === n);
const LOW = /chỉ áp sát khi có mục tiêu thấp máu|khi địch đã thấp máu/;

test('đội cấu rỉa: người mở giao tranh, có chiêu móc hoặc đỡ đòn không bị dặn chờ mục tiêu thấp máu; sát thủ giữ lời dặn đó', () => {
  const poke = (me, lane = 'baron') => match(lane, me, lane === 'baron' ? [null, 'Nidalee', 'Ziggs', 'Caitlyn', 'Lux'] : ['Jayce', 'Nidalee', null, 'Caitlyn', 'Lux'], ['Garen', 'Vi', 'Ahri', 'Jinx', 'Leona']);
  for (const me of ["Cho'Gath", 'Garen', 'Malphite']) { assert.match(ready(poke(me)), /đứng chắn phía trước/, me); assert.doesNotMatch(ready(poke(me)), LOW, me); }
  for (const i of [9098, 9105, 9180]) assert.doesNotMatch(ready(numbered('Blitzcrank', i)), LOW, `${i}`);
  for (const me of ['Zed', 'Fizz', 'Diana']) assert.match(ready(poke(me, 'mid')), LOW, me);
});
test('nhiệm vụ là bắt một người: cách thắng của đội không bảo tránh giao tranh, không thêm điều kiện thấp máu, không gộp bạn vào việc bảo vệ chủ lực', () => {
  const caits = match('baron', 'Camille', [null, 'Lee Sin', 'Ahri', 'Ezreal', 'Milio'], ['Garen', 'Vi', 'Heimerdinger', 'Caitlyn', 'Lulu']);
  assert.match(matchOf(caits).verdict.title, /^Kết liễu/); assert.doesNotMatch(ready(caits), /tránh giao tranh|Một tướng đẩy đường xa/);
  const glass = match('baron', 'Camille', [null, 'Nidalee', 'Ziggs', 'Ezreal', 'Lux'], ['Garen', 'Vi', 'Ahri', 'Jinx', 'Leona']);
  assert.match(matchOf(glass).verdict.title, /^Kết liễu/); assert.doesNotMatch(ready(glass), LOW);
  const keep = match('baron', 'Camille', [null, 'Maokai', 'Heimerdinger', 'Yunara', 'Braum'], ['Garen', 'Lee Sin', 'Ahri', 'Jinx', 'Nami']);
  assert.match(wins(keep), /Yunara/); assert.doesNotMatch(wins(keep), /^Cả đội bảo vệ/);
  for (const d of some('Camille', 'baron', 30)) { const m = matchOf(d); if (/^(Kết liễu|Bắt)/.test(m.verdict.title)) assert.doesNotMatch(`${wins(d)} ${styleLine(d)}`, /tránh giao tranh|Cả đội bảo vệ|thấp máu/, d.id); else if (m.verdict.title === 'Đẩy đường xa') assert.doesNotMatch(wins(d), /bạn đẩy đường trước/i); }
});
test('đội áp sát: người đánh từ xa không bị gộp vào "cả đội cùng áp sát", câu nêu ai áp sát và việc của bạn', () => {
  let met = 0;
  for (const [me, lane, n] of [['Brand', 'support', 20], ['Brand', 'mid', 25], ['Caitlyn', 'dragon', 30], ['Bard', 'support', 30]]) for (const d of some(me, lane, n)) { assert.doesNotMatch(ready(d), /Cả đội cùng áp sát|chờ cả đội cùng áp sát/, d.id); if (/ áp sát .+, bạn /.test(wins(d))) met++; }
  assert.ok(met > 2, `${met}`); assert.doesNotMatch(ready(numbered('Brand', 505)), /Cả đội cùng áp sát/);
  let near = 0; for (const d of some('Diana', 'mid', 30)) if (/Cả đội cùng áp sát/.test(wins(d))) near++;
  assert.ok(near > 0);
});
test('người mở giao tranh là bạn thì cách thắng gọi là "bạn", là đồng đội thì nêu tên', () => {
  const d = match('support', 'Braum', ['Kennen', 'Diana', 'Teemo', "Kog'Maw", null], ['Garen', 'Kindred', 'Kayle', 'Varus', 'Yuumi']);
  assert.doesNotMatch(ready(d), /khi tướng mở giao tranh chưa có chiêu cuối|một tướng mở giao tranh rồi/);
  let mine = 0, mate = 0;
  for (const me of ['Braum', 'Amumu', 'Lux']) for (const lane of ['support', 'jungle']) for (const x of some(me, lane, 20)) { const w = wins(x), who = matchOf(x).plan.roles.engage; if (!/^Chờ đủ chiêu cuối/.test(w) || !who) continue; assert.ok(w.includes(who === me ? 'bạn mở giao tranh' : `${who} mở giao tranh`), `${x.id}: ${w}`); who === me ? mine++ : mate++; }
  assert.ok(mine && mate, `${mine} ${mate}`);
});
test('đã chọn Sứ Giả thì lối đánh cùng mốc không kéo cả đội tới Rồng', () => {
  let met = 0;
  for (let i = 0; i < 160; i++) {
    const d = numbered('Blitzcrank', 9000 + i); if (d.lane !== 'support' && i % 3) continue;
    const m = matchOf(d); if (m.plan.map.side !== 'baron') continue;
    met++; assert.doesNotMatch(styleLine(d), /Rồng|cửa hang/, d.id);
  }
  assert.ok(met > 20, `${met}`);
  const side = s => { for (let i = 0; i < 300; i++) { const d = numbered('Ahri', i); if (matchOf(d).plan.map.side === s && /Rồng/.test(styleLine(d))) return true; } return false; };
  assert.ok(side('dragon'), 'chọn Rồng thì vẫn nói Rồng');
});

test('cả trận chỉ bảo vệ một người: nhiệm vụ, cách thắng, lý do chọn và câu cuối trận nêu cùng một tên', () => {
  const bad = []; let met = 0, told = 0;
  const check = d => {
    const m = matchOf(d), text = [m.verdict.title, ...seen(d).all, ...[m.reminder].flat(), ...why(d)].join('\n'), names = [...d.allies && Object.values(d.allies)], own = names.find(n => new RegExp(`(?:^Bảo vệ|Đứng cạnh|quay lại giữ|quay về cạnh) ${n.replace('.', '\\.')}`, 'm').test(text));
    if (!own || !['dps', 'burst'].some(t => data.champions[own].tags.includes(t))) return;
    met++;
    for (const n of names) if (n !== own && (text.includes(`Cả đội bảo vệ ${n} `) || text.includes(`để ${n} lại một mình`) || text.includes(`Bảo vệ được ${n} trước`))) bad.push(`${d.id}: ${own} / ${n}`);
    if (text.includes(`Bảo vệ được ${own} trước`)) told++;
  };
  check(match('support', 'Bard', ['Shen', 'Vi', 'Fizz', 'Xayah', null], ['Aatrox', 'Yone', 'Ekko', "Kog'Maw", 'Soraka']));
  check(match('support', 'Braum', ['Kayle', 'Gragas', 'Yone', 'Twitch', null], ['Garen', 'Lee Sin', 'Ahri', 'Ashe', 'Lulu']));
  for (const [me, i] of [['Bard', 5176], ['Bard', 5333], ['Bard', 5261], ["Cho'Gath", 508], ["Cho'Gath", 9514], ['Braum', 9080]]) check(numbered(me, i));
  for (const [me, lane] of [['Bard', 'support'], ['Lulu', 'support'], ['Braum', 'support'], ["Cho'Gath", 'jungle']]) some(me, lane, 25).forEach(check);
  assert.ok(met > 60 && told > 5, `${met} ${told}`); assert.deepEqual(bad.slice(0, 6), []);
});
test('lý do chọn không khen bảo vệ trước người mà thẻ bảo đồng đội phải tự giữ khoảng cách', () => {
  const bad = [];
  for (const d of [numbered('Blitzcrank', 525), ...some('Blitzcrank', 'support', 40)]) { const l = why(d).find(x => /^Bảo vệ được/.test(x)); if (l) for (const foe of Object.values(d.enemies)) if (l.split(' trước ')[1].includes(foe) && card(d, foe).includes(`phải tự giữ khoảng cách với ${foe}`)) bad.push(`${d.id}: ${l}`); }
  assert.deepEqual(bad.slice(0, 4), []);
});

test('bảng mục tiêu: "Mỏng" theo độ bền thật, "Chống chịu cao" không dành cho tướng mỏng, mục tiêu chính luôn là "Ưu tiên hạ gục"', () => {
  const core = coreOf(data), lane = (d, n) => LANES.find(l => d.enemies[l] === n);
  const olaf = match('support', 'Bard', ['Ornn', 'Vi', 'Lux', 'Jinx', null], ['Olaf', 'Rammus', 'Ahri', 'Ashe', 'Soraka']);
  assert.doesNotMatch(board(olaf, 'Olaf').why, /Mỏng/); assert.match(board(olaf, 'Ahri').why, /^Mỏng/);
  const sera = match('baron', 'Camille', [null, 'Diana', 'Fizz', 'Ashe', 'Braum'], ['Sion', 'Kayn', 'Galio', 'Seraphine', 'Sett']);
  assert.equal(matchOf(sera).verdict.title, 'Kết liễu Seraphine'); assert.equal(board(sera, 'Seraphine').act, 'Ưu tiên hạ gục');
  for (const [me, l] of [['Brand', 'support'], ['Corki', 'dragon'], ['Camille', 'baron'], ['Blitzcrank', 'support']]) for (const d of some(me, l, 8)) {
    const m = matchOf(d);
    for (const foe of [null, ...Object.values(d.enemies)]) {
      const x = foe ? runLive(data, m, {...EVEN, foe}) : null, list = x ? x.clash?.targets ?? [] : m.targets, goal = / (?:Kết liễu|vào) (.+)$/.exec(` ${x ? x.task?.title ?? '' : m.verdict.title}`)?.[1];
      for (const t of list) {
        if (/^Mỏng/.test(t.why)) assert.ok(isThin(core, t.name, lane(d, t.name)), `${d.id} ${t.name}: ${t.why}`);
        if (/Chống chịu cao/.test(t.why)) assert.ok(!isThin(core, t.name, lane(d, t.name)), `${d.id} ${t.name}: ${t.why}`);
        if (t.name === goal || t.name === foe) assert.doesNotMatch(t.name === goal ? t.act : '', /Hạ khi tiện|Không dồn chiêu|Buộc dùng hết/, `${d.id} ${foe} mạnh: ${t.name}`);
      }
    }
  }
});
test('"buộc dùng hết chiêu bảo vệ" chỉ dành cho người có chiêu giúp được đồng đội', () => {
  let met = 0;
  for (const d of [numbered('Corki', 9030), numbered('Corki', 9158), ...some('Corki', 'dragon', 30), ...some('Camille', 'baron', 30)]) for (const foe of [null, 'Gragas', 'Blitzcrank']) {
    if (foe && !Object.values(d.enemies).includes(foe)) continue;
    for (const t of foe ? runLive(data, matchOf(d), {...EVEN, foe}).clash?.targets ?? [] : matchOf(d).targets) if (/chiêu bảo vệ/.test(t.act)) { met++; assert.ok(kitOf(coreOf(data), t.name).some(({f}) => ['mend', 'wall'].some(w => f.has.has(w)) || f.has.has('ally') && ['shield', 'save', 'guard', 'mshield', 'cleanse', 'untouchable', 'stasis', 'immune'].some(w => f.has.has(w))), `${d.id}: ${t.name}`); }
  }
  assert.ok(met > 5, `${met}`);
});
test('đã khen hạ được tướng đỡ đòn nào, hoặc dặn hạ tướng gần nhất, thì bảng không bảo đừng dồn chiêu vào đúng người đó', () => {
  const bad = []; let met = 0;
  for (const d of [match('dragon', 'Corki', ['Dr. Mundo', 'Viego', 'Zed', null, 'Karma'], ['Nautilus', 'Volibear', 'Sion', 'Caitlyn', 'Jarvan IV']), ...some('Corki', 'dragon', 30), ...some('Brand', 'mid', 25), ...some('Braum', 'support', 25)]) {
    const l = why(d).find(x => /^Hạ được tướng đỡ đòn/.test(x)) ?? '', near = /hạ lần lượt tướng gần nhất/i.test(seen(d).of('Đối phó').join(' ')), off = matchOf(d).targets.filter(t => t.act === 'Không dồn chiêu').map(t => t.name);
    if (l) met++;
    for (const n of off) if (l.includes(n)) bad.push(`${d.id}: ${l}`);
    if (near && off.length) bad.push(`${d.id}: hạ lần lượt / ${off}`);
  }
  assert.ok(met > 10, `${met}`); assert.deepEqual(bad.slice(0, 5), []);
  const lone = match('support', 'Braum', ['Garen', 'Vi', 'Annie', 'Jinx', null], ['Mordekaiser', 'Volibear', 'Galio', 'Draven', 'Leona']);
  assert.match(seen(lone).of('Đối phó').join(' '), /Draven/); assert.doesNotMatch(ready(lone), /hạ lần lượt tướng gần nhất/);
});
test('giữ chủ lực: người đánh xa không tới được tuyến sau thì không ghi "Có thể áp sát"; khống chế đã dành hết thì không ghi "Khống chế trước"', () => {
  const ashe = foe => match('support', 'Bard', ['Volibear', 'Vi', 'Lux', 'Ashe', null], ['Garen', 'Rammus', foe, 'Lucian', 'Soraka']);
  assert.doesNotMatch(`${board(ashe('Nasus'), 'Lucian').act} ${board(ashe('Nasus'), 'Lucian').why}`, /áp sát|Khống chế trước/); assert.match(board(ashe('Zed'), 'Zed').why, /áp sát|Đe dọa/);
  const full = match('support', 'Bard', ['Ornn', 'Vi', 'Lux', 'Jinx', null], ['Darius', 'Zed', 'Tristana', 'Yasuo', 'Soraka']);
  assert.notEqual(board(full, 'Tristana').act, 'Khống chế trước');
  let free = 0;
  for (const me of ['Lulu', 'Leona', 'Nami', 'Thresh', 'Alistar']) for (const d of some(me, 'support', 15)) if (matchOf(d).targets.some(t => t.act === 'Khống chế trước')) free++;
  assert.ok(free > 0, 'còn khống chế rảnh thì vẫn được nhắc');
});

test('thiếu tướng bảo vệ: chỉ người đang được nhắc tới mới nhận lời giữ khoảng cách', () => {
  const d = match('dragon', 'Corki', ['Ornn', 'Lee Sin', 'Zyra', null, 'Brand'], ['Garen', 'Amumu', 'Lux', 'Jinx', 'Lulu']), gap = x => matchOf(x).plan.gaps.find(g => g.id === 'peel')?.text ?? '';
  assert.match(gap(d), /Zyra và Brand/); assert.doesNotMatch(gap(d), /giữ khoảng cách xa hơn/);
  assert.doesNotMatch(gap(match('dragon', 'Caitlyn', ['Darius', 'Warwick', 'Ekko', null, 'Zyra'], ['Nasus', 'Fizz', 'Yone', 'Zeri', 'Leona'])), /giữ khoảng cách xa hơn/);
  let own = 0; for (const me of ['Jinx', 'Ashe']) for (const x of some(me, 'dragon', 25)) { const g = gap(x); if (g) { own++; assert.match(g, /bảo vệ bạn[^.]*giữ khoảng cách xa hơn/, x.id); } }
  assert.ok(own > 3, `${own}`);
});
test('"gần như chỉ có sát thương vật lý" tính theo bộ chiêu ở đúng đường, không theo nhãn', () => {
  const only = d => matchOf(d).plan.gaps.some(g => g.id === 'ap');
  for (const i of [9001, 527]) assert.equal(only(numbered('Blitzcrank', i)), false, `${i}`);
  assert.equal(only(match('support', 'Blitzcrank', ['Wukong', 'Lee Sin', 'Zed', 'Lucian', null], ['Garen', 'Vi', 'Ahri', 'Jinx', 'Leona'])), true);
});
test('thiếu sát thương liên tục: địch không có tướng đỡ đòn thì không nói khó hạ tướng đỡ đòn', () => {
  const gap = i => matchOf(numbered('Blitzcrank', i)).plan.gaps.find(g => g.id === 'dps')?.text;
  assert.doesNotMatch(gap(513), /tướng đỡ đòn/); assert.match(gap(9517), /khó hạ tướng đỡ đòn/);
});
test('lý do chọn và kế hoạch dùng chung một cách đếm: tướng đỡ đòn, tướng mở giao tranh, tướng bền', () => {
  const nida = me => match('baron', me, [null, 'Nidalee', 'Ziggs', 'Ezreal', 'Lux'], ['Garen', 'Vi', 'Ahri', 'Jinx', 'Leona']);
  assert.match(why(nida('Ornn')).join(' '), /Bổ sung tướng đỡ đòn/); assert.doesNotMatch(why(nida('Camille')).join(' '), /Bổ sung tướng đỡ đòn/);
  const bard = match('support', 'Bard', ['Garen', 'Dr. Mundo', 'Ahri', 'Jinx', null], ['Darius', 'Rammus', 'Lux', 'Ashe', 'Soraka']);
  assert.doesNotMatch(why(bard).join(' '), /mở giao tranh/);
  const bad = [];
  for (const [me, l] of [['Camille', 'baron'], ['Jax', 'baron'], ['Renekton', 'baron'], ['Bard', 'support'], ['Seraphine', 'support'], ['Lux', 'mid'], ['Brand', 'mid'], ['Brand', 'jungle'], ['Vayne', 'dragon']]) for (const d of some(me, l, 20)) {
    const r = why(d).join(' '), all = `${ready(d)} ${matchOf(d).plan.gaps.map(g => g.text).join(' ')}`;
    if (/Bổ sung tướng (?:đỡ đòn|đỡ đòn và mở giao tranh) cho/.test(r) && /(?:Đội không|Không) có tướng đỡ đòn/.test(all)) bad.push(`${d.id}: đỡ đòn`);
    if (/Bổ sung tướng (?:đỡ đòn và )?mở giao tranh/.test(r) && /[Tt]hiếu tướng mở giao tranh/.test(all)) bad.push(`${d.id}: mở giao tranh`);
    if (/Địch ít tướng bền/.test(r) && (/Địch[^.]*(?:nhiều|toàn) tướng đỡ đòn/.test(all) || matchOf(d).targets.filter(t => /Chống chịu cao/.test(t.why)).length > 1)) bad.push(`${d.id}: tướng bền`);
  }
  assert.deepEqual(bad.slice(0, 6), []);
});

test('"Giáp thấp", "Kháng phép thấp" chỉ nói với tướng có chỉ số đó thấp hơn mức thường', () => {
  const core = coreOf(data), names = Object.keys(data.champions), all = names.map(n => measure(core, n)), mean = k => all.reduce((s, m) => s + 100 / (100 + m[k]), 0) / all.length, usual = {armor: mean('armor'), mr: mean('mr')}, bad = []; let low = 0;
  for (const me of names) for (const foe of ['Darius', 'Garen', 'Sett', "Kog'Maw", 'Zoe', 'Brand', 'Vayne', 'Lux']) if (me !== foe) for (const r of versus(data, me, lanesOf(data, me)[0], {baron: foe})) {
    const k = /^Giáp thấp/.test(r.text) ? 'armor' : /^Kháng phép thấp/.test(r.text) ? 'mr' : null;
    if (k) { low++; if (100 / (100 + measure(core, me)[k]) < usual[k]) bad.push(`${me}: ${r.text}`); }
  }
  assert.ok(low > 50, `${low}`); assert.deepEqual(bad.slice(0, 5), []);
  assert.doesNotMatch(why(numbered('Blitzcrank', 505)).join(' '), /Giáp thấp/);
});
test('một tên không vừa nằm trong câu "chịu được" vừa nằm trong câu "độ bền kém tác dụng"', () => {
  const bad = [];
  for (const d of [numbered("Cho'Gath", 509), ...some("Cho'Gath", 'jungle', 25), ...some('Ornn', 'baron', 25)]) { const l = why(d), weak = l.find(x => /kém tác dụng/.test(x)) ?? '', firm = l.find(x => /^(Giáp|Kháng phép) (cao|khá cao)|^Ít sợ sát thương/.test(x)) ?? ''; for (const n of Object.values(d.enemies)) if (weak.includes(n) && firm.includes(n)) bad.push(`${d.id}: ${firm} ‖ ${weak}`); }
  assert.deepEqual(bad.slice(0, 4), []);
});
test('phối hợp của đội địch không gọi đội ta là "địch"', () => {
  let met = 0;
  for (let i = 0; i < 120; i++) for (const p of runMatch(data, randomMatch(i)).team.foePairs) { assert.doesNotMatch(p.text, /(?<!\p{L})địch(?!\p{L})/iu, `${i}: ${p.text}`); if (/đội ta/i.test(p.text)) met++; }
  assert.ok(met > 30, `${met}`);
  for (let i = 0; i < 60; i++) for (const p of runMatch(data, randomMatch(i)).team.pairs) assert.doesNotMatch(p.text, /đội ta/, p.text);
});
test('lý do khắc chế về ăn lính, đi đường chỉ nói khi hai tướng gặp nhau ở đường', () => {
  const LANE = /ăn lính|đi đường|ép đường|(?:đẩy|dọn) lính/, apart = match('baron', 'Corki', [null, 'Lee Sin', 'Ahri', 'Jinx', 'Nami'], ['Garen', 'Amumu', 'Lux', 'Caitlyn', 'Lulu']), face = match('dragon', 'Corki', ['Garen', 'Lee Sin', 'Ahri', null, 'Nami'], ['Ornn', 'Amumu', 'Lux', 'Caitlyn', 'Lulu']);
  const said = d => [...why(d), ...matchOf(d).team.clashes.map(c => c.why)].join(' ');
  assert.match(said(apart), /tầm bắn xa hơn/i); assert.doesNotMatch(said(apart), LANE); assert.match(said(face), /cản trở (?:Corki|bạn) ăn lính/);
  for (const c of data.counters) for (const lane of ['baron', 'mid', 'dragon']) for (const r of versus(data, c.vs, lane, {jungle: c.by})) if (r.kind === 'countered') { assert.doesNotMatch(r.text, LANE); assert.match(r.text, /khắc chế: .{4,}\.$/); }
});
test('"bảo vệ qua giai đoạn đầu" chỉ nói với hai người cùng đường', () => {
  const us = smolder => smolder === 'baron' ? ['Smolder', 'Vi', 'Orianna', 'Jinx', null] : ['Garen', 'Vi', 'Orianna', 'Smolder', null], all = lane => { const m = matchOf(match('support', 'Braum', us(lane), ['Ornn', 'Lee Sin', 'Ahri', 'Ashe', 'Lulu'])); return [...m.team.pairs.map(p => p.text), ...m.fit.reasons.map(r => r.text)].join(' '); };
  assert.doesNotMatch(all('baron'), /qua giai đoạn đầu/); assert.match(all('dragon'), /qua giai đoạn đầu/);
});
test('chiêu hồi máu phải đặt sẵn: câu phối hợp nói cách đặt, ở giao tranh chỉ nêu người đang được giữ', () => {
  const d = match('support', 'Bard', ['Vayne', 'Vi', 'Lux', 'Miss Fortune', null], ['Garen', 'Lee Sin', 'Ahri', 'Ashe', 'Soraka']), text = x => [...seen(x).all, ...matchOf(x).team.pairs.map(p => p.text)].join('\n'), OLD = /(?:Bạn|Bard) bảo vệ [^.]* bằng chiêu 2/;
  assert.doesNotMatch(text(d), OLD); let met = 0;
  for (const x of some('Bard', 'support', 30)) { assert.doesNotMatch(text(x), OLD, x.id); const {plan} = matchOf(x), fight = seen(x).fight.join(' '), who = /đặt sẵn chiêu 2 sau lưng (.+?): cần/i.exec(fight)?.[1]; if (who) { met++; assert.equal(who, plan.keep, x.id); } }
  assert.ok(met > 3, `${met}`);
});

test('thẻ địch: lời khuyên viết sẵn chỉ hiện khi bộ chiêu đang chơi làm được', () => {
  const threat = (me, lane, foe) => { const them = ['Garen', 'Amumu', 'Lux', 'Jinx', 'Braum'], at = lanesOf(data, foe)[0], i = LANES.indexOf(at), us = ['Ornn', 'Vi', 'Orianna', 'Ashe', 'Lulu']; them[i] = foe; us[LANES.indexOf(lane)] = null; return enemyCard(data, runMatch(data, stateOf(match(lane, me, us, them))), foe).threat; };
  for (const me of ['Caitlyn', 'Corki', 'Varus', 'Jhin']) for (const foe of ["Kog'Maw", 'Corki', 'Senna']) if (me !== foe) assert.doesNotMatch(threat(me, 'dragon', foe), /[Áá]p sát (?:trực tiếp|nhanh|sớm)/, `${me} gặp ${foe}`);
  assert.match(threat('Vi', 'jungle', "Kog'Maw"), /Áp sát trực tiếp/);
  assert.doesNotMatch(threat("Cho'Gath", 'baron', 'Vex'), /Tránh dùng chiêu lướt/); assert.match(threat('Yone', 'baron', 'Vex'), /Tránh dùng chiêu lướt/);
  for (const me of ["Cho'Gath", 'Camille']) for (const foe of ['Samira', 'Olaf', 'Yasuo']) assert.doesNotMatch(threat(me, me === 'Camille' && foe === 'Olaf' ? 'baron' : 'baron', foe), /ngừng bắn|thả diều|Buộc Yasuo dùng chiêu 2/, `${me} gặp ${foe}`);
});
test('một địch đang mạnh: luôn có ít nhất một câu bảo bạn làm gì, không chỉ tả chiêu của người đó', () => {
  const us = ['Garen', 'Lee Sin', 'Ahri', null, 'Lulu'], DO = /[Tt]ránh|[Cc]hỉ|[Kk]hông|[Gg]iữ|[Dd]ùng|[Đđ]ánh (?:\S+ ){0,3}từ|[Đđ]ứng|[Ll]ùi|[Cc]hờ|[Nn]é|[Dd]i chuyển|[Dd]ồn|[Ưư]u tiên|[Đđ]i |[Bb]uộc|[Áá]p sát|[Ll]uôn|[Mm]ua|[Kk]hống chế|[Ll]àm|[Pp]há|[Tt]ấn công/, bad = [];
  for (const foe of Object.keys(data.champions)) { if (foe === 'Caitlyn' || us.includes(foe)) continue; const at = lanesOf(data, foe)[0], them = ['Ornn', 'Amumu', 'Lux', 'Jinx', 'Braum']; them[LANES.indexOf(at)] = foe; const d = match('dragon', 'Caitlyn', us, them), l = whenFed(data, d, makePlan(data, d), foe).lines; if (!l.some(x => x.split(/(?<=\.) /).some(s => DO.test(s.replace(new RegExp(`^${foe.replace('.', '\\.')} `), `${foe}|`).replace(/^[^|]*\|(?:dùng|giữ|chặn|né|làm|phá|áp sát)[^.]*\.$/, ''))))) bad.push(`${foe}: ${l.join(' ')}`); }
  assert.deepEqual(bad.slice(0, 8), []);
  const nasus = match('dragon', 'Caitlyn', us, ['Nasus', 'Amumu', 'Lux', 'Jinx', 'Braum']);
  assert.match(whenFed(data, nasus, makePlan(data, nasus), 'Nasus').lines.join(' '), /ngoài tầm|[Kk]hông đấu tay đôi/);
});
test('nhiệm vụ đã nêu người phải đề phòng thì người khác không được gọi là mối đe dọa lớn nhất', () => {
  let met = 0;
  for (const me of ['Caitlyn', 'Jinx']) for (const d of some(me, 'dragon', 40)) { const m = matchOf(d), {title, fight} = m.verdict; if (!/^(Giữ khoảng cách với|Tránh) /.test(title)) continue; met++; for (const e of m.endings.lose) if (/^Mối đe dọa lớn nhất: /.test(e.title)) { const who = e.title.split(': ')[1]; assert.ok(title.includes(who) || fight.includes(who), `${d.id}: ${title} ‖ ${e.title}`); } }
  assert.ok(met > 20, `${met}`);
});

/** Mọi câu trước trận, kèm các cặp phối hợp và lý do chọn. */
const every = d => { const m = matchOf(d); return [...seen(d).all, ...m.team.pairs.map(x => x.text), ...m.fit.reasons.map(r => r.text)].join('\n'); };
test('tướng đang bám vào đồng đội không thể bị nhắm tới: không lý do nào nói ngắt, giữ chân hay áp sát được người đó', () => {
  const core = coreOf(data), names = Object.keys(data.champions), met = id => names.filter(n => meet(core, n, 'Yuumi').gain.some(x => x.id === id));
  for (const id of ['stop', 'grab', 'dive']) assert.deepEqual(met(id), [], id);
  const bard = foe => every(match('support', 'Bard', ['Ornn', 'Vi', 'Lux', 'Jinx', null], ['Darius', 'Rammus', 'Ahri', ...foe]));
  assert.doesNotMatch(bard(['Ashe', 'Yuumi']), /ngắt được chiêu cuối của Yuumi/); assert.match(bard(['Miss Fortune', 'Nami']), /ngắt được chiêu cuối của Miss Fortune/);
  assert.doesNotMatch(every(match('support', 'Yuumi', ['Ornn', 'Lee Sin', 'Ahri', 'Corki', null], ['Garen', 'Amumu', 'Lux', 'Jinx', 'Rakan'])), /dễ bị [^.]*(?:ngắt|giữ chân|áp sát)/i);
});
test('chiêu lướt chỉ tới được đồng đội không phải chiêu lao vào địch trong lý do chọn và cấm', () => {
  const core = coreOf(data), names = Object.keys(data.champions), foes = l => l.map(name => ({name, near: 1}));
  assert.deepEqual(names.filter(n => meet(core, 'Braum', n).gain.some(x => x.id === 'dive') || meet(core, n, 'Braum').gain.some(x => x.id === 'repel')), []);
  assert.ok(!against(core, 'Braum', foes(['Garen', 'Vi', 'Ahri', 'Ashe', 'Nami'])).some(x => ['dive', 'repel'].includes(x.id) && x.mine === (x.id === 'dive')));
  // Rakan có một chiêu nhảy về đồng đội và một chiêu lao vào địch: chỉ chiêu sau được nêu.
  for (const n of ['Jinx', 'Ashe', 'Lux']) assert.deepEqual(meet(core, 'Rakan', n).gain.find(x => x.id === 'dive')?.by, ['W'], n);
  for (const n of ['Leona', 'Nautilus']) assert.ok(meet(core, 'Janna', n).gain.some(x => x.id === 'repel'), n);
});
test('địch ít chiêu cản áp sát và khó áp sát tuyến sau là hai điều ngược nhau: không nêu cả hai', () => {
  const core = coreOf(data), bad = [];
  for (let i = 0; i < 400; i++) { const {me, enemies} = randomDraft(i, {full: true}), l = against(core, me, Object.values(enemies).map(name => ({name, near: 1}))).filter(x => !x.faint && !x.foes.length && (x.id === 'repel' && !x.mine || x.id === 'dive' && x.mine)); if (l.length > 1) bad.push(me); }
  assert.deepEqual(bad, []);
});
test('người có chiêu móc chạm khiên bằng chiêu móc trước, không phải bằng khống chế nối theo sau', () => {
  const d = match('support', 'Blitzcrank', ['Ornn', 'Vi', 'Lux', 'Jinx', null], ['Dr. Mundo', 'Lee Sin', 'Ahri', 'Ashe', 'Nami']), by = (a, b) => meet(coreOf(data), a, b).gain.find(x => x.id === 'shrug')?.vs;
  assert.doesNotMatch(every(d), /Chiêu 3 bị nội tại của Dr\. Mundo chặn/); assert.deepEqual(by('Dr. Mundo', 'Blitzcrank'), ['Q']);
  // Không có chiêu móc thì vẫn là khống chế nặng nhất.
  assert.deepEqual(by('Dr. Mundo', 'Lux'), ['Q']); assert.deepEqual(by('Dr. Mundo', 'Ashe'), ['R']);
});
test('chiêu cuối chỉ dùng được với đồng đội đã kết ước: không đi cùng đường Rồng thì không có ai để dùng, không tính là khống chế', () => {
  const core = coreOf(data), use = (mate, at) => combos(data, 'Kalista', mate, null, at).filter(x => x.by === 'R').map(x => x.id), lock = lane => trouble(core, 'Camille', 'Kalista', lane).some(x => x.key === 'R');
  for (const [mate, lane] of [['Viktor', 'mid'], ['Yasuo', 'mid'], ['Caitlyn', 'dragon'], ['Annie', 'support']]) assert.deepEqual(use(mate, ['baron', lane]), [], mate);
  for (const [mate, lane] of [['Viktor', 'mid'], ['Yasuo', 'mid'], ['Annie', 'support']]) assert.ok(use(mate, ['dragon', lane]).length, mate);
  assert.ok(!lock('baron') && !lock('mid') && lock('dragon') && lock('support') && lock());
  const pit = enemies => riverThreats(core, Object.values(enemies), enemies).caught;
  assert.deepEqual(pit({baron: 'Kalista', support: 'Lulu'}), ['Lulu']); assert.ok(pit({dragon: 'Kalista', support: 'Lulu'}).includes('Kalista'));
});
test('đi cùng đường với Kalista thì người bị kéo về rồi đưa vào địch chính là bạn: câu phối hợp nói đúng như vậy', () => {
  const them = ['Ornn', 'Lee Sin', 'Ahri', 'Ashe', 'Nami'];
  for (const me of ['Brand', 'Blitzcrank', 'Annie', 'Swain']) {
    const text = every(match('support', me, ['Garen', 'Vi', 'Lux', 'Kalista', null], them));
    assert.doesNotMatch(text, /Kalista (?:khống chế|hất tung|giữ chân)[^.]*bằng chiêu cuối,? (?:để )?bạn/, me); assert.match(text, /(?:kéo|đưa) bạn/, me);
  }
  // Không đi cùng đường thì người được đưa vào là hỗ trợ, bạn chỉ nối chiêu.
  assert.match(every(match('mid', 'Brand', ['Garen', 'Vi', null, 'Kalista', 'Leona'], them)), /Kalista khống chế cả nhóm bằng chiêu cuối/);
});
test('bẫy đặt dưới đất không mở đầu cho đồng đội: đồng đội khống chế trước rồi bẫy mới nối theo', () => {
  const core = coreOf(data), names = Object.keys(data.champions), bad = [];
  for (const a of names) for (const b of names) if (a < b) for (const x of pair(core, a, b)) if (['chain', 'deepen', 'hold'].includes(x.id) && x.by && x.by !== 'R' && kitOf(core, x.who[0]).find(k => k.key === x.by).f.has.has('trap')) bad.push(`${x.who} ${x.id} ${x.by}`);
  assert.deepEqual(bad, []);
  const say = me => every(match('dragon', me, ['Garen', 'Lee Sin', 'Ahri', null, 'Swain'], ['Darius', 'Vi', 'Lux', 'Draven', 'Nami']));
  assert.doesNotMatch(say('Caitlyn'), /Bạn khống chế bằng chiêu 2/); assert.doesNotMatch(say('Jinx'), /Bạn khống chế bằng chiêu 3/);
  // Chiêu bắn ra thì vẫn mở đầu được.
  assert.match(say('Ashe'), /Bạn khống chế bằng chiêu cuối, Swain dùng chiêu 3 trói nối tiếp/);
});
test('chiêu đồng đội dùng để mở giao tranh thì đi trước chiêu của mình, không nối theo sau và không giữ cho người khác', () => {
  const d = {...[...Array(200).keys()].map(i => randomDraft(i + 516, {full: true})).find(x => x.lane === 'jungle'), me: "Cho'Gath"}, said = every(d);
  assert.match(said, /Để Sion mở giao tranh bằng chiêu cuối/); assert.match(said, /Sion mở giao tranh bằng chiêu cuối, bạn nối chiêu 1 ngay sau đó/); assert.doesNotMatch(said, /Cho'Gath khống chế cả nhóm bằng chiêu 1, Sion nối chiêu cuối|bạn khống chế[^.]*Sion nối chiêu cuối/i);
  for (const me of ["Cho'Gath", 'Camille']) for (const x of drafts(me, 'baron', 40)) {
    const text = every(x), [, who, key] = text.match(/Để (\p{Lu}[^.]*?) mở giao tranh bằng (chiêu (?:\d|cuối)), sau đó/u) ?? [];
    if (who) assert.doesNotMatch(text, new RegExp(`(?:${me}|[Bb]ạn) [^.]*, ${who} nối ${key}|Để ${who} dùng ${key} giữ chân`), x.id);
  }
});
test('Kalista đi đường Baron không có ai để kéo: không chờ chiêu cuối của Kalista, không tính là khống chế cả nhóm trong hang', () => {
  const at = foes => every(match('baron', 'Camille', team('-,Vi,Orianna,Jinx,Lulu'), team(foes))), bound = /Kalista(?: [^.]*)? dùng chiêu cuối|Kalista đã dùng chiêu cuối|Không tụ trong hang: [^.]*Kalista/;
  assert.doesNotMatch(at('Kalista,Lee Sin,Ahri,Ashe,Nami'), bound); assert.match(at('Garen,Lee Sin,Ahri,Kalista,Leona'), bound);
});
test('hỗ trợ gặp Yuumi: không bảo bắt người đang bám vào đồng đội', () => {
  for (const me of ['Braum', 'Blitzcrank', 'Bard', 'Alistar', 'Amumu']) { const d = match('support', me, team('Ornn,Poppy,Orianna,Jinx,-'), team('Garen,Warwick,Ahri,Ashe,Yuumi')), t = every(d); assert.doesNotMatch(t, /[Bb]ắt Yuumi|ngắt được chiêu cuối của Yuumi|Yuumi áp sát/, me); assert.match(card(d, 'Yuumi'), /Không nhắm được Yuumi khi Yuumi bám vào đồng đội/, me); }
});
test('tăng được tốc độ đánh cho Master Yi thì vẫn theo sau Master Yi, không bảo đứng cạnh người tự lao vào', () => {
  const lulu = every(match('support', 'Lulu', team('Ornn,Master Yi,Orianna,Jhin,-'), team("Garen,Lee Sin,Ahri,Kai'Sa,Nami")));
  assert.match(lulu, /Bảo vệ Master Yi/); assert.match(lulu, /Đi sau Master Yi/); assert.doesNotMatch(lulu, /Đứng cạnh Master Yi/);
  // Đội có xạ thủ sống bằng đòn đánh: Master Yi đang mạnh hơn hẳn thì vẫn là người được theo.
  const both = match('support', 'Lulu', team('Garen,Master Yi,Lux,Jinx,-'), team('Darius,Lee Sin,Ahri,Ashe,Nami')), fed = live(both, {ally: 'Master Yi'}).join('\n');
  assert.match(runLive(data, matchOf(both), {...EVEN, ally: 'Master Yi'}).clash.title, /Bảo vệ Master Yi/); assert.match(fed, /Đi sau Master Yi/); assert.doesNotMatch(fed, /Đứng cạnh Master Yi/);
  assert.match(runLive(data, matchOf(both), {...EVEN, ally: 'Jinx'}).clash.title, /Bảo vệ Jinx/);
});
test('Olaf ở cùng đường: nói rõ chiêu nào sẽ phí khi Olaf miễn khống chế, không chen câu đó vào giao tranh nhắm người khác', () => {
  const camille = match('baron', 'Camille', team('-,Vi,Orianna,Jinx,Lulu'), team("Olaf,Lee Sin,Ahri,Kai'Sa,Nami"));
  assert.match(ready(camille), /Từ cấp 5, không dùng chiêu 3 lên Olaf khi Olaf dùng chiêu cuối: chiêu này miễn khống chế/);
  assert.equal(ready(camille).match(/miễn khống chế/g).length, 1);
});
test('chiêu ngắt chiêu cuối chỉ có một việc: câu đầu trận về người khác không dùng chiêu đó', () => {
  for (const d of Array.from({length: 120}, (_, i) => ({...randomDraft(i, {full: true}), id: i}))) {
    const p = makePlan(data, d), fight = p.phases.find(x => x.id === 'fight').lines.join(' '), [, key, who] = fight.match(/[Gg]iữ ([QWER]) để ngắt R của ([^.,]+)/u) ?? [];
    if (who) for (const t of p.threats) if (t.name !== who) assert.ok(!new RegExp(`^(?:Giữ|Dùng) ${key} để `).test(t.tip ?? ''), `#${d.id} ${d.me}: ${t.tip}`);
  }
});
test('bẫy nối theo khống chế: mục tiêu còn di chuyển thì đặt trước hướng đi, đứng yên thì đặt dưới chân', () => {
  const at = (jungle, support) => every(match('dragon', 'Caitlyn', ['Garen', jungle, 'Lux', null, support], ['Darius', 'Lee Sin', 'Ahri', 'Jinx', 'Nami']));
  assert.match(at('Vi', 'Lulu'), /Lulu khống chế bằng chiêu 2, (?:bạn|Caitlyn) đặt bẫy chiêu 2 chặn hướng đi/); assert.match(at('Warwick', 'Nautilus'), /Warwick dùng chiêu 3 trước, bạn đặt bẫy chiêu 2 chặn hướng đi/);
  assert.match(at('Vi', 'Morgana'), /Morgana khống chế bằng chiêu 1, (?:bạn|Caitlyn) đặt bẫy chiêu 2 nối tiếp/); assert.doesNotMatch(at('Fiddlesticks', 'Lulu'), /Fiddlesticks dùng chiêu 1 trước, bạn đặt bẫy chiêu 2 (?:ngay dưới chân|nối tiếp)/);
});
test('Yunara biến hình rồi mới lướt được: không bảo chờ chiêu cuối của Yunara rồi mới khống chế, cũng không nói Yunara không có chiêu thoát', () => {
  for (const [me, lane] of [['Aatrox', 'baron'], ['Alistar', 'support'], ['Blitzcrank', 'support'], ['Master Yi', 'jungle']]) { const d = match(lane, me, team('Ornn,Vi,Orianna,Jinx,Nami').map((n, i) => LANES[i] === lane ? null : n), team('Yunara,Sett,Lux,Ashe,Leona')), d2 = {...d, enemies: {...d.enemies, baron: 'Garen', dragon: 'Yunara'}}; for (const x of [d, d2]) for (const l of [...every(x).split('\n'), ...live(x, {foe: 'Yunara'})]) if (!/[Tt]rước cấp 5/.test(l)) assert.doesNotMatch(l, /Yunara[^.]*(?:không|hết) (?:có )?chiêu (?:thoát|cơ động)|Nhắm Yunara trước: tướng này không có/, `${me}: ${l}`); }
  for (const [me, lane] of [['Brand', 'mid'], ['Ahri', 'mid'], ['Camille', 'baron'], ['Blitzcrank', 'support']]) assert.doesNotMatch(every(match(lane, me, team('Ornn,Vi,Orianna,Jinx,Nami').map((n, i) => LANES[i] === lane ? null : n), team('Garen,Lee Sin,Syndra,Yunara,Lulu'))), /(?:khi|[Cc]hờ) Yunara (?:đã )?dùng chiêu cuối/, me);
});
test('mở giao tranh bằng chiêu nào thì không còn giữ chiêu đó để ngắt chiêu cuối', () => {
  for (const me of ['Alistar', 'Leona', 'Amumu', 'Camille']) for (const x of drafts(me, me === 'Camille' ? 'baron' : me === 'Amumu' ? 'jungle' : 'support', 40)) {
    const fight = makePlan(data, x).phases.find(y => y.id === 'fight').lines, open = fight.find(l => /^Mở giao tranh/.test(l)), kept = fight.map(l => /^Giữ ([QWER]) để ngắt/.exec(l)?.[1]).find(Boolean);
    if (open && kept) assert.doesNotMatch(open, new RegExp(`(?:dùng|nối|bắn) ${kept}\\b`), `${x.id}: ${fight.join(' ')}`);
  }
});
test('Annie: lượt chiêu cuối thứ hai giữ để ngắt thì choáng của nội tại dùng chiêu khác', () => {
  let n = 0;
  for (const x of drafts('Annie', 'mid', 60)) {
    const fight = makePlan(data, x).phases.find(y => y.id === 'fight').lines.join(' ');
    if (/Giữ lượt R thứ hai để ngắt/.test(fight)) { n++; assert.match(fight, /lượt này hất tung, không cần nội tại/, x.id); }
  }
  assert.ok(n > 0);
});
test('người dồn chiêu từ xa giữ khống chế để ngắt chiêu cuối thì thẻ tướng đang mạnh không dùng chiêu đó lên người khác', () => {
  for (const me of ['Ahri', 'Brand', 'Annie']) for (const x of drafts(me, 'mid', 20)) {
    const key = /Giữ chiêu (\d) để ngắt chiêu cuối của ([^,.:]+)/.exec(ready(x)); if (!key) continue;
    for (const foe of Object.values(x.enemies).filter(f => f !== key[2])) for (const l of live(x, {foe}).filter(y => y.includes(foe))) assert.doesNotMatch(l, new RegExp(`sau đó (?:dùng|bắn) chiêu ${key[1]}(?! của)`), `${x.id} ${foe}: ${l}`);
  }
});
test('chiêu cuối đã giữ cho người áp sát thì không dặn cách dùng lên người khác', () => {
  let n = 0;
  for (const x of drafts('Ashe', 'dragon', 60)) {
    const fight = makePlan(data, x).phases.find(y => y.id === 'fight').lines.join(' '); if (!/giữ R để làm choáng/.test(fight)) continue;
    n++; const other = /Chỉ dùng R lên (.+?) khi/.exec(fight)?.[1]; if (other) assert.match(fight, new RegExp(`giữ R để làm choáng[^.]*${other}`), x.id);
  }
  assert.ok(n > 0);
});
test('Fiddlesticks: chiêu cuối đi từ chỗ khuất, không bao giờ bị giữ để ngắt chiêu hay để né', () => {
  let lead = 0, turn = 0, wait = 0;
  for (const x of drafts('Fiddlesticks', 'jungle', 60)) {
    const text = ready(x);
    assert.doesNotMatch(text, /(?:^|[.,:;] |bạn )[Gg]iữ chiêu cuối (?:của bạn )?để|dùng chiêu cuối (?:của bạn )?để né/m, x.id);
    // Chiêu 1 mở đường cho chiêu 2, chiêu 3 còn rảnh để ngắt: không dặn giữ cả chiêu 1 để ngắt ai.
    assert.doesNotMatch(text, /(?:^|[.,:;] |bạn )[Gg]iữ chiêu 1 để ngắt/m, x.id);
    if (/^Nấp cạnh/m.test(text)) { turn++; assert.doesNotMatch(text, /giữ khoảng cách tối đa|Giữ khoảng cách với/, x.id); }
    if (/Mở giao tranh bằng chiêu cuối từ chỗ khuất, nhắm vào/.test(text)) { lead++; assert.doesNotMatch(text, /giữ khoảng cách tối đa/, x.id); }
    // Vận chiêu cuối để vào cùng người mở thì không kịp đứng duy trì chiêu 2 đúng lúc đó.
    const opener = /Khi ([^,.]+?) mở giao tranh[^,.]*, vận chiêu cuối/.exec(text); if (opener) { wait++; assert.ok(!text.includes(`Duy trì chiêu 2 ngay khi ${opener[1]}`), `${x.id}: ${opener[1]}`); }
  }
  assert.ok(lead > 3 && turn > 3 && wait > 3, `${lead} ${turn} ${wait}`);
});
test('gặp Fiddlesticks: cắm mắt chỗ khuất, không dặn ngắt hay né chiêu cuối đã vận xong từ xa', () => {
  let n = 0;
  for (const me of ['Ahri', 'Ashe', 'Darius']) for (const x of drafts(me, me === 'Ahri' ? 'mid' : me === 'Ashe' ? 'dragon' : 'baron', 40)) {
    const d = {...x, enemies: {...x.enemies, jungle: 'Fiddlesticks'}}; if (Object.values(x.allies).includes('Fiddlesticks') || Object.entries(x.enemies).some(([l, f]) => l !== 'jungle' && f === 'Fiddlesticks')) continue;
    const text = ready(d); assert.doesNotMatch(text, /ngắt chiêu cuối của Fiddlesticks|né chiêu cuối của Fiddlesticks|Đứng ngoài tầm chiêu cuối của Fiddlesticks/, x.id); if (/Fiddlesticks.*chỗ khuất|[Cc]ắm mắt.*Fiddlesticks/.test(text)) n++;
  }
  assert.ok(n > 20, String(n));
});
