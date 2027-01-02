// Bước cấm và bước chọn: ai ngồi ghế nào, thông tin nào đã có ở lượt của người chơi, nên cấm ai, nên chọn ai.
// Điểm và lý do lấy từ pick.js và Lab; file này chỉ ghép lại theo từng ô của màn hình.
import {LANES, cap, join, facing, lanesOf, offLane} from './base.js';
import {harmOf} from './team.js';
import {versus, scorePick, suggestBans, suggestPairs, suggestPicks, suggestTurn, assignLanes, strongAt} from './pick.js';
import {combos} from './why.js';
import {patchEffect} from './patch.js';
import {ORDER, ROUNDS, UNKNOWN, slotOf, sideOf, mineOf, banNames, backupPool, nextSlot, slotHolding} from './state.js';
import {speak} from './speak.js';

/** Số liệu của tướng ở một đường: thắng, chọn, cấm. Không có thì null. */
export function rates(data, name, lane) {
  const r = data.meta.lanes[lane]?.[name];
  return r ? {win: r[0], pick: r[1], ban: r[2]} : null;
}
export const roster = data => Object.keys(data.champions).sort((a, b) => a.localeCompare(b, 'en'));
export const playsRole = (data, name, lane) => Boolean(data.builds[name]?.[lane]);
export const mainLane = (data, name) => lanesOf(data, name).find(l => data.meta.lanes[l][name]) ?? lanesOf(data, name)[0] ?? null;
const upper = s => s[0].toUpperCase() + s.slice(1);

/** Mười ghế, kèm bên, ghế của người chơi, thứ tự lượt. */
export function seats(s) {
  const mine = slotOf(s), at = ORDER.indexOf(mine);
  return ORDER.map((id, i) => ({id, i, side: sideOf(s, id), mine: id === mine, before: at >= 0 && i < at, ...s.draft[id]}));
}
/** Vị trí của từng ghế: đã ghi thì giữ, chưa ghi thì suy ra từ đường tướng hay đi. */
export function resolveRoles(data, s, list) {
  const out = {};
  for (const side of ['ally', 'enemy']) {
    const team = list.filter(x => x.side === side && x.champion && !x.mine), fixed = Object.fromEntries(team.filter(x => x.role).map(x => [x.role, x.champion]));
    const at = assignLanes(data, team.map(x => x.champion), fixed, side === 'ally' ? LANES.filter(l => l !== s.playerRole) : LANES);
    for (const x of team) { const role = LANES.find(l => at[l] === x.champion) ?? null; out[x.id] = {role, sure: Boolean(role) && x.role === role}; }
  }
  const mine = list.find(x => x.mine);
  if (mine) out[mine.id] = {role: s.playerRole, sure: true};
  return out;
}
/** Trận nhìn theo phạm vi: `turn` chỉ gồm những gì có trước lượt của người chơi, `full` gồm toàn bộ đội hình đang ghi. */
export function view(data, s, scope = s.overrides.scope) {
  const all = seats(s), seen = all.filter(x => x.champion && !x.mine && (scope === 'full' || x.before)), hidden = all.filter(x => x.champion && !x.mine && !seen.includes(x));
  const roles = resolveRoles(data, s, [...seen, ...all.filter(x => x.mine)]), pick = side => Object.fromEntries(seen.filter(x => x.side === side && roles[x.id]?.role).map(x => [roles[x.id].role, x.champion]));
  const pool = Object.fromEntries(s.championPool.map(n => [n, 1]));
  if (s.intendedPrimary) pool[s.intendedPrimary] = 2;
  return {seen, hidden, roles, draft: {lane: s.playerRole, me: null, allies: pick('ally'), enemies: pick('enemy'), bans: banNames(s), pool, plan: s.intendedPrimary, metaWeight: s.overrides.meta}};
}

