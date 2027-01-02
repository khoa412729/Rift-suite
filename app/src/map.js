// Bản đồ theo thời gian: đi rừng từ đâu, phút nào làm gì, chọn phía nào khi hai mục tiêu cùng xuất hiện, rừng địch dễ tới đâu, cắm mắt chỗ nào.
// Mốc thời gian lấy từ core/map.json. Chưa biết đủ tướng để kết luận thì bỏ mốc đó, không nói câu chung chung.
import {BOT, LANE_VN, has, join, isSquishyCarry} from './base.js';
import {makeBuild} from './build.js';
import {rhythm} from './lab.js';
import {coreOf, splits, rides} from './tell.js';
import {needsBlue} from '../../lab/clear.js';
import {duskOf, gankPlan, lurkOf, reapOf, trapOf, zoneOf} from '../../lab/lane.js';
import {clashPlan} from '../../lab/clash.js';
import {DRIFT} from '../../lab/fight.js';
import {known} from '../../lab/unit.js';
import {baronOf, dragonOf, groundOf, baronLosses, SLOW_BARON, firstObjectives, riverThreats, scoutOf} from '../../lab/epic.js';
import {brief, cast, kitOffers} from './tell.js';
import {duskLine, raidLine, reachLine, roamLine} from './lane.js';
import {STORED, VERB, plant} from './fight.js';

export const WHERE = {baron: 'Baron', mid: 'giữa', dragon: 'Rồng'};
const at = lane => BOT.includes(lane) ? BOT : [lane];
const across = side => side === 'dragon' ? 'baron' : 'dragon', short = l => brief(...l);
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
/**
 * Bắt đầu từ bùa nào và dọn xong thì gank đường nào. `red` là phía có Bùa Đỏ của đội ta, null khi chưa biết bên chọn.
 * Tướng cạn năng lượng khi chưa có Bùa Xanh phải bắt đầu từ bùa đó, nên bên chọn quyết định đường gank đầu. Tướng khác bắt đầu từ phía đối diện đường dễ gank nhất.
 */
export function junglePath(data, draft, red, edges) {
  if (draft.lane !== 'jungle') return null;
  const rate = side => exposed(data, side, draft.enemies, draft.allies) + (edges.find(e => e.lane === side)?.edge ?? 0) * 0.3;
  const best = rate('dragon') >= rate('baron') ? 'dragon' : 'baron', forced = Boolean(red) && red !== best && needsBlue(coreOf(data), draft.me), gank = forced ? red : best, from = across(gank), start = red ? red === from ? 'Đỏ' : 'Xanh' : null, why = because(data, gank, draft.enemies, draft.allies);
  const say = l => `Bắt đầu từ ${start ? `Bùa ${start}` : 'bùa'} phía ${WHERE[from]}${forced ? ' vì chiêu tốn nhiều năng lượng' : ''}, ${CLEAR[rhythm(data, draft.me).clear]} ${LANE_VN[gank]}${l.length ? `: ${l.join(', ')}` : ''}.`;
  return {gank, from, start, text: short([why, why.slice(0, 1), []].map(say))};
}

/** So với rừng địch ở cấp 3–4. Bị khắc chế thì không bao giờ tính là mạnh hơn, để không khuyên vừa tránh vừa tranh. */
function duelOf(data, draft, edges) {
  const us = {...draft.allies, [draft.lane]: draft.me}, foe = draft.enemies.jungle, m = edges.find(e => e.lane === 'jungle')?.marks[1] ?? 0;
  return data.counters.some(c => c.power > 1 && c.by === foe && c.vs === us.jungle) ? Math.min(m, 0) : m;
}

export const stamp = t => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
/** Các mốc trên đường thời gian: tên trong ứng dụng, phút lấy từ Core. */
export function timesOf(data) {
  const {dragon, herald, together} = firstObjectives(data.core);
  return data.map.times.flatMap(({id, of, what}) => id === 'first' && !together
    ? [{id: 'dragon', t: dragon, what: 'Rồng'}, {id: 'herald', t: herald, what: 'Sứ Giả Khe Nứt'}]
    : [{id, t: (data.core.map.epics[of] ?? data.core.map.camps[of]).first, what}])
    .sort((a, b) => a.t - b.t).map(({id, t, what}) => ({id, at: stamp(t), what}));
}
const minute = t => t % 60 ? stamp(t) : t / 60;
export const firstMinute = data => minute(firstObjectives(data.core).first);
const prepareMinute = data => minute(firstObjectives(data.core).prepare);
/** Phút mà bùa của địch bắt đầu hồi lại sau lần bị lấy đầu tiên. */
const refill = data => { const {first, again} = data.core.map.camps['Blue Sentinel']; return Math.round((first + again) / 60); };
/**
 * Vào rừng địch phía nào và lấy bùa gì. Bản đồ đối xứng qua tâm nên Bùa Xanh của địch nằm cùng phía với Bùa Đỏ của đội ta.
 * Địch cần Bùa Xanh thì lấy đúng bùa đó, trừ khi đường ở phía ấy đang yếu hơn.
 */
