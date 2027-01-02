import test from 'node:test';
import assert from 'node:assert/strict';
import {data, LANES, draft, randomDraft, stateOf, wordCount} from './load.mjs';
import {makePlan, planText} from '../src/play.js';
import {lanesOf} from '../src/base.js';
import {formation, targets} from '../src/field.js';
import {fightLines} from '../src/fight.js';
import {enemyCard, runMatch} from '../src/match.js';
import {runLive} from '../src/live.js';
import {leaveLines} from '../src/now.js';
import {coreOf} from '../src/tell.js';
import {isThin} from '../../lab/fight.js';

const five = l => Object.fromEntries(LANES.map((k, i) => [k, l[i]]).filter(([, n]) => n));
const plan = (lane, me, allies, enemies, opt) => makePlan(data, draft({lane, me, allies: five(allies), enemies: five(enemies)}), opt);
const lines = p => [p.win, p.job, p.dont, ...p.phases.flatMap(x => x.lines), ...p.map.times.flatMap(t => t.lines), p.map.steal, p.power?.text, ...p.threats.map(t => t.text), ...p.lanes.map(l => l.why), p.states.behind, p.states.even, p.states.ahead].filter(Boolean);

test('kế hoạch đủ phần như app cũ: cách thắng, việc của mình, vai trò, năm giai đoạn, mục tiêu, tướng nguy hiểm, các đường, ba thế trận', () => {
  const p = plan('jungle', 'Rammus', ['Gragas', null, 'Orianna', 'Ezreal', 'Thresh'], ['Garen', 'Lee Sin', 'Yasuo', 'Jinx', 'Leona']);
  assert.ok(p.win && p.job && p.dont);
  assert.deepEqual(p.phases.map(x => x.id), ['early', 'gank', 'mid', 'fight', 'late']);
  assert.ok(p.phases.every(x => x.lines.length));
  assert.equal(p.roles.carry, 'Ezreal');
  assert.ok(['Rammus', 'Gragas', 'Thresh'].includes(p.roles.engage));
  assert.equal(p.threats.length, 5);
  assert.equal(p.lanes.length, 4);
  assert.ok(p.map.times.length > 2 && p.power.us.length === 3);
});

test('mẹo đánh đúng cặp cùng đường được đưa vào đầu trận', () => {
  const early = p => p.phases[0].lines.join(' ');
  assert.match(early(plan('mid', 'Ahri', [], [null, null, 'Yasuo'])), /từ ngoài đợt lính, chờ Yasuo dùng W/);
  assert.match(early(plan('support', 'Braum', [], [null, null, null, 'Miss Fortune'])), /nảy sang người phía sau/);
  for (const [me, vs, text] of data.duels) {
    const lane = LANES.find(l => data.builds[me][l]);
    assert.ok(data.champions[me] && data.champions[vs] && lane && wordCount(text) <= 25, `${me} ${vs}`);
  }
});

test('đi rừng: đổi phía bùa Đỏ thì đổi bùa bắt đầu, cùng một đường muốn gank', () => {
  const at = red => plan('jungle', 'Vi', ['Garen', null, 'Orianna', 'Jhin', 'Leona'], ['Shen', 'Lee Sin', 'Ahri', 'Jinx', 'Soraka'], {red}).path;
  assert.equal(at('baron').start, 'Đỏ');
  assert.equal(at('dragon').start, 'Xanh');
  assert.equal(at('baron').gank, at('dragon').gank);
  assert.match(at('baron').text, /đường Rồng/);
  assert.equal(plan('mid', 'Ahri', [], []).path, null);
});

test('các đường: khắc chế thật thì nói lợi hay khó cho đúng bên', () => {
  const p = plan('mid', 'Orianna', ['Nasus', 'Lee Sin', null, 'Jinx', 'Lulu'], ['Darius', 'Master Yi', 'Zed', 'Ezreal', 'Karma']);
  const at = l => p.lanes.find(x => x.lane === l);
  assert.equal(at('baron').edge, -1);
  assert.match(at('baron').why, /Darius/);
  assert.equal(at('jungle').edge, 1);
  assert.match(at('jungle').why, /Master Yi/);
});

test('mới biết một phần đội hình: không phán bừa, không trống trang', () => {
  const p = plan('baron', 'Garen', [], []);
  assert.equal(p.power, null);
  assert.deepEqual([p.threats, p.lanes], [[], []]);
  assert.ok(p.job && p.phases[0].lines.length && p.phases.find(x => x.id === 'fight').lines.length);
  assert.doesNotMatch(lines(p).join(' '), /Đội (bạn )?(toàn|thiếu|mạnh)|Địch (nhiều|mạnh)/);
});

