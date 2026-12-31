// node core/check-shop.mjs. Đọc bản lưu bằng Git nếu có sẵn, không tải gì khi kiểm.
import {execFileSync, spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {loadData} from '../app/build.mjs';
import {shopGroups} from '../lab/shop.js';

const archive = '64d91ffc93911e1302332afd613bc03d19caf4e1', cwd = fileURLToPath(new URL('..', import.meta.url));
const table = o => o != null && typeof o === 'object' && !Array.isArray(o);
const gold = t => Number(/^gold(\d+)(?: |$)/.exec(t)?.[1]);
const stat = (s, key) => typeof s === 'string' ? s.split(' ').filter(t => t.startsWith(key) && /^\d+$/.test(t.slice(key.length))).map(t => Number(t.slice(key.length))) : [];
const positive = n => Number.isSafeInteger(n) && n > 0;
const fraction = n => Number.isFinite(n) && n > 0 && n <= 1;
const same = (a, b) => Array.isArray(a) && Array.isArray(b) && JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());

/** Dùng được cả khi bản sao Git chỉ có một commit. Không lấy số lượng món hiện tại làm quy tắc trò chơi. */
export function validateShop({shop, items}) {
  const errors = [], check = (ok, note) => { if (!ok) errors.push(note); };
  if (!table(items) || !table(shop)) return ['Thiếu bảng trang bị'];
  for (const k of ['parts', 'paths', 'grown', 'rules', 'groups', 'tear', 'support', 'effects', 'disputed', 'evidence']) check(table(shop[k]), k);
  if (errors.length) return errors;
  const {parts, paths, grown, rules, groups, tear, support} = shop;
  for (const x of [rules.boots, rules.sell, tear.rule, tear.gain, support.start, support.quest, support.tribute, support.growth]) check(table(x), 'Thiếu quy tắc');
  if (errors.length || ![rules.basic, rules.standalone].every(Array.isArray)) return ['Thiếu quy tắc cửa hàng'];
  const prices = new Map(), record = (n, t) => {
    check(!prices.has(n), 'Tên trùng ' + n);
    check(typeof t === 'string' && positive(gold(t)) && t.split(' ').filter(x => x.startsWith('gold')).length === 1, 'Giá ' + n);
    prices.set(n, gold(t));
  };
  for (const group of [items, parts]) for (const [n, t] of Object.entries(group)) record(n, t);
  for (const [n, r] of Object.entries(shop.disputed)) {
    check(r?.status === 'official' && /^\d+\.\d+[a-z]?$/.test(r.published) && same(r.previous, paths[n]) &&
      Array.isArray(r.client) && r.client.length && r.client.every(x => prices.has(x)) && !same(r.previous, r.client), 'Căn cứ ghép ' + n);
  }
  const rewards = new Set(), start = Object.keys(support.start);
  for (const [n, q] of Object.entries(support.start)) {
    check(Object.hasOwn(items, n) && Object.hasOwn(items, q?.to) && !rewards.has(q?.to), 'Đổi nhiệm vụ ' + n);
    rewards.add(q?.to);
  }
  const roots = new Set([...rules.basic, ...rules.standalone, rules.boots.base, tear.rule.part, ...start]);
  const material = new Set([...Object.keys(parts), ...rules.basic]);
  for (const n of [...roots, ...rewards]) check(prices.has(n) && !Object.hasOwn(paths, n), 'Không phải đích ghép ' + n);
  for (const n of prices.keys()) check(roots.has(n) || rewards.has(n) || Object.hasOwn(paths, n), 'Thiếu công thức ' + n);
  const used = new Set(), open = new Set(), seen = new Set();
  function visit(n) {
    if (open.has(n)) { errors.push('Vòng ghép ' + n); return; }
    if (seen.has(n) || !Object.hasOwn(paths, n)) return;
    if (!Array.isArray(paths[n]) || !paths[n].length) { errors.push('Công thức trống ' + n); return; }
    open.add(n);
    let fee = prices.get(n);
    for (const part of paths[n]) {
      check(material.has(part), 'Sai thành phần ' + n + ' / ' + part);
      fee -= prices.get(part);
      used.add(part);
      if (typeof part === 'string') visit(part);
    }
    check(Number.isSafeInteger(fee) && fee >= 0, 'Phí ghép ' + n);
    seen.add(n);
    open.delete(n);
  }
  for (const n of Object.keys(paths)) visit(n);
  for (const n of material) check(used.has(n), 'Không dẫn tới trang bị ' + n);
  for (const [n, g] of Object.entries(grown)) {
    if (!table(g) || !g.to || typeof g.to !== 'string') { errors.push('Thiếu dạng nâng cấp ' + n); continue; }
    record(g.to, g.facts);
    const boot = typeof items[n] === 'string' && items[n].split(' ').includes('boots');
    check(Object.hasOwn(items, n) && boot === Object.hasOwn(g, 'from'), 'Loại nâng cấp ' + n);
    if (boot) check(positive(g.from) && prices.get(g.to) > prices.get(n) && Array.isArray(paths[n]) && paths[n].includes(rules.boots.base), 'Nâng giày ' + n);
    else check(Object.hasOwn(tear.gain, n) && prices.get(n) === prices.get(g.to) && Array.isArray(paths[n]) && paths[n].includes(tear.rule.part), 'Tự biến đổi ' + n);
  }
  for (const n of Object.keys(items)) if (typeof items[n] === 'string' && items[n].split(' ').includes('boots')) check(Object.hasOwn(grown, n), 'Thiếu giày bậc ba ' + n);
  for (const [n, r] of Object.entries(tear.gain)) {
    check(n === tear.rule.part || Object.hasOwn(grown, n), 'Gốc tích năng lượng ' + n);
    const mana = stat(items[n] ?? parts[n], 'mana');
    check(mana.length === 2 && positive(mana[0]) && mana[1] === tear.rule.cap, 'Trần tích năng lượng ' + n);
    if (grown[n]) {
      const after = stat(grown[n].facts, 'mana');
      check(after.length === 1 && after[0] === mana[0] + mana[1], 'Năng lượng sau biến đổi ' + n);
    }
    if (r?.harmony) check(fraction(r.harmony.maxManaFraction), 'Đơn vị năng lượng ' + n);
    check(table(r) && positive(r.mana) && fraction(r.refund) && Array.isArray(r.on) && r.on.length, 'Kích hoạt ' + n);
    if (r?.maxTriggers != null) check(positive(r.maxTriggers) && r.maxTriggers <= tear.rule.maxTriggers, 'Giới hạn lượt ' + n);
    if (r?.limitConflict) {
      const {status, riot73, owner} = r.limitConflict;
      check(status === 'official' && positive(riot73) && positive(owner) && riot73 !== owner && r.maxTriggers === riot73, 'Mốc Riot ' + n);
    }
  }
  const {tribute, growth, quest} = support;
  check([tear.rule.cap, tear.rule.maxTriggers, tear.rule.window].every(positive) && tear.rule.automatic === true, 'Tích năng lượng');
  check(tear.rule.limit === 1 && rules.boots.limit === 1 && quest.teamActiveLimit === 1 && quest.automatic === true, 'Giới hạn sở hữu và nhiệm vụ');
  check([tribute.interval, tribute.cap, tribute.consume, tribute.gold, quest.gold, growth.interval, growth.gold].every(positive), 'Nhiệm vụ');
  check(fraction(tribute.minionHealthBelow) && tribute.consume <= tribute.cap && tribute.nearbyMinionDeathAt <= tribute.cap, 'Điều kiện Cống Phẩm');
  for (const k of ['ad', 'ap', 'hp']) check(positive(growth[k]) && positive(growth[k + 'Cap']) && growth[k] <= growth[k + 'Cap'], 'Tăng trưởng ' + k);
  check(positive(rules.sell.percent) && rules.sell.percent <= 100 && rules.sell.undoPercent === 100, 'Giá bán');
  for (const [g, list] of Object.entries(groups)) check(Array.isArray(list) && list.length > 1, 'Nhóm ' + g);
  try { for (const n of Object.keys(shopGroups(shop))) check(prices.has(n), 'Không có món ' + n); }
  catch (err) { errors.push(err.message); }
  for (const [n, e] of Object.entries(shop.effects)) {
    check(prices.has(n) && table(e), 'Hiệu ứng không có món ' + n);
    if (e?.championDamageToMana != null) check(fraction(e.championDamageToMana) && fraction(e.spentManaToHealth) && positive(e.healthCap), 'Vĩnh Hằng ' + n);
    if (!e?.growth) continue;
    const g = e.growth;
    check(positive(g.interval) && positive(g.cap), 'Nhịp tích ' + n);
    for (const k of ['hp', 'mana', 'ap']) {
      const v = stat(items[n], k);
      check(positive(g[k]) && v.length === 2 && v[1] === g[k] * g.cap, 'Trần ' + k + ' của ' + n);
    }
  }
  return errors;
}

