import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {read} from '../read.js';
import {leansOnAttacks, trouble, bulk, isThin, fightPlan, duelPlan, offers, saverOf} from '../fight.js';

const load = p => JSON.parse(fs.readFileSync(new URL(`../../${p}`, import.meta.url))), core = {champions: load('core/champions.json'), items: load('core/items.json'), builds: load('app/data/builds.json')};
const YI = 'Master Yi', LANES = ['baron', 'jungle', 'mid', 'dragon', 'support'], five = (...l) => Object.fromEntries(LANES.map((x, i) => [x, l[i]]).filter(x => x[1]));
const said = (foe, me = YI) => trouble(core, me, foe).map(x => `${x.key} ${x.kind}`);
const plan = (enemies, allies = five('Ornn', null, 'Orianna', 'Jinx', 'Nami')) => fightPlan(core, {me: YI, lane: 'jungle', allies, enemies});

test('nhận ra tướng sống nhờ đòn đánh từ số liệu chiêu', () => {
  for (const n of [YI, 'Jinx', 'Vayne', 'Tryndamere', "Kog'Maw", 'Jax']) assert.ok(leansOnAttacks(core, n), n);
  for (const n of ['Ahri', 'Annie', 'Zed', 'Lux', 'Leona', 'Ziggs']) assert.ok(!leansOnAttacks(core, n), n);
});

test('chiêu chặn đòn đánh đứng đầu những điều cản trở một tướng sống nhờ đòn đánh', () => {
  for (const [n, what] of [['Jax', 'E dodge'], ['Shen', 'W dodge'], ['Teemo', 'Q blind'], ['Rammus', 'W thorns'], ['Nasus', 'W weaken'], ['Pantheon', 'E guard']]) assert.equal(said(n)[0], what, n);
  assert.ok(said('Malphite').includes('E weaken') && said('Malphite').includes('R knockup'));
  assert.ok(said('Rammus').includes('E taunt'));
  assert.ok(!said('Jax', 'Ahri').includes('E dodge'), 'Ahri không sống nhờ đòn đánh');
  assert.ok(said('Jax', 'Ahri').includes('E stun'));
});

test('tướng không có gì cản được thì không bịa ra', () => {
  for (const n of ['Ezreal', 'Lucian', 'Miss Fortune']) assert.deepEqual(said(n), [], n);
});

test('chiêu bất tử được ghi riêng, chiêu khống chế cần điều kiện xếp sau chiêu chắc chắn', () => {
  assert.ok(said('Tryndamere').includes('R undying'));
  const vayne = trouble(core, YI, 'Vayne');
  assert.ok(vayne.find(x => x.key === 'E'), 'vẫn phải nêu E của Vayne');
  const leona = trouble(core, YI, 'Leona').filter(x => x.group === 'lock');
  assert.equal(leona[0].key, 'R');
});

test('đấu tay đôi: nêu điều cản trở lớn nhất và chiêu dùng để né', () => {
  const duel = n => { const x = duelPlan(core, YI, n); return x && `${x.key} ${x.group}${x.evade ? ` né bằng ${x.evade}` : ''}`; };
  for (const [n, what] of [['Jax', 'E deny'], ['Malphite', 'E deny'], ['Tryndamere', 'R last'], ['Zed', 'R strike né bằng Q'], ['Morgana', 'Q lock né bằng Q'], ['Ezreal', null]]) assert.equal(duel(n), what, n);
  assert.match(duel('Lissandra'), /^[WR] lock né bằng Q$/);
  assert.equal(duelPlan(core, 'Ahri', 'Zed'), null, 'Ahri không có chiêu né nên không khuyên né');
});

