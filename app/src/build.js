// Lên đồ, ngọc, phép cho trận này: lấy bộ gốc rồi đổi tối đa ba món theo đội địch, món nào đổi cũng ghi vì sao.
// Tướng đỡ đòn gặp đội lệch hẳn một loại sát thương thì đổi được nhiều hơn, kể cả món đầu.
import {damageOf, damageShare, lanesOf, facing, join, softTarget, carryOf} from './base.js';
import {mainLocks} from './lab.js';
import {gearLines, sturdyItems} from './tell.js';

const MAX_CHANGES = 3, MAX_TANK = 5;
const LANE_VN = {baron: 'Baron', jungle: 'rừng', mid: 'giữa', dragon: 'Rồng', support: 'hỗ trợ'};
const TANK = ['tank', 'tsup', 'tpeel'], MELEE_AD = ['fig', 'jug', 'due'], MARKSMAN = ['crit', 'critaa', 'critm', 'onh', 'sad'];
const MAGE = ['mburst', 'mdps', 'mvlad', 'apa', 'msup'], LETHAL = ['ada', 'adsup', 'senna'];

export function readTeam(data, names) {
  const having = t => names.filter(n => data.champions[n].tags.includes(t));
  const {ad, ap} = damageOf(data, names), sum = ad + ap;
  const front = having('front'), known = names.length;
  return {
    known, front, heal: having('heal'), bigHeal: having('bigHeal'),
    locks: having('cc').filter(n => ['engage', 'pick'].some(t => data.champions[n].tags.includes(t))),
    shield: having('shield'), attacks: having('attacks'), dive: having('dive'),
    heavy: sum >= 1.8 && known > 2 ? ad / sum >= 0.68 ? 'ad' : ap / sum >= 0.62 ? 'ap' : null : null,
    tanky: front.length > 2 || front.length === 2 && known <= 3,
  };
}

const STAND_IN = {ench: "Rabadon's Deathcap", msup: "Rabadon's Deathcap", tsup: 'Sunfire Aegis', tpeel: 'Sunfire Aegis', adsup: "Serylda's Grudge", senna: 'Infinity Edge'};

/** Mượn bộ của đường khác: món nhiệm vụ chỉ đường hỗ trợ mới dùng được, nên bỏ ra hoặc thêm vào cho đúng. */
function refit(data, {type, items}, lane) {
  const quest = n => data.items[n].group === 'quest', main = items.filter(n => !quest(n)), group = n => data.items[n].group;
  if (lane === 'support') return [TANK.includes(type) || MELEE_AD.includes(type) ? 'Bulwark of the Mountain' : 'Black Mist Scythe', ...main].filter(n => data.items[n]).slice(0, 5);
  if (main.length > 4) return main;
  // Món thay đã bị bỏ khỏi trò chơi thì lấy món mà tướng khác cùng kiểu lên đồ đang dùng.
  const same = Object.values(data.builds).flatMap(l => Object.values(l)).filter(b => b.type === type).flatMap(b => b.items);
  return [...main, [STAND_IN[type], ...same].find(n => data.items[n] && !quest(n) && !main.some(m => m === n || group(m) && group(m) === group(n)))];
}

function pickBase(data, draft) {
  const all = data.builds[draft.me], own = all[draft.lane];
  if (own) return {base: own, why: null};
  const from = lanesOf(data, draft.me)[0], spells = [...all[from].spells];
  if (draft.lane === 'jungle') spells[1] = 'Smite';
  else if (spells[1] === 'Smite') spells[1] = 'Ignite';
  return {base: {...all[from], alt: undefined, spells, items: refit(data, all[from], draft.lane)}, why: `Chưa có bộ riêng cho đường này, tạm dùng bộ của đường ${LANE_VN[from]}.`};
}

function variant(data, draft, base, foe) {
  const alt = base.alt;
  if (!alt) return false;
  const mates = Object.values(draft.allies), has = (n, t) => data.champions[n].tags.includes(t);
  return {
    noAllyFront: () => mates.length > 2 && !mates.some(n => has(n, 'front')),
    allyFront: () => mates.length > 2 && mates.some(n => has(n, 'front')) && foe.known > 2 && foe.front.length < 2,
    enemyFront: () => foe.front.length > 1,
    enemySquishy: () => foe.known > 2 && foe.front.length < 2 && mates.some(n => has(n, 'engage') && has(n, 'cc')),
  }[alt.when]();
}

