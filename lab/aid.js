// Giúp đồng đội: một tướng trao được gì cho đồng đội, và trao cho ai thì đội được lợi nhất.
import {hasteFor} from './attack-items.js';
import {aidEvent} from './aid-items.js';
import {once, known, kitOf, most, mid, unit, worth, usualOf, moved, yard} from './unit.js';
import {HARD, LOCK, isFrontline, lasts, leansOnAttacks, swell, trouble} from './fight.js';
import {rhythm, teamOf, usualTeams, fillTeam, effort, strike, mean, aidBonus, sharedWound, shieldCut} from './score.js';

/** Bám hẳn vào một đồng đội thì mọi chiêu đều dành cho người đó; tướng khác chia cho cả nhóm (SPREAD). LAND là phần máu và lá chắn tới đúng lúc cần. */
const SPREAD = 0.55, LAND = 0.75, UP = 0.7;
const CONTROL = ['slow', 'silence', ...Object.keys(LOCK)];
/** Tướng này bám vào đồng đội được, và khi đó không ai chọn làm mục tiêu được. */
export const attaches = (core, name) => kitOf(core, name).some(({f}) => f.has.has('untouchable') && f.has.has('ally'));
const helps = f => f.has.has('ally') || Boolean(f.effects.mend);
const kitHelps = (core, name) => kitOf(core, name).some(({key, f}) => key !== 'P' && helps(f) && ['mend', 'shield', 'as'].some(w => f.effects[w]));
/** Món này có ích cho đồng đội. */
export const shared = (core, name) => /\bally\b/.test(core.items[name] ?? '');
/** Có chiêu hồi máu, lá chắn hay tốc độ đánh cho đồng đội thì giá trị của tướng nằm ở cả người được giúp. */
export const gives = (core, name) => once(core, `gives ${name}`, () => attaches(core, name) || kitHelps(core, name));

/** Phần người trao nhận khi đang giúp một đồng minh, cùng mức duy trì với gift. */
export function ownerBlessing(core, u) {
  if (!u.fx.some(f => f.effects.bless)) return '';
  const kit = kitOf(core, u.name);
  const kind = kit.some(({f}) => f.effects.mend) ? 'heal' :
    kit.some(({key, f}) => key !== 'P' && f.has.has('ally') && f.effects.shield) ? 'shield' : null;
  if (!kind) return '';
  return u.fx.flatMap(f => {
    if (!f.effects.bless) return [];
    const buff = aidEvent(core, f, {target:'ally', kind})?.owner;
    return Object.entries(buff ?? {}).map(([k,v]) => (k === 'onHitMagic' ? 'a:m' : k) + Math.round(v * UP));
  }).join(' ');
}

/** Những gì `u` trao cho một đồng đội trong một lượt giao tranh, viết bằng ký hiệu của Core để cộng thẳng vào người nhận.
 *  `friend`: người nhận là đồng đội đã được bám lâu nhất, tức người đi cùng đường.
 *  `event` ràng buộc hiệu ứng trang bị. Dùng aidEvent nếu cần số thô của riêng sự kiện. */
