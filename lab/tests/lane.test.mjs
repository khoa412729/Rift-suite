import test from 'node:test';
import assert from 'node:assert/strict';
import {loadData} from '../../app/build.mjs';
import {facePlan} from '../now.js';
import {duskOf, lanceOn, latchOf, lurkOf, rewindOf, setOf, zoneOf, baitPlan, bowPlan, juggleOf, jugglePlan, lanceOf, rallyPlan, rushOn, stallPlan, braceOf, dragOf, surgeOf, spurOf, tugOf, cageOf, endsOf, followOf, muteOf, reapOf, farHit, outreaches, trapOf, botPlan, bowOf, chainOf, gankPlan, lanePlan, loadOf, pinchPlan, mainOf, primeOf, slipOf, roamPlan, flowOf, hookOf, hookPlan, lureOf, raidPlan, shieldLane, stillOf, streamOf, parryOf, tallyOf, tallyPlan} from '../lane.js';

const data = loadData(), core = {...data.core, builds: data.builds, meta: data.meta}, vs = (me, foe, lane = 'baron') => lanePlan(core, me, foe, lane);

test('chiêu chính là chiêu thường gây nhiều sát thương nhất, kèm khống chế của nó', () => {
  assert.deepEqual(mainOf(core, 'Aatrox', 'baron'), {key: 'Q', loose: true, lock: 'knockup'});
  assert.equal(mainOf(core, 'Garen', 'baron').key, 'E');
});

test('chiêu thoát thân: phải trúng ai mới lướt được thì không tính', () => {
  assert.equal(slipOf(core, 'Fiora').key, 'Q');
  for (const n of ['Garen', 'Malphite', 'Jayce', 'Amumu', 'Leona', 'Nautilus']) assert.equal(slipOf(core, n), null, n);
  assert.equal(slipOf(core, 'Lee Sin').key, 'W');
  assert.equal(slipOf(core, 'Rammus').fast, true, 'lăn là chạy nhanh lên, không phải cú lướt');
});

test('chặn đạn: chỉ chiêu chính là đạn bay mới bị tường gió chặn, dù chọn thẳng mục tiêu hay phải nhắm hướng', () => {
  assert.equal(vs('Morgana', 'Yasuo', 'mid').block, 'W');
  assert.equal(vs('Annie', 'Yasuo', 'mid').block, 'W', 'chiêu 1 của Annie là quả cầu lửa bay tới mục tiêu');
  assert.equal(vs('Vi', 'Yasuo', 'jungle').block, null);
  assert.equal(vs('Galio', 'Yasuo', 'mid').block, null);
});

test('đối thủ làm chiêu chính trượt hay mất tác dụng bằng chiêu nào', () => {
  assert.equal(vs('Aatrox', 'Fiora').block, 'W');
  assert.equal(vs('Aatrox', 'Jax').hop, 'Q');
  assert.equal(vs('Aatrox', 'Poppy').net, 'W');
  assert.equal(vs('Aatrox', 'Malphite').plate, 'W');
  assert.equal(vs('Aatrox', 'Dr. Mundo').first, 'knockup');
  assert.ok(vs('Aatrox', 'Garen').still && !vs('Aatrox', 'Fiora').still);
  assert.equal(vs('Amumu', 'Morgana', 'jungle').block, 'E', 'lá chắn phép của Morgana chặn khống chế');
  // Trước đây đề đòi Aatrox cũng chờ: hất tung 0,25 giây không đáng để nhịn chiêu gây sát thương chính.
  assert.equal(vs('Aatrox', 'Morgana').block, null);
  assert.ok(!vs('Aatrox', "Kai'Sa").still, "Kai'Sa tàng hình được bằng E");
  assert.ok(vs('Aatrox', 'Teemo').far && !vs('Aatrox', 'Garen').far);
});

test('chiêu kéo đáng né hơn chiêu làm chậm hay đòn đánh nối tiếp sau khi kéo', () => {
  for (const [foe, key] of [['Darius', 'E'], ['Blitzcrank', 'Q'], ['Thresh', 'Q'], ['Garen', 'Q'], ["Cho'Gath", 'W']]) assert.equal(vs('Aatrox', foe).sharp[0].key, key, foe);
});

test('làm chậm không né được nhưng chỉ trong một giây thì không đáng phải chờ', () => {
  assert.ok(!vs('Aatrox', 'Kindred').sharp.some(x => x.key === 'E'));
  assert.ok(vs('Aatrox', 'Nasus').sharp.some(x => x.key === 'W'));
});

test('tự câm lặng mình thì không phải điều đối thủ cần né', () => {
  assert.ok(vs('Aatrox', 'Garen').sharp.some(x => x.kind === 'silence'));
  assert.ok(!vs('Aatrox', 'Rumble').sharp.some(x => x.kind === 'silence'));
});

test('gank: người có khống chế chắc hơn vào trước, và biết đối thủ còn chiêu thoát nào', () => {
  const p = gankPlan(core, 'Aatrox', 'Vi', 'Fiora');
  assert.equal(p.lead, 'mate'); assert.equal(p.slip, 'Q'); assert.equal(p.mine.key, 'W');
  assert.ok(gankPlan(core, 'Aatrox', 'Vi', 'Garen').still);
});

test('tướng không có trong Core thì không kết luận gì', () => { assert.equal(vs('Aatrox', 'Không có'), null); assert.equal(gankPlan(core, 'Aatrox', 'Không có', 'Garen'), null); });

test('chiêu mở đầu: chiêu chính không kèm khống chế thì chiêu khống chế phải bắn trúng quyết định cả lượt dồn chiêu', () => {
  const fox = foe => vs('Ahri', foe, 'mid');
  assert.deepEqual([fox('Annie').main.key, fox('Annie').main.lock, fox('Annie').main.then], ['E', 'charm', 'Q']);
  assert.equal(vs('Aatrox', 'Garen').main.then, undefined, 'Q của Aatrox vừa là sát thương chính vừa hất tung');
  for (const [foe, key] of [['Yasuo', 'W'], ['Mel', 'W'], ['Morgana', 'E']]) assert.equal(fox(foe).block, key, foe);
  assert.deepEqual([fox('Yasuo').wall, fox('Morgana').wall, vs('Aatrox', 'Yasuo', 'mid').block], [true, false, null], 'tường gió chỉ chặn chiêu bay tới');
  for (const [foe, key] of [['Fizz', 'E'], ['Zed', 'W'], ['Vladimir', 'W']]) assert.equal(fox(foe).slip, key, foe);
  assert.ok(fox('Annie').still && fox('Annie').main.stops, 'E của Ahri dừng ở người hay lính trúng đầu tiên');
});

test('chiêu làm chậm bớt đáng ngại với người gỡ được làm chậm bằng chiêu thường', () => {
  const slow = (me, foe) => vs(me, foe).sharp.find(x => x.kind === 'slow')?.w ?? 0;
  assert.ok(slow('Garen', 'Nasus') < slow('Darius', 'Nasus') * 0.6);
  assert.equal(slow('Master Yi', 'Nasus'), slow('Jax', 'Nasus'), 'chỉ có khi bật chiêu cuối thì đi đường vẫn phải tránh');
});

test('chiêu chính hồi liên tục thì chiêu phải trúng để tới nơi mới là chiêu mở đầu', () => {
  const kali = foe => vs('Akali', foe, 'mid');
  assert.deepEqual(kali('Annie').main, {key: 'E', loose: true, lock: null, then: 'Q', stops: true});
  assert.equal(vs('Caitlyn', 'Annie', 'dragon').main.then, undefined, 'lưới của Caitlyn đưa Caitlyn lùi ra xa');
  for (const [foe, key] of [['Yasuo', 'W'], ['Samira', 'W'], ['Braum', 'E']]) assert.deepEqual([kali(foe).block, kali(foe).wall], [key, true], foe);
  assert.equal(kali('Fizz').slip, 'E');
});

test('nội tại chặn lướt cũng phải được tính như chiêu chặn lướt', () => {
  assert.equal(vs('Akali', 'Vex', 'mid').net, 'P');
  assert.equal(vs('Akali', 'Poppy', 'mid').net, 'W');
  assert.equal(vs('Garen', 'Vex').net, null, 'không có chiêu lướt thì không có gì bị chặn');
});

