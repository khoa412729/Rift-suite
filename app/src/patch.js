// Cập nhật dữ liệu ngay trên máy, không cần mạng: đọc patch notes của Riot hoặc bảng tỉ lệ thắng do người dùng dán vào,
// rồi chồng lên dữ liệu gốc. Dữ liệu gốc không bao giờ bị sửa, nên lúc nào cũng quay lại được.
import {LANES, has, plain} from './base.js';
import {borrow, purchases, canRemove} from './shop.js';
import {change, locate, revised, sound, itemChange, validShop} from '../../lab/revise.js';
import {growthField} from '../../lab/shop-patch.js';

const DAY = 864e5;
const HEAD = {
  champions: ['champion', 'champions', 'champion adjustments', 'champion changes', 'new champion', 'new champions', 'new', 'tuong', 'tuong moi', 'dieu chinh tuong', 'thay doi tuong'],
  items: ['item', 'items', 'item adjustments', 'item changes', 'new items', 'items removed', 'removed items', 'trang bi moi', 'trang bi bi xoa', 'trang bi', 'dieu chinh trang bi', 'thay doi trang bi'],
  runes: ['runes', 'rune adjustments', 'rune changes', 'ngoc', 'ngoc bo tro', 'dieu chinh ngoc'],
  off: ['systems', 'system changes', 'summoner spells', 'spells', 'rift', 'the rift', 'battlefield', 'map', 'ranked', 'bug fixes', 'game modes', 'related articles', 'features', 'events', 'skins',
    'phep bo tro', 'chien truong', 'he thong', 'thay doi ve he thong', 'xep hang', 'sua loi', 'bai viet lien quan', 'su kien'],
};
const LESS_IS_MORE = /cooldown|hoi chieu|cast time|windup|delay|\bprice\b|\bcost\b|\bgia$|tieu hao|damage taken|sat thuong (nhan|ganh)|falloff/;
const REFUND = /reduc|refund|giam|hoan/;
const NERF = /ton(e|ing)[^.]{0,40}down|rein(ing)?[^.]{0,30} in\b|dialing back|nerf|pull(ing)? back|giam bot|kim bot|giam suc manh/;
const SHIFT = /redistribut|shift(ing)?\b|rather than|phan bo|dieu chinh lai/;
const NOT_A_NAME = /system|adjustment|update|change|stat|reward|penalty|ranked|gameplay|he thong|dieu chinh|thay doi/;
const BUFF = /buff|boost|stronger|strengthen|extra|more power|some love|tang suc manh|uu ai|cai thien|gia tang/;

const numbers = s => (s.replace(/\([^)]*(level|cấp)[^)]*\)/gi, '').match(/\d+(?:[.,]\d+)?/g) ?? []).map(n => Number(n.replace(',', '.')));

/** Một dòng "trước → sau": phần lợi là số dương, phần hại là số âm. Dòng vừa lợi vừa hại thì trả cả hai. */
function lineWorth(line, parsed) {
  const [left, after] = line.split('→'), at = left.lastIndexOf(':'), label = plain(at < 0 ? '' : left.slice(0, at)), a = numbers(at < 0 ? left : left.slice(at + 1)), b = numbers(after);
  if (!a.length) return [];
  if (!b.length) return /remov|loai bo|bo/.test(plain(after)) ? [-0.5] : [];
  if (!parsed) return [];
  const mean = l => l.reduce((x, y) => x + y, 0) / l.length;
  const pairs = a.length === b.length ? a.map((x, i) => [x, b[i]]) : [[mean(a), mean(b)]];
  const changes = pairs.map(([x, y]) => (y - x) / Math.max(Math.abs(x), 0.01)).filter(c => Math.abs(c) >= 0.01);
  const flip = LESS_IS_MORE.test(label) && !REFUND.test(label) ? -1 : 1;
  return [changes.filter(c => c > 0), changes.filter(c => c < 0)].filter(l => l.length)
    .map(l => flip * Math.sign(l[0]) * Math.min(1, Math.max(0.3, Math.abs(mean(l)) / 0.15)) * l.length / changes.length);
}

/** Gộp các dòng của một tướng hoặc món đồ: 2 mạnh hẳn, 1 mạnh lên, 0 chỉnh qua chỉnh lại, -1 yếu đi, -2 yếu hẳn. */
function verdict({worth, intro}) {
  const up = worth.filter(x => x > 0).reduce((a, b) => a + b, 0), down = -worth.filter(x => x < 0).reduce((a, b) => a + b, 0);
  const said = plain(intro), word = NERF.test(said) - BUFF.test(said);
  if (!up && !down) return -word || 0;
  if (up && down && Math.min(up, down) / Math.max(up, down) >= 0.4) return 0;
  return Math.sign(up - down) * (Math.abs(up - down) >= 2 && !(up && down && SHIFT.test(said)) ? 2 : 1);
}

