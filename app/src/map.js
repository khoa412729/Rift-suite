// Bản đồ theo thời gian: đi rừng từ đâu, phút nào làm gì, chọn phía nào khi hai mục tiêu cùng xuất hiện, rừng địch dễ tới đâu, cắm mắt chỗ nào.
// Mốc thời gian lấy từ data/map.json. Chưa biết đủ tướng để kết luận thì bỏ mốc đó, không nói câu chung chung.
import {BOT, LANE_VN, has, join, wordCount, isSquishyCarry} from './base.js';
import {makeBuild} from './build.js';
import {rhythm} from './lab.js';

export const WHERE = {baron: 'Baron', mid: 'giữa', dragon: 'Rồng'};
const MAX = 25, HARD = /stun|knockup|pull|fear|charm|taunt|root|suppress|trap/;
const at = lane => BOT.includes(lane) ? BOT : [lane];
const on = (team, lane) => at(lane).map(l => team[l]).filter(Boolean);

/** Một đường dễ bị gank tới đâu: người ở đó khó thoát, người phối hợp có khống chế. */
function exposed(data, lane, prey, help) {
  const is = (n, t) => has(data, n, t);
  return on(prey, lane).reduce((s, n) => s + (is(n, 'immobile') ? 1.2 : 0) + (isSquishyCarry(data, n) ? 0.8 : 0) - (is(n, 'dashes') ? 0.5 : 0), 0) + on(help, lane).reduce((s, n) => s + (is(n, 'cc') ? 1 : 0), 0) + (lane === 'dragon' ? 0.4 : 0);
}
function because(data, lane, prey, help, me) {
  const slow = on(prey, lane).find(n => has(data, n, 'immobile')), hold = on(help, lane).find(n => has(data, n, 'cc'));
  return [slow && `${slow === me ? 'bạn' : slow} không có chiêu cơ động`, hold && `${hold} có khống chế`].filter(Boolean);
}

const CLEAR = {gank: 'đủ cấp 3 thì gank', clear: 'dọn hết một vòng rồi gank', five: 'dọn rừng tới cấp 5 rồi mới gank'};
/** Nên gank đường nào trước và bắt đầu từ bùa nào để dọn xong là tới đúng đường đó. */
export function junglePath(data, draft, red, edges) {
  if (draft.lane !== 'jungle') return null;
  const rate = side => exposed(data, side, draft.enemies, draft.allies) + (edges.find(e => e.lane === side)?.edge ?? 0) * 0.3;
  const gank = rate('dragon') >= rate('baron') ? 'dragon' : 'baron', from = gank === 'dragon' ? 'baron' : 'dragon', start = red ? red === from ? 'Đỏ' : 'Xanh' : null, why = because(data, gank, draft.enemies, draft.allies);
  const say = l => `Bắt đầu từ ${start ? `Bùa ${start}` : 'bùa'} phía ${WHERE[from]}, ${CLEAR[rhythm(data, draft.me).clear]} ${LANE_VN[gank]}${l.length ? `: ${l.join(', ')}` : ''}.`;
  return {gank, from, start, text: [why, why.slice(0, 1), []].map(say).find(s => wordCount(s) <= MAX)};
}

/** So với rừng địch ở cấp 3–4. Bị khắc chế thì không bao giờ tính là mạnh hơn, để không khuyên vừa tránh vừa tranh. */
function duelOf(data, draft, edges) {
  const us = {...draft.allies, [draft.lane]: draft.me}, foe = draft.enemies.jungle, m = edges.find(e => e.lane === 'jungle')?.marks[1] ?? 0;
  return data.counters.some(c => c.power > 1 && c.by === foe && c.vs === us.jungle) ? Math.min(m, 0) : m;
}

