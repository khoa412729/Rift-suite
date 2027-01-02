// Nên chọn ai, nên cấm ai. Hàm thuần: đưa dữ liệu và đội hình vào, nhận gợi ý kèm lý do ra.
// Điểm chỉ để so các lựa chọn với nhau, không phải tỉ lệ thắng: đo trên kết quả trận, một điểm ở phần khắc chế và phối hợp ứng với chưa tới một điểm phần trăm thắng (docs/ROADMAP.md, CSE). Mỗi khoản cộng trừ đều mang theo câu lý do của chính nó.

import {LANES, LANE_VN, has, wordCount, cap, join, facing, lanesOf, offLane} from './base.js';
import {against} from '../../lab/meet.js';
import {bare, joins} from '../../lab/team.js';
import {amounts, role} from '../../lab/role.js';
import {avenges, volleys} from '../../lab/clash.js';
import {hookOf} from '../../lab/lane.js';
import {patchEffect} from './patch.js';
import {coreOf, done} from './tell.js';
import {DEEP, combos, faceText, joinText} from './why.js';

const TEXT_WORDS = 13;
const MAIN = 0.8;
/** Lab tính theo logit; nhân với SCALE thì một cặp chênh lệch ngang mức của bản chấm tay trước đây. Một lý do không vượt quá MOST, nhỏ hơn SMALL thì bỏ. */
const SCALE = 0.85, MOST = 3, SMALL = 0.05;
/** Khi xếp hạng, sức mạnh hiện tại của tướng (tỉ lệ thắng, tăng giảm của bản cập nhật) và độ thành thạo của người chơi nặng gấp 2,5 lần so với trước, tính trên phần hợp trận (khắc chế, phối hợp, đội hình). Chủ dự án chọn nghiêng về tướng đang mạnh, ngày 01/01/2027.
 *  Trên 123.792 trận League PC, cách tính này đoán đội thắng tốt hơn cách cộng thẳng; bỏ hẳn phần hợp trận thì lại kém đi. Số đo ở `docs/ROADMAP.md`, mục CSE.
 *  Hai hệ số nằm hai phía của 1 để thang điểm chung không đổi. `score` của từng lý do giữ nguyên, để câu nào đáng nói vẫn được nói. */
const STRONG = 1.5, FIT = 0.6, strength = r => ['meta', 'patch', 'main'].includes(r.kind), sum = l => l.reduce((s, r) => s + r.score, 0), ranked = l => l.reduce((s, r) => s + r.score * (strength(r) ? STRONG : FIT), 0);
/** Lab chấm bất lợi từ mức này trở lên thì mới đáng dùng làm lý do cấm. */
const TROUBLE = 0.8;

/** Câu đầu của lời cảnh báo, bỏ tên tướng ở đầu vì tên đã ghi ngay phía trên. */
const firstWords = (name, s) => (s.startsWith(`${name} `) ? s.slice(name.length + 1) : s).split('. ')[0].replace(/\.$/, '');
const sentence = s => s[0].toUpperCase() + s.slice(1) + '.';

/** Những phần Lab chỉ phải tính một lần cho mỗi tướng, chia thành việc nhỏ để làm dần lúc máy rảnh. */
export function chores(data) {
  if (!data.core) return [];
  const core = coreOf(data), names = Object.keys(data.builds).filter(n => core.champions[n]), lanes = n => Object.keys(data.builds[n]);
  return [...names.map(n => () => lanes(n).forEach(l => amounts(core, n, l))), ...names.map(n => () => { against(core, n, []); lanes(n).forEach(l => role(core, n, l)); })];
}

const taken = d => new Set([d.me, ...Object.values(d.allies), ...Object.values(d.enemies), ...d.bans].filter(Boolean));
const shrunk = ([win, pick]) => (win - 50) * pick / (pick + 3);

/** Chữ của một kết luận phải đúng với tướng này và không trái với kết luận khác trong cùng danh sách; điểm giữ nguyên.
 *  `sound`: giáp (kháng phép) không hề thấp, chỉ là địch có sát thương chuẩn hoặc xuyên qua. `pierced`: những địch đã được nêu là làm độ bền kém tác dụng, nên không nêu tên họ ở câu "chịu được". */