const norm = n => n.replace(/^item:/, '').toLowerCase().replace(/[^a-z0-9]/g, '');
const get = path => JSON.parse(execFileSync('git', ['show', archive + ':' + path], {cwd, maxBuffer: 3e6, encoding: 'utf8'}));
const capture = name => get('core/evidence/owner_client_tooltip_intake_2026-12-' + name + '.json');

/** So đa tập để không mất thành phần lặp. Kiểm lại tên biểu tượng bằng mã ghép cũ, không xem đó là thử trong trận. */
export function auditShop(core) {
  const {shop, items} = core, {paths, parts, grown, disputed, support} = shop;
  const report = {errors: validateShop(core), recipes: Object.keys(paths).length, parts: Object.keys(parts).length, archive: null};
  if (spawnSync('git', ['cat-file', '-e', archive + '^{commit}'], {cwd}).status !== 0) return report;
  const {combat, items: past} = get('laboratory/core/Rift_Data_Pack_7_3g_v10_4_5_R2.json');
  const changes = get('core/patches/reported_changes.json').changes;
  const raw = {...items, ...parts, ...Object.fromEntries(Object.values(grown).map(g => [g.to, g.facts]))};
  const names = new Map(Object.keys(raw).map(n => [norm(n), n]));
  const byId = id => names.get(norm(id ?? '')), fees = n => gold(raw[n]) - paths[n].reduce((s, p) => s + gold(raw[p]), 0);
  const a = report.archive = {ref: archive, recipes: 0, iconRecipes: 0, outside: [], conflicts: [], overriddenIcons: [], superseded: [], ownerPrices: 0, prices: 0, feesChanged: {}, errors: []};
  if (report.errors.length) return report;
  const price = (n, old) => {
    if (!n || !old) return;
    const patch = shop.evidence.price.overrides[n];
    const change = changes.find(c => c.patch === patch && c.mode === 'standard_balance' && c.field === 'price' && byId(c.entity_id) === n && c.before === old);
    if (change && !a.superseded.includes(n)) a.superseded.push(n);
    if ((change?.after ?? old) !== gold(raw[n])) a.errors.push('Giá ' + n);
  };
  for (const [n, data] of Object.entries(past)) if (data.gold != null) { a.prices++; price(n, data.gold); }
  for (const n of Object.keys(paths)) {
    const prev = combat.recipes[n];
    if (!prev) { a.outside.push(n); continue; }
    a.recipes++;
    if (!same(paths[n], prev.parts)) {
      a.conflicts.push(n);
      a.errors.push('Khác bản lưu ' + n);
    }
    const fee = fees(n);
    if (prev.combine !== fee) a.feesChanged[n] = [prev.combine, fee];
  }
  const seen = new Set();
  for (const r of [...capture('11_items2').observations, ...capture('11_items3').observations]) {
    const n = byId(r.identity_candidate.entity_id);
    if (!n) { a.errors.push('Không khớp tên ' + r.entity_candidate); continue; }
    if (r.price_gold != null) { seen.add(n); price(n, r.price_gold); }
    if (!r.recipe?.components_icon_candidates?.length) continue;
    const list = r.recipe.component_identity_candidates.map(x => byId(x.entity_id_candidate));
    if (!same(paths[n], list)) {
      const record = disputed[n];
      if (record?.status === 'official' && same(record.client, list) && same(record.previous, paths[n])) a.overriddenIcons.push(n);
      else a.errors.push('Biểu tượng ' + n);
    }
    a.iconRecipes++;
  }
  for (const {sample} of capture('10').folders.find(r => r.name === 'Items').files) {
    const original = sample.facts.price_gold ?? sample.facts.gold;
    if (!original) continue;
    const n = sample.entity_candidate === 'Nhẫn Thiên Khải' ? 'Ring of Revelation' : sample.entity_candidate.split(' / ').map(byId).find(Boolean);
    if (!n) { a.errors.push('Không khớp tên ' + sample.entity_candidate); continue; }
    seen.add(n);
    price(n, original);
  }
  for (const name of Object.keys(disputed)) if (!a.overriddenIcons.includes(name)) a.errors.push('Thiếu đối chiếu ảnh ' + name);
  a.ownerPrices = seen.size;
  for (const n of [...Object.keys(items), ...Object.keys(parts)]) {
    if (!seen.has(n) && !Object.values(support.start).some(q => q.to === n)) a.errors.push('Giá không có ảnh ' + n);
  }
  return report;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const report = auditShop(loadData().core);
  console.log(JSON.stringify(report, null, 2));
  if (report.errors.length || report.archive?.errors.length) process.exitCode = 1;
}
