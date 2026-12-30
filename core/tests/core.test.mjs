import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {read, baseOf, manaOf} from '../../lab/read.js';

const json = p => JSON.parse(fs.readFileSync(new URL(p, import.meta.url), 'utf8'));
const champions = json('../champions.json'), items = json('../items.json'), runes = json('../runes.json'), spells = json('../spells.json'), words = json('../words.json'), shop = json('../shop.json'), map = json('../map.json');
const app = n => json(`../../app/data/${n}.json`);
const facts = [...Object.entries(champions).flatMap(([n, r]) => 'PQWER'.split('').map(s => [`${n} ${s}`, r[s]])), ...[items, runes, spells, shop.parts, Object.fromEntries(Object.entries(shop.grown).map(([n, g]) => [g.to, g.facts])), ...['camps', 'epics', 'gains', 'towers', 'minions', 'places'].map(k => Object.fromEntries(Object.entries(map[k]).filter(([, x]) => x.facts).map(([n, x]) => [n, x.facts])))].flatMap(t => Object.entries(t))];

test('đủ tướng, trang bị, ngọc, phép mà Strat đang dùng', () => {
  assert.deepEqual(Object.keys(champions).sort(), Object.keys(app('champions')).sort());
  assert.deepEqual(Object.keys(items).sort(), Object.keys(app('items')).sort());
  assert.deepEqual(Object.keys(spells).sort(), Object.keys(app('spells')).sort());
  assert.deepEqual(Object.keys(runes).sort(), Object.keys(app('runes')).sort());
});

test('mọi dòng đều đọc được, mọi từ đều có trong bảng từ, bảng từ không có từ thừa', () => {
  const used = new Set();
  for (const [at, text] of facts) {
    assert.equal(typeof text, 'string', at);
    const f = read(text);
    assert.deepEqual(f.unknown, [], at);
    for (const w of f.has) { used.add(w); assert.ok(words[w], `${at}: "${w}" chưa có nghĩa trong words.json`); }
  }
  assert.deepEqual(Object.keys(words).filter(w => !used.has(w)), []);
});

test('chỉ số gốc hợp lý ở cả 144 tướng', () => {
  for (const [n, r] of Object.entries(champions)) {
    const b = baseOf(r.base);
    for (const [k, lo, hi] of [['hp', 400, 3200], ['ad', 40, 190], ['armor', 15, 160], ['mr', 25, 120], ['as', 0.5, 1.4], ['range', 100, 700]]) assert.ok(b[k][0] >= lo && b[k][1] <= hi && b[k][0] <= b[k][1], `${n} ${k} ${b[k]}`);
    // Bảng tốc độ đánh của Riot 7.3 ghi riêng Graves có 0% cộng thêm lúc đầu. Giữ kiểm tra cũ cho các tướng khác.
    if (n === 'Graves') {
      assert.equal(b.ratio, 0.7);
      assert.deepEqual(b.as, [0.7, Number((0.7 * (1 + 14 * 0.021)).toFixed(3))]);
      // Trúng đủ bốn viên được 144–200% sức mạnh công kích, kể cả đòn cơ bản.
      const d = read(r.P).damage[0];
      assert.equal(d.type, 'p');
      assert.deepEqual(d.when, ['a']);
      assert.deepEqual(d.terms.map(t => [t.unit, t.level, ...t.v.map(x => 100 + x)]), [['ad', true, 144, 200]]);
    } else assert.ok(b.as[0] > b.ratio * 1.03, `${n} ${b.as[0]} ${b.ratio}`);
    assert.ok(b.ms >= 300 && b.ms <= 380 && b.ratio >= 0.3 && b.ratio <= 1, `${n} ${b.ms} ${b.ratio}`);
  }
});

test('nâng bậc chiêu thì sát thương, lá chắn và hồi máu không giảm, hồi chiêu không tăng', () => {
  for (const [at, text] of facts) {
    const f = read(text), up = [...f.damage, ...['shield', 'heal', 'mend'].flatMap(w => f.effects[w] ?? [])];
    for (const d of up) for (const t of d.terms) assert.ok(t.v[1] >= t.v[0], `${at}: ${t.v}`);
    if (f.cd) assert.ok(f.cd[1] <= f.cd[0], `${at}: hồi chiêu ${f.cd}`);
  }
});

