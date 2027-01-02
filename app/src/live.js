// Tab "Trong trận": người chơi ghi những điều đội hình không cho biết (thế trận, ai đang mạnh, ai vắng mặt, đã mua gì), Lab tính lại từ đó.
// Không ghi gì thì mọi câu giống lúc hai đội cân sức và đủ mười người.
import {has, join, namesFor, toYou} from './base.js';
import {answerTo, makeBuild, roomFor} from './build.js';
import {makePlan, whenFed} from './play.js';
import {fightLines} from './fight.js';
import {coreOf, earlyPart, rideLines, SAVES} from './tell.js';
import {upgradeOf} from '../../lab/shop.js';
import {recordedItems} from './shop.js';
import {heldLine, leaveLines, takeLines} from './now.js';
import {rushes, targets} from './field.js';
import {numbersPlan, dragonCall} from '../../lab/now.js';
import {dragonTalk, stamp} from './map.js';
import {peakOf} from './team.js';
import {speak} from './speak.js';
import {clashPlan, leadOf} from '../../lab/clash.js';
import {isFrontline, offers, saverOf, trouble} from '../../lab/fight.js';
import {attaches} from '../../lab/aid.js';
import {role} from '../../lab/role.js';

/** Đồng đội đang mạnh mà gây sát thương từ mức này trở lên thì cả đội chuyển sang bảo vệ người đó; tướng đỡ đòn và hỗ trợ thì không. */
const CARRIES = 0.35;
const COUNT = ['không', 'một', 'hai', 'ba', 'bốn', 'năm'];

/** Thế trận của đội: nên kết thúc sớm hay kéo dài tùy đội nào mạnh hơn về cuối trận.
 *  `moment` là kế hoạch với những người đang có mặt; phần quân số đã nói về Baron (`counted`) hoặc đã bảo rút, bảo lấy mục tiêu (`settled`) thì không nói lại. */
function teamTalk(data, draft, plan, {team: state, self, foe}, moment, counted, settled) {
  const names = namesFor(draft.me), us = [draft.me, ...Object.values(draft.allies)], them = Object.values(draft.enemies), late = l => l.filter(n => has(data, n, 'late')), [ours, theirs] = [late(us), late(them)];
  // Kế hoạch đã là kết thúc sớm thì một đồng đội mạnh về cuối trận chưa đủ để đổi thành chờ đợi.
  const peak = peakOf(data, us, them) ?? (/kết thúc sớm/.test(plan.win) ? null : ours.length && !theirs.length ? 'late' : theirs.length && !ours.length ? 'early' : null);
  // Tướng địch mạnh về cuối trận mà đã mạnh ngay lúc này thì chờ thêm không còn có lợi cho đội ta.
  const lean = peak === 'late' && theirs.includes(foe) ? null : peak, who = theirs.length ? names(theirs) : 'đội địch';
  const baron = counted ? null : moment.map.times.find(t => t.id === 'baron')?.lines[0];
  if (state === 'even') return [{tag: 'Nhịp trận', text: lean === 'early' ? `${theirs.length ? names(theirs) : 'Đội địch'} mạnh dần về cuối trận: chủ động giao tranh quanh Rồng và Sứ Giả, không kéo dài trận đấu.` : lean === 'late' ? `${ours.length ? names(ours) : 'Đội ta'} mạnh dần về cuối trận: ${self === 'ahead' ? 'tận dụng lúc bạn đang mạnh để lấy mục tiêu, không giao tranh khi thiếu người' : 'đổi mục tiêu thay vì giao tranh cân sức, chờ đủ trang bị'}.` : self === 'ahead' && /chờ đủ trang bị/.test(plan.win) ? 'Tận dụng lúc bạn đang mạnh để lấy mục tiêu, không giao tranh khi thiếu người.' : plan.win}];
  if (state === 'ahead') return [
    {tag: 'Đội có lợi thế', text: lean === 'early' ? `Càng kéo dài ${who} càng mạnh: ép trụ và mục tiêu lớn để kết thúc sớm.` : lean === 'late' ? 'Kéo dài vẫn có lợi cho đội ta: giành chắc từng mục tiêu, không giao tranh khi thiếu người.' : 'Hai đội ngang sức khi trận đấu kéo dài: dùng lợi thế hiện tại để ép trụ và mục tiêu lớn.'},
    baron && {tag: 'Baron Nashor', text: baron},
  ];
  return [
    {tag: 'Đội bất lợi', text: lean === 'late' ? `${ours.length ? names(ours) : 'Đội ta'} mạnh về cuối trận: giữ trụ, trao đổi mục tiêu, ${self === 'ahead' ? 'chỉ giao tranh khi có bạn' : 'chờ đủ trang bị mới giao tranh'}.` : lean === 'early' ? `Càng kéo dài ${who} càng mạnh: giao tranh quanh mục tiêu kế tiếp, khi địch tách người.` : 'Giữ trụ và dọn lính, chỉ giao tranh khi địch thiếu người hoặc tiến quá sâu.'},
    !settled && {tag: 'Địch lấy Rồng hoặc Baron', text: moment.map.steal},
  ];
}

