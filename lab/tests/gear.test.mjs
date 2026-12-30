// Trang bị nào đáng giá hơn bình thường trong trận này. Đề viết theo kiến thức phổ thông, chỉ so thứ hạng, không so con số.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {revised} from '../revise.js';
import {gearShift, gearPlan, firstPart, scale} from '../gear.js';
import {fillTeam, usualTeams, teamOf} from '../score.js';
import {ridePlan} from '../aid.js';

const json = f => JSON.parse(fs.readFileSync(new URL(`../../${f}`, import.meta.url)));
const core = {map: json('core/map.json'), champions: json('core/champions.json'), items: json('core/items.json'), shop: json('core/shop.json'), runes: json('core/runes.json'), spells: json('core/spells.json'), builds: json('app/data/builds.json'), meta: json('app/data/meta.json')};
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

test('chuyển giữa hai bộ của cùng tướng hỗ trợ phải như tính từ đầu', () => {
  const me = 'Lulu', lane = 'support', draft = {me, lane, enemies: TEAMS.control, allies: {baron: 'Ornn', jungle: 'Wukong', mid: 'Yasuo', dragon: 'Jinx'}};
  const base = core.builds[me][lane], have = [...base.runes, base.boots, base.items[0]], weigh = (c, b) => scale(c, draft, b).weigh(have, 'Morellonomicon');
  const warm = {...core};
  weigh(warm, base);
  for (const {items} of [core.builds.Nami.support, core.builds.Ahri.mid]) {
    const other = {...base, items};
    assert.equal(weigh(warm, other).shift, weigh({...core}, other).shift);
  }
});

test('đội mẫu không dùng tướng đã chọn, đã cấm hoặc vừa bỏ khi xét lý do', () => {
  const me = 'Master Yi', teams = usualTeams(core, me), picked = {baron: 'Ornn', jungle: 'Wukong', mid: 'Zed'};
  const allies = ['Darius', 'Yasuo', 'Jinx', 'Lulu'], bans = ['Lux', 'Ashe', 'Caitlyn', 'Yuumi', 'Blitzcrank'];
  for (const missing of [null, 'mid']) {
    const foes = {...picked}, skip = [...allies, ...bans];
    if (missing) { skip.push(foes[missing]); delete foes[missing]; }
    teams.forEach((_, i) => {
      const team = fillTeam(teams, i, foes, skip);
      for (const [lane, name] of Object.entries(foes)) assert.equal(team[lane], name);
      const names = LANES.map(l => team[l]);
      assert.ok(names.every(n => core.champions[n] && !skip.includes(n)), names.join());
      assert.equal(new Set([me, ...allies, ...names]).size, 10);
    });
  }
});

test('năm tướng chiếm hết mẫu đều bị cấm thì xét người khác còn số liệu, không tính điểm trên đội rỗng', () => {
  const c = structuredClone(core), me = 'Yuumi', base = c.builds[me].support, bans = ['Darius', 'Lee Sin', 'Galio', 'Ezreal', 'Thresh'];
  // Bảng giả lệch mạnh, vẫn có nhiều tướng khác mỗi đường.
  LANES.forEach((lane, i) => {
    for (const [name, r] of Object.entries(c.meta.lanes[lane])) r[1] = name === bans[i] ? 99.9 : 0.001;
  });
  const d = {me, lane: 'support', allies: {dragon: 'Caitlyn'}, enemies: {}, bans};
  const teams = usualTeams(c, me), skip = [me, ...bans, 'Caitlyn'];
  assert.ok(teams.every(t => Object.values(t).every(n => bans.includes(n))));
  const b = scale(c, d, base).weigh([...base.runes, base.boots], base.items[0]);
  assert.ok(Number.isFinite(b.got) && Number.isFinite(b.shift));
  const names = Object.values(fillTeam(teams, 0, {}, skip, c));
  assert.equal(new Set(names).size, 5);
  assert.ok(names.every(n => !skip.includes(n)));
});