test('1.500 đội hình: câu nào cũng ngắn, trọn câu, không lặp lại nhau', () => {
  for (let i = 0; i < 1500; i++) {
    const d = randomDraft(i, {full: i % 2 === 0}), p = makePlan(data, d, {red: i % 3 ? 'baron' : 'dragon'}), all = lines(p), at = `#${i} ${d.me}`;
    for (const l of all) {
      assert.ok(wordCount(l) <= 25, `${at} ${wordCount(l)}: ${l}`);
      assert.match(l, /^[A-ZĐÀ-Ỹ].*[.!]$/, `${at}: ${l}`);
      assert.doesNotMatch(l, /undefined|NaN|null|[{}]|\.\.|\s[.,]/, `${at}: ${l}`);
    }
    const flow = p.phases.flatMap(x => x.lines);
    assert.equal(new Set(flow).size, flow.length, `${at} lặp: ${flow.join(' | ')}`);
    const t = planText(data, d, p);
    assert.ok(t.includes(d.me) && t.length < 1650, `${at} ${t.length}`);
  }
});

test('lời khuyên hợp với vị trí: chỉ người đi rừng dùng Trừng Phạt, mẹo đầu trận không lẫn giữa đi rừng và đi đường', () => {
  for (let i = 0; i < 400; i++) {
    const d = randomDraft(i + 3000, {full: true}), p = makePlan(data, d);
    if (d.lane !== 'jungle') assert.doesNotMatch([...p.map.times.flatMap(t => t.lines), ...p.map.wards, p.map.steal].join(' '), /Trừng Phạt/, `#${i} ${d.me} ${d.lane}`);
    const names = planText(data, d, p).match(/^Vai trò: (.*)\.$/m)?.[1].replace(/\([^)]*\)/g, '').split(',').map(x => x.trim()) ?? [];
    assert.equal(new Set(names).size, names.length, `#${i} mỗi người chỉ nêu một lần: ${names}`);
  }
  for (const [n, c] of Object.entries(data.champions)) {
    const lanes = lanesOf(data, n);
    if (lanes.includes('jungle') && lanes.length > 1) assert.doesNotMatch(c.early, /ăn lính|rừng tới|gank|dọn rừng/, `${n}: ${c.early}`);
  }
});

test('câu trận nào cũng giống nhau thì bỏ', () => {
  const seen = {};
  for (let i = 0; i < 400; i++) {
    const p = makePlan(data, randomDraft(i, {full: true}));
    for (const l of new Set(lines(p))) seen[l] = (seen[l] ?? 0) + 1;
    assert.ok(!p.phases.flatMap(x => x.lines).some(l => /^Đề phòng nhất/.test(l)), 'chỉ nêu tên mà không nói đề phòng điều gì thì vô ích');
  }
  assert.deepEqual(Object.entries(seen).filter(([l, n]) => n > 300), []);
});

test('đội thiếu tướng mở giao tranh thì không câu nào bảo mở giao tranh', () => {
  let seen = 0;
  for (let i = 0; i < 1500; i++) {
    const d = randomDraft(i), p = makePlan(data, d);
    if (!p.gaps.some(g => g.id === 'engage')) continue;
    seen++;
    const about = new Set(p.threats.map(t => t.text)), said = [...lines(p), p.goal, p.worry?.fix, p.pair, p.bare, p.also].filter(t => t && !about.has(t) && !/hiếu tướng mở giao tranh|chiêu cuối mở giao tranh của địch/.test(t));
    for (const t of said) assert.doesNotMatch(t, /mở giao tranh/i, `#${i} ${d.me}: ${t}`);
    assert.equal(p.roles.engage, null, `#${i}: không được chỉ định ${p.roles.engage} mở giao tranh`);
  }
  assert.ok(seen > 300);
});

test('tướng đỡ đòn không có chiêu mở giao tranh: nhường việc đó cho đồng đội, còn mình đứng trước đỡ đòn', () => {
  const p = plan('baron', 'Garen', [null, 'Vi', 'Orianna', 'Jhin', 'Leona'], ['Shen', 'Lee Sin', 'Ahri', 'Jinx', 'Soraka']);
  assert.ok(['hold', 'brawl'].includes(p.kind), p.kind);
  assert.notEqual(p.roles.engage, 'Garen');
  assert.match(p.job, /đỡ đòn|cùng đội|cùng đồng đội/);
  assert.equal(plan('baron', 'Malphite', [null, 'Vi', 'Orianna', 'Jhin', 'Lulu'], ['Shen', 'Lee Sin', 'Ahri', 'Jinx', 'Soraka']).kind, 'open');
});

