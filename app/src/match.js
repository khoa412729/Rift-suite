// Bước sẵn sàng: ghép kết luận của Lab, kế hoạch và trang bị thành từng khối của màn hình. Không tự nghĩ thêm lời khuyên.
import {LANES, LANE_VN, facing, join, lanesOf, toYou, wordCount} from './base.js';
import {versus} from './pick.js';
import {makeBuild} from './build.js';
import {makePlan, howTo, planText, specific} from './play.js';
import {firstMinute} from './map.js';
import {readComp} from './team.js';
import {STAGES as MARKS, laneCombo, traits} from './lab.js';
import {rates, seats, resolveRoles, view, evaluate, pairs, clashes, damageProfile, wrongLane} from './advise.js';
import {formation, rushers, targets} from './field.js';
import {banNames, mineOf, redSide, slotOf} from './state.js';
import {laneReason} from './lane.js';
import {bond, doable} from './why.js';
import {speak} from './speak.js';

const vnOf = data => n => data.items[n]?.vn ?? data.runes[n]?.vn ?? data.spells[n] ?? n;
const PHYSIC = {ad: 'Vật lý', ap: 'Phép', mix: 'Hỗn hợp'};

/** Trang bị của một trận theo thế trận `mode`, kèm nhãn từng món và lý do của mỗi thay đổi so với bộ mặc định. */
export function loadout(data, draft, mode = 'match') {
  const b = makeBuild(data, draft, mode), vn = vnOf(data), alt = b.hasAlt ? makeBuild(data, draft, b.useAlt ? 'base' : 'alt') : null, names = b.items.map(i => i.name), tagged = i => ({...i, tag: data.items[i.name].boots ? 'Giày' : data.items[i.name].group === 'quest' ? 'Nhiệm vụ' : null});
  return {
    mode, type: b.type, start: b.start, runes: b.runes, spells: b.spells, skill: [...b.skill], levels: b.levels, why: b.why, own: b.own,
    items: b.items.map(tagged),
    notes: [...b.items.filter(i => i.note).map(i => ({thing: i.name, text: `${vn(i.name)}: ${i.note}.${i.early?.whole ? ` ${i.early.text}` : ''}`})), ...Object.entries(b.notes).map(([n, why]) => ({thing: n, text: `${vn(n)}: ${why}.`}))],
    swaps: b.swaps.filter(x => !names.includes(x.item)), alt: alt && alt.items.some(i => !names.includes(i.name)) ? {items: alt.items.map(tagged), why: alt.why, rune: alt.runes[0]} : null,
  };
}
/** Mở đầu trận: đi rừng thì lộ trình đứng trước, rồi tới tướng đi rừng địch; ở đường thì cách gặp đối thủ. */
const opener = (plan, lane) => { const talk = plan.phases.find(p => p.id === 'gank').lines, own = specific(plan); return lane === 'jungle' && plan.path ? [...own.some(l => /đối đầu với/.test(l)) ? talk.filter(l => !/tránh đối đầu trong rừng/.test(l)) : talk, ...own] : own; };
/** Diễn biến ba giai đoạn: mỗi dòng có nhãn cho biết nói về việc gì. */
function timeline(plan, lane) {
  const of = id => plan.phases.find(p => p.id === id).lines, jungle = lane === 'jungle', at = Object.fromEntries(plan.map.times.map(x => [x.id, x])), rows = (tag, lines) => lines.map((text, i) => ({tag: i ? null : tag, text})), stamp = id => at[id] ? rows(`${at[id].at} · ${at[id].what}`, at[id].lines) : [], {wards, hidden} = plan.map;
  const early = [...rows(jungle ? 'Đi rừng' : 'Đi đường', opener(plan, lane)), ...stamp('crab'), ...rows('Phối hợp với rừng', jungle ? [] : of('gank')), ...rows('Hướng gank của địch', [plan.map.target].filter(Boolean)), ...rows('Cắm mắt', wards.filter(l => l !== hidden))];
  const mid = [...stamp('first'), ...rows('Lối đánh', of('mid').slice(0, 1)), ...rows('Đối phó', of('mid').slice(1)), ...rows('Tàng hình', [hidden].filter(Boolean))];
  const late = [...rows('Giao tranh', of('fight')), ...stamp('baron'), ...rows('Địch lấy Rồng hoặc Baron', [plan.map.steal]), ...stamp('elder'), ...rows('Vị trí', of('late'))];
  return [{id: 'early', title: 'Đầu trận', lines: early}, {id: 'mid', title: 'Giữa trận', lines: mid}, {id: 'late', title: 'Cuối trận', lines: late}];
}

