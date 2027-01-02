// Phần dùng chung: năm đường, đọc đặc điểm tướng, ghép câu.
export const LANES = ['baron', 'jungle', 'mid', 'dragon', 'support'];
export const BOT = ['dragon', 'support'];
export const LANE_VN = {baron: 'đường Baron', jungle: 'rừng', mid: 'đường giữa', dragon: 'đường Rồng', support: 'hỗ trợ'};

export const has = (data, name, tag) => Boolean(name) && data.champions[name].tags.includes(tag);
/** Tên hai người đầu; người đang chơi là "bạn" và đứng trước. */
export const namesFor = me => l => (s => s[0].toUpperCase() + s.slice(1))(join([...l.filter(n => n === me).map(() => 'bạn'), ...l.filter(n => n !== me)].slice(0, 2)));
export const wordCount = s => s.trim().split(/\s+/).length;
export const cap = (x, max) => Math.min(x, max);
export const join = l => l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} và ${l.at(-1)}`;
const LANING = /ăn lính|đi đường|ép đường|(?:đẩy|dọn) lính/;
/** Lý do khắc chế viết cho hai người gặp nhau ở đường. Không cùng đường thì bỏ các vế nói về đi đường. */
export const offLane = why => why.split(', ').map(s => s.replace(/ (?:khi|ở giai đoạn) đi đường|(?:đẩy|dọn) lính và | và (?:đẩy|dọn) lính/, '')).filter(s => !LANING.test(s)).join(', ') || why;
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

/** Người đáng nhắm nhất bên địch: gây nhiều sát thương, mỏng, không có chiêu chạy. */
export function softTarget(data, enemies) {
  const worth = ([lane, n]) => (isSquishyCarry(data, n) ? 2 : 0) + (has(data, n, 'immobile') ? 1.5 : 0) + (has(data, n, 'dps') ? 1 : 0) + (lane === 'dragon' ? 1 : lane === 'mid' ? 0.5 : 0) - (has(data, n, 'front') ? 3 : 0);
  return Object.entries(enemies).sort((a, b) => worth(b) - worth(a))[0]?.[1] ?? null;
}
/** Đồng đội gây nhiều sát thương đang mạnh hơn hẳn phần còn lại. Chỉ biết khi trận đã bắt đầu, nên trước trận luôn là null. */
export const starOf = draft => Object.values(draft.allies).find(n => draft.strong?.includes(n)) ?? null;
/** Đồng đội cần giữ mạng nhất. */
export function carryOf(data, allies) {
  const l = Object.values(allies);
  return allies.dragon ?? l.find(n => has(data, n, 'dps') && !has(data, n, 'front')) ?? l.find(n => isSquishyCarry(data, n)) ?? null;
}

/** Tên ngắn của vị trí, dùng trên nút và bảng. */
export const LANE_NAME = {baron: 'Baron', jungle: 'Rừng', mid: 'Giữa', dragon: 'Rồng', support: 'Hỗ trợ'};
export const num = n => String(Math.round(n * 10) / 10).replace('.', ',');
export const pct = n => `${num(n)}%`;
export const date = d => /^\d{4}-\d\d-\d\d/.test(d ?? '') ? d.slice(0, 10).split('-').reverse().join('/') : d ?? 'không rõ';

/** Lời dặn viết cho người đang chơi nên gọi là "bạn", không gọi tên tướng. */
export const toYou = (me, s) => s.replace(new RegExp(`(?<![\\p{L}'])${me.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}'])`, 'gu'), (_, at, all) => at === 0 || /[.!?] $/.test(all.slice(0, at)) ? 'Bạn' : 'bạn');
/** Số vàng viết theo cách của tiếng Việt: 1.400. */
export const golds = n => String(n).replace(/\B(?=(\d{3})+$)/g, '.');
