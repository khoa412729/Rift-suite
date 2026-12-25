// Cách chơi trận này: bốn dòng chính (makePlay), rồi cả kế hoạch theo từng giai đoạn (makePlan). Chưa đủ thông tin thì không phán.
import {LANES, LANE_VN, damageOf, isSquishyCarry, join, facing} from './base.js';
import {versus} from './pick.js';
import {bestStyle, powerOf, rolesOf, gapsOf} from './team.js';

const MAX_WORDS = 25;
const WHERE = {baron: 'Baron', mid: 'giữa', dragon: 'Rồng'};
const BOT = ['dragon', 'support'];
const words = s => s.split(/\s+/).length;
const fit = (lead, rest) => words(`${lead} ${rest}`) <= MAX_WORDS ? `${lead} ${rest}` : lead;

function reader(data, draft) {
  const has = (n, t) => Boolean(n) && data.champions[n].tags.includes(t);
  const allies = Object.values(draft.allies), enemies = Object.values(draft.enemies);
  return {has, allies, enemies, team: [draft.me, ...allies], me: draft.me, self: data.champions[draft.me]};
}

/** Người đáng nhắm nhất bên địch: gây nhiều sát thương, mỏng, không có chiêu chạy. */
function softTarget(data, draft, {has}) {
  const worth = ([lane, n]) => (isSquishyCarry(data, n) ? 2 : 0) + (has(n, 'immobile') ? 1.5 : 0) + (has(n, 'dps') ? 1 : 0) + (lane === 'dragon' ? 1 : lane === 'mid' ? 0.5 : 0) - (has(n, 'front') ? 3 : 0);
  return Object.entries(draft.enemies).sort((a, b) => worth(b) - worth(a))[0]?.[1] ?? 'xạ thủ địch';
}

/** Đồng đội cần giữ mạng nhất. */
function allyCarry(data, draft, {has, allies}) {
  return draft.allies.dragon ?? allies.find(n => has(n, 'dps') && !has(n, 'front')) ?? allies.find(n => isSquishyCarry(data, n)) ?? null;
}

function early(data, draft, r) {
  const {lane, me} = draft, {has, self} = r;
  const across = (BOT.includes(lane) ? BOT : [lane]).map(l => draft.enemies[l]).filter(Boolean);
  const edge = data.counters.filter(c => c.power > 1 && (c.by === me && across.includes(c.vs) || c.vs === me && across.includes(c.by))).sort((a, b) => b.power - a.power)[0];
  if (edge?.vs === me) return fit(lane === 'jungle' ? `Tránh gặp ${edge.by} trong rừng.` : `${edge.by} đang có lợi khi đánh tay đôi, nhường lính cũng được.`, self.early);
  if (edge) return fit(lane === 'jungle' ? `Gặp ${edge.vs} trong rừng cứ đánh, bạn có lợi.` : `Ép ${edge.vs} từ sớm, bạn đang có lợi.`, self.early);
  if (lane === 'jungle') {
    const best = Object.keys(WHERE).map(l => {
      const at = l === 'dragon' ? BOT : [l];
      return {l, prey: at.map(k => draft.enemies[k]).find(n => has(n, 'immobile') && isSquishyCarry(data, n)), help: at.map(k => draft.allies[k]).find(n => has(n, 'cc'))};
    }).filter(g => g.prey && g.help).sort((a, b) => has(b.help, 'engage') - has(a.help, 'engage'))[0];
    if (best) return fit(`Gank đường ${WHERE[best.l]} trước: ${best.prey} không có chiêu chạy, ${best.help} giữ được người.`, self.early);
  }
  if (across.length && has(me, 'late') && !has(me, 'early')) {
    const strong = across.find(n => has(n, 'early'));
    if (strong) return fit(`${strong} mạnh sớm hơn bạn, giữ máu chờ có đồ.`, self.early);
  }
  return self.early;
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
  const carry = allyCarry(data, draft, r) ?? (draft.lane === 'dragon' ? 'đồng đội' : 'xạ thủ của đội');
  const line = self.fight.replaceAll('{t}', softTarget(data, draft, r)).replaceAll('{c}', carry);
  const text = line[0].toUpperCase() + line.slice(1);
  const opener = allies.find(n => has(n, 'engage') && has(n, 'front'));
  if (!opener || ['engage', 'peel', 'front'].some(t => has(me, t)) || /^(Đợi|Để|Vào sau)/.test(text)) return text;
  const lead = `Để ${opener} vào trước.`;
  return words(`${lead} ${text}`) <= MAX_WORDS ? `${lead} ${text}` : text;
}