// ---- Cấm
const HURT = 1.5, cache = new WeakMap();
/** `foe` gây khó cho `me` tới mức nào ở đường đang đi: phần bị khắc chế trừ bớt phần khắc chế lại. */
export function severity(data, me, lane, foe) {
  if (!cache.has(data)) cache.set(data, new Map());
  const seen = cache.get(data), key = `${me}|${lane}|${foe}`;
  if (!seen.has(key)) {
    const l = versus(data, me, lane, {[mainLane(data, foe) ?? lane]: foe}), sum = sign => l.filter(r => Math.sign(r.score) === sign).reduce((x, r) => x + Math.abs(r.score), 0);
    seen.set(key, {value: Math.max(0, sum(-1) - 0.5 * sum(1)), reasons: l.filter(r => r.score < 0).sort((a, b) => a.score - b.score)});
  }
  return seen.get(key);
}
const level = v => v >= 4 ? 3 : v >= 2.5 ? 2 : v >= HURT ? 1 : 0;

/** Tướng bạn nên cấm. Mỗi người chỉ cấm một tướng nên tướng đầu là gợi ý, các tướng sau là dự phòng. */
export function rankBans(data, s, limit = 3) {
  const lane = s.playerRole ?? 'support', bans = banNames(s), primary = s.intendedPrimary && !bans.includes(s.intendedPrimary) ? s.intendedPrimary : null, pool = backupPool(s).filter(n => !bans.includes(n)), used = ORDER.map(id => s.draft[id].champion).filter(Boolean);
  const mine = new Set([s.intendedPrimary, ...s.championPool]), me = slotOf(s), after = me ? ORDER.slice(ORDER.indexOf(me) + 1).filter(id => sideOf(s, id) === 'enemy').length : 0;
  const draft = {lane, metaWeight: s.overrides?.meta, me: null, allies: {}, enemies: {}, bans: [...bans, ...used], plan: primary, pool: Object.fromEntries((primary ? [primary] : pool).map(n => [n, 2]))};
  return suggestBans(data, draft, limit + mine.size).filter(x => !mine.has(x.name)).slice(0, limit).map(x => {
    const own = primary ? severity(data, primary, lane, x.name) : null, hurt = pool.map(name => ({name, ...severity(data, name, lane, x.name)})).filter(p => p.value >= HURT).sort((a, b) => b.value - a.value);
    const flex = LANES.filter(l => (data.meta.lanes[l][x.name]?.[1] ?? 0) >= 1.5).length, why = [], add = (text, src) => why.push({text, src});
    add(x.reasons[0].text, x.reasons[0].kind === 'countered' ? 'counter' : 'kit');
    if (own?.value >= HURT && x.reasons[0].kind !== 'countered') add(own.reasons[0].text.replace(/^Bị .*? khắc chế: (.)/, (_, c) => `Khắc chế ${primary}: ${c}`), 'counter');
    if (hurt.length > 1 || hurt.length && !why.some(w => w.text.includes(hurt[0].name))) add(`Gây khó cho ${hurt.length}/${pool.length} tướng thường dùng của bạn: ${join(hurt.slice(0, 4).map(p => p.name))}.`, 'counter');
    const patch = patchEffect(data, x.name, x.lane);
    if (patch?.dir > 0) add(`Được tăng sức mạnh ở bản ${patch.v}.`, 'stat');
    if (flex > 1) add(`Đi được ${flex} vị trí, khó đoán trước.`, 'stat');
    if (after > 2 && (own?.value >= HURT || hurt.length > 1)) add(`Đội địch còn ${after} lượt chọn sau bạn, dễ nhắm vào lựa chọn của bạn.`, 'turn');
    return speak({name: x.name, lane: x.lane, win: x.win, pick: x.pick, ban: x.ban, own, hurt, why, foils: Boolean(primary) && x.reasons[0].kind === 'countered', parts: {primary: level(own?.value ?? 0), pool: pool.length ? Math.ceil(hurt.length / pool.length * 3) : 0, meta: x.ban >= 40 ? 3 : x.ban >= 20 ? 2 : x.ban >= 8 ? 1 : 0}});
  });
}
/** Bảng khắc chế: hàng là tướng nên cấm, cột là tướng dự định và tướng thường dùng. */
export function counterMatrix(data, s, foes) {
  const lane = s.playerRole ?? 'support', cols = [...(s.intendedPrimary ? [s.intendedPrimary] : []), ...backupPool(s)];
  return {cols, rows: foes.map(f => ({name: f, cells: cols.map(c => { const x = severity(data, c, lane, f); return {name: c, level: level(x.value), text: x.reasons[0] ? speak(x.reasons[0].text) : null}; })}))};
}
/** Các lượt cấm đã ghi thay đổi được gì cho người chơi. */
export function banImpact(data, s) {
  const lane = s.playerRole ?? 'support', bans = banNames(s), pool = s.championPool, left = pool.filter(n => !bans.includes(n)), lost = pool.filter(n => bans.includes(n)), primary = s.intendedPrimary, gone = Boolean(primary && bans.includes(primary));
  const targets = [...new Set([...(primary && !gone ? [primary] : []), ...left])], removed = bans.map(b => ({name: b, eases: targets.filter(t => severity(data, t, lane, b).value >= HURT)})).filter(x => x.eases.length).sort((a, b) => b.eases.length - a.eases.length);
  const remain = rankBans(data, s, 6).filter(x => x.foils || x.own?.value >= HURT || x.hurt.length).slice(0, 3).map(x => ({...x, note: x.own?.value >= 1.5 ? `khắc chế ${primary}` : x.foils || x.own?.value >= HURT ? `gây khó cho ${primary}` : `gây khó cho ${x.hurt.length} tướng thường dùng`})), unknown = [...s.allyBans, ...s.enemyBans].filter(n => n === UNKNOWN).length, lines = [];
  if (gone) lines.push(`${primary} đã bị cấm. ${left.length ? `Chuyển sang ${join(left.slice(0, 3))}.` : pool.length ? 'Không còn tướng thường dùng nào, cần chọn thêm.' : 'Cần chọn tướng dự định khác.'}`);
  else if (primary) {
    const eased = removed.filter(x => x.eases.includes(primary)).map(x => x.name), worst = remain.find(x => x.foils || x.own?.value >= HURT);
    if (eased.length) lines.push(`${primary} không còn phải lo ${join(eased.slice(0, 3))}, chọn sớm an toàn hơn.`); else if (bans.length) lines.push(`Các lượt cấm chưa loại tướng nào khắc chế ${primary}.`);
    if (worst) lines.push(`${worst.name} chưa bị cấm, là mối lo lớn nhất cho ${primary}.`);
  } else {
    if (removed[0]) lines.push(`${removed[0].name} gây khó cho ${removed[0].eases.length} tướng thường dùng của bạn, nay đã bị cấm.`);
    if (pool.length && !left.length) lines.push('Không còn tướng thường dùng nào, cần chọn thêm.');
  }
  if (lost.length) lines.push(`Không dùng được ${join(lost)} vì đã bị cấm.`);
  if (unknown) lines.push(`${unknown} lượt cấm không rõ tướng: gợi ý có thể nêu tướng đã bị cấm.`);
  return {unique: bans.length, left, lost, removed, remain, gone, lines};
}
/** Số liệu của các tướng ở một vị trí, hay gặp nhất đứng trước. */
export const metaRows = (data, lane, limit = 8) => Object.keys(data.meta.lanes[lane]).map(name => ({name, ...rates(data, name, lane)})).sort((a, b) => b.pick - a.pick).slice(0, limit);

