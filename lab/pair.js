// Hai tướng cùng đội phối hợp nhờ chiêu nào. Mỗi luật là một chỗ hai bộ chiêu ăn khớp, đọc từ dữ kiện trong Core và mức trong lab/role.js; không viết câu nào ở đây.
import {once, known, kitOf, mid, most} from './unit.js';
import {LOCK, measure} from './measure.js';
import {role} from './role.js';
import {DRIFT} from './fight.js';
import {farHit, hookOf, primed, setOf, tallyOf, zoneOf} from './lane.js';

const has = (f, ...w) => w.some(x => f.has.has(x)), ramp = (x, a, b) => Math.max(0, Math.min(1, (x - a) / (b - a)));
const SURE = l => !l.cond && l.key !== 'P';

function oneWay(core, a, b) {
  const x = measure(core, a), y = measure(core, b), p = role(core, a), q = role(core, b), ka = kitOf(core, a), kb = kitOf(core, b), out = [];
  const oath = key => Boolean(key) && has(ka.find(k => k.key === key).f, 'oath'), add = (id, w, by = null, to = null, how = null, more = {}) => { if (w >= 0.3) out.push({id, w, who: [a, b], by, to, how, ...oath(by) && {oath: true}, ...more}); }, my = (...w) => ka.find(k => w.every(z => has(k.f, z))), its = (...w) => kb.find(k => w.every(z => has(k.f, z)));
  // Chiêu chỉ nhảy về đồng đội (`ally`) không đưa mình tới gần địch.
  const locks = x.locks.filter(SURE), ways = x.moves.filter(m => !m.ally), dash = ways.find(m => m.key !== 'R') ?? ways[0], comes = x.near && dash ? ramp(Math.max(p.reach, p.open), 0.5, 0.8) : 0, ult = kb[4].f;
  // Một chiêu có thể vừa hất tung vừa choáng. Xét đủ hiệu ứng dù chỉ giữ một loại khi tính thời gian khống chế.
  const needs = its('needsAir');
  if (needs) {
    // Ưu tiên chiêu có hiệu ứng chính đúng loại. Với hiệu ứng kèm theo, chọn chiêu không phải đứng vận trước.
    const lifts = kind => {
      const other = locks.filter(l => ka.some(k => k.key === l.key && has(k.f, kind)));
      return other.find(l => l.kind === kind) ?? other.find(l => !ka.some(k => k.key === l.key && has(k.f, 'channel'))) ?? other[0];
    };
    // `airborne`: chiêu không hất tung nhưng mục tiêu vẫn tính là đang bị hất tung, đã có người xác nhận trong game.
    const up = lifts('knockup'), counts = up ? null : my('airborne'), air = up ?? counts ?? lifts('push');
    if (air) add('air', up ? 3 : 2.4, air.key, needs.key, up ? 'knockup' : counts ? 'airborne' : 'push', primed(core, a, air.key));
  }
  // Chiêu cuối chỉ bay tới tướng đang có dấu, mà khống chế của đồng đội cũng cộng dấu: người mở giao tranh từ xa tạo mục tiêu cho chiêu đó trước khi chủ nhân của dấu vào tầm đánh.
  // Chỉ khống chế làm bất động mới cộng dấu: vùng kéo dần (`drag`) thì không. Ngưng đọng và biến mất làm địch không thể bị nhắm tới nên cũng không tính.
  if (has(ult, 'marked') && has(ult, 'dash') && its('teammark')) {
    const far = l => l.dash || (ka.find(k => k.key === l.key).f.range ?? 0) >= 600, [tag] = x.locks.filter(l => l.key !== 'P' && !l.drag && !['stasis', 'banish'].includes(l.kind)).sort((m, n) => far(n) - far(m) || n.w - m.w);
    if (tag) add('mark', 2 * ramp(p.open, 0.5, 0.85), tag.key, 'R', null, primed(core, a, tag.key));
  }
  // Khống chế cả nhóm, đồng đội nối một chiêu cuối diện rộng. Đẩy lùi thì địch tản ra nên không tính. Chiêu cuối là bẫy phải đặt sẵn hoặc là đường rút của chính người đó (`set`) thì không nối tiếp được.
  // Chiêu chỉ khống chế lâu người đầu tiên (`tail`) thì những người khác chỉ bị làm chậm: phải chậm mạnh mới giữ được cả nhóm. Khống chế chưa tới nửa giây thì không kịp nối; ngưng đọng và biến mất làm địch không nhận sát thương.
  const brief = l => has(ka.find(k => k.key === l.key).f, 'tail'), crowd = locks.filter(l => l.group && (!brief(l) || most(ka.find(k => k.key === l.key).f, 'slow') >= 40) && !['push', 'stasis', 'banish'].includes(l.kind) && LOCK[l.kind] >= 0.5 && l.time >= 0.5).sort((m, n) => (n.key === 'R') - (m.key === 'R') || n.w - m.w)[0], ball = its('ball'), set = has(ult, 'trap') && !has(ult, 'dash') || has(ult, 'rewind');
  const cage = has(ka[4].f, 'trap') && has(ka[4].f, 'dash') && has(ka[4].f, 'group');
  if (ball && comes) add('ball', 3 * comes, dash.key, ball.key);
  else if (!has(ult, 'needsAir') && !set && crowd && has(ult, 'group') && ult.damage.length) add('follow', 2.6 * ramp(q.flood, 0.5, 0.85) * (crowd.key === 'R' && !brief(crowd) ? 1 : 0.8) * ramp(p.open, 0.35, 0.7), crowd.key, 'R', brief(crowd) ? 'slow' : has(ka.find(k => k.key === crowd.key).f, 'push') ? 'push' : crowd.kind, primed(core, a, crowd.key));
  else if (!has(ult, 'needsAir') && !set && cage && has(ult, 'group') && ult.damage.length) add('follow', 2.4 * ramp(q.flood, 0.5, 0.85), 'R', 'R', 'cage');
  // Vùng khống chế phải đặt trước vài giây: đồng đội giữ cả nhóm lại là lúc chắc chắn có người còn đứng trong vùng.
  const zone = zoneOf(core, b);
  if (zone && !zone.hex && crowd) add('plant', 2 * ramp(p.open, 0.35, 0.7) * (crowd.key === 'R' && !brief(crowd) ? 1 : 0.8), crowd.key, zone.key, zone.kind, primed(core, a, crowd.key));
  const escort = its('escort', 'ally') ?? (has(ult, 'ally') && has(ult, 'knockup') && !has(ult, 'save') ? kb[4] : null);
  if (escort && comes) add('escort', 2 * comes, dash.key, escort.key, has(escort.f, 'save') ? 'save' : 'join');
  // Giữ chân trước để chiêu giữ chân khó trúng của đồng đội chắc chắn trúng. Bẫy thường phải đặt sẵn (`laid`) nên chỉ nối theo, không mở đầu.
  // Không có chiêu chắc tay thì khống chế phải đủ điều kiện mới có vẫn tính khi đủ dài, nhưng kém hơn.
  const laid = l => l.key !== 'R' && has(ka.find(k => k.key === l.key).f, 'trap'), chain = kb.find(({key, f}) => key !== 'P' && has(f, 'root') && has(f, 'trap', 'shot') && has(f, 'trap', 'cond')), first = locks.filter(l => l.kind !== 'push' && !laid(l)).sort((m, n) => n.w - m.w)[0], maybe = first ?? x.locks.filter(l => l.kind !== 'push' && l.w >= 0.35 && !laid(l)).sort((m, n) => n.w - m.w)[0];
  // Khống chế tầm gần của người có chiêu móc chỉ với tới sau khi đã kéo.
  const hook = hookOf(core, a), via = l => hook?.then?.key === l.key ? {hook: hook.key} : primed(core, a, l.key);
  // Khống chế chắc duy nhất là chiêu cuối mà có chiêu móc thì nối ngay theo chiêu móc: dùng được từ đầu trận, người bị kéo cũng không né được.
  const reel = maybe?.key === 'R' && hook && !hook.then;
  if (maybe && chain) add('chain', 2.5 * Math.min(1, 0.5 + maybe.w / 2) * (first ? 1 : 0.6) * (has(chain.f, 'trap') ? 1 : 0.65), reel ? null : maybe.key, chain.key, has(chain.f, 'trap') ? 'trap' : 'root', reel ? {hook: hook.key} : {...setOf(core, a, maybe.key) && {zone: setOf(core, a, maybe.key)}, ...maybe.kind === 'stasis' && {still: true}, ...DRIFT.includes(maybe.kind) && {drift: true}, ...farHit(core, b, chain.key) && {far: true}, ...via(maybe)});
  // Chiêu mạnh lên khi mục tiêu đang bị làm chậm hoặc đang bị trói: chậm thành trói, trói thành choáng.
  const rise = kb.find(({f}) => has(f, 'root') && has(f, 'stun') && has(f, 'cond')), bind = x.locks.find(l => l.kind === 'root' && !l.cond && !laid(l));
  // Làm chậm thì gần như tướng nào cũng có: chỉ tính chiêu chắc chắn trúng hoặc làm chậm thật nặng, và đủ một giây để chiêu nối tiếp tới nơi.
  const drag = ka.filter(k => (k.f.effects.slow ?? []).some(e => !e.for || mid(e.for) >= 1) && most(k.f, 'slow') >= (k.key === 'P' || has(k.f, 'aimed') ? 20 : 45)).sort((m, n) => (m.key === 'R') - (n.key === 'R') || most(n.f, 'slow') - most(m.f, 'slow'))[0];
  if (rise && bind) add('deepen', 2, bind.key, rise.key, 'stun', primed(core, a, bind.key));
  else if (rise && drag) add('deepen', drag.key === 'R' ? 0.8 : 1.3, drag.key, rise.key, 'root');
  // Đồng đội sống nhờ đòn đánh.
  const hits = ramp(y.deal.hits / y.deal.all, 0.5, 0.65) * ramp(q.steady, 0.5, 0.8), frail = ramp(0.6 - q.tough, 0, 0.25), shares = ka.find(k => has(k.f, 'share') && k.f.effects.as), speed = ka.find(k => has(k.f, 'ally') && k.f.effects.as), reach = my('reach', 'ally') ?? ka.find(k => has(k.f, 'reach') && has(k.f, 'mend')), proc = my('proc', 'stun');
  // Cộng thêm sát thương vào đòn đánh của đồng đội.
  const edge = ka.find(k => !['P', 'R'].includes(k.key) && has(k.f, 'ally') && k.f.damage.length && !has(k.f, 'shield', 'mend', 'aimed', 'dash', 'save'));
  if (edge) add('empower', 2.2 * hits * Math.min(1, edge.f.damage[0].times / 3), edge.key);
  if (speed) add('speed', 2.5 * hits, speed.key);
  else if (shares) add('speed', 1.2 * hits, shares.key);
  if (reach && !y.near) add('reach', 2.5 * hits, reach.key);
  if (proc && !y.near) add('proc', 2 * hits, proc.key, tallyOf(core, a)?.key ?? null);
  // Hiệu ứng nằm trên mục tiêu làm sát thương phép của cả đội mạnh hơn.
  const open = my('amp', 'exposed');
  if (open) add('expose', 1.6 * ramp(y.deal.m / y.deal.all, 0.5, 0.8) * ramp(q.harm, 0.2, 0.6), open.key);
  const cover = ka.find(k => k.key !== 'P' && has(k.f, 'ally') && has(k.f, 'guard', 'cleanse', 'immune')), own = kb.some(k => has(k.f, 'immune', 'cleanse') || has(k.f, 'guard') && most(k.f, 'dr') < 80), save = my('save', 'ally'), ferry = my('ferry', 'ally');
  if (cover && y.near && !own) add('cover', 2.5 * ramp(q.reach, 0.5, 0.8), cover.key, null, has(cover.f, 'guard', 'immune') ? 'guard' : 'cleanse');
  if (save && !ferry) add('save', 2 * Math.max(hits, ramp(q.harm, 0.6, 0.9)) * ramp(0.8 - q.tough, 0, 0.25), save.key);
  if (ferry) ferry.key === 'R' ? add('ferry', 2.5 * ramp(q.open, 0.6, 0.85) * ramp(q.tough, 0.5, 0.75), 'R', null, null, has(ferry.f, 'oath') ? {bound: true} : {}) : add('fetch', 1.6 * frail * ramp(q.harm, 0.6, 0.9), ferry.key);
  const shield = ka.find(k => k.key !== 'P' && has(k.f, 'ally', 'mend') && has(k.f, 'shield', 'mend', 'mshield')) ?? ka.find(k => has(k.f, 'wall')) ?? null;
  if (!save && !speed) add('peel', 2 * (shield ? ramp(p.guard, 0.75, 0.95) : ramp(p.guard, 0.85, 1)) * frail * ramp(q.harm, 0.6, 0.9), shield?.key ?? null, null, shield ? has(shield.f, 'wall') ? 'wall' : 'shield' : null);
  // Khống chế chắc để đồng đội áp sát hoặc dồn sát thương.
  // Ngưng đọng thì không nhận sát thương, nên không phải lúc để dồn chiêu.
  if (first && first.kind !== 'stasis' && comes) add('hold', 1.6 * ramp(p.grip, 0.5, 0.85) * ramp(q.harm, 0.55, 0.85) * Math.max(ramp(q.burst, 0.4, 0.8), ramp(q.reach, 0.3, 0.7)), first.key, null, q.near && q.reach > q.burst ? 'reach' : 'burst', via(first));
  return out;
}
/** Những chỗ ăn khớp của hai tướng, mạnh nhất đứng trước. `who[0]` là người tạo điều kiện bằng chiêu `by`, `who[1]` là người hưởng lợi bằng chiêu `to`; `how` nói rõ hơn cách ăn khớp; `bound`: chỉ có giữa hai người đi cùng đường, vì chiêu này chỉ dùng được với một đồng đội đã chọn từ đầu trận (`oath`). `oath`: `by` là chiêu như vậy, người đi cùng đường chính là người được đưa vào địch. */
export const pair = (core, a, b) => !known(core, a) || !known(core, b) || a === b ? [] : once(core, `pair ${[a, b].sort().join('|')}`, () => { const [x, y] = [a, b].sort(); return [...oneWay(core, x, y), ...oneWay(core, y, x)].sort((p, q) => q.w - p.w); });
