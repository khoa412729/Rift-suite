// Nên chọn ai, nên cấm ai. Hàm thuần: đưa dữ liệu và đội hình vào, nhận gợi ý kèm lý do ra.
// Điểm tính theo cỡ "điểm phần trăm thắng"; mỗi khoản cộng trừ đều mang theo câu lý do của chính nó.

import {LANES, BOT, LANE_VN, has, wordCount, cap, join, facing, isSquishyCarry, damageShare, damageOf, lanesOf} from './base.js';
import {patchEffect} from './patch.js';
import {styleReasons} from './team.js';
import {answers, combos, reasonFor, worryFor} from './lab.js';

const TEXT_WORDS = 13;
const MAIN = 0.8;
// Mức cộng, trừ cho mỗi địch và mức tối đa, theo từng kiểu chiêu gặp chiêu (xem lab.js).
const GAIN = {deny: [0.8, 2.4], ground: [0.7, 2.1], wall: [0.4, 1.2], guard: [0.6, 1.8], immune: [0.6, 1.8], cleanse: [0.6, 1.8], stop: [0.5, 1.5], evade: [0.35, 0.7], hold: [0.5, 1], save: [0.5, 1.5], see: [0.3, 0.6], steal: [0.8, 2.4]};
const LOSS = {deny: [1.1, 3.3], ground: [0.9, 2.7], wall: [0.6, 1.8], guard: [0.35, 0.7], immune: [0.35, 0.7], stop: [0.35, 1.05], evade: [0.2, 0.4], hold: [0.3, 0.6]};
const HARDEST = new Set(['guard', 'immune', 'cleanse']);

/** Câu đầu của lời cảnh báo, bỏ tên tướng ở đầu vì tên đã ghi ngay phía trên. */
const firstWords = (name, s) => (s.startsWith(`${name} `) ? s.slice(name.length + 1) : s).split('. ')[0].replace(/\.$/, '');
const sentence = s => s[0].toUpperCase() + s.slice(1) + '.';

const taken = d => new Set([d.me, ...Object.values(d.allies), ...Object.values(d.enemies), ...d.bans].filter(Boolean));
const shrunk = ([win, pick]) => (win - 50) * pick / (pick + 3);

