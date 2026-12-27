// Lab: sơ đồ giao tranh. Ai đứng đâu, ai đe dọa ai, hạ ai trước. Trả về kết luận kèm nguyên nhân, màn hình chỉ vẽ lại.
import {has, isSquishyCarry, softTarget, carryOf} from './base.js';

const is = (data, n, ...t) => t.some(x => has(data, n, x));
/** Những ai bên địch lao vào được tuyến sau, nguy hiểm với bạn nhất đứng trước. */
export const rushers = (data, plan) => [...new Set([...plan.guard?.rush ?? [], ...plan.threats.map(t => t.name).filter(n => is(data, n, 'dive') || is(data, n, 'burst') && is(data, n, 'leap', 'dashes', 'stealth'))])];

/** Thứ tự nên hạ, và vì sao. `lab` là mục tiêu do phần giao tranh của Lab chọn, nếu tướng đang chơi đã dùng Lab. */
export function targets(data, draft, plan) {
  const {me} = draft, foes = Object.values(draft.enemies), prey = plan.prey ?? softTarget(data, draft.enemies), held = plan.guard?.who ?? [], rush = [...new Set([...held, ...rushers(data, plan)])], guard = ['peel', 'hold'].includes(plan.kind), ward = plan.ward ?? plan.keep ?? (plan.roles.carry && plan.roles.carry !== me ? plan.roles.carry : carryOf(data, draft.allies));
  // Bám vào đồng đội thì không tự đi hạ ai: việc của mình là nhắm chiêu gây sát thương vào đúng người.
  const aim = plan.ward && plan.poke, tell = (act, alt) => aim ? `Nhắm ${plan.poke} ${alt}` : act;
  const one = n => {
    const frail = isSquishyCarry(data, n), fixed = is(data, n, 'immobile'), first = rush[0] === n;
    if (guard && ward && rush.includes(n)) return {rank: first ? 5 : held.includes(n) ? 4.5 : 4, act: held.includes(n) ? plan.guard.acts?.[n] ?? plan.guard.act : plan.locks === false ? 'Đề phòng' : 'Khống chế trước', why: held.includes(n) && plan.guard.why ? plan.guard.why : first ? `Đe dọa ${ward} nhiều nhất.` : `Có thể áp sát ${ward}.`};
    if (plan.near && !guard && is(data, n, 'front')) return {rank: n === prey ? 3.2 : 3, act: 'Hạ khi đứng gần nhất', why: 'Đứng ở tuyến trước, tới được ngay.'};
    if (is(data, n, 'front') && !(n === prey && plan.thin)) return {rank: is(data, me, 'antitank') ? 1.6 : 0.4, act: is(data, me, 'antitank') ? 'Hạ khi đứng gần nhất' : 'Không dồn chiêu', why: 'Chống chịu cao, hạ gục lâu.'};
    if (!guard && is(data, me, 'ranged') && isSquishyCarry(data, me) && rush.includes(n) && n !== prey) return {rank: 2.4, act: 'Hạ khi lao vào', why: 'Tự tiến vào tầm của bạn, đồng đội khống chế là hạ được.'};
    const rank = (frail ? 2 : 0) + (fixed ? 1 : 0) + (is(data, n, 'dps') ? 0.6 : 0) + (is(data, n, 'peel') ? 0.7 : 0) + (n === prey ? guard ? 1 : 6 : 0);
    if (frail) return {rank, act: n === prey ? tell('Ưu tiên hạ gục', 'vào người này trước') : tell('Mục tiêu kế tiếp', 'khi người này lộ diện'), why: n === prey && plan.preyWhy ? plan.preyWhy : fixed ? 'Mỏng và không có chiêu cơ động.' : 'Mỏng, gây nhiều sát thương.'};
    return is(data, n, 'peel') ? {rank, act: 'Buộc dùng hết chiêu bảo vệ', why: 'Còn chiêu bảo vệ thì khó hạ chủ lực địch.'} : {rank, act: tell('Hạ khi tiện', 'khi không còn ai mỏng hơn'), why: 'Không phải nguồn sát thương chính.'};
  };
  return foes.map(n => ({name: n, ...one(n)})).sort((a, b) => b.rank - a.rank);
}

