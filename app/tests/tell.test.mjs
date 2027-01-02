// Strat nói lại kết luận của Lab: đúng người, đúng chiêu, ngắn, không trái với phần còn lại của kế hoạch.
import test from 'node:test';
import assert from 'node:assert/strict';
import {data, LANES, draft, wordCount, randomDraft, seen} from './load.mjs';
import {fightLines, laneLine, coreOf} from '../src/tell.js';
import {makeBuild} from '../src/build.js';
import {makePlan} from '../src/play.js';
import {field} from '../src/match.js';
import {fightLines as clashLines} from '../src/fight.js';
import {faceLines, heldLine, selfLines} from '../src/now.js';
import {laneCombo} from '../src/lab.js';
import {laneLines} from '../src/lane.js';

const YI = 'Master Yi', five = l => Object.fromEntries(LANES.map((x, i) => [x, l[i]]).filter(x => x[1]));
const US = ['Ornn', null, 'Orianna', 'Jinx', 'Nami'], yi = (them, us = US, lane = 'jungle') => draft({lane, me: YI, allies: five(us), enemies: five(them)});
const said = (...a) => fightLines(data, yi(...a)).lines;

test('Core đi cùng dữ liệu của app và theo bộ trang bị đang dùng', () => {
  assert.ok(data.core.champions[YI] && data.core.items['Kraken Slayer']);
  assert.equal(coreOf(data), coreOf({...data}), 'dữ kiện, trang bị và tỉ lệ thắng như cũ thì dùng lại kết quả đã tính');
  assert.notEqual(coreOf(data), coreOf({...data, builds: {...data.builds}}), 'đổi bộ trang bị thì tính lại');
  assert.notEqual(coreOf(data), coreOf({...data, core: {...data.core}}), 'đổi dữ kiện thì tính lại');
});

test('chỉ Master Yi dùng câu do Lab tính, tướng khác giữ câu viết sẵn', () => {
  const d = {...yi(['Jax', 'Vi', 'Ahri', 'Ashe', 'Leona']), me: 'Lee Sin'};
  assert.equal(fightLines(data, d), null);
  assert.equal(fightLines(data, draft({lane: 'jungle', me: YI})), null, 'chưa biết địch là ai thì Lab không kết luận');
  assert.ok(makePlan(data, draft({lane: 'jungle', me: YI})).fight, 'khi đó vẫn có câu viết sẵn');
});

test('câu giao tranh nêu đúng chiêu phải chờ, đúng mục tiêu và vì sao', () => {
  assert.match(said(['Malphite', 'Rammus', 'Lissandra', 'Ashe', 'Leona'])[0], /^Chờ \S.*( dùng [QWER])? và \S.* dùng [QWER], sau đó dùng Q tới Ashe: /);
  assert.match(said(['Tryndamere', 'Kindred', 'Katarina', 'Ezreal', 'Yuumi'])[0], /^Địch khó giữ chân bạn: .*Q tới Ezreal/);
  assert.match(said(['Dr. Mundo', 'Sion', 'Galio', "Cho'Gath", 'Braum'])[0], /đánh tướng đứng gần nhất.*không có mục tiêu mỏng/);
});

test('câu thứ hai là điều đáng nhớ nhất: không ai đỡ đòn, bất tử, chiêu chặn đòn đánh, đồng đội giữ mạng', () => {
  const normal = ['Garen', 'Lee Sin', 'Ahri', "Kai'Sa", 'Nautilus'];
  assert.match(said(normal, ['Teemo', null, 'Lux', 'Ezreal', 'Soraka'])[1], /^Đội không có tướng đỡ đòn/);
  assert.match(said(['Tryndamere', 'Lee Sin', 'Ahri', "Kai'Sa", 'Nautilus'])[1], /Tryndamere .*R/);
  assert.match(said(['Jax', 'Lee Sin', 'Ahri', "Kai'Sa", 'Nautilus'])[1], /Jax dùng E/);
  assert.match(said(normal, ['Ornn', null, 'Kayle', 'Jinx', 'Nami'])[1], /R của Kayle giữ mạng/);
});

test('đấu đường: nói đúng chiêu cản trở của từng đối thủ', () => {
  for (const [n, re] of [['Shen', /Shen dùng W/], ['Nasus', /W của Nasus/], ['Malphite', /E của Malphite/], ['Pantheon', /E của Pantheon/], ['Zed', /Giữ Q để né R của Zed/], ['Tryndamere', /Tryndamere.*R/]]) assert.match(laneLine(data, YI, n), re, n);
  assert.equal(laneLine(data, YI, 'Ezreal'), null);
  assert.equal(laneLine(data, 'Garen', 'Shen'), null, 'tướng khác giữ cách nói cũ');
});

