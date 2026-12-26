// Trận đang cấm chọn: mười lượt, năm đường, ai ngồi ghế nào. Hàm thuần, thao tác nào cũng trả về trận mới.
import {LANES, plain} from './base.js';
import {assignLanes} from './pick.js';

const SEATS = [0, 1, 2, 3, 4];
/** Thứ tự chọn trong đấu hạng: đội trước 1, đội sau 2, rồi xen kẽ hai người một, đội sau chốt. */
const ORDER = [[true, 0], [false, 0], [false, 1], [true, 1], [true, 2], [false, 2], [false, 3], [true, 3], [true, 4], [false, 4]];
const flat = s => plain(s).replace(/[^a-z0-9 ]/g, '').trim();
const none = () => SEATS.map(() => null);

/** Trận mới, giữ lại cài đặt của trận trước. `turns`: nhập theo lượt; không thì nhập tự do theo đường. */
export const newMatch = ({turns = true, first = true, lane = 'jungle', slot = 0} = {}) => ({v: 2, turns, first, lane, slot, allies: none(), enemies: none(), fixed: {allies: {}, enemies: {}}, bans: [], foeBans: [], myBan: null, plan: null});
export const mineOf = m => m.allies[m.slot];
export const isEmpty = m => ![...m.allies, ...m.enemies, ...m.bans, m.plan].some(Boolean);
export const turnsOf = m => ORDER.map(([first, i], n) => ({n: n + 1, side: first === m.first ? 'allies' : 'enemies', i}));
export const nextTurn = m => turnsOf(m).find(t => !m[t.side][t.i]) ?? null;
/** Tới lượt của bạn thì đã thấy mấy tướng địch, mấy đồng đội, và địch còn mấy lượt để đáp trả. */
export function outlook(m) {
  const turns = turnsOf(m), mine = turns.find(t => t.side === 'allies' && t.i === m.slot), before = side => turns.filter(t => t.side === side && t.n < mine.n).length;
  return {n: mine.n, foes: before('enemies'), mates: before('allies'), left: 5 - before('enemies')};
}
/** Lượt này đội đó được chọn liền hai tướng. */
export function isDouble(m) {
  const t = nextTurn(m), after = t && turnsOf(m)[t.n];
  return Boolean(after && after.side === t.side && !m[after.side][after.i]);
}
export const seatOf = (m, name) => ['allies', 'enemies'].map(side => ({side, i: m[side].indexOf(name)})).find(s => s.i >= 0) ?? null;

const lanesFor = (m, side) => side === 'allies' ? LANES.filter(l => l !== m.lane) : LANES;
/** Ai đi đường nào: ô đã chỉnh tay thì giữ, còn lại tự đoán. */
export function lanesNow(data, m, side) {
  const names = m[side].filter((n, i) => n && !(side === 'allies' && i === m.slot)), at = assignLanes(data, names, m.fixed[side], lanesFor(m, side));
  return side === 'allies' && mineOf(m) ? {...at, [m.lane]: mineOf(m)} : at;
}
export function toDraft(data, m) {
  const {[m.lane]: me = null, ...allies} = lanesNow(data, m, 'allies');
  return {lane: m.lane, me, allies, enemies: lanesNow(data, m, 'enemies'), bans: m.bans, plan: m.plan};
}

const unfix = (fixed, name) => Object.fromEntries(['allies', 'enemies'].map(s => [s, Object.fromEntries(Object.entries(fixed[s]).filter(([, n]) => n !== name))]));
const swapIn = (l, i, v) => l.map((x, k) => k === i ? v : x);

export const drop = (m, name) => ({...unban(m, name), allies: m.allies.map(n => n === name ? null : n), enemies: m.enemies.map(n => n === name ? null : n), fixed: unfix(m.fixed, name)});
/** `bans` là mọi tướng bị cấm, `foeBans` do đội địch cấm, `myBan` là tướng bạn cấm. Mỗi người cấm một tướng, mỗi đội tối đa năm. */
export const MAX_BANS = {me: 1, allies: 4, enemies: 5};
const TEAM_BANS = 5;
/** `side`: me là bạn, allies là bốn đồng đội, enemies là đội địch. */
export const bansOf = (m, side) => side === 'me' ? m.bans.filter(n => n === m.myBan) : m.bans.filter(n => n !== m.myBan && m.foeBans.includes(n) === (side === 'enemies'));
const teamFull = m => m.bans.length - m.foeBans.length >= TEAM_BANS;
export const banFull = (m, side) => bansOf(m, side).length >= MAX_BANS[side] || side !== 'enemies' && teamFull(m);
export const unban = (m, name) => ({...m, bans: m.bans.filter(n => n !== name), foeBans: m.foeBans.filter(n => n !== name), myBan: m.myBan === name ? null : m.myBan});
export function ban(m, name, side = 'allies') {
  const mine = side === 'me', out = drop(m, name), r = mine && out.myBan ? unban(out, out.myBan) : out;
  if (side === 'enemies' ? r.foeBans.length >= MAX_BANS.enemies : teamFull(r)) return m;
  return {...r, bans: [...r.bans, name], foeBans: side === 'enemies' ? [...r.foeBans, name] : r.foeBans, myBan: mine ? name : r.myBan, plan: m.plan === name ? null : m.plan};
}