/** Tướng `name` ở đường `lane` gặp các tướng địch `enemies` thì lời lỗ chỗ nào. */
export function versus(data, name, lane, enemies) {
  const me = t => has(data, name, t), foes = Object.entries(enemies), out = [];
  const near = l => facing(l, lane) ? 1.5 : 1;
  const add = (score, text, kind, names) => out.push({score, text, kind, names});
  const direct = new Set();
  for (const c of data.counters) {
    const foe = foes.find(([, n]) => n === (c.by === name ? c.vs : c.by));
    if (!foe || (c.by !== name && c.vs !== name)) continue;
    const w = c.power * (facing(foe[0], lane) ? 1 : 0.55);
    if (c.by === name) add(w, `Khắc chế ${c.vs}: ${c.why}.`, 'counter', [c.vs]);
    else add(-w, `Bị ${c.by} khắc chế: ${c.why}.`, 'countered', [c.by]);
    direct.add(`${c.by}|${c.vs}`);
  }
  // Luật chung theo đặc điểm, bỏ qua cặp đã có trong bảng khắc chế để không tính hai lần.
  const group = (ok, each, max, text, mine = true) => {
    const l = foes.filter(([, n]) => ok(n) && !direct.has(mine ? `${name}|${n}` : `${n}|${name}`));
    if (!l.length) return;
    const names = l.map(([, n]) => n);
    add((mine ? 1 : -1) * cap(l.reduce((s, [k]) => s + each * near(k), 0), max), text(join(names.slice(0, 3))), mine ? 'plus' : 'minus', names);
  };
  const is = t => n => has(data, n, t);
  // Chiêu gặp chiêu do Lab suy ra: gom các địch bị cùng một chiêu xử lý vào một lý do.
  const met = new Map(), collect = (list, mine, foe) => { for (const x of list) { const k = `${mine}|${x.id}|${mine ? x.how : ''}`; met.set(k, {x, mine, foes: [...met.get(k)?.foes ?? [], {...foe, by: x.by, vs: x.vs, weak: x.w < 0.6 && x.id === 'deny'}]}); } };
  for (const [l, n] of foes) {
    if (!direct.has(`${name}|${n}`)) collect(answers(data, name, n), true, {lane: l, name: n});
    if (!direct.has(`${n}|${name}`)) collect(answers(data, n, name), false, {lane: l, name: n});
  }
  for (const {x, mine, foes: l} of met.values()) {
    const [each, max] = (mine ? GAIN : LOSS)[x.id] ?? [], text = each && (mine ? reasonFor(x, l) : worryFor(x, l));
    if (!text || !mine && x.id === 'hold' && !isSquishyCarry(data, name)) continue;
    const sum = l.reduce((s, f) => s + each * near(f.lane) * (f.weak ? 0.5 : 1) * (HARDEST.has(x.id) && !(mine ? [f.name] : [name]).some(n => is('engage')(n) || is('pick')(n)) ? 0.4 : 1), 0);
    add((mine ? 1 : -1) * cap(sum, max), text, mine ? 'plus' : 'minus', l.map(f => f.name));
  }
  if (me('stopsPoke')) group(is('poke'), 0.5, 1.5, s => `R chặn sát thương tầm xa của ${s}.`);
  if (me('resistsMagic')) group(n => data.champions[n].dmg === 'ap' && damageShare(data, n) === 1, 0.7, 2.1, s => `Kháng phép tốt trước ${s}.`);
  if (me('dive') || me('pick')) group(n => is('immobile')(n) && isSquishyCarry(data, n), 0.5, 1.5, s => `Dễ bắt ${s} do không có chiêu cơ động.`);
  if (me('cc')) group(n => is('reset')(n) && is('attacks')(n) && !is('immobile')(n), 0.6, 1.2, s => `Có khống chế để giữ chân ${s}.`);
  if (me('immobile')) group(is('dive'), 0.5, 2, s => `Không có chiêu cơ động, dễ bị ${s} bắt.`, false);
  const fronts = foes.map(f => f[1]).filter(is('front'));
  if (fronts.length > 1) {
    const w = fronts.length - 1;
    if (me('antitank')) add(cap(1.1 * w, 3), `Hạ được tướng đỡ đòn: ${join(fronts.slice(0, 3))}.`, 'plus', fronts);
    else if (me('burst') && !me('front')) add(-cap(0.6 * w, 1.8), 'Địch nhiều tướng đỡ đòn, khó hạ gục.', 'minus', fronts);
  }
  const stun = foes.filter(([, n]) => is('cc')(n));
  // Nhiều điểm cộng chung chung không nặng bằng một điểm rõ ràng: khoản sau chỉ tính một nửa khoản trước.
  out.filter(r => r.kind === 'plus').sort((a, b) => b.score - a.score).forEach((r, i) => { r.score *= 0.5 ** i; });
  if (stun.length > 2 && me('reset') && !me('projectile')) add(-1, 'Địch nhiều khống chế, khó áp sát.', 'minus', stun.map(f => f[1]));
  return out;
}

