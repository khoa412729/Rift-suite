// Cách chơi trận này: bốn dòng chính (makePlay), rồi cả kế hoạch theo từng giai đoạn (makePlan). Chưa đủ thông tin thì không phán.
import {LANES, LANE_VN, damageOf, isSquishyCarry, join, facing, softTarget, carryOf} from './base.js';
import {versus} from './pick.js';
import {makeBuild} from './build.js';
import {handle, combos, duel, botLane, laneCombo, offLane, outranged, adapt} from './lab.js';
import {readTeam, peakOf, powerOf, rolesOf, gapsOf} from './team.js';

const MAX_WORDS = 25, MAX_BRIEF = 95;
const WHERE = {baron: 'Baron', mid: 'giữa', dragon: 'Rồng'};
const BOT = ['dragon', 'support'];
const words = s => s.split(/\s+/).length;
const fit = (lead, rest) => words(`${lead} ${rest}`) <= MAX_WORDS ? `${lead} ${rest}` : lead;

function reader(data, draft) {
  const has = (n, t) => Boolean(n) && data.champions[n].tags.includes(t);
  const allies = Object.values(draft.allies), enemies = Object.values(draft.enemies);
  return {has, allies, enemies, team: [draft.me, ...allies], me: draft.me, self: data.champions[draft.me]};
}

const preyOf = (data, draft) => softTarget(data, draft.enemies) ?? 'xạ thủ địch';
const allyCarry = (data, draft) => carryOf(data, draft.allies);

/** Câu về bộ chiêu ở đầu trận viết cho đường quen thuộc của tướng; đi đường khác, hoặc vào rừng mà câu nói chuyện ăn lính, thì dùng câu của Lab. */
const atHome = (data, {lane, me}, self) => Boolean(data.builds[me]?.[lane]) && !(lane === 'jungle' && /lính|cấu rỉa|trao đổi|đối thủ/i.test(self.early));
const ownLine = (data, draft, self) => atHome(data, draft, self) ? self.early : offLane(data, draft.me, draft.lane);

/** Đối thủ cùng đường cần nói tới trước, và lời khuyên của Lab về người đó: có câu dạy riêng thì theo câu ấy, sau đó tới cặp khắc chế. */
function rival(data, draft) {
  const {lane, me} = draft, bot = BOT.includes(lane), across = (bot ? BOT : [lane]).map(l => draft.enemies[l]).filter(Boolean), taught = data.duels.find(d => d[0] === me && across.includes(d[1]))?.[2];
  const edge = data.counters.filter(c => c.power > 1 && (c.by === me && across.includes(c.vs) || c.vs === me && across.includes(c.by))).sort((a, b) => b.power - a.power)[0];
  const foe = taught ? across[0] : edge ? edge.by === me ? edge.vs : edge.by : across.at(-1) ?? null;
  return {across, taught, edge, foe, said: foe ? handle(data, me, Object.values(draft.allies), foe, {alone: !bot && lane !== 'jungle'}) : {}};
}

/** Đầu trận: kèo với đúng đối thủ trước, rồi cách dùng bộ chiêu, rồi chiêu nào khắc chiêu nào. */
function opening(data, draft, r) {
  const {lane, me} = draft, {has, self} = r, own = ownLine(data, draft, self), bot = BOT.includes(lane), mate = bot ? draft.allies[lane === 'dragon' ? 'support' : 'dragon'] : null;
  const {across, taught, edge, said} = rival(data, draft), pairing = mate ? laneCombo(data, me, mate) : null, tip = said.plain ? null : said.tip ?? null;
  if (!across.length && lane !== 'jungle') return [own, pairing].filter(Boolean);
  if (edge) {
    const lost = edge.vs === me, lead = lane === 'jungle' ? lost ? `Tránh đối đầu với ${edge.by} trong rừng.` : `Chủ động giao tranh với ${edge.vs} trong rừng, bạn có lợi thế.` : lost ? `${edge.by} có lợi thế khi đấu tay đôi, chấp nhận nhường lính khi cần.` : `Gây áp lực lên ${edge.vs} từ sớm, bạn có lợi thế.`;
    return [fit(lead, own), taught ?? tip, pairing].filter(Boolean);
  }
  if (lane === 'jungle') {
    const best = Object.keys(WHERE).map(l => {
      const at = l === 'dragon' ? BOT : [l];
      return {l, prey: at.map(k => draft.enemies[k]).find(n => has(n, 'immobile') && isSquishyCarry(data, n)), help: at.map(k => draft.allies[k]).find(n => has(n, 'cc'))};
    }).filter(g => g.prey && g.help).sort((a, b) => has(b.help, 'engage') - has(a.help, 'engage'))[0];
    return [best ? fit(`Ưu tiên gank đường ${WHERE[best.l]}: ${best.prey} không có chiêu cơ động, ${best.help} có khống chế.`, own) : own, taught ?? tip].filter(Boolean);
  }
  const first = taught ?? (bot ? botLane(data, me, lane, mate, across) : duel(data, me, across[0]));
  return [first, atHome(data, draft, self) ? own : null, taught ? null : pairing ?? tip].filter(Boolean);
}

