// Trạng thái của một trận: một nơi duy nhất giữ những gì người chơi đã nhập. Mọi gợi ý đều tính lại từ đây. Hàm thuần.
import {LANES} from './base.js';
import {purchases, recordedItems} from './shop.js';

export const VERSION = 4;
export const STAGES = ['setup', 'ban', 'pick', 'ready', 'live'];
/** Tình hình trong trận do người chơi ghi. `team`: thế trận của đội; `self`: bạn đang mạnh hay yếu; `foe`, `ally`: người đang mạnh nhất mỗi bên; `away`: ai đang vắng mặt; `bought`: món đã mua, theo thứ tự mua; `upgraded`: dạng đã nâng nếu tệp ghi rõ; `dragon`: loại Rồng kế tiếp. */
export const LIVE = {team: 'even', self: 'even', foe: null, ally: null, away: [], bought: [], dragon: null};
/** Lượt cấm có thật nhưng không ghi lại được. Khác với null là chưa ghi. */
export const UNKNOWN = '?';
/** Mười lượt chọn theo sáu vòng. B là đội chọn trước, R là đội chọn sau. */
export const ROUNDS = [['B1'], ['R1', 'R2'], ['B2', 'B3'], ['R3', 'R4'], ['B4', 'B5'], ['R5']];
export const ORDER = ROUNDS.flat();
/** Bản 3 trở về trước tự điền sẵn bảy tướng này làm tướng thường dùng. */
const PREFILLED = ['Brand', 'Braum', 'Blitzcrank', 'Alistar', 'Hwei', 'Janna', 'Karma'];
export const METAS = [0.4, 1, 1.6];

const five = () => [null, null, null, null, null];
const emptyDraft = () => Object.fromEntries(ORDER.map(id => [id, {champion: null, role: null}]));

export const newState = ({matchId = 1, championPool = [], playerRole = null, meta = 1} = {}) => ({
  v: VERSION, matchId, stage: 'setup',
  draftSide: null, sideGuessed: false, pickOrder: null, playerRole, intendedPrimary: null, championPool: [...championPool],
  allyBans: five(), enemyBans: five(), myBan: null, draft: emptyDraft(),
  confirmed: {setup: false, ban: false, pick: false}, live: LIVE,
  overrides: {scope: 'turn', poolAllRoles: false, meta},
});

export const slotOf = s => s.draftSide && s.pickOrder ? `${s.draftSide === 'first' ? 'B' : 'R'}${s.pickOrder}` : null;
/** Lượt này thuộc đội ta, đội địch, hay chưa biết vì chưa chọn bên. */
export const sideOf = (s, id) => !s.draftSide ? null : (id[0] === 'B') === (s.draftSide === 'first') ? 'ally' : 'enemy';
export const mineOf = s => s.draft[slotOf(s)]?.champion ?? null;
/** Bùa Đỏ của đội ta nằm phía nào. Đội chọn trước là đội xanh, đội chọn sau là đội đỏ và thấy bản đồ xoay 180 độ.
 *  Bên chọn chỉ mới tạm ghi (`sideGuessed`: đọc từ ảnh không cho biết ai chọn trước) thì xem như chưa biết. */
