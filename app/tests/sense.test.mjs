// Những câu từng sai khi soát lại các tướng đã làm: nói nhầm vai, chờ nhầm chiêu, giao một chiêu hai việc.
import test from 'node:test';
import assert from 'node:assert/strict';
import {data, draft, randomDraft, randomMatch, seen, stateOf, LANES} from './load.mjs';
import {runMatch, enemyCard} from '../src/match.js';
import {runLive} from '../src/live.js';
import {readTeam} from '../src/team.js';
import {suggestBans, suggestPicks} from '../src/pick.js';
import {rhythm} from '../src/lab.js';
import {coreOf} from '../src/tell.js';
import {makePlay} from '../src/play.js';
import {laneReason, raidLine} from '../src/lane.js';
import {clashPlan, fleeOf} from '../../lab/clash.js';
import {riverThreats} from '../../lab/epic.js';
import {exits} from '../../lab/lane.js';
import {kitOf} from '../../lab/unit.js';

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
  const line = ready(match('mid', 'Akshan', ['Garen', 'Lee Sin', null, 'Jinx', 'Nami'], ['Shen', 'Vi', 'Yasuo', 'Xayah', 'Lulu'])).split('\n').find(l => /Dùng chiêu cuối kết liễu/.test(l));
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