test('mọi chiêu Q, W, E, R đều có hồi chiêu, trừ chiêu ghi rõ là không hồi theo thời gian', () => {
  for (const [n, r] of Object.entries(champions)) for (const s of 'QWER') assert.match(r[s], /(^| )(cd\d|nocd( |$))/, `${n} ${s}`);
});

test('khống chế ghi trong bảng chiêu của Strat đều có trong Core', () => {
  const hard = ['stun', 'knockup', 'charm', 'fear', 'taunt', 'sleep', 'polymorph', 'suppress', 'root', 'silence', 'blind', 'pull', 'banish', 'stasis'];
  for (const [n, r] of Object.entries(app('abilities'))) for (const [s, t] of Object.entries(r)) {
    const has = read(champions[n][s]).has;
    for (const w of t.split(' ')) if (hard.includes(w)) assert.ok(has.has(w), `${n} ${s}: Core thiếu ${w}`);
  }
});

test('Core chỉ ghi dữ kiện: không có câu chữ, không có nhãn vai trò, không có điểm số', () => {
  for (const [at, text] of facts) assert.doesNotMatch(text, /[À-ỹ]|\b(front|burst|poke|dive|engage|peel|early|tank|carry|score|tier)\b/, at);
});

test('không ghi hai lần cùng một chỉ số của một trang bị, trừ khi món đó thật sự cộng thêm lần nữa', () => {
  const items = JSON.parse(fs.readFileSync(new URL('../items.json', import.meta.url))), twice = Object.entries(items).filter(([, t]) => { const w = t.split(' '); return new Set(w).size < w.length; }).map(([n]) => n);
  assert.deepEqual(twice, ['Rod of Ages']);
  assert.deepEqual(items['Rod of Ages'].split(' ').filter(w => w === 'mana400'), ['mana400', 'mana400']);
  const as = read(items['Yun Tal Wildarrows']).effects.as;
  assert.deepEqual(as.map(e => [e.when, e.terms[0].v, e.for]), [[[], [35, 35], null], [['o'], [35, 35], [6, 6]]]);
});

test('năng lượng: tướng nào có chiêu tốn năng lượng thì có lượng năng lượng, và ngược lại', () => {
  const costs = r => 'QWE'.split('').filter(k => read(r[k]).effects.mp), users = Object.entries(champions).filter(([, r]) => r.mana);
  assert.equal(users.length, 120);
  for (const [n, r] of Object.entries(champions)) {
    const m = manaOf(r.mana);
    assert.equal(Boolean(m), costs(r).length > 0, n);
    if (!m) continue;
    assert.ok(m.pool[0] >= 280 && m.pool[0] <= 520 && m.pool[1] >= 800 && m.pool[1] <= 1400, `${n} ${m.pool}`);
    assert.ok(m.regen[0] >= 5 && m.regen[0] <= m.regen[1] && m.regen[1] <= 40, `${n} ${m.regen}`);
    for (const k of costs(r)) for (const e of read(r[k]).effects.mp) assert.ok(e.terms[0].v[0] <= 130, `${n} ${k}`);
  }
  // Các mức Riot công bố khi chỉnh từng tướng ở bản đồ chính (3.3a, 5.1b, 5.1c, 6.0c). Bản 7.2c giảm mức tiêu hao của Jarvan IV, Nocturne chỉ trong AAA ARAM.
  assert.match(champions.Ekko.Q, /(^| )mp50~80( |$)/);
  assert.match(champions.Brand.E, /(^| )mp65~80( |$)/);
  assert.match(champions.Diana.Q, /(^| )mp50~65( |$)/);
  assert.match(champions.Gwen.Q, /(^| )mp35( |$)/);
  assert.match(champions['Jarvan IV'].W, /(^| )mp30( |$)/);
});

