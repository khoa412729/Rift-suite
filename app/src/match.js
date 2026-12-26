// Bước sẵn sàng: ghép kết luận của Lab, kế hoạch và trang bị thành từng khối của màn hình. Không tự nghĩ thêm lời khuyên.
import {LANES, LANE_VN, facing, join, lanesOf, wordCount} from './base.js';
import {versus} from './pick.js';
import {makeBuild, roomFor, cureFor} from './build.js';
import {makePlan, whenFed, howTo, planText, specific} from './play.js';
import {readComp} from './team.js';
import {STAGES as MARKS, laneCombo, traits} from './lab.js';
import {rates, seats, resolveRoles, view, evaluate, pairs, clashes, damageProfile, wrongLane} from './advise.js';
import {formation, rushers, targets} from './field.js';
import {banNames, mineOf, redSide, slotOf} from './state.js';
import {speak} from './speak.js';

const vnOf = data => n => data.items[n]?.vn ?? data.runes[n]?.vn ?? data.spells[n] ?? n;
const PHYSIC = {ad: 'Vật lý', ap: 'Phép', mix: 'Hỗn hợp'};

/** Trang bị của một trận theo thế trận `mode`, kèm nhãn từng món và lý do của mỗi thay đổi so với bộ mặc định. */
export function loadout(data, draft, mode = 'match') {
  const b = makeBuild(data, draft, mode), vn = vnOf(data), alt = b.hasAlt ? makeBuild(data, draft, b.useAlt ? 'base' : 'alt') : null, names = b.items.map(i => i.name);
  return {
    mode, type: b.type, start: b.start, runes: b.runes, spells: b.spells, skill: [...b.skill], levels: b.levels, why: b.why, own: b.own,
    items: b.items.map(i => ({...i, tag: data.items[i.name].boots ? 'Giày' : data.items[i.name].group === 'quest' ? 'Nhiệm vụ' : null})),
    notes: [...b.items.filter(i => i.note).map(i => ({thing: i.name, text: `${vn(i.name)}: ${i.note}.`})), ...Object.entries(b.notes).map(([n, why]) => ({thing: n, text: `${vn(n)}: ${why}.`}))],
    swaps: b.swaps.filter(x => !names.includes(x.item)), alt: alt && alt.items.some(i => !names.includes(i.name)) ? {items: alt.items.map(i => i.name), why: alt.why} : null,
  };
}
/** Món nào vào, món nào ra giữa hai bộ. */
export const diff = (a, b) => { const x = a.items.map(i => i.name), y = b.items.map(i => i.name); return {into: y.filter(n => !x.includes(n)), out: x.filter(n => !y.includes(n)), sooner: y.filter((n, i) => x.indexOf(n) > i)}; };

/** Mở đầu trận: đi rừng thì lộ trình đứng trước, rồi tới tướng đi rừng địch; ở đường thì cách gặp đối thủ. */
const opener = (plan, lane) => { const talk = plan.phases.find(p => p.id === 'gank').lines, own = specific(plan); return lane === 'jungle' && plan.path ? [...own.some(l => /đối đầu với/.test(l)) ? talk.filter(l => !/tránh đối đầu trong rừng/.test(l)) : talk, ...own] : own; };
/** Diễn biến ba giai đoạn: mỗi dòng có nhãn cho biết nói về việc gì. */
function timeline(plan, lane) {
  const of = id => plan.phases.find(p => p.id === id).lines, jungle = lane === 'jungle', at = Object.fromEntries(plan.map.times.map(x => [x.id, x])), rows = (tag, lines) => lines.map((text, i) => ({tag: i ? null : tag, text})), stamp = id => at[id] ? rows(`${at[id].at} · ${at[id].what}`, at[id].lines) : [], [ward, hidden] = plan.map.wards;
  const early = [...rows(jungle ? 'Đi rừng' : 'Đi đường', opener(plan, lane)), ...stamp('crab'), ...rows('Phối hợp với rừng', jungle ? [] : of('gank')), ...rows('Hướng gank của địch', [plan.map.target].filter(Boolean)), ...rows('Cắm mắt', [ward].filter(Boolean))];
  const mid = [...stamp('first'), ...rows('Lối đánh', of('mid').slice(0, 1)), ...rows('Đối phó', of('mid').slice(1)), ...rows('Tàng hình', [hidden].filter(Boolean))];
  const late = [...rows('Giao tranh', of('fight')), ...stamp('baron'), ...rows('Địch lấy Rồng hoặc Baron', [plan.map.steal]), ...stamp('elder'), ...rows('Vị trí', of('late'))];
  return [{id: 'early', title: 'Đầu trận', lines: early}, {id: 'mid', title: 'Giữa trận', lines: mid}, {id: 'late', title: 'Cuối trận', lines: late}];
}

