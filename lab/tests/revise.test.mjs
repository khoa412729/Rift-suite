import test from 'node:test';
import assert from 'node:assert/strict';
import {loadData} from '../../app/build.mjs';
import {read} from '../read.js';
import {change, locate, revised, sound} from '../revise.js';

const core = loadData().core;
/** Các dòng của một tướng hay món: [tên chiêu, dòng, dòng…]. */
const blocks = (...l) => l.map(([title, ...lines]) => ({title, lines: lines.map(change)}));
const found = (entry, ...l) => locate(entry, blocks(...l)).facts.map(f => `${f.key} ${f.was} > ${f.now}`);
const KIT = {base: '600~2280 60~116 34~104 30~58 0.8~1.0 340 545 0.625', P: 'as30', Q: 'm50~155+30ap slow20~35x1 group r900 cd10~8.5', W: 'shield60~180+30ap ally cd12', E: 'p10~100+65ad*2 heal11~20ad dash cd12~9', R: 'm150~350+100ap stun1.5 group cd110~90'};

test('đọc một dòng "trước → sau", tiếng Anh và tiếng Việt', () => {
  assert.deepEqual(change('Cooldown: 10/9.5/9/8.5s → 8/7/6/5s'), {label: 'cooldown', from: [{L: '', v: [10, 8.5], unit: '', ranks: 4, pct: false}], to: [{L: '', v: [8, 5], unit: '', ranks: 4, pct: false}]});
  assert.deepEqual(change('Hồi Chiêu: 10/9,5/9/8,5 giây → 8/7/6/5 giây').from[0].v, [10, 8.5]);
  assert.deepEqual(change('Damage: 50 / 85 / 120 / 155 + 30% Ability Power → 60 / 105 / 150 / 195 + 50% Ability Power').to.map(x => [x.v, x.unit]), [[[60, 195], ''], [[50, 50], 'ap']]);
  assert.deepEqual(change('Sát Thương: 50/155 + 25% Sức Mạnh Công Kích Cộng Thêm → 55/175 + 30% Sức Mạnh Công Kích Cộng Thêm').from[1].unit, 'bad');
  assert.deepEqual(change('Healing: 27–160 (based on level) → 30–226 (based on level)').to[0], {L: 'L', v: [30, 226], unit: '', ranks: 2, pct: false});
  assert.equal(change('Slow: 20% / 25% / 30% / 35% → 20% at all levels').to[0].v[1], 20);
  assert.equal(change('Không có mũi tên'), null);
  assert.equal(change('Passive: Old text → removed'), null, 'không có số thì không đổi được số');
});

test('tìm đúng chiêu và đúng con số trong Core, không cần biết tên chiêu', () => {
  assert.deepEqual(found(KIT, ['Sóng Nước', 'Cooldown: 10/9.5/9/8.5s → 8/7/6/5s']), ['Q cd10~8.5 > cd8~5']);
  assert.deepEqual(found(KIT, ['Glitter', 'Damage: 50/85/120/155 + 30% Ability Power → 60/105/150/195 + 50% Ability Power']), ['Q m50~155+30ap > m60~195+50ap']);
  assert.deepEqual(found(KIT, ['Bùa', 'Shield Ability Power ratio: 30% Ability Power → 40% Ability Power']), ['W shield60~180+30ap > shield60~180+40ap']);
  assert.deepEqual(found(KIT, ['Lướt', 'Attack Damage Ratio: 65% → 80%', 'Healing: 11%/14%/17%/20% Attack Damage → 9%/11%/13%/15% Attack Damage']), ['E p10~100+65ad*2 > p10~100+80ad*2', 'E heal11~20ad > heal9~15ad']);
  assert.deepEqual(found(KIT, ['Lướt', 'Healing: 11%/14%/17%/20% → 9%/11%/13%/15%']), ['E heal11~20ad > heal9~15ad'], 'patch notes bỏ quên đơn vị');
  assert.deepEqual(found(KIT, ['Băng', 'Slow: 20%/25%/30%/35% → 20% at all levels', 'Slow Duration: 1s → 1.2s']), ['Q slow20~35x1 > slow20x1', 'Q slow20x1 > slow20x1.2']);
  assert.deepEqual(found(KIT, ['Bão', 'Stun Duration: 1.5s → 1.25s', 'Thời gian hồi chiêu: 110/100/90 giây → 100/90/80 giây']), ['R stun1.5 > stun1.25', 'R cd110~90 > cd100~80']);
  assert.deepEqual(found(KIT, ['Nội tại', 'Attack Speed: 30% → 35%']), ['P as30 > as35']);
});

