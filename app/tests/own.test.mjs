// Các tướng đã được làm trọn mọi bước (`DONE` trong tell.js): những luật phải đúng trong mọi trận, tướng làm thêm sau này tự được kiểm tra.
import test from 'node:test';
import assert from 'node:assert/strict';
import {data, LANES, randomDraft, stateOf} from './load.mjs';
import {DONE, coreOf} from '../src/tell.js';
import {runMatch, enemyCard} from '../src/match.js';
import {suggestPicks} from '../src/pick.js';
import {evaluate, explain, view} from '../src/advise.js';
import {runLive} from '../src/live.js';
import {leansOnAttacks} from '../../lab/fight.js';

/** Những chiêu của `foe` được nhắc trong một đoạn chữ. */
const keysIn = (text, foe) => ['chiêu 1', 'chiêu 2', 'chiêu 3', 'chiêu cuối'].filter(k => text.split(/(?<=[.!?]) /).some(s => s.includes(`${k} của ${foe}`) || new RegExp(`${foe}(?: đã)? dùng ${k}`).test(s)));
const EVEN = {team: 'even', self: 'even', foe: null, ally: null, away: [], bought: []}, now = (m, live) => runLive(data, m, {...EVEN, ...live}).advice.map(l => l.text);
/** Những trận đủ mười người của một tướng, ở mọi đường tướng đó đi. */
const matches = (me, count) => Object.keys(data.builds[me]).filter(l => LANES.includes(l)).flatMap(lane => Array.from({length: count}, (_, i) => randomDraft(i + 40, {full: true})).map(d => {
  const {[lane]: _, ...allies} = {...d.allies, [d.lane]: d.me};
  return {...d, lane, me, allies};
}).filter(d => new Set([me, ...Object.values(d.allies), ...Object.values(d.enemies)]).size === 10).map(d => runMatch(data, stateOf(d))));