test('biết tướng nào không góp được khống chế hay chiêu bảo vệ', () => {
  assert.deepEqual(offers(core, YI), {lock: false, guard: false, slow: null, move: true, known: true});
  assert.deepEqual(offers(core, 'Lulu'), {lock: true, guard: true, slow: 'Q', move: false, known: true});
  assert.deepEqual(offers(core, 'Yuumi'), {lock: false, guard: true, slow: 'Q', move: false, known: true}, 'Yuumi chỉ làm chậm được, và phải nhờ đồng đội đưa đi');
  assert.ok(offers(core, 'Vex').lock && offers(core, 'Kennen').lock, 'khống chế nằm ở nội tại vẫn là khống chế');
  assert.equal(offers(core, 'Tướng Mới').known, false);
});

test('khống chế nằm ở nội tại nhưng do chiêu cuối diện rộng kích hoạt thì tính cho chiêu cuối', () => {
  const locks = n => trouble(core, YI, n).filter(x => x.group === 'lock');
  for (const n of ['Kennen', 'Annie']) assert.equal(locks(n)[0].key, 'R', n);
  assert.deepEqual(locks('Fiddlesticks').map(x => x.key), ['Q', 'R'], 'Q gây hoảng sợ lâu và chỉ định mục tiêu nên vẫn đứng trước');
  assert.equal(plan(five('Kennen', 'Nidalee', 'Jayce', 'Ezreal', 'Karma')).wait[0].who, 'Kennen');
});

test('trang bị tính theo đường đang đi: Karma hỗ trợ không gây sát thương như Karma đường giữa', () => {
  const foes = five('Jarvan IV', 'Ekko', 'Ahri', 'Corki', 'Karma');
  assert.notEqual(plan(foes).target.who, 'Karma');
});

test('độ bền tính từ chỉ số và trang bị thường dùng', () => {
  assert.ok(bulk(core, 'Ornn') > bulk(core, 'Garen') * 0.7 && bulk(core, 'Garen') > bulk(core, 'Jinx') && bulk(core, 'Ornn') > 1.5 * bulk(core, 'Ashe'));
  for (const n of ['Ashe', 'Lux', 'Soraka', "Kai'Sa"]) assert.ok(isThin(core, n), n);
  for (const n of ['Ornn', 'Malphite', 'Rammus', 'Leona', 'Sion']) assert.ok(!isThin(core, n), n);
});

test('đội nhiều khống chế: chờ hai chiêu của hai tướng khác nhau; đội không có khống chế cứng: vào sớm', () => {
  const p = plan(five('Malphite', 'Rammus', 'Lissandra', 'Ashe', 'Leona'));
  assert.equal(p.wait.length, 2);
  assert.notEqual(p.wait[0].who, p.wait[1].who);
  const open = plan(five('Tryndamere', 'Kindred', 'Katarina', 'Ezreal', 'Yuumi'));
  assert.deepEqual([open.when, open.wait], ['early', []]);
});

test('chọn mục tiêu kèm nguyên nhân; địch toàn tướng bền thì nói là không có mục tiêu mỏng', () => {
  const p = plan(five('Garen', 'Lee Sin', 'Ahri', 'Ashe', 'Leona'));
  assert.equal(p.target.who, 'Ashe');
  assert.ok(p.target.thin && p.target.why.length);
  assert.equal(plan(five('Dr. Mundo', 'Sion', 'Galio', "Cho'Gath", 'Braum')).target.thin, false);
  assert.notEqual(plan(five('Jax', 'Rammus', 'Nasus', 'Teemo', 'Shen')).target.who, 'Jax', 'không chọn người vô hiệu hóa được đòn đánh');
});

