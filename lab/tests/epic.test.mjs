// Mục tiêu lớn: ai hạ quái nhanh, mỗi loại Rồng có lợi cho đội nào hơn và địa hình mới giúp chiêu nào. Đề viết theo kiến thức phổ thông, trước khi viết Lab.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {baronOf, dragonOf, groundOf, scoutOf} from '../epic.js';
import {grind} from '../score.js';
import {unit, usualOf} from '../unit.js';

const json = f => JSON.parse(fs.readFileSync(new URL(`../../${f}`, import.meta.url)));
const core = {...Object.fromEntries(['champions', 'items', 'shop', 'runes', 'spells', 'map'].map(n => [n, json(`core/${n}.json`)])), builds: json('app/data/builds.json'), meta: json('app/data/meta.json')};
const L = ['baron', 'jungle', 'mid', 'dragon', 'support'], five = l => Object.fromEntries(L.map((k, i) => [k, l[i]]).filter(([, n]) => n));
const kit = (n, lane) => { const b = usualOf(core, n, lane); return unit(core, n, [...b.runes, b.boots, ...b.items.slice(0, 3)]); };

test('hạ Baron: đánh liên tục thì nhanh, đỡ đòn thì chậm', () => {
  const rate = l => baronOf(core, five(l)).rate, fast = [['Jax', 'Master Yi', 'Akshan', "Kog'Maw", 'Lulu'], ['Fiora', 'Kindred', 'Ryze', 'Vayne', 'Nami'], ['Gwen', 'Viego', 'Yone', 'Kalista', 'Senna']];
  const slow = [['Ornn', 'Rammus', 'Lissandra', 'Jhin', 'Braum'], ['Malphite', 'Amumu', 'Lux', 'Ziggs', 'Leona'], ['Shen', 'Nunu & Willump', 'Galio', 'Seraphine', 'Thresh']];
  for (const l of fast) assert.ok(rate(l) > 1.05, `${l}: ${rate(l).toFixed(2)}`);
  for (const l of slow) assert.ok(rate(l) < 0.85, `${l}: ${rate(l).toFixed(2)}`);
  // Hai người đóng góp nhiều nhất; thiếu xạ thủ thì chậm đi hẳn.
  const {top} = baronOf(core, five(['Ornn', 'Master Yi', 'Lux', "Kog'Maw", 'Lulu']));
  assert.deepEqual(top.slice(0, 2).map(x => x.who).sort(), ["Kog'Maw", 'Master Yi']);
  assert.ok(rate(['Ornn', 'Vi', 'Orianna', null, 'Lulu']) < rate(['Ornn', 'Vi', 'Orianna', 'Jinx', 'Lulu']) * 0.75);
});

test('Baron có giáp cao gấp đôi kháng phép: pháp sư đánh liên tục hạ Baron nhanh hơn so với hạ tướng', () => {
  const part = (n, lane) => { const u = kit(n, lane); return grind(core, u, {armor: 132, mr: 77}) / grind(core, u, {armor: 77, mr: 77}); };
  assert.ok(part('Ryze', 'mid') > part('Jinx', 'dragon') + 0.1);
});

test('mỗi loại Rồng có lợi cho đội nào hơn', () => {
  const harm = five(['Tryndamere', "Kha'Zix", 'Zed', 'Draven', 'Pyke']), wall = five(['Ornn', 'Sion', 'Galio', "Cho'Gath", 'Braum']), even = five(['Darius', 'Vi', 'Ahri', 'Jinx', 'Nami']), same = five(['Garen', 'Lee Sin', 'Orianna', 'Caitlyn', 'Lulu']);
  assert.equal(dragonOf(core, harm, wall, 'Infernal').side, 'us', 'tăng sát thương thì đội nhiều người gây sát thương được lợi');
  assert.equal(dragonOf(core, wall, harm, 'Infernal').side, 'them');
  assert.equal(dragonOf(core, even, same, 'Infernal').side, null, 'hai đội giống nhau thì không nghiêng về ai');
  assert.equal(dragonOf(core, harm, wall, 'Infernal').star, 'Draven');
  // Chưa đủ ba tướng mỗi bên thì chưa kết luận.
  assert.equal(dragonOf(core, five(['Darius', 'Vi']), same, 'Ocean'), null);
});