function clear(data, core, name, foes, x, pierced) {
  if (x.id === 'suits' && !x.mine && x.w < 0 && !bare(core, name, x.how)) return {...x, sound: true, dull: x.foes.every(f => pierced.has(f.name))};
  if (x.id === 'suits' && !x.mine && x.w > 0 && x.foes.some(f => pierced.has(f.name))) { const left = x.foes.filter(f => !pierced.has(f.name)); return left.length ? {...x, foes: left} : {...x, drained: true, dull: true}; }
  // "Ít tướng bền" phải đếm như chỗ nói địch nhiều tướng đỡ đòn.
  return x.id === 'tank' && x.mine && !x.foes.length && foes.filter(([, n]) => has(data, n, 'front')).length > 1 ? {...x, blunt: true, dull: true} : x;
}
/** Tướng `name` ở đường `lane` gặp các tướng địch `enemies` thì lời lỗ chỗ nào: cặp đã đối chiếu lấy từ bảng khắc chế, còn lại do Lab cho chiêu gặp chiêu. */
export function versus(data, name, lane, enemies) {
  const foes = Object.entries(enemies), out = [], direct = new Set();
  for (const c of data.counters) {
    const foe = foes.find(([, n]) => n === (c.by === name ? c.vs : c.by));
    if (!foe || (c.by !== name && c.vs !== name)) continue;
    const meets = facing(foe[0], lane), w = c.power * (meets ? 1 : 0.55), why = meets ? c.why : offLane(c.why);
    if (c.by === name) out.push({score: w, text: `Khắc chế ${c.vs}: ${why}.`, kind: 'counter', names: [c.vs]});
    else out.push({score: -w, text: `Bị ${c.by} khắc chế: ${why}.`, kind: 'countered', names: [c.by]});
    direct.add(`${c.by}|${c.vs}`);
  }
  const core = coreOf(data), met = against(core, name, foes.map(([l, n]) => ({name: n, lane: l, near: facing(l, lane) ? 1.5 : 1})), direct), pierced = new Set(met.filter(x => x.id === 'tank' && !x.mine && x.w < 0).flatMap(x => x.foes.map(f => f.name)));
  for (const found of met) {
    const x = clear(data, core, name, foes, found, pierced);
    const score = SCALE * Math.max(-MOST, cap(x.w, MOST));
    if (Math.abs(score) >= SMALL) out.push({id: x.id, mine: x.mine, score, text: faceText(x), ...x.how ? {how: x.how} : {}, kind: score > 0 ? 'plus' : 'minus', ...x.id === 'outrange' && !x.foes.length || x.id === 'suits' && !x.mine && !x.high || x.faint || x.dull ? {vague: true} : {}, ...x.foes.length ? {names: x.foes.map(f => f.name)} : {}});
  }
  return out;
}

/** Tướng `name` hợp với đồng đội chỗ nào, lấp được chỗ thiếu nào. Biết từ hai đồng đội trở lên mới nói về cả đội. */
function together(data, name, lane, allies, enemies) {
  const out = [], known = new Set(), add = (score, text, kind) => out.push({score, text, kind}), seats = o => Object.entries(o).filter(([, n]) => n).map(([l, n]) => ({name: n, lane: l, as: data.champions[n].like}));
  for (const s of data.synergies) {
    const other = s.a === name ? s.b : s.b === name ? s.a : null;
    const at = other && Object.keys(allies).find(l => allies[l] === other);
    if (at && (!s.bound || facing(at, lane))) { add(s.power * (facing(at, lane) ? 0.7 : 0.5), sentence(s.why), 'synergy'); known.add(other); }
  }
  // Cặp chưa có trong bảng thì Lab xét bộ chiêu của hai tướng; cặp sau chỉ tính một nửa cặp trước.
  Object.entries(allies).filter(([, n]) => n && !known.has(n)).map(([l, n]) => ({l, x: combos(data, name, n, null, [lane, l])[0]})).filter(c => c.x)
    .map(({l, x}) => ({score: x.w * (facing(l, lane) ? 0.6 : 0.4), text: x.text})).sort((a, b) => b.score - a.score).forEach((c, i) => add(c.score * 0.5 ** i, c.text, 'synergy'));
  for (const x of joins(coreOf(data), seats({[lane]: name})[0], seats(allies), seats(enemies))) { const [kind, text] = joinText[x.id](x); out.push({id: x.id, score: x.w, text, kind, part: x.part, ...x.id === 'melt' ? {fronts: x.who} : x.id === 'guard' ? {whom: x.whom, who: x.who} : {}, ...x.id === 'open' && !x.opens ? {locks: true} : {}}); }
  // Không mở được giao tranh thì phần đó chỉ là khống chế, đã có lý do khống chế thì gộp làm một.
  const [lock, grip] = [out.find(r => r.id === 'lock'), out.find(r => r.locks)];
  if (lock && grip) { grip.score += lock.score; out.splice(out.indexOf(lock), 1); }
  return out;
}