test('ngọc: đủ 52 ngọc của game, mỗi ngọc nhỏ có nhánh và hàng, con số khớp với ảnh chụp trong game ngày 10/12/2026', () => {
  const list = app('runes'), rows = {};
  assert.equal(Object.keys(runes).length, 52);
  for (const [n, r] of Object.entries(list)) if (r.tree === 'Keystone') (rows.Keystone ??= []).push(n); else { assert.ok([1, 2, 3].includes(r.row), n); (rows[`${r.tree} ${r.row}`] ??= []).push(n); }
  assert.equal(rows.Keystone.length, 13);
  assert.equal(Object.keys(rows).length, 13);
  for (const l of Object.values(rows)) assert.ok(l.length >= 3);
  // Mỗi dòng: ngọc, phần đọc được, trị số cấp 1 và cấp 15 hiện trong game.
  const cd = n => read(runes[n]).cd, hit = n => read(runes[n]).damage[0].terms[0].v, fx = (n, w) => read(runes[n]).effects[w].map(e => e.terms[0].v);
  assert.deepEqual([cd('Electrocute'), cd('Guardian'), cd('Arcane Comet'), cd('Phase Rush')], [[20, 13], [55, 25], [16, 8], [21, 7]]);
  assert.deepEqual([hit('Empowerment'), hit('Arcane Comet'), hit('Dark Harvest'), hit('Tyrant'), hit('Empowered Attack')], [[40, 165], [15, 100], [35, 35], [20, 70], [20, 60]]);
  assert.deepEqual([fx('Nullifying Orb', 'shield'), fx('Unshakeable', 'armor'), fx('Demolish', 'turret'), fx('Relentless Hunter', 'msout')], [[[60, 180]], [[3, 9]], [[85, 85]], [[10, 20]]]);
});

test('cửa hàng: công thức nào cũng ghép từ món có thật, tổng giá thành phần không vượt giá món', () => {
  const price = n => +(items[n] ?? shop.parts[n] ?? '').match(/^gold(\d+)/)?.[1], done = Object.keys(items).filter(n => !app('items')[n].start);
  assert.ok(Object.keys(shop.parts).length >= 48);
  assert.deepEqual(Object.keys(shop.parts).filter(n => items[n]), [], 'một món không vừa là thành phần vừa là trang bị hoàn chỉnh');
  // Hai món này do nhiệm vụ của đường hỗ trợ đổi thành, không mua ở cửa hàng.
  const without = done.filter(n => !shop.paths[n]).sort();
  assert.deepEqual(without, ['Black Mist Scythe', 'Bulwark of the Mountain']);
  for (const [n, list] of Object.entries(shop.paths)) {
    assert.ok(price(n), n);
    for (const p of list) assert.ok(price(p), `${n}: không có món ${p}`);
    const left = price(n) - list.reduce((s, p) => s + price(p), 0);
    assert.ok(left >= 0 && left <= 1300, `${n}: còn ${left} vàng`);
  }
  // Riot công bố ở bản 7.2 và 7.3.
  assert.deepEqual(shop.paths["Zhonya's Hourglass"], ["Seeker's Armguard", 'Needlessly Large Rod']);
  assert.deepEqual(shop.paths['Mortal Reminder'], ['Last Whisper', "Executioner's Calling", "Brawler's Gloves"]);
});

test('cửa hàng: bảy đôi giày nâng được từ phút 10, bốn món tự biến đổi khi đủ năng lượng', () => {
  const boots = Object.keys(items).filter(n => app('items')[n].boots), rows = Object.entries(shop.grown);
  assert.deepEqual(Object.keys(items).filter(n => read(items[n]).has.has('boots')).sort(), boots.sort());
  assert.deepEqual(rows.filter(([, g]) => g.from === 600).map(([n]) => n).sort(), boots.sort());
  assert.deepEqual(rows.filter(([, g]) => !g.from).map(([n]) => n).sort(), ["Archangel's Staff", 'Manamune', 'Whispering Circlet', "Winter's Approach"]);
  for (const [n, g] of rows) assert.ok(items[n] && g.to !== n && g.facts, n);
  for (const n of boots) assert.equal(+shop.grown[n].facts.match(/^gold(\d+)/)[1] - items[n].match(/^gold(\d+)/)[1], 1000, n);
});