/** Hai câu về rừng ở đầu trận. Người đi rừng: đi đâu, đối đầu hay tránh rừng địch. Người đi đường: rừng địch gank lúc nào. */
export function jungleTalk(data, draft, path, edges) {
  const {me, allies, enemies} = draft, foe = enemies.jungle, mate = allies.jungle;
  if (path) {
    const m = duelOf(data, draft, edges), side = ['dragon', 'baron'].find(l => edges.find(e => e.lane === l)?.marks[1] > 0) ?? path.gank, lane = on(allies, side);
    return [path.text, foe && (m < 0 ? `${foe} mạnh hơn ở đầu trận: tránh đối đầu trong rừng, dọn phía đối diện.` : m > 0 ? `Bạn mạnh hơn ${foe} ở cấp 3–4: xâm nhập rừng địch phía ${WHERE[side]}${lane.length ? ` khi ${join(lane)} đã đẩy lính` : ''}.` : `Theo dõi ${foe} ở phía đối diện, lấy rừng bên này khi địch lộ diện.`)].filter(Boolean);
  }
  const wait = foe && {gank: `${foe} thường gank từ cấp 3: cắm mắt bụi sông sớm, lùi lại khi chưa rõ vị trí.`, clear: `Không đẩy lính quá sông khi chưa rõ vị trí ${foe}.`, five: `${foe} cần dọn rừng tới cấp 5: tận dụng vài phút đầu, đề phòng gank sau đó.`}[rhythm(data, foe).clear];
  const call = mate && (has(data, me, 'cc') ? `Bạn có khống chế: gọi ${mate} hỗ trợ khi lính ở giữa đường.` : `Phối hợp ngay khi ${mate} tới gank, giữ chiêu cơ động cho thời điểm đó.`);
  return [wait, call].some(Boolean) ? [wait, call].filter(Boolean) : ['Cắm mắt bụi sông trước khi đẩy lính, lùi lại khi chưa rõ vị trí rừng địch.'];
}

/** Rồng và Sứ Giả xuất hiện cùng lúc ở hai phía: đường nào mạnh hơn ở cấp 5 thì lấy mục tiêu bên đó. */
function firstPick(data, draft, edges, peak) {
  const us = {...draft.allies, [draft.lane]: draft.me}, mark = l => edges.find(e => e.lane === l)?.marks[2], bot = mark('dragon'), top = mark('baron');
  if (bot === undefined || top === undefined) return null;
  const name = n => n === draft.me ? 'bạn' : n, foe = draft.enemies.jungle, jungle = edges.find(e => e.lane === 'jungle')?.marks[2] ?? 0;
  if (bot < 0 && top < 0) return {side: null, text: `Đường Baron và đường Rồng đều yếu hơn ở cấp 5: chỉ lấy mục tiêu khi ${foe ?? 'rừng địch'} lộ diện ở phía đối diện.`};
  if (bot > top) return {side: 'dragon', text: bot > 0 ? `Tranh Rồng: đường Rồng mạnh hơn ở cấp 5, ${name(us.baron)} chỉ cần giữ trụ.` : 'Tranh Rồng: đường Rồng cân sức, đường Baron yếu hơn nên khó giành Sứ Giả.'};
  if (top > bot) return {side: 'baron', text: bot < 0 ? top > 0 ? 'Đổi Rồng lấy Sứ Giả: đường Baron mạnh hơn, đường Rồng yếu hơn ở cấp 5.' : 'Ưu tiên Sứ Giả: đường Rồng yếu hơn ở cấp 5, tránh giao tranh ở hang Rồng.' : `Tranh Sứ Giả: đường Baron mạnh hơn ở cấp 5, ${join(on(us, 'dragon').map(name))} giữ trụ phía Rồng.`};
  if (bot > 0) return {side: 'dragon', text: 'Đường Baron và đường Rồng đều mạnh hơn ở cấp 5: lấy Rồng trước rồi chuyển sang Sứ Giả.'};
  if (has(data, us.baron, 'split')) return {side: 'baron', text: `Hai phía cân sức: ưu tiên Sứ Giả để phá trụ sớm, mở đường cho ${name(us.baron)} đẩy lẻ.`};
  if (peak === 'early') return {side: 'baron', text: 'Hai phía cân sức, đội ta mạnh ở đầu trận: ưu tiên Sứ Giả để phá trụ sớm.'};
  return {side: 'dragon', text: `Hai phía cân sức: ưu tiên Rồng${jungle && us.jungle && foe ? jungle > 0 ? `, ${name(us.jungle)} mạnh hơn ${foe} ở cấp 5` : `, chỉ vào hang khi ${foe} lộ diện ở xa` : ', lợi ích kéo dài tới cuối trận'}.`};
}

