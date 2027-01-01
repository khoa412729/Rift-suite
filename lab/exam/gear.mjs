// Đề trang bị cho mọi kiểu tướng: gặp một đội lệch hẳn về một phía thì bộ trang bị phải có món nào. Viết theo kiến thức phổ thông, trước khi sửa Lab.
// Chấm: node lab/exam/gear.mjs. Mỗi kiểu lên đồ một dòng; cột nào trống là tình huống đó không có đáp án chung cho kiểu này.
import {fileURLToPath} from 'node:url';
import {loadData} from '../../app/build.mjs';
import {makeBuild} from '../../app/src/build.js';

const data = loadData(), LANES = ['baron', 'jungle', 'mid', 'dragon', 'support'], five = (...l) => Object.fromEntries(LANES.map((x, i) => [x, l[i]]));
/** Mỗi ô có người thứ hai để thay khi chính tướng đang xét nằm trong đội địch. */
const FOES = {
  magic: five(['Rumble', 'Kennen'], ['Amumu', 'Evelynn'], ['Syndra', 'Annie'], ['Ziggs', 'Seraphine'], ['Zyra', 'Brand']),
  physical: five(['Tryndamere', 'Riven'], ["Kha'Zix", 'Rengar'], ['Zed', 'Yasuo'], ['Draven', 'Caitlyn'], ['Pyke', 'Pantheon']),
  healing: five(['Aatrox', 'Dr. Mundo'], ['Warwick', 'Olaf'], ['Vladimir', 'Swain'], ['Samira', 'Xayah'], ['Soraka', 'Sona']),
  tanks: five(['Ornn', 'Dr. Mundo'], ['Sion', 'Rammus'], ['Galio', 'Malphite'], ["Cho'Gath", 'Maokai'], ['Braum', 'Leona']),
  control: five(['Malphite', 'Maokai'], ['Rammus', 'Amumu'], ['Lissandra', 'Annie'], ['Ashe', 'Varus'], ['Leona', 'Nautilus']),
  shields: five(['Sett', 'Shen'], ['Jarvan IV', 'Volibear'], ['Orianna', 'Karma'], ['Sivir', 'Nilah'], ['Lulu', 'Janna']),
  divers: five(['Camille', 'Irelia'], ["Kha'Zix", 'Rengar'], ['Zed', 'Fizz'], ['Samira', 'Lucian'], ['Pyke', 'Pantheon']),
  calm: five(['Teemo', 'Gnar'], ["Kha'Zix", 'Graves'], ['Lux', 'Ziggs'], ['Ezreal', 'Caitlyn'], ['Janna', 'Milio']),
  mixed: five(['Rumble', 'Kennen'], ["Kha'Zix", 'Rengar'], ['Syndra', 'Annie'], ['Ezreal', 'Lucian'], ['Zyra', 'Brand']),
};
// Ornn và Malphite có thể cùng nằm ở đội địch nên đường Baron cần người thứ ba.
const MATES = five(['Ornn', 'Malphite', 'Garen'], ['Vi', 'Lee Sin'], ['Orianna', 'Ahri'], ['Jinx', 'Caitlyn'], ['Lulu', 'Nami']);
export const KINDS = {
  tank: ['tank'], guard: ['tsup', 'tpeel'], fighter: ['fig', 'jug', 'due', 'critm'], marksman: ['crit', 'critaa', 'onh', 'sad'], lethal: ['ada', 'adsup', 'senna'], mage: ['mburst', 'mdps', 'apa', 'msup', 'mvlad'], apf: ['apf'], ench: ['ench'],
};
export const kindOf = type => Object.keys(KINDS).find(k => KINDS[k].includes(type));

