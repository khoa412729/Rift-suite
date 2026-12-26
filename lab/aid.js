// Giúp đồng đội: một tướng trao được gì cho đồng đội, và trao cho ai thì đội được lợi nhất.
import {once, known, kitOf, most, mid, unit, worth, usualOf} from './unit.js';
import {isFrontline} from './fight.js';
import {rhythm, teamOf, effort, strike, mean} from './score.js';

/** Bám hẳn vào một đồng đội thì mọi chiêu đều dành cho người đó; tướng khác chia cho cả nhóm (SPREAD). LAND là phần máu và lá chắn tới đúng lúc cần. */
const SPREAD = 0.55, LAND = 0.75, UP = 0.7;
/** Tướng này bám vào đồng đội được, và khi đó không ai chọn làm mục tiêu được. */
export const attaches = (core, name) => kitOf(core, name).some(({f}) => f.has.has('untouchable') && f.has.has('ally'));
const helps = f => f.has.has('ally') || Boolean(f.effects.mend);
const kitHelps = (core, name) => kitOf(core, name).some(({key, f}) => key !== 'P' && helps(f) && ['mend', 'shield', 'as'].some(w => f.effects[w]));
/** Món này có ích cho đồng đội. */
export const shared = (core, name) => /\bally\b/.test(core.items[name] ?? '');
/** Có chiêu hồi máu, lá chắn hay tốc độ đánh cho đồng đội thì giá trị của tướng nằm ở cả người được giúp. */
export const gives = (core, name) => once(core, `gives ${name}`, () => attaches(core, name) || kitHelps(core, name));

/** Những gì `u` trao cho một đồng đội trong một lượt giao tranh, viết bằng ký hiệu của Core để cộng thẳng vào người nhận.
 *  `friend`: người nhận là đồng đội đã được bám lâu nhất, tức người đi cùng đường. */
export function gift(core, u, friend = false) {
  const part = attaches(core, u.name) ? 1 : SPREAD, sum = {shield: 0, heal: 0, as: 0, ap: 0, hit: 0, amp: 0, delay: 0, antishield: 0, aegis: 0}, words = new Set();
  const total = (f, w) => (f.effects[w] ?? []).filter(e => !e.percent).reduce((s, e) => s + worth(u, e.terms, u), 0);
  for (const {key, f} of kitOf(core, u.name)) {
    if (!helps(f)) continue;
    const {casts, share} = key === 'P' ? {casts: 1.5, share: 1} : rhythm({key, f}, u.sum('haste'));
    sum.heal += total(f, 'mend') * casts;
    if (f.has.has('ally') && key !== 'P') { sum.shield += total(f, 'shield') * casts; sum.as += most(f, 'as') * share; if (f.has.has('cleanse')) words.add('cleanse'); }
  }
  let more = u.sum('healout');
  if (friend) for (const {f} of kitOf(core, u.name)) { more += most(f, 'friend'); sum.hit += total(f, 'friendhit') * UP; }
  u.fx.forEach((f, i) => {
    if (f.has.has('grievous') && u.kept('grievous', i)) { words.add('grievous'); if (f.has.has('gold')) words.add('gold'); }
    if (f.has.has('weakall') && u.kept('weakall', i)) words.add(`weakall${most(f, 'weakall')}`);
    if (!helps(f)) return;
    const on = w => u.kept(w, i);
    if (f.effects.mend?.some(e => e.percent)) more += 15; else sum.heal += total(f, 'mend') * (f.cd && f.cd[0] < 20 ? 1.6 : 1) * (on('mend') ? 1 : 0);
    sum.shield += total(f, 'shield'); if (on('aegis')) sum.aegis += total(f, 'aegis');
    if (on('hits')) { sum.as += most(f, 'as') * UP; sum.hit += f.damage.filter(d => d.when[0] === 'a').reduce((s, d) => s + mid(d.terms[0].v), 0) * UP; }
    if (on('spells') && f.has.has('healout')) sum.ap += (f.effects.ap ?? []).slice(1).reduce((s, e) => s + mid(e.terms[0].v), 0) * UP;
    sum.amp += most(f, 'mark') * 0.5;
    if (f.has.has('guard')) sum.delay += most(f, 'guard') * 1.7;
    if (f.has.has('cleanse') && on('cleanse')) words.add('cleanse');
  });
  sum.antishield = u.sum('antishield') * UP;
  sum.shield *= part * LAND * (1 + more / 100); sum.heal *= part * LAND * (1 + more / 100);
  return [...words, ...Object.entries(sum).filter(([, v]) => v >= 1).map(([w, v]) => `${w === 'hit' ? 'a:m' : w}${Math.round(w === 'shield' || w === 'heal' ? v / 5 : v) * (w === 'shield' || w === 'heal' ? 5 : 1)}`)].join(' ');
}

/** Tướng đánh gần phải vào giữa đội địch nên bị nhắm tới nhiều hơn tướng đứng xa. */
const CLOSE = 0.34, AWAY = 0.24;
const LANES = ['baron', 'jungle', 'mid', 'dragon', 'support'];
/** Đồng đội với bộ thường dùng, có thêm phần được trao. */
export const hosted = (core, name, lane, given) => once(core, `hosted ${name} ${lane} ${given}`, () => { const b = usualOf(core, name, lane); return {...unit(core, name, [...b ? [...b.runes, b.boots, ...b.items.slice(0, 3)] : [], ...given ? [`=${given}`] : []]), met: new Map()}; });
/** Đồng đội nào nhận sự giúp đỡ của `u` thì đội được lợi nhất trước đội địch này. `gain` là phần sức đánh tăng thêm, tính bằng số tướng địch hạ thêm được.
 *  Người bám vào đồng đội chỉ dùng được chiêu chừng nào người đó còn sống (`own`), nên người trụ lâu giữa giao tranh cũng đáng bám. */
export function hosts(core, u, allies, enemies, seen = enemies) {
  const given = gift(core, u), close = gift(core, u, true), me = u.name, rides = attaches(core, me);
  return once(core, `hosts ${me} ${LANES.map(l => allies[l]).join()} ${LANES.map(l => `${enemies[l]}${seen[l] ? '' : '~'}`).join()} ${u.parts}`, () => {
    const own = rides ? mean(teamOf(core, me, enemies, seen).foes.map(f => { const d = strike(core, u, f.u); return (d.p + d.m + d.t) / f.u.hp; })) / 8 : 0;
    return LANES.filter(l => known(core, allies[l]) && allies[l] !== me).map(lane => {
      const who = allies[lane], front = isFrontline(core, who, lane), team = teamOf(core, who, enemies, seen), of = g => { const x = hosted(core, who, lane, g), e = effort(core, x, team, front, x.near ? CLOSE : AWAY); return {...e, work: e.pace * e.real}; };
      const alone = of(''), helped = of(lane === 'dragon' ? close : given);
      return {who, lane, front, work: alone.work, lift: helped.work - alone.work, gain: helped.work - alone.work + own * helped.real, real: helped.real, pace: helped.pace};
    }).sort((a, b) => b.gain - a.gain);
  });
}