/** Món khởi đầu: đường hỗ trợ có món riêng, còn lại theo kiểu lên đồ. */
export function startItem(type, lane) {
  if (lane === 'support') return TANK.includes(type) || MELEE_AD.includes(type) ? 'Relic Shield' : 'Spectral Sickle';
  if (type === 'tank') return 'Ruby Crystal';
  if ([...MAGE, 'apf', 'ench'].includes(type)) return 'Amplifying Tome';
  return type === 'onh' || type === 'critaa' ? 'Dagger' : 'Long Sword';
}

const CUT = {tank: 'Thornmail', mage: 'Morellonomicon', marksman: 'Mortal Reminder', other: 'Chempunk Chainsword'};
/** Món đáp ứng từng tình huống với kiểu trang bị này; kiểu nào không có món phù hợp thì bỏ trống. */
function cures(type) {
  const kind = TANK.includes(type) ? 'tank' : type === 'ench' ? 'ench' : [...MAGE, 'apf'].includes(type) ? 'mage' : MARKSMAN.includes(type) ? 'marksman' : LETHAL.includes(type) ? 'lethal' : 'fighter';
  return Object.fromEntries(Object.entries({
    heal: {tank: CUT.tank, mage: CUT.mage, ench: CUT.mage, marksman: CUT.marksman, lethal: CUT.other, fighter: CUT.other},
    ap: {tank: 'Force of Nature', mage: "Banshee's Veil", marksman: type === 'onh' ? "Wit's End" : 'Maw of Malmortius', lethal: 'Maw of Malmortius', fighter: 'Maw of Malmortius'},
    ad: {tank: "Randuin's Omen", mage: "Zhonya's Hourglass", marksman: 'Guardian Angel', lethal: 'Guardian Angel', fighter: "Death's Dance"},
    lock: {marksman: 'Mercurial Scimitar', fighter: 'Mercurial Scimitar', lethal: 'Edge of Night', mage: "Banshee's Veil", ench: "Mikael's Blessing"},
    shield: {mage: "Oceanid's Trident", marksman: "Serpent's Fang", lethal: "Serpent's Fang", fighter: "Serpent's Fang"},
    front: {mage: 'Void Staff', marksman: "Lord Dominik's Regard", lethal: "Serylda's Grudge", fighter: 'Black Cleaver'},
  }).map(([why, x]) => [why, x[kind]]));
}
/** Món đáp ứng một tình huống giả định, dù trong trận chưa ai gây ra. */
export const cureFor = (data, type, why) => { const n = cures(type)[why]; return data.items[n] ? n : null; };
/** Những lý do phải đổi trang bị vì `enemies`, và món đáp ứng từng lý do với kiểu trang bị này. */
function needs(data, type, enemies) {
  const by = (...tags) => enemies.filter(n => tags.some(t => data.champions[n].tags.includes(t))), dealers = dmg => enemies.filter(n => data.champions[n].dmg === dmg && damageShare(data, n) === 1), item = cures(type);
  const rules = [
    [by('heal', 'bigHeal'), item.heal, l => `${l} hồi máu nhiều`],
    [dealers('ap'), item.ap, l => `Chịu nhiều sát thương phép từ ${l}`],
    [dealers('ad'), item.ad, l => `Chịu nhiều sát thương vật lý từ ${l}`],
    [by('engage', 'pick').filter(n => data.champions[n].tags.includes('cc')), item.lock, l => `Thường xuyên bị ${l} khống chế`],
    [by('shield'), item.shield, l => `Lá chắn của ${l} cản nhiều sát thương`],
    [by('front'), item.front, l => `Không hạ được ${l}`],
  ];
  return rules.map(([who, item, when]) => ({item, who, when: when(join(who.slice(0, 2)))})).filter(r => r.who.length && data.items[r.item]);
}
/** Vị trí của món nên nhường chỗ cho `item`: món cùng nhóm, không có thì món cuối chưa gắn với lý do nào. `free`: vị trí được phép bỏ. Không có chỗ thì -1. */
export function roomFor(data, items, item, free = () => true) {
  const group = n => data.items[n].group, can = k => !data.items[items[k].name].boots && group(items[k].name) !== 'quest' && free(k), same = group(item) ? items.findIndex(i => group(i.name) === group(item)) : -1;
  if (same >= 0) return can(same) ? same : -1;
  const spots = items.map((_, k) => k).filter(can);
  return spots.filter(k => !items[k].note).at(-1) ?? spots.at(-1) ?? -1;
}
/** Món nên đổi khi gặp đúng tình huống đó trong trận: vì ai, mua gì, bỏ gì. */
function swapsFor(data, type, items, enemies) {
  const out = [];
  for (const {item, when} of needs(data, type, enemies)) {
    if (items.some(i => i.name === item) || out.some(s => s.item === item)) continue;
    const at = roomFor(data, items, item);
    if (at >= 0) out.push({item, out: items[at].name, when: `${when}.`});
  }
  return out.slice(0, 4);
}