/** Việc của riêng người chơi ở phút 6, tùy đang đứng ở phía được chọn hay phía còn lại. */
function firstJob(data, draft, side, edges) {
  const {lane, allies, enemies, me} = draft, jungler = allies.jungle ?? 'tướng đi rừng';
  if (lane === 'jungle') return side ? `Dọn xong bãi quái phía ${WHERE[side]} trước phút 6 rồi tới hang cùng ${join(on(allies, side)) || 'đồng đội'}.` : 'Địch lấy một mục tiêu thì lấy ngay mục tiêu ở phía còn lại.';
  if (!side) return `Giữ lính và trụ, chỉ tới hang khi ${jungler} gọi và đội đủ người.`;
  if (lane === 'mid') return edges.find(e => e.lane === 'mid')?.marks[2] < 0 ? `Khó đẩy lính trước ${enemies.mid}: bỏ một đợt lính để tới hang cùng lúc với ${jungler}.` : `Đẩy lính ở phút 5 rồi sang phía ${WHERE[side]} cùng ${jungler}.`;
  const mate = allies[lane === 'dragon' ? 'support' : 'dragon'], foe = on(enemies, lane)[0];
  if (at(lane).includes(side)) return lane === 'baron' ? `Đẩy lính ở phút 5 rồi vào hang cùng ${jungler}.` : lane === 'support' ? `Rời đường trước phút 6 để kiểm soát tầm nhìn quanh hang, ${mate ?? 'xạ thủ'} đẩy lính rồi theo sau.` : 'Đẩy lính ở phút 5, có mặt tại hang trước địch.';
  if (lane === 'support') return `Ở cạnh ${mate ?? 'xạ thủ'} giữ trụ, không tới hang Rồng khi thiếu người.`;
  return lane === 'baron' && makeBuild(data, draft).spells.includes('Teleport') ? 'Đẩy lính ở phút 5, giữ Dịch Chuyển để tới hang khi giao tranh bắt đầu.' : `Ở lại giữ trụ, đẩy lính ngay khi ${me && foe ? foe : 'đối thủ'} rời đường.`;
}

/** Cua đầu tiên: chỉ người đi rừng và người đi đường giữa tới kịp. */
function crab(data, draft, path, edges) {
  const {lane, allies, enemies} = draft, foe = enemies.jungle, m = duelOf(data, draft, edges), mark = l => edges.find(e => e.lane === l)?.marks[1] ?? 0;
  if (!foe) return null;
  if (lane === 'jungle') {
    const ahead = ['mid', 'dragon', 'baron'].find(l => mark(l) > 0);
    return m > 0 ? `Tranh Cua Kỳ Cục phía ${WHERE[path.gank]}: bạn mạnh hơn ${foe} ở cấp 3–4.` : m < 0 ? `Nhường Cua Kỳ Cục khi ${foe} tới trước, lấy con ở phía còn lại.` : ahead ? `Chỉ tranh Cua Kỳ Cục khi ${join(on(allies, ahead))} đã đẩy lính và tới sông trước địch.` : `Lấy Cua Kỳ Cục ở phía ${foe} vắng mặt, không đổi mạng để tranh.`;
  }
  if (lane !== 'mid' || !allies.jungle || !enemies.mid) return null;
  if (mark('mid') > 0) return `Đẩy lính rồi vào sông giúp ${allies.jungle} tranh Cua Kỳ Cục, bạn mạnh hơn ${enemies.mid} lúc này.`;
  if (mark('mid') < 0) return `Không vào sông tranh Cua Kỳ Cục: ${enemies.mid} mạnh hơn bạn ở cấp 3–4.`;
  return m > 0 ? `Vào sông khi ${allies.jungle} tranh Cua Kỳ Cục, ${allies.jungle} mạnh hơn ${foe} ở cấp 3–4.` : m < 0 ? `${foe} mạnh hơn ${allies.jungle} ở cấp 3–4: chỉ vào sông để giúp ${allies.jungle} rút lui.` : null;
}

/** Baron: đội có hạ nhanh được không, và địch có chiêu nào trúng cả nhóm trong hang hẹp không. */
function baronTalk(data, {me, allies, enemies}) {
  const team = [me, ...Object.values(allies)], foes = Object.values(enemies), name = n => n === me ? 'bạn' : n;
  if (team.length < 4 || foes.length < 3) return [];
  const dps = team.filter(n => has(data, n, 'dps')), caught = foes.filter(n => HARD.test(data.abilities[n]?.R ?? '') && /group/.test(data.abilities[n].R));
  return [dps.length > 1 ? `Đội ta hạ Baron nhanh nhờ ${join(dps.slice(0, 2).map(name))}: lấy ngay khi hạ được hai tướng địch.` : dps.length ? `Chỉ lấy Baron khi ${name(dps[0])} còn đủ máu và địch đã mất hai người.` : 'Đội ta hạ Baron chậm: dùng Baron để buộc địch tới giao tranh, chỉ lấy khi địch mất ba người.',
    caught.length ? `Không tụ trong hang: R của ${join(caught.slice(0, 2))} khống chế được cả nhóm.` : null].filter(Boolean);
}

