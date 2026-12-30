// Các đối chứng chỉ thay một dữ kiện. Không có đáp án "phải chọn tướng X".
import assert from 'node:assert/strict';
import test from 'node:test';
import {data, draft, LANES} from './load.mjs';
import {coreOf, rideLines} from '../src/tell.js';
import {makeBuild} from '../src/build.js';
import {newState} from '../src/state.js';
import {faceText} from '../src/why.js';
import {rankBans} from '../src/advise.js';
import {scorePick, suggestBans, versus} from '../src/pick.js';
import {measure} from '../../lab/measure.js';
import {joins} from '../../lab/team.js';
import {meet} from '../../lab/meet.js';
import {needsBlue} from '../../lab/clear.js';
import {grind} from '../../lab/score.js';
import {unit} from '../../lab/unit.js';

const core = coreOf(data);
const replace = (name, change) => ({...core, champions: {...core.champions, [name]: {...core.champions[name], ...change}}});

test('chiêu cuối đã cố định từ đầu trận không được nhận điểm ở cấp 5', () => {
  for (const lane of LANES) for (const mode of ['base', 'match', 'ahead', 'behind']) {
    const b = makeBuild(data, draft({lane, me: 'Jayce'}), mode);
    assert.deepEqual(b.levels, ['Q', 'W', 'E', 'Q', 'Q']);
  }
  // Nidalee cũng đổi dạng nhưng chiêu cuối có thể tăng bậc.
  assert.equal(makeBuild(data, draft({lane: 'jungle', me: 'Nidalee'})).levels[4], 'R');
});

test('tắt trọng số tỉ lệ thắng thì hai bên mốc 51% cho cùng điểm, khi bật thì thay đổi nhỏ và đúng chiều', () => {
  const d = draft({lane: 'baron'}), at = win => ({...data, meta: {...data.meta, lanes: {...data.meta.lanes, baron: {...data.meta.lanes.baron, Darius: [win, 12, 20]}}}});
  const before = at(50.99), after = at(51.01);
  const gap = metaWeight => scorePick(after, d, 'Darius', {metaWeight}).score - scorePick(before, d, 'Darius', {metaWeight}).score;
  assert.equal(gap(0), 0);
  assert.ok(gap(1) > 0 && gap(1) < 0.02);
  assert.ok(gap(1.6) > gap(0.4));
});

test('cùng sát thương chuẩn thì chỉ đổi cách biểu diễn không thể tăng gấp đôi phần trị đỡ đòn', () => {
  // Hình nộm của measure có 3.000 máu. Loại bỏ các nguồn sát thương đặc biệt khác.
  const trial = Q => {
    const c = replace('Fiora', {P: '', Q, W: '', E: '', R: ''});
    return {d: measure(c, 'Fiora').deal, benefit: meet(c, 'Fiora', 'Dr. Mundo').gain.find(x => x.id === 'tank')?.w ?? 0};
  };
  const one = trial('t150 cd12'), two = trial('t5max cd12');
  assert.equal(one.d.t, two.d.t);
  assert.ok(one.benefit > 0);
  assert.equal(one.benefit, two.benefit);
});

test('tường gió chỉ nhận chiêu có đạn, hiệu ứng ngắn vẫn là choáng, hất tung không giải được', () => {
  const gain = (c, a, b, id) => meet(c, a, b).gain.find(g => g.id === id);
  const shots = Q => gain(replace('Lux', {Q, W: '', E: '', R: ''}), 'Yasuo', 'Lux', 'wall');
  assert.deepEqual(shots('m100 shot bolt cd8').vs, ['Q']);
  assert.deepEqual(shots('m100 shot cd8').vs, []);
  const control = Q => replace('Lux', {Q, W: '', E: '', R: ''});
  for (const t of [0.99, 1, 1.01]) assert.equal(gain(control('stun' + t), 'Alistar', 'Lux', 'shrug')?.how, 'cleanse');
  assert.equal(gain(control('knockup1'), 'Alistar', 'Lux', 'shrug'), undefined);
});

