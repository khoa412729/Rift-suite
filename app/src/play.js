// Cách chơi trận này: bốn dòng chính (makePlay), rồi cả kế hoạch theo từng giai đoạn (makePlan). Chưa đủ thông tin thì không phán.
import {LANES, BOT, LANE_VN, damageOf, isSquishyCarry, join, facing, softTarget, carryOf, starOf, toYou} from './base.js';
import {versus} from './pick.js';
import {nextBuys, answerTo} from './build.js';
import {handle, how, wave, stages, stageText, stageSpan, edgeOf, rhythm, botLane, laneCombo, offLane, outranged, adapt, lags} from './lab.js';
import {WHERE, junglePath, jungleTalk, mapPlan, firstMinute} from './map.js';
import {readTeam, peakOf, powerOf, rolesOf, gapsOf, ableToOpen, dutyOf, keptOf, goalAt} from './team.js';
import {bond, combos, doable, withDeed, opensFirst} from './why.js';
import {laneLine, pairLines, jungleReason, supportLine, untilOver, rideLines, rideLane, kitOffers, coreOf, splits, done} from './tell.js';
import {diversOf} from '../../lab/clash.js';
import {facePlan} from '../../lab/now.js';
import {leaveOf} from '../../lab/aid.js';
import {outreaches, vitalOf} from '../../lab/lane.js';
import {role} from '../../lab/role.js';
import {fightLines} from './fight.js';
import {faceLines, selfLines, unbuy} from './now.js';
import {juggleLine, rallyLine, stallLine, bowLine, duoLines, holds, lanced, lanceLine, laneLines, numbLine, roamLine, tallied, undoLine} from './lane.js';

const MAX_WORDS = 25;
const words = s => s.split(/\s+/).length;
const fit = (lead, rest) => words(`${lead} ${rest}`) <= MAX_WORDS ? `${lead} ${rest}` : lead;

function reader(data, draft) {
  const has = (n, t) => Boolean(n) && data.champions[n].tags.includes(t);
  const allies = Object.values(draft.allies), enemies = Object.values(draft.enemies);
  return {has, allies, enemies, team: [draft.me, ...allies], me: draft.me, self: data.champions[draft.me]};
}

const preyOf = (data, draft) => softTarget(data, draft.enemies) ?? 'xạ thủ địch';
/** Người cần giữ mạng nhất. Tướng bám được vào đồng đội thì đó là người được bám. */
const allyCarry = (data, draft) => starOf(draft) ?? rideLines(data, draft)?.host ?? carryOf(data, draft.allies);

/** Câu về bộ chiêu ở đầu trận viết cho đường quen thuộc của tướng; đi đường khác, hoặc vào rừng mà câu nói chuyện ăn lính, thì dùng câu của Lab. */
const atHome = (data, {lane, me}, self) => Boolean(data.builds[me]?.[lane]) && !(lane === 'jungle' && /lính|cấu rỉa|trao đổi|đối thủ/i.test(self.early));
const ownLine = (data, draft, self) => atHome(data, draft, self) ? self.early : offLane(data, draft.me, draft.lane);

/** `spent`: chiêu mà giao tranh giữ để ngắt một chiêu cuối, không giao thêm cho đối thủ cùng đường. */
/** Đối thủ cùng đường cần nói tới trước, và lời khuyên của Lab về người đó: có câu dạy riêng thì theo câu ấy, sau đó tới cặp khắc chế. */
function rival(data, draft, spent = []) {
  const {lane, me} = draft, bot = BOT.includes(lane), across = (bot ? BOT : [lane]).map(l => draft.enemies[l]).filter(Boolean), tips = data.duels.filter(d => d[0] === me && across.includes(d[1])), taught = (tips.find(d => d[1] === draft.enemies[lane]) ?? tips[0])?.[2];
  const edge = data.counters.filter(c => c.power > 1 && (c.by === me && across.includes(c.vs) || c.vs === me && across.includes(c.by))).sort((a, b) => b.power - a.power)[0];
  const foe = taught ? across[0] : edge ? edge.by === me ? edge.vs : edge.by : across.at(-1) ?? null;
  return {across, taught, edge, foe, said: foe ? handle(data, me, Object.values(draft.allies), foe, {alone: spent.length > 0 || !bot && lane !== 'jungle', spent}) : {}};
}