/** Địch còn lượt thì còn có thể ra tướng khắc mình: tính những tướng khắc chế chưa ai chọn, chưa bị cấm, theo mức hay gặp. */
function ahead(data, name, lane, draft, metaWeight) {
  const used = taken(draft), out = [], open = LANES.filter(l => !draft.enemies[l]);
  const threats = data.counters.filter(c => c.vs === name && !used.has(c.by)).map(c => ({name: c.by, w: open.reduce((s, l) => {
    const rows = data.meta.lanes[l], total = Object.values(rows).reduce((x, r) => x + r[1], 0);
    if (!total) return s;
    return s + (facing(l, lane) ? Math.max(0, c.power - 2) : 0.3 * Math.max(0, c.power - 2)) * (rows[c.by]?.[1] ?? 0) / total;
  }, 0)})).filter(t => t.w > 0).sort((a, b) => b.w - a.w);
  const risk = threats.reduce((s, t) => s + t.w, 0), names = threats.slice(0, 2).map(t => t.name);
  if (risk) out.push({score: -cap(risk * 8, 1.5), text: `Dễ bị ${join(names)} khắc chế.`, kind: 'open', names});
  if (draft.enemies[lane]) return out;
  const row = data.meta.lanes[lane][name];
  // Giữ mốc cũ nhưng tăng dần trong một điểm phần trăm để sai số làm tròn không quyết định thứ hạng.
  // Tỉ lệ cấm cao không cho biết địch có lấy tướng này trước hay không.
  const contest = row && open.length && 0.4 * cap((row[0] - 51) * metaWeight, 1) * cap(Math.max(0, row[1] + row[2] - 25), 1);
  if (contest > 0) out.push({score: contest, text: 'Thường được chọn hoặc bị cấm.', kind: 'contest'});
  // Mạnh sớm hay mạnh muộn là điều duy nhất còn lấy từ bản chấm tay: bộ chiêu không cho biết tướng cần bao nhiêu trang bị.
  if (has(data, name, 'late') && !((role(coreOf(data), name, lane)?.tough ?? 0) > 0.7)) out.push({score: -0.4, text: 'Yếu đầu trận, chọn sớm dễ gặp bất lợi.', kind: 'minus'});
  const often = LANES.filter(l => (data.meta.lanes[l][name]?.[1] ?? 0) >= 1.5);
  if (often.length > 1 && often.includes(lane)) out.push({score: 0.4, text: `Đi được ${join(often.slice(0, 2).map(l => LANE_VN[l]))}, địch khó dự đoán.`, kind: 'flex'});
  return out;
}