test('câu giao tranh, sơ đồ và phân công nói cùng một điều: được dặn ở lại thì không bị vẽ lên trước, không bị giao mở giao tranh', () => {
  const dive = ['Camille', "Kha'Zix", 'Zed', 'Samira', 'Pyke'];
  for (const [lane, us] of [['jungle', ['Ornn', 'Volibear', 'Orianna', 'Jinx', 'Lulu']], ['support', ['Ornn', 'Vi', 'Orianna', 'Jinx', 'Leona']]]) {
    const {[LANES.indexOf(lane)]: me} = us, d = draft({lane, me, allies: Object.fromEntries(LANES.map((l, i) => [l, us[i]]).filter(([l]) => l !== lane)), enemies: Object.fromEntries(LANES.map((l, i) => [l, dive[i]]))}), p = makePlan(data, d), f = formation(data, d, p);
    assert.equal(p.task.title, 'Bảo vệ Jinx', me);
    assert.equal(f.ring, 'Jinx', me);
    assert.match(f.links.find(x => x.kind === 'mine').text, /^Bạn chặn /, me);
    assert.notEqual(p.roles.engage, me);
  }
  for (let i = 0; i < 400; i++) {
    const d = randomDraft(i + 500, {full: true}), p = makePlan(data, d), l = p.phases.find(x => x.id === 'fight').lines.join(' '), [, who] = l.match(/Để ([^.,]+?) mở giao tranh bằng/) ?? [];
    if (who) assert.equal(p.roles.engage, who, `#${i} ${d.me}: ${l}`);
    if (/^Đứng cạnh /.test(p.bare)) assert.notEqual(p.roles.engage, d.me, `#${i} ${d.me}: ${l}`);
  }
});

test('câu giao tranh không tự mâu thuẫn, không nhắc lại một chiêu cứu mạng, và đúng cách dùng chiêu', () => {
  for (let i = 0; i < 700; i++) {
    const d = randomDraft(i + 2000, {full: true}), p = makePlan(data, d), l = p.phases.find(x => x.id === 'fight').lines, all = l.join(' '), at = `#${i} ${d.me}: ${all}`, away = p.task.title.match(/^Giữ khoảng cách với (.*)$/)?.[1];
    if (away) assert.ok(!all.includes(`chuyển sang ${away} khi`), at);
    assert.doesNotMatch(all, /Đứng gần (Shen|Soraka): R/, at);
    const [, key, who] = all.match(/([QWER]) của (Shen|Soraka|Zilean|Kayle|Taric|Lulu) (?:giữ mạng cho bạn|cứu được từ xa)/) ?? [];
    if (who) assert.ok(!l.some(t => t.startsWith(`${who} `) && new RegExp(`(?<![\\p{L}])${key}(?![\\p{L}])`, 'u').test(t)), at);
    if (d.me === 'Jarvan IV' && /hất tung/.test(l[0])) assert.match(l[0], /E (rồi|và) Q/, at);
  }
});

test('một chiêu đã dặn giữ cho việc này thì câu phối hợp không giao thêm việc khác', () => {
  let held = 0;
  for (let i = 0; i < 700; i++) {
    const d = randomDraft(i + 4000, {full: true}), l = makePlan(data, d).phases.find(x => x.id === 'fight').lines, pair = l.find(t => t.startsWith(`${d.me} `)), keys = [...l.filter(t => t !== pair).join(' ').matchAll(/(?<!\p{L})giữ (?:([QWER]) và )?([QWER]) để/giu)].flatMap(x => [x[1], x[2]]).filter(Boolean);
    if (keys.length) held++;
    if (pair) for (const k of keys) assert.doesNotMatch(pair, new RegExp(`(?<![\\p{L}'])${k}(?![\\p{L}'])`, 'u'), `#${i} ${d.me}: ${l.join(' ')}`);
  }
  assert.ok(held > 200, `${held}`);
});