test('khi hết người để bù ở tất cả các đường thì không đổi đồ hay so mức hỗ trợ theo đối thủ giả', () => {
  const c = structuredClone(core), me = 'Yuumi', base = c.builds[me].support;
  const allies = {baron: 'Yone', jungle: 'Diana', mid: 'Sylas', dragon: 'Caitlyn'};
  const bans = ['Brand', 'Alistar', 'Ashe', 'Blitzcrank', 'Braum', 'Corki', 'Draven', 'Ezreal', 'Galio', 'Hwei'];
  const used = [me, ...bans, ...Object.values(allies)], d = {me, lane: 'support', allies, enemies: {}, bans};
  LANES.forEach((l, i) => {
    for (const name of Object.keys(c.meta.lanes[l])) if (!used.includes(name)) delete c.meta.lanes[l][name];
    assert.ok(Object.keys(c.meta.lanes[l]).filter(n => c.builds[n]?.[l] && c.meta.lanes[l][n][1] > 0).length > i + 1);
  });
  assert.equal(gearPlan(c, d, base), null);
  assert.equal(ridePlan(c, d), null);
});

test('lá chắn nội tại chỉ bảo vệ người sở hữu, dù chiêu khác còn bảo vệ được đồng đội', () => {
  const me = 'Lux', lane = 'mid', enemies = five('Darius', 'Vi', 'Zed', 'Jinx', 'Rakan'), base = core.builds[me][lane];
  const without = {...core, yard: core, champions: {...core.champions, Rakan: {...core.champions.Rakan, P: ''}}};
  const shields = c => teamOf(c, me, enemies, enemies).shielded;
  assert.ok(shields(core)[4] > shields(without)[4]);
  assert.deepEqual(shields(core).slice(0, 4), shields(without).slice(0, 4));
  const counter = c => scale(c, {me, lane, enemies}, base).worth(base.runes, "Oceanid's Trident", 'shield');
  assert.ok(counter(core) > counter(without));
});

test('phần hồi máu cho đồng đội không lặp lại phần đã hồi cho người dùng', () => {
  const enemies = {mid: 'Zed', support: 'Sona'}, who = core.champions.Sona;
  const without = {...core, champions: {...core.champions, Sona: {...who, W: who.W.replace(/mend\S+/, '')}}};
  const full = teamOf(core, 'Lux', enemies), other = teamOf(without, 'Lux', enemies);
  assert.ok(full.healed[0] > other.healed[0]);
  assert.equal(full.healed[1], other.healed[1]);
  const less = teamOf({...core, runes: {...core.runes, Revitalize: ''}}, 'Lux', enemies);
  assert.ok(full.healed[0] > less.healed[0]);
  assert.ok(full.shielded[0] > less.shielded[0]);
});

test('tắt dần hồi máu trong chiêu của địch: giá trị riêng của giảm hồi máu giảm, đổi thứ tự nhập thì không', () => {
  const enemies = five('Dr. Mundo', 'Olaf', 'Swain', 'Xayah', 'Sona');
  const strip = keep => {
    const champions = {...core.champions};
    for (const n of Object.values(enemies)) if (n !== keep) {
      champions[n] = {...champions[n]};
      for (const k of ['P', 'Q', 'W', 'E', 'R']) champions[n][k] = champions[n][k].replace(/\b(?:heal|leech|mend|vamp|vampmiss|recover)\S*/g, '');
    }
    return {...core, champions, yard: core};
  };
  for (const [me, lane] of [['Mordekaiser', 'baron'], ['Viktor', 'mid']]) {
    const b = core.builds[me][lane], d = {me, lane, enemies}, item = 'Morellonomicon';
    const value = (c, draft = d) => scale(c, draft, b).worth([...b.runes, b.boots, b.spells[1], b.items[0]], item, 'heal');
    const one = strip('Sona'), none = strip();
    assert.ok(value(core) > value(one) && value(one) > value(none), me);
    assert.equal(value(core), value(core, {...d, enemies: Object.fromEntries(Object.entries(enemies).reverse())}));
    assert.ok(!gearPlan(none, d, {...b, pool: [item]}, {clash}).items.some(i => i.name === item));
  }
});

