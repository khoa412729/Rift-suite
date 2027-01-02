// Viết kết luận của Lab thành câu cho người chơi. Không tự thêm lời khuyên: câu nào cũng ứng với một kết luận của Lab.
import {golds, join, wordCount} from './base.js';
import {speak} from './speak.js';
import {fightPlan, duelPlan, offers, trouble} from '../../lab/fight.js';
import {attaches, ridePlan} from '../../lab/aid.js';
import {gearPlan, gearShift, firstPart, towerFoe} from '../../lab/gear.js';
import {factsOf, kitOf, most} from '../../lab/unit.js';
import {read} from '../../lab/read.js';
import {facePlan} from '../../lab/now.js';
import {catchOf} from '../../lab/clash.js';
import {primed} from '../../lab/lane.js';
import {sides} from '../../lab/role.js';

/** Master Yi sống nhờ đòn đánh và lao vào bằng một chiêu không thể bị chọn làm mục tiêu nên có cách giao tranh riêng. */
const CHASER = 'Master Yi';
/** Những tướng đã đọc và sửa từng câu ở mọi bước, lần lượt theo thứ tự chữ cái. Tướng khác giữ câu viết sẵn ở phần đi đường và phần tự đánh giá. */
export const DONE = ['Aatrox', 'Ahri', 'Akali', 'Akshan', 'Alistar', 'Ambessa', 'Amumu', 'Annie', 'Ashe', 'Aurelion Sol', 'Aurora', 'Bard', 'Blitzcrank', 'Brand', 'Braum', 'Caitlyn', 'Camille', "Cho'Gath", 'Corki', 'Darius', 'Diana', 'Dr. Mundo', 'Draven', 'Ekko', 'Evelynn', 'Ezreal', 'Fiddlesticks', 'Fiora', 'Fizz', 'Master Yi', 'Yuumi'];
const cores = new WeakMap(), plain = new WeakMap();
const full = (core, {builds, meta}) => {
  // Khi người chơi bỏ một bảng thống kê hoặc bộ đồ, không giữ lại toàn bộ phép tính của bản cũ.
  if (!plain.has(core)) plain.set(core, new WeakMap());
  const versions = plain.get(core);
  if (!versions.has(builds)) versions.set(builds, new WeakMap());
  const tables = versions.get(builds);
  if (!tables.has(meta)) tables.set(meta, {...core, builds, meta});
  return tables.get(meta);
};
/** Dữ kiện cho Lab, một bản cho mỗi bộ dữ liệu, để Lab chỉ phải tính mỗi tướng một lần. Core gốc dùng chung cho trước và sau khi áp dụng bản cập nhật. */
export function coreOf(data) {
  if (!cores.has(data)) cores.set(data, data.core.yard ? {...data.core, builds: data.builds, meta: data.meta, yard: full(data.core.yard, data)} : full(data.core, data));
  return cores.get(data);
}
/** Khống chế phải mồi trước thì nói cả hai chiêu: "E rồi Q" khi ra tay. `other`: chiêu của địch vừa nhắc, trùng phím thì nói rõ là chiêu của bạn. */
export const cast = ({key, prime}, other = null, link = 'rồi') => `${prime ? `${prime} ${link} ` : ''}${key}${[prime, key].includes(other ?? 0) ? ' của bạn' : ''}`;
/** Như trên khi giữ lại hoặc còn phải chờ: "E và Q". */
export const keep = (x, other = null) => cast(x, other, 'và');
/** Một chiêu của tướng này kèm chiêu mồi của nó, nếu có. */
export const armed = (data, me, key) => ({key, ...Boolean(data.core?.champions[me]) && primed(coreOf(data), me, key)});
const ready = (data, me) => Boolean(data.core) && me === CHASER;
export const done = (data, me) => Boolean(data.core) && DONE.includes(me);
/** Tướng bám được vào đồng đội: không tự đi bộ, không tự né, không tự đi hạ gục ai. */
export const rides = (data, me) => Boolean(data.core?.champions[me]) && attaches(coreOf(data), me);
/** Tướng dùng phần đi đường tính từ bộ chiêu hai bên. */
export const own = (data, me) => done(data, me) && me !== CHASER && !rides(data, me);
/** Người đẩy lẻ được ở đường Baron, tính từ bộ chiêu; tướng không có trong Core thì theo nhãn. */
export const splits = (data, name, lane) => lane === 'baron' && (data.core?.champions[name] ? sides(coreOf(data), name, lane) : data.champions[name].tags.includes('split'));
export const isReady = (data, me) => ready(data, me) || own(data, me);