function goal(data, draft, r, said) {
  const {has, allies, enemies, team, me} = r;
  if (allies.length < 2 || enemies.length < 2) return null;
  const count = (l, t) => l.filter(n => has(n, t)).length, options = [];
  const add = (score, text) => options.push({score, text});
  const divers = enemies.filter(n => has(n, 'dive')), carry = allyCarry(data, draft, r);
  const mine = has(me, 'dps') && has(me, 'immobile');
  if (divers.length > 1 && (mine || carry)) {
    add(mine ? 2.5 : has(me, 'peel') ? 3 : 1.5, `Địch có ${join(divers.slice(0, 3))} chuyên lao vào: ${mine ? 'đứng sát đội' : `đi sát ${carry}`}, không ai đi lẻ.`);
  }
  if (has(me, 'split') && draft.lane === 'baron') add(2.8, 'Trước khi Rồng hoặc Baron ra, đẩy đường phía bên kia để kéo người. Đội đánh lớn thì về nhập đội.');
  const {ad, ap} = damageOf(data, team);
  if (team.length > 3 && count(enemies, 'front') > 1) {
    if (ap < 0.6) add(2.6, 'Đội toàn sát thương vật lý, địch dễ lên giáp: đánh sớm, hạ người mỏng trước.');
    if (ad < 0.6) add(2.6, 'Đội toàn sát thương phép, địch dễ lên kháng phép: đánh sớm, hạ người mỏng trước.');
  }
  const opener = has(me, 'engage') ? me : team.find(n => has(n, 'engage'));
  if (team.length > 3 && !opener) add(2.2, 'Đội không có người mở giao tranh: tới Rồng sớm, có mắt rồi đợi địch vào trước.');
  const tempo = count(team, 'early') - count(team, 'late') - count(enemies, 'early') + count(enemies, 'late');
  if (team.length > 3 && enemies.length > 3) {
    if (tempo > 2) add(2, 'Đội bạn mạnh sớm hơn: tranh Rồng đầu và Sứ Giả ở phút 6, đừng để trận kéo dài.');
    if (tempo < -2) add(2, 'Đội bạn mạnh về sau: thiếu người thì nhường Rồng đầu, chỉ vào hang khi đã có mắt.');
  }
  const wide = team.filter(n => has(n, 'aoe'));
  if (opener && wide.length > 2) add(1.8, `Ép đánh ở hang Rồng hoặc lối hẹp để chiêu của ${join(wide.slice(0, 3))} trúng cả nhóm.`);
  if (count(team, 'poke') > 2) add(1.7, 'Rỉa quanh Rồng cho địch yếu máu rồi mới ăn, đừng lao vào trước.');
  if (opener) {
    const lead = opener === me ? 'Bạn là người mở, chỉ vào khi đội đứng gần. ' : said.startsWith('Để ') ? '' : `Để ${opener} mở trước rồi cả đội vào theo. `;
    add(1, `${lead}Thắng giao tranh xong ăn ngay Rồng, Baron hoặc trụ.`);
  }
  return options.sort((a, b) => b.score - a.score)[0]?.text ?? null;
}

export function makePlay(data, draft) {
  const r = reader(data, draft), inFight = fight(data, draft, r);
  return {early: early(data, draft, r), watch: watch(data, draft, r), fight: inFight, goal: goal(data, draft, r, inFight)};
}

/** Các tướng địch, nguy hiểm với mình nhất đứng trước. */
function threatsTo(data, draft) {
  const {me, lane} = draft, has = (n, t) => data.champions[n].tags.includes(t), soft = isSquishyCarry(data, me);
  return Object.entries(draft.enemies).map(([l, name]) => {
    const lost = versus(data, me, lane, {[l]: name}).filter(x => x.score < 0).reduce((s, x) => s - x.score, 0);
    const heat = lost + (has(name, 'dive') && soft ? 1 : 0) + (has(name, 'burst') ? 0.4 : 0) + (has(name, 'dps') ? 0.4 : 0) + (has(name, 'cc') && has(name, 'engage') ? 0.4 : 0) + (facing(l, lane) ? 0.6 : 0);
    return {name, lane: l, text: data.champions[name].threat, heat, high: heat >= 2};
  }).sort((a, b) => b.heat - a.heat);
}