test('bảng mục tiêu và khu dành chiêu dùng đúng chiêu mà câu giao tranh đã giao', () => {
  const bad = [], keysIn = t => [...t.matchAll(/(?<![\p{L}'])[QWER](?![\p{L}'])/gu)].map(x => x[0]);
  let held = 0;
  const check = (d, i) => {
    const p = makePlan(data, d), foes = Object.values(d.enemies), rows = targets(data, d, p);
    const given = {};
    for (const line of p.phases.find(x => x.id === 'fight').lines) {
      // "Giữ W để biến hình Zed khi áp sát", "Dành R cho lúc Kha'Zix dồn sát thương": chiêu này đã có người nhận.
      const [, key, rest] = line.match(/(?:giữ|dành) ([QWER]) (.+)/i) ?? [], who = key && foes.filter(n => rest.includes(n));
      if (!who?.length || line.startsWith(`${d.me} `)) continue;
      held++;
      if (/áp sát|dồn sát thương|^để ngắt/.test(rest)) for (const n of who) (given[n] ??= []).push(key);
      for (const t of p.threats) if (!who.includes(t.name) && new RegExp(`^Giữ ${key} `).test(t.tip ?? '')) bad.push(`#${i} ${d.me}: ${line} | ${t.tip}`);
    }
    // Một người có thể nhận hai chiêu (khống chế và cứu mạng): bảng ghi một trong hai là đủ.
    for (const [n, keys] of Object.entries(given)) { const {act} = rows.find(r => r.name === n); if (/^Giữ [QWER]/.test(act) && !keysIn(act).some(k => keys.includes(k))) bad.push(`#${i} ${d.me}: dành ${keys.join(', ')} cho ${n} | ${act}`); }
  };
  check(draft({lane: 'support', me: 'Lulu', allies: {baron: 'Ornn', jungle: 'Vi', mid: 'Orianna', dragon: 'Jinx'}, enemies: {baron: 'Camille', jungle: "Kha'Zix", mid: 'Zed', dragon: 'Samira', support: 'Pyke'}}), 'Lulu');
  for (let i = 0; i < 600; i++) check(randomDraft(i + 9000, {full: true}), i);
  assert.ok(held > 200, `${held}`);
  assert.deepEqual(bad.slice(0, 6), [], `${bad.length} trên ${held} câu`);
});

test('câu "địch không có mục tiêu mỏng" đúng với cả đội địch, và chiêu cuối của Yasuo chờ có người hất tung', () => {
  const core = coreOf(data), wrong = [];
  for (let i = 0; i < 1500; i++) {
    const d = randomDraft(i, {full: true}), x = fightLines(data, d), thin = Object.entries(d.enemies).filter(([l, n]) => isThin(core, n, l)).map(([, n]) => n);
    if (thin.length && [...x?.lines ?? [], x?.task?.why ?? ''].some(t => /không có mục tiêu mỏng/i.test(t))) wrong.push(`#${i} ${d.me}: ${thin}`);
  }
  assert.deepEqual(wrong.slice(0, 5), [], `${wrong.length} trận`);
  const yasuo = baron => { const d = draft({lane: 'mid', me: 'Yasuo', allies: {baron, jungle: 'Master Yi', dragon: 'Jinx', support: 'Sona'}, enemies: five(['Renekton', 'Lee Sin', 'Lux', 'Ashe', 'Soraka'])}); return makePlan(data, d).phases.find(p => p.id === 'fight').lines; };
  assert.ok(yasuo('Garen').includes('Dùng R ngay khi Q hất tung được địch.'), yasuo('Garen').join(' '));
  assert.ok(yasuo('Malphite').includes('Dùng R ngay khi R của Malphite hất tung địch.'), yasuo('Malphite').join(' '));
  assert.doesNotMatch(yasuo('Garen').join(' '), /hất tung bằng R/);
  assert.equal(yasuo('Malphite').filter(t => /hất tung địch|tạo điều kiện/.test(t)).length, 1, 'không nói hai lần cùng một cách phối hợp');
});

test('không gọi ai là mạnh ở đầu trận khi người đó yếu hơn ở đường của mình', () => {
  let seen = 0;
  for (let i = 0; i < 500; i++) {
    const d = randomDraft(i + 9000, {full: true}), plan = makePlan(data, d), said = plan.win.match(/^(.+) mạnh ở đầu trận:/)?.[1];
    if (!said) continue;
    seen++;
    for (const e of plan.lanes) if (e.marks.slice(0, 3).filter(x => x < 0).length > 1) for (const n of e.us) assert.ok(!said.split(' và ').includes(n === d.me ? 'Bạn' : n), `#${i} ${d.me}: "${plan.win}" nhưng ${n} yếu hơn ${e.them}`);
  }
  assert.ok(seen > 20, `${seen}`);
});