/** Tướng bám vào đồng đội: người đang mạnh có phải là người nên bám lúc này không. */
function rideTalk(data, now, ally, gone, leave) {
  const p = rideLines(data, now), usual = rideLines(data, {...now, strong: []})?.host;
  if (gone) return [p ? `Tạm bám ${p.host}, chuyển sang ${ally} ngay khi ${ally} trở lại.` : `Bám ${ally} ngay khi ${ally} trở lại.`];
  if (!p) return [];
  if (p.host !== ally) return [`${ally} gây ít sát thương hơn: vẫn bám ${p.host}${leave ? '' : `, vào giao tranh ngay sau ${ally}`}.`];
  return [usual === ally ? `Bám ${ally} liên tục, dành mọi chiêu cho ${ally}.` : `Bám ${ally} thay cho ${usual}: giúp người đang mạnh nhất có lợi hơn.`];
}
/** Phối hợp với đồng đội đang mạnh: xem chính người đó cần gì trong giao tranh này, và mình làm được việc nào trong số đó. */
function allyTalk(data, draft, ally, prey) {
  const [lane] = Object.entries(draft.allies).find(([, n]) => n === ally), {[lane]: _, ...rest} = draft.allies, p = data.core ? clashPlan(coreOf(data), {me: ally, lane, allies: {...rest, [draft.lane]: draft.me}, enemies: draft.enemies}) : null;
  if (!p) return [];
  const core = coreOf(data), here = [[lane, ally]], lead = leadOf(core, here), saver = saverOf(core, here, draft.lane), open = lead && `Để ${ally} mở giao tranh bằng ${lead.key}, cả đội vào ngay sau đó.`, save = saver && SAVES[saver.kind](saver), [catcher] = p.grabs;
  if (['guard', 'shield'].includes(p.style)) {
    const [lock] = Object.values(draft.enemies).flatMap(n => trouble(core, n, ally, lane)).filter(x => x.group === 'lock').sort((a, b) => b.w - a.w), follow = lock && (['stasis', 'banish'].includes(lock.kind) ? `Dồn sát thương ngay khi địch hết ${lock.kind === 'stasis' ? 'ngưng đọng' : 'bị tách khỏi giao tranh'} do ${lock.key} của ${ally}.` : `Đánh ngay mục tiêu trúng ${lock.key} của ${ally}.`);
    return [(p.style === 'guard' ? save ?? open : open ?? save) ?? follow ?? (attaches(core, ally) ? `Chỉ giao tranh khi ${ally} đang bám bạn.` : `Chỉ giao tranh khi có ${ally} ở gần.`)];
  }
  if (p.melee) return [open && p.tough ? open : p.near ? `Vào giao tranh cùng ${ally}, dồn sát thương vào tướng đứng gần nhất.` : `Vào giao tranh cùng ${ally}, dồn sát thương vào ${p.target}.`, p.wait.length && `Nguy hiểm nhất với ${ally} là ${p.wait[0].key} của ${p.wait[0].who}: buộc địch dùng chiêu này trước.`];
  // Không có khống chế thì cách duy nhất giữ kẻ áp sát lại là hạ người đó.
  const [first, second] = p.divers.length ? p.divers.map(x => x.who) : p.comers, who = [first, second].filter(Boolean).join(' hoặc '), holds = offers(core, draft.me).lock, shield = isFrontline(core, draft.me, draft.lane);
  // Bảng mục tiêu và câu này cùng một kết luận: còn ai lao vào hay bắt được từ xa thì không nói là khó áp sát.
  return [!first ? catcher ? `Đi cùng ${ally}, đề phòng ${catcher.key} của ${catcher.who}.` : Object.values(draft.enemies).some(n => rushes(data, n)) ? `Đi cùng ${ally}, ép trụ và mục tiêu liên tục.` : `Địch khó áp sát ${ally}: đi cùng ${ally}, ép trụ và mục tiêu liên tục.` : holds ? `Đi cùng ${ally}, không để ${who} áp sát.` : first === prey || !prey ? `Đi cùng ${ally}, hạ ${first} ngay khi ${first} áp sát ${ally}.` : `Hạ ${first} trước nếu ${first} áp sát ${ally}, sau đó mới tới ${prey}.`,
    shield && first && catcher?.stops && !who.includes(catcher.who) && `Nguy hiểm nhất với ${ally} là ${catcher.key} của ${catcher.who}: đứng chắn phía trước ${ally}.`];
}