const MAX = 25, WHY = {thin: 'mỏng', still: 'không có chiêu cơ động', damage: 'gây nhiều sát thương nhất'};
export const because = why => why.length < 2 && why[0] === 'thin' ? 'mục tiêu mỏng' : Object.keys(WHY).filter(k => why.includes(k)).map(k => WHY[k]).join(', ');
/** Câu đầu tiên trong các cách viết, từ đủ nhất tới gọn nhất, còn nằm trong giới hạn chữ. */
export const brief = (...l) => l.find(s => wordCount(speak(s)) <= MAX) ?? l.at(-1);
/** Hai tướng cùng một ô chiêu thì gộp lại: "Malphite và Leona dùng R". */
/** Một tướng hai chiêu cũng gộp: "Poppy dùng W và R". Khống chế ở nội tại thì gọi là nội tại. */
export const uses = l => { const key = x => x.key === 'P' ? 'nội tại' : x.key; return new Set(l.map(key)).size === 1 ? `${join(l.map(x => x.who))} dùng ${key(l[0])}` : new Set(l.map(x => x.who)).size === 1 ? `${l[0].who} dùng ${join(l.map(key))}` : join(l.map(x => `${x.who} dùng ${key(x)}`)); };

/** Điều phải làm khi địch có chiêu làm đòn đánh mất tác dụng, nói trong giao tranh. */
export const HALT = {
  dodge: x => x.wide ? `Ngừng đánh khi ${x.who} dùng ${x.key}: đòn đánh vào cả nhóm địch đều trượt.` : `Khi ${x.who} dùng ${x.key}, đánh mục tiêu khác: đòn đánh vào ${x.who} đều trượt.`,
  thorns: x => `Khi ${x.who} dùng ${x.key}, đánh mục tiêu khác: sát thương bị phản lại.`, guard: x => `Khi ${x.who} dùng ${x.key}, đánh mục tiêu khác: chiêu này chặn gần hết sát thương.`,
  blind: x => `Khi trúng ${x.key} của ${x.who}, lùi lại: đòn đánh của bạn sẽ trượt.`, weaken: x => `Khi trúng ${x.key} của ${x.who}, lùi lại tới khi tốc độ đánh hồi phục.`,
};
export const SAVES = {
  save: x => x.far ? `Khi bạn bị dồn sát thương, ${x.key} của ${x.who} cứu được từ xa.` : `Đứng gần ${x.who}: ${x.key} của ${x.who} giữ mạng cho bạn khi bị dồn sát thương.`, guard: x => `Vào giao tranh cùng ${x.who}: ${x.key} của ${x.who} chặn khống chế cho bạn.`, dodge: x => `Vào giao tranh cùng ${x.who}: ${x.key} của ${x.who} chặn đòn đánh cho bạn.`,
  cleanse: x => `Đứng gần ${x.who}: ${x.key} của ${x.who} giải khống chế cho bạn.`, immune: x => `Vào giao tranh cùng ${x.who}: ${x.key} của ${x.who} giúp bạn miễn khống chế.`,
};

/** Chiêu này đã được nhắc trong phần khác của kế hoạch chưa. `text`: mọi lời đã nói, để không nói lại cùng một lý do. */
export const heardIn = (covered, said = covered) => Object.assign(x => new RegExp(`(?<![\\p{L}])${x.key} của ${x.who}|${x.who} (đã )?(dùng|còn|bật) [QWER, và]*${x.key}`, 'u').test(covered), {text: [said].flat().join(' ')});

/** Cách đánh giao tranh: câu đầu là lúc vào và mục tiêu, các câu sau là điều đáng nhớ, quan trọng nhất đứng trước. Chiêu đã nhắc trong `covered`, tức phần khác của kế hoạch, thì không nhắc lại.
 *  `draft.live`: trận đang diễn ra, `covered` là lời dặn về tướng địch đang mạnh; `draft.weak`: người chơi đang yếu. */
