// Giúp đồng đội: trao được gì, trao cho ai. Đề viết theo kiến thức phổ thông trước khi có phép tính.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {attaches, gives, gift, hosts} from '../aid.js';
import {gearPlan} from '../gear.js';
import {strike, effort, teamOf, usualTeams, score} from '../score.js';
import {unit, usualOf} from '../unit.js';

const json = f => JSON.parse(fs.readFileSync(new URL(`../../${f}`, import.meta.url)));
const core = {champions: json('core/champions.json'), items: json('core/items.json'), runes: json('core/runes.json'), spells: json('core/spells.json'), builds: json('app/data/builds.json'), meta: json('app/data/meta.json')}, pools = json('app/data/pools.json');
const four = (baron, jungle, mid, dragon) => ({baron, jungle, mid, dragon}), CALM = {baron: 'Garen', jungle: 'Lee Sin', mid: 'Ahri', dragon: "Kai'Sa", support: 'Nami'}, CONTROL = {baron: 'Malphite', jungle: 'Rammus', mid: 'Lissandra', dragon: 'Ashe', support: 'Leona'};
const kit = (me, lane = 'support') => { const b = usualOf(core, me, lane); return unit(core, me, [...b.runes, b.boots, ...b.items.slice(0, 3)]); };
const best = (me, allies, enemies = CALM) => hosts(core, kit(me), allies, enemies)[0].who;

test('chỉ Yuumi bám được vào đồng đội; tướng có chiêu hồi máu, lá chắn hay tốc độ đánh cho đồng đội thì giúp được', () => {
  assert.deepEqual(Object.keys(core.champions).filter(n => attaches(core, n)), ['Yuumi']);
  for (const n of ['Yuumi', 'Lulu', 'Soraka', 'Janna', 'Nami']) assert.ok(gives(core, n), n);
  for (const n of ['Leona', 'Zed', 'Jinx', 'Darius']) assert.ok(!gives(core, n), n);
});

test('phần trao cho đồng đội tăng theo trang bị, và người đi cùng đường nhận được nhiều hơn từ Yuumi', () => {
  const amount = (s, w) => Number(s.match(new RegExp(`(?:^| )${w}(\\d+)`))?.[1] ?? 0), bare = gift(core, unit(core, 'Yuumi', [])), full = gift(core, kit('Yuumi')), friend = gift(core, kit('Yuumi'), true);
  assert.ok(amount(full, 'heal') > amount(bare, 'heal') && amount(full, 'as') > amount(bare, 'as'), `${bare} | ${full}`);
  assert.ok(amount(friend, 'heal') > amount(full, 'heal'), `${full} | ${friend}`);
  assert.equal(gift(core, unit(core, 'Leona', [])), '', 'Leona không có chiêu nào trao cho đồng đội');
});

test('Yuumi bám ai: người dùng được nhiều nhất lượng máu và tốc độ đánh nhận được, và trụ được trước đội địch này', () => {
  for (const [who, allies, enemies] of [
    ['Master Yi', four('Ornn', 'Master Yi', 'Orianna', 'Jhin')], ["Kog'Maw", four('Ornn', 'Amumu', 'Galio', "Kog'Maw")], ['Twitch', four('Malphite', 'Vi', 'Orianna', 'Twitch')], ['Hecarim', four('Ornn', 'Hecarim', 'Orianna', 'Ziggs')],
    ['Olaf', four('Olaf', 'Amumu', 'Lux', 'Seraphine')], ['Ezreal', four('Malphite', 'Rammus', 'Lissandra', 'Ezreal')], ['Jinx', four('Ornn', 'Master Yi', 'Orianna', 'Jinx'), CONTROL],
  ]) assert.equal(best('Yuumi', allies, enemies), who);
});

test('trang bị của tướng tăng cường đi theo người được giúp, và chỉ nêu tên đồng đội có thật trong trận', () => {
  const base = me => ({...usualOf(core, me, 'support'), pool: pools.ench}), plan = (me, allies, enemies = {}) => gearPlan(core, {me, lane: 'support', allies, enemies}, base(me)), at = (p, n) => p.items.findIndex(i => i.name === n);
  for (const me of ['Lulu', 'Karma', 'Yuumi']) {
    const hits = plan(me, {dragon: "Kog'Maw"}), spells = plan(me, four('Malphite', 'Rammus', 'Syndra', 'Ziggs'));
    assert.ok(at(hits, 'Ardent Censer') < at(hits, 'Staff of Flowing Water'), `${me} giúp Kog'Maw`);
    assert.ok(at(spells, 'Staff of Flowing Water') < at(spells, 'Ardent Censer'), `${me} giúp đội dùng phép`);
    for (const {cause} of [...hits.items, ...spells.items]) if (cause) assert.ok(["Kog'Maw", 'Syndra', 'Ziggs'].includes(cause.who[0]), `${me}: ${cause.who}`);
  }
  assert.equal(plan('Leona', {dragon: 'Jinx'}), null, 'không trao gì cho đồng đội thì chưa biết địch là chưa kết luận');
});

test('Kiệt Sức và ngưng đọng đáng giá khi địch áp sát được; giáp giảm sát thương vật lý, không giảm sát thương phép', () => {
  const gain = (me, foes, part) => { const team = teamOf(core, me, foes), of = parts => score(effort(core, {...unit(core, me, parts), met: new Map()}, team, false), false); return of([part]) - of([]); };
  const divers = {baron: 'Camille', jungle: "Kha'Zix", mid: 'Zed', dragon: 'Samira', support: 'Pyke'}, far = {baron: 'Teemo', jungle: 'Graves', mid: 'Xerath', dragon: 'Caitlyn', support: 'Lux'};
  assert.ok(gain('Jinx', divers, 'Exhaust') > gain('Jinx', far, 'Exhaust') + 0.05);
  assert.ok(gain('Ahri', divers, "Zhonya's Hourglass") > gain('Ahri', far, "Zhonya's Hourglass") + 0.05);
  const zed = unit(core, 'Zed', []), syndra = unit(core, 'Syndra', []), left = (x, item) => { const [a, b] = [[item], []].map(l => strike(core, x, unit(core, 'Ornn', l))); return (a.p + a.m + a.t) / (b.p + b.m + b.t); };
  assert.ok(left(zed, 'Thornmail') < left(syndra, 'Thornmail') - 0.15);
  assert.ok(left(syndra, 'Kaenic Rookern') < left(zed, 'Kaenic Rookern') - 0.15);
  assert.equal(usualTeams(core, 'Jinx').every(t => !Object.values(t).includes('Jinx')), true);
});