function watch(data, draft, {has, enemies, me}) {
  if (!enemies.length) return null;
  const carryish = isSquishyCarry(data, me), melee = !has(me, 'projectile') && !has(me, 'immobile');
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
  const mine = has(me, 'dps') && has(me, 'immobile');
  if (divers.length > 1 && (mine || carry)) {
    add(mine ? 2.5 : has(me, 'peel') ? 3 : 1.5, `Địch có ${join(divers.slice(0, 3))} chuyên áp sát: ${mine ? 'đứng gần đồng đội' : `đi cùng ${carry}`}, tránh đi lẻ.`);
  }
  if (has(me, 'split') && draft.lane === 'baron') add(2.8, 'Đẩy đường đối diện trước khi Rồng hoặc Baron xuất hiện để phân tán địch. Hội quân khi đội giao tranh.');
  const {ad, ap} = damageOf(data, team);
  if (team.length > 3 && count(enemies, 'front') > 1) {
    if (ap < 0.6) add(2.6, 'Đội gần như chỉ có sát thương vật lý, địch dễ lên giáp: giao tranh sớm, ưu tiên mục tiêu mỏng.');
    if (ad < 0.6) add(2.6, 'Đội gần như chỉ có sát thương phép, địch dễ lên kháng phép: giao tranh sớm, ưu tiên mục tiêu mỏng.');
  }
  const opener = has(me, 'engage') ? me : team.find(n => has(n, 'engage'));
  if (team.length > 3 && !opener) add(2.2, 'Đội thiếu tướng mở giao tranh: tới Rồng sớm, kiểm soát tầm nhìn và chờ địch chủ động.');
  const tempo = count(team, 'early') - count(team, 'late') - count(enemies, 'early') + count(enemies, 'late');
  if (team.length > 3 && enemies.length > 3) {
    if (tempo > 2) add(2, 'Đội ta mạnh hơn ở đầu trận: tranh Rồng đầu và Sứ Giả ở phút 6, tránh kéo dài trận đấu.');
    if (tempo < -2) add(2, 'Đội ta mạnh về cuối trận: nhường Rồng đầu khi thiếu người, chỉ vào hang khi đã có tầm nhìn.');
  }
  const wide = team.filter(n => has(n, 'aoe'));
  if (opener && wide.length > 2) add(1.8, `Giao tranh tại hang Rồng hoặc lối hẹp để chiêu của ${join(wide.slice(0, 3))} trúng cả nhóm.`);
  if (count(team, 'poke') > 2) add(1.7, 'Cấu rỉa quanh Rồng trước khi giành mục tiêu, tránh áp sát trước.');
  if (opener) {
    const lead = opener === me ? 'Bạn là tướng mở giao tranh, chỉ vào khi đồng đội ở gần. ' : said.startsWith('Để ') ? '' : `Để ${opener} mở giao tranh rồi cả đội phối hợp. `;
    add(1, `${lead}Sau khi thắng giao tranh, lấy ngay Rồng, Baron hoặc trụ.`);
  }
  return options.sort((a, b) => b.score - a.score)[0]?.text ?? null;
}

export function makePlay(data, draft) {
  const r = reader(data, draft), inFight = fight(data, draft, r);
  return {early: opening(data, draft, r)[0], watch: watch(data, draft, r), fight: inFight, goal: goal(data, draft, r, inFight)};
}