export function gift(core, u, friend = false, event = u.state?.aid) {
  const part = attaches(core, u.name) ? 1 : SPREAD, sum = {shield: 0, heal: 0, as: 0, ap: 0, hit: 0, amp: 0, redirect: 0, antishield: 0, aegis: 0}, words = new Set();
  let purges = 0;
  const total = (f, w) => (f.effects[w] ?? []).filter(e => !e.percent).reduce((s, e) => s + worth(u, e.terms, u), 0);
  for (const {key, f} of kitOf(core, u.name)) {
    if (!helps(f)) continue;
    const {casts, share} = key === 'P' ? {casts: 1.5, share: 1} : rhythm({key, f}, hasteFor(u, key));
    const power = casts * (key === 'R' ? 1 + u.sum('ampult') / 100 : 1);
    sum.heal += total(f, 'mend') * power;
    if (f.has.has('ally') && key !== 'P') { sum.shield += total(f, 'shield') * power; sum.as += most(f, 'as') * share; if (f.has.has('cleanse')) purges++; }
  }
  let more = u.sum('healout');
  if (friend) for (const {f} of kitOf(core, u.name)) { more += most(f, 'friend'); sum.hit += total(f, 'friendhit') * UP; }
  // Khi không có lịch sử kích hoạt, chỉ ước lượng trao chỉ số nếu bộ chiêu thật sự có thể kích hoạt.
  const possible = sum.heal > 0 ? {kind: 'heal', target: 'ally'} : sum.shield > 0 ? {kind: 'shield', target: 'ally'} : null;
  u.fx.forEach((f, i) => {
    if (f.has.has('weakall') && u.kept('weakall', i)) words.add(`weakall${most(f, 'weakall')}`);
    if (f.has.has('aura') && f.effects.mamp && u.kept('mamp', i)) words.add(`mamp${most(f, 'mamp')}`);
    if (!helps(f)) return;
    if (f.effects.selfcast && (u.state?.purify?.self || u.state?.purify?.ready === false || (f.effects.uncontrolled && u.state?.purify?.controlled))) return;
    const on = w => u.kept(w, i);
    if (f.effects.bless) {
      const buff = aidEvent(core, f, event ?? possible)?.ally;
      if (buff && on('hits')) {
        sum.as += (buff.as ?? 0) * UP;
        sum.hit += (buff.onHitMagic ?? 0) * UP;
      }
      if (buff && on('spells')) {
        sum.ap += (buff.ap ?? 0) * UP;
        if (buff.haste) sum.haste = (sum.haste ?? 0) + buff.haste * UP;
      }
      return;
    }
    if (f.effects.siphon || f.effects.nova || event && (f.effects.nearallies || f.effects.windup && f.effects.targetlevel)) {
      const ally = aidEvent(core, f, event)?.ally;
      if (ally?.heal && on('mend')) sum.heal += ally.heal;
      if (ally?.msp && on('msp')) sum.msp = (sum.msp ?? 0) + ally.msp;
      return;
    }
    if (f.effects.controlhaste) {
      const can = event ? aidEvent(core, f, event)?.takenPct : kitOf(core, u.name).some(k => CONTROL.some(w => k.f.has.has(w)));
      if (can && on('mark')) sum.amp += most(f, 'mark') * 0.5;
      return;
    }
    if (f.effects.relay && event) {
      const sent = aidEvent(core, f, event);
      if (sent && sent.recipient === (event.recipient ?? 'initial')) {
        if (on('mend')) sum.heal += sent.ally.heal ?? 0;
        if (on('shield')) sum.shield += sent.ally.shield ?? 0;
      }
      return;
    }
    // Nhịp hồi theo giây cần biết người tham chiến và đồng minh được chọn.
    if (f.effects.mend?.some(e => e.when.includes('s'))) return;
    sum.heal += total(f, 'mend') * (f.cd && f.cd[0] < 20 ? 1.6 : 1) * (on('mend') ? 1 : 0);
    sum.shield += total(f, 'shield'); if (on('aegis')) sum.aegis += total(f, 'aegis');
    if (on('hits')) { sum.as += (f.effects.catcher ? u.enabled(f, f.effects.as[0], 'as') ? u.num(f.effects.as[0].terms[0]) : 0 : most(f, 'as')) * UP; sum.hit += f.damage.filter(d => d.when[0] === 'a').reduce((s, d) => s + mid(d.terms[0].v), 0) * UP; }
    if (f.effects.shareheal && on('heal') && !(u.state?.allyDistance > f.range)) sum.heal += total(f, 'heal');
    if (f.effects.redirect && on('redirect') && u.state?.vowNearby !== false) sum.redirect += most(f, 'redirect');
    if (f.has.has('cleanse') && on('cleanse')) purges++;
  });
  // Giữ số nguồn dùng độc lập. Một chiêu và một món có thể dùng vào hai lần khống chế khác nhau.
  if (purges) words.add(purges === 1 ? 'cleanse' : 'cleanse' + purges);
  // Đánh trùng mục tiêu trong lúc hiệu ứng còn tác dụng: cùng ước lượng với phá lá chắn. Thiêu Đốt đã tính riêng.
  const cut = sharedWound(core, u, UP);
  if (cut) words.add(cut);
  sum.antishield = shieldCut(core, u) * UP;
  sum.shield *= part * LAND * (1 + (more + (event ? 0 : aidBonus(u, 'shield'))) / 100);
  sum.heal *= part * LAND * (1 + (more + (event ? 0 : aidBonus(u, 'mend'))) / 100);
  return [...words, ...Object.entries(sum).filter(([, v]) => v >= 1).map(([w, v]) => `${w === 'hit' ? 'a:m' : w}${Math.round(w === 'shield' || w === 'heal' ? v / 5 : v) * (w === 'shield' || w === 'heal' ? 5 : 1)}`)].join(' ');
}