test('độ dao động riêng chỉ dùng được khi vắng từng người vẫn còn lợi thế', () => {
  const b = core.builds.Viktor.mid, have = [...b.runes, b.boots, b.spells[1], b.items[0]];
  const many = five('Dr. Mundo', 'Olaf', 'Swain', 'Xayah', 'Sona'), one = five('Teemo', 'Gragas', 'Lux', 'Caitlyn', 'Sona');
  // Đếm số tướng có hồi máu không nói lên mất bao nhiêu sát thương trên người đang bị đánh.
  // Ghép cùng hiệu ứng hồi của Soraka vào một hoặc cả năm chiêu cuối, giữ nguyên 61 đội tham chiếu.
  const aid = core.champions.Soraka.R.match(/mend\S+/)[0];
  const spread = (enemies, names) => {
    const champions = {...core.champions};
    for (const n of names) champions[n] = {...champions[n], R: champions[n].R + ' ' + aid};
    return scale({...core, champions, yard: core}, {me: 'Viktor', lane: 'mid', enemies}, b).steady(have, 'Morellonomicon', 'heal');
  };
  assert.equal(spread(one, []), Infinity);
  assert.equal(spread(one, ['Sona']), Infinity);
  const all = spread(many, Object.values(many));
  assert.ok(Number.isFinite(all) && all > 0);
});

test('món mới cùng công dụng chỉ hơn nhờ tỉ lệ quanh số nhỏ thì giữ món quen trước', () => {
  const me = 'Ekko', lane = 'mid', enemies = five('Renekton', 'Wukong', 'Vladimir', 'Garen', 'Nautilus');
  const b = core.builds[me][lane], draft = {me, lane, enemies}, champ = core.champions.Ekko;
  const before = {...core, champions: {...core.champions, Ekko: {...champ, W: champ.W.replace(/shield\S+/, '')}}};
  // Chỉ bật lại lá chắn W. Giữa hai trạng thái, cùng tỉ lệ trên 30% nhưng chênh tuyệt đối qua nửa bậc.
  for (const c of [before, core]) {
    const p = gearPlan(c, draft, {...b, pool: json('app/data/pools.json')[b.type]}, {clash});
    const have = [...p.runes, p.boots.name, p.spells[1], p.items[0].name], by = scale(c, draft, b), names = p.items.map(i => i.name);
    const [old, fresh] = ['Void Staff', "Liandry's Torment"].map(n => by.weigh(have, n));
    assert.ok(names.includes(old.name) && names.includes(fresh.name), names.join());
    assert.ok(fresh.shift > old.shift * 1.3);
    assert.equal(fresh.shift - old.shift <= 0.01, c === before);
    assert.equal(names.indexOf(old.name) < names.indexOf(fresh.name), c === before, names.join());
  }
});

test('chống dồn sát thương thắng được món tấn công cùng bậc khi nhiều địch áp sát cùng lúc', () => {
  const me = 'Gragas', lane = 'mid', b = core.builds[me][lane], base = {...b, pool: json('app/data/pools.json')[b.type]};
  const enemies = five('Riven', 'Xin Zhao', 'Yasuo', 'Samira', 'Leona'), d = {me, lane, enemies};
  const p = gearPlan(core, d, base, {clash}), by = scale(core, d, base), names = p.items.map(i => i.name);
  const have = [...p.runes, p.boots.name, p.spells[1], p.items[0].name], safe = "Zhonya's Hourglass", pierce = 'Void Staff';
  assert.ok(by.rush);
  assert.equal(scale(core, {...d, enemies: five('Gnar', 'Kindred', 'Lux', 'Varus', 'Zyra')}, base).rush, false);
  assert.ok(by.weigh(have, safe).shift > by.weigh(have, pierce).shift + 0.01);
  assert.ok(by.why(have, safe, 0.007).by > by.why(have, pierce, 0.007).by + 0.01);
  assert.ok(names.indexOf(safe) >= 2 && names.indexOf(safe) < names.indexOf(pierce), names.join());
});