export const redSide = s => s.sideGuessed ? null : ({first: 'dragon', second: 'baron'})[s.draftSide] ?? null;
export const setupReady = s => Boolean(s.draftSide && s.pickOrder && s.playerRole);
export const draftDone = s => ORDER.every(id => s.draft[id].champion);
/** Tướng thường dùng, không lặp lại tướng dự định. */
export const backupPool = s => s.championPool.filter(n => n !== s.intendedPrimary);
export const banNames = s => [...new Set([...s.allyBans, ...s.enemyBans].filter(n => n && n !== UNKNOWN))];
export const slotHolding = (s, name) => ORDER.find(id => s.draft[id].champion === name) ?? null;
/** Tới lượt của bạn thì đã thấy mấy tướng địch, mấy đồng đội, và đội địch còn mấy lượt để đáp trả. */
export function outlook(s) {
  const id = slotOf(s), before = ORDER.slice(0, ORDER.indexOf(id)), foes = before.filter(x => sideOf(s, x) === 'enemy').length;
  return id ? {id, foes, mates: before.length - foes, left: 5 - foes} : null;
}
/** Ghi xong một lượt còn trống thì lượt nào ghi tiếp trong cùng một lần mở bảng: các lượt cấm còn trống của đội đó, hoặc lượt chọn liền nhau. */
export function following(s, t) {
  if (t.mine) return null;
  if (t.kind === 'ban') {
    const list = t.side === 'ally' ? s.allyBans : s.enemyBans, i = list.findIndex((n, k) => !n && k > t.i);
    return list[t.i] || i < 0 ? null : {...t, i};
  }
  if (t.kind !== 'slot' || s.draft[t.id].champion) return null;
  const id = ROUNDS.find(r => r.includes(t.id)).find(x => x !== t.id && !s.draft[x].champion);
  return id && id !== slotOf(s) && ORDER.indexOf(id) > ORDER.indexOf(t.id) ? {...t, id} : null;
}
export const nextSlot = s => ORDER.find(id => !s.draft[id].champion) ?? null;
export const isEmpty = s => !s.intendedPrimary && !ORDER.some(id => s.draft[id].champion) && ![...s.allyBans, ...s.enemyBans].some(Boolean);

/** Hai bước cuối mở được từ lúc bạn đã có tướng, để đặt ngọc và xem trước kế hoạch khi đội hình chưa đủ. */
export function canEnter(s, stage) {
  if (stage === 'setup') return true;
  if (!s.confirmed.setup || !setupReady(s)) return false;
  if (stage === 'ban') return true;
  if (!s.confirmed.ban) return false;
  return stage === 'pick' || Boolean(mineOf(s));
}

/** Tình hình trong trận chỉ được nhắc tới người đang có trong đội hình. */
function present(s, live) {
  const of = side => ORDER.filter(id => id !== slotOf(s) && sideOf(s, id) === side).map(id => s.draft[id].champion).filter(Boolean), [allies, enemies] = [of('ally'), of('enemy')], step = x => ['ahead', 'behind'].includes(x) ? x : 'even', all = x => [...new Set(Array.isArray(x) ? x : [])];
  const bought = all(live?.bought).slice(0, 6);
  const upgraded = bought.filter(n => typeof n === 'string' && typeof live?.upgraded?.[n] === 'string').map(n => [n, live.upgraded[n]]);
  return {team: step(live?.team), self: step(live?.self), foe: enemies.includes(live?.foe) ? live.foe : null, ally: allies.includes(live?.ally) ? live.ally : null, away: all(live?.away).filter(n => allies.includes(n) || enemies.includes(n)), bought, ...upgraded.length && {upgraded: Object.fromEntries(upgraded)}, dragon: ['Infernal', 'Mountain', 'Ocean'].includes(live?.dragon) ? live.dragon : null};
}
/** Giữ các phần liên quan khớp nhau sau mỗi thay đổi: ghế của người chơi, vị trí trùng trong đội, tướng bạn đã cấm. */
function settle(s) {
  const mine = slotOf(s), draft = {...s.draft};
  if (mine && draft[mine].role !== s.playerRole) draft[mine] = {...draft[mine], role: s.playerRole};
  if (mine && s.playerRole) for (const id of ORDER) if (id !== mine && sideOf(s, id) === 'ally' && draft[id].role === s.playerRole) draft[id] = {...draft[id], role: null};
  const next = {...s, draft, myBan: s.allyBans.includes(s.myBan) ? s.myBan : null, confirmed: {...s.confirmed, pick: s.confirmed.pick && ORDER.every(id => draft[id].champion)}};
  next.live = present(next, s.live);
  if (!canEnter(next, next.stage)) next.stage = [...STAGES].reverse().find(x => canEnter(next, x));
  return next;
}
const swapIn = (l, i, v) => l.map((x, k) => k === i ? v : x);