test('bản đồ: quái, mục tiêu lớn, bùa lợi, trụ, lính và cây cối, kèm giờ xuất hiện và hồi lại', () => {
  const {camps, epics, gains, terrain, towers, minions, places, rules} = map, hp = x => read(x.facts).effects.hp[0].terms[0].v;
  assert.deepEqual([camps, epics, gains, towers, minions, places].map(t => Object.keys(t).length), [10, 5, 11, 4, 5, 6]);
  // Giờ Riot công bố ở bản 6.2 và 7.3, tính bằng giây.
  assert.deepEqual([camps['Rift Scuttler'], epics['Elemental Dragon'], epics['Rift Herald'], epics['Baron Nashor'], epics['Elder Dragon']].map(x => x.first), [90, 360, 360, 660, 1140]);
  assert.deepEqual([hp(epics['Baron Nashor']), hp(epics['Elemental Dragon']), hp(camps['Crimson Raptor'])], [[14000, 18500], [4900, 10900], [1100, 2850]]);
  for (const t of [camps, epics]) for (const [n, x] of Object.entries(t)) { const {armor, mr} = read(x.facts).effects; assert.ok(armor && mr, n); if (x.small) assert.ok(camps[x.small], n); if (x.gain) assert.ok(gains[x.gain] ?? epics[x.gain], n); }
  // Mỗi nguyên tố có bùa lợi, linh hồn và địa hình riêng.
  for (const k of Object.keys(terrain)) assert.ok(gains[`${k} Dragon`] && gains[`${k} Soul`], k);
  assert.equal(epics['Elemental Dragon'].most, Object.keys(terrain).length);
  assert.ok(rules.smite.damage.length === rules.smite.stacks.length && rules.plates.at.length === 5 && Array.isArray(map.unsure));
  // Bốn chỗ từng để ngỏ: Baron hồi lại (bản 6.0), giáp sau khi vỡ một lớp (7.3a), Rồng Nước (7.2c), thời gian biến về.
  assert.deepEqual([epics['Baron Nashor'].again, rules.plates.guard, rules.plates.for, gains['Ocean Dragon'].facts, rules.recall.channel, gains['Hand of Baron'].recall], [210, 20, 10, 's:heal0.56miss', 6, 3]);
  // Mục tiêu lớn nào hồi lại thì phải ghi giờ hồi; Sứ Giả chỉ xuất hiện một lần.
  for (const [n, x] of Object.entries(epics)) assert.ok(!x.first || x.again || x.most === 1, n);
});

test('đủ mức cấp 1 và cấp 15, thời gian hồi giảm dần, các phần tăng theo cấp không giảm', () => {
  for (const [at, text] of facts) for (const [term, v] of text.matchAll(/(?<![A-Za-z])[a-z:0-9+]*?L([\d.]+(?:~[\d.]+)?)/g)) {
    const [lo, hi] = v.split('~').map(Number);
    if (term.startsWith('legcdL')) assert.ok(hi > 0 && hi < lo, `${at}: ${text}`);
    else assert.ok(hi >= lo, `${at}: ${text}`);
  }
  const leg = read(champions.Urgot.P).effects.legcd[0].terms[0];
  assert.ok(leg.level);
  assert.deepEqual(leg.v, [15, 2]);
  // Mỗi số dưới đây có nguồn ghi trong README: thông báo 7.3b, 7.3, 6.0e, 7.1b, 7.3f.
  for (const [n, want] of Object.entries({Yasuo: 'shieldL77~630', Volibear: 'a:mL12~68+40ap', Lux: 'mL25.5~130.5+25ap', Jax: 'asL30~100', Irelia: 'a:mL10~80+20bad'})) assert.ok(champions[n].P.split(' ').includes(want), n);
});