/** Đường mà rừng địch dễ nhắm nhất. Hai đường ngang nhau hoặc không ai khó thoát thì không đoán. */
function targetOf(data, draft) {
  const us = {...draft.allies, [draft.lane]: draft.me}, foe = draft.enemies.jungle;
  if (!foe) return null;
  const [a, b] = ['baron', 'mid', 'dragon'].filter(l => on(us, l).length).map(l => ({l, v: exposed(data, l, us, draft.enemies)})).sort((x, y) => y.v - x.v);
  return a && a.v - (b?.v ?? 0) >= 0.4 && on(us, a.l).some(n => has(data, n, 'immobile')) ? a.l : null;
}
function targetTalk(data, draft, lane) {
  if (!lane) return null;
  const us = {...draft.allies, [draft.lane]: draft.me}, foe = draft.enemies.jungle, why = because(data, lane, us, draft.enemies, draft.me);
  if (at(lane).includes(draft.lane)) return `Đường của bạn là nơi ${foe} dễ gank nhất: ${why.join(', ')}.`;
  return draft.lane === 'jungle' ? `${foe} dễ nhắm ${LANE_VN[lane]} trước, vì ${why[0]}: chờ gần đó để phản gank.` : `${foe} dễ nhắm ${LANE_VN[lane]} trước, vì ${why[0]}: đẩy lính khi địch lộ diện ở đó.`;
}

function wards(data, draft, {side, target, path}) {
  const {lane, enemies} = draft, foe = enemies.jungle, sneak = Object.values(enemies).filter(n => Object.values(data.abilities[n] ?? {}).some(x => /sneak/.test(x)));
  const river = ['baron', 'dragon'].includes(target) ? target : side, rover = has(data, enemies.mid, 'roam') ? enemies.mid : null;
  const first = {
    jungle: () => `Cắm mắt lối vào rừng địch phía ${WHERE[path.gank]} trước khi gank, tránh bị ${foe ?? 'rừng địch'} phản gank.`,
    baron: () => side === 'baron' ? 'Trước phút 6, cắm mắt lối từ rừng địch tới hang Baron.' : side ? 'Cắm mắt bụi sông phía Baron, vì bạn ở một mình khi đội tranh Rồng.' : 'Cắm mắt bụi sông phía Baron trước mỗi lần đẩy lính.',
    mid: () => rover ? `${rover} hay rời đường: cắm mắt hai bên sông, báo hiệu ngay khi ${rover} mất dấu.` : river ? `Cắm mắt bụi sông phía ${WHERE[river]}, hướng ${foe ?? 'rừng địch'} dễ đi qua nhất.` : 'Cắm mắt bụi sông ở phía chưa rõ vị trí rừng địch.',
    dragon: () => side === 'dragon' ? 'Cắm mắt bụi sông từ cấp 2, giữ một mắt cho cửa hang Rồng trước phút 6.' : 'Cắm mắt bụi sông từ cấp 2, lùi về trụ khi mắt hết hạn.',
    support: () => side === 'dragon' ? 'Trước phút 6, cắm mắt hai lối từ rừng địch tới hang Rồng.' : side ? 'Trước phút 6, cắm mắt trong hang Rồng để biết địch lấy lúc nào.' : 'Cắm mắt bụi sông và lối vào hang Rồng, đi cùng đồng đội khi cắm sâu.',
  }[lane]();
  return [first, sneak.length ? `Mắt thường không phát hiện ${join(sneak.slice(0, 2))} khi tàng hình: chuẩn bị mắt phát hiện tàng hình.` : null].filter(Boolean);
}

/** Toàn bộ phần bản đồ của một trận. */
export function mapPlan(data, draft, {edges, path, roles, peak, poking}) {
  const pick = firstPick(data, draft, edges, peak), side = pick?.side ?? null, target = targetOf(data, draft), {lane, me} = draft;
  const elder = {early: 'Đội địch mạnh hơn khi trận đấu kéo dài: tận dụng Baron để kết thúc trước mốc này.', late: 'Đội ta mạnh hơn khi trận đấu kéo dài: giữ trụ tới mốc này, tránh giao tranh khi thiếu người.'}[peak];
  const said = {crab: [crab(data, draft, path, edges)], first: pick ? [pick.text, firstJob(data, draft, side, edges)] : [], baron: baronTalk(data, draft), elder: [elder]};
  return {
    side, times: data.map.times.map(t => ({...t, lines: said[t.id].filter(Boolean)})).filter(t => t.lines.length), target: targetTalk(data, draft, target), wards: wards(data, draft, {side, target, path}),
    steal: roles.engage ? `Chờ quái còn khoảng nửa máu rồi ${roles.engage === me ? '' : `để ${roles.engage} `}mở giao tranh.` : poking ? 'Cấu rỉa từ bên ngoài, không vào hang.' : `${lane === 'jungle' ? 'Tranh cướp bằng Trừng Phạt' : 'Bảo vệ tướng đi rừng để tranh cướp'}, rút lui nếu kém quân số.`,
  };
}
