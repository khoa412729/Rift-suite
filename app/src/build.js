// Lên đồ, ngọc, phép cho trận này: lấy bộ gốc rồi để Lab đổi theo hai đội hình, món nào đổi cũng ghi vì sao.
// Bộ lúc thắng thế, lúc thua thế và món đáp ứng một tướng vượt trội vẫn theo luật ở đây.
import {damageOf, damageShare, lanesOf, facing, join, softTarget, carryOf, starOf} from './base.js';
import {mainLocks} from './lab.js';
import {gearLines, sturdyItems, rideLines, easyTower} from './tell.js';
import {fightLines} from './fight.js';

const MAX_CHANGES = 3, MAX_TANK = 5, FIRST = ['Hollow Radiance'];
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
/** Món đáp ứng một lý do, dù trong trận chưa tướng nào gây ra. */
export const cureFor = (data, type, why) => { const n = cures(type)[why]; return data.items[n] ? n : null; };
/** Những lý do phải đổi trang bị vì `enemies`, và món đáp ứng từng lý do với kiểu trang bị này. */
function needs(data, type, enemies) {
  const by = (...tags) => enemies.filter(n => tags.some(t => data.champions[n].tags.includes(t))), dealers = dmg => enemies.filter(n => data.champions[n].dmg === dmg && damageShare(data, n) === 1), item = cures(type);
  const rules = [
    ['heal', by('heal', 'bigHeal'), item.heal, l => `${l} hồi máu nhiều`],
    ['magic', dealers('ap'), item.ap, l => `Chịu nhiều sát thương phép từ ${l}`],
    ['physical', dealers('ad'), item.ad, l => `Chịu nhiều sát thương vật lý từ ${l}`],
    ['lock', by('engage', 'pick').filter(n => data.champions[n].tags.includes('cc')), item.lock, l => `Thường xuyên bị ${l} khống chế`],
    ['shield', by('shield'), item.shield, l => `Lá chắn của ${l} cản nhiều sát thương`],
    ['tough', by('front'), item.front, l => `Không hạ được ${l}`],
  ];
  return rules.map(([kind, who, item, when]) => ({kind, item, who, when: when(join(who.slice(0, 2)))})).filter(r => r.who.length && data.items[r.item]);
}
/** Vị trí của món nên nhường chỗ cho `item`: món cùng nhóm, không có thì món cuối chưa gắn với lý do nào. Không có chỗ thì -1. */
export function roomFor(data, items, item) {
  const group = n => data.items[n].group, can = k => !data.items[items[k].name].boots && group(items[k].name) !== 'quest', same = group(item) ? items.findIndex(i => group(i.name) === group(item)) : -1;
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
  const list = out.slice(0, 4), late = cureFor(data, type, 'front'), at = late ? roomFor(data, items, late) : -1, pierce = n => ['armorPen', 'magicPen'].includes(data.items[n].group);
  // Đội hình không cho biết địch sẽ mua gì, nên bộ chưa có món xuyên thì luôn kèm một món, kể cả khi đã đủ bốn lý do khác.
  if (enemies.length && at >= 0 && ![...items, ...list.map(x => ({name: x.item}))].some(i => pierce(i.name))) list.push(out.find(x => x.item === late) ?? {item: late, out: items[at].name, when: `Địch mua thêm ${data.items[late].group === 'magicPen' ? 'kháng phép' : 'giáp'}.`});
  return list;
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
/** Người cần trang bị bảo vệ: người được bám nếu tướng này bám vào đồng đội, nếu không thì chủ lực của đội. */
const wardOf = (data, draft) => rideLines(data, draft)?.host ?? starOf(draft) ?? carryOf(data, draft.allies);
function stateWhy(data, draft, type, side) {
  const {me} = draft, is = t => data.champions[me].tags.includes(t), prey = fightLines(data, draft)?.target ?? softTarget(data, draft.enemies) ?? 'chủ lực địch', carry = wardOf(data, draft) ?? 'chủ lực', cc = join(mainLocks(data, me));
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
  const ward = wardOf(data, draft), reason = n => { if (ward && side === 'behind' && ["Knight's Vow", 'Locket of the Iron Solari', "Mikael's Blessing"].includes(n)) return `bảo vệ ${ward}`; const who = gives(n).includes('mr') && !gives(n).includes('armor') ? best('ap') : gives(n).includes('armor') && !gives(n).includes('mr') ? best('ad') : null; return side === 'behind' && who ? `chống ${who}` : null; };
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
  return {...parts, items, why: stateWhy(data, draft, type, side)};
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
  return finish(data, draft, {type: b.type, items: b.items.map(name => ({name, note: null})), boots: {name: b.boots, note: null}, runes: b.runes, spells: b.spells, notes: {}, base, why: why ?? (b === base ? base.note ?? null : b.why ?? null), changes: 0});
}

/** Các phần của bộ đồ sau khi Lab đổi theo hai đội hình. Chưa đủ dữ kiện để tính thì giữ bộ gốc. */
function matched(data, draft) {
  const {base, why: borrowed} = pickBase(data, draft), useAlt = variant(data, draft, base, readTeam(data, Object.values(draft.enemies))), b = useAlt ? {...base, ...base.alt} : base;
  const runes = [...b.runes], notes = {}, guard = guardFor(data, draft, runes), real = l => l.filter(n => data.items[n]);
  if (guard) { runes[runes.indexOf(guard.out)] = guard.rune; notes[guard.rune] = guard.why; }
  // Sức mạnh của tướng đỡ đòn nằm ở chỗ chọn đúng loại giáp, nên đổi được nhiều món hơn, kể cả món đầu.
  const tank = b.type === 'tank', pool = real(b.pool ?? data.pools[b.type] ?? []);
  const plan = gearLines(data, draft, {...b, runes, pool, first: tank ? real(FIRST) : null}, {keep: tank ? 1 : 3, limit: tank ? MAX_TANK : MAX_CHANGES}) ?? {items: b.items.map(name => ({name, note: null})), boots: {name: b.boots, note: null}, runes, spells: [...b.spells], notes: {}, changes: 0};
  // Ngọc phá trụ chỉ đổi cách dùng lợi thế ở đường, không đổi trang bị, nên thay sau khi đã chọn xong trang bị.
  const tower = easyTower(data, draft), spare = tower && !plan.notes['Bone Plating'] ? plan.runes.indexOf('Bone Plating') : -1;
  if (spare >= 0) { plan.runes = plan.runes.map((r, i) => i === spare ? 'Demolish' : r); notes.Demolish = `${tower} khó cản bạn đẩy trụ`; }
  return {type: b.type, ...plan, notes: {...notes, ...plan.notes}, base: {...base, skill: b.skill}, why: borrowed ?? (useAlt ? b.why : base.note ?? null), useAlt};
}

function finish(data, draft, {type, items, boots, runes, spells, notes, base, why, changes, useAlt = false}) {
  const order = items.slice(), {skill} = base;
  order.splice(1, 0, boots);
  return {type, start: startItem(type, draft.lane), items: order, runes, spells, notes, skill: skill.join(''), levels: [...(base.open ?? skill.join('')), skill[0], 'R'], why, swaps: swapsFor(data, type, order, Object.values(draft.enemies)), changes, hasAlt: Boolean(base.alt), useAlt, own: Boolean(base.own)};
}

/** Các món mua sau món đầu, không tính giày và món nhiệm vụ; món đầu trận nào cũng giữ. */
const later = (data, draft, side) => { const [first, ...rest] = makeBuild(data, draft, side).items.map(i => i.name).filter(n => !data.items[n].boots && data.items[n].group !== 'quest'); return {first, rest}; };
/** Hai món mua ngay sau món đầu khi thắng thế hoặc thua thế. */
export const nextBuys = (data, draft, side) => later(data, draft, side).rest.slice(0, 2);
/** Một tướng địch vượt trội thì món nào đáp ứng đúng tướng đó, trừ món đụng với món đầu vì món đầu trận nào cũng giữ. */
export function answerTo(data, draft, foe) {
  const {type} = makeBuild(data, draft), firsts = ['behind', 'ahead'].map(side => later(data, draft, side).first), clash = (a, b) => a === b || Boolean(data.items[a].group && data.items[a].group === data.items[b].group);
  const need = needs(data, type, [foe]).find(r => !firsts.some(n => clash(r.item, n))) ?? null;
  return {item: need?.item ?? null, kind: need?.kind ?? null, why: need ? `${need.when}.` : null};
}
