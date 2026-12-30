// Bản đồ: phút nào làm gì, chọn phía nào khi Rồng và Sứ Giả cùng xuất hiện, rừng địch dễ tới đâu, cắm mắt chỗ nào.
import test from 'node:test';
import assert from 'node:assert/strict';
import {data, LANES, draft, randomDraft, stateOf, wordCount} from './load.mjs';
import {runMatch} from '../src/match.js';
import {makePlan, planText} from '../src/play.js';
import {baronNeed, timesOf} from '../src/map.js';

const five = l => Object.fromEntries(LANES.map((k, i) => [k, l[i]]).filter(([, n]) => n));
const plan = (lane, us, them, opt) => { const allies = five(us), me = allies[lane]; delete allies[lane]; return makePlan(data, draft({lane, me, allies, enemies: five(them)}), opt); };
const at = (p, id) => p.map.times.find(t => t.id === id);
const said = p => [...p.map.times.flatMap(t => t.lines), p.map.target, ...p.map.wards, p.map.steal].filter(Boolean);

test('mốc thời gian đọc từ Core, theo đúng thứ tự', () => {
  assert.deepEqual(timesOf(data).map(t => [t.id, t.at]), [['crab', '1:30'], ['first', '6:00'], ['baron', '11:00'], ['elder', '19:00']]);
  const later = structuredClone(data); later.core.map.epics['Baron Nashor'].first = 750;
  assert.equal(timesOf(later).find(t => t.id === 'baron').at, '12:30', 'Core đổi thì mốc trên màn hình đổi theo');
});

