// Tab "Trong trận": người chơi ghi những điều đội hình không cho biết (thế trận, ai đang mạnh, ai vắng mặt, đã mua gì), Lab tính lại từ đó.
// Không ghi gì thì mọi câu giống lúc hai đội cân sức và đủ mười người.
import {has, join} from './base.js';
import {makeBuild, roomFor} from './build.js';
import {makePlan, whenFed} from './play.js';
import {fightLines} from './fight.js';
import {coreOf, rideLines, SAVES} from './tell.js';
import {targets} from './field.js';
import {baronNeed} from './map.js';
import {peakOf} from './team.js';
import {speak} from './speak.js';
import {clashPlan, leadOf} from '../../lab/clash.js';
import {saverOf, trouble} from '../../lab/fight.js';
import {role} from '../../lab/role.js';

/** Đồng đội đang mạnh mà gây sát thương từ mức này trở lên thì cả đội chuyển sang bảo vệ người đó; tướng đỡ đòn và hỗ trợ thì không. */
const CARRIES = 0.35;
const COUNT = ['không', 'một', 'hai', 'ba', 'bốn', 'năm'], names = l => join(l.slice(0, 2));

/** Thế trận của đội: nên kết thúc sớm hay kéo dài tùy đội nào mạnh hơn về cuối trận. */
function teamTalk(data, draft, plan, {team: state, foe}) {
  const us = [draft.me, ...Object.values(draft.allies)], them = Object.values(draft.enemies), late = l => l.filter(n => has(data, n, 'late')), [ours, theirs] = [late(us), late(them)];
  const peak = peakOf(data, us, them) ?? (ours.length && !theirs.length ? 'late' : theirs.length && !ours.length ? 'early' : null);
  // Tướng địch mạnh về cuối trận mà đã mạnh ngay lúc này thì chờ thêm không còn có lợi cho đội ta.
  const lean = peak === 'late' && theirs.includes(foe) ? null : peak, who = theirs.length ? names(theirs) : 'đội địch';
  const baron = plan.map.times.find(t => t.id === 'baron')?.lines[0];
  if (state === 'even') return [{tag: 'Nhịp trận', text: lean === 'early' ? `${theirs.length ? names(theirs) : 'Đội địch'} mạnh dần về cuối trận: chủ động giao tranh quanh Rồng và Sứ Giả, không kéo dài trận đấu.` : lean === 'late' ? `${ours.length ? names(ours) : 'Đội ta'} mạnh dần về cuối trận: đổi mục tiêu thay vì giao tranh cân sức, chờ đủ trang bị.` : plan.win}];
  if (state === 'ahead') return [
    {tag: 'Đội có lợi thế', text: lean === 'early' ? `Càng kéo dài ${who} càng mạnh: ép trụ và mục tiêu lớn để kết thúc sớm.` : lean === 'late' ? 'Kéo dài vẫn có lợi cho đội ta: giành chắc từng mục tiêu, không giao tranh khi thiếu người.' : 'Hai đội ngang sức khi trận đấu kéo dài: dùng lợi thế hiện tại để ép trụ và mục tiêu lớn.'},
    baron && {tag: 'Baron Nashor', text: baron},
  ];
  return [
    {tag: 'Đội bất lợi', text: lean === 'late' ? `${ours.length ? names(ours) : 'Đội ta'} mạnh về cuối trận: giữ trụ, trao đổi mục tiêu, chờ đủ trang bị mới giao tranh.` : lean === 'early' ? `Càng kéo dài ${who} càng mạnh: giao tranh quanh mục tiêu kế tiếp, khi địch tách người.` : 'Giữ trụ và dọn lính, chỉ giao tranh khi địch thiếu người hoặc tiến quá sâu.'},
    {tag: 'Địch lấy Rồng hoặc Baron', text: plan.map.steal},
  ];
}