export function scorePick(data, draft, name, {metaWeight = draft.metaWeight ?? 1} = {}) {
  const {lane} = draft, row = data.meta.lanes[lane][name] ?? null;
  let reasons = [...versus(data, name, lane, draft.enemies), ...together(data, name, lane, draft.allies, draft.enemies), ...ahead(data, name, lane, draft, metaWeight)];
  // Nhiều cách nói về cùng một điều thì chỉ giữ một: hạ được cả nhóm tướng đỡ đòn đã gồm từng cặp, và đã tính giáp của họ.
  const melt = reasons.find(r => r.id === 'melt'), same = melt ? reasons.filter(r => r.id === 'tank' && r.score > 0 || r.id === 'suits' && r.mine && r.score < 0) : [];
  if (same.length) {
    // Sát thương chuẩn và theo máu đã góp vào tốc độ hạ mục tiêu bền của cả đội hình.
    // Nếu mọi người được nêu đều thuộc tuyến trước ấy, giữ lợi thế lớn hơn thay vì cộng hai lần.
    const covered = same.find(r => r.id === 'tank' && r.mine && r.names?.length && r.names.every(n => melt.fronts.includes(n)));
    const base = Math.max(melt.score, covered?.score ?? 0);
    const sum = same.filter(r => r !== covered).reduce((s, r) => s + (r.id === 'suits' ? r.score * (1 - melt.part) : r.score), base);
    const kept = sum > 0 ? melt : same.find(r => r.score < 0);
    kept.score = cap(sum, MOST);
    reasons = reasons.filter(r => r === kept || r !== melt && !same.includes(r));
  }
  // Một địch không thể vừa dễ hạ vừa khó hạ: hợp vì tính theo máu mà không hợp vì giáp thì chỉ nói bên nặng hơn.
  const [poor, rich] = [reasons.find(r => r.id === 'suits' && r.mine && r.score < 0), reasons.find(r => r.id === 'tank' && r.mine && r.score > 0)];
  if (poor && rich && rich.names?.some(n => poor.names.includes(n))) {
    const sum = poor.score + rich.score, kept = sum > 0 ? rich : poor;
    kept.score = sum;
    reasons = reasons.filter(r => r === kept || r !== poor && r !== rich);
  }
  // Sát thương vừa hợp vì loại vừa hợp vì tính theo máu, trên cùng một nhóm địch, thì nói trong một câu.
  const [fits, deep] = ['suits', 'tank'].map(id => reasons.find(r => r.id === id && r.mine && r.score > 0));
  if (fits && deep && deep.names.every(n => fits.names.includes(n))) {
    Object.assign(fits, {score: cap(fits.score + deep.score, MOST), text: fits.text.replace(' hiệu quả', ` và ${deep.how === 'true' ? DEEP.true : 'theo máu'} hiệu quả`)});
    reasons = reasons.filter(r => r !== deep);
  }
  if (row) reasons.push({score: metaWeight * Math.max(-2, cap(0.6 * shrunk(row), 2)), text: `Tỉ lệ thắng ${shrunk(row) > 0 ? 'cao' : 'thấp'} ở vị trí này.`, kind: 'meta'});
  else if (data.added?.includes(name)) reasons.push({score: -0.5, text: 'Tướng mới, chưa có số liệu.', kind: 'meta'});
  else reasons.push({score: -1.5 * metaWeight, text: 'Ít được chọn ở vị trí này.', kind: 'meta'});
  const patch = patchEffect(data, name, lane);
  if (patch) reasons.push({score: 0.6 * patch.dir * metaWeight, text: `${patch.dir > 0 ? 'Được tăng' : 'Bị giảm'} sức mạnh ở bản ${patch.v}.`, kind: 'patch'});
  const level = draft.pool?.[name] ?? 0, main = level === 2;
  if (level) reasons.push({score: MAIN * level / 2, text: main ? 'Tướng sở trường của bạn.' : 'Tướng bạn chơi được.', kind: 'main'});
  return {name, lane, main, win: row?.[0] ?? null, row, score: ranked(reasons), plain: sum(reasons), reasons: reasons.sort((a, b) => Math.abs(b.score) - Math.abs(a.score))};
}

/** Điểm mạnh nhất của một tướng khi chưa biết hai đội hình, đọc từ vai trò Lab tính. */
export function strongAt(data, name, lane) {
  const r = done(data, name) ? role(coreOf(data), name, lane) : null, hook = r && hookOf(coreOf(data), name), said = !r ? null : avenges(coreOf(data), name) ? 'Hồi sinh được đồng đội khi hạ kẻ vừa hạ gục họ.' : hook && !hook.carries ? `Bắt địch từ xa bằng ${hook.key}, kéo về giữa đội ta.` : r.guard >= 0.85 ? 'Bảo vệ đồng đội rất tốt.' : r.open >= 0.7 ? 'Mở giao tranh tốt cho đội.' : volleys(coreOf(data), name) ? 'Cấu rỉa địch từ rất xa bằng R trước giao tranh.' : r.burst >= 0.8 ? 'Hạ nhanh mục tiêu mỏng.' : r.near && r.steady >= 0.5 ? 'Giao tranh càng lâu càng lợi.' : !r.near && r.steady >= 0.8 ? 'Gây sát thương liên tục từ xa.' : r.grip >= 0.85 ? 'Khống chế địch được lâu.' : null;
  return said ?? `${data.champions[name].role}.`;
}