/** Các tướng địch, nguy hiểm với mình nhất đứng trước. */
function threatsTo(data, draft) {
  const {me, lane} = draft, allies = Object.values(draft.allies), has = (n, t) => data.champions[n].tags.includes(t), soft = isSquishyCarry(data, me);
  // Một chiêu chỉ dành được cho một người: đối thủ cùng đường giữ đúng lời khuyên ở đầu trận, sau đó tới người nguy hiểm nhất; người sau thì nói chiêu khác.
  const {foe: first, said} = rival(data, draft), used = [...said.own ?? []];
  return Object.entries(draft.enemies).map(([l, name]) => {
    const lost = versus(data, me, lane, {[l]: name}).filter(x => x.score < 0).reduce((s, x) => s - x.score, 0);
    const heat = lost + (has(name, 'dive') && soft ? 1 : 0) + (has(name, 'burst') ? 0.4 : 0) + (has(name, 'dps') ? 0.4 : 0) + (has(name, 'cc') && has(name, 'engage') ? 0.4 : 0) + (facing(l, lane) ? 0.6 : 0);
    return {name, lane: l, text: data.champions[name].threat, heat, high: heat >= 2};
  }).sort((a, b) => b.heat - a.heat).map(t => {
    const {tip, warn, own, plain} = t.name === first ? said : handle(data, me, allies, t.name, {soft, spent: used});
    if (own) used.push(...own);
    return {...t, tip: plain ? null : tip, warn};
  });
}

/** Từng đường: bên nào lợi, vì sao. Đường Rồng tính chung xạ thủ và hỗ trợ. */
function laneEdges(data, draft) {
  const us = {...draft.allies, [draft.lane]: draft.me}, out = [], early = n => (data.champions[n].tags.includes('early') ? 1 : 0) - (data.champions[n].tags.includes('late') ? 1 : 0);
  for (const group of [['baron'], ['jungle'], ['mid'], BOT]) {
    const a = group.filter(l => us[l]).map(l => [l, us[l]]), b = group.filter(l => draft.enemies[l]).map(l => [l, draft.enemies[l]]);
    if (!a.length || !b.length) continue;
    const direct = data.counters.flatMap(c => a.some(([, n]) => n === c.by) && b.some(([, n]) => n === c.vs) ? [{score: c.power, text: `${c.by} khắc chế ${c.vs}: ${c.why}.`}] : a.some(([, n]) => n === c.vs) && b.some(([, n]) => n === c.by) ? [{score: -c.power, text: `${c.by} khắc chế ${c.vs}: ${c.why}.`}] : []);
    const pace = a.reduce((s, [, n]) => s + early(n), 0) / a.length - b.reduce((s, [, n]) => s + early(n), 0) / b.length;
    // Ở đường Baron, đánh xa gặp cận chiến khó tiếp cận đáng giá hơn việc ai mạnh sớm.
    const [x, y] = [a[0][1], b[0][1]], reach = group[0] !== 'baron' ? 0 : outranged(data, x, y) ? -1 : outranged(data, y, x) ? 1 : 0, sum = direct.reduce((s, x) => s + x.score, 0) + (reach ? Math.max(-1, Math.min(1, pace)) + reach : pace);
    const edge = sum >= 1 ? 1 : sum <= -1 ? -1 : 0, top = direct.filter(x => Math.sign(x.score) === edge).sort((x, y) => Math.abs(y.score) - Math.abs(x.score))[0];
    const by = (l, way) => l.map(x => x[1]).sort((x, y) => way * (early(y) - early(x)))[0], strong = by(edge > 0 ? a : b, 1), slow = by(edge > 0 ? b : a, -1);
    out.push({lane: group[0], us: a.map(x => x[1]), them: b.map(x => x[1]), edge, why: top?.text ?? (!edge ? null : edge === reach ? `${edge > 0 ? x : y} đánh xa, ${edge > 0 ? y : x} khó tiếp cận.` : early(strong) <= 0 ? `${slow} yếu ở đầu trận.` : early(slow) < 0 ? `${strong} mạnh ở đầu trận, ${slow} cần thời gian để phát triển.` : `${strong} mạnh hơn ở đầu trận.`)});
  }
  return out;
}