test('chiêu lao tới, chặn lướt và phải đứng vận: ghi đủ theo ảnh trong game', () => {
  const has = (n, k, ...w) => { const f = read(champions[n][k]); for (const x of w) assert.ok(f.has.has(x), `${n} ${k} thiếu ${x}: ${champions[n][k]}`); };
  for (const [n, k] of [['Olaf', 'E'], ['Hecarim', 'E'], ["K'Santé", 'R'], ['Camille', 'R'], ['Aurora', 'E'], ['Thresh', 'Q']]) has(n, k, 'dash');
  has('Thresh', 'Q', 'needshit');
  has('Taliyah', 'E', 'ground'); has('Lissandra', 'R', 'untouchable');
  for (const [n, k] of [['Samira', 'R'], ['Aurelion Sol', 'Q'], ['Katarina', 'R']]) has(n, k, 'channel');
  // Riot 4.3d cho phép Janna di chuyển tự do sau khi bật chiêu cuối.
  has('Janna', 'R', 'push', 'group', 'mend');
  const wind = read(champions.Janna.R);
  assert.equal(wind.has.has('channel'), false);
  assert.deepEqual(wind.effects.mend[0].for, [3, 3]);
  assert.deepEqual(wind.effects.mend[0].terms.map(t => [t.unit, ...t.v]), [['', 150, 300], ['ap', 90, 90]]);
  has('Amumu', 'P', 'amp', 'exposed');
});

// Bảng đặc điểm chiêu của app (abilities.json) kể những gì đáng nói thành lời; Core kể đủ sự thật. Hai bên không được nói ngược nhau.
// Chỗ nào cố ý khác thì ghi ở đây kèm lý do; thêm một tướng mà quên một bên thì bài này báo.
const APART = {
  'cùng một việc, hai cách gọi': {trap: 'Caitlyn W, Jhin E, Jinx E, Nidalee W, Teemo R, Thresh R, Veigar E, Camille R, Mordekaiser R', guard: 'Dr. Mundo P', immune: 'Dr. Mundo P', wall: 'Mel W', weaken: 'Tryndamere W', knockup: 'Lee Sin R, Yasuo R', push: "Karma R, Poppy E, Taliyah W, Vel'Koz E", pull: 'Swain E', root: 'Singed E', invis: "Pyke W, Vayne Q, Vayne R, Kai'Sa E", dash: 'Yunara E, Yunara R, Kalista R', blink: 'Yasuo R', cleanse: 'Yone E, Garen Q', steal: 'Mordekaiser R, Viego P', undying: 'Kayle R, Kindred R, Zilean R'},
  'có thật nhưng không phải điều cần dặn đối thủ': {stun: 'Fiora W', weaken: 'Fiora W', fear: 'Fiddlesticks P, Urgot R', silence: 'Rumble P', guard: 'Pantheon E', push: 'Taliyah R', knockup: "Rek'Sai W", ground: 'Jinx E', untouchable: 'Camille R, Yuumi W', save: 'Kalista R', dash: 'Kayn R, Pantheon R'},
  'vận chiêu từ ngoài tầm hoặc không chắc bị ngắt, nên không khuyên giữ chiêu để ngắt': {channel: 'Akshan R, Caitlyn R, Fiddlesticks R, Jhin R, Master Yi W, Ryze R, Twisted Fate R, Wukong R, Yuumi R'},
};
test('làm chậm kèm theo chiêu khống chế cũng được ghi, không chỉ phần khống chế', () => {
  for (const [n, k] of [['Braum', 'R'], ['Ekko', 'W'], ['Gnar', 'R'], ['Hwei', 'E'], ['Lissandra', 'R'], ['Lulu', 'R'], ['Brand', 'R'], ['Mel', 'E'], ['Nocturne', 'W'], ['Aurelion Sol', 'R']]) assert.ok(read(champions[n][k]).has.has('slow'), `${n} ${k}`);
  assert.ok(read(champions.Fiora.W).has.has('weaken')); for (const [n, k] of [['Master Yi', 'R'], ['Garen', 'Q'], ['Nunu & Willump', 'W']]) assert.ok(read(champions[n][k]).has.has('noslow'), `${n} ${k}`);
});
test('chiêu giảm cả giáp lẫn kháng phép ghi đủ hai phần; một phần sát thương thành chuẩn thì đọc ra được phần chuẩn đó', () => {
  for (const [n, k] of [['Kayle', 'Q'], ["Kog'Maw", 'Q'], ['Corki', 'E']]) for (const w of ['shred', 'mshred']) assert.ok(read(champions[n][k]).has.has(w), `${n} ${k} ${w}`);
  for (const [n, k] of [["Vel'Koz", 'R'], ["Rek'Sai", 'E'], ['Gwen', 'Q']]) { const l = read(champions[n][k]).damage, all = t => l.filter(d => d.type === t).reduce((s, d) => s + d.times, 0); assert.equal(all('t'), all('m') + all('p'), `${n} ${k}`); }
});
test('Core và bảng đặc điểm chiêu của app không nói ngược nhau', () => {
  const tags = app('abilities'), odd = new Set(Object.values(APART).flatMap(g => Object.entries(g).flatMap(([w, l]) => l.split(', ').map(x => `${x} ${w}`)))), met = new Set(), out = [];
  const watch = ['suppress', 'stasis', 'banish', 'knockup', 'stun', 'charm', 'fear', 'taunt', 'sleep', 'polymorph', 'pull', 'push', 'root', 'trap', 'ground', 'dodge', 'blind', 'thorns', 'weaken', 'guard', 'wall', 'immune', 'cleanse', 'untouchable', 'silence', 'channel', 'save', 'undying', 'dash', 'blink', 'invis', 'steal', 'unstoppable'];
  for (const [n, r] of Object.entries(champions)) for (const k of 'PQWER') {
    const facts = read(r[k]).has, say = new Set((tags[n]?.[k] ?? '').split(' '));
    for (const w of watch) if (facts.has(w) !== say.has(w)) { const at = `${n} ${k} ${w}`; if (odd.has(at)) met.add(at); else out.push(`${at}: ${facts.has(w) ? 'chỉ Core có' : 'chỉ bảng của app có'}`); }
  }
  assert.deepEqual(out, []);
  assert.deepEqual([...odd].filter(x => !met.has(x)), [], 'ngoại lệ không còn dùng tới thì xóa');
});

