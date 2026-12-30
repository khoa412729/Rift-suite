// Luật chung khi ghép một bộ đồ, mượn bộ của đường khác và ghi lại các món đã mua.
export const TANK = ['tank', 'tsup', 'tpeel'];
export const MELEE_AD = ['fig', 'jug', 'due'];

/** Thêm vào các món đã có, giữ một ô cho giày và chỉ một món mỗi nhóm. */
export function canBuy(items, lane, held, name) {
  const x = typeof name === 'string' && Object.hasOwn(items, name) && items[name];
  if (!x || x.start || x.group === 'quest' && lane !== 'support') return false;
  if (held.some(n => n === name || x.boots && items[n].boots || x.group && x.group === items[n].group)) return false;
  return Boolean(x.boots) || held.filter(n => !items[n].boots).length < 5;
}
export function purchases(items, lane, list) {
  const held = [];
  for (const n of Array.isArray(list) ? list : []) if (canBuy(items, lane, held, n)) held.push(n);
  return held;
}

/** Người chơi đánh dấu ô đã mua. Tên dạng nâng cấp trong tệp cũng chỉ chiếm ô của món gốc.
 * Giữ thông tin đã nâng nếu tệp ghi rõ. Tên do người chơi tự thêm được ưu tiên trước tên dạng. */
export function recordedItems(data, lane, live) {
  const {items} = data, grown = data.core?.shop?.grown ?? {}, marked = new Set();
  const list = (Array.isArray(live?.bought) ? live.bought : []).map(n => {
    if (typeof n !== 'string' || Object.hasOwn(items, n)) return n;
    const base = Object.keys(grown).find(k => grown[k].to === n);
    if (base) marked.add(base);
    return base;
  });
  const bought = purchases(items, lane, list), upgraded = {};
  for (const n of bought) {
    const to = grown[n]?.to;
    if (to && (marked.has(n) || live.upgraded?.[n] === to)) upgraded[n] = to;
  }
  return {bought, upgraded};
}

/** Không bỏ món cuối cùng của một loại bắt buộc, hoặc làm mọi bộ đồ thiếu ô. */
export function canRemove(data, gone) {
  const left = Object.keys(data.items).filter(n => !data.items[n].start && !gone.includes(n));
  const groups = new Set(left.filter(n => !data.items[n].boots && data.items[n].group !== 'quest').map(n => data.items[n].group ?? n));
  return groups.size >= 5 && left.some(n => data.items[n].boots) && left.some(n => data.items[n].group === 'quest');
}

const STAND_IN = {ench: "Rabadon's Deathcap", msup: "Rabadon's Deathcap", tsup: 'Sunfire Aegis', tpeel: 'Sunfire Aegis', adsup: "Serylda's Grudge", senna: 'Infinity Edge'};

/** Mượn bộ của đường khác: món nhiệm vụ chỉ đường hỗ trợ mới dùng được, nên bỏ ra hoặc thêm vào cho đúng. */
function refit(data, {type, items}, lane) {
  const quest = n => data.items[n].group === 'quest', main = items.filter(n => !quest(n));
  if (lane === 'support') {
    const first = TANK.includes(type) || MELEE_AD.includes(type) ? 'Bulwark of the Mountain' : 'Black Mist Scythe';
    return [data.items[first] ? first : Object.keys(data.items).find(quest), ...main].slice(0, 5);
  }
  if (main.length > 4) return main;
  // Món thay đã bị bỏ khỏi trò chơi thì lấy món mà tướng khác cùng kiểu lên đồ đang dùng.
  const same = Object.values(data.builds).flatMap(l => Object.values(l)).filter(b => b.type === type).flatMap(b => b.items);
  const extra = [STAND_IN[type], ...same, ...Object.keys(data.items)].find(n => canBuy(data.items, lane, main, n) && !data.items[n].boots);
  return [...main, extra];
}

/** Dùng chung cho tướng đi trái đường và tướng do người chơi thêm. */
export function borrow(data, b, lane) {
  const spells = [...b.spells];
  if (lane === 'jungle') spells[1] = 'Smite';
  else if (spells[1] === 'Smite') spells[1] = 'Ignite';
  return {...b, alt: undefined, spells, items: refit(data, b, lane)};
}
