// Tab "Trong trận": những điều đội hình không cho biết (ai đang mạnh, ai vắng mặt, đã mua gì) phải làm lời khuyên thay đổi đúng chỗ.
import test from 'node:test';
import assert from 'node:assert/strict';
import {data, randomMatch, stateOf, wordCount, LANES} from './load.mjs';
import {runMatch} from '../src/match.js';
import {LIVE} from '../src/state.js';
import {runLive} from '../src/live.js';

const five = (names, me = null) => Object.fromEntries(['baron', 'jungle', 'mid', 'dragon', 'support'].map((l, i) => [l, names[i]]).filter(([l, n]) => n && l !== me));
const play = (lane, me, allies, enemies) => runMatch(data, stateOf({lane, me, allies: five(allies, lane), enemies: five(enemies)}));
const now = (m, live = {}) => runLive(data, m, {...LIVE, ...live}), fight = x => [x.clash.title, ...x.clash.lines].join(' ');
const texts = x => [...x.advice.map(l => l.text), x.clash?.verdict, ...x.clash?.lines ?? [], x.kit.why, x.kit.next?.why, ...x.kit.trades.map(t => t.when)].filter(Boolean);
const FOES = ['Darius', 'Master Yi', 'Yasuo', 'Jinx', 'Leona'];

test('đồng đội đang mạnh là người được bảo vệ, kể cả khi không phải chủ lực trên giấy', () => {
  const lulu = play('support', 'Lulu', ['Aatrox', 'Vi', 'Ahri', 'Jinx'], FOES), yuumi = play('support', 'Yuumi', ['Aatrox', 'Vi', 'Ahri', 'Jinx'], FOES), leona = play('support', 'Braum', ['Aatrox', 'Vi', 'Ahri', 'Jinx'], FOES);
  for (const who of ['Ahri', 'Aatrox', 'Jinx']) {
    assert.match(fight(now(lulu, {ally: who})), new RegExp(who), `Lulu giữ ${who}`);
    assert.match(fight(now(yuumi, {ally: who})), new RegExp(`Bám ${who}`), `Yuumi bám ${who}`);
  }
  for (const who of ['Ahri', 'Jinx']) assert.match(now(leona, {ally: who}).clash.title, new RegExp(who), `Braum giữ ${who}`);
});

test('đồng đội đang mạnh: nói đúng cách phối hợp với người đó', () => {
  const m = play('jungle', 'Volibear', ['Darius', null, 'Ahri', 'Jinx', 'Lulu'], ['Malphite', 'Master Yi', 'Yasuo', 'Vayne', 'Leona']), of = ally => now(m, {ally}).advice.filter(l => l.about === ally).map(l => l.text).join(' ');
  assert.match(of('Jinx'), /Jinx/); assert.match(of('Jinx'), /Master Yi|Yasuo/, 'Jinx đứng xa: phải chặn người áp sát');
  assert.match(of('Darius'), /cùng Darius/, 'Darius đánh gần: vào cùng Darius');
});

test('đồng đội mạnh nhưng không gây sát thương chính: vẫn bảo vệ chủ lực, và vẫn có lời khuyên về người đó', () => {
  const rell = play('support', 'Rell', ['Shen', "Cho'Gath", 'Nasus', 'Zeri'], ['Gwen', 'Gragas', 'Zoe', 'Xayah', 'Blitzcrank']), lulu = play('support', 'Lulu', ['Ornn', 'Vi', 'Ahri', 'Jinx'], FOES), yuumi = play('support', 'Yuumi', ['Ornn', 'Vi', 'Ahri', 'Jinx'], FOES);
  assert.match(now(rell, {ally: 'Shen'}).clash.title, /Zeri/); assert.doesNotMatch(fight(now(lulu, {ally: 'Ornn'})), /cho Ornn|cạnh Ornn/); assert.doesNotMatch(fight(now(yuumi, {ally: 'Ornn'})), /Bám Ornn/);
  const jinx = play('dragon', 'Jinx', ['Darius', 'Vi', 'Ahri', null, 'Nami'], FOES);
  for (const sup of ['Nami', 'Blitzcrank', 'Leona', 'Lulu', 'Yuumi', 'Soraka', 'Milio']) {
    const m = sup === 'Nami' ? jinx : play('dragon', 'Jinx', ['Darius', 'Vi', 'Ahri', null, sup], ['Garen', 'Master Yi', 'Yasuo', 'Ashe', 'Thresh']), said = now(m, {ally: sup}).advice.filter(l => l.about === sup);
    assert.ok(said.length && said[0].text.includes(sup), `${sup}: ${JSON.stringify(said)}`);
  }
});

test('trang bị khi bất lợi nêu đúng người đang cần bảo vệ', () => {
  const m = play('baron', "Cho'Gath", [null, 'Zed', 'Vladimir', 'Corki', 'Swain'], ['Kennen', 'Jax', 'Ziggs', 'Miss Fortune', 'Karma']);
  assert.match(now(m, {self: 'behind'}).kit.why, /Corki/); assert.match(now(m, {self: 'behind', ally: 'Vladimir'}).kit.why, /Vladimir/);
});

test('bạn đang mạnh: món mua tiếp và phần giao tranh nhắm cùng một người', () => {
  const m = play('mid', 'Akali', ['Ornn', 'Vi', null, 'Jinx', 'Lulu'], ['Garen', 'Lee Sin', 'Ahri', "Kai'Sa", 'Nami']);
  for (const foe of [null, 'Ahri', "Kai'Sa"]) {
    const x = now(m, {self: 'ahead', foe}), aim = x.clash.title.match(/^Kết liễu (.+)$/)?.[1];
    assert.ok(aim && x.kit.why.includes(`hạ gục ${aim} trước khi`), `${x.clash.title} ‖ ${x.kit.why}`);
  }
});

test('trong trận, tướng có chiêu cuối để thoát không bị gọi là không có chiêu thoát', () => {
  const m = play('mid', 'Akali', ['Ornn', 'Vi', null, 'Jinx', 'Lulu'], ['Garen', 'Lee Sin', 'Ahri', "Kai'Sa", 'Nami']);
  for (const l of texts(now(m, {foe: 'Ahri'}))) assert.doesNotMatch(l, /Ahri không có chiêu thoát|[Tt]rước cấp 5/, l);
});

