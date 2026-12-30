import test from 'node:test';
import assert from 'node:assert/strict';
import {data, LANES, draft, randomDraft, wordCount} from './load.mjs';
import {makeBuild} from '../src/build.js';
import {earlyPart} from '../src/tell.js';

const five = l => Object.fromEntries(LANES.map((k, i) => [k, l[i]]).filter(([, n]) => n));
const build = (lane, me, allies, enemies) => makeBuild(data, draft({lane, me, allies: five(allies), enemies: five(enemies)}));
const names = b => b.items.map(i => i.name);
const boots = b => names(b).find(n => data.items[n].boots);
const noted = b => b.items.filter(i => i.note);

test('chưa biết địch: đúng bộ gốc, giày đứng thứ hai, không bịa lý do', () => {
  const b = build('dragon', 'Jinx', [], []);
  assert.deepEqual(names(b), ['Yun Tal Wildarrows', "Berserker's Greaves", 'Infinity Edge', "Runaan's Hurricane", "Lord Dominik's Regard", 'Bloodthirster']);
  assert.equal(noted(b).length, 0);
  assert.equal(b.runes.length, 5);
  assert.deepEqual(b.spells, ['Flash', 'Barrier']);
  assert.equal(b.skill, 'QWE');
});

test('B01 Master Yi gặp nhiều khống chế: thêm đồ sống sót, vẫn giữ món đánh chính', () => {
  const b = build('jungle', 'Master Yi', ['Garen', null, 'Ahri', 'Ashe', 'Lulu'], ['Jax', 'Rammus', 'Veigar', 'Jinx', 'Nautilus']);
  assert.equal(boots(b), "Mercury's Treads");
  assert.ok(names(b).includes('Kraken Slayer') && names(b).includes("Guinsoo's Rageblade"));
  assert.ok(names(b).some(n => ['Mercurial Scimitar', 'Guardian Angel'].includes(n)), names(b).join());
  // Giày, Đao Thủy Ngân và Vũ Điệu Tử Thần, vì Jax và Jinx đều gây nhiều sát thương vật lý: vẫn trong mức tối đa ba món.
  assert.ok(b.changes <= 3);
  assert.equal(names(b).slice(0, 4).join(), "Kraken Slayer,Mercury's Treads,Blade of the Ruined King,Guinsoo's Rageblade");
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

test('B06, B07 Lux: ba tướng hồi máu thì mua giảm hồi máu, hai nguồn lá chắn thì mua phá lá chắn, ghi rõ vì ai; đội thường thì không', () => {
  const note = (b, item) => b.items.find(i => i.name === item)?.note ?? '';
  const heal = build('mid', 'Lux', ['Garen', 'Vi', null, 'Ashe', 'Lulu'], ['Aatrox', 'Warwick', 'Veigar', 'Jinx', 'Soraka']);
  assert.match(note(heal, 'Morellonomicon'), /giảm hồi máu của .*Soraka/);
  assert.ok(!names(heal).includes("Oceanid's Trident"));
  const shield = build('mid', 'Lux', ['Garen', 'Vi', null, 'Ashe', 'Janna'], ['Sett', 'Lee Sin', 'Orianna', 'Jinx', 'Lulu']);
  assert.match(note(shield, "Oceanid's Trident"), /phá lá chắn của .*(Orianna|Lulu)/);
  assert.ok(!names(shield).includes('Morellonomicon'));
  const plain = names(build('mid', 'Lux', [], ['Teemo', "Kha'Zix", 'Ziggs', 'Ezreal', 'Zyra']));
  assert.ok(!plain.includes('Morellonomicon') && !plain.includes("Oceanid's Trident"), plain.join());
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
      if (/thiên về phép|chống phép/.test(it.note)) assert.ok(data.items[it.name].gives.includes('mr'), `#${i} ${it.name}`);
      if (/thiên về vật lý/.test(it.note)) assert.ok(data.items[it.name].gives.includes('armor'), `#${i} ${it.name}`);
      if (/hồi máu/.test(it.note)) assert.ok(data.items[it.name].gives.includes('antiheal'), `#${i} ${it.name}`);
      if (/lá chắn/.test(it.note)) assert.ok(data.items[it.name].gives.includes('antishield'), `#${i} ${it.name}`);
    }
  }
});