/** Từng đường: bên nào lợi, vì sao. Đường Rồng tính chung xạ thủ và hỗ trợ. */
function laneEdges(data, draft) {
  const us = {...draft.allies, [draft.lane]: draft.me}, out = [], early = n => (data.champions[n].tags.includes('early') ? 1 : 0) - (data.champions[n].tags.includes('late') ? 1 : 0);
  for (const group of [['baron'], ['jungle'], ['mid'], BOT]) {
    const a = group.filter(l => us[l]).map(l => [l, us[l]]), b = group.filter(l => draft.enemies[l]).map(l => [l, draft.enemies[l]]);
    if (!a.length || !b.length) continue;
    const direct = data.counters.flatMap(c => a.some(([, n]) => n === c.by) && b.some(([, n]) => n === c.vs) ? [{score: c.power, text: `${c.by} khắc ${c.vs}: ${c.why}.`}] : a.some(([, n]) => n === c.vs) && b.some(([, n]) => n === c.by) ? [{score: -c.power, text: `${c.by} khắc ${c.vs}: ${c.why}.`}] : []);
    const pace = a.reduce((s, [, n]) => s + early(n), 0) / a.length - b.reduce((s, [, n]) => s + early(n), 0) / b.length, sum = direct.reduce((s, x) => s + x.score, 0) + pace;
    const edge = sum >= 1 ? 1 : sum <= -1 ? -1 : 0, top = direct.filter(x => Math.sign(x.score) === edge).sort((x, y) => Math.abs(y.score) - Math.abs(x.score))[0];
    const strong = (edge > 0 ? a : b).map(x => x[1]).sort((x, y) => early(y) - early(x))[0];
    const level = group[0] === 'jungle' ? 'Ngang nhau, bên nào có đường tới giúp trước thì lợi.' : 'Ngang nhau, rừng bên nào tới trước thì lợi.';
    out.push({lane: group[0], us: a.map(x => x[1]), them: b.map(x => x[1]), edge, why: top?.text ?? (edge ? `${strong} mạnh sớm hơn.` : level)});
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
  const reason = [prey && `${prey} không có chiêu chạy`, help && `${help} giữ được người`].filter(Boolean).join(', ');
  return {gank, from, start, text: `Bắt đầu từ bùa ${start ? `${start} ` : ''}phía ${WHERE[from]}, dọn dần rồi gank ${LANE_VN[gank]}${reason ? `: ${reason}` : ''}.`};
}

const STATES = {
  open: ['Đứng gần chủ lực để giữ, chỉ mở khi địch bước lệch.', 'Đi trước dọn mắt, tìm góc vào từ cạnh.', 'Ép vào rừng địch, bắt ai đi lẻ rồi lấy mục tiêu.'],
  carry: ['Ăn lính an toàn, đi cùng đội, đừng ra đường xa một mình.', 'Giữ nhịp ăn lính, có mặt trước mỗi con Rồng.', 'Ép trụ cùng đội, đừng đi lẻ để mất tiền thưởng.'],
  burst: ['Chờ địch đi lẻ, đừng lao vào nhóm đông.', 'Đẩy lính xong thì biến mất khỏi bản đồ, tìm người lẻ.', 'Ép người yếu máu liên tục, mỗi mạng đổi ra trụ hoặc Rồng.'],
  peel: ['Cắm mắt gần nhà, giữ chủ lực sống qua đợt đầu.', 'Đi cặp với chủ lực, dành chiêu cho người lao vào.', 'Cắm mắt sâu hơn, đi trước mở đường cho cả nhóm.'],
  split: ['Đẩy lính tới giữa đường rồi lùi, đừng qua sông khi không thấy địch.', 'Đẩy đường xa khi địch lộ mặt bên kia.', 'Đẩy liên tục, bắt địch cử hai người ra chặn.'],
  poke: ['Dọn lính từ xa giữ trụ, kéo dài trận.', 'Rỉa trước khi Rồng ra, đừng dùng hết chiêu vào lính.', 'Vây trụ mà rỉa, đừng cho địch lại gần.'],
};
const LATE = {
  open: 'Một pha mở là quyết định cả trận: chưa thấy đội ở sau lưng thì đừng vào.', carry: 'Bạn chết là thua: luôn đi sau người đỡ đòn, đừng tự đi cắm mắt.', burst: 'Canh hạ đúng một chủ lực địch rồi rút, không cần giết hết.',
  peel: 'Đừng rời chủ lực nửa bước, kể cả khi đang đuổi thắng.', split: 'Chỉ đẩy lẻ khi đội giữ được nhà và bạn có đường về an toàn.', poke: 'Đứng xa hết mức, giữ một chiêu để chặn người lao vào.',
};

function kindOf(data, draft, roles) {
  const has = t => data.champions[draft.me].tags.includes(t);
  if (roles.carry === draft.me && has('dps')) return 'carry';
  if (roles.engage === draft.me || has('engage') && has('front')) return 'open';
  if (has('peel')) return 'peel';
  if (has('split') && draft.lane === 'baron') return 'split';
  return has('dps') && !has('dive') ? 'carry' : has('burst') || has('dive') ? 'burst' : has('poke') ? 'poke' : has('front') ? 'open' : 'carry';
}

export function makePlan(data, draft, {red = null} = {}) {
  const r = reader(data, draft), base = makePlay(data, draft), {has, me, team, enemies} = r, lanes = {...draft.allies, [draft.lane]: me};
  const roles = rolesOf(data, team, lanes), kind = kindOf(data, draft, roles), style = bestStyle(data, team), theirs = bestStyle(data, enemies), gaps = gapsOf(data, team);
  const threats = threatsTo(data, draft), edges = laneEdges(data, draft), path = junglePath(data, draft, red, edges), prey = softTarget(data, draft, r);
  const carry = roles.carry && roles.carry !== me ? roles.carry : allyCarry(data, draft, r) ?? 'xạ thủ của đội', diver = enemies.find(n => has(n, 'dive'));
  if (kind === 'open') roles.engage = me;
  const job = {
    open: `Bạn là người mở: chỉ vào khi đội đứng gần, nhắm ${prey}.`, carry: 'Bạn là chủ lực: sống tới cuối giao tranh quan trọng hơn giết nhanh.',
    burst: `Bạn là người kết liễu: tìm ${prey}, xong một người thì rút.`, peel: `Bạn giữ ${carry} sống${diver ? `, dành khống chế cho ${diver}` : ''}.`,
    split: 'Bạn kéo người ở đường xa, đội đánh lớn thì về ngay.', poke: `Bạn rỉa máu từ xa, làm ${prey} yếu trước khi đội vào.`,
  }[kind];

  const across = LANES.filter(l => facing(l, draft.lane)).map(l => draft.enemies[l]).filter(Boolean);
  const duels = data.duels.filter(d => d[0] === me && across.includes(d[1])).map(d => d[2]);
  const jungler = draft.enemies.jungle, mate = draft.allies.jungle, power = powerOf(data, team), foe = powerOf(data, enemies);
  const gank = [];
  if (path) gank.push(path.text);
  else {
    if (jungler) gank.push(has(jungler, 'early') ? `${jungler} hay gank sớm: cắm mắt lúc cấp 2, lùi khi không thấy.` : `Chưa thấy ${jungler} trên bản đồ thì đừng đẩy lính quá sông.`);
    if (mate) gank.push(has(me, 'cc') ? `Bạn có khống chế: gọi ${mate} ghé khi lính ở nửa đường.` : `${mate} tới thì đánh luôn, để dành chiêu chạy tới lúc đó.`);
    if (!gank.length) gank.push('Cắm mắt bụi sông trước khi đẩy lính, lùi khi không thấy rừng địch.');
  }
  if (path && jungler) gank.push(has(jungler, 'early') && !has(me, 'early') ? `${jungler} mạnh sớm hơn: tránh đụng trong rừng, dọn phía đối diện.` : `Để ý ${jungler} ở phía đối diện, thấy lộ mặt là ăn rừng bên này.`);

  const mid = [style ? style.goal : 'Có mặt trước khi Rồng ra, đừng tới sau địch.'];
  if (theirs) mid.push(theirs.beat);
  const late = [LATE[kind]];
  let word = null;
  if (team.length > 3 && enemies.length > 3) {
    const d = power.map((x, i) => x - foe[i]);
    word = d[0] - d[2] > 0.55 ? 'Đội bạn mạnh sớm hơn: đánh nhanh, đừng để trận kéo dài.' : d[2] - d[0] > 0.55 ? 'Đội bạn mạnh về sau: giữ trụ, đổi mục tiêu, chờ đủ đồ.' : 'Hai đội mạnh yếu gần như nhau, bên nào lấy mục tiêu gọn hơn thì thắng.';
  }
  const phases = [
    {id: 'early', title: 'Đầu trận', lines: [path && base.early.startsWith('Gank đường') ? r.self.early : base.early, ...duels.slice(0, 1)]}, {id: 'gank', title: path ? 'Đi rừng' : 'Phối hợp với rừng', lines: gank.slice(0, 2)},
    {id: 'mid', title: 'Giữa trận', lines: mid}, {id: 'fight', title: 'Giao tranh', lines: [base.fight, base.watch && `Dè nhất: ${threats[0].name}.`].filter(Boolean)}, {id: 'late', title: 'Cuối trận', lines: late},
  ];
  const poking = has(me, 'poke') || theirs?.id === 'dive', objectives = [
    {when: 'Rồng sắp ra', text: draft.lane === 'baron' ? 'Đẩy lính đường mình trước một phút, rồi mới tính về hay ở lại.' : draft.lane === 'jungle' ? 'Tới trước một phút, dọn mắt và giữ Trừng Phạt.' : 'Đẩy lính đường mình trước một phút rồi tới cùng nhau.'},
    {when: 'Hơn người', text: 'Vào hang ngay, đừng đuổi theo mạng lẻ.'},
    {when: 'Thiếu người', text: 'Bỏ con này, đổi lấy trụ hoặc rừng phía bên kia.'},
    {when: 'Địch đang ăn', text: roles.engage ? `Chờ còn khoảng nửa máu rồi ${roles.engage === me ? 'bạn' : roles.engage} mới mở.` : poking ? 'Đứng ngoài rỉa máu, đừng chui vào hang.' : 'Canh cướp bằng Trừng Phạt, không đủ người thì thôi.'},
  ];
  const [behind, even, ahead] = STATES[kind];
  return {
    ...base, kind, win: style?.win ?? 'Thắng đường mình trước, rồi mang lợi thế đó tới Rồng.', job, dont: gaps[0]?.text ?? style?.avoid ?? 'Đừng đổi mạng khi chưa biết rừng địch ở đâu.',
    style: style?.name ?? null, roles, gaps, phases, path, objectives, power: foe && team.length > 1 ? {us: power, them: foe, text: word} : null, threats, lanes: edges, states: {behind, even, ahead},
  };
}

/** Cách chơi ngắn của một tướng khi chưa biết trận: dùng trong phần xem kỹ của gợi ý. */
export function howTo(data, name) {
  const {early: first, fight: then} = data.champions[name], s = then.replaceAll('{t}', 'người mỏng nhất').replaceAll('{c}', 'chủ lực của đội');
  return [first, s[0].toUpperCase() + s.slice(1)];
}

/** Bản chữ để chép gửi cho đồng đội. */
export function planText(data, draft, p) {
  const out = [`${draft.me}, ${LANE_VN[draft.lane]}`, `Cách thắng: ${p.win}`, `Việc của mình: ${p.job}`, `Tránh: ${p.dont}`];
  const who = [['gánh', p.roles.carry], ['mở', p.roles.engage], ['bảo vệ', p.roles.peel]].filter(x => x[1]).map(([k, n]) => `${n} ${k}`);
  if (who.length > 1) out.push(`Vai trò: ${who.join(', ')}.`);
  for (const x of p.phases) out.push(`${x.title}: ${x.lines.join(' ')}`);
  return out.join('\n');
}