test('800 trận của Yi: câu ngắn, đúng người, và cả kế hoạch cùng nhắm một mục tiêu', () => {
  let n = 0;
  for (let i = 0; n < 800; i++) {
    const r = randomDraft(i, {full: true}), d = {...r, me: YI};
    if ([...Object.values(r.allies), ...Object.values(r.enemies)].includes(YI)) continue;
    n++;
    const plan = makePlan(data, d), shown = plan.phases.find(p => p.id === 'fight').lines, f = {lines: shown.slice(0, 1 + (plan.also ? 1 : 0))}, at = `#${i}`, foes = Object.values(d.enemies), mates = Object.values(d.allies);
    assert.equal(plan.fight, fightLines(data, d).lines[0], at);
    // Lý do chọn mục tiêu đứng ở nhiệm vụ, nên câu giao tranh nằm cạnh nhiệm vụ là đúng câu đó bỏ lý do.
    const said = plan.bare, why = f.lines[0].match(/: (.+)\.$/)?.[1];
    assert.ok(f.lines[0] === said || said === f.lines[0].replace(`: ${why}`, '') && why.replace(/^mục tiêu mỏng/, 'mỏng').split(', ').every(x => plan.task.why.toLowerCase().includes(x)), `${at} ${said} ${plan.task.why}`);
    for (const l of f.lines) { assert.ok(wordCount(l) <= 25, `${at} ${l}`); assert.match(l, /^[A-ZĐÀ-Ỹ].*\.$/, at); assert.doesNotMatch(l, /undefined|null|của bạn của/, at); }
    // Nhiệm vụ nêu thêm người kế tiếp sau khi hạ xong, nên chỉ xét người được nêu đầu tiên.
    const aim = f.lines[0].match(/Q tới (.+?)(?::| trước)/)?.[1];
    if (aim) { assert.ok(foes.includes(aim), `${at} ${f.lines[0]}`); const first = plan.job.split(' rồi chuyển ngay sang ')[0]; assert.ok(foes.filter(x => x !== aim).every(x => !new RegExp(`(?<![\\p{L}'])${x}(?![\\p{L}'])`, 'u').test(first)), `${at}: "${plan.job}" trái với "${f.lines[0]}"`); }
    else assert.doesNotMatch(plan.job, /Kết liễu/, `${at}: ${plan.job}`);
    const early = plan.phases[0].lines.join(' ');
    assert.ok(!(/chỉ giao tranh khi/.test(early) && /giao tranh ngay(?! khi)/.test(early)), `${at} vừa bảo chờ vừa bảo vào ngay: ${early}`);
    if (/không có tướng đỡ đòn/.test(f.lines.join())) assert.ok(!mates.some(x => data.champions[x].tags.includes('front')), at);
  }
});

test('đi hỗ trợ: chỉ một điều kiện để giao tranh, không có câu nào nói khác đi', () => {
  const d = draft({lane: 'support', me: YI, allies: five(['Nautilus', 'Rammus', 'Lux', 'Xayah', null]), enemies: five(['Darius', 'Twitch', 'Ahri', 'Smolder', 'Soraka'])}), said = makePlan(data, d).phases[0].lines;
  assert.match(said[0], /^Bạn không có khống chế hay chiêu bảo vệ Xayah: chỉ giao tranh khi Soraka đã dùng E/);
  assert.equal(said.filter(l => /giao tranh khi|trao đổi khi|khó giữ chân/.test(l)).length, 1, said.join(' '));
});

test('đường Rồng: chiêu làm đòn đánh trượt còn tác dụng một lúc sau khi dùng, nên chờ chiêu hết chứ không vào ngay', () => {
  const d = draft({lane: 'dragon', me: YI, allies: five(['Ornn', 'Vi', 'Ahri', null, 'Zyra']), enemies: five(['Darius', 'Lee Sin', 'Orianna', 'Nilah', 'Janna'])}), said = makePlan(data, d).phases[0].lines.join(' ');
  assert.match(said, /khi W( của Nilah)? đã hết/);
  assert.doesNotMatch(said, /Nilah đã dùng W/);
});

test('đã dặn cách xử lý R của Tryndamere ở đường thì giao tranh không dặn lại', () => {
  const d = draft({lane: 'baron', me: YI, allies: five([null, 'Rammus', 'Veigar', 'Lucian', 'Thresh']), enemies: five(['Tryndamere', "Rek'Sai", 'Zyra', 'Ashe', 'Nautilus'])}), {early, fight} = seen(d);
  assert.match(early[0], /Tryndamere bật chiêu cuối/);
  assert.doesNotMatch(fight.join(' '), /Tryndamere/);
});

test('dòng giới thiệu Yi chỉ nói Yi là tướng gì: lúc nào vào giao tranh là việc của từng trận', () => {
  assert.doesNotMatch(data.champions[YI].role, /khi địch|chờ/i);
});

test('chiêu đã nhắc ở phần đấu đường thì phần giao tranh nói điều khác', () => {
  const d = draft({lane: 'baron', me: YI, allies: five([null, 'Vi', 'Orianna', 'Jinx', 'Lulu']), enemies: five(['Shen', 'Lee Sin', 'Ahri', "Kai'Sa", 'Nami'])}), {early, fight} = seen(d);
  assert.match(early[0], /Shen dùng chiêu 2/);
  assert.doesNotMatch(fight.join(' '), /Shen dùng chiêu 2/);
});

test('trang bị của Yi: món nào khác bộ gốc hoặc mua sớm hơn đều ghi vì ai, tên có trong trận, chữ khớp với món', () => {
  const base = data.builds[YI].jungle, gives = (n, x) => data.items[n].gives.includes(x);
  let named = 0;
  for (let i = 0; i < 300; i++) for (const lane of ['jungle', 'baron']) {
    const d = randomDraft(i, {me: false, full: i % 3 > 0});
    if (Object.values(d.enemies).includes(YI)) continue;
    const at = `#${i} ${lane}`, b = makeBuild(data, {...d, me: YI, lane, allies: {}}), foes = Object.values(d.enemies);
    for (const {name, note} of b.items) {
      if (!base.items.includes(name) && name !== base.boots) assert.ok(note, `${at}: ${name} thiếu lý do`);
      if (!note) continue;
      const who = foes.filter(n => note.includes(n));
      if (/ (của|chống) /.test(note) || /^hạ nhanh (?!tướng)/.test(note)) { assert.ok(who.length, `${at}: ${note}`); named++; }
      if (/phép/.test(note)) assert.ok(gives(name, 'mr'), `${at}: ${name}, ${note}`);
      if (/giáp chống|^thêm giáp/.test(note)) assert.ok(gives(name, 'armor'), `${at}: ${name}, ${note}`);
      if (/xuyên giáp/.test(note)) assert.equal(data.items[name].group, 'armorPen', `${at}: ${name}, ${note}`);
      if (/hồi máu/.test(note)) assert.ok(gives(name, 'antiheal'), `${at}: ${name}, ${note}`);
      assert.ok(wordCount(note) <= 6, `${at}: ${note}`);
    }
    for (const n of [...b.runes, ...b.spells]) if (n in b.notes) assert.ok(foes.some(f => b.notes[n].includes(f)), `${at}: ${b.notes[n]}`);
    for (const n of b.spells.filter(n => n === 'Cleanse')) assert.ok(b.notes[n], at);
  }
  assert.ok(named > 200, `chỉ ${named} ghi chú có tên`);
});

