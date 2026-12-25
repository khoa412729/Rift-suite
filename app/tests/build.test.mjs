import test from 'node:test';
import assert from 'node:assert/strict';
import {data, LANES, draft, randomDraft, wordCount} from './load.mjs';
import {makeBuild} from '../src/build.js';

const five = l => Object.fromEntries(LANES.map((k, i) => [k, l[i]]).filter(([, n]) => n));
const build = (lane, me, allies, enemies) => makeBuild(data, draft({lane, me, allies: five(allies), enemies: five(enemies)}));
const names = b => b.items.map(i => i.name);
const boots = b => names(b).find(n => data.items[n].boots);
const noted = b => b.items.filter(i => i.note);

test('chưa biết địch: đúng bộ gốc, giày đứng thứ hai, không bịa lý do', () => {
  const b = build('dragon', 'Jinx', [], []);
  assert.deepEqual(names(b), ['Yun Tal Wildarrows', "Berserker's Greaves", 'Infinity Edge', "Runaan's Hurricane", "Lord Dominik's Regard", 'Bloodthirster']);
  assert.equal(noted(b).length, 0);
  assert.equal(b.swap, null);
  assert.equal(b.runes.length, 5);
  assert.deepEqual(b.spells, ['Flash', 'Barrier']);
  assert.equal(b.skill, 'QWE');
});

test('B01 Master Yi gặp nhiều khống chế: thêm đồ sống sót, vẫn giữ món đánh chính', () => {
  const b = build('jungle', 'Master Yi', ['Garen', null, 'Ahri', 'Ashe', 'Lulu'], ['Jax', 'Rammus', 'Veigar', 'Jinx', 'Nautilus']);
  assert.equal(boots(b), "Mercury's Treads");
  assert.ok(names(b).includes('Kraken Slayer') && names(b).includes("Guinsoo's Rageblade"));
  assert.ok(names(b).some(n => ['Mercurial Scimitar', 'Guardian Angel'].includes(n)), names(b).join());
  assert.ok(b.changes <= 2);
});

test('B02 Varus gặp ba tướng trâu: có Gươm Suy Vong', () => {
  assert.ok(names(build('dragon', 'Varus', ['Garen', 'Vi', 'Ahri', null, 'Lulu'], ['Ornn', 'Rammus', 'Galio', 'Ezreal', 'Nautilus'])).slice(0, 4).includes('Blade of the Ruined King'));
});

test('B03, B04 Jarvan IV: đội không có người đỡ đòn thì lên trâu, có Malphite rồi thì lên đánh', () => {
  const tank = build('jungle', 'Jarvan IV', ['Teemo', null, 'Lux', 'Jinx', 'Soraka'], ['Darius', 'Vi', 'Ahri', 'Ashe', 'Nautilus']);
  assert.equal(tank.type, 'tank');
  assert.match(tank.why, /đỡ đòn/);
  assert.equal(build('jungle', 'Jarvan IV', ['Malphite', null, 'Lux', 'Jinx', 'Soraka'], ['Nasus', 'Evelynn', 'Veigar', 'Ashe', 'Janna']).type, 'fig');
});

test('B06, B07 Lux: giảm hồi máu và phá khiên chỉ là món thay khi cần, không ép mua', () => {
  const heal = build('mid', 'Lux', ['Garen', 'Vi', null, 'Ashe', 'Lulu'], ['Aatrox', 'Warwick', 'Veigar', 'Jinx', 'Soraka']);
  assert.match(heal.swap, /Quỷ Thư Morello/);
  assert.ok(!names(heal).includes('Morellonomicon'));
  const shield = build('mid', 'Lux', ['Garen', 'Vi', null, 'Ashe', 'Janna'], ['Sett', 'Lee Sin', 'Orianna', 'Jinx', 'Lulu']);
  assert.match(shield.swap, /Đinh Ba Hải Tinh/);
  assert.ok(!names(shield).includes("Oceanid's Trident"));
});

