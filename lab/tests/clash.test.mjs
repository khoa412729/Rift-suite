import test from 'node:test';
import assert from 'node:assert/strict';
import {loadData} from '../../app/build.mjs';
import {answerOf, canOpen, catchOf, clashPlan, fleeOf, goOf, leadOf, spoilOf, volleys} from '../clash.js';
import {trouble} from '../fight.js';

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
  for (const [n, l] of [['Leona', 'support'], ['Malphite', 'baron'], ['Amumu', 'jungle'], ['Jarvan IV', 'jungle'], ['Volibear', 'jungle'], ['Poppy', 'baron'], ['Lillia', 'jungle']]) assert.ok(canOpen(core, n, l), n);
  for (const [n, l] of [['Darius', 'baron'], ['Garen', 'baron'], ['Jinx', 'dragon'], ['Lulu', 'support'], ['Sylas', 'mid'], ['Urgot', 'baron']]) assert.ok(!canOpen(core, n, l), n);
  assert.equal(leadOf(core, [['mid', 'Sylas'], ['dragon', 'Jinx']]), null);
  assert.deepEqual([leadOf(core, [['mid', 'Ahri'], ['support', 'Leona']])].map(x => x.who), ['Leona']);
});

test('đánh gần mà sức đánh lâu trội hơn hẳn loạt chiêu đầu thì ở lại giao tranh, không phải hạ một người rồi rút', () => {
  const foes = ['Kennen', 'Kayn', 'Annie', 'Lucian', 'Swain'], of = (lane, me) => { const p = plan(lane, put(lane, me), foes); return p.burst ? 'burst' : p.lasts ? 'lasts' : null; };
  assert.deepEqual([of('jungle', 'Sylas'), of('mid', 'Akali'), of('mid', 'Zed'), of('jungle', "Kha'Zix")], ['lasts', 'burst', 'burst', 'burst']);
});