/** Phối hợp với đồng đội đang mạnh: xem chính người đó cần gì trong giao tranh này. */
function allyTalk(data, draft, ally) {
  const [lane] = Object.entries(draft.allies).find(([, n]) => n === ally), {[lane]: _, ...rest} = draft.allies, p = data.core ? clashPlan(coreOf(data), {me: ally, lane, allies: {...rest, [draft.lane]: draft.me}, enemies: draft.enemies}) : null;
  if (!p) return [];
  const core = coreOf(data), here = [[lane, ally]], lead = leadOf(core, here), saver = saverOf(core, here), open = lead && `Để ${ally} mở giao tranh bằng ${lead.key}, cả đội vào ngay sau đó.`, save = saver && SAVES[saver.kind](saver), [catcher] = p.grabs;
  if (['guard', 'shield'].includes(p.style)) {
    const [lock] = Object.values(draft.enemies).flatMap(n => trouble(core, n, ally)).filter(x => x.group === 'lock').sort((a, b) => b.w - a.w), follow = lock && `Đánh ngay mục tiêu trúng ${lock.key} của ${ally}.`;
    return [(p.style === 'guard' ? save ?? open : open ?? save) ?? follow ?? `Chỉ giao tranh khi có ${ally} ở gần.`];
  }
  if (p.melee) return [open && p.tough ? open : p.near ? `Vào giao tranh cùng ${ally}, dồn sát thương vào tướng đứng gần nhất.` : `Vào giao tranh cùng ${ally}, dồn sát thương vào ${p.target}.`, p.wait.length && `Nguy hiểm nhất với ${ally} là ${p.wait[0].key} của ${p.wait[0].who}: buộc địch dùng chiêu này trước.`];
  const who = p.divers.slice(0, 2).map(x => x.who).join(' hoặc ');
  return [who ? `Đi cùng ${ally}, không để ${who} áp sát.` : `Địch khó áp sát ${ally}: đi cùng ${ally}, ép trụ và mục tiêu liên tục.`, catcher && !who.includes(catcher.who) && `Nguy hiểm nhất với ${ally} là ${catcher.key} của ${catcher.who}${catcher.stops ? `: đứng chắn phía trước ${ally}` : ''}.`];
}

/** Hơn hay kém người, và ai còn Trừng Phạt: lấy mục tiêu lớn, phá trụ hay lùi lại. Đủ mười người thì không nói gì. */
function chance(data, draft, away) {
  const gone = side => Object.values(draft[side]).filter(n => away.includes(n)), lost = gone('allies'), down = gone('enemies'), a = 5 - lost.length, b = 5 - down.length;
  if (a === 5 && b === 5) return null;
  if (!b) return 'Địch không còn ai: phá trụ liên tục, kết thúc trận nếu tới kịp.';
  if (a < b) return `Đội ta kém ${COUNT[b - a]} tướng: lùi về trụ, chờ ${lost.length > 2 ? 'đủ người' : `${join(lost)} trở lại`} rồi mới giao tranh.`;
  const foe = draft.enemies.jungle, theirs = !down.includes(foe), mate = draft.allies.jungle, ours = !lost.includes(mate), need = baronNeed(data, [draft.me, ...Object.values(draft.allies).filter(n => !lost.includes(n))]);
  if (a === b) {
    const worth = l => l.reduce((s, {lane, n}) => { const r = role(coreOf(data), n, lane); return s + (r ? r.harm + (r.tough + r.open + r.guard) * 0.4 : 1) * (draft.strong.includes(n) ? 1.6 : 1); }, 0), rows = side => Object.entries(draft[side]).filter(([, n]) => away.includes(n)).map(([lane, n]) => ({lane, n})).sort((x, y) => worth([y]) - worth([x])), [mine, other] = [rows('allies'), rows('enemies')], gap = worth(other) - worth(mine);
    return `Hai đội còn ${COUNT[a]} tướng${gap > 0.35 ? `, địch thiếu ${other[0].n}: có thể chủ động giao tranh.` : gap < -0.35 ? `, đội ta thiếu ${mine[0].n}: không chủ động giao tranh.` : ': chỉ giao tranh khi địch sai vị trí.'}`;
  }
  const left = `Địch chỉ còn ${COUNT[b]} tướng`;
  if (down.length < need) return `Địch thiếu ${join(down)}: lấy Rồng hoặc phá trụ, Baron cần địch mất thêm ${COUNT[need - down.length]} tướng.`;
  if (a < 3) return `${left}: phá trụ gần nhất, chưa đủ người để lấy Baron.`;
  if (!ours && theirs) return `${left} nhưng đội ta thiếu Trừng Phạt của ${mate}: phá trụ thay vì vào hang.`;
  return `${left}${theirs ? '' : ' và không có Trừng Phạt'}: lấy Baron hoặc Rồng ngay${theirs && foe ? `, đề phòng ${foe} cướp bằng Trừng Phạt` : ''}.`;
}