const EDGE = x => x >= 1.2 ? 1 : x <= -1.2 ? -1 : 0;
/** Từng cặp ở đường của bạn: ai có lợi, vì sao. */
function rivals(data, draft, plan) {
  const {me, lane} = draft, bot = ['dragon', 'support'].includes(lane), at = LANES.filter(l => facing(l, lane) && draft.enemies[l]), mates = bot ? [lane === 'dragon' ? 'support' : 'dragon'].filter(l => draft.allies[l]) : [];
  const cells = (name, l) => at.map(k => { const why = versus(data, name, l, {[k]: draft.enemies[k]}).sort((a, b) => Math.abs(b.score) - Math.abs(a.score)); return {name, foe: draft.enemies[k], edge: EDGE(why.reduce((s, x) => s + x.score, 0)), why: (['suits', 'deny', 'repel', undefined].includes(why[0]?.id) && !/khắc chế/.test(why[0]?.text ?? '') ? laneReason(data, name, l, draft.enemies[k], name === me ? 'bạn' : name) : null) ?? why[0]?.text ?? null}; });
  return {lane, us: [me, ...mates.map(l => draft.allies[l])], them: at.map(l => draft.enemies[l]), grid: [[me, lane], ...mates.map(l => [draft.allies[l], l])].flatMap(([n, l]) => cells(n, l)), why: plan.lanes.find(e => facing(e.lane, lane))?.why ?? null, beat: plan.beat, lines: opener(plan, lane).slice(lane === 'jungle' && plan.path ? 1 : 0)};
}
/** Chữ viết sẵn về một tướng gồm một câu mô tả rồi một lời khuyên chung. Lab đã có lời khuyên riêng thì chỉ giữ câu mô tả. */
const about = text => text.replace(/(?<!\bDr)\. .*$/u, '.');
/** Thẻ của một tướng địch: phải làm gì trước người này, dành chiêu nào, tránh gì, mua gì. */
export function enemyCard(data, m, name) {
  const {draft, plan, loadout: b} = m, vn = vnOf(data), t = plan.threats.find(x => x.name === name), written = n => plan.ward ? null : data.duels.find(d => d[0] === draft.me && d[1] === n)?.[2] ?? null, taught = written(name), out = [], add = (tag, text) => { if (text && !out.some(x => x.text === text)) out.push({tag, text}); };
  if (t.met?.length) { const duel = t.met.find(x => /đấu tay đôi/.test(x)), [first, second] = t.met.filter(x => x !== duel); add('Cách đối phó', first ?? taught ?? duel); add('Lưu ý', second); add('Đấu tay đôi', taught ?? duel); }
  else {
    // Chiêu mà lời khuyên viết sẵn bảo giữ đã dành cho một địch nguy hiểm hơn thì lời đó chỉ dùng khi đấu tay đôi.
    const held = l => /^Giữ ([QWER]) /.exec(l ?? '')?.[1], at = plan.threats.indexOf(t), busy = held(taught) && plan.threats.some((x, i) => x !== t && held(x.tip ?? (i < at ? written(x.name) : null)) === held(taught)), first = t.tip ?? (busy ? t.plain : null) ?? taught ?? t.plain;
    add('Cách đối phó', first); if (first !== taught) add('Đấu tay đôi', taught); add('Lưu ý', t.warn);
  }
  const own = b.items.find(i => i.note?.includes(name)), swap = b.swaps.find(x => x.when.includes(name)), aim = m.targets.find(x => x.name === name);
  if (own) add('Trang bị', `${vn(own.name)} đã có trong bộ: ${own.note}.`); else if (swap) add('Trang bị', `${swap.when} Mua ${vn(swap.item)} thay ${vn(swap.out)}.`);
  if (aim) add('Giao tranh', `${aim.act}. ${aim.why}`);
  return speak({name, lane: t.lane, role: data.champions[name].role, dmg: PHYSIC[data.champions[name].dmg], rush: rushers(data, plan).includes(name), threat: t.met?.length ? about(t.text) : doable(data, draft, name, t.text), lines: out, traits: traits(data, name)});
}