/** Diễn đạt đúng nguyên nhân Lab chọn giao tranh, lùi hoặc lấy mục tiêu. */
function situation({a, b, reason, mode, who, lost, down, mate, foe, smite, need}) {
  const left = `Địch chỉ còn ${COUNT[b]} tướng`, no = smite ? '' : ' và không có Trừng Phạt';
  switch (reason) {
    case 'full': return null;
    case 'clear': return 'Địch không còn ai: phá trụ liên tục, kết thúc trận nếu tới kịp.';
    case 'less': return `Đội ta kém ${COUNT[b - a]} tướng: lùi về trụ, chờ ${lost.length > 2 ? 'đủ người' : `${join(lost)} trở lại`} rồi mới giao tranh.`;
    case 'solo': return 'Mỗi bên chỉ còn một người: giữ trụ, không chủ động giao tranh khi chưa rõ lợi thế.';
    case 'equal': return `Hai đội còn ${COUNT[a]} tướng${mode === 'fight' ? `, địch thiếu ${who}: có thể chủ động giao tranh.` : mode === 'wait' ? `, đội ta thiếu ${who}: không chủ động giao tranh.` : ': chỉ giao tranh khi địch sai vị trí.'}`;
    case 'unknown': return 'Chưa rõ bên nào còn Trừng Phạt: ưu tiên phá trụ nếu có lính.';
    case 'missing': return 'Đang hơn người nhưng chưa rõ sức đánh hai đội. Ưu tiên phá trụ nếu có lính.';
    case 'noSmite': return `${left} nhưng đội ta thiếu Trừng Phạt của ${mate}: phá trụ thay vì vào hang.`;
    case 'few': return `${left}: phá trụ gần nhất, chưa đủ người để lấy Baron.`;
    case 'dragon': return `Địch thiếu ${join(down)}${no}: lấy Rồng hoặc phá trụ, Baron cần địch mất thêm ${COUNT[need]} tướng.`;
    case 'baron': return `${left}${no}: lấy Baron, chưa có Baron thì lấy Rồng${smite ? `, đề phòng ${foe} cướp bằng Trừng Phạt` : ''}.`;
  }
}