const lockedOf = (data, draft, items) => draft.lane === 'support' && data.items[items[0].name].group === 'quest' ? 1 : 0;

/** Trang bị chống chịu hợp với nguồn sát thương của địch, món cần nhất đứng trước. */
function guards(foe) {
  const ap = ['Force of Nature', 'Kaenic Rookern'], ad = [foe.attacks.length > 1 ? "Randuin's Omen" : "Dead Man's Plate", foe.heal.length + foe.bigHeal.length > 1 ? 'Thornmail' : 'Frozen Heart'], both = "Amaranth's Twinguard";
  return foe.heavy === 'ap' ? [...ap, both] : foe.heavy === 'ad' ? [...ad, both] : [ad[0], ap[0], both];
}
// Món quá đắt hoặc chỉ có ích khi đang mạnh: thua thế thì bỏ trước.
const GREEDY = ['Bloodthirster', 'Heartsteel', 'Spear of Shojin', 'Sundered Sky', 'The Collector', 'Navori Quickblades', "Runaan's Hurricane", "Rabadon's Deathcap", 'Infinity Orb', 'Nashor\'s Tooth', "Staff of Flowing Water", 'Dawnshroud'];
/** Khi thắng thế và khi thua thế thì mua gì ngay sau món đầu, theo kiểu lên đồ và đội địch. */
function stateItems(data, draft, type, foe, side) {
  const {me} = draft, is = t => data.champions[me].tags.includes(t), ap = foe.heavy === 'ap', win = side === 'ahead', sturdy = is('front') || is('engage');
  const cloth = ap ? "Banshee's Veil" : "Zhonya's Hourglass";
  if (type === 'tank') return win ? ['Heartsteel', data.champions[me].dmg === 'ap' ? "Liandry's Torment" : 'Titanic Hydra'] : ['Locket of the Iron Solari', carryOf(data, draft.allies) ? "Knight's Vow" : guards(foe)[0]];
  if (type === 'tsup' || type === 'tpeel') return win ? ["Zeke's Convergence", 'Abyssal Mask'] : ['Locket of the Iron Solari', guards(foe)[0]];
  if (type === 'ench') return win ? ['Imperial Mandate'] : ['Redemption', foe.locks.length > 1 ? "Mikael's Blessing" : 'Locket of the Iron Solari'];
  if (MELEE_AD.includes(type)) return win ? is('split') ? ['Hullbreaker', 'Black Cleaver'] : ['Black Cleaver', 'Sundered Sky'] : sturdy ? guards(foe) : [ap ? 'Maw of Malmortius' : "Death's Dance", 'Guardian Angel'];
  if (type === 'critm') return win ? ['Bloodthirster', 'Phantom Dancer'] : [ap ? 'Maw of Malmortius' : "Death's Dance", 'Guardian Angel'];
  if (type === 'onh') return win ? ['Kraken Slayer', is('ranged') ? "Runaan's Hurricane" : 'Phantom Dancer'] : [ap ? "Wit's End" : "Death's Dance", 'Guardian Angel'];
  if (MARKSMAN.includes(type)) return win ? foe.front.length > 1 ? ['Bloodthirster'] : ['The Collector', 'Bloodthirster'] : [ap ? 'Maw of Malmortius' : 'Immortal Shieldbow', 'Guardian Angel'];
  if (LETHAL.includes(type)) return win ? ['Duskblade of Draktharr', 'The Collector'] : ['Edge of Night', ap ? 'Maw of Malmortius' : 'Guardian Angel'];
  if (type === 'apf') return win ? ["Rabadon's Deathcap", 'Void Staff'] : [ap && sturdy ? 'Force of Nature' : cloth, "Rylai's Crystal Scepter"];
  return win ? ["Rabadon's Deathcap", type === 'mdps' || type === 'msup' ? 'Horizon Focus' : 'Stormsurge'] : [cloth, 'Cryptbloom'];
}
function stateWhy(data, draft, type, side) {
  const {me} = draft, is = t => data.champions[me].tags.includes(t), prey = softTarget(data, draft.enemies) ?? 'chủ lực địch', carry = carryOf(data, draft.allies) ?? 'chủ lực', cc = join(mainLocks(data, me));
  const tanky = [...TANK, 'ench'].includes(type), sturdy = is('front') || is('engage');
  if (side === 'ahead') return tanky ? type === 'ench' ? `Tăng thêm sức mạnh cho ${carry} để ép mục tiêu lớn.` : type === 'tank' ? `Đã đủ chống chịu: thêm sát thương để ép ${prey} và giao tranh liên tục.` : `Tăng sát thương cho cả đội để ép ${prey} liên tục.` : `Thêm sát thương để hạ gục ${prey} trước khi địch có đủ trang bị phòng thủ.`;
  if (tanky) return `Ưu tiên trang bị bảo vệ ${carry}, không cố gây sát thương.`;
  if (MELEE_AD.includes(type) && sturdy) return `Chuyển sang đỡ đòn từ trang bị thứ hai${cc ? `, đóng góp bằng ${cc} thay vì sát thương` : ''}.`;
  const names = Object.values(draft.enemies), tagged = (n, ...l) => l.every(t => data.champions[n].tags.includes(t)), killer = names.find(n => tagged(n, 'dive', 'burst')) ?? names.find(n => tagged(n, 'dive')) ?? names.find(n => tagged(n, 'burst'));
  return `Mua trang bị sống sót trước để không bị ${killer ? `${killer} ` : ''}hạ gục ngay, bổ sung sát thương sau.`;
}