/** So hai số hiệu bản: 7.10 mới hơn 7.3i, 7.3i mới hơn 7.3. */
const order = v => {
  const m = typeof v === 'string' && v.match(/^([1-9]\d*)\.(0|[1-9]\d{0,2})([a-z]?)$/);
  if (!m) return 0;
  const n = m[1] * 1e5 + m[2] * 100 + (m[3] ? m[3].charCodeAt(0) - 96 : 0);
  return Number.isSafeInteger(n) ? n : 0;
};
export const older = (a, b) => order(a.v) - order(b.v);

/** Ngày của bài: mã nguồn trang ghi kiểu máy, còn chép tay thì tiếng Anh ghi tháng trước, tiếng Việt ghi ngày trước. */
function dateIn(text, vietnamese) {
  const m = text.match(/\b(20\d\d)-(\d\d)-(\d\d)(?=T|\b)/), s = text.match(/\b(\d{1,2})\/(\d{1,2})\/(20\d\d)\b/);
  // Ngày của bài đứng trước, ngày của các bài liên quan đứng sau.
  if (m && !(s?.index < m.index)) return m.slice(1).join('-');
  if (!s) return null;
  const dayFirst = s[1] > 12 || s[2] <= 12 && vietnamese, [d, mo] = dayFirst ? [s[1], s[2]] : [s[2], s[1]];
  return `${s[3]}-${mo.padStart(2, '0')}-${d.padStart(2, '0')}`;
}

const KINDS = ['champions', 'items', 'runes', 'parts'];
/** Ghép từng bản riêng. Một công thức ở bản sau có thể dựa vào giá của bản trước. */
const between = (list, since, before = Infinity) => list.filter(p => order(p.v) > order(since) && order(p.v) < before).sort(older);
const coreWith = (core, list, skipped) => list.reduce((c, p) => hasFacts(p) ? revised(c, p, skipped) : c, core);