// Tướng mở giao tranh gần như không gây sát thương: chiêu nào hứa cho ai thì thẻ từng tướng địch phải nói đúng như vậy.
const HERD = (dragon, support, more = {}) => ({baron: 'Garen', jungle: 'Lee Sin', mid: 'Ahri', dragon, support, ...more});
const cow = (enemies, lane = 'support', allies = {baron: 'Ornn', jungle: 'Vi', mid: 'Orianna', dragon: 'Jinx', support: 'Lulu'}) => { const {[lane]: _, ...rest} = allies; return runMatch(data, stateOf(draft({lane, me: 'Alistar', allies: rest, enemies}))); };
test('thẻ từng tướng địch không hứa lại chiêu khống chế đã dành cho người khác trong giao tranh', () => {
  const m = cow(HERD("Kai'Sa", 'Katarina')), card = n => enemyCard(data, m, n).lines.map(l => l.text).join(' ');
  assert.match(card('Lee Sin'), /Khi Lee Sin áp sát Jinx, dùng chiêu 2 đẩy Lee Sin ra xa/); assert.doesNotMatch(card('Lee Sin'), /chiêu 1/);
  assert.match(card('Katarina'), /ngắt chiêu cuối của Katarina/); assert.doesNotMatch(card('Katarina'), /chiêu 2/);
  const fight = m.phases.find(p => p.id === 'late').lines.map(l => l.text);
  assert.ok(fight.some(l => /giữ chiêu 1 để ngắt chiêu cuối của Katarina/.test(l)), fight.join(' | ')); assert.ok(!fight.some(l => /chiêu 1 để hất tung/.test(l)), fight.join(' | '));
  assert.match(m.plan.job, /Katarina/, 'người áp sát nguy hiểm nhất trong câu giao tranh cũng là người nhận khống chế ở phần nhiệm vụ');
  const s = cow(HERD('Samira', 'Soraka')), sam = enemyCard(data, s, 'Samira').lines.map(l => l.text).join(' ');
  assert.match(sam, /Giữ chiêu 2 để ngắt chiêu cuối của Samira/); assert.doesNotMatch(sam, /chiêu 2 áp sát/);
});
test('cú húc đẩy mục tiêu ra xa thì luôn được nhắc cùng chiêu nối, kể cả khi đi đường một mình', () => {
  for (const [lane, foe] of [['baron', 'Garen'], ['baron', 'Darius'], ['baron', 'Fiora'], ['mid', 'Ahri'], ['mid', 'Zed']]) {
    const m = cow(HERD("Kai'Sa", 'Nami', {[lane]: foe}), lane), early = m.phases.find(p => p.id === 'early').lines.map(l => l.text).join(' ');
    assert.doesNotMatch(early, /dùng chiêu 2\./, `${lane} ${foe}: ${early}`);
  }
});
test('việc là đứng cạnh đồng đội thì không có câu phối hợp nào chờ bạn áp sát', () => {
  const m = cow(HERD("Kai'Sa", 'Nami')); assert.match(m.plan.task.title, /Bảo vệ Jinx/);
  assert.ok(!m.endings.win.some(x => /bạn áp sát/.test(x.text)), JSON.stringify(m.endings.win));
});
test('mở giao tranh bằng cú húc: câu nào cũng kèm chiêu nối, và chiêu nối không bị giao thêm việc giữ chân', () => {
  let open = 0;
  for (const follow of ['Yone', 'Tryndamere', 'Jax', 'Akali', 'Wukong']) for (const [dragon, support] of [['Xayah', 'Braum'], ['Miss Fortune', 'Lux'], ["Kai'Sa", 'Leona'], ['Ezreal', 'Braum'], ['Vayne', 'Poppy']]) {
    const m = cow({baron: 'Garen', jungle: 'Amumu', mid: 'Galio', dragon, support}, 'support', {baron: follow, jungle: 'Kindred', mid: 'Ziggs', dragon: 'Jinx'}), l = m.phases.find(p => p.id === 'late').lines.map(x => x.text);
    if (m.plan.kind !== 'open') continue;
    open++;
    for (const t of l) if (/dùng chiêu 2 áp sát/.test(t)) assert.match(t, /nối chiêu 1/, t);
    assert.ok(!l.some(t => /^Bạn giữ chân địch bằng chiêu 1/.test(t)), l.join(' | '));
  }
  assert.ok(open > 5, String(open));
});
test('không hỗ trợ nào được dặn tự dọn lính: lính là của người đi cùng đường', () => {
  let said = 0;
  for (const me of ['Lulu', 'Leona', 'Brand', 'Alistar', 'Yuumi', 'Senna', 'Thresh']) for (const [dragon, support] of [['Draven', 'Leona'], ['Draven', 'Pyke'], ['Lucian', 'Nautilus'], ['Ashe', 'Leona'], ['Caitlyn', 'Lux']]) {
    if (support === me) continue;
    const early = makePlan(data, draft({lane: 'support', me, allies: {baron: 'Ornn', jungle: 'Vi', mid: 'Orianna', dragon: 'Jinx'}, enemies: HERD(dragon, support)})).phases.find(p => p.id === 'early').lines;
    assert.ok(!early.some(l => /^Dọn lính/.test(l)), `${me}: ${early.join(' | ')}`); said += early.some(l => /Để Jinx dọn lính/.test(l));
  }
  assert.ok(said > 3, String(said));
});
test('hai chiêu đã dành cho người áp sát thì thẻ và tab Trong trận chỉ cho bắt người khác khi kẻ áp sát không ở gần', () => {
  const m = cow({baron: 'Garen', jungle: 'Lee Sin', mid: 'Annie', dragon: 'Ashe', support: 'Soraka'}), LIVE = {team: 'even', self: 'even', foe: null, ally: null, away: [], bought: []};
  for (const n of ['Ashe', 'Soraka']) { const l = enemyCard(data, m, n).lines.map(x => x.text).find(t => t.includes(`bắt ${n}`) || t.includes(`Bắt ${n}`)); assert.match(l, /khi .*Lee Sin không ở gần/, l); }
  for (const live of [{self: 'ahead'}, {foe: 'Ashe'}]) for (const {text} of runLive(data, m, {...LIVE, ...live}).advice) if (/chiêu 2 áp sát/.test(text)) assert.match(text, /Lee Sin không ở gần/, text);
});
test('câu rút lui của mọi tướng trọn chữ, kể cả khi chiêu giữ lại là chiêu tự giải khống chế', () => {
  for (const me of Object.keys(data.champions)) for (const l of [['Garen', 'Lee Sin', 'Ahri', 'Ashe', 'Nami'], ['Shen', 'Warwick', 'Lux', 'Jhin', 'Leona'], ['Malphite', 'Rammus', 'Kennen', 'Varus', 'Seraphine']]) {
    const out = leaveLines(data, draft({lane: 'support', me, allies: {dragon: me === 'Jinx' ? 'Ezreal' : 'Jinx', mid: me === 'Orianna' ? 'Syndra' : 'Orianna'}, enemies: five(l)}));
    for (const t of [out?.title, ...out?.lines ?? []].filter(Boolean)) assert.doesNotMatch(t, /undefined|null/, `${me}: ${t}`);
  }
});

