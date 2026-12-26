import test from 'node:test';
import assert from 'node:assert/strict';
import {data, LANES, draft, randomDraft, wordCount} from './load.mjs';
import {makePlay, makePlan} from '../src/play.js';
import {makeBuild} from '../src/build.js';

const five = l => Object.fromEntries(LANES.map((k, i) => [k, l[i]]).filter(([, n]) => n));
const play = (lane, me, allies, enemies) => makePlay(data, draft({lane, me, allies: five(allies), enemies: five(enemies)}));
const text = p => Object.values(p).filter(Boolean).join(' ');

test('M03 chỉ biết tướng của mình: nói về tướng mình, không phán về địch hay mục tiêu', () => {
  const p = play('baron', 'Kayle', [], []);
  assert.ok(p.early && p.fight);
  assert.equal(p.watch, null);
  assert.equal(p.goal, null);
});

test('M04, H14 biết một tướng địch: nói về cặp đấu, chưa nói mục tiêu', () => {
  const lane = play('baron', 'Renekton', [], ['Kayle']);
  assert.match(lane.early, /Kayle/);
  assert.match(lane.watch, /Kayle/);
  assert.equal(lane.goal, null);
  const jungle = play('baron', 'Renekton', [], [null, 'Kindred']);
  assert.match(jungle.early, /nộ/);
  assert.match(jungle.watch, /Kindred/);
  assert.equal(jungle.goal, null);
});

test('gặp đối thủ khắc mình thì dặn nhường, khắc được đối thủ thì dặn ép', () => {
  const beat = (me, foe) => makePlan(data, draft({lane: 'baron', me, enemies: {baron: foe}})).beat.text;
  assert.match(beat('Nasus', 'Darius'), /nhường lính|^Nhường Darius/);
  assert.match(beat('Darius', 'Nasus'), /^Gây áp lực lên Nasus|^Có lợi thế trước Nasus/);
});

test('M01 Master Yi, đội không có người mở: không bảo Yi vào trước, không lao vào hang Rồng mù', () => {
  const p = play('jungle', 'Master Yi', ['Garen', null, 'Veigar', 'Jinx', 'Lulu'], ['Darius', 'Vi', 'Ahri', 'Ashe', 'Nautilus']);
  assert.match(p.fight, /^Chờ/);
  assert.match(p.goal, /kiểm soát tầm nhìn/);
});

test('M02, H15 đội có Jinx, địch ba người lao vào: người bảo vệ đứng cạnh Jinx, không đi lẻ', () => {
  for (const [me, allies] of [['Janna', ['Garen', 'Master Yi', 'Ahri', 'Jinx']], ['Braum', ['Garen', 'Master Yi', 'Lux', 'Jinx']]]) {
    const p = play('support', me, allies, ['Camille', 'Nocturne', 'Fizz', 'Ashe', 'Nautilus']);
    assert.match(p.fight, /Jinx/);
    assert.match(p.goal, /tránh đi lẻ/);
  }
});

test('M05 đội toàn sát thương vật lý, địch nhiều giáp: có cảnh báo', () => {
  assert.match(play('mid', 'Yasuo', ['Riven', 'Lee Sin', null, 'Jinx', 'Pyke'], ['Malphite', 'Rammus', 'Ahri', 'Ashe', 'Nautilus']).goal, /chỉ có sát thương vật lý/);
});

test('M06, H16 tướng đẩy lẻ: kéo người ở đường xa nhưng vẫn nhập đội khi đánh lớn', () => {
  for (const me of ['Fiora', 'Jax']) {
    const p = play('baron', me, [null, 'Vi', 'Ahri', 'Jinx', 'Lulu'], ['Garen', 'Lee Sin', 'Lux', 'Ashe', 'Nautilus']);
    assert.match(p.goal, /Đẩy đường/);
    assert.match(p.goal, /Hội quân/);
  }
});

test('M07, M08, H11, H12, H13: coi chừng đúng một mối nguy có thật bên địch', () => {
  const danger = (p, l) => assert.ok(l.some(n => p.watch.includes(n)), p.watch);
  danger(play('jungle', 'Master Yi', ['Garen', null, 'Ahri', 'Ashe', 'Nautilus'], ['Jax', 'Kindred', 'Veigar', 'Ezreal', 'Lulu']), ['Jax', 'Veigar', 'Lulu']);
  const lux = play('mid', 'Lux', [null, 'Kindred'], ['Tryndamere', null, 'Yasuo']);
  danger(lux, ['Yasuo', 'Tryndamere']);
  assert.doesNotMatch(text(lux), /chặn R|chắn R/);
  const poppy = play('baron', 'Poppy', [], [null, 'Nocturne', 'Kassadin', 'Ezreal', 'Rakan']);
  assert.doesNotMatch(text(poppy), /chặn (được )?(cú lướt của )?(Nocturne|Kassadin|Ezreal)/);
  danger(play('dragon', 'Ashe', [null, null, null, null, 'Braum'], ['Gwen', null, 'Yasuo', null, 'Alistar']), ['Gwen', 'Yasuo', 'Alistar']);
  danger(play('baron', 'Tryndamere', [], [null, 'Kindred', 'Fizz', null, 'Alistar']), ['Kindred', 'Alistar']);
});