test('chiêu phải chọn mục tiêu: tàng hình hoặc không thể bị chọn làm mục tiêu thì né được', () => {
  const card = me => vs(me, 'Twisted Fate', 'mid').sharp.find(x => x.key === 'W').veil;
  assert.deepEqual([card('Akali'), card('Fizz'), card('Ahri')], ['W', 'E', null]);
  assert.equal(card('Teemo'), null, 'phải đứng yên một lúc mới tàng hình');
  assert.equal(vs('Akali', 'Lux', 'mid').sharp.find(x => x.key === 'Q').veil, null, 'chiêu bay theo đường thẳng vẫn trúng người đang tàng hình');
});

test('chiêu cuối vừa lướt vừa kết liễu: từ cấp 5 là lúc hạ được đối thủ không có chiêu thoát', () => {
  assert.equal(vs('Akali', 'Lux', 'mid').kill, 'R');
  assert.equal(vs('Akali', 'Zed', 'mid').kill, null, 'Zed còn chiêu để thoát');
  assert.deepEqual(['Ahri', 'Lux', 'Twisted Fate'].map(n => [vs('Akali', n, 'mid').still, vs('Akali', n, 'mid').later]), [[true, true], [true, false], [true, false]], 'chiêu cuối của Ahri lướt được, của Twisted Fate phải đứng vận');
  assert.equal(vs('Akali', 'Ahri', 'mid').kill, null, 'từ cấp 5 Ahri lướt ra được');
  assert.equal(vs('Akali', 'Malphite', 'mid').kill, null, 'tướng đỡ đòn không chết trong một lượt dồn chiêu');
  assert.equal(vs('Ahri', 'Lux', 'mid').kill, null, 'chiêu cuối của Ahri lướt được nhưng không phải chiêu kết liễu');
});

test('làm chậm chưa tới một giây không giữ được ai để đồng đội đi rừng nối tiếp', () => {
  assert.equal(gankPlan(core, 'Akali', 'Vi', 'Annie').mine.key, 'E');
  assert.equal(gankPlan(core, 'Akali', 'Vi', 'Annie').lead, 'mate');
  assert.equal(gankPlan(core, 'Akali', 'Master Yi', 'Annie').lead, null, 'không ai trong hai người giữ được đối thủ');
});

test('chỉ có giáp thường trực thì không dặn chờ hết giáp sau khi đối thủ bật chiêu', () => {
  assert.equal(vs('Aatrox', 'Malphite').plateHit, true);
  assert.equal(vs('Aatrox', 'Leona').plateHit, false);
  // Cùng lượng giáp, đổi duy nhất từ thường trực sang tạm thời.
  const c = core.champions.Malphite;
  const x = {...core, champions: {...core.champions, Malphite: {...c, W: c.W.replace('perm:', '')}}};
  assert.equal(lanePlan(x, 'Aatrox', 'Malphite', 'baron').plateHit, false);
});

test('người đánh xa giữ chiêu thoát duy nhất để thoát: còn chiêu gây sát thương khác thì cấu rỉa bằng chiêu đó', () => {
  assert.deepEqual([vs('Akshan', 'Annie', 'mid').main.key, vs('Vladimir', 'Annie', 'mid').main.key], ['Q', 'Q']);
  assert.notEqual(vs('Corki', 'Ashe', 'dragon').main.key, 'W', 'W của Corki là chiêu lướt duy nhất');
  assert.equal(vs('Aatrox', 'Garen').main.key, 'Q');
  const p = vs('Akshan', 'Zed', 'mid');
  assert.deepEqual([p.poke, p.slip, p.step, p.dive], [true, 'W', 'E', 'E'], 'E của Akshan vừa lướt vừa bắn');
  assert.equal(vs('Ahri', 'Zed', 'mid').poke, false, 'chiêu mở đầu của Ahri phải trúng mới dồn được chiêu');
  assert.equal(vs('Aatrox', 'Garen').poke, false, 'đánh gần thì không cấu rỉa');
});

test('chiêu lướt phải móc vào địa hình thì không kịp dùng để né', () => {
  assert.deepEqual([vs('Akshan', 'Lux', 'mid').tied, vs('Camille', 'Garen').tied, vs('Ahri', 'Lux', 'mid').tied], [true, true, false]);
  assert.equal(vs('Akshan', 'Vex', 'mid').net, 'P', 'vẫn bị nội tại của Vex chặn');
});

test('tàng hình để đi lại: đảo tới đường có người không có chiêu thoát, kèm đồng đội khống chế được trước', () => {
  const roam = (me, them, us = {}) => roamPlan(core, {me, lane: 'mid', allies: {baron: 'Ornn', dragon: 'Jinx', support: 'Lulu', ...us}, enemies: them});
  const low = roam('Akshan', {baron: 'Camille', dragon: 'Ashe', support: 'Soraka'}), top = roam('Akshan', {baron: 'Garen', dragon: 'Ezreal', support: 'Yuumi'});
  assert.deepEqual([low.key, low.to, low.still, top.to, top.foe], ['W', 'dragon', true, 'baron', 'Garen']);
  assert.ok(['Ashe', 'Soraka'].includes(low.foe));
  assert.equal(top.mate, 'Ornn');
  assert.equal(roam('Ahri', {dragon: 'Ashe'}), null, 'không có chiêu tàng hình để đi lại');
  assert.equal(roam('Akshan', {}), null);
  assert.equal(roamPlan(core, {me: 'Akshan', lane: 'dragon', allies: {}, enemies: {baron: 'Garen'}}), null, 'chỉ đường giữa mới tới được cả hai bên');
});

test('mở lối tắt: chỉ hỗ trợ dùng để sang đường giữa, và phải có lý do', () => {
  const roam = (me, mid, us = {}) => roamPlan(core, {me, lane: 'support', allies: {mid: 'Orianna', dragon: 'Jinx', ...us}, enemies: {mid, dragon: 'Ashe'}});
  const x = roam('Bard', 'Annie'); assert.deepEqual([x.key, x.to, x.foe, x.still, x.tunnel], ['E', 'mid', 'Annie', true, true]);
  assert.equal(roam('Bard', 'Mel'), null, 'Mel thoát được, Orianna không khống chế trước được: không có lý do để sang');
  assert.equal(roam('Leona', 'Annie'), null, 'không có chiêu mở lối');
});
test('khống chế cần tường hoặc người đứng sau: nhắm người không thoát được, chờ chiêu chặn, tránh chiêu nguy hiểm trước', () => {
  const pinch = (foes, me = 'Bard') => pinchPlan(core, {me, lane: 'support', allies: {dragon: 'Jinx'}, enemies: foes});
  const free = pinch({dragon: 'Ashe', support: 'Soraka'}); assert.deepEqual([free.key, free.kind, free.prey.wait, free.other.wait], ['Q', 'stun', null, null]);
  assert.equal(pinch({dragon: 'Ezreal', support: 'Soraka'}).prey.who, 'Soraka');
  assert.deepEqual((({who, key}) => [who, key])(pinch({dragon: 'Jhin', support: 'Braum'}).guard), ['Braum', 'E']);
  assert.ok(pinch({dragon: 'Caitlyn', support: 'Lux'}).stock, 'đường cấu rỉa mạnh: đặt sẵn chiêu hồi máu'); assert.equal(pinch({dragon: 'Samira', support: 'Leona'}).stock, null);
  assert.equal(pinch({dragon: 'Ashe', support: 'Soraka'}, 'Lux'), null, 'chiêu của Lux không cần điều kiện đó');
  assert.equal(lanePlan(core, 'Ashe', 'Vayne', 'dragon').sharp[0].wall, 'slam'); assert.equal(lanePlan(core, 'Ashe', 'Bard', 'dragon').sharp[0].wall, 'back');
});

