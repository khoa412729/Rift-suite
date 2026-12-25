// Phần dùng chung: năm đường, đọc đặc điểm tướng, ghép câu.
export const LANES = ['baron', 'jungle', 'mid', 'dragon', 'support'];
export const BOT = ['dragon', 'support'];
export const LANE_VN = {baron: 'đường Baron', jungle: 'rừng', mid: 'đường giữa', dragon: 'đường Rồng', support: 'hỗ trợ'};

export const has = (data, name, tag) => Boolean(name) && data.champions[name].tags.includes(tag);
export const wordCount = s => s.trim().split(/\s+/).length;
export const cap = (x, max) => Math.min(x, max);
export const join = l => l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} và ${l.at(-1)}`;
export const facing = (a, b) => a === b || BOT.includes(a) && BOT.includes(b);
/** Chữ thường, không dấu, để so tên và tìm kiếm. */
export const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/[’'.]/g, '').trim();

export const isSquishyCarry = (data, n) => !has(data, n, 'front') && ['dps', 'burst', 'poke'].some(t => has(data, n, t)) && !has(data, n, 'peel');
/** Phần sát thương một tướng góp cho đội: tướng đỡ đòn và tướng bảo vệ góp ít. */
export const damageShare = (data, n) => has(data, n, 'dps') || has(data, n, 'burst') ? 1 : has(data, n, 'front') ? 0.4 : has(data, n, 'peel') ? 0.2 : 0.7;

export function damageOf(data, names) {
  const sum = {ad: 0, ap: 0};
  for (const n of names) {
    const {dmg} = data.champions[n], w = damageShare(data, n);
    if (dmg === 'mix') { sum.ad += w / 2; sum.ap += w / 2; } else sum[dmg] += w;
  }
  return sum;
}

/** Các đường một tướng hay đi, đường hay gặp nhất đứng trước. */
export function lanesOf(data, name) {
  const pick = l => data.meta.lanes[l][name]?.[1] ?? 0;
  return Object.keys(data.builds[name] ?? {}).sort((a, b) => pick(b) - pick(a));
}