test('chỉ số cơ bản: cả phần tăng theo cấp', () => {
  assert.deepEqual(found(KIT, ['Base Stats', 'Base Armor: 34 → 30', 'Armor per Level: 5 → 4', 'Movement Speed: 3.4 → 3.45', 'Base Attack Range: 5.45 → 5.75']),
    ['armor 34~104 > 30~100', 'armor 30~100 > 30~86', 'ms 340 > 345', 'range 545 > 575']);
  assert.deepEqual(found(KIT, ['Chỉ Số Cơ Bản', 'Máu Cơ Bản: 600 → 630', 'Sức Mạnh Công Kích mỗi Cấp: 4 → 5', 'Kháng Phép Cơ Bản: 30 → 34']), ['hp 600~2280 > 630~2310', 'ad 60~116 > 60~130', 'mr 30~58 > 34~62']);
  assert.deepEqual(found(KIT, ['Base Stats', 'Health Regen per level: 9 → 12', 'Base Mana Regen: 12 → 10']), []);
});

test('không chắc thì bỏ qua: hai chiêu cùng khớp, số cũ không đúng, chỉ dành cho quái và lính', () => {
  const two = {...KIT, Q: 'm50~155+30ap cd12', W: 'shield60~180+30ap cd12'};
  assert.deepEqual(found(two, ['Bùa', 'Cooldown: 12s → 10s']), []);
  assert.deepEqual(found(two, ['Bùa', 'Cooldown: 12s → 10s', 'Shield: 60/100/140/180 → 70/110/150/190']), ['W cd12 > cd10', 'W shield60~180+30ap > shield70~190+30ap'], 'dòng khác của cùng chiêu cho biết là chiêu nào');
  assert.deepEqual(found(KIT, ['Bão', 'Cooldown: 80/70/60s → 70/60/50s']), []);
  assert.deepEqual(found(KIT, ['Bão', 'Damage to Monsters: 50/85/120/155 → 60/105/150/195']), []);
  assert.deepEqual(found(KIT, ['Bão', 'Cooldown Refund: 12s → 10s']), []);
  assert.deepEqual(found(KIT, ['Bão', 'Slow: 60/85/110/130% → 60%']), [], 'không có làm chậm mang số đó');
  assert.deepEqual(found(KIT, ['Lướt', 'Attack Damage Ratio: 30% → 45%']), [], 'số trùng nhưng là phần theo sức mạnh phép thuật');
  const r = locate(KIT, blocks(['Bão', 'Cooldown: 120/110/100s → 110/100/90s', 'Tốc độ đường đạn: 12 → 16']));
  assert.deepEqual([r.facts.length, r.missed], [0, 2], 'Core không giữ số cũ thì không đổi');
});

test('trang bị: giá, chỉ số và hiệu ứng', () => {
  const axe = 'gold2800 ad40 as25 hp250 a:p8/6cur o:m100+10ap cd30';
  assert.deepEqual(found(axe, ['Base Stats', 'Price: 2800 → 2900', 'Health: 250 → 300', 'Attack Damage: 40 → 45'], ['Lửa', 'Damage: 100 + 10% Ability Power → 110 + 15% Ability Power'], ['Gươm', 'Melee Damage: 8% → 9%']),
    [' gold2800 > gold2900', ' hp250 > hp300', ' ad40 > ad45', ' o:m100+10ap > o:m110+15ap', ' a:p8/6cur > a:p9/6cur']);
});

test('đổi Core: chỉ đúng tướng, món bị chỉnh; dùng hai lần không đổi thêm; bản gốc giữ nguyên', () => {
  const list = {champions: [{name: 'Fizz', facts: [{key: 'W', was: 'cd8~5', now: 'cd7~4'}, {key: 'armor', was: '34~104', now: '30~100'}]}], items: [{name: 'Stormsurge', facts: [{key: '', was: 'gold2900', now: 'gold2800'}]}]};
  const next = revised(core, list), diff = kind => Object.keys(core[kind]).filter(n => JSON.stringify(core[kind][n]) !== JSON.stringify(next[kind][n]));
  assert.deepEqual(diff('champions'), ['Fizz']);
  assert.deepEqual(diff('items'), ['Stormsurge']);
  assert.match(next.champions.Fizz.W, / cd7~4( |$)/);
  assert.match(next.champions.Fizz.base, / 30~100 /);
  assert.deepEqual(revised(next, list), next);
  assert.equal(next.yard, core);
  assert.match(core.champions.Fizz.W, / cd8~5( |$)/);
  assert.deepEqual(revised(core, {champions: [{name: 'Không có', facts: [{key: 'Q', was: 'cd1', now: 'cd2'}]}, {name: 'Fizz', facts: [{key: 'Q', was: 'cd99', now: 'cd2'}]}], items: []}), {...core, yard: core});
});