const EDGE = x => x >= 1.2 ? 1 : x <= -1.2 ? -1 : 0;
/** Từng cặp ở đường của bạn: ai có lợi, vì sao. */
function rivals(data, draft, plan) {
  const {me, lane} = draft, bot = ['dragon', 'support'].includes(lane), at = LANES.filter(l => facing(l, lane) && draft.enemies[l]), mates = bot ? [lane === 'dragon' ? 'support' : 'dragon'].filter(l => draft.allies[l]) : [];
  const cells = (name, l) => at.map(k => { const why = versus(data, name, l, {[k]: draft.enemies[k]}).sort((a, b) => Math.abs(b.score) - Math.abs(a.score)); return {name, foe: draft.enemies[k], edge: EDGE(why.reduce((s, x) => s + x.score, 0)), why: why[0]?.text ?? null}; });
  return {lane, us: [me, ...mates.map(l => draft.allies[l])], them: at.map(l => draft.enemies[l]), grid: [[me, lane], ...mates.map(l => [draft.allies[l], l])].flatMap(([n, l]) => cells(n, l)), why: plan.lanes.find(e => facing(e.lane, lane))?.why ?? null, beat: plan.beat, lines: opener(plan, lane).slice(lane === 'jungle' && plan.path ? 1 : 0)};
}
/** Thẻ của một tướng địch: phải làm gì trước người này, dành chiêu nào, tránh gì, mua gì. */
export function enemyCard(data, m, name) {
  const {draft, plan, loadout: b} = m, vn = vnOf(data), t = plan.threats.find(x => x.name === name), taught = data.duels.find(d => d[0] === draft.me && d[1] === name)?.[2], out = [], add = (tag, text) => { if (text && !out.some(x => x.text === text)) out.push({tag, text}); };
  add('Cách đối phó', t.tip ?? taught ?? t.plain);
  if (t.tip) add('Đấu tay đôi', taught);
  add('Lưu ý', t.warn);
  const own = b.items.find(i => i.note?.includes(name)), swap = b.swaps.find(x => x.when.includes(name)), aim = m.targets.find(x => x.name === name);
  if (own) add('Trang bị', `${vn(own.name)} đã có trong bộ: ${own.note}.`); else if (swap) add('Trang bị', `${swap.when} Mua ${vn(swap.item)} thay ${vn(swap.out)}.`);
  if (aim) add('Giao tranh', `${aim.act}. ${aim.why}`);
  return speak({name, lane: t.lane, role: data.champions[name].role, dmg: PHYSIC[data.champions[name].dmg], rush: rushers(data, plan).includes(name), threat: t.text, lines: out, traits: traits(data, name)});
}

/** Điều kiện thắng và thua của trận này, mỗi dòng một nguyên nhân khác nhau. */
function endings(plan, team) {
  const win = [], lose = [], add = (l, title, text) => { if (text && ![...win, ...lose].some(x => x.text === text)) l.push({title, text}); }, [pair] = team.pairs, first = plan.map.times.find(t => t.id === 'first')?.lines[0];
  add(win, 'Việc của bạn', plan.job); add(win, 'Cách thắng của đội', plan.win);
  if (pair) add(win, `${pair.who.join(' và ')}`, pair.text);
  add(win, 'Mục tiêu đầu tiên', first ?? plan.power?.text);
  if (plan.worry) add(lose, 'Rủi ro lớn nhất', `${plan.worry.problem} ${plan.worry.fix}`);
  if (plan.theirs) add(lose, 'Cách thắng của địch', plan.theirs.win.replace(/^Cả đội(?! địch)/, 'Cả đội địch'));
  add(lose, plan.gaps.some(g => g.text === plan.dont) ? 'Điểm yếu đội hình' : 'Lưu ý', plan.dont);
  for (const g of plan.gaps) if (lose.length < 3) add(lose, lose.at(-1)?.title === 'Điểm yếu đội hình' ? 'Điểm yếu khác' : 'Điểm yếu đội hình', g.text);
  const bad = plan.lanes.find(l => l.edge < 0);
  if (bad) add(lose, `Bất lợi ở ${LANE_VN[bad.lane]}`, bad.why);
  if (lose.length < 3 && plan.threats[0]) add(lose, `Mối đe dọa lớn nhất: ${plan.threats[0].name}`, plan.threats[0].text);
  return {win: win.slice(0, 4), lose: lose.slice(0, 4)};
}