test('kháng của mục tiêu lớn và nhu cầu năng lượng khi dọn rừng thay đổi đúng chiều', () => {
  const hit = (name, armor, mr) => grind(core, unit(core, name, []), {armor, mr});
  assert.ok(hit('Draven', 100, 60) < hit('Draven', 50, 60));
  assert.ok(hit('Ziggs', 50, 120) < hit('Ziggs', 50, 60));
  assert.equal(needsBlue(core, 'Garen'), false);
  assert.equal(needsBlue(core, 'Lillia'), true);
  assert.equal(needsBlue(replace('Lillia', {mana: '5000~5000 12~22'}), 'Lillia'), false);
});

test('chỉ dùng chung bộ nhớ tính sẵn khi cùng Core, bảng thống kê và bộ trang bị', () => {
  assert.equal(coreOf({...data}), core);
  assert.notEqual(coreOf({...data, meta: {...data.meta}}), core);
  assert.notEqual(coreOf({...data, builds: {...data.builds}}), core);
});

test('ưu tiên tỉ lệ thắng tác động tới phần thắng khi cấm, không đổi phần cấm hay khắc chế', () => {
  const empty = Object.fromEntries(LANES.map(l => [l, {}]));
  const lanes = {...empty, baron: {Garen: [50, 5, 25], Darius: [52, 10, 0]}};
  const d = {...data, patches: [], meta: {...data.meta, lanes}};
  const at = (name, metaWeight) => suggestBans(d, draft({lane: 'baron', metaWeight})).find(x => x.name === name).score;
  assert.equal(at('Darius'), at('Darius', 1));
  assert.equal(at('Garen', 0.4), at('Garen', 1.6));
  assert.ok(at('Darius', 0.4) < at('Darius', 1.6));
  const s = {...newState(), playerRole: 'baron'}, top = meta => rankBans(d, {...s, overrides: {...s.overrides, meta}})[0].name;
  assert.equal(top(0.4), 'Garen');
  assert.equal(top(1.6), 'Darius');
});

test('lý do nêu đúng đối thủ gây ra từng cơ chế dù nhiều đối thủ cùng ảnh hưởng điểm', () => {
  const check = (id, first, other, word) => {
    const foes = [first, other].map(([name, how, vs = []]) => ({name, how, vs, by: []}));
    const text = faceText({id, mine: false, w: -1, foes, by: [], how: first[1]});
    assert.match(text, word);
    assert.ok(text.includes(first[0]), text);
    assert.ok(!text.includes(other[0]), text);
  };
  check('tank', ['Lillia', 'true'], ['Singed', 'share'], /sát thương chuẩn/);
  check('suits', ['Sona', 'm'], ['Viego', 'p'], /Kháng phép/);
  check('shrug', ['Morgana', 'guard', ['Q']], ['Olaf', 'immune', ['Q']], /chặn/);
  check('wall', ['Yasuo', null, ['Q']], ['Samira', null, ['R']], /Q/);
});

test('khi địch còn một lượt chưa chọn, chỉ kết luận về những tướng đã thấy', () => {
  const enemies = {mid: 'Brand', support: 'Lulu', jungle: 'Kindred', dragon: 'Caitlyn'};
  for (const me of ['Zed', 'Ahri', 'Lux', 'Master Yi', 'Katarina', 'Vex', 'Diana', 'Vi']) {
    const reasons = scorePick(data, draft({enemies}), me).reasons;
    for (const r of reasons) assert.doesNotMatch(r.text, /^Địch (không có|không đánh cắp được)|là đủ\./);
  }
});

test('tướng tự thêm mượn mẫu có chiêu cuối cố định thì không tự suy ra mẫu khác', () => {
  const name = 'Mẫu thử', d = {...data, builds: {...data.builds, [name]: data.builds.Jayce}, champions: {...data.champions, [name]: {...data.champions.Jayce, like: 'Jayce'}}};
  assert.deepEqual(makeBuild(d, draft({lane: 'baron', me: name}), 'base').levels, ['Q', 'W', 'E', 'Q', 'Q']);
});