test('viết lại ký hiệu nào của Core cũng không làm mất gì', () => {
  const all = [...Object.values(core.champions).flatMap(c => ['P', 'Q', 'W', 'E', 'R'].map(k => c[k])), ...Object.values(core.items)];
  for (const text of all) {
    // Tăng rồi trả lại từng mục: phải ra đúng dòng ban đầu.
    for (const cd of text.match(/(?<= |^)cd[\d.~]+/g) ?? []) {
      const [a, b] = cd.slice(2).split('~'), line = (x, y) => y ? `${x}/${y}` : x, there = locate(text, [{title: '', lines: [change(`Cooldown: ${line(a, b)}s → ${line(Number(a) + 1, b && Number(b) + 1)}s`)]}]).facts;
      assert.equal(there.length, 1, text);
      const [{was, now}] = there;
      assert.equal(was, cd);
      assert.ok(!read(text.replace(was, now)).unknown.length, now);
    }
  }
});

test('mức tiêu hao năng lượng: đổi đúng mức tiêu hao, không đụng con số trùng ở chỗ khác', () => {
  const kit = {...KIT, W: 'shield60~180+30ap ally cd12 mp30', E: 'p10~100+65ad*2 heal11~20ad dash cd12~9 mp55~70'};
  assert.deepEqual(found(kit, ['Golden Aegis', 'Mana Cost: 30 → 15']), ['W mp30 > mp15']);
  assert.deepEqual(found(kit, ['Snowball', 'Năng lượng tiêu hao: 55/60/65/70 → 25/30/35/40']), ['E mp55~70 > mp25~40']);
  assert.deepEqual(found(KIT, ['Khác', 'Mana Cost: 50/85/120/155 → 25/30/35/40']), [], 'Core không ghi mức tiêu hao đó thì không đổi sát thương');
});

test('khác đơn vị hay dòng thiếu rõ ràng thì không ghi đè con số trùng tình cờ', () => {
  for (const line of [
    'Damage: 50/85/120/155 + 30% Ability Power → 60/105/150/195 + 50% Attack Damage',
    'Làm chậm: 20%/25%/30%/35% → 30 giây',
    'Cooldown: 10/9.5/9/8.5s → 8.5.1s',
    'Cooldown: 10/9.5/9/8.5s → 8s → 6s',
  ]) assert.deepEqual(found(KIT, ['Glitter', line]), [], line);
  for (const line of ['Base Attack Range: 5.45 → 575', 'Movement Speed: 340 → 3.45', 'Base Armor: 34 → 31 + 5%']) {
    assert.deepEqual(found(KIT, ['Base Stats', line]), [], line);
  }
});

test('đọc lại bản lưu chỉ được đổi phần số, giữ loại, đơn vị và số hợp lệ', () => {
  for (const [key, was, now] of [
    ['armor', '34~104', '..'], ['ms', '340', '341~345'], ['ratio', '0.625', '0.7~0.8'],
    ['Q', 'cd10~8.5', 'cd..'], ['Q', 'cd10~8.5', 'cd1~2~3'], ['Q', 'cd10~8.5', 'stun7'],
    ['Q', 'm50~155+30ap', 'm50~155+30ad'], ['Q', 'm50~155+30ap', 'm50~155+3..2ap'],
    ['', 'o:m140+20ap', 'a:m150+20ap'], ['', 'gold2800', 'gold2.3.4'],
  ]) assert.equal(sound(Boolean(key), {key, was, now}), false, now);
  for (const [key, was, now] of [['Q', 'slow20~35x1', 'slow20x1.2'], ['ms', '340', '345'], ['', 'gold2800', 'gold3000']]) {
    assert.equal(sound(Boolean(key), {key, was, now}), true, now);
  }
});