test('đồng đội giữ mạng, đồng đội mở giao tranh, đội không có ai đỡ đòn', () => {
  const foes = five('Garen', 'Lee Sin', 'Ahri', "Kai'Sa", 'Nami'), save = (...l) => plan(foes, five(...l)).saver?.who ?? null;
  assert.equal(save('Ornn', null, 'Kayle', 'Jinx', 'Braum'), 'Kayle');
  assert.equal(save('Ornn', null, 'Zilean', 'Jinx', 'Lulu'), 'Zilean');
  assert.equal(save('Ornn', null, 'Orianna', 'Jinx', 'Lulu'), 'Lulu');
  assert.equal(save('Ornn', null, 'Ahri', 'Jinx', 'Leona'), null);
  assert.equal(plan(foes).opener.who, 'Ornn');
  const bare = plan(foes, five('Teemo', null, 'Lux', 'Ezreal', 'Soraka'));
  assert.deepEqual([bare.front, bare.opener], [false, null]);
});

test('chưa biết ai hoặc tướng không có trong Core thì không kết luận', () => {
  assert.equal(fightPlan(core, {me: YI, lane: 'jungle', allies: {}, enemies: {}}), null);
  assert.equal(fightPlan(core, {me: 'Tướng Mới', lane: 'mid', allies: {}, enemies: five('Garen')}), null);
  assert.deepEqual(trouble(core, YI, 'Tướng Mới'), []);
  assert.ok(plan(five('Garen', 'Tướng Mới')), 'một người lạ không làm hỏng cả kế hoạch');
});

/** Trận ngẫu nhiên lặp lại được. */
function* matches(count) {
  let s = 11;
  const rnd = n => { s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9e3779b9 >>> 0; return ((s ^ s >>> 13) >>> 0) % 65536 % n; };
  for (let i = 0; i < count; i++) {
    const used = new Set([YI]), take = l => { const p = Object.keys(core.builds).filter(n => core.builds[n][l] && !used.has(n)), n = p[rnd(p.length)]; used.add(n); return n; }, lane = LANES[i % 5], allies = {}, enemies = {};
    for (const l of LANES) { if (l !== lane) allies[l] = take(l); enemies[l] = take(l); }
    yield {me: YI, lane, allies, enemies};
  }
}

test('1.000 trận: ai được nhắc cũng ở đúng phe và đúng là có chiêu đó', () => {
  for (const d of matches(1000)) {
    const p = fightPlan(core, d), foes = Object.values(d.enemies), mates = Object.values(d.allies), at = JSON.stringify(d);
    for (const x of [...p.wait, ...p.deny, p.last].filter(Boolean)) { assert.ok(foes.includes(x.who), at); assert.ok(read(core.champions[x.who][x.key]).has.has(x.kind) || read(core.champions[x.who][x.via]).has.has(x.kind), `${x.who} ${x.key} ${x.kind}`); }
    assert.ok(foes.includes(p.target.who), at);
    for (const x of [p.saver, p.opener].filter(Boolean)) assert.ok(mates.includes(x.who) && core.champions[x.who][x.key], at);
    assert.equal(p.when === 'early', !p.wait.length, at);
  }
});

test('nguyên nhân là thật: bỏ tướng phải chờ ra khỏi đội địch thì kế hoạch đổi', () => {
  let n = 0;
  for (const d of matches(300)) {
    const p = fightPlan(core, d);
    if (!p.wait.length) continue;
    const rest = Object.fromEntries(Object.entries(d.enemies).filter(([, x]) => x !== p.wait[0].who));
    assert.notDeepEqual(fightPlan(core, {...d, enemies: rest}).wait, p.wait);
    n++;
  }
  assert.ok(n > 150, `chỉ có ${n} trận cần chờ`);
});

test('chiêu cứu chỉ dành cho người đã chọn từ đầu trận: chỉ tính cho người đi cùng đường', () => {
  const at = (lane, mates) => saverOf(core, mates, lane)?.who ?? null;
  assert.equal(at('support', [['dragon', 'Kalista']]), 'Kalista');
  for (const lane of ['baron', 'jungle', 'mid']) assert.equal(at(lane, [['dragon', 'Kalista']]), null, lane);
  assert.equal(at('support', [['baron', 'Kalista']]), null);
  assert.equal(at('mid', [['dragon', 'Kalista'], ['support', 'Zilean']]), 'Zilean');
});