/** Nên gank đường nào trước và bắt đầu từ bùa nào để dọn xong là tới đúng đường đó. */
function junglePath(data, draft, red, edges) {
  if (draft.lane !== 'jungle') return null;
  const has = (n, t) => Boolean(n) && data.champions[n].tags.includes(t);
  const rate = side => {
    const ls = side === 'dragon' ? BOT : ['baron'], prey = ls.map(l => draft.enemies[l]).filter(Boolean), help = ls.map(l => draft.allies[l]).filter(Boolean);
    return prey.reduce((s, n) => s + (has(n, 'immobile') ? 1.2 : 0) + (isSquishyCarry(data, n) ? 0.8 : 0) - (has(n, 'dashes') ? 0.5 : 0), 0) + help.reduce((s, n) => s + (has(n, 'cc') ? 1 : 0), 0) + (side === 'dragon' ? 0.4 : 0) + (edges.find(e => e.lane === side)?.edge ?? 0) * 0.3;
  };
  const gank = rate('dragon') >= rate('baron') ? 'dragon' : 'baron', from = gank === 'dragon' ? 'baron' : 'dragon', start = red ? red === from ? 'Đỏ' : 'Xanh' : null;
  const at = gank === 'dragon' ? BOT : ['baron'], prey = at.map(l => draft.enemies[l]).find(n => has(n, 'immobile')), help = at.map(l => draft.allies[l]).find(n => has(n, 'cc'));
  const reason = [prey && `${prey} không có chiêu cơ động`, help && `${help} có khống chế`].filter(Boolean).join(', ');
  return {gank, from, start, text: `Bắt đầu từ bùa ${start ? `${start} ` : ''}phía ${WHERE[from]}, sau đó gank ${LANE_VN[gank]}${reason ? `: ${reason}` : ''}.`};
}

const STATES = {
  open: ['Ở gần chủ lực để bảo vệ, chỉ mở giao tranh khi địch sai vị trí.', 'Đi trước kiểm soát tầm nhìn, tìm góc tiếp cận từ cánh.', 'Xâm nhập rừng địch, bắt lẻ rồi lấy mục tiêu lớn.'],
  hold: ['Đứng gần chủ lực, giữ khống chế cho kẻ áp sát.', 'Đi trước đồng đội tới Rồng, chiếm vị trí ở cửa hang.', 'Đi trước dẫn đội vây trụ, buộc địch lùi khỏi mục tiêu.'],
  carry: ['Ăn lính an toàn, đi cùng đội, tránh ra đường xa một mình.', 'Duy trì nhịp ăn lính, có mặt trước mỗi lượt Rồng.', 'Ép trụ cùng đội, tránh đi lẻ để không mất tiền thưởng.'],
  burst: ['Chờ địch đi lẻ, tránh lao vào nhóm đông.', 'Đẩy lính rồi rời khỏi tầm nhìn, tìm mục tiêu đi lẻ.', 'Gây áp lực liên tục, đổi mỗi mạng hạ gục thành trụ hoặc Rồng.'],
  peel: ['Cắm mắt gần căn cứ, bảo vệ chủ lực qua đợt giao tranh đầu.', 'Đi cùng chủ lực, giữ chiêu cho kẻ áp sát.', 'Cắm mắt sâu hơn, đi trước mở đường cho cả nhóm.'],
  split: ['Đẩy lính tới giữa đường rồi lùi, không qua sông khi chưa rõ vị trí địch.', 'Đẩy đường xa khi địch lộ diện ở phía đối diện.', 'Đẩy liên tục, buộc địch cử hai tướng ngăn chặn.'],
  poke: ['Dọn lính từ xa để giữ trụ, kéo dài trận đấu.', 'Cấu rỉa trước khi Rồng xuất hiện, hạn chế dùng chiêu lên lính.', 'Vây trụ và cấu rỉa, không để địch tiếp cận.'],
};
const LATE = {
  open: 'Một lượt mở giao tranh có thể quyết định trận đấu: chỉ vào khi đồng đội ở ngay phía sau.', hold: 'Đứng giữa địch và chủ lực, không truy đuổi xa để tuyến sau trống người.', carry: 'Bị hạ gục lúc này rất dễ dẫn tới thua trận: đi sau tướng đỡ đòn, không tự đi cắm mắt.', burst: 'Hạ gục một chủ lực địch rồi rút lui, không cần kéo dài giao tranh.',
  peel: 'Luôn ở cạnh chủ lực, kể cả khi đội đang truy đuổi.', split: 'Chỉ đẩy lẻ khi đội giữ được căn cứ và có đường rút an toàn.', poke: 'Giữ khoảng cách tối đa, dành một chiêu để chặn kẻ áp sát.',
};