/** Lý do để hiện: tỉ lệ thắng đã có con số riêng nên không nhắc lại; khoản nặng nhất trước, thêm điều đáng ngại nếu có, không vượt quá số chữ cho phép.
 *  `seen`: lý do đầu của các gợi ý đứng trên, đã nói rồi thì đưa lý do khác lên trước. */
function shown(data, s, seen = new Set()) {
  const good = s.reasons.filter(r => r.score >= 0.4 && r.kind !== 'meta' && r.kind !== 'main').sort((a, b) => Boolean(a.vague) - Boolean(b.vague)), bad = s.reasons.filter(r => r.score <= (r.kind === 'open' ? -0.4 : -1.5));
  if (!good.length) good.push({score: 0, text: strongAt(data, s.name, s.lane), kind: 'role'});
  const fresh = good.findIndex(r => !seen.has(r.text));
  if (fresh > 0) good.unshift(...good.splice(fresh, 1));
  seen.add(good[0].text);
  // Một lý do về địch, một lý do về đội mình thì đủ ý hơn hai lý do cùng một phía.
  const ours = r => ['need', 'style', 'synergy'].includes(r.kind), out = [good[0]], rest = good.slice(1), other = rest.filter(r => ours(r) !== ours(good[0]));
  for (const r of [...bad, ...other, ...rest]) {
    if (out.length < 2 && wordCount(`${out[0].text} ${r.text}`) <= TEXT_WORDS) out.push(r);
  }
  return {...s, all: s.reasons.filter(r => Math.abs(r.score) >= 0.3 || r.kind === 'main'), reasons: out};
}

export function suggestPicks(data, draft, limit = 3) {
  const used = taken(draft);
  // Chỉ gợi ý tướng chơi được, trừ khi không còn ai chơi được ở đường này.
  const mine = draft.onlyPool ? Object.keys(draft.pool ?? {}).filter(n => data.builds[n]?.[draft.lane] && !used.has(n)) : [];
  const all = Object.keys(data.builds).filter(n => data.builds[n][draft.lane] && !used.has(n))
    .filter(n => !mine.length || mine.includes(n))
    .map(n => scorePick(data, draft, n)).sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
  // Khuyên tướng không biết chơi thì vô ích: tướng tủ hợp nhất luôn có một chỗ, trừ khi trận này quá tệ. Tỉ lệ thắng chung là chuyện của mọi trận nên không tính vào đây.
  const fits = s => s.reasons.reduce((x, r) => r.kind === 'meta' || r.kind === 'patch' ? x : x + r.score, 0), top = all.slice(0, limit), best = all.find(s => s.main);
  if (best && !top.includes(best) && fits(best) > -0.5) { top.pop(); top.splice(2, 0, best); }
  const seen = new Set(), picks = top.map(s => shown(data, s, seen));
  let avoid = null, worst = -2;
  for (const s of all.filter(x => !top.includes(x))) {
    const row = data.meta.lanes[draft.lane][s.name];
    if (!s.main && (avoid?.main || !row || row[1] < 3) || s.plain > -1) continue;
    const bad = s.reasons.filter(r => r.kind === 'countered' || r.kind === 'minus' && r.names);
    const sum = bad.reduce((x, r) => x + r.score, 0);
    if (sum < worst || sum < -2 && s.main && !avoid?.main) { worst = sum; avoid = {...s, reasons: [bad[0]]}; }
  }
  return {picks, avoid};
}