for (const me of DONE) {
  const all = matches(me, 90);
  test(`${me}: mối đe dọa lớn nhất không nhắc lại câu đã có ở diễn biến trận, không dặn ngừng đánh thường khi sát thương đến từ chiêu`, () => {
    for (const m of all) {
      const said = m.phases.flatMap(p => p.lines.map(l => l.text));
      for (const {title, text} of [...m.endings.win, ...m.endings.lose]) {
        if (title.startsWith('Mối đe dọa')) {
          const foe = title.split(': ')[1], old = keysIn(said.join(' '), foe);
          assert.ok(!said.includes(text) && !keysIn(text, foe).some(k => old.includes(k)), `${m.them.map(x => x.name)}: ${text} ‖ ${said.filter(l => l.includes(foe)).join(' ‖ ')}`);
        }
        if (!leansOnAttacks(coreOf(data), me)) assert.doesNotMatch(text, /[Nn]gừng đánh/, text);
      }
    }
  });
  test(`${me}: thẻ của từng tướng địch dùng kết luận tính từ chiêu, không có hai dòng nói cùng một chiêu`, () => {
    let seen = 0;
    for (const m of all) for (const {name} of m.them) {
      const {lines} = enemyCard(data, m, name), of = t => [...t.matchAll(/(chiêu \d|chiêu cuối|[Nn]ội tại) của (?!bạn)/g)].map(x => x[1]);
      if (m.plan.threats.find(t => t.name === name).met?.length) { seen++; assert.equal(lines[0].tag, 'Cách đối phó'); }
      if (!leansOnAttacks(coreOf(data), me)) for (const l of lines) assert.doesNotMatch(l.text, /[Nn]gừng đánh/, `${name}: ${l.text}`);
      const waits = lines.slice(0, 3).filter(l => /^Chờ|^Chỉ giao tranh khi|^Dùng .+ để né/.test(l.text)).flatMap(l => of(l.text).slice(0, 1));
      assert.equal(new Set(waits).size, waits.length, `${name}: ${lines.map(l => l.text).join(' ‖ ')}`);
    }
    assert.ok(seen > all.length * 2, `${seen}`);
  });
  test(`${me}: chỉ bảo chờ chiêu cuối khi chiêu đó khống chế được mình, câu ở phần cuối trận đổi theo đội địch`, () => {
    const core = data.core.champions, late = new Map();
    for (const m of all) {
      for (const t of m.plan.threats) for (const line of t.met ?? []) if (/^Chỉ giao tranh khi .+ đã dùng R/.test(line)) assert.match(`${core[t.name].P} ${core[t.name].R}`, /stun|knockup|suppress|charm|fear|taunt|sleep|polymorph|root|stasis|banish/, `${t.name}: ${line}`);
      const [last] = m.plan.phases.find(p => p.id === 'late').lines; late.set(last, (late.get(last) ?? 0) + 1);
    }
    assert.ok(Math.max(...late.values()) < all.length * 0.3, JSON.stringify([...late].sort((a, b) => b[1] - a[1])[0]));
  });
  test(`${me}: không câu nào ở diễn biến trận hay điều kiện thắng thua đọc giống nhau ở hơn sáu phần mười số trận`, () => {
    for (const lane of LANES) {
      const mine = all.filter(m => m.draft.lane === lane), seen = new Map();
      for (const m of mine) for (const t of new Set([...m.phases.flatMap(p => p.lines.map(l => l.text)), ...[...m.endings.win, ...m.endings.lose].map(l => l.text)])) seen.set(t, (seen.get(t) ?? 0) + 1);
      for (const [t, n] of seen) assert.ok(n <= mine.length * 0.6 || mine.length < 20, `${lane}, ${n}/${mine.length} trận: ${t}`);
    }
  });
  test(`${me}: mỗi trận chỉ nói một lần rằng đối thủ không có chiêu thoát, và chỉ nói một lần trong diễn biến trận rằng địch không có mục tiêu mỏng`, () => {
    for (const m of all) {
      const said = m.phases.flatMap(p => p.lines.map(l => l.text)), stuck = said.map(l => l.match(/(?:^|[:.] )([^:.]+?) không có chiêu thoát/)?.[1]).filter(Boolean);
      assert.equal(new Set(stuck).size, stuck.length, said.filter(l => /không có chiêu thoát/.test(l)).join(' ‖ '));
      const thick = said.filter(l => /không có mục tiêu mỏng/.test(l));
      assert.ok(thick.length < 2, thick.join(' ‖ '));
    }
  });
  test(`${me}: đã nói một tướng địch không có chiêu thoát thì không câu nào khác nói tướng đó còn chiêu để thoát`, () => {
    for (const m of all) {
      const said = [...m.phases.flatMap(p => p.lines.map(l => l.text)), m.plan.task.why ?? '', ...[...m.endings.win, ...m.endings.lose].map(l => l.text)];
      for (const {name} of m.them) if (said.some(l => l.includes(`${name} không có chiêu`) || l.includes('tướng này không có chiêu') && l.includes(name))) {
        const other = said.find(l => new RegExp(`${name} còn chiêu \\S+ để thoát`).test(l) || new RegExp(`${name} khi ${name} đã dùng chiêu \\S+\\.$|: ${name} (?:lướt|chạy) được ra khỏi`).test(l));
        assert.ok(!other, `${name}: ${other}`);
      }
    }
  });
  test(`${me}: chọn khi chưa biết đội hình nào thì nêu điểm mạnh tính từ chiêu, không chỉ gọi tên loại tướng`, () => {
    for (const lane of LANES.filter(l => data.builds[me][l])) {
      const {picks: [s]} = suggestPicks(data, {me: null, lane, allies: {}, enemies: {}, bans: [], pool: {[me]: 2}, onlyPool: true}, 1);
      const base = stateOf({me: null, lane, allies: {}, enemies: {}, bans: []}), shown = explain(data, evaluate(data, view(data, base, 'full'), me));
      assert.ok(shown.good.every(r => r.text !== `${data.champions[me].role}.`), JSON.stringify(shown.good));
      assert.equal(s.name, me); assert.ok(s.reasons.every(r => r.text !== `${data.champions[me].role}.`), JSON.stringify(s.reasons.map(r => r.text)));
    }
  });
  test(`${me} đang mạnh mà đối thủ cũng mạnh: không vừa bị bảo tự đi bắt vừa bị bảo tránh đấu tay đôi với cùng một tướng`, () => {
    let seen = 0;
    for (const m of all) for (const team of ['even', 'behind']) {
      const foe = m.them.find(x => x.role === m.draft.lane)?.name, said = now(m, {self: 'ahead', team, foe}), hunt = said.find(l => new RegExp(`[Bb]ắt ${foe}|dùng .+ hạ ${foe}`).test(l));
      if (!hunt) continue;
      seen++; assert.match(hunt, /cùng (đồng )?đội|địch tiến tới trụ/i, hunt);
      assert.ok(!said.some(l => /Không đấu tay đôi/.test(l)), said.join(' ‖ '));
    }
    assert.ok(seen > 5, `${seen}`);
  });
  test(`${me}: khống chế đã dành cho mục tiêu của mình thì không bị bảo dành cho kẻ áp sát`, () => {
    for (const m of all) {
      const said = m.phases.flatMap(p => p.lines.map(l => l.text)), kept = said.find(l => /[Gg]iữ (chiêu \d|chiêu cuối) tới khi/.test(l));
      if (kept) for (const l of said) assert.doesNotMatch(l, /(?<!đồng đội )(giữ|dành) khống chế cho/, `${kept} ‖ ${l}`);
    }
  });
  test(`${me} đang mạnh: không bị bảo chờ đủ trang bị; đội bất lợi thì không bị bảo chủ động lao ra`, () => {
    for (const m of all) {
      for (const t of now(m, {self: 'ahead'})) assert.doesNotMatch(t, /chờ đủ trang bị/, t);
      const back = now(m, {self: 'ahead', team: 'behind'});
      for (const t of back) assert.doesNotMatch(t, /chờ đủ trang bị|^Chủ động/, back.join(' ‖ '));
    }
  });
}
