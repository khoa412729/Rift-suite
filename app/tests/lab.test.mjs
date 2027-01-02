import test from 'node:test';
import assert from 'node:assert/strict';
import {data, draft, wordCount, randomDraft, seen} from './load.mjs';
import {answers, duel, adapt, tipFor, handle, traits, lags} from '../src/lab.js';
import {combos} from '../src/why.js';
import {suggestPicks, scorePick} from '../src/pick.js';
import {makePlan, planText} from '../src/play.js';
import {makeBuild} from '../src/build.js';
import {coreOf} from '../src/tell.js';
import {swings} from '../../lab/role.js';

const core = coreOf(data), NAMES = Object.keys(data.champions), SLOT = {P: 'nội tại', Q: 'Q', W: 'W', E: 'E', R: 'R'};
const does = (n, s, ...f) => f.some(x => (data.abilities[n]?.[s] ?? '').split(' ').includes(x));
const any = (n, ...f) => Object.keys(data.abilities[n]).some(s => does(n, s, ...f));
const tag = (n, t) => data.champions[n].tags.includes(t);
const HARD = ['stun', 'knockup', 'push', 'pull', 'fear', 'charm', 'taunt', 'sleep', 'suppress', 'polymorph', 'stasis', 'banish'], LOCKS = [...HARD, 'root', 'trap'];
const WORDS = new Set([...LOCKS, 'silence', 'cond', 'hit', 'aimed', 'group', 'shot', 'long', 'lock', 'dash', 'onhit', 'blink', 'unstoppable', 'channel', 'guard', 'immune', 'cleanse', 'ally', 'wall', 'ground', 'dodge', 'blind', 'weaken', 'thorns', 'untouchable', 'save', 'undying', 'finish', 'far', 'steal', 'sight', 'invis', 'sneak', 'follow', 'escort', 'ferry', 'haste', 'reach', 'link', 'needsAir', 'ball', 'proc']);

test('Core: đủ 144 tướng, chỉ dùng những từ đã định nghĩa', () => {
  assert.deepEqual(Object.keys(data.abilities).sort(), NAMES.slice().sort());
  for (const [n, kit] of Object.entries(data.abilities)) for (const [s, f] of Object.entries(kit)) {
    assert.ok(SLOT[s], `${n} ${s}`);
    for (const w of f.split(' ')) assert.ok(WORDS.has(w), `${n} ${s}: ${w}`);
  }
});

test('Core: nhãn của tướng nào cũng có chiêu tương ứng', () => {
  const need = {cc: LOCKS, dashes: ['dash'], leap: ['dash'], stealth: ['invis'], stopsCC: ['guard', 'immune', 'cleanse'], stopsDashes: ['ground'], stopsProjectiles: ['wall'], stopsAttacks: ['dodge', 'blind', 'weaken', 'thorns'], stealsUlt: ['steal'], projectile: ['shot']};
  for (const n of NAMES) for (const [t, f] of Object.entries(need)) if (tag(n, t)) assert.ok(any(n, ...f), `${n} có nhãn ${t} mà không chiêu nào làm được`);
});

