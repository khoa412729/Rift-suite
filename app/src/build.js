// Lên đồ, ngọc, phép cho trận này: lấy bộ gốc rồi đổi tối đa ba món theo đội địch, món nào đổi cũng ghi vì sao.
import {damageOf, damageShare, lanesOf, facing, join} from './base.js';

const MAX_CHANGES = 3;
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
  const quest = n => data.items[n].group === 'quest', main = items.filter(n => !quest(n));
  if (lane === 'support') return [TANK.includes(type) || MELEE_AD.includes(type) ? 'Bulwark of the Mountain' : 'Black Mist Scythe', ...main].slice(0, 5);
  return main.length < 5 ? [...main, STAND_IN[type]] : main;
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
/** Món nên đổi khi gặp đúng tình huống đó trong trận: vì ai, mua gì, bỏ gì. */
function swapsFor(data, type, items, enemies) {
  const kind = TANK.includes(type) ? 'tank' : type === 'ench' ? 'ench' : [...MAGE, 'apf'].includes(type) ? 'mage' : MARKSMAN.includes(type) ? 'marksman' : LETHAL.includes(type) ? 'lethal' : 'fighter';
  const by = (...tags) => enemies.filter(n => tags.some(t => data.champions[n].tags.includes(t))), dealers = dmg => enemies.filter(n => data.champions[n].dmg === dmg && damageShare(data, n) === 1);
  const rules = [
    [by('heal', 'bigHeal'), {tank: CUT.tank, mage: CUT.mage, ench: CUT.mage, marksman: CUT.marksman, lethal: CUT.other, fighter: CUT.other}, l => `${l} hồi máu nhiều`],
    [dealers('ap'), {tank: 'Force of Nature', mage: "Banshee's Veil", marksman: type === 'onh' ? "Wit's End" : 'Maw of Malmortius', lethal: 'Maw of Malmortius', fighter: 'Maw of Malmortius'}, l => `Chịu nhiều sát thương phép từ ${l}`],
    [dealers('ad'), {tank: "Randuin's Omen", mage: "Zhonya's Hourglass", marksman: 'Guardian Angel', lethal: 'Guardian Angel', fighter: "Death's Dance"}, l => `Chịu nhiều sát thương vật lý từ ${l}`],
    [by('engage', 'pick').filter(n => data.champions[n].tags.includes('cc')), {marksman: 'Mercurial Scimitar', fighter: 'Mercurial Scimitar', lethal: 'Edge of Night', mage: "Banshee's Veil", ench: "Mikael's Blessing"}, l => `Thường xuyên bị ${l} khống chế`],
    [by('shield'), {mage: "Oceanid's Trident", marksman: "Serpent's Fang", lethal: "Serpent's Fang", fighter: "Serpent's Fang"}, l => `Lá chắn của ${l} cản nhiều sát thương`],
    [by('front'), {mage: 'Void Staff', marksman: "Lord Dominik's Regard", lethal: "Serylda's Grudge", fighter: 'Black Cleaver'}, l => `Không hạ được ${l}`],
  ];
  const have = items.map(i => i.name), group = n => data.items[n].group, out = [];
  for (const [who, wants, when] of rules) {
    const item = wants[kind];
    if (!who.length || !item || !data.items[item] || have.includes(item) || out.some(s => s.item === item)) continue;
    const old = items.find(i => group(item) && group(i.name) === group(item)) ?? items.filter(i => !data.items[i.name].boots && group(i.name) !== 'quest').findLast(i => !i.note) ?? items.at(-1);
    if (group(old.name) === 'quest') continue;
    out.push({item, out: old.name, when: `${when(join(who.slice(0, 2)))}.`});
  }
  return out.slice(0, 4);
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

/** `mode`: 'match' đổi theo trận, 'base' là bộ gốc, 'alt' là kiểu lên đồ khác của tướng này. */
export function makeBuild(data, draft, mode = 'match') {
  if (mode !== 'match') {
    const {base, why} = pickBase(data, draft), b = mode === 'alt' && base.alt ? {...base, ...base.alt} : base;
    return finish(data, draft, {type: b.type, items: b.items.map(name => ({name, note: null})), boots: {name: b.boots, note: null}, runes: b.runes, spells: b.spells, notes: {}, base, why: why ?? (b === base ? base.note ?? null : b.why ?? null), swap: null, changes: 0});
  }
  const enemies = Object.values(draft.enemies), foe = readTeam(data, enemies);
  const {base, why: borrowed} = pickBase(data, draft);
  const useAlt = variant(data, draft, base, foe);
  const b = useAlt ? {...base, ...base.alt} : base;
  const tags = data.champions[draft.me].tags, melee = MELEE_AD.includes(b.type) || b.type === 'critm' || !tags.includes('projectile') && !tags.includes('immobile');
  const items = b.items.map(name => ({name, note: null})), group = n => data.items[n].group;
  let boots = {name: b.boots, note: null}, changes = 0;
  const locked = draft.lane === 'support' && group(items[0].name) === 'quest' ? 1 : 0;

  /** Đưa món `name` vào bộ, ưu tiên bỏ các món trong `outs`. Hai món đầu là món chính nên giữ. */
  const put = (name, note, outs = []) => {
    const have = items.find(i => i.name === name);
    if (have) { have.note ??= note; return early(name, note); }
    if (changes >= MAX_CHANGES) return;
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
    const at = items.findIndex(i => i.name === name), to = Math.max(2, locked + 2);
    if (at < 0) return;
    if (note) items[at].note ??= note;
    if (at > to) items.splice(to, 0, items.splice(at, 1)[0]);
  };
  const shoes = (name, note) => {
    if (boots.name === name) { boots.note = note; return; }
    if (changes >= MAX_CHANGES) return;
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
      put('Force of Nature', AP, ["Randuin's Omen", 'Frozen Heart', 'Thornmail', "Dead Man's Plate"]);
      put('Kaenic Rookern', AP, ["Randuin's Omen", 'Frozen Heart', 'Thornmail', "Amaranth's Twinguard"]);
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
  const canPut = n => last && !items.some(i => i.name === n || i.name !== last && group(n) && group(i.name) === group(n));
  let swap = null;
  if ([...MAGE, 'apf', 'ench'].includes(t) && foe.bigHeal.length && canPut('Morellonomicon')) swap = `${foe.bigHeal[0]} hồi máu nhiều: ${vn('Morellonomicon')} thay ${vn(last)}.`;
  if (MAGE.includes(t) && foe.shield.length > 1 && foe.shield.length >= foe.bigHeal.length && canPut("Oceanid's Trident")) swap = `Địch nhiều lá chắn: ${vn("Oceanid's Trident")} thay ${vn(last)}.`;
  if (!swap && !healers && foe.bigHeal.length && [...MARKSMAN, ...MELEE_AD, ...LETHAL].includes(t)) {
    const cut = MARKSMAN.includes(t) ? 'Mortal Reminder' : 'Chempunk Chainsword', out = items.find(i => group(cut) && group(i.name) === group(cut))?.name ?? last;
    if (out && !items.some(i => i.name === cut)) swap = `${foe.bigHeal[0]} hồi máu nhiều: ${vn(cut)} thay ${vn(out)}.`;
  }

  const spells = [...b.spells], runes = [...b.runes], notes = {};
  // Tướng bảo vệ xạ thủ trước nhiều người lao vào thì Kiệt Sức có ích hơn Thiêu Đốt; xạ thủ dễ bị giữ chân thì Thanh Tẩy có ích hơn Lá Chắn.
  if (draft.lane === 'support' && spells[1] === 'Ignite' && foe.dive.length > 1 && TANK.includes(t)) { spells[1] = 'Exhaust'; notes.Exhaust = `${join(foe.dive.slice(0, 2))} chuyên áp sát`; }
  if (draft.lane === 'dragon' && spells[1] === 'Barrier' && locks && (melee || tags.includes('immobile'))) { spells[1] = 'Cleanse'; notes.Cleanse = `${join(foe.locks.slice(0, 3))} có khống chế mạnh`; }
  const guard = guardFor(data, draft, runes);
  if (guard) { runes[runes.indexOf(guard.out)] = guard.rune; notes[guard.rune] = guard.why; }

  return finish(data, draft, {type: t, items, boots, runes, spells, notes, base: {...base, skill: b.skill}, why: borrowed ?? (useAlt ? b.why : base.note ?? null), swap, changes, useAlt});
}

function finish(data, draft, {type, items, boots, runes, spells, notes, base, why, swap, changes, useAlt = false}) {
  const order = items.slice(), {skill} = base;
  order.splice(1, 0, boots);
  return {type, start: startItem(type, draft.lane), items: order, runes, spells, notes, skill: skill.join(''), levels: [...(base.open ?? skill.join('')), skill[0], 'R'], why, swap, swaps: swapsFor(data, type, order, Object.values(draft.enemies)), changes, hasAlt: Boolean(base.alt), useAlt, own: Boolean(base.own)};
}