/** Giữ món đầu, ngọc và phép như bộ theo trận; từ món thứ hai đổi theo thế trận. */
function byState(data, draft, parts, side) {
  const {type} = parts, foe = readTeam(data, Object.values(draft.enemies)), items = parts.items.map(i => ({...i})), keep = lockedOf(data, draft, items), group = n => data.items[n].group, gives = n => data.items[n].gives;
  const guard = n => gives(n).includes('armor') || gives(n).includes('mr'), pure = n => guard(n) && !gives(n).includes('ad') && !gives(n).includes('ap'), byLab = side === 'behind' ? sturdyItems(data, draft, [...new Set([...parts.base.items, ...parts.base.pool ?? []])])?.slice(0, 2) : null, wants = (byLab ?? stateItems(data, draft, type, foe, side)).filter(n => data.items[n] && n !== items[keep].name && !(group(n) && group(n) === group(items[keep].name)));
  const best = t => Object.values(draft.enemies).find(n => data.champions[n].dmg === t && damageShare(data, n) === 1);
  const ward = carryOf(data, draft.allies), reason = n => { if (ward && side === 'behind' && ["Knight's Vow", 'Locket of the Iron Solari', "Mikael's Blessing"].includes(n)) return `bảo vệ ${ward}`; const who = gives(n).includes('mr') && !gives(n).includes('armor') ? best('ap') : gives(n).includes('armor') && !gives(n).includes('mr') ? best('ad') : null; return side === 'behind' && who ? `chống ${who}` : null; };
  wants.forEach((name, k) => {
    const to = keep + (side === 'ahead' ? 2 : 1) + k, has = items.findIndex(i => i.name === name), clash = items.findIndex(i => group(name) && group(i.name) === group(name));
    let out = has >= 0 ? has : clash;
    if (out < 0) {
      const free = items.map((i, at) => ({...i, at})).filter(i => i.at >= to && !wants.includes(i.name)), pick = f => free.filter(f).at(-1)?.at;
      out = (side === 'ahead' ? pick(i => pure(i.name) && !i.note) ?? pick(i => guard(i.name) && !i.note) ?? (type === 'ench' ? pick(i => i.name === 'Redemption') : foe.front.length < 2 ? pick(i => /Pen$/.test(group(i.name) ?? '')) : undefined) ?? pick(i => !i.note) : GREEDY.map(g => free.find(i => i.name === g && !i.note)?.at).find(x => x !== undefined) ?? pick(i => !guard(i.name) && !i.note) ?? pick(i => !i.note)) ?? items.length - 1;
    }
    const [old] = items.splice(out, 1);
    items.splice(Math.min(to, items.length), 0, {name, note: old.name === name && old.note || reason(name)});
  });
  return {...parts, items, why: stateWhy(data, draft, type, side), swap: null};
}

