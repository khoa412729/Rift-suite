// Strat nói lại kết luận của Lab: đúng người, đúng chiêu, ngắn, không trái với phần còn lại của kế hoạch.
import test from 'node:test';
import assert from 'node:assert/strict';
import {data, LANES, draft, wordCount, randomDraft} from './load.mjs';
import {fightLines, laneLine, coreOf} from '../src/tell.js';
import {makePlan, makeBrief} from '../src/play.js';

const YI = 'Master Yi', five = l => Object.fromEntries(LANES.map((x, i) => [x, l[i]]).filter(x => x[1]));
const US = ['Ornn', null, 'Orianna', 'Jinx', 'Nami'], yi = (them, us = US, lane = 'jungle') => draft({lane, me: YI, allies: five(us), enemies: five(them)});
const said = (...a) => fightLines(data, yi(...a)).lines;

test('Core đi cùng dữ liệu của app và theo bộ trang bị đang dùng', () => {
  assert.ok(data.core.champions[YI] && data.core.items['Kraken Slayer']);
  assert.equal(coreOf(data), coreOf(data), 'tính một lần cho mỗi bộ dữ liệu');
  assert.notEqual(coreOf(data), coreOf({...data}));
});

test('chỉ Master Yi dùng câu do Lab tính, tướng khác giữ câu viết sẵn', () => {
  const d = {...yi(['Jax', 'Vi', 'Ahri', 'Ashe', 'Leona']), me: 'Lee Sin'};
  assert.equal(fightLines(data, d), null);
  assert.equal(fightLines(data, draft({lane: 'jungle', me: YI})), null, 'chưa biết địch là ai thì Lab không kết luận');
  assert.ok(makePlan(data, draft({lane: 'jungle', me: YI})).fight, 'khi đó vẫn có câu viết sẵn');
});

test('câu giao tranh nêu đúng chiêu phải chờ, đúng mục tiêu và vì sao', () => {
  assert.match(said(['Malphite', 'Rammus', 'Lissandra', 'Ashe', 'Leona'])[0], /^Chờ \S.* dùng [QWER] và \S.* dùng [QWER], sau đó Q tới Ashe: /);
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
    const plan = makePlan(data, d), shown = plan.phases.find(p => p.id === 'fight').lines, f = {lines: shown.slice(0, 1 + (plan.also ? 1 : 0))}, brief = makeBrief(data, d, plan), at = `#${i}`, foes = Object.values(d.enemies), mates = Object.values(d.allies);
    assert.equal(plan.fight, fightLines(data, d).lines[0], at);
    assert.deepEqual(brief.find(p => p.title === 'Giao tranh').lines.slice(0, 2), f.lines.slice(0, 2), at);
    for (const l of f.lines) { assert.ok(wordCount(l) <= 25, `${at} ${l}`); assert.match(l, /^[A-ZĐÀ-Ỹ].*\.$/, at); assert.doesNotMatch(l, /undefined|null|của bạn của/, at); }
    const aim = f.lines[0].match(/Q tới (.+?)(?::| trước)/)?.[1];
    if (aim) { assert.ok(foes.includes(aim), `${at} ${f.lines[0]}`); assert.ok(foes.filter(x => x !== aim).every(x => !plan.job.includes(x)), `${at}: "${plan.job}" trái với "${f.lines[0]}"`); }
    else assert.doesNotMatch(plan.job, /Kết liễu/, `${at}: ${plan.job}`);
    const early = plan.phases[0].lines.join(' ');
    assert.ok(!(/chỉ giao tranh khi/.test(early) && /giao tranh ngay(?! khi)/.test(early)), `${at} vừa bảo chờ vừa bảo vào ngay: ${early}`);
    if (/không có tướng đỡ đòn/.test(f.lines.join())) assert.ok(!mates.some(x => data.champions[x].tags.includes('front')), at);
  }
});

test('đi hỗ trợ: chỉ một điều kiện để giao tranh, không có câu nào nói khác đi', () => {
  const d = draft({lane: 'support', me: YI, allies: five(['Nautilus', 'Rammus', 'Lux', 'Xayah', null]), enemies: five(['Darius', 'Twitch', 'Ahri', 'Smolder', 'Soraka'])}), said = makePlan(data, d).phases[0].lines;
  assert.match(said[0], /^Bạn không có khống chế và chiêu bảo vệ Xayah: chỉ giao tranh khi Soraka đã dùng E/);
  assert.equal(said.filter(l => /giao tranh khi|trao đổi khi|khó giữ chân/.test(l)).length, 1, said.join(' '));
});

test('đường Rồng: chiêu làm đòn đánh trượt còn tác dụng một lúc sau khi dùng, nên chờ chiêu hết chứ không vào ngay', () => {
  const d = draft({lane: 'dragon', me: YI, allies: five(['Ornn', 'Vi', 'Ahri', null, 'Zyra']), enemies: five(['Darius', 'Lee Sin', 'Orianna', 'Nilah', 'Janna'])}), said = makePlan(data, d).phases[0].lines.join(' ');
  assert.match(said, /khi W của Nilah đã hết/);
  assert.doesNotMatch(said, /Nilah đã dùng W/);
});

test('đã dặn cách xử lý R của Tryndamere ở đường thì giao tranh không dặn lại', () => {
  const d = draft({lane: 'baron', me: YI, allies: five([null, 'Rammus', 'Veigar', 'Lucian', 'Thresh']), enemies: five(['Tryndamere', "Rek'Sai", 'Zyra', 'Ashe', 'Nautilus'])}), b = makeBrief(data, d, makePlan(data, d));
  assert.match(b[0].lines[0], /Tryndamere bật R/);
  assert.doesNotMatch(b[1].lines.join(' '), /Tryndamere/);
});

test('dòng giới thiệu Yi chỉ nói Yi là tướng gì: lúc nào vào giao tranh là việc của từng trận', () => {
  assert.doesNotMatch(data.champions[YI].role, /khi địch|chờ/i);
});

test('chiêu đã nhắc ở phần đấu đường thì phần giao tranh nói điều khác', () => {
  const d = draft({lane: 'baron', me: YI, allies: five([null, 'Vi', 'Orianna', 'Jinx', 'Lulu']), enemies: five(['Shen', 'Lee Sin', 'Ahri', "Kai'Sa", 'Nami'])}), b = makeBrief(data, d, makePlan(data, d));
  assert.match(b[0].lines[0], /Shen dùng W/);
  assert.doesNotMatch(b[1].lines.join(' '), /Shen dùng W/);
});