const bot = (me, us, them) => botPlan(core, {me, lane: 'support', allies: {dragon: us}, enemies: {dragon: them[0], support: them[1]}});
test('người đánh gần có chiêu lướt tới và chiêu khống chế tại chỗ: hai chiêu đó đi liền nhau, biết chiêu lướt có đẩy mục tiêu đi hay không', () => {
  assert.deepEqual(chainOf(core, 'Alistar'), {go: 'W', then: 'Q', kind: 'knockup', shove: true});
  assert.deepEqual(chainOf(core, 'Leona'), {go: 'E', then: 'Q', kind: 'stun', shove: false});
  for (const n of ['Jinx', 'Lulu', 'Garen']) assert.equal(chainOf(core, n), null, n);
});
test('đường hai người của tướng mở giao tranh: nhắm người không có chiêu thoát, nói rõ chiêu nào cản được mình', () => {
  const a = bot('Alistar', 'Jinx', ['Ashe', 'Soraka']);
  assert.equal(a.prey, 'Ashe'); assert.equal(a.still, true); assert.equal(a.guard, null); assert.equal(a.stop, null); assert.equal(a.rush, null);
  assert.equal(bot('Alistar', 'Jinx', ['Ezreal', 'Karma']).slips.find(x => x.who === 'Ezreal').key, 'E');
  assert.deepEqual(bot('Alistar', 'Jinx', ['Jhin', 'Morgana']).guard, {who: 'Morgana', key: 'E'});
  assert.deepEqual(bot('Alistar', 'Jinx', ['Ashe', 'Janna']).stop, {who: 'Janna', key: 'Q', kind: 'knockup'});
  assert.deepEqual(bot('Alistar', 'Jinx', ['Ashe', 'Lulu']).stop, {who: 'Lulu', key: 'W', kind: 'polymorph'});
  assert.deepEqual(bot('Alistar', 'Jinx', ['Jhin', 'Poppy']).stop, {who: 'Poppy', key: 'W', kind: 'ground'});
});
test('đường hai người: địch có người lao vào hay kéo xạ thủ thì chỉ ra người đó và chiêu nào', () => {
  assert.deepEqual(bot('Alistar', 'Jinx', ['Draven', 'Leona']).rush, {who: 'Leona', key: 'E', pull: false});
  assert.deepEqual(bot('Alistar', 'Jinx', ['Lucian', 'Nautilus']).rush, {who: 'Nautilus', key: 'Q', pull: true});
  assert.equal(bot('Alistar', 'Jinx', ['Draven', 'Blitzcrank']).rush.pull, true);
  assert.equal(bot('Lulu', 'Jinx', ['Draven', 'Leona']), null, 'không có cặp chiêu này thì không kết luận');
});
test('tướng đang bám trên người đồng đội thì không chọn làm mục tiêu để áp sát', () => {
  assert.equal(bot('Alistar', 'Jinx', ['Zeri', 'Yuumi']).prey, 'Zeri');
});

test('lướt nhờ nội tại sau mỗi chiêu: né bằng chiêu ít cần nhất, bị chiêu cấm lướt cản, và không ai gọi tướng này là hết đường thoát', () => {
  assert.equal(flowOf(core, 'Ambessa').spend, 'E'); for (const n of ['Riven', 'Kalista', 'Rengar', 'Garen']) assert.equal(flowOf(core, n), null, n);
  assert.equal(lanePlan(core, 'Ambessa', 'Poppy', 'baron').net, 'W'); assert.equal(lanePlan(core, 'Ambessa', 'Garen', 'baron').net, null);
  assert.equal(lanePlan(core, 'Ambessa', 'Dr. Mundo', 'baron').jab, 'Q'); assert.equal(lanePlan(core, 'Riven', 'Dr. Mundo', 'baron').jab, null);
  assert.equal(stillOf(core, 'Ambessa'), false);
});
test('chiêu tự chặn khống chế của mình dùng đúng lúc đối thủ khống chế, không dùng cho làm chậm hay câm lặng', () => {
  const parry = foe => lanePlan(core, 'Ambessa', foe, 'baron').parry;
  assert.deepEqual([parry('Sett'), parry('Renekton'), parry('Volibear')].map(x => [x.key, x.vs]), [['W', 'E'], ['W', 'W'], ['W', 'Q']]);
  assert.equal(parry('Garen'), null); assert.equal(parry('Dr. Mundo'), null); assert.equal(lanePlan(core, 'Aatrox', 'Sett', 'baron').parry, null);
});

test('chiêu khống chế có hai lượt: lượt sau bắt lại người vừa lướt đi; chiêu một lượt, bẫy và chiêu cần điều kiện thì không', () => {
  assert.equal(vs('Amumu', 'Lee Sin', 'jungle').again, true);
  for (const [me, lane] of [['Ahri', 'mid'], ['Zilean', 'support'], ['Caitlyn', 'dragon'], ['Corki', 'mid']]) assert.equal(vs(me, 'Lee Sin', lane).again, false, me);
});
test('người đi rừng tới gank: bắt ai, bằng chiêu nào, chờ chiêu gì, ai nối tiếp', () => {
  const raid = (me, side, enemies, allies = {dragon: 'Jinx', support: 'Lulu'}) => raidPlan(core, {me, allies, enemies}, side);
  const free = raid('Amumu', 'dragon', {dragon: 'Ashe', support: 'Lulu'}); assert.deepEqual([free.prey, free.key, free.slip, free.stop], ['Ashe', 'Q', null, null]); assert.equal(free.mate, 'Jinx');
  const slippery = raid('Amumu', 'dragon', {dragon: 'Ezreal', support: 'Rakan'}); assert.equal(slippery.again, true); assert.ok(slippery.slip);
  assert.deepEqual(raid('Amumu', 'dragon', {dragon: 'Jhin', support: 'Morgana'}).stop, {who: 'Morgana', key: 'E', kind: 'shield'});
  assert.deepEqual(raid('Amumu', 'mid', {mid: 'Yasuo'}, {mid: 'Ahri'}).stop, {who: 'Yasuo', key: 'W', kind: 'wall'});
  assert.equal(raid('Amumu', 'baron', {baron: 'Fiora'}, {baron: 'Ornn'}).stop.key, 'W');
  assert.deepEqual(raid('Amumu', 'dragon', {dragon: 'Ashe', support: 'Lulu'}, {dragon: 'Jinx', support: 'Leona'}).lead, {who: 'Leona', key: 'E'}); assert.equal(free.lead?.who, 'Lulu');
  assert.equal(raid('Amumu', 'mid', {mid: 'Annie'}, {mid: 'Orianna'}).lead, null);
  assert.equal(raid('Master Yi', 'dragon', {dragon: 'Ashe', support: 'Lulu'}), null); assert.equal(raid('Amumu', 'mid', {}), null);
});
test('nội tại tích sẵn khống chế: chiêu thường nào chắc trúng, chiêu nào tường chắn đạn không cản, chiêu cuối có mang theo được không', () => {
  const annie = loadOf(core, 'Annie'); assert.deepEqual([annie.kind, annie.sure, annie.open, annie.ult], ['stun', 'Q', 'W', 'R']);
  const vex = loadOf(core, 'Vex'); assert.equal(vex.kind, 'fear'); assert.equal(vex.ult, null, 'chỉ chiêu thường của Vex mang theo được'); assert.deepEqual([vex.sure, vex.far], ['W', 'Q'], 'W quanh mình để tự vệ, Q bay xa để tấn công');
  for (const n of ['Kennen', 'Sona', 'Braum', 'Fiddlesticks', 'Ahri']) assert.equal(loadOf(core, n), null, n);
});
test('đi đường với khống chế tích sẵn: ai chặn được, ai né được, ai tự lao tới', () => {
  const at = foe => lanePlan(core, 'Annie', foe, 'mid');
  assert.deepEqual([at('Orianna').main.key, at('Orianna').main.lock, at('Orianna').still], ['Q', 'stun', true]);
  assert.equal(at('Morgana').block, 'E'); assert.equal(at('Morgana').wall, false);
  assert.deepEqual([at('Yasuo').block, at('Yasuo').wall, at('Yasuo').load.open], ['W', true, 'W']);
  assert.equal(at('Fizz').gone, 'E'); assert.equal(at('Vladimir').gone, 'W'); assert.equal(at('Orianna').gone, null);
  assert.equal(at('Zed').load.comes, 'W'); assert.equal(at('Akali').load.comes, 'E'); assert.equal(at('Fizz').load.comes, 'Q'); assert.equal(at('Lux').load.comes, null, 'đánh xa, không lao tới');
  assert.equal(lanePlan(core, 'Ahri', 'Zed', 'mid').load, null);
});
test('gank cùng người có khống chế tích sẵn: người đó khống chế trước vì chiêu chắc trúng', () => {
  const p = gankPlan(core, 'Annie', 'Vi', 'Orianna'); assert.deepEqual([p.lead, p.mine.key, p.mine.kind, p.mine.load], ['me', 'Q', 'stun', true]);
});