const find = (a, b, id) => answers(data, a, b).find(x => x.id === id);
test('Lab: chiêu nào gặp chiêu nào', () => {
  for (const [a, b, id, by, vs] of [
    ['Morgana', 'Blitzcrank', 'guard', 'E', 'Q'], ['Sivir', 'Ashe', 'guard', 'E', 'R'], ['Braum', 'Ashe', 'wall', 'E', 'R'], ['Yasuo', 'Lux', 'wall', 'W', 'Q'],
    ['Poppy', 'Yasuo', 'ground', 'W', 'E'], ['Vex', 'Akali', 'ground', 'P', 'E'], ['Alistar', 'Katarina', 'stop', 'Q', 'R'], ['Garen', 'Katarina', 'stop', 'Q', 'R'], ['Lissandra', 'Katarina', 'stop', 'R', 'R'],
    ['Fizz', 'Malphite', 'evade', 'E', 'R'], ['Jax', 'Master Yi', 'deny', 'E', null], ['Rammus', 'Vayne', 'deny', 'W', null], ['Vi', 'Ezreal', 'hold', 'R', null], ['Kayle', 'Zed', 'save', 'R', null], ['Olaf', 'Leona', 'immune', 'R', null],
    ['Master Yi', 'Vayne', 'evade', 'Q', 'E'],
  ]) {
    const x = find(a, b, id);
    assert.ok(x, `${a} gặp ${b}: thiếu ${id}`);
    assert.ok(x.by.includes(by), `${a} gặp ${b}: ${x.by}`);
    if (vs) assert.ok(x.vs.includes(vs), `${a} gặp ${b}: ${x.vs}`);
  }
  // Trói không ngắt được chiêu đang vận; tường gió không chặn được cú lao; không cản được chiêu không thể cản phá.
  assert.ok(!find('Lissandra', 'Katarina', 'stop').by.includes('W'));
  assert.equal(find('Morgana', 'Katarina', 'stop')?.by.includes('Q') ?? false, false);
  assert.equal(find('Yasuo', 'Malphite', 'wall'), undefined);
  assert.equal(find('Poppy', 'Malphite', 'ground'), undefined);
  assert.equal(find('Jax', 'Lux', 'deny'), undefined);
});

test('Lab: kết luận nào cũng đúng với bộ chiêu của cả hai tướng', () => {
  const mine = {wall: ['wall'], guard: ['guard'], immune: ['immune'], cleanse: ['cleanse'], ground: ['ground'], deny: ['dodge', 'blind', 'weaken', 'thorns'], stop: [...HARD, 'silence'], evade: ['untouchable'], save: ['save'], outlast: ['undying'], far: ['far'], hold: ['lock'], see: ['sight'], steal: ['steal']};
  const theirs = {wall: ['shot'], guard: LOCKS, immune: LOCKS, cleanse: LOCKS, ground: ['dash'], stop: ['channel'], evade: LOCKS, outlast: ['finish'], see: ['invis']};
  let n = 0;
  for (const a of NAMES) for (const b of NAMES) if (a !== b) for (const x of answers(data, a, b)) {
    n++;
    assert.ok(x.by.length && x.by.every(s => does(a, s, ...mine[x.id])), `${a} gặp ${b} ${x.id} ${x.by}`);
    if (theirs[x.id]) assert.ok(x.vs.length && x.vs.every(s => does(b, s, ...theirs[x.id])), `${a} gặp ${b} ${x.id} ${x.vs}`);
    if (x.id === 'ground') assert.ok(x.vs.every(s => !does(b, s, 'unstoppable')), `${a} gặp ${b}`);
    if (x.id === 'deny') assert.ok(tag(b, 'attacks') || swings(core, b), `${b} không đánh thường`);
    if (x.id === 'cleanse' && a === 'Milio') assert.ok(x.vs.every(s => !does(b, s, 'knockup', 'push', 'pull') || does(b, s, 'stun', 'root', 'charm')), `Milio không gỡ được hất tung của ${b}`);
    for (const t of [tipFor(x, a, b, 'me'), tipFor(x, a, b, 'ally'), tipFor(x, a, b, 'foe')]) if (t) assert.ok(wordCount(t) <= 14 && /^\p{Lu}.*\.$/u.test(t), t);
  }
  assert.ok(n > 4000, `chỉ có ${n} kết luận`);
});