/** Lời nhắc cuối, 100 tới 140 chữ khi đã đủ hai đội: câu cần nhất đứng trước, còn chỗ mới lấy thêm câu phụ. */
function reminder(m) {
  const {plan, draft, team} = m, [worst] = plan.threats, of = id => plan.phases.find(p => p.id === id).lines, first = plan.map.times.find(t => t.id === 'first')?.lines ?? [], [pair] = team.pairs, out = [], tail = s => /[.!?]$/.test(s) ? s : `${s}.`;
  const add = s => { const x = s && speak(tail(s)); if (x && !out.some(o => o.includes(x) || x.includes(o)) && wordCount([...out, x].join(' ')) <= 138) out.push(x); };
  const at = (when, text) => text && `${when}: ${text}`;
  [`${draft.me}, ${LANE_VN[draft.lane]}: ${plan.task.title[0].toLowerCase()}${plan.task.title.slice(1)}. ${plan.task.why ?? ''}`.trim(), at('Đầu trận', [opener(plan, draft.lane)[0], draft.lane === 'jungle' && plan.path ? specific(plan)[0] : null].filter(Boolean).join(' ')), plan.worry && `${plan.worry.problem} ${plan.worry.fix}`, worst && (worst.tip ?? worst.text), at('Giao tranh', plan.bare), at('Phút 6', first[0]), at('Hướng thắng', plan.win), at('Cuối trận', of('late')[0])].forEach(add);
  for (const s of [plan.theirs?.beat, plan.dont, pair?.text, plan.also, first[1], worst?.text, worst?.warn, of('gank').at(draft.lane === 'jungle' ? -1 : 0), plan.map.target, plan.map.wards[0], plan.map.steal]) if (wordCount(out.join(' ')) < 104) add(s);
  return out.join(' ');
}

/** Toàn bộ bước sẵn sàng. Chỉ cần có tướng của bạn; đội hình chưa đủ thì phần nào thiếu dữ kiện sẽ để trống. */
export function runMatch(data, s) {
  const me = mineOf(s);
  if (!me) return null;
  const all = seats(s), at = resolveRoles(data, s, all), of = side => all.filter(x => x.side === side && x.champion).map(x => ({name: x.champion, id: x.id, mine: x.mine, ...at[x.id]})).sort((a, b) => LANES.indexOf(a.role) - LANES.indexOf(b.role)), us = of('ally'), them = of('enemy');
  const map = l => Object.fromEntries(l.filter(x => !x.mine && x.role).map(x => [x.role, x.name])), draft = {lane: s.playerRole, me, allies: map(us), enemies: map(them), bans: banNames(s), pool: {}, plan: null, metaWeight: s.overrides.meta};
  const plan = makePlan(data, draft, {red: redSide(s)}), names = us.map(x => x.name), foes = them.map(x => x.name), vn = vnOf(data);
  const mate = draft.allies[{dragon: 'support', support: 'dragon'}[draft.lane]], team = {pairs: pairs(data, names, me).filter(p => !plan.ward || !p.who.includes(me) || p.who.includes(plan.ward) || p.who.includes(mate)), foePairs: pairs(data, foes), clashes: clashes(data, names, foes)};
  // Hai người cùng đường luôn có cách nối chiêu, kể cả khi không phải cặp nổi bật trong bảng.
  const lane = mate && !team.pairs.some(p => p.who.includes(me) && p.who.includes(mate)) ? laneCombo(data, me, mate) : null;
  if (lane) team.pairs.splice(team.pairs[0]?.w > 2.5 ? 1 : 0, 0, {who: [me, mate], w: 2, text: lane});
  const comp = (l, lanes, others) => { const c = readComp(data, l, lanes, others); return {names: l, style: c.style?.name ?? null, plan: c.style?.plan ?? null, note: c.style?.note ?? null, gap: c.gaps[0]?.text ?? null, damage: damageProfile(data, l)}; };
  const m = {me, draft, slot: slotOf(s), full: us.length + them.length === 10, us, them, plan, team, wrong: wrongLane(data, me, draft.lane), loadout: loadout(data, draft), targets: targets(data, draft, plan)};
  const fight = {roles: [['Mở giao tranh', plan.roles.engage], ['Sát thương chính', plan.roles.carry], ['Bảo vệ', plan.roles.peel]].filter(r => r[1]).map(([title, name]) => ({title, name})), saves: plan.threats.filter(t => t.tip).map(t => ({name: t.name, text: t.tip}))};
  const mine = evaluate(data, view(data, s, 'full'), me);
  Object.assign(m, {
    verdict: {title: plan.task.title, why: plan.task.why, fight: plan.bare}, phases: timeline(plan, draft.lane), rivals: rivals(data, draft, plan), endings: endings(plan, team), fight, power: plan.power,
    comps: {us: comp(names, {...draft.allies, [draft.lane]: me}, foes), them: comp(foes, draft.enemies, names)}, fit: {tier: mine.tier, reasons: mine.reasons.filter(r => !['main', 'open'].includes(r.kind) && Math.abs(r.score) >= 0.3).slice(0, 5)}, lanes: plan.lanes,
  });
  m.reminder = reminder(m);
  m.text = [`${planText(data, draft, plan)}`, `Trang bị: ${m.loadout.items.map(i => vn(i.name)).join(', ')}`, `Ngọc bổ trợ: ${m.loadout.runes.map(vn).join(', ')}`, `Phép bổ trợ: ${m.loadout.spells.map(vn).join(', ')}`].join('\n');
  // Phần tính toán dùng lại `draft` và `plan` nên hai thứ đó giữ nguyên mã chiêu; mọi thứ khác đã sẵn sàng để hiện.
  const {draft: d, plan: p, ...shown} = m;
  return {...speak(shown), text: m.text.split('\n').map(speak).join('\n'), draft: d, plan: p};
}
export const field = (data, m, focus = null) => speak(formation(data, m.draft, m.plan, focus));