// Tướng lướt nhờ nội tại sau mỗi chiêu, có chiêu chặn khống chế và chiêu cuối đi xuyên tuyến trước (Ambessa).
const wolf = (enemies, lane = 'baron') => { const {[lane]: _, ...rest} = {baron: 'Ornn', jungle: 'Vi', mid: 'Orianna', dragon: 'Jinx', support: 'Lulu'}; return runMatch(data, stateOf(draft({lane, me: 'Ambessa', allies: rest, enemies: {baron: 'Garen', jungle: 'Lee Sin', mid: 'Ahri', dragon: "Kai'Sa", support: 'Nami', ...enemies}}))); };
const phase = (m, id) => m.phases.find(p => p.id === id).lines.map(l => l.text);
test('khống chế của đối thủ cùng đường thì dùng chiêu chặn đúng lúc, chiêu bay thẳng thì lướt sang bên, chiêu cấm lướt thì phải chờ', () => {
  assert.ok(phase(wolf({baron: 'Sett'}), 'early').some(l => /^Dùng chiêu 2 khi chiêu 3 của Sett sắp trúng bạn để chặn hiệu ứng làm choáng/.test(l)));
  assert.ok(phase(wolf({baron: 'Dr. Mundo'}), 'early').some(l => /^Dùng chiêu 3 rồi lướt sang bên để né chiêu 1 của Dr\. Mundo/.test(l)));
  assert.ok(phase(wolf({baron: 'Poppy'}), 'early').some(l => /Poppy đã dùng chiêu 2: chiêu này chặn mọi lượt lướt/.test(l)));
});
test('chiêu chặn khống chế chỉ hứa cho đối thủ cùng đường và một người trong giao tranh', () => {
  for (const enemies of [{}, {baron: 'Sett'}, {baron: 'Malphite', jungle: 'Rammus', mid: 'Lissandra', support: 'Leona'}, {jungle: 'Amumu', support: 'Thresh'}]) {
    const m = wolf(enemies), rival = m.draft.enemies.baron, kept = phase(m, 'late').join(' ').match(/Giữ chiêu 2 để chặn (?:chiêu \S+|nội tại) của (.+?), không/)?.[1];
    for (const {name} of m.them) if (![rival, kept].includes(name)) assert.doesNotMatch(enemyCard(data, m, name).lines.map(l => l.text).join(' '), /Dùng chiêu 2.*chặn/, name);
  }
});
test('chiêu cuối trúng người xa nhất: nói cách nhắm, đi xuyên qua ai và nối chiêu nào', () => {
  const said = phase(wolf({mid: 'Annie', dragon: 'Ashe', support: 'Soraka'}), 'late').join(' | ');
  assert.match(said, /xa nhất trên đường chiêu/); assert.match(said, /xuyên qua Garen/); assert.match(said, /nối chiêu 1/);
  const open = phase(wolf({baron: 'Teemo', jungle: 'Nidalee', mid: 'Ziggs', dragon: 'Ashe', support: 'Janna'}), 'late').join(' | '); assert.match(open, /xa nhất/); assert.doesNotMatch(open, /xuyên qua (?!mọi người)/);
});
test('sống nhờ lượt lướt sau mỗi chiêu thì chiêu cấm lướt luôn được nhắc, kể cả khi địch còn lá chắn chặn khống chế', () => {
  const said = phase(wolf({baron: 'Gnar', jungle: 'Poppy', dragon: 'Vayne', support: 'Morgana'}), 'late').join(' | ');
  assert.match(said, /Poppy đã dùng chiêu 2: chiêu này chặn mọi lượt lướt/); assert.match(said, /lá chắn từ chiêu 3 của Morgana/);
});

