// Giá tổng và công thức ghép phải cùng đúng, dù người chơi dán từ trang hay mở bản đã lưu.
const own = (table, n) => typeof n === 'string' && Object.hasOwn(table, n);
const amount = text => Number(/^gold([1-9]\d*)\b/.exec(text)?.[1]);
const positive = x => Number.isSafeInteger(x) && x > 0;
const equal = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());
const matches = (parts, prices, fee, price, total) => {
  if (prices !== undefined && (!Array.isArray(prices) || prices.length !== parts.length || prices.some((v, i) => v !== null && v !== price(parts[i])))) return false;
  return fee === undefined || Number.isSafeInteger(fee) && fee >= 0 && parts.reduce((s, n) => s + price(n), fee) === total;
};

// Khi một số còn là trần tích hoặc tham gia đổi dạng, không thể thay riêng như chỉ số tĩnh.
export function growthField(shop, name, f) {
  if (!f || !shop) return false;
  if (own(shop.tear?.gain ?? {}, name) && /^mana\d+$/.test(f.was)) {
    const cap = 'mana' + shop.tear.rule.cap;
    if (f.was === cap || f.now === cap || own(shop.grown ?? {}, name)) return true;
  }
  const growth = shop.effects?.[name]?.growth;
  if (!growth) return false;
  return ['hp', 'mana', 'ap'].some(k => {
    const limit = k + (growth[k] * growth.cap);
    return f.was === limit || f.now === limit;
  });
}

/** Kiểm tra cả các món không được nhắc tới nhưng dùng nguyên liệu vừa đổi giá. */
export function validTree(core, patch) {
  const {parts = {}, paths: before = {}, grown = {}, rules, support} = core.shop ?? {};
  const paths = {...before}, prices = new Map(), recipes = patch.recipes === undefined ? [] : patch.recipes;
  const old = n => amount(parts[n] ?? core.items[n]), price = n => prices.get(n) ?? old(n);
  if (!Array.isArray(recipes)) return false;
  for (const kind of ['parts', 'items']) {
    const rows = patch[kind] ?? [], table = kind === 'parts' ? parts : core.items;
    if (!Array.isArray(rows)) return false;
    for (const row of rows) {
      if (!row || row.facts !== undefined && !Array.isArray(row.facts)) return false;
      if (row.facts?.some(f => growthField(core.shop, row.name, f))) return false;
      for (const f of row.facts ?? []) if (/^gold/.test(f?.was) || /^gold/.test(f?.now)) {
        const n = row.name, next = amount(f.now);
        if (!own(table, n) || prices.has(n) || f.key !== '' || f.was !== 'gold' + old(n) || !positive(next) || f.now !== 'gold' + next) return false;
        prices.set(n, next);
      }
    }
  }
  if (!prices.size && !recipes.length) return true;
  // Các món nâng cấp tự động dùng cùng giá gốc. Đổi riêng một đầu làm sai giá bán.
  const quest = support?.start ?? {};
  for (const [n, x] of Object.entries(quest)) if ((prices.has(n) || prices.has(x.to)) && price(n) !== price(x.to)) return false;
  for (const [n, x] of Object.entries(grown)) if (prices.has(n) && (x.from == null ? price(n) !== amount(x.facts) : price(n) >= amount(x.facts))) return false;
  const locked = [rules?.boots?.base ?? 'Boots of Speed', core.shop?.tear?.rule?.part ?? 'Tear of the Goddess'];
  const basic = new Set(rules?.basic ?? Object.values(before).flat().filter(n => !own(before, n) && own(core.items, n)));
  const seen = new Set(), count = (a, key) => a.filter(n => n === key).length;
  for (const r of recipes) {
    if (!own(before, r?.name) || seen.has(r.name)) return false;
    const {name, was, now} = r;
    if (![was, now].every(a => Array.isArray(a) && a.length && a.every(x => own(parts, x) || basic.has(x)))) return false;
    if (!equal(was, before[name]) || locked.some(k => count(was, k) !== count(now, k))) return false;
    if (!matches(was, r.oldPrices, r.oldFee, old, old(name)) || !matches(now, r.prices, r.fee, price, price(name))) return false;
    paths[name] = now;
    seen.add(name);
  }
  // Không dùng tổng giá để suy ra cây không có vòng. Hai món cùng giá có thể trỏ ngược nhau.
  const done = new Set(), open = new Set();
  function valid(name) {
    if (done.has(name)) return true;
    if (open.has(name) || !positive(price(name))) return false;
    if (!own(paths, name)) return true;
    open.add(name);
    const children = paths[name];
    if (!children.every(valid) || children.reduce((sum, n) => sum + price(n), 0) > price(name)) return false;
    open.delete(name);
    done.add(name);
    return true;
  }
  if (!Object.keys(paths).every(valid)) return false;
  // Nếu một nguyên liệu mất mọi đường ghép, cần xác minh thông báo xóa hoặc đổi loại món.
  const used = new Set(Object.values(paths).flat());
  return Object.values(before).every(path => path.every(n => used.has(n)));
}