export function fightLines(data, draft, covered = '') {
  const p = ready(data, draft.me) ? fightPlan(coreOf(data), draft) : null;
  if (!p) return null;
  // Chiêu dùng để tới mục tiêu đã được dặn giữ lại để né thì tới bằng chiêu khác.
  const {who, thin, why} = p.target, kept = draft.live && p.reach && covered.includes(`Giữ ${p.reach} để né`), go = kept ? p.other ? `dùng ${p.other} để tới ${who}` : `tới ${who}` : p.reach ? `dùng ${p.reach} tới ${who}` : `đánh ${who}`, heard = heardIn(covered), fronts = Object.values(draft.allies).some(n => data.champions[n].tags.includes('front'));
  const waited = p.wait.length > 0, waits = draft.live ? p.wait.filter(x => !heard(x)) : p.wait, strike = thin ? `${go[0].toUpperCase()}${go.slice(1)} trước` : 'Đánh tướng đứng gần nhất';
  const wait = (l, k) => `Chờ ${uses(waits.slice(0, l))}, sau đó ${thin ? `${go}${k ? `: ${because(why.slice(0, k))}` : ''}` : `đánh tướng đứng gần nhất${k ? ': địch không có mục tiêu mỏng' : ''}`}.`;
  const many = waits.length > 1 && wordCount(speak(wait(2, 1))) <= MAX ? 2 : 1, first = draft.weak ? thin ? `Để đồng đội giao tranh trước, chỉ ${go} khi ${who} đã thấp máu.` : 'Để đồng đội giao tranh trước, chỉ vào khi có mục tiêu thấp máu.'
    : waits.length ? brief(wait(many, 2), wait(many, 1)) : waited ? `${strike}${thin ? `: ${because(why.slice(0, 2))}` : ': địch không có mục tiêu mỏng'}.`
    : thin ? `Địch khó giữ chân bạn: vào giao tranh ngay sau đồng đội, ${go} trước.` : 'Địch khó giữ chân bạn nhưng không có mục tiêu mỏng: vào sau đồng đội, đánh tướng đứng gần nhất.';
  const deny = p.deny.find(x => x.w > 1 && !heard(x)), {last, saver, opener} = p;
  const more = [
    draft.weak && waits.length > 0 && `Chỉ vào khi ${uses(waits.slice(0, 1)).replace(' dùng ', ' đã dùng ')}.`,
    p.known > 2 && !p.front && !fronts && 'Đội không có tướng đỡ đòn: chỉ vào khi địch đã dùng bớt chiêu, hạ gục xong thì rút ra ngay.',
    last?.kind === 'undying' && !heard(last) && `Khi ${last.who} dùng ${last.key}, chuyển sang mục tiêu khác tới khi chiêu kết thúc.`,
    deny && HALT[deny.kind](deny), saver && SAVES[saver.kind](saver), !draft.weak && opener && `Để ${opener.who} mở giao tranh bằng ${opener.key}, sau đó bạn mới vào.`,
  ].filter(Boolean);
  // `bare`: câu đầu bỏ phần lý do, dùng ở nơi lý do đã đứng ngay phía trên.
  return {lines: [first, ...more].slice(0, 3), bare: waits.length && !draft.weak ? wait(many, 0) : first, target: who, thin, why: thin ? because(why) : null, opener: opener?.who ?? null, second: p.second, deed: deedLine(p), lasts: aloneLine(catchOf(coreOf(data), p.locks))};
}

/** Việc của người sống nhờ chiêu cuối được làm mới sau mỗi lần hạ gục: hạ ai trước, xong thì tới ai. */
const deedLine = ({target: {who, thin}, second}) => !second ? `Hạ ${who}, sau đó lấy ngay mục tiêu gần nhất.` : thin ? `Hạ ${who} trước rồi chuyển ngay sang ${second}: mỗi lần hạ gục kéo dài R.` : `Cùng đội hạ ${who} trước rồi chuyển ngay sang ${second}: mỗi lần hạ gục kéo dài R.`;
/** Cuối trận: ai bắt được mình từ xa thì phải biết họ ở đâu trước khi rời đội. */
const aloneLine = grabs => grabs.length ? `Không đi một mình khi chưa rõ vị trí ${join(grabs.slice(0, 2).map(x => x.who))}: ${grabs.length > 1 ? 'hai tướng này' : 'tướng này'} khống chế được bạn từ xa.` : 'Địch khó bắt được bạn từ xa: đẩy đường xa trước khi Baron xuất hiện, quay về ngay khi đội giao tranh.';