test('trang bị của Yi đổi theo trận, tướng khác vẫn theo luật cũ', () => {
  const at = (them, lane = 'jungle') => makeBuild(data, yi(them, [], lane)), names = b => b.items.map(i => i.name);
  const tanks = at(['Dr. Mundo', 'Sion', 'Galio', "Cho'Gath", 'Braum']), heal = at(['Aatrox', 'Warwick', 'Vladimir', 'Samira', 'Soraka']), lock = at(['Malphite', 'Rammus', 'Lissandra', 'Ashe', 'Leona'], 'dragon');
  assert.match(tanks.items.find(i => i.name === 'Blade of the Ruined King').note, /^hạ nhanh/);
  assert.match(heal.items.find(i => i.name === 'Mortal Reminder').note, /Soraka/);
  assert.match(lock.notes.Cleanse, /khống chế/);
  assert.deepEqual(names(at([])), names(makeBuild(data, draft({lane: 'jungle', me: YI}), 'base')), 'chưa biết địch thì giữ bộ gốc');
  assert.equal(new Set([tanks, heal, at(['Rumble', 'Amumu', 'Syndra', 'Ziggs', 'Zyra'])].map(b => names(b).join())).size, 3);
});

const RIDER = (jungle, dragon, enemies = {}) => ({lane: 'support', me: 'Yuumi', allies: {baron: 'Shen', jungle, mid: 'Orianna', dragon}, enemies, bans: [], pool: {}, plan: null});
const CONTROL = {baron: 'Malphite', jungle: 'Rammus', mid: 'Lissandra', dragon: 'Ashe', support: 'Leona'};
test('Yuumi: nhiệm vụ, hướng thắng, phân công và sơ đồ đều nói về cùng một người được bám', () => {
  const d = RIDER('Master Yi', 'Jhin', CONTROL), {m, all} = seen(d), host = m.plan.ward;
  assert.equal(host, 'Jhin', 'Master Yi lao vào giữa năm tướng khống chế');
  assert.equal(m.plan.task.title, 'Bám Jhin');
  assert.equal(m.plan.roles.carry, 'Jhin');
  assert.ok(field(data, m).links.some(l => l.from === 'Yuumi' && l.to === 'Jhin' && l.text === 'Bạn bám Jhin'));
  assert.ok(!/Cả đội bảo vệ Master Yi|bám theo Master Yi|cạnh chủ lực/.test(all.join(' ')), all.filter(l => /Master Yi/.test(l)).join('\n'));
});
test('tướng không có khống chế thì không bị bảo giữ khống chế; không có chiêu cơ động thì không bị bảo giữ chiêu đó', () => {
  const assassins = {baron: 'Akali', jungle: "Kha'Zix", mid: 'Zed', dragon: 'Ezreal', support: 'Pyke'};
  for (const [me, lane] of [['Yuumi', 'support'], ["Kog'Maw", 'dragon'], ['Sivir', 'dragon'], ['Nasus', 'baron'], ['Olaf', 'baron'], ['Kayle', 'baron']]) {
    const allies = {baron: 'Ornn', jungle: 'Vi', mid: 'Orianna', dragon: 'Jinx', support: 'Nami'}; delete allies[lane];
    const text = seen({lane, me, allies, enemies: assassins, bans: [], pool: {}, plan: null}).all.join('\n');
    assert.ok(!/(giữ|dành) khống chế cho/i.test(text), `${me}: ${text.match(/.*(?:giữ|dành) khống chế cho.*/i)?.[0]}`);
    if (me !== 'Kayle') assert.ok(!/giữ chiêu cơ động/.test(text), `${me}: ${text.match(/.*giữ chiêu cơ động.*/)?.[0]}`);
  }
});
test('Yuumi chưa đủ hai đội vẫn có lời khuyên đọc được: chưa có đồng đội, chưa có địch, đi đường khác', () => {
  for (const d of [{lane: 'support', me: 'Yuumi', allies: {}, enemies: {}}, {lane: 'support', me: 'Yuumi', allies: {dragon: 'Jinx'}, enemies: {}}, {lane: 'support', me: 'Yuumi', allies: {}, enemies: CONTROL}, {lane: 'mid', me: 'Yuumi', allies: {baron: 'Ornn'}, enemies: {mid: 'Ahri'}}]) {
    const {m, all} = seen({bans: [], pool: {}, plan: null, ...d});
    assert.ok(m.plan.task.title && all.every(l => !/undefined|null|\{[tc]\}/.test(l)), JSON.stringify(d));
  }
});
test('Yuumi: lá chắn chỉ để dành cho đúng những người mà câu giao tranh nhắc tới, và những người đó đứng đầu danh sách', () => {
  for (const [enemies, count] of [[{baron: 'Camille', jungle: "Kha'Zix", mid: 'Ahri', dragon: 'Samira', support: 'Leona'}, 2], [CONTROL, 1]]) {
    const {m} = seen(RIDER('Master Yi', 'Jinx', enemies)), held = m.targets.filter(t => /^Giữ chiêu 3/.test(t.act)).map(t => t.name), [fight] = m.plan.phases.find(p => p.id === 'fight').lines;
    assert.equal(held.length, count, JSON.stringify(m.targets));
    assert.ok(held.every(n => fight.includes(n)), `${held} | ${fight}`);
    assert.deepEqual(m.targets.slice(0, count).map(t => t.name), held);
    assert.ok(m.targets.every(t => !/[Kk]hống chế trước/.test(t.act)));
  }
});

