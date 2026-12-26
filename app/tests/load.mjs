import {loadData} from '../build.mjs';
import {ORDER, newState, reduce} from '../src/state.js';
import {runMatch} from '../src/match.js';

export const data = loadData();
export const LANES = ['baron', 'jungle', 'mid', 'dragon', 'support'];
export const wordCount = s => s.trim().split(/\s+/).length;
export const draft = d => ({lane: 'mid', me: null, allies: {}, enemies: {}, bans: [], ...d});

// Đội hình ngẫu nhiên lặp lại được: cùng số thứ tự thì ra cùng đội hình.
export function randomDraft(seed, {me = true, full = false} = {}) {
  let s = seed * 2654435761 + 1 >>> 0;
  const rnd = n => { s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9e3779b9 >>> 0; return ((s ^ s >>> 13) >>> 0) % 65536 % n; };
  const used = new Set();
  const take = lane => {
    const pool = Object.keys(data.builds).filter(n => data.builds[n][lane] && !used.has(n));
    const n = pool[rnd(pool.length)];
    used.add(n);
    return n;
  };
  const lane = LANES[rnd(5)];
  const d = draft({lane, allies: {}, enemies: {}, bans: []});
  if (me) d.me = take(lane);
  for (const l of LANES) {
    if (l !== lane && (full || rnd(3))) d.allies[l] = take(l);
    if (full || rnd(3)) d.enemies[l] = take(l);
  }
  if (!Object.keys(d.allies).length && !Object.keys(d.enemies).length) d.enemies.mid = used.has('Ahri') ? 'Lux' : 'Ahri';
  for (let i = rnd(4); i > 0; i--) d.bans.push(take(LANES[rnd(5)]));
  return d;
}
/** Cùng một đội hình ngẫu nhiên nhưng ở dạng trận của giao diện: thiết lập, cấm, mười lượt chọn. `upTo`: chỉ chọn tới lượt thứ mấy. */
export function randomMatch(seed, {upTo = 10, roles = false, mine = true} = {}) {
  const d = randomDraft(seed, {full: true}), order = 1 + seed % 5, first = seed % 2 === 0, [us, them] = first ? ['B', 'R'] : ['R', 'B'], allies = Object.entries(d.allies), foes = Object.entries(d.enemies), steps = [
    {type: 'SETUP', change: {draftSide: first ? 'first' : 'second', pickOrder: order, playerRole: d.lane}}, {type: 'CONFIRM', stage: 'setup'}, ...d.bans.map((name, i) => ({type: 'BAN', side: i % 2 ? 'enemy' : 'ally', name})), {type: 'CONFIRM', stage: 'ban'},
  ];
  for (const id of ORDER.slice(0, upTo)) {
    const n = Number(id[1]);
    if (id[0] === them) { const [role, name] = foes[n - 1]; steps.push({type: 'PICK', id, name, ...roles ? {role} : {}}); }
    else if (n === order) { if (mine) steps.push({type: 'PICK', id, name: d.me}); }
    else { const [role, name] = allies[n < order ? n - 1 : n - 2]; steps.push({type: 'PICK', id, name, ...roles ? {role} : {}}); }
  }
  return steps.reduce(reduce, newState());
}

/** Trận của giao diện ứng với một đội hình cho sẵn: đội ta chọn trước, mỗi người đúng vị trí đã ghi. */
export const stateOf = d => { const here = [d.me, ...Object.values(d.allies), ...Object.values(d.enemies)]; return [
  {type: 'SETUP', change: {draftSide: 'first', pickOrder: LANES.indexOf(d.lane) + 1, playerRole: d.lane}}, {type: 'CONFIRM', stage: 'setup'}, ...(d.bans ?? []).filter(n => !here.includes(n)).map(name => ({type: 'BAN', side: 'ally', name})), {type: 'CONFIRM', stage: 'ban'},
  ...LANES.flatMap((role, i) => [[`B${i + 1}`, role === d.lane ? d.me : d.allies[role]], [`R${i + 1}`, d.enemies[role]]].filter(([, name]) => name).map(([id, name]) => ({type: 'PICK', id, name, role}))),
].reduce(reduce, newState()); };
/** Những gì bước sẵn sàng hiện cho một đội hình: nhiệm vụ, diễn biến, thắng thua, lời nhắc cuối. */
export function seen(d) {
  const m = runMatch(data, stateOf(d)), of = tag => { const l = m.phases.flatMap(p => p.lines), i = l.findIndex(x => x.tag === tag); return i < 0 ? [] : [l[i], ...l.slice(i + 1, i + 1 + (l.slice(i + 1).findIndex(x => x.tag) + 1 || 99) - 1)].map(x => x.text); };
  const fight = [m.verdict.fight, ...of('Giao tranh').slice(1)], early = of(d.lane === 'jungle' ? 'Đi rừng' : 'Đi đường'), ends = [...m.endings.win, ...m.endings.lose].map(x => x.text);
  return {m, of, fight, early, ends, all: [...new Set([m.verdict.why, m.verdict.fight, ...m.phases.flatMap(p => p.lines.map(l => l.text)), ...ends])].filter(Boolean)};
}