const DUO = (dragon, support, mates = {}, foes = {}) => ({me: 'Ashe', lane: 'dragon', allies: {baron: 'Ornn', jungle: 'Vi', mid: 'Syndra', support: 'Lulu', ...mates}, enemies: {baron: 'Garen', jungle: 'Lee Sin', mid: 'Orianna', dragon, support, ...foes}});
test('chiêu cuối khống chế bắn từ rất xa: ai có, dừng ở ai, tới được khắp bản đồ hay không', () => {
  assert.deepEqual(bowOf(core, 'Ashe'), {key: 'R', kind: 'stun', stops: true, bolt: true, world: true});
  assert.equal(bowOf(core, 'Nami').world, false);
  for (const n of ['Varus', 'Jinx', 'Ornn', 'Leona', 'Annie', 'Caitlyn']) assert.equal(bowOf(core, n), null, n);
});
test('người đánh xa gặp tướng áp sát rồi khống chế ngay: chiêu phải giữ khoảng cách là chiêu áp sát', () => {
  // `miss`: chiêu áp sát phải bắn trúng nên né được, còn chiêu chọn thẳng mục tiêu thì không.
  assert.deepEqual(vs('Ashe', 'Leona', 'dragon').charge, {key: 'E', then: 'Q', kind: 'stun', miss: true}); assert.deepEqual(vs('Ashe', 'Alistar', 'dragon').charge, {key: 'W', then: 'Q', kind: 'knockup', miss: false});
  assert.equal(vs('Ashe', 'Soraka', 'dragon').charge, null); assert.equal(vs('Garen', 'Leona').charge, null, 'người đánh gần thì không');
});
test('chiêu cuối bắn từ xa ở đường mình và sang đường khác: nhắm ai, chờ gì, ai nối tiếp', () => {
  const p = bowPlan(core, DUO('Jhin', 'Soraka'), 'dragon'); assert.deepEqual([p.key, p.kind, p.still, p.stop], ['R', 'stun', true, null]); assert.ok(['Jhin', 'Soraka'].includes(p.prey));
  assert.equal(bowPlan(core, DUO('Jhin', 'Morgana'), 'dragon').stop.who, 'Morgana'); assert.equal(bowPlan(core, DUO('Jhin', 'Braum'), 'dragon').stop.who, 'Braum');
  // Sang đường khác: người không có chiêu thoát đứng trước, ở đó phải có đồng đội.
  const far = d => (({to, prey}) => [to, prey])(bowPlan(core, d));
  assert.deepEqual(far(DUO('Jhin', 'Soraka')), ['mid', 'Orianna']); assert.deepEqual(far(DUO('Jhin', 'Soraka', {}, {baron: 'Nasus', mid: 'Zed'})), ['baron', 'Nasus']);
  assert.equal(bowPlan(core, {...DUO('Jhin', 'Soraka'), me: 'Jinx'}), null);
});
test('chiêu chính phải đứng vận: ai có, chiêu nào giữ mục tiêu trong tầm', () => {
  assert.deepEqual(streamOf(core, 'Aurelion Sol', 'mid'), {key: 'Q', lure: 'E', kind: 'pull', range: 848}); assert.deepEqual((({key, lure, kind}) => ({key, lure, kind}))(streamOf(core, 'Fiddlesticks', 'jungle')), {key: 'W', lure: 'Q', kind: 'fear'});
  for (const [n, l] of [['Sion', 'baron'], ['Ahri', 'mid'], ['Annie', 'mid']]) assert.equal(streamOf(core, n, l), null, n);
});
test('đứng vận chiêu trước một đối thủ: chiêu nào ngắt được, và họ áp sát bằng gì', () => {
  const at = foe => vs('Aurelion Sol', foe, 'mid').stream, cut = foe => at(foe).cut?.key ?? null;
  assert.deepEqual(['Ahri', 'Syndra', 'Veigar', 'Kassadin', 'Orianna', 'Zed'].map(cut), ['E', 'E', 'E', 'Q', 'R', null]);
  assert.equal(cut('Lissandra'), 'R', 'chỉ có chiêu cuối ngắt được'); assert.equal(cut('Norra'), 'W', 'đẩy sang cõi khác cũng ngắt được'); assert.equal(cut('Lux'), null, 'trói chân không ngắt chiêu đang vận');
  assert.equal(at('Mel').out, null, 'không trúng chiêu trong chốc lát rồi đứng nguyên chỗ cũ thì chưa thoát'); assert.equal(at('Vladimir').out, 'W'); assert.equal(at('Ezreal').out, 'E');
  assert.equal(at('Fizz').comes, 'Q'); assert.equal(at('Orianna').comes, null); assert.equal(vs('Ahri', 'Zed', 'mid').stream, null);
});
test('chiêu áp sát của đối thủ: chiêu kéo từ xa không được tính là lao tới', () => {
  const comes = foe => vs('Aurelion Sol', foe, 'mid').stream.comes;
  assert.deepEqual(['Aatrox', 'Blitzcrank', 'Renekton', 'Akali', 'Zed', 'Braum', 'Talon'].map(comes), ['E', null, 'E', 'E', 'W', null, 'Q']);
});

test('chiêu lướt lùi: dùng để giữ khoảng cách, không bao giờ để áp sát', () => {
  assert.equal(vs('Aurora', 'Akshan', 'mid').dive, null); assert.deepEqual(['Zed', 'Akali', 'Talon', 'Diana', 'Lee Sin', 'Braum', 'Kassadin'].map(n => { const {kick} = vs('Aurora', n, 'mid'); return kick && `${kick.key}${kick.vs}`; }), ['EW', 'EE', 'EQ', 'EE', 'EQ', null, null], 'chờ đúng chiêu lao tới, không phải chiêu nhảy tường hay chiêu tới chỗ đồng đội');
  assert.equal(vs('Aurora', 'Orianna', 'mid').kick, null, 'đối thủ đánh xa không áp sát'); assert.equal(vs('Ahri', 'Zed', 'mid').kick, null, 'chiêu lướt không làm chậm và đi hướng nào cũng được');
  assert.equal(gankPlan(core, 'Aurora', 'Vi', 'Orianna').lead, 'mate', 'nhảy lùi thì không chắc trúng như lướt tới, để đồng đội khống chế trước');
});
test('nội tại đủ ba đòn, chiêu chính có hai lượt: nối bằng chiêu nào', () => {
  assert.deepEqual(vs('Aurora', 'Orianna', 'mid').trio, {key: 'Q', link: 'E'}); for (const n of ['Ahri', 'Diana', 'Annie']) assert.equal(vs(n, 'Orianna', 'mid').trio, null, n);
});