function invade(data, draft, path, edges, red) {
  const foe = draft.enemies.jungle, mark = l => edges.find(e => e.lane === l)?.marks[1] ?? 0, thirsty = Boolean(red) && needsBlue(coreOf(data), foe);
  const side = thirsty && mark(red) >= 0 ? red : ['dragon', 'baron'].find(l => mark(l) > 0) ?? path.gank, lane = on(draft.allies, side), go = `xâm nhập rừng địch phía ${WHERE[side]}`;
  const pushed = lane.length ? [` khi ${join(lane)} đã đẩy lính`, ` khi ${LANE_VN[side]} đã đẩy lính`] : [''];
  if (!red) return short(pushed.map(x => `Bạn mạnh hơn ${foe} ở cấp 3–4: ${go}${x}.`));
  const why = thirsty && side === red ? [`${foe} cần bùa này`] : lurkOf(coreOf(data), foe) ? [`trước cấp 5, ${foe} chưa tàng hình được`, `${foe} tới cấp 5 mới tàng hình`] : [`bạn mạnh hơn ${foe}`];
  return short(pushed.flatMap(x => why.map(y => `Từ phút ${refill(data)}, ${go} lấy Bùa ${side === red ? 'Xanh' : 'Đỏ'}${x}: ${y}.`)));
}

