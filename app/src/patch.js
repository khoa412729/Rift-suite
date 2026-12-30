// Cập nhật dữ liệu ngay trên máy, không cần mạng: đọc patch notes của Riot hoặc bảng tỉ lệ thắng do người dùng dán vào,
// rồi chồng lên dữ liệu gốc. Dữ liệu gốc không bao giờ bị sửa, nên lúc nào cũng quay lại được.
import {LANES, has, plain} from './base.js';
import {borrow, purchases, canRemove} from './shop.js';
import {change, locate, revised, sound} from '../../lab/revise.js';

const DAY = 864e5;
const HEAD = {
  champions: ['champion', 'champions', 'champion adjustments', 'champion changes', 'new champion', 'new champions', 'new', 'tuong', 'tuong moi', 'dieu chinh tuong', 'thay doi tuong'],
  items: ['item', 'items', 'item adjustments', 'item changes', 'new items', 'trang bi', 'dieu chinh trang bi', 'thay doi trang bi'],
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
const order = v => { const [, a, b, c] = v.match(/^(\d+)\.(\d+)([a-z]?)/) ?? [0, 0, 0, '']; return a * 1e5 + b * 100 + (c ? c.charCodeAt(0) - 96 : 0); };

/** Ngày của bài: mã nguồn trang ghi kiểu máy, còn chép tay thì tiếng Anh ghi tháng trước, tiếng Việt ghi ngày trước. */
function dateIn(text, vietnamese) {
  const m = text.match(/\b(20\d\d)-(\d\d)-(\d\d)(?=T|\b)/), s = text.match(/\b(\d{1,2})\/(\d{1,2})\/(20\d\d)\b/);
  // Ngày của bài đứng trước, ngày của các bài liên quan đứng sau.
  if (m && !(s?.index < m.index)) return m.slice(1).join('-');
  if (!s) return null;
  const dayFirst = s[1] > 12 || s[2] <= 12 && vietnamese, [d, mo] = dayFirst ? [s[1], s[2]] : [s[2], s[1]];
  return `${s[3]}-${mo.padStart(2, '0')}-${d.padStart(2, '0')}`;
}

/** Bài không ghi số bản thì coi là bản mới nhất. */
const age = v => order(v ?? '') || Infinity;
export const older = (a, b) => age(a.v) === age(b.v) ? 0 : age(a.v) - age(b.v);
/** Những bản đã dán mà Core của file này chưa có (`since`) và ra trước `before`, cũ trước mới sau. */
const between = (list, since, before = null) => list.filter(p => age(p.v) > order(since) && (!before || age(p.v) < before)).sort(older);
const coreWith = (core, list) => list.some(hasFacts) ? revised(core, Object.fromEntries(KINDS.map(k => [k, list.flatMap(p => p[k] ?? [])]))) : core;
/** `parts` là thành phần để ghép: patch notes ghi chúng chung mục với trang bị. */
const KINDS = ['champions', 'items', 'runes', 'parts'];

const titleOf = text => text.match(/(patch notes|cập nhật|patch)\s+(\d+\.\d+[a-z]?)\b/i);

// Không suy đoán trò chơi từ số phiên bản. Chặn tiêu đề ghi trò chơi khác, giữ tiêu đề đầy đủ League of Legends: Wild Rift.
const pcNotes = text => {
  const title = plain(text.split(/\r?\n/).find(line => titleOf(line)) ?? '');
  return /\b(?:league of legends|lien minh huyen thoai)\b/.test(title) && !/\b(?:wild rift|toc chien)\b/.test(title);
};

/** Đọc trang patch notes người dùng chép vào, tiếng Anh hay tiếng Việt. Không ra được gì thì trả null. */
export function readPatch(data, text) {
  if (pcNotes(text)) return null;
  const lines = text.split(/\r?\n/).map(s => s.replace(/[\u200b\u00a0]/g, ' ').trim()).filter(Boolean);
  const title = titleOf(text), v = title?.[2].toLowerCase() ?? null, date = dateIn(text, /cập nhật/i.test(title?.[1] ?? ''));
  const champ = new Map(Object.keys(data.champions).map(n => [plain(n), n]));
  const item = new Map(Object.entries(data.items).filter(([, i]) => !i.start).flatMap(([n, i]) => [[plain(n), n], [plain(i.vn), n]]));
  const piece = new Map(Object.entries(data.parts ?? {}).filter(([n]) => data.core?.shop.parts[n]).flatMap(([n, vn]) => [[plain(n), n], [plain(vn), n]]));
  const rune = new Map(Object.entries(data.runes).flatMap(([n, r]) => [[plain(n), n], [plain(r.vn), n]]));
  const found = {champions: new Map(), items: new Map(), runes: new Map(), parts: new Map()}, unknown = [];
  let part = null, now = null, waiting = null, lost = null, heading = '';
  const open = (kind, name) => { if (!found[kind].has(name)) found[kind].set(name, {name, worth: [], monsters: [], intro: '', blocks: []}); now = found[kind].get(name); heading = ''; };
  for (const [i, line] of lines.entries()) {
    const p = plain(line), arrow = line.includes('→'), next = lines[i + 1] ?? '';
    if (/^(aaa )?aram\b/.test(p) || HEAD.off.includes(p)) { part = now = waiting = lost = null; if (p === 'related articles' || p === 'bai viet lien quan') break; continue; }
    const head = KINDS.find(k => HEAD[k]?.includes(p));
    if (head) { part = head; now = waiting = lost = null; continue; }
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
    // Món app không dùng tới (đồ ghép, đồ của chế độ khác): đóng món trước lại để khỏi tính nhầm cho nó.
    if (!arrow && part === 'items' && line.split(' ').length < 7 && !/^(base stats|chi so co ban)/.test(p) && (/^(base stats|chi so co ban)/.test(plain(next)) || !next.includes('→') && next.split(' ').length > 8)) { now = null; continue; }
    if (!now) { if (arrow && lost) { unknown.push(lost); lost = null; } continue; }
    if (!arrow) { if (line.split(' ').length > 6) { if (!now.worth.length) now.intro += ` ${line}`; } else heading = line; continue; }
    if (now.blocks.at(-1)?.title !== heading) now.blocks.push({title: heading, lines: []});
    const parsed = change(line);
    now.blocks.at(-1).lines.push(parsed);
    now.worth.push(...lineWorth(line, parsed));
    now.monsters.push(/monster|quai/.test(p.split(':')[0]));
  }
  // Đối chiếu với Core ngay trước bản này. Bản mà Core đã có sẵn thì thôi.
  const since = data.since ?? data.patches?.[0]?.v ?? '', fresh = data.core && age(v) > order(since), core = fresh && coreWith(data.core.yard ?? data.core, between(data.mine ?? [], since, age(v))), count = fresh ? {all: 0, read: 0} : null;
  const facts = (kind, x) => {
    if (!fresh) return {};
    const entry = (kind === 'parts' ? core.shop.parts : core[kind])[x.name], r = entry ? locate(entry, x.blocks) : {facts: []};
    count.all += x.blocks.reduce((s, b) => s + b.lines.length, 0); count.read += r.facts.length;
    return r.facts.length ? {facts: r.facts} : {};
  };
  const list = kind => [...found[kind].values()].map(x => ({name: x.name, dir: verdict(x), ...x.monsters.length && x.monsters.every(Boolean) ? {lanes: ['jungle']} : {}, ...facts(kind, x)}));
  const champions = list('champions'), items = list('items'), only = kind => [...found[kind].values()].map(x => ({name: x.name, ...facts(kind, x)})).filter(x => x.facts), runes = only('runes'), parts = only('parts');
  return champions.length || items.length || runes.length || parts.length ? {v: v ?? 'không rõ', date, champions, items, ...runes.length ? {runes} : {}, ...parts.length ? {parts} : {}, unknown, count} : null;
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
  const patch = readPatch(data, text);
  if (!patch && pcNotes(text)) return {kind: 'pc'};
  if (!patch) { const v = titleOf(text)?.[2].toLowerCase(); return v ? {kind: 'empty', v} : {kind: 'none'}; }
  if (patch.date && !validDay(patch.date)) return {kind: 'badDate'};
  // Trang không có ngày: bản đã biết thì lấy ngày cũ, bản mới hơn mọi bản đã biết thì coi như ra hôm nay.
  const known = data.patches ?? [], same = known.find(p => p.v === patch.v);
  patch.date ??= same?.date ?? (known.every(p => order(p.v) < order(patch.v)) || !order(patch.v) ? today : null);
  return {kind: 'patch', patch};
}

/** Thêm một bản vừa đọc vào phần đã lưu. Bản đã có thì thay; phần chỉ để hiện thì bỏ. */
export const withPatch = (u, {unknown, count, ...p}) => ({...u, patches: [...u.patches.filter(x => x.v !== p.v), p]});
export const hasFacts = p => KINDS.some(k => p[k]?.some(x => x.facts));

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
    if (builds[name]?.[lane] && b.items.every(i => items[i]) && items[b.boots]) builds[name] = {...builds[name], [lane]: {...builds[name][lane], items: b.items, boots: b.boots, alt: undefined, note: undefined, own: true}};
  }
  const patches = [...(data.patches ?? []).filter(p => !u.patches.some(x => x.v === p.v)), ...u.patches].sort((a, b) => order(b.v) - order(a.v) || (b.date ?? '').localeCompare(a.date ?? ''));
  const since = data.patches?.[0]?.v ?? '', sold = data.core && coreWith(data.core, between(u.patches, since)), core = sold && u.gone.length ? {...sold, items: Object.fromEntries(Object.entries(sold.items).filter(([n]) => items[n])), yard: sold.yard ?? sold} : sold;
  return {...data, champions, builds: added.length || u.gone.length || Object.keys(u.builds).length ? builds : data.builds, rhythm, items, patches, added, meta: u.meta ?? data.meta, since, mine: u.patches, ...core ? {core} : {}};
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
  const patches = new Map();
  for (const p of list(raw.patches)) {
    if (typeof p?.v !== 'string' || p.v.length >= 20 || !/^(?:\d+\.\d+[a-z]?|không rõ)$/i.test(p.v) || p.date !== null && !validDay(p.date)) {
      issues.push('Đã bỏ bản cập nhật có số hiệu hoặc ngày không hợp lệ.');
      continue;
    }
    const v = p.v.toLowerCase();
    patches.set(v, {v, date: p.date, champions: rows(p.champions, champ, true), items: rows(p.items, thing, false), ...only('runes', p.runes, data.runes), ...only('parts', p.parts, data.core?.shop.parts)});
  }
  out.patches = [...patches.values()];
  const goods = {...data.items};
  for (const [n, i] of Object.entries(out.items)) goods[n] = data.items[i.like];
  for (const [k, b] of dict(raw.builds)) {
    const [n, l] = k.split('|'), parts = list(b?.items);
    if (k === `${n}|${l}` && champ(n) && LANES.includes(l) && parts.length === 5 && thing(b.boots) && goods[b.boots].boots
      && purchases(goods, l, [...parts, b.boots]).length === 6 && (l !== 'support' || goods[parts[0]].group === 'quest')) out.builds[k] = {items: parts, boots: b.boots};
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