/** Chiêu nào của `foe` được nhắc trong các câu này. */
const keysIn = (lines, foe) => ['P', 'Q', 'W', 'E', 'R'].filter(k => lines.some(l => l.includes(`${k} của ${foe}`) || l.includes(`${foe} dùng ${k}`) || l.includes(`${foe} đã dùng ${k}`)));
/** Câu đầu tiên về người này nói được điều mới: chưa có nguyên văn, cũng chưa có câu nào dặn về đúng chiêu đó. Tướng chưa làm tới thì dùng câu viết sẵn. */
const freshOf = (t, lines) => { if (!t.met) return t.text; const old = keysIn(lines, t.name); return t.met.find(l => !lines.includes(l) && !/ khó (đe dọa|giữ chân|bắt)/.test(l) && !keysIn([l], t.name).some(k => old.includes(k))) ?? null; };
/** Điều kiện thắng và thua của trận này, mỗi dòng một nguyên nhân khác nhau. */
function endings(plan, team, me) {
  const win = [], lose = [], add = (l, title, raw) => { const text = raw && toYou(me, raw); if (text && ![...win, ...lose].some(x => x.text === text)) l.push({title: toYou(me, title), text}); }, [pair] = team.pairs, first = plan.map.times.find(t => t.id === 'first')?.lines[0];
  add(win, 'Việc của bạn', plan.job); add(win, 'Cách thắng của đội', plan.win);
  if (pair) add(win, `${pair.who.join(' và ')}`, pair.text);
  add(win, 'Mục tiêu đầu tiên', first ?? plan.power?.text);
  if (plan.worry) add(lose, 'Rủi ro lớn nhất', `${plan.worry.problem} ${plan.worry.fix}`);
  // Hai đội cùng một cách thắng thì không ghi lại lần nữa.
  if (plan.theirs && plan.theirs.win.split(': ').at(-1) !== plan.win.split(': ').at(-1)) add(lose, 'Cách thắng của địch', toYou(me, plan.theirs.win.replace(/(?<!\p{L})địch(?!\p{L})/gu, 'đội ta').replace(/^Cả đội/, 'Cả đội địch')));
  add(lose, plan.gaps.some(g => g.text === plan.dont) ? 'Điểm yếu đội hình' : 'Lưu ý', plan.dont);
  for (const g of plan.gaps) if (lose.length < 3) add(lose, lose.at(-1)?.title === 'Điểm yếu đội hình' ? 'Điểm yếu khác' : 'Điểm yếu đội hình', g.text);
  const bad = plan.lanes.find(l => l.edge < 0);
  if (bad) add(lose, `Bất lợi ở ${LANE_VN[bad.lane]}`, bad.why);
  // Câu về đối thủ này đã nằm ở phần đi đường thì nói tới người nguy hiểm kế tiếp.
  const said = [...plan.phases.flatMap(p => p.lines), ...plan.map.times.flatMap(t => t.lines)], worst = plan.threats.find(t => freshOf(t, said));
  // Nhiệm vụ đã nêu người phải đề phòng nhất thì người khác chỉ là mối đe dọa khác.
  const other = worst && /^(?:Giữ khoảng cách với|Tránh) /.test(plan.task.title) && !`${plan.task.title} ${plan.bare}`.includes(worst.name);
  if (lose.length < 3 && worst) add(lose, `Mối đe dọa ${worst === plan.threats[0] && !other ? 'lớn nhất' : 'khác'}: ${worst.name}`, freshOf(worst, said));
  return {win: win.slice(0, 4), lose: lose.slice(0, 4)};
}