/** Đổi tướng của bạn thì trang bị đã mua không còn đúng nữa. */
export function reduce(s, a) {
  const next = change(s, a);
  // LOAD đã qua readState theo dữ liệu của tệp. Bảng của trận đang mở có thể thuộc bản khác.
  if (a.type === 'LOAD' || !next.live.bought.length) return next;
  if (mineOf(next) !== mineOf(s)) return {...next, live: present(next, {...next.live, bought: []})};
  if (a.items && next.playerRole !== s.playerRole) return {...next, live: present(next, {...next.live, bought: purchases(a.items, next.playerRole, next.live.bought)})};
  return next;
}
function change(s, a) {
  switch (a.type) {
    case 'SETUP': {
      const next = {...s, ...a.change, sideGuessed: s.sideGuessed && !a.change.draftSide}, flip = s.draftSide && next.draftSide && s.draftSide !== next.draftSide, across = id => id && flip ? (id[0] === 'B' ? 'R' : 'B') + id[1] : id, before = across(slotOf(s));
      // Sửa bên chọn thì tướng đã ghi cho đội ta vẫn là của đội ta.
      if (flip) next.draft = Object.fromEntries(ORDER.map(id => [id, s.draft[across(id)]]));
      // Đổi ghế thì ghế cũ không còn mang vị trí của người chơi.
      if (before && before !== slotOf(next)) next.draft = {...next.draft, [before]: {...next.draft[before], role: null}};
      return settle(next);
    }
    case 'POOL_TOGGLE': return {...s, championPool: s.championPool.includes(a.name) ? s.championPool.filter(n => n !== a.name) : [...s.championPool, a.name]};
    // `mine`: tướng do chính bạn cấm. Mỗi người chỉ cấm một tướng, nên tướng mới thay tướng cũ.
    case 'BAN': {
      const key = a.side === 'ally' ? 'allyBans' : 'enemyBans', real = a.name && a.name !== UNKNOWN, at = a.i ?? (a.mine && s.myBan ? s[key].indexOf(s.myBan) : s[key].indexOf(null));
      if (at < 0 || real && (s[key].some((n, i) => n === a.name && i !== at) || slotHolding(s, a.name))) return s;
      return settle({...s, [key]: swapIn(s[key], at, a.name), myBan: a.mine ? a.name : s.myBan});
    }
    case 'PICK': {
      const at = a.name && slotHolding(s, a.name);
      if (a.name && (banNames(s).includes(a.name) || at && at !== a.id)) return s;
      const role = a.id === slotOf(s) ? s.playerRole : a.name ? a.role ?? s.draft[a.id].role : null;
      const draft = {...s.draft, [a.id]: {champion: a.name, role}};
      if (a.role) for (const id of ORDER) if (id !== a.id && id[0] === a.id[0] && draft[id].role === a.role) draft[id] = {...draft[id], role: null};
      return settle({...s, draft});
    }
    case 'ROLE': {
      if (a.role && !LANES.includes(a.role)) return s;
      if (a.id === slotOf(s)) return a.role ? settle({...s, playerRole: a.role}) : s;
      if (a.role && sideOf(s, a.id) === 'ally' && a.role === s.playerRole) return s;
      // Mỗi vị trí chỉ thuộc một tướng trong đội: ai đang giữ thì trở về trạng thái chưa xác định.
      const draft = {...s.draft};
      if (a.role) for (const id of ORDER) if (id !== a.id && id[0] === a.id[0] && draft[id].role === a.role) draft[id] = {...draft[id], role: null};
      draft[a.id] = {...draft[a.id], role: a.role};
      return settle({...s, draft});
    }
    case 'CONFIRM': {
      if (a.stage === 'setup' && !setupReady(s) || a.stage === 'pick' && !draftDone(s)) return s;
      return {...s, confirmed: {...s.confirmed, [a.stage]: true}, stage: STAGES[STAGES.indexOf(a.stage) + 1]};
    }
    case 'GOTO': return canEnter(s, a.stage) ? {...s, stage: a.stage} : s;
    case 'OVERRIDE': return {...s, overrides: {...s.overrides, ...a.change}};
    case 'LIVE': {
      const live = {...s.live, ...a.change, upgraded: s.live.upgraded};
      // Lọc trước khi cắt sáu ô để món không hợp lệ ở đầu không đẩy mất giày ở cuối.
      if (a.items) live.bought = mineOf(s) ? purchases(a.items, s.playerRole, live.bought) : [];
      return {...s, live: present(s, live)};
    }
    case 'NEW_MATCH': return newState({matchId: s.matchId + 1, championPool: s.championPool, playerRole: s.playerRole, meta: s.overrides.meta});
    case 'RESET': return newState();
    case 'LOAD': return settle(a.state);
    default: return s;
  }
}

