// Bản cập nhật vừa dán làm lời khuyên nào đổi. Chỉ hỏi lại đúng những câu mà bước cấm và bước chọn vẫn trả lời, trước và sau khi áp dụng,
// rồi nêu chỗ khác nhau. Không tự kết luận thêm điều gì.
import {LANES, join} from './base.js';
import {newState} from './state.js';
import {view, rankBans, rankPicks, severity, roster} from './advise.js';

const TOP = 5, MOST = 3, HURT = 1.5, SURE = 0.3, CHANGED = 0.05;
const inOut = (a, b) => ({into: b.filter(n => !a.includes(n)), out: a.filter(n => !b.includes(n))}), names = l => l.map(x => x.name);

/** Nhóm tướng đứng đầu của một vị trí: ai vào, ai ra, hoặc ai lên đứng đầu. */
function listShift(a, b) {
  const {into, out} = inOut(a, b);
  return into.length ? `Thêm ${join(into)}, bỏ ${join(out)}.` : a[0] !== b[0] ? `${b[0]} đứng đầu thay cho ${a[0]}.` : null;
}
/** Thứ hạng trong các tướng của bạn. Tướng đổi hạng chỉ vì tướng khác lên xuống thì không nêu. */
function poolShift(a, b) {
  return b.flatMap((x, now) => {
    const was = a.findIndex(y => y.name === x.name);
    return was < 0 || was === now || Math.abs(a[was].score - x.score) < CHANGED ? [] : [{now, by: Math.abs(was - now), text: `${x.name} ${now < was ? 'lên' : 'xuống'} thứ ${now + 1}, trước đó thứ ${was + 1}.`}];
  }).sort((x, y) => y.by - x.by).slice(0, MOST).sort((x, y) => x.now - y.now).map(x => x.text);
}
function banShift(a, b) {
  const {into, out} = inOut(a, b);
  return a[0] !== b[0] ? `Nên cấm ${b[0]} thay cho ${a[0]}.` : into.length ? `Phương án dự phòng: thêm ${join(into)}, bỏ ${join(out)}.` : null;
}
/** Tướng nào bắt đầu hoặc thôi gây khó cho tướng của bạn. */
function duelShift(before, after, mine, lane) {
  const rows = mine.flatMap(me => roster(before).filter(foe => foe !== me).map(foe => { const [x, y] = [before, after].map(d => severity(d, me, lane, foe).value); return {me, foe, by: y - x, turn: (x >= HURT) !== (y >= HURT)}; })).filter(r => r.turn && Math.abs(r.by) >= SURE);
  return rows.sort((x, y) => Math.abs(y.by) - Math.abs(x.by)).slice(0, MOST).map(r => `${r.foe} ${r.by > 0 ? 'nay gây khó' : 'không còn gây khó'} cho ${r.me}.`);
}

/** Trả về [{id, lane, text}]. Đã chọn vị trí thì xét theo vị trí và các tướng của bạn; chưa thì xét nhóm gợi ý của cả năm vị trí. */
export function adviceShift(before, after, {playerRole, championPool, intendedPrimary, overrides}) {
  const at = (lane, pool = championPool, plan = intendedPrimary) => ({...newState({championPool: pool, playerRole: lane, meta: overrides.meta}), intendedPrimary: plan}), ask = s => [before, after].map(d => rankPicks(d, s, view(d, s)));
  if (!playerRole) return LANES.flatMap(lane => { const [a, b] = ask(at(lane, [], null)), text = listShift(names(a.all).slice(0, TOP), names(b.all).slice(0, TOP)); return text ? [{id: 'list', lane, text}] : []; });
  const s = at(playerRole), [a, b] = ask(s), out = [], add = (id, l) => l.filter(Boolean).forEach(text => out.push({id, text}));
  add('pool', poolShift(a.pool, b.pool));
  add('list', [listShift(names(a.outside), names(b.outside))]);
  add('ban', [banShift(...[before, after].map(d => names(rankBans(d, s))))]);
  add('duel', duelShift(before, after, names(a.pool), playerRole));
  return out;
}
