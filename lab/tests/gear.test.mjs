// Trang bị nào đáng giá hơn bình thường trong trận này. Đề viết theo kiến thức phổ thông, chỉ so thứ hạng, không so con số.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {gearShift, gearPlan, firstPart} from '../gear.js';

const json = f => JSON.parse(fs.readFileSync(new URL(`../../${f}`, import.meta.url)));
const core = {champions: json('core/champions.json'), items: json('core/items.json'), shop: json('core/shop.json'), runes: json('core/runes.json'), spells: json('core/spells.json'), builds: json('app/data/builds.json'), meta: json('app/data/meta.json')};
const five = (baron, jungle, mid, dragon, support) => ({baron, jungle, mid, dragon, support}), LANE = {'Master Yi': 'jungle', Jinx: 'dragon', Darius: 'baron', Ornn: 'baron', Ahri: 'mid'};
const TEAMS = {
  control: five('Malphite', 'Rammus', 'Lissandra', 'Ashe', 'Leona'), tanks: five('Dr. Mundo', 'Sion', 'Galio', "Cho'Gath", 'Braum'), magic: five('Rumble', 'Amumu', 'Syndra', 'Ziggs', 'Zyra'),
  physical: five('Tryndamere', "Kha'Zix", 'Zed', 'Draven', 'Pyke'), healing: five('Aatrox', 'Warwick', 'Vladimir', 'Samira', 'Soraka'),
};
/** [đội địch, món phải tăng giá nhiều hơn, món so sánh, những tướng dùng]. */
const PAIRS = [
  ['magic', "Wit's End", "Death's Dance", ['Master Yi', 'Jinx', 'Darius']], ['physical', "Death's Dance", "Wit's End", ['Master Yi', 'Jinx', 'Darius']],
  ['magic', 'Force of Nature', "Randuin's Omen", ['Ornn']], ['physical', "Randuin's Omen", 'Force of Nature', ['Ornn']],
  ['magic', "Banshee's Veil", "Zhonya's Hourglass", ['Ahri']], ['physical', "Zhonya's Hourglass", "Banshee's Veil", ['Ahri']],
  ['control', "Mercury's Treads", 'Plated Steelcaps', ['Master Yi', 'Jinx', 'Darius', 'Ornn']], ['control', 'Mercurial Scimitar', 'Bloodthirster', ['Master Yi', 'Jinx']],
  ['tanks', "Lord Dominik's Regard", 'Infinity Edge', ['Master Yi', 'Jinx', 'Darius']], ['tanks', 'Void Staff', 'Stormsurge', ['Ahri']],
  ['healing', 'Mortal Reminder', "Lord Dominik's Regard", ['Master Yi', 'Jinx', 'Darius']], ['healing', 'Morellonomicon', 'Cryptbloom', ['Ahri']], ['healing', 'Thornmail', 'Frozen Heart', ['Ornn']],
];

test('25 phép so sánh món nào tăng giá trị nhiều hơn: đúng từ 23', () => {
  const wrong = [];
  let all = 0;
  for (const [team, more, less, who] of PAIRS) for (const me of who) {
    const [a, b] = gearShift(core, {me, lane: LANE[me], enemies: TEAMS[team]}, [more, less]);
    all++;
    if (!(a.shift > b.shift + 0.005)) wrong.push(`${me}, ${team}: ${more} ${a.shift.toFixed(3)}, ${less} ${b.shift.toFixed(3)}`);
  }
  assert.equal(all, 25);
  assert.ok(all - wrong.length >= 23, wrong.join('\n'));
});

const items = json('app/data/items.json'), clash = (a, b) => Boolean(items[a].group && items[a].group === items[b].group), YI = core.builds['Master Yi'].jungle, LANES = ['baron', 'jungle', 'mid', 'dragon', 'support'];
const plan = (enemies, lane = 'jungle', spells = YI.spells) => gearPlan(core, {me: 'Master Yi', lane, enemies}, {...YI, spells}, {clash});
/** Các trận bốc ngẫu nhiên theo tỉ lệ được chọn, luôn ra cùng một dãy. */
const matches = count => {
  let seed = 11;
  const next = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  return Array.from({length: count}, () => {
    const team = {};
    for (const lane of LANES) {
      const rows = Object.entries(core.meta.lanes[lane]).filter(([n]) => core.builds[n]?.[lane] && n !== 'Master Yi' && !Object.values(team).includes(n));
      let left = next() * rows.reduce((s, [, r]) => s + r[1], 0);
      team[lane] = (rows.find(([, r]) => (left -= r[1]) <= 0) ?? rows[0])[0];
    }
    return team;
  });
};
const parts = p => [...p.items, p.boots, ...Object.entries(p.causes).map(([name, cause]) => ({name, cause}))].filter(x => x.cause);