// ---- Chọn
/** Lý do nói về điều gì, để màn hình gắn nhãn cho dễ lướt. */
const SRC = {meta: 'stat', patch: 'stat', contest: 'stat', flex: 'stat', counter: 'counter', countered: 'counter', open: 'counter', plus: 'counter', minus: 'counter', synergy: 'pair', main: 'own'};
const TIER = [[2.6, 'Rất phù hợp', 3], [1, 'Phù hợp', 2], [-0.8, 'Tạm ổn', 1], [-Infinity, 'Rủi ro', 0]];
export function evaluate(data, v, name) {
  const x = scorePick(data, v.draft, name), [, tier, rank] = TIER.find(t => x.score >= t[0]);
  return {name, lane: x.lane, score: x.score, tier, level: rank, rates: rates(data, name, x.lane), offRole: !playsRole(data, name, x.lane), primary: v.draft.plan === name, reasons: x.reasons.filter(r => r.text).map(r => ({...r, text: speak(r.text), src: SRC[r.kind] ?? 'team'}))};
}
const clamp = (x, a, b) => Math.max(a, cap(x, b));
/** Xếp hạng lựa chọn cho lượt của người chơi. `v` là kết quả của view(). */
export function rankPicks(data, s, v) {
  const d = v.draft, used = new Set([...d.bans, ...Object.values(d.allies), ...Object.values(d.enemies)]), mine = new Set([s.intendedPrimary, ...s.championPool].filter(Boolean));
  // Tướng thường dùng nhưng không đi được vị trí này thì không đem ra gợi ý, trừ tướng dự định vì bạn đã chủ động chọn.
  const names = [...new Set([...s.intendedPrimary ? [s.intendedPrimary] : [], ...roster(data).filter(n => playsRole(data, n, d.lane))])].filter(n => !used.has(n));
  const all = names.map(n => evaluate(data, v, n)).sort((a, b) => b.score - a.score || a.name.localeCompare(b.name)), hi = all[0]?.score ?? 0, lo = Math.min(-2, all.at(-1)?.score ?? -2);
  for (const x of all) { x.fit = Math.round(clamp((x.score - lo) / Math.max(1, hi - lo), 0, 1) * 100); x.taken = v.hidden.find(h => h.champion === x.name)?.id ?? null; }
  const pool = all.filter(x => mine.has(x.name)), outside = all.filter(x => !mine.has(x.name));
  return {best: pool[0] ?? all[0] ?? null, pool, outside: outside.slice(0, 5), all};
}
/** Lời giải thích cho một lựa chọn: các lý do mạnh nhất, rồi điều cần dè chừng. */
export function explain(data, x) {
  const clear = x.reasons.filter(r => !r.vague), good = clear.filter(r => r.score >= 0.35 && !['main', 'meta'].includes(r.kind)).slice(0, 3), bad = clear.filter(r => r.score <= -0.35 && r.kind !== 'meta').slice(0, 2), meta = x.reasons.find(r => r.kind === 'meta' && r.score > 0.3);
  if (good.length < 2 && meta) good.push(meta);
  if (!good.length) good.push({text: strongAt(data, x.name, x.lane), src: 'kit', score: 0});
  return {good, bad};
}
/** Một lựa chọn khác, đặt cạnh tướng đứng đầu (`why` là lời giải thích của tướng đó): chỉ nêu điểm khác, vì điểm chung không giúp quyết định. */
export function brief(x, why) {
  const said = new Set(why ? [...why.good, ...why.bad].map(r => r.text) : []), own = x.reasons.filter(r => !said.has(r.text) && !['main', 'meta'].includes(r.kind)), good = own.filter(r => r.score > 0).slice(0, 2), meta = x.reasons.find(r => r.kind === 'meta' && r.score > 0.3 && !said.has(r.text));
  return {good: good.length || !meta ? good : [meta], risk: own.find(r => r.score < -0.4) ?? null};
}
/** Lượt kế tiếp không phải của bạn: gợi ý cho đồng đội hoặc đoán lượt của đội địch, kèm cách đáp trả. */
function nextTurn(data, s) {
  const id = nextSlot(s);
  if (!id || id === slotOf(s)) return null;
  const v = view(data, s, 'full'), side = sideOf(s, id), key = side === 'ally' ? 'allies' : 'enemies', me = mineOf(s), draft = {...v.draft, me, bans: [...v.draft.bans, ...side === 'ally' && !me && s.intendedPrimary ? [s.intendedPrimary] : []]};
  const {picks} = suggestTurn(data, draft, key, 3), [pair] = ROUNDS.find(r => r.includes(id)).every(x => !s.draft[x].champion && x !== slotOf(s)) && id !== 'B1' && id !== 'R5' ? suggestPairs(data, draft, key, 1) : [];
  return speak({id, side, picks: picks.map(p => ({name: p.name, lane: p.lane, text: p.reasons.map(r => r.text).join(' '), answer: p.answer ?? null})), pair: pair ? {names: pair.names, why: pair.why} : null});
}
export function pickTurn(data, s) {
  const v = view(data, s), ranks = rankPicks(data, s, v), me = mineOf(s), {best} = ranks, why = best && explain(data, best), said = new Set(why ? [...why.good, ...why.bad].map(r => r.text) : []), more = (...kinds) => best ? best.reasons.filter(r => kinds.includes(r.kind) && !said.has(r.text) && Math.abs(r.score) >= 0.3).slice(0, 3) : [];
  const {avoid} = suggestPicks(data, v.draft, 3);
  return {v, ranks, best, others: ranks.outside.filter(x => x !== best), why, mine: me ? evaluate(data, v, me) : null, alternatives: ranks.pool.filter(x => x !== best).slice(0, 5), warnings: more('countered', 'open', 'minus'), synergies: more('synergy', 'style'), avoid: avoid && avoid.name !== best?.name ? {name: avoid.name, text: speak(avoid.reasons[0].text)} : null, next: nextTurn(data, s)};
}
/** Chọn tướng không đi vị trí đã thiết lập thì phần lớn là quên đổi vị trí. */
export const wrongLane = (data, name, lane) => name && lane && !playsRole(data, name, lane) ? {name, to: lanesOf(data, name)[0]} : null;
/** Tướng thường dùng còn chọn được ở lượt của bạn, tướng dự định đứng trước. */
export const quickPicks = s => [...new Set([s.intendedPrimary, ...backupPool(s)].filter(Boolean))].filter(n => !banNames(s).includes(n) && [null, slotOf(s)].includes(slotHolding(s, n)));