const PAST = 30, QUIET = ['GOTO', 'CONFIRM', 'OVERRIDE'];
/** Trận kèm các bước trước đó để hoàn tác. Chuyển bước hay đổi cách xem thì không tính là một thay đổi. */
export function history(h, a) {
  if (a.type === 'UNDO') return h.past.length ? {...h.past.at(-1), past: h.past.slice(0, -1)} : h;
  const updates = a.updates ?? h.updates;
  // Mở tệp thay cả dữ liệu và trận. Xóa tướng sau đó chỉ ảnh hưởng tới các bước trên cùng bộ dữ liệu.
  if (a.type === 'DATA') {
    const fix = s => readState(s, a.data).state;
    return {now: fix(h.now), updates, past: h.past.map(x => x.updates === h.updates ? {now: fix(x.now), updates} : x)};
  }
  const now = reduce(h.now, a);
  return now === h.now ? h : {now, updates, past: QUIET.includes(a.type) ? h.past : [...h.past.slice(1 - PAST), {now: h.now, updates: h.updates}]};
}

const list = x => Array.isArray(x) ? x : [];
/** Trận lưu bởi bản trước: năm ghế mỗi đội, danh sách cấm chung, danh sách tướng để riêng. */
function fromV2(raw, pool) {
  const first = raw.first !== false, us = first ? 'B' : 'R', them = first ? 'R' : 'B', foes = list(raw.foeBans), ours = list(raw.bans).filter(n => !foes.includes(n)), draft = {};
  for (const [side, mark] of [['allies', us], ['enemies', them]]) for (let i = 0; i < 5; i++) {
    const champion = list(raw[side])[i] ?? null;
    draft[`${mark}${i + 1}`] = {champion, role: LANES.find(l => champion && raw.fixed?.[side]?.[l] === champion) ?? null};
  }
  const picked = Object.values(draft).some(x => x.champion), begun = picked || list(raw.bans).length > 0;
  return {draftSide: first ? 'first' : 'second', pickOrder: Number.isInteger(raw.slot) ? raw.slot + 1 : 1, playerRole: raw.lane, intendedPrimary: raw.plan ?? null, championPool: pool, allyBans: ours, enemyBans: foes, myBan: raw.myBan, draft, confirmed: {setup: begun, ban: picked}, stage: picked ? 'pick' : begun ? 'ban' : 'setup'};
}