test('tướng đi đường lạ: dùng tạm bộ khác và nói rõ, đi rừng vẫn có Trừng Phạt', () => {
  const b = build('jungle', 'Garen', [], []);
  assert.match(b.why, /Chưa có bộ riêng/);
  assert.ok(b.spells.includes('Smite'));
  assert.ok(!build('mid', 'Lee Sin', [], []).spells.includes('Smite'));
});

test('1.000 đội hình ngẫu nhiên: bộ đồ mua được, tối đa ba món đổi (tướng đỡ đòn năm), ghi chú ngắn', () => {
  for (let i = 0; i < 1000; i++) {
    const d = randomDraft(i, {full: i % 2 === 0}), b = makeBuild(data, d), l = names(b), at = `#${i} ${d.me} ${l}`;
    assert.equal(l.length, 6, at);
    assert.equal(new Set(l).size, 6, at);
    assert.equal(l.filter(n => data.items[n].boots).length, 1, at);
    const g = l.map(n => data.items[n].group).filter(Boolean);
    assert.equal(new Set(g).size, g.length, at);
    assert.ok(b.changes <= (b.type === 'tank' ? 5 : 3), at);
    for (const it of noted(b)) assert.ok(wordCount(it.note) <= 6, it.note);
    if (d.lane === 'support') assert.equal(data.items[l[0]].group, 'quest', at);
    assert.ok(!b.why || wordCount(b.why) <= 20, b.why);
    assert.doesNotMatch(JSON.stringify(b), /undefined|NaN/);
  }
});

// Những điểm học lại từ app cũ.
const QUEST = ['Black Mist Scythe', 'Bulwark of the Mountain'];
test('đi đường nào cũng ra bộ đồ dùng được: món nhiệm vụ chỉ ở đường hỗ trợ, Trừng Phạt chỉ ở rừng', () => {
  for (const me of Object.keys(data.builds)) {
    for (const lane of LANES) {
      const b = makeBuild(data, draft({lane, me})), names = b.items.map(i => i.name), at = `${me} ${lane}`;
      assert.equal(names.filter(n => QUEST.includes(n)).length, lane === 'support' ? 1 : 0, at);
      assert.equal(b.spells.includes('Smite'), lane === 'jungle', at);
      assert.equal(new Set(names).size, 6, at);
      const groups = names.map(n => data.items[n].group).filter(Boolean);
      assert.equal(new Set(groups).size, groups.length, at);
    }
  }
});

test('tướng không dùng năng lượng phép thì không mua đồ cộng năng lượng phép', () => {
  const none = ['Vladimir', 'Akali', 'Katarina', 'Garen', 'Riven', 'Renekton', 'Sett', 'Shen', 'Lee Sin', 'Dr. Mundo', 'Aatrox', 'Kennen', 'Zed', 'Rengar', 'Tryndamere', 'Yasuo', 'Yone', 'Mordekaiser', "Rek'Sai", 'Shyvana', 'Ambessa', 'Viego', 'Gnar', 'Rumble'];
  const mana = ["Archangel's Staff", 'Blackfire Torch', "Luden's Echo", 'Malignance', 'Manamune', 'Rod of Ages', "Winter's Approach", 'Iceborn Gauntlet'];
  for (const n of none) for (const [lane, b] of Object.entries(data.builds[n])) {
    assert.deepEqual([...b.items, ...(b.alt?.items ?? [])].filter(i => mana.includes(i)), [], `${n} ${lane}`);
  }
});