function kindOf(data, draft, roles) {
  const has = t => data.champions[draft.me].tags.includes(t);
  if (roles.carry === draft.me && has('dps')) return 'carry';
  if (has('engage') && (roles.engage === draft.me || has('front'))) return 'open';
  if (has('peel')) return 'peel';
  if (has('split') && draft.lane === 'baron') return 'split';
  return has('dps') && !has('dive') ? 'carry' : has('burst') || has('dive') ? 'burst' : has('poke') ? 'poke' : has('front') ? 'hold' : 'carry';
}

/** Hai món mua ngay sau món đầu khi thắng thế hoặc thua thế. */
const buysOf = (data, draft, side) => makeBuild(data, draft, side).items.map(i => i.name).filter(n => !data.items[n].boots && data.items[n].group !== 'quest').slice(1, 3);

export function makePlan(data, draft, {red = null} = {}) {
  const r = reader(data, draft), base = makePlay(data, draft), {has, me, team, enemies} = r, lanes = {...draft.allies, [draft.lane]: me};
  const roles = rolesOf(data, team, lanes), kind = kindOf(data, draft, roles), style = readTeam(data, team, enemies), theirs = readTeam(data, enemies, team), gaps = gapsOf(data, team, enemies);
  const threats = threatsTo(data, draft), edges = laneEdges(data, draft), path = junglePath(data, draft, red, edges), prey = preyOf(data, draft);
  const carry = roles.carry && roles.carry !== me ? roles.carry : allyCarry(data, draft) ?? 'xạ thủ của đội', diver = enemies.find(n => has(n, 'dive')), thin = !enemies.length || isSquishyCarry(data, prey);
  if (kind === 'open') roles.engage = me;
  const job = {
    open: `Mở giao tranh khi đồng đội ở gần, ưu tiên ${prey}.`, hold: `Đứng trước đỡ đòn cho ${carry}${diver ? `, chặn ${diver}` : ''}.`, carry: 'Gây sát thương chính. Sống sót tới cuối giao tranh quan trọng hơn hạ gục nhanh.',
    burst: thin ? `Kết liễu ${prey}, hạ gục một mục tiêu rồi rút lui.` : `Địch không có mục tiêu mỏng: giao tranh cùng đội, dồn sát thương vào ${prey}.`, peel: `Bảo vệ ${carry}${diver ? `, giữ khống chế cho ${diver}` : ''}.`,
    split: 'Kéo địch sang đường xa, hội quân ngay khi đội giao tranh.', poke: `Cấu rỉa từ xa, làm suy yếu ${prey} trước khi đội áp sát.`,
  }[kind];

  const across = LANES.filter(l => facing(l, draft.lane)).map(l => draft.enemies[l]).filter(Boolean);
  const start = opening(data, draft, r), worry = adapt(data, draft), pair = Object.values(draft.allies).flatMap(n => combos(data, me, n)).sort((a, b) => b.w - a.w).find(x => !start.includes(x.text))?.text ?? null;
  const jungler = draft.enemies.jungle, mate = draft.allies.jungle, power = powerOf(data, team), foe = powerOf(data, enemies);
  const gank = [];
  if (path) gank.push(path.text);
  else {
    if (jungler) gank.push(has(jungler, 'early') ? `${jungler} thường gank sớm: cắm mắt từ cấp 2, lùi lại khi chưa rõ vị trí.` : `Không đẩy lính quá sông khi chưa rõ vị trí ${jungler}.`);
    if (mate) gank.push(has(me, 'cc') ? `Bạn có khống chế: gọi ${mate} hỗ trợ khi lính ở giữa đường.` : `Phối hợp ngay khi ${mate} tới gank, giữ chiêu cơ động cho thời điểm đó.`);
    if (!gank.length) gank.push('Cắm mắt bụi sông trước khi đẩy lính, lùi lại khi chưa rõ vị trí rừng địch.');
  }
  if (path && jungler) gank.push(has(jungler, 'early') && !has(me, 'early') ? `${jungler} mạnh hơn ở đầu trận: tránh đối đầu trong rừng, dọn phía đối diện.` : `Theo dõi ${jungler} ở phía đối diện, lấy rừng bên này khi địch lộ diện.`);

  const mid = [style ? style.goal : 'Có mặt trước khi Rồng xuất hiện, không tới sau địch.'];
  if (theirs) mid.push(theirs.beat);
  const late = [kind === 'burst' && !thin ? 'Địch không có mục tiêu mỏng: đi cùng đội, dồn sát thương vào tướng gần nhất, giữ một chiêu để tự vệ.' : kind === 'carry' && !team.some(n => has(n, 'front')) ? LATE.carry.replace('đi sau tướng đỡ đòn', 'giữ khoảng cách xa hơn') : LATE[kind]];
  // Cách đối phó đội dị đã nói rõ nên đánh sớm hay muộn thì không thêm một câu khác về cùng việc đó.
  const peak = theirs?.shape === 'late' || theirs?.shape === 'guard' ? null : peakOf(data, team, enemies);
  const word = {early: 'Đội ta mạnh hơn ở đầu trận: chủ động giao tranh, tránh kéo dài trận đấu.', late: 'Đội ta mạnh về cuối trận: giữ trụ, trao đổi mục tiêu, chờ đủ trang bị.'}[peak] ?? null;
  const phases = [
    {id: 'early', title: 'Đầu trận', lines: path && start[0].startsWith('Ưu tiên gank') ? [ownLine(data, draft, r.self), ...start.slice(1)] : start}, {id: 'gank', title: path ? 'Đi rừng' : 'Phối hợp với rừng', lines: gank.slice(0, 2)},
    {id: 'mid', title: 'Giữa trận', lines: mid}, {id: 'fight', title: 'Giao tranh', lines: [base.fight, pair].filter(Boolean)}, {id: 'late', title: 'Cuối trận', lines: late},
  ];
  const poking = has(me, 'poke') || theirs?.id === 'dive', objectives = [
    {when: 'Sắp xuất hiện', text: draft.lane === 'baron' ? 'Đẩy lính trước một phút, sau đó quyết định hội quân hoặc ở lại.' : draft.lane === 'jungle' ? 'Có mặt trước một phút, kiểm soát tầm nhìn và giữ Trừng Phạt.' : 'Đẩy lính trước một phút rồi di chuyển cùng đội.'},
    {when: 'Địch đang lấy', text: roles.engage ? `Chờ quái còn khoảng nửa máu rồi ${roles.engage === me ? '' : `để ${roles.engage} `}mở giao tranh.` : poking ? 'Cấu rỉa từ bên ngoài, không vào hang.' : `${draft.lane === 'jungle' ? 'Tranh cướp bằng Trừng Phạt' : 'Bảo vệ tướng đi rừng để tranh cướp'}, rút lui nếu kém quân số.`},
  ];
  const [behind, even, ahead] = STATES[kind];
  return {
    ...base, kind, win: style?.win ?? 'Giành lợi thế ở đường rồi chuyển thành lợi thế tại Rồng.', job, dont: (style?.shape ? style.avoid : gaps[0]?.text) ?? style?.avoid ?? 'Tránh đổi mạng khi chưa rõ vị trí rừng địch.',
    style: style?.plan ?? null, theirs, roles, gaps, phases, path, objectives, power: foe && team.length > 1 ? {us: power, them: foe, text: word} : null, threats, lanes: edges, states: {behind, even, ahead}, worry, pair, buys: {behind: buysOf(data, draft, 'behind'), ahead: buysOf(data, draft, 'ahead')},
  };
}

