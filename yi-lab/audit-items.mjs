// Kiểm riêng các địa chỉ nguồn, giá, chỉ số và thay đổi trang bị. Không tải mạng, không in nội dung ảnh.
import {execFileSync, spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {equipmentSource} from '../lab/sources.js';
import {read} from '../lab/read.js';
import {loadData} from '../app/build.mjs';

const cwd = fileURLToPath(new URL('../', import.meta.url)), ref = '64d91ffc93911e1302332afd613bc03d19caf4e1';
const normalize = n => n.toLowerCase().replace(/[^a-z0-9]/g, '');
const itemId = id => normalize(id.slice('item:'.length));
const source = path => JSON.parse(execFileSync('git', ['show', ref + ':' + path], {cwd, encoding: 'utf8', maxBuffer: 5e6}));
const field = {
  price_gold: 'gold', gold: 'gold', displayed_price_gold: 'gold', attack_damage: 'ad', ability_power: 'ap', max_health: 'hp', health: 'hp',
  max_mana: 'mana', ability_haste: 'haste', armor: 'armor', magic_resistance: 'mr', critical_strike_chance: 'crit', critical_chance_fraction: 'crit',
  critical_strike_fraction: 'crit', attack_speed_fraction: 'as', attack_speed_bonus: 'as', armor_penetration_flat: 'flatpen', magic_penetration_flat: 'flatmpen',
  armor_penetration_fraction: 'pen', magic_penetration_fraction: 'mpen', lifesteal_fraction: 'lifesteal', tenacity_fraction: 'ten', heal_shield_power_fraction: 'healout',
  move_speed_flat: 'ms', movement_speed: 'ms', move_speed_fraction: 'msp', mana_regeneration_bonus_fraction: 'manaregen', mana_regen_fraction: 'manaregen',
  health_regen_fraction: 'hpregen', adaptive_ad: 'adaptiveAd', adaptive_ap: 'adaptiveAp',
};
const patchLabels = {...field, price: 'gold', heal_shield_power: 'healout', movement_speed_bonus: 'msp', armor_penetration: 'pen'};
const percent = (n, factor) => Math.round(n * factor * 1e7) / 1e7;
const same = (a, b) => Array.isArray(a) ? Array.isArray(b) && a.length === b.length && a.every((v, i) => same(v, b[i])) : Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) < 1e-7;
const value = (f, word) => f.effects[word]?.find(e => !e.when.length && (!e.percent || ['pen', 'mpen'].includes(word)) && e.terms.length === 1 && !e.terms[0].unit)?.terms[0].v[0];
const stat = (shop, n, f, k) => {
  if (k !== 'adaptiveAd' && k !== 'adaptiveAp') return value(f, k);
  const start = shop.support?.start ?? {}, key = k === 'adaptiveAd' ? 'ad' : 'ap', after = key === 'ad' ? 'afterAd' : 'afterAp';
  return start[n]?.[key] ?? Object.values(start).find(x => x.to === n)?.[after];
};

// Đối chiếu theo nghĩa của trường và đơn vị công bố. Không trộn chỉ số thường trực
// với chỉ số cùng tên chỉ được cấp sau khi kích hoạt, hoặc đánh xa với cận chiến.
function checkEffect(shop, name, f, change) {
  const {field, id, unit, after} = change, key = field.slice('effect.'.length);
  const one = rows => rows?.length === 1 ? rows[0] : undefined;
  const effect = (word, when = '') => one(f.effects[word]?.filter(e => e.when.join(':') === when && !e.guess));
  const hit = (type, when) => one(f.damage.filter(d => d.type === type && d.when.join(':') === when && !d.guess && d.times === 1));
  const term = (e, tag = '') => one(e?.terms.filter(t => t.unit === tag && !t.scale));
  const scalar = pair => pair && pair[0] === pair[1] ? pair[0] : undefined;
  const number = (e, tag) => scalar(term(e, tag)?.v);
  const value = (word, when) => number(effect(word, when));
  const rule = shop.effects[name], growth = shop.support.growth;
  const formula = e => e?.terms.length === 2 ? [number(e), number(e,'ap') / 100] : null;
  const shield = term(effect('shield','low'));
  const heal = effect('heal','u');
  const base = Object.entries(shop.grown).find(([,v]) => v.to === name)?.[0] ?? name;
  const fields = {
    on_hit_healing: ['health', () => value('heal','a')],
    attack_speed_granted: ['ratio', () => value('as','o') / 100],
    bolt_damage: ['damage', () => number(hit('m','o'))],
    bolt_movement_speed: ['ratio', () => value('msp','o') / 100],
    shield_melee_range: ['health', () => shield?.level && shield.v],
    shield_ranged_range: ['health', () => shield?.level && shield.far],
    first_projectile_damage: ['formula', () => formula(hit('m','o'))],
    secondary_projectile_damage: ['formula', () => formula(effect('echoextra'))],
    active_damage: ['formula', () => formula(hit('m','o'))],
    mana_refund_ratio: ['ratio', () => rule?.championDamageToMana],
    health_per_stack: ['health', () => rule?.growth?.hp],
    mana_per_stack: ['resource', () => rule?.growth?.mana],
    spellblade_ap_ratio: ['ratio', () => number(hit('m','b'),'ap') / 100],
    gold_per_minute: ['gold_per_minute', () => f.effects.support && Object.values(shop.support.start).some(v => v.to === name) && growth.gold * 60 / growth.interval],
    cooldown: ['seconds', () => scalar(f.cd)],
    heal_shield_power_per_stack: ['ratio', () => shop.tear.gain[base]?.harmony?.maxManaFraction],
    trigger_health_threshold: ['health', () => value('regenreq')],
    energized_stacks_per_attack: ['stacks', () => value('extraenergy')],
    normal_crit_multiplier: ['ratio', () => value('forcedcrit') / 100],
    true_damage_ratio: ['ratio', () => value('naturaltrue') / 100],
    target_current_health_ratio_melee: ['ratio', () => number(hit('p','a'),'cur') / 100],
    heal_max_health_ratio_per_second: ['ratio', () => number(heal,'own') / 100 / scalar(heal?.for)],
    damage_redirect_ratio: ['ratio', () => value('redirect') / 100],
  };
  const [kind, get] = fields[key] ?? [];
  const expected = unit === 'formula' && one(after?.terms)?.variable === 'ability_power' ? [after.base, after.terms[0].coefficient] : after;
  const actual = get?.();
  return {name, id, field, unit, expected, actual, match: kind === unit && same(expected, actual)};
}