/** Mỗi người chỉ được cấm một tướng, nên tướng đứng đầu phải vừa nguy hiểm vừa hay gặp; các tướng sau là dự phòng. */
export function suggestBans(data, draft, limit = 3) {
  const mains = draft.me ? [draft.me] : draft.plan ? [draft.plan] : Object.keys(draft.pool ?? {}).filter(n => draft.pool[n] === 2 && data.builds[n]?.[draft.lane]);
  const used = new Set([...taken(draft), ...mains]), out = [];
  for (const [n, c] of Object.entries(data.champions)) {
    const lanes = LANES.filter(l => data.meta.lanes[l][n]);
    if (used.has(n) || !lanes.length) continue;
    // Tướng mới có số ở một đường khác với bộ trang bị đang có.
    const main = lanesOf(data, n).find(l => data.meta.lanes[l][n]) ?? lanes.sort((a, b) => data.meta.lanes[b][n][1] - data.meta.lanes[a][n][1])[0];
    const [win, pick] = data.meta.lanes[main][n], ban = Math.max(...lanes.map(l => data.meta.lanes[l][n][2]));
    // Bảng tỉ lệ thắng chưa có bản mới: tướng vừa được tăng một mức thì coi như thắng thêm khoảng một điểm phần trăm.
    // Hai hàng từ những ngày khác nhau có thể cho tổng chọn và cấm vượt 100%.
    // Khi đó chặn tần suất có điều kiện ở 100%, rồi giảm trọng số theo phần lượt chọn có thể xảy ra.
    const total = lanes.reduce((s, l) => s + data.meta.lanes[l][n][1], 0), free = 100 - ban;
    const weighted = lanes.reduce((s, l) => s + (data.meta.lanes[l][n][0] + (patchEffect(data, n, l)?.dir ?? 0) - 50) * data.meta.lanes[l][n][1], 0);
    const gain = !free || !total ? 0 : total <= free ? weighted / (1 - ban / 100) : weighted / total * 100 * (free / total);
    // Tướng khó chịu nhất thường chỉ thắng quanh 50% vì hay bị cấm và ai cũng biết đề phòng, nên tỉ lệ bị cấm được tính riêng.
    const reasons = [{score: (draft.metaWeight ?? 1) * Math.max(0, gain / 10 * (facing(main, draft.lane) ? 1.25 : 1)) + ban * (mains.length ? 0.05 : 0.08), text: sentence(firstWords(n, c.threat)), kind: 'meta'}];
    const often = mains.length ? 1.6 * cap(Math.min(total, free) / 6, 1) / Math.sqrt(mains.length) : 0;
    if (often > 0) for (const m of mains) {
      const met = versus(data, m, draft.lane, {[main]: n}), taught = met.find(r => r.kind === 'countered'), net = met.reduce((x, r) => x + r.score, 0);
      if (taught) reasons.push({...taught, score: -taught.score * often, text: taught.text.replace(`Bị ${n} khắc chế:`, `Khắc chế ${m}:`)});
      // Chưa có trong bảng khắc chế thì dùng kết luận của Lab, tính nhẹ hơn vì chưa ai đối chiếu.
      else if (net < -TROUBLE) { const worst = met.sort((x, y) => x.score - y.score)[0]; reasons.push({...worst, kind: 'countered', score: -net * often * 0.6, text: `Gây khó cho ${m}: ${/^[QWER]\b/.test(worst.text) ? worst.text : worst.text[0].toLowerCase() + worst.text.slice(1)}`}); }
    }
    // Bị khắc chế thì nói rõ khắc chế ai, vì đó là lý do của riêng bạn; không thì nói tướng này nguy hiểm ở đâu.
    const own = reasons.filter(r => r.kind === 'countered').sort((a, b) => b.score - a.score)[0];
    out.push({name: n, win, pick, ban, lane: main, score: reasons.reduce((s, r) => s + r.score, 0), reasons: [own ?? reasons[0]]});
  }
  return out.sort((a, b) => b.score - a.score).slice(0, limit);
}

/** Người đáp trả: tướng còn trống, đi được đường còn trống của mình và khắc `name`. */
function answerTo(data, draft, name) {
  const used = taken(draft), open = LANES.filter(l => l === draft.lane ? !draft.me : !draft.allies[l]);
  return data.counters.filter(c => c.vs === name && !used.has(c.by) && open.some(l => data.meta.lanes[l][c.by])).sort((a, b) => b.power - a.power)[0]?.by ?? null;
}

