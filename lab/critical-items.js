// Dữ kiện của một đòn cụ thể, trước giảm trừ. Không tự chọn đích phụ hay gieo xác suất chí mạng.
import {kitOf, most, mid, worth} from './unit.js';
import {fighterEffect} from './fighter-items.js';

const amount = n => Number.isFinite(n) && n >= 0;
const count = n => Number.isSafeInteger(n) && n >= 0;
const target = id => count(id) || typeof id === 'string' && id.length > 0;
const unitType = t => ['champion', 'minion', 'monster', 'epic'].includes(t);
const inactive = {active: false};
const normalCrit = (core, u) => u.critMultiplier * (most(kitOf(core, u.name)[0].f, 'critpower') || 100) / 100;

// used là số đòn đánh đã dùng, không đếm tia phụ hay lần lặp hiệu ứng kèm đòn.
// ready ghi nhận lúc dùng chiêu cuối. sincePrevious là khoảng cách giữa hai lần kích hoạt.
function barrage(u, f, e) {
  const countMax = most(f, 'barrage'), window = f.effects.barrage[0].for;
  if (!f.cd || !countMax || !window || !count(e.used) || !amount(e.elapsed)) return null;
  if (e.ready === false || e.used >= countMax || e.elapsed >= mid(window)) return inactive;
  if (e.sincePrevious == null ? e.ready !== true : !amount(e.sincePrevious)) return null;
  if (e.sincePrevious != null && e.sincePrevious < mid(f.cd)) return inactive;
  const speed = f.effects.as?.find(x => x.when[0] === 'u');
  if (!speed || !f.effects.forcedcrit || !f.effects.naturaltrue) return null;
  return {active: true, left: countMax - e.used, seconds: mid(window) - e.elapsed, speedBonus: u.num(speed.terms[0]) / 100,
    forced: most(f, 'forcedcrit') / 100, natural: most(f, 'naturaltrue') / 100};
}

export function giantBonus(f, e) {
  if (!f.effects.giantcap || !unitType(e?.target)) return null;
  if (e.target !== 'champion' || e.bhp === 0) return 0;
  return amount(e.bhp) && e.bhp >= most(f, 'giantcap') ? most(f, 'giant') / 100 : null;
}

const zoom = (f, distance) => distance === 0 ? 0 : amount(distance) && distance >= most(f, 'maxdist') ? most(f, 'magnify') / 100 : null;

export function criticalEvent(core, u, name, e) {
  const f = u.fx[u.parts.indexOf(name)];
  if (!f || !e) return null;
  const k = f.effects;
  if (k.barrage) {
    if (e.attack === false) return inactive;
    const a = barrage(u, f, e);
    if (!a?.active) return a;
    if (e.attack !== true || typeof e.natural !== 'boolean') return null;
    const full = u.ad * normalCrit(core, u);
    return {active: true, physical: e.natural ? full : full * a.forced, trueDamage: e.natural ? full * a.natural : 0,
      speedBonus: a.speedBonus, remaining: a.left - 1};
  }
  if (k.windbolts) {
    if (e.attack === false) return [];
    if (!k.g || e.attack !== true || !target(e.primary) || !Array.isArray(e.nearby) || e.nearby.length > most(f, 'windbolts')) return null;
    const hit = worth(u, k.g[0].terms, u), seen = new Set([e.primary]), shots = [];
    for (const t of e.nearby) {
      if (!target(t?.id) || seen.has(t.id) || typeof t.critical !== 'boolean') return null;
      seen.add(t.id);
      shots.push({id: t.id, physical: hit * (t.critical && k.cancrit ? normalCrit(core, u) : 1), onHit: Boolean(k.bolthit)});
    }
    return shots;
  }
  if (k.magnify) return {amp: zoom(f, e.distance)};
  if (k.giantcap) return {amp: giantBonus(f, e)};
  if (k.bloodlimit) {
    if (!amount(e.health) || e.health > 1) return null;
    return {adBonus: e.health === 1 ? 0 : e.health < most(f, 'bloodlimit') / 100 ? most(f, 'adp') / 100 : null};
  }
  if (k.collect) {
    if (!unitType(e.target) || !count(e.executions) || !amount(e.damage) || !amount(e.hp) || !e.hp ||
        !amount(e.currentHp) || !e.currentHp || e.currentHp > e.hp) return null;
    const threshold = most(f, 'collect') + e.executions * most(f, 'execstep'), left = e.currentHp - e.damage;
    // Chưa rõ hạ gục bằng chính sát thương gốc có được cộng ngưỡng khi không cần kết liễu hay không.
    if (e.target === 'champion' && left <= 0) return {execute: false, gold: null, nextThreshold: null};
    const execute = e.target === 'champion' && e.damage > 0 && left * 100 < threshold * e.hp;
    return {execute, gold: execute ? most(f, 'execgold') : 0, nextThreshold: (threshold + (execute ? most(f, 'execstep') : 0)) / 100};
  }
  if (k.nightstrike) {
    if (!unitType(e.target) || typeof e.attack !== 'boolean' || !f.cd || !f.damage.length || !k.slow?.[0].for) return null;
    if (!e.attack || e.target !== 'champion') return inactive;
    if (!(k.takedown && e.takedownSince === true)) {
      if (e.ready === false) return inactive;
      if (e.sinceUse == null ? e.ready !== true : !amount(e.sinceUse)) return null;
      if (e.sinceUse != null && e.sinceUse < mid(f.cd)) return inactive;
    }
    const [low, high] = f.damage[0].terms[0].v;
    const physical = e.level === 1 ? low : e.level === 15 ? high : null;
    return {active: true, physical, slow: most(f, 'slow') / 100, seconds: mid(k.slow[0].for)};
  }
  return null;
}

