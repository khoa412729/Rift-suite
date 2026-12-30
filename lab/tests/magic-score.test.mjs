import test from 'node:test';
import assert from 'node:assert/strict';
import {loadData} from '../../app/build.mjs';
import {unit} from '../unit.js';
import {strike, grind, sustained} from '../score.js';

const {core, builds} = loadData();
const torch = 'Blackfire Torch', mask = "Liandry's Torment", echo = "Luden's Echo", fog = 'Malignance', rift = 'Riftmaker';
const curse = "Bloodletter's Curse", orb = 'Infinity Orb', surge = 'Stormsurge', focus = 'Horizon Focus';
const close = (x, y) => assert.ok(Math.abs(x - y) < 1e-8, x + ' ≠ ' + y);
const dummy = {name: 'target', hp: 1000, armor: 0, mr: 0, sum: () => 0};
const hit = {id: dummy.name, target: 'champion', source: 'ability', type: 'm', damage: 300};
const setup = (R = 'm100', rest = {}, c = core) => {
  const spells = {base: c.champions.Lux.base, P: '', Q: '', W: '', E: '', R, ...rest};
  const data = {...c, champions: {...c.champions, Lux: spells}};
  const equip = (items, state, drop) => unit(data, 'Lux', items, drop, state);
  const vs = (items, state, y = dummy, drop) => strike(data, equip(items, state, drop), y);
  const dps = (items, hp) => grind(data, equip(items), {...dummy, hp});
  return {vs, dps};
};

test('không tạo sát thương phép từ kỹ năng không gây sát thương hay từ tự tung chiêu cuối', () => {
  const {vs, dps} = setup('');
  for (const item of [mask, echo, fog, torch, surge]) {
    assert.equal(vs([item]).m, 0, item);
    assert.equal(dps([item], 3000), dps([], 3000), item);
  }
});

test('Luden tính phần chính khi trúng, không giả định số đích. Ngọc không nhân sát thương Luden cùng kiểu phép', () => {
  const {vs} = setup();
  close(vs([echo]).m, (100 + 89) * 0.95);
  const parts = [echo, orb], above = {...dummy, currentHp: 400}, low = {...dummy, currentHp: 399};
  close(vs(parts, null, above).m, vs(parts).m);
  close(vs(parts, null, low).m - vs(parts).m, 100 * 0.95 * 0.2);
  close(vs(parts, null, low).p, vs(parts).p);
  const changed = {...core, items: {...core.items, [echo]: core.items[echo].replace('m80+9ap', 'm90+9ap')}};
  close(setup('m100', {}, changed).vs([echo]).m - vs([echo]).m, 10 * 0.95);
});

test('đốt nhận đúng thời gian các đợt có thể chồng và hệ số theo quái', () => {
  const {vs, dps} = setup('m100 cd30');
  close(vs([torch]).m, (100 + 21.6 * 3) * 0.95);
  close(vs([mask]).m, (100 + 20 * 3) * 0.95 * 1.045);
  close(vs([mask], null, dummy, ['share']).m, 100 * 0.95 * 1.045);
  const n = 1 + 30 / (30 / 1.2) * 0.5;
  close(dps([torch], 1000) - dps(['=haste20'], 1000), 41.6 * sustained(n, 3, 30) * 3 / 30);
  close(dps([mask], 2000) - dps([mask], 1000), 20 * sustained(1.5, 3, 30) * 3 / 30);
  close(dps([rift], 3000), dps(['=haste15'], 3000));
});

test('chỉ khuếch đại vào đích được đánh dấu, phải biết thời gian ở trong vùng Hỏa Khuẩn', () => {
  const {vs} = setup(), mr = {...dummy, mr: 60};
  const horizon = {...hit, distance: 750, elapsed: 0};
  close(vs([focus]).m, vs([]).m);
  close(vs([focus], {horizon}).m, vs([]).m * 1.1);
  for (const e of [{id: 'B'}, {distance: 550}, {elapsed: 8}]) close(vs([focus], {horizon: {...horizon, ...e}}).m, vs([]).m);
  close(vs([fog]).m, vs([]).m);
  const malignance = {...hit, ultimate: true, seconds: 1};
  close(vs([fog], {malignance}, mr).m - vs([fog], null, mr).m, 64.5 / 1.5);
  for (const e of [{id: 'B'}, {seconds: 0}, {ultimate: false}]) close(vs([fog], {malignance: {...malignance, ...e}}, mr).m, vs([], null, mr).m);
  close(vs([fog], {malignance: {...malignance, seconds: 4}}).m - vs([fog]).m, 64.5 * 3);
});

test('Bão Tố chỉ gây sát thương cho đích còn sống sau khoảng trễ và đã đủ ngưỡng', () => {
  const {vs} = setup(), squall = {...hit, ready: true, hp: 1000, window: 2, elapsed: 2};
  close(vs([surge]).m, vs([]).m);
  close(vs([surge], {squall}).m, vs([]).m + 134);
  for (const e of [{id: 'B'}, {elapsed: 1.99}, {damage: 249}, {diedAfter: 1}]) close(vs([surge], {squall: {...squall, ...e}}).m, vs([]).m);
});