test('đọc được thay đổi nhỏ hơn sai số làm tròn khi con số gốc khớp chính xác', () => {
  const patch = ['Tích lượt', 'Cooldown: 12.5/12/11/10.5s → 13/12.5/11.5/11s'];
  assert.deepEqual(found({W: 'cd12.5~10.5'}, patch), ['W cd12.5~10.5 > cd13~11']);
  assert.deepEqual(found({W: 'cd12.4~10.4'}, patch), []);
  assert.deepEqual(found({W: 'cd12.5~10.5', Q: 'cd12~10'}, patch), ['W cd12.5~10.5 > cd13~11']);
  assert.deepEqual(found({W: 'cd12.5~10.5', Q: 'cd12.5~10.5'}, patch), []);
  const slow = ['Làm chậm', 'Slow duration: 1.5s → 1.51s'];
  assert.deepEqual(found({W: 'slow40x1.5'}, slow), ['W slow40x1.5 > slow40x1.51']);
  assert.deepEqual(found({W: 'slow40x1.49'}, slow), []);
  assert.deepEqual(found({W: 'cd12.5~10.5'}, ['Tích lượt', 'Cooldown: 12.5/12/11/10.5s → 12.5/11.5/11/10.5s']), []);
});

test('sửa phần trăm máu trong công thức có hệ số kép, giữ nguyên hệ số và dấu ước lượng', () => {
  const cases = [
    ['Fiddlesticks', 'Q', '4/5/6/7% current health → 5/6/7/8% current health', 'm4~7cur+1.5apcur', 'm5~8cur+1.5apcur'],
    ['Lillia', 'P', '6% max health → 7% max health', 'c:m6max+1.2apmax?', 'c:m7max+1.2apmax?'],
    ['Ambessa', 'R', '10/17.5/25% missing health → 12/20/28% missing health', 'p200~400+10~25miss+5badmiss+5apmiss', 'p200~400+12~28miss+5badmiss+5apmiss'],
  ];
  for (const [name, key, line, was, now] of cases) {
    const entry = core.champions[name], facts = locate(entry, blocks([key, 'Damage: ' + line])).facts;
    assert.deepEqual(facts, [{key, was, now}], name);
    assert.equal(revised(core, {champions: [{name, facts}]}).champions[name][key], entry[key].replace(was, now));
  }
  for (const value of ['1.5% AP → 2% AP', '1.5% current health → 2% current health', '1.5% → 2%']) {
    assert.deepEqual(found(core.champions.Fiddlesticks, ['Q', 'Damage: ' + value]), [], value);
  }
});

test('cập nhật đúng loại hút máu, giữ điều kiện và không thay số trùng của loại khác', () => {
  const update = (name, line) => locate(core.champions[name], [{title: name, lines: [change(line)]}]).facts;
  const morgana = [{key: 'P', was: 'spellvamp20', now: 'spellvamp15'}], nasus = [{key: 'P', was: 'physvampL6~24', now: 'physvampL5~20'}];
  for (const line of ['Spell Vamp: 20% → 15%', 'Ability Vamp: 20% → 15%', 'Hút máu từ kỹ năng: 20% → 15%', 'Healing: 20% → 15%']) assert.deepEqual(update('Morgana', line), morgana, line);
  for (const line of ['Physical Vamp: 20% → 15%', 'Omnivamp: 20% → 15%']) assert.deepEqual(update('Morgana', line), [], line);
  for (const line of ['Physical Vamp: 6/12/18/24% → 5/10/15/20%', 'Hút máu vật lý: 6/12/18/24% → 5/10/15/20%']) assert.deepEqual(update('Nasus', line), nasus, line);
  for (const line of ['Hút máu toàn phần: 6/12/18/24% → 5/10/15/20%', 'Spell Vamp: 6/12/18/24% → 5/10/15/20%']) assert.deepEqual(update('Nasus', line), [], line);
  assert.deepEqual(update('Ambessa', 'Hút máu từ kỹ năng: 12,5/15/17,5% → 13/16/18%'), [{key: 'R', was: 'perm:spellvamp12.5~17.5', now: 'perm:spellvamp13~18'}]);
  assert.deepEqual(update('Vayne', 'Omnivamp: 10% → 8%'), [{key: 'W', was: 'vamp10', now: 'vamp8'}]);
});

test('dòng chỉ ghi "hồi máu" đổi được phần hồi theo sát thương dù chỉ có một con số', () => {
  const update = (name, line) => locate(core.champions[name], [{title: name, lines: [change(line)]}]).facts;
  assert.deepEqual(update('Camille', 'Healing: 80% → 70%'), [{key: 'W', was: 'leech80', now: 'leech70'}]);
  assert.deepEqual(update('Fiddlesticks', 'Hồi máu: 40/45/50/55% → 35/40/45/50%'), [{key: 'W', was: 'rawleech40~55', now: 'rawleech35~50'}]);
  assert.deepEqual(update('Lee Sin', 'Healing: 20/30/40/50% → 15/25/35/45%'), [{key: 'W', was: 'hitvamp20~50', now: 'hitvamp15~45'}]);
});