const CUT = ['Thornmail', 'Morellonomicon', 'Mortal Reminder', 'Chempunk Chainsword'], PIERCE = ["Lord Dominik's Regard", 'Mortal Reminder', 'Terminus', "Serylda's Grudge", 'Void Staff', 'Cryptbloom', "Bloodletter's Curse"], SHRED = [...PIERCE, 'Black Cleaver', 'Blade of the Ruined King', 'Divine Sunderer', "Liandry's Torment"];
const gives = (n, w) => data.items[n].gives.includes(w), mr = n => gives(n, 'mr') && !gives(n, 'armor'), plate = n => gives(n, 'armor') && !gives(n, 'mr');
const any = (o, l, first = 9) => o.items.slice(0, first).some(n => l.includes(n)), count = (o, f) => o.items.filter(f).length, treads = o => o.boots === "Mercury's Treads", caps = o => o.boots === 'Plated Steelcaps';
/** Bộ phải có gì. `o.items` không tính giày và món nhiệm vụ của đường hỗ trợ; `base` là bộ thường dùng. */
export const WANT = {
  magic: {tank: o => count(o, n => gives(n, 'mr')) > 2 && count(o, plate) < 2 && treads(o), guard: o => count(o, mr) > 0 && treads(o), fighter: o => count(o, mr) > 0 && treads(o), marksman: o => count(o, mr) > 0, lethal: o => count(o, mr) > 0, mage: o => any(o, ["Banshee's Veil"]), apf: o => count(o, mr) > 0},
  physical: {
    tank: o => count(o, n => gives(n, 'armor')) > 2 && !count(o, mr) && caps(o), guard: o => !count(o, mr) && caps(o), fighter: o => count(o, plate) > 0 && !count(o, mr) && (o.type === 'critm' || caps(o)),
    marksman: o => (count(o, plate) > 0 || any(o, ['Immortal Shieldbow'])) && (o.type === 'onh' || !count(o, mr)), lethal: o => count(o, plate) > 0 && !count(o, mr), mage: o => any(o, ["Zhonya's Hourglass"], 3), apf: o => count(o, plate) > 0 && !count(o, mr),
  },
  healing: Object.fromEntries(Object.keys(KINDS).map(k => [k, o => any(o, CUT)])),
  tanks: {fighter: o => any(o, SHRED), marksman: o => any(o, PIERCE, 3), lethal: o => any(o, PIERCE, 3), mage: o => any(o, PIERCE, 3), apf: o => any(o, SHRED)},
  control: {tank: treads, guard: treads, fighter: treads, apf: treads, marksman: o => any(o, ['Mercurial Scimitar']) || o.spells.includes('Cleanse') || treads(o), lethal: o => any(o, ['Edge of Night', 'Mercurial Scimitar']) || treads(o), mage: o => any(o, ["Banshee's Veil"]) || treads(o), ench: o => any(o, ["Mikael's Blessing"])},
  shields: {lethal: o => any(o, ["Serpent's Fang"]), mage: o => any(o, ["Oceanid's Trident"])},
  divers: {mage: o => any(o, ["Zhonya's Hourglass"], 3), ench: o => any(o, ['Locket of the Iron Solari', "Mikael's Blessing"])},
  calm: Object.fromEntries(Object.keys(KINDS).map(k => [k, (o, base) => (any(o, CUT) ? any(base, CUT) : true) && o.items.filter(n => !base.items.includes(n)).length < 2])),
  mixed: {tank: o => count(o, n => gives(n, 'mr')) > 1 && count(o, n => gives(n, 'armor')) > 0 && count(o, mr) > 0, fighter: o => count(o, n => gives(n, 'mr') || gives(n, 'armor')) > 1},
};

export const draftOf = (me, lane, team) => { const pick = (l, free = []) => l.find(n => n !== me && !free.includes(n)), enemies = Object.fromEntries(LANES.map(l => [l, pick(FOES[team][l])])); return {me, lane, enemies, allies: Object.fromEntries(LANES.filter(l => l !== lane).map(l => [l, pick(MATES[l], Object.values(enemies))])), bans: []}; };
const shape = b => { const list = b.items.map(i => i.name); return {type: b.type, items: list.filter(n => !data.items[n].boots && data.items[n].group !== 'quest'), boots: list.find(n => data.items[n].boots), spells: b.spells}; };
export const ENTRIES = Object.entries(data.builds).flatMap(([me, by]) => Object.entries(by).map(([lane, {type}]) => ({me, lane, type, kind: kindOf(type)})));

/** Chấm `build(draft)`, mặc định là bộ trang bị app đang khuyên. */
export function gradeGear(build = d => makeBuild(data, d), entries = ENTRIES) {
  return entries.flatMap(e => {
    const empty = {me:e.me, lane:e.lane, allies:{}, enemies:{}};
    const base = shape(makeBuild(data,empty,'base'));
    // Giữ danh sách câu và nhóm thống kê theo bộ gốc. Chấm theo hướng đã chọn,
    // dùng bộ chưa điều chỉnh của hướng đó để đo số lần thay món.
    return Object.keys(WANT).filter(team => WANT[team][e.kind]).map(team => {
      const plan = build(draftOf(e.me,e.lane,team)), o = shape(plan);
      const ref = plan.useAlt ? shape(makeBuild(data,empty,'alt')) : base;
      if (ref.type !== o.type) throw new Error('Sai hướng trang bị ' + e.me + ' ' + e.lane);
      const ruleKind = WANT[team][kindOf(ref.type)] ? kindOf(ref.type) : e.kind;
      const legacyOk = Boolean(WANT[team][e.kind](o,base));
      const ok = Boolean(WANT[team][ruleKind](o,ref));
      return {...e,team,o,ruleKind,legacyOk,ok};
    });
  });
}
export function table(rows, by = 'kind') {
  const teams = Object.keys(WANT), cell = l => l.length ? `${l.filter(x => x.ok).length}/${l.length}` : '';
  return [['', ...teams, 'tổng'], ...[...new Set(rows.map(r => r[by]))].map(k => { const l = rows.filter(r => r[by] === k); return [k, ...teams.map(t => cell(l.filter(r => r.team === t))), cell(l)]; }), ['tất cả', ...teams.map(t => cell(rows.filter(r => r.team === t))), cell(rows)]].map(r => r.map((x, i) => x.padEnd(i ? 10 : 9)).join('')).join('\n');
}
if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(table(gradeGear(), process.argv[2] ?? 'kind'));