test('máu hút từ Quyền Trượng Ác Thần bắt đầu khi đủ tầng, không cộng lại khi trạng thái đã rõ', () => {
  const {vs} = setup('t100');
  for (const [state, amp, vamp] of [[null, 5.5, 3], [{combatSeconds: 0}, 0, 0], [{combatSeconds: 4}, 8, 6]]) {
    const out = vs([rift], state);
    close(out.t, 95 * (1 + amp / 100));
    close(out.heal, (out.p + out.t) * vamp / 100);
  }
});

test('Huyết Tự không hạ kháng trước lần phép đầu tiên, chỉ hữu ích ở lần trúng tiếp theo', () => {
  const mr = {...dummy, mr: 100};
  const first = setup().vs;
  close(first([curse], null, mr).m, first([], null, mr).m);
  const chain = setup('m100', {Q: 'm100 cd4'}).vs;
  const drop = chain([curse], null, mr, ['mshred']);
  assert.ok(chain([curse], null, mr).m > drop.m);
  assert.ok(chain([curse], null, mr).m < chain([curse]).m / 1.7);
});

test('đòn kế tiếp và chiêu theo giây không phải lần tung chiêu thường. Mỗi đòn cường hóa được tính một lần', () => {
  const empowered = setup('n:m100').vs;
  close(empowered([echo]).m, 100 + 89);
  close(empowered([torch]).m, 100);
  close(empowered([orb], null, {...dummy, currentHp: 399}).m, 120);
  close(setup('n:m50 n:m50').vs([mask]).m, (100 + 60) * 1.045);
  const zone = setup('s:m100').vs;
  close(zone([torch]).m - zone([]).m, 0.95 * 21.6 * 3);
  const usual = setup('m0').vs;
  for (const item of [mask, echo, torch]) close(usual([item]).m, 0);
});

test('tách trường hợp đang hồi hoặc chí mạng chưa rõ tương tác, không dùng lại dấu đã cũ', () => {
  const low = {...dummy, currentHp: 200};
  const critical = setup('m100 cancrit').vs;
  close(critical([orb, '=crit100'], null, low).m, critical([orb, '=crit100']).m);
  const {vs} = setup();
  close(vs([echo], {echoReady: false}).m, vs([]).m);
  const e = {...hit, ready: true, hp: 1000, window: 2, elapsed: 10};
  close(vs([surge], {squall: e}).m, vs([]).m);
});

test('Hỏa Khuẩn chỉ hồi nhanh chiêu cuối, tác động vào số lần dùng khi đánh quái đủ lâu', () => {
  const ult = setup('m100 cd30').dps, basic = setup('', {W: 'm100 cd30'}).dps;
  close(ult([fog], 3000), ult(['=haste35'], 3000));
  close(basic([fog], 3000), basic(['=haste15'], 3000));
});

test('mọi cặp tướng–đường, thử từng món riêng, bỏ hiệu ứng chưa có điều kiện và đổi riêng đích Bão Tố', () => {
  // Các chỉ số giữ lại từ ảnh, bỏ toàn bộ phần kích hoạt của từng món.
  const plain = {
    [focus]: '=ap80 haste25', [orb]: '=ap110 flatmpen15', [surge]: '=ap90 msp6 flatmpen15',
    'Cosmic Drive': '=hp300 ap70 msp4 haste25', [fog]: '=ap90 haste15 mana500 ultah20',
    "Mejai's Soulstealer": '=hp70 ap25',
  };
  const target = {...dummy, hp: 4000, armor: 180, mr: 130};
  const squall = {...hit, ready: true, hp: 4000, damage: 1000, window: 2.5, elapsed: 2};
  let pairs = 0;
  for (const [name, lanes] of Object.entries(builds)) for (const [lane, {boots, runes}] of Object.entries(lanes)) {
    pairs++;
    const equip = (item, state) => unit(core, name, [boots, ...runes, item], null, state);
    for (const item of [torch, mask, echo, rift, curse, ...Object.keys(plain)]) {
      const x = equip(item), actual = strike(core, x, target), low = strike(core, x, {...target, currentHp: 399});
      for (const value of [...Object.values(actual), ...Object.values(low), grind(core, x, target)]) {
        assert.ok(Number.isFinite(value) && value >= 0, [name, lane, item, value].join(' '));
      }
      if (plain[item]) {
        const without = strike(core, equip(plain[item]), target);
        for (const [key, value] of Object.entries(actual)) close(value, without[key]);
      }
      if (item === surge) {
        assert.ok(strike(core, equip(item, {squall}), target).m > actual.m, name);
        close(strike(core, equip(item, {squall: {...squall, id: 'other'}}), target).m, actual.m);
      }
    }
  }
  assert.equal(pairs, 207);
});