/** Sáu trang bị lúc này: món đã mua giữ nguyên, phần còn lại theo việc bạn đang mạnh hay yếu và tướng địch đang mạnh. `answer`: món đáp ứng tướng đó. */
function kitNow(data, draft, live, fed) {
  const b = makeBuild(data, draft, live.self === 'even' ? 'match' : live.self), item = n => data.items[n], {bought, upgraded} = recordedItems(data, draft.lane, live), clash = (n, l) => l.some(x => x !== n && (item(x).boots && item(n).boots || item(x).group && item(x).group === item(n).group));
  const quest = i => item(i.name).group === 'quest', first = b.items.find(i => !quest(i)), cures = n => item(n).gives.includes('antiheal'), cured = bought.some(cures);
  // Hai món giảm hồi máu không cộng dồn: đã mua một món thì món thứ hai không còn tác dụng đó.
  const useless = n => bought.includes(n) || clash(n, bought) || cured && cures(n), rest = b.items.filter(i => !useless(i.name));
  const wanted = fed?.item && cures(fed.item) ? rest.find(i => cures(i.name))?.name ?? fed.item : fed?.item;
  const need = wanted && !useless(wanted) ? wanted : null;
  // Món đáp ứng tướng địch đứng ngay sau một món chính và giày. Món nhiệm vụ của hỗ trợ tự nâng cấp, không phải mua.
  const begun = bought.some(n => !item(n).boots && !quest({name: n})), early = i => quest(i) || i.name === first.name && !begun || item(i.name).boots;
  if (need && bought.length < 6) {
    const at = rest.findIndex(i => i.name === need), out = at < 0 ? roomFor(data, rest, need) : at;
    if (out >= 0 && !(rest[out].name === first.name && at < 0)) { const [old] = rest.splice(out, 1); rest.splice(rest.filter(early).length, 0, at < 0 ? {name: need, note: null} : old); }
  }
  // Bỏ món chưa có lý do trước. Nếu hỗ trợ thực sự đã mua năm món thường thì ô cuối chỉ còn chỗ cho giày.
  while (bought.length + rest.length > 6) {
    const last = rest.findLastIndex(i => !i.note && !early(i) && i.name !== need);
    const spare = rest.findLastIndex(i => !quest(i) && !item(i.name).boots && i.name !== need);
    const at = last >= 0 ? last : spare >= 0 ? spare : rest.findLastIndex(i => !item(i.name).boots);
    rest.splice(at >= 0 ? at : rest.length - 1, 1);
  }
  // Một món như Lời Nhắc Tử Vong có thể thay cả món xuyên giáp lẫn món giảm hồi máu. Bù ô trống từ bộ gốc cùng lối chơi.
  if (bought.length + rest.length < 6) {
    const base = makeBuild(data, draft, b.useAlt ? 'alt' : 'base'), spare = [...base.items.map(i => i.name), ...data.pools[b.type] ?? []];
    for (const name of spare) {
      if (bought.length + rest.length >= 6) break;
      const plan = rest.map(i => i.name);
      if (item(name) && !item(name).boots && item(name).group !== 'quest' && !useless(name) && !plan.includes(name) && !clash(name, plan) && !(cures(name) && plan.some(cures))) rest.push({name, note: null});
    }
  }
  const mark = ({name}) => ({name, tag: item(name).boots ? 'Giày' : item(name).group === 'quest' ? 'Nhiệm vụ' : null}), items = [...bought.map(name => ({...mark({name}), owned: true})), ...rest.map(i => ({...mark(i), owned: false}))], next = rest.find(i => !quest(i)) ?? null, answer = need && rest.some(i => i.name === need) ? need : null, said = next && (next.name === answer ? fed.why : next.note ? `${next.note[0].toUpperCase()}${next.note.slice(1)}.` : null);
  const trades = next || bought.length < 6 ? [] : [need && {item: need, when: fed.why}, ...b.swaps].filter((x, i, l) => x && !bought.includes(x.item) && !(cured && cures(x.item)) && l.findIndex(y => y && y.item === x.item) === i).map(x => ({item: x.item, out: bought[roomFor(data, bought.map(name => ({name, note: b.items.find(i => i.name === name)?.note ?? null})), x.item)], when: x.when})).filter(x => x.out).slice(0, 3);
  // Lý do mua là bảng số của tướng đang mạnh, nhưng thành phần có hiệu ứng dùng được ngay (ngưng đọng, giải khống chế) vẫn đáng mua sớm hơn thành phần chỉ thêm giáp.
  const soon = !next ? null : next.early ?? (next.name === answer ? ['burst', 'lock', fed.kind].map(k => earlyPart(data, answer, k)).find(Boolean) : null);
  // Đủ sáu món rồi thì vàng dư dành cho giày trước: rẻ hơn mọi lần đổi món.
  const shoes = bought.find(n => item(n).boots), grown = bought.length === 6 && !next && shoes && !upgraded[shoes] && data.core?.shop?.grown[shoes];
  const offer = grown && upgradeOf(coreOf(data), shoes);
  const upgrade = offer && !offer.automatic ? {name: shoes, gold: offer.fee} : null;
  const upgradeFrom = upgrade && Number.isFinite(grown.from) ? stamp(grown.from) : null;
  return {items, answer, upgrade, upgradeFrom, next: next && {name: next.name, why: said, early: soon && {name: soon.name, text: soon.text}}, why: live.self === 'even' ? null : b.why, trades};
}

