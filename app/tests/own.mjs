// Các tướng đã được làm trọn mọi bước (`DONE` trong tell.js): những luật phải đúng trong mọi trận, tướng làm thêm sau này tự được kiểm tra.
// Chia làm bốn tệp `own-first`, `own-second`, `own-third` và `own-fourth.test.mjs`, mỗi tệp một phần tư số tướng, để các phần của CI chạy song song và không phần nào chạm giới hạn 10 phút.
import test from 'node:test';
import assert from 'node:assert/strict';
import {data, LANES, randomDraft, stateOf} from './load.mjs';
import {DONE, coreOf} from '../src/tell.js';
import {runMatch, enemyCard} from '../src/match.js';
import {suggestPicks} from '../src/pick.js';
import {evaluate, explain, view} from '../src/advise.js';
import {runLive} from '../src/live.js';
import {leansOnAttacks} from '../../lab/fight.js';
import {attaches, leaveOf} from '../../lab/aid.js';
import {role, sides} from '../../lab/role.js';
import {styleOf} from '../../lab/clash.js';
import {bleedOf} from '../../lab/lane.js';
import {kitOf, unit} from '../../lab/unit.js';

/** Những chiêu của `foe` được nhắc trong một đoạn chữ. */
const keysIn = (text, foe) => ['chiêu 1', 'chiêu 2', 'chiêu 3', 'chiêu cuối'].filter(k => text.split(/(?<=[.!?]) /).some(s => s.includes(`${k} của ${foe}`) || new RegExp(`${foe}(?: đã)? dùng ${k}`).test(s)));
const EVEN = {team: 'even', self: 'even', foe: null, ally: null, away: [], bought: []}, now = (m, live) => runLive(data, m, {...EVEN, ...live}).advice.map(l => l.text);
/** Những trận đủ mười người của một tướng, ở mọi đường tướng đó đi. */
const matches = (me, count) => Object.keys(data.builds[me]).filter(l => LANES.includes(l)).flatMap(lane => Array.from({length: count}, (_, i) => randomDraft(i + 40, {full: true})).map(d => {
  const {[lane]: _, ...allies} = {...d.allies, [d.lane]: d.me};
  return {...d, lane, me, allies};
}).filter(d => new Set([me, ...Object.values(d.allies), ...Object.values(d.enemies)]).size === 10).map(d => runMatch(data, stateOf(d))));

/** Mọi câu người chơi đọc được về một trận: diễn biến, thắng thua, nhiệm vụ, lời nhắc cuối, thẻ từng tướng địch, và lúc bạn hoặc một tướng địch đang mạnh. */
const shown = m => [
  ...m.phases.flatMap(p => p.lines.map(l => l.text)), ...[...m.endings.win, ...m.endings.lose].map(l => l.text), m.verdict.why, m.verdict.fight, ...m.rivals.lines, ...(m.reminder ?? '').split(/(?<=[.!?]) /),
  ...m.them.flatMap(({name}) => enemyCard(data, m, name).lines.map(l => l.text)), ...now(m, {self: 'ahead'}), ...now(m, {self: 'behind'}), ...now(m, {foe: m.them[0].name}), ...now(m, {foe: m.them[3].name}),
].filter(Boolean);