/** Những điều cần nhớ khi bước vào trận, gọn trong một màn: đấu đường, giao tranh, đề phòng ai hoặc điều chỉnh gì, thắng bằng cách nào. */
export function makeBrief(data, draft, plan) {
  const {lane} = draft, jungle = lane === 'jungle', across = LANES.filter(l => facing(l, lane)).map(l => draft.enemies[l]).filter(Boolean), worst = plan.threats.filter(t => across.includes(t.name))[0];
  const {lines: first} = plan.phases[0], next = plan.threats.find(t => t.name !== worst?.name), out = [];
  const edge = plan.lanes.find(l => l.them.some(n => across.includes(n)))?.edge ?? null, named = first.find(l => across.some(n => l.includes(n)));
  // Câu bắt buộc đứng đầu mỗi phần; câu phụ chỉ thêm khi cả trang còn chỗ, câu cần hơn được xét trước.
  const start = jungle ? [plan.path.text, named ?? worst?.tip ?? worst?.text ?? first[0]] : [first[0], ...worst && !named ? [worst.tip ?? worst.text] : []];
  out.push({title: jungle ? 'Đi rừng' : 'Đấu đường', who: across, edge, lines: [...new Set(start)]}, {title: 'Giao tranh', who: [], lines: [plan.fight]});
  if (plan.worry) out.push({title: 'Điều chỉnh', who: [], lines: [plan.worry.problem, plan.worry.fix]});
  else if (next) out.push({title: 'Đề phòng', who: [next.name], lines: [next.tip ?? next.text]});
  // Địch là đội dị thì cách đối phó đứng trước; đội thường thì nói cách thắng của đội mình trước.
  const {theirs} = plan, tail = theirs?.note ?? plan.power?.text ?? plan.dont;
  if (theirs?.shape) out.push({title: 'Hướng thắng', who: [], lines: [theirs.beat, theirs.note ?? plan.win]});
  else if (plan.style || plan.gaps.length) out.push({title: 'Hướng thắng', who: [], lines: [plan.win, tail]});
  const all = () => out.flatMap(x => x.lines), more = (at, text) => { if (text && out[at] && !all().includes(text) && words([...all(), text].join(' ')) <= MAX_BRIEF) out[at].lines.push(text); };
  if (!jungle) more(0, first.slice(1).find(l => l !== data.champions[draft.me].early) ?? first[1]);
  more(1, plan.pair);
  if (!plan.worry) more(2, next?.tip && next.text);
  // Quá dài thì bỏ câu cuối của phần cuối trước, rồi tới câu phụ của phần đầu: đó là những câu đọc lại được ở trang Kế hoạch.
  for (const at of [out.length - 1, 0]) if (words(all().join(' ')) > MAX_BRIEF + 15 && out[at].lines.length > 1) out[at].lines.pop();
  return out;
}