/** Gợi ý cho lượt của đồng đội (mọi đường còn trống trừ đường của bạn) hoặc đoán lượt của địch. */
export function suggestTurn(data, draft, side, limit = 3) {
  const foe = side === 'enemies', us = {...draft.allies, ...draft.me ? {[draft.lane]: draft.me} : {}};
  const view = foe ? {allies: draft.enemies, enemies: us, bans: draft.bans, me: null} : {allies: us, enemies: draft.enemies, bans: draft.bans, me: null};
  const used = taken(draft), open = LANES.filter(l => !view.allies[l] && (foe || l !== draft.lane)), best = new Map();
  for (const lane of open) {
    const rows = data.meta.lanes[lane], total = Object.values(rows).reduce((s, r) => s + r[1], 0);
    for (const n of Object.keys(data.builds)) {
      if (used.has(n) || !data.builds[n][lane] || foe && !((rows[n]?.[1] ?? 0) > 1)) continue;
      const s = scorePick(data, {...view, lane, metaWeight: draft.metaWeight}, n);
      // Đoán địch thì tướng hay gặp phải đứng trước tướng hợp bài mà ít người chơi.
      const rank = foe ? s.plain * 0.45 + Math.log(rows[n][1] / total * 100) : s.score + (rows[n] ? cap(Math.log10(1 + rows[n][1]), 1) * 0.5 : 0);
      if (!best.has(n) || best.get(n).rank < rank) best.set(n, {...s, rank});
    }
  }
  const all = [...best.values()].sort((a, b) => b.rank - a.rank || a.name.localeCompare(b.name)), picks = [], per = {};
  const most = open.length > 1 ? Math.max(1, Math.ceil(limit / open.length)) : limit;
  for (const s of all) if (picks.length < limit && (per[s.lane] ?? 0) < most) { per[s.lane] = (per[s.lane] ?? 0) + 1; picks.push(s); }
  const seen = new Set();
  return {side, picks: picks.sort((a, b) => b.rank - a.rank).map(s => {
    const x = shown(data, s, seen);
    return foe ? {...x, answer: answerTo(data, draft, s.name), all: x.all.map(theirs), reasons: x.reasons.map(theirs)} : x;
  })};
}
/** Câu viết theo phía mình, đọc sang phía địch thì đổi vai: "đội" là địch, "địch" là đội ta. */
const theirs = r => ({...r, text: r.text.replace(/^Đội (?!ta)/, 'Đối phương ').replace(/^Địch/, 'Đội ta').replace(/địch/g, 'đội ta').replace(/ (của|cho) đội\./, ' $1 đối phương.')});

/** Được chọn hai lượt liền thì lấy luôn một cặp hợp nhau. */
export function suggestPairs(data, draft, side, limit = 2) {
  const foe = side === 'enemies', us = {...draft.allies, ...draft.me ? {[draft.lane]: draft.me} : {}}, mine = foe ? draft.enemies : us, used = taken(draft), open = LANES.filter(l => !mine[l]);
  const view = {allies: mine, enemies: foe ? us : draft.enemies, bans: draft.bans, me: null, metaWeight: draft.metaWeight}, out = [];
  for (const {a, b, power, why, bound} of data.synergies) {
    if (used.has(a) || used.has(b)) continue;
    let best = null;
    for (const la of open) for (const lb of open) {
      if (la === lb || bound && !facing(la, lb) || !data.meta.lanes[la][a] || !data.meta.lanes[lb][b]) continue;
      const score = scorePick(data, {...view, lane: la}, a).score + scorePick(data, {...view, lane: lb}, b).score + FIT * power * (facing(la, lb) ? 0.7 : 0.5);
      if (!best || score > best.score) best = {names: [a, b], lanes: [la, lb], score, why: sentence(why)};
    }
    if (best) out.push(best);
  }
  return out.sort((a, b) => b.score - a.score).filter(p => p.score > 0.5).slice(0, limit);
}

/** Đoán đường cho từng tướng theo đường hay đi; ô đã đặt tay (`fixed`) thì giữ nguyên. */
export function assignLanes(data, names, fixed = {}, lanes = LANES) {
  const kept = Object.fromEntries(Object.entries(fixed).filter(([, n]) => names.includes(n)));
  const rest = names.filter(n => !Object.values(kept).includes(n));
  const free = lanes.filter(l => !kept[l]);
  const share = (n, l) => {
    // 0% có thể do làm tròn. Dùng cùng mốc với tướng thiếu số, tránh log(0) làm mất cả đội hình.
    const pick = k => data.meta.lanes[k][n]?.[1] || (data.builds[n]?.[k] ? 0.3 : 0.001);
    return Math.log(pick(l) / LANES.reduce((s, k) => s + pick(k), 0));
  };
  let best = {score: -Infinity, lanes: {}};
  const walk = (i, score, lanes) => {
    if (i === rest.length || Object.keys(lanes).length === free.length) { if (score > best.score) best = {score, lanes: {...lanes}}; return; }
    for (const l of free) if (!lanes[l]) walk(i + 1, score + share(rest[i], l), {...lanes, [l]: rest[i]});
  };
  walk(0, 0, {});
  return {...kept, ...best.lanes};
}