test('Lab: bảng khắc chế viết tay nói đúng chiêu', () => {
  const does_ = {ngắt: [...HARD, 'silence', 'ground', 'guard'], trói: ['root'], choáng: ['stun'], 'hất tung': ['knockup'], 'khiêu khích': ['taunt', 'immune'], 'đẩy lùi': ['push'], kéo: ['pull'], 'biến hình': ['polymorph'], 'câm lặng': ['silence'], 'gây mù': ['blind']};
  for (const c of data.counters) for (const part of c.why.split(/, | rồi | và (?=[QWER] )/)) {
    const m = part.match(/^(?:khiên |giữ )?([QWER])(?: và ([QWER]))? (.*)/);
    if (!m || /^(né|chặn|chắn|phản|đỡ|miễn|thoát)/.test(m[3])) continue;
    for (const [w, f] of Object.entries(does_)) if (m[3].startsWith(w) || m[3].startsWith(`gây ${w}`)) for (const s of [m[1], m[2]].filter(Boolean)) assert.ok(does(c.by, s, ...f), `${c.by} khắc ${c.vs}: "${c.why}" nhưng ${s} là ${data.abilities[c.by][s]}`);
  }
});

test('Lab: hai tướng cùng đội phối hợp thế nào', () => {
  const said = (a, b) => combos(data, a, b).map(x => x.text).join(' ');
  assert.match(said('Alistar', 'Yasuo'), /Q.*Yasuo.*R/);
  assert.match(said('Yasuo', 'Alistar'), /Q.*Yasuo.*R/);
  assert.match(said('Nautilus', 'Yasuo'), /Nautilus hất tung bằng R, Yasuo nối R/);
  assert.doesNotMatch(said('Amumu', 'Yasuo'), /Yasuo nối R/);
  assert.equal(said('Malphite', 'Yasuo').match(/Yasuo nối R/g)?.length, 1);
  assert.match(said('Leona', 'Kennen'), /Leona.*R.*Kennen.*R/);
  assert.match(said('Hecarim', 'Orianna'), /quả cầu/);
  assert.match(said('Maokai', 'Jhin'), /Jhin.*W/);
  assert.match(said('Vi', 'Morgana'), /Morgana.*E/);
  assert.equal(combos(data, 'Ashe', 'Ziggs').filter(x => /Ashe/.test(x.text)).length, 0);
  for (const a of NAMES) for (const b of NAMES) if (a < b) for (const x of combos(data, a, b)) assert.ok(x.text.includes(a) && x.text.includes(b) && wordCount(x.text) <= 16, x.text);
});

test('Lab: kèo đường cho mọi cặp, không khuyên dọn rừng khi đang đi đường', () => {
  for (const a of NAMES) for (const b of NAMES) if (a !== b) for (const lane of ['baron', 'mid']) {
    const t = duel(data, a, b, lane);
    assert.ok(t && wordCount(t) <= 25 && t.includes(b), `${a} gặp ${b}: ${t}`);
    assert.doesNotMatch(t, /dọn rừng|gank/i);
  }
  assert.match(duel(data, 'Master Yi', 'Vayne', 'baron'), /Vayne đánh xa/);
  assert.match(duel(data, 'Vayne', 'Master Yi', 'baron'), /[Cc]ấu rỉa/);
});

test('tướng mới chưa có chi tiết chiêu thì không nói bừa', () => {
  const d2 = {...data, champions: {...data.champions, Moi: data.champions.Ashe}};
  assert.deepEqual(answers(d2, 'Moi', 'Leona'), []);
  assert.deepEqual(answers(d2, 'Braum', 'Moi').filter(x => x.vs.length), []);
  assert.deepEqual(combos(d2, 'Moi', 'Leona'), []);
  assert.ok(duel(d2, 'Moi', 'Ahri', 'mid'));
});