/** Hai ngọc cùng hàng: Ngọn Gió Thứ Hai hồi máu khi bị cấu rỉa, Giáp Cốt giảm sát thương khi bị dồn chiêu. Chỉ xét đối thủ cùng đường. */
function guardFor(data, draft, runes) {
  if (draft.lane === 'jungle') return null;
  const across = Object.entries(draft.enemies).filter(([l]) => facing(l, draft.lane)).map(([, n]) => n), by = (...tags) => across.filter(n => tags.some(t => data.champions[n].tags.includes(t)));
  const poke = by('poke'), rush = by('burst', 'dive', 'engage', 'pick'), burst = by('burst');
  if (runes.includes('Bone Plating') && poke.length && !rush.length) return {out: 'Bone Plating', rune: 'Second Wind', why: `${join(poke)} cấu rỉa nhiều`};
  if (runes.includes('Second Wind') && burst.length && !poke.length) return {out: 'Second Wind', rune: 'Bone Plating', why: `${join(burst)} dồn sát thương nhanh`};
  return null;
}

/** `mode`: 'match' đổi theo trận, 'ahead' và 'behind' là khi thắng thế và khi thua thế, 'base' là bộ gốc, 'alt' là kiểu lên đồ khác của tướng này. */
export function makeBuild(data, draft, mode = 'match') {
  if (mode === 'ahead' || mode === 'behind') return finish(data, draft, byState(data, draft, matched(data, draft), mode));
  if (mode === 'match') return finish(data, draft, matched(data, draft));
  const {base, why} = pickBase(data, draft), b = mode === 'alt' && base.alt ? {...base, ...base.alt} : base;
  return finish(data, draft, {type: b.type, items: b.items.map(name => ({name, note: null})), boots: {name: b.boots, note: null}, runes: b.runes, spells: b.spells, notes: {}, base, why: why ?? (b === base ? base.note ?? null : b.why ?? null), swap: null, changes: 0});
}