/** Lời nhắc cuối, 100 tới 140 chữ khi đã đủ hai đội: câu cần nhất đứng trước, còn chỗ mới lấy thêm câu phụ. */
function reminder(data, m) {
  const {plan, draft, team} = m, [worst] = plan.threats, of = id => plan.phases.find(p => p.id === id).lines, first = plan.map.times.find(t => t.id === 'first')?.lines ?? [], [pair] = team.pairs, head = [opener(plan, draft.lane)[0], draft.lane === 'jungle' && plan.path ? specific(plan)[0] : null].filter(Boolean), next = worst && freshOf(worst, [...head, plan.bare].filter(Boolean)), out = [], tail = s => /[.!?]$/.test(s) ? s : `${s}.`;
  const add = s => { const x = s && speak(tail(out.length ? toYou(draft.me, s) : s)); if (x && !out.some(o => o.includes(x) || x.includes(o)) && wordCount([...out, x].join(' ')) <= 138) out.push(x); };
  const at = (when, text) => text && `${when}: ${toYou(draft.me, text)}`;
  [`${draft.me}, ${draft.lane === 'jungle' ? 'đi rừng' : LANE_VN[draft.lane]}: ${plan.task.title[0].toLowerCase()}${plan.task.title.slice(1)}. ${plan.task.why ?? ''}`.trim(), at('Đầu trận', head.join(' ')), plan.worry && `${plan.worry.problem} ${plan.worry.fix}`, worst && (worst.met ? next : worst.tip ?? worst.text), at('Giao tranh', plan.bare), at(`Phút ${firstMinute(data)}`, first[0]), at('Hướng thắng', plan.win), at('Cuối trận', of('late')[0])].forEach(add);
  for (const s of [plan.theirs?.beat, plan.dont, pair?.text, plan.also, first[1], ...worst?.met ? [] : [worst?.text, worst?.warn], of('gank').at(draft.lane === 'jungle' ? -1 : 0), plan.map.target, plan.map.wards[0], plan.map.steal]) if (wordCount(out.join(' ')) < 104) add(s);
  return out.join(' ');
}

/** Câu viết từ phía đội địch, người đọc là đội ta: "địch" của họ là đội ta. */
const toThem = text => text.replace(/(?<!\p{L})địch(?!\p{L})/gu, 'đội ta').replace(/(?<!\p{L})Địch(?!\p{L})/gu, 'Đội ta');
/** Lý do chọn nêu đúng người mà kế hoạch bảo vệ, và không khen bảo vệ trước người mà thẻ dặn đồng đội phải tự giữ khoảng cách. */
function guardWhy(data, plan, me, r) {
  const main = [plan.keep, plan.roles.carry].find(n => n && n !== me && ['dps', 'burst', 'poke'].some(t => data.champions[n].tags.includes(t))) ?? r.whom, who = r.who.filter(n => !plan.threats.find(t => t.name === n)?.met?.some(l => l.includes(`phải tự giữ khoảng cách với ${n}`)));
  return who.length ? {...r, text: `Bảo vệ được ${main} trước ${join(who.slice(0, 3))}.`} : null;
}