test('tướng địch đang mạnh: khống chế dành cho người đó trước, và có cách đối phó riêng', () => {
  const m = play('mid', 'Orianna', ['Malphite', 'Vi', null, 'Jinx', 'Lulu'], ['Darius', 'Master Yi', 'Zed', 'Kai\'Sa', 'Thresh']);
  for (const foe of ['Master Yi', 'Zed']) assert.match(fight(now(m, {foe})), new RegExp(foe), foe);
  assert.notEqual(fight(now(m, {foe: 'Master Yi'})), fight(now(m, {foe: 'Zed'})));
  for (const foe of m.them.map(x => x.name)) assert.ok(now(m, {foe}).advice.some(l => l.about === foe), foe);
});

/** Câu có nhắc đúng tên đó không: "Vi" không nằm trong "Viktor". */
const mentions = (said, n) => new RegExp(`(?<!\\p{L})${n}(?!\\p{L})`, 'u').test(said);
test('tướng vắng mặt biến khỏi cách giao tranh: không chờ chiêu, không nhắm, không nhờ người không có ở đó', () => {
  let changed = 0;
  for (let i = 0; i < 120; i++) {
    const m = runMatch(data, randomMatch(i + 300)), foes = m.them.map(x => x.name), mates = m.us.filter(x => !x.mine).map(x => x.name), base = now(m);
    for (const away of [[foes[i % 5]], [mates[i % 4]], [foes[i % 5], foes[(i + 2) % 5]], [foes[i % 5], mates[i % 4], mates[(i + 1) % 4]]]) {
      const x = now(m, {away}), said = [x.clash.title, ...x.clash.lines, ...x.clash.targets.flatMap(t => [t.name, t.why])].join(' | ');
      for (const n of away) assert.ok(!mentions(said, n), `#${i} ${m.me}: ${n} vắng mặt mà vẫn có "${said}"`);
      // Kém người thì phải rút nên không có mục tiêu để hạ.
      const gone = away.filter(n => foes.includes(n)).length, less = away.length - gone > gone;
      assert.equal(x.clash.targets.length, less ? 0 : Math.min(3, 5 - gone));
      assert.ok(x.clash.verdict && away.some(n => x.clash.verdict.includes(n)) || /chỉ còn/.test(x.clash.verdict ?? '') || away.length > 1, `#${i} ${x.clash.verdict}`);
      changed += fight(x) !== fight(base);
    }
  }
  assert.ok(changed > 200, `chỉ ${changed}/480 lần cách giao tranh đổi theo người vắng mặt`);
});

test('Master Yi: Malphite và Leona vắng mặt thì không còn chiêu nào phải chờ của hai người đó', () => {
  const m = play('jungle', 'Master Yi', ['Garen', null, 'Orianna', 'Jinx', 'Lulu'], ['Malphite', 'Zed', 'Ahri', 'Vayne', 'Leona']);
  assert.match(fight(now(m)), /Malphite/);
  assert.doesNotMatch(fight(now(m, {away: ['Malphite', 'Leona']})), /Malphite|Leona/);
});

test('hơn hay kém người quyết định có lấy mục tiêu lớn hay không', () => {
  const m = play('dragon', 'Jinx', ['Darius', 'Vi', 'Ahri', null, 'Lulu'], ['Malphite', 'Master Yi', 'Yasuo', 'Vayne', 'Leona']), say = (...away) => now(m, {away}).clash.verdict;
  assert.equal(now(m).clash.verdict, null, 'đủ mười người thì không có gì để nói thêm');
  assert.match(say('Vayne'), /Rồng/); assert.match(say('Vayne'), /Baron cần/, 'mới hơn một người thì chưa lấy Baron');
  assert.match(say('Vayne', 'Leona'), /Địch chỉ còn ba tướng: lấy Baron/); assert.match(say('Vayne', 'Leona'), /Master Yi/, 'còn người cướp được bằng Trừng Phạt');
  assert.match(say('Vayne', 'Master Yi'), /không có Trừng Phạt/);
  assert.match(say('Darius'), /kém một tướng/); assert.match(say('Darius', 'Vi'), /kém hai tướng/);
  assert.match(say('Vi', 'Vayne', 'Leona'), /Vi/, 'đội ta không có Trừng Phạt thì phải nói');
  assert.match(now(m, {away: m.them.map(x => x.name)}).clash.verdict, /phá trụ/);
  assert.equal(now(m, {away: m.them.map(x => x.name)}).clash.lines.length, 0);
});

test('thế trận của đội: lời khuyên đổi theo đội nào mạnh hơn khi trận đấu kéo dài', () => {
  const late = play('dragon', 'Jinx', ['Nasus', 'Master Yi', 'Kassadin', null, 'Lulu'], ['Renekton', 'Lee Sin', 'Pantheon', 'Draven', 'Leona']), early = play('dragon', 'Draven', ['Renekton', 'Lee Sin', 'Pantheon', null, 'Leona'], ['Nasus', 'Master Yi', 'Kassadin', 'Jinx', 'Lulu']), of = (m, team) => now(m, {team}).advice.find(l => /^Đội/.test(l.tag ?? ''))?.text;
  assert.equal(of(late, 'even'), undefined);
  assert.match(of(late, 'behind'), /mạnh về cuối trận: giữ trụ/); assert.match(of(early, 'behind'), /càng mạnh/);
  assert.match(of(early, 'ahead'), /kết thúc sớm/i); assert.notEqual(of(late, 'ahead'), of(early, 'ahead'));
});

test('hai đội cân bằng: nhịp trận theo sức mạnh của hai đội, không phải câu chung theo lối chơi', () => {
  const said = new Map();
  for (let i = 0; i < 200; i++) { const [l, ...more] = now(runMatch(data, randomMatch(i + 3000))).advice; assert.equal(more.length, 0); said.set(l.text, (said.get(l.text) ?? 0) + 1); }
  assert.ok(said.size > 60 && Math.max(...said.values()) < 30, `${said.size} câu, lặp nhiều nhất ${Math.max(...said.values())}`);
});