/** Rừng nhà tới gank: gọi lúc nào, ai khống chế trước. Không ai trong hai người có khống chế hay làm chậm thì trả về null. `said`: phần đi đường đã nói gì. */
function gankCall(data, {me, lane, enemies}, mate, said) {
  const [foe = null, ...beside] = at(lane).map(l => enemies[l]).filter(Boolean), p = data.core ? gankPlan(coreOf(data), me, mate, foe, beside) : null;
  if (!p?.lead) return null;
  const {mine, theirs, lead, slip, still, later, stop, hush} = p, when = stop ? `Gọi ${mate} gank khi ${stop.who} đã dùng ${stop.key}` : hush ? `Khi ${mate} tới gank` : slip ? `Gọi ${mate} gank khi ${foe} đã dùng ${slip}` : later ? `Gọi ${mate} gank trước khi ${foe} có R` : still ? said.includes(`${foe} không có chiêu thoát`) ? `Gọi ${mate} gank sớm` : `${foe} không có chiêu thoát, gọi ${mate} gank sớm` : `Khi ${mate} tới gank`;
  // Vùng phải đặt trước vài giây: người có vùng luôn ra chiêu đầu tiên, người kia giữ mục tiêu lại trong vùng.
  // Hai người đều phải chuẩn bị trước: người đánh dấu đi trước, vùng đặt ngay chỗ người bị đánh dấu.
  if (mine?.zone && theirs?.zone) { const [hex, step, who] = mine.zone.hex ? [mine, theirs, mate] : [theirs, mine, 'bạn'], lead = mine.zone.hex ? '' : `${mate} `; return short([`${when}: ${lead}dùng ${hex.key} lên mục tiêu trước, ${who} đặt ${step.key} ngay chỗ đó rồi bước vào.`, `${when}: ${lead}dùng ${hex.key} trước, ${who} đặt ${step.key} ngay chỗ đó.`]); }
  if (mine?.zone?.hex) return short([...theirs ? [`${when}: dùng ${mine.key} lên mục tiêu trước, ${mate} dùng ${cast(theirs)} giữ lại rồi bạn mới đánh.`, `${when}: dùng ${mine.key} trước, ${mate} dùng ${cast(theirs)} rồi bạn mới đánh.`] : [], ...plant(mine, 'mục tiêu').map(x => `${when}: ${x}.`), `${when}: dùng ${mine.key} lên mục tiêu trước.`]);
  if (theirs?.zone?.hex) return short([...mine && mine.kind !== 'push' && (mine.kind || mine.w > 0) ? [`${when}: ${mate} dùng ${theirs.key} lên mục tiêu trước, bạn ${mine.then ? `kéo bằng ${mine.key}` : `dùng ${cast(mine)} ${mine.kind ? 'giữ lại' : 'làm chậm'}`} chờ ${mate} đánh.`, `${when}: ${mate} dùng ${theirs.key} trước, bạn nối ${cast(mine)} chờ ${mate} đánh.`] : [], `${when}: ${mate} dùng ${theirs.key} lên mục tiêu trước, bạn dồn sát thương khi mục tiêu bị ${VERB[theirs.kind].replace('làm ', '')}.`, `${when}: ${mate} dùng ${theirs.key} trước, bạn nối tiếp.`]);
  if (mine?.zone) { const set = `${when}: đặt ${mine.key} sau lưng mục tiêu trước`, enter = `${mine.zone.go ? `dùng ${mine.zone.go} ` : ''}bước vào vùng`; return short([...theirs ? [`${set}, ${mate} dùng ${cast(theirs)} giữ lại rồi bạn ${enter}.`, `${when}: đặt ${mine.key} trước, ${mate} dùng ${cast(theirs)} giữ lại rồi bạn ${enter}.`, `${when}: đặt ${mine.key} trước, ${mate} dùng ${cast(theirs)} rồi bạn bước vào vùng.`] : [], `${set} rồi ${enter} để ${VERB[mine.kind]}.`, `${when}: đặt ${mine.key} trước rồi ${enter}.`]); }
  if (theirs?.zone) return short([...mine && mine.kind !== 'push' ? [`${when}: ${mate} đặt ${theirs.key} trước, bạn ${mine.then ? `dùng ${mine.key} kéo mục tiêu vào vùng` : `dùng ${cast(mine)} giữ mục tiêu trong vùng`}.`] : [], `${when}: ${mate} đặt ${theirs.key} trước, bạn dồn sát thương ngay khi mục tiêu bị ${VERB[theirs.kind].replace('làm ', '')}.`, `${when}: ${mate} đặt ${theirs.key} trước, bạn nối tiếp.`]);
  // Khống chế tầm gần của người có chiêu móc chỉ với tới sau khi đã kéo.
  const pull = mine?.then && `kéo bằng ${mine.key} rồi nối ${mine.then.key}`;
  if (lead === 'mate') return short((mine?.set ? [...DRIFT.includes(theirs.kind) ? [`đặt bẫy ${mine.key} ngay trên hướng mục tiêu đang đi`, `đặt bẫy ${mine.key} chặn hướng đi`] : [`đặt bẫy ${mine.key} ngay dưới chân mục tiêu`], `đặt bẫy ${mine.key} nối tiếp`] : [mine ? pull ? pull : mine.load ? `nối ${STORED[mine.kind]}` : `dùng ${cast(mine)} nối tiếp` : 'dồn sát thương ngay sau đó']).map(act => `${when}: ${mate} dùng ${cast(theirs)} trước, bạn ${act}.`));
  const acts = hush ? [`dùng ${hush} câm lặng ${foe} rồi dùng ${cast(mine)}`, `dùng ${hush} câm lặng rồi dùng ${cast(mine)}`] : pull ? [pull, `kéo bằng ${mine.key}`] : mine.load ? [`tích sẵn nội tại, dùng ${mine.key} ${VERB[mine.kind]}`, `${VERB[mine.kind]} bằng ${mine.key}`] : [mine.set ? `đặt bẫy ${mine.key}` : `dùng ${cast(mine)}`], ends = [theirs ? `dùng ${cast(theirs)} nối tiếp` : 'dồn sát thương ngay sau đó', 'nối tiếp'];
  return short(ends.flatMap(end => acts.map(act => `${when}: bạn ${act}${pull ? '' : ' trước'}, ${mate} ${end}.`)));
}