test('lý do mua gọi đúng xuyên kháng phép và giảm giáp', () => {
  const magic = five(['Ornn', 'Maokai', 'Galio', "Cho'Gath", 'Braum']), armor = five(['Malphite', 'Rammus', 'Lissandra', 'Varus', 'Leona']);
  const shown = (me, lane, enemies) => makeBuild(data, draft({me, lane, enemies})).items.filter(i => i.note);
  const mage = shown('Ahri', 'mid', magic), fighter = shown('Aatrox', 'jungle', armor);
  assert.match(mage.find(i => i.name === 'Void Staff')?.note ?? '', /^xuyên kháng phép/);
  assert.match(fighter.find(i => i.name === 'Black Cleaver')?.note ?? '', /^giảm giáp/);
});

const CAIT = (dragon, support, foes = {}, mates = {}) => { const d = draft({lane: 'dragon', me: 'Caitlyn', allies: {baron: 'Ornn', jungle: 'Vi', mid: 'Orianna', support: 'Nami', ...mates}, enemies: {baron: 'Garen', jungle: 'Lee Sin', mid: 'Ahri', dragon, support, ...foes}}), m = makePlan(data, d); return Object.fromEntries(m.phases.map(p => [p.id, p.lines])); };
const early = (...a) => Object.values(CAIT(...a))[0], late = (...a) => Object.entries(CAIT(...a)).filter(([id]) => id !== 'early').flatMap(([, l]) => l);
test('xạ thủ có bẫy: hai người cùng lao tới được thì một câu giữ chiêu, không lặp lại hai lần', () => {
  const l = early('Nilah', 'Rakan'), held = l.filter(t => /Giữ E/.test(t)); assert.equal(held.length, 1, l.join(' | ')); assert.match(held[0], /Nilah/); assert.match(held[0], /Rakan/);
  assert.ok(wordCount(held[0]) <= 25);
});
test('xạ thủ có bẫy: lợi thế tầm đánh chỉ nói trước người đánh gần hơn hẳn', () => {
  assert.ok(early('Sivir', 'Nami', {}, {support: 'Lulu'}).some(t => /^Tầm đánh của bạn xa hơn hẳn Sivir/.test(t)));
  for (const n of ['Jhin', "Kog'Maw", 'Draven']) assert.ok(!early(n, 'Nami', {}, {support: 'Lulu'}).some(t => /Tầm đánh của bạn xa hơn hẳn/.test(t)), n);
});
test('xạ thủ có bẫy: bẫy nối theo khống chế của đồng đội, và chỉ phần giao tranh nói thêm đòn bắn xa', () => {
  const chain = l => l.filter(t => /khống chế bằng [QWER].*đặt bẫy W nối tiếp/.test(t)), a = chain(early('Jhin', 'Lulu', {}, {support: 'Leona'})), b = chain(late('Jhin', 'Lulu', {}, {support: 'Leona'}));
  assert.ok(a.length && a.every(t => !/gấp đôi/.test(t)), a.join(' | ')); assert.ok(b.length && b.every(t => /gấp đôi/.test(t)), b.join(' | '));
});
test('xạ thủ có bẫy: nhiều người áp sát thì đặt bẫy dưới chân, và chỉ ngắm chiêu cuối khi họ ở xa', () => {
  const l = late('Jhin', 'Soraka', {jungle: "Kha'Zix", mid: 'Zed'}); assert.ok(l.some(t => /đặt sẵn bẫy W dưới chân/.test(t)), l.join(' | ')); assert.ok(l.some(t => /^Chỉ dùng R kết liễu .* ở xa: bạn phải đứng yên để ngắm\.$/.test(t)), l.join(' | '));
});
test('xạ thủ có bẫy đi cùng người chỉ khống chế chắc bằng chiêu cuối nhưng có chiêu móc: nối theo chiêu móc từ đầu trận', () => {
  const l = early('Jhin', 'Lulu', {}, {support: 'Nautilus'}); assert.ok(l.includes('Nautilus kéo bằng Q, bạn đặt bẫy W tiếp.'), l.join(' | '));
});