/** Kiểm mọi luật cho một nửa số tướng: `part` 0 hoặc 1, lấy xen kẽ để hai nửa luôn gần bằng nhau. */
export const rules = part => { for (const me of DONE.filter((_, i) => i % 4 === part)) {
  const all = matches(me, 90), core = coreOf(data), rides = attaches(core, me), melee = unit(core, me, []).range < 380;
  // Người gây sát thương đều từ xa, và người đẩy lẻ đánh gần như Camille, có hơn nửa sát thương từ đòn đánh (tính cả đòn cường hóa), nên lời dặn ngừng đánh thường vẫn đúng với họ. Người đặt cộng dồn chảy máu bằng đòn đánh (Darius) cũng vậy.
  const hits = Object.keys(data.builds[me]).some(l => LANES.includes(l) && styleOf(core, me, l) === 'shoot') || leansOnAttacks(core, me) || LANES.some(l => data.builds[me][l] && sides(core, me, l)) || Boolean(bleedOf(core, me));
  test(`${me}: việc của bạn trong trận không phải một câu dùng cho mọi trận`, () => {
    const jobs = new Map();
    for (const m of all) { const j = m.plan.job; jobs.set(j, (jobs.get(j) ?? 0) + 1); }
    assert.ok(Math.max(...jobs.values()) < all.length * 0.3, JSON.stringify([...jobs].sort((a, b) => b[1] - a[1])[0]));
  });
  if (rides) test(`${me} bám vào đồng đội: không có câu nào viết cho người tự đi bộ, tự dọn lính hay tự đi hạ gục`, () => {
    const WRONG = [[/đứng gần đồng đội khi|[Gg]iữ giãn cách|[Gg]iãn đội hình|không đứng gần/, 'bảo đứng xa đồng đội'], [/đứng một mình/, 'bảo tránh đứng một mình'], [/[Đđ]ứng sau lính|[Dd]i chuyển ngang|thẳng hàng|[Đđ]ổi hướng liên tục|[Đđ]ứng lệch|[Gg]iữ khoảng cách|[Ll]ùi lại ngay/, 'bảo tự né'],
      [/(^|: )[Dd]ọn lính|[Dd]ọn lính sớm bằng chiêu/, 'bảo tự dọn lính'], [/^Ưu tiên hạ gục|^Mục tiêu kế tiếp|^Hạ khi|tấn công ngay lúc đó|[Áá]p sát ngay|đấu tay đôi/, 'bảo tự đi hạ gục']];
    for (const m of all) for (const l of shown(m)) for (const [r, why] of WRONG) assert.doesNotMatch(l, r, `${why}: ${l} ‖ địch: ${m.them.map(x => x.name)}`);
  });
  if (rides) test(`${me} bám vào đồng đội: thẻ của từng tướng địch nói phải giữ chiêu gì cho người đang bám, hoặc lúc nào được rời ra`, () => {
    for (const m of all) for (const {name} of m.them) {
      const [first] = enemyCard(data, m, name).lines;
      assert.equal(first.tag, 'Cách đối phó'); assert.ok(first.text.includes(m.plan.ward) || /[Rr]ời/.test(first.text), `${name}: ${first.text}`);
    }
  });
  if (rides) test(`${me} bám vào đồng đội: đang yếu chỉ được bảo cứ rời ra khi không tướng địch nào bắt được mình, và cắm mắt thì luôn đi cùng một người`, () => {
    for (const m of all) {
      const free = now(m, {self: 'behind'}).find(l => /^Vẫn rời/.test(l)), grab = leaveOf(core, me, m.them.map(x => x.name));
      if (free) assert.equal(grab, null, `${free} ‖ ${grab?.who} ${grab?.key}`);
      for (const l of shown(m)) if (/[Cc]ắm mắt/.test(l)) assert.ok(Object.values(m.draft.allies).some(n => l.includes(n)), l);
    }
  });
  test(`${me}: đã chọn xong thì mọi câu gọi người chơi là "bạn", không gọi bằng tên tướng`, () => {
    const name = new RegExp(`(?<!\\p{L})${me}(?!\\p{L})`, 'u');
    // Câu đầu của lời nhắc cuối là dòng tiêu đề: tên tướng, vị trí, việc cần làm.
    for (const m of all) for (const l of shown(m).filter(l => !l.startsWith(`${me}, `))) { assert.doesNotMatch(l, name, l); assert.doesNotMatch(l, /(^|[.!?] )bạn(?!\p{L})/u, `đầu câu phải viết hoa: ${l}`); }
  });

  test(`${me}: không câu nào lặp "để … để"; trang bị thêm giáp chỉ nêu tướng gây sát thương vật lý, thêm kháng phép chỉ nêu tướng gây sát thương phép`, () => {
    for (const m of all) {
      for (const l of shown(m)) assert.doesNotMatch(l, /(?<!\p{L})để (\S+ ){1,3}để /u, l);
      for (const {text} of m.loadout.notes) {
        const [, kind, who] = text.match(/: (thêm giáp chống|chống phép của) ([^.]+)/) ?? [];
        for (const {name, role: lane} of kind ? m.them.filter(x => who.split(', ').includes(x.name)) : []) { const {magic} = role(core, name, lane); assert.ok(kind.startsWith('thêm') ? magic < 0.6 : magic > 0.4, `${text} ‖ ${name}: ${magic.toFixed(2)} là phép`); }
      }
    }
  });
  test(`${me}: mục "Dành chiêu cho ai" chỉ giao việc cho đồng đội, hoặc nói chiêu nào của mình ngắt được chiêu của địch`, () => {
    let seen = 0;
    for (const m of all) for (const {name, text} of m.fight.saves) {
      seen++; assert.ok(Object.values(m.draft.allies).some(n => text.includes(n)) || /ngắt/.test(text), `${name}: ${text}`);
    }
    assert.ok(seen > all.length / 2, `${seen}`);
  });
  test(`${me}: không vừa bảo dùng ngay một chiêu khống chế vừa bảo chờ địch dùng chiêu chặn rồi mới dùng`, () => {
    for (const m of all) {
      const {lines} = m.phases.find(p => p.id === 'fight') ?? {lines: m.phases.flatMap(p => p.lines)}, said = lines.map(l => l.text);
      for (const l of said) { const [, key, foe] = l.match(/^Chỉ dùng (chiêu \d|chiêu cuối) lên (.+?) khi /) ?? []; if (key) assert.ok(!said.some(x => new RegExp(`^Dùng ${key} \\S+ \\S+ ${foe} rồi`).test(x)), `${l} ‖ ${said[0]}`); }
    }
  });
  if (!rides) test(`${me} đang yếu: câu đầu của phần giao tranh không bảo mình vào trước`, () => {
    for (const m of all) {
      const [first] = runLive(data, m, {...EVEN, self: 'behind'}).clash?.lines ?? [];
      if (first) assert.match(first, /đồng đội giao tranh trước|(Đứng|Đi) (cạnh|sau|gần)|[Gg]iữ khoảng cách/, first);
    }
  });
  if (melee && !rides) test(`${me} đánh gần: cả đội đánh từ xa thì câu về lối đánh phải nói rõ phần việc của mình, không bảo chính mình cấu rỉa hay lùi dần`, () => {
    for (const m of all) {
      // Mục "Cách thắng của địch" kể việc của địch, không phải lời dặn cho bạn: bỏ đúng một lần câu đó, và câu đó không được nói như đang dặn đội mình.
      const way = m.endings.lose.find(x => x.title === 'Cách thắng của địch')?.text, lines = shown(m);
      if (way) { lines.splice(lines.indexOf(way), 1); assert.doesNotMatch(way, /[Đđ]ồng đội|bạn (chỉ|chờ|giữ)/, way); }
      for (const l of lines) if (/[Cc]ấu rỉa|sát thương từ xa/.test(l) && !/ịch|khắc chế/.test(l.split(/[:,]/)[0])) assert.match(l, /[Đđ]ồng đội|đội địch|\p{Lu}\S+ (đều )?(cấu rỉa|đánh xa)/u, l);
    }
  });
  test(`${me}: mối đe dọa lớn nhất không nhắc lại câu đã có ở diễn biến trận, không dặn ngừng đánh thường khi sát thương đến từ chiêu`, () => {
    for (const m of all) {
      const said = m.phases.flatMap(p => p.lines.map(l => l.text));
      for (const {title, text} of [...m.endings.win, ...m.endings.lose]) {
        if (title.startsWith('Mối đe dọa')) {
          const foe = title.split(': ')[1], old = keysIn(said.join(' '), foe);
          assert.ok(!said.includes(text) && !keysIn(text, foe).some(k => old.includes(k)), `${m.them.map(x => x.name)}: ${text} ‖ ${said.filter(l => l.includes(foe)).join(' ‖ ')}`);
        }
        if (!hits) assert.doesNotMatch(text, /[Nn]gừng đánh/, text);
      }
    }
  });
  test(`${me}: thẻ của từng tướng địch dùng kết luận tính từ chiêu, không có hai dòng nói cùng một chiêu`, () => {
    let seen = 0;
    for (const m of all) for (const {name} of m.them) {
      const {lines} = enemyCard(data, m, name), of = t => [...t.matchAll(/(chiêu \d|chiêu cuối|[Nn]ội tại) của (?!bạn)/g)].map(x => x[1]);
      if (m.plan.threats.find(t => t.name === name).met?.length) { seen++; assert.equal(lines[0].tag, 'Cách đối phó'); }
      if (!hits) for (const l of lines) assert.doesNotMatch(l.text, /[Nn]gừng đánh/, `${name}: ${l.text}`);
      const waits = lines.slice(0, 3).filter(l => /^Chờ|^Chỉ giao tranh khi|^Dùng .+ để né/.test(l.text)).flatMap(l => of(l.text).slice(0, 1));
      assert.equal(new Set(waits).size, waits.length, `${name}: ${lines.map(l => l.text).join(' ‖ ')}`);
    }
    assert.ok(seen > all.length * 2, `${seen}`);
  });
  test(`${me}: chỉ bảo chờ chiêu cuối khi chiêu đó khống chế được mình, câu ở phần cuối trận đổi theo đội địch`, () => {
    const core = data.core.champions, late = new Map();
    for (const m of all) {
      for (const t of m.plan.threats) for (const line of t.met ?? []) if (/^Chỉ giao tranh khi .+ đã dùng R/.test(line)) assert.match(`${core[t.name].P} ${core[t.name].R}`, /stun|knockup|suppress|charm|fear|taunt|sleep|polymorph|root|stasis|banish|push|pull/, `${t.name}: ${line}`);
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
      // Câu "Trước cấp 5" chỉ nói về lúc địch chưa có chiêu cuối, nên không trái với câu dặn chờ chiêu cuối.
      for (const {name} of m.them) if (said.some(l => !/[Tt]rước cấp 5, /.test(l) && l.includes(`${name} không có chiêu`) || l.includes('tướng này không có chiêu') && l.includes(name))) {
        // Chờ chiêu chặn khống chế (chiêu 3 của Sivir) không có nghĩa là tướng đó còn đường thoát.
        const veils = l => { const k = new RegExp(`${name} đã dùng chiêu (\\S+?)\\.$`).exec(l)?.[1]; return Boolean(k) && kitOf(core, name).some(x => x.key === ({1: 'Q', 2: 'W', 3: 'E'})[k] && x.f.has.has('guard')); };
        const other = said.filter(l => !veils(l)).find(l => new RegExp(`${name} dùng chiêu \\S+ lướt qua lính`).test(l) || new RegExp(`${name} còn chiêu \\S+ để thoát`).test(l) || new RegExp(`${name} khi ${name} đã dùng chiêu \\S+\\.$|: ${name} (?:lướt|chạy) được ra khỏi`).test(l));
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
      // Ban đầu chỉ nhận chữ "cùng đồng đội". Sửa: nêu đích danh người đi cùng còn rõ hơn.
      seen++; assert.ok(/cùng (đồng )?đội|địch tiến tới trụ|^Đồng đội (?:cấu rỉa|gây sát thương) từ xa trước/i.test(hunt) || Object.values(m.draft.allies).some(n => hunt.startsWith(`Cùng ${n} `)), hunt);
      assert.ok(!said.some(l => /Không đấu tay đôi/.test(l)), said.join(' ‖ '));
    }
    // Tướng bám vào đồng đội không tự đi bắt ai.
    assert.ok(attaches(coreOf(data), me) ? !seen : seen > 5, `${seen}`);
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
} };