const W = 360, H = 480;
/** Chỗ đứng của bạn theo việc được giao; người khác đứng theo đặc điểm tướng. */
const MINE = {open: 'front', hold: 'front', peel: 'guard', split: 'far', poke: 'back', burst: 'flank', brawl: 'front'};
export function formation(data, draft, plan, focus = null) {
  const {me, lane} = draft, foes = Object.values(draft.enemies), us = [me, ...Object.values(draft.allies)], {roles} = plan, kind = plan.kind === 'hold' && plan.keep ? 'peel' : plan.kind, ward = plan.ward ?? plan.keep ?? carryOf(data, draft.allies), nodes = [];
  const usual = n => is(data, n, 'dive') && !is(data, n, 'ranged', 'front') ? 'flank' : is(data, n, 'front') || !is(data, n, 'ranged', 'peel') ? 'front' : is(data, n, 'engage') || !isSquishyCarry(data, n) ? 'mid' : 'back';
  const spot = n => n !== me ? usual(n) : MINE[kind] === 'guard' && !ward || kind === 'burst' && is(data, me, 'ranged') ? 'back' : MINE[kind] ?? (is(data, me, 'ranged') ? 'back' : 'flank');
  for (const side of ['enemy', 'ally']) {
    const mine = side === 'ally', y = d => mine ? H - d : d, groups = {front: [], mid: [], back: [], flank: [], guard: [], far: []};
    for (const n of mine ? us : foes) groups[mine ? spot(n) : usual(n)].push(n);
    // Quá nhiều người ở hai cánh thì người dư đứng ở tuyến giữa.
    while (groups.flank.length > 2) groups.mid.push(groups.flank.pop());
    const {back} = groups;
    if (groups.guard.length && back.includes(ward)) { back.splice(back.indexOf(ward), 1); back.splice(Math.floor(back.length / 2), 0, ward); }
    const row = (l, d, lo, hi) => l.forEach((name, i) => nodes.push({name, side, x: Math.round(lo + (hi - lo) * (i + 1) / (l.length + 1)), y: y(d)}));
    row(groups.front, 182, 40, 320); row(groups.mid, 113, 50, 310); row(back, 44, 20, 340);
    groups.flank.forEach((name, i) => nodes.push({name, side, x: i ? W - 32 : 32, y: y(130)}));
    groups.far.forEach(name => nodes.push({name, side, x: 330, y: y(182)}));
    const by = nodes.find(n => n.side === 'ally' && n.name === ward);
    for (const name of groups.guard) nodes.push({name, side, x: Math.min(300, (by?.x ?? 180) + 22), y: (by?.y ?? H - 44) - 68});
  }
  // Ai chồng lên ai thì đẩy ra theo chiều ngang.
  for (let k = 0; k < 40; k++) for (const a of nodes) for (const b of nodes) if (a !== b && Math.abs(a.y - b.y) < 50 && Math.abs(a.x - b.x) < 54) { const d = a.x <= b.x ? -2 : 2; a.x = Math.max(28, Math.min(W - 28, a.x + d)); b.x = Math.max(28, Math.min(W - 28, b.x - d)); }
  const at = n => nodes.some(x => x.name === n), links = [], link = (from, to, type, text) => { if (at(from) && at(to) && from !== to) links.push({from, to, kind: type, text}); };
  const all = rushers(data, plan), rush = foes.includes(focus) ? [focus, ...all.filter(n => n !== focus)] : all, victim = !['peel', 'hold'].includes(kind) && isSquishyCarry(data, me) && (roles.carry === me || !ward || lane === 'dragon') ? me : ward ?? us.find(n => isSquishyCarry(data, n)) ?? me, who = victim === me ? 'bạn' : victim, prey = plan.prey ?? softTarget(data, draft.enemies);
  rush.slice(0, 3).forEach(n => link(n, victim, 'threat', `${n} áp sát ${who}`));
  if (!rush.length) foes.filter(n => is(data, n, 'engage')).slice(0, 2).forEach(n => link(n, victim, 'threat', `${n} mở giao tranh vào ${who}`));
  const wall = foes.find(n => is(data, n, 'front'));
  if (plan.ward) link(me, ward, 'ally', `Bạn bám ${ward}`);
  else if (kind === 'peel') { if (rush[0]) link(me, rush[0], 'mine', `Bạn chặn ${rush[0]}`); else if (ward) link(me, ward, 'ally', `Bạn bảo vệ ${ward}`); }
  else if (kind === 'hold') link(me, wall ?? rush[0] ?? foes[0], 'mine', 'Bạn giữ tuyến trước');
  else link(me, prey, 'mine', kind === 'open' ? `Bạn mở giao tranh vào ${prey}` : kind === 'split' ? `Bạn kéo ${prey} rời đội hình` : `Bạn nhắm ${prey}`);
  if (kind !== 'open' && roles.engage && roles.engage !== me && prey) link(roles.engage, prey, 'ally', `${roles.engage} mở giao tranh vào ${prey}`);
  return {W, H, nodes, links, ring: kind === 'peel' ? ward : null, me};
}
