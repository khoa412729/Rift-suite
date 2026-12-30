// Các phép tính dùng chính bảng Core của phiên đang chơi. Không dùng giá bán khi trừ thành phần.
const own = (table, key) => typeof key === 'string' && Object.hasOwn(table, key);
const count = x => Number.isSafeInteger(x) && x >= 0;
const price = text => Number(/^gold(\d+)\b/.exec(text)?.[1]);

/** Mỗi nhánh biến đổi thuộc cùng nhóm với món gốc. Khi ghép phải tiêu nguyên liệu trước khi so nhóm. */
export function shopGroups(shop) {
  const result = Object.create(null), add = (n, group) => {
    if (own(result, n)) throw new Error('Trùng nhóm trang bị ' + n);
    result[n] = group;
  };
  for (const [group, names] of Object.entries(shop.groups)) for (const n of names) add(n, group);
  add(shop.rules.boots.base, 'boots');
  add(shop.tear.rule.part, 'tear');
  for (const [n, g] of Object.entries(shop.grown)) {
    const group = own(shop.tear.gain, n) ? 'tear' : 'boots';
    add(n, group);
    add(g.to, group);
  }
  for (const [n, q] of Object.entries(shop.support.start)) {
    add(n, 'quest');
    add(q.to, 'quest');
  }
  return result;
}

function sourcesOf(core) {
  const {parts, grown} = core.shop;
  return {...core.items, ...parts, ...Object.fromEntries(Object.values(grown).map(g => [g.to, g.facts]))};
}

/** Giá còn phải trả nếu mua thẳng món hoặc dùng các thành phần đang có. Không xét chỗ trống hay vị trí tướng. */
export function quotePurchase(core, name, held = []) {
  const {shop} = core, table = sourcesOf(core), groups = shopGroups(shop);
  if (!own(table, name) || !Array.isArray(held) || held.some(n => !own(table, n))) return null;
  if (Object.values(shop.grown).some(g => g.to === name) || Object.values(shop.support.start).some(q => q.to === name)) return null;
  const left = [...held], used = [], open = new Set();
  function take(n) {
    if (!own(table, n) || open.has(n)) return false;
    const i = left.indexOf(n);
    if (i >= 0) { used.push(...left.splice(i, 1)); return true; }
    open.add(n);
    const ok = (shop.paths[n] ?? []).every(take);
    open.delete(n);
    return ok;
  }
  if (!(shop.paths[name] ?? []).every(take)) return null;
  if (groups[name] && left.some(n => groups[n] === groups[name])) return null;
  const gold = price(table[name]), due = gold - used.reduce((sum, n) => sum + price(table[n]), 0);
  return count(due) && gold > 0 ? {gold, due, used} : null;
}

/** Giá trị lý thuyết trước làm tròn. Hoàn tác việc mua là thao tác khác với bán. */
export function quoteSale(core, name) {
  const table = sourcesOf(core);
  if (!own(table, name)) return null;
  const source = Object.entries({...core.shop.support.start, ...core.shop.grown}).find(([, g]) => g.to === name && g.from == null);
  const raw = price(table[source?.[0] ?? name]) * core.shop.rules.sell.percent / 100;
  return Number.isFinite(raw) ? {raw, gold: count(raw) ? raw : null} : null;
}

/** Chưa biết đồng hồ hoặc điểm đã tích thì không kết luận có thể nâng ngay. */
export function upgradeOf(core, name, state = {}) {
  const {shop} = core, quest = shop.support.start, isQuest = own(quest, name);
  if (!isQuest && !own(shop.grown, name)) return null;
  const g = isQuest ? quest[name] : shop.grown[name];
  const [at, key, automatic] = isQuest ? [shop.support.quest.gold, 'questGold', shop.support.quest.automatic]
    : g.from != null ? [g.from, 'seconds', false] : [shop.tear.rule.cap, 'charge', shop.tear.rule.automatic];
  const fee = automatic ? 0 : price(g.facts) - price(core.items[name]);
  const ready = Number.isFinite(state[key]) && state[key] >= 0 ? state[key] >= at : null;
  return count(fee) ? {to: g.to, fee, ready, automatic} : null;
}

/** Mức tăng của một sự kiện. triggers là số lượt đã dùng trong cửa sổ hiện tại, không tự đặt nhịp tích. */
export function chargeMana(shop, name, {event, charge, triggers}) {
  const {gain, rule} = shop.tear;
  if (!own(gain, name) || !count(charge) || !count(triggers)) return null;
  if (charge >= rule.cap || !gain[name].on.includes(event) || triggers >= rule.maxTriggers) return 0;
  const limit = gain[name].limitConflict;
  if (limit && triggers >= Math.min(limit.riot73, limit.owner)) return null;
  return Math.min(rule.cap - charge, gain[name].mana);
}

/** Một lần kích hoạt Cống Phẩm. Tỉ lệ máu lính từ 0 tới 1 trước đòn đánh. */
export function triggerTribute(shop, {item, charges, ally, nearQuest, action, target, health}) {
  const {start, tribute: t} = shop.support;
  if (!own(start, item) || !count(charges) || charges < t.consume || charges > t.cap || t.requiresAlly && !ally || t.blockedNearQuest && nearQuest) return null;
  const execute = target === 'minion' && action === 'attack' && Number.isFinite(health) && health > 0 && health < t.minionHealthBelow;
  const death = target === 'minion' && action === 'nearbyDeath' && charges === t.nearbyMinionDeathAt;
  if (!execute && !death && !(t.targets.includes(target) && t.actions.includes(action))) return null;
  return {consume: t.consume, gold: t.gold, heal: t.heal, execute, stackTo: t.stackTo};
}

/** Chỉ phần cộng ngoài hp/haste tĩnh. seconds tính từ lúc hoàn thành nhiệm vụ, chưa biết nhánh thì không cộng AD/AP. */
export function supportStats(core, name, adaptive, seconds = 0) {
  const out = {ad: 0, ap: 0, hp: 0}, rules = core.shop?.support;
  if (!rules) return out;
  const {start, growth} = rules, before = own(start, name);
  const source = before ? start[name] : Object.values(start).find(x => x.to === name);
  if (!source) return out;
  const ticks = !before && Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds / growth.interval) : 0;
  const gain = k => Math.min(ticks * growth[k], growth[k + 'Cap']);
  out.hp = gain('hp');
  if (adaptive === 'ad' || adaptive === 'ap') {
    const key = before ? adaptive : adaptive === 'ad' ? 'afterAd' : 'afterAp';
    out[adaptive] = (source[key] ?? 0) + gain(adaptive);
  }
  return out;
}