test('H17 Nautilus vừa mở vừa bảo vệ: nói rõ thứ tự', () => {
  const said = makePlan(data, draft({lane: 'support', me: 'Nautilus', allies: five(['Garen', 'Master Yi', 'Lux', 'Jinx']), enemies: five(['Camille', 'Nocturne', 'Fizz', 'Ashe', 'Soraka'])})).phases.find(x => x.id === 'fight').lines;
  assert.match(said[0], /^Mở giao tranh/);
  assert.match(said.join(' '), /Mở giao tranh xong, quay lại giữ Jinx: (Fizz|Camille|Nocturne)/);
});

test('đi rừng: chỉ ra đường nên gank khi có lý do cụ thể', () => {
  assert.match(play('jungle', 'Vi', ['Garen', null, 'Orianna', 'Jhin', 'Leona'], ['Shen', 'Lee Sin', 'Ahri', 'Jinx', 'Soraka']).early, /đường Rồng/);
  assert.doesNotMatch(play('jungle', 'Vi', [], []).early, /đường (Rồng|giữa|Baron)/);
});

test('1.000 đội hình ngẫu nhiên: mỗi dòng tối đa 25 chữ, cả đồ và cách chơi tối đa 140 chữ', () => {
  let most = 0;
  for (let i = 0; i < 1000; i++) {
    const d = randomDraft(i, {full: i % 2 === 0}), p = makePlay(data, d), b = makeBuild(data, d), at = `#${i} ${d.me}`;
    assert.deepEqual(Object.keys(p), ['early', 'watch', 'fight', 'goal']);
    assert.ok(p.early && p.fight, at);
    assert.equal(Boolean(p.watch), Object.keys(d.enemies).length > 0, at);
    for (const [k, v] of Object.entries(p)) if (v) {
      assert.ok(wordCount(v) <= 25, `${at} ${k} ${wordCount(v)}: ${v}`);
      assert.doesNotMatch(v, /undefined|NaN|[{}]|\.\.|\s[.,]/, at);
      assert.match(v, /^[A-ZĐÀ-Ỹ].*\.$/, at);
    }
    const all = [...b.items.flatMap(x => [data.items[x.name].vn, x.note]), ...b.runes.map(r => data.runes[r].vn), ...b.spells.map(s => data.spells[s]), b.why, b.swap, ...Object.values(p)].filter(Boolean).join(' ');
    most = Math.max(most, wordCount(all));
    assert.ok(wordCount(all) <= 140, `${at} ${wordCount(all)} chữ: ${all}`);
  }
  console.log(`nhiều nhất ${most} chữ`);
});

test('M09 Kindred, đội mạnh về sau gặp đội mạnh sớm: tránh đánh sớm trong rừng, có mắt rồi mới vào Rồng', () => {
  const p = play('jungle', 'Kindred', ['Kayle', null, 'Veigar', 'Jinx', 'Soraka'], ['Renekton', 'Lee Sin', 'Ahri', 'Ashe', 'Nautilus']);
  assert.match(p.early, /^Tránh đối đầu với Lee Sin/);
  assert.match(p.goal, /kiểm soát tầm nhìn và chờ/);
});

test('H18 Fiora, đội nhiều người đánh lẻ: vẫn nói rõ đánh ai khi giao tranh', () => {
  const p = play('baron', 'Fiora', [null, 'Lee Sin', 'Yasuo'], ['Garen', 'Vi', 'Ahri']);
  assert.match(p.fight, /Q áp sát (Garen|Vi|Ahri)/);
  assert.ok(makePlan(data, draft({lane: 'baron', me: 'Fiora', allies: {jungle: 'Lee Sin', mid: 'Yasuo'}, enemies: {baron: 'Garen', jungle: 'Vi', mid: 'Ahri'}})).phases.find(x => x.id === 'fight').lines.some(l => /điểm yếu/.test(l)), 'cơ chế riêng của Fiora vẫn được nhắc');
});

// B05 và H08 của bộ mẫu cũ kiểm tra việc người chơi tự khóa một lối lên đồ. App mới bỏ nút khóa đó nên hai mẫu này không còn áp dụng.