/** Hai câu về rừng ở đầu trận. Người đi rừng: đi đâu, đối đầu hay tránh rừng địch. Người đi đường: rừng địch gank lúc nào. */
export function jungleTalk(data, draft, path, edges, red, said = '') {
  const {me, allies, enemies} = draft, foe = enemies.jungle, mate = allies.jungle;
  if (path) {
    const m = duelOf(data, draft, edges), raid = raidLine(data, draft, path.gank);
    return [path.text, duskLine(data, draft, path.gank), raid, foe && (m < 0 ? `${foe} mạnh hơn ở đầu trận: tránh đối đầu trong rừng, dọn phía đối diện.` : m > 0 ? invade(data, draft, path, edges, red) : raid ? null : `Theo dõi ${foe} ở phía đối diện, lấy rừng bên này khi địch lộ diện.`)].filter(Boolean);
  }
  // Có bẫy đặt sẵn được thì bẫy canh bụi sông, không phải chờ mắt.
  const able = kitOffers(data, me), trap = foe && data.core ? trapOf(coreOf(data), me) : null, wait = foe && (trap ? {gank: `${foe} thường gank từ cấp 3: đặt sẵn bẫy ${trap.key} ở bụi sông, lùi lại khi chưa rõ vị trí.`, clear: `Đặt sẵn bẫy ${trap.key} ở bụi sông, không đẩy lính quá sông khi chưa rõ vị trí ${foe}.`, five: `${foe} cần dọn rừng tới cấp 5: tận dụng vài phút đầu, sau đó đặt sẵn bẫy ${trap.key} ở bụi sông.`} : {gank: `${foe} thường gank từ cấp 3: ${rides(data, me) ? `cùng ${draft.allies.dragon ?? 'đồng đội'} ` : ''}cắm mắt bụi sông sớm, lùi lại khi chưa rõ vị trí.`, clear: `Không đẩy lính quá sông khi chưa rõ vị trí ${foe}.`, five: data.core && duskOf(coreOf(data), foe)?.ult ? `${foe} dọn rừng tới cấp 5: tận dụng vài phút đầu, sau đó ${rides(data, me) ? `cùng ${draft.allies.dragon ?? 'đồng đội'} cắm mắt bụi cỏ` : 'cắm mắt bụi cỏ gần đường'} để thấy trước R.` : `${foe} cần dọn rừng tới cấp 5: tận dụng vài phút đầu, đề phòng gank sau đó.`})[rhythm(data, foe).clear];
  // Người đánh xa đã để dành chiêu lướt để thoát người áp sát thì không giữ nó cho lúc gank.
  const flees = data.core && known(coreOf(data), me) ? clashPlan(coreOf(data), draft)?.away : null, call = mate && (gankCall(data, draft, mate, said) ?? (!flees && (!able || able.move) ? `Phối hợp ngay khi ${mate} tới gank, giữ chiêu cơ động cho thời điểm đó.` : `Phối hợp ngay khi ${mate} tới gank.`));
  const lines = [wait, call, reachLine(data, draft), draft.lane === 'support' ? roamLine(data, draft) : null].filter(Boolean);
  return lines.length ? lines : ['Cắm mắt bụi sông trước khi đẩy lính, lùi lại khi chưa rõ vị trí rừng địch.'];
}

/** Rồng và Sứ Giả xuất hiện cùng lúc ở hai phía: đường nào mạnh hơn ở cấp 5 thì lấy mục tiêu bên đó. */
function firstPick(data, draft, edges, peak) {
  if (!firstObjectives(data.core).together) return null;
  const us = {...draft.allies, [draft.lane]: draft.me}, mark = l => edges.find(e => e.lane === l)?.marks[2], bot = mark('dragon'), top = mark('baron');
  if (bot === undefined || top === undefined) return null;
  const name = n => n === draft.me ? 'bạn' : n, foe = draft.enemies.jungle, jungle = edges.find(e => e.lane === 'jungle')?.marks[2] ?? 0;
  if (bot < 0 && top < 0) return {side: null, text: `Đường Baron và đường Rồng đều yếu hơn ở cấp 5: chỉ lấy mục tiêu khi ${foe ?? 'rừng địch'} lộ diện ở phía đối diện.`};
  if (bot > top) return {side: 'dragon', text: bot > 0 ? `Tranh Rồng: đường Rồng mạnh hơn ở cấp 5, ${name(us.baron)} chỉ cần giữ trụ.` : `Tranh Rồng: đường Rồng cân sức, ${draft.enemies.baron ? `${draft.enemies.baron} mạnh hơn ở đường Baron` : 'đường Baron yếu hơn'} nên khó giành Sứ Giả.`};
  if (top > bot) return {side: 'baron', text: bot < 0 ? top > 0 ? 'Đổi Rồng lấy Sứ Giả: đường Baron mạnh hơn, đường Rồng yếu hơn ở cấp 5.' : 'Ưu tiên Sứ Giả: đường Rồng yếu hơn ở cấp 5, tránh giao tranh ở hang Rồng.' : `Tranh Sứ Giả: đường Baron mạnh hơn ở cấp 5, ${join(on(us, 'dragon').map(name))} giữ trụ phía Rồng.`};
  if (bot > 0) return {side: 'dragon', text: 'Đường Baron và đường Rồng đều mạnh hơn ở cấp 5: lấy Rồng trước rồi chuyển sang Sứ Giả.'};
  if (splits(data, us.baron, 'baron')) return {side: 'baron', text: `Hai phía cân sức: ưu tiên Sứ Giả để phá trụ sớm, mở đường cho ${name(us.baron)} đẩy lẻ.`};
  if (peak === 'early') return {side: 'baron', text: 'Hai phía cân sức, đội ta mạnh ở đầu trận: ưu tiên Sứ Giả để phá trụ sớm.'};
  return {side: 'dragon', text: `Hai phía cân sức: ưu tiên Rồng${jungle && us.jungle && foe ? jungle > 0 ? `, ${name(us.jungle)} mạnh hơn ${foe} ở cấp 5` : `, chỉ vào hang khi ${foe} lộ diện ở xa` : ', lợi ích kéo dài tới cuối trận'}.`};
}