test('chiêu móc: ai có, tự bay tới hay kéo địch về, nối bằng chiêu nào', () => {
  assert.deepEqual(hookOf(core, 'Blitzcrank'), {key: 'Q', range: 920, bolt: true, carries: false, then: {key: 'E', kind: 'knockup'}, hush: 'R'});
  for (const n of ['Thresh', 'Nautilus']) assert.equal(hookOf(core, n).carries, true, `${n} bay tới chỗ địch`);
  assert.deepEqual((({key, carries, then, hush}) => ({key, carries, then, hush}))(hookOf(core, 'Pyke')), {key: 'Q', carries: false, then: {key: 'E', kind: 'stun'}, hush: null});
  for (const n of ['Darius', 'Mordekaiser', 'Amumu', 'Leona', 'Swain', 'Orianna']) assert.equal(hookOf(core, n), null, n);
});
test('không nên kéo ai về giữa đội mình: tướng đỡ đòn có khống chế cứng quanh mình', () => {
  const lure = (...l) => lureOf(core, l.map((n, i) => [['baron', 'jungle', 'mid', 'dragon', 'support'][i], n]), hookOf(core, 'Blitzcrank')).map(x => `${x.who} ${x.key} ${x.kind}`);
  assert.deepEqual(lure('Malphite', 'Amumu', 'Ahri', 'Ashe', 'Soraka').sort(), ['Amumu R stun', 'Malphite R knockup']); assert.deepEqual(lure('Kennen'), ['Kennen R stun'], 'bão sét quanh mình cộng với choáng của nội tại');
  assert.deepEqual(lure('Garen', 'Lee Sin', 'Annie', 'Katarina', 'Morgana'), []);
  assert.deepEqual(lureOf(core, [['baron', 'Malphite']], hookOf(core, 'Thresh')), [], 'mình bay tới địch thì không đưa ai về');
});
test('đường hai người có chiêu móc: kéo ai, chờ gì, chiêu nối để dành cho ai', () => {
  const at = (dragon, support) => hookPlan(core, {...DUO(dragon, support, {dragon: 'Jinx'}), me: 'Blitzcrank', lane: 'support'}), brief = p => [p.prey.who, p.guard?.who ?? null, p.prey.slip, p.rush?.who ?? null, p.other?.who ?? null];
  assert.deepEqual(brief(at('Ashe', 'Nami')).slice(0, 4), ['Ashe', null, null, null]); assert.equal(at('Ezreal', 'Soraka').prey.who, 'Soraka', 'người không có chiêu thoát trước'); assert.equal(at('Ezreal', 'Soraka').other.slip, 'E');
  assert.deepEqual([at('Jhin', 'Morgana').guard.who, at('Jhin', 'Morgana').guard.wall], ['Morgana', false]); assert.deepEqual([at('Jhin', 'Braum').guard.who, at('Jhin', 'Braum').guard.wall], ['Braum', true]);
  assert.equal(at('Twitch', 'Hwei').rush, null, 'tướng đánh xa kéo từ xa thì không lao vào'); for (const n of ['Thresh', 'Pyke']) assert.equal(at('Ashe', n).rush?.who, n);
  for (const n of ['Leona', 'Alistar', 'Rell']) { const p = at('Jhin', n); assert.equal(p.prey.who, 'Jhin', n); assert.equal(p.rush.who, n); }
  assert.equal(at('Ashe', 'Yuumi').other, null, 'người đang bám thì không nhắm được'); assert.equal(hookPlan(core, {...DUO('Ashe', 'Nami'), me: 'Leona', lane: 'support'}), null);
});
test('gank cùng người có chiêu móc: móc trước, khống chế tầm gần nối sau', () => {
  const p = gankPlan(core, 'Blitzcrank', 'Vi', 'Ashe'); assert.deepEqual([p.mine.key, p.mine.then], ['Q', {key: 'E', kind: 'knockup'}]);
  assert.equal(gankPlan(core, 'Leona', 'Vi', 'Ashe').mine.then, undefined);
});
test('khống chế phải mồi trước: ai có, mồi bằng chiêu nào chắc trúng nhất', () => {
  assert.deepEqual(primeOf(core, 'Brand'), {key: 'Q', kind: 'stun', by: 'E', alt: 'W'}); assert.deepEqual(primeOf(core, 'Ryze'), {key: 'W', kind: 'root', by: 'E', alt: null}); assert.deepEqual(primeOf(core, 'Syndra'), {key: 'E', kind: 'stun', by: 'Q', alt: null});
  for (const n of ['Annie', 'Poppy', 'Kennen', 'Ahri', 'Blitzcrank']) assert.equal(primeOf(core, n), null, n);
});
test('đi đường với khống chế phải mồi trước: chiêu mở đầu là cả cặp, mang theo cả chuyện lính chắn', () => {
  const at = foe => vs('Brand', foe, 'mid').main; assert.deepEqual([at('Orianna').key, at('Orianna').prime, at('Orianna').lock, at('Orianna').then, at('Orianna').stops], ['Q', 'E', 'stun', 'W', true]);
  assert.equal(vs('Annie', 'Orianna', 'mid').main.prime, undefined);
  const g = gankPlan(core, 'Brand', 'Pantheon', 'Orianna'); assert.deepEqual([g.mine.key, g.mine.prime, g.lead], ['Q', 'E', 'mate'], 'phải dùng hai chiêu thì đồng đội có chiêu chắc trúng đi trước');
  const raid = raidPlan(core, {...DUO('Ashe', 'Soraka', {}, {}), me: 'Brand', lane: 'jungle'}, 'dragon'); assert.deepEqual([raid.key, raid.prime], ['Q', 'E']);
});

