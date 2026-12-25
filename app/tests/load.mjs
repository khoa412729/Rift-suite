import {loadData} from '../build.mjs';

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