test('người đi rừng và hỗ trợ không bị dặn ăn lính hay đẩy lính', () => {
  for (let i = 0; i < 300; i++) {
    const m = runMatch(data, randomMatch(i + 3000)); if (!['jungle', 'support'].includes(m.draft.lane)) continue;
    for (const self of ['ahead', 'behind']) for (const l of now(m, {self}).advice) assert.doesNotMatch(l.text, /[Ăă]n lính|^Đẩy lính|^Dọn lính/, `#${i} ${m.me} ${m.draft.lane}`);
  }
});

test('không có hai dòng trái nhau về việc nên kéo dài hay kết thúc sớm', () => {
  const quick = /(?:không|tránh) kéo dài trận đấu|không để trận đấu kéo dài|Càng kéo dài|kết thúc sớm/, slow = /(?<!không |tránh |[Cc]àng )kéo dài trận đấu|Kéo dài vẫn có lợi|chờ đủ trang bị/;
  let seen = 0;
  for (let i = 0; i < 240; i++) {
    const m = runMatch(data, randomMatch(i + 3000));
    for (const [team, self] of [['even', 'behind'], ['behind', 'behind'], ['ahead', 'ahead']]) for (const foe of team === 'ahead' ? [null] : [null, ...m.them.map(x => x.name)]) {
      const t = now(m, {team, self, foe}).advice.map(l => l.text), a = t.find(x => quick.test(x)), b = t.find(x => slow.test(x));
      if (a || b) seen++; assert.ok(!(a && b), `#${i} ${m.me} ${team}/${self} ${foe}: "${a}" và "${b}"`);
    }
  }
  assert.ok(seen > 200, `${seen}`);
});

test('nhịp trận ở tab "Trong trận" không trái với kế hoạch của đội ở bước sẵn sàng', () => {
  const quick = /kết thúc sớm|Tránh kéo dài trận đấu/, slow = /^Đội ta mạnh hơn khi trận đấu kéo dài|cuối trận: đổi mục tiêu|^Giữ trụ, trao đổi mục tiêu/;
  let seen = 0;
  for (let i = 0; i < 400; i++) {
    const m = runMatch(data, randomMatch(i + 5000)), t = [m.plan.win, m.plan.dont, ...m.phases.flatMap(p => p.lines.map(l => l.text)).filter(x => slow.test(x)), now(m, {}).advice[0]?.text ?? ''], a = t.find(x => quick.test(x)), b = t.find(x => slow.test(x));
    if (a || b) seen++; assert.ok(!(a && b), `#${i} ${m.me}: "${a}" và "${b}"`);
  }
  assert.ok(seen > 60, `${seen}`);
});

test('mua tiếp: giữ mọi món đã mua, còn lại theo tình hình, luôn là một bộ hợp lệ', () => {
  const g = n => data.items[n].group, all = Object.keys(data.items).filter(n => !data.items[n].start && !data.items[n].boots && !g(n));
  for (let i = 0; i < 150; i++) {
    const m = runMatch(data, randomMatch(i + 900)), plan = m.loadout.items.map(x => x.name), foe = i % 3 ? m.them[i % 5].name : null, self = ['even', 'ahead', 'behind'][i % 3];
    for (const bought of [[], plan.slice(0, 1), plan.slice(0, 3), [plan[0], all[i % all.length]], plan]) {
      const {kit} = now(m, {self, foe, bought}), names = kit.items.map(x => x.name), tag = `#${i} ${m.me} ${self} ${foe} đã mua ${bought.join(', ')}: ${names.join(', ')}`;
      assert.equal(new Set(names).size, 6, tag);
      assert.deepEqual(kit.items.filter(x => x.owned).map(x => x.name), [...new Set(bought)], tag);
      const rest = names.filter(n => !bought.includes(n));
      assert.equal(names.filter(n => data.items[n].boots).length, 1, tag);
      for (const n of rest) assert.ok(!g(n) || names.filter(x => g(x) === g(n)).length === 1, `${tag}: trùng nhóm ${n}`);
      // Món nhiệm vụ của hỗ trợ tự nâng cấp nên không bao giờ là món mua tiếp.
      assert.equal(kit.next?.name ?? null, rest.find(n => g(n) !== 'quest') ?? null, tag);
      if (!rest.length) assert.equal(names.length, 6);
    }
  }
});

test('mua tiếp: món đáp ứng tướng địch đang mạnh được mua sớm; đã đủ sáu món thì nói đổi món nào', () => {
  let early = 0, trade = 0;
  for (let i = 0; i < 120; i++) {
    const m = runMatch(data, randomMatch(i + 40)), plan = m.loadout.items.map(x => x.name), foe = m.them[i % 5].name, first = plan.filter(n => !data.items[n].boots)[0], boots = plan.find(n => data.items[n].boots), {kit} = now(m, {foe, bought: [first, boots]});
    if (kit.answer) { early++; assert.equal(kit.next.name, kit.answer, `#${i}`); assert.ok(kit.next.why, `#${i} phải có lý do`); }
    const full = now(m, {foe, bought: plan}).kit;
    assert.equal(full.next, null);
    for (const t of full.trades) { trade++; assert.ok(plan.includes(t.out) && !plan.includes(t.item) && t.when, `#${i} ${JSON.stringify(t)}`); }
  }
  assert.ok(early > 40 && trade > 40, `${early} ${trade}`);
});

test('ghi tình hình trong trận không đổi kế hoạch trước trận', () => {
  const m = runMatch(data, randomMatch(77)), was = JSON.stringify(m), [f, g] = m.them.map(x => x.name), [a, b] = m.us.filter(x => !x.mine).map(x => x.name);
  now(m, {team: 'behind', self: 'ahead', foe: f, ally: a, away: [g, b], bought: m.loadout.items.slice(2, 4).map(x => x.name)});
  assert.equal(JSON.stringify(m), was);
});