/** Đọc lại một trận đã lưu hoặc được nhập vào. Phần sai thì bỏ và ghi lại lý do, không làm hỏng cả trận. */
export function readState(given, data, {pool = null} = {}) {
  if (!given || typeof given !== 'object' || Array.isArray(given)) return {state: null, issues: ['Nội dung này không phải một trận đã lưu.']};
  if (given.v > VERSION) return {state: null, issues: ['Trận này thuộc phiên bản mới hơn.']};
  const shape = given.v === 2 ? [given.allies, given.enemies, given.bans].some(Array.isArray)
    : Array.isArray(given.championPool) || Array.isArray(given.allyBans) || ORDER.some(id => given.draft?.[id]);
  if (!shape) return {state: null, issues: ['Không tìm thấy dữ liệu trận trong nội dung này.']};
  const raw = given.v === 2 ? fromV2(given, pool ?? []) : given;
  const issues = [], known = n => typeof n === 'string' && Object.hasOwn(data.champions, n), o = raw.overrides ?? {}, short = n => typeof n === 'string' ? n.slice(0, 24) : 'sai kiểu dữ liệu';
  const s = newState({matchId: Number.isInteger(raw.matchId) && raw.matchId > 0 ? raw.matchId : 1});
  s.draftSide = ['first', 'second'].includes(raw.draftSide) ? raw.draftSide : null;
  s.sideGuessed = raw.sideGuessed === true && s.draftSide !== null;
  s.pickOrder = [1, 2, 3, 4, 5].includes(raw.pickOrder) ? raw.pickOrder : null;
  s.playerRole = LANES.includes(raw.playerRole) ? raw.playerRole : null;
  s.intendedPrimary = known(raw.intendedPrimary) ? raw.intendedPrimary : null;
  if (raw.intendedPrimary && !s.intendedPrimary) issues.push('Đã bỏ tướng dự định không có trong dữ liệu.');
  if (Array.isArray(raw.championPool)) s.championPool = [...new Set(raw.championPool.filter(known))];
  // Còn nguyên cả bảy ở đầu danh sách là do app điền, không phải người chơi chọn: bỏ đúng phần đó.
  if (raw.v === 3 && PREFILLED.every((n, i) => s.championPool[i] === n)) s.championPool = s.championPool.slice(PREFILLED.length);
  for (const key of ['allyBans', 'enemyBans']) {
    const seen = new Set();
    s[key] = five().map((_, i) => {
      const n = list(raw[key])[i];
      if (n === UNKNOWN) return n;
      if (!n) return null;
      if (!known(n) || seen.has(n)) { issues.push(`Đã bỏ lượt cấm không hợp lệ: ${short(n)}.`); return null; }
      seen.add(n);
      return n;
    });
  }
  s.myBan = s.allyBans.includes(raw.myBan) && known(raw.myBan) ? raw.myBan : null;
  const bans = banNames(s), used = new Set(), roles = {B: new Set(), R: new Set()};
  for (const id of ORDER) {
    const row = raw.draft?.[id], name = row?.champion, role = LANES.includes(row?.role) ? row.role : null;
    if (name && (!known(name) || bans.includes(name) || used.has(name))) { issues.push(`Đã bỏ tướng không hợp lệ ở lượt ${id}: ${short(name)}.`); continue; }
    if (name) used.add(name);
    s.draft[id] = {champion: name || null, role: role && !roles[id[0]].has(role) ? role : null};
    if (role) roles[id[0]].add(role);
  }
  s.confirmed = {setup: Boolean(raw.confirmed?.setup) && setupReady(s), ban: Boolean(raw.confirmed?.ban), pick: Boolean(raw.confirmed?.pick) && draftDone(s)};
  s.overrides = {scope: o.scope === 'full' ? 'full' : 'turn', poolAllRoles: Boolean(o.poolAllRoles), meta: METAS.includes(o.meta) ? o.meta : 1};
  s.stage = STAGES.includes(raw.stage) ? raw.stage : 'setup';
  const saved = list(raw.live?.bought), record = mineOf(s) ? recordedItems(data, s.playerRole, raw.live) : {bought: []};
  if (record.bought.length !== saved.length) issues.push('Đã bỏ trang bị đã mua không hợp lệ.');
  s.live = {...raw.live, ...record};
  return {state: settle(s), issues};
}

const STALE = 3 * 36e5;
/** Trận lưu từ ba tiếng trước thì chắc đã kết thúc. */
export const isStale = (saved, now) => Number.isFinite(saved?.at) && now - saved.at > STALE;