test('cùng một nhóm đỡ đòn không được cộng trọn hai lần lợi thế hạ mục tiêu bền', () => {
  let tested = 0;
  const crew = team => Object.entries(team).map(([lane, name]) => ({lane, name}));
  for (const enemies of [{baron: 'Ornn', jungle: 'Malphite', support: 'Nautilus'}, {baron: 'Sion', jungle: 'Rammus', support: 'Leona'}]) {
    for (const [name, slots] of Object.entries(data.builds)) for (const lane of Object.keys(slots)) {
      const foes = crew(enemies);
      if (foes.some(f => f.name === name)) continue;
      const group = joins(core, {name, lane}, [], foes).find(r => r.id === 'melt');
      if (!group) continue;
      const pairs = versus(data, name, lane, enemies);
      const single = pairs.find(r => r.id === 'tank' && r.mine && r.score > 0);
      if (!single?.names?.length || !single.names.every(n => group.who.includes(n))) continue;
      if (pairs.some(x => x.id === 'suits' && x.mine && x.score < 0)) continue;
      const score = scorePick(data, draft({lane, enemies}), name);
      const covered = score.reasons.filter(r => r.id === 'melt' || r.id === 'tank' && r.mine && r.score > 0);
      assert.equal(covered.length, 1, name);
      assert.equal(covered[0].score, Math.max(group.w, single.score), name);
      tested++;
    }
  }
  assert.ok(tested > 1);
});

test('lá chắn khi đối phương cùng lao vào phải nêu rõ người đang mạnh được ưu tiên trước', () => {
  const allies = {baron: 'Sion', jungle: 'Vi', mid: 'Orianna', dragon: 'Jinx'};
  const enemies = {baron: 'Camille', jungle: "Kha'Zix", mid: 'Zed', dragon: 'Samira', support: 'Pyke'};
  for (const name of Object.values(enemies)) {
    const plan = rideLines(data, {me: 'Yuumi', lane: 'support', live: true, allies, enemies, strong: [name]});
    const [first, second] = plan.guard.who;
    assert.equal(first, name);
    assert.ok(second && first !== second);
    assert.ok(plan.lines[0].includes(first + ' trước') && plan.lines[0].includes(second), plan.lines[0]);
  }
});

test('không chia cho phần trăm còn lại khi lượt chọn đã vượt số trận có thể chọn', () => {
  const entry = (pick, ban, plan) => {
    const lanes = Object.fromEntries(LANES.map(l => [l, {}]));
    lanes.jungle.Rammus = [55, pick, ban];
    const source = {...data, patches: [], meta: {...data.meta, lanes}};
    const [item] = suggestBans(source, draft({lane: 'jungle', plan}));
    assert.equal(item.pick, pick);
    assert.equal(item.ban, ban);
    return item;
  };
  // Khi luôn được chọn ở mọi trận còn trống, không thể nhân phần thắng với hơn 100%.
  const peak = 5 * 100 * 1.25 / 10;
  assert.ok(Math.abs(entry(5, 95).score - 95 * 0.08 - peak) < 1e-8);
  for (const pct of [95.001, 97, 99, 99.99, 99.999999, 100]) {
    const {score} = entry(5, pct);
    assert.ok(Number.isFinite(score) && score <= pct * 0.08 + peak, String(pct));
  }
  assert.ok(Math.abs(entry(5, 99.99).score - entry(5, 100).score) < 1);
  assert.equal(entry(5, 100).score, 8);
  // Một lời giải thích riêng phải thực sự góp điểm.
  for (const [pick, ban] of [[0, 20], [0, 100], [5, 100]]) {
    const row = entry(pick, ban, 'Master Yi');
    assert.equal(row.reasons[0].kind, 'meta');
    assert.equal(row.score, ban * 0.05);
  }
  assert.equal(entry(5, 90, 'Master Yi').reasons[0].kind, 'countered');
});

test('một đường bỏ trống không xóa nguy cơ bị khắc chế ở đường còn số liệu', () => {
  const lanes = Object.fromEntries(LANES.map(l => [l, {}]));
  lanes.jungle = {Rammus: [52, 5, 5]};
  const d = {...data, meta: {...data.meta, lanes}};
  const r = scorePick(d, draft({lane: 'jungle'}), 'Master Yi');
  assert.ok(r.reasons.find(x => x.kind === 'open' && x.names.includes('Rammus') && x.score < 0));
  assert.ok(Number.isFinite(r.score));
});