test('tướng tăng cường: xạ thủ đánh thường thì mua Lư Hương trước, xạ thủ dùng phép thì mua Trượng Lưu Thủy trước', () => {
  const at = (dragon, item) => makeBuild(data, draft({lane: 'support', me: 'Lulu', allies: {dragon}})).items.findIndex(i => i.name === item);
  assert.ok(at("Kog'Maw", 'Ardent Censer') < at("Kog'Maw", 'Staff of Flowing Water'));
  assert.ok(at('Ziggs', 'Staff of Flowing Water') < at('Ziggs', 'Ardent Censer'));
  const b = makeBuild(data, draft({lane: 'support', me: 'Karma', allies: {dragon: "Kog'Maw"}}));
  assert.match(b.items.find(i => i.name === 'Ardent Censer').note, /Kog'Maw/);
});

test('Malphite: đội đã có người đỡ đòn, địch mỏng thì lên phép; còn lại lên trâu', () => {
  const enemies = {baron: 'Teemo', mid: 'Ahri', dragon: 'Jinx', support: 'Lulu'};
  assert.equal(makeBuild(data, draft({lane: 'baron', me: 'Malphite', enemies, allies: {jungle: 'Amumu', mid: 'Orianna', dragon: 'Jhin'}})).type, 'mburst');
  assert.equal(makeBuild(data, draft({lane: 'baron', me: 'Malphite', enemies, allies: {jungle: 'Graves', mid: 'Orianna', dragon: 'Jhin'}})).type, 'tank');
});

test('món khởi đầu, nâng chiêu từng cấp, món nên đổi: đủ và hợp lệ ở mọi đội hình', () => {
  for (let i = 0; i < 800; i++) {
    const d = randomDraft(i, {full: i % 2 === 0});
    for (const mode of ['match', 'base', 'alt']) {
      const b = makeBuild(data, d, mode), l = names(b), at = `#${i} ${mode} ${d.me}`;
      assert.ok(data.items[b.start].start, at);
      assert.equal(b.start === 'Relic Shield' || b.start === 'Spectral Sickle', d.lane === 'support', at);
      assert.deepEqual([...b.levels.slice(0, 3)].sort(), ['E', 'Q', 'W'], at);
      assert.equal(b.levels[4], d.me === 'Jayce' ? 'Q' : 'R', at);
      assert.equal(new Set(l).size, 6, at);
      assert.ok(b.swaps.length <= 5, at);
      for (const s of b.swaps) {
        assert.ok(!l.includes(s.item) && l.includes(s.out), `${at} ${s.item}`);
        const g = l.filter(n => n !== s.out).map(n => data.items[n].group);
        assert.ok(!data.items[s.item].group || !g.includes(data.items[s.item].group), `${at} ${s.item} trùng nhóm`);
        assert.ok((Object.values(d.enemies).some(n => s.when.includes(n)) || /^Địch mua thêm (giáp|kháng phép)\.$/.test(s.when)) && wordCount(s.when) <= 14, `${at} ${s.when}`);
      }
      if (mode !== 'match') assert.equal(noted(b).length, 0, at);
    }
  }
});

test('bộ gốc và kiểu khác tách khỏi bộ theo trận', () => {
  const d = draft({lane: 'baron', me: 'Malphite', enemies: five(['Gwen', 'Diana', 'Orianna', 'Ashe', 'Soraka'])});
  const base = makeBuild(data, d, 'base'), alt = makeBuild(data, d, 'alt');
  assert.deepEqual(names(base).filter(n => !data.items[n].boots), data.builds.Malphite.baron.items);
  assert.ok(base.hasAlt && alt.type !== base.type);
});

test('ngọc phòng thủ theo đối thủ cùng đường: cấu rỉa thì Ngọn Gió Thứ Hai, dồn sát thương thì Giáp Cốt, có ghi vì ai', () => {
  const poked = build('mid', 'Ahri', [], [null, null, 'Ziggs']), burst = build('mid', 'Ahri', [], [null, null, 'Zed']);
  assert.ok(build('mid', 'Yone', [], [null, null, 'Ziggs']).runes.includes('Second Wind'));
  assert.match(build('mid', 'Yone', [], [null, null, 'Ziggs']).notes['Second Wind'], /Ziggs/);
  assert.ok(build('mid', 'Yone', [], [null, null, 'Zed']).runes.includes('Bone Plating'));
  assert.deepEqual(build('mid', 'Yone', [], [null, null, 'Zed']).notes, {}, 'không đổi gì thì không giải thích');
  const tank = build('baron', 'Ornn', [], ['Renekton']);
  assert.ok(tank.runes.includes('Bone Plating') && !tank.runes.includes('Second Wind'));
  assert.match(tank.notes['Bone Plating'], /Renekton/);
  for (const b of [poked, burst]) assert.equal(new Set(b.runes).size, 5, 'tướng không dùng hai ngọc này thì giữ nguyên');
  assert.ok(build('dragon', 'Jinx', [], [null, null, null, 'Caitlyn', 'Leona']).runes.join() === build('dragon', 'Jinx', [], []).runes.join(), 'đường Rồng có người lao vào thì không đổi');
  assert.ok(build('jungle', 'Vi', [], [null, 'Lee Sin', 'Ziggs', 'Caitlyn', 'Karma']).runes.includes('Bone Plating'), 'đi rừng không đấu đường nên không đổi');
  assert.ok(makeBuild(data, draft({lane: 'mid', me: 'Yone', enemies: {mid: 'Ziggs'}}), 'base').runes.includes('Bone Plating'), 'xem bộ mặc định thì giữ mặc định');
});

test('phép bổ trợ theo trận có ghi lý do', () => {
  const locked = build('dragon', 'Jinx', [], ['Malphite', 'Amumu', 'Ahri', 'Ashe', 'Leona']);
  assert.deepEqual(locked.spells, ['Flash', 'Cleanse']);
  assert.match(locked.notes.Cleanse, /khống chế/);
  assert.ok(!names(locked).includes('Mercurial Scimitar'), 'đã có phép giải khống chế thì trang bị giải khống chế chỉ là phương án tình huống');
  const peel = build('support', 'Alistar', [null, null, null, 'Jinx'], ['Camille', 'Vi', 'Zed', 'Kai\'Sa', 'Pyke']);
  assert.equal(peel.spells[1], 'Exhaust');
  assert.match(peel.notes.Exhaust, /áp sát/);
  assert.deepEqual(build('dragon', 'Jinx', [], []).spells, ['Flash', 'Barrier']);
});

test('món mua vì một tướng địch: chỉ ra thành phần nên mua sớm, giá bao nhiêu, đã có gì', () => {
  const early = (b, item) => b.items.find(i => i.name === item)?.early;
  const zed = build('mid', 'Ahri', [], ['Tryndamere', "Kha'Zix", 'Zed', 'Draven', 'Pyke']);
  assert.deepEqual(early(zed, "Zhonya's Hourglass"), {name: "Seeker's Armguard", gold: 1400, whole: true, text: 'Nên mua sớm Giáp Tay Seeker: 1.400 vàng đã có ngưng đọng.'});
  const heal = build('mid', 'Lux', ['Garen', 'Vi', null, 'Ashe', 'Lulu'], ['Aatrox', 'Warwick', 'Veigar', 'Jinx', 'Soraka']);
  assert.equal(early(heal, 'Morellonomicon').text, 'Mua sớm Ngọc Quên Lãng (900 vàng) giảm 40% hồi máu, nâng cấp lên 50%.');
  assert.ok(build('mid', 'Ahri', [], []).items.every(i => !i.early), 'chưa biết địch thì không có gì phải mua sớm');
  let whole = 0, some = 0;
  for (let i = 0; i < 200; i++) for (const x of makeBuild(data, randomDraft(i + 40)).items) if (x.early) {
    some++; whole += x.early.whole;
    assert.ok(x.note, `#${i} ${x.name}: chỉ nói về món mua vì trận này`);
    assert.ok(data.core.shop.paths[x.name].includes(x.early.name), `#${i} ${x.name} không ghép từ ${x.early.name}`);
    assert.ok(wordCount(x.early.text) <= 16, x.early.text);
  }
  assert.ok(whole > 20 && some > whole, `${whole} ${some}`);
});

test('tướng đẩy lẻ gặp đối thủ khó cản: đổi ngọc phòng thủ sang ngọc phá trụ; gặp đối thủ khó hoặc không đẩy lẻ thì giữ', () => {
  const at = (me, foe) => build('baron', me, [], [foe]), has = (b, r) => b.runes.includes(r);
  const easy = at('Fiora', 'Volibear');
  assert.ok(has(easy, 'Demolish') && !has(easy, 'Bone Plating'), easy.runes.join());
  assert.match(easy.notes.Demolish, /Volibear/);
  assert.ok(!has(at('Fiora', 'Jax'), 'Demolish') && !has(at('Malphite', 'Volibear'), 'Demolish') && !has(build('baron', 'Fiora', [], []), 'Demolish'));
  for (const b of [easy]) assert.equal(new Set(b.runes).size, 5);
});

test('đã khắc chế hồi máu thì không gợi ý đổi thêm món cùng hiệu ứng', () => {
  const heals = n => data.items[n].gives.includes('antiheal'), enemies = ['Aatrox', 'Warwick', 'Vladimir', 'Samira', 'Soraka'];
  for (const [me, lane] of [['Nasus', 'baron'], ['Senna', 'support'], ['Urgot', 'baron']]) {
    const b = build(lane, me, [], enemies), have = names(b);
    assert.equal(have.filter(heals).length, 1, me);
    for (const {out, item} of b.swaps) assert.ok([...have.filter(n => n !== out), item].filter(heals).length <= 1, `${me} đổi ${out} lấy ${item}`);
  }
});

test('mua sớm giảm hồi máu theo đúng cường độ của thành phần và món hoàn chỉnh', () => {
  const item = 'Morellonomicon', part = 'Oblivion Orb';
  for (const name of [item, 'Mortal Reminder', 'Thornmail', 'Chempunk Chainsword']) {
    const {text} = earlyPart(data, name, 'heal');
    assert.match(text, /giảm 40% hồi máu, nâng cấp lên 50%\./);
    assert.ok(wordCount(text) <= 16, text);
  }
  const changed = structuredClone(data);
  changed.core.shop.parts[part] = changed.core.shop.parts[part].replace('grievous40', 'grievous35');
  changed.core.items[item] = changed.core.items[item].replace('grievous50', 'grievous45');
  assert.match(earlyPart(changed, item, 'heal').text, /giảm 35% hồi máu, nâng cấp lên 45%\./);
});

test('đỡ đòn mượn bộ đi hỗ trợ giữ món nhiệm vụ ở đầu kể cả khi cần đổi giáp', () => {
  const d = draft({lane: 'support', me: 'Rammus', allies: five(['Renekton', 'Vi', 'Orianna', 'Xayah']), enemies: five(['Vex', 'Ziggs', 'Syndra', 'Vladimir', 'Brand'])});
  const base = makeBuild(data, d, 'base');
  assert.equal(base.type, 'tank');
  assert.equal(data.items[base.items[0].name].group, 'quest');
  for (const mode of ['match', 'ahead', 'behind']) {
    const b = makeBuild(data, d, mode), picked = names(b);
    assert.equal(picked[0], base.items[0].name, mode);
    assert.equal(picked.filter(n => data.items[n].group === 'quest').length, 1, mode);
    assert.equal(new Set(picked).size, 6, mode);
    assert.ok(!b.spells.includes('Smite'), mode);
  }
});