test('một người vẫn đủ nếu công dụng rõ và bản thân món tăng giá trị', () => {
  const me = 'Janna', lane = 'support', item = 'Morellonomicon', usual = core.builds[me][lane];
  const base = {...usual, runes: usual.runes.map(n => n === 'Bone Plating' ? 'Second Wind' : n), pool: [item]};
  const have = [...base.runes, base.boots, base.spells[1], base.items[0]], allies = {baron: 'Ornn', jungle: 'Vi', mid: 'Orianna', dragon: 'Jinx'};
  for (const enemy of ['Milio', 'Soraka']) {
    const d = {me, lane, allies, enemies: five('Teemo', "Kha'Zix", 'Lux', 'Ezreal', enemy)};
    const by = scale(core, d, base), gain = by.weigh(have, item).shift, old = by.weigh(have, 'Redemption').shift;
    // Cả hai đều là nguồn thật và món cũ đều giảm giá. Chỉ một trận có lợi thế riêng đủ lớn.
    assert.equal(by.why(have, item)?.kind, 'heal');
    assert.equal(by.steady(have, item, 'heal'), Infinity);
    assert.ok(gain - old > 0.01);
    assert.equal(gain > 0.01, enemy === 'Soraka');
    assert.equal(gearPlan(core, d, base, {clash}).items.some(x => x.name === item), gain > 0.01);
  }
});

test('đổi loại giáp, hai món mất giá tương đương thì giữ lại món có sát thương', () => {
  const me = 'Wukong', lane = 'baron', bare = "Dead Man's Plate", armed = 'Guardian Angel', need = 'Force of Nature';
  const d = {me, lane, enemies: five('Malphite', 'Diana', 'Hwei', 'Jinx', 'Lulu')};
  // Cùng ba món phòng thủ, đảo hai ô tùy chọn. Món có sức mạnh công kích mất giá hơn một chút
  // so với thường lệ nhưng vẫn hữu ích hơn trong chính trận này.
  for (const pair of [[armed, "Death's Dance"], ["Death's Dance", armed]]) {
    const b = {...core.builds[me][lane], items: ['Trinity Force', "Sterak's Gage", bare, ...pair], pool: [need]};
    const p = gearPlan(core, d, b, {clash}), names = p.items.map(i => i.name), by = scale(core, d, b);
    const have = [...p.runes, p.boots.name, p.spells[1], names[0]], old = by.weigh(have, bare), keep = by.weigh(have, armed);
    assert.ok(old.shift - keep.shift < 0.01 && keep.got > old.got);
    assert.ok(names.includes(need) && names.includes(armed) && !names.includes(bare), names.join());
  }
});

test('so riêng tác dụng phòng thủ của cả hai món, không lấy đội bù làm nguồn thật', () => {
  const get = enemies => scale(core, {me: 'Master Yi', lane: 'jungle', enemies}, YI);
  const have = [...YI.runes, YI.spells[1], YI.items[0]], shoes = "Mercury's Treads";
  const magic = five('Gragas', 'Lillia', 'Brand', 'Seraphine', 'Morgana');
  const crowd = five('Renekton', 'Amumu', 'Annie', 'Ashe', 'Leona');
  const benefit = get(magic).steady(have, shoes, 'magic', YI.boots);
  assert.ok(Number.isFinite(benefit) && benefit > 0);
  assert.equal(get({mid: magic.mid}).steady(have, shoes, 'magic', YI.boots), Infinity);
  for (const lane of LANES) {
    // Không dùng người bù để thuyết phục đổi giày theo cách xét riêng phần phòng thủ.
    assert.equal(get({...magic, [lane]: null}).steady(have, shoes, 'magic', YI.boots), Infinity);
  }
  assert.equal(get(magic).steady(have, shoes, 'magic', shoes), Infinity);
  const after = [...have, shoes], by = get(crowd), cleanse = 'Mercurial Scimitar', resist = "Wit's End";
  const more = by.steady(after, cleanse, 'lock', resist);
  assert.ok(Number.isFinite(more) && more > 0);
  assert.equal(by.steady(after, resist, 'lock', cleanse), Infinity);
});

test('đổi tốc độ di chuyển ở một bản vá không làm mất giới hạn một đôi giày', () => {
  const next = "Mercury's Treads", have = [...YI.runes, YI.spells[1], YI.items[0]];
  const shoes = Object.keys(items).filter(n => items[n].boots);
  const patched = revised(core, {items: shoes.map(name => ({name, facts: [{key: '', was: 'ms45', now: 'ms40'}]}))});
  const by = scale(patched, {me: 'Master Yi', lane: 'jungle', enemies: TEAMS.magic}, YI);
  for (const name of shoes) {
    assert.match(patched.items[name], /\bms40\b/);
    assert.deepEqual(by.weigh([...have, name], next), by.weigh(have, next), name);
  }
  const other = 'Heartsteel', c = {...core, items: {...core.items, [other]: core.items[other] + ' ms45'}};
  const regular = scale(c, {me: 'Master Yi', lane: 'jungle', enemies: TEAMS.magic}, YI);
  assert.notEqual(regular.weigh([...have, other], next).got, regular.weigh(have, next).got);
});