/** Tướng `name` hợp với đồng đội chỗ nào, lấp được chỗ thiếu nào. Biết từ hai đồng đội trở lên mới nói về cả đội. */
function together(data, name, lane, allies, enemies) {
  const mates = Object.values(allies), me = t => has(data, name, t), out = [], known = new Set();
  const add = (score, text, kind) => out.push({score, text, kind});
  for (const s of data.synergies) {
    const other = s.a === name ? s.b : s.b === name ? s.a : null;
    const at = other && Object.keys(allies).find(l => allies[l] === other);
    if (at) { add(s.power * (facing(at, lane) ? 0.7 : 0.5), sentence(s.why), 'synergy'); known.add(other); }
  }
  // Cặp chưa có trong bảng thì Lab xét bộ chiêu của hai tướng; cặp sau chỉ tính một nửa cặp trước.
  Object.entries(allies).filter(([, n]) => !known.has(n)).map(([l, n]) => ({l, x: combos(data, name, n)[0]})).filter(c => c.x)
    .map(({l, x}) => ({score: x.w * (facing(l, lane) ? 0.6 : 0.4), text: x.text})).sort((a, b) => b.score - a.score).forEach((c, i) => add(c.score * 0.5 ** i, c.text, 'synergy'));
  const divers = Object.values(enemies).filter(n => has(data, n, 'dive'));
  const carry = allies.dragon ?? mates.find(n => has(data, n, 'dps') && !has(data, n, 'front'));
  if (me('peel') && divers.length && carry) add(cap(0.7 * divers.length, 2.1) * (lane === 'support' ? 1 : 0.5), `Bảo vệ được ${carry} trước ${join(divers.slice(0, 3))}.`, 'plus');
  out.push(...styleReasons(data, name, mates, Object.values(enemies)));
  const f = [0, 0, 0.5, 0.8, 1][mates.length];
  if (!f) return out;
  const none = t => !mates.some(n => has(data, n, t));
  const front = me('front') && none('front') ? 2 * f : 0, engage = me('engage') && none('engage') ? 1 * f : 0;
  if (front && engage) add(front + engage, 'Đội chưa có tướng đỡ đòn và mở giao tranh.', 'need');
  else if (front) add(front, 'Đội chưa có tướng đỡ đòn.', 'need');
  else if (engage) add(engage, 'Đội thiếu tướng mở giao tranh.', 'need');
  const team = damageOf(data, mates), mine = data.champions[name].dmg, w = damageShare(data, name);
  for (const [much, little, word, other] of [['ad', 'ap', 'vật lý', 'phép'], ['ap', 'ad', 'phép', 'vật lý']]) {
    if (team[much] < 1.8 || team[little] > 0.6) continue;
    if (mine === little) add(1.8 * f * w, `Đội thiếu sát thương ${other}.`, 'need');
    else if (mine === much) add(-1 * f * w, `Đội đã thiên về sát thương ${word}, địch dễ chống đỡ.`, 'minus');
  }
  // Lượt cuối của đội mà vẫn thiếu người đỡ đòn thì chọn thêm tướng mỏng là hết đường sửa.
  if (mates.length > 3 && none('front') && !me('front')) add(-0.8, 'Đội vẫn chưa có tướng đỡ đòn.', 'minus');
  const fronts = Object.values(enemies).filter(n => has(data, n, 'front')).length;
  if (mates.length > 2 && fronts > 1 && none('dps') && none('antitank') && (me('dps') || me('antitank'))) add(1.4 * f, 'Đội thiếu sát thương liên tục để hạ tướng đỡ đòn.', 'need');
  const soft = mates.filter(n => has(data, n, 'immobile') && isSquishyCarry(data, n));
  if (soft.length > 2 && me('immobile') && isSquishyCarry(data, name)) add(-0.9, 'Đội đã nhiều tướng mỏng, kém cơ động.', 'minus');
  if (mates.length > 2 && me('cc') && mates.filter(n => has(data, n, 'cc')).length < 2) add(0.9 * f, 'Đội thiếu khống chế.', 'need');
  return out;
}

/** Địch còn lượt thì còn có thể ra tướng khắc mình: tính những tướng khắc chế chưa ai chọn, chưa bị cấm, theo mức hay gặp. */
function ahead(data, name, lane, draft) {
  const used = taken(draft), out = [], open = LANES.filter(l => !draft.enemies[l]);
  const threats = data.counters.filter(c => c.vs === name && !used.has(c.by)).map(c => ({name: c.by, w: open.reduce((s, l) => {
    const rows = data.meta.lanes[l], total = Object.values(rows).reduce((x, r) => x + r[1], 0);
    return s + (facing(l, lane) ? Math.max(0, c.power - 2) : 0.3 * Math.max(0, c.power - 2)) * (rows[c.by]?.[1] ?? 0) / total;
  }, 0)})).filter(t => t.w > 0).sort((a, b) => b.w - a.w);
  const risk = threats.reduce((s, t) => s + t.w, 0), names = threats.slice(0, 2).map(t => t.name);
  if (risk) out.push({score: -cap(risk * 8, 1.5), text: `Dễ bị ${join(names)} khắc chế.`, kind: 'open', names});
  if (draft.enemies[lane]) return out;
  const row = data.meta.lanes[lane][name];
  if (row && open.length && row[0] > 51 && row[1] + row[2] > 25) out.push({score: 0.4, text: 'Mạnh và thường bị chọn trước.', kind: 'contest'});
  if (has(data, name, 'late') && !has(data, name, 'front')) out.push({score: -0.4, text: 'Yếu đầu trận, chọn sớm dễ gặp bất lợi.', kind: 'minus'});
  const often = LANES.filter(l => (data.meta.lanes[l][name]?.[1] ?? 0) >= 1.5);
  if (often.length > 1 && often.includes(lane)) out.push({score: 0.4, text: `Đi được ${join(often.slice(0, 2).map(l => LANE_VN[l]))}, địch khó dự đoán.`, kind: 'flex'});
  return out;
}