test('Baron: tốc độ hạ tính từ sát thương thật của năm người, không theo nhãn', () => {
  const them = ['Garen', 'Lee Sin', 'Ahri', 'Ezreal', 'Karma'], line = us => at(plan('mid', us, them), 'baron').lines.join(' ');
  // Đội có xạ thủ nhưng bốn người còn lại đỡ đòn và khống chế: có Jhin cũng không nhanh.
  assert.match(line(['Ornn', 'Rammus', 'Lissandra', 'Jhin', 'Braum']), /chậm/);
  // Baron ít kháng phép hơn giáp nên đội phép đánh liên tục vẫn hạ nhanh.
  assert.match(line(['Gwen', 'Kindred', 'Ryze', 'Vayne', 'Nami']), /nhanh/);
  // Người được nhắc là người góp sát thương nhiều nhất.
  assert.match(line(['Ornn', 'Master Yi', 'Orianna', "Kog'Maw", 'Lulu']), /Kog'Maw/);
  const need = l => baronNeed(data, Object.fromEntries(LANES.map((k, i) => [k, l[i]]).filter(([, n]) => n)));
  assert.equal(need(['Ornn', 'Vi', 'Orianna', 'Jinx', 'Lulu']), 2);
  assert.equal(need(['Ornn', 'Vi', 'Orianna', null, 'Lulu']), 3, 'thiếu xạ thủ thì phải chờ địch mất thêm người');
  assert.equal(need(['Malphite', 'Rammus', 'Lux', 'Ziggs', 'Leona']), 3);
});

test('phút 6: đường nào chủ động thì lấy mục tiêu phía đó, vì Rồng và Sứ Giả xuất hiện cùng lúc', () => {
  const bot = plan('jungle', ['Nasus', 'Lee Sin', 'Orianna', 'Caitlyn', 'Leona'], ['Darius', 'Vi', 'Ahri', 'Vayne', 'Yuumi']);
  assert.equal(bot.map.side, 'dragon');
  assert.match(at(bot, 'first').lines[0], /Rồng/);
  const top = plan('jungle', ['Darius', 'Lee Sin', 'Orianna', 'Vayne', 'Yuumi'], ['Nasus', 'Vi', 'Ahri', 'Caitlyn', 'Leona']);
  assert.equal(top.map.side, 'baron');
  assert.match(at(top, 'first').lines[0], /Sứ Giả/);
});

test('phút 6: người ở phía đó đi cùng, người ở phía kia giữ đường; có Dịch Chuyển thì biết dùng lúc nào', () => {
  const us = ['Ornn', 'Lee Sin', 'Orianna', 'Caitlyn', 'Leona'], them = ['Darius', 'Vi', 'Ahri', 'Vayne', 'Yuumi'], line = lane => at(plan(lane, us, them), 'first').lines[1];
  assert.match(line('dragon'), /^Đẩy lính/);
  assert.match(line('baron'), /Dịch Chuyển/);
  assert.match(line('jungle'), /bãi quái|dọn/i);
  assert.equal(new Set(LANES.map(line)).size >= 4, true, 'mỗi vị trí một việc');
});

test('cua: mạnh hơn thì tranh, yếu hơn thì nhường; người đi đường xa sông không nhận câu này', () => {
  const us = ['Garen', 'Lee Sin', 'Orianna', 'Jinx', 'Lulu'], weak = ['Garen', 'Master Yi', 'Orianna', 'Jinx', 'Lulu'];
  assert.match(at(plan('jungle', us, ['Darius', 'Master Yi', 'Ahri', 'Ezreal', 'Leona']), 'crab').lines[0], /^Tranh Cua Kỳ Cục/);
  assert.match(at(plan('jungle', weak, ['Darius', 'Lee Sin', 'Ahri', 'Ezreal', 'Leona']), 'crab').lines[0], /^Nhường Cua Kỳ Cục/);
  assert.equal(at(plan('dragon', us, ['Darius', 'Master Yi', 'Ahri', 'Ezreal', 'Leona']), 'crab'), undefined);
});

test('Baron: đội có sát thương liên tục thì lấy nhanh, không có thì dùng để dụ địch; địch khống chế cả nhóm thì không tụ trong hang', () => {
  const them = ['Garen', 'Lee Sin', 'Ahri', 'Ezreal', 'Karma'];
  assert.match(at(plan('mid', ['Gwen', 'Vi', 'Orianna', 'Jinx', 'Lulu'], them), 'baron').lines.join(' '), /nhanh/);
  assert.match(at(plan('mid', ['Malphite', 'Rammus', 'Lux', 'Ziggs', 'Leona'], them), 'baron').lines.join(' '), /chậm/);
  assert.match(at(plan('mid', ['Gwen', 'Vi', 'Orianna', 'Jinx', 'Lulu'], ['Malphite', 'Amumu', 'Ahri', 'Ezreal', 'Leona']), 'baron').lines.join(' '), /Malphite|Amumu/);
});

test('Rồng Ngàn Tuổi: chỉ nói khi hai đội mạnh ở hai thời điểm khác nhau, cùng chiều với phần sức mạnh', () => {
  const late = ['Nasus', 'Master Yi', 'Kassadin', 'Jinx', 'Yuumi'], early = ['Renekton', 'Lee Sin', 'Pantheon', 'Draven', 'Leona'];
  assert.match(at(plan('mid', early, late), 'elder').lines[0], /trước/);
  let both = 0;
  for (let i = 0; i < 500; i++) {
    const d = randomDraft(i + 900, {full: true}), p = makePlan(data, d), e = at(p, 'elder');
    if (p.power?.text) assert.ok(e, `#${i}`);
    if (e && p.power?.text) { both++; assert.equal(/giữ trụ/i.test(e.lines[0]), /cuối trận/.test(p.power.text), `#${i} ${e.lines[0]} | ${p.power.text}`); }
  }
  assert.ok(both > 40);
});

test('rừng địch: nêu đúng đường dễ bị nhắm nhất và nói việc của người đang chơi', () => {
  const us = ['Ornn', 'Vi', 'Galio', 'Jinx', 'Lulu'], them = ['Garen', "Kha'Zix", 'Ahri', 'Ezreal', 'Leona'], line = lane => plan(lane, us, them).map.target;
  for (const lane of LANES) { assert.match(line(lane), /Kha'Zix/, lane); assert.match(line(lane), /đường Rồng|Đường của bạn/, lane); }
  assert.match(line('dragon'), /^Đường của bạn/);
  assert.match(line('jungle'), /phản gank/);
  assert.equal(plan('mid', us, ['Garen', null, 'Ahri', 'Ezreal', 'Leona']).map.target, null, 'chưa biết rừng địch thì không đoán');
});

test('cắm mắt theo vị trí và theo phía tranh mục tiêu; địch tàng hình khi đi gank thì nhắc mắt phát hiện', () => {
  const us = ['Ornn', 'Vi', 'Galio', 'Jinx', 'Lulu'], line = (lane, j = 'Lee Sin') => plan(lane, us, ['Garen', j, 'Ahri', 'Ezreal', 'Leona']).map.wards;
  for (const lane of LANES) assert.match(line(lane)[0], /mắt/i, lane);
  assert.notEqual(line('baron')[0], line('dragon')[0]);
  assert.match(line('mid', 'Evelynn').join(' '), /Evelynn[\s\S]*tàng hình/);
  assert.doesNotMatch(line('mid').join(' '), /tàng hình/);
});

test('đi rừng: nhịp dọn rừng theo từng tướng, và chỉ xâm nhập khi mạnh hơn', () => {
  const go = me => plan('jungle', ['Garen', me, 'Orianna', 'Jhin', 'Leona'], ['Shen', 'Graves', 'Ahri', 'Jinx', 'Soraka']);
  assert.match(go('Lee Sin').path.text, /cấp 3/);
  assert.match(go('Shyvana').path.text, /cấp 5/);
  assert.notEqual(go('Vi').path.text.replace('Vi', ''), go('Shyvana').path.text.replace('Shyvana', ''));
  for (let i = 0; i < 1500; i++) {
    const d = randomDraft(i + 4000, {full: true});
    if (d.lane !== 'jungle') continue;
    const p = makePlan(data, d), marks = p.beat.marks, all = [...p.phases.flatMap(x => x.lines), ...said(p)].join(' '), tag = `#${i} ${d.me} ${d.enemies.jungle}`;
    if (/xâm nhập rừng/i.test(all)) assert.ok(marks[1] >= 0, `${tag}: ${marks}`);
    if (/^Tranh Cua Kỳ Cục/m.test(said(p).join('\n'))) assert.ok(marks[1] > 0, tag);
    assert.ok(!(/tránh đối đầu (trong|với)/i.test(all) && /^Tranh Cua Kỳ Cục|xâm nhập rừng/im.test(said(p).join('\n'))), `${tag}: ${all}`);
  }
});

test('phối hợp với rừng: rừng địch gank sớm, dọn rừng hay chờ cấp 5 thì lời nhắc khác nhau', () => {
  const line = j => plan('mid', ['Garen', 'Vi', 'Orianna', 'Jinx', 'Lulu'], ['Darius', j, 'Ahri', 'Ezreal', 'Leona']).phases.find(x => x.id === 'gank').lines[0];
  assert.match(line('Lee Sin'), /cấp 3/);
  assert.match(line('Shyvana'), /cấp 5/);
  assert.notEqual(line('Graves'), line('Lee Sin'));
});

test('2.000 đội hình: câu ngắn, trọn câu, không lặp, không nhắc tới người không có trong trận, chỉ người đi rừng dùng Trừng Phạt', () => {
  const names = Object.keys(data.champions).sort((a, b) => b.length - a.length);
  for (let i = 0; i < 2000; i++) {
    const d = randomDraft(i, {full: i % 2 === 0}), p = makePlan(data, d, {red: i % 3 ? 'baron' : 'dragon'}), all = said(p), here = [d.me, ...Object.values(d.allies), ...Object.values(d.enemies)], tag = `#${i} ${d.me} ${d.lane}`;
    assert.equal(new Set(all).size, all.length, `${tag} lặp`);
    for (const l of all) {
      assert.ok(wordCount(l) <= 25, `${tag} ${wordCount(l)}: ${l}`);
      assert.match(l, /^[A-ZĐÀ-Ỹ].*[.!]$/, `${tag}: ${l}`);
      assert.doesNotMatch(l, /undefined|NaN|null|[{}]|\.\.|\s[.,:]/, `${tag}: ${l}`);
      let rest = l;
      for (const n of names) if (new RegExp(`(?<![\\p{L}'])${n.replace(/[.]/g, '\\.')}(?![\\p{L}'])`, 'u').test(rest)) { assert.ok(here.includes(n), `${tag}: ${l}`); rest = rest.replaceAll(n, ''); }
    }
    if (d.lane !== 'jungle') assert.doesNotMatch(all.join(' '), /Trừng Phạt/, tag);
    if (p.map.side) assert.ok(at(p, 'first'), tag);
  }
});

test('mới có tướng của mình thì phần bản đồ không phán, bản chép gửi đồng đội có mốc phút 6', () => {
  const p = plan('baron', ['Garen'], []);
  assert.equal(p.map.side, null);
  assert.deepEqual(p.map.times, []);
  assert.ok(p.map.wards.length);
  const us = ['Ornn', 'Vi', 'Galio', 'Jinx', 'Lulu'], allies = five(us), them = five(['Garen', "Kha'Zix", 'Ahri', 'Ezreal', 'Leona']);
  delete allies.mid;
  const d = draft({lane: 'mid', me: 'Galio', allies, enemies: them});
  assert.match(planText(data, d, makePlan(data, d)), /^Phút 6: /m);
});

const forest = p => p.phases.find(x => x.id === 'gank').lines.join(' ');

test('xâm nhập rừng địch: nói bùa nào của địch nằm ở phía đó, đổi theo bên chọn, từ lúc bùa hồi lại', () => {
  const us = ['Garen', 'Lee Sin', 'Orianna', 'Jinx', 'Lulu'], them = ['Darius', 'Master Yi', 'Ahri', 'Ezreal', 'Leona'], line = red => forest(plan('jungle', us, them, {red}));
  const [first, second] = [line('dragon'), line('baron')];
  assert.match(first, /xâm nhập rừng địch phía (Rồng|Baron)/);
  const side = first.match(/xâm nhập rừng địch phía (Rồng|Baron)/)[1];
  assert.match(second, new RegExp(`xâm nhập rừng địch phía ${side}`), 'đổi bên thì vẫn vào phía đội đang mạnh hơn');
  assert.match(first, side === 'Rồng' ? /lấy Bùa Xanh/ : /lấy Bùa Đỏ/, 'đội ta chọn trước thì Bùa Xanh của địch ở phía Rồng');
  assert.match(second, side === 'Rồng' ? /lấy Bùa Đỏ/ : /lấy Bùa Xanh/);
  assert.match(first, /^.*Từ phút 3, /);
  assert.doesNotMatch(forest(plan('jungle', us, them)), /lấy Bùa/, 'chưa biết bên chọn thì không đoán');
});

test('tướng tốn nhiều năng lượng bắt đầu từ Bùa Xanh, nên bên chọn quyết định đường gank đầu', () => {
  const go = (me, red) => plan('jungle', ['Garen', me, 'Orianna', 'Jhin', 'Leona'], ['Shen', 'Graves', 'Ahri', 'Jinx', 'Soraka'], {red}).path;
  for (const n of ['Lillia', 'Amumu', 'Kindred']) {
    assert.deepEqual(['dragon', 'baron'].map(r => [go(n, r).start, go(n, r).from, go(n, r).gank]), [['Xanh', 'baron', 'dragon'], ['Xanh', 'dragon', 'baron']], n);
    assert.match(go(n, 'baron').text, /^Bắt đầu từ Bùa Xanh phía Rồng vì chiêu tốn nhiều năng lượng, .*gank đường Baron/, n);
  }
  assert.deepEqual(['dragon', 'baron'].map(r => go('Vi', r).gank), ['dragon', 'dragon'], 'chiêu tốn ít thì đường dễ gank quyết định');
  assert.doesNotMatch(go('Vi', 'baron').text, /năng lượng/);
  assert.match(go('Lillia', 'dragon').text, /^Bắt đầu từ Bùa Xanh phía Baron, .*gank đường Rồng: \S/, 'hai hướng trùng nhau thì giữ lý do gank, có ích hơn');
});

test('rừng địch cần Bùa Xanh trước: bên chọn cho biết địch dọn từ phía nào và tới đường nào đầu tiên', () => {
  const us = ['Shen', 'Vi', 'Ahri', 'Ezreal', 'Braum'], them = j => ['Garen', j, 'Orianna', 'Jinx', 'Lulu'], line = (lane, red, j = 'Lillia') => plan(lane, us, them(j), {red}).map.target;
  // Đội ta chọn trước: Bùa Xanh của địch ở phía Rồng, địch dọn xong ở phía Baron.
  assert.match(line('baron', 'dragon'), /Lillia cần Bùa Xanh.*phía Rồng.*đường của bạn/);
  assert.match(line('dragon', 'baron'), /Lillia cần Bùa Xanh.*phía Baron.*đường của bạn/);
  assert.match(line('dragon', 'dragon'), /phía Rồng.*đường Baron/);
  assert.match(line('jungle', 'dragon'), /phía Rồng.*đường Baron/);
  assert.equal(line('baron', 'dragon', 'Vi'), line('baron', 'baron', 'Vi'), 'rừng địch bắt đầu từ bùa nào cũng được thì bên chọn không nói lên điều gì');
  assert.doesNotMatch(plan('baron', us, them('Lillia')).map.target ?? '', /Bùa/, 'chưa biết bên chọn thì không đoán theo bùa');
});

test('rừng địch cần Bùa Xanh mà yếu hơn: xâm nhập đúng phía có Bùa Xanh của địch', () => {
  const us = ['Garen', 'Lee Sin', 'Orianna', 'Jinx', 'Lulu'], them = ['Garen', 'Lillia', 'Orianna', 'Jinx', 'Lulu'], at = red => plan('jungle', us, them, {red});
  assert.ok(at('dragon').beat.marks[1] > 0);
  assert.match(forest(at('dragon')), /xâm nhập rừng địch phía Rồng lấy Bùa Xanh khi .* đã đẩy lính: Lillia cần bùa này/);
  assert.match(forest(at('baron')), /xâm nhập rừng địch phía Baron lấy Bùa Xanh khi .* đã đẩy lính: Lillia cần bùa này/);
});

test('xâm nhập rừng địch: tên dài tới đâu cũng còn điều kiện đường bên đó đã đẩy lính', () => {
  let n = 0;
  for (let i = 0; i < 1500; i++) {
    const d = randomDraft(i + 9000, {full: true});
    if (d.lane !== 'jungle') continue;
    const l = makePlan(data, d, {red: i % 2 ? 'baron' : 'dragon'}).phases.find(x => x.id === 'gank').lines.find(x => /xâm nhập rừng địch/.test(x));
    if (l) { n++; assert.match(l, /khi .* đã đẩy lính/, l); }
  }
  assert.ok(n > 20, `${n}`);
});

test('người đi rừng: câu về hướng gank của địch không trái với lộ trình của chính mình', () => {
  const at = foe => plan('jungle', ['Garen', 'Lee Sin', 'Orianna', 'Jinx', 'Lulu'], ['Malphite', foe, 'Ahri', 'Ezreal', 'Leona'], {red: 'dragon'}), apart = at('Kindred');
  assert.equal(apart.path.gank, 'dragon');
  assert.match(apart.map.target, /Kindred cần Bùa Xanh.*nhắc đường Baron giữ lính gần trụ/);
  let same = 0, other = 0;
  for (let i = 0; i < 1500; i++) {
    const d = randomDraft(i + 4000, {full: true});
    if (d.lane !== 'jungle') continue;
    const {path, map} = makePlan(data, d, {red: i % 2 ? 'baron' : 'dragon'}), t = map.target, side = t?.match(/(?:gần|nhắm|nhắc) đường (Rồng|Baron|giữa)/)?.[1];
    if (!t || side === 'giữa') continue;
    if (side === (path.gank === 'dragon' ? 'Rồng' : 'Baron')) { same++; assert.match(t, /phản gank\.$/, t); } else { other++; assert.match(t, /giữ lính gần trụ\.$/, `${path.text} | ${t}`); }
  }
  assert.ok(same > 5 && other > 5, `${same} ${other}`);
});

test('đổi mốc ở Core thì lời chuẩn bị và cắm mắt cũng đổi, không gộp hai mục tiêu lệch giờ', () => {
  const d = draft({lane: 'jungle', me: 'Lee Sin', allies: {baron: 'Nasus', mid: 'Orianna', dragon: 'Caitlyn', support: 'Leona'}, enemies: five(['Darius', 'Vi', 'Ahri', 'Vayne', 'Yuumi'])});
  const later = structuredClone(data), epics = later.core.map.epics;
  epics['Elemental Dragon'].first = epics['Rift Herald'].first = 420;
  assert.match(at(makePlan(later, d), 'first').lines.join(' '), /trước phút 7/);
  const m = runMatch(later, stateOf(randomDraft(0, {full: true})));
  assert.match(m.reminder, /Phút 7/);
  assert.doesNotMatch(m.text + m.reminder, /phút 6/i);
  const sooner = structuredClone(later);
  sooner.core.map.epics['Rift Herald'].first = 360;
  assert.ok(!timesOf(sooner).some(t => /Rồng và Sứ Giả/.test(t.what)));
  assert.equal(makePlan(sooner, d).map.side, null, 'không áp luật đổi chéo mục tiêu cùng lúc');
});

test('vào hang và cắm mắt xét cơ chế hiện hành trong Core, không chỉ xét bảng nhãn cũ', () => {
  const d = draft({lane: 'mid', me: 'Orianna', allies: {baron: 'Ornn', jungle: 'Vi', dragon: 'Jinx', support: 'Lulu'}, enemies: five(['Darius', 'Evelynn', 'Fizz', 'Ezreal', 'Karma'])});
  const p = makePlan(data, d);
  assert.match(at(p, 'baron').lines.join(' '), /Fizz/);
  assert.match(p.map.wards.join(' '), /Evelynn/);
  const no = structuredClone(data);
  no.core.champions.Fizz.R = 'm250 aimed cd70';
  no.core.champions.Evelynn.P = '';
  assert.doesNotMatch(at(makePlan(no, d), 'baron').lines.join(' '), /Fizz/);
  assert.ok(!makePlan(no, d).map.wards.some(l => /tàng hình/.test(l)));
});