test('chiêu cuối khống chế bắn từ xa: mỗi trận một việc, không câu nào giao thêm việc khác', () => {
  const at = (foes, support = 'Lulu') => plan('dragon', 'Ashe', ['Ornn', 'Vi', 'Orianna', null, support], foes), of = (p, id) => p.phases.find(x => x.id === id).lines.join(' '), all = p => lines(p).concat(p.worry ? [p.worry.fix] : []).join(' ');
  const open = at(['Garen', 'Lee Sin', 'Ahri', "Kai'Sa", 'Braum']); assert.match(of(open, 'fight'), /bắn R từ xa/); assert.doesNotMatch(all(open), /giữ R để tự vệ/);
  const stop = at(['Garen', 'Lee Sin', 'Ahri', 'Samira', 'Nami']); assert.match(of(stop, 'fight'), /Giữ R để ngắt R của Samira, chỉ bắn khi Samira đã dùng W/); assert.doesNotMatch(all(stop), /giữ R để tự vệ/);
  // Câu dạy riêng đã giao việc cho chiêu cuối ở đường thì không giao thêm.
  const taught = of(at(['Garen', 'Lee Sin', 'Ahri', 'Lucian', 'Soraka']), 'early'); assert.equal(taught.match(/(?<!\p{L})R(?!\p{L})/gu).length, 1, taught); assert.match(taught, /R khi Lucian đã dùng E/);
  assert.match(of(at(['Garen', 'Lee Sin', 'Mel', "Kai'Sa", 'Nami']), 'fight'), /Mel còn W: chiêu này phản/);
});
test('đường Rồng: người có chiêu thoát vẫn được nhắc chờ chiêu đó, kể cả khi đã nói về người đi cùng', () => {
  assert.match(plan('dragon', 'Ashe', ['Ornn', 'Vi', 'Orianna', null, 'Lulu'], ['Garen', 'Lee Sin', 'Ahri', 'Tristana', 'Soraka']).phases.find(x => x.id === 'early').lines.join(' '), /Tristana dùng W/);
});

test('chiêu cuối đã được giao việc thì câu giao việc luôn có mặt trong phần giao tranh, trước trận và trong trận', () => {
  // Thiếu người đỡ đòn, Skarner bắt được từ xa: hai lời cảnh báo này quan trọng hơn nhưng không được đẩy mất việc của chiêu cuối.
  const enemies = {baron: "Cho'Gath", jungle: 'Skarner', mid: 'Gragas', dragon: 'Miss Fortune', support: 'Zilean'}, m = runMatch(data, stateOf(draft({lane: 'dragon', me: 'Ashe', allies: {baron: 'Teemo', jungle: 'Diana', mid: 'Annie', support: 'Karma'}, enemies})));
  const job = /Giữ chiêu cuối để ngắt chiêu cuối của Miss Fortune/, live = runLive(data, m, {team: 'even', self: 'even', foe: null, ally: null, away: [], bought: []});
  assert.match(m.phases.find(p => p.id === 'late').lines.map(l => l.text).join('\n'), job);
  assert.match(live.clash.lines.join('\n'), job);
});