test('năm đội khác nhau ra năm bộ khác nhau, mỗi thay đổi đúng loại nguyên nhân', () => {
  const kinds = {control: 'lock', tanks: 'tough', magic: 'magic', physical: 'physical', healing: 'heal'};
  for (const [team, kind] of Object.entries(kinds)) {
    const p = plan(TEAMS[team]);
    // Đội hồi máu có Aatrox và Warwick nhiều máu, nên món đánh theo máu cũng được đưa lên sớm; nguyên nhân lớn nhất vẫn phải là hồi máu.
    const [top] = parts(p).map(x => x.cause).sort((a, b) => b.by - a.by), kinds = [kind, ...team === 'healing' ? ['tough'] : []];
    assert.ok(top?.kind === kind && parts(p).every(x => kinds.includes(x.cause.kind)), `${team}: ${JSON.stringify(parts(p))}`);
  }
  assert.equal(new Set(Object.keys(kinds).map(t => plan(TEAMS[t]).items.map(i => i.name).join())).size, 5);
});

test('Thiêu Đốt chỉ giảm hồi máu của một người trong vài giây: gặp nhiều tướng hồi máu vẫn mua thêm trang bị giảm hồi máu', () => {
  const healers = five('Dr. Mundo', 'Warwick', 'Swain', 'Xayah', 'Soraka'), p = plan(healers, 'baron', ['Flash', 'Ignite']);
  assert.ok(p.items.some(i => i.name === 'Mortal Reminder' && i.cause.kind === 'heal'), p.items.map(i => i.name).join());
  assert.equal(p.spells[1], 'Ignite');
});

test('món đổi vào luôn nêu được vì tướng địch nào', () => {
  const pools = json('app/data/pools.json'), tanks = five('Ornn', 'Sion', 'Galio', "Cho'Gath", 'Braum'), healers = five('Aatrox', 'Warwick', 'Vladimir', 'Samira', 'Soraka');
  for (const [me, lane, enemies] of [['Nidalee', 'jungle', tanks], ['Vex', 'mid', tanks], ['Zed', 'mid', healers], ['Irelia', 'baron', healers]]) {
    const base = {...core.builds[me][lane], pool: pools[core.builds[me][lane].type]}, swapped = gearPlan(core, {me, lane, enemies}, base, {clash}).items.filter(i => !base.items.includes(i.name));
    assert.ok(swapped.length, me);
    for (const i of swapped) assert.ok(i.cause?.who.length && i.cause.who.every(n => Object.values(enemies).includes(n)), `${me}: ${i.name} không có lý do`);
  }
});

test('hai món cùng trị một điều: món vừa đổi vào phải hơn hẳn mới được mua trước món quen dùng', () => {
  const base = {...core.builds.Nidalee.jungle, pool: json('app/data/pools.json').apa}, names = gearPlan(core, {me: 'Nidalee', lane: 'jungle', enemies: five('Ornn', 'Sion', 'Galio', "Cho'Gath", 'Braum')}, base, {clash}).items.map(i => i.name);
  assert.ok(names.includes("Liandry's Torment") && names.indexOf('Void Staff') < names.indexOf("Liandry's Torment"), names.join());
});

test('không có tên trong Core, chưa biết địch: không kết luận', () => {
  assert.equal(plan({}), null);
  assert.equal(gearPlan(core, {me: 'Tướng mới', lane: 'jungle', enemies: TEAMS.magic}, YI), null);
  assert.equal(gearPlan(core, {me: 'Master Yi', lane: 'jungle', enemies: {mid: 'Tướng mới'}}, YI), null);
});

test('200 trận: bộ mua được, ba món lõi và món mở đầu còn nguyên, gần nửa số trận không cần đổi', () => {
  let same = 0;
  for (const enemies of matches(200)) {
    const p = plan(enemies), l = p.items.map(i => i.name), at = Object.values(enemies).join();
    assert.equal(l[0], YI.items[0], at);
    for (const n of YI.items.slice(0, 3)) assert.ok(l.includes(n), `${at}: mất ${n}`);
    assert.equal(new Set(l).size, 5, at);
    assert.ok(!l.some((a, i) => l.some((b, k) => k > i && clash(a, b))), `${at}: ${l}`);
    assert.ok(p.changes <= 3, at);
    for (const n of [...l, p.boots.name]) assert.ok(![...YI.items, YI.boots].includes(n) === Boolean(!YI.items.includes(n) && n !== YI.boots && [...p.items, p.boots].find(i => i.name === n).cause), `${at}: ${n} đổi mà không có lý do`);
    for (const x of parts(p)) assert.ok(x.cause.who.length && x.cause.who.every(n => Object.values(enemies).includes(n)), at);
    if (!p.changes) same++;
  }
  assert.ok(same >= 60 && same <= 130, `${same} trên 200 trận giữ nguyên bộ gốc`);
});