/** Các phần của bộ đồ sau khi đổi theo đội địch. */
function matched(data, draft) {
  const enemies = Object.values(draft.enemies), foe = readTeam(data, enemies);
  const {base, why: borrowed} = pickBase(data, draft);
  const useAlt = variant(data, draft, base, foe);
  const b = useAlt ? {...base, ...base.alt} : base;
  const runes = [...b.runes], notes = {}, guard = guardFor(data, draft, runes);
  if (guard) { runes[runes.indexOf(guard.out)] = guard.rune; notes[guard.rune] = guard.why; }
  const byLab = gearLines(data, draft, {...b, runes});
  if (byLab) return {type: b.type, ...byLab, notes: {...notes, ...byLab.notes}, base: {...base, skill: b.skill}, why: borrowed ?? base.note ?? null, swap: null, useAlt};

  const tags = data.champions[draft.me].tags, melee = MELEE_AD.includes(b.type) || b.type === 'critm' || !tags.includes('projectile') && !tags.includes('immobile');
  const items = b.items.map(name => ({name, note: null})), group = n => data.items[n].group;
  let boots = {name: b.boots, note: null}, changes = 0, shift = null;
  const locked = lockedOf(data, draft, items), most = b.type === 'tank' && foe.heavy ? MAX_TANK : MAX_CHANGES;

  /** Đưa món `name` vào bộ, ưu tiên bỏ các món trong `outs`. Hai món đầu là món chính nên giữ. */
  const put = (name, note, outs = []) => {
    if (!data.items[name]) return;
    const have = items.find(i => i.name === name);
    if (have) { have.note ??= note; return early(name, note); }
    if (changes >= most) return;
    const clash = items.findIndex(i => group(name) && group(i.name) === group(name));
    const free = i => i > locked + 1 && !items[i].note;
    let out = clash;
    if (out < 0) out = outs.map(o => items.findIndex(i => i.name === o)).find(i => i >= 0 && free(i)) ?? -1;
    if (out < 0) out = [4, 3, 2].find(free) ?? -1;
    if (out < 0 || out <= locked || items[out].note) return;
    items[out] = {name, note};
    changes++;
    early(name);
  };
  /** Mua món này ngay sau hai món chính. */
  const early = (name, note) => {
    const at = items.findIndex(i => i.name === name), to = most === MAX_TANK && data.items[items[1].name].gives.length && !items[1].note ? 1 : Math.max(2, locked + 2);
    if (at < 0) return;
    if (note) items[at].note ??= note;
    if (at > to) items.splice(to, 0, items.splice(at, 1)[0]);
  };
  const shoes = (name, note) => {
    if (boots.name === name) { boots.note = note; return; }
    if (changes >= most || !data.items[name]) return;
    boots = {name, note};
    changes++;
  };

  const AP = 'địch thiên về phép', AD = 'địch thiên về vật lý', CC = 'địch nhiều khống chế', HEAL = 'địch hồi máu nhiều', TANKY = 'địch nhiều tướng đỡ đòn', DIVE = 'địch nhiều tướng áp sát', SHIELD = 'địch nhiều lá chắn';
  const healers = foe.heal.length + foe.bigHeal.length > 2, locks = foe.locks.length > 2, t = b.type;

  if (TANK.includes(t) || MELEE_AD.includes(t) || t === 'critm' || t === 'apf' || t === 'onh' && melee) {
    if (foe.heavy === 'ap') shoes("Mercury's Treads", AP);
    else if (locks && (foe.heavy !== 'ad' || !TANK.includes(t))) shoes("Mercury's Treads", CC);
    else if (foe.heavy === 'ad' && t !== 'critm') shoes('Plated Steelcaps', AD);
  }
  if (t === 'tank') {
    if (healers && foe.heavy !== 'ap') put('Thornmail', HEAL, ["Randuin's Omen", 'Frozen Heart']);
    if (foe.heavy === 'ap') {
      // Món đầu chỉ cho giáp thì gần như vô ích trước đội phép: đổi sang món dọn lính có kháng phép.
      const flat = i => data.items[i.name].gives.includes('armor') && !data.items[i.name].gives.includes('mr');
      if (data.items['Hollow Radiance'] && flat(items[0]) && ['Sunfire Aegis', 'Thornmail'].includes(items[0].name)) {
        const twin = items.findIndex(i => i.name === 'Sunfire Aegis');
        if (twin > 0) items[twin] = items[0];
        items[0] = {name: 'Hollow Radiance', note: AP};
        changes++;
      }
      put('Force of Nature', AP, ["Randuin's Omen", 'Frozen Heart', 'Thornmail', "Dead Man's Plate"]);
      put('Kaenic Rookern', AP, ["Randuin's Omen", 'Frozen Heart', 'Thornmail', "Amaranth's Twinguard"]);
      // Chỉ giữ một món giáp, đúng loại chống được người gây sát thương vật lý còn lại.
      const killer = enemies.find(n => data.champions[n].dmg === 'ad' && damageShare(data, n) === 1), plate = items.find(i => flat(i)), right = foe.heal.length + foe.bigHeal.length ? 'Thornmail' : foe.attacks.includes(killer) ? "Randuin's Omen" : "Dead Man's Plate";
      if (killer && plate) { if (data.items[right] && !items.some(i => i.name === right)) { plate.name = right; changes++; } plate.note = `chống ${killer}`; }
      if (items[0].note) for (const i of [...items, boots]) if (i.note === AP) i.note = 'chống phép';
      if (items[0].note) shift = `Kháng phép ngay từ trang bị đầu tiên${killer && plate ? `, giữ một trang bị giáp để chống ${killer}` : ''}.`;
    }
    if (foe.heavy === 'ad') put(foe.attacks.length > 1 ? "Randuin's Omen" : "Dead Man's Plate", AD, ['Force of Nature', 'Kaenic Rookern']);
  } else if (t === 'tsup' || t === 'tpeel') {
    if (healers) put('Thornmail', HEAL);
    else if (foe.heavy === 'ap') put('Force of Nature', AP);
    else if (foe.heavy === 'ad') put(foe.attacks.length > 1 ? 'Frozen Heart' : "Dead Man's Plate", AD);
  } else if (t === 'ench') {
    const carry = draft.allies.dragon;
    if (carry) {
      const hits = data.champions[carry].tags.includes('attacks'), [first, later] = hits ? ['Ardent Censer', 'Staff of Flowing Water'] : ['Staff of Flowing Water', 'Ardent Censer'];
      const a = items.findIndex(i => i.name === first), z = items.findIndex(i => i.name === later);
      if (a > z && z >= 0) [items[a], items[z]] = [items[z], items[a]];
      const at = items.find(i => i.name === first);
      if (at) at.note = `phù hợp với ${carry}`;
    }
    if (locks && draft.allies.dragon) put("Mikael's Blessing", `giải khống chế cho ${draft.allies.dragon}`);
    else if (foe.dive.length > 1) put('Locket of the Iron Solari', DIVE);
  } else if (MAGE.includes(t)) {
    if (foe.tanky && t === 'mburst') put("Liandry's Torment", TANKY, ['Infinity Orb']);
    if (foe.tanky) early('Void Staff', TANKY);
    if (foe.heavy === 'ap') put("Banshee's Veil", AP, ["Zhonya's Hourglass"]);
    else if (foe.heavy === 'ad') early("Zhonya's Hourglass", AD);
    else if (foe.dive.length > 1) early("Zhonya's Hourglass", DIVE);
  } else if (t === 'apf') {
    if (foe.heavy === 'ap') put(tags.includes('front') ? 'Force of Nature' : "Banshee's Veil", AP, ["Zhonya's Hourglass"]);
    else if (foe.heavy === 'ad') put("Zhonya's Hourglass", AD);
  } else if (LETHAL.includes(t)) {
    if (healers) put('Chempunk Chainsword', HEAL, ['Guardian Angel', 'Edge of Night']);
    if (foe.shield.length > 1 && t !== 'senna') put("Serpent's Fang", SHIELD, ['Edge of Night', 'The Collector']);
    if (foe.tanky) early(items.find(i => group(i.name) === 'armorPen')?.name, TANKY);
    if (foe.heavy === 'ap') put('Maw of Malmortius', AP, ['Guardian Angel']);
  } else if (MELEE_AD.includes(t)) {
    if (healers) put('Chempunk Chainsword', HEAL, ['Guardian Angel', 'Sundered Sky', "Amaranth's Twinguard"]);
    if (foe.heavy === 'ap') put(t === 'jug' ? 'Force of Nature' : 'Maw of Malmortius', AP, ["Dead Man's Plate", "Death's Dance"]);
    if (foe.heavy === 'ad') put("Death's Dance", AD);
    if (foe.tanky && !tags.includes('antitank')) put('Black Cleaver', TANKY, ['Guardian Angel', 'Sundered Sky']);
  } else if (MARKSMAN.includes(t)) {
    if (healers) put('Mortal Reminder', HEAL);
    if (foe.tanky) early(items.find(i => group(i.name) === 'armorPen')?.name, TANKY);
    if (locks && draft.lane !== 'dragon' && (melee || tags.includes('immobile'))) put('Mercurial Scimitar', CC, ['Guardian Angel', 'Terminus', 'Bloodthirster']);
    else if (foe.heavy === 'ap') t === 'onh' ? put("Wit's End", AP) : put('Maw of Malmortius', AP, ['Guardian Angel', "Death's Dance"]);
    else if (foe.heavy === 'ad' && t === 'onh') put("Death's Dance", AD, ["Wit's End"]);
  }

  const vn = n => data.items[n].vn, last = items.findLast(i => !i.note)?.name;
  const canPut = n => last && data.items[n] && !items.some(i => i.name === n || i.name !== last && group(n) && group(i.name) === group(n));
  let swap = null;
  if ([...MAGE, 'apf', 'ench'].includes(t) && foe.bigHeal.length && canPut('Morellonomicon')) swap = `${foe.bigHeal[0]} hồi máu nhiều: ${vn('Morellonomicon')} thay ${vn(last)}.`;
  if (MAGE.includes(t) && foe.shield.length > 1 && foe.shield.length >= foe.bigHeal.length && canPut("Oceanid's Trident")) swap = `Địch nhiều lá chắn: ${vn("Oceanid's Trident")} thay ${vn(last)}.`;
  if (!swap && !healers && foe.bigHeal.length && [...MARKSMAN, ...MELEE_AD, ...LETHAL].includes(t)) {
    const cut = MARKSMAN.includes(t) ? 'Mortal Reminder' : 'Chempunk Chainsword', out = items.find(i => data.items[cut]?.group && group(i.name) === group(cut))?.name ?? last;
    if (out && data.items[cut] && !items.some(i => i.name === cut)) swap = `${foe.bigHeal[0]} hồi máu nhiều: ${vn(cut)} thay ${vn(out)}.`;
  }

  const spells = [...b.spells];
  // Tướng bảo vệ xạ thủ trước nhiều người lao vào thì Kiệt Sức có ích hơn Thiêu Đốt; xạ thủ dễ bị giữ chân thì Thanh Tẩy có ích hơn Lá Chắn.
  if (draft.lane === 'support' && spells[1] === 'Ignite' && foe.dive.length > 1 && TANK.includes(t)) { spells[1] = 'Exhaust'; notes.Exhaust = `${join(foe.dive.slice(0, 2))} chuyên áp sát`; }
  if (draft.lane === 'dragon' && spells[1] === 'Barrier' && locks && (melee || tags.includes('immobile'))) { spells[1] = 'Cleanse'; notes.Cleanse = `${join(foe.locks.slice(0, 3))} có khống chế mạnh`; }

  return {type: t, items, boots, runes, spells, notes, base: {...base, skill: b.skill}, why: borrowed ?? shift ?? (useAlt ? b.why : base.note ?? null), swap, changes, useAlt};
}