test('địa hình mới giúp chiêu nào', () => {
  const plain = five(['Garen', 'Lee Sin', 'Ahri', 'Caitlyn', 'Karma']), of = (us, them, kind) => groundOf(core, five(us), them, kind);
  // Rồng Đất thêm tường, hang hẹp lại: khống chế trúng cả nhóm mạnh lên.
  const group = of(['Malphite', 'Amumu', 'Orianna', 'Jinx', 'Lulu'], plain, 'Mountain');
  assert.equal(group.side, 'us'); assert.match(`${group.who} ${group.key}`, /^(Malphite|Amumu|Orianna) R$/);
  assert.equal(groundOf(core, plain, five(['Malphite', 'Amumu', 'Orianna', 'Jinx', 'Lulu']), 'Mountain').side, 'them');
  // Rồng Nước thêm bụi cỏ: kẻ kéo, kẻ tàng hình dễ phục kích.
  assert.match(groundOf(core, plain, five(['Darius', 'Vi', 'Ahri', 'Jinx', 'Blitzcrank']), 'Ocean').who, /Blitzcrank/);
  assert.match(groundOf(core, five(['Darius', 'Vi', 'Orianna', 'Jinx', 'Pyke']), plain, 'Ocean').who, /Pyke/);
  // Rồng Lửa phá bớt tường quanh hang: người áp sát có thêm lối vào.
  assert.match(groundOf(core, plain, five(['Ornn', "Kha'Zix", 'Zed', 'Jinx', 'Lulu']), 'Infernal').who, /Zed|Kha'Zix/);
  assert.equal(groundOf(core, five(['Teemo', 'Graves', 'Lux', 'Jinx', 'Lulu']), five(['Mordekaiser', 'Nunu & Willump', 'Orianna', 'Ashe', 'Nami']), 'Infernal'), null, 'không ai lao vào được từ xa thì không nói');
});

test('cùng lợi ích địa hình thì thứ tự đưa đội vào không quyết định bên được lợi hơn', () => {
  const a = five(['Darius', 'Evelynn', 'Orianna', 'Jinx', 'Pyke']);
  for (const kind of ['Ocean', 'Mountain', 'Infernal']) assert.equal(groundOf(core, a, a, kind), null);
});

test('không có tỉ lệ chọn tham chiếu thì chưa thể kết luận tốc độ hạ Baron', () => {
  const team = five(['Ornn', 'Master Yi', 'Orianna', 'Jinx', 'Janna']);
  for (const jungle of [{}, {Vi: [55, 0, 2]}]) {
    const c = {...core, meta: {...core.meta, lanes: {...core.meta.lanes, jungle}}};
    const {rate, par, top} = baronOf(c, team);
    assert.equal(rate, null);
    assert.equal(par, null);
    assert.ok(top.length === 5 && top.every(x => Number.isFinite(x.part)));
    const short = baronOf(c, {...team, jungle: null});
    assert.equal(short.rate, null);
    assert.ok(Number.isFinite(short.par) && short.par > 0);
  }
});

test('Baron dùng lượng máu của Core cho sát thương đã biết trần lên quái', () => {
  const name = 'Baron Nashor', baron = core.map.epics[name];
  const hit = hp => {
    const copy = {...baron, facts: baron.facts.replace(/hp[\d~]+/, 'hp' + hp)};
    const c = {...core, yard: core, map: {...core.map, epics: {...core.map.epics, [name]: copy}}};
    return baronOf(c, {dragon: 'Vayne'}).par;
  };
  assert.ok(hit(1500) > hit(1000));
  assert.equal(hit(8000), hit(16000));
});

test('dự báo Baron không ngoại suy đốt theo toàn bộ máu quái khi chưa rõ trần', () => {
  const u = unit(core,'Annie',["Liandry's Torment"]);
  const d = hp => grind(core,u,{hp,armor:110,mr:70,estimateUncapped:true});
  const measured = hp => grind(core,u,{hp,armor:110,mr:70});
  assert.ok(measured(16000) > measured(8000));
  assert.equal(d(8000),d(16000));
});

test('giảm giáp từ chiêu có lợi cho chính người gây ra, không cấp Rìu Đen khi đánh Baron', () => {
  const solo = c => baronOf({...c,yard:core},{jungle:'Vi'}).par;
  const vi = core.champions.Vi;
  const noPassiveShred = {...core, champions:{...core.champions,Vi:{...vi,P:vi.P.replace('shred20','shred0')}}};
  assert.ok(solo(core) > solo(noPassiveShred));
  assert.equal(solo(core),solo({...core,items:{...core.items,'Black Cleaver':core.items['Black Cleaver'].replace('shred6','shred3')}}));
});

test('khi trao Lư Hương, người trao cũng nhận hiệu ứng, không tự kích nếu đánh một mình', () => {
  const item = 'Ardent Censer';
  const c = {...core, yard:core, items:{...core.items,[item]:core.items[item].replace('aidmagic25','aidmagic0')}};
  const part = book => baronOf(book,{support:'Lulu',dragon:'Jinx'}).top.find(x => x.who === 'Lulu').part;
  assert.equal(baronOf(c,{support:'Lulu'}).par,baronOf(core,{support:'Lulu'}).par);
  assert.ok(part(core) > part(c));
});
test('chiêu soi được từ rất xa: có thể dùng bất cứ lúc nào thì mới tính', () => {
  assert.equal(scoutOf(core, 'Ashe'), 'E');
  for (const n of ['Kalista', "Rek'Sai", 'Twisted Fate', 'Jinx']) assert.equal(scoutOf(core, n), null, n);
});
