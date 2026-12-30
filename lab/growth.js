// Dữ kiện theo một lần quan sát. Không nội suy thời gian sở hữu từ cấp độ hoặc đồng hồ trận đấu.
import {chargeMana} from './shop.js';

const amount = n => Number.isFinite(n) && n >= 0;
const valid = (n, max) => Number.isSafeInteger(n) && n >= 0 && n <= max;

/** Chỉ thay phần cộng thêm ở cuối chuỗi. Trượng Trường Sinh có hai dòng mana400 bằng nhau.
 * Trả null khi chưa có trạng thái đo cho món này. Dạng đã đổi có sẵn chuỗi riêng trong Core. */
export function itemAt(core, name, state = {}) {
  if (typeof name !== 'string' || !state || !Object.hasOwn(core.items ?? {}, name) && !Object.hasOwn(core.shop?.parts ?? {}, name)) return null;
  const {shop} = core, growth = shop?.effects?.[name]?.growth;
  let levels, max, steps;
  if (growth && amount(state.rodSeconds)) {
    max = growth.cap;
    levels = Math.min(max, Math.floor(state.rodSeconds / growth.interval));
    steps = {hp: growth.hp, mana: growth.mana, ap: growth.ap};
  } else if (shop?.tear?.gain[name] && valid(state.charge, shop.tear.rule.cap)) {
    max = shop.tear.rule.cap;
    levels = state.charge;
    const g = shop.grown[name];
    if (levels === max && g && shop.tear.rule.automatic) return {name: g.to, facts: g.facts};
    steps = {mana: 1};
  } else return null;
  const tokens = (core.items[name] ?? shop.parts[name]).split(' ');
  for (const [k, per] of Object.entries(steps)) {
    const at = tokens.lastIndexOf(k + (max * per));
    if (at < 0) return null;
    tokens[at] = k + (levels * per);
  }
  return {name, facts: tokens.join(' ')};
}

/** Một sự kiện Nước Mắt. spent là chi phí thật trước hoàn. Không dùng số đã hoàn để trả chi phí lần nữa.
 * Lượt tích chưa rõ vẫn hoàn được năng lượng. Tên trả về là dạng sau sự kiện. */
export function manaEvent(shop, name, {event, charge, triggers, spent}) {
  const {rule, gain} = shop.tear;
  const base = Object.hasOwn(gain, name) ? name : Object.keys(gain).find(n => shop.grown[n]?.to === name);
  if (!base || !Object.values(gain).some(r => r.on.includes(event))) return null;
  if (event !== 'spend' && spent === undefined) spent = 0;
  if (!amount(spent) || event !== 'spend' && spent !== 0) return null;
  const full = name !== base;
  if (full) charge = rule.cap;
  if (!full && !valid(charge, rule.cap)) return null;
  const refund = gain[base].refund * spent, net = spent - refund;
  const idle = charge === rule.cap || !gain[base].on.includes(event) || event === 'spend' && !spent;
  const add = idle ? 0 : chargeMana(shop, base, {event, charge, triggers});
  if (add == null) {
    const mayChange = shop.grown[base] && charge + gain[base].mana >= rule.cap;
    return {name: mayChange ? null : name, charge: null, refund, net};
  }
  charge += add;
  const to = charge === rule.cap && rule.automatic && shop.grown[base]?.to;
  return {name: to || name, charge, refund, net};
}

/** Một lần tiêu năng lượng hoặc nhận sát thương từ tướng. Lượng hồi trước các điều chỉnh và lượng tài nguyên còn thiếu. */
export function eternity(shop, name, {championDamage = 0, spent = 0}) {
  const e = shop.effects[name];
  if (!e?.championDamageToMana || !amount(championDamage) || !amount(spent)) return null;
  return {mana: championDamage * e.championDamageToMana, hp: Math.min(e.healthCap, spent * e.spentManaToHealth)};
}