/** Cách chơi ngắn của một tướng khi chưa biết trận: dùng trong phần xem kỹ của gợi ý. */
export function howTo(data, name) {
  const {early: first, fight: then} = data.champions[name], s = then.replaceAll('{t}', 'mục tiêu mỏng nhất').replaceAll('{c}', 'chủ lực của đội');
  return [first, s[0].toUpperCase() + s.slice(1)];
}

/** Bản chữ để chép gửi cho đồng đội. */
export function planText(data, draft, p) {
  const out = [`${draft.me}, ${LANE_VN[draft.lane]}`, `Hướng thắng: ${p.win}`, `Nhiệm vụ: ${p.job}`, `Lưu ý: ${p.dont}`];
  const jobs = [['sát thương chính', p.roles.carry], ['mở giao tranh', p.roles.engage], ['bảo vệ', p.roles.peel]];
  const who = [...new Set(jobs.map(x => x[1]).filter(Boolean))].map(n => `${n} (${jobs.filter(x => x[1] === n).map(x => x[0]).join(', ')})`);
  if (who.length > 1) out.push(`Vai trò: ${who.join(', ')}.`);
  if (p.worry) out.push(`Điều chỉnh: ${p.worry.problem} ${p.worry.fix}`);
  if (p.threats.length) out.push(`Đề phòng: ${[p.threats[0].tip, p.threats[0].text].filter(Boolean).join(' ')}`);
  for (const x of p.phases) out.push(`${x.title}: ${x.lines.join(' ')}`);
  return out.join('\n');
}