/** Bỏ câu bảo giữ một chiêu đã được dặn giữ cho việc khác. */
const spare = (scene, covered) => scene && {...scene, lines: scene.lines.filter(t => { const [held] = t.match(/^Giữ \S+ để/) ?? []; return !held || covered.includes(t) || !covered.includes(held); })};

/** Mọi thứ của tab "Trong trận". `m` là kết quả của `runMatch`. */
export function runLive(data, m, live) {
  const {draft} = m, core = data.core && coreOf(data), power = live.ally && core ? role(core, live.ally, Object.keys(draft.allies).find(l => draft.allies[l] === live.ally))?.harm : 0, strong = [live.foe, power >= CARRIES && live.ally].filter(Boolean), at = {...draft, strong}, plan = strong.length ? makePlan(data, at) : m.plan, advice = [], add = (tag, about, lines) => lines.filter(Boolean).map(s => toYou(draft.me, s)).forEach((text, i) => { if (!advice.some(x => x.text === text)) advice.push({tag: i ? null : tag, about, text}); });
  const numbers = numbersPlan(core, at, live.away), {mode, prize, smite} = numbers, verdict = m.them.length ? situation(numbers) : null;
  const solo = numbers.reason === 'solo', here = side => Object.fromEntries(Object.entries(draft[side]).filter(([, n]) => !live.away.includes(n))), now = {...at, allies: here('allies'), enemies: here('enemies'), live: true, leave: mode === 'leave' || mode === 'wait', weak: live.self === 'behind'}, foes = Object.keys(now.enemies).length;
  // Người vắng mặt chỉ ảnh hưởng đến món mua cho cả trận. Lời dặn dùng chiêu chỉ xét người đang có mặt.
  // Bạn đang yếu thì việc của bạn đổi, nên tiêu đề, mục tiêu và câu tranh mục tiêu cũng phải tính lại theo.
  const moment = live.away.length || now.weak ? makePlan(data, now) : plan;
  const fed = live.foe && !live.away.includes(live.foe) && !solo && mode !== 'take' ? whenFed(data, now, moment, live.foe, m.loadout?.spells) : null;
  const counter = live.foe && live.away.length ? answerTo(data, at, live.foe) : fed;
  const gone = live.ally && live.away.includes(live.ally), rides = Boolean(rideLines(data, at));
  // Lúc này phải rút hoặc phải chờ thì thế trận chung là việc của lúc đủ người trở lại.
  if (m.them.length || live.team !== 'even') teamTalk(data, draft, plan, live, moment, Boolean(verdict), ['leave', 'take', 'wait'].includes(mode)).filter(Boolean).forEach((x, i) => add(!i && ['leave', 'wait', 'take'].includes(mode) ? 'Khi đủ người trở lại' : x.tag, null, [x.text]));
  if (!solo && live.self !== 'even' && (foes || !m.them.length)) add(live.self === 'ahead' ? 'Bạn đang mạnh' : 'Bạn đang yếu', null, [heldLine(data, now, mode, prize, live.team === 'behind') ?? moment.states[live.self]]);
  // Đã bảo cùng đội đi bắt người này thì không dặn thêm là đừng đấu tay đôi.
  const paired = fed && advice.some(x => x.text.includes(`ồng đội bắt ${live.foe}`) || x.text.includes(`bạn vào bắt ${live.foe}`) || /cùng đội|tiến tới trụ/.test(x.text) && x.text.includes(`hạ ${live.foe}`));
  if (fed) add(`${live.foe} đang mạnh`, live.foe, fed.lines.filter(l => !paired || !/^(?:Không đấu tay đôi|Chỉ bắt .+ cùng đồng đội)/.test(l)));
  if (live.ally && mode !== 'take' && !solo) add(`${live.ally} đang mạnh`, live.ally, rides ? rideTalk(data, now, live.ally, gone, now.leave) : gone ? [mode !== 'fight' && `Thiếu ${live.ally}: không chủ động giao tranh, chỉ lấy mục tiêu khi địch không tranh được.`] : now.leave ? [`Rút cùng ${live.ally}, đủ người mới giao tranh trở lại.`] : allyTalk(data, now, live.ally, moment.prey));
  const covered = fed ? fed.lines.join(' ') : '';
  // Đã quyết định chờ thì chỉ nêu cách giữ người và thoát khi bị ép, không mở giao tranh theo đội hình trước trận.
  const leave = foes && now.leave && !solo ? spare(leaveLines(data, now), covered) : null;
  const take = mode === 'take' ? takeLines(data, now, prize, smite) : null;
  const sure = solo ? {title: 'Giữ trụ', lines: []} : mode === 'wait' ? {title: 'Chờ đồng đội trở lại', lines: leave?.lines ?? []} : now.leave ? leave ?? {title: 'Rút về trụ', lines: []} : take;
  const scene = foes && !now.leave ? moment : null, lab = foes && !sure ? fightLines(data, now, covered) ?? rideLines(data, now) : null;
  // Chỉ biết người đi rừng vắng mặt, chưa biết vị trí những địch khác.
  const open = lab && draft.lane === 'jungle' && live.away.includes(draft.enemies.jungle) ? 'Người đi rừng địch vắng mặt: lấy quái rừng địch nếu có tầm nhìn và chưa có mục tiêu lớn.' : null;
  const clash = !m.them.length ? null : {verdict, title: sure ? sure.title : scene && scene.kind !== 'split' ? scene.task.title : null, lines: (sure?.lines ?? (open ? [...lab.lines.slice(0, 2), open] : foes ? lab?.lines ?? [scene.bare] : [])).map(s => toYou(draft.me, s)).filter(t => !advice.some(x => x.text === t)), targets: scene ? targets(data, now, scene).slice(0, 3).map(t => take ? {...t, act: scene.ward && scene.poke ? `Nhắm ${scene.poke} khi tới tranh` : 'Hạ khi tới tranh'} : t) : []};
  const dragon = live.dragon && core ? dragonTalk(data, draft, now, live.dragon, dragonCall(numbers, live.team)).map(s => toYou(draft.me, s)) : [];
  return speak({advice, clash, dragon, kit: kitNow(data, at, live, counter)});
}