const TITLE = /(patch notes|cập nhật(?: tốc chiến)?|patch)\s+(\d+\.\d+[a-z]?)(?![\w.])/i;
const MODE = /^(?:(?:aaa )?aram|arena|urf|one for all|ultimate spellbook|all random all mid|vo dai|mot cho tat ca)\b/;
const REWORK = /^(?:\[?(?:new|removed?|rework(?:ed)?|deleted|moi|da xoa|xoa|loai bo|lam lai)\b|(?:item|passive|unique passive) (?:removed|rework)|(?:trang bi|noi tai) (?:moi|bi xoa|lam lai))|(?:[→:]\s*|\[)(?:removed|rework|deleted|da xoa|loai bo|lam lai)\b/;
const REVIEW = 'Có thay đổi cơ chế, thêm hoặc xóa trang bị. Giữ nguyên dữ kiện của những món này.';
const BUY = /^(?:(?:(?:total|purchase) )?price|(?:tong )?gia(?: tien| mua)?)\s*[:：]/;
const RECIPE = /^(?:recipe|build path|build recipe|cong thuc(?: ghep)?|thanh phan)\s*[:：]/;

function pageOf(text) {
  const lines = text.normalize('NFC').split(/\r?\n/).map(s => s.replace(/[\u200b\u00a0]/g, ' ').trim()).filter(Boolean);
  const end = lines.findIndex(s => /^(?:related articles|(?:nhung )?bai viet lien quan)$/.test(plain(s)));
  if (end >= 0) lines.length = end;
  const titles = lines.filter(line => TITLE.test(line)), title = titles[0]?.match(TITLE);
  const v = title?.[2].toLowerCase(), name = plain(titles[0] ?? '');
  const named = /\b(?:wild rift|toc chien)\b/.test(name);
  const pc = !named && /\b(?:league of legends|lien minh huyen thoai|pc)\b/.test(name);
  const mixed = titles.some(s => s.match(TITLE)[2].toLowerCase() !== v ||
    /\b(?:league of legends|lien minh huyen thoai|pc)\b/.test(plain(s)) && !/\b(?:wild rift|toc chien)\b/.test(plain(s)));
  return {lines, v, named, pc, mixed, date: dateIn(lines.join('\n'), /cập nhật/i.test(title?.[1] ?? ''))};
}

/** Chỉ kiểm tra nhận dạng khi xếp các trang. Chưa có dữ kiện của trang trước để đối chiếu số. */
export function patchIdentity(text) {
  const {v, named, pc, mixed, date} = pageOf(text);
  return named && !pc && !mixed && order(v) && validDay(date) ? {v, date} : null;
}

// Số bản không liên tiếp là dấu hiệu cần đọc thêm. Có bản chỉ sửa chế độ phụ nên không tự suy ra số liệu bị thiếu.
const gap = (before, v) => order(before) && order(v) > order(before) + 1 && (/\d[a-z]$/.test(v) || order(v) - order(before) > 100);
const dictionary = rows => new Map(rows.flatMap(([n, vn]) => [n, vn].filter(Boolean).map(s => [plain(s), n])));

// Giá kèm trong ngoặc là của từng nguyên liệu. Số đứng riêng cuối vế là phí ghép.
function recipeOf(line, name, names) {
  const pair = line.slice(line.search(/[:：]/) + 1).split('→');
  if (pair.length !== 2) return null;
  const recipe = {name};
  for (const [i, side] of pair.entries()) {
    const bits = side.split('+').map(x => x.trim()), parts = [], prices = [];
    const fee = bits.at(-1).match(/^(\d+)(?:\s*(?:gold|vàng))?$/i);
    if (fee) { recipe[i ? 'fee' : 'oldFee'] = Number(fee[1]); bits.pop(); }
    for (const bit of bits) {
      const m = bit.match(/^([^()]+?)(?:\s*\((\d+)(?:\s*(?:gold|vàng))?\))?$/i);
      if (!m || !names.has(plain(m[1]))) return null;
      parts.push(names.get(plain(m[1])));
      prices.push(m[2] ? Number(m[2]) : null);
    }
    if (!parts.length) return null;
    recipe[i ? 'now' : 'was'] = parts;
    if (prices.some(x => x !== null)) recipe[i ? 'prices' : 'oldPrices'] = prices;
  }
  return recipe;
}

// Giá và công thức phải khớp cùng lúc, kể cả khi mở lại bản lưu.
function dropShopChanges(patch) {
  let dropped = patch.recipes?.length ?? 0;
  delete patch.recipes;
  for (const row of [...patch.items, ...patch.parts ?? []]) if (row.facts) {
    const keep = row.facts.filter(f => !f.was.startsWith('gold'));
    dropped += row.facts.length - keep.length;
    if (keep.length) row.facts = keep;
    else delete row.facts;
  }
  if (patch.parts) {
    patch.parts = patch.parts.filter(x => x.facts);
    if (!patch.parts.length) delete patch.parts;
  }
  return dropped;
}

/** Đọc trang patch notes người dùng chép vào, tiếng Anh hay tiếng Việt. Không giữ nội dung bài viết. */
export function readPatch(data, text, review = []) {
  const {lines, v, date, named, pc, mixed} = pageOf(text);
  if (!order(v) || pc || mixed) return null;
  const champ = dictionary(Object.keys(data.champions).map(n => [n]));
  const item = dictionary(Object.entries(data.items).map(([n, i]) => [n, i.vn]));
  const piece = dictionary(Object.entries(data.parts ?? {}).filter(([n]) => data.core?.shop?.parts[n]));
  const ingredients = new Map([...item, ...piece]);
  const rune = new Map(Object.entries(data.runes).flatMap(([n, r]) => [[plain(n), n], [plain(r.vn), n]]));
  const found = Object.fromEntries(KINDS.map(k => [k, new Map()])), unknown = [];
  let added = false, part = null, now = null, waiting = null, lost = null, heading = '';
  const open = (kind, name) => {
    if (!found[kind].has(name)) found[kind].set(name, {kind, name, worth: [], monsters: [], intro: '', blocks: [], recipes: [], prices: 0});
    now = found[kind].get(name);
    if (added) now.rework = true;
    heading = '';
  };
  for (const [i, line] of lines.entries()) {
    const p = plain(line), arrow = line.includes('→'), next = lines[i + 1] ?? '';
    if (MODE.test(p)) break;
    if (HEAD.off.includes(p)) { part = now = waiting = lost = null; continue; }
    const head = KINDS.find(k => HEAD[k]?.includes(p));
    if ((head === 'items' || !head && part === 'items') && (REWORK.test(p) || p === 'items removed')) {
      if (!review.includes(REVIEW)) review.push(REVIEW);
      if (now && !head) now.rework = true;
    }
    if (head) { added = head === 'items' && /new|removed|moi|xoa/.test(p); part = head; now = waiting = lost = null; continue; }
    if (!part || /^\([a-z0-9]\)/i.test(line) && !arrow) continue;
    if (waiting && !arrow) {
      // Tiêu đề lạ (có khi bị dịch nhầm): tìm tên tướng trong câu giới thiệu ngay dưới.
      const said = ` ${p.replace(/[^a-z0-9& ]/g, ' ')} `, name = line.split(' ').length > 5 && [...champ].map(([k, n]) => [said.indexOf(` ${k} `), n]).filter(([i]) => i >= 0).sort((a, b) => a[0] - b[0])[0]?.[1];
      if (name) { open('champions', name); now.intro = line; } else lost = waiting;
      waiting = null;
      continue;
    }
    if (!arrow && part === 'champions') {
      const [name, title] = line.split(/,\s+/);
      if (champ.has(p)) { open('champions', champ.get(p)); continue; }
      if (line === line.toUpperCase() && /\p{L}{2}/u.test(line) && line.split(' ').length < 7) {
        now = lost = null;
        if (title && champ.has(plain(name))) continue;
        if (title) unknown.push(name[0] + name.slice(1).toLowerCase()); else if (!NOT_A_NAME.test(p)) waiting = line;
        continue;
      }
    }
    if (!arrow && part === 'items' && item.has(p)) { open('items', item.get(p)); continue; }
    if (!arrow && part === 'items' && piece.has(p)) { open('parts', piece.get(p)); continue; }
    if (!arrow && part === 'runes') { if (rune.has(p)) open('runes', rune.get(p)); else if (line.split(' ').length < 7) now = null; continue; }
    // Đề mục lạ có thể là món ngoài danh mục. Chỉ nối dòng tiếp theo khi biết rõ mục đang đọc.
    if (part === 'items' && !arrow && line.split(' ').length < 7
      && !/^(?:base stats|chi so co ban|ruined strikes?|cu danh vo danh|sacrifice|guiding light|spellblade|kiem phep)[:：]?$/.test(p)
      && (next.includes('→') || /^(base stats|chi so co ban)/.test(plain(next)) || next.split(' ').length > 8)) {
      now = null;
      continue;
    }
    if (!now && arrow && part === 'items' && !review.includes(REVIEW)) {
      const note = 'Chưa xác định được tên trang bị cho một số thay đổi.';
      if (!review.includes(note)) review.push(note);
    }
    if (!now) { if (arrow && lost) { unknown.push(lost); lost = null; } continue; }
    if (!arrow) { if (line.split(' ').length > 6) { if (!now.worth.length) now.intro += ` ${line}`; } else heading = line; continue; }
    if (now.blocks.at(-1)?.title !== heading) now.blocks.push({title: heading, lines: []});
    const recipe = part === 'items' && RECIPE.test(p), parsed = recipe ? null : part === 'items' ? itemChange(line) : change(line);
    now.blocks.at(-1).lines.push(parsed);
    if (part === 'items' && BUY.test(p)) now.prices++;
    if (recipe) now.recipes.push(recipeOf(line, now.name, ingredients));
    else now.worth.push(...lineWorth(line, parsed));
    now.monsters.push(/monster|quai/.test(p.split(':')[0]));
  }
  const since = data.since ?? data.patches?.[0]?.v ?? '', fresh = named && data.core && order(v) > order(since);
  const core = fresh && coreWith(data.core.yard ?? data.core, between(data.mine ?? [], since, order(v)));
  const count = fresh ? {all: 0, read: 0} : null, recipes = [], missed = [];
  let malformed = false;
  const facts = (kind, x) => {
    if (!fresh) return {};
    const lines = x.blocks.reduce((s, b) => s + b.lines.length, 0);
    count.all += lines;
    if (x.rework) return {};
    const entry = (kind === 'parts' ? core.shop?.parts : core[kind])?.[x.name];
    if (!entry) { missed.push(x.name); return {}; }
    const r = locate(entry, x.blocks);
    if (kind === 'items' || kind === 'parts') {
      const safe = r.facts.filter(f => !growthField(core.shop, x.name, f));
      r.missed += r.facts.length - safe.length;
      r.facts = safe;
    }
    const recipe = x.recipes.length === 1 && x.recipes[0];
    if (x.prices && (x.prices !== 1 || !r.facts.some(f => f.was.startsWith('gold')))) malformed = true;
    if (recipe) recipes.push(recipe);
    else if (x.recipes.length) malformed = true;
    if ((kind === 'items' || kind === 'parts') && r.missed > Number(Boolean(recipe))) missed.push(data.items[x.name]?.vn ?? data.parts[x.name] ?? x.name);
    count.read += kind === 'items' || kind === 'parts' ? lines - r.missed : r.facts.length;
    return r.facts.length ? {facts: r.facts} : {};
  };
  const list = kind => [...found[kind].values()].map(x => ({name: x.name, dir: x.rework ? 0 : verdict(x), ...x.monsters.length && x.monsters.every(Boolean) ? {lanes: ['jungle']} : {}, ...facts(kind, x)}));
  const patch = {v, date, champions: list('champions'), items: list('items'), unknown, count};
  for (const kind of ['runes', 'parts']) {
    const rows = [...found[kind].values()].map(x => ({name: x.name, ...facts(kind, x)})).filter(x => x.facts);
    if (rows.length) patch[kind] = rows;
  }
  if (recipes.length) { patch.recipes = recipes; count.read += recipes.length; }
  if (missed.length) review.push('Có dòng chưa ghép được của ' + missed.join(', ') + '.');
  if (fresh && (malformed || !validShop(core, patch))) {
    review.push('Giá hoặc công thức ghép chưa khớp. Giữ nguyên giá và công thức hiện tại.');
    count.read -= dropShopChanges(patch);
  }
  return hasFacts(patch) || patch.champions.length || patch.items.length ? patch : null;
}

const TIER = '2', LANE_ID = {1: 'mid', 2: 'baron', 3: 'dragon', 4: 'support', 5: 'jungle'};
const LANE_WORD = {baron: 'baron', top: 'baron', jungle: 'jungle', rung: 'jungle', jg: 'jungle', mid: 'mid', giua: 'mid', dragon: 'dragon', rong: 'dragon', adc: 'dragon', bot: 'dragon', support: 'support', 'ho tro': 'support', sup: 'support'};
export const validDay = s => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s) && Number.isFinite(Date.parse(s)) && new Date(s).toISOString().startsWith(s);
const percent = x => (typeof x === 'number' || typeof x === 'string' && /^\d+(?:\.\d+)?$/.test(x.trim())) && x >= 0 && x <= 1 ? Math.round(Number(x) * 1e4) / 100 : NaN;
// Khi bốc tới đường thứ i, Lab đã loại chính người chơi và i tướng trước đó. Phải còn ít nhất một tướng có bộ đồ cho đường đó.
const enough = (data, lanes) => LANES.every((l, i) => Object.keys(lanes[l]).filter(n => lanes[l][n][1] > 0 && data.core?.champions[n] && data.builds[n]?.[l]).length > i + 1);

/** Số liệu của Tencent (chép nguyên trang) hoặc bảng "đường, tướng, thắng, chọn, cấm". */
export function readRates(data, text, today = null) {
  const lanes = Object.fromEntries(LANES.map(l => [l, {}])), unknown = new Set();
  let json = null;
  try { json = JSON.parse(text); } catch { /* không phải JSON thì thử đọc như bảng */ }
  if (json) {
    const rows = json?.data?.[TIER];
    if (!rows) return null;
    let date = '';
    for (const [k, lane] of Object.entries(LANE_ID)) {
      const entries = rows[k] ?? [];
      if (!Array.isArray(entries)) return null;
      for (const r of [...entries].sort((a, b) => b?.appear_rate - a?.appear_rate)) {
        if (!r || !['number', 'string'].includes(typeof r.hero_id) || !/^\d+$/.test(r.hero_id)) return null;
        const name = data.heroes[r.hero_id];
        if (!name || !data.champions[name]) { unknown.add(`mã ${r.hero_id}`); continue; }
        const row = [percent(r.win_rate), percent(r.appear_rate), percent(r.forbid_rate)], day = String(r.dtstatdate).replace(/^(\d{4})(\d\d)(\d\d)$/, '$1-$2-$3');
        if (!row.every(Number.isFinite) || !validDay(day) || date && day !== date || lanes[lane][name]) return null;
        date = day;
        lanes[lane][name] = row;
      }
    }
    if (!date) return null;
    return {meta: {date, source: 'máy chủ Trung Quốc, số liệu của Tencent', tier: 'Cao Thủ trở lên', lanes, few: data.meta.few}, unknown: [...unknown]};
  }
  const names = new Map(Object.keys(data.champions).map(n => [plain(n), n]));
  const edited = {...data.meta.edited}, changed = new Set();
  for (const line of text.split(/\r?\n/)) {
    const cells = (line.includes(';') ? line.split(';') : line.includes('\t') ? line.split('\t') : line.split(',')).map(s => s.trim()), lane = LANE_WORD[plain(cells[0] ?? '').replace(/^duong /, '')];
    if (!LANES.includes(lane)) continue;
    const row = cells.slice(2).map(s => /^\d+(?:[,.]\d+)?\s*%?$/.test(s) ? Number(s.replace('%', '').replace(',', '.')) : NaN);
    if (row.length !== 3 || !row.every(x => x >= 0 && x <= 100)) return null;
    const name = names.get(plain(cells[1]));
    if (!name) { unknown.add(cells[1]); continue; }
    const key = `${lane}|${name}`;
    if (changed.has(key)) return null;
    changed.add(key);
    edited[key] = today ?? data.meta.date;
    lanes[lane][name] = row;
  }
  if (!changed.size) return null;
  const merged = Object.fromEntries(LANES.map(l => [l, {...data.meta.lanes[l], ...lanes[l]}]));
  return {meta: {...data.meta, lanes: merged, edited}, changed: changed.size, unknown: [...unknown]};
}

/** Người dùng chỉ có một ô để dán; app tự nhận ra đó là patch notes hay bảng tỉ lệ thắng. */
export function readPaste(data, text, today) {
  const rates = readRates(data, text, today);
  if (rates) return enough(data, rates.meta.lanes) ? {kind: 'rates', ...rates} : {kind: 'sparse'};
  const page = pageOf(text), review = [], patch = readPatch(data, text, review);
  if (page.pc) return {kind: 'pc'};
  if (page.mixed || !page.named && page.v || !order(page.v) && page.named) return {kind: 'unverified'};
  if (!patch) return page.v ? {kind: 'empty', v: page.v, ...review.length ? {review} : {}} : {kind: 'none'};
  if (patch.date && !validDay(patch.date)) return {kind: 'badDate'};
  const known = data.patches ?? [], same = known.find(p => p.v === patch.v);
  const prev = known.find(p => older(p, patch) < 0), next = [...known].reverse().find(p => older(p, patch) > 0);
  const published = known.filter(p => p.date && !p.dateEstimated);
  const since = data.since ?? known[0]?.v ?? '';
  if (patch.date && published.some(p => older(p, patch) < 0 && p.date > patch.date || older(p, patch) > 0 && p.date < patch.date)) return {kind: 'badDate'};
  if (!patch.date && !same && !next) review.push('Bài thiếu ngày công bố. Ngày hôm nay chỉ dùng để so với bảng tỉ lệ thắng.');
  if (!patch.date && !same && !next && today) patch.dateEstimated = true;
  patch.date ??= same?.date ?? (!next ? today : null);
  if (order(patch.v) <= order(since)) return {kind: 'oldPatch', patch};
  if (same) return {kind: 'duplicate', patch};
  if (!hasFacts(patch) && !patch.champions.length && review.length) return {kind: 'empty', v: patch.v, review};
  if (gap(prev?.v, patch.v)) review.push('Có thể còn thiếu bản trước. Chỉ thay số khớp với dữ liệu đã có.');
  return {kind: 'patch', patch, review};
}

/** Thêm một bản vừa đọc vào phần đã lưu. Bản đã có thì thay; phần chỉ để hiện thì bỏ. */
export const withPatch = (u, {unknown, count, ...p}) => ({...u, patches: [...u.patches.filter(x => x.v !== p.v), p]});
export const hasFacts = p => Boolean(p.recipes?.length) || KINDS.some(k => p[k]?.some(x => x.facts?.length));

export const noUpdates = () => ({v: 1, patches: [], champions: {}, items: {}, gone: [], builds: {}, meta: null});

// Dấu hỏi dành cho lượt cấm không rõ tướng, dấu gạch đứng phân cách tên và đường trong bộ đồ đã lưu.
export const usableName = s => typeof s === 'string' && plain(s) && s.length <= 30 && s !== '?' && !s.includes('|') && !(s in Object.prototype);

function newcomer(data, name, {like, lanes}) {
  const from = data.champions[like], is = t => has(data, like, t);
  const fight = is('engage') || is('front') ? 'Áp sát khi đồng đội ở gần, giữ chân {t} để cả đội dồn sát thương.' : is('peel') ? 'Đứng cạnh {c}, giữ chiêu cho lúc địch áp sát.' : is('dive') ? 'Chờ địch dùng hết khống chế rồi mới áp sát {t}.' : 'Đứng sau tướng đỡ đòn, tấn công mục tiêu gần nhất trước rồi mới tới {t}.';
  return {...from, like, alias: [], role: `Tướng mới, tạm tính theo ${like}`, early: 'Chưa có hướng dẫn riêng cho tướng mới. Trao đổi ngắn tới khi quen bộ chiêu.', fight,
    threat: `${name} là tướng mới. Tìm hiểu khống chế và chiêu cơ động trước khi trao đổi.`, lanes};
}

/** Món thay cho món vừa bị bỏ: món hay đi với kiểu lên đồ đó nhất mà chưa có trong bộ và không trùng nhóm. */
function standIn(tally, items, type, build, at) {
  const groups = build.filter((_, i) => i !== at).map(n => items[n]?.group).filter(Boolean);
  return [...tally[type] ?? [], ...tally.all].find(n => items[n] && !build.includes(n) && !groups.includes(items[n].group));
}

/** Dùng cùng luật khi mở tệp và khi áp trực tiếp bộ tự chỉnh vào danh sách hiện tại. */
function validBuild(goods, lane, build) {
  const parts = build?.items, boots = build?.boots;
  return Array.isArray(parts) && parts.length === 5 && typeof boots === 'string' && Object.hasOwn(goods, boots) && goods[boots].boots
    && purchases(goods, lane, [...parts, boots]).length === 6 && (lane !== 'support' || goods[parts[0]].group === 'quest');
}

/** Chồng phần cập nhật của người dùng lên dữ liệu gốc, trả về bộ dữ liệu mới. */
export function applyUpdates(data, u) {
  const champions = {...data.champions}, builds = {...data.builds}, rhythm = {...data.rhythm}, items = {...data.items}, added = Object.keys(u.champions);
  for (const [name, c] of Object.entries(u.champions)) {
    champions[name] = newcomer(data, name, c);
    if (rhythm[c.like]) rhythm[name] = rhythm[c.like];
    const from = Object.values(data.builds[c.like]);
    builds[name] = Object.fromEntries(c.lanes.map(l => {
      const b = data.builds[c.like][l] ?? borrow(data, from[0], l);
      return [l, {...b, alt: undefined, note: undefined}];
    }));
  }
  for (const [name, {like}] of Object.entries(u.items)) items[name] = {...data.items[like], vn: name, like};
  if (u.gone.length) {
    const count = {all: {}};
    for (const ls of Object.values(data.builds)) for (const b of Object.values(ls)) for (const n of b.items) for (const t of [b.type, 'all']) (count[t] ??= {})[n] = (count[t][n] ?? 0) + 1;
    for (const n of u.gone) delete items[n];
    const rank = t => Object.keys(count[t]).filter(n => items[n] && items[n].group !== 'quest').sort((a, b) => count[t][b] - count[t][a]), tally = Object.fromEntries(Object.keys(count).map(t => [t, rank(t)]));
    const quest = Object.keys(items).find(n => items[n].group === 'quest');
    tally.all.push(...Object.keys(items).filter(n => !items[n].boots && !items[n].start && items[n].group !== 'quest' && !tally.all.includes(n)));
    const fix = (b, type) => {
      const list = [...b.items];
      list.forEach((n, i) => { if (!items[n]) list[i] = data.items[n]?.group === 'quest' ? quest : standIn(tally, items, type, list, i); });
      return {...b, items: list, ...b.pool ? {pool: b.pool.filter(n => items[n])} : {}, ...b.boots && !items[b.boots] ? {boots: Object.keys(items).find(n => items[n].boots)} : {}};
    };
    for (const [n, ls] of Object.entries(builds)) {
      builds[n] = Object.fromEntries(Object.entries(ls).map(([l, b]) => [l, {...fix(b, b.type), ...b.alt ? {alt: fix(b.alt, b.alt.type ?? b.type)} : {}}]));
    }
  }
  for (const [key, b] of Object.entries(u.builds)) {
    const [name, lane] = key.split('|');
    if (key === `${name}|${lane}` && LANES.includes(lane) && Object.hasOwn(builds, name) && builds[name][lane] && validBuild(items, lane, b)) builds[name] = {...builds[name], [lane]: {...builds[name][lane], items: b.items, boots: b.boots, alt: undefined, note: undefined, own: true}};
  }
  const since = data.patches?.[0]?.v ?? '', skipped = [];
  const active = between([...new Map(u.patches.map(p => [p.v, p])).values()], since);
  const patches = [...active].reverse().concat(data.patches ?? []);
  const sold = data.core && coreWith(data.core, active, skipped), core = sold && u.gone.length ? {...sold, items: Object.fromEntries(Object.entries(sold.items).filter(([n]) => items[n])), yard: sold.yard ?? sold} : sold;
  return {...data, champions, builds: added.length || u.gone.length || Object.keys(u.builds).length ? builds : data.builds, rhythm, items, patches, added, meta: u.meta ?? data.meta, since, mine: active, skipped, ...core ? {core} : {}};
}

/** Bản cập nhật nào mới hơn bảng tỉ lệ thắng thì còn phải tính thêm. Cũ hơn thì tỉ lệ thắng đã phản ánh rồi. */
export const freshPatches = (data, date = data.meta.date) => (data.patches ?? []).filter(p => p.date && Date.parse(p.date) > Date.parse(date) - 2 * DAY);

export function patchEffect(data, name, lane) {
  let dir = 0, v = null;
  for (const p of freshPatches(data, data.meta.edited?.[`${lane}|${name}`])) for (const c of p.champions) {
    if (c.name !== name || !c.dir || c.lanes && !c.lanes.includes(lane)) continue;
    dir += c.dir;
    v ??= p.v;
  }
  return dir ? {dir: Math.max(-2, Math.min(2, dir)), v} : null;
}

export function restoreUpdates(data, text, issues = []) {
  let raw = text;
  if (typeof text === 'string') try { raw = JSON.parse(text); } catch { raw = null; }
  const out = noUpdates();
  if (raw?.v !== 1) return out;
  const list = x => Array.isArray(x) ? x : [], dict = x => x && typeof x === 'object' && !Array.isArray(x) ? Object.entries(x) : [], own = (o, k) => typeof k === 'string' && Object.hasOwn(o, k);
  for (const [n, c] of dict(raw.champions)) if (usableName(n) && !own(data.champions, n) && own(data.builds, c?.like) && list(c.lanes).some(l => LANES.includes(l))) out.champions[n] = {like: c.like, lanes: c.lanes.filter(l => LANES.includes(l))};
  for (const [n, i] of dict(raw.items)) if (usableName(n) && !own(data.items, n) && own(data.items, i?.like) && !data.items[i.like].start) out.items[n] = {like: i.like};
  const champ = n => own(data.champions, n) || own(out.champions, n), thing = n => own(data.items, n) || own(out.items, n);
  const gone = [...new Set(list(raw.gone))].filter(n => own(data.items, n) && !data.items[n].start);
  if (canRemove(data, gone)) out.gone = gone;
  else issues.push('Không thể loại các món này vì không còn đủ trang bị.');
  const facts = (l, champion) => { const good = list(l).filter(f => sound(champion, f)).map(({key, was, now}) => ({key, was, now})); return good.length ? {facts: good} : {}; };
  // Như khi dán lại một bản đã có, mỗi phiên bản và mỗi tên chỉ tính một lần.
  const unique = rows => [...new Map(rows.map(x => [x.name, x])).values()];
  const rows = (l, ok, champion) => unique(list(l).filter(x => ok(x?.name) && Number.isInteger(x.dir) && Math.abs(x.dir) <= 2).map(({name: n, dir, lanes, facts: f}) => ({name: n, dir, ...Array.isArray(lanes) && lanes.every(k => LANES.includes(k)) ? {lanes} : {}, ...facts(f, champion)})));
  const only = (kind, l, from) => { const good = list(l).filter(x => own(from ?? {}, x?.name)).map(x => ({name: x.name, ...facts(x.facts, false)})).filter(x => x.facts); return good.length ? {[kind]: unique(good)} : {}; };
  const priceRows = x => [...list(x.items), ...list(x.parts)].flatMap(r => list(r?.facts).filter(f => /^gold/.test(f?.was) || /^gold/.test(f?.now))).length;
  const restoreRecipe = x => {
    const shop = data.core?.shop;
    if (!own(shop?.paths ?? {}, x?.name) || ![x.was, x.now].every(a => Array.isArray(a) && a.length && a.every(n => own(shop.parts, n) || own(data.items, n) && data.items[n].start))) return null;
    const row = {name: x.name, was: x.was, now: x.now};
    for (const k of ['oldPrices', 'prices']) if (x[k] !== undefined) {
      if (!Array.isArray(x[k]) || !x[k].every(n => n === null || Number.isSafeInteger(n) && n > 0)) return null;
      row[k] = x[k];
    }
    for (const k of ['oldFee', 'fee']) if (x[k] !== undefined) {
      if (!Number.isSafeInteger(x[k]) || x[k] < 0) return null;
      row[k] = x[k];
    }
    return row;
  };
  const patches = new Map();
  for (const p of list(raw.patches)) {
    if (typeof p?.v !== 'string' || !order(p.v.toLowerCase()) || p.date !== null && !validDay(p.date)) {
      issues.push('Đã bỏ bản cập nhật có số hiệu hoặc ngày không hợp lệ.');
      continue;
    }
    const v = p.v.toLowerCase();
    const patch = {v, date: p.date, ...p.dateEstimated === true ? {dateEstimated: true} : {}, champions: rows(p.champions, champ, true), items: rows(p.items, thing, false),
      ...only('runes', p.runes, data.runes), ...only('parts', p.parts, data.core?.shop?.parts)};
    // Chỉ giữ trường có cấu trúc đã biết. Giá cũ có thể chưa khớp vì thiếu bản trước,
    // nên việc đối chiếu lại phải diễn ra khi áp dụng, không xóa thay đổi hợp lệ khỏi tệp.
    const recipes = list(p.recipes).map(restoreRecipe).filter(Boolean);
    if (recipes.length) patch.recipes = recipes;
    if (p.recipes !== undefined && (!Array.isArray(p.recipes) || p.recipes.length !== recipes.length) || priceRows(p) !== priceRows(patch)) {
      issues.push('Không khôi phục được đầy đủ giá mua và công thức ghép ở bản ' + v + '.');
      dropShopChanges(patch);
    }
    patches.set(v, patch);
  }
  const core = data.core;
  let lastDay = data.patches?.[0]?.date;
  for (const p of between([...patches.values()], data.patches?.[0]?.v ?? '')) {
    if (p.date && !p.dateEstimated) {
      if (p.date < lastDay) {
        issues.push('Ngày công bố bản ' + p.v + ' sớm hơn bản trước.');
        patches.delete(p.v);
        continue;
      }
      lastDay = p.date;
    }
  }
  if (arguments.length >= 3 && core) {
    const skipped = [];
    coreWith(core, between([...patches.values()], data.patches?.[0]?.v ?? ''), skipped);
    if (skipped.length) issues.push('Một số thay đổi đã lưu không khớp với dữ liệu hiện tại.');
  }
  out.patches = [...patches.values()];
  const goods = {...data.items};
  for (const [n, i] of Object.entries(out.items)) goods[n] = data.items[i.like];
  for (const [k, b] of dict(raw.builds)) {
    const [n, l] = k.split('|'), parts = list(b?.items);
    if (k === `${n}|${l}` && champ(n) && LANES.includes(l) && validBuild(goods, l, b)) out.builds[k] = {items: parts, boots: b.boots};
    else issues.push('Đã bỏ bộ trang bị không hợp lệ.');
  }
  const m = raw.meta;
  if (m && validDay(m.date) && typeof m.source === 'string' && typeof m.tier === 'string') {
    const lanes = Object.fromEntries(LANES.map(l => [l, Object.fromEntries(dict(m.lanes?.[l]).filter(([n, r]) => champ(n) && Array.isArray(r) && r.length === 3 && r.every(x => Number.isFinite(x) && x >= 0 && x <= 100)))]));
    const edited = {};
    for (const l of LANES) for (const n of Object.keys(lanes[l])) {
      const k = `${l}|${n}`;
      if (validDay(m.edited?.[k])) edited[k] = m.edited[k];
    }
    if (enough(data, lanes)) out.meta = {date: m.date, source: m.source.slice(0, 80), tier: m.tier.slice(0, 40), lanes, few: data.meta.few, ...Object.keys(edited).length ? {edited} : {}};
  }
  return out;
}