test('phải đứng vận chiêu chính: chiêu cuối chỉ có một việc, đồng đội khống chế cả nhóm là lúc vận chiêu, chiêu lướt để thoát', () => {
  const at = (foes, support = 'Lulu') => plan('mid', 'Aurelion Sol', ['Ornn', 'Vi', null, 'Jinx', support], foes), of = (p, id) => p.phases.find(x => x.id === id).lines.join(' '), all = p => lines(p).concat(p.worry ? [p.worry.fix] : []).join(' ');
  const group = at(['Smolder', 'Olaf', 'Viktor', 'Draven', 'Jarvan IV']); assert.match(of(group, 'fight'), /Dùng R khi cả \S+ và \S+ đều trong tầm/); assert.doesNotMatch(all(group), /bạn nối R|giữ R để tự vệ/); assert.match(of(group, 'fight'), /uy trì Q ngay khi Ornn khống chế cả nhóm bằng R/);
  const stop = at(["Kha'Zix", 'Lee Sin', 'Katarina', "Kai'Sa", 'Nami']); assert.match(of(stop, 'fight'), /Giữ R để ngắt R của Katarina/); assert.match(stop.worry.fix, /giữ W để thoát/); assert.doesNotMatch(all(stop), /giữ [ER] để tự vệ/);
});
test('chiêu cuối có việc thì phần giao tranh luôn nói việc đó, kể cả khi còn nhiều lời dặn khác', () => {
  for (const [me, lane] of [['Ashe', 'dragon'], ['Aurelion Sol', 'mid'], ['Aurora', 'mid']]) {
    let jobs = 0;
    for (let i = 40; i < 90; i++) {
      const d = randomDraft(i, {full: true}), {[lane]: _, ...allies} = {...d.allies, [d.lane]: d.me}, f = fightLines(data, {...d, lane, me, allies});
      if (new Set([me, ...Object.values(allies), ...Object.values(d.enemies)]).size < 10 || !f?.once) continue;
      jobs++; assert.ok(f.lines.some(l => /(?<!\p{L})R(?! của (?!bạn))/u.test(l)), `${me}, trận ${i}: ${f.lines.join(' ‖ ')}`);
    }
    assert.ok(jobs > 20, `${me}: ${jobs}`);
  }
});

test('Aurora: lùi khi bị áp sát, đủ ba đòn cho nội tại, hạ gục thì W hồi lại, R tạo vùng giao tranh', () => {
  const at = foes => plan('mid', 'Aurora', ['Ornn', 'Vi', null, 'Jinx', 'Lulu'], foes), of = (p, id) => p.phases.find(x => x.id === id).lines.join(' '), all = p => lines(p).concat(p.worry ? [p.worry.fix] : []).join(' '), lane = foe => of(at(['Garen', 'Lee Sin', foe, 'Ashe', 'Soraka']), 'early');
  assert.match(lane('Zed'), /Giữ E tới khi Zed dùng W áp sát: chiêu này làm chậm rồi đưa bạn lùi lại/); assert.match(lane('Akali'), /Giữ E của bạn tới khi Akali dùng E áp sát/); assert.match(lane('Talon'), /Giữ E tới khi Talon dùng Q áp sát/); assert.match(lane('Diana'), /Giữ E của bạn tới khi Diana dùng E áp sát/);
  for (const n of ['Zed', 'Akali', 'Talon', 'Diana', 'Galio', 'Ekko', 'Sylas', 'Yone', 'Fizz']) assert.ok(at(['Garen', 'Lee Sin', n, 'Ashe', 'Soraka']).phases.find(x => x.id === 'early').lines.filter(l => /(?:Giữ|[Dd]ùng) E(?: của bạn)? (?:tới khi|để)/.test(l)).length < 2, `${n}: chiêu 3 chỉ có một việc`);
  assert.match(lane('Orianna'), /dùng Q, E rồi lượt hai của Q, đủ ba đòn để kích hoạt nội tại/); assert.match(lane('Veigar'), /Q trúng Veigar thì đánh thường rồi dùng lượt hai của Q: đủ ba đòn để kích hoạt nội tại/);
  for (const n of ['Akshan', 'Ezreal', 'Vladimir']) assert.doesNotMatch(lane(n), /dùng [WE](?: của bạn)? áp sát/, n);
  const still = at(['Garen', 'Lee Sin', 'Orianna', 'Ashe', 'Soraka']); assert.match(of(still, 'fight'), /Dùng R khi cả \S+ và \S+ đều trong tầm, sau đó giao tranh trong vùng/); assert.match(all(still), /Hạ gục \S+ xong, W hồi lại ngay: dùng W/); assert.doesNotMatch(all(still), /bạn nối R/);
  assert.match(of(at(['Camille', "Kha'Zix", 'Zed', 'Samira', 'Pyke']), 'fight'), /Dùng R khi .+ cùng áp sát/);
});
