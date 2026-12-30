// Theo bản đang đóng gói. Dùng số tăng thực, không nội suy từ mức cuối đã làm tròn.
import {baseOf, manaOf, read} from './read.js';

function entry(core, name, level) {
  const table = core?.levels, c = core?.champions?.[name];
  if (!table || core.version !== table.asOf || !c?.base || !Object.hasOwn(table.champions, name)) return null;
  if (!Number.isInteger(level) || level < 1 || level > table.gains.length) return null;
  const old = core.yard?.champions?.[name];
  if (core.yard && (c.base !== old?.base || c.mana !== old?.mana || c.P !== old?.P)) return null;
  return table.champions[name];
}

const factor = (core, level) => core.levels.gains.slice(0, level).reduce((s, x) => s + x, 0);

/** Tầm đánh cơ bản khi chưa áp hiệu ứng tạm thời. Không chọn hộ một dạng hay đoán tốc độ tăng. */
export function attackRangeAt(core, name, level, {form, stacks = 0} = {}) {
  const row = entry(core, name, level);
  if (!row || !Number.isInteger(stacks) || stacks < 0) return null;
  const [base, other] = baseOf(core.champions[name].base).range, rule = row.range;
  if (!rule) return base === other ? base : null;
  if (rule.modes) return [base, other][rule.modes.indexOf(form)] ?? null;
  if (rule.form) {
    if (form !== rule.form) return null;
    return level === 1 ? base : level === core.levels.gains.length ? base + rule.bonusAtMax : null;
  }
  if (rule.at) return rule.at.reduce((r, [min, value]) => level >= min ? value : r, base);
  if (rule.groupSize) return base + Math.floor(stacks / rule.groupSize) * rule.perGroup;
  return base + (level - 1) * rule.perLevel;
}

/** Tốc đánh trước trần tính bằng đòn/giây. Phần đổi sang AD tính trên điểm % tốc đánh thừa. */
export function capSpeed(core, name, as, ratio) {
  const unchanged = !core.yard || core.yard.champions?.[name]?.P === core.champions?.[name]?.P;
  const row = unchanged && core.levels?.asOf === core.version ? core.levels?.champions?.[name] : null;
  const cap = Math.min(core.map?.rules?.fight?.as ?? 3, row?.speedCap ?? Infinity);
  const converted = row?.speedCap && ratio > 0 ? Math.max(0, as - row.speedCap) / ratio * row.overflowAdPct : 0;
  return {speed: Math.min(cap, as), cap, extraAd: converted};
}

function speedAt(core, name, b, row, growth, extra) {
  const [base, initial, gain] = row.speed;
  const first = base === null ? b.as[0] : base + initial * b.ratio;
  const fromLevels = gain * growth;
  const speed = first + b.ratio * (fromLevels + extra / 100);
  return {...capSpeed(core, name, speed, b.ratio), fromLevels, source: base === null ? 'derived' : 'official'};
}

/** Tốc độ đánh thêm từ vật phẩm/ngọc/chiêu tính bằng %. Jhin đổi phần tăng từ đồ riêng trong unit. */
export function attackSpeedAt(core, name, level, extra = 0) {
  const row = entry(core, name, level);
  if (!row || !Number.isFinite(extra) || extra < 0) return null;
  const c = core.champions[name], fixed = read(c.P).has.has('slowatk');
  return speedAt(core, name, baseOf(c.base), row, factor(core, level), fixed ? 0 : extra);
}

/** Chỉ số tự nhiên trước đồ và chiêu. hp5, mp5 là lượng hồi trong 5 giây. Ngoài tốc đánh, đường tăng giữa các cấp là suy dẫn. */
export function levelStats(core, name, level) {
  const row = entry(core, name, level);
  if (!row) return null;
  const c = core.champions[name], b = baseOf(c.base), mana = manaOf(c.mana), g = factor(core, level);
  const by = key => b[key][0] + g * row[key];
  return {
    hp: by('hp'), ad: by('ad'), armor: by('armor'), mr: by('mr'), ms: b.ms,
    hp5: row.conflict?.includes('hp5') ? null : row.hp5[0] + g * row.hp5[1],
    mana: mana ? mana.pool[0] + g * row.mana : null,
    mp5: mana ? mana.regen[0] + g * row.mp5 : null,
    as: speedAt(core, name, b, row, g, 0).speed,
  };
}