// ---- Hai đội hình
/** Mọi cặp phối hợp trong một đội, mạnh nhất đứng trước. */
export function pairs(data, names, first = null, lanes = {}) {
  const out = [], at = n => LANES.find(l => lanes[l] === n);
  for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) {
    const [a, b] = [names[i], names[j]], bonus = first && [a, b].includes(first) ? 1 : 0, near = Boolean(at(a)) && facing(at(a), at(b)), row = data.synergies.find(x => (near || !x.bound) && (x.a === a && x.b === b || x.a === b && x.b === a));
    if (row) out.push({who: [row.a, row.b], w: row.power + bonus, text: `${upper(row.why)}.`});
    else { const [x] = combos(data, a, b, null, at(a) && at(b) ? [at(a), at(b)] : near); if (x) out.push({...x.alone && {alone: x.alone}, ...x.ripe && {ripe: x.ripe}, id: x.id, by: x.by, to: x.to, how: x.how, who: x.who, w: x.w * 0.9 + bonus, text: x.text}); }
  }
  return out.sort((a, b) => b.w - a.w);
}
/** Các cặp khắc chế trực tiếp giữa hai đội. */
export function clashes(data, us, them, ours = {}, theirs = {}) {
  const at = n => LANES.find(l => ours[l] === n || theirs[l] === n), meets = c => Boolean(at(c.by)) && facing(at(c.by), at(c.vs)), side = n => us.includes(n) ? 'ally' : them.includes(n) ? 'enemy' : null;
  return data.counters.filter(c => side(c.by) && side(c.vs) && side(c.by) !== side(c.vs)).map(c => ({by: c.by, vs: c.vs, power: c.power, why: `${upper(meets(c) ? c.why : offLane(c.why))}.`, side: side(c.by)})).sort((a, b) => b.power - a.power);
}
export function damageProfile(data, names, lanes = null) {
  const {ad, ap} = harmOf(data, names, lanes), sum = ad + ap;
  return sum ? {ad: Math.round(ad / sum * 100), ap: 100 - Math.round(ad / sum * 100)} : null;
}