/** Mình góp được gì cho đồng đội, theo bộ chiêu. Chưa có trong Core thì trả về null. */
export function kitOffers(data, me) { const o = data.core ? offers(coreOf(data), me) : null; return o?.known ? o : null; }

/** Vì sao bám người này. Mới biết một đồng đội thì chưa so được với ai nên không nêu lý do. */
const RIDE = {
  strong: p => `${p.host} đang mạnh nhất đội.`, attacks: p => `${p.host} tận dụng tốc độ đánh và lượng máu hồi tốt nhất đội.`, damage: p => `${p.host} tận dụng lá chắn và lượng máu hồi tốt nhất đội.`,
  safe: p => `${p.host} đứng xa, khó bị khống chế hơn ${p.than}.`, lasts: p => `${p.host} trụ lâu hơn ${p.than} trong giao tranh nên nhận được nhiều máu hồi hơn.`,
};
const hostLine = (host, grabs) => grabs.length ? `Bám ${host} ngay khi hội quân, không tách đội vì ${join(grabs.slice(0, 2).map(x => x.who))} bắt được ${host} từ xa.` : `Địch khó bắt được ${host} từ xa: cùng ${host} đẩy đường trước khi Baron xuất hiện, quay về khi đội tập hợp.`;
/** Tướng bám vào đồng đội: bám ai, để dành chiêu cho lúc nào, người đó gục thì chuyển sang ai. Tướng khác, hoặc chưa có đồng đội nào, thì trả về null. */
export function rideLines(data, draft) {
  const p = data.core ? ridePlan(coreOf(data), draft) : null;
  if (!p?.host) return null;
  const {host, next, shield, ult, danger, follow} = p, two = p.rush.slice(0, 2), rush = two.join(' hoặc ');
  // Lá chắn dành cho tướng địch đang mạnh trước, nếu người đó đe dọa được người đang bám. Cách đối phó cụ thể do `faceLines` nói.
  const star = Object.values(draft.enemies).find(n => draft.strong?.includes(n) && facePlan(coreOf(data), draft, n)?.calm === false);
  const second = star && two.find(n => n !== star);
  const first = star ? p.when === 'dive' ? `Bám ${host}, giữ ${shield} để đối phó ${star} trước, dùng ${ult} nếu ${second} áp sát.` : p.when === 'lock' && danger.who !== star ? `Bám ${host}, dành ${shield} cho ${star} trước, sau đó tới ${danger.key} của ${danger.who}.` : `Bám ${host}, dành ${shield} để đối phó ${star}.` : p.when === 'dive' ? `Bám ${host}, giữ ${shield} và ${ult} tới khi ${rush} áp sát.` : p.when === 'lock' ? `Bám ${host}, giữ ${shield} để tạo lá chắn khi ${danger.who} dùng ${danger.key}.`
    : p.why === 'attacks' ? `Bám ${host}, dùng ${shield} ngay khi ${host} bắt đầu đánh để tăng tốc độ đánh.` : `Bám ${host}, dùng ${shield} ngay khi ${host} bị tấn công để tạo lá chắn.`;
  return {
    host, next, hits: p.hits, shield, ult, poke: p.poke, why: next ? RIDE[p.why](p) : null, // Lá chắn chỉ dành được cho một, hai người: danh sách mục tiêu phải nêu đúng những người mà câu giao tranh nhắc tới.
    guard: {act: `Giữ ${shield} chờ sẵn`, who: [...new Set([star, ...p.when === 'dive' ? two : p.when === 'lock' ? [danger.who] : []])].filter(Boolean).slice(0, 2), rush: p.when === 'dive' ? p.rush : [], why: p.when === 'lock' ? `Có khống chế nguy hiểm nhất với ${host}: ${danger.key}.` : null},
    // Người được bám bị bắt từ xa thì cả hai cùng gục, nên cuối trận phải biết những người đó ở đâu.
    lasts: hostLine(host, catchOf(coreOf(data), Object.entries(draft.enemies).flatMap(([l, n]) => trouble(coreOf(data), host, n, l)).filter(x => x.group === 'lock'))),
    lines: [first, p.when !== 'dive' && follow && `Dùng ${ult} ngay sau ${follow.key} của ${follow.who}, khi địch còn bị khống chế.`, next && `Khi ${host} bị hạ gục, chuyển sang ${next} ngay.`].filter(Boolean),
  };
}
/** Đi đường khi bám được vào đồng đội: điều quan trọng nhất là lúc nào được rời ra. Tướng khác thì trả về null. */
export function rideLane(data, draft, mate, foes, marks) {
  const p = data.core && draft.lane === 'support' && foes.length ? ridePlan(coreOf(data), draft) : null;
  if (!p) return null;
  const them = join(foes), edge = marks[0] + marks[1], who = mate ?? 'đồng đội', lead = edge > 0 ? `${mate ? `Bạn và ${mate}` : 'Bạn'} mạnh hơn ${them} ở đầu trận` : edge < 0 ? `${them} mạnh hơn ở đầu trận` : `Cân sức với ${them}`;
  return p.leave ? {text: `${lead}: chỉ rời ${who} đánh một đòn khi ${p.leave.who} đã dùng ${p.leave.key}.`, free: false} : {text: `${lead}: rời ${who} đánh một đòn mỗi khi nội tại hồi xong, sau đó bám lại ngay.`, free: true};
}