test('hạ xong một người rồi rút: biết còn ai mỏng để quay lại, và chiêu phải đứng vận không phải chiêu thoát', () => {
  const of = foes => plan('mid', put('mid', 'Akali'), foes);
  assert.equal(of(['Malphite', 'Sejuani', 'Lux', 'Jinx', 'Leona']).second !== null, true);
  assert.equal(of(['Malphite', 'Sejuani', 'Ornn', 'Jinx', 'Leona']).second, null);
  assert.equal(of(['Malphite', 'Sejuani', 'Twisted Fate', 'Ornn', 'Leona']).flee, null);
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

test('phải bắn trúng mới lướt tới được thì vẫn là chiêu để vào, nhưng không phải chiêu để thoát', () => {
  for (const [n, k] of [['Amumu', 'Q'], ['Leona', 'E'], ['Lee Sin', 'Q']]) { assert.equal(goOf(core, n).key, k, n); assert.notEqual(fleeOf(core, n), k, n); }
  assert.equal(fleeOf(core, 'Nautilus'), null, 'mỏ neo phải trúng địch hoặc địa hình');
  assert.equal(fleeOf(core, 'Akali'), 'E', 'lộn lùi ngay khi dùng, không cần trúng ai');
});

test('chạy nhanh gấp đôi thì cũng là cách tới mục tiêu: Rammus mở giao tranh bằng cú lăn', () => {
  assert.equal(goOf(core, 'Rammus').key, 'Q');
  assert.ok(canOpen(core, 'Rammus', 'jungle'));
});

test('dịch chuyển rồi tự về chỗ cũ thì không thoát được, cũng không phải chiêu để vào', () => {
  assert.equal(fleeOf(core, 'Zoe'), null);
  assert.equal(goOf(core, 'Zoe')?.key === 'R', false);
});

test('tường gió chỉ chặn đạn bay, không chặn cú lao bằng chính thân mình', () => {
  const pin = key => ({key, kind: 'push', shot: true, bolt: key === 'đạn'}), wall = p => spoilOf(core, [['mid', 'Yasuo']], null, p, null).some(x => x.kind === 'wall');
  assert.equal(wall(pin('đạn')), true); assert.equal(wall(pin('thân mình')), false);
  const locks = who => trouble(core, 'Yasuo', who).filter(x => x.group === 'lock'), blocks = who => answerOf(core, 'Yasuo', [['mid', who]], locks(who)).filter(a => a.key === 'W').flatMap(a => a.to.map(t => t.key));
  assert.deepEqual(blocks('Vi'), [], 'Vi lao tới bằng thân mình');
  assert.deepEqual(blocks('Morgana'), ['Q']);
});

test('đứng sau đồng đội tránh được chiêu dừng ở mục tiêu đầu tiên, kể cả chiêu chỉ dừng ở tướng', () => {
  const stops = (who, key) => catchOf(core, trouble(core, 'Jinx', who).filter(x => x.key === key))[0]?.stops;
  assert.equal(stops('Ashe', 'R'), true); assert.equal(stops('Blitzcrank', 'Q'), true);
  assert.equal(stops('Lux', 'Q'), false, 'Lux chiêu 1 xuyên qua mục tiêu đầu tiên'); assert.equal(stops('Sion', 'R'), false, 'cú lao trúng cả vùng');
});

test('chiêu phải bắn trúng mới lướt tới: tường chắn đạn và nội tại chặn lướt đều cản được', () => {
  const go = goOf(core, 'Akali'), by = foe => spoilOf(core, [['mid', foe]], null, null, go)[0];
  assert.equal(go.key, 'E');
  assert.deepEqual([by('Samira')?.kind, by('Samira')?.key], ['wall', 'W']);
  assert.deepEqual([by('Vex')?.kind, by('Vex')?.key], ['ground', 'P']);
  assert.equal(spoilOf(core, [['mid', 'Samira']], null, null, goOf(core, 'Vi'))[0], undefined, 'cú lao của Vi không phải đạn');
});

test('ưu tiên giữ người đánh xa thiếu chiêu thoát khi đội địch có thể lao tới tuyến sau', () => {
  const enemies = side(['Camille', 'Nocturne', 'Fizz', 'Ashe', 'Soraka']);
  const help = (me, strong = [], dragon = 'Jinx') => clashPlan(core, {me, lane: 'support',
    allies: {baron: 'Garen', jungle: 'Master Yi', mid: 'Lux', dragon}, enemies, strong});
  for (const me of ['Braum', 'Nautilus']) {
    const p = help(me);
    assert.ok(p.crowd);
    assert.equal(p.ward, 'Jinx', me);
    assert.equal(help(me, ['Lux']).ward, 'Lux', 'ưu tiên đồng đội đang mạnh do người chơi chỉ rõ');
    assert.notEqual(help(me, [], 'Ornn').ward, 'Ornn', 'không ưu tiên một vị trí cố định');
  }
  assert.equal(help('Nautilus').follow, 'Master Yi', 'người lao vào theo khác người cần được giữ');
  // Người đang mạnh mà tự lao vào địch thì chỉ người nhảy theo được mới giữ; người khác vào cùng, không bỏ người đứng sau.
  assert.equal(help('Braum', ['Master Yi']).ward, 'Master Yi'); assert.equal(help('Nautilus', ['Master Yi']).ward, 'Jinx');
});

test('khi bật chiêu tăng sức tấn công lâu dài vẫn phân biệt được đánh tiếp với dồn chiêu rồi rút', () => {
  const p = plan('baron', put('baron', 'Aatrox'), FOES);
  assert.equal(p.lasts, true);
  assert.equal(p.burst, false);
});

test('hạ kẻ vừa hạ gục đồng đội thì đồng đội hồi sinh: chỉ ra ai dễ hạ gục ai nhất trong trận này', () => {
  const of = (them, us = US) => plan('mid', put('mid', 'Akshan', us), them).avenge;
  assert.deepEqual(of(['Garen', 'Lee Sin', 'Zed', "Kai'Sa", 'Nami']), {key: 'W', who: 'Zed', mate: 'Jinx'});
  assert.equal(of(['Garen', "Kha'Zix", 'Annie', 'Ashe', 'Soraka']).who, "Kha'Zix");
  assert.ok(['Fiora', 'Rengar'].includes(of(['Fiora', 'Rengar', 'Annie', 'Ashe', 'Soraka']).who), 'Annie dồn sát thương mạnh hơn nhưng không tự tới được chỗ Jinx');
  assert.equal(of(['Ornn', 'Rammus', 'Annie', 'Braum', 'Soraka']).who, 'Annie', 'không ai tới được thì là người dồn sát thương mạnh nhất');
  assert.equal(plan('mid', put('mid', 'Ahri'), FOES).avenge, null);
  assert.equal(clashPlan(core, {me: 'Akshan', lane: 'mid', allies: {}, enemies: side(FOES)}).avenge, null, 'chưa có đồng đội thì chưa nói');
});

test('người đứng xa: chiêu nào của địch chặn mất chiêu lướt để thoát', () => {
  const of = (me, them) => plan('mid', put('mid', me), them).snare;
  assert.deepEqual(of('Akshan', ['Garen', 'Poppy', 'Ahri', 'Ashe', 'Nami']), {who: 'Poppy', key: 'W'});
  assert.deepEqual(of('Akshan', ['Garen', 'Lee Sin', 'Vex', 'Ashe', 'Nami']), {who: 'Vex', key: 'P'});
  assert.equal(of('Akshan', FOES), null);
  assert.equal(of('Lux', ['Garen', 'Poppy', 'Ahri', 'Ashe', 'Nami']), null, 'Lux không có chiêu lướt để bị chặn');
});

test('chiêu cuối khóa mục tiêu từ rất xa mà người đứng giữa chắn được: kết liễu ai, ai chắn', () => {
  const p = plan('mid', put('mid', 'Akshan'), ['Garen', 'Lee Sin', 'Annie', 'Ashe', 'Soraka']).snipe;
  assert.deepEqual([p.key, p.by], ['R', 'Garen']);
  assert.equal(plan('dragon', put('dragon', 'Caitlyn'), FOES).snipe.key, 'R');
  assert.equal(plan('dragon', US, FOES).snipe, null, 'chiêu cuối của Jinx không khóa mục tiêu');
});

test('hỗ trợ đỡ đòn: có chiêu khống chế thứ hai, chiêu tự giải khống chế và chiêu ngắt được đòn vận sức của địch', () => {
  const p = plan('support', put('support', 'Alistar'), ['Camille', "Kha'Zix", 'Zed', 'Samira', 'Pyke']);
  assert.equal(p.job, 'guard'); assert.equal(p.pin.key, 'Q'); assert.deepEqual(p.spare, {key: 'W', kind: 'push'});
  assert.notEqual(p.divers[0].who, 'Samira'); assert.deepEqual(p.halt, {who: 'Samira', key: 'R', by: 'W'}, 'Q đã dành cho người áp sát');
  assert.deepEqual(plan('support', put('support', 'Alistar'), ['Garen', 'Amumu', 'Ahri', 'Samira', 'Soraka']).halt?.by, 'Q', 'không ai khác áp sát thì dùng chiêu chắc nhất');
  assert.equal(plan('support', put('support', 'Alistar'), ['Sion', 'Lee Sin', 'Lux', 'Ashe', 'Soraka']).halt, null, 'cả hai chiêu đã dành cho Lee Sin, không hứa thêm cho Q của Sion');
  assert.equal(plan('support', put('support', 'Alistar'), FOES).halt, null);
});
test('tự giải khống chế: không kể hất tung, đẩy hay kéo vì đang ở trên không thì không giải được', () => {
  const p = plan('support', put('support', 'Alistar'), ['Malphite', 'Rammus', 'Lissandra', 'Ashe', 'Leona']), a = p.answers.find(x => x.kind === 'cleanse');
  assert.equal(a.key, 'R'); assert.ok(a.to.length); assert.ok(a.to.every(x => !['knockup', 'push', 'pull'].includes(x.kind)), JSON.stringify(a.to));
  assert.equal(plan('baron', put('baron', 'Garen'), ['Malphite', 'Rammus', 'Lissandra', 'Ashe', 'Leona']).answers.some(x => x.kind === 'cleanse'), false, 'chỉ xóa làm chậm');
});
test('không ai khác mở giao tranh được thì hỗ trợ đỡ đòn nhận việc đó, trừ khi đang yếu', () => {
  const us = ['Teemo', 'Kindred', 'Ziggs', 'Jinx', 'Alistar'], them = ['Garen', 'Lee Sin', 'Annie', 'Ashe', 'Soraka'], p = plan('support', us, them);
  assert.equal(p.job, 'open'); assert.equal(p.go.shove, true);
  const {support: me, ...allies} = side(us);
  assert.equal(clashPlan(core, {lane: 'support', me, allies, enemies: side(them), weak: true}).job, 'guard');
});

test('chiêu cuối đi xuyên tuyến trước và bắt người xa nhất: nêu ai đứng chắn không cản được, chiêu nào nối tiếp; cấm lướt vẫn cản được lượt lướt của nội tại', () => {
  const at = {me: 'Ambessa', lane: 'baron', allies: {jungle: 'Vi', mid: 'Orianna', dragon: 'Jinx', support: 'Lulu'}}, enemies = {baron: 'Garen', jungle: 'Lee Sin', mid: 'Annie', dragon: 'Ashe', support: 'Soraka'};
  assert.deepEqual(clashPlan(core, {...at, enemies}).pierce, {key: 'R', over: 'Garen', then: 'Q'});
  assert.equal(clashPlan(core, {...at, enemies: {baron: 'Teemo', jungle: 'Nidalee', mid: 'Ziggs', dragon: 'Ashe', support: 'Janna'}}).pierce.over, null);
  assert.ok(clashPlan(core, {...at, enemies: {...enemies, jungle: 'Poppy'}}).spoil.some(x => x.who === 'Poppy' && x.kind === 'ground'));
  assert.equal(clashPlan(core, {...at, me: 'Aatrox', enemies}).pierce, null);
});
test('một tướng địch đang mạnh thì chiêu tự chặn khống chế dành cho người đó trước', () => {
  const at = {me: 'Ambessa', lane: 'baron', allies: {jungle: 'Vi', mid: 'Orianna', dragon: 'Jinx', support: 'Lulu'}, enemies: {baron: 'Malphite', jungle: 'Rammus', mid: 'Lissandra', dragon: 'Ashe', support: 'Leona'}};
  assert.equal(clashPlan(core, {...at, strong: ['Rammus']}).answers.find(a => a.kind === 'guard').to[0].who, 'Rammus');
});
test('đang yếu thì không tướng đánh gần nào là người mở giao tranh', () => {
  const at = {lane: 'baron', allies: {jungle: 'Kindred', mid: 'Galio', dragon: 'Jinx', support: 'Lulu'}, enemies: {baron: 'Garen', jungle: 'Lee Sin', mid: 'Ahri', dragon: 'Jhin', support: 'Nami'}};
  for (const me of ['Ambessa', 'Aatrox', 'Malphite', 'Ornn', 'Alistar']) assert.notEqual(clashPlan(core, {...at, me, weak: true}).job, 'open', me);
});

const WRAP = put('jungle', 'Amumu'), BACK = ['Garen', 'Lee Sin', 'Annie', 'Ashe', 'Soraka'];
test('có đồng đội đánh gần thì có người theo; chỉ khi cả đội đánh xa mới là không ai theo kịp', () => {
  assert.equal(plan('jungle', WRAP, FOES).follow, 'Ornn');
  assert.equal(plan('jungle', ['Teemo', 'Amumu', 'Ziggs', 'Ashe', 'Janna'], FOES).follow, null);
});
test('chiêu chặn được cú lao tới: chiêu phải đủ điều kiện mới khống chế thì không tính', () => {
  assert.notEqual(plan('jungle', WRAP, ['Garen', 'Lee Sin', 'Ahri', 'Ashe', 'Morgana']).cut?.who, 'Morgana');
  assert.equal(plan('jungle', WRAP, ['Garen', 'Lee Sin', 'Ahri', 'Ashe', 'Janna']).cut.who, 'Janna');
});
test('chiêu cuối khống chế cả nhóm quanh mình: nêu thêm người nên trúng', () => {
  const p = plan('jungle', WRAP, BACK); assert.equal(p.ring.key, 'R'); assert.ok(['Annie', 'Ashe', 'Soraka'].includes(p.ring.who) && p.ring.who !== p.target);
  assert.equal(plan('baron', put('baron', 'Aatrox'), BACK).ring, null);
});
test('chiêu khống chế có hai lượt: người mở giao tranh còn lượt sau để bắt lại hoặc để ngắt chiêu cuối', () => {
  assert.equal(plan('jungle', WRAP, BACK).go.again, true); assert.equal(plan('baron', put('baron', 'Malphite'), BACK).go.again, undefined);
  assert.deepEqual(plan('jungle', WRAP, ['Garen', 'Lee Sin', 'Katarina', 'Ashe', 'Soraka']).halt, {who: 'Katarina', key: 'R', by: 'Q'});
  assert.equal(plan('baron', put('baron', 'Malphite'), ['Garen', 'Lee Sin', 'Katarina', 'Ashe', 'Soraka']).halt, null);
});
test('khống chế tích sẵn trong giao tranh: chiêu cuối mang theo cho cả nhóm, có người lao vào thì để dành cho người đó, ngắt được chiêu phải đứng vận', () => {
  const us = {baron: 'Ornn', jungle: 'Vi', dragon: 'Jinx', support: 'Lulu'}, plan = enemies => clashPlan(core, {me: 'Annie', lane: 'mid', allies: us, enemies});
  const soft = plan({baron: 'Garen', jungle: 'Lee Sin', mid: 'Orianna', dragon: 'Ashe', support: 'Soraka'});
  assert.deepEqual([soft.pin.key, soft.pin.kind, soft.load.sure, soft.load.ult], ['R', 'stun', 'Q', 'R']); assert.equal(soft.ring.key, 'R'); assert.notEqual(soft.ring.who, soft.target); assert.ok(['Orianna', 'Ashe', 'Soraka'].includes(soft.ring.who), soft.ring.who);
  assert.equal(soft.load.flash, true, 'không có chiêu lướt, mang Tốc Biến, mục tiêu không có chiêu thoát');
  assert.equal(plan({baron: 'Garen', jungle: 'Lee Sin', mid: 'Ahri', dragon: 'Ezreal', support: 'Rakan'}).load.flash, false, 'mục tiêu nào cũng còn chiêu thoát');
  const kat = plan({baron: 'Garen', jungle: 'Lee Sin', mid: 'Katarina', dragon: 'Ashe', support: 'Soraka'}); assert.deepEqual([kat.halt.who, kat.halt.key], ['Katarina', 'R']);
  assert.equal(plan({baron: 'Garen', jungle: 'Lee Sin', mid: 'Yasuo', dragon: 'Ashe', support: 'Soraka'}).spoil.some(x => x.kind === 'wall'), false, 'tường gió không cản được R');
  assert.equal(clashPlan(core, {me: 'Ahri', lane: 'mid', allies: us, enemies: {mid: 'Annie'}}).load, null);
});

test('chiêu cuối khống chế từ rất xa chỉ có một việc: ngắt, giữ cho người áp sát, hoặc mở giao tranh', () => {
  const at = (foes, us = US) => plan('dragon', put('dragon', 'Ashe', us), foes), soft = ['Garen', 'Lee Sin', 'Veigar', 'Jhin', 'Soraka'];
  const open = at(soft); assert.equal(open.volley.key, 'R'); assert.equal(open.volley.by, 'Garen'); assert.equal(open.halt, null);
  assert.equal(at(DIVE).volley, null, 'nhiều người áp sát thì giữ lại'); assert.equal(at(soft, ['Ornn', 'Vi', 'Ahri', 'Jinx', 'Pyke']).volley, null, 'không ai bảo vệ mình thì giữ lại');
  const cat = at(['Garen', 'Lee Sin', 'Katarina', "Kai'Sa", 'Nami']); assert.deepEqual([cat.halt.who, cat.halt.key, cat.halt.by, cat.volley], ['Katarina', 'R', 'R', null]);
  assert.equal(at(['Garen', 'Lee Sin', 'Veigar', 'Miss Fortune', 'Soraka']).halt.who, 'Miss Fortune');
  assert.equal(at(['Dr. Mundo', 'Sion', 'Galio', "Cho'Gath", 'Braum']).volley, null, 'địch không có mục tiêu mỏng');
  assert.equal(plan('dragon', put('dragon', 'Jinx'), soft).volley, null, 'chiêu cuối không khống chế');
});
test('đòn đánh nào cũng làm chậm: vừa lùi vừa bắn được trước ai', () => {
  const at = foes => plan('dragon', put('dragon', 'Ashe'), foes).chill;
  assert.deepEqual(at(['Nasus', 'Dr. Mundo', 'Galio', "Kog'Maw", 'Braum']).slice(0, 2).sort(), ['Dr. Mundo', 'Nasus']); assert.deepEqual(at(DIVE), []);
  assert.deepEqual(at(['Garen', 'Olaf', 'Ahri', 'Jhin', 'Soraka']), [], 'chiêu của họ xóa hoặc miễn làm chậm, hoặc tăng tốc chạy tới');
  assert.deepEqual(plan('dragon', put('dragon', 'Jinx'), ['Nasus', 'Dr. Mundo', 'Galio', "Kog'Maw", 'Braum']).chill, []);
});
test('chiêu phản đạn bay tới cũng làm hỏng khống chế là đạn bay', () => {
  const p = plan('dragon', put('dragon', 'Ashe'), ['Garen', 'Lee Sin', 'Mel', "Kai'Sa", 'Nami']); assert.ok(p.spoil.some(x => x.who === 'Mel' && x.key === 'W' && x.kind === 'mirror'));
});
test('ngắt bằng đạn bay: người bị ngắt có chiêu chắn đạn thì phải chờ chiêu đó', () => {
  const at = foes => plan('dragon', put('dragon', 'Ashe'), foes).halt;
  assert.deepEqual([at(['Garen', 'Lee Sin', 'Ahri', 'Samira', 'Nami']).who, at(['Garen', 'Lee Sin', 'Ahri', 'Samira', 'Nami']).wall], ['Samira', 'W']); assert.equal(at(['Garen', 'Lee Sin', 'Katarina', "Kai'Sa", 'Nami']).wall, null);
});

test('đứng vận chiêu chính trong giao tranh: chờ ai dùng chiêu ngắt trước, và chiêu cuối khống chế cả nhóm có một việc', () => {
  const at = foes => plan('mid', put('mid', 'Aurelion Sol'), foes), still = ['Garen', 'Lee Sin', 'Orianna', 'Ashe', 'Soraka'];
  const p = at(still); assert.deepEqual([p.stream.key, p.stream.lure], ['Q', 'E']); assert.equal(p.halt, null); assert.equal(p.bomb.on.length, 2); assert.ok(p.bomb.on.includes(p.target)); assert.equal(p.bomb.dive, false);
  const c = at(['Malphite', 'Rammus', 'Lissandra', 'Ashe', 'Leona']).stream.cut; assert.ok(['Malphite', 'Rammus', 'Lissandra', 'Ashe', 'Leona'].includes(c.who)); assert.ok(c.kind !== 'root');
  const d = at(DIVE); assert.equal(d.bomb.dive, true); assert.ok(d.bomb.on.every(n => d.divers.some(x => x.who === n)));
  const k = at(['Garen', 'Lee Sin', 'Katarina', "Kai'Sa", 'Nami']); assert.deepEqual([k.halt.who, k.halt.by, k.bomb], ['Katarina', 'R', null]);
  assert.equal(plan('mid', put('mid', 'Ahri'), still).stream, null); assert.equal(plan('mid', put('mid', 'Ahri'), still).bomb, null);
});
test('chiêu lướt hồi lại khi hạ gục, chiêu cuối tạo vùng để giao tranh', () => {
  const at = foes => plan('mid', put('mid', 'Aurora'), foes), p = at(['Garen', 'Lee Sin', 'Orianna', 'Ashe', 'Soraka']);
  assert.equal(p.renew, 'W'); assert.deepEqual([p.bomb.key, p.bomb.kind, p.bomb.zone, p.bomb.dive], ['R', null, true, false]); assert.ok(p.bomb.on.includes(p.target) && p.bomb.on.length === 2);
  const d = at(DIVE).bomb; assert.deepEqual([d.zone, d.dive], [true, true]);
  assert.equal(plan('mid', put('mid', 'Ahri'), ['Garen', 'Lee Sin', 'Orianna', 'Ashe', 'Soraka']).renew, null); assert.equal(goOf(core, 'Caitlyn'), null, 'bật lùi không phải áp sát');
});
test('chiêu cuối làm cả nhóm ngưng đọng: mỗi trận đúng một việc', () => {
  const at = foes => clashPlan(core, {me: 'Bard', lane: 'support', allies: {baron: 'Ornn', jungle: 'Vi', mid: 'Orianna', dragon: 'Jinx'}, enemies: {baron: 'Garen', jungle: 'Lee Sin', mid: 'Annie', dragon: 'Ashe', support: 'Soraka', ...foes}}).freeze;
  const calm = at({}); assert.deepEqual([calm.halt, calm.dive, calm.on.slice().sort()], [null, false, ['Annie', 'Ashe']]);
  const cut = at({mid: 'Katarina'}); assert.deepEqual([cut.halt.who, cut.halt.key], ['Katarina', 'R']);
  const dive = at({baron: 'Camille', jungle: 'Zed', mid: 'Fizz'}); assert.ok(dive.dive && dive.on.length === 2 && !dive.halt);
  assert.equal(clashPlan(core, {me: 'Lulu', lane: 'support', allies: {baron: 'Ornn', dragon: 'Jinx'}, enemies: {baron: 'Garen', mid: 'Annie'}}).freeze, null);
});

const LIMP = ['Garen', 'Lee Sin', 'Annie', 'Ashe', 'Soraka'], ALONE = ['Teemo', 'Kindred', 'Ziggs', 'Jinx', 'Blitzcrank'], hooker = (them, us = put('support', 'Blitzcrank')) => plan('support', us, them);
test('chiêu móc tầm xa mở được giao tranh khi không ai trong đội mở tốt hơn', () => {
  const p = hooker(LIMP, ALONE); assert.equal(p.job, 'open'); assert.equal(p.reel.key, 'Q'); assert.ok(['Annie', 'Ashe', 'Soraka'].includes(p.target), p.target); assert.equal(p.go, null, 'chạy nhanh rồi bị chậm thì không phải cách áp sát');
  assert.equal(hooker(LIMP).job, 'guard', 'đã có Ornn và Vi'); assert.equal(hooker(['Ornn', 'Sion', 'Galio', 'Jinx', 'Braum'], ALONE).target, 'Jinx');
  assert.equal(canOpen(core, 'Blitzcrank', 'support'), true); assert.equal(leadOf(core, [['support', 'Blitzcrank']]).key, 'Q');
});
test('mỗi chiêu của người có móc một việc: người áp sát thứ hai, chiêu phải ngắt, hay người còn chiêu thoát', () => {
  const two = hooker(['Tryndamere', "Kha'Zix", 'Zed', 'Draven', 'Pyke']); assert.deepEqual([two.pin.key, two.spare], ['E', {key: 'R', kind: 'silence'}]); assert.equal(two.hush, null, 'chiêu cuối đã dành cho người áp sát thứ hai');
  const far = hooker(['Garen', 'Lee Sin', 'Ahri', 'Miss Fortune', 'Nami']); assert.deepEqual([far.halt.who, far.halt.by], ['Miss Fortune', 'Q'], 'chiêu ở xa chỉ có móc với tới');
  const near = hooker(['Garen', 'Lee Sin', 'Katarina', 'Ashe', 'Soraka'], ALONE); assert.deepEqual([near.halt.who, near.halt.by, near.hush], ['Katarina', 'R', null], 'móc và hất tung để mở giao tranh, chiêu cuối để ngắt');
  const slip = hooker(['Garen', 'Lee Sin', 'Annie', 'Ezreal', 'Soraka'], ALONE); assert.deepEqual(slip.hush, {key: 'R', who: 'Ezreal', flee: 'E'});
});
test('chiêu móc bị tường chắn đạn hay lá chắn cản, và ai không nên kéo về', () => {
  const at = l => hooker(l).reel; assert.ok(at(['Garen', 'Lee Sin', 'Yasuo', 'Ashe', 'Nami']).spoil.some(x => x.who === 'Yasuo' && x.kind === 'wall')); assert.ok(at(['Garen', 'Lee Sin', 'Ahri', 'Ashe', 'Morgana']).spoil.some(x => x.who === 'Morgana' && x.kind === 'shield'));
  assert.equal(at(['Malphite', 'Lee Sin', 'Ahri', 'Ashe', 'Nami']).lure.who, 'Malphite'); assert.equal(at(FOES).lure, null); assert.equal(hooker(FOES, put('support', 'Thresh')).reel, null, 'Thresh bay tới địch, cách đánh cũ vẫn đúng');
});
test('người không nên kéo về thì không bao giờ là mục tiêu của chiêu móc, kể cả khi đó là người mỏng duy nhất; không còn ai đáng kéo thì ở lại bảo vệ đồng đội', () => {
  const p = hooker(['Garen', 'Lee Sin', 'Kennen', 'Dr. Mundo', 'Yuumi']);
  assert.ok(p.reel.lures.some(x => x.who === 'Kennen')); assert.notEqual(p.target, 'Kennen'); assert.notEqual(p.job, 'open');
  // Cả đội địch đều không nên kéo thì vẫn phải có một mục tiêu để nói.
  assert.ok(hooker(['Kennen']).target);
});
test('khống chế phải mồi trước: chiêu giữ sẵn mang theo chiêu mồi, đẩy lùi thì không cần mồi', () => {
  const p = plan('mid', put('mid', 'Brand'), DIVE); assert.deepEqual([p.pin.key, p.pin.prime, p.pin.kind], ['Q', 'E', 'stun']);
  const s = plan('mid', put('mid', 'Syndra'), DIVE); assert.deepEqual([s.pin.key, s.pin.prime, s.pin.soft], ['E', 'Q', 'push']);
  assert.equal(plan('mid', put('mid', 'Annie'), DIVE).pin.prime, undefined);
});
test('chiêu cuối nảy giữa những người đứng gần nhau: dùng lên ai khi ai đứng cạnh', () => {
  const two = plan('mid', put('mid', 'Brand', ['Garen', 'Lee Sin', 'Orianna', 'Jinx', 'Soraka']), DIVE); assert.deepEqual([two.bomb.bounce, two.bomb.dive, two.bomb.on.length], [true, true, 2]);
  const thin = plan('mid', put('mid', 'Brand', ['Garen', 'Lee Sin', 'Orianna', 'Jinx', 'Soraka']), ['Garen', 'Lee Sin', 'Orianna', 'Ashe', 'Soraka']); assert.deepEqual([thin.bomb.bounce, thin.bomb.dive], [true, false]); assert.equal(thin.bomb.on[0], thin.target); assert.equal(thin.bomb.by, null);
  // Đồng đội giữ cả nhóm tại chỗ thì đó là lúc nảy được nhiều nhất.
  const held = plan('mid', put('mid', 'Brand', ['Garen', 'Amumu', 'Orianna', 'Jinx', 'Soraka']), ['Garen', 'Lee Sin', 'Orianna', 'Ashe', 'Soraka']); assert.deepEqual(held.bomb.by, {who: 'Amumu', key: 'R'});
  const walls = plan('mid', put('mid', 'Brand', ['Garen', 'Lee Sin', 'Orianna', 'Jinx', 'Soraka']), ['Ornn', 'Amumu', 'Galio', 'Sion', 'Leona']); assert.equal(walls.thin, false); assert.equal(walls.bomb.on.length, 2); assert.equal(plan('mid', put('mid', 'Brand'), ['Garen']).bomb, null, 'mới biết một người thì chưa nói ai đứng cạnh');
});
test('sát thương theo máu tối đa: tướng đỡ đòn cũng là mục tiêu tốt', () => {
  const TANKS = ['Ornn', 'Amumu', 'Galio', 'Sion', 'Leona']; assert.equal(plan('mid', put('mid', 'Brand'), TANKS).melts, 'P'); assert.equal(plan('dragon', put('dragon', 'Vayne'), TANKS).melts, 'W'); assert.equal(plan('mid', put('mid', 'Annie'), TANKS).melts, null);
});
test('tường chắn đạn: nói đủ các chiêu của mình bị chặn', () => {
  const bars = (me, foe) => plan('mid', put('mid', me), ['Garen', 'Lee Sin', foe, 'Ashe', 'Nami']).bolts; assert.deepEqual(bars('Brand', 'Yasuo'), ['Q', 'R']); assert.deepEqual(bars('Annie', 'Yasuo'), ['Q']);
});
test('người dồn chiêu từ xa có khống chế cứng thì giữ nó để ngắt chiêu cuối phải đứng vận; khi đó chiêu mồi cũng phải giữ, chiêu cuối nảy dùng chiêu mồi còn lại', () => {
  const at = them => plan('mid', put('mid', 'Brand'), them), k = at(['Garen', 'Lee Sin', 'Katarina', 'Ashe', 'Nami']), m = at(['Garen', 'Lee Sin', 'Ahri', 'Miss Fortune', 'Nami']);
  assert.deepEqual([k.halt.who, k.halt.key, k.halt.by], ['Katarina', 'R', 'Q']); assert.deepEqual([m.halt.who, m.halt.by], ['Miss Fortune', 'Q']);
  assert.equal(at(['Garen', 'Lee Sin', 'Ahri', 'Ashe', 'Nami']).halt ?? null, null); assert.equal(k.bomb.prime, 'W');
  // Hai người áp sát thì khống chế dành cho họ, trừ khi chính một trong hai người đó đứng vận.
  assert.notEqual(at(['Camille', "Kha'Zix", 'Zed', 'Miss Fortune', 'Nami']).halt?.who, 'Miss Fortune');
});
test('chiêu chắn đạn có đúng một việc trong giao tranh, và mọi phần đọc cùng một kết luận', () => {
  const p = plan('support', put('support', 'Braum'), ['Garen', 'Lee Sin', 'Ahri', 'Jhin', 'Soraka']);
  assert.deepEqual([p.parry.key, p.parry.who, p.parry.vs, p.parry.stream], ['E', 'Jhin', 'R', true]);
  const open = plan('support', ['Teemo', 'Kindred', 'Orianna', 'Jinx', 'Braum'], ['Garen', 'Lee Sin', 'Annie', 'Ashe', 'Soraka']);
  assert.deepEqual(open.answers.filter(a => a.key === 'E').map(a => a.to.map(x => [x.who, x.key])), [[[open.parry.who, open.parry.vs]]]);
  assert.equal(plan('support', put('support', 'Leona'), FOES).parry, null);
});
test('chiêu lao tới đồng đội kèm giáp là chiêu cứu người, không phải chiêu để áp sát địch', () => {
  const p = plan('support', put('support', 'Braum'), DIVE);
  assert.equal(p.jump.key, 'W'); assert.equal(p.go, null); assert.equal(plan('support', put('support', 'Lulu'), DIVE).jump, null);
  // Khống chế chính giữ cho người áp sát thứ nhất, hoặc để ngắt ai, thì chiêu nhảy dành cho người còn lại.
  assert.equal(p.jump.who, p.divers.find(d => d.who !== (p.halt?.who ?? p.divers[0].who)).who); assert.equal(p.jump.apart, true);
});
test('không có chiêu áp sát mà chiêu cuối khống chế bay xa: mở giao tranh từ xa, không phải đi bộ tới gần', () => {
  const p = plan('support', ['Teemo', 'Kindred', 'Orianna', 'Jinx', 'Braum'], ['Garen', 'Rammus', 'Annie', 'Ashe', 'Soraka']);
  assert.equal(p.job, 'open'); assert.equal(p.afar, true); assert.equal(p.near, false, 'hai người đứng trước không cản được chiêu đi xuyên'); assert.equal(p.cut, null, 'không phải đi đường nào nên không ai chặn giữa đường');
  assert.equal(plan('support', put('support', 'Leona', ['Teemo', 'Kindred', 'Orianna', 'Jinx', 'Leona']), FOES).afar, false, 'Leona có chiêu lướt để áp sát');
});
test('khống chế chính là chiêu cuối vẫn dùng để ngắt chiêu cuối phải đứng vận, trừ khi có người áp sát nguy hiểm hơn', () => {
  const at = l => plan('support', put('support', 'Braum'), l).halt, k = at(['Garen', 'Lee Sin', 'Katarina', "Kai'Sa", 'Nami']);
  assert.deepEqual([k.who, k.key, k.by], ['Katarina', 'R', 'R']); assert.equal(at(['Garen', 'Nunu & Willump', 'Ahri', "Kai'Sa", 'Nami']).by, 'R');
  // Fiddlesticks vận chiêu cuối ở chỗ khuất, lộ diện là đã vận xong: không giữ chiêu cuối của mình để ngắt được.
  assert.equal(at(['Garen', 'Fiddlesticks', 'Ahri', "Kai'Sa", 'Nami']), null);
  assert.equal(at(['Camille', "Kha'Zix", 'Zed', 'Miss Fortune', 'Nami']), null);
});
test('tích đủ đòn mới choáng: đặt đòn đầu lên ai, xong thì chuyển sang ai', () => {
  const p = plan('support', put('support', 'Braum'), ['Garen', 'Lee Sin', 'Ahri', 'Jhin', 'Soraka']);
  assert.deepEqual([p.tally.key, p.tally.hits, p.tally.kind], ['Q', 4, 'stun']); assert.ok(p.tally.on && p.tally.next && p.tally.on !== p.tally.next); assert.equal(plan('support', put('support', 'Leona'), FOES).tally, null);
});
test('chiêu đã có khống chế để ngắt thì khiên chắn đạn dành cho chiêu khác; đồng đội chờ địch bị hất tung thì nêu tên', () => {
  const p = plan('support', put('support', 'Braum'), ['Garen', 'Lee Sin', 'Katarina', "Kai'Sa", 'Nami']);
  assert.equal(p.halt.who, 'Katarina'); assert.notEqual(p.parry.who, 'Katarina'); assert.equal(p.lift, null);
  assert.equal(plan('support', ['Ornn', 'Vi', 'Yasuo', 'Jinx', 'Braum'], FOES).lift, 'Yasuo');
});
test('xạ thủ có bẫy: bẫy dưới chân khi nhiều người áp sát; chiêu cuối phải đứng ngắm; quá nửa địch là tướng đỡ đòn', () => {
  const us = put('dragon', 'Caitlyn');
  assert.deepEqual(plan('dragon', us, ['Garen', "Kha'Zix", 'Zed', 'Jhin', 'Soraka']).lay, {key: 'W', kind: 'root'}); assert.equal(plan('dragon', us, ['Garen', 'Nunu', 'Orianna', 'Jhin', 'Soraka']).lay, null);
  assert.equal(plan('dragon', put('dragon', 'Jinx'), ['Garen', "Kha'Zix", 'Zed', 'Jhin', 'Soraka']).lay, null);
  assert.equal(plan('dragon', us, FOES).snipe.still, true);
  assert.equal(plan('dragon', us, ['Ornn', 'Rammus', 'Galio', 'Jhin', 'Braum']).many, true); assert.equal(plan('dragon', us, FOES).many, false);
});
test('chiêu cuối nhốt một người: dành cho mục tiêu nên không dặn dùng để né, và không phải đợi mục tiêu hết chiêu thoát', () => {
  const p = plan('baron', put('baron', 'Camille'), ['Garen', 'Lee Sin', 'Ahri', "Kai'Sa", 'Nami']);
  assert.deepEqual(p.cage, {key: 'R', slip: 'E', loose: true, hook: true, alone: true, over: null}); assert.equal(p.flee, null); assert.ok(!p.answers.some(a => a.kind === 'gone' && a.key === 'R')); assert.equal(p.go.anchor, true);
  const q = plan('baron', put('baron', 'Camille'), FOES); assert.equal(q.cage.slip, null);
  assert.equal(plan('baron', put('baron', 'Camille'), ['Malphite', 'Lee Sin', 'Ahri', 'Ashe', 'Nami']).cage.over, 'Malphite', 'nhảy vào đúng lúc chiêu cuối của Malphite thì né được luôn');
  const j = plan('baron', put('baron', 'Jax'), ['Garen', 'Lee Sin', 'Ahri', "Kai'Sa", 'Nami']); assert.equal(j.cage, null); assert.equal(j.go.anchor, undefined);
});
test('câm lặng trước khống chế: không phải đợi mục tiêu hết chiêu thoát, trừ khi địch có lá chắn chặn được', () => {
  const cho = (...foes) => plan('baron', put('baron', "Cho'Gath"), foes), p = cho('Garen', 'Lee Sin', 'Ahri', "Kai'Sa", 'Nami');
  assert.deepEqual(p.mute, {key: 'W', slip: 'E'}); assert.equal(p.flee, null);
  const q = cho('Garen', 'Lee Sin', 'Ahri', "Kai'Sa", 'Morgana'); assert.equal(q.mute, null); assert.equal(q.flee, 'E');
});
test('chiêu cuối chỉ để kết liễu: đợi người giữ mạng cho địch trước, và người đánh xa phải tránh khi thấp máu', () => {
  const cho = (...foes) => plan('baron', put('baron', "Cho'Gath"), foes).reap;
  assert.equal(cho('Garen', 'Lee Sin', 'Ahri', 'Ashe', 'Nami').stop, null); assert.deepEqual(cho('Garen', 'Lee Sin', 'Ahri', 'Ashe', 'Zilean').stop, {who: 'Zilean', key: 'R', others: false}); assert.equal(cho('Shen', 'Lee Sin', 'Ahri', 'Ashe', 'Nami').stop.others, true);
  assert.equal(plan('dragon', put('dragon', 'Jinx'), ["Cho'Gath", 'Lee Sin', 'Ahri', 'Ashe', 'Nami']).doom, "Cho'Gath"); assert.deepEqual((p => [p.doom, p.sweep])(plan('dragon', put('dragon', 'Jinx'), ['Garen', 'Evelynn', 'Ahri', 'Ashe', 'Nami'])), ['Garen', false]); assert.deepEqual((p => [p.doom, p.sweep])(plan('dragon', put('dragon', 'Jinx'), ['Camille', 'Evelynn', 'Ahri', 'Ashe', 'Nami'])), ['Evelynn', true]); assert.equal(plan('dragon', put('dragon', 'Jinx'), ['Camille', 'Lee Sin', 'Ahri', 'Ashe', 'Nami']).doom, null);
});
test('người đánh gần còn khống chế thứ hai thì giữ lại để ngắt chiêu cuối phải đứng vận', () => {
  const halt = mid => plan('baron', put('baron', "Cho'Gath"), ['Garen', 'Lee Sin', mid, 'Ashe', 'Nami']).halt;
  assert.deepEqual(halt('Katarina'), {who: 'Katarina', key: 'R', by: 'W'}); assert.equal(halt('Ahri'), null);
  // Chiêu kéo cũng ngắt được. Đó là khống chế duy nhất nên khi đã giữ thì không còn để mở loạt chiêu (`held`).
  const axe = mid => plan('baron', put('baron', 'Darius'), ['Garen', 'Lee Sin', mid, 'Ashe', 'Nami']);
  assert.deepEqual(axe('Katarina').halt, {who: 'Katarina', key: 'R', by: 'E'}); assert.equal(axe('Katarina').held, true); assert.equal(axe('Ahri').held, false); assert.equal(axe('Ahri').halt, null);
  // Q của Aatrox là chiêu gây sát thương chính: không giữ lại chỉ để ngắt.
  assert.equal(plan('baron', put('baron', 'Aatrox'), ['Garen', 'Lee Sin', 'Katarina', 'Ashe', 'Nami']).halt, null);
});
test('chiêu cuối tích nhiều lượt bắn: nêu người dễ chắn nhất và chiêu phản lại đạn', () => {
  assert.deepEqual(Object.keys(core.champions).filter(n => volleys(core, n)), ['Corki']);
  const of = (...foes) => plan('dragon', put('dragon', 'Corki'), foes).salvo;
  assert.deepEqual(of('Garen', 'Lee Sin', 'Veigar', 'Jhin', 'Soraka'), {key: 'R', by: 'Garen', mirror: null}); assert.deepEqual(of('Garen', 'Lee Sin', 'Mel', 'Jhin', 'Soraka').mirror, {who: 'Mel', key: 'W'});
  assert.equal(plan('dragon', put('dragon', 'Jinx'), ['Garen', 'Lee Sin', 'Veigar', 'Jhin', 'Soraka']).salvo, null);
});
test('chiêu giảm giáp hoặc kháng phép của người đánh xa', () => {
  const of = me => plan('dragon', put('dragon', me), ['Garen', 'Lee Sin', 'Veigar', 'Jhin', 'Soraka']).soften;
  assert.deepEqual(of('Corki'), {key: 'E', armor: true, magic: true}); assert.equal(of('Ashe'), null);
});
test('chiêu cuối chỉ nổ quanh mình: nối sau đồng đội khống chế cả nhóm, không có thì chờ hai địch đứng gần', () => {
  const moon = (baron, jungle, dragon, support) => plan('mid', [baron, jungle, 'Diana', dragon, support], ['Garen', 'Lee Sin', 'Annie', 'Ashe', 'Soraka']);
  const plain = moon('Garen', 'Master Yi', 'Ezreal', 'Soraka'), held = moon('Malphite', 'Master Yi', 'Ezreal', 'Soraka');
  assert.deepEqual([plain.nova.key, plain.nova.spur, plain.nova.on.length, plain.nova.by, plain.go.prime], ['R', 'E', 2, null, 'Q']); assert.deepEqual(held.nova.by, {who: 'Malphite', key: 'R'});
});
test('chiêu cuối hồi theo máu đã mất: nêu người kết liễu được mình và người đánh theo máu tối đa; làm chậm thay cho khống chế cứng', () => {
  const tough = foes => plan('baron', put('baron', 'Dr. Mundo'), foes), p = tough(['Garen', 'Lee Sin', 'Ahri', 'Vayne', 'Nami']);
  assert.deepEqual([p.surge.key, p.surge.brace, p.surge.ends.who, p.surge.gnaw.who, p.pin.kind], ['R', 'W', 'Garen', 'Vayne', 'slow']);
  const calm = tough(['Teemo', 'Lee Sin', 'Ahri', 'Ashe', 'Morgana']); assert.equal(calm.surge.ends, null); assert.ok(!calm.spoil.some(x => x.kind === 'shield'));
  assert.ok(tough(['Teemo', 'Lee Sin', 'Yasuo', 'Ashe', 'Nami']).spoil.some(x => x.kind === 'wall' && x.who === 'Yasuo')); assert.equal(plan('baron', put('baron', 'Garen'), ['Teemo', 'Lee Sin', 'Ahri', 'Ashe', 'Nami']).surge, null);
});
test('khống chế mà nội tại chặn được thì không còn nằm trong danh sách phải chờ', () => {
  const at = weak => clashPlan(core, {me: 'Dr. Mundo', lane: 'baron', allies: {jungle: 'Vi', mid: 'Orianna', dragon: 'Jinx', support: 'Lulu'}, enemies: {baron: 'Malphite', jungle: 'Rammus', mid: 'Lissandra', dragon: 'Ashe', support: 'Leona'}, weak}), p = at(false);
  assert.ok(p.soak); assert.equal(p.wait.length, 1); assert.ok(!p.wait.some(x => x.who === p.soak.who)); assert.deepEqual([at(true).soak, at(true).wait.length], [null, 2]);
});
test('xạ thủ có chiêu đẩy lùi: giữ cho người áp sát hoặc để ngắt chiêu cuối, chiêu cuối cả hàng nối sau đồng đội', () => {
  const of = (foes, us = put('dragon', 'Draven')) => plan('dragon', us, foes), cat = of(['Garen', 'Lee Sin', 'Katarina', 'Ashe', 'Nami']);
  assert.deepEqual(cat.halt, {who: 'Katarina', key: 'R', by: 'E'}); assert.equal(of(['Garen', 'Lee Sin', 'Ahri', 'Miss Fortune', 'Nami']).halt, null, 'người áp sát là người khác nên không giữ để ngắt');
  const alone = ['Shen', 'Vi', 'Orianna', 'Draven', 'Thresh'], calm = of(['Garen', 'Amumu', 'Veigar', 'Jhin', 'Soraka'], alone); assert.equal(calm.lance.key, 'R'); assert.ok(calm.lance.by || calm.lance.on);
  assert.deepEqual(of(['Garen', 'Lee Sin', 'Mel', 'Jhin', 'Soraka']).lance.mirror, {who: 'Mel', key: 'W'}); assert.equal(of(['Garen', 'Lee Sin', 'Veigar', 'Jhin', 'Soraka'], put('dragon', 'Jinx')).lance, null);
});

test('vùng khống chế phải đặt trước không dùng để ngắt, chặn hay mở giao tranh, chiêu quay về không tốn để né', () => {
  const of = (foes, us = put('mid', 'Ekko')) => plan('mid', us, foes), p = of(['Garen', 'Lee Sin', 'Katarina', "Kai'Sa", 'Nami']);
  assert.equal(p.pin.zone.go, 'E'); assert.equal(p.halt, null); assert.ok(!p.answers.some(a => a.key === 'R'));
  for (const foes of [FOES, DIVE]) assert.ok(!['open', 'stay', 'guard'].includes(of(foes, ['Teemo', 'Graves', 'Ekko', 'Jinx', 'Soraka']).job));
  assert.equal(canOpen(core, 'Ekko', 'mid'), false); assert.equal(catchOf(core, trouble(core, 'Jinx', 'Ekko')).find(x => x.key === 'W').zone, 'step');
  // Rút trước người kết liễu, không có thì trước khống chế nặng nhất.
  assert.equal(of(['Darius', 'Lee Sin', 'Ahri', 'Ashe', 'Nami']).rewind.ends.who, 'Darius'); const {ends, next, home} = of(FOES).rewind; assert.equal(ends, null); assert.ok(next.length > 1); assert.equal(home, 'Ornn');
  assert.deepEqual(plan('mid', US, ['Ornn', 'Ekko', 'Galio', "Cho'Gath", 'Braum']).undo, {who: 'Ekko', key: 'R'});
});
test('dấu phải chờ vài giây không dùng để ngắt hay mở giao tranh; chiêu cuối kết liễu rồi lùi ra xa không tốn để né, trừ lúc rút', () => {
  const p = plan('jungle', put('jungle', 'Evelynn'), ['Garen', 'Lee Sin', 'Katarina', 'Ashe', 'Nami']); assert.equal(p.pin.zone.hex, true); assert.equal(p.halt, null); assert.notEqual(p.job, 'open'); assert.equal(p.reap.away, true); assert.equal(p.lurk, true);
  assert.ok(!p.answers.some(a => a.key === 'R')); assert.equal(canOpen(core, 'Evelynn', 'jungle'), false);
  const locks = catchOf(core, trouble(core, 'Evelynn', 'Malphite')); assert.ok(!answerOf(core, 'Evelynn', [], locks).some(a => a.key === 'R')); assert.ok(answerOf(core, 'Evelynn', [], locks, true).some(a => a.key === 'R'));
});
test('chiêu cuối vận ở chỗ khuất tầm nhìn: vào cùng người mở, tự mở khi không ai mở được, nấp chờ khi nhiều người địch tự lao vào', () => {
  const at = (us, them) => plan('jungle', put('jungle', 'Fiddlesticks', us), them), p = at(US, FOES);
  assert.deepEqual([p.dusk.key, p.dusk.by.who, p.dusk.lead, p.dusk.turn], ['R', 'Ornn', false, null]); assert.ok(p.dusk.next && p.dusk.next !== p.dusk.on, 'chiêu này trúng cả nhóm');
  const own = at(['Kayle', 'Vi', 'Orianna', 'Jinx', 'Soraka'], FOES).dusk; assert.deepEqual([own.lead, own.by], [true, null]);
  const wait = at(['Ornn', 'Vi', 'Orianna', 'Jinx', 'Soraka'], DIVE).dusk.turn; assert.equal(wait.ward, 'Jinx'); assert.equal(wait.on.length, 2); for (const n of wait.on) assert.ok(DIVE.includes(n), n);
  // Chiêu soi được chỗ nấp thì phải đổi chỗ trước khi vận.
  assert.deepEqual(p.dusk.seen, {who: 'Ashe', key: 'E'}); assert.equal(at(US, ['Garen', 'Lee Sin', 'Ahri', "Kai'Sa", 'Nami']).dusk.seen, null);
  // Mọi người ngắt được chiêu chính từ trong tầm, nguy hiểm nhất đứng trước.
  assert.equal(p.stream.cutters[0], p.stream.cut.who); assert.ok(p.stream.cutters.length > 2); assert.equal(plan('mid', put('mid', 'Ahri'), FOES).dusk, null);
});
test('chiêu cuối vận ở chỗ khuất thì không ngắt được lúc vận, và tới quá muộn để ngắt chiêu của người khác', () => {
  const stop = them => plan('jungle', put('jungle', 'Fiddlesticks'), them).halt, k = stop(['Garen', 'Lee Sin', 'Katarina', "Kai'Sa", 'Nami']);
  // Chiêu 1 giữ mục tiêu lại để đứng vận chiêu 2, nên việc ngắt dành cho chiêu câm lặng.
  assert.deepEqual([k.who, k.key, k.by], ['Katarina', 'R', 'E']); assert.equal(stop(['Garen', 'Lee Sin', 'Ahri', "Kai'Sa", 'Nami']), null);
});
