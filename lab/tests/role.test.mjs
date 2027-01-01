import test from 'node:test';
import assert from 'node:assert/strict';
import {loadData} from '../../app/build.mjs';
import {role, sides, damageRank} from '../role.js';
import {joins} from '../team.js';

const data = loadData(), core = {...data.core, builds: data.builds, meta: data.meta}, r = (n, l) => role(core, n, l);
const LANES = ['baron', 'jungle', 'mid', 'dragon', 'support'], seats = l => l.map((name, i) => ({name, lane: LANES[i]})).filter(x => x.name);
const ids = (me, lane, mates, foes = []) => Object.fromEntries(joins(core, {name: me, lane}, seats(mates), seats(foes)).map(x => [x.id, x]));

test('một tướng góp gì tùy vào đường và bộ trang bị', () => {
  assert.ok(r('Gragas', 'support').tough > 0.75 && r('Gragas', 'mid').tough < 0.6, 'Gragas chỉ đỡ đòn khi lên đồ đỡ đòn');
  assert.ok(r('Galio', 'support').tough > r('Galio', 'mid').tough + 0.2);
  assert.ok(r('Gragas', 'mid').burst > 0.85 && r('Gragas', 'support').burst < 0.4);
});

test('mức của từng tướng đúng với bộ chiêu', () => {
  for (const n of ['Ornn', 'Malphite', 'Dr. Mundo', 'Sion', "Cho'Gath"]) assert.ok(r(n, 'baron').tough > 0.8, `${n} bền`);
  for (const n of ['Jinx', 'Ashe', "Kog'Maw", 'Vayne']) { assert.ok(r(n, 'dragon').tough < 0.45, `${n} mỏng`); assert.ok(r(n, 'dragon').steady > 0.75, `${n} đánh liên tục`); }
  for (const n of ['Lulu', 'Janna', 'Braum', 'Thresh', 'Milio']) assert.ok(r(n, 'support').guard > 0.75, `${n} bảo vệ`);
  for (const [n, l] of [['Malphite', 'baron'], ['Leona', 'support'], ['Amumu', 'jungle'], ['Ornn', 'baron'], ['Jarvan IV', 'jungle'], ['Shen', 'jungle'], ['Rell', 'support']]) assert.ok(r(n, l).open > 0.7, `${n} mở giao tranh: ${r(n, l).open}`);
  for (const [n, l] of [['Kennen', 'baron']]) assert.ok(r(n, l).open > 0.55, `${n}: choáng của nội tại đi theo chiêu cuối, ${r(n, l).open}`);
  for (const [n, l] of [['Master Yi', 'jungle'], ['Diana', 'jungle'], ['Jinx', 'dragon'], ['Soraka', 'support']]) assert.ok(r(n, l).open < 0.6, `${n} không mở giao tranh`);
  for (const n of ['Lux', 'Ziggs', 'Hwei']) assert.ok(r(n, 'mid').far > 0.75 && r(n, 'mid').magic > 0.8, `${n} đánh từ xa bằng phép`);
  for (const n of ['Vi', 'Nocturne', 'Lee Sin']) assert.ok(r(n, 'jungle').reach > 0.75, `${n} áp sát`);
  assert.equal(role(core, 'Tướng lạ', 'mid'), null);
});

/** Nhãn gán tay chỉ dùng để đối chiếu: mức của Lab phải xếp tướng có nhãn trên tướng không có nhãn. Lab đọc theo từng đường nên không thể trùng hẳn. */
test('mức do Lab tính xếp hạng gần với bản chấm tay', () => {
  const home = n => Object.keys(data.builds[n]).sort((a, b) => (data.meta.lanes[b][n]?.[1] ?? 0) - (data.meta.lanes[a][n]?.[1] ?? 0))[0], all = Object.keys(data.champions).map(n => [n, r(n, home(n))]);
  for (const [part, tag, least] of [['tough', 'front', 0.94], ['guard', 'peel', 0.88], ['far', 'poke', 0.88], ['reach', 'dive', 0.87], ['burst', 'burst', 0.85], ['steady', 'dps', 0.85], ['open', 'engage', 0.8], ['grip', 'cc', 0.94]]) {
    const yes = all.filter(([n]) => data.champions[n].tags.includes(tag)), no = all.filter(([n]) => !data.champions[n].tags.includes(tag));
    const won = yes.reduce((s, [, a]) => s + no.reduce((t, [, b]) => t + (a[part] > b[part] ? 1 : a[part] === b[part] ? 0.5 : 0), 0), 0) / yes.length / no.length;
    assert.ok(won > least, `${part} và ${tag}: ${won.toFixed(3)}`);
  }
});