// ---- Thử tình huống: mọi thứ ở đây là giả định, không ghi vào trận.
export const LENS = {state: 'even', fed: null, alt: false, armor: false, heal: false, pressure: null};
export const lensOn = l => Object.keys(LENS).some(k => l[k] !== LENS[k]);
/** Những thay đổi đáng hỏi trong trận này. Điều đội hình địch đã có sẵn thì trang bị đã tính rồi; điều không làm đổi trang bị thì hỏi cũng bằng thừa. */
export function lensChoices(data, m) {
  const foes = Object.entries(m.draft.enemies), count = (...t) => foes.filter(([, n]) => t.some(x => data.champions[n].tags.includes(x))).length, {ad = 0, ap = 0} = m.comps.them.damage ?? {}, moves = c => sandbox(data, m, {...LENS, ...c}).diff.into.length > 0;
  const more = [count('front') < 3 && moves({armor: true}) && {id: 'armor', name: 'Địch mua thêm giáp và kháng phép'}, count('heal', 'bigHeal') < 3 && moves({heal: true}) && {id: 'heal', name: 'Địch hồi máu nhiều hơn dự kiến'}, m.loadout.alt && {id: 'alt', name: 'Lối lên trang bị khác'}].filter(Boolean);
  const [left, right] = [ad < 70 && moves({pressure: 'ad'}) && {id: 'ad', name: 'Dồn vật lý'}, ap < 70 && moves({pressure: 'ap'}) && {id: 'ap', name: 'Dồn phép'}];
  return {more, damage: left || right ? [left, {id: null, name: 'Theo đội hình'}, right].filter(Boolean) : []};
}
const CUTS = ['Thornmail', 'Morellonomicon', 'Mortal Reminder', 'Chempunk Chainsword'], PIERCE = ['Black Cleaver', "Lord Dominik's Regard", "Serylda's Grudge", 'Void Staff', "Liandry's Torment"];
export function sandbox(data, m, lens) {
  const {draft, plan} = m, vn = vnOf(data), out = [], add = (tag, text) => text && out.push({tag, text}), gives = (n, x) => data.items[n].gives.includes(x) && !data.items[n].boots;
  const base = loadout(data, draft, lens.alt && m.loadout.alt ? makeBuild(data, draft).useAlt ? 'base' : 'alt' : lens.state === 'even' ? 'match' : lens.state), fed = Object.values(draft.enemies).includes(lens.fed) ? whenFed(data, draft, plan, lens.fed) : null;
  let items = base.items;
  const told = new Set(), had = n => base.items.some(i => i.name === n), own = n => n === fed?.item, asks = [
    lens.armor && {tag: 'Địch tăng chống chịu', want: n => PIERCE.includes(n) || ['armorPen', 'magicPen'].includes(data.items[n].group), why: 'front', none: 'Kiểu trang bị này không có món xuyên chống chịu phù hợp: ưu tiên hạ mục tiêu mỏng.'},
    lens.heal && {tag: 'Địch hồi máu nhiều', want: n => CUTS.includes(n), why: 'heal', none: 'Kiểu trang bị này không có món giảm hồi máu phù hợp: để đồng đội mua.'},
    lens.pressure === 'ad' && {tag: 'Địch dồn sát thương vật lý', want: n => gives(n, 'armor'), why: 'ad', none: 'Kiểu trang bị này không có món giáp phù hợp: đứng xa hơn và đi cùng đồng đội.'},
    lens.pressure === 'ap' && {tag: 'Địch dồn sát thương phép', want: n => gives(n, 'mr'), why: 'ap', none: 'Kiểu trang bị này không có món kháng phép phù hợp: đứng xa hơn và đi cùng đồng đội.'},
    fed?.item && {fed: true, want: own},
  ].filter(Boolean), met = asks.filter(x => items.some(i => x.want(i.name)));
  // Món đang đáp ứng một tình huống chỉ bị thay khi món mới đáp ứng luôn tình huống đó.
  for (const x of asks.filter(x => !met.includes(x))) for (const name of [...base.swaps.map(y => y.item), x.fed ? fed.item : cureFor(data, base.type, x.why)].filter(n => n && x.want(n))) {
    const put = k => items.map((i, at) => at === k ? {name, note: null, tag: null} : i), k = roomFor(data, items, name, k => met.every(y => put(k).some(i => y.want(i.name))));
    if (k < 0) continue;
    items = put(k); met.push(x);
    break;
  }
  /** Nói theo bộ cuối cùng, sau khi mọi tình huống đã được xét. */
  const said = want => {
    const good = items.filter(i => want(i.name)), {name} = good.find(i => had(i.name)) ?? good[0], first = !told.has(name);
    told.add(name);
    return had(name) ? `${vn(name)} đã có trong bộ, giữ nguyên.` : first ? `Mua ${vn(name)} thay ${vn(base.items[items.findIndex(i => i.name === name)].name)}.` : `${vn(name)} cũng đáp ứng.`;
  };
  if (lens.state !== 'even') add(lens.state === 'ahead' ? 'Khi có lợi thế' : 'Khi bất lợi', plan.states[lens.state]);
  if (lens.alt) add('Lối lên trang bị khác', m.loadout.alt ? m.loadout.alt.why ?? 'Bộ trang bị thứ hai của tướng này.' : `${m.me} chỉ có một lối lên trang bị ở vị trí này.`);
  for (const x of asks.filter(x => !x.fed)) add(x.tag, met.includes(x) ? said(x.want) : x.none);
  fed?.lines.forEach((text, i) => add(i ? null : `${lens.fed} đang vượt trội`, text));
  const ready = met.some(x => x.fed);
  if (ready) add('Trang bị', `${fed.why} ${said(own)}`);
  const b = {...base, items, swaps: base.swaps.filter(x => !items.some(i => i.name === x.item) && items.some(i => i.name === x.out))};
  // Món đầu và giày trận nào cũng giữ, nên danh sách mua tiếp bắt đầu từ món sau đó.
  const rest = items.map(i => i.name).filter(n => !data.items[n].boots && data.items[n].group !== 'quest').slice(1), buys = fed && lens.state !== 'even' ? [...new Set([...ready ? [fed.item] : [], ...rest])].slice(0, 2) : null;
  return speak({lines: out, loadout: b, diff: diff(m.loadout, b), buys: buys?.map(vn) ?? null});
}

