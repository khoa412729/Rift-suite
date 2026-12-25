// Trận đang nhập: thêm, bớt, đổi ô, cấm, lưu và mở lại. Hàm thuần, thao tác nào cũng trả về trận mới.
import {LANES, assignLanes} from './pick.js';

const SIZE = {allies: 4, enemies: 5};
const plain = s => s.normalize('NFD').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9 ]/g, '').trim();

export const newMatch = lane => ({v: 1, lane, me: null, allies: {names: [], fixed: {}}, enemies: {names: [], fixed: {}}, bans: []});
export const isFull = (m, side) => side === 'me' ? Boolean(m.me) : m[side].names.length >= SIZE[side];

const lanesFor = (m, side) => side === 'allies' ? LANES.filter(l => l !== m.lane) : LANES;
const placed = (data, m, side) => assignLanes(data, m[side].names, m[side].fixed, lanesFor(m, side));

export const toDraft = (data, m) => ({lane: m.lane, me: m.me, allies: placed(data, m, 'allies'), enemies: placed(data, m, 'enemies'), bans: m.bans});

export function remove(m, name) {
  const drop = s => ({names: s.names.filter(n => n !== name), fixed: Object.fromEntries(Object.entries(s.fixed).filter(([, n]) => n !== name))});
  return {...m, me: m.me === name ? null : m.me, allies: drop(m.allies), enemies: drop(m.enemies), bans: m.bans.filter(n => n !== name)};
}

/** Đặt tướng vào một bên. Có `lane` là người dùng chỉ đúng ô đó: tướng đang ở ô ấy thì đổi chỗ, hoặc bị thay nếu đây là tướng mới. */
export function place(data, m, name, side, lane = null) {
  if (side === 'me') return {...remove(m, name), me: name};
  if (lane && !lanesFor(m, side).includes(lane)) return m;
  const now = placed(data, m, side), from = LANES.find(l => now[l] === name), there = lane && now[lane];
  if (there === name) return {...m, [side]: {...m[side], fixed: {...m[side].fixed, [lane]: name}}};
  const other = side === 'allies' ? 'enemies' : 'allies', home = LANES.find(l => placed(data, m, other)[l] === name);
  if (there && home && lanesFor(m, other).includes(home)) {
    const cleared = place(data, remove(m, there), name, side, lane);
    return place(data, cleared, there, other, home);
  }
  const replacing = there && !from;
  let next = replacing ? remove(m, there) : m;
  if (!from && isFull(next, side)) return m;
  next = from ? next : remove(next, name);
  const s = next[side], fixed = {...s.fixed};
  if (lane) {
    for (const l of Object.keys(fixed)) if (fixed[l] === name) delete fixed[l];
    fixed[lane] = name;
    if (there && from) fixed[from] = there;
  }
  return {...next, [side]: {names: from ? s.names : [...s.names, name], fixed}};
}

export const ban = (m, name) => { const r = remove(m, name); return {...r, bans: [...r.bans, name]}; };
export const unban = (m, name) => ({...m, bans: m.bans.filter(n => n !== name)});

export function setLane(m, lane) {
  const {[lane]: _, ...fixed} = m.allies.fixed;
  return {...m, lane, allies: {...m.allies, fixed}};
}

const STALE = 3 * 36e5;
/** Trận lưu từ ba tiếng trước thì chắc đã đánh xong. */
export function isStale(text, now) {
  try { return now - JSON.parse(text).at > STALE; } catch { return false; }
}

export const togglePool = (pool, name) => pool.includes(name) ? pool.filter(n => n !== name) : [...pool, name];
export function restorePool(data, text) {
  try { return [...new Set(JSON.parse(text))].filter(n => typeof n === 'string' && Object.hasOwn(data.champions, n)); } catch { return []; }
}

/** Mở lại trận đã lưu. Phần nào hỏng hoặc không còn đúng thì bỏ, không để app trắng màn. */
export function restore(data, text) {
  let raw;
  try { raw = JSON.parse(text); } catch { raw = null; }
  if (raw?.v !== 1 || !LANES.includes(raw.lane)) return newMatch('jungle');
  let m = newMatch(raw.lane);
  const known = n => typeof n === 'string' && Object.hasOwn(data.champions, n), list = x => Array.isArray(x) ? x : [], used = new Set();
  const take = n => known(n) && !used.has(n) && Boolean(used.add(n));
  if (take(raw.me)) m = {...m, me: raw.me};
  for (const side of ['allies', 'enemies']) {
    const names = list(raw[side]?.names).filter(take).slice(0, SIZE[side]);
    const fixed = Object.fromEntries(Object.entries(raw[side]?.fixed ?? {}).filter(([l, n]) => lanesFor(m, side).includes(l) && names.includes(n)));
    m = {...m, [side]: {names, fixed}};
  }
  return {...m, bans: list(raw.bans).filter(take)};
}

/** Tìm tướng theo tên hoặc tên gọi tắt, không cần dấu. Trả tối đa năm tên. */
export function search(data, query, limit = 5) {
  const q = plain(query), tight = q.replaceAll(' ', '');
  if (!tight) return [];
  const rate = name => {
    const full = plain(name), whole = full.replaceAll(' ', ''), parts = full.split(' ');
    if (whole === tight || data.champions[name].alias.includes(tight)) return 0;
    if (whole.startsWith(tight)) return 1;
    if (parts.some(p => p.startsWith(tight))) return 2;
    if (parts.length > 1 && parts.map(p => p[0]).join('').startsWith(tight)) return 3;
    if (data.champions[name].alias.some(a => a.startsWith(tight))) return 3;
    return tight.length > 2 && whole.includes(tight) ? 4 : null;
  };
  const played = n => Math.max(0, ...LANES.map(l => data.meta.lanes[l][n]?.[1] ?? 0));
  return Object.keys(data.champions).map(n => [n, rate(n)]).filter(([, r]) => r !== null)
    .sort((a, b) => a[1] - b[1] || played(b[0]) - played(a[0])).slice(0, limit).map(([n]) => n);
}