function finish(data, draft, {type, items, boots, runes, spells, notes, base, why, swap, changes, useAlt = false}) {
  const order = items.slice(), {skill} = base;
  order.splice(1, 0, boots);
  return {type, start: startItem(type, draft.lane), items: order, runes, spells, notes, skill: skill.join(''), levels: [...(base.open ?? skill.join('')), skill[0], 'R'], why, swap, swaps: swapsFor(data, type, order, Object.values(draft.enemies)), changes, hasAlt: Boolean(base.alt), useAlt, own: Boolean(base.own)};
}

/** Các món mua sau món đầu, không tính giày và món nhiệm vụ; món đầu trận nào cũng giữ. */
const later = (data, draft, side) => { const [first, ...rest] = makeBuild(data, draft, side).items.map(i => i.name).filter(n => !data.items[n].boots && data.items[n].group !== 'quest'); return {first, rest}; };
/** Hai món mua ngay sau món đầu khi thắng thế hoặc thua thế. */
export const nextBuys = (data, draft, side) => later(data, draft, side).rest.slice(0, 2);
/** Một tướng địch vượt trội thì món nào đáp ứng đúng tướng đó, trừ món đụng với món đầu vì món đầu trận nào cũng giữ. */
export function answerTo(data, draft, foe) {
  const {type} = makeBuild(data, draft), firsts = ['behind', 'ahead'].map(side => later(data, draft, side).first), clash = (a, b) => a === b || Boolean(data.items[a].group && data.items[a].group === data.items[b].group);
  const need = needs(data, type, [foe]).find(r => !firsts.some(n => clash(r.item, n))) ?? null;
  return {item: need?.item ?? null, why: need ? `${need.when}.` : null};
}