// Dự phóng trên đòn đánh gốc. Thêm tốc độ chỉ tới lúc hết số đòn hoặc hết thời gian.
// Đòn được bảo đảm chí mạng thay thế đòn thường. Nhánh vốn chí mạng chỉ cộng phần chuẩn.
export function attackWindow(u, speed, swings, time, chance, multiplier, champion) {
  let amp = 1, first = null, step = 0, room = 0, opening = null, empowered = 0;
  u.fx.forEach((f, i) => {
    // Tích từ đòn trước. Đợi biết số đòn sau tăng tốc rồi mới tính phần chí mạng.
    if (!champion && f.effects.critgain && u.kept('critgain', i) && u.kept('critup', i)) {
      step = u.num(f.effects.critgain[0].terms[0]) / 100;
      room = Math.min(1 - chance, (most(f, 'critup') - u.sum('critup')) / 100);
    }
    if (f.effects.magnify && u.kept('magnify', i)) amp += zoom(f, u.state?.distance) ?? 0;
    if (champion && f.effects.firstcrit && f.cd && mid(f.cd) > 0 && f.damage.length && u.kept('plain', i) && u.kept('firstcrit', i)) {
      const name = u.parts[i], seen = u.state?.fighter?.[name];
      const uses = seen === undefined ? Math.ceil(time / mid(f.cd)) : Number(Boolean(fighterEffect(u, name, seen)?.active));
      first = {uses, hit: worth(u, f.damage[0].terms, u)};
    }
    if (!f.effects.barrage || !u.kept('barrage', i) || !(speed > 0 && swings > 0)) return;
    const known = u.state?.barrage;
    const event = known === undefined && u.state?.afterTrigger ? {ready: true, elapsed: 0, used: 0} : known;
    const w = event && barrage(u, f, event);
    if (!w?.active) return;
    const fast = u.kept('as', i) ? Math.min(u.speedCap, speed + u.ratio * w.speedBonus) : speed;
    const available = Math.min(1, w.seconds / time) * swings;
    opening = w;
    empowered = Math.min(w.left, available * fast / speed);
    swings += empowered * (1 - speed / fast);
  });
  // Số lần chí mạng tăng thêm kỳ vọng trong n đòn đầu. Chỉ đòn cuối có thể nhận
  // trọng số lẻ. Tính riêng cửa sổ của Cung, không cho nó hưởng tầng tích về sau.
  const gained = n => {
    if (!(step > 0 && room > 0 && n > 1)) return 0;
    const rising = Math.min(Math.floor(n), Math.ceil(room / step));
    return step * rising * (rising - 1) / 2 + (n - rising) * Math.min(room, rising * step);
  };
  let bonus = 0, extraCrit = 0, pure = 0, forced = 0;
  if (opening) {
    const natural = empowered * chance + gained(empowered), normal = u.ad * multiplier;
    forced = empowered - natural;
    bonus = forced * (normal * opening.forced - u.ad);
    extraCrit = forced * normal * opening.forced;
    pure = natural * normal * opening.natural;
  }
  // Giáo Thiên Ly chỉ thay phần đòn chưa chí mạng. Khi cùng bật và chưa có thứ tự,
  // giả định các lượt bảo đảm trùng nhau, giữ sát thương của Cung trên lượt trùng.
  if (first) {
    const rolled = Math.max(0, Math.min(swings, first.uses) * (1 - chance) - forced);
    bonus += rolled * (first.hit - u.ad);
    extraCrit += rolled * first.hit;
  }
  if (swings > 0) chance += gained(swings) / swings;
  const basic = (u.ad * (1 + chance * (multiplier - 1)) + (swings ? bonus / swings : 0)) * amp;
  const critical = (u.ad * chance * multiplier * swings + extraCrit) * amp;
  return {swings, basic, critical, pure};
}