export function auditItems(core, details = false) {
  if (spawnSync('git', ['cat-file', '-e', ref + '^{commit}'], {cwd}).status !== 0) return {available: false, ref};
  const {items, shop, itemSources: book} = core;
  if (book.archive !== ref || book.asOf !== core.version) throw new Error('Sai mốc nguồn trang bị');
  const files = Object.fromEntries(Object.entries(book.image).map(([id, path]) => [id, source(path.split('#')[0])]));
  const changes = source(book.changes).changes.filter(c => c.entity_id.startsWith('item:'));
  const facts = {...items, ...shop.parts, ...Object.fromEntries(Object.values(shop.grown).map(x => [x.to, x.facts]))};
  const rows = [], effects = [], errors = [], unused = new Set(changes.map(c => c.id)), seen = new Set(), counts = {}, fields = {};
  for (const [name, text] of Object.entries(facts)) {
    const meta = book.items[name], f = read(text), observed = new Map(), published = new Map();
    if (!meta?.image?.length) { errors.push(name + ' thiếu nguồn'); continue; }
    for (const loc of meta.image) {
      const [id, at] = loc.split('/'), file = files[id], first = id === '1';
      const row = first ? file.folders[0].files[at].sample : file.observations[at];
      const entity = first ? file.reconciliation.identity_aliases[row.entity_candidate].entity_id : row.identity_candidate.entity_id;
      if (seen.has(loc) || itemId(entity) !== normalize(name)) errors.push(name + ' sai địa chỉ ' + loc);
      seen.add(loc);
      const input = first ? row.facts : {...row.stats, price_gold: row.price_gold};
      for (const [key, x] of Object.entries(input)) {
        if (!Number.isFinite(x)) continue;
        const k = field[key];
        if (!k) {
          if (!first) errors.push(name + ' chưa nhận ra chỉ số ' + key);
          continue;
        }
        const pct = key.endsWith('_fraction') || key === 'critical_strike_chance' || key === 'attack_speed_bonus';
        const v = percent(x, pct ? 100 : 1);
        if (observed.has(k) && !same(observed.get(k), v)) errors.push(name + ' nguồn tự mâu thuẫn ' + k);
        observed.set(k, v);
      }
    }
    for (const id of meta.changes ?? []) {
      const change = changes.find(x => x.id === id);
      if (!change || itemId(change.entity_id) !== normalize(name) || !unused.delete(id)) { errors.push(name + ' sai bản vá ' + id); continue; }
      if (change.field.startsWith('effect.')) {
        const check = checkEffect(shop, name, f, change);
        effects.push(check);
        if (equipmentSource(core, name, change.field).status !== "official") errors.push(name + " thiếu nguồn " + change.field);
        if (!check.match) errors.push('Hiệu ứng ' + id);
        continue;
      }
      const k = patchLabels[change.field.replace(/^stats\./, '')];
      if (!k || !Number.isFinite(change.after)) { errors.push('Chưa đọc được ' + id); continue; }
      const n = change.unit === 'ratio' ? 100 : 1;
      published.set(k, {id, before: percent(change.before, n), after: percent(change.after, n)});
    }
    for (const k of new Set([...observed.keys(), ...published.keys()])) {
      const image = observed.get(k), patch = published.get(k), expected = patch?.after ?? image, actual = stat(shop, name, f, k);
      const superseded = patch && same(patch.before, image) && !same(image, expected);
      const status = !same(expected, actual) ? actual == null ? 'unknown' : 'different' : superseded ? 'updated'
        : patch && image !== undefined ? same(image, expected) ? 'corroborated' : 'conflict' : 'sourced';
      counts[status] = (counts[status] ?? 0) + 1;
      fields[k] = (fields[k] ?? 0) + 1;
      if (['different', 'unknown', 'conflict'].includes(status)) errors.push(name + ' ' + k);
      const label = equipmentSource(core, name, k).status;
      if (label !== (status === 'updated' ? 'official' : status)) errors.push(name + ' nhãn sai ' + k);
      rows.push({name, field: k, image, patch: patch?.id, expected, actual, status});
    }
  }
  errors.push(...unused);
  return {available: true, ref, entries: Object.keys(facts).length, images: seen.size, changes: changes.length, checked: rows.length, effectChecks: effects.length, counts, fields, errors,
    ...(details ? {rows, effects} : {})};
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const audit = auditItems(loadData().core, process.argv.includes('--details'));
  console.log(JSON.stringify(audit, null, 2));
  if (audit.errors?.length) process.exitCode = 1;
}