/** Đặt tướng vào đúng ghế. Tướng đang ở ghế khác thì hai người đổi chỗ, tướng mới thì thay người cũ. */
export function seat(m, name, side, i) {
  const from = seatOf(m, name), there = m[side][i];
  if (there === name) return m;
  let next = from ? {...m, fixed: unfix(unfix(m.fixed, name), there)} : drop(there ? drop(m, there) : m, name);
  if (from) next = {...next, [from.side]: swapIn(next[from.side], from.i, there)};
  return {...next, [side]: swapIn(next[side], i, name)};
}

/** Chỉ đường cho một tướng; ai đang ở đường đó thì đổi sang đường cũ của tướng này. */
export function setLaneOf(data, m, name, lane) {
  const at = seatOf(m, name);
  if (!at) return m;
  if (at.side === 'allies' && at.i === m.slot) return setUp(m, {lane});
  if (!lanesFor(m, at.side).includes(lane)) return m;
  const now = lanesNow(data, m, at.side), from = LANES.find(l => now[l] === name), there = now[lane], fixed = {...unfix(m.fixed, name)[at.side], [lane]: name};
  if (there && there !== name && from) fixed[from] = there;
  return {...m, fixed: {...m.fixed, [at.side]: fixed}};
}

/** Nhập tự do: bỏ tướng vào một bên, app tự đoán đường; chỉ rõ `lane` thì đặt đúng đường đó. */
export function add(data, m, name, side, lane = null) {
  if (lane && side === 'allies' && lane === m.lane) return seat(m, name, side, m.slot);
  const there = lane && lanesNow(data, m, side)[lane], from = seatOf(m, name);
  if (there === name) return setLaneOf(data, m, name, lane);
  if (from?.side === side && !(side === 'allies' && from.i === m.slot)) return lane ? setLaneOf(data, m, name, lane) : m;
  const seats = SEATS.filter(i => side === 'enemies' || i !== m.slot), i = there ? m[side].indexOf(there) : seats.find(k => !m[side][k]);
  if (i === undefined) return m;
  const next = seat(m, name, side, i);
  return lane ? setLaneOf(data, next, name, lane) : next;
}
export const isFull = (m, side) => side === 'enemies' ? m.enemies.every(Boolean) : m.allies.every((n, i) => n || i === m.slot);

/** Đổi cài đặt giữa chừng: đường của mình, lượt của mình, đội chọn trước hay sau, cách nhập. */
export function setUp(m, change) {
  const next = {...m, ...change}, {[next.lane]: _, ...fixed} = m.fixed.allies;
  if (next.slot !== m.slot) next.allies = swapIn(swapIn(m.allies, m.slot, m.allies[next.slot]), next.slot, m.allies[m.slot]);
  return {...next, fixed: {...m.fixed, allies: next.lane === m.lane && next.slot === m.slot ? m.fixed.allies : next.slot === m.slot ? fixed : unfix({allies: fixed, enemies: {}}, next.allies[next.slot]).allies}};
}

const STALE = 3 * 36e5;
/** Trận lưu từ ba tiếng trước thì chắc đã đánh xong. */
export function isStale(text, now) {
  try { return now - JSON.parse(text).at > STALE; } catch { return false; }
}

/** Tướng mình chơi được: 2 là tướng tủ, 1 là biết chơi. Bấm lần lượt: tủ, biết chơi, bỏ. */
export function cyclePool(pool, name) {
  const {[name]: level = 0, ...rest} = pool;
  return level === 1 ? rest : {...rest, [name]: level === 2 ? 1 : 2};
}
export function restorePool(data, text) {
  let raw;
  try { raw = JSON.parse(text); } catch { return {}; }
  const rows = Array.isArray(raw) ? raw.map(n => [n, 2]) : raw && typeof raw === 'object' ? Object.entries(raw) : [];
  return Object.fromEntries(rows.filter(([n, l]) => typeof n === 'string' && Object.hasOwn(data.champions, n) && (l === 1 || l === 2)));
}