/** Giá trị có thể đổi vì ai đó làm đội địch bớt sát thương, hoặc khiến người khác sống lâu hơn.
 *  Đó chưa phải bằng chứng chính họ gây khống chế, áp sát hay hồi máu. */
function reason(me, lane, enemies, name) {
  const b = core.builds[me][lane], have = [...b.runes, b.boots, ...b.items.slice(0, 3)];
  return scale(core, {me, lane, enemies}, b).cause(have, name);
}

test('Kiệt Sức chỉ nêu người áp sát có thật kể cả lúc đội địch còn thiếu', () => {
  const seen = {dragon: "Cho'Gath"}, why = enemies => reason('Jinx', 'dragon', enemies, 'Exhaust');
  assert.equal(why(seen), null);
  assert.deepEqual(why({...seen, baron: 'Kayle', jungle: 'Zed'}).who, ['Zed']);
  const enemies = five('Ornn', 'Sion', 'Galio', "Cho'Gath", 'Braum'), found = why(enemies);
  const divers = teamOf(core, 'Jinx', enemies, enemies).foes.filter(f => f.dives).map(f => f.name);
  assert.ok(found.who.includes('Galio') && found.who.every(n => divers.includes(n)));
});

test('Thanh Tẩy không quy khống chế cho người chỉ hất tung hay đẩy lùi', () => {
  const enemies = five('Kalista', 'Hecarim', 'Vladimir', 'Tristana', 'Seraphine');
  const found = reason('Galio', 'mid', enemies, 'Cleanse');
  assert.ok(found.who.includes('Seraphine') && !found.who.includes('Kalista') && !found.who.includes('Tristana'));
});

test('Vết Thương Sâu không quy công hồi máu cho người chỉ có lá chắn', () => {
  const enemies = five('Vayne', 'Diana', 'Ekko', 'Twitch', 'Nautilus');
  const found = reason("Kog'Maw", 'dragon', enemies, 'Mortal Reminder');
  assert.ok(found.who.includes('Vayne') && !found.who.includes('Nautilus'));
});

test('hiệu ứng hữu ích nhưng thay từng địch đều có lợi hơn thì chưa có người để nêu tên', () => {
  const me = 'Ezreal', lane = 'mid', b = core.builds[me][lane], name = 'Guardian Angel';
  const have = [...b.runes, b.boots, b.spells[1], b.items[0]];
  const seen = {baron: 'Fiora', jungle: 'Master Yi', mid: 'Viktor'};
  const by = scale(core, {me, lane, enemies: seen, allies: {baron: 'Wukong', jungle: 'Diana', dragon: 'Miss Fortune', support: 'Sett'}, bans: ['Camille', 'Caitlyn', 'Zilean']}, b);
  assert.equal(by.why(have, name).kind, 'burst');
  assert.equal(by.cause(have, name), null);
  const known = scale(core, {me, lane, enemies: five('Garen', 'Lillia', 'Jayce', 'Draven', 'Nami')}, b);
  assert.ok(known.cause(have, name).who.length);
});

test('thiếu lượt chọn của cả đường thì không tự gán một đội mẫu hay cân nhắc đổi đồ', () => {
  const base = core.builds.Darius.baron;
  for (const jungle of [{}, {Vi: [55, 0, 2]}]) {
    const c = {...core, meta: {...core.meta, lanes: {...core.meta.lanes, jungle}}};
    assert.deepEqual(usualTeams(c, 'Darius'), []);
    const d = {me: 'Darius', lane: 'baron', enemies: TEAMS.magic};
    assert.equal(scale(c, d, base), null);
    assert.equal(gearPlan(c, d, base), null);
    assert.equal(gearShift(c, d, base.items), null);
  }
});
