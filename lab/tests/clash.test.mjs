import test from 'node:test';
import assert from 'node:assert/strict';
import {loadData} from '../../app/build.mjs';
import {canOpen, clashPlan, leadOf} from '../clash.js';

const data = loadData(), core = {...data.core, builds: data.builds, meta: data.meta}, LANES = ['baron', 'jungle', 'mid', 'dragon', 'support'];
const side = l => Object.fromEntries(LANES.map((k, i) => [k, l[i]]).filter(([, n]) => n));
/** Đội ta ghi đủ năm người theo thứ tự đường, tướng của mình nằm ở `lane`. */
const plan = (lane, us, them) => { const {[lane]: me, ...allies} = side(us); return clashPlan(core, {lane, me, allies, enemies: side(them)}); };
const US = ['Ornn', 'Vi', 'Orianna', 'Jinx', 'Lulu'], FOES = ['Garen', 'Lee Sin', 'Ahri', 'Ashe', 'Nami'], DIVE = ['Camille', "Kha'Zix", 'Zed', 'Samira', 'Pyke'], put = (lane, me, l = US) => l.map((n, i) => LANES[i] === lane ? me : n);

test('chưa biết địch, hoặc tướng không có trong Core, thì không kết luận gì', () => {
  assert.equal(plan('mid', put('mid', 'Ahri'), []), null);
  assert.equal(plan('mid', put('mid', 'Tướng lạ'), FOES), null);
  assert.equal(canOpen(core, 'Tướng lạ', 'mid'), false);
  assert.equal(leadOf(core, [['mid', 'Tướng lạ']]), null);
});

test('việc trong giao tranh theo bộ chiêu: người mở, người vào sau, người bảo vệ, người đứng xa', () => {
  assert.equal(plan('support', put('support', 'Leona'), FOES).job, 'open');
  assert.equal(plan('jungle', put('jungle', 'Volibear', ['Garen', 'Vi', 'Orianna', 'Jinx', 'Lulu']), FOES).job, 'open');
  assert.equal(plan('baron', put('baron', 'Darius'), FOES).job, 'enter');
  assert.equal(plan('support', put('support', 'Soraka'), FOES).job, 'guard');
  assert.equal(plan('dragon', US, FOES).job, 'shoot');
  assert.equal(plan('mid', put('mid', 'Lux'), FOES).job, 'cast');
});

test('đổi đội địch thì đổi việc: nhiều tướng áp sát thì ở lại giữ xạ thủ', () => {
  const p = plan('jungle', put('jungle', 'Volibear'), DIVE);
  assert.equal(p.job, 'stay');
  assert.equal(p.ward, 'Jinx');
  assert.ok(p.divers.length > 2);
  assert.equal(plan('support', put('support', 'Braum', ['Garen', 'Master Yi', 'Lux', 'Jinx', 'Lulu']), ['Camille', 'Nocturne', 'Fizz', 'Ashe', 'Nautilus']).job, 'guard', 'Braum không tự tới được đội hình địch');
});

test('mở giao tranh được là phải tự tới nơi hoặc khống chế từ rất xa, và không phải nguồn sát thương chính', () => {
  for (const [n, l] of [['Leona', 'support'], ['Malphite', 'baron'], ['Amumu', 'jungle'], ['Jarvan IV', 'jungle'], ['Volibear', 'jungle'], ['Poppy', 'baron']]) assert.ok(canOpen(core, n, l), n);
  for (const [n, l] of [['Darius', 'baron'], ['Garen', 'baron'], ['Jinx', 'dragon'], ['Lulu', 'support'], ['Sylas', 'mid'], ['Urgot', 'baron']]) assert.ok(!canOpen(core, n, l), n);
  assert.equal(leadOf(core, [['mid', 'Sylas'], ['dragon', 'Jinx']]), null);
  assert.deepEqual([leadOf(core, [['mid', 'Ahri'], ['support', 'Leona']])].map(x => x.who), ['Leona']);
});

test('người bắn từ xa không nhắm trước vào người có tường chặn đạn', () => {
  assert.notEqual(plan('mid', put('mid', 'Ahri'), ['Darius', 'Vi', 'Yasuo', 'Vayne', 'Braum']).target, 'Yasuo');
});

test('chỉ nói một tướng không có chiêu cơ động khi đúng là không có chiêu nào', () => {
  assert.ok(!plan('dragon', US, DIVE).why.includes('still'), 'chiêu 3 của Samira là chiêu lướt');
  assert.ok(plan('jungle', US, ['Garen', 'Lee Sin', 'Galio', 'Ashe', 'Nami']).why.includes('still'), 'Ashe không có chiêu nào để thoát');
});

const against = (me, mates, foes) => clashPlan(core, {lane: 'mid', me, allies: {baron: mates[0], jungle: mates[1], dragon: mates[2], support: mates[3]}, enemies: {baron: foes[0], jungle: foes[1], mid: foes[2], dragon: foes[3], support: foes[4]}});
const SOFT = ['Renekton', 'Lee Sin', 'Lux', 'Ashe', 'Soraka'];

test('chiêu cần địch đang bị hất tung thì không phải khống chế tự dùng được', () => {
  const alone = against('Yasuo', ['Garen', 'Master Yi', 'Jinx', 'Sona'], SOFT), helped = against('Yasuo', ['Malphite', 'Master Yi', 'Jinx', 'Sona'], SOFT);
  assert.equal(alone.pin.key, 'Q');
  assert.deepEqual(alone.air, {key: 'R', who: null, by: 'Q'});
  assert.deepEqual(helped.air, {key: 'R', who: 'Malphite', by: 'R'});
  assert.equal(against('Zed', ['Malphite', 'Master Yi', 'Jinx', 'Sona'], SOFT).air, null);
});

test('chiêu chặn lướt không chặn được dịch chuyển tức thời', () => {
  const foes = ['Poppy', 'Lee Sin', 'Lux', 'Ashe', 'Soraka'], ground = me => against(me, ['Ornn', 'Vi', 'Jinx', 'Lulu'], foes).spoil.some(x => x.kind === 'ground');
  assert.equal(ground('Katarina'), false);
  assert.equal(ground('Akali'), true);
});

test('chỉ nói địch không có mục tiêu mỏng khi cả đội địch không có ai mỏng', () => {
  const p = against('Kennen', ['Sion', 'Vi', 'Jinx', 'Senna'], ["Cho'Gath", 'Diana', 'Swain', 'Smolder', 'Galio']);
  assert.equal(p.thin, true);
  assert.equal(p.target, 'Smolder');
  assert.equal(against('Kennen', ['Sion', 'Vi', 'Jinx', 'Senna'], ['Malphite', 'Amumu', 'Galio', 'Ornn', 'Braum']).thin, false);
});