/** Khắc chế được người đi rừng này về sau nhưng đầu trận còn yếu hơn hẳn: nói rõ tới mốc nào mới đánh tay đôi. */
const early = (data, me, {vs, power}, why = '') => { const at = lags(data, me, vs, power); return at && `Trước ${at} không đấu tay đôi với ${vs}, về sau bạn có lợi thế${why}.`; };
/** Câu bảo mình dùng một chiêu, khác với câu chỉ kể chiêu của địch. */
const MINE = /(?:^|[:,] |rồi mới |sau đó )(?:dùng|giữ) [QWER](?![\p{L}'])/iu;
/** Đầu trận: trao đổi với đúng đối thủ ra sao, xử lý đợt lính thế nào, chiêu nào khắc chiêu nào, rồi mới tới cách dùng bộ chiêu. */
function opening(data, draft, r, spent) {
  const {lane, me} = draft, {has, self} = r, own = ownLine(data, draft, self), bot = BOT.includes(lane), mate = bot ? draft.allies[lane === 'dragon' ? 'support' : 'dragon'] : null;
  const {across, taught, edge, said} = rival(data, draft, spent), combo = spent => mate ? laneCombo(data, me, mate, holds(data, draft), [tallied(data, draft) && 'proc', spent && 'follow'].filter(Boolean)) : null, pairing = combo(lanced(data, draft)), tip = said.plain ? null : said.tip ?? null;
  if (lane === 'jungle') {
    const foe = draft.enemies.jungle, reason = foe ? jungleReason(data, me, foe) : null;
    // Lab đã so hai bộ chiêu thì nói đúng chiêu cần chờ hoặc cần né khi gặp nhau, thay cho lời nhắc chung.
    const cut = tip?.includes(' ngắt ') && said.own?.some(k => k.length < 2) ? tip : null, met = foe ? laneLines(data, draft, foe, {heard: taught ?? cut ?? ''}) : null;
    if (met && edge) return [edge.vs === me ? `Tránh đối đầu với ${edge.by} trong rừng: ${toYou(me, edge.why)}.` : early(data, me, edge, `: ${toYou(me, edge.why)}`) ?? `Chủ động giao tranh với ${edge.vs} trong rừng: ${toYou(me, edge.why)}.`, taught ?? met[0]].filter(Boolean);
    if (edge) return [reason && edge.vs === me ? `Tránh đối đầu với ${edge.by} trong rừng: ${reason}.` : fit(edge.vs === me ? `Tránh đối đầu với ${edge.by} trong rừng.` : early(data, me, edge) ?? `Chủ động giao tranh với ${edge.vs} trong rừng, bạn có lợi thế.`, own), taught ?? tip].filter(Boolean);
    const best = Object.keys(WHERE).map(l => {
      const at = l === 'dragon' ? BOT : [l];
      return {l, prey: at.map(k => draft.enemies[k]).find(n => has(n, 'immobile') && isSquishyCarry(data, n)), help: at.map(k => draft.allies[k]).find(n => has(n, 'cc'))};
    }).filter(g => g.prey && g.help).sort((a, b) => has(b.help, 'engage') - has(a.help, 'engage'))[0];
    return [best ? fit(`Ưu tiên gank đường ${WHERE[best.l]}: ${best.prey} không có chiêu cơ động, ${best.help} có khống chế.`, own) : own, ...met ? [taught ?? cut, ...met].filter(Boolean).slice(0, 2) : [], met ? null : taught ?? (reason ? laneLine(data, me, foe) : tip)].filter(Boolean);
  }
  if (!across.length) return [own, pairing].filter(Boolean);
  const us = [me, mate].filter(Boolean), marks = stages(data, us, across, lane), usual = bot ? untilOver(data, me, across, botLane(data, me, lane, mate, across, marks)) : how(data, me, across[0], marks);
  // Chiêu của đối thủ làm mình mất tác dụng quan trọng hơn cách trao đổi chung; ở đường Rồng thì nói thêm sau nhịp hai đấu hai.
  const plan = bot ? null : laneLines(data, draft, across[0], {losing: marks[0] + marks[1] < 0 || edge?.vs === me, heard: taught ?? '', taught: true});
  // Hai bên cân sức mà đã có hai câu riêng cho đối thủ thì câu về tốc độ dọn lính là thừa.
  if (plan) return [taught, ...plan, undoLine(data, across), juggleLine(data, draft, across, plan.join(' ')), roamLine(data, draft), numbLine(data, draft, across, [taught, ...plan].join(' ')), plan.length < 2 ? lanceLine(data, draft, [taught, ...plan].join(' ')) : null, plan.length > 1 && marks.every(x => !x) || /(ăn|dọn|đẩy|giữ) lính|đợt lính/i.test(taught ?? '') ? null : wave(data, us, across, marks, lane)].filter(Boolean).slice(0, 3);
  const lack = lane === 'support' ? supportLine(data, me, mate, across) : null, duo = !bot ? null : duoLines(data, draft, across, {losing: marks[0] + marks[1] < 0, even: marks[0] + marks[1] <= 0, heard: taught ?? ''}) ?? pairLines(data, me, across);
  // Tướng đã làm trọn: phần mở đầu nói dùng chiêu nào của mình trước ai, sau khi nói rõ mình thiếu gì cho đồng đội.
  // Người có chiêu nguy hiểm nhất được nói trước, kể cả khi câu đó chưa giao việc cho chiêu nào của mình.
  // Đánh thường xa hơn hẳn xạ thủ địch thì đó là lợi thế phải dùng, cụ thể hơn câu về tốc độ dọn lính.
  const pick = duo?.find(l => MINE.test(l)) ?? duo?.[0], far = duo && lane === 'dragon' && data.core && draft.enemies.dragon && outreaches(coreOf(data), me, draft.enemies.dragon) && !/tầm (?:đánh|bắn)/.test(taught ?? '') ? `Tầm đánh của bạn xa hơn hẳn ${draft.enemies.dragon}: đánh thường mỗi khi ${draft.enemies.dragon} tiến lên ăn lính rồi lùi lại.` : null;
  if (duo) {
    const juggle = juggleLine(data, draft, across, duo.join(' ')), stall = stallLine(data, draft, across), rally = rallyLine(data, draft), room = Math.max(1, 3 - [juggle, stall, rally].filter(Boolean).length);
    const own = [taught, lack, ...(lack ? [pick] : taught ? [...new Set([duo[0], pick])] : duo.slice(0, room)), stall, rally, juggle, bowLine(data, draft, taught ?? ''), far].filter(Boolean);
    // Chiêu cuối bay khắp bản đồ chưa có việc nào khác thì để dành kết liễu đối thủ: khi đó không nối nó theo hỗ trợ.
    const shot = own.length < 3 ? lanceLine(data, draft, taught ?? '') : null, join2 = shot ? combo(true) : pairing;
    // Đòn đánh được cường hóa liên tục mà đầu trận đã mạnh hơn thì giành đợt lính đầu đáng nói hơn chiêu hỗ trợ của đồng đội.
    const press = lane === 'dragon' && Boolean(juggle) && marks[0] > 0;
    // Chỉ còn một chỗ thì cách hai người nối chiêu cho nhau đáng nói hơn tốc độ dọn lính.
    return [...own, shot, far || join2 && !rally && !press && own.length + (shot ? 1 : 0) > 2 ? null : wave(data, us, across, marks, lane, {calm: true, hands: lane === 'support' ? mate ?? 'đồng đội' : null}), rally || press ? null : join2].filter(Boolean).slice(0, 4);
  }
  const blocked = across.find(n => jungleReason(data, me, n)), extra = bot && !lack && blocked && !usual.includes(blocked + ' đã') ? laneLine(data, me, blocked) : null, first = taught ?? lack ?? (bot ? null : laneLine(data, me, across[0], usual)) ?? usual;
  // Tướng bám được vào đồng đội: lúc nào rời ra quan trọng hơn mọi câu khác về đường này.
  const ride = rideLane(data, draft, mate, across, marks);
  // Câu về bộ chiêu của mình trận nào cũng giống nhau nên chỉ thêm khi phần riêng cho đối thủ còn ít.
  const lined = /(ăn|dọn|đẩy|giữ) lính|đợt lính/i.test(taught ?? ''), tide = lined ? null : wave(data, us, across, marks, lane, {hands: ride || lane === 'support' ? mate ?? 'đồng đội' : null, calm: Boolean(ride && !ride.free)});
  // Đã dặn chỉ giao tranh khi địch dùng xong một chiêu thì không giục giao tranh ngay ở cấp 2.
  const tailored = [ride?.text ?? first, extra ?? (bot ? null : undoLine(data, across)), (lack || extra) && /giao tranh ngay/.test(tide ?? '') ? null : tide, pairing ?? tip].filter(Boolean);
  return tailored.length < 3 && !ride && atHome(data, draft, self) ? [...tailored, own] : tailored;
}

function watch(data, draft, {has, enemies, me}) {
  if (!enemies.length) return null;
  const carryish = isSquishyCarry(data, me), melee = !has(me, 'ranged');
  const danger = ([lane, n]) => {
    const lost = versus(data, me, draft.lane, {[lane]: n}).filter(x => x.score < 0).reduce((s, x) => s - x.score, 0);
    return lost + (has(n, 'dive') && !melee ? 0.8 : 0) + (has(n, 'cc') && has(n, 'engage') && carryish ? 0.6 : 0) + (has(n, 'burst') ? 0.3 : 0) + (has(n, 'dps') ? 0.3 : 0) + (lane === draft.lane ? 0.4 : 0);
  };
  const [, worst] = Object.entries(draft.enemies).sort((a, b) => danger(b) - danger(a))[0];
  return data.champions[worst].threat;
}

function fight(data, draft, r) {
  const {has, self, me, allies} = r;
  const carry = allyCarry(data, draft) ?? (draft.lane === 'dragon' ? 'đồng đội' : 'xạ thủ của đội');
  const [told] = (fightLines(data, draft) ?? rideLines(data, draft))?.lines ?? [];
  if (told) return told;
  const line = self.fight.replaceAll('{t}', preyOf(data, draft)).replaceAll('{c}', carry);
  const text = line[0].toUpperCase() + line.slice(1);
  const opener = allies.find(n => has(n, 'engage') && has(n, 'front'));
  if (!opener || ['engage', 'peel', 'front'].some(t => has(me, t)) || /^(Chờ|Tham gia sau)/.test(text)) return text;
  const lead = `Để ${opener} mở giao tranh.`;
  return words(`${lead} ${text}`) <= MAX_WORDS ? `${lead} ${text}` : text;
}

function goal(data, draft, r, said) {
  const {has, allies, enemies, team, me} = r;
  if (allies.length < 2 || enemies.length < 2) return null;
  const count = (l, t) => l.filter(n => has(n, t)).length, options = [];
  const add = (score, text) => options.push({score, text});
  const divers = enemies.filter(n => has(n, 'dive')), carry = allyCarry(data, draft);
  const mine = has(me, 'dps') && has(me, 'ranged') && !has(me, 'dashes');
  if (divers.length > 1 && (mine || carry)) {
    add(mine ? 2.5 : has(me, 'peel') ? 3 : 1.5, `Địch có ${join(divers.slice(0, 3))} chuyên áp sát: ${mine ? 'đứng gần đồng đội' : `đi cùng ${carry}`}, tránh đi lẻ.`);
  }
  if (splits(data, me, draft.lane)) add(2.8, 'Đẩy đường đối diện trước khi Rồng hoặc Baron xuất hiện để phân tán địch. Hội quân khi đội giao tranh.');
  const {ad, ap} = damageOf(data, team);
  if (team.length > 3 && count(enemies, 'front') > 1) {
    if (ap < 0.6) add(2.6, 'Đội gần như chỉ có sát thương vật lý, địch dễ lên giáp: giao tranh sớm, ưu tiên mục tiêu mỏng.');
    if (ad < 0.6) add(2.6, 'Đội gần như chỉ có sát thương phép, địch dễ lên kháng phép: giao tranh sớm, ưu tiên mục tiêu mỏng.');
  }
  const opener = has(me, 'engage') || said.startsWith('Mở giao tranh') ? me : team.find(n => has(n, 'engage')) ?? team.find(n => ableToOpen(data, n));
  if (team.length > 3 && !opener) add(2.2, 'Đội thiếu tướng mở giao tranh: tới Rồng sớm, kiểm soát tầm nhìn và chờ địch chủ động.');
  const tempo = count(team, 'early') - count(team, 'late') - count(enemies, 'early') + count(enemies, 'late');
  if (team.length > 3 && enemies.length > 3) {
    if (tempo > 2) add(2, `Đội ta mạnh hơn ở đầu trận: giành mục tiêu ở phút ${firstMinute(data)}, tránh kéo dài trận đấu.`);
    if (tempo < -2) add(2, 'Đội ta mạnh về cuối trận: nhường Rồng đầu khi thiếu người, chỉ vào hang khi đã có tầm nhìn.');
  }
  const wide = team.filter(n => has(n, 'aoe'));
  if (opener && wide.length > 2) add(1.8, `Giao tranh tại hang Rồng hoặc lối hẹp để chiêu của ${join(wide.slice(0, 3))} trúng cả nhóm.`);
  if (count(team, 'poke') > 2) add(1.7, 'Cấu rỉa quanh Rồng trước khi giành mục tiêu, tránh áp sát trước.');
  if (opener) {
    // Câu giao tranh đã chỉ rõ ai mở và cần chờ đồng đội nào thì chỉ nhắc việc sau khi thắng.
    const told = opener === me ? /^Mở giao tranh khi .+ ở gần/.test(said) : /^(?:Để|Ngay trước khi) /.test(said);
    const lead = told ? '' : opener === me ? 'Bạn là tướng mở giao tranh, chỉ vào khi đồng đội ở gần. ' : `Để ${opener} mở giao tranh rồi cả đội phối hợp. `;
    add(1, `${lead}Sau khi thắng giao tranh, lấy ngay Rồng, Baron hoặc trụ.`);
  }
  return options.sort((a, b) => b.score - a.score)[0]?.text ?? null;
}

export function makePlay(data, draft) {
  const r = reader(data, draft), inFight = fight(data, draft, r);
  return {early: opening(data, draft, r)[0], watch: watch(data, draft, r), fight: inFight, goal: goal(data, draft, r, inFight)};
}

/** Các tướng địch, nguy hiểm với mình nhất đứng trước. */
/** Chiêu mà câu đầu trận hoặc câu giao tranh đã giao cho một tướng địch: chiêu → những tướng đó. Phần khác không được dành chiêu này cho người khác. */
const reserved = (lines, foes) => {
  const out = {};
  for (const l of lines ?? []) {
    const [, a, b, rest] = l.match(/(?<!\p{L})(?:giữ|dành) ([QWER])(?: và ([QWER]))? (.+)/iu) ?? [], who = foes.filter(n => rest?.includes(n));
    if (who.length) for (const k of [a, b]) if (k) out[k] = [...out[k] ?? [], ...who];
  }
  return out;
};
function threatsTo(data, draft, kept = {}, lab = null, spent = []) {
  const {me, lane} = draft, allies = Object.values(draft.allies), has = (n, t) => data.champions[n].tags.includes(t), soft = isSquishyCarry(data, me), team = done(data, me);
  // Một chiêu chỉ dành được cho một người: đối thủ cùng đường giữ đúng lời khuyên ở đầu trận, sau đó tới người nguy hiểm nhất; người sau thì nói chiêu khác.
  const {foe: first, said} = rival(data, draft, spent), used = [...said.own ?? [], ...lab?.given ?? []], lead = lab?.lines[0] ?? '', wards = rideLines(data, draft)?.guard.who ?? [];
  let held = false, fled = false;
  return Object.entries(draft.enemies).map(([l, name]) => {
    const lost = versus(data, me, lane, {[l]: name}).filter(x => x.score < 0).reduce((s, x) => s - x.score, 0);
    const heat = lost + (has(name, 'dive') && soft ? 1 : 0) + (has(name, 'burst') ? 0.4 : 0) + (has(name, 'dps') ? 0.4 : 0) + (has(name, 'cc') && has(name, 'engage') ? 0.4 : 0) + (facing(l, lane) ? 0.6 : 0) + (draft.strong?.includes(name) ? 4 : 0) + (wards.includes(name) ? 3 : 0);
    return {name, lane: l, text: data.champions[name].threat, heat, high: heat >= 2};
  }).sort((a, b) => b.heat - a.heat).map(t => {
    const taken = Object.keys(kept).filter(k => !kept[k].includes(t.name)), {warn, ...usual} = !team && t.name === first && !said.own?.some(k => taken.includes(k)) ? said : handle(data, me, allies, t.name, {soft, team, beside: lab?.beside, spent: [...used, ...taken]});
    // Việc ngắt chiêu do phần giao tranh quyết định: đúng người, đúng chiêu, đúng chiêu dùng để ngắt.
    const {tip, own, plain} = lab?.stop?.who === t.name ? {tip: lab.stop.text, own: [lab.stop.by], plain: false} : usual;
    if (own) used.push(...own);
    // Tướng đã làm trọn thì cách đối phó tính từ chiêu của hai bên, không dùng câu viết chung cho mọi người. Chiêu né chỉ giữ được cho một người.
    const met = team ? faceLines(data, draft, t.name, [], lead, held, fled)?.filter(l => draft.strong?.includes(t.name) || !/đấu tay đôi/.test(l)) ?? null : null;
    held ||= Boolean(met?.some(l => /^Giữ [QWER] để né/.test(l))); fled ||= Boolean(met?.some(l => /^Giữ [QWER](?: của bạn)? tới khi .+ áp sát/.test(l)));
    return {...t, tip: plain ? null : tip, plain: plain ? tip : null, warn, met};
  });
}

/** Từng đường: bên nào lợi ở mốc nào, vì sao. Đường Rồng tính chung xạ thủ và hỗ trợ. */
function laneEdges(data, draft) {
  const us = {...draft.allies, [draft.lane]: draft.me}, out = [];
  for (const group of [['baron'], ['jungle'], ['mid'], BOT]) {
    const a = group.map(l => us[l]).filter(Boolean), b = group.map(l => draft.enemies[l]).filter(Boolean), [lane] = group;
    if (!a.length || !b.length) continue;
    const direct = data.counters.flatMap(c => a.includes(c.by) && b.includes(c.vs) ? [{score: c.power, text: `${c.by} khắc chế ${c.vs}: ${c.why}.`}] : a.includes(c.vs) && b.includes(c.by) ? [{score: -c.power, text: `${c.by} khắc chế ${c.vs}: ${c.why}.`}] : []);
    const marks = stages(data, a, b, lane), edge = edgeOf(marks, direct.some(x => Math.abs(x.score) > 1)), top = direct.filter(x => Math.sign(x.score) === edge).sort((x, y) => Math.abs(y.score) - Math.abs(x.score))[0];
    const [win, lose] = edge > 0 ? [a, b] : [b, a], reach = lane === 'baron' && outranged(data, lose[0], win[0]), at = marks.indexOf(edge), strong = [...win].sort((x, y) => rhythm(data, y).pace[at] - rhythm(data, x).pace[at])[0];
    const when = edge && stageSpan(marks, edge);
    out.push({lane, us: a, them: b, marks, edge, why: !edge ? null : toYou(draft.me, top?.text ?? (reach ? `${win[0]} đánh xa, ${lose[0]} khó tiếp cận.` : `${strong} mạnh hơn ${when}.`))});
  }
  return out;
}

/** Lúc người chơi đang yếu và đang mạnh, theo lối chơi. */
const STATES = {
  open: ['Ở gần chủ lực để bảo vệ, chỉ mở giao tranh khi địch sai vị trí.', 'Xâm nhập rừng địch, bắt lẻ rồi lấy mục tiêu lớn.'],
  hold: ['Đứng gần chủ lực, giữ khống chế cho kẻ áp sát.', 'Đi trước dẫn đội vây trụ, buộc địch lùi khỏi mục tiêu.'],
  carry: ['Ăn lính an toàn, đi cùng đội, tránh ra đường xa một mình.', 'Ép trụ cùng đội, tránh đi lẻ để không mất tiền thưởng.'],
  burst: ['Chờ địch đi lẻ, tránh lao vào nhóm đông.', 'Gây áp lực liên tục, đổi mỗi mạng hạ gục thành trụ hoặc Rồng.'],
  peel: ['Cắm mắt gần căn cứ, bảo vệ chủ lực qua đợt giao tranh đầu.', 'Cắm mắt sâu hơn, đi trước mở đường cho cả nhóm.'],
  brawl: ['Chờ địch tiến lên rồi giao tranh cùng đội, không đuổi theo quá xa.', 'Ép giao tranh khi hơn quân số, hạ người đứng gần nhất trước.'],
  split: ['Đẩy lính tới giữa đường rồi lùi, không qua sông khi chưa rõ vị trí địch.', 'Đẩy liên tục, buộc địch cử hai tướng ngăn chặn.'],
  poke: ['Dọn lính từ xa để giữ trụ, không tiến lên trước đồng đội.', 'Vây trụ và cấu rỉa, không để địch tiếp cận.'],
};
/** Lối chơi dồn sát thương mà không đi đường: không có lính để ăn. */
const LANELESS = {jungle: 'Dọn rừng phía mình, đi cùng đội, tránh vào rừng địch một mình.', support: 'Đi cùng đội, đứng ở tuyến sau, tránh cắm mắt một mình.'};
const LATE = {
  open: 'Một lượt mở giao tranh có thể quyết định trận đấu: chỉ vào khi đồng đội ở ngay phía sau.', hold: 'Đứng giữa địch và chủ lực, không truy đuổi xa để tuyến sau trống người.', carry: 'Bị hạ gục lúc này rất dễ dẫn tới thua trận: đi sau tướng đỡ đòn, không tự đi cắm mắt.', burst: 'Hạ gục một chủ lực địch rồi rút lui, không cần kéo dài giao tranh.',
  brawl: 'Giao tranh cùng cả đội, quay lại giữ chủ lực khi có kẻ áp sát.',
  peel: 'Luôn ở cạnh chủ lực, kể cả khi đội đang truy đuổi.', split: 'Chỉ đẩy lẻ khi đội giữ được căn cứ và có đường rút an toàn.', poke: 'Giữ khoảng cách tối đa, dành một chiêu để chặn kẻ áp sát.',
};

/** Tướng bám vào đồng đội: hai thế trận và câu cuối trận đều nói về người được bám. */
const RIDE = {
  // `hunters`: những tướng địch hạ gục được mình ngay khi rời ra.
  // `grab`: chiêu bắt được mình dễ nhất khi rời ra.
  states: ({host, poke}, hunters, grab, prey) => [hunters.length ? `Không rời ${host} lúc này: ${join(hunters.slice(0, 2))} hạ gục bạn rất nhanh khi bạn rời ra.` : grab ? `Chỉ rời ${host} khi ${grab.who} đã dùng ${grab.key}, đánh một đòn rồi bám lại ngay.` : `Vẫn rời ${host} đánh một đòn khi nội tại hồi xong: địch khó bắt được bạn.`, `Cùng ${host} ép trụ và tranh mục tiêu: dùng ${poke} cấu rỉa ${prey} trước mỗi giao tranh.`],
  late: (ride, mate) => !mate || mate === ride.host ? ride.lasts : `Bám ${ride.host} ngay khi cả đội tập hợp, không ở lại đường cùng ${mate}.`,
};

function kindOf(data, draft, roles) {
  const has = t => data.champions[draft.me].tags.includes(t);
  if (roles.carry === draft.me && has('dps')) return 'carry';
  if (has('engage') && (roles.engage === draft.me || has('front'))) return 'open';
  if (has('peel')) return 'peel';
  if (splits(data, draft.me, draft.lane)) return 'split';
  return has('dps') && !has('dive') ? 'carry' : has('burst') || has('dive') ? 'burst' : has('poke') ? 'poke' : has('front') ? 'hold' : 'carry';
}

/** Người đẩy lẻ có chiêu cuối nhốt được một tướng thì tới giao tranh để bắt người. Chỉ khi thắng được đường của mình, buộc địch cử thêm người ra giữ, thì mới đẩy lẻ. */
const joins = (lab, edges, lane) => Boolean(lab?.cage) && !((edges.find(l => l.lane === lane)?.edge ?? 0) > 0);

const upper = s => s && s[0].toUpperCase() + s.slice(1);
/** Nhiệm vụ của mình trong trận này: một câu ngắn có tên người liên quan, kèm lý do. Chưa biết địch thì chưa có lý do. */
function taskOf(data, {draft, kind, prey, thin, lab, ride, threats, carry, edges}) {
  if (ride) return {title: `Bám ${ride.host}`, why: ride.why};
  const {me} = draft, is = (n, t) => data.champions[n].tags.includes(t), foes = Object.values(draft.enemies), mates = Object.values(draft.allies), sure = foes.includes(prey) && (thin || foes.length > 2), who = sure ? prey : 'chủ lực địch';
  const split = () => {
    const at = edges.find(l => l.lane === draft.lane), foe = at?.them[0];
    return {title: 'Đẩy đường xa', why: !at ? null : at.edge > 0 ? `Bạn có lợi thế trước ${foe}, địch phải cử thêm người ngăn chặn.` : at.edge < 0 ? `${foe} có lợi thế khi đấu tay đôi, chỉ đẩy khi biết ${foe} đang ở đâu.` : `Buộc ${foe} ở lại giữ đường, địch thiếu người khi giao tranh.`};
  };
  const soft = lab?.why ? `${upper(lab.why)}.` : sure ? thin ? `${prey} ${join([isSquishyCarry(data, prey) && 'mỏng', is(prey, 'immobile') && 'không có chiêu cơ động', (is(prey, 'dps') || is(prey, 'burst')) && 'gây nhiều sát thương'].filter(Boolean).slice(0, 2))}.` : 'Địch không có mục tiêu mỏng.' : null;
  const diver = threats.find(t => is(t.name, 'dive'))?.name, front = mates.find(n => is(n, 'front')), hit = {title: `${thin ? 'Kết liễu' : 'Dồn sát thương vào'} ${who}`, why: soft};
  if (lab?.task) return kind === 'split' ? split() : lab.task;
  if (lab) return lab.thin ? {title: `Kết liễu ${prey}`, why: soft} : {title: 'Hạ tướng địch đứng gần nhất', why: 'Địch không có mục tiêu mỏng.'};
  if (kind === 'open') return {title: `Mở giao tranh vào ${who}`, why: soft};
  if (kind === 'poke') return {title: `Cấu rỉa ${who}`, why: soft};
  if (kind === 'peel' || kind === 'hold') return {title: `${kind === 'peel' ? 'Bảo vệ' : 'Đỡ đòn cho'} ${carry}`, why: diver ? `${diver} chuyên áp sát${mates.includes(carry) ? `, ${carry} là nguồn sát thương chính` : ''}.` : foes.length && mates.includes(carry) ? `${carry} là nguồn sát thương chính của đội.` : null};
  if (kind === 'split') return split();
  if (kind !== 'carry' || !is(me, 'ranged')) return hit;
  if (diver) return {title: `Giữ khoảng cách với ${diver}`, why: `${diver} chuyên áp sát, bạn là nguồn sát thương chính của đội.`};
  if (mates.length > 2 && !front) return {title: 'Giữ khoảng cách tối đa', why: 'Đội không có tướng đỡ đòn, bạn là nguồn sát thương chính.'};
  return front ? {title: `Gây sát thương từ sau ${front}`, why: foes.length ? `${front} đỡ đòn, địch không có tướng chuyên áp sát.` : null} : hit;
}

/** Người không tự tiếp cận được tuyến sau thì việc vòng từ cánh là của đồng đội làm được việc đó; không ai làm được thì bỏ vế này. */
function flanker(data, draft) {
  const core = data.core && coreOf(data), able = l => core ? diversOf(core, l.filter(([, n]) => core.champions[n])).map(x => x.who) : l.map(x => x[1]).filter(n => ['dive', 'leap'].some(t => data.champions[n].tags.includes(t)));
  if (able([[draft.lane, draft.me]]).length) return s => s;
  const [who] = able(Object.entries(draft.allies)), part = /(?:để đồng đội )?(tiếp cận|áp sát nhanh)((?: [^\s,.:]+)*?) từ cánh/i;
  return s => !s || !part.test(s) ? s : who ? s.replace(part, (_, act, whom, at) => `${at && !/[.] $/.test(s.slice(0, at)) ? 'để' : 'Để'} ${who} ${act.toLowerCase()}${whom} từ cánh`).replace(' từ cánh hoặc hạ', ' từ cánh, cả đội hạ')
    : s.replace(/tiếp cận từ cánh hoặc phía sau /i, 'cả đội vào cùng lúc ').replace(/tiếp cận(?: [^\s,.:]+)*? từ cánh hoặc /i, '').replace(/, (?:để đồng đội )?tiếp cận(?: [^\s,.:]+)*? từ cánh/, '').replace(/(^|\. )(\p{Ll})/gu, (_, a, b) => a + b.toUpperCase());
}

export function makePlan(data, draft, {red = null} = {}) {
  const r = reader(data, draft), base = makePlay(data, draft), {has, me, team, enemies} = r, lanes = {...draft.allies, [draft.lane]: me};
  const ride = rideLines(data, draft), lead = starOf(draft) ?? ride?.host, roles = rolesOf(data, team, lanes, lead), edges = laneEdges(data, draft), behind = side => edges.filter(e => e.marks.slice(0, 3).filter(x => x === side).length > 1).flatMap(e => side < 0 ? e.us : e.them);
  // Người chơi đánh gần trong đội đánh xa, hoặc bám vào đồng đội, thì phần việc của mình khác với phần việc của cả đội.
  const part = !ride && data.core ? role(coreOf(data), me, draft.lane) : null, near = part?.near === true, seat = {me: draft.me, near, ride, post: part?.post === true};
  const path = junglePath(data, draft, red, edges), risk = adapt(data, draft), begin = spent => { const start = opening(data, draft, r, spent); return {start, lab: fightLines(data, draft, [risk?.problem, ...draft.lane === 'jungle' ? start : start.slice(0, 1)].join(' '), start.join(' '))}; };
  // Chiêu dùng để ngắt một chiêu cuối trong giao tranh chỉ có một việc: câu đầu trận nói về người khác thì dùng chiêu khác.
  const first = begin(), {foe: facer, said} = rival(data, draft), cut = first.lab?.stop, spent = cut && cut.who !== facer && said.own?.includes(cut.by) ? [cut.by] : [], {start, lab} = spent.length ? begin(spent) : first;
  const worry = lab?.spent ? adapt(data, draft, lab.spent) : risk, prey = lab?.target ?? preyOf(data, draft), usual = joins(lab, edges, draft.lane) && kindOf(data, draft, roles) === 'split' ? lab.kind : kindOf(data, draft, roles), kind = !lab?.kind || usual === 'split' || lab.kind === 'carry' && usual === 'poke' ? usual : lab.kind === 'cast' ? ['poke', 'carry'].includes(usual) ? usual : 'burst' : lab.kind, threats = threatsTo(data, draft, {...reserved(start, enemies), ...lab?.held, ...reserved((lab ?? ride)?.lines, enemies)}, lab, spent);
  // Người mà câu giao tranh dặn giữ cũng là người cả đội bảo vệ, trừ khi trận đang cho thấy người khác mạnh hơn hẳn.
  const tough = part?.tough >= 0.75, keep = lead ? null : keptOf(data, draft, lab, tough);
  if (keep) Object.assign(roles, rolesOf(data, team, lanes, keep));
  if (lab?.guard) lab.guard.keys = lab.keys ?? [];
  const locks = kitOffers(data, me)?.lock ?? has(me, 'cc'), carry = lab?.ward ? lab.ward : !ride && roles.carry && roles.carry !== me ? roles.carry : allyCarry(data, draft) ?? 'xạ thủ của đội', diver = lab?.guard?.rush ? lab.guard.rush[0] : enemies.find(n => has(n, 'dive')), thin = lab ? lab.thin : !enemies.length || isSquishyCarry(data, prey);
  // Lab đã chỉ ra ai mở giao tranh thì bảng phân công ghi đúng người đó; được dặn ở lại hoặc vào sau thì không phải mình.
  if (kind === 'open') roles.engage = me;
  else if (lab?.opener) roles.engage = lab.opener;
  else if (lab?.job && roles.engage === me) roles.engage = rolesOf(data, team.filter(n => n !== me), lanes, lead).engage ?? (draft.weak || ['guard', 'stay'].includes(lab.job) ? null : me);
  // Lối đánh của đội đọc sau khi đã biết nhiệm vụ, để hai phần không trái nhau.
  const splitter = kindOf(data, draft, roles) === 'split', duty = {...seat, ...ride ? {lanes} : dutyOf(data, draft, {lab, kind, prey, near, tough, hunts: splitter && kind !== 'split', engage: roles.engage, keep: lab?.ward ?? null})};
  const style = readTeam(data, team, enemies, lead ?? keep, {...duty, post: duty.post || seat.post, losing: behind(-1)}), theirs = readTeam(data, enemies, team, null, {...duty, post: duty.post || seat.post, losing: behind(1), facing: style?.way}), gaps = gapsOf(data, team, enemies, duty);
  const flank = flanker(data, draft);
  if (theirs) theirs.beat = flank(theirs.beat);
  // Người đẩy lẻ đánh điểm yếu theo hướng: kèo đấu tay đôi quyết định việc có thể rời đội hay không. Giữ kế hoạch riêng của các lối đánh hiện có.
  const matchSide = kind === 'split' && done(data, me) && vitalOf(coreOf(data), me) ? edges.find(l => l.lane === draft.lane) : null, sideFoe = matchSide?.them[0];
  const splitJob = sideFoe ? matchSide.edge > 0 ? `Đẩy đường xa buộc ${sideFoe} quay về giữ trụ, hội quân khi đội giao tranh.` : matchSide.edge < 0 ? `Chỉ đẩy đường xa khi rõ vị trí ${sideFoe}, hội quân trước khi đội giao tranh.` : `Buộc ${sideFoe} giữ đường xa, quay về khi đội tập hợp.` : 'Kéo địch sang đường xa, hội quân ngay khi đội giao tranh.';
  const job = kind !== 'split' && lab?.deed ? lab.deed : {
    open: `Mở giao tranh khi đồng đội ở gần, ưu tiên ${prey}.`, hold: `Đứng trước đỡ đòn cho ${carry}${diver ? `, chặn ${diver}` : ''}.`, carry: lab?.steady ?? 'Gây sát thương chính. Sống sót tới cuối giao tranh quan trọng hơn hạ gục nhanh.',
    burst: thin && lab?.lone && lab.kind === 'cast' && locks ? `Giữ chân ${prey} cho đồng đội hạ gục.` : thin ? `Kết liễu ${prey}, hạ gục một mục tiêu rồi rút lui.` : lab?.soft ? `Giao tranh cùng đội, hạ ${prey} trước rồi mới tới tuyến sau.` : `Địch không có mục tiêu mỏng: giao tranh cùng đội, dồn sát thương vào ${prey}.`, peel: ride ? `Giữ ${carry} sống sót tới cuối giao tranh.` : `Bảo vệ ${carry}${diver ? `, giữ ${locks ? 'khống chế' : 'chiêu'} cho ${diver}` : ''}.`,
    brawl: thin ? `Áp sát ${prey} cùng đồng đội, ${lab?.lasts ? 'đánh liên tục' : 'giữ chân'} tới khi hạ gục.` : `Dồn sát thương vào ${prey} cùng đội, không đuổi theo sâu.`,
    split: splitJob, poke: `Cấu rỉa từ xa, làm suy yếu ${prey} trước khi đội áp sát.`,
  }[kind];

  const across = LANES.filter(l => facing(l, draft.lane)).map(l => draft.enemies[l]).filter(Boolean);
  // Câu phối hợp không nhắc lại chiêu của đồng đội mà phần giao tranh vừa nói, và không giao việc khác cho chiêu đã dặn giữ lại.
  const saved = (lab ?? ride)?.lines.join(' ') ?? '', held = [...lab?.keys ?? [], ...[...saved.matchAll(/(?<!\p{L})giữ (?:([QWER]) và )?([QWER]) để/giu)].flatMap(x => [x[1], x[2]]).filter(Boolean)], keysOf = t => [...t.matchAll(/(?<![\p{L}'])[QWER](?![\p{L}'])/gu)].map(x => x[0]);
  const pair = (x => x ? bond(x, me, lab ?? {}) : null)(Object.entries(draft.allies).flatMap(([l, n]) => combos(data, me, n, me, [draft.lane, l])).sort((a, b) => b.w - a.w).find(x => !start.includes(x.text) && !(x.id === 'proc' && start.some(l => /đòn để/.test(l))) && bond(x, me, lab ?? {}) && !opensFirst(x, me, lab ?? {}) && !(['guard', 'stay'].includes(lab?.job) && /bạn áp sát/.test(x.text)) && !((lab?.nova || lab?.lance) && /bạn nối R/.test(bond(x, me, lab))) && !(lab && /^Bạn ngăn địch áp sát/.test(x.text)) && !(/^Bạn giữ chân/.test(x.text) && keysOf(x.text).some(k => saved.includes(`nối ${k} ngay`))) && !(x.text.startsWith('Bạn ') && keysOf(x.text).some(k => held.includes(k))) && !Object.values(draft.allies).some(n => x.text.startsWith(`${n} `) && keysOf(x.text).some(k => saved.includes(`${k} của ${n}`) || saved.includes(`${n} mở giao tranh bằng ${k}`)))));
  const power = powerOf(data, team), foe = powerOf(data, enemies);

  const mid = [style ? flank(style.goal) : 'Có mặt trước khi Rồng xuất hiện, không tới sau địch.'];
  // Mình không có khống chế, hoặc khống chế đã dành cho mục tiêu của mình, thì việc đó là của đồng đội.
  const busy = lab?.stream || /(?<!\p{L})giữ [QWER] tới khi/iu.test(`${base.fight} ${lab?.lines[0] ?? ''}`);
  if (theirs) mid.push(locks && !busy ? theirs.beat : theirs.beat.replace(/(giữ|dành) khống chế cho kẻ/, 'để đồng đội khống chế kẻ'));
  const late = [ride ? RIDE.late(ride, draft.allies.dragon) : lab?.lasts ? lab.lasts : kind === 'burst' && !thin ? `${lab?.soft ? '' : 'Địch không có mục tiêu mỏng: '}${lab?.soft ? 'Đi' : 'đi'} cùng đội, dồn sát thương vào tướng gần nhất, giữ một chiêu để tự vệ.` : kind === 'carry' && !team.some(n => has(n, 'front')) ? LATE.carry.replace('đi sau tướng đỡ đòn', 'giữ khoảng cách xa hơn') : LATE[kind], ...lab?.tail ? [lab.tail] : []];
  // Cách đối phó đội dị đã nói rõ nên đánh sớm hay muộn thì không thêm một câu khác về cùng việc đó.
  const peak = theirs?.shape === 'late' || theirs?.shape === 'guard' ? null : peakOf(data, team, enemies);
  const word = {early: 'Đội ta mạnh hơn ở đầu trận: chủ động giao tranh, tránh kéo dài trận đấu.', late: 'Đội ta mạnh về cuối trận: giữ trụ, trao đổi mục tiêu, chờ đủ trang bị.'}[peak] ?? null;
  const phases = [
    {id: 'early', title: 'Đầu trận', lines: path && start[0].startsWith('Ưu tiên gank') ? [ownLine(data, draft, r.self), ...start.slice(1)] : start}, {id: 'gank', title: path ? 'Đi rừng' : 'Phối hợp với rừng', lines: jungleTalk(data, draft, path, edges, red, start.join(' '))},
    {id: 'mid', title: 'Giữa trận', lines: mid}, {id: 'fight', title: 'Giao tranh', lines: [base.fight, ...(lab ?? ride)?.lines.slice(1).filter(l => !start.includes(l)) ?? [], ride ? null : pair].filter(Boolean)}, {id: 'late', title: 'Cuối trận', lines: late},
  ];
  const map = mapPlan(data, draft, {red, edges, path, roles, peak: peakOf(data, team, enemies), poking: has(me, 'poke') || theirs?.id === 'dive', near, ride: ride?.host ?? null});
  mid[0] = goalAt(mid[0], map.side, draft.lane);
  const [weak, strong] = selfLines(data, draft), [usualWeak, usualStrong] = ride ? RIDE.states(ride, threats.filter(t => facePlan(coreOf(data), draft, t.name)?.kills).map(t => t.name), leaveOf(coreOf(data), draft.me, enemies), prey) : kind === 'carry' && LANELESS[draft.lane] ? [LANELESS[draft.lane], STATES.carry[1]] : STATES[kind], mine = edges.find(l => l.lane === (draft.lane === 'support' ? 'dragon' : draft.lane)), beat = mine ? {marks: mine.marks, text: stageText(mine.marks, join(mine.them))} : null;
  return {
    ...base, bare: lab?.bare ?? base.fight, also: (lab ?? ride)?.lines[1] ?? null, ward: ride?.host ?? null, poke: ride?.poke ?? null, keep: lab?.ward ?? null, near: lab?.near ?? false, walls: lab?.walls ?? [], guard: ride?.guard ?? lab?.guard ?? null, locks, task: taskOf(data, {draft, kind, prey, thin, lab, ride, threats, carry, edges}), kind, win: style?.win ?? 'Giành lợi thế ở đường rồi chuyển thành lợi thế tại Rồng.', job, dont: (style?.shape ? style.avoid : gaps[0]?.text) ?? style?.avoid ?? 'Tránh đổi mạng khi chưa rõ vị trí rừng địch.',
    style: style?.plan ?? null, theirs, roles, gaps, phases, path, map, power: foe && team.length > 1 ? {us: power, them: foe, text: word} : null, threats, lanes: edges, beat, own: ownLine(data, draft, r.self), prey: enemies.length ? prey : null, thin, preyWhy: lab?.why ? `${upper(lab.why)}.` : null, states: {behind: weak ?? usualWeak, ahead: strong ?? usualStrong}, worry, pair, once: lab?.once ?? null, kept: lab?.kept ?? false, lead: lab?.lead ?? null, openBy: lab?.openBy ?? null, stream: lab?.stream ?? null, dusk: lab?.dusk ?? null, buys: {behind: nextBuys(data, draft, 'behind'), ahead: nextBuys(data, draft, 'ahead')},
  };
}

/** Thử thế trận có một tướng địch vượt trội: đối phó ra sao, món nào đáp ứng. */
export function whenFed(data, draft, plan, foe, spells = []) {
  const {tip, text, warn} = plan.threats.find(t => t.name === foe), own = faceLines(data, draft, foe, spells);
  // Đã mạnh rồi thì lời dặn cho đầu trận không còn dùng được; đội có người ngắt chiêu rồi thì không dặn ngắt lần nữa.
  const now = unbuy(doable(data, draft, foe, text))?.split(/(?<=\.) /).filter(s => !/đầu trận|sớm|kéo dài/.test(s) && !(tip?.includes('ngắt') && s.includes('ngắt'))).join(' '), said = [tip, now, warn].filter(Boolean);
  return {name: foe, lines: withDeed(data, draft, foe, own?.length ? own : said), ...answerTo(data, draft, foe)};
}

/** Cách chơi ngắn của một tướng khi chưa biết trận: dùng trong phần xem kỹ của gợi ý. */
export function howTo(data, name) {
  const {early: first, fight: then} = data.champions[name], s = then.replaceAll('{t}', 'mục tiêu mỏng nhất').replaceAll('{c}', 'chủ lực của đội');
  return [first, s[0].toUpperCase() + s.slice(1)];
}

/** Các câu đầu trận gắn với trận này. Khi đi rừng đã có lộ trình thì câu chung của tướng, trận nào cũng giống nhau, là thừa. */
export const specific = p => p.phases.find(x => x.id === 'early').lines.filter(l => !p.path || l !== p.own);
/** Bản chữ để chép gửi cho đồng đội. */
export function planText(data, draft, p) {
  const out = [`${draft.me}, ${LANE_VN[draft.lane]}`, `Hướng thắng: ${p.win}`, `Nhiệm vụ: ${p.task.title}.`, `Lưu ý: ${p.dont}`];
  const jobs = [['sát thương chính', p.roles.carry], ['mở giao tranh', p.roles.engage], ['bảo vệ', p.roles.peel]];
  const who = [...new Set(jobs.map(x => x[1]).filter(Boolean))].map(n => `${n} (${jobs.filter(x => x[1] === n).map(x => x[0]).join(', ')})`);
  if (who.length > 1) out.push(`Vai trò: ${who.join(', ')}.`);
  if (p.worry) out.push(`Điều chỉnh: ${p.worry.problem} ${p.worry.fix}`);
  const first = p.map.times.find(t => t.id === 'first');
  if (first) out.push(`Phút ${firstMinute(data)}: ${first.lines[0]}`);
  // Câu đã có ở một chặng bên dưới thì mục Đề phòng không nhắc lại.
  const steps = p.phases.map(x => [x.title, [x.id === 'early' ? p.beat?.text : null, ...x.id === 'early' ? specific(p) : x.lines].filter(Boolean)]), below = steps.flatMap(x => x[1]).join(' ');
  const t = p.threats[0], watch = t ? (t.met?.length ? t.met : [t.tip, t.text]).filter(x => x && !below.includes(x)) : [];
  if (watch.length) out.push(`Đề phòng: ${watch.join(' ')}`);
  for (const [title, l] of steps) if (l.length) out.push(`${title}: ${l.join(' ')}`);
  return out.join('\n');
}