/** Toàn bộ bước sẵn sàng. Chỉ cần có tướng của bạn; đội hình chưa đủ thì phần nào thiếu dữ kiện sẽ để trống. */
export function runMatch(data, s) {
  const me = mineOf(s);
  if (!me || !s.playerRole) return null;
  const all = seats(s), at = resolveRoles(data, s, all), of = side => all.filter(x => x.side === side && x.champion).map(x => ({name: x.champion, id: x.id, mine: x.mine, ...at[x.id]})).sort((a, b) => LANES.indexOf(a.role) - LANES.indexOf(b.role)), us = of('ally'), them = of('enemy');
  const map = l => Object.fromEntries(l.filter(x => !x.mine && x.role).map(x => [x.role, x.name])), draft = {lane: s.playerRole, me, allies: map(us), enemies: map(them), bans: banNames(s), pool: {}, plan: null, metaWeight: s.overrides.meta};
  const plan = makePlan(data, draft, {red: redSide(s)}), names = us.map(x => x.name), foes = them.map(x => x.name), vn = vnOf(data);
  const mate = draft.allies[{dragon: 'support', support: 'dragon'}[draft.lane]], team = {pairs: pairs(data, names, me, {...draft.allies, [draft.lane]: me}).filter(p => !plan.ward || !p.who.includes(me) || p.who.includes(plan.ward) || p.who.includes(mate)).filter(p => plan.kind !== 'peel' || !p.who.includes(me) || !p.text.includes(`${me} áp sát`)).map(p => ({...p, text: bond(p, me, plan)})).filter(p => p.text), foePairs: pairs(data, foes, null, draft.enemies).map(p => ({...p, text: toThem(p.text)})), clashes: clashes(data, names, foes, {...draft.allies, [draft.lane]: me}, draft.enemies)};
  // Hai người cùng đường luôn có cách nối chiêu, kể cả khi không phải cặp nổi bật trong bảng.
  const lane = mate && !team.pairs.some(p => p.who.includes(me) && p.who.includes(mate)) ? laneCombo(data, me, mate, Boolean(plan.kept)) : null;
  if (lane) team.pairs.splice(team.pairs[0]?.w > 2.5 ? 1 : 0, 0, {who: [me, mate], w: 2, text: lane});
  const comp = (l, lanes, others) => { const c = readComp(data, l, lanes, others); return {names: l, style: c.style?.name ?? null, plan: c.style?.plan ?? null, note: c.style?.note ?? null, gap: c.gaps[0]?.text ?? null, damage: damageProfile(data, l, lanes)}; };
  const m = {me, draft, slot: s.sideGuessed ? null : slotOf(s), full: us.length + them.length === 10, us, them, plan, team, wrong: wrongLane(data, me, draft.lane), loadout: loadout(data, draft), targets: targets(data, draft, plan)};
  const fight = {roles: [['Mở giao tranh', plan.roles.engage], ['Sát thương chính', plan.roles.carry], ['Bảo vệ', plan.roles.peel]].filter(r => r[1]).map(([title, name]) => ({title, name})), saves: plan.threats.filter(t => t.tip).map(t => ({name: t.name, text: t.tip}))};
  const mine = evaluate(data, view(data, s, 'full'), me), reasons = mine.reasons.map(r => r.id === 'guard' ? guardWhy(data, plan, me, r) : r).filter(Boolean);
  Object.assign(m, {
    verdict: {title: plan.task.title, why: plan.task.why, fight: plan.bare}, phases: timeline(plan, draft.lane), rivals: rivals(data, draft, plan), endings: endings(plan, team, draft.me), fight, power: plan.power,
    comps: {us: {...comp(names, {...draft.allies, [draft.lane]: me}, foes), ...names.length > 2 && {plan: plan.style, gap: plan.gaps[0]?.text ?? null}}, them: comp(foes, draft.enemies, names)}, fit: {tier: mine.tier, reasons: reasons.filter(r => !r.vague && !['main', 'open'].includes(r.kind) && Math.abs(r.score) >= 0.3).slice(0, 5)}, lanes: plan.lanes,
  });
  m.reminder = reminder(data, m);
  m.text = [`${planText(data, draft, plan)}`, `Trang bị: ${m.loadout.items.map(i => vn(i.name)).join(', ')}`, `Ngọc bổ trợ: ${m.loadout.runes.map(vn).join(', ')}`, `Phép bổ trợ: ${m.loadout.spells.map(vn).join(', ')}`].join('\n');
  // Phần tính toán dùng lại `draft` và `plan` nên hai thứ đó giữ nguyên mã chiêu; mọi thứ khác đã sẵn sàng để hiện.
  const {draft: d, plan: p, ...shown} = m;
  return {...speak(shown), text: m.text.split('\n').map(speak).join('\n'), draft: d, plan: p};
}
export const field = (data, m, focus = null) => speak(formation(data, m.draft, m.plan, focus));

/** Xem một tướng bất kỳ: trang bị, cách chơi và lý do, tính theo đội hình đang ghi. Đủ dữ kiện thì có cả nhiệm vụ của tướng đó. */
export function lookAt(data, s, name, lane = null) {
  const all = seats(s), at = resolveRoles(data, s, all), seat = all.find(x => x.champion === name), side = seat?.side ?? 'ally', pick = k => Object.fromEntries(all.filter(x => x.side === k && x.champion && x.champion !== name && at[x.id]?.role).map(x => [at[x.id].role, x.champion]));
  const role = lane ?? (seat && at[seat.id]?.role) ?? (data.builds[name]?.[s.playerRole] ? s.playerRole : lanesOf(data, name)[0]) ?? 'support', us = pick(side), them = pick(side === 'ally' ? 'enemy' : 'ally');
  delete us[role];
  const draft = {lane: role, me: name, allies: us, enemies: them, bans: [], pool: {}, plan: null}, known = Object.keys(them).length > 2, plan = known ? makePlan(data, draft) : null;
  return speak({name, lane: role, lanes: lanesOf(data, name), seat: seat?.id ?? null, side, role: data.champions[name].role, rates: rates(data, name, role), loadout: loadout(data, draft), how: howTo(data, name), task: plan?.task ?? null, threat: data.champions[name].threat, traits: traits(data, name)});
}
export {MARKS, PHYSIC};
