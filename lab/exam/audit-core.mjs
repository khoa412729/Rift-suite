// node lab/exam/audit-core.mjs. Chỉ đọc, không cần mạng. Bản sao Git đủ lịch sử thì đối chiếu thêm với ảnh cũ và các sửa đổi của Riot.
// Chỉ số khớp với nguồn là một phép so sánh dữ liệu, không phải điểm chính xác của lời khuyên hay kiểm chứng trong game.
import {execFileSync, spawnSync} from 'node:child_process';
import {readFileSync, readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {reviewRanks} from './review-ranks.mjs';
import {loadData} from '../../app/build.mjs';
import {baseOf, manaOf, read} from '../read.js';

const data = loadData(), {core, builds, meta} = data, {champions, items, shop, map} = core;
const size = o => Object.keys(o).length, byName = Object.entries(champions), details = process.argv.includes('--details');
const moves = keys => byName.flatMap(([n, c]) => [...keys].map(k => ({id: `${n} ${k}`, f: read(c[k])})));
function abilities(keys) {
  const rows = moves(keys), names = test => rows.filter(({f}) => test(f)).map(x => x.id);
  return {
    total: rows.length, cooldown: names(f => f.cd).length, noCooldown: names(f => f.has.has('nocd')),
    range: names(f => f.range && !f.guessRange).length, approximateRange: names(f => f.guessRange).length, noRange: names(f => f.range == null).length,
    approximateTrueDamage: names(f => f.has.has('truehalf')),
    ...(details ? {estimated: names(f => f.guessRange), missing: names(f => f.range == null)} : {}),
  };
}

// Một dãy số của ảnh có thể bị điền cả vào lượng cơ bản lẫn hệ số. Chỉ đánh dấu để tra lại đơn vị.
function repeatedScales() {
  const rows = [];
  for (const {id, f} of moves('PQWER')) for (const {terms} of [...f.damage, ...Object.values(f.effects).flat()]) {
    const [first, ...rest] = terms;
    if (!first || first.unit || first.v[0] === first.v[1]) continue;
    for (const t of rest) if (t.unit && t.v.every((x, i) => x === first.v[i])) rows.push(`${id} ${t.unit}`);
  }
  return rows;
}

// JSON.parse chỉ giữ giá trị cuối khi hai khóa trùng nhau. Đếm khóa trên chuỗi gốc và trên cây đã đọc.
// Quét từng chuỗi JSON hoàn chỉnh để không nhầm dấu hai chấm hay ngoặc kép trong lời hướng dẫn với tên khóa.
export function hasDuplicateKeys(text) {
  const count = x => !x || typeof x !== 'object' ? 0 : (Array.isArray(x) ? 0 : Object.keys(x).length) + Object.values(x).reduce((s, v) => s + count(v), 0);
  const tree = JSON.parse(text);
  let n = 0;
  for (const m of text.matchAll(/"(?:[^"\\]|\\.)*"(\s*:)?/g)) if (m[1]) n++;
  return n !== count(tree);
}

function coverage() {
  const files = ['core', 'app/data'].flatMap(dir => readdirSync(new URL(`../../${dir}/`, import.meta.url)).filter(s => s.endsWith('.json')).map(s => `${dir}/${s}`));
  const lanes = Object.entries(builds).flatMap(([n, ls]) => Object.keys(ls).map(l => [n, l]));
  const all = Object.values(builds).flatMap(Object.values).flatMap(b => b.alt ? [b, b.alt] : [b]);
  const inventory = new Set([...all.flatMap(b => [...b.items, ...(b.pool ?? [])]), ...Object.values(data.pools).flat()]);
  const outside = k => Object.keys(core[k]).filter(n => !all.some(b => b[k]?.includes(n)));
  return {
    jsonFiles: files.length, filesWithDuplicateKeys: files.filter(file => hasDuplicateKeys(readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8'))),
    patch: data.patches[0].v, patchHistory: data.patches.map(p => p.v), champions: size(champions), mana: byName.filter(([, c]) => c.mana).length,
    tags: Object.values(data.champions).reduce((n, c) => n + c.tags.length, 0), rhythm: size(data.rhythm), duels: data.duels.length,
    active: abilities('QWER'), passive: abilities('P'), counters: data.counters.length, synergies: data.synergies.length,
    uniqueCounters: new Set(data.counters.map(x => [x.by, x.vs].join('|'))).size,
    uniqueSynergies: new Set(data.synergies.map(x => [x.a, x.b].sort().join('|'))).size,
    repeatedScales: repeatedScales(),
    repeatedTokens: byName.flatMap(([n, c]) => [...'PQWER'].filter(k => new Set(c[k].split(' ')).size < c[k].split(' ').length).map(k => `${n} ${k}`)),
    metaDate: meta.date, roles: lanes.length, mainRates: lanes.filter(([n, l]) => meta.lanes[l][n]).length,
    otherRates: lanes.filter(([n, l]) => meta.few?.[n]?.[l]).length,
    noLaneRate: lanes.filter(([n, l]) => !meta.lanes[l][n] && !meta.few?.[n]?.[l]).map(x => x.join(' ')),
    items: size(items), parts: size(shop.parts), recipes: size(shop.paths), upgraded: size(shop.grown), runes: size(core.runes), spells: size(core.spells),
    // Chưa tính các lựa chọn thêm trong mã như hai thế trận, Ngọc Tàn Phá Hủy Diệt hay Thanh Tẩy.
    outsideBuildsAndPools: Object.keys(items).filter(n => !data.items[n].boots && !data.items[n].start && !inventory.has(n)),
    outsideBaseRunes: outside('runes'), outsideBaseSpells: outside('spells'),
    estimates: [items, shop.parts, core.runes, core.spells].flatMap(t => Object.keys(t).filter(n => t[n].includes('?'))),
    map: Object.fromEntries(['camps', 'epics', 'gains', 'towers', 'minions', 'terrain', 'places', 'rules'].map(k => [k, size(map[k])])),
  };
}

const ref = '64d91ffc93911e1302332afd613bc03d19caf4e1', cwd = fileURLToPath(new URL('../../', import.meta.url));
const source = file => execFileSync('git', ['show', `${ref}:${file}`], {cwd, encoding: 'utf8', maxBuffer: 5e6});
const json = file => JSON.parse(source(file));

// So mức 1 và 15. Bản 7.3g ghi mức tăng mỗi cấp. Cho phép sai số dưới 1 đơn vị ở cấp 15 do làm tròn khi hiển thị.
function baseStats(stats, changes) {
  const names = Object.fromEntries(byName.map(([n]) => [n.toLowerCase().replace(/[^a-z]/g, ''), n]));
  const fields = {base_armor: ['armor', 0], base_attack_damage: ['ad', 0], base_health: ['hp', 0], base_mana_regen: ['manaRegen', 0], attack_damage_growth: ['ad', 1], armor_growth: ['armor', 1]};
  for (const {entity_id: id, field, after} of changes) {
    if (!id.startsWith('champion:')) continue;
    const n = names[id.slice(9).replace(/-/g, '')], stat = fields[field.replace(/^stats\./, '')];
    if (stat) stats[n][stat[0]][stat[1]] = after;
    if (field === 'stats.base_movement_speed_published') stats[n].ms = after * 100;
  }
  const differences = [];
  let checked = 0;
  for (const [n, c] of byName) {
    const {hp, ad, armor, mr, ms} = baseOf(c.base), mana = manaOf(c.mana);
    for (const [k, v] of Object.entries({hp, ad, armor, mr, ms: [ms, ms], mana: mana?.pool, manaRegen: mana?.regen})) {
      const old = stats[n], p = k === 'ms' ? [old?.ms, 0] : old?.[k];
      if (!p && !v) continue;
      checked++;
      if (!v || !p || v[0] !== p[0] || Math.abs(v[1] - p[0] - 14 * p[1]) >= 1) differences.push(`${n} ${k}`);
    }
  }
  return {checked, differences};
}

// Đối chiếu hệ số chưa làm tròn, kể cả khi cùng một số cuối có thể đến từ nhiều mức tăng.
function levelChecks(stats, speed, changes, gains) {
  const table = core.levels;
  const result = {growth: 0, regen: 0, speed: 0, regenConflict: [], derivedSpeed: [], updated: [], differences: []};
  const check = (key, a, b) => { if (JSON.stringify(a) !== JSON.stringify(b)) result.differences.push(key); };
  check('gains', table.gains, gains);
  for (const [name] of byName) {
    const row = table.champions[name], old = stats[name], as = speed[name];
    for (const k of ['hp','ad','armor','mr','mana','manaRegen']) {
      const value = row[k === 'manaRegen' ? 'mp5' : k];
      if (old[k]) result.growth++;
      check(name + '.' + k, value, old[k]?.[1]);
    }
    check(name + '.hp5', row.hp5, old.hpRegen);
    if (row.conflict?.includes('hp5')) result.regenConflict.push(name);
    else result.regen++;
    if (as) {
      check(name + '.speed', row.speed, [as.base, as.bonus, as.growth]);
      check(name + '.speedPatch', row.speedPatch ?? table.source.speed, as.patch);
      result.speed++;
    } else result.derivedSpeed.push(name);
  }
  for (const [patch, fields] of Object.entries(table.source.changes)) for (const path of fields) {
    const [name, k] = path.split('.');
    const c = changes.find(c => c.patch === patch && c.entity_id === 'champion:' + name.toLowerCase() && c.field === 'stats.' + (k === 'ad' ? 'attack_damage' : k) + '_growth');
    check(path + '.patch', table.champions[name][k], c?.after);
    result.updated.push(path);
  }
  return result;
}

// Công thức Riot 7.3. Chênh tới 0,001 có thể do làm tròn hoặc cắt tới ba chữ số ở nguồn.
function speedAndRecipes({attackSpeed, recipes}) {
  const result = () => ({checked: 0, unchecked: [], differences: []}), speed = result(), paths = result();
  for (const [name, c] of byName) {
    const r = attackSpeed[name];
    if (!r) { speed.unchecked.push(name); continue; }
    const {as, ratio} = baseOf(c.base), first = r.base + r.bonus * r.ratio;
    speed.checked++;
    if (ratio !== r.ratio || Math.abs(as[0] - first) > 0.001001 || Math.abs(as[1] - first - 14 * r.growth * ratio) > 0.001001) speed.differences.push(name);
  }
  const sameParts = a => [...a].sort().join('|');
  for (const [name, list] of Object.entries(shop.paths)) {
    if (!recipes[name]) { paths.unchecked.push(name); continue; }
    paths.checked++;
    if (sameParts(list) !== sameParts(recipes[name].parts)) paths.differences.push(name);
  }
  return {speed, paths};
}

const capture = name => json(`core/evidence/owner_client_tooltip_intake_2026-12-${name}.json`);
// Chỉ đối chiếu giá và các chỉ số tĩnh có cùng đơn vị. Hiệu ứng, công thức, hồi phục tài nguyên và số cần diễn giải phải đọc riêng.
function shopStats(changes, folders) {
  const samples = folders.Items.map(({sample}) => ({entity_candidate: sample.entity_candidate, stats: sample.facts}));
  const rows = [...samples, ...capture('11_items2').observations, ...capture('11_items3').observations];
  const names = new Map([...Object.entries(data.items).map(([k, x]) => [x.vn, k]), ...Object.entries(data.parts).map(([k, n]) => [n, k]), ['Giáp Chân Bất Tử', 'Immortal Treads']]);
  const facts = {...items, ...shop.parts, ...Object.fromEntries(Object.values(shop.grown).map(g => [g.to, g.facts]))};
  const keys = {
    price_gold: 'gold', gold: 'gold', max_health: 'hp', health: 'hp', max_mana: 'mana', attack_damage: 'ad', attack_speed_bonus: 'as', attack_speed_fraction: 'as',
    ability_haste: 'haste', magic_resistance: 'mr', lifesteal_fraction: 'lifesteal', armor_penetration_fraction: 'pen', move_speed_fraction: 'msp', armor: 'armor',
    tenacity_fraction: 'ten', armor_penetration_flat: 'flatpen', critical_chance_fraction: 'crit', critical_strike_fraction: 'crit', critical_strike_chance: 'crit',
    ability_power: 'ap', heal_shield_power_fraction: 'healout', magic_penetration_flat: 'flatmpen', magic_penetration_fraction: 'mpen', move_speed_flat: 'ms', movement_speed: 'ms',
  };
  const seen = new Set(), compared = new Set(), differences = [], superseded = [];
  for (const row of rows) {
    const n = row.entity_candidate.split(' / ').map(x => names.get(x) ?? x).find(x => facts[x]);
    if (!n) continue;
    const f = read(facts[n]);
    for (const [label, v] of Object.entries({...row.stats, ...(row.price_gold ? {price_gold: row.price_gold} : {})})) {
      const k = keys[label], id = `${n} ${k}`;
      if (!k || !Number.isFinite(v) || seen.has(id)) continue;
      seen.add(id);
      compared.add(n);
      const pct = label.endsWith('_fraction') || ['critical_strike_chance', 'attack_speed_bonus'].includes(label);
      const patch = k === 'gold' && changes.find(c => c.entity_id === row.identity_candidate?.entity_id && c.field === 'price' && c.before === v);
      if (patch) superseded.push(id);
      const want = patch ? patch.after : v * (pct ? 100 : 1), got = f.effects[k]?.[0]?.terms[0]?.v[0];
      if (!Number.isFinite(got) || Math.abs(want - got) > 1e-6) differences.push(id);
    }
  }
  return {checked: seen.size, entries: compared.size, superseded, differences, unchecked: Object.keys(facts).filter(n => !compared.has(n))};
}

// Chỉ thời gian hồi chiêu ghi trực tiếp trên ảnh. Tích lượt, hồi sau khi rời giao tranh và chiêu hồi theo đòn đánh không suy từ đây.
function cooldowns(rows, table, labels) {
  const names = new Map(Object.entries(labels).map(([k, x]) => [x.vn ?? x, k]));
  const seen = new Set(), checked = new Set(), differences = [];
  for (const {entity_candidate: title, facts} of rows) {
    const n = title.split(' / ').map(s => names.get(s) ?? s).find(k => table[k]);
    if (!n) continue;
    seen.add(n);
    const want = facts.cooldown_s_endpoints ?? (facts.cooldown_s == null ? null : [facts.cooldown_s, facts.cooldown_s]);
    if (!want) continue;
    checked.add(n);
    const got = read(table[n]).cd;
    if (!got || got[0] !== want[0] || got[1] !== want[1]) differences.push(n);
  }
  return {matchedNames: seen.size, checked: checked.size, differences, unmatched: Object.keys(table).filter(n => !seen.has(n))};
}

// Mốc giờ ở các ảnh ngày 10/12. Ghi cả số xung đột để người kiểm tra đọc lại thông báo chính thức.
function times(files) {
  const differences = [];
  let checked = 0;
  const check = (n, k, value) => {
    const key = ['camps', 'epics', 'places', 'minions', 'gains'].find(kind => map[kind][n]);
    if (map[key]?.[n]?.[k] !== value) differences.push(`${n} ${k}`);
    checked++;
  };
  const get = i => files[i].sample.facts;
  for (const [index, n] of [[35, 'Gromp'], [36, 'Greater Murk Wolf'], [37, 'Blue Sentinel'], [51, 'Crimson Raptor'], [53, 'Red Brambleback'], [64, 'Krug'], [66, 'Elemental Dragon'], [81, 'Rift Scuttler'], [87, 'Melee Minion'], [90, 'Caster Minion'], [93, 'Cannon Minion'], [98, 'Siege Minion']]) {
    check(n, 'first', get(index).first_spawn_s); check(n, 'again', get(index).respawn_s);
  }
  check('Rift Herald', 'first', get(44).spawn_s); check('Rift Herald', 'until', get(44).despawn_displayed_s);
  check('Elemental Dragon', 'until', get(68).despawn_s);
  check('Elder Dragon', 'first', get(107).elder_first_spawn_s_timeline); check('Elder Dragon', 'again', get(78).respawn_s);
  check('Baron Nashor', 'first', get(106).baron_first_spawn_s); check('Hexgate', 'first', get(60).first_spawn_s);
  check('Hand of Baron', 'recall', get(43).recall_channel_s);
  for (const [i, n] of [[37, 'Blue Buff'], [53, 'Red Buff'], [43, 'Hand of Baron'], [78, 'Aspect of the Dragon']]) check(n, 'for', get(i).buff_duration_s);
  return {checked, differences};
}

// Cột chỉ số của ảnh 7.3h. So hai đầu của mỗi dãy, không suy ngược bậc giữa, dạng biến hình, điều kiện kích hoạt hay số lần trúng.
// Khác số có thể do cập nhật sau ảnh, thời gian tích lượt khác hồi chiêu, làm tròn, cộng nhiều đòn hoặc lỗi OCR.
function ranks(changes) {
  const rows = [];
  const grouped = {}, different = [], forms = {}, other = {}, skipped = [];
  const duration = {'Mê Hoặc': 'charm', 'Hất Tung': 'knockup', 'Câm Lặng': 'silence', 'Hoảng Sợ': 'fear', 'Choáng': 'stun', 'Trói Chân': 'root', 'Mù': 'blind'};
  const skip = (why, key) => { why[key] = (why[key] ?? 0) + 1; };
  let total = 0, checked = 0;
  for (let i = 1; i <= 5; i++) {
    const csv = source(`core/research/champion-ocr/2026-12-23/qa-full/rank-effective-0${i}.csv`);
    for (const line of csv.trim().split(/\r?\n/).slice(1)) {
      total++;
      // Trong năm tệp này chỉ cột rank_values có dấu phẩy thập phân và được bọc ngoặc kép.
      const cols = line.replace(/"([\d.,%|]+)"/g, (_, v) => v.replaceAll(',', ':')).split(',');
      if (cols.length !== 13) throw new Error(`Không đọc được hàng ${cols[0]}`);
      const [id, , who, key, , label, family, values] = cols, name = ({'Ngộ Không': 'Wukong', "K'Sante": "K'Santé"})[who] ?? who;
      // OCR ghi 1.200 sát thương (một nghìn hai trăm), 1,375 giây và đôi khi 3.5 giây.
      const numbers = values.split('|').map(v => Number(v.replace('%', '').replace(/^(\d+)\.(\d{3})$/, '$1$2').replace(':', '.')));
      if (!numbers.every(Number.isFinite)) throw new Error(`Không đọc được số ở ${id}`);
      if (numbers.length !== Number(cols[8])) throw new Error(`Sai số bậc ở ${id}`);
      rows.push({id: Number(id.slice(4)), name, key, family, label, numbers});
      if (!champions[name]?.[key]) { skip(forms, name); skipped.push(`${id} ${name} ${key} form`); continue; }
      const f = read(champions[name][key]), title = label.split('|').at(-1);
      const group = family !== 'duration' ? family : title === 'Thời Gian Tích Trữ' ? 'recharge' : title === 'Thời Gian' ? 'effect_duration' : family;
      const terms = rows => rows.flatMap(r => r.terms.map(t => t.v)), fx = (...words) => terms(words.flatMap(w => f.effects[w] ?? []));
      const kind = duration[title.replace(/^Thời Gian /, '')];
      const effects = Object.values(f.effects).flat(), all = [...f.damage, ...effects];
      const scales = (...units) => all.flatMap(row => row.terms.filter(t => !t.scale && units.includes(t.unit)).map(t => t.v));
      const flat = (...words) => words.flatMap(w => (f.effects[w] ?? []).flatMap(e => e.terms.filter(t => !t.unit).map(t => t.v)));
      // Cùng một hàng chống chịu phải khớp cả giáp và kháng phép, hoặc một từ chỉ cả hai.
      const both = (a, b) => flat(a).filter(([x, y]) => flat(b).some(([i, j]) => i === x && j === y));
      const resist = {
        'Chống Chịu': [...flat('resist'), ...both('armor', 'mr')], 'Giảm Chống Chịu': both('shred', 'mshred'),
        'Giảm Sát Thương': values.includes('%') ? flat('dr') : null, 'Giảm Sát Thương Phép': flat('mdr'),
      };
      const pairs = {
        cooldown: f.cd ? [f.cd] : [], resource_cost: fx('mp'), damage: terms(f.damage), healing: fx('heal', 'mend', 'leech', 'vamp', 'spellvamp', 'physvamp', 'recover'),
        recharge: f.charges > 1 && f.cd ? [f.cd] : [],
        duration: kind ? fx(kind) : title === 'Thời Gian Làm Chậm' ? (f.effects.slow ?? []).map(e => e.for).filter(Boolean) : null,
        // "Thời Gian" không cho biết hiệu ứng nào. So các số giây trong chiêu và tách khỏi nhóm khống chế có nhãn rõ.
        effect_duration: [...flat('for', 'invis', 'sight', 'sleep', 'polymorph', 'taunt', ...Object.values(duration)), ...effects.map(e => e.for).filter(Boolean)],
        attack_damage: title.startsWith('Giảm') ? null : values.includes('%') ? [...flat('adp'), ...scales('ad', 'bad', 'base')] : flat('ad', 'adb'),
        ability_power: values.includes('%') ? scales('ap') : flat('ap'),
        health: values.includes('%') ? scales('max', 'own', 'bhp', 'cur', 'miss') : flat('hp', 'heal', 'mend'),
        damage_reduction: resist[title],
        shield: fx('shield', 'mshield', 'aegis'), slow: fx('slow'), attack_speed: fx('as'), move_speed: fx('ms', 'msp'),
        armor: fx('armor', 'shred', 'pen', 'resist'), magic_resist: fx('mr', 'mshred', 'mpen', 'resist'),
      }[group];
      if (!pairs) { skip(other, group); skipped.push(`${id} ${name} ${key} ${group}`); continue; }
      checked++;
      const g = grouped[group] ??= {rows: 0, sameNumbers: 0};
      g.rows++;
      if (pairs.some(([a, b]) => numbers[0] === a && numbers.at(-1) === b)) g.sameNumbers++;
      else different.push(`${id} ${name} ${key} ${group}`);
    }
  }
  const mismatches = new Set(different.map(s => Number(s.slice(4, 8))));
  return {fullRanks: reviewRanks(core, rows, changes, details, mismatches), total, checked, skippedForms: forms, skippedByGroup: other, grouped, ...(details ? {different, skipped} : {})};
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const report = coverage();
  if (spawnSync('git', ['cat-file', '-e', `${ref}^{commit}`], {cwd}).status === 0) {
    const changes = json('core/patches/reported_changes.json').changes.filter(c => c.mode === 'standard_balance' && ['7.3h', '7.3i'].includes(c.patch));
    const {stats, combat, growth} = json('laboratory/core/Rift_Data_Pack_7_3g_v10_4_5_R2.json');
    const folders = Object.fromEntries(capture('10').folders.map(f => [f.name, f.files]));
    // baseStats áp các thay đổi 7.3h và 7.3i lên bản lưu trước khi kiểm tra mức tăng.
    const base = baseStats(stats, changes);
    report.archive = {
      ref, baseStats: base, levels: levelChecks(stats, combat.attackSpeed, changes, growth), ...speedAndRecipes(combat), shopStats: shopStats(changes, folders),
      spellCooldowns: cooldowns(folders.Spells.map(f => f.sample), core.spells, data.spells),
      runeCooldowns: cooldowns(folders.Runes.flatMap(f => f.sample.entities), core.runes, data.runes),
      mapTimes: times(folders['Map Elements']), rankCandidates: ranks(changes),
    };
  } else report.archive = 'Thiếu nhánh archive/before-strategist-only ở máy này, bỏ qua đối chiếu với bản cũ.';
  console.log(JSON.stringify(report, null, 2));
}