/** Tướng đánh gần phải vào giữa đội địch nên bị nhắm tới nhiều hơn tướng đứng xa. */
const CLOSE = 0.34, AWAY = 0.24;
const LANES = ['baron', 'jungle', 'mid', 'dragon', 'support'], BOT = ['dragon', 'support'];
/** Đồng đội với bộ thường dùng, có thêm phần được trao. Đồng đội giả định của trận mẫu (`real` sai) luôn tính theo Core trước khi chỉnh, như địch giả định trong `teamOf`. */
// Khi thử nhiều cách lên đồ, mỗi cách trao chỉ số khác nhau. Chỉ giữ các bản thử tới hết lượt so đó.
export const hosted = (core, name, lane, given, real = true, scope = core) => once(given ? scope : core, `hosted ${name} ${lane} ${given} ${real}`, () => { const home = real && moved(core, name, lane) ? core : yard(core), b = usualOf(home, name, lane); return {...unit(home, name, [...b ? [...b.runes, b.boots, ...b.items.slice(0, 3)] : [], ...given ? [`=${given}`] : []]), core: home, met: new Map()}; });
/** Đồng đội nào nhận sự giúp đỡ của `u` thì đội được lợi nhất trước đội địch này. `gain` là phần sức đánh tăng thêm, tính bằng số tướng địch hạ thêm được.
 *  `mine`: đồng đội có thật trong trận, những người khác là giả định.
 *  Người bám vào đồng đội chỉ dùng được chiêu chừng nào người đó còn sống (`own`), nên người trụ lâu giữa giao tranh cũng đáng bám. */
export function hosts(core, u, allies, enemies, seen = enemies, mine = allies) {
  const given = gift(core, u), close = gift(core, u, true), me = u.name, rides = attaches(core, me);
  return once(core, `hosts ${me} ${LANES.map(l => `${allies[l]}${mine[l] ? '' : '~'}`).join()} ${LANES.map(l => `${enemies[l]}${seen[l] ? '' : '~'}`).join()} ${u.parts} ${given}|${close}`, () => {
    const own = rides ? mean(teamOf(core, me, enemies, seen).foes.map(f => { const d = strike(core, u, f.u); return (d.p + d.m + d.t) / f.u.hp; })) / 8 : 0;
    return LANES.filter(l => known(core, allies[l]) && allies[l] !== me).map(lane => {
      const who = allies[lane], real = Boolean(mine[lane]), body = hosted(core, who, lane, '', real), front = isFrontline(body.core, who, lane), team = teamOf(core, who, enemies, seen), of = g => { const x = hosted(core, who, lane, g, real), e = effort(x.core, x, team, front, x.near ? CLOSE : AWAY); return {...e, work: e.pace * e.real}; };
      const alone = of(''), helped = of(lane === 'dragon' ? close : given);
      return {who, lane, present: real, front, near: body.near, work: alone.work, lift: helped.work - alone.work, gain: helped.work - alone.work + own * helped.real, real: helped.real, pace: helped.pace};
    }).sort((a, b) => b.gain - a.gain);
  });
}

/** Từ mức nào thì cả đội địch được coi là áp sát, và khống chế nào đáng để dành lá chắn. */
const DIVE = 0.45, HEAVY = 1, STEP = 3;
export const dived = team => team.rush >= DIVE && team.foes.filter(f => f.dives).length > 1;
/** Rời khỏi người đang bám thì chiêu nào của đối thủ cùng đường bắt được mình: chiêu bắn xa, chiêu lướt tới, chiêu kéo.
 *  Chiêu phải áp sát mới trúng chỉ đáng ngại khi tướng đó có cách tới gần, nên tính vào chiêu dùng để tới gần. */