export function scorePick(data, draft, name, {metaWeight = draft.metaWeight ?? 1} = {}) {
  const {lane} = draft, row = data.meta.lanes[lane][name] ?? null;
  const reasons = [...versus(data, name, lane, draft.enemies), ...together(data, name, lane, draft.allies, draft.enemies), ...ahead(data, name, lane, draft)];
  if (row) reasons.push({score: metaWeight * Math.max(-2, cap(0.6 * shrunk(row), 2)), text: `Tỉ lệ thắng ${shrunk(row) > 0 ? 'cao' : 'thấp'} ở đường này.`, kind: 'meta'});
  else if (data.added?.includes(name)) reasons.push({score: -0.5, text: 'Tướng mới, chưa có số liệu.', kind: 'meta'});
  else reasons.push({score: -1.5 * metaWeight, text: 'Ít được chọn ở đường này.', kind: 'meta'});
  const patch = patchEffect(data, name, lane);
  if (patch) reasons.push({score: 0.6 * patch.dir * metaWeight, text: `${patch.dir > 0 ? 'Được tăng' : 'Bị giảm'} sức mạnh ở bản ${patch.v}.`, kind: 'patch'});
  const level = draft.pool?.[name] ?? 0, main = level === 2;
  if (level) reasons.push({score: MAIN * level / 2, text: main ? 'Tướng sở trường của bạn.' : 'Tướng bạn chơi được.', kind: 'main'});
  return {name, lane, main, win: row?.[0] ?? null, row, score: reasons.reduce((s, r) => s + r.score, 0), reasons: reasons.sort((a, b) => Math.abs(b.score) - Math.abs(a.score))};
}

/** Lý do để hiện: tỉ lệ thắng đã có con số riêng nên không nhắc lại; khoản nặng nhất trước, thêm điều đáng ngại nếu có, không vượt quá số chữ cho phép.
 *  `seen`: lý do đầu của các gợi ý đứng trên, đã nói rồi thì đưa lý do khác lên trước. */
function shown(data, s, seen = new Set()) {
  const good = s.reasons.filter(r => r.score >= 0.4 && r.kind !== 'meta' && r.kind !== 'main'), bad = s.reasons.filter(r => r.score <= (r.kind === 'open' ? -0.4 : -1.5));
  if (!good.length) good.push({score: 0, text: `${data.champions[s.name].role}.`, kind: 'role'});
  const fresh = good.findIndex(r => !seen.has(r.text));
  if (fresh > 0) good.unshift(...good.splice(fresh, 1));
  seen.add(good[0].text);
  const out = [good[0]];
  for (const r of [...bad, ...good.slice(1)]) {
    if (out.length < 2 && wordCount(`${out[0].text} ${r.text}`) <= TEXT_WORDS) out.push(r);
  }
  return {...s, all: s.reasons.filter(r => Math.abs(r.score) >= 0.3 || r.kind === 'main'), reasons: out};
}

/** Nói rõ gợi ý đang tính theo tình huống nào: chọn sớm khi chưa thấy đối thủ, hay chọn sau khi đã thấy. */
export function turnNote({lane, enemies}) {
  const seen = (BOT.includes(lane) ? BOT : [lane]).map(l => enemies[l]).filter(Boolean);
  return seen.length ? `Đối thủ: ${join(seen)}. Ưu tiên khắc chế.` : 'Chưa biết đối thủ, ưu tiên tướng an toàn.';
}