test('chưa ghi gì thì vẫn có việc nên làm, món mua tiếp và cách giao tranh; không dòng nào lặp, không dòng nào dài', () => {
  for (let i = 0; i < 150; i++) {
    const m = runMatch(data, randomMatch(i + 1500)), foe = m.them[i % 5].name, ally = m.us.filter(x => !x.mine)[i % 4].name, blank = now(m), x = now(m, {team: i % 2 ? 'ahead' : 'behind', self: i % 3 ? 'behind' : 'ahead', foe, ally, away: i % 4 ? [] : [m.them[(i + 1) % 5].name]});
    assert.ok(x.advice.some(l => l.about === ally), `#${i} ${ally}`);
    assert.ok(blank.advice.length === 1 && blank.kit.next && blank.clash.lines.length, `#${i}`);
    for (const l of [blank, x]) {
      const t = texts(l);
      assert.equal(new Set(t).size, t.length, `#${i} ${m.me}: ${t.join(' | ')}`);
      for (const s of t) { assert.ok(wordCount(s.replace(/chiêu (?:[123]|cuối)/gi, 'chiêu')) <= 25, `#${i}: ${s}`); assert.doesNotMatch(s, /(?<![\p{L}'])[QWER](?![\p{L}'])|undefined|null|\{|  /u, s); assert.match(s, /[.!?]$/, s); }
    }
  }
});

test('khối "Nên làm" cũng không giao việc cho người vắng mặt, không bảo tranh mục tiêu khi đội phải rút', () => {
  let left = 0;
  for (let i = 0; i < 90; i++) {
    const m = runMatch(data, randomMatch(i + 8100)), foes = m.them.map(x => x.name), mates = m.us.filter(x => !x.mine).map(x => x.name), ally = mates[(i + 1) % 4], away = [mates[i % 4], ...i % 3 ? [foes[i % 5]] : [mates[(i + 2) % 4]], ...i % 3 === 2 ? [foes[(i + 2) % 5]] : []];
    const x = now(m, {team: 'behind', self: 'behind', ally, away}), said = x.advice.filter(l => !/^(Đội |Khi đủ người trở lại$)/.test(l.tag ?? '')).map(l => l.text).join(' | '), leave = away.filter(n => mates.includes(n)).length > away.filter(n => foes.includes(n)).length;
    for (const n of away) assert.ok(!mentions(said, n), `#${i} ${m.me}: ${n} vắng mặt mà vẫn có "${said}"`);
    if (leave) { left++; assert.ok(!x.advice.some(l => l.tag === 'Địch lấy Rồng hoặc Baron'), `#${i}: ${said}`); for (const l of x.advice.filter(l => l.about === ally)) assert.doesNotMatch(l.text, /[Vv]ào giao tranh|phản công|[Dd]ồn sát thương|ép trụ|[Hh]ạ /, `#${i} ${m.me}`); }
  }
  assert.ok(left > 20);
});

test('kém người: mọi tướng đều được dặn cách rút, không có mục tiêu để hạ; hơn hẳn người thì lấy mục tiêu trước', () => {
  const E = ['Garen', 'Lee Sin', 'Ahri', "Kai'Sa", 'Blitzcrank'], A = ['Ornn', 'Vi', 'Orianna', 'Jinx', 'Lulu'], lines = new Map();
  for (const me of Object.keys(data.champions)) {
    const lane = Object.keys(data.builds[me])[0], swap = l => l.map(n => n === me ? 'Zyra' : n), m = play(lane, me, swap(A), swap(E)), mates = m.us.filter(x => !x.mine).map(x => x.name), foes = m.them.map(x => x.name);
    for (const away of [mates.slice(0, 1), mates.slice(0, 2), mates]) {
      const {clash: c} = now(m, {away});
      assert.match(c.title, /^(Rút về trụ|Giúp .+ rút lui|Ở lại căn cứ)$/, me); assert.equal(c.targets.length, 0, me); assert.ok(c.lines.length, me);
      for (const l of c.lines) { assert.doesNotMatch(l, /Kết liễu|dồn sát thương|mở giao tranh bằng|undefined|null/, `${me}: ${l}`); lines.set(l, (lines.get(l) ?? 0) + 1); }
    }
    const {clash: c} = now(m, {away: foes.slice(0, 4)});
    assert.equal(c.title, 'Lấy Baron', me); assert.doesNotMatch(c.lines.join(' '), /mở giao tranh|Chờ /, me);
  }
  // Cùng một đội địch nên người dễ bắt được mình nhất gần như không đổi; phần khác nhau là chiêu của chính mình.
  assert.ok(lines.size > 40, `chỉ ${lines.size} cách nói cho 144 tướng`);
});

test('lúc phải rút, chiêu đã dặn giữ cho tướng địch đang mạnh thì không giao thêm việc thứ hai', () => {
  let held = 0;
  for (const me of ['Ekko', 'Evelynn', 'Kayn', 'Nocturne', 'Ambessa', 'Mel', 'Master Yi', 'Fizz']) {
    const lane = Object.keys(data.builds[me])[0], us = ['Ornn', 'Vi', 'Orianna', 'Jinx', 'Lulu'].map((n, i) => LANES[i] === lane ? null : n), m = play(lane, me, us, ['Garen', 'Lee Sin', 'Zed', "Kai'Sa", 'Leona']), away = us.filter(Boolean).slice(0, 2);
    for (const foe of ['Lee Sin', 'Zed', 'Leona']) {
      const x = now(m, {foe, away}), keys = texts(x).join(' ').match(/Giữ chiêu (1|2|3|cuối) để/g) ?? [];
      held += keys.length; assert.equal(new Set(keys).size, keys.length, `${me}, ${foe}: ${keys.join(' ')}`);
    }
  }
  assert.ok(held > 10, `${held}`);
});

test('lời dặn trong trận: gọi người chơi là "bạn", không bảo mua trang bị ngoài khối mua tiếp, không rủ đi cùng người vắng mặt', () => {
  for (let i = 0; i < 160; i++) {
    const m = runMatch(data, randomMatch(i + 5200)), foes = m.them.map(x => x.name), mates = m.us.filter(x => !x.mine).map(x => x.name), ally = mates[i % 4], foe = foes[i % 5], own = new RegExp(`(?<!\\p{L})${m.me.replaceAll('.', '\\.')}(?!\\p{L})`, 'u');
    for (const live of [{foe}, {ally}, {ally, away: [ally]}, {ally, away: [ally, foes[0], foes[1]]}, {team: 'behind', self: 'behind', foe, ally}, {team: 'ahead', self: 'ahead', away: [foes[(i + 1) % 5]]}]) {
      const x = now(m, live), said = [...x.advice.map(l => l.text), x.clash.verdict, x.clash.title, ...x.clash.lines].filter(Boolean);
      for (const t of said) { assert.doesNotMatch(t, own, `#${i} ${JSON.stringify(live)}: ${t}`); assert.doesNotMatch(t, /(?<!\p{L})[Mm]ua (?!sắm)/u, `#${i}: ${t}`); }
      if (live.away?.includes(ally)) for (const t of said) assert.ok(!new RegExp(`(cùng|gần|cạnh|theo) ${ally}`).test(t), `#${i} ${m.me}, ${ally} vắng mặt: ${t}`);
    }
  }
});

test('gọi người chơi là "bạn" nhưng không cắt vào tên khác có chung chữ đầu', () => {
  const m = play('jungle', 'Vi', ['Darius', null, 'Viktor', 'Jinx', 'Lulu'], ['Garen', 'Viego', 'Ahri', "Kai'Sa", 'Nami']), said = ['Viego', "Kai'Sa"].flatMap(foe => ['Viktor', 'Jinx'].flatMap(ally => texts(now(m, {foe, ally, self: 'behind', team: 'behind'})))).join(' ');
  assert.match(said, /Viego/); assert.match(said, /Viktor/); assert.doesNotMatch(said, /[Bb]ạn(ego|ktor)|(?<!\p{L})Vi(?!\p{L})/u);
});

test('một chiêu của Yuumi chỉ được giao cho một việc trước: câu về tướng địch mạnh và câu bám nói cùng một người', () => {
  let seen = 0;
  for (let i = 0; i < 60; i++) {
    const r = runMatch(data, randomMatch(i + 7000)), names = l => l.map(x => x.name).filter(n => n !== 'Yuumi'), us = names(r.us).slice(0, 4), them = names(r.them); if (them.length < 5) continue;
    const m = play('support', 'Yuumi', us, them);
    for (const {name: foe} of m.them) {
      const x = now(m, {foe}), star = x.advice.filter(l => l.about === foe).map(l => l.text).join(' '), [ride] = x.clash.lines;
      if (/Giữ chiêu 3 để tạo lá chắn/.test(star)) { seen++; assert.ok(ride.includes(foe), `#${i} ${foe}: "${star}" và "${ride}"`); }
    }
  }
  assert.ok(seen > 40, `${seen}`);
});

test('lời dặn khi bạn đang mạnh không trái với việc phải rút, phải lấy mục tiêu hay phải chờ', () => {
  const push = /[Cc]hủ động (?:bắt|giao tranh)|[ÉéEe]p (?:trụ|giao tranh)|[Đđ]ẩy liên tục|[Vv]ây trụ|[Xx]âm nhập|[Gg]ây áp lực|đi trước/u, mine = x => x.advice.find(l => l.tag === 'Bạn đang mạnh')?.text ?? '', foes = ['Garen', 'Lee Sin', 'Ahri', "Kai'Sa", 'Nami'];
  for (const [lane, me, us] of [['baron', 'Aatrox', ['Vi', 'Orianna', 'Jinx', 'Lulu']], ['baron', 'Fiora', ['Vi', 'Orianna', 'Jinx', 'Lulu']], ['dragon', 'Jinx', ['Camille', 'Vi', 'Orianna', 'Lulu']], ['jungle', 'Vi', ['Camille', 'Orianna', 'Jinx', 'Lulu']], ['mid', 'Ziggs', ['Camille', 'Vi', 'Jinx', 'Lulu']], ['support', 'Leona', ['Camille', 'Vi', 'Orianna', 'Jinx']]]) {
    const side = [...us]; side.splice(LANES.indexOf(lane), 0, null);
    const m = play(lane, me, side, foes);
    for (const away of [us, us.slice(0, 2), us.slice(0, 1)]) { const x = now(m, {self: 'ahead', away}); assert.match(x.clash.verdict, /lùi về trụ/); assert.ok(mine(x), me); assert.doesNotMatch(mine(x), push, `${me} thiếu ${away.length}`); }
  }
  const m = play('baron', 'Aatrox', [null, 'Vi', 'Orianna', 'Jinx', 'Lulu'], foes);
  const take = now(m, {self: 'ahead', away: ['Garen', 'Lee Sin', 'Ahri']}); assert.match(take.clash.verdict, /lấy Baron/); assert.match(mine(take), /Baron/); assert.doesNotMatch(mine(take), push);
  const wait = now(m, {self: 'ahead', away: ['Jinx', 'Nami']}); assert.match(wait.clash.verdict, /không chủ động giao tranh/); assert.ok(mine(wait)); assert.doesNotMatch(mine(wait), push);
  assert.match(now(m, {self: 'behind', away: ['Garen', 'Lee Sin', 'Ahri']}).advice.find(l => l.tag === 'Bạn đang yếu').text, /cùng đội.*Baron/, 'đội lấy Baron thì không bảo ở lại ăn lính');
  assert.equal(mine(now(m, {self: 'ahead', away: foes})), '', 'địch không còn ai thì không nói bắt ai');
});

test('đang phải rút hay phải chờ người thì lời dặn về thế trận của cả đội ghi rõ là cho lúc đủ người trở lại', () => {
  let held = 0;
  for (let i = 0; i < 40; i++) for (const team of ['ahead', 'even', 'behind']) {
    const m = runMatch(data, randomMatch(i + 8300)), mates = m.us.filter(x => !x.mine).map(x => x.name), away = i % 2 ? mates.slice(0, 2) : [mates[0], m.them[0].name], x = now(m, {team, away}), stop = /lùi về trụ|không chủ động giao tranh/.test(x.clash.verdict ?? ''), pace = x.advice.find(l => /^(Nhịp trận|Đội có lợi thế|Đội bất lợi)$/.test(l.tag ?? '')), later = x.advice.find(l => l.tag === 'Khi đủ người trở lại');
    if (stop) held++;
    assert.equal(Boolean(pace), !stop, `#${i} ${team}: ${x.clash.verdict} ‖ ${pace?.text}`); assert.equal(Boolean(later), stop, `#${i} ${team}`);
  }
  assert.ok(held > 40, `${held}`);
  const m = play('baron', 'Aatrox', [null, 'Vi', 'Orianna', 'Jinx', 'Lulu'], ['Garen', 'Lee Sin', 'Ahri', "Kai'Sa", 'Nami']);
  assert.ok(now(m, {}).advice.some(l => l.tag === 'Nhịp trận'), 'đủ người thì vẫn là nhịp trận lúc này');
});

test('đội hình chưa đủ vẫn dùng được, không có tên bịa', () => {
  for (let i = 0; i < 60; i++) {
    const s = randomMatch(i, {upTo: 1 + i % 9}), m = runMatch(data, s);
    if (!m) continue;
    const x = now(m, {team: 'behind', self: 'ahead', foe: m.them[0]?.name ?? null, ally: m.us.find(u => !u.mine)?.name ?? null});
    assert.ok(x.kit.next && x.advice.length, `#${i}`);
    assert.equal(x.clash === null, m.them.length === 0, `#${i}`);
    assert.doesNotMatch(texts(x).join(' '), /undefined|null/);
  }
});

test('mua tiếp: nói thành phần nào mua sớm đã đủ dùng; đủ sáu món thì nâng cấp giày trước rồi mới đổi món', () => {
  const m = play('mid', 'Ahri', ['Garen', 'Vi', null, 'Jinx', 'Lulu'], ['Tryndamere', "Kha'Zix", 'Zed', 'Draven', 'Pyke']), plan = m.loadout.items.map(x => x.name), first = plan.find(n => !data.items[n].boots), boots = plan.find(n => data.items[n].boots);
  const {kit} = now(m, {foe: 'Zed', bought: [first, boots]});
  assert.equal(kit.next.name, "Zhonya's Hourglass");
  assert.match(kit.next.early.text, /Giáp Tay Seeker: 1\.400 vàng/);
  assert.equal(kit.upgrade, null, 'còn món phải mua thì chưa nâng cấp giày');
  assert.deepEqual(now(m, {bought: plan}).kit.upgrade, {name: boots, gold: 1000});
  assert.equal(kit.upgradeFrom, null);
  assert.equal(now(m, {bought: plan}).kit.upgradeFrom, '10:00');
  const grown = {...data.core.shop.grown, [boots]: {...data.core.shop.grown[boots], from: 605}};
  const adjusted = {...data, core: {...data.core, shop: {...data.core.shop, grown}}};
  assert.equal(runLive(adjusted, m, {...LIVE, bought: plan}).kit.upgradeFrom, '10:05');
});

test('Rồng kế tiếp: nói Rồng đó có lợi cho đội nào hơn và địa hình mới giúp chiêu nào', () => {
  const harm = ['Tryndamere', "Kha'Zix", 'Zed', 'Draven', 'Pyke'], wall = ['Ornn', 'Sion', 'Galio', "Cho'Gath", 'Braum'], of = (m, live) => now(m, live).dragon;
  const strong = play('dragon', 'Draven', harm.filter(n => n !== 'Draven').toSpliced(3, 0, null), wall), weak = play('support', 'Braum', wall.slice(0, 4), harm);
  assert.deepEqual(now(strong).dragon, [], 'chưa chọn thì không nói gì');
  assert.match(of(strong, {dragon: 'Infernal'})[0], /^Rồng Lửa có lợi cho đội ta hơn, nhất là bạn/);
  assert.match(of(weak, {dragon: 'Infernal'})[0], /^Rồng Lửa có lợi cho địch hơn, nhất là Draven/);
  // Đang bất lợi hoặc thiếu người thì không bảo tranh.
  assert.doesNotMatch(of(strong, {dragon: 'Infernal', team: 'behind'}).join(' '), /[Ưư]u tiên tranh/);
  assert.doesNotMatch(of(strong, {dragon: 'Infernal', away: ['Zed', 'Pyke']}).join(' '), /[Ưư]u tiên tranh/);
  // Thiếu người thì phải rút: địa hình có lợi cho đội ta cũng không được rủ vào giao tranh.
  assert.match(of(strong, {dragon: 'Infernal'}).join(' '), /rồi mới (giao tranh|lao vào)/);
  assert.doesNotMatch(of(strong, {dragon: 'Infernal', away: ['Zed', 'Pyke']}).join(' '), /giao tranh|lao vào/);
  // Rồng Đất làm hang hẹp lại: khống chế cả nhóm mạnh lên.
  const pit = play('dragon', 'Jinx', ['Garen', 'Lee Sin', 'Ahri', null, 'Karma'], ['Malphite', 'Amumu', 'Orianna', 'Caitlyn', 'Lulu']);
  assert.match(of(pit, {dragon: 'Mountain'}).join(' '), /hẹp.*(Malphite|Amumu|Orianna)/);
  // Người có chiêu nguy hiểm đã bị hạ gục thì không dặn đề phòng nữa. Bùa lợi thì vẫn tính cho cả đội vì họ sẽ hồi sinh.
  assert.doesNotMatch(of(pit, {dragon: 'Mountain', away: ['Malphite', 'Amumu', 'Orianna']}).join(' '), /hang hẹp/);
});

test('Rồng kế tiếp: trận nào chọn loại nào cũng có câu trả lời, ngắn gọn và không mâu thuẫn với lời khuyên chung', () => {
  for (let i = 0; i < 160; i++) {
    const m = runMatch(data, randomMatch(i + 4100)), dragon = ['Infernal', 'Mountain', 'Ocean'][i % 3], team = ['ahead', 'even', 'behind'][i % 7 % 3], x = now(m, {dragon, team});
    assert.ok(x.dragon.length >= 1 && x.dragon.length <= 2, `#${i} ${x.dragon}`);
    for (const t of x.dragon) assert.ok(wordCount(t) <= 25 && !/undefined|null/.test(t), `#${i} ${t}`);
    assert.ok(!x.dragon.some(t => x.advice.some(l => l.text === t)), `#${i}`);
    const gone = LANES.filter(l => m.draft.allies[l]).slice(0, 2).map(l => m.draft.allies[l]), few = now(m, {dragon, team, away: gone});
    assert.ok(few.dragon.length && !few.dragon.some(t => /rồi mới|bắt lẻ|phục kích|[Ưư]u tiên tranh/.test(t) && !/đề phòng/.test(t)), `#${i} thiếu ${gone}: ${few.dragon}`);
  }
});

test('đã đủ sáu món và có giảm hồi máu: đổi món khác không được tạo hai nguồn không cộng dồn', () => {
  const m = play('dragon', 'Jinx', ['Shen', 'Vi', 'Ahri', null, 'Lulu'], ['Dr. Mundo', 'Xin Zhao', 'Swain', 'Nilah', 'Sona']);
  const bought = ['Chempunk Chainsword', "Berserker's Greaves", 'Infinity Edge', 'Bloodthirster', 'Yun Tal Wildarrows', "Runaan's Hurricane"];
  const kit = now(m, {foe: 'Swain', bought}).kit;
  assert.equal(kit.next, null);
  assert.ok(kit.trades.length);
  for (const {item, out} of kit.trades) {
    const after = bought.filter(n => n !== out).concat(item);
    assert.ok(after.filter(n => data.items[n].gives.includes('antiheal')).length <= 1, after.join());
  }
});

test('một món đã mua thay cả nhóm xuyên giáp và giảm hồi máu vẫn có đủ sáu ô', () => {
  const m = play('baron', 'Aatrox', [null, 'Vi', 'Orianna', 'Jinx', 'Lulu'], ['Dr. Mundo', 'Warwick', 'Vladimir', 'Samira', 'Soraka']);
  const bought = ['Mortal Reminder'], {kit} = now(m, {bought}), names = kit.items.map(i => i.name);
  assert.equal(new Set(names).size, 6, names.join());
  assert.equal(names.filter(n => data.items[n].group === 'armorPen').length, 1);
  assert.equal(names.filter(n => data.items[n].gives.includes('antiheal')).length, 1);
  assert.deepEqual(kit.items.filter(i => i.owned).map(i => i.name), bought);
});

test('đã mua món khác: còn chỗ thì giữ những món có lý do đối phó đội địch', () => {
  const m = play('mid', 'Ahri', ['Malphite', 'Vi', null, 'Jinx', 'Lulu'], ['Ornn', 'Sion', 'Galio', "Cho'Gath", 'Braum']);
  const bought = ["Rylai's Crystal Scepter"], keep = m.loadout.items.filter(i => i.note).map(i => i.name);
  assert.ok(keep.length && keep.length < 5 && !m.loadout.items.some(i => bought.includes(i.name)));
  const {kit} = now(m, {bought}), names = kit.items.map(i => i.name);
  assert.equal(new Set(names).size, 6);
  assert.ok(keep.every(n => names.includes(n)), `mất ${keep.filter(n => !names.includes(n))}`);
});

test('tướng hồi máu đang mạnh: ưu tiên món có cùng tác dụng đã chọn, không mua cả hai', () => {
  const m = play('baron', 'Nasus', [null, 'Vi', 'Orianna', 'Jinx', 'Lulu'], ['Aatrox', 'Warwick', 'Vladimir', 'Samira', 'Soraka']);
  const heals = i => data.items[i.name].gives.includes('antiheal'), chosen = m.loadout.items.find(heals)?.name;
  assert.ok(chosen);
  const {kit} = now(m, {foe: 'Warwick'});
  assert.deepEqual(kit.items.filter(heals).map(i => i.name), [chosen]);
  assert.equal(kit.answer, chosen);
  const next = now(m, {foe: 'Warwick', bought: m.loadout.items.slice(0, 2).map(i => i.name)}).kit.next;
  assert.equal(next.name, chosen);
  assert.equal(next.why, 'Warwick hồi máu nhiều.');
});

test('hỗ trợ đã mua năm món thường: giữ nguyên món đã mua và dành ô cuối cho giày', () => {
  const m = play('support', 'Braum', ['Malphite', 'Vi', 'Ahri', 'Caitlyn'], FOES);
  const bought = ["Warmog's Armor", 'Thornmail', 'Heartsteel', 'Force of Nature', 'Frozen Heart'];
  for (const foe of [null, 'Yasuo']) {
    const {kit} = now(m, {bought, foe});
    assert.equal(kit.items.length, 6);
    assert.deepEqual(kit.items.filter(i => i.owned).map(i => i.name), bought);
    assert.ok(data.items[kit.next?.name]?.boots);
  }
});

test('bạn đang yếu: tiêu đề, câu giao tranh và câu tranh mục tiêu cùng một việc, không phần nào bảo bạn mở giao tranh', () => {
  const allies = [null, 'Kindred', 'Galio', 'Jinx', 'Lulu'], foes = ['Garen', 'Lee Sin', 'Ahri', 'Jhin', 'Nami']; let opens = 0;
  for (const me of ['Ambessa', 'Aatrox', 'Malphite', 'Ornn', 'Camille', 'Sion']) {
    const m = play('baron', me, allies, foes); if (/^Mở giao tranh/.test(m.plan.task.title)) opens++;
    for (const team of ['even', 'behind', 'ahead']) {
      const r = now(m, {self: 'behind', team}), said = [r.clash.title, ...r.clash.lines, ...r.advice.map(x => x.text)].join(' | ');
      assert.doesNotMatch(said, /(?:^|\| )Mở giao tranh|máu rồi mở giao tranh/, `${me} ${team}: ${said}`);
    }
  }
  assert.ok(opens > 2, `${opens}`);
});
test('khống chế tích sẵn: đối thủ thoát được bằng chiêu cuối thì trong trận không nói là không có chiêu thoát', () => {
  const m = play('mid', 'Annie', ['Ornn', 'Vi', null, 'Jinx', 'Lulu'], ['Garen', 'Lee Sin', 'Orianna', 'Kai\'Sa', 'Nami']), at = foe => texts(now(play('mid', 'Annie', ['Ornn', 'Vi', null, 'Jinx', 'Lulu'], ['Garen', 'Lee Sin', foe, 'Kai\'Sa', 'Nami']), {foe})).join(' ');
  for (const foe of ['Ahri', 'Kassadin']) { assert.doesNotMatch(at(foe), new RegExp(`${foe} không có chiêu thoát`), foe); assert.match(at(foe), new RegExp(`trước khi ${foe} kịp dùng chiêu cuối`), foe); }
  assert.match(texts(now(m, {foe: 'Orianna'})).join(' '), /Orianna không có chiêu thoát/);
});
test('địch ngắm chiêu cuối từ rất xa: chỉ bảo đứng sau tướng đỡ đòn khi đội còn người đó', () => {
  const said = (mates, away = []) => { const m = runMatch(data, stateOf({me: 'Ahri', lane: 'mid', allies: {baron: 'Teemo', jungle: 'Master Yi', dragon: 'Jinx', support: 'Soraka', ...mates}, enemies: {baron: 'Garen', jungle: 'Lee Sin', mid: 'Orianna', dragon: 'Caitlyn', support: 'Lulu'}})); return runLive(data, m, {...LIVE, foe: 'Caitlyn', away}).advice.map(l => l.text).join(' '); };
  assert.match(said({}), /lùi hẳn về sau: chiêu cuối của Caitlyn/); assert.doesNotMatch(said({}), /tướng đỡ đòn/);
  assert.match(said({baron: 'Ornn'}), /đứng sau Ornn: chiêu cuối của Caitlyn/); assert.doesNotMatch(said({baron: 'Ornn'}, ['Ornn']), /đứng sau/);
});
test('chiêu đã giữ để ngắt chiêu cuối của một người thì không được bảo dùng lên tướng địch đang mạnh', () => {
  const foes = mid => play('baron', "Cho'Gath", [null, 'Vi', 'Orianna', 'Jinx', 'Lulu'], ['Riven', 'Lee Sin', mid, 'Ashe', 'Nami']), said = (m, foe) => now(m, {foe}).advice.map(l => l.text).join(' | ');
  const held = foes('Katarina'); assert.match(fight(now(held, {foe: 'Riven'})), /Giữ chiêu 2 để ngắt chiêu cuối của Katarina/);
  for (const foe of ['Riven', 'Katarina']) assert.doesNotMatch(said(held, foe), /[Dd]ùng chiêu 2 câm lặng/, foe);
  assert.match(said(foes('Ahri'), 'Riven'), /Dùng chiêu 2 câm lặng Riven trước/, 'không phải giữ cho ai thì vẫn dùng câm lặng trước');
});
test('chiêu lướt đã giữ để thoát người áp sát thì không được bảo dùng để né chiêu của tướng khác', () => {
  for (const [me, k] of [['Corki', 2], ['Caitlyn', 3]]) {
    const bot = jungle => play('dragon', me, ['Ornn', 'Vi', 'Orianna', null, 'Lulu'], ['Garen', jungle, 'Ahri', 'Jhin', 'Nami']), of = (m, foe) => now(m, {foe}).advice.filter(l => l.about === foe).map(l => l.text).join(' | '), spend = new RegExp(`Dùng chiêu ${k} để né`);
    const held = bot("Kha'Zix"); assert.match(fight(now(held, {foe: 'Ahri'})), new RegExp(`giữ chiêu ${k} để thoát khi Kha'Zix áp sát`), me);
    for (const foe of ['Ahri', 'Nami', 'Garen']) assert.doesNotMatch(of(held, foe), spend, `${me} gặp ${foe}`);
    assert.match(of(bot('Amumu'), 'Nami'), spend, `${me}: không ai áp sát thì vẫn dùng chiêu lướt để né`);
  }
});

test('khống chế duy nhất đã giữ để ngắt chiêu cuối, hoặc đã dành cho tướng đang mạnh, thì không câu nào khác bảo dùng nó cho người khác', () => {
  const axe = foes => play('baron', 'Darius', [null, 'Skarner', 'Ahri', 'Jinx', 'Lulu'], foes), mf = axe(["Cho'Gath", 'Fizz', 'Hwei', 'Miss Fortune', 'Swain']), up = now(mf, {self: 'ahead'}), all = [...up.advice.map(l => l.text), fight(up)].join(' | ');
  assert.match(all, /Chủ động bắt Miss Fortune: tiến tới, giữ chiêu 3 để ngắt chiêu cuối của Miss Fortune/); assert.doesNotMatch(all, /kéo bằng chiêu 3|dùng chiêu 3 kéo/);
  const hot = axe(['Dr. Mundo', 'Wukong', 'Annie', 'Caitlyn', 'Brand']); assert.match(fight(now(hot)), /giữ chiêu 3 để kéo Annie/);
  const on = now(hot, {foe: 'Brand'}); assert.ok(on.advice.some(l => /dùng chiêu 3: Brand không có chiêu thoát/.test(l.text))); assert.doesNotMatch(fight(on), /giữ chiêu 3 để kéo Annie/);
  // Với tới được tuyến sau thì chiêu kéo cũng chỉ dành cho một người.
  const open = play('baron', 'Darius', [null, 'Vi', 'Orianna', 'Jinx', 'Lulu'], ['Garen', 'Fizz', 'Hwei', 'Ashe', 'Brand']), brand = now(open, {foe: 'Brand'});
  assert.match(fight(now(open)), /chiêu 3 kéo Fizz/); assert.ok(brand.advice.some(l => /dùng chiêu 3: Brand không có chiêu thoát/.test(l.text))); assert.doesNotMatch(fight(brand), /chiêu 3 kéo Fizz|kéo bằng chiêu 3/);
});

test('ở lại giữ đồng đội thì khống chế vẫn được nói, dù câu về tướng đang mạnh đã nhắc chiêu đó', () => {
  const cho = play('baron', "Cho'Gath", [null, 'Shyvana', 'Zed', 'Ezreal', 'Pyke'], ['Garen', 'Kayn', 'Sylas', 'Sivir', 'Rakan']);
  for (const foe of [null, 'Garen', 'Kayn', 'Sylas', 'Sivir', 'Rakan']) assert.match(fight(now(cho, {foe})), /giữ chiêu 1 để/, String(foe));
});