test('chiêu nổ trễ nối sau khống chế cứng: lúc đó mới chắc trúng; chiêu cuối nhắm thẳng hạ được người mỏng không có chiêu thoát từ cấp 5', () => {
  const o = vs('Brand', 'Orianna', 'mid'); assert.deepEqual([o.main.then, o.main.late, o.kill], ['W', true, 'R']);
  assert.equal(vs('Brand', 'Zed', 'mid').kill, null, 'Zed còn chiêu thoát'); assert.ok(!vs('Annie', 'Orianna', 'mid').main.late);
});
test('đường hai người của pháp sư có khống chế chắc trúng: ai sẽ lao vào đồng đội thì giữ khống chế cho người đó, và chiêu lan trúng được cả hai', () => {
  const at = (ad, sup) => shieldLane(core, {...DUO(ad, sup, {}, {}), me: 'Brand', lane: 'support', allies: {dragon: 'Jinx'}});
  const n = at('Draven', 'Nautilus'); assert.deepEqual([n.rush.who, n.rush.key, n.rush.pull, n.key, n.prime, n.kind], ['Nautilus', 'Q', true, 'Q', 'E', 'stun']);
  assert.equal(at('Jhin', 'Soraka').rush, null); assert.deepEqual(at('Jhin', 'Soraka').spread, {key: 'E', on: ['Jhin', 'Soraka']});
  assert.equal(shieldLane(core, {...DUO('Jhin', 'Soraka', {}, {}), me: 'Brand', lane: 'mid'}), null);
});
test('chiêu lướt chỉ tới được đồng đội không phải chiêu để mình né, nhưng vẫn giúp đối thủ rời chỗ', () => {
  assert.equal(vs('Braum', 'Lux', 'support').step, null); assert.equal(vs('Braum', 'Lux', 'support').net, null);
  assert.equal(slipOf(core, 'Braum').key, 'W'); assert.equal(vs('Rakan', 'Lux', 'support').step, 'W', 'còn chiêu lướt khác thì vẫn né được');
});
test('khống chế phải tích đủ đòn: chiêu nào đặt đòn đầu, cần mấy đòn, lính có chắn được không', () => {
  assert.deepEqual(tallyOf(core, 'Braum'), {kind: 'stun', key: 'Q', hits: 4, stops: true});
  for (const n of ['Ashe', 'Vayne', 'Annie', 'Kennen', 'Aurora', 'Darius']) assert.equal(tallyOf(core, n), null, n);
  const o = vs('Braum', 'Morgana', 'support'); assert.deepEqual([o.main.key, o.main.tally, o.block], ['Q', 4, 'E'], 'mất đòn đầu là mất cả cú choáng nên phải chờ lá chắn');
  assert.equal(vs('Braum', 'Samira', 'support').block, 'W');
});
test('chiêu chắn đạn chỉ dành cho một chiêu: ở đường là chiêu kéo, khống chế cứng rồi cấu rỉa; trong giao tranh là loạt đạn của chiêu cuối, rồi chiêu cuối khống chế', () => {
  const at = (early, ...foes) => { const x = parryOf(core, 'Braum', foes, {early}); return x && [x.key, x.vs, x.who]; }, bot = (ad, sup) => [['dragon', ad], ['support', sup]];
  for (const n of ['Blitzcrank', 'Thresh', 'Nautilus', 'Pyke']) assert.deepEqual(at(true, ...bot('Jhin', n)), ['E', 'Q', n]);
  assert.deepEqual(at(true, ...bot('Caitlyn', 'Lux')), ['E', 'Q', 'Lux']); assert.deepEqual(at(true, ...bot('Ezreal', 'Nami')), ['E', 'Q', 'Nami']);
  for (const n of ['Miss Fortune', 'Jhin', 'Ashe', 'Varus']) assert.deepEqual(at(false, ...bot(n, 'Nami'), ['mid', 'Ahri']), ['E', 'R', n]);
  assert.equal(parryOf(core, 'Braum', bot('Jhin', 'Blitzcrank'), {early: true}).pull, true); assert.equal(parryOf(core, 'Braum', bot('Jhin', 'Nami')).stream, true);
  assert.equal(at(false, ['baron', 'Malphite'], ['mid', "Vel'Koz"], ['support', 'Alistar'])?.[1] === 'R', false, 'cú húc và tia sáng không phải đạn bay');
  assert.equal(parryOf(core, 'Ornn', bot('Jhin', 'Nami')), null, 'không có chiêu chắn đạn');
});
test('đường hai người của tướng phải tích đủ đòn: nhắm ai, chờ gì, cùng ai đánh, chắn chiêu nào, ai lao vào đồng đội', () => {
  const at = (ad, sup, mate = 'Jinx') => tallyPlan(core, {me: 'Braum', lane: 'support', allies: {dragon: mate}, enemies: {dragon: ad, support: sup}});
  const a = at('Jhin', 'Soraka'); assert.deepEqual([a.key, a.hits, a.prey.who, a.prey.slip, a.other.who, a.mate, a.quick, a.guard], ['Q', 4, 'Jhin', null, 'Soraka', 'Jinx', true, null]);
  assert.equal(at('Jhin', 'Soraka', 'Seraphine').quick, false, 'tướng dùng chiêu là chính thì không đánh đủ nhanh');
  assert.deepEqual(at('Jhin', 'Morgana').guard, {who: 'Morgana', key: 'E', wall: false}); assert.deepEqual(at('Samira', 'Nami').guard, {who: 'Samira', key: 'W', wall: true});
  assert.equal(at('Ezreal', 'Karma').other?.slip ?? at('Ezreal', 'Karma').prey.slip, 'E');
  for (const [n, k] of [['Alistar', 'W'], ['Rakan', 'W']]) { const x = at('Draven', n); assert.deepEqual([x.rush.who, x.rush.key, x.leap], [n, k, 'W']); }
  const t = at('Jhin', 'Thresh'); assert.deepEqual([t.parry.who, t.parry.vs, t.rush], ['Thresh', 'Q', null], 'chiêu kéo đã có khiên chắn nên không tính là người lao vào');
  assert.equal(tallyPlan(core, {me: 'Leona', lane: 'support', allies: {dragon: 'Jinx'}, enemies: {dragon: 'Jhin', support: 'Nami'}}), null);
});
test('bẫy đặt dưới đất: ai đặt sẵn được, và đồng đội khống chế trước rồi bẫy mới nối theo', () => {
  assert.deepEqual(trapOf(core, 'Caitlyn'), {key: 'W', kind: 'root'}); assert.equal(trapOf(core, 'Jinx'), null, 'một lượt, hồi chiêu dài thì không đặt sẵn'); assert.equal(trapOf(core, 'Không có'), null);
  const p = gankPlan(core, 'Caitlyn', 'Vi', 'Jhin'); assert.deepEqual([p.lead, p.mine.key, p.mine.set], ['mate', 'W', true]);
  assert.equal(gankPlan(core, 'Caitlyn', 'Master Yi', 'Jhin').lead, 'me', 'người đi rừng không giữ được ai thì đành để bẫy đi trước');
  assert.equal(gankPlan(core, 'Annie', 'Vi', 'Orianna').mine.set, undefined, 'chiêu thường thì không phải bẫy');
});
test('chiêu làm chậm rồi đưa mình lùi: giữ cho chiêu địch lao tới, kể cả xạ thủ nhảy vào', () => {
  const kick = foe => vs('Caitlyn', foe, 'dragon').kick;
  assert.deepEqual(kick('Leona'), {key: 'E', vs: 'E', far: true}); assert.deepEqual(kick('Tristana'), {key: 'E', vs: 'W', far: true}, 'đáp xuống làm chậm là nhảy vào mình');
  assert.equal(kick('Lucian'), null, 'lướt ngắn để đổi vị trí thì không phải lao vào'); assert.equal(kick('Jinx'), null);
  assert.equal(kick('Aurora'), null, 'chiêu chỉ lùi lại thì không dùng để lao tới'); assert.equal(vs('Aurora', 'Caitlyn', 'mid').kick, null); assert.equal(vs('Aurora', 'Leona', 'mid').kick.far, undefined);
});
test('trúng bẫy hoặc lưới rồi thì đòn cường hóa bắn xa gấp đôi: chỉ hai chiêu đó', () => {
  assert.ok(farHit(core, 'Caitlyn', 'W') && farHit(core, 'Caitlyn', 'E')); assert.ok(!farHit(core, 'Caitlyn', 'Q')); assert.ok(!farHit(core, 'Jhin', 'W'));
});
test('đánh thường xa hơn hẳn xạ thủ địch: chênh ít thì không tính, địch có chiêu tăng tầm cũng không tính', () => {
  for (const n of ['Lucian', 'Samira', 'Sivir', 'Nilah']) assert.ok(outreaches(core, 'Caitlyn', n), n);
  for (const n of ['Jhin', 'Draven', "Kog'Maw", 'Không có']) assert.ok(!outreaches(core, 'Caitlyn', n), n);
  assert.ok(!outreaches(core, 'Lucian', 'Caitlyn')); assert.ok(!outreaches(core, 'Seraphine', 'Nilah'), 'pháp sư sống nhờ chiêu');
});
test('chiêu cuối ngắm từ rất xa mà người đứng giữa đỡ thay: khác với chiêu kết liễu không né được', () => {
  const face = foe => facePlan(core, DUO(foe, 'Lulu'), foe);
  assert.deepEqual([face('Caitlyn').snipes, face('Caitlyn').ends], ['R', null]); assert.equal(face('Jhin').snipes, null); assert.equal(face('Jinx').snipes, null);
  const p = facePlan(core, DUO('Jhin', 'Lulu', {}, {baron: 'Darius'}), 'Darius'); assert.deepEqual([p.snipes, p.ends], [null, 'R']);
  // Chỉ nêu người đỡ thay khi đội thật sự còn một tướng đỡ đòn.
  assert.equal(face('Caitlyn').cover, 'Ornn'); assert.equal(facePlan(core, DUO('Caitlyn', 'Lulu', {baron: 'Teemo', jungle: 'Master Yi', mid: 'Jinx', support: 'Soraka'}), 'Caitlyn').cover, null);
});
test('chiêu cuối chọn một tướng rồi nhốt lại: khác với chiêu cuối khống chế cả vùng', () => {
  assert.equal(cageOf(core, 'Camille'), 'R'); for (const n of ['Amumu', 'Jarvan IV', 'Malzahar', 'Warwick', 'Không có']) assert.equal(cageOf(core, n), null, n);
});
test('hai đòn cường hóa phải chờ nhịp: nêu chiêu của địch làm đòn đánh hỏng, không có thì để trống', () => {
  const beat = foe => vs('Camille', foe).beat;
  assert.deepEqual(beat('Teemo'), {key: 'Q', pure: true, foil: {key: 'Q', kind: 'blind'}}); assert.deepEqual(beat('Jax').foil, {key: 'E', kind: 'dodge'}); assert.equal(beat('Garen').foil, null);
  assert.equal(vs('Garen', 'Teemo').beat, null); assert.equal(vs('Jax', 'Teemo').beat, null);
});
test('chiêu chỉ mạnh ở nửa ngoài không được nối ngay sau khi áp sát; tướng khác vẫn nối chiêu chính', () => {
  const p = vs('Camille', 'Kennen'); assert.deepEqual(p.rim, {key: 'W', slow: true, bleed: false}); assert.deepEqual([p.main.key, p.main.then], ['E', 'Q']);
  assert.equal(vs('Garen', 'Kennen').rim, null);
});
test('chiêu cuối chỉ để kết liễu, và câm lặng cả nhóm ngay trước mặt: ai có', () => {
  const names = Object.keys(core.champions), who = f => names.filter(n => f(core, n)).sort();
  assert.deepEqual(who(reapOf), ["Cho'Gath", 'Darius', 'Evelynn', 'Garen', 'Veigar']); assert.deepEqual(who(endsOf), ['Akali', "Cho'Gath", 'Darius', 'Garen', 'Veigar']); assert.deepEqual(who(muteOf), ["Cho'Gath", 'Fiddlesticks']);
  assert.deepEqual(reapOf(core, "Cho'Gath"), {key: 'R', pure: true, grow: true, beast: true}); assert.deepEqual(reapOf(core, 'Veigar'), {key: 'R', pure: false, grow: false, beast: false});
  // Lướt chỉ là cách ra đòn khi hạ gục xong dùng lại được; chiêu cuối của Akali còn để áp sát và thoát ra.
  assert.deepEqual(reapOf(core, 'Darius'), {key: 'R', pure: true, grow: false, beast: false, again: true, ripe: 5});
  // Mạnh hơn gấp đôi lên người ít máu rồi đưa mình ra xa: cũng chỉ để kết liễu.
  assert.deepEqual(reapOf(core, 'Evelynn'), {key: 'R', pure: false, grow: false, beast: false, away: true}); assert.deepEqual(who(lurkOf).filter(n => lurkOf(core, n)), ['Evelynn']);
});
test('chiêu kéo ngay trước mặt của người đánh gần là chiêu mở đầu, sau đó nối chiêu không cần đứng xa', () => {
  const names = Object.keys(core.champions); assert.deepEqual(names.filter(n => tugOf(core, n)), ['Darius']);
  const of = foe => lanePlan(core, 'Darius', foe, 'baron'), p = of('Sett'); assert.deepEqual([p.main.key, p.main.lock, p.main.then], ['E', 'pull', 'W']);
  assert.equal(of('Fiora').block, 'W'); assert.equal(of('Dr. Mundo').first, 'pull'); assert.equal(of('Vayne').slip, 'Q'); assert.equal(of('Poppy').block, null); assert.equal(of('Poppy').net, null, 'kéo không phải lướt');
  assert.equal(gankPlan(core, 'Darius', 'Vi', 'Sett').mine.key, 'E'); assert.equal(raidPlan(core, {me: 'Darius', allies: {baron: 'Ornn'}, enemies: {baron: 'Sett'}}, 'baron').key, 'E');
});
test('cộng dồn chảy máu: đòn đánh trượt thì không đặt được, và địch có loại nội tại này thì mình là người phải lùi', () => {
  const of = (me, foe) => lanePlan(core, me, foe, 'baron');
  assert.deepEqual(of('Darius', 'Teemo').bleed, {hits: 5, ult: 'R', again: true, pure: true, foil: {key: 'Q', kind: 'blind'}}); assert.equal(of('Darius', 'Sett').bleed.foil, null);
  assert.equal(of('Garen', 'Sett').bleed, null); assert.equal(of('Garen', 'Darius').drips.hits, 5); assert.equal(of('Garen', 'Sett').drips, null);
});
test('câm lặng trước: nối ngay khi đối thủ sống nhờ chiêu, không nhắc trước người sống nhờ đòn đánh', () => {
  const mute = foe => lanePlan(core, "Cho'Gath", foe, 'baron').mute;
  assert.deepEqual(mute('Rumble'), {key: 'W', bites: true}); assert.deepEqual(mute('Kayle'), {key: 'W', bites: false}); assert.equal(lanePlan(core, 'Camille', 'Rumble', 'baron').mute, null);
});
test('người đánh xa còn chiêu bắn được từ xa thì không lấy chiêu phải đứng lại xả liên tục làm chiêu chính', () => {
  assert.equal(mainOf(core, 'Corki', 'dragon').key, 'Q'); assert.equal(lanePlan(core, 'Corki', 'Jhin', 'dragon').spray, 'E');
  assert.equal(lanePlan(core, 'Caitlyn', 'Jhin', 'dragon').spray, null); assert.equal(lanePlan(core, 'Garen', 'Jhin', 'baron').spray, null, 'Garen đánh gần');
});
test('người đánh xa chỉ lướt vào khi chiêu lướt được hồi lại lúc hạ gục', () => {
  const dive = (me, lane) => lanePlan(core, me, 'Ezreal', lane).dive;
  assert.equal(dive('Corki', 'dragon'), null); assert.equal(dive('Akshan', 'mid'), 'E'); assert.equal(dive('Camille', 'baron'), 'E');
});
test('đồng đội giữ chân trước thì nối bằng chiêu tự gây sát thương ngay, không phải chiêu thoát, bẫy, nội tại hay chiêu cần cộng dồn', () => {
  const list = {Corki: ['Q', 'E'], Caitlyn: ['Q'], Jhin: ['Q', 'W'], Ashe: ['W'], Ezreal: ['W', 'Q'], Vayne: [], Twitch: [], Draven: []};
  for (const [n, keys] of Object.entries(list)) assert.deepEqual(followOf(core, n), keys, n);
});
test('chiêu lướt hồi lại nhờ dấu: phải trúng chiêu đặt dấu trước, tường và chiêu né tính lên đúng chiêu đó', () => {
  const names = Object.keys(core.champions); assert.deepEqual(names.filter(n => spurOf(core, n)), ['Diana']); assert.deepEqual(spurOf(core, 'Diana'), {go: 'E', by: 'Q', ult: 'R'});
  const of = foe => lanePlan(core, 'Diana', foe, 'mid'), p = of('Annie'); assert.deepEqual([p.main.key, p.main.then, p.kill], ['Q', 'E', 'R']);
  assert.equal(of('Yasuo').block, 'W'); assert.equal(of('Fizz').slip ?? of('Fizz').gone, 'E'); assert.equal(of('Zed').slip, 'W'); assert.equal(lanePlan(core, 'Ahri', 'Diana', 'mid').spurs.by, 'Q'); assert.equal(p.spurs, null);
  const raid = enemies => raidPlan(core, {me: 'Diana', allies: {mid: 'Lux'}, enemies}, 'mid'), lux = raid({mid: 'Lux'}); assert.deepEqual([lux.prime, lux.key, lux.spur, lux.stop], ['Q', 'E', true, null]);
  // Lá chắn chống khống chế không cản được cú lướt, nên không được che mất tường chắn chiêu đặt dấu.
  const pair = raidPlan(core, {me: 'Diana', allies: {dragon: 'Jinx', support: 'Lulu'}, enemies: {dragon: 'Yasuo', support: 'Morgana'}}, 'dragon'); assert.deepEqual([pair.stop.who, pair.stop.key, pair.stop.kind], ['Yasuo', 'W', 'wall']);
  assert.deepEqual(raid({mid: 'Yasuo'}).stop, {who: 'Yasuo', key: 'W', kind: 'wall'}); assert.deepEqual([gankPlan(core, 'Diana', 'Vi', 'Annie').mine.prime, gankPlan(core, 'Diana', 'Vi', 'Annie').mine.key], ['Q', 'E']);
});
test('người đánh gần ném chiêu làm chậm từ xa: gank bằng chiêu đó, cấu rỉa không phải chờ chiêu lướt, chỉ tường mới cản được', () => {
  const names = Object.keys(core.champions); assert.deepEqual(names.filter(n => surgeOf(core, n)), ['Dr. Mundo']); assert.deepEqual(names.filter(n => braceOf(core, n)), ['Dr. Mundo']);
  const d = dragOf(core, 'Dr. Mundo'); assert.deepEqual([d.key, d.kind, d.bolt, d.often], ['Q', 'slow', true, true]); for (const n of ['Garen', 'Diana', 'Ashe', 'Vi']) assert.equal(dragOf(core, n), null);
  const of = foe => lanePlan(core, 'Dr. Mundo', foe, 'baron'); assert.deepEqual([of('Renekton').lob.key, of('Renekton').brace, of('Renekton').soak.key], ['Q', 'W', 'W']); assert.equal(of('Vayne').brace, null); assert.equal(of('Teemo').soak, null); assert.equal(of('Yasuo').block, 'W');
  const raid = enemies => raidPlan(core, {me: 'Dr. Mundo', allies: {dragon: 'Jinx', support: 'Lulu'}, enemies}, 'dragon'); assert.deepEqual([raid({dragon: 'Ashe', support: 'Soraka'}).key, raid({dragon: 'Ashe', support: 'Soraka'}).kind], ['Q', 'slow']);
  assert.equal(raid({dragon: 'Ashe', support: 'Morgana'}).stop, null); assert.equal(raid({dragon: 'Ashe', support: 'Braum'}).stop.kind, 'wall');
});
test('rìu phải bắt lại: chiêu nào của địch nhắm được vào chỗ rơi, và ở đội kia thì nhắm chiêu nào vào đó', () => {
  const all = Object.keys(core.champions); assert.deepEqual(all.filter(n => juggleOf(core, n)), ['Draven']); assert.deepEqual(juggleOf(core, 'Draven'), {key: 'Q', fuel: 'W'});
  const risk = (...foes) => jugglePlan(core, 'Draven', foes).risk; assert.deepEqual(risk('Jhin', 'Morgana'), {who: 'Morgana', key: 'Q', trap: false}); assert.deepEqual(risk('Caitlyn', 'Soraka'), {who: 'Caitlyn', key: 'W', trap: true});
  assert.equal(risk('Jhin', 'Soraka'), null); assert.equal(jugglePlan(core, 'Jinx', ['Jhin', 'Morgana']), null);
  // Chiêu đã được câu trước nhắc thì ưu tiên chiêu khác.
  assert.equal(jugglePlan(core, 'Draven', ['Caitlyn', 'Nami'], x => x.who === 'Nami').risk.who, 'Caitlyn');
  const bait = (me, lane, ...foes) => baitPlan(core, me, lane, foes); assert.deepEqual(bait('Blitzcrank', 'support', 'Draven', 'Nami'), {who: 'Draven', key: 'Q', by: 'Q'}); assert.equal(bait('Ashe', 'dragon', 'Draven', 'Nami').by, 'W'); assert.equal(bait('Ashe', 'dragon', 'Jinx', 'Nami'), null);
});
test('chiêu cuối sát thương bay khắp bản đồ, chiêu tăng tốc nối sau hỗ trợ, đẩy lùi ngắt chiêu cuối ở đường', () => {
  assert.deepEqual(lanceOf(core, 'Draven'), {key: 'R', twice: true, bolt: true}); for (const n of ['Ashe', 'Caitlyn', 'Corki', 'Jinx']) assert.equal(lanceOf(core, n), null, n);
  const reach = mid => bowPlan(core, {me: 'Draven', lane: 'dragon', allies: {baron: 'Ornn', jungle: 'Vi', mid: 'Orianna', support: 'Thresh'}, enemies: {baron: 'Garen', jungle: 'Lee Sin', mid, dragon: 'Jhin', support: 'Soraka'}});
  assert.deepEqual([reach('Veigar').to, reach('Veigar').prey, reach('Veigar').kind], ['mid', 'Veigar', null]); assert.equal(reach('Yasuo'), null);
  const rally = support => rallyPlan(core, {me: 'Draven', lane: 'dragon', allies: {support}}); assert.equal(rushOn(core, 'Draven'), 'W'); assert.deepEqual([rally('Leona').key, rally('Leona').by, rally('Thresh').key], ['Q', 'W', 'Q']);
  // Chiêu của Lulu còn dùng lên đồng đội nên đã có việc khác.
  assert.equal(rally('Lulu'), null);
  assert.deepEqual(stallPlan(core, 'Draven', 'dragon', ['Miss Fortune', 'Nami']), {who: 'Miss Fortune', key: 'R', by: 'E', wall: null}); assert.equal(stallPlan(core, 'Draven', 'dragon', ['Samira', 'Nami']).wall, 'W'); assert.equal(stallPlan(core, 'Draven', 'dragon', ['Jinx', 'Yuumi']), null);
});