// Ba tình huống chủ dự án đưa ra làm chuẩn.
const vn = (b) => b.items.map(i => i.name), GIVES = n => data.items[n].gives ?? [];
const rammus = draft({lane: 'jungle', me: 'Rammus', allies: {baron: 'Garen', mid: 'Orianna', dragon: 'Jinx', support: 'Lulu'}, enemies: {baron: 'Mordekaiser', jungle: "Kha'Zix", mid: 'Ahri', dragon: 'Ziggs', support: 'Thresh'}});
test('Rammus chọn sớm mà địch nhiều phép: đổi từ món đầu và nói rõ W kém tác dụng', () => {
  const b = makeBuild(data, rammus), items = vn(b), first = items.find(n => !data.items[n].boots);
  assert.ok(GIVES(first).includes('mr'), `món đầu ${first}`);
  assert.ok(items.includes("Mercury's Treads"));
  assert.ok(items.filter(n => GIVES(n).includes('mr')).length >= 4, items.join());
  assert.ok(items.some(n => GIVES(n).includes('armor')), 'vẫn còn giáp cho sát thủ vật lý');
  const {m, ends} = seen(rammus);
  for (const said of [ends.join(' '), m.reminder]) { assert.match(said, /sát thương phép.*chiêu 2 ít tác dụng/); assert.match(said, /kháng phép/); }
  assert.match(m.reminder, /Kha'Zix/);
});

const j4 = draft({lane: 'jungle', me: 'Jarvan IV', allies: {baron: 'Garen', mid: 'Orianna', dragon: 'Jinx', support: 'Lulu'}, enemies: {baron: 'Darius', jungle: 'Lee Sin', mid: 'Ahri', dragon: "Kai'Sa", support: 'Leona'}});
test('Jarvan IV: lợi thế và bất lợi là hai bộ khác nhau', () => {
  const ahead = makeBuild(data, j4, 'ahead'), behind = makeBuild(data, j4, 'behind');
  const tank = b => vn(b).filter(n => !data.items[n].boots && GIVES(n).some(g => ['armor', 'mr'].includes(g)) && !GIVES(n).includes('ad')).length;
  const dmg = b => vn(b).filter(n => GIVES(n).includes('ad')).length;
  assert.ok(tank(behind) >= 3, vn(behind).join());
  assert.ok(dmg(ahead) >= 4, vn(ahead).join());
  assert.equal(vn(ahead)[0], vn(behind)[0], 'món đầu mua trước khi biết thắng thua');
  assert.ok(ahead.why && behind.why && ahead.why !== behind.why);
});

const yi = draft({lane: 'baron', me: 'Master Yi', allies: {jungle: 'Vi', mid: 'Orianna', dragon: 'Jinx', support: 'Lulu'}, enemies: {baron: 'Vayne', jungle: 'Lee Sin', mid: 'Ahri', dragon: "Kai'Sa", support: 'Leona'}});
test('Master Yi đường Baron gặp Vayne: nói đúng đường, đúng đối thủ, đúng chiêu', () => {
  const said = makePlan(data, yi).phases[0].lines.join(' ');
  assert.doesNotMatch(said, /[Dd]ọn rừng|gank khi địch/);
  assert.match(said, /Vayne đánh xa/);
  assert.match(said, /Q.*né.*E/);
});

test('đi lệch vị trí thì không tướng nào bị khuyên dọn rừng ở đường, hay ăn lính trong rừng', () => {
  for (const me of NAMES) for (const lane of ['baron', 'jungle', 'mid', 'dragon', 'support']) {
    if (data.builds[me]?.[lane]) continue;
    const used = new Set([me]), take = l => { const n = Object.keys(data.builds).find(x => data.builds[x][l] && !used.has(x)); used.add(n); return n; };
    const d = draft({lane, me, enemies: Object.fromEntries(['baron', 'jungle', 'mid', 'dragon', 'support'].map(l => [l, take(l)])), allies: {}});
    const [first] = makePlan(data, d).phases;
    if (lane !== 'jungle') assert.doesNotMatch(first.lines.join(' '), /dọn rừng|gank sớm|gank từ|xâm nhập rừng/i, `${me} ${lane}: ${first.lines}`);
    else assert.doesNotMatch(first.lines.join(' '), /ăn lính|dọn lính/i, `${me} rừng: ${first.lines}`);
  }
});

test('trang bị theo thế trận: tướng nào, đường nào cũng có hai bộ dùng được', () => {
  for (const [me, lanes] of Object.entries(data.builds)) for (const lane of Object.keys(lanes)) for (const foes of [{baron: 'Darius', jungle: 'Lee Sin', dragon: 'Jinx'}, {mid: 'Ahri', baron: 'Mordekaiser', support: 'Lux'}]) {
    const enemies = Object.fromEntries(Object.entries(foes).filter(([, n]) => n !== me)), d = draft({lane, me, enemies, allies: {}});
    const base = makeBuild(data, d), a = makeBuild(data, d, 'ahead'), b = makeBuild(data, d, 'behind');
    for (const x of [a, b]) {
      const items = vn(x), at = `${me} ${lane} ${items}`, groups = items.map(n => data.items[n].group).filter(Boolean);
      assert.equal(new Set(items).size, 6, at);
      assert.equal(items.filter(n => data.items[n].boots).length, 1, at);
      assert.equal(new Set(groups).size, groups.length, `trùng nhóm: ${at}`);
      assert.equal(items[0], vn(base)[0], `món đầu giữ nguyên: ${at}`);
      assert.ok(x.why && wordCount(x.why) <= 25, at);
    }
    assert.notDeepEqual(vn(a), vn(b), `${me} ${lane}: hai bộ giống hệt nhau`);
  }
});

test('gợi ý chọn và phần đối thủ nói rõ chiêu nào', () => {
  const top = scorePick(data, draft({lane: 'support', enemies: {dragon: 'Ashe', support: 'Blitzcrank'}}), 'Sivir').reasons.map(r => r.text).join(' ');
  assert.match(top, /E/);
  const p = makePlan(data, draft({lane: 'support', me: 'Alistar', allies: {dragon: 'Sivir'}, enemies: {mid: 'Katarina', dragon: 'Ashe', support: 'Blitzcrank'}}));
  const row = n => p.threats.find(t => t.name === n);
  assert.match(row('Katarina').tip, /Q.*ngắt R/);
  // Alistar đã làm trọn: câu người chơi thấy là câu tính từ bộ chiêu (`met`), không phải câu viết chung.
  const tips = p.threats.map(t => t.met?.[0] ?? t.tip);
  assert.ok(tips.filter(Boolean).length >= 2 && p.threats.every(t => t.text), JSON.stringify(tips));
  const slots = tips.map(t => t?.match(/^(?:Giữ|Dùng) ([QWER]) /)?.[1]).filter(Boolean);
  assert.equal(new Set(slots).size, slots.length, 'mỗi chiêu của mình chỉ dặn dành cho một địch');
});

test('lời khuyên bám trận: cùng một tướng, đổi đội hình thì phần lớn câu trong Trước trận phải đổi theo', () => {
  let same = 0, all = 0;
  for (let i = 1; i <= 300; i++) {
    const a = randomDraft(i, {full: true}), b = {...randomDraft(i + 5000, {full: true}), lane: a.lane, me: a.me};
    b.allies = {...b.allies}; b.enemies = {...b.enemies};
    if (b.allies[a.lane]) continue;
    if ([...Object.values(b.allies), ...Object.values(b.enemies)].includes(a.me) || Object.keys(b.allies).length !== 4) continue;
    const say = d => seen(d).all, la = say(a), lb = new Set(say(b));
    all += la.length;
    same += la.filter(l => lb.has(l)).length;
  }
  assert.ok(all > 200);
  assert.ok(same / all < 0.2, `${same}/${all} câu giống hệt nhau`);
});

test('điều chỉnh: chỉ nói khi thật sự gặp khó', () => {
  assert.deepEqual(adapt(data, draft({lane: 'jungle', me: 'Rammus', enemies: {baron: 'Tryndamere', jungle: 'Master Yi', mid: 'Zed', dragon: 'Jinx', support: 'Leona'}, allies: {}})), null);
  assert.ok(adapt(data, rammus));
  const plan = makePlan(data, rammus), copied = planText(data, rammus, plan);
  assert.ok(copied.includes(plan.worry.fix), 'bản sao chép cũng phải có phần điều chỉnh');
});

test('mỗi chiêu, của mình hay của đồng đội, chỉ được dặn dành cho một địch trong cả kế hoạch', () => {
  for (let i = 1; i <= 400; i++) {
    const d = randomDraft(i, {full: true}), p = makePlan(data, d), kept = new Map();
    const mates = Object.values(d.allies), foes = Object.values(d.enemies);
    for (const line of [...p.phases[0].lines, ...p.threats.map(t => t.tip).filter(Boolean)]) {
      const foe = foes.filter(n => line.includes(n)), who = mates.find(n => line.startsWith(`Để ${n} dùng`) || line.startsWith(`${n} có`)), slot = line.match(who ? /(?:dùng|có) ([QWER])\b/ : /^(?:Giữ|Dùng) ([QWER]) để /)?.[1];
      if (!slot || foe.length !== 1) continue;
      const key = `${who ?? 'bạn'} ${slot}`;
      assert.equal(kept.get(key) ?? foe[0], foe[0], `#${i} ${key}: ${line}`);
      kept.set(key, foe[0]);
    }
  }
});

test('đường Baron: bị đánh xa mà khó tiếp cận thì không được coi là cân bằng', () => {
  const edge = (me, foe) => makePlan(data, draft({lane: 'baron', me, enemies: {baron: foe}, allies: {}})).lanes[0];
  assert.equal(edge('Master Yi', 'Vayne').edge, -1);
  assert.match(edge('Master Yi', 'Vayne').why, /Vayne đánh xa/);
  assert.equal(edge('Vayne', 'Master Yi').edge, 1);
  assert.equal(edge('Riven', 'Vayne').edge, 0, 'mạnh sớm bù được cho tầm đánh');
  assert.equal(edge('Ornn', 'Shen').edge, 0);
});

test('Lab: chiêu phải trúng địch hoặc phải nhắm vào địch mới lướt được thì không dùng để né hay rút lui', () => {
  const free = f => !/\b(aimed|onhit)\b/.test(f);
  for (const n of ['Lee Sin', 'Amumu', 'Nautilus', 'Thresh']) assert.match(data.abilities[n].Q, /\bonhit\b/, n);
  for (const me of NAMES) for (const foe of ['Ahri', 'Morgana', 'Lux', 'Ashe', 'Blitzcrank', 'Lee Sin', 'Jayce', 'Garen']) {
    if (me === foe) continue;
    const said = handle(data, me, [], foe).tip ?? '', s = said.match(/^Giữ ([QWE]) để né/)?.[1], away = said.match(/đã dùng ([QWE]) thì khó rút lui/)?.[1];
    if (s && answers(data, me, foe).length === 0) assert.ok(free(data.abilities[me][s]), `${me} gặp ${foe}: ${said}`);
    if (away) assert.ok(free(data.abilities[foe][away]), `${me} gặp ${foe}: ${said}`);
  }
  assert.doesNotMatch(handle(data, 'Lee Sin', [], 'Ahri').tip, /Giữ Q/);
});

test('Lab: khống chế đến từ nội tại cũng tính khi địch miễn hoặc giải được khống chế', () => {
  for (const [a, b, id, by] of [['Alistar', 'Annie', 'cleanse', 'R'], ['Milio', 'Kennen', 'cleanse', 'R'], ['Rengar', 'Kennen', 'cleanse', 'W'], ['Olaf', 'Kennen', 'immune', 'R'], ['Dr. Mundo', 'Kennen', 'immune', 'P']]) {
    const x = find(a, b, id);
    assert.deepEqual([x?.by, x?.vs], [[by], ['P']], `${a} gặp ${b}`);
  }
  assert.match(handle(data, 'Annie', [], 'Alistar').warn, /Alistar (?:đã )?dùng R/);
  assert.match(handle(data, 'Annie', [], 'Olaf').warn, /R của Olaf/);
});

test('Lab: chiêu cuối kết liễu gặp chiêu giữ mạng, nói cho cả hai phía', () => {
  for (const [a, b] of [['Tryndamere', 'Darius'], ['Kindred', 'Pyke'], ['Zilean', 'Darius'], ['Kayle', "Cho'Gath"], ['Zilean', 'Urgot'], ['Kindred', 'Garen']]) {
    assert.deepEqual([find(a, b, 'outlast')?.by, find(a, b, 'outlast')?.vs], [['R'], ['R']], `${a} gặp ${b}`);
    assert.match(handle(data, a, [], b).tip, new RegExp(`Giữ R .*${b} dùng R`), `${a} gặp ${b}`);
    assert.match(handle(data, b, [], a).warn, new RegExp(`R của ${a} còn hiệu lực`), `${b} gặp ${a}`);
  }
  assert.equal(find('Tryndamere', 'Lux', 'outlast'), undefined);
  assert.equal(find('Shen', 'Darius', 'outlast'), undefined, 'lá chắn không giữ được mạng trước chiêu kết liễu');
});

test('Lab: vùng miễn sát thương từ xa chỉ đáng nói với người đánh từ xa', () => {
  assert.deepEqual(find('Gwen', 'Vayne', 'far')?.by, ['W']); assert.deepEqual(find('Xin Zhao', 'Jinx', 'far')?.by, ['R']);
  assert.equal(find('Gwen', 'Darius', 'far'), undefined);
  assert.match(handle(data, 'Gwen', [], 'Vayne').tip, /W .*Vayne/); assert.match(handle(data, 'Vayne', [], 'Gwen').warn, /W của Gwen/);
});

test('Lab: tướng nào sống nhờ đòn đánh thì hỏi Core, không chỉ dựa vào nhãn', () => {
  for (const b of ['Graves', 'Varus', 'Nasus', 'Shyvana', 'Camille', 'Rengar']) assert.ok(find('Teemo', b, 'deny'), `Teemo gặp ${b}`);
  for (const b of ['Lux', 'Janna', 'Alistar', 'Leona']) assert.equal(find('Teemo', b, 'deny'), undefined, `Teemo gặp ${b}`);
});

test('Lab: tướng bay hoặc lăn được thì không bị ghi là thiếu cơ động', () => {
  for (const [n, k] of [['Smolder', 'E'], ['Teemo', 'W'], ['Sylas', 'W'], ['Ziggs', 'W'], ['Zoe', 'R']]) assert.match(traits(data, n)[1], new RegExp(k), n);
});

test('khắc chế về lâu dài mà đầu trận còn yếu hơn thì nói rõ tới mốc nào mới đánh tay đôi', () => {
  assert.equal(lags(data, 'Amumu', 'Lee Sin', 4), 'cấp 5'); assert.equal(lags(data, 'Lee Sin', 'Amumu', 4), null); assert.equal(lags(data, 'Rammus', 'Master Yi', 4), null);
  const jungle = (me, foe) => makePlan(data, draft({lane: 'jungle', me, allies: {}, enemies: {jungle: foe}})).phases.find(p => p.id === 'early').lines.join(' ');
  assert.match(jungle('Amumu', 'Xin Zhao'), /^Trước cấp 5 không đấu tay đôi với Xin Zhao/); assert.match(jungle('Rammus', 'Master Yi'), /Chủ động giao tranh với Master Yi/);
});
test('chiêu thường phải đứng vận thì ngắt bằng chiêu thường, chiêu cuối của địch thì được dùng chiêu cuối', () => {
  const by = foe => answers(data, 'Amumu', foe).find(x => x.id === 'stop').by;
  assert.deepEqual(by('Fiddlesticks'), ['Q']); assert.deepEqual(by('Katarina'), ['R']);
});