test('H07 Kayn gặp nhiều tướng trâu: dạng Darkin, còn lại là Sát Thủ', () => {
  const b = build('jungle', 'Kayn', ['Garen', null, 'Ahri', 'Jinx', 'Lulu'], ['Ornn', 'Rammus', null, null, 'Nautilus']);
  assert.match(b.why, /Darkin/);
  assert.match(build('jungle', 'Kayn', [], ['Teemo', null, 'Lux', 'Jinx', 'Soraka']).why, /Sát Thủ/);
});

test('H09 Miss Fortune: có đồng đội giữ người và địch mỏng thì lên xuyên giáp', () => {
  const b = build('dragon', 'Miss Fortune', ['Ornn', 'Amumu', 'Orianna', null, 'Lulu'], ['Garen', 'Lee Sin', 'Lux', 'Jinx', 'Soraka']);
  assert.equal(b.type, 'ada');
  assert.equal(build('dragon', 'Miss Fortune', [], ['Ornn', 'Rammus', 'Lux', 'Jinx', 'Soraka']).type, 'crit');
});

test('H10 Shen gặp ba nguồn phép: Giày Thủy Ngân và thêm kháng phép, không mua Tim Băng', () => {
  const b = build('baron', 'Shen', [null, 'Lee Sin', 'Ahri', 'Jinx', 'Lulu'], ['Gwen', 'Diana', 'Orianna', 'Ashe', 'Soraka']);
  assert.equal(boots(b), "Mercury's Treads");
  assert.ok(names(b).filter(n => data.items[n].gives.includes('mr')).length >= 3, names(b).join());
  assert.ok(!names(b).includes('Frozen Heart'));
});

test('đồ đổi phải khớp với lý do: nghiêng phép thì có kháng phép, nghiêng vật lý thì có giáp', () => {
  for (let i = 0; i < 1000; i++) {
    const b = makeBuild(data, randomDraft(i, {full: true}));
    for (const it of noted(b)) {
      if (/nghiêng phép/.test(it.note)) assert.ok(data.items[it.name].gives.includes('mr'), `#${i} ${it.name}`);
      if (/nghiêng vật lý/.test(it.note)) assert.ok(data.items[it.name].gives.includes('armor'), `#${i} ${it.name}`);
      if (/hồi máu/.test(it.note)) assert.ok(data.items[it.name].gives.includes('antiheal'), `#${i} ${it.name}`);
      if (/khiên/.test(it.note)) assert.ok(data.items[it.name].gives.includes('antishield'), `#${i} ${it.name}`);
    }
  }
});

test('tướng đi đường lạ: dùng tạm bộ khác và nói rõ, đi rừng vẫn có Trừng Phạt', () => {
  const b = build('jungle', 'Garen', [], []);
  assert.match(b.why, /Chưa có bộ riêng/);
  assert.ok(b.spells.includes('Smite'));
  assert.ok(!build('mid', 'Lee Sin', [], []).spells.includes('Smite'));
});

test('1.000 đội hình ngẫu nhiên: bộ đồ mua được, tối đa ba món đổi, ghi chú ngắn', () => {
  for (let i = 0; i < 1000; i++) {
    const d = randomDraft(i, {full: i % 2 === 0}), b = makeBuild(data, d), l = names(b), at = `#${i} ${d.me} ${l}`;
    assert.equal(l.length, 6, at);
    assert.equal(new Set(l).size, 6, at);
    assert.equal(l.filter(n => data.items[n].boots).length, 1, at);
    const g = l.map(n => data.items[n].group).filter(Boolean);
    assert.equal(new Set(g).size, g.length, at);
    assert.ok(b.changes <= 3, at);
    for (const it of noted(b)) assert.ok(wordCount(it.note) <= 6, it.note);
    if (d.lane === 'support') assert.equal(data.items[l[0]].group, 'quest', at);
    assert.ok(!b.why || wordCount(b.why) <= 20, b.why);
    assert.ok(!b.swap || wordCount(b.swap) <= 20, b.swap);
    assert.doesNotMatch(JSON.stringify(b), /undefined|NaN/);
  }
});