/** Việc của riêng người chơi trước khi Rồng và Sứ Giả xuất hiện, tùy đang đứng ở phía được chọn hay phía còn lại. */
function firstJob(data, draft, side, edges) {
  const {lane, allies, enemies, me} = draft, jungler = allies.jungle ?? 'tướng đi rừng';
  if (lane === 'jungle') return side ? `Dọn xong bãi quái phía ${WHERE[side]} trước phút ${firstMinute(data)} rồi tới hang cùng ${join(on(allies, side)) || 'đồng đội'}.` : 'Địch lấy một mục tiêu thì lấy ngay mục tiêu ở phía còn lại.';
  if (!side) return `Giữ lính và trụ, chỉ tới hang khi ${jungler} gọi và đội đủ người.`;
  if (lane === 'mid') return edges.find(e => e.lane === 'mid')?.marks[2] < 0 ? rhythm(data, enemies.mid).push > rhythm(data, me).push ? `Khó đẩy lính trước ${enemies.mid}: bỏ một đợt lính để tới hang cùng lúc với ${jungler}.` : `${enemies.mid} mạnh hơn ở cấp 5: dọn lính từ xa rồi tới hang cùng lúc với ${jungler}, không đi trước.` : `Đẩy lính ở phút ${prepareMinute(data)} rồi sang phía ${WHERE[side]} cùng ${jungler}.`;
  const mate = allies[lane === 'dragon' ? 'support' : 'dragon'], foe = on(enemies, lane)[0];
  if (at(lane).includes(side)) return lane === 'baron' ? `Đẩy lính ở phút ${prepareMinute(data)} rồi vào hang cùng ${jungler}.` : lane === 'support' ? `Rời đường trước phút ${firstMinute(data)} để kiểm soát tầm nhìn quanh hang, ${mate ?? 'xạ thủ'} đẩy lính rồi theo sau.` : `Đẩy lính ở phút ${prepareMinute(data)} rồi tới hang cùng ${mate ?? jungler}, có mặt trước địch.`;
  if (lane === 'support') return `Ở cạnh ${mate ?? 'xạ thủ'} giữ trụ, không tới hang Rồng khi thiếu người.`;
  return lane === 'baron' && makeBuild(data, draft).spells.includes('Teleport') ? `Đẩy lính ở phút ${prepareMinute(data)}, giữ Dịch Chuyển để tới hang giúp ${jungler} khi giao tranh bắt đầu.` : `Ở lại giữ trụ, đẩy lính ngay khi ${me && foe ? foe : 'đối thủ'} rời đường.`;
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

/** Tốc độ hạ Baron so với đội thường gặp: từ FAST trở lên là nhanh, dưới SLOW là chậm. */
const FAST = 1.1, SLOW = SLOW_BARON;
/** Những người này (theo vị trí) cần địch mất mấy tướng mới lấy Baron an toàn. */
export const baronNeed = (data, team) => baronLosses(coreOf(data), team);
/** Đội hạ Baron với tốc độ bình thường: ai phải còn máu, và người đi rừng địch là người cần vắng mặt nhất. */
const rob = (top, jungler) => { const say = `Cân nhắc Baron khi ${top} còn đủ máu và địch đã mất hai người`; return jungler ? brief(`${say}, nhất là ${jungler}, người dễ cướp Baron nhất.`, `${say}, nhất là ${jungler}.`) : `${say}.`; };
/** Baron: đội có hạ nhanh được không, và địch có chiêu nào trúng cả nhóm trong hang hẹp không. */
function baronTalk(data, {me, lane, allies, enemies}) {
  const team = {...allies, [lane]: me}, foes = Object.values(enemies), name = n => n === me ? 'bạn' : n;
  if (Object.keys(team).length < 4 || foes.length < 3) return [];
  const core = coreOf(data), {par, top} = baronOf(core, team), {caught} = riverThreats(core, foes, enemies), reap = known(core, me) ? reapOf(core, me) : null;
  return [top.length < 5 || par === null ? null : par >= FAST ? `Đội ta hạ Baron nhanh nhờ ${join(top.slice(0, 2).map(x => name(x.who)))}: cân nhắc lấy khi địch mất hai người.` : par >= SLOW ? rob(name(top[0].who), enemies.jungle) : 'Đội ta hạ Baron chậm: dùng Baron để buộc địch tới giao tranh, chỉ lấy khi địch mất ba người.',
    reap?.beast && ['jungle', 'baron'].includes(lane) ? (head => brief(...enemies.jungle ? [`${head}: chiêu này gây sát thương chuẩn lớn lên quái to, ${enemies.jungle} khó cướp.`, `${head}: sát thương chuẩn lớn lên quái to, ${enemies.jungle} khó cướp.`] : [], `${head}: chiêu này gây sát thương chuẩn lớn lên quái to.`))(lane === 'jungle' ? 'Từ cấp 5, dùng R kết liễu Rồng, Sứ Giả và Baron' : 'Vào hang cùng đội thì dùng R kết liễu Sứ Giả và Baron') : null,
    caught.length ? `Không tụ trong hang: R của ${join(caught.slice(0, 2))} khống chế được cả nhóm.` : null].filter(Boolean);
}

/** Địa hình mới: `us` là lời khuyên khi đội ta được lợi, `them` là khi địch được lợi. `who`: tướng được lợi, `me`: người đó là người chơi, `key`: chiêu được lợi, không có thì cả bộ chiêu được lợi. */
const LAND = {
  Mountain: {what: 'hang hẹp lại', us: ({who, me, key}) => `chờ địch vào hang rồi mới dùng ${me ? key : `${key} của ${who}`}`, them: ({who, key}) => `không đứng gần nhau trước ${key} của ${who}`},
  Ocean: {what: 'có thêm bụi cỏ', us: ({who, me, key}) => key ? `dùng ${me ? key : `${key} của ${who}`} từ trong bụi để bắt lẻ` : me ? 'phục kích trong bụi trước khi tranh Rồng' : `để ${who} phục kích trước khi tranh Rồng`, them: ({who, key}) => `cắm mắt trước khi đi qua, đề phòng ${key ? `${key} của ` : ''}${who}`},
  Infernal: {what: 'có thêm lối vào hang', us: ({who, me}) => me ? 'vòng sang cánh rồi mới lao vào' : `chờ ${who} vòng sang cánh rồi mới giao tranh`, them: ({who}) => `đề phòng ${who} áp sát từ bên cánh`},
};
/** Loại Rồng kế tiếp chỉ biết khi đã vào trận: có lợi cho đội nào hơn, địa hình mới giúp chiêu nào. `here`: đội hình chỉ gồm người đang có mặt. `press`: lúc này có nên chủ động tranh không. `short`: đang phải rút hoặc chờ đủ người, nên không nói cách mở giao tranh. */
export function dragonTalk(data, draft, here, kind, {info, press, short}) {
  const core = coreOf(data), {vn} = data.map.dragons.find(d => d.id === kind), full = d => [{...d.allies, [d.lane]: d.me}, d.enemies], name = n => n === draft.me ? 'bạn' : n, x = dragonOf(core, ...full(draft), kind), g = groundOf(core, ...full(here), kind);
  if (!x) return [];
  if (info) return [x.side ? `${vn} có lợi cho ${x.side === 'us' ? 'đội ta' : 'địch'} hơn, nhất là ${name(x.side === 'us' ? x.star : x.foe)}.` : `${vn} giúp hai đội gần như nhau.`];
  const gain = x.side === 'us' ? `${vn} có lợi cho đội ta hơn, nhất là ${name(x.star)}: ${press ? 'ưu tiên tranh' : 'chỉ tranh khi địch thiếu người'}.` : x.side === 'them' ? `${vn} có lợi cho địch hơn, nhất là ${x.foe}: ${press ? 'không để địch lấy dễ dàng' : 'lấy trụ ở phía đối diện khi địch tới hang'}.` : null;
  const {what, us, them} = LAND[kind], land = g && !(short && g.side === 'us') && `Bản đồ đổi theo ${vn} thì ${what}: ${(g.side === 'us' ? us : them)({...g, me: g.who === draft.me})}.`;
  return [gain, land].some(Boolean) ? [gain, land].filter(Boolean) : [`${vn} giúp hai đội gần như nhau, nhiều nhất là ${name(x.star)} và ${x.foe}.`];
}

/**
 * Đường mà rừng địch dễ nhắm trước: {lane, from}. Hai đường ngang nhau hoặc không ai khó thoát thì không đoán.
 * `from` là phía rừng địch bắt đầu dọn, chỉ có khi địch phải lấy Bùa Xanh trước: dọn xong thì địch ở phía kia, gần đường phía đó nhất.
 */
function targetOf(data, draft, red) {
  const us = {...draft.allies, [draft.lane]: draft.me}, foe = draft.enemies.jungle;
  if (!foe) return null;
  const worth = l => exposed(data, l, us, draft.enemies), [a, b] = ['baron', 'mid', 'dragon'].filter(l => on(us, l).length).sort((x, y) => worth(y) - worth(x));
  const weak = a && worth(a) - (b ? worth(b) : 0) >= 0.4 && on(us, a).some(n => has(data, n, 'immobile')) ? a : null;
  const end = red && rhythm(data, foe).clear !== 'five' && needsBlue(coreOf(data), foe) ? across(red) : null;
  // Đường khác dễ gank hơn hẳn thì địch vẫn đáng đi xa để tới đó.
  if (end && on(us, end).length && !(weak && worth(weak) - worth(end) >= 1.2)) return {lane: end, from: red};
  return weak && {lane: weak, from: null};
}
/** Người đi rừng chỉ được khuyên chờ phản gank khi lộ trình của mình cũng tới đường đó. */
function targetTalk(data, draft, target, path) {
  if (!target) return null;
  const {lane, from} = target, us = {...draft.allies, [draft.lane]: draft.me}, foe = draft.enemies.jungle, why = because(data, lane, us, draft.enemies, draft.me), mine = at(lane).includes(draft.lane), meet = !path || lane === 'mid' || lane === path.gank;
  if (from) return `${foe} cần Bùa Xanh nên nhiều khả năng dọn rừng từ phía ${WHERE[from]}: ${mine ? 'đường của bạn dễ bị gank đầu tiên' : draft.lane === 'jungle' ? meet ? `chờ gần ${LANE_VN[lane]} để phản gank` : `nhắc ${LANE_VN[lane]} giữ lính gần trụ` : `đẩy lính khi địch tới ${LANE_VN[lane]}`}.`;
  if (mine) return `Đường của bạn là nơi ${foe} dễ gank nhất: ${why.join(', ')}.`;
  return draft.lane === 'jungle' ? `${foe} dễ nhắm ${LANE_VN[lane]} trước, vì ${why[0]}: ${meet ? 'chờ gần đó để phản gank' : 'nhắc đường đó giữ lính gần trụ'}.` : `${foe} dễ nhắm ${LANE_VN[lane]} trước, vì ${why[0]}: đẩy lính khi địch lộ diện ở đó.`;
}

function wards(data, draft, {side, target, path, ride}) {
  const {lane, enemies} = draft, foe = enemies.jungle, {sneak} = riverThreats(coreOf(data), Object.values(enemies));
  const river = ['baron', 'dragon'].includes(target) ? target : side, rover = has(data, enemies.mid, 'roam') ? enemies.mid : null;
  const first = {
    jungle: () => `Cắm mắt lối vào rừng địch phía ${WHERE[path.gank]} trước khi gank, tránh bị ${foe ?? 'rừng địch'} phản gank.`,
    baron: () => side === 'baron' ? `Trước phút ${firstMinute(data)}, cắm mắt lối từ rừng địch tới hang Baron để biết ${foe ?? 'rừng địch'} tới lúc nào.` : side ? `Cắm mắt bụi sông phía Baron: bạn ở một mình khi đội tranh Rồng, ${foe ?? 'rừng địch'} dễ tới gank.` : 'Cắm mắt bụi sông phía Baron trước mỗi lần đẩy lính.',
    mid: () => rover ? `${rover} hay rời đường: cắm mắt hai bên sông, báo hiệu ngay khi ${rover} mất dấu.` : river ? `Cắm mắt bụi sông phía ${WHERE[river]}, hướng ${foe ?? 'rừng địch'} dễ đi qua nhất.` : 'Cắm mắt bụi sông ở phía chưa rõ vị trí rừng địch.',
    dragon: () => side === 'dragon' ? `Cắm mắt bụi sông từ cấp 2 để thấy ${foe ?? 'rừng địch'} tới gank, giữ một mắt cho cửa hang Rồng trước phút ${firstMinute(data)}.` : 'Cắm mắt bụi sông từ cấp 2, lùi về trụ khi mắt hết hạn.',
    // Người bám vào đồng đội cắm mắt ngay trong lúc đang bám nên việc này là của cả hai.
    support: () => ride ? side === 'dragon' ? `Cùng ${ride} cắm mắt hai lối từ rừng địch tới hang Rồng trước phút ${firstMinute(data)}.` : side ? `Cùng ${ride} cắm mắt trong hang Rồng trước phút ${firstMinute(data)} để biết địch lấy lúc nào.` : `Cắm mắt bụi sông và lối vào hang Rồng trong lúc bám ${ride}.` : side === 'dragon' ? `Trước phút ${firstMinute(data)}, cắm mắt hai lối từ rừng địch tới hang Rồng để biết ${foe ?? 'rừng địch'} tới lúc nào.` : side ? `Trước phút ${firstMinute(data)}, cắm mắt trong hang Rồng để biết địch lấy lúc nào.` : 'Cắm mắt bụi sông và lối vào hang Rồng, đi cùng đồng đội khi cắm sâu.',
  }[lane]();
  const eye = lane === 'jungle' ? null : scoutOf(coreOf(data), draft.me), look = eye && `Trước phút ${firstMinute(data)}, dùng ${eye} soi ${side ? `lối từ rừng địch tới hang ${WHERE[side]}` : 'bụi sông'} để biết ${foe ?? 'rừng địch'} ở đâu.`;
  // Người đang đứng cùng đường thì không "tới gank" đường đó. Người tàng hình có chiêu đánh dấu trước: dấu hiện lên là lúc còn kịp rời đi.
  const comes = lane === 'jungle' ? sneak : sneak.filter(n => !on(enemies, lane).includes(n)), hex = comes.slice(0, 2).map(who => ({who, x: zoneOf(coreOf(data), who)})).find(({x}) => x?.hex), near = join(comes.slice(0, 2)), hidden = hex ? brief(...[` bằng ${hex.x.key}`, ''].map(by => `Đặt Mắt Kiểm Soát ở sông, đề phòng ${near} tàng hình. Bị ${hex.who} đánh dấu${by} thì lùi về trụ ngay.`)) : comes.length ? `Đặt Mắt Kiểm Soát ở lối vào sông, đề phòng ${near} tàng hình tới gank.` : null;
  return {wards: [look, first, hidden].filter(Boolean), hidden};
}

/** Toàn bộ phần bản đồ của một trận. */
export function mapPlan(data, draft, {edges, path, roles, peak, poking, red, near = false, ride = null}) {
  const pick = firstPick(data, draft, edges, peak), side = pick?.side ?? null, target = targetOf(data, draft, red), {lane, me} = draft;
  const elder = {early: 'Đội địch mạnh hơn khi trận đấu kéo dài: tận dụng Baron để kết thúc trước mốc này.', late: 'Đội ta mạnh hơn khi trận đấu kéo dài: giữ trụ tới mốc này, tránh giao tranh khi thiếu người.'}[peak];
  const said = {crab: [crab(data, draft, path, edges)], first: pick ? [pick.text, ride && side === 'dragon' ? `Đẩy lính cùng ${draft.allies.dragon ?? ride} ở phút ${prepareMinute(data)} rồi tới hang trước địch.` : firstJob(data, draft, side, edges)] : [], baron: baronTalk(data, draft), elder: [elder]};
  return {
    side, times: timesOf(data).map(t => ({...t, lines: (said[t.id] ?? []).filter(Boolean)})).filter(t => t.lines.length), target: targetTalk(data, draft, target, path), ...wards(data, draft, {side, target: target?.lane ?? null, path, ride: ride && (draft.allies.dragon ?? ride)}),
    steal: roles.engage ? `Chờ quái còn khoảng nửa máu rồi ${roles.engage === me ? '' : `để ${roles.engage} `}mở giao tranh${roles.engage === me && draft.enemies.jungle ? `, buộc ${draft.enemies.jungle} rời hang` : ''}.` : poking ? near ? 'Chờ ngoài hang, chỉ vào khi địch đã mất nhiều máu.' : 'Cấu rỉa từ bên ngoài, không vào hang.' : `${lane === 'jungle' ? 'Tranh cướp bằng Trừng Phạt' : 'Bảo vệ tướng đi rừng để tranh cướp'}, rút lui nếu kém quân số.`,
  };
}
