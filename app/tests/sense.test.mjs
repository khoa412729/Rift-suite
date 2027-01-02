// Những câu từng sai khi soát lại các tướng đã làm: nói nhầm vai, chờ nhầm chiêu, giao một chiêu hai việc.
import test from 'node:test';
import assert from 'node:assert/strict';
import {data, draft, randomDraft, randomMatch, seen, stateOf, LANES} from './load.mjs';
import {runMatch, enemyCard} from '../src/match.js';
import {runLive} from '../src/live.js';
import {readTeam} from '../src/team.js';
import {suggestBans, suggestPicks, versus} from '../src/pick.js';
import {rhythm} from '../src/lab.js';
import {coreOf} from '../src/tell.js';
import {makePlan, makePlay, whenFed} from '../src/play.js';
import {lanesOf} from '../src/base.js';
import {clashPlan, fleeOf} from '../../lab/clash.js';
import {riverThreats} from '../../lab/epic.js';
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
  const us = ['Garen', 'Lee Sin', 'Ahri', null, 'Lulu'], DO = /[Tt]ránh|[Cc]hỉ|[Kk]hông|[Gg]iữ|[Dd]ùng|[Đđ]ánh từ|[Đđ]ứng|[Ll]ùi|[Cc]hờ|[Nn]é|[Dd]i chuyển|[Dd]ồn|[Ưư]u tiên|[Đđ]i |[Bb]uộc|[Áá]p sát|[Ll]uôn|[Mm]ua|[Kk]hống chế|[Ll]àm|[Pp]há|[Tt]ấn công/, bad = [];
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