const PULLED = 2.5, SHORT = 0.4, OUT = 0.3;
export function leaveOf(core, me, across) {
  return across.flatMap(who => {
    const rows = trouble(core, me, who).filter(x => x.group === 'lock' && x.key !== 'R').map(x => ({...x, f: kitOf(core, who).find(k => k.key === x.key).f})), far = x => x.f.range >= 600 || ['dash', 'shot', 'pull'].some(w => x.f.has.has(w)), short = rows.filter(x => !far(x)).reduce((s, x) => s + x.w, 0);
    return rows.map(({f, ...x}) => ({...x, w: far({f}) ? x.w * (f.has.has('pull') ? PULLED : 1) + (f.has.has('dash') || f.has.has('pull') ? short : 0) : x.w * SHORT}));
  }).filter(x => x.w >= OUT).sort((x, y) => y.w - x.w)[0] ?? null;
}
const only = (core, m) => Object.fromEntries(LANES.filter(l => known(core, m[l])).map(l => [l, m[l]]));
/** Khống chế trúng cả nhóm của đồng đội: lúc chắc chắn nhất để dùng chiêu cuối ngay sau đó. */
function followOf(core, mates) {
  const rows = mates.flatMap(who => kitOf(core, who).filter(({key, f}) => key !== 'P' && f.has.has('group') && !f.has.has('cond')).flatMap(({key, f}) => HARD.filter(k => f.has.has(k)).map(k => ({who, key, w: LOCK[k] * lasts(f, k) * (f.has.has('unstoppable') ? 1.3 : 1)}))));
  return rows.sort((a, b) => b.w - a.w)[0] ?? null;
}
/** Tướng bám được vào đồng đội thì bám ai, vì sao, người đó gục thì chuyển sang ai, để dành chiêu cho lúc nào, và ở đường thì khi nào được rời ra.
 *  Tướng không bám được thì trả về null. Chưa đủ đội địch thì phần còn thiếu lấy theo các trận hay gặp; `live`: trận đang diễn ra, người không có tên là đang vắng mặt. */
export function ridePlan(core, {me, lane, allies, enemies, strong = [], live = false, bans = []}) {
  if (!known(core, me) || !attaches(core, me)) return null;
  const mates = only(core, allies), foes = only(core, enemies), b = usualOf(core, me, lane), u = unit(core, me, b ? [...b.runes, b.boots, ...b.items.slice(0, 3)] : []), kit = kitOf(core, me).filter(k => k.key !== 'P');
  const full = live && Object.keys(foes).length > 0 || LANES.every(l => foes[l]), usual = full ? [] : usualTeams(core, me);
  const skip = [me, ...bans, ...Object.values(mates)], teams = full ? [foes] : usual.flatMap((_, i) => i % STEP ? [] : [fillTeam(usual, i, foes, skip, core)]).filter(t => LANES.some(l => t[l]));
  if (!teams.length) return null;
  const all = teams.map(t => hosts(core, u, mates, t, foes)), of = (who, k) => mean(all.map(l => Number(l.find(x => x.who === who)[k]))), names = Object.values(mates).sort((x, y) => strong.includes(y) - strong.includes(x) || of(y, 'gain') - of(x, 'gain')), [host = null, next = null] = names, [top = null] = [...names].sort((x, y) => of(y, 'lift') - of(x, 'lift'));
  const up = swell(strong), near = Object.values(foes), locks = Object.entries(foes).flatMap(([l, n]) => trouble(core, host ?? me, n, l)).filter(x => x.group === 'lock').sort((x, y) => y.w * up(y.who) - x.w * up(x.who)), team = near.length && host ? teamOf(core, host, foes, foes) : null;
  const rush = team ? team.foes.filter(f => f.dives).sort((x, y) => y.force * up(y.u.name) - x.force * up(x.u.name)).map(f => f.u.name) : [], [danger] = locks, across = BOT.map(l => foes[l]).filter(Boolean);
  return {
    host, next, hits: Boolean(host) && leansOnAttacks(core, host), why: !host ? null : strong.includes(host) ? 'strong' : top !== host && of(top, 'near') && !of(host, 'near') ? 'safe' : leansOnAttacks(core, host) ? 'attacks' : top === host ? 'damage' : 'lasts', than: top,
    shield: kit.find(({f}) => f.has.has('ally') && f.effects.shield)?.key ?? null, ult: kit.at(-1).key,
    when: team && dived(team) ? 'dive' : danger?.w >= HEAVY ? 'lock' : 'calm', rush, danger: danger ?? null, follow: followOf(core, Object.values(mates)),
    leave: leaveOf(core, me, across),
    // Chiêu thường gây sát thương từ chỗ đang bám: nhắm vào ai cũng được, không phải rời ra.
    poke: kit.find(({key, f}) => key !== 'R' && f.damage.length && !f.has.has('ally'))?.key ?? null,
  };
}