/** Sáu trang bị lúc này: món đã mua giữ nguyên, phần còn lại theo việc bạn đang mạnh hay yếu và tướng địch đang mạnh. `answer`: món đáp ứng tướng đó. */
function kitNow(data, draft, live, fed) {
  const b = makeBuild(data, draft, live.self === 'even' ? 'match' : live.self), item = n => data.items[n], bought = [...new Set(live.bought)].filter(n => item(n) && !item(n).start).slice(0, 6), clash = (n, l) => l.some(x => x !== n && (item(x).boots && item(n).boots || item(x).group && item(x).group === item(n).group));
  const [first] = b.items, rest = b.items.filter(i => !bought.includes(i.name) && !clash(i.name, bought)), need = fed?.item && !bought.includes(fed.item) && !clash(fed.item, bought) ? fed.item : null;
  // Món đầu và giày trận nào cũng mua, nên món đáp ứng tướng địch đứng ngay sau hai món đó.
  const early = i => i.name === first.name || item(i.name).boots;
  if (need && bought.length < 6) {
    const at = rest.findIndex(i => i.name === need), out = at < 0 ? roomFor(data, rest, need) : at;
    if (out >= 0 && !(out === 0 && rest[0].name === first.name && at < 0)) { const [old] = rest.splice(out, 1); rest.splice(rest.filter(early).length, 0, at < 0 ? {name: need, note: null} : old); }
  }
  while (bought.length + rest.length > 6) rest.splice(Math.max(rest.findLastIndex(i => !i.note && !item(i.name).boots && i.name !== need), rest.length - 1 - (item(rest.at(-1).name).boots ? 1 : 0)) , 1);
  const mark = ({name}) => ({name, tag: item(name).boots ? 'Giày' : item(name).group === 'quest' ? 'Nhiệm vụ' : null}), items = [...bought.map(name => ({...mark({name}), owned: true})), ...rest.map(i => ({...mark(i), owned: false}))], next = rest[0] ?? null, answer = need && rest.some(i => i.name === need) ? need : null, said = next && (next.name === answer ? fed.why : next.note ? `${next.note[0].toUpperCase()}${next.note.slice(1)}.` : null);
  const trades = next ? [] : [need && {item: need, when: fed.why}, ...b.swaps].filter((x, i, l) => x && !bought.includes(x.item) && l.findIndex(y => y && y.item === x.item) === i).map(x => ({item: x.item, out: bought[roomFor(data, bought.map(name => ({name, note: b.items.find(i => i.name === name)?.note ?? null})), x.item)], when: x.when})).filter(x => x.out).slice(0, 3);
  return {items, answer, next: next && {name: next.name, why: said}, why: live.self === 'even' ? null : b.why, trades};
}

/** Mọi thứ của tab "Trong trận". `m` là kết quả của `runMatch`. */
export function runLive(data, m, live) {
  const {draft} = m, carries = live.ally && role(coreOf(data), live.ally, Object.keys(draft.allies).find(l => draft.allies[l] === live.ally))?.harm >= CARRIES, strong = [live.foe, carries && live.ally].filter(Boolean), at = {...draft, strong}, plan = strong.length ? makePlan(data, at) : m.plan, advice = [], add = (tag, about, lines) => lines.filter(Boolean).forEach((text, i) => { if (!advice.some(x => x.text === text)) advice.push({tag: i ? null : tag, about, text}); });
  const fed = live.foe ? whenFed(data, at, plan, live.foe) : null;
  if (m.them.length || live.team !== 'even') teamTalk(data, draft, plan, live).filter(Boolean).forEach(x => add(x.tag, null, [x.text]));
  if (live.self !== 'even') add(live.self === 'ahead' ? 'Bạn đang mạnh' : 'Bạn đang yếu', null, [plan.states[live.self]]);
  if (fed) add(`${live.foe} đang mạnh`, live.foe, fed.lines);
  if (live.ally) add(`${live.ally} đang mạnh`, live.ally, allyTalk(data, draft, live.ally));
  const here = side => Object.fromEntries(Object.entries(draft[side]).filter(([, n]) => !live.away.includes(n))), now = {...at, allies: here('allies'), enemies: here('enemies'), live: true}, foes = Object.keys(now.enemies).length, verdict = m.them.length ? chance(data, at, live.away) : null;
  const scene = foes ? live.away.length ? makePlan(data, now) : plan : null, lab = foes ? fightLines(data, now) ?? rideLines(data, now) : null;
  const clash = !m.them.length ? null : {verdict, title: scene && scene.kind !== 'split' ? scene.task.title : null, lines: (foes ? lab?.lines ?? [scene.bare] : []).filter(t => !advice.some(x => x.text === t)), targets: foes ? targets(data, now, scene).slice(0, 3) : []};
  return speak({advice, clash, kit: kitNow(data, at, live, fed)});
}