test('nguyên nhân là thật: bỏ những tướng được nêu tên ra khỏi trận thì món đó bớt giá trị', () => {
  let seen = 0;
  for (const enemies of matches(120)) for (const {name, cause} of parts(plan(enemies))) {
    const without = Object.fromEntries(Object.entries(enemies).filter(([, n]) => !cause.who.includes(n)));
    if (!Object.keys(without).length) continue;
    const [now] = gearShift(core, {me: 'Master Yi', lane: 'jungle', enemies}, [name]), [then] = gearShift(core, {me: 'Master Yi', lane: 'jungle', enemies: without}, [name]);
    seen++;
    // Chênh dưới một phần mười bậc mua sớm (0,02) là sai số của phép tính.
    assert.ok(now.shift > then.shift - 0.002, `${Object.values(enemies)}: ${name} vì ${cause.who}`);
  }
  assert.ok(seen > 60, `chỉ có ${seen} nguyên nhân`);
});

test('món mua vì một hiệu ứng: chỉ ra thành phần đã có sẵn hiệu ứng đó với giá rẻ hơn nhiều', () => {
  const at = (n, kind) => { const x = firstPart(core, n, kind); return x && [x.name, x.gold]; };
  assert.deepEqual(at("Zhonya's Hourglass", 'burst'), ["Seeker's Armguard", 1400]);
  assert.deepEqual(at('Mortal Reminder', 'heal'), ["Executioner's Calling", 800]);
  assert.deepEqual(at('Morellonomicon', 'heal'), ['Oblivion Orb', 900]);
  assert.deepEqual(at('Thornmail', 'heal'), ['Bramble Vest', 1000]);
  assert.deepEqual(at('Mercurial Scimitar', 'lock'), ['Quicksilver Sash', 1100]);
  assert.deepEqual(at("Banshee's Veil", 'lock'), ['Verdant Barrier', 1600]);
  // Giáp và kháng phép: thành phần cho nhiều nhất.
  assert.deepEqual(at('Force of Nature', 'magic'), ['Negatron Cloak', 900]);
  assert.deepEqual(at('Guardian Angel', 'physical'), ['Chain Vest', 900]);
  // Không thành phần nào có hồi sinh hay phá lá chắn, nên không có gì để mua sớm.
  assert.equal(at('Guardian Angel', 'burst'), null);
  assert.equal(at("Serpent's Fang", 'shield'), null);
});
test('Món phòng thủ thuần trong bộ lõi của đấu sĩ gây sát thương nhường chỗ khi loại sát thương của địch đổi; món có kèm sát thương thì giữ', () => {
  const base = {...core.builds.Darius.baron, pool: json('app/data/pools.json').fig}, items = enemies => gearPlan(core, {me: 'Darius', lane: 'baron', enemies}, base, {clash}).items.map(i => i.name), dark = items(five("Cho'Gath", 'Diana', 'Hwei', 'Jinx', 'Galio')), steel = items(TEAMS.physical);
  assert.ok(dark.includes('Force of Nature') && !dark.includes("Dead Man's Plate") && dark.includes("Sterak's Gage"), dark.join());
  assert.ok(steel.includes("Dead Man's Plate") && !steel.includes('Force of Nature'), steel.join());
});

test('chỉ giữ món mở đầu: không còn món lõi cần đưa lên thì tôn trọng thứ tự mua', () => {
  // Các món sau không có hiệu ứng nào trong nhóm đổi thứ tự theo địch.
  const items = ['Heartsteel', "Warmog's Armor", 'Titanic Hydra', 'Sundered Sky', 'Spear of Shojin'];
  const p = gearPlan(core, {me: 'Ornn', lane: 'baron', enemies: TEAMS.magic}, {...core.builds.Ornn.baron, items, pool: []}, {keep: 1});
  assert.ok(p.items.every(i => !i.cause));
  assert.deepEqual(p.items.map(i => i.name), items);
});

test('cùng trận nhưng đổi danh sách hoặc số món được phép thay thì tính lại', () => {
  const d = {me: 'Ezreal', lane: 'dragon', enemies: five('Dr. Mundo', 'Xin Zhao', 'Swain', 'Nilah', 'Sona')};
  const base = core.builds.Ezreal.dragon, pool = ['Mortal Reminder', 'Chempunk Chainsword'];
  const ask = (choices, limit = 3) => gearPlan(core, d, {...base, pool: choices}, {clash, limit});
  const open = ask(pool);
  assert.ok(open.items.some(i => pool.includes(i.name)), 'đội hình khiến một món trong danh sách được chọn');
  for (const plan of [ask([]), ask(pool, 0)]) assert.ok(plan.items.every(i => base.items.includes(i.name)), plan.items.map(i => i.name).join());
  assert.deepEqual(ask(pool), open);
});