export const LANE = {
  dodge: x => `Đòn đánh của bạn trượt hết khi ${x.who} dùng ${x.key}: lùi lại, chỉ giao tranh khi ${x.key} đã hết.`, blind: x => `${x.key} của ${x.who} làm đòn đánh của bạn trượt: chỉ áp sát khi ${x.who} đã dùng ${x.key} và bạn hết mù.`,
  thorns: x => `${x.key} của ${x.who} phản sát thương đòn đánh: ngừng đánh tới khi ${x.key} kết thúc.`, weaken: x => `${x.key} của ${x.who} làm chậm tốc độ đánh: chỉ giao tranh khi ${x.who} đã dùng ${x.key}.`,
  guard: x => `${x.key} của ${x.who} chặn gần hết sát thương: ngừng đánh tới khi ${x.key} kết thúc.`, undying: x => `${x.who} không thể bị hạ gục trong lúc dùng ${x.key}: lùi lại, quay lại khi chiêu kết thúc.`,
};
/** Đường hai người: chiêu nào của hai đối thủ cản mình nhiều nhất thì dặn trước. Chiêu né chỉ giữ được cho một việc nên người thứ hai chỉ được nhắc khi cần cách khác. Tướng khác thì trả về null. */
export function pairLines(data, me, across) {
  const all = ready(data, me) ? across.map(n => duelPlan(coreOf(data), me, n)).filter(Boolean).sort((a, b) => b.w - a.w) : [], out = [];
  for (const x of all) { const l = laneLine(data, me, x.who); if (l && !(x.evade && out.some(s => s.startsWith(`Giữ ${x.evade} `)))) out.push(l); }
  return out.length ? out : null;
}
/** Điều cản trở lớn nhất khi đấu với một người. Không có gì đáng nói, hoặc `usual` đã nhắc chờ đúng khống chế đó, thì trả về null. */
export function laneLine(data, me, foe, usual = '') {
  const x = ready(data, me) ? duelPlan(coreOf(data), me, foe) : null;
  if (!x || x.group === 'lock' && usual.includes(`${foe} đã dùng ${x.key}`)) return null;
  return LANE[x.kind]?.(x) ?? (x.evade ? `Giữ ${x.evade} để né ${x.key} của ${foe}, sau đó phản công.` : `Chỉ giao tranh khi ${foe} đã dùng ${x.key}.`);
}
const REASON = {dodge: 'vô hiệu hóa mọi đòn đánh', blind: 'làm đòn đánh của bạn trượt', thorns: 'phản sát thương đòn đánh', weaken: 'làm chậm tốc độ đánh của bạn', guard: 'chặn gần hết sát thương', undying: 'giúp tướng này không thể bị hạ gục'};
/** Vì sao gặp tướng rừng này là bất lợi: chỉ nói khi có chiêu làm đòn đánh mất tác dụng. */
export function jungleReason(data, me, foe) {
  const x = ready(data, me) ? duelPlan(coreOf(data), me, foe) : null;
  return x && REASON[x.kind] ? `${x.key} của ${foe} ${REASON[x.kind]}` : null;
}
/** Chiêu còn tác dụng một lúc sau khi dùng thì phải chờ chiêu hết: sửa câu "đã dùng" có sẵn cho đúng, không thêm câu thứ hai về cùng một chiêu. */
export function untilOver(data, me, foes, line) {
  for (const n of foes) {
    const x = ready(data, me) ? duelPlan(coreOf(data), me, n) : null;
    if (x && ['dodge', 'thorns', 'guard', 'undying'].includes(x.kind)) line = line.replace(`${n} đã dùng ${x.key}`, `${x.key} của ${n} đã hết`);
  }
  return line;
}
/** Đi hỗ trợ mà không có khống chế và chiêu bảo vệ thì phải nói rõ, vì đồng đội sẽ trông chờ hai thứ đó. */
export function supportLine(data, me, mate, across) {
  const o = done(data, me) ? offers(coreOf(data), me) : null;
  if (!o?.known) return null;
  // A reactive self-parry cannot guarantee immobilizing someone attacking the marksman.
  const parry = kitOf(coreOf(data), me).slice(1).find(({f}) => f.has.has('guard') && f.has.has('cond'));
  if (parry && !o.guard && !kitOf(coreOf(data), me).some(({f}) => !f.has.has('cond') && ['stun','knockup','root','fear','charm','taunt','suppress'].some(w=>f.has.has(w)))) {
    const [lock] = across.flatMap(n => trouble(coreOf(data), me, n)).filter(x => x.group === 'lock').sort((a,b) => b.w-a.w);
    return lock ? brief(`Bạn không có chiêu bảo vệ ${mate ?? 'xạ thủ'} tức thời: giữ ${parry.key} chặn ${lock.key} của ${lock.who} cho mình.`) : `Bạn không có chiêu bảo vệ ${mate ?? 'xạ thủ'} tức thời: giữ ${parry.key} làm chậm ${across[0]} nếu họ áp sát.`;
  }
  if (o.lock || o.guard) return null;
  const [lock] = across.flatMap(n => trouble(coreOf(data), me, n)).filter(x => x.group === 'lock').sort((a, b) => b.w - a.w), lack = `Bạn không có khống chế hay chiêu bảo vệ ${mate ?? 'xạ thủ'}`;
  return lock ? `${lack}: chỉ giao tranh khi ${lock.who} đã dùng ${lock.key}.` : brief(`${lack}: chỉ giao tranh với ${join(across)} khi lính của đội đông hơn.`, `${lack}: chỉ giao tranh với ${across[0]} khi lính đông hơn.`);
}