test('vùng khống chế phải đặt trước rồi tự bước vào, chiêu cuối quay về chỗ cũ', () => {
  const all = Object.keys(core.champions); assert.deepEqual(all.filter(n => zoneOf(core, n)), ['Ekko', 'Evelynn']); assert.deepEqual(zoneOf(core, 'Ekko'), {key: 'W', kind: 'stun', go: 'E'}); assert.deepEqual(all.filter(n => rewindOf(core, n)), ['Ekko']);
  // Vùng hiện ra quá chậm nên không phải chiêu nối ngay sau đồng đội.
  assert.deepEqual(followOf(core, 'Ekko'), ['Q', 'E']);
  const mid = foe => lanePlan(core, 'Ekko', foe, 'mid'); assert.deepEqual(mid('Annie').trio, {key: 'Q', link: 'E', back: true}); assert.equal(mid('Annie').rewind.ends, null); assert.equal(mid('Veigar').rewind.ends, 'R');
  assert.equal(lanePlan(core, 'Ahri', 'Ekko', 'mid').sharp.find(x => x.key === 'W').zone, 'step');
  const at = mid => ({me: 'Ekko', allies: {mid: 'Orianna'}, enemies: {mid}}), raid = foe => raidPlan(core, at(foe), 'mid'); assert.equal(raid('Annie').zone.go, 'E'); assert.deepEqual(raidPlan(core, {me: 'Ekko', allies: {baron: 'Ornn'}, enemies: {baron: 'Poppy'}}, 'baron').stop, {who: 'Poppy', key: 'W', kind: 'ground'});
  assert.equal(gankPlan(core, 'Ekko', 'Vi', 'Annie').mine.zone.key, 'W'); assert.equal(gankPlan(core, 'Ahri', 'Ekko', 'Annie').theirs.zone.key, 'W');
});
test('dấu phải chờ vài giây mới khống chế: luôn đi trước, không nối theo đồng đội, chiêu lao tới đi sau', () => {
  assert.deepEqual(zoneOf(core, 'Evelynn'), {key: 'W', kind: 'charm', go: 'E', hex: true, wait: 2.5, shred: true}); assert.equal(setOf(core, 'Evelynn', 'W'), 'hex'); assert.equal(setOf(core, 'Ekko', 'W'), 'step'); assert.equal(setOf(core, 'Evelynn', 'E'), null);
  assert.ok(!followOf(core, 'Evelynn').includes('W')); assert.equal(lanePlan(core, 'Evelynn', 'Annie', 'mid').hex.key, 'W'); assert.equal(lanePlan(core, 'Ahri', 'Evelynn', 'mid').sharp.find(x => x.key === 'W').zone, 'hex');
  const raid = raidPlan(core, {me: 'Evelynn', allies: {mid: 'Lissandra'}, enemies: {mid: 'Annie'}}, 'mid'); assert.equal(raid.zone.hex, true); assert.equal(raid.lead, null, 'dấu chọn thẳng mục tiêu nên không cần ai giữ trước');
  assert.equal(gankPlan(core, 'Ahri', 'Evelynn', 'Annie').theirs.zone.hex, true);
});
test('chiêu dính lên mục tiêu rồi mới nổ luôn đi trước chiêu chính, chiêu chính hồi nhanh thì không phải chờ', () => {
  const latched = Object.keys(core.champions).filter(n => latchOf(core, n)); assert.deepEqual(latched, ['Ezreal']); assert.deepEqual(followOf(core, 'Ezreal'), ['W', 'Q']);
  const p = lanePlan(core, 'Ezreal', 'Corki', 'dragon'); assert.deepEqual([p.main.key, p.latch, p.screen, p.brisk, p.slip], ['Q', 'W', true, true, 'W']);
  // Ở chiều ngược lại: chiêu dính chỉ nổ khi trúng thêm, mà chiêu chính bị lính chắn.
  assert.deepEqual(lanePlan(core, 'Ahri', 'Ezreal', 'mid').stuck, {by: 'W', then: 'Q'}); assert.equal(lanePlan(core, 'Ahri', 'Annie', 'mid').stuck, null); assert.equal(lanePlan(core, 'Corki', 'Ezreal', 'dragon').latch, null);
  const shot = (me, dragon, support) => lanceOn(core, {me, lane: 'dragon', enemies: {dragon, support}}); assert.deepEqual(shot('Ezreal', 'Jhin', 'Soraka'), {key: 'R', who: 'Jhin'});
  // Một trong hai người chắn được đạn thì chiêu cuối không tới nơi.
  assert.equal(shot('Ezreal', 'Jhin', 'Braum'), null); assert.equal(shot('Corki', 'Jhin', 'Soraka'), null);
});
test('ra chiêu lúc địch chưa nhìn thấy mình thì làm hoảng sợ: gank mở bằng chiêu với xa nhất, chiêu cuối trúng cả đường', () => {
  assert.deepEqual(Object.keys(core.champions).filter(n => duskOf(core, n)), ['Fiddlesticks']); assert.deepEqual(duskOf(core, 'Fiddlesticks'), {by: 'E', wide: true, kind: 'fear', ult: 'R'});
  const raid = (side, enemies, allies) => raidPlan(core, {me: 'Fiddlesticks', lane: 'jungle', allies, enemies}, side).dusk;
  assert.deepEqual(raid('dragon', {dragon: "Kai'Sa", support: 'Nami'}, {dragon: 'Jinx'}).on, ["Kai'Sa", 'Nami']); assert.equal(raid('mid', {mid: 'Ahri'}, {mid: 'Orianna'}).stream, 'W');
  // Yuumi bám vào đồng đội nên không đứng ở đó một mình; tướng khác thì không có gì để nói.
  assert.deepEqual(raid('dragon', {dragon: 'Jinx', support: 'Yuumi'}, {dragon: 'Ashe'}).on, ['Jinx']); assert.equal(raidPlan(core, {me: 'Amumu', lane: 'jungle', allies: {mid: 'Annie'}, enemies: {mid: 'Ahri'}}, 'mid').dusk, undefined);
});