/** Mở lại trận đã lưu. Phần nào hỏng hoặc không còn đúng thì bỏ, không để app trắng màn. */
export function restore(data, text) {
  let raw;
  try { raw = JSON.parse(text); } catch { raw = null; }
  const lane = LANES.includes(raw?.lane) ? raw.lane : 'jungle';
  if (raw?.v !== 2) return newMatch({lane});
  const m = newMatch({turns: raw.turns !== false, first: raw.first !== false, lane, slot: SEATS.includes(raw.slot) ? raw.slot : 0}), used = new Set(), list = x => Array.isArray(x) ? x : [];
  const known = n => typeof n === 'string' && Object.hasOwn(data.champions, n), take = n => known(n) && !used.has(n) && Boolean(used.add(n));
  for (const side of ['allies', 'enemies']) {
    m[side] = SEATS.map(i => take(list(raw[side])[i]) ? raw[side][i] : null);
    m.fixed[side] = Object.fromEntries(Object.entries(raw.fixed?.[side] ?? {}).filter(([l, n]) => lanesFor(m, side).includes(l) && m[side].includes(n)));
  }
  const foe = list(raw.foeBans);
  for (const n of list(raw.bans).filter(take)) { const side = foe.includes(n) || teamFull(m) ? 'enemies' : n === raw.myBan ? 'me' : 'allies', {bans, foeBans, myBan} = ban(m, n, side); Object.assign(m, {bans, foeBans, myBan}); }
  m.plan = known(raw.plan) && !m.bans.includes(raw.plan) ? raw.plan : null;
  return m;
}

const TONE = {'\u0301': 's', '\u0300': 'f', '\u0309': 'r', '\u0303': 'x', '\u0323': 'j', '\u0306': 'w', '\u031b': 'w'};
/** Bộ gõ Telex biến "ashe" thành "ahé". Tách lại thành chữ còn thấy và những phím đã bị nuốt. */
function untelex(query) {
  let base = '';
  const keys = [];
  for (const c of query.toLowerCase().normalize('NFD')) {
    if (TONE[c]) keys.push(TONE[c]);
    else if (c === '\u0302') keys.push(base.at(-1) ?? '');
    else if (c === 'đ') { base += 'd'; keys.push('d'); } else if (/[a-z0-9]/.test(c)) base += c;
  }
  return {base, keys};
}
/** Gõ mấy phím đầu của `raw` có ra đúng chữ đang thấy không. Gõ hai dấu thì dấu trước mất hẳn, nên được phép thừa phím dấu. */
function typedAs(raw, {base, keys}) {
  if (!keys.length) return false;
  for (let len = base.length + keys.length; len <= Math.min(raw.length, base.length + keys.length + 2); len++) {
    const left = [...raw.slice(0, len)];
    let from = 0, ok = true;
    for (const c of base) { const i = raw.slice(0, len).indexOf(c, from); if (i < 0) { ok = false; break; } from = i + 1; left[left.indexOf(c)] = null; }
    const rest = left.filter(Boolean);
    if (ok && keys.every(k => { const i = rest.indexOf(k); return i >= 0 && rest.splice(i, 1); }) && rest.every(k => 'sfrxj'.includes(k))) return true;
  }
  return false;
}
const single = s => s.replace(/(.)\1+/g, '$1');

/** Tìm tướng theo tên hoặc tên gọi tắt, không cần dấu, gõ bằng bộ gõ tiếng Việt cũng được. Trả tối đa năm tên. */
export function search(data, query, limit = 5) {
  const q = flat(query), tight = q.replaceAll(' ', '');
  if (!tight) return [];
  // Phím w đứng một mình thành ư, nên thử cả hai cách hiểu.
  const marks = [query, query.toLowerCase().normalize('NFC').replace(/ư/g, 'w')].map(untelex);
  const loose = name => {
    const parts = flat(name).split(' '), starts = [...parts.map((_, i) => parts.slice(i).join('')), ...data.champions[name].alias];
    return starts.some(raw => marks.some(m => typedAs(raw, m) || m.base !== tight && raw.startsWith(m.base))) ? 2 : null;
  };
  const rate = name => {
    const full = flat(name), whole = full.replaceAll(' ', ''), parts = full.split(' ');
    if (whole === tight || data.champions[name].alias.includes(tight)) return 0;
    if (whole.startsWith(tight)) return 1;
    if (parts.some(p => p.startsWith(tight))) return 2;
    if (parts.length > 1 && parts.map(p => p[0]).join('').startsWith(tight)) return 3;
    if (data.champions[name].alias.some(a => a.startsWith(tight))) return 3;
    return tight.length > 2 && whole.includes(tight) ? 4 : loose(name);
  };
  const played = n => Math.max(0, ...LANES.map(l => data.meta.lanes[l][n]?.[1] ?? 0));
  const names = Object.keys(data.champions), found = names.map(n => [n, rate(n)]).filter(([, r]) => r !== null);
  // Không ra ai thì có thể đã gõ thiếu một chữ đôi, ví dụ "kasadin".
  const list = found.length || single(tight).length < 3 ? found : names.filter(n => single(flat(n).replaceAll(' ', '')).startsWith(single(tight))).map(n => [n, 5]);
  return list.sort((a, b) => a[1] - b[1] || played(b[0]) - played(a[0])).slice(0, limit).map(([n]) => n);
}