/** Xem một tướng bất kỳ: trang bị, cách chơi và lý do, tính theo đội hình đang ghi. Đủ dữ kiện thì có cả nhiệm vụ của tướng đó. */
export function lookAt(data, s, name, lane = null) {
  const all = seats(s), at = resolveRoles(data, s, all), seat = all.find(x => x.champion === name), side = seat?.side ?? 'ally', pick = k => Object.fromEntries(all.filter(x => x.side === k && x.champion && x.champion !== name && at[x.id]?.role).map(x => [at[x.id].role, x.champion]));
  const role = lane ?? (seat && at[seat.id]?.role) ?? (data.builds[name]?.[s.playerRole] ? s.playerRole : lanesOf(data, name)[0]) ?? 'support', us = pick(side), them = pick(side === 'ally' ? 'enemy' : 'ally');
  delete us[role];
  const draft = {lane: role, me: name, allies: us, enemies: them, bans: [], pool: {}, plan: null}, known = Object.keys(them).length > 2, plan = known ? makePlan(data, draft) : null;
  return speak({name, lane: role, lanes: lanesOf(data, name), seat: seat?.id ?? null, side, role: data.champions[name].role, rates: rates(data, name, role), loadout: loadout(data, draft), how: howTo(data, name), task: plan?.task ?? null, threat: data.champions[name].threat, traits: traits(data, name)});
}
export {MARKS, PHYSIC};