test('đội thiếu gì thì người bù được mới được cộng, và nêu đúng chỗ thiếu', () => {
  const soft = ['Teemo', null, 'Lux', 'Jhin', 'Nami'];
  const amumu = ids('Amumu', 'jungle', soft);
  assert.ok((amumu.frontopen ?? amumu.front)?.w > 1.5, JSON.stringify(amumu));
  assert.equal(ids('Master Yi', 'jungle', soft).front, undefined);
  assert.equal(ids('Amumu', 'jungle', ['Ornn', null, 'Lux', 'Jhin', 'Leona']).front, undefined, 'đã có người đỡ đòn');
  const ad = ['Riven', 'Lee Sin', null, 'Jinx', 'Pyke'];
  assert.ok(ids('Ahri', 'mid', ad).magic?.w > 0.8);
  assert.ok(ids('Zed', 'mid', ad).surplus?.w < -0.4);
  assert.ok(ids('Lulu', 'support', ['Garen', 'Master Yi', 'Ahri', 'Jinx', null], ['Camille', 'Nocturne', 'Fizz', 'Ashe', null]).guard?.w > 1);
  assert.equal(ids('Lulu', 'support', ['Garen', 'Master Yi', 'Ahri', 'Jinx', null], ['Nasus', null, 'Lux', 'Ashe', null]).guard, undefined, 'địch không có ai áp sát');
});

test('đội địch lệch hẳn về một phía thì biết ai trị được', () => {
  const heavy = ['Darius', 'Olaf', 'Swain', 'Nasus', 'Mordekaiser'], archers = ['Jayce', null, 'Lux', 'Ezreal', 'Karma'];
  assert.ok(ids('Vi', 'jungle', [], archers)['open field']?.w > 1, 'không ai đỡ đòn thì tướng áp sát có lợi');
  const poke = ids('Vi', 'jungle', [], ['Garen', null, 'Lux', 'Ezreal', 'Karma']).answer;
  assert.ok(poke?.w > 0.5 && poke.way === 'far', JSON.stringify(poke));
  assert.ok(ids('Vayne', 'dragon', [], ['Darius', 'Garen', 'Nasus', null, 'Dr. Mundo']).kite?.w > 1);
  assert.ok(Object.keys(ids('Vayne', 'dragon', [], heavy)).length);
});

test('địch nhiều tướng đỡ đòn: ai giữ được sát thương trước giáp cao thì được cộng, sát thủ bị trừ', () => {
  const tanks = ['Ornn', 'Rammus', null, null, 'Leona'], melt = n => ids(n, 'dragon', [], tanks).melt?.w ?? 0;
  assert.ok(r('Vayne', 'dragon').pierce > 0.9 && r("Kog'Maw", 'dragon').pierce > 0.9 && r('Zed', 'mid').pierce < 0.2);
  assert.ok(melt('Vayne') > 1.8 && melt("Kog'Maw") > 1.8 && melt('Vayne') > melt('Miss Fortune') + 0.7, `${melt('Vayne')} ${melt("Kog'Maw")} ${melt('Miss Fortune')}`);
  assert.ok(ids("Kha'Zix", 'jungle', [], ['Ornn', null, 'Galio', null, 'Leona']).blunt?.w < -0.5);
});

test('mới biết một đồng đội thì không kết luận về cả đội', () => {
  for (const n of ['Amumu', 'Ahri', 'Jinx']) assert.deepEqual(joins(core, {name: n, lane: 'jungle'}, [{name: 'Lux', lane: 'mid'}], []), []);
  assert.deepEqual(joins(core, {name: 'Tướng lạ', lane: 'jungle'}, seats(['Ornn', null, 'Ahri', 'Jinx', 'Nami']), []), []);
});

test('đội ít sát thương là đội nhiều nhất một người gây sát thương, kể cả sát thương dồn của pháp sư', () => {
  const weak = l => 'weak' in ids('Alistar', 'support', ['Garen', 'Lee Sin', 'Ahri', 'Jinx'], l);
  for (const l of [['Malphite', 'Amumu', 'Galio', 'Ornn', 'Leona'], ['Lulu', 'Janna', 'Karma', 'Soraka', 'Nami']]) assert.ok(weak(l), l.join(', '));
  for (const l of [['Kayle', 'Fiddlesticks', "Vel'Koz", 'Zeri', 'Zyra'], ['Singed', 'Amumu', 'Lux', 'Vayne', 'Janna'], ['Kayle', 'Skarner', 'Mel', 'Jinx', 'Veigar']]) assert.ok(!weak(l), l.join(', '));
});

test('đẩy lẻ: phải đánh gần bằng đòn đánh và đội không mất chiêu mở giao tranh khi vắng mặt', () => {
  for (const n of ['Fiora', 'Tryndamere', 'Jax', 'Camille']) assert.ok(sides(core, n, 'baron'), n);
  for (const n of ['Aatrox', 'Malphite', 'Ornn', 'Teemo', 'Gwen']) assert.ok(!sides(core, n, 'baron'), n);
});

test('tướng đánh gần gây nhiều sát thương không được coi là người bảo vệ đồng đội', () => {
  for (const n of ['Aatrox', 'Darius', 'Renekton']) assert.ok(r(n, 'baron').guard < 0.75, n);
  assert.equal(ids('Aatrox', 'baron', [null, 'Vi', 'Orianna', 'Jinx', 'Lulu'], ['Garen', "Kha'Zix", 'Zed', "Kai'Sa", 'Nami']).guard, undefined);
});