const CAM = (baron, foes = {}, me = 'Camille') => makePlan(data, draft({lane: 'baron', me, allies: {jungle: 'Vi', mid: 'Orianna', dragon: 'Jinx', support: 'Lulu'}, enemies: {baron, jungle: 'Lee Sin', mid: 'Ahri', dragon: 'Ashe', support: 'Nami', ...foes}}));
const told = m => m.phases.flatMap(p => p.lines);
test('chiêu cuối nhốt mục tiêu: nói nhốt ai và vì sao, không dặn để dành né chiêu', () => {
  for (const [dragon, why] of [['Ashe', /địch đứng cạnh bị đẩy ra ngoài/], ["Kai'Sa", /Kai'Sa còn E cũng không ra được/]]) {
    const l = told(CAM('Garen', {dragon})), cage = l.filter(t => /nhốt lại bằng R/.test(t)); assert.equal(cage.length, 1, l.join(' | ')); assert.match(cage[0], why); assert.ok(wordCount(cage[0]) <= 25);
    assert.ok(!l.some(t => /Dùng R đúng lúc .* né/.test(t)), l.join(' | ')); assert.ok(l.some(t => /móc E vào tường gần/.test(t)), l.join(' | '));
  }
});
test('chiêu cuối nhốt mục tiêu gặp Malphite: một câu nói cả hai việc, nhảy vào nhốt đúng lúc đó để né luôn', () => {
  const l = told(CAM('Malphite', {dragon: "Kai'Sa"})).filter(t => /nhốt/.test(t)); assert.ok(l.includes("Dùng R nhảy vào nhốt Kai'Sa đúng lúc Malphite dùng R: vừa né được chiêu này, vừa giữ Kai'Sa lại."), l.join(' | '));
});
test('người đẩy lẻ có chiêu nhốt thì tới giao tranh để bắt người, trừ khi thắng được đường của mình; người không có chiêu nhốt vẫn đẩy lẻ', () => {
  assert.match(CAM('Garen').task.title, /^Kết liễu /); assert.equal(CAM('Kayle').task.title, 'Đẩy đường xa'); assert.equal(CAM('Garen', {}, 'Fiora').task.title, 'Đẩy đường xa');
});
test('hai đòn cường hóa phải chờ nhịp: mỗi loại đối thủ một cách nói', () => {
  const start = foe => CAM(foe).phases[0].lines.join(' | ');
  assert.match(start('Teemo'), /Chờ Teemo dùng Q và bạn hết mù rồi mới đánh hai đòn Q của bạn: đang mù thì đòn đánh trượt/);
  // Vừa dùng chiêu thì né đòn mới bắt đầu: phải chờ hết hiệu ứng chứ không đánh ngay lúc đó.
  for (const n of ['Shen', 'Nilah']) assert.match(start(n), new RegExp(`Chờ ${n} dùng W và hết né đòn rồi mới đánh hai đòn Q`));
  assert.match(start('Olaf'), /chờ một nhịp rồi đánh đòn thứ hai: đòn này gây sát thương chuẩn, giáp của Olaf không cản được/);
  assert.match(start('Kennen'), /nửa ngoài vùng chiêu/); assert.match(start('Ornn'), /Từ cấp 5, nhốt Ornn bằng R/);
});
test('chiêu câm lặng và chiêu cuối kết liễu: nói dùng trước chiêu nào, dành cho ai, không dặn chờ người đó lướt', () => {
  const cho = (baron, foes) => told(CAM(baron, foes, "Cho'Gath")), l = cho('Garen', {dragon: "Kai'Sa"});
  assert.ok(l.includes("Dùng W câm lặng Kai'Sa trước rồi hất tung bằng Q: Kai'Sa không dùng được E để né."), l.join(' | ')); assert.ok(l.some(t => /^Để dành R kết liễu Garen khi Garen thấp máu/.test(t)), l.join(' | ')); assert.ok(!l.some(t => /khi Kai'Sa đã dùng E/.test(t)), l.join(' | '));
  assert.ok(cho('Garen', {support: 'Zilean'}).some(t => /^Để dành R kết liễu .* nhưng chờ Zilean dùng R trước/.test(t))); assert.ok(!cho('Shen').some(t => /chờ Shen dùng R trước/.test(t)), 'Shen chỉ cứu được đồng đội');
  assert.ok(cho('Malphite').some(t => /^Trước cấp 5, Malphite không có chiêu thoát: .*câm lặng ngay bằng W/.test(t) && wordCount(t) <= 25)); assert.ok(CAM('Garen', {}, "Cho'Gath").map.times.some(x => x.lines.some(t => /dùng R kết liễu Sứ Giả và Baron/.test(t) && /Lee Sin khó cướp/.test(t))));
  // Tên người đi rừng dài tới mấy thì câu này vẫn không quá 25 chữ.
  for (const jungle of ['Jarvan IV', 'Nunu & Willump']) assert.ok(CAM('Garen', {jungle}, "Cho'Gath").map.times.flatMap(x => x.lines).filter(t => /kết liễu Sứ Giả và Baron/.test(t)).every(t => wordCount(t.replace(/(?<!\p{L})R(?!\p{L})/u, 'chiêu cuối')) <= 25));
});
test('cộng dồn chảy máu và chiêu kéo ngay trước mặt: trúng nửa ngoài, chờ hết né đòn, đủ cộng dồn mới kết liễu', () => {
  const axe = (baron, foes) => told(CAM(baron, foes, 'Darius')), rim = l => l.some(t => /^Dùng Q sao cho .+ nằm ở nửa ngoài vùng chiêu: chỉ nửa này mới cộng dồn chảy máu và hồi máu/.test(t));
  for (const n of ['Garen', 'Nasus', 'Sett', 'Mordekaiser']) assert.ok(rim(axe(n)), n);
  assert.ok(axe('Sett').includes('Sett không có chiêu thoát: dùng E khi Sett đứng yên, trúng thì nối W ngay.'));
  const foil = l => l.find(t => /đánh dài: đòn đánh .*không đặt được cộng dồn chảy máu/.test(t)); assert.match(foil(axe('Teemo')) ?? '', /^Chờ Teemo dùng Q và bạn hết mù/);
  const reap = l => l.find(t => /kết liễu .* đủ năm cộng dồn chảy máu/.test(t)); assert.match(reap(axe('Garen')), /hạ gục thì dùng lại được ngay lên Lee Sin\.$/); assert.match(reap(axe('Garen', {support: 'Zilean'})), /và Zilean đã dùng R: hạ gục là dùng lại được\.$/);
  const kat = axe('Garen', {mid: 'Katarina'}); assert.ok(kat.includes('Giữ E để ngắt R của Katarina, không dùng sớm hơn.')); assert.ok(!kat.some(t => /giữ E để kéo/.test(t)), kat.join(' | '));
  // Gặp tướng có nội tại này thì mình là người phải lùi trước khi bị đặt đủ.
  assert.ok(told(CAM('Darius', {}, 'Aatrox')).some(t => /^Trao đổi ngắn rồi lùi lại: chịu đủ năm cộng dồn chảy máu/.test(t)));
  for (const n of ['Nunu & Willump', "Cho'Gath", 'Dr. Mundo']) assert.ok(axe(n).every(t => wordCount(t) <= 25), n);
});
test('đồng đội chờ địch bị hất tung mới dùng được chiêu cuối: người đánh gần được nhắc', () => {
  const m = makePlan(data, draft({lane: 'baron', me: "Cho'Gath", allies: {jungle: 'Vi', mid: 'Yasuo', dragon: 'Jinx', support: 'Lulu'}, enemies: {baron: 'Garen', jungle: 'Lee Sin', mid: 'Ahri', dragon: 'Ashe', support: 'Nami'}}));
  assert.ok(told(m).some(t => /hất tung nhiều người một lúc bằng Q: Yasuo nối R ngay/.test(t)), told(m).join(' | '));
});
const COR = (foes = {}, support = 'Lulu') => makePlan(data, draft({lane: 'dragon', me: 'Corki', allies: {baron: 'Ornn', jungle: 'Vi', mid: 'Orianna', support}, enemies: {baron: 'Garen', jungle: 'Lee Sin', mid: 'Ahri', dragon: 'Jhin', support: 'Soraka', ...foes}}));
test('chiêu cuối nhiều lượt bắn: cấu rỉa ai trước giao tranh, ai chắn được, chờ chiêu phản đạn nào', () => {
  assert.ok(told(COR()).includes('Trước giao tranh, bắn R từ xa cấu rỉa Jhin, chọn góc không bị Garen chắn.'), told(COR()).join(' | '));
  assert.ok(told(COR({mid: 'Mel'})).some(t => /^Trước giao tranh, bắn R từ xa cấu rỉa .* khi Mel đã dùng W/.test(t) && wordCount(t) <= 25), told(COR({mid: 'Mel'})).join(' | '));
});
test('đội địch nhiều tướng đỡ đòn: chiêu giảm giáp, kháng phép dùng lên người đứng gần nhất cho cả đội', () => {
  const tanks = {baron: 'Dr. Mundo', jungle: 'Sion', mid: 'Galio', dragon: 'Ashe', support: 'Braum'}, line = /^Dùng E lên tướng đứng gần nhất: giáp và kháng phép/;
  assert.ok(told(COR(tanks)).some(t => line.test(t)), told(COR(tanks)).join(' | ')); assert.ok(!told(COR()).some(t => line.test(t)));
});
test('đồng đội giữ chân trước ở đường Rồng: nói rõ bạn nối bằng chiêu nào', () => {
  for (const [n, k] of [['Morgana', 'Q'], ['Lux', 'Q'], ['Leona', 'Q']]) assert.ok(told(COR({}, n)).some(t => t.startsWith(`${n} `) && t.includes(`bằng ${k}, bạn dùng Q và E ngay sau đó.`)), `${n}: ${told(COR({}, n)).join(' | ')}`);
});
test('phối hợp ở đường Rồng mà cần chiêu cuối thì luôn nói từ cấp 5, ở mọi cặp tướng', () => {
  const at = l => Object.keys(data.builds).filter(n => data.builds[n][l]), says = (me, mate) => laneCombo(data, me, mate) ?? '';
  assert.match(says('Corki', 'Nautilus'), /^Từ cấp 5, Nautilus giữ chân địch bằng R, bạn dùng Q và E ngay sau đó\.$/);
  for (const [l, o] of [['dragon', 'support'], ['support', 'dragon']]) for (const me of at(l)) for (const mate of at(o).filter(n => n !== me)) if (/(?<![\p{L}'])R(?![\p{L}'])/u.test(says(me, mate))) assert.match(says(me, mate), /^Từ cấp 5, /, `${me} cùng ${mate}`);
});
test('chiêu lướt hồi lại nhờ dấu: mọi câu lao vào đều nói chiêu đặt dấu trước, chiêu cuối chỉ có một việc', () => {
  const at = (me, mid) => told(makePlan(data, draft({lane: 'mid', me, allies: {baron: 'Ornn', jungle: 'Vi', dragon: 'Jinx', support: 'Lulu'}, enemies: {baron: 'Garen', jungle: 'Lee Sin', mid, dragon: 'Ashe', support: 'Nami'}}))), moon = mid => at('Diana', mid);
  for (const n of ['Annie', 'Lux', 'Zed', 'Galio', 'Nunu & Willump', "Cho'Gath"]) for (const t of moon(n)) { assert.ok(wordCount(t) <= 25, t); if (/(?:áp sát|lao tới)/.test(t) && /(?<!\p{L})E(?!\p{L})/u.test(t)) assert.match(t, /(?<!\p{L})[QR](?!\p{L})/u, t); }
  assert.ok(moon('Annie').some(t => /trúng thì .*E, từ cấp 5 thêm R/.test(t))); assert.ok(moon('Yasuo').some(t => /^Chờ Yasuo dùng W rồi mới dùng Q/.test(t)));
  const mine = moon('Annie').filter(t => /(?:dùng|nối) R(?! của \p{Lu})/iu.test(t) && !/cấp 5/.test(t)); assert.ok(mine.length <= 1, mine.join(' | '));
  // Ở phía bên kia, chiêu đặt dấu là chiêu phải né.
  assert.ok(at('Ahri', 'Diana').some(t => /^Né Q của Diana/.test(t)));
});
test('chiêu ném hồi nhanh và chiêu cuối hồi máu: nói lúc nào bật, mỗi câu tối đa 25 từ, câu khác nhau theo đối thủ', () => {
  const at = (foe, lane = 'baron') => told(CAM(foe, {}, 'Dr. Mundo', lane));
  for (const n of ['Garen', 'Nasus', 'Renekton', 'Vayne', 'Fiora', 'Yasuo', 'Nunu & Willump', "Cho'Gath", 'Aurelion Sol']) { const l = at(n); for (const t of l) assert.ok(wordCount(t) <= 25, t); assert.ok(l.some(t => /khoảng nửa máu|còn nửa máu/.test(t)), n); assert.ok(!l.some(t => new RegExp(`Chờ ${n} dùng [QWER] rồi mới dùng Q.*lướt`).test(t)), n); }
  assert.ok(at('Renekton').some(t => /^Nội tại chặn được W của Renekton/.test(t))); assert.ok(at('Renekton').some(t => /bật W khi Renekton áp sát/.test(t))); assert.ok(!at('Vayne').some(t => /bật W khi Vayne áp sát/.test(t)));
  assert.ok(at('Garen').some(t => /Garen kết liễu bằng R/.test(t)));
  // Nội tại lo một chiêu thì không câu nào ở bước sẵn sàng còn bảo chờ chiêu đó.
  const {all} = seen({...draft({lane: 'baron', me: 'Dr. Mundo', allies: {jungle: 'Vi', mid: 'Orianna', dragon: 'Jinx', support: 'Lulu'}, enemies: {baron: 'Malphite', jungle: 'Rammus', mid: 'Lissandra', dragon: 'Ashe', support: 'Leona'}})});
  assert.ok(all.some(t => /không phải chờ thêm .* của Lissandra/.test(t))); assert.ok(!all.some(t => /Chờ [^.]*Lissandra/.test(t)), all.filter(t => /Lissandra/.test(t)).join(' | '));
});
test('đường Rồng của người bắt rìu: câu ngắn, chiêu đẩy lùi chỉ có một việc khi trận đang diễn ra', () => {
  const at = (dragon, support, mate = 'Leona') => seen(draft({lane: 'dragon', me: 'Draven', allies: {baron: 'Ornn', jungle: 'Vi', mid: 'Orianna', support: mate}, enemies: {baron: 'Garen', jungle: 'Lee Sin', mid: 'Zed', dragon, support}}));
  for (const [a, b] of [['Miss Fortune', 'Lux'], ["Kog'Maw", 'Seraphine'], ['Samira', 'Nautilus'], ["Kai'Sa", 'Blitzcrank'], ['Caitlyn', 'Alistar'], ['Jhin', 'Soraka']]) for (const t of at(a, b).all.flatMap(t => t.split(/(?<=[.!?]) /))) assert.ok(wordCount(t) <= 25, t);
  assert.ok(at('Jhin', 'Lux').early.some(t => /^Bỏ rìu của chiêu 1 khi Lux còn chiêu 1/.test(t))); assert.ok(at('Jhin', 'Soraka').early.some(t => /Leona làm choáng được địch bằng .*dùng chiêu 2 tiến lên/.test(t)));
  const live = self => ({...draft({lane: 'dragon', me: 'Draven', allies: {baron: 'Ornn', jungle: 'Vi', mid: 'Orianna', support: 'Lulu'}, enemies: {baron: 'Garen', jungle: 'Jax', mid: 'Veigar', dragon: 'Jhin', support: 'Soraka'}}), live: true, ...self});
  assert.ok(clashLines(data, live({})).lines[0].includes('E để đẩy lùi Jax'));
  for (const foe of ['Jhin', 'Veigar', 'Soraka']) assert.ok(!faceLines(data, live({strong: [foe]}), foe).some(t => /(?:^|sau đó |mới |[:,] )dùng E(?! của \p{Lu})/iu.test(t) && !/chỉ dùng lên/.test(t)), foe);
  const press = [selfLines(data, live({}))[1], heldLine(data, live({}), 'take', 'Rồng', false)]; for (const t of press) { assert.match(t, /dùng W tiến lên/); assert.doesNotMatch(t, /dùng E/); }
  // Chiêu đã giữ để ngắt chiêu cuối của Katarina thì gặp chính Katarina cũng không được dùng sớm.
  const cat = {...draft({lane: 'dragon', me: 'Draven', allies: {baron: 'Ornn', jungle: 'Vi', mid: 'Orianna', support: 'Lulu'}, enemies: {baron: 'Garen', jungle: 'Amumu', mid: 'Katarina', dragon: 'Ashe', support: 'Soraka'}}), live: true, strong: ['Katarina']};
  const told = [...faceLines(data, cat, 'Katarina'), selfLines(data, cat)[1]]; assert.ok(told.some(t => /^Giữ E để ngắt R của Katarina/.test(t)), told.join(' | ')); assert.ok(!told.some(t => /(?:^|sau đó |mới |[:,] )dùng E(?! của \p{Lu})/iu.test(t)), told.join(' | '));
});

test('vùng phải đặt trước rồi bước vào: không câu nào bảo dùng ngay hay giữ để ngắt, chiêu quay về chỉ là đường rút', () => {
  const MINE = /(?:[Dd]ùng|[Nn]ối|[Bb]ằng|[Gg]iữ) chiêu 2(?![\p{L}'])(?! (?:của \p{Lu}|(?:làm choáng|hất tung|khiêu khích|mê hoặc|giữ chân|ru ngủ|đẩy lùi|kéo|áp chế|biến hình|làm hoảng sợ) bạn))/u, FOE = /\p{Lu}[\p{L}'.]*(?: \p{Lu}[\p{L}'.]*| &)*(?: đã| kịp)? dùng chiêu 2/gu;
  for (const lane of ['mid', 'jungle']) for (let i = 0; i < 40; i++) {
    const r = randomDraft(i * 7 + 3, {full: true}); if ([...Object.values(r.allies), ...Object.values(r.enemies)].includes('Ekko')) continue;
    const {[lane]: gone, ...allies} = {...r.allies, [r.lane]: r.me}, x = seen({...r, lane, me: 'Ekko', allies});
    for (const t of x.all.flatMap(t => t.split(/(?<=[.!?]) /))) { assert.ok(wordCount(t.replace(/chiêu (?:\d|cuối)/gu, 'chiêu')) <= 25, t); assert.ok(!MINE.test(t.replace(FOE, '').replace(/\p{Lu}[\p{L}'.]*(?: \p{Lu}[\p{L}'.]*)* (?:khống chế|giữ chân|bảo vệ|mở giao tranh|trói|làm chậm)[^,.]*/gu, '')), t); }
    assert.ok(x.fight.some(t => /chiêu cuối/.test(t) && /quay về/.test(t)), x.fight.join(' | '));
  }
});
test('dấu phải chờ vài giây: câu nào bảo dùng cũng nói dùng trước rồi chờ, chiêu cuối chỉ có việc kết liễu', () => {
  const FOE = /\p{Lu}[\p{L}'.]*(?: \p{Lu}[\p{L}'.]*| &)*(?: đã| kịp)? dùng chiêu 2/gu, MINE = /(?:[Dd]ùng|[Nn]ối|[Bb]ằng|[Gg]iữ) chiêu 2(?![\p{L}'])(?! (?:của \p{Lu}))/u, OTHERS = /\p{Lu}[\p{L}'.]*(?: \p{Lu}[\p{L}'.]*)* (?:khống chế|giữ chân|bảo vệ|mở giao tranh|trói|làm chậm|nối)[^,.]*/gu;
  for (let i = 0; i < 60; i++) {
    const r = randomDraft(i * 7 + 3, {full: true}); if ([...Object.values(r.allies), ...Object.values(r.enemies)].includes('Evelynn')) continue;
    const {jungle: gone, ...allies} = {...r.allies, [r.lane]: r.me}, x = seen({...r, lane: 'jungle', me: 'Evelynn', allies});
    for (const t of x.all.flatMap(t => t.split(/(?<=[.!?]) /))) {
      assert.ok(wordCount(t.replace(/chiêu (?:\d|cuối)/gu, 'chiêu')) <= 25, t);
      if (MINE.test(t.replace(FOE, '').replace(OTHERS, ''))) assert.ok(/trước|[Cc]hờ|giây|^(?:Không|Chỉ) dùng/u.test(t), t);
      assert.doesNotMatch(t, /(?:[Gg]iữ|[Dd]ùng) chiêu cuối (?:để|đúng lúc [^.]*) né/u, t);
    }
    assert.ok(x.fight.some(t => /Để dành chiêu cuối kết liễu/.test(t)), x.fight.join(' | '));
  }
});
test('chiêu dính rồi mới nổ: câu nào bảo dùng cũng nối chiêu chính ngay sau, không bao giờ hứa khống chế hay lao vào bằng chiêu thoát', () => {
  const FOE = /\p{Lu}[\p{L}'.]*(?: \p{Lu}[\p{L}'.]*| &)*(?: đã| vừa| kịp)? dùng chiêu \d|chiêu \d của \p{Lu}[\p{L}']*/gu, OTHERS = /\p{Lu}[\p{L}'.]*(?: \p{Lu}[\p{L}'.]*)* (?:khống chế|giữ chân|bảo vệ|mở giao tranh|trói|làm chậm|nối)[^,.]*/gu;
  for (let i = 0; i < 60; i++) {
    const r = randomDraft(i * 7 + 3, {full: true}); if ([...Object.values(r.allies), ...Object.values(r.enemies)].includes('Ezreal')) continue;
    const {dragon: gone, ...allies} = {...r.allies, [r.lane]: r.me}, x = seen({...r, lane: 'dragon', me: 'Ezreal', allies});
    for (const t of x.all.flatMap(t => t.split(/(?<=[.!?]) /))) {
      assert.ok(wordCount(t.replace(/chiêu (?:\d|cuối)/gu, 'chiêu')) <= 25, t);
      const own = t.replace(FOE, '').replace(OTHERS, '');
      if (/(?:[Dd]ùng|[Nn]ối|để dành) chiêu 2(?!\d)/u.test(own)) assert.match(own, /chiêu 2(?: của bạn)? (?:rồi|và) chiêu 1|^Dùng chiêu 1 .*để dành chiêu 2/u, t);
      assert.doesNotMatch(own, /(?<!không dùng )chiêu 3 (?:áp sát|để áp sát|lao vào|tiến lên)|bạn (?:khống chế|giữ chân|trói)/u, t);
    }
  }
  // Chiêu chạy nhanh hay tàng hình thì lúc vừa dùng là lúc khó trúng nhất.
  const say = (foe, heard = '') => laneLines(data, {me: 'Ezreal', lane: 'dragon'}, foe, {heard}).join(' ');
  assert.match(say("Kai'Sa"), /để dành W tới khi E của Kai'Sa đã hết/); assert.match(say("Kai'Sa", 'cấu rỉa bằng Q từ xa'), /Chỉ dùng W rồi Q khi E của Kai'Sa đã hết/); assert.match(say('Zeri'), /khi Zeri vừa dùng E thì dùng W rồi Q/);
  // Còn chiêu lướt khác thì chờ cả hai, và không khẳng định là đã hết chiêu lướt.
  assert.match(say('Aurora', 'cấu rỉa bằng Q từ xa'), /^Khi Aurora vừa dùng E và W, dùng W rồi Q của bạn: lúc đó Aurora khó né nhất\.$/); assert.match(say('Zeri', 'cấu rỉa bằng Q từ xa'), /^Khi Zeri vừa dùng E, dùng W rồi Q/);
  // Chiêu nào cũng kích nổ được dấu của Ezreal: lính chỉ chắn chiêu chính.
  assert.match(laneLines(data, {me: 'Ahri', lane: 'mid'}, 'Ezreal').join(' '), /lính chỉ chắn được Q/);
});