test('chiêu cho cả giáp lẫn kháng phép thì ghi đủ hai loại; chỉ Graves, Malphite và Wukong có chiêu chỉ cho giáp', () => {
  for (const [n, k] of [['Jax', 'R'], ['Leona', 'W'], ['Nasus', 'R'], ['Kennen', 'R'], ['Olaf', 'R'], ['Gwen', 'W'], ['Jayce', 'R'], ['Rammus', 'W'], ['Singed', 'R'], ['Poppy', 'W'], ['Braum', 'W'], ['Garen', 'W']]) {
    const f = read(champions[n][k]);
    assert.ok(f.effects.resist || f.effects.armor && f.effects.mr, `${n} ${k}`);
  }
  const armor = Object.entries(champions).filter(([, c]) => ['P', 'Q', 'W', 'E', 'R'].some(k => { const f = read(c[k] ?? ''); return f.effects.armor && !f.effects.mr; })).map(([n]) => n);
  assert.deepEqual(armor.sort(), ['Graves', 'Malphite', 'Wukong']);
});

test('không lặp từ chỉ cơ chế khi chưa ghi trị số', () => {
  for (const [name, c] of Object.entries(champions)) for (const key of 'PQWER') {
    const words = c[key].split(' ').filter(w => /^[a-z]+$/i.test(w));
    assert.equal(new Set(words).size, words.length, `${name} ${key}`);
  }
});

test('Vọng Âm Hòa Điệu trao thêm một phần hồi máu hoặc lá chắn, không cộng số điểm cố định', () => {
  const {effects} = read(items['Harmonic Echo']);
  for (const [k, ratio] of [['mend', 30], ['shield', 35]]) {
    assert.equal(effects[k]?.length, 1);
    assert.equal(effects[k][0].percent, true);
    assert.deepEqual(effects[k][0].terms[0].v, [ratio, ratio]);
  }
});