export function suggestPicks(data, draft, limit = 3) {
  const used = taken(draft);
  // Chỉ gợi ý tướng chơi được, trừ khi không còn ai chơi được ở đường này.
  const mine = draft.onlyPool ? Object.keys(draft.pool ?? {}).filter(n => data.builds[n]?.[draft.lane] && !used.has(n)) : [];
  const all = Object.keys(data.builds).filter(n => data.builds[n][draft.lane] && !used.has(n))
    .filter(n => !mine.length || mine.includes(n))
    .map(n => scorePick(data, draft, n)).sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
  const top = all.slice(0, limit), best = all.find(s => s.main);
  // Khuyên tướng không biết chơi thì vô ích: tướng tủ tốt nhất luôn có một chỗ, trừ khi trận này quá tệ.
  if (best && !top.includes(best) && best.score > -0.5) { top.pop(); top.splice(2, 0, best); }
  const seen = new Set(), picks = top.map(s => shown(data, s, seen));
  let avoid = null, worst = -2;
  for (const s of all.filter(x => !top.includes(x))) {
    const row = data.meta.lanes[draft.lane][s.name];
    if (!s.main && (avoid?.main || !row || row[1] < 3) || s.score > -1) continue;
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
    const main = lanesOf(data, n).find(l => data.meta.lanes[l][n]), [win, pick] = data.meta.lanes[main][n], ban = Math.max(...lanes.map(l => data.meta.lanes[l][n][2]));
    const gain = lanes.reduce((s, l) => s + (data.meta.lanes[l][n][0] - 50) * data.meta.lanes[l][n][1], 0) / (1 - ban / 100);
    // Tướng khó chịu nhất thường chỉ thắng quanh 50% vì hay bị cấm và ai cũng biết đề phòng, nên tỉ lệ bị cấm được tính riêng.
    const reasons = [{score: Math.max(0, gain / 10 * (facing(main, draft.lane) ? 1.25 : 1)) + ban * (mains.length ? 0.05 : 0.08), text: sentence(firstWords(n, c.threat)), kind: 'meta'}];
    const total = lanes.reduce((s, l) => s + data.meta.lanes[l][n][1], 0), often = 1.6 * cap(total / 6, 1) / Math.sqrt(mains.length);
    for (const m of mains) {
      for (const r of versus(data, m, draft.lane, {[main]: n})) {
        if (r.kind === 'countered') reasons.push({...r, score: -r.score * often, text: r.text.replace(`Bị ${n} khắc chế:`, `Khắc chế ${m}:`)});
      }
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
      const rank = foe ? s.score * 0.45 + Math.log(rows[n][1] / total * 100) : s.score + (rows[n] ? cap(Math.log10(1 + rows[n][1]), 1) * 0.5 : 0);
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
const theirs = r => ({...r, text: r.text.replace(/^Đội (?!ta)/, 'Đối phương ').replace(/^Địch/, 'Đội ta').replace(/địch/g, 'đội ta').replace(/ của đội\./, ' của đối phương.')});

/** Được chọn hai lượt liền thì lấy luôn một cặp hợp nhau. */
export function suggestPairs(data, draft, side, limit = 2) {
  const foe = side === 'enemies', us = {...draft.allies, ...draft.me ? {[draft.lane]: draft.me} : {}}, mine = foe ? draft.enemies : us, used = taken(draft), open = LANES.filter(l => !mine[l]);
  const view = {allies: mine, enemies: foe ? us : draft.enemies, bans: draft.bans, me: null, metaWeight: draft.metaWeight}, out = [];
  for (const {a, b, power, why} of data.synergies) {
    if (used.has(a) || used.has(b)) continue;
    let best = null;
    for (const la of open) for (const lb of open) {
      if (la === lb || !data.meta.lanes[la][a] || !data.meta.lanes[lb][b]) continue;
      const score = scorePick(data, {...view, lane: la}, a).score + scorePick(data, {...view, lane: lb}, b).score + power * (facing(la, lb) ? 0.7 : 0.5);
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
    const pick = k => data.meta.lanes[k][n]?.[1] ?? (data.builds[n]?.[k] ? 0.3 : 0.001);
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