/** Món này làm gì trước nguyên nhân đó. Có tên tướng thì viết đủ, món sau cùng nguyên nhân chỉ ghi phần nó thêm vào. */
const GEAR = {
  magic: () => ['chống phép của', 'thêm kháng phép'], physical: () => ['thêm giáp chống', 'thêm giáp'], heal: () => ['giảm hồi máu của', 'giảm hồi máu'],
  anticipate: () => ['bấm trước khi trúng chiêu của', 'canh bấm trước khống chế'],
  lock: name => name === 'Mercurial Scimitar' ? ['giải khống chế của', 'giải khống chế'] : ['giảm khống chế của', 'giảm khống chế'],
  shield: () => ['phá lá chắn của', 'phá lá chắn'], burst: name => name === 'Guardian Angel' ? ['hồi sinh khi bị', 'hồi sinh một lần'] : ['sống sót trước', 'sống sót khi bị dồn sát thương'],
  hits: () => ['tăng tốc độ đánh cho', 'tăng tốc độ đánh cho đội'], spells: () => ['tăng sức mạnh phép cho', 'tăng sức mạnh phép cho đội'],
  pen: () => ['xuyên giáp của', 'xuyên giáp'], shred: () => ['giảm giáp của', 'giảm giáp'],
  mpen: () => ['xuyên kháng phép của', 'xuyên kháng phép'], mshred: () => ['giảm kháng phép của', 'giảm kháng phép'],
  tough: () => ['hạ nhanh', 'hạ nhanh tướng nhiều máu'],
};
/** Thành phần đó đã có gì. Hiệu ứng bật tắt thì gọi tên, còn lại thì ghi con số. */
const HAVE = {heal: f => most(f, 'grievous') ? `giảm ${most(f, 'grievous')}% hồi máu` : 'giảm hồi máu', burst: () => 'ngưng đọng', lock: f => f.has.has('cleanse') ? 'giải khống chế' : 'lá chắn chặn một chiêu', magic: f => `${most(f, 'mr')} kháng phép`, physical: f => `${most(f, 'armor')} giáp`, tough: f => f.effects.mpen ? `${most(f, 'mpen')}% xuyên kháng phép` : `${most(f, 'pen')}% xuyên giáp`};
/** Món mua vì một điều của địch mà có thành phần rẻ đã làm được việc đó: nên mua thành phần nào trước. */
export function earlyPart(data, item, kind) {
  const p = data.core && HAVE[kind] ? firstPart(coreOf(data), item, kind) : null;
  if (!p) return null;
  const name = data.parts[p.name], price = golds(p.gold), f = read(factsOf(coreOf(data), p.name)), effect = HAVE[kind](f);
  const full = kind === 'heal' ? most(read(factsOf(coreOf(data), item)), 'grievous') : 0;
  const text = full > most(f, 'grievous') ? `Mua sớm ${name} (${price} vàng) ${effect}, nâng cấp lên ${full}%.` : `Nên mua sớm ${name}: ${price} vàng đã có ${effect}.`;
  return {name: p.name, gold: p.gold, whole: p.whole, text};
}
/** Đẩy lẻ được mà đối thủ cùng đường khó cản: đối thủ đó là ai. */
export const easyTower = (data, draft) => data.core ? towerFoe(coreOf(data), draft) : null;
const KIT = {heal: 'hồi máu nhiều', burst: 'chuyên áp sát', lock: 'có khống chế mạnh', magic: 'gây nhiều sát thương phép', physical: 'gây nhiều sát thương vật lý'};
/** Tướng mới thêm theo bản cập nhật chưa có trong Core thì tính như tướng mà nó được cho là giống. */
const alike = (data, name) => data.core.champions[name] ? name : data.champions[name].like ?? name;
/** Trang bị, ngọc và phép do Lab chọn cho trận này, mỗi thay đổi ghi vì ai. Trả về null khi chưa biết gì về trận. */
export function gearLines(data, draft, base, size) {
  const group = n => data.items[n].group, plan = data.core ? gearPlan(coreOf(data), {...draft, me: alike(data, draft.me)}, base, {...size, clash: (a, b) => Boolean(group(a) && group(a) === group(b))}) : null, told = new Set();
  if (!plan) return null;
  const note = ({name, cause}) => {
    if (!cause) return {name, note: null};
    const effect = cause.via ?? cause.kind, [full, short] = GEAR[effect](name), text = [2, 1].map(k => `${full} ${cause.who.slice(0, k).join(', ')}`).find(s => wordCount(s) <= 6), first = !told.has(effect) && text;
    told.add(effect);
    const early = effect === 'anticipate' ? null : earlyPart(data, name, cause.kind);
    return {name, note: first || short, ...early && {early}};
  };
  const [first, ...rest] = plan.items, items = [note(first)], boots = note(plan.boots);
  return {items: [...items, ...rest.map(note)], boots, runes: plan.runes, spells: plan.spells, notes: Object.fromEntries(Object.entries(plan.causes).map(([n, {kind, who}]) => [n, `${join(who.slice(0, 2))} ${KIT[kind]}`])), changes: plan.changes};
}
/** Lúc thua thế: những món sống sót đáng mua nhất trong trận này, theo mức tăng giá trị Lab tính. */
export function sturdyItems(data, draft, names) {
  const guards = names.filter(n => ['armor', 'mr'].some(x => data.items[n].gives.includes(x)));
  return ready(data, draft.me) ? gearShift(coreOf(data), draft, guards)?.sort((a, b) => b.shift - a.shift).map(x => x.name) ?? null : null;
}