test('thứ hạng sát thương để xếp đồ lấy trung bình khi bằng nhau và giữ nguyên vị trí khi đứng riêng', () => {
  const all = Object.entries(core.builds).flatMap(([n, lanes]) => Object.keys(lanes).map(l => r(n, l)));
  let tied = 0;
  for (const {name, lane, force, harm} of all) {
    const below = all.filter(x => x.force < force).length, same = all.filter(x => x.force === force).length;
    const expected = (below + (same - 1) / 2) / all.length;
    assert.equal(damageRank(core, name, lane), expected, name + ' ' + lane);
    assert.equal(harm, below / all.length);
    if (same > 1) tied++;
  }
  assert.ok(tied > 0 && tied < all.length);
  // Thay một chiêu ở bản cập nhật. Lực đánh mới không trùng mẫu cũ thì dùng chỗ nó chen vào.
  const champions = {...core.champions, Ahri: {...core.champions.Ahri, Q: ''}}, patch = {...core, champions, yard: core};
  const now = role(patch, 'Ahri', 'mid');
  assert.ok(!all.some(x => x.force === now.force));
  assert.equal(damageRank(patch, 'Ahri', 'mid'), all.filter(x => x.force < now.force).length / all.length);
});

test('cân bằng sát thương: đội càng lệch thì người bù càng đáng, người làm lệch thêm càng bị trừ; đội đã cân thì gần như không tính', () => {
  const w = (me, lane, mates) => { const x = ids(me, lane, mates); return (x.magic ?? x.physical ?? x.surplus)?.w ?? 0; };
  const red = ['Darius', 'Lee Sin', null, 'Jinx', 'Pyke'], even = ['Darius', 'Amumu', null, 'Jinx', 'Lux'];
  assert.ok(w('Syndra', 'mid', red) > 1.5 && w('Zed', 'mid', red) < -1.5, `${w('Syndra', 'mid', red)} ${w('Zed', 'mid', red)}`);
  assert.ok(w('Syndra', 'mid', red) > w('Syndra', 'mid', even) + 1 && w('Zed', 'mid', even) > w('Zed', 'mid', red) + 1);
  assert.ok(w('Zed', 'mid', ['Garen', 'Amumu', null, 'Ziggs', 'Lux']) > 0, 'đội toàn sát thương phép thì người sát thương vật lý được cộng');
  assert.ok(ids('Zed', 'mid', red).surplus.lean > 0.15, 'đội đã lệch sẵn');
  const two = ids('Jayce', 'mid', ['Mordekaiser', 'Amumu', null, null, null]), four = ids('Jayce', 'mid', ['Mordekaiser', 'Amumu', null, 'Ziggs', 'Lux']);
  assert.ok(two.physical.w > 0 && two.physical.w < 1.3 && four.physical.w > two.physical.w + 1, `hai đồng đội cùng loại chưa phải cả đội đã lệch: ${two.physical.w} ${four.physical.w}`);
});

test('tướng đánh gần thứ tư bị trừ; tướng đánh xa vào cùng chỗ đó thì không', () => {
  const close = ['Darius', 'Vi', null, 'Jinx', 'Leona'];
  assert.ok(ids('Yasuo', 'mid', close).melee?.w < 0 && !ids('Ahri', 'mid', close).melee);
  assert.equal(ids('Yasuo', 'mid', ['Darius', 'Vi', null, 'Jinx', 'Lux']).melee, undefined, 'mới là người đánh gần thứ ba');
  assert.equal(ids('Yasuo', 'mid', ['Darius', 'Vi', null, null, null]).melee, undefined, 'mới biết hai đồng đội thì chưa kết luận');
});

test('kết luận về đội không phụ thuộc thứ tự nhập đồng đội, và không có giá trị hỏng ở đội hình bất kỳ', () => {
  const names = Object.keys(data.champions); let x = 7;
  const draw = n => (x = (x * 48271) % 2147483647) % n;
  for (let t = 0; t < 400; t++) {
    const pool = names.slice(), take = () => pool.splice(draw(pool.length), 1)[0], lane = LANES[draw(5)], me = {name: take(), lane};
    const mates = LANES.filter(l => l !== lane).filter(() => draw(5)).map(l => ({name: take(), lane: l})), foes = LANES.filter(() => draw(2)).map(l => ({name: take(), lane: l}));
    const show = l => joins(core, me, l, foes).map(r => `${r.id} ${r.w.toFixed(6)}`).sort(), one = show(mates);
    assert.deepEqual(show(mates.slice().reverse()), one);
    assert.ok(one.every(s => Number.isFinite(Number(s.split(' ').pop())) && Math.abs(Number(s.split(' ').pop())) < 12), `${me.name} ${JSON.stringify(mates)}: ${one}`);
  }
});
