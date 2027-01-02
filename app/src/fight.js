// Viết kết luận của lab/clash.js thành câu: mở giao tranh, lao vào, đứng xa gây sát thương, dồn chiêu hay bảo vệ đồng đội.
// Master Yi và tướng bám vào đồng đội dùng phần viết riêng trong tell.js.
import {join} from './base.js';
import {brief, cast, coreOf, keep, fightLines as own, rideLines, because, uses, heardIn, HALT, SAVES} from './tell.js';
import {clashPlan, menaceOf} from '../../lab/clash.js';

/** Khống chế làm gì với mục tiêu. */
export const VERB = {suppress: 'áp chế', stun: 'làm choáng', knockup: 'hất tung', charm: 'mê hoặc', fear: 'làm hoảng sợ', taunt: 'khiêu khích', sleep: 'ru ngủ', polymorph: 'biến hình', stasis: 'làm ngưng đọng', banish: 'tách khỏi giao tranh', push: 'đẩy lùi', pull: 'kéo', root: 'giữ chân', slow: 'làm chậm'};
/** Như trên, kể cả câm lặng: không giữ chân được ai nhưng cắt được loạt chiêu. */
export const doing = kind => VERB[kind] ?? 'câm lặng';
/** Chiêu của bạn trùng phím với chiêu vừa nhắc của tướng khác thì nói rõ là của ai. */
const yours = (key, other) => key === other ? `${key} của bạn` : key;
/** Khống chế xong thì làm gì: đang ngưng đọng thì không nhận sát thương, phải chờ hết mới dồn chiêu. */
export const NEXT = (kind, prime = null) => kind === 'stasis' ? ', dồn chiêu ngay khi hết ngưng đọng' : prime ? ', sau đó dồn chiêu' : ' rồi dồn chiêu';
/** Khống chế tích sẵn ở nội tại, gọi tên để giữ hay để chờ. */
export const STORED = {stun: 'choáng của nội tại', fear: 'hoảng sợ của nội tại'};
/** Khống chế này làm được gì với `whom`: "làm choáng được bạn". */
export const catches = (kind, whom) => kind === 'banish' ? `tách được ${whom} khỏi giao tranh` : `${VERB[kind]} được ${whom}`;
/** Vì sao khống chế hay cú lướt của mình hỏng, và lúc nào dùng được. */
export const SPOIL = {
  shield: (x, k) => `Không dùng ${k} lên mục tiêu có lá chắn từ ${x.key} của ${x.who}: lá chắn này chặn khống chế.`, guard: (x, k) => `Chỉ dùng ${k} lên ${x.who} khi ${x.who} đã dùng ${x.key}: chiêu này chặn khống chế.`,
  immune: (x, k) => `Không dùng ${k} lên ${x.who} khi ${x.who} dùng ${x.key}: chiêu này miễn khống chế.`, dodge: (x, k) => `Không dùng ${k} lên ${x.who} khi ${x.who} dùng ${x.key}: đòn đánh kèm khống chế sẽ trượt.`,
  blind: (x, k) => `Khi trúng ${x.key} của ${x.who}, chờ hết mù rồi mới dùng ${k}: đòn đánh lúc mù sẽ trượt.`, ground: (x, k, go, flow) => flow ? x.key === 'P' ? `Chỉ áp sát khi ${x.who} đã dùng nội tại: nội tại này chặn mọi lượt lướt của bạn và làm hoảng sợ.` : `Chỉ áp sát khi ${x.who} đã dùng ${x.key}: chiêu này chặn mọi lượt lướt của bạn.` : x.key === 'P' ? `Chờ ${x.who} dùng nội tại rồi mới dùng ${go}: nội tại này chặn chiêu lướt và làm hoảng sợ.` : `Không dùng ${yours(go, x.key)} khi ${x.who} còn ${x.key}: chiêu này chặn mọi chiêu lướt ở gần.`,
  mirror: (x, k) => `Không dùng ${k} lên ${x.who} khi ${x.who} còn ${x.key}: chiêu này phản mọi đạn bay tới.`,
  wall: (x, k) => k ? `Khi ${x.who} dùng ${x.key}, giữ ${k} lại: chiêu này chặn mọi đạn bay tới.` : `Khi ${x.who} dùng ${x.key}, đổi góc bắn: chiêu này chặn mọi đòn đánh từ xa.`,
};
const ANSWER = {
  immune: a => `Dùng ${a.key} ngay khi vào: miễn khống chế, kể cả ${join(a.to.map(x => `${x.key} của ${x.who}`))}.`, guard: a => `Giữ ${a.key} để chặn ${a.to[0].key} của ${a.to[0].who}, không dùng sớm hơn.`,
  cleanse: a => `Giữ ${a.key} để tự giải ${a.to[0].key} của ${a.to[0].who}, không dùng sớm hơn.`,
  gone: a => a.key === 'R' ? `Dùng R đúng lúc ${a.to[0].who} dùng ${a.to[0].key} để né chiêu này.` : `Giữ ${a.key} để né ${a.to[0].key} của ${a.to[0].who}.`, dodge: a => `Dùng ${a.key} khi ${join(a.to.map(x => x.who))} tấn công bạn: mọi đòn đánh đều trượt.`,
};

/** Số giây đọc theo kiểu tiếng Việt. */
const seconds = n => `${String(n).replace('.', ',')} giây`;
/** Khống chế đánh dấu trước: dùng lên ai, chờ bao lâu, rồi đánh bằng gì. */
const marks = ({key, kind, go, wait}, t, other) => { const set = `dùng ${yours(key, other)} lên ${t}`, end = go ? `dùng ${yours(go, other)} ${VERB[kind]}` : `đánh để ${VERB[kind]}`; return [`${set}, chờ ${seconds(wait)} rồi ${end}`, `${set}, ${seconds(wait)} sau ${end}`, `dùng ${key} lên ${t}, ${seconds(wait)} sau mới đánh`]; };
/** Vùng phải đặt trước rồi tự bước vào: đặt ở đâu, bước vào bằng gì, từ câu đủ tới câu ngắn nhất. `other`: chiêu của địch vừa nhắc ngay trước đó. */
export const plant = ({key, kind, zone: {go, hex, wait}}, t, other = null) => { if (hex) return marks({key, kind, go, wait}, t, other); const set = `đặt ${yours(key, other)} lên ${t}`, step = go ? `dùng ${yours(go, other)} bước vào` : 'bước vào vùng', verb = VERB[kind]; return [`${set}, vùng hiện ra thì ${step} ${verb}`, `${set} rồi ${step} ${verb}`, `đặt ${yours(key, other)} rồi bước vào ${verb} ${t}`]; };
/** Khống chế của địch phải chuẩn bị trước nên luôn báo trước: vùng chỉ có tác dụng khi chính họ bước vào, dấu thì phải chờ vài giây. Thấy là còn kịp rời đi. */
export const zoneLine = ({key, kind, zone}, foe) => zone === 'hex' ? `Bị ${foe} đánh dấu bằng ${key} thì lùi về phía đồng đội ngay, trước khi đòn kế tiếp ${VERB[kind]} bạn.` : `Rời khỏi vùng ${key} của ${foe} ngay khi vùng hiện ra: ${foe} phải bước vào thì mới ${VERB[kind]} được.`;
/** Tới mục tiêu và khống chế ra sao: có chiêu lướt hay không, mục tiêu còn chiêu thoát hay không. */
function actOf(p, pin) {
  const {target: t, go, flee, pierce} = p, k = pin?.key, verb = VERB[pin?.kind];
  if (p.delayedMark) {
    const {key, go: leap} = p.delayedMark, block = p.bar ?? p.flee;
    return `ném ${yours(key, block)} trúng ${t}${block ? ` khi ${t} đã dùng ${block}` : ''}, sau đó áp sát${leap ? ` bằng ${leap}` : ''}`;
  }
  // Không phải chờ chiêu thoát nào thì nói luôn cách nhắm.
  if (pierce && !flee) return pierce.over ? `dùng ${pierce.key} xuyên qua ${pierce.over} trúng ${t} ở xa nhất trên đường chiêu${pierce.then ? `, nối ${pierce.then} ngay` : ''}` : `dùng ${pierce.key} khi ${t} là người xa nhất trên đường chiêu${pierce.then ? `, trúng thì nối ${pierce.then} ngay` : ''}`;
  // Kéo địch về chỗ mình thì không phải áp sát.
  if (p.reel) { const flee = p.bar ?? (p.hush?.who === t ? null : p.flee), then = p.reel.then ? ` rồi ${VERB[p.reel.then.kind]} ngay bằng ${yours(p.reel.then.key, flee)}` : ''; return flee ? `chờ ${t} dùng ${flee}, sau đó dùng ${yours(p.reel.key, flee)} kéo về${then}` : `dùng ${p.reel.key} kéo ${t} về${then}`; }
  // Chiêu khống chế bay xa: đứng nguyên chỗ mà bắn, không phải đi tới gần.
  if (p.afar) { const flee = p.bar ?? p.flee; return `bắn ${yours(k, flee)} từ xa để ${verb} ${t}${flee ? ` khi ${t} đã dùng ${flee}` : ''}`; }
  const get = go ? `dùng ${cast(go)} áp sát ${t}` : `tiến tới ${t}`;
  if (!pin) return flee ? go ? `${get} khi ${t} đã dùng ${flee}` : `chỉ đuổi theo ${t} khi ${t} đã dùng ${flee}` : get;
  // Chỉ làm chậm được từ xa: ném trước rồi mới tới gần.
  if (pin.kind === 'slow' && !go) return `${flee ? 'chỉ ' : ''}dùng ${k} làm chậm ${t}${flee ? ` khi ${t} đã dùng ${flee}` : ''} rồi tiến tới`;
  // Cú húc đẩy mục tiêu ra xa đồng đội nếu không nối khống chế ngay.
  if (go?.shove && go.key !== k) return flee ? `chờ ${t} dùng ${flee}, sau đó dùng ${cast(go)} áp sát rồi nối ${k} ngay` : `dùng ${cast(go)} áp sát ${t} rồi nối ${k} ngay để ${verb}`;
  if (pin.sure) return `dùng ${k} ${verb} ${t}`;
  // Chiêu phải móc vào địa hình mới lao tới được: đứng ở đâu quyết định có dùng được hay không.
  if (go?.key === k && go.anchor && !flee) return `móc ${k} vào tường gần ${t} để lao tới ${verb}`;
  if (go?.key === k) return flee ? `chỉ dùng ${k} vào ${t} khi ${t} đã dùng ${flee}${pierce ? ` và đứng xa nhất${pierce.then ? `, nối ${pierce.then} ngay` : ''}` : ''}` : `dùng ${k} ${verb} ${t}`;
  return flee ? go ? `${get}, giữ ${k} tới khi ${t} đã dùng ${flee}` : `chỉ dùng ${k} ${verb} ${t} khi ${t} đã dùng ${flee}` : `${get} rồi ${verb} bằng ${k}`;
}
/** Khiên hay tường chắn đạn (`parry` của Lab): chắn chiêu nào của ai. Loạt đạn dài thì che được cả đội, một viên thì che cho `ward`. */
export const parryText = ({key, who, vs, stream}, ward) => stream ? `khi ${who} dùng ${vs}, hướng ${yours(key, vs)} về phía ${who} để chắn đạn cho cả đội` : `giữ ${yours(key, vs)} để chặn ${vs} của ${who}${ward ? ` cho ${ward}` : ''}`;
/** Chiêu nào của mình gây sát thương theo máu tối đa. */
export const melt = key => `${key === 'P' ? 'nội tại' : key} của bạn gây sát thương theo máu tối đa`;
const upper = s => s[0].toUpperCase() + s.slice(1), names = l => join(l.map(x => x.who)), either = l => l.slice(0, 2).map(x => x.who).join(' hoặc ');
/** Cơ chế riêng mà bộ chiêu không nói hết: thiếu điều này thì đánh sai cách, dù đã biết vào lúc nào. */
const TRAIT = {
  Aatrox: ({shot: {stuck: [a, b]}}) => a ? `Dùng rìa ngoài của Q lên ${b ? `${a} và ${b}: hai tướng này` : `${a}: tướng này`} không có chiêu thoát.` : 'Tướng địch nào cũng có chiêu thoát: ưu tiên dùng Q khi địch đã lướt hoặc đang bị giữ chân.',
  Fiora: () => 'Đánh đủ bốn điểm yếu trong R để hồi máu cho cả đội.', Gnar: () => 'Chờ hóa khổng lồ rồi mới dùng R.', Samira: () => 'Đạt hạng S trước khi vào sâu, sau đó dùng R.',
  Viego: () => 'Nhập xác mục tiêu đầu tiên bị hạ gục để hồi máu và vào tiếp.', Urgot: () => 'Dùng R khi mục tiêu còn dưới một phần tư máu.', Heimerdinger: () => 'Đặt tháp trước khi giao tranh bắt đầu, không đuổi theo ra ngoài tầm tháp.',
};
/** Khống chế phải ghép từ hai chiêu mới có. */
const CHAIN = {'Jarvan IV': (t, flee) => `dùng E rồi Q để áp sát và hất tung ${t}${flee ? ` khi ${t} đã dùng ${flee}` : ''}`};
/** Chiêu có hai lượt dùng: lượt thứ hai dành cho đúng một việc. */
const SECOND = key => `lượt ${key} thứ hai`;
export const HOLDS = {
  halt: ({by, key, who}) => `Giữ ${SECOND(by)} để ngắt ${key} của ${who}.`,
  keep: ({by, key, who, prime}) => `Giữ ${keep({key: by, prime}, key)} để ngắt ${key} của ${who}, không dùng sớm hơn.`,
  bow: ({by, key, who, wall}) => `Giữ ${by} để ngắt ${key} của ${who}, ${wall ? `chỉ bắn khi ${who} đã dùng ${wall}` : 'không bắn sớm hơn'}.`,
  recast: ({key, who, kind}) => `Giữ lượt R thứ hai để ngắt ${key} của ${who}: lượt này ${VERB[kind]}, không cần nội tại.`,
  again: (go, pin, t, flee) => `Khi ${t} dùng ${flee} để thoát, dùng ${SECOND(go.key)} bắt lại${pin && pin.key !== go.key ? ` rồi ${VERB[pin.kind]} ngay` : ''}.`,
};
const TROUBLE = {undo: ({who, key}) => `Để lại một chiêu để kết liễu ${who}: ${who} dùng ${key} quay về chỗ cũ là hồi lại phần máu vừa mất.`, save: x => `Để lại một chiêu để kết liễu ${x.to}: ${x.key} của ${x.who} giữ mạng cho đồng đội.`, front: 'Đội không có tướng đỡ đòn: giữ khoảng cách tối đa, lùi lại khi địch tiến lên.', bare: 'Đội không có tướng đỡ đòn: chỉ vào khi địch đã dùng bớt chiêu, hạ gục xong thì rút ra ngay.'};
/** Chiêu bắt được người ở tuyến sau: đứng ngoài tầm, đứng sau người chắn, hoặc di chuyển để né. */
const evade = (x, wall) => x.hide ? brief(`Cắm mắt các bụi cỏ quanh đội: ${x.who} vận ${x.key} ở chỗ khuất tầm nhìn, tới nơi là cả nhóm hoảng sợ.`) : x.zone ? zoneLine(x, x.who) : x.ball ? `Tránh xa quả cầu của ${x.who} tới khi ${x.who} đã dùng ${x.key}.` : x.stops && wall && wall !== x.who ? `Đứng sau ${wall} để không trúng ${x.key} của ${x.who}.` : x.range <= 1500 ? `Đứng ngoài tầm ${x.key} của ${x.who} tới khi chiêu này đã dùng.` : `Di chuyển liên tục để né ${x.key} của ${x.who}.`;
const reachable = l => `${names(l.slice(0, 3))} ${l.length > 1 ? 'đều ' : ''}tới được tuyến sau.`;
/** Xếp các câu phụ theo mức quan trọng, bỏ câu nói về chiêu đã nhắc. */
const rank = l => l.filter(Boolean).sort((x, y) => y[0] - x[0]).map(x => x[1]);

/** Cuối trận, bộ chiêu dồn sát thương từ xa: sợ ai bắt trước, không có ai thì hạ xong một người làm gì tiếp. */
function laterLine({target: t, thin, second, divers, sturdy, renew}) {
  if (divers.length > 1 || divers.length && !(renew && thin)) return `Không đi trước đội khi chưa rõ vị trí ${names(divers.slice(0, 2))}: ${divers.length > 1 ? 'hai tướng này' : 'tướng này'} áp sát bạn rất nhanh.`;
  const home = `lùi về phía ${sturdy ?? 'đồng đội'} chờ hồi chiêu`;
  if (!thin) return `Hạ tướng đỡ đòn cần nhiều lượt chiêu: hết chiêu thì ${home} rồi dồn tiếp.`;
  if (renew) return renewLine({renew, target: t, second});
  return second ? brief(`Hạ gục ${t} xong thì chuyển sang ${second}, hết chiêu thì ${home}.`, `Hạ gục ${t} xong thì chuyển sang ${second}.`) : `Hạ gục ${t} xong thì ${home}, địch không còn mục tiêu mỏng nào khác.`;
}
/** Đứng xa gây sát thương đều (`shoot`) hoặc dồn chiêu (`cast`): ai tới được mình, giữ chiêu nào, đánh ai. */
function farLines(p, heard, live, weak) {
  const {target: t, thin, why, pin, away, sturdy, helper, burst} = p, {divers, catcher} = menaceOf(p), shoot = p.job === 'shoot', anchor = helper ? `đứng gần ${helper}` : sturdy ? `đứng sau ${sturdy}` : null, home = helper ?? sturdy, who = either(divers), reason = because(why);
  // Đẩy lùi thì không cần mồi trước.
  // `save`: khống chế chính giữ lại để ngắt một chiêu cuối, nên không dùng nó để mở loạt chiêu.
  // `part`: người áp sát còn một chiêu riêng để chặn hoặc né khống chế này thì phải chờ chiêu đó.
  const part = p.parts.find(x => divers.slice(0, 2).some(d => d.who === x.who)), held = pin && (pin.soft === pin.kind ? keep(pin, part?.key) : pin.key), stop = p.halt?.bow ? p.halt : null, freed = p.volley || stop, brake = !stop && shoot && p.halt && p.halt.by === pin?.key ? p.halt : null, save = !stop && !p.load && p.style === 'cast' && p.halt && p.halt.by === pin?.key ? p.halt : null, guardKey = pin && !freed && !(save && !divers.some(d => d.who === save.who)) && (!away || !['root', 'pull'].includes(pin.soft)) ? pin : null, blocked = p.snare && divers.some(d => d.who === p.snare.who), hold = p.load ? `giữ sẵn nội tại để ${VERB[p.load.kind]} ${who} bằng ${p.load.sure} khi áp sát`  : guardKey && brake && divers.some(d => d.who === brake.who) ? (rest => `giữ ${held} để ngắt ${brake.key} của ${brake.who}${rest.length ? ` hoặc ${VERB[pin.soft]} ${either(rest)} khi áp sát` : ''}`)(divers.filter(d => d.who !== brake.who)) : guardKey ? `giữ ${held} để ${VERB[pin.soft]} ${who} khi ${part ? divers.length > 1 ? `áp sát, riêng ${part.who} thì chờ dùng xong ${part.key}` : `${part.who} áp sát và đã dùng ${part.key}` : 'áp sát'}` : away && !blocked ? `giữ ${away} để thoát khi ${who} áp sát` : freed ? `lùi lại ngay khi ${who} áp sát` : home ? `lùi về phía ${home} khi ${who} áp sát` : `lùi lại ngay khi ${who} áp sát`;
  // `lay`: bẫy đặt sẵn dưới chân, chỉ dặn khi câu này cũng nói ai áp sát.
  const set = p.lay ? `đặt sẵn bẫy ${p.lay.key} dưới chân, ` : '', watch = shoot || p.crowd && !away, wall = sturdy && !divers.some(d => d.who === sturdy) ? sturdy : null;
  // Lá chắn chặn khống chế của địch cũng làm hỏng chiêu cuối diện rộng: hai lời dặn gộp thành một câu.
  const bomb = p.bomb && {...p.bomb, veil: !p.bomb.dive && !p.bomb.zone && !p.bomb.bounce && p.spoil.find(x => x.kind === 'shield' && !heard(x)) || null};
  let first, bare, task, cleared = null;
  // Chiêu cuối vận ở chỗ khuất là cú vào giao tranh: dặn trước, rồi mới tới cách dồn những chiêu còn lại.
  const dusk = weak && p.dusk?.lead ? null : p.dusk, aside = !stop && !save && p.stream && p.halt && p.halt.by !== p.stream.lure ? p.halt : null;
  // Khống chế chính và chiêu cuối đã có việc thì chỉ dồn những chiêu còn lại.
  const taken = [save?.by, save?.prime, pin?.prime, p.bomb || p.volley || stop || p.salvo ? 'R' : null, away], rest = p.blasts.filter(k => !taken.includes(k));
  const focus = {title: thin ? `${burst ? 'Kết liễu' : 'Dồn chiêu vào'} ${t}` : 'Dồn chiêu vào tướng đứng gần nhất', why: thin ? `${upper(reason)}.` : p.melts ? `${upper(melt(p.melts))}.` : 'Địch không có mục tiêu mỏng.'};
  if (divers.length && watch) {
    first = bare = brief(...set ? [`${upper(anchor ?? 'giữ khoảng cách tối đa')}, ${set}${hold}.`, `${upper(set)}${hold}.`] : [], `${upper(anchor ?? 'giữ khoảng cách tối đa')}, ${hold}${shoot ? '' : ', sau đó dồn chiêu vào người này'}.`, `${upper(anchor ?? 'giữ khoảng cách tối đa')}, ${hold}.`, ...part && divers.length > 1 ? ['chờ dùng xong', 'chờ hết'].map(x => `${upper(anchor ?? 'giữ khoảng cách tối đa')}, ${hold.replace(`riêng ${part.who} thì chờ dùng xong ${part.key}`, `riêng ${part.who} ${x} ${part.key}`)}.`) : [], `${upper(hold)}.`);
    task = {title: `Giữ khoảng cách với ${divers[0].who}`, why: reachable(divers)};
    // Đang nấp ở chỗ khuất thì không dặn đứng cạnh ai nữa.
    if (dusk && !weak) { bare = first = brief(`${upper(hold)}, sau đó duy trì ${p.stream.key}.`, `${upper(hold)}.`); task = focus; }
  } else if (shoot && catcher && !weak) {
    first = bare = evade(catcher, wall); task = {title: `Tránh ${catcher.key} của ${catcher.who}`, why: `Chiêu này ${catches(catcher.kind, 'cả người đứng ở tuyến sau')}.`};
  } else if (weak) {
    first = bare = shoot ? `Đi sau ${sturdy ?? 'đồng đội'}, chỉ đánh tướng đứng gần nhất, không tiến lên trước.` : thin ? `Để đồng đội giao tranh trước, chỉ dồn chiêu vào ${t} khi ${t} đã thấp máu.` : 'Để đồng đội giao tranh trước, chỉ dồn chiêu vào mục tiêu đã thấp máu.'; task = focus;
  } else if (shoot) {
    // Gây ít sát thương nhưng vẫn tới được mình thì chưa phải là khó áp sát.
    const [c] = p.comers, lead = c ? `Đi sau ${sturdy ?? 'đồng đội'}` : `Địch khó áp sát bạn: tiến lên cùng ${sturdy ?? 'đồng đội'}`, back = c ? `, lùi lại khi ${c} áp sát` : '';
    first = brief(thin ? c === t ? `${lead}, đánh ${t} khi ${t} lao vào.` : `${lead}, đánh ${t} ngay khi vào tầm${back}.` : `${lead}, đánh tướng đứng gần nhất${back}.`); bare = first; task = {title: thin ? `Dồn sát thương vào ${t}` : 'Đánh tướng đứng gần nhất', why: thin ? `${upper(reason)}.` : 'Địch không có mục tiêu mỏng.'};
  } else if (p.stream) {
    const {key, lure, kind} = p.stream, told = live && p.flee && heard({who: t, key: p.flee}), block = lure && pin ? p.spoil.find(x => ['guard', 'shield'].includes(x.kind) && x.who === t && !heard(x)) : null, flee = !thin || told ? null : p.flee ?? block?.key ?? p.bar, own = k => k === flee ? `${k} của bạn` : k, hold = lure ? `dùng ${own(lure)} ${VERB[kind]} ${thin ? t : 'tướng đứng gần nhất'}${kind === 'pull' ? ' lại' : ''} rồi duy trì ${own(key)}` : `duy trì ${own(key)} lên ${thin ? t : 'tướng đứng gần nhất'}`;
    bare = `${upper(flee ? `khi ${t} đã dùng ${flee}, ${hold}` : told ? `khi ${t} hết chiêu thoát, ${hold}` : hold)}.`; first = thin ? brief(`${bare.slice(0, -1)}: ${reason}.`, bare) : brief(`Địch không có mục tiêu mỏng: ${hold}.`, bare); task = focus; cleared = block;
  } else if (thin) {
    // Tab Trong trận: chiêu thoát của mục tiêu đã dặn ở khối tướng địch đang mạnh thì không gọi tên chiêu lần nữa.
    // Mục tiêu không có chiêu thoát nhưng có chiêu chặn khống chế: chờ đúng chiêu đó.
    const told = live && p.flee && heard({who: t, key: p.flee}), block = p.bar && p.bar !== p.flee ? {who: t, key: p.bar} : null, flee = block?.key ?? (told ? null : p.flee), act = p.load ? flee ? `Tích sẵn nội tại, khi ${t} đã dùng ${flee} thì ${VERB[pin.kind]} bằng ${pin.key} rồi dồn chiêu` : told ? `Tích sẵn nội tại, khi ${t} hết chiêu thoát thì ${VERB[pin.kind]} bằng ${pin.key} rồi dồn chiêu` : `Tích sẵn nội tại, dùng ${pin.key} ${VERB[pin.kind]} ${t} rồi dồn chiêu` : save?.who === t ? `Giữ ${keep(pin, save.key)} để ngắt ${save.key} của ${t}, dồn chiêu ngay lúc đó` : save ? rest.length ? flee ? `Dồn ${join(rest)} vào ${t} khi ${t} đã dùng ${flee}` : `Dồn ${join(rest)} vào ${t} ngay khi ${t} vào tầm` : `Ngắt xong ${save.key} của ${save.who} thì dồn chiêu vào ${t}` : !pin ? flee ? `Dồn chiêu vào ${t} khi ${t} đã dùng ${flee}` : told ? `Dồn chiêu vào ${t} khi ${t} hết chiêu thoát` : `Dồn chiêu vào ${t} ngay khi ${t} vào tầm` : flee ? `Giữ ${keep(pin, flee)} tới khi ${t} đã dùng ${flee}, sau đó ${VERB[pin.kind]} ${t}${pin.kind === 'stasis' ? NEXT(pin.kind) : ' và dồn chiêu'}` : told ? `Khi ${t} hết chiêu thoát, dùng ${cast(pin)} ${VERB[pin.kind]}${NEXT(pin.kind, pin.prime)}` : `Dùng ${cast(pin)} ${VERB[pin.kind]} ${t}${NEXT(pin.kind, pin.prime)}`;
    first = brief(`${act}: ${reason}.`, `${act}.`); bare = `${act}.`; task = focus; if (block && act.includes(`đã dùng ${block.key}`)) cleared = block;
  } else if (p.load) { first = `Địch không có mục tiêu mỏng: tích sẵn nội tại, ${VERB[pin.kind]} tướng đứng gần nhất rồi dồn chiêu.`; bare = `Tích sẵn nội tại, ${VERB[pin.kind]} tướng đứng gần nhất rồi dồn chiêu.`; task = focus;
  } else if (p.melts) { first = `Dồn chiêu vào tướng đỡ đòn đứng gần nhất: ${melt(p.melts)}.`; bare = 'Dồn chiêu vào tướng đỡ đòn đứng gần nhất.'; task = focus;
  } else { first = 'Địch không có mục tiêu mỏng: dồn chiêu vào tướng đứng gần nhất, không dùng lên người đứng sau.'; bare = 'Dồn chiêu vào tướng đứng gần nhất.'; task = focus; }
  const then = dusk && !weak ? bare : null;
  if (then) { first = bare = duskLine(dusk); if (dusk.turn) task = {title: `Phản công khi ${join(dusk.turn.on)} lao vào`, why: `${join(dusk.turn.on)} đều tới được tuyến sau.`}; else if (dusk.lead) task = {title: `Mở giao tranh bằng ${dusk.key}`, why: 'Đội ta không có ai khác mở được giao tranh.'}; }
  // Phần đi đường đã dặn chờ tường chắn đạn của đối thủ; trong giao tranh tường đó còn che cho mục tiêu của mình.
  const shields = x => x.kind === 'wall' && pin && !shoot && thin && x.who !== t;
  // Chờ ở chỗ khuất tầm nhìn thì khó bị bắt từ xa.
  const caught = !(shoot && !divers.length && !weak) && catcher && !heard(catcher) && !(p.stream?.cut?.who === catcher.who && p.stream.cut.key === catcher.key) && [1 + Math.min(1, catcher.w * 0.4) - (then ? 0.4 : 0), evade(catcher, wall)];
  // Chiêu cuối đã dành cho người áp sát thì không dặn cách dùng nó lên người khác.
  const pledged = divers.length && watch && guardKey?.key === 'R';
  // Trước trận câu này nằm ở phần cuối trận; trong trận thì phần đó không hiện.
  const more = rank([
    then && [3, then], dusk && weak && [1.9, duskLine(dusk)], aside && !heard(aside) && [1.85, HOLDS.keep(aside)], live && !weak && p.avenge && [1.7, avengeLine(p.avenge)],
    p.known > 2 && !p.front && !p.ample && (!dusk || weak) && [2, TROUBLE.front], p.last && !heard(p.last) && [1.8, `Khi ${p.last.who} dùng ${p.last.key}, chuyển sang mục tiêu khác tới khi chiêu kết thúc.`], caught,
    save && save.who !== t && !heard(save) && [1.85, HOLDS.keep(save)], brake && !divers.length && !weak && [1.85, HOLDS.keep(brake)], p.lance && !weak && [p.many ? 1.4 : p.lance.by ? 1.5 : 1.6, lanceLine(p.lance)], p.juggle && [weak ? 1.2 : p.many ? 1.4 : 1.48, juggleLine(p, divers, home)], p.halt?.by === 'R' && !heard(p.halt) && [1.85, stop ? HOLDS.bow(stop) : HOLDS.recast(p.halt)], p.volley && [1.9, volleyLine(p.volley, t)], p.bomb && !weak && [p.bomb.dive ? 1.75 : p.bomb.zone ? 1.6 : 1.38, bombLine(bomb)], p.stream?.cut && !heard(p.stream.cut) && [!weak && dusk && p.stream.cutters.length > MANY ? 1.95 : 1.7, cutLine(p.stream, !weak && dusk)], p.chill.length > 0 && !weak && [1.55, chillLine(p.chill, p.doom, p.sweep)], p.doom && !p.chill.slice(0, 2).includes(p.doom) && !heard({who: p.doom, key: 'R'}) && [1.28, `Khi thấp máu, không đứng gần ${p.doom}: R của ${p.doom} ${reaps(p.sweep)}.`], p.load && thin && !weak && !(divers.length && watch) && (p.load.flash ? [1.62, p.ring ? `Dùng Tốc Biến tới gần rồi ${pin.key} ngay khi ${t} và ${p.ring.who} đứng gần nhau: ${STORED[pin.kind]} trúng cả nhóm.` : `Dùng Tốc Biến tới gần ${t} rồi ${pin.key} ngay: ${t} không có chiêu thoát.`] : p.ring && [1.35, `Dùng ${pin.key} khi cả ${t} và ${p.ring.who} đều trong tầm: ${STORED[pin.kind]} trúng cả nhóm.`]),
    p.undo && !heard(p.undo) && [1.58, TROUBLE.undo(p.undo)], p.spurs && !weak && !heard({who: p.spurs.who, key: p.spurs.by}) && [1.56, spurred(p.spurs.who, p.spurs)],
    p.salvo && [1.6, salvoLine(p.salvo, thin ? t : null)], p.soften && shoot && (!thin || p.many) && [1.95, softenLine(p.soften)], p.snare && !heard(p.snare) && [1.65, SPOIL.ground(p.snare, null, away)], p.snipe && thin && !weak && [1.4, snipeLine({...p.snipe, rush: p.snipe.still && divers.length > 1 ? names(divers.slice(0, 2)) : null}, t)],
    ...p.spoil.filter(x => !(cleared && x.who === cleared.who && x.key === cleared.key) && !(pledged && ['guard', 'immune', 'dodge'].includes(x.kind) && !divers.some(d => d.who === x.who)) && x !== bomb?.veil && SPOIL[x.kind] && x.kind !== 'ground' && (!heard(x) || shields(x)) && (x.kind === 'wall' ? shoot || pin : pin && (!shoot || p.bow) || x.who === divers[0]?.who)).slice(0, 1).map(x => [x.w + (x.kind !== 'immune' ? 0 : divers.some(d => d.who === x.who) ? 0.5 : p.stream && !away && p.comers.includes(x.who) ? 0.55 : 0), heard(x) ? `${x.key} của ${x.who} chắn được cho cả ${t}: chờ chiêu này hết rồi mới dùng ${pin.key}.` : SPOIL[x.kind](x, x.kind === 'wall' && shoot ? null : ['wall', 'mirror'].includes(x.kind) && p.bolts.includes(pin?.key) ? join(p.bolts) : pin?.key)]),
    ...p.deny.filter(x => x.w > 1 && !heard(x) && (shoot || x.kind === 'guard')).slice(0, 1).map(x => [1.5, HALT[x.kind](x)]), p.rescue && !heard(p.rescue) && thin && [1.4, TROUBLE.save({...p.rescue, to: t})],
    divers.length && !watch && [p.divers.length > 2 ? 1.9 : 1.3, `${upper(weak && p.load ? `giữ sẵn nội tại để ${VERB[p.load.kind]} ${who} khi áp sát` : weak && pin && pin.kind !== 'pull' && !shoot ? `giữ ${held} để ${VERB[pin.soft]} ${who} khi áp sát` : away && away !== pin?.key ? `giữ ${away} để thoát khi ${who} áp sát` : home ? `lùi về phía ${home} khi ${who} áp sát` : `giữ khoảng cách với ${who}`)}.`],
    p.renew && p.renew !== away && thin && !shoot && !weak && (live || p.divers.length > 1) && [1.36, renewLine(p)], p.curb && !heard(p.curb) && [1.25, curbLine(p.curb)], shoot && (divers.length || catcher) && [thin ? p.many ? 1.45 : 0.9 : 1.35, thin ? p.divers.some(d => d.who === t) ? `Khi ${t} đã lao vào và dùng hết chiêu, dồn sát thương vào ${t}.` : `${p.latch ? `Dùng ${cast(p.latch)} lên` : 'Đánh'} tướng đứng gần nhất, chuyển sang ${t} khi ${t} vào tầm.` : 'Địch không có mục tiêu mỏng: đánh tướng đứng gần nhất, không tiến sâu.'],
    !shoot && p.opener && !weak && [1, `Để ${p.opener.who} mở giao tranh bằng ${p.opener.key}, sau đó bạn mới dồn chiêu.`], p.saver && (p.saver.who !== helper || !watch || !divers.length) && [0.95, SAVES[p.saver.kind](p.saver)],
  ]);
  // Màn hình chỉ hiện ba câu đầu: chiêu cuối hoặc khống chế chính đã được giao việc thì câu giao việc phải nằm trong đó.
  const jobs = [save && HOLDS.keep(save), aside && HOLDS.keep(aside), p.volley ? volleyLine(p.volley, t) : stop ? HOLDS.bow(stop) : p.bomb ? bombLine(bomb) : p.salvo && thin && !p.many ? salvoLine(p.salvo, t) : p.lance && !weak && !p.many ? lanceLine(p.lance) : null].filter(l => more.includes(l));
  if (jobs.some(l => more.indexOf(l) > 1)) { const rest = more.filter(l => !jobs.includes(l)); more.splice(0, more.length, ...rest.slice(0, 2 - jobs.length), ...jobs, ...rest.slice(2 - jobs.length)); }
  // `spent`: chiêu đã có việc (chiêu cuối, hoặc khống chế chính dùng lên mục tiêu hay giữ lại để ngắt) nên không dặn giữ lại để tự vệ; `once`: không câu phối hợp nào giao thêm việc cho chiêu này. Chỉ tính khi câu giao việc thật sự được hiện.
  const group = p.bomb && more.slice(0, 2).includes(bombLine(bomb)) ? bomb : null, once = p.volley?.key ?? stop?.by ?? group?.key ?? dusk?.key ?? null, busy = !shoot && pin && !p.load && !p.stream && !weak && (save || thin && !(divers.length && watch)) ? pin.key : null;
  const spent = [group?.dive ? null : once ?? (p.load && thin && !weak && !(divers.length && watch) && pin.key === p.load.ult ? pin.key : null), busy].filter(Boolean);
  const laid = set && first.includes(set.trim()) || set && first.startsWith(upper(set)) ? p.lay.key : null;
  return {lines: [first, ...more], spent: spent.length ? spent : null, once: laid ? [laid, once].filter(Boolean) : once, stream: p.stream?.key ?? null, dusk: dusk && {key: dusk.key, who: dusk.by?.who ?? null}, bare, task, lasts: shoot ? shootLater(p, catcher, home) : dusk?.seen ? seenLine(dusk) : laterLine(p), ...dusk && !weak && {deed: dusk.turn ? `Nấp cạnh ${dusk.turn.ward}, phản công bằng ${dusk.key} khi ${dusk.turn.on.join(' và ')} lao vào.` : dusk.lead ? `Mở giao tranh bằng ${dusk.key} từ chỗ khuất, nhắm vào ${dusk.on}${dusk.next ? ` và ${dusk.next}` : ''}, sau đó duy trì ${p.stream.key}.` : `Vào giao tranh cùng lúc với ${dusk.by.who}, duy trì ${p.stream.key} giữa đội hình địch.`}, ...(shoot || p.stream) && !(dusk && !weak) && {deed: `Gây sát thương đều từ ${helper ? `cạnh ${helper}` : sturdy ? `sau ${sturdy}` : 'xa'}, ${divers.length ? `sống sót khi ${who} áp sát` : thin ? `hạ ${t} khi ${t} vào tầm` : 'hạ tướng đứng gần nhất trước'}.`}, ...!shoot && {steady: `Dồn chiêu từ ${helper ? `cạnh ${helper}` : sturdy ? `sau ${sturdy}` : 'xa'}, ${divers.length ? `sống sót khi ${who} áp sát` : thin ? `hạ ${t} trước` : 'hạ tướng đứng gần nhất trước'}.`}, kind: shoot ? 'carry' : 'cast', guard: {act: guardKey ? `Giữ ${pin.key} chờ sẵn` : 'Đề phòng', who: [], rush: p.divers.map(x => x.who), why: null}};
}
/** Địch có chiêu soi được bụi cỏ: nấp không kỹ là mất hiệu ứng hoảng sợ. */
const seenLine = ({key, seen}) => brief(`${seen.key} của ${seen.who} soi được bụi cỏ: đổi chỗ nấp trước khi vận ${seen.key === key ? `${key} của bạn` : key}, bị nhìn thấy thì chiêu này không làm hoảng sợ.`);
/** Chiêu cuối vận ở chỗ khuất tầm nhìn: vào cùng lúc với ai, dịch chuyển tới ai. */
const duskLine = ({key, on, next, by, turn}) => {
  if (turn) return brief(...[' tầm nhìn', ''].map(place => `Nấp ở chỗ khuất${place} gần ${turn.ward}, vận ${key} ngay khi ${turn.on.join(' và ')} lao vào: cả nhóm hoảng sợ.`));
  const own = by?.key === key ? `${key} của bạn` : key, go = (who, place = ' tầm nhìn') => `vận ${own} ở chỗ khuất${place} rồi dịch chuyển vào ${who}: cả nhóm hoảng sợ.`;
  return by ? brief(`Khi ${by.who} mở giao tranh bằng ${by.key}, ${go(on)}`, `Khi ${by.who} mở giao tranh, ${go(on)}`, `Khi ${by.who} mở giao tranh, ${go(on, '')}`) : brief(...next ? [upper(go(`giữa ${on} và ${next}`))] : [], upper(go(on)));
};
/** Chiêu cuối gây sát thương cả hàng: bắn đúng lúc nào, nhắm ai. */
const lanceLine = ({key, twice, by, on, row, mirror}) => {
  const why = twice ? 'chiêu này trúng cả lúc bay đi lẫn lúc quay về' : 'chiêu này xuyên qua mọi người trên đường bay', after = mirror ? ` và ${mirror.who} đã dùng ${mirror.key}` : '';
  const head = by ? `Khi ${by.who} khống chế cả nhóm bằng ${by.key}${after}, bắn ${by.key === key ? `${key} của bạn` : key} xuyên cả nhóm` : on ? `Bắn ${key} từ xa kết liễu ${on} khi ${on} thấp máu${after}` : `Bắn ${key} khi ${row[0]} và ${row[1]} đứng thẳng hàng${mirror ? `, ${mirror.who} đã dùng ${mirror.key}` : ''}`;
  return brief(`${head}: ${why}.`, `${head}.`);
};
/** Vật phải đi bắt lại trong giao tranh: bắt ở phía nào, bỏ ở phía nào. */
const juggleLine = ({juggle: {key, wall}}, divers, home) => divers.length ? brief(`Chỉ bắt rìu rơi gần ${home && !divers.some(d => d.who === home) ? home : 'đồng đội'}, bỏ rìu rơi về phía ${names(divers.slice(0, 2))}.`) : wall ? `Không đi qua ${wall} để bắt rìu: bỏ rìu đó rồi dùng lại ${key}.` : 'Chỉ bắt rìu rơi ở phía đội ta, bỏ rìu rơi giữa đội địch.';
/** Chiêu cuối có nhiều lượt bắn: bắn dần từ xa trước khi hai đội lao vào nhau. */
const salvoLine = ({key, by, mirror}, t) => {
  const aim = t ? `cấu rỉa ${t}` : 'vào tướng đứng gần nhất', head = t ? `Trước giao tranh, bắn ${key} từ xa ${aim}` : `Tích đủ lượt ${key}, bắn dần ${aim} trước khi giao tranh`;
  return mirror ? brief(`${head} khi ${mirror.who} đã dùng ${mirror.key}: chiêu này phản lại đạn.`, `${head} khi ${mirror.who} đã dùng ${mirror.key}.`) : by && t ? brief(`${head}, chọn góc không bị ${by} chắn.`, `${head}.`) : `${head}.`;
};
/** Chiêu giảm giáp, kháng phép dùng lên tướng đỡ đòn thì cả đội đánh mạnh hơn. */
const softenLine = ({key, armor, magic}) => `Dùng ${key} lên tướng đứng gần nhất: ${[armor && 'giáp', magic && 'kháng phép'].filter(Boolean).join(' và ')} của tướng này giảm, cả đội gây thêm sát thương.`;
/** Chiêu cuối khống chế bắn từ rất xa để mở giao tranh: nhắm ai, chờ chiêu nào, ai đứng chắn được. */
const volleyLine = ({key, kind, flee, by}, t) => { const shot = flee ? `Khi ${t} đã dùng ${flee}, bắn ${flee === key ? `${key} của bạn` : key} từ xa ${VERB[kind]} ${t}` : `Bắn ${key} từ xa ${VERB[kind]} ${t} để mở giao tranh`; return brief(`${shot}${by ? `, chọn góc không bị ${by} chắn` : ''}.`, `${shot}.`); };
const bounceLine = ({key, prime, dive, on: [a, b], bar, by}) => bar ? by ? brief(`Khi ${by.who} dùng ${by.key} và ${bar.who} đã dùng ${bar.key}, dùng ${cast({key, prime}, by.key)}: chiêu này nảy qua lại giữa ${a} và ${b}.`, `Khi ${bar.who} đã dùng ${bar.key}, dùng ${cast({key, prime}, bar.key)}: chiêu này nảy qua lại giữa ${a} và ${b}.`) : dive ? brief(`Khi ${a} và ${b} cùng áp sát và ${bar.who} đã dùng ${bar.key}, dùng ${cast({key}, bar.key)} ngay: chiêu này nảy qua lại giữa hai người.`) : brief(`Khi ${bar.who} đã dùng ${bar.key}, dùng ${cast({key, prime}, bar.key)} lên ${a} lúc ${b} đứng cạnh: chiêu này nảy qua lại giữa hai người.`, `Khi ${bar.who} đã dùng ${bar.key}, dùng ${key} lên ${a} lúc ${b} đứng cạnh: chiêu này nảy qua lại.`) : by ? brief(`Khi ${by.who} khống chế cả nhóm bằng ${by.key}, dùng ${cast({key, prime}, by.key)}: chiêu này nảy qua lại giữa ${a} và ${b}.`, `Khi ${by.who} dùng ${by.key}, dùng ${cast({key, prime}, by.key)}: chiêu này nảy qua lại giữa ${a} và ${b}.`)
  : dive ? `Khi ${a} và ${b} cùng áp sát, dùng ${key} ngay: chiêu này nảy qua lại giữa hai người.` : brief(`Dùng ${cast({key, prime})} lên ${a} khi ${b} đứng cạnh: chiêu này nảy qua lại, mục tiêu đứng một mình chịu ít lượt hơn.`, `Dùng ${cast({key, prime})} lên ${a} khi ${b} đứng cạnh: chiêu này nảy qua lại giữa hai người.`);
const bombLine = ({key, kind, zone, dive, on: [a, b], veil, ...more}) => more.bounce ? bounceLine({key, dive, on: [a, b], ...more}) : zone ? dive ? `Dùng ${key} khi ${a} và ${b} cùng áp sát, sau đó nhảy giữa hai rìa để né: trong vùng, bạn được tàng hình.` : `Dùng ${key} khi cả ${a} và ${b} đều trong tầm, sau đó giao tranh trong vùng và nhảy giữa hai rìa để né.` : veil ? brief(`Chờ ${veil.who} dùng ${veil.key} rồi mới dùng ${key === veil.key ? `${key} của bạn` : key} ${VERB[kind]} cả ${a} và ${b}: lá chắn đó chặn khống chế.`, `Chờ ${veil.who} dùng ${veil.key} rồi mới dùng ${key === veil.key ? `${key} của bạn` : key} ${VERB[kind]} cả ${a} và ${b}.`) : dive ? `Dùng ${key} khi ${a} và ${b} cùng áp sát: chiêu này ${VERB[kind]} cả hai.` : `Dùng ${key} khi cả ${a} và ${b} đều trong tầm: chiêu này ${VERB[kind]} cả nhóm.`;
/** Quá số này thì chờ từng người dùng hết chiêu ngắt là không kịp. */
const MANY = 3;
const cutLine = ({key, cut, cutters = []}, dusk = null) => dusk && cutters.length > MANY ? `Phần lớn đội địch ngắt được ${key}: chỉ duy trì ${key} ngay sau ${dusk.key}, khi cả nhóm còn hoảng sợ.` : cut.clear ? `Đứng ngoài tầm ${cut.key} của ${cut.who} khi duy trì ${key}: chiêu này ngắt được ${key}.` : `Chờ ${cut.who} dùng ${cut.key} rồi mới duy trì ${key === cut.key ? `${key} của bạn` : key}: chiêu này ngắt được ${key === cut.key ? `${key} của bạn` : key}.`;
/** Chiêu kết liễu của địch: nhắm thẳng thì không né được; quét một vùng (`sweep`) thì ra khỏi vùng là tránh được. */
const reaps = sweep => sweep ? 'quét cả vùng trước mặt, mạnh gấp đôi lên người thấp máu' : 'kết liễu ngay, không né được';
const chillLine = (l, doom, sweep) => l.slice(0, 2).includes(doom) ? `Vừa lùi vừa bắn khi ${doom} tiến tới${sweep ? '' : ', nhất là lúc bạn thấp máu'}: R của ${doom} ${reaps(sweep)}.` : `Vừa lùi vừa bắn khi ${l.slice(0, 2).join(' hoặc ')} tiến tới: đòn đánh làm chậm, ${l.length > 1 ? 'hai tướng này' : 'tướng này'} không có chiêu lướt.`;
/** Chiêu cuối khóa mục tiêu từ rất xa: kết liễu ai, và ai đứng giữa thì hỏng. Cả chiêu của mục tiêu (`wait`) lẫn tường chắn đạn của người khác (`wall`) đều phải chờ. */
const snipeLine = ({key, by, wall, wait, rush}, t) => wait ? brief(...wall && wall.who !== t ? [`Chỉ dùng ${yours(key, wait.key)} kết liễu ${t} khi ${t} đã dùng ${wait.key} và ${wall.who} đã dùng ${wall.key}${rush ? `, ${rush} ở xa` : ''}.`, `Chỉ dùng ${yours(key, wait.key)} kết liễu ${t} khi ${t} đã dùng ${wait.key} và ${wall.who} đã dùng ${wall.key}.`] : [], rush ? `Chỉ dùng ${yours(key, wait.key)} kết liễu ${t} khi ${t} đã dùng ${wait.key} và ${rush} ở xa: bạn phải đứng yên để ngắm.` : `Dùng ${yours(key, wait.key)} kết liễu ${t} khi ${t} thấp máu và đã dùng ${wait.key}: chiêu này ${wait.block ? 'chặn' : `giúp ${t} né`} được ${yours(key, wait.key)}.`, `Chỉ dùng ${yours(key, wait.key)} kết liễu ${t} khi ${t} đã dùng ${wait.key}.`) : rush ? brief(`Chỉ dùng ${key} kết liễu ${t} khi ${rush} ở xa${wall ? `, ${wall.who} đã dùng ${wall.key}` : ''}: bạn phải đứng yên để ngắm.`, `Chỉ dùng ${key} lên ${t} khi ${rush} ở xa: bạn phải đứng yên để ngắm.`) : wall ? brief(`Dùng ${key} kết liễu ${t} khi ${t} thấp máu và ${wall.who} đã dùng ${wall.key}: chiêu này chặn mọi đạn bay tới.`, `Dùng ${key} kết liễu ${t} khi ${wall.who} đã dùng ${wall.key}: chiêu này chặn đạn bay tới.`) : brief(`Dùng ${key} kết liễu ${t} khi ${t} thấp máu, ${by ? `chọn góc không bị ${by} chắn` : 'chọn góc không có ai chắn'}: chiêu này trúng người đầu tiên.`, `Dùng ${key} kết liễu ${t} khi ${t} thấp máu${by ? `, tránh để ${by} chắn` : ''}.`);
const avengeLine = ({who, mate}) => `${who} vừa hạ gục ${mate} thì dồn hạ ${who} ngay để ${mate} hồi sinh.`;
/** Hạ gục xong thì chiêu lướt hồi lại: đi tiếp hay rút ra đều được. */
const renewLine = ({renew, target: t, second}) => `Hạ gục ${t} xong, ${renew} hồi lại ngay: dùng ${renew} ${second ? `chuyển sang ${second} hoặc ` : 'để '}rút ra.`;
/** Cuối trận của người gây sát thương đều từ xa: hồi sinh được đồng đội thì đó là việc đáng giá nhất, sau đó là ai bắt được mình. */
function shootLater({target: t, thin, divers, avenge}, catcher, home) {
  if (avenge) return brief(`Thời gian chờ hồi sinh lúc này rất dài: ${avenge.who} vừa hạ gục ${avenge.mate} thì dồn hạ ${avenge.who} ngay để ${avenge.mate} hồi sinh.`, avengeLine(avenge));
  if (divers.length) return laterLine({target: t, thin, divers});
  if (catcher) return `Không đi trước đội khi ${catcher.who} còn ${catcher.key}: bị bắt lúc này rất dễ dẫn tới thua trận.`;
  return thin ? `Ép trụ từ sau ${home ?? 'đồng đội'}, hạ ${t} khi ${t} tiến lên giữ trụ.` : `Hạ tướng đỡ đòn cần nhiều thời gian: đánh liên tục từ sau ${home ?? 'đồng đội'}, không tiến lên trước.`;
}
/** Chiêu móc đưa địch về giữa đội mình: kéo ai, không kéo ai, phải chờ chiêu nào. */
function reelLines({reel: {key, lure, spoil}, target: t, thin, near, flee: slip, still, hush, halt}, heard) {
  // Đã có câm lặng chặn chiêu thoát ngay khi kéo trúng thì không phải chờ chiêu đó nữa.
  const flee = hush?.who === t ? null : slip;
  // Chiêu cản đã nhắc ở phần đi đường thì chỉ dặn gọn lại: vẫn phải chờ.
  const bars = spoil.filter(s => ['shield', 'guard', 'wall', 'mirror', 'immune'].includes(s.kind) && (s.who === t || ['shield', 'wall'].includes(s.kind))), fresh = bars.filter(s => !heard(s)), x = fresh.find(s => s.who === t) ?? fresh[0], also = x && x.who !== t ? bars.find(s => s.who === t) : null, told = x ? null : bars[0], wait = told ? ` khi ${told.who} đã dùng ${told.key}` : '', prey = thin && !near && halt?.by !== key;
  const ban = lure && `${lure.key} của ${lure.who} ${VERB[lure.kind]} cả nhóm`;
  return [
    prey && x && also && brief(`Chờ ${x.who} dùng ${x.key} và ${t} dùng ${also.key} rồi mới dùng ${yours(key, x.key, also.key)} kéo ${t}: cả hai chiêu này chặn được chiêu móc.`),
    prey && x && !also && brief(`Chờ ${x.who} dùng ${x.key} rồi mới dùng ${yours(key, x.key)} kéo ${t}: chiêu này chặn ${['wall', 'mirror'].includes(x.kind) ? 'mọi đạn bay tới' : 'khống chế'}.`),
    lure ? prey && !x && !flee ? brief(`Dùng ${yours(key, told?.key)} kéo ${t}${wait}, không kéo ${lure.who} vào đội ta: ${ban}.`, `Không kéo ${lure.who} vào đội ta: ${ban}.`) : `Không kéo ${lure.who} vào đội ta: ${ban}.` : prey && !x && (flee ? `Chỉ dùng ${yours(key, flee)} kéo ${t} khi ${t} đã dùng ${flee}.` : told ? `Chỉ dùng ${yours(key, told.key)} kéo ${t}${wait}: chiêu này chặn ${['wall', 'mirror'].includes(told.kind) ? 'mọi đạn bay tới' : 'khống chế'}.` : hush?.who === t ? brief(`Dùng ${key} kéo ${t} khi ${t} tiến lên, trúng thì dùng ${hush.key} câm lặng ngay: ${t} không kịp dùng ${hush.flee} để thoát.`, `Dùng ${key} kéo ${t} khi ${t} tiến lên, trúng thì dùng ${hush.key} câm lặng ngay.`) : !still || heard.text.includes(`${t} không có chiêu thoát`) ? `Dùng ${key} kéo ${t} ngay khi ${t} tiến lên trước đồng đội.` : `Dùng ${key} kéo ${t} khi ${t} tiến lên: ${t} không có chiêu thoát.`),
  ].filter(Boolean);
}
/** Kéo trúng người còn chiêu thoát thì phải câm lặng ngay, nếu không họ thoát trước khi bị hạ gục. */
const hushLine = ({key, who, flee}) => `Kéo trúng ${who} thì dùng ${yours(key, flee)} câm lặng ngay: ${who} không kịp dùng ${flee} để thoát.`;
const curbLine = x => x.kind === 'blind' ? `Dùng ${x.key} lên ${x.who} khi ${x.who} bắt đầu đánh: đòn đánh sẽ trượt.` : `Dùng ${x.key} lên ${x.who}: đây là người dựa vào đòn đánh nhiều nhất bên địch.`;

/** Cuối trận của người bảo vệ: ai bắt được người đang giữ thì phải biết họ ở đâu; không có ai thì được đi trước. */
function guardLater({divers, comers, grabs, tough}, ward) {
  if (divers.length) return `Không rời ${ward} khi chưa rõ vị trí ${names(divers.slice(0, 2))}: mất ${ward} lúc này rất dễ dẫn tới thua trận.`;
  const [x] = grabs, [c] = comers;
  if (x) return tough ? `Đi trước ${ward} khi cả đội di chuyển: ${x.key} của ${x.who} bắt được ${ward} từ xa.` : `Cùng ${ward} đi sau đội: ${x.key} của ${x.who} bắt được ${ward} từ xa.`;
  if (c) return `Không rời ${ward} khi chưa rõ vị trí ${c}: mất ${ward} lúc này rất dễ dẫn tới thua trận.`;
  return `Địch khó bắt được ${ward}: đi cùng ${ward} ép trụ, không để ${ward} đứng một mình khi địch biến mất.`;
}
/** Cuối trận của người mở giao tranh: hạ xong mục tiêu thì quay về hay lấy gì. */
const openLater = ({target: t, near, divers: [d], ward, follow}) => d && ward ? `Mở giao tranh xong thì quay về cạnh ${ward}, không truy đuổi: ${d.who} còn sống là còn bắt được ${ward}.` : near ? `Chỉ mở giao tranh khi ${follow ?? 'đồng đội'} ở ngay phía sau: địch không có mục tiêu mỏng để hạ nhanh.` : `Hạ gục ${t} xong thì lấy ngay Baron hoặc trụ, không truy đuổi những người còn lại.`;

/** Người bảo vệ có chiêu cuối làm cả nhóm ngưng đọng: chiêu đó để làm gì, chiêu còn lại dành cho ai, và lúc nào đồng đội mới được dồn sát thương. */
function freezeLines(p, heard, me) {
  const {freeze: {halt, on: [a, b], dive}, turn, divers, opener, pin, sturdy} = p, ward = p.ward ?? 'đồng đội', r = pin.key, left = divers.find(d => d.who !== a && d.who !== b), worst = p.heavy ?? p.grabs[0], come = opener ? `${opener.who} kịp áp sát` : 'cả đội kịp vào tầm';
  const first = halt ? brief(`Đứng cạnh ${ward}, giữ ${r} để ngắt ${halt.key} của ${halt.who}, không bắn sớm hơn.`) : dive ? `Đứng cạnh ${ward}, giữ ${r} để làm ngưng đọng ${b ? `${a} và ${b} khi cả hai áp sát` : a ? `${a} khi áp sát` : `người áp sát ${ward}`}.`
    : brief(`Đứng cạnh ${ward}, dùng ${r} khi ${a} và ${b} đứng gần nhau: cả hai ngưng đọng, ${come}.`, `Dùng ${r} khi ${a} và ${b} đứng gần nhau: cả hai ngưng đọng, ${come}.`);
  const pinch = turn && (left ? brief(`Dùng ${turn.key} làm chậm ${left.who} khi áp sát: phía sau ${left.who} có tường hoặc người khác thì chiêu này ${VERB[turn.kind]}.`) : b ? brief(`Khi ${r} vừa tan, dùng ${turn.key} lúc ${a} và ${b} đứng thẳng hàng để ${VERB[turn.kind]} cả hai.`) : a && !halt ? `Khi ${r} vừa tan, dùng ${turn.key} nếu phía sau ${a} có tường hoặc người khác để ${VERB[turn.kind]} tiếp.` : brief(`Dùng ${turn.key} khi ${halt?.who ?? p.target} đứng gần tường hoặc thẳng hàng với người khác để ${VERB[turn.kind]}.`));
  const after = halt ? null : dive ? a && p.ward && !p.undying && brief(`${r} làm ngưng đọng cả đồng đội: dùng lên cả ${ward} khi ${ward} sắp bị hạ gục.`) : opener ? brief(`Khi ngưng đọng, địch không nhận sát thương: ${opener.who} chỉ dùng ${opener.key} lúc ${opener.key === r ? `${r} của bạn` : r} vừa tan.`) : `Khi ngưng đọng, địch không nhận sát thương: cả đội chỉ dồn chiêu lúc ${r} vừa tan.`;
  const spoil = p.spoil.find(x => x.kind === 'shield' && !heard(x)), loose = p.grabs.find(g => !heard(g) && ![a, b, left?.who].includes(g.who)), dodge = loose && evade(loose, sturdy === me ? null : sturdy), frail = p.known > 2 && !p.front && 'Đội không có tướng đỡ đòn: lùi lại cùng cả đội khi địch tiến lên, không đứng chắn phía trước.';
  const acts = {...Object.fromEntries((halt || dive ? [a, b] : []).filter(Boolean).map(n => [n, `Giữ ${r} chờ sẵn`])), ...left && turn && {[left.who]: `Giữ ${turn.key} chờ sẵn`}}, who = Object.keys(acts).slice(0, 2);
  const more = dive || halt ? [pinch, frail, loose?.w >= 1.5 && dodge, spoil && turn && SPOIL.shield(spoil, turn.key), after, dodge] : [pinch, after];
  return {
    lines: [first, ...new Set(more.filter(Boolean))], bare: first, kind: 'peel', ward: p.ward, near: false, keys: [r, ...turn ? [turn.key] : []],
    task: !dive && !halt && !divers.length ? {title: `Giữ chân ${a} và ${b}`, why: 'Hai tướng này mỏng: cả đội kịp tới thì hạ gục được ngay khi hết ngưng đọng.'} : {title: `Bảo vệ ${ward}`, why: divers.length ? reachable(divers) : worst ? `${worst.key} của ${worst.who} là khống chế nguy hiểm nhất với ${ward}.` : p.ward ? `${ward} là nguồn sát thương chính của đội.` : null},
    guard: {acts, act: 'Đề phòng', who: who.length ? who : worst ? [worst.who] : [], rush: divers.map(d => d.who), why: who.length || !worst ? null : `Có khống chế nguy hiểm nhất với ${ward}: ${worst.key}.`}, lasts: guardLater(p, ward),
  };
}
/** Hỗ trợ bảo vệ: giữ ai, chiêu nào dành cho chiêu nào của địch. */
function guardLines(p, heard, me, weak) {
  const {pin, divers, tools: k, opener} = p, ward = p.ward ?? 'đồng đội', kept = CHAIN[me] ? 'E và Q' : pin?.key, who = either(divers), locks = [...p.grabs, ...p.heavy && !p.grabs.some(x => x.who === p.heavy.who) ? [p.heavy] : []], used = new Set(), out = [];
  const add = (key, text) => { if (key && !used.has(key) && text) { used.add(key); out.push(text); } }, next = () => locks.find(x => !out.some(l => l.includes(`${x.key} của ${x.who}`) || l.includes(`${x.who} dùng ${x.key}`)));
  if (divers.length) add(pin?.key, pin && `giữ ${kept} để ${VERB[pin.soft]} ${who} khi áp sát`);
  // Một chiêu khống chế cho người nguy hiểm nhất (hoặc để ngắt), chiêu nhảy về cạnh người đang giữ dành cho người áp sát còn lại.
  const {parry, lift, jump} = p, stop = p.halt?.by === 'R' && !heard(p.halt) ? p.halt.who : null, apart = jump?.apart;
  if (jump && pin) out[0] = `giữ ${kept} để ${VERB[pin.soft]} ${divers[0].who} khi áp sát`;
  if (lift && divers.length && pin) out[0] = `${out[0]}, ${lift} nối R ngay`;
  const leapTo = () => jump && add(jump.key, apart ? `khi ${jump.who} áp sát, dùng ${jump.key} tới cạnh ${ward} rồi đứng chắn giữa` : `nếu bị tách khỏi ${ward}, dùng ${jump.key} tới cạnh ${ward} ngay khi ${jump.who} áp sát`);
  if (apart) leapTo();
  // Phần đường đã nói chắn chiêu nào thì khiên có việc rồi, không hứa thêm lần nữa.
  if (parry && !heard({who: parry.who, key: parry.vs})) add(parry.key, parryText(parry, ward)); else if (parry) used.add(parry.key);
  if (!apart) leapTo();
  let x = next();
  if (x) {
    add(k.guard, `dùng ${k.guard} lên ${ward} khi ${x.who} dùng ${x.key}: chiêu này chặn khống chế`);
    x = next(); if (x) add(k.cleanse, `giữ ${k.cleanse} để giải khống chế cho ${ward} khi ${x.who} dùng ${x.key}`);
    x = locks.find(l => l.bolt && l === next()); if (x) add(k.wall, `giữ ${k.wall} để chặn ${x.key} của ${x.who}`);
  }
  x = next();
  // Có hai người áp sát thì chia chiêu: khống chế cho người nguy hiểm nhất, chiêu cứu mạng cho người còn lại.
  const {spare, halt, answers, reel} = p, free = answers.find(a => a.kind === 'cleanse'), split = divers.length > 1 && pin && !k.save && spare, tied = halt && halt.by === spare?.key, busy = tied && !heard(halt);
  const second = divers.length > 1 && pin && k.save && k.save !== pin.key ? divers[1].who : null;
  // Không có chiêu cứu mạng thì chiêu khống chế thứ hai dành cho người còn lại; chỉ có một người thì đẩy chính người đó ra xa.
  if (busy) add(spare.key, `giữ ${spare.key} để ngắt ${halt.key} của ${halt.who}`);
  // Người áp sát nguy hiểm nhất cũng là người phải đứng vận chiêu: khống chế chính để dành cho đúng lúc đó.
  const ends = halt && !busy && (divers[0]?.who === halt.who || stop) && pin && !heard(halt);
  if (split) { out[0] = `giữ ${kept} để ${VERB[pin.soft]} ${divers[0].who} khi áp sát`; if (!tied) add(spare.key, `dành ${spare.key} để ${doing(spare.kind)} ${divers[1].who}`); }
  else if (divers.length && spare && !tied && !k.save && !heard({who: divers[0].who, key: 'áp sát'}) && ['push', 'knockup'].includes(spare.kind)) add(spare.key, `sau khi ${VERB[pin.soft]}, dùng ${spare.key} đẩy ${divers[0].who} ra xa ${ward}`);
  if (ends) { out[used.has(pin.key) ? 0 : out.length] = `giữ ${kept} để ngắt ${halt.key} của ${halt.who}`; if (!used.has(pin.key)) { used.add(pin.key); out.unshift(out.pop()); } }
  else if (halt && !busy && !heard(halt)) add('ngắt', `dùng ${halt.by} ngắt ${halt.key} của ${halt.who}`);
  // Chiêu này chỉ giải khống chế cho chính mình: không phải cách bảo vệ người đang giữ, nên việc của chiêu khống chế đứng trước.
  if (free && !heard(free.to[0]) && out.length < 3) { if (!out.length) add(pin?.key, pin && `giữ ${kept} để ${VERB[pin.soft]} người áp sát ${ward}`); add(free.key, `giữ ${free.key} để tự giải ${free.to[0].key} của ${free.to[0].who}`); }
  if (second) { out[0] = `giữ ${kept} để ${VERB[pin.soft]} ${divers[0].who} khi áp sát`; add(k.save, `dành ${k.save} cho lúc ${second} dồn sát thương vào ${ward}`); }
  add(k.save, k.back ? divers.length ? `giữ ${k.save} để hồi sinh ${ward} khi ${who} dồn sát thương` : x && `giữ ${k.save} để hồi sinh ${ward} khi trúng ${x.key} của ${x.who}` : divers.length ? `giữ ${k.save} để cứu ${ward} khi ${who} dồn sát thương` : x ? `giữ ${k.save} để cứu ${ward} khi trúng ${x.key} của ${x.who}` : null);
  x = next(); if (x) add(k.shield, `dùng ${k.shield} tạo lá chắn cho ${ward} khi ${x.who} dùng ${x.key}`);
  if (k.haste && p.hits) add(k.haste, `dùng ${k.haste} lên ${ward} khi ${ward} bắt đầu đánh để tăng tốc độ đánh`);
  // Có chiêu móc thì khống chế tầm gần để nối ngay sau khi kéo, không chạy theo chiêu cuối của đồng đội.
  const hooking = reel && halt?.by === reel.key;
  if (!divers.length && pin && reel?.then?.key === pin.key && halt?.by !== pin.key && !hooking) add(pin.key, `kéo trúng ${p.thin && !p.near ? p.target : 'địch'} thì dùng ${pin.key} ${VERB[pin.kind]} ngay`);
  // Đang yếu thì giữ khống chế cho người đang bảo vệ, không lao theo pha mở giao tranh.
  if (!divers.length && pin && opener && !reel && !weak) add(pin.key, `dùng ${pin.key} nối tiếp ${opener.key} của ${opener.who} để ${VERB[pin.kind]} thêm`);
  // Còn chỗ thì nêu chiêu bắt được người ở tuyến sau mà chưa ai lo: đứng cạnh đồng đội cũng phải tránh chiêu đó.
  if (!out.length) add(pin?.key, pin && `giữ ${kept} để ${VERB[pin.soft]} người áp sát ${ward}`);
  // Người đỡ đòn đứng trước để nhận thay: chỉ đứng sau người khác khi chiêu dừng ở người đầu tiên, không đứng ngoài tầm.
  const {sturdy} = p, loose = p.grabs.find(g => (!p.tough || g.stops && sturdy && sturdy !== me && sturdy !== g.who) && !heard(g) && !out.some(l => l.includes(`${g.key} của ${g.who}`) || l.includes(`${g.who} dùng ${g.key}`)) && !divers.slice(0, 2).some(d => d.who === g.who));
  if (loose && out.length < 3) { const s = evade(loose, sturdy === me ? null : sturdy); add('né', s[0].toLowerCase() + s.slice(1, -1)); }
  // Hai câu này trận nào cũng đúng, chỉ nói khi chưa có gì cụ thể hơn.
  if (out.length < 2) { add(k.shield, `dùng ${k.shield} tạo lá chắn cho ${ward} khi ${ward} tiến lên`); add(k.mend, `hồi máu cho ${ward} trước những đồng đội khác`); } add(pin?.key, pin && `giữ ${kept} để ${VERB[pin.soft]} người áp sát ${ward}`);
  const [one = 'không rời ra một mình', ...rest] = out, spoil = p.spoil.filter(s => SPOIL[s.kind] && s.kind !== 'ground' && !heard(s) && pin && (divers.some(d => d.who === s.who) || ['wall', 'mirror'].includes(s.kind) && pin.bolt)).slice(0, 1).map(s => SPOIL[s.kind](s, pin.key)), first = brief(`${p.trails ? 'Đi sau' : 'Đứng cạnh'} ${ward}, ${one}.`, `${upper(one)}.`);
  const bare = p.known > 2 && !p.front && !p.tough ? ['Đội không có tướng đỡ đòn: lùi lại cùng cả đội khi địch tiến lên, không đứng chắn phía trước.'] : [];
  const worst = p.heavy ?? p.grabs[0], hit = `${ward} là nguồn sát thương chính của đội.`, pulls = reel ? [...reelLines(p, heard), ...p.hush && !hooking && p.hush.who !== p.target ? [hushLine(p.hush)] : []] : [];
  // Chiêu cuối đã có việc, hoặc chỉ có tác dụng quanh mình trong lúc phải đứng cạnh đồng đội, thì không nối theo chiêu của người khác.
  const last = used.has('R') || p.hush || p.around ? 'R' : null, tail = rest.map(l => `${upper(l)}.`), duty = pulls.length && (split || halt) ? 1 : 0;
  return {
    lines: pulls.length ? [first, ...tail.slice(0, duty), ...pulls.slice(0, 2), ...bare, ...spoil, ...tail.slice(duty)] : [first, ...bare, ...tail.slice(0, spoil.length + bare.length ? 1 : 2), ...spoil], once: last, kept: Boolean(reel && divers.length), bare: first, kind: 'peel', ward: p.ward, near: false, keys: [...used],
    task: {title: `Bảo vệ ${ward}`, why: divers.length ? reachable(divers) : worst ? `${worst.key} của ${worst.who} là khống chế nguy hiểm nhất với ${ward}.` : p.ward ? hit : null},
    guard: {acts: second ? {[second]: `Giữ ${k.save} chờ sẵn`} : split ? {[divers[1].who]: tied ? 'Đề phòng' : `Giữ ${spare.key} chờ sẵn`} : apart ? {[jump.who]: `Giữ ${jump.key} chờ sẵn`} : {}, act: pin && divers.length ? `Giữ ${pin.key} chờ sẵn` : 'Đề phòng', who: divers.length ? divers.slice(0, 2).map(d => d.who) : worst ? [worst.who] : [], rush: divers.map(d => d.who), why: divers.length || !worst ? null : `Có khống chế nguy hiểm nhất với ${ward}: ${worst.key}.`},
    lasts: guardLater(p, ward), tail: switchLine(p.tally),
  };
}

/** Giao tranh kéo dài thì có lợi: còn phải đợi chiêu nào nữa rồi mới ở lại tới cùng. */
const LASTS = (next, held) => { const say = s => `Giao tranh càng lâu bạn càng lợi: ${s}.`; return next ? brief(say(`đợi thêm ${next.key} của ${next.who}, sau đó ở lại tới cùng nếu còn đủ máu`), say(`đợi thêm ${next.key} của ${next.who} rồi mới vào`))
  : held.length ? brief(say(`${join(held.map(x => x.who))} dùng hết khống chế thì ở lại tới cùng nếu còn đủ máu`), say('địch dùng hết khống chế thì ở lại tới cùng nếu còn đủ máu')) : say('địch gần như không có khống chế mạnh, không rút giữa chừng khi còn đủ máu'); };
/** Như trên, nhưng đội không có ai đỡ đòn và mình cũng mỏng: đánh lâu thì bị hạ gục trước. */
const ALONE = next => next ? `Đợi thêm ${next.key} của ${next.who} rồi mới vào, hạ gục xong thì rút ra chờ hồi chiêu.` : null;
/** Chiêu chỉ che cho chính người dùng: không liên quan khi mục tiêu là người khác. */
const SELFISH = ['guard', 'immune', 'dodge', 'mirror'];
/** Người chống chịu tốt ở cuối trận: đứng trước ai, và có phải quay về giữ người đó không. */
const STANDS = ({ward, divers: [d], comers: [c]}) => !ward ? null : d || c ? `Đánh ngay trước ${ward}, quay lại giữ ${ward} khi ${d?.who ?? c} áp sát.` : `Địch không có ai áp sát được ${ward}: ở lại tuyến trước cùng cả đội.`;
/** Loạt chiêu đầu là phần mạnh nhất: hạ xong một người thì rút vì ai, và quay lại đánh ai. */
/** Nội tại tàng hình chỉ trở lại khi rời giao tranh: hạ xong một người thì ra ngoài vài giây rồi mới vào tiếp. */
const LURKS = (t, second) => `Hạ gục ${t} xong thì rời giao tranh vài giây để tàng hình lại, ${second ? `sau đó mới vào ${second}` : 'không ở lại đánh tiếp'}.`;
const LEAVES = (t, next, second) => { const back = second ? `, hồi chiêu rồi mới vào ${second}` : ', chờ hồi chiêu'; return next ? brief(`Hạ gục ${t} xong thì rút lui ngay${back}: ở lại dễ bị ${next.who} khống chế bằng ${next.key}.`, `Hạ gục ${t} xong thì rút lui ngay: ở lại dễ bị ${next.who} khống chế bằng ${next.key}.`) : `Hạ gục ${t} xong thì rút lui${back}${second ? '' : ': địch không còn mục tiêu mỏng nào khác'}.`; };
/** Chiêu đi xuyên người đứng trước và trúng người xa nhất: đứng ở đâu để trúng đúng người, trúng rồi thì nối chiêu nào. */
const PIERCE = ({key, over, then}, t) => { const aim = `Nhắm ${key} sao cho ${t} là người xa nhất trên đường chiêu`, next = then ? `, trúng thì nối ${then} ngay` : ''; return brief(`${aim}: chiêu này đi xuyên qua ${over ?? 'mọi người đứng trước'}${next}.`, `${aim}${next}.`); };
/** Tích đủ đòn mới choáng, và người vừa bị choáng chưa tích tiếp được: xong một người thì chuyển sang ai. */
const switchLine = t => t?.next ? `Choáng xong ${t.on} thì chuyển ${t.key} sang ${t.next}: người vừa bị choáng chưa thể bị choáng tiếp ngay.` : null;
/** Chiêu cuối nhốt một người: nhốt ai, lúc nào, và vì sao không phải đợi người đó hết chiêu thoát. */
/** Còn chiêu thoát (`slip`) thì có thể né được khống chế phải nhắm (`loose`): không đòi trúng trước, chiêu cuối chọn thẳng người đó. */
const CAGED = ({key, slip, alone, over, loose, hook}, t, pin, near) => { if (over) return `Dùng ${key} nhảy vào nhốt ${t} đúng lúc ${over} dùng R: vừa né được chiêu này, vừa giữ ${t} lại.`; const why = slip ? `${t} còn ${slip} cũng không ra được` : alone ? `${t} không ra được, địch đứng cạnh bị đẩy ra ngoài` : `${t} không ra được tới khi hết vùng nhốt`, when = near ? `Giữ ${key} để nhốt ${t} khi ${t} tới gần` : slip && loose && pin && pin.key !== key ? hook ? `Móc ${yours(pin.key, slip)} tới gần ${t} rồi nhốt lại bằng ${key} ngay` : `Nhốt ${t} bằng ${key} trước` : pin && pin.key !== key ? `${upper(VERB[pin.kind])} ${t} xong thì nhốt lại bằng ${key} ngay` : `Nhốt ${t} bằng ${key}`; return brief(`${when}: ${why}, nhưng bạn phải ở lại trong vùng này.`, `${when}: ${why}.`); };
/** Câm lặng trước rồi mới khống chế: mục tiêu không dùng được chiêu thoát. */
const MUTED = ({key, slip}, t, pin) => `Dùng ${yours(key, slip)} câm lặng ${t} trước rồi ${VERB[pin.kind]} bằng ${yours(pin.key, slip)}: ${t} không dùng được ${slip} để né.`;
/** Số đòn phải đánh đủ, viết bằng chữ. */
export const COUNT = {2: 'hai', 3: 'ba', 4: 'bốn', 5: 'năm'};
/** Chiêu cuối chỉ để kết liễu: dành cho ai, và phải đợi chiêu cứu mạng nào của địch. */
/** Người giữ mạng bằng cách tới cạnh đồng đội (`others`) thì không tự cứu được mình. */
const REAP = ({key, pure, grow, again, ripe, away, stop: save}, t, near, second) => { const stop = save?.others && save.who === t ? null : save, who = near ? 'người đứng gần nhất' : t, say = ripe ? `Để dành ${key} kết liễu ${who} khi đã đủ ${COUNT[ripe] ?? ripe} cộng dồn chảy máu` : `Để dành ${key} kết liễu ${who}${near ? ' khi người đó' : ` khi ${t}`} ${away ? 'còn khoảng một phần ba máu' : 'thấp máu'}`, why = away ? 'chiêu này còn đưa bạn ra xa' : again ? stop ? 'hạ gục là dùng lại được' : `hạ gục thì dùng lại được ngay${second ? ` lên ${second}` : ''}` : grow ? 'hạ gục bằng chiêu này thì bạn tăng máu vĩnh viễn' : pure ? 'chiêu này gây sát thương chuẩn' : null; return stop && ripe ? brief(`Dùng ${key} kết liễu ${who} khi đủ ${COUNT[ripe]} cộng dồn chảy máu và ${stop.who} đã dùng ${stop.key}: ${why}.`, `Dùng ${key} kết liễu ${who} khi đủ ${COUNT[ripe]} cộng dồn chảy máu và ${stop.who} đã dùng ${stop.key}.`) : stop ? brief(`${say}, nhưng chờ ${stop.who} dùng ${stop.key} trước: chiêu đó giữ mạng cho đồng đội.`, `${say}, nhưng chờ ${stop.who} dùng ${stop.key} trước.`) : why ? brief(`${say}: ${why}.`, `${say}.`) : `${say}.`; };
/** Đối thủ lướt lại được ngay khi mình đang mang dấu: chiêu đặt dấu là chiêu phải né. */
export const spurred = (who, {by, go}) => brief(`Né ${by} của ${who}: trúng chiêu này thì ${who} dùng ${go} lao tới được hai lần liên tiếp.`, `Né ${by} của ${who}: trúng thì ${who} dùng ${go} lao tới hai lần liền.`);
/** Chiêu cuối hồi theo phần máu đã mất: bật lúc máu đã giảm, sớm hơn khi địch có chiêu kết liễu. */
const SURGE = ({key, brace, ends}, t) => { const on = brace ? `Bật ${brace} khi đứng sát ${t}, dùng ${key}` : `Dùng ${key}`; return ends ? brief(`${on} ngay khi còn nửa máu: thấp hơn thì ${ends.who} kết liễu bằng ${ends.key}.`, `Dùng ${key} ngay khi còn khoảng nửa máu: để thấp hơn thì ${ends.who} kết liễu bằng ${ends.key}.`) : brief(`${on} khi còn khoảng nửa máu: ${brace ? 'cả hai chiêu đều' : 'chiêu này'} hồi nhiều hơn khi bạn đã chịu sát thương.`, `${on} khi còn khoảng nửa máu.`); };
/** Chiêu cuối đưa mình về chỗ cũ: dồn chiêu xong thì rút bằng nó, trước khi điều đáng sợ nhất của đội địch này kịp xảy ra. */
const REWIND = ({key, ends, next: l, home}, said) => { const next = l.find(x => !said.includes(x.who)); return ends ? `Dùng ${key} quay về chỗ cũ trước khi ${ends.who} kịp kết liễu bằng ${ends.key}: chiêu này hồi lại phần máu vừa mất.`
  : next ? brief(...[', hồi lại phần máu vừa mất', ''].map(x => `Dồn hết chiêu rồi dùng ${key} quay về chỗ cũ${x} trước khi ${next.who} kịp dùng ${next.key} ${VERB[next.kind]} bạn.`))
  : home ? `Bắt đầu áp sát từ cạnh ${home}: dồn hết chiêu xong, dùng ${key} quay về đúng chỗ đó và hồi lại máu.` : `Dồn hết chiêu rồi dùng ${key} quay về chỗ cũ ngay: chiêu này hồi lại phần máu vừa mất.`; };
/** Cuối trận, người có chiêu quay về: hạ xong một người thì rút bằng nó, không ở lại quá lâu. */
const RETURNS = (t, key, second) => second ? `Hạ gục ${t} xong thì dùng ${key} quay về ngay, hồi chiêu rồi mới vào ${second}.` : brief(`Hạ gục ${t} xong thì dùng ${key} quay về ngay: ở lại thêm vài giây thì chỗ cũ cũng nằm giữa đội địch.`);
/** Chiêu cuối nổ quanh mình: chờ có hai người ở gần, trúng xong còn lướt tiếp được. */
const NOVA = ({key, on: [a, b], by, spur}) => { const on = by ? `Khi ${by.who} khống chế cả nhóm bằng ${by.key}, dùng ${by.key === key ? `${key} của bạn` : key} ngay` : `Dùng ${key} khi cả ${a} và ${b} đứng gần bạn`; return brief(`${on}${spur ? `: trúng xong lại lao tới được bằng ${spur}` : ''}.`, `${on}.`); };
/** Lao vào, mở giao tranh hoặc ở lại giữ đồng đội: việc của tướng đánh gần. */
function closeLines(p, heard, front, me, weak) {
  const {target: t, why, near, walls, go, ward, opener, saver, last, net} = p, dodge = p.answers.find(a => a.kind === 'dodge' && a.to.length > 1), kept = [dodge, ...p.answers.filter(a => a.kind !== 'dodge')].filter(Boolean).filter(a => a.key !== go?.key);
  // Chiêu đã dặn giữ để hóa giải chiêu của địch thì không dặn dùng vào việc khác.
  const pin = p.held || p.spoken || kept.some(a => a.key === p.pin?.key) ? null : p.pin;
  // Vùng phải đặt trước: chiêu thoát của mục tiêu được gộp vào phần phải chờ trước khi đặt.
  const zone = pin?.zone && !near ? pin : null, hint = zone && plant(zone, t, p.flee);
  const act = zone ? hint[0] : near && pin?.zone?.hex ? `dùng ${pin.key} lên tướng đứng gần nhất, chờ ${seconds(pin.zone.wait)} rồi đánh${pin.zone.shred ? ' để giảm kháng phép' : ''}` : near ? `đánh tướng đứng gần nhất${pin?.zone ? `, đặt ${pin.key} ngay tại chỗ để ${VERB[pin.kind]} khi vùng hiện ra` : pin?.kind === 'slow' ? `, dùng ${pin.key} làm chậm trước khi tiến tới` : pin ? `, giữ ${pin.key} để ${VERB[pin.kind]} ${t}${p.flee ? ` khi ${t} đã dùng ${p.flee}` : ' khi tới gần'}` : ''}` : pin && CHAIN[me]?.(t, p.flee) || actOf(p, pin);
  const reason = near ? walls.length ? `${join(walls.slice(0, 2))} đứng trước, ${go?.ms < 50 || !go ? 'bạn không có chiêu để vượt qua' : p.flee ? `${t} còn ${p.flee} để thoát` : 'khó vòng tới tuyến sau'}` : 'địch không có mục tiêu mỏng' : because(why), wait = net && !near ? [net, ...p.wait.filter(x => x.who !== net.who || x.key !== net.key)].slice(0, 2) : p.wait, led = opener && !wait.length, plain = near ? 'đánh tướng đứng gần nhất' : go ? `dùng ${cast(go)} áp sát ${t}${go.shove && pin && pin.key !== go.key ? `, nối ${pin.key} ngay` : ''}` : `đánh ${t} trước`;
  // Câu đầy đủ quá dài thì rút gọn, nhưng vẫn giữ chiêu thoát phải chờ và cách nhắm.
  const short = p.delayedMark && !near ? `ném ${p.delayedMark.key} trúng ${t} rồi áp sát` : zone ? hint[1] : near && pin?.zone?.hex ? `dùng ${pin.key} lên tướng đứng gần nhất, ${seconds(pin.zone.wait)} sau mới đánh` : near && pin?.zone ? `đánh tướng đứng gần nhất, đặt ${pin.key} ngay tại chỗ` : p.pierce && !near ? `dùng ${go.key} vào ${t} khi ${t}${p.flee ? ` đã dùng ${p.flee} và` : ''} đứng xa nhất` : plain;
  const after = n => zone && p.flee && !wait.slice(0, n).some(x => x.who === t && x.key === p.flee) ? led ? `Để ${opener.who} mở giao tranh bằng ${opener.key}, chờ ${t} dùng ${p.flee} rồi ` : `Chờ ${uses([...wait.slice(0, n), {who: t, key: p.flee}])}, sau đó ` : n ? `Chờ ${uses(wait.slice(0, n))}, sau đó ` : led && zone ? `Ngay trước khi ${opener.who} mở giao tranh bằng ${opener.key}, ` : led ? `Để ${opener.who} mở giao tranh bằng ${opener.key}, sau đó ` : '', say = (n, body, tail = '') => `${upper(after(n) + body)}${tail ? `: ${tail}` : ''}.`, n = wait.length, one = Math.min(1, n);
  const reel = p.job === 'open' ? p.reel : null, spoils = reel ? reel.spoil.filter(x => SPOIL[x.kind] && !heard(x) && !(x.who === t && x.key === p.bar)).slice(0, 1).map(x => [x.w, SPOIL[x.kind](x, reel.key)]) : p.spoil.filter(x => SPOIL[x.kind] && !heard(x) && !(p.afar && x.who === t && x.key === p.bar) && (x.kind === 'ground' || x.kind === 'wall' && go?.bolt || pin) && (p.job === 'stay' ? p.divers.some(d => d.who === x.who) : x.who === t || !SELFISH.includes(x.kind) || !go || pin?.key !== go.key)).slice(0, go?.flow ? 2 : 1).map(x => [x.w, SPOIL[x.kind](x, x.kind === 'wall' && !pin?.bolt && go?.bolt ? go.key : pin?.key, x.kind === 'ground' && p.leaps.length ? join(p.leaps) : go?.key, go?.flow)]).map(([w, l]) => [w, pin?.zone && !pin.zone.hex ? l.replace(`dùng ${pin.key} lên`, `đặt ${pin.key} lên`) : l]);
  const [a, b] = p.divers.map(x => x.who), left = p.divers.find(x => x.who !== t)?.who, rescue = p.rescue && !p.reap?.stop && !heard(p.rescue) && !near && [1.55, TROUBLE.save({...p.rescue, to: t})], trait = TRAIT[me] && [1.15, TRAIT[me](p)], line = said => p.pierce && !near && !said.includes('xa nhất') && [1.88, PIERCE(p.pierce, t)], curb = p.curb && !heard(p.curb) && [1.25, curbLine(p.curb)], air = p.air && [1.7, p.air.who ? `Dùng ${p.air.key} ngay khi ${p.air.by} của ${p.air.who} hất tung địch.` : `Dùng ${p.air.key} ngay khi ${p.air.by} hất tung được địch.`];
  if (p.job === 'stay') {
    const first = `Đứng cạnh ${ward}, giữ ${CHAIN[me] ? 'E và Q' : pin.key} để ${VERB[pin.soft]} ${b ? `${a} hoặc ${b}` : a} ngay khi áp sát.`;
    return {lines: [first, ...rank([[1, `Chỉ rời ${ward} khi ${b ? `${a} và ${b}` : a} đã bị hạ gục hoặc đã rút lui.`], ...spoils])], bare: first, kind: 'hold', ward, task: {title: `Bảo vệ ${ward}`, why: reachable(p.divers)}, guard: {act: `Giữ ${pin.key} chờ sẵn`, who: p.divers.slice(0, 2).map(x => x.who), rush: p.divers.map(x => x.who), why: null}};
  }
  if (p.job === 'open') {
    const lead = p.follow ? `Mở giao tranh khi ${p.follow} ở gần` : 'Mở giao tranh khi đồng đội ở gần', heed = p.heed && !(p.cut && p.cut.who !== p.heed.who) ? ` và ${p.heed.who} đã dùng ${p.heed.key}` : '', first = brief(...heed ? [`${lead}${heed}: ${act}.`] : [], `${lead}: ${act}.`, `${lead}: ${short}.`);
    const more = rank([
      p.cage && [1.87, CAGED(p.cage, t, pin, near)], last && !heard(last) && [1.8, `Khi ${last.who} dùng ${last.key}, chuyển sang mục tiêu khác tới khi chiêu kết thúc.`], reel?.lure && [1.79, `Không kéo ${reel.lure.who} vào đội ta: ${reel.lure.key} của ${reel.lure.who} ${VERB[reel.lure.kind]} cả nhóm.`], reel && p.hush && [1.82, hushLine(p.hush)], p.known > 2 && !p.follow && !reel && !p.afar && [1.9, 'Đồng đội đều đánh từ xa, không ai theo kịp: chỉ mở giao tranh khi địch đã tiến sát.'],
      p.cut && !heard(p.cut) && [1.75, `Chờ ${p.cut.who} dùng ${p.cut.key} rồi mới mở giao tranh: chiêu này chặn được bạn giữa đường.`], ...spoils.map(([w, l]) => [p.go?.shove && /chiêu lướt/.test(l) ? 1.95 : p.go?.again && /đạn bay|chiêu lướt/.test(l) ? 1.78 : w, l]), line(first), ...kept.map(x => [1.6, ANSWER[x.kind](x)]), rescue, ...p.deny.filter(x => x.w > 1 && !heard(x)).slice(0, 1).map(x => [1.5, HALT[x.kind](x)]),
      p.halt && !heard(p.halt) ? [1.85, go?.again && p.halt.by === go.key ? HOLDS.halt(p.halt) : HOLDS.keep(p.halt)] : go?.again && p.flee && !near && !p.halt && [1.72, HOLDS.again(go, pin, t, p.flee)], p.ring && !near && pin && [1.35, `Dùng ${p.ring.key} khi cả ${t} và ${p.ring.who} đều trong tầm: chiêu này ${VERB[pin.kind]} mọi người xung quanh.`],
      p.mark.length > 0 && [p.mark.length > 1 ? 1.45 : 1.1, `Đánh thường vào mục tiêu trước khi ${join(p.mark.slice(0, 2))} dồn chiêu: mục tiêu sẽ chịu thêm sát thương phép.`],
      left && ward && ward !== p.follow && [b ? 1.7 : 1.2, `Mở giao tranh xong, quay lại giữ ${ward}: ${left} tới được tuyến sau.`], curb, trait, saver && [0.8, SAVES[saver.kind](saver)],
    ]);
    return {lines: [first, ...more], bare: first, kind: 'open', once: (reel || p.afar) && (p.hush || p.afar || p.halt?.by === 'R') ? 'R' : null, lasts: openLater(p), tail: switchLine(p.tally), task: {title: reel ? `Kéo ${t} để mở giao tranh` : near ? 'Mở giao tranh vào tướng đứng gần nhất' : `Mở giao tranh vào ${t}`, why: `${upper(near ? reason : because(why) || 'mục tiêu dễ tới nhất')}.`}};
  }
  // Đang yếu: đồng đội vào trước, mình chỉ kết liễu người đã thấp máu, và vẫn phải đợi khống chế nguy hiểm nhất.
  const bareTeam = p.known > 2 && !front && !p.tough, late = weak && (near ? 'Để đồng đội giao tranh trước, chỉ vào khi có mục tiêu thấp máu.' : `Để đồng đội giao tranh trước, chỉ ${go ? plain : `đánh ${t}`} khi ${t} đã thấp máu.`);
  const first = late || brief(say(n, act, reason), say(n, act), say(one, act, reason), say(one, act), say(n, short), ...zone ? [say(n, hint[2])] : [], say(one, short), ...zone ? [say(one, hint[2])] : []), more = rank([
    weak && n > 0 && [1.95, `Chỉ vào khi ${uses(wait.slice(0, 1)).replace(' dùng ', ' đã dùng ')}.`], bareTeam && !weak && !p.ample && [2, TROUBLE.bare],
    p.cage && !weak && [1.87, CAGED(p.cage, t, pin, near)], p.halt && !heard(p.halt) && [1.85, go?.again && p.halt.by === go.key ? HOLDS.halt(p.halt) : HOLDS.keep(p.halt)], p.mute && !weak && pin && [1.84, MUTED(p.mute, t, pin)], p.reap && !heard({who: me, key: 'R'}) && [1.76, REAP(p.reap, near ? walls[0] ?? t : t, near && !walls.length, near ? walls[1] : p.second)], p.lift && pin && !weak && [1.86, `Cố hất tung nhiều người một lúc bằng ${pin.key}: ${p.lift} nối R ngay khi địch còn ở trên không.`], last && !heard(last) && [1.8, `Khi ${last.who} dùng ${last.key}, chuyển sang mục tiêu khác tới khi chiêu kết thúc.`], ...spoils, line(first), ...kept.map(x => [1.6, ANSWER[x.kind](x)]), rescue, ...p.deny.filter(x => x.w > 1 && !heard(x)).slice(0, 1).map(x => [1.5, HALT[x.kind](x)]),
    p.vital && !weak && [1.9, `Dùng ${p.vital.ult ?? p.vital.go} lên ${near ? walls[0] ?? t : t}, đánh điểm yếu: sát thương chuẩn không bị giáp cản.`],

    p.rewind && [1.92, REWIND(p.rewind, weak && n ? `${first} ${wait[0].who}` : first)], p.undo && !near && !heard(p.undo) && [1.56, TROUBLE.undo(p.undo)], p.surge && !heard({who: me, key: 'R'}) && [1.83, SURGE(p.surge, near ? walls[0] ?? t : t)], p.surge?.gnaw && !heard(p.surge.gnaw) && [1.74, `Tránh đứng lâu trước ${p.surge.gnaw.who}: ${p.surge.gnaw.key === 'P' ? 'nội tại' : p.surge.gnaw.key} của ${p.surge.gnaw.who} gây sát thương theo máu tối đa.`],
    p.soak && !weak && [p.locks.length > 2 ? 1.73 : 1.55, `Nội tại chặn được khống chế đầu tiên, không phải chờ thêm ${p.soak.key} của ${p.soak.who}.`],
    p.nova && !weak && !heard({who: me, key: 'R'}) && [1.65, NOVA(p.nova)], p.prop && !weak && [1.62, brief(`Chọn lúc ${t} đi bắt rìu để áp sát${p.prop.stop ? `, tránh ${p.prop.stop} của ${t}: chiêu này đẩy lùi` : ''}.`)],
    p.close && !near && !weak && [1.58, `Giữ lượt ${p.close} thứ hai để kết liễu ${t} khi ${t} thấp máu: lượt này gây thêm sát thương.`], curb, air, trait, opener && !led && !weak && !(p.nova?.by?.who === opener.who && p.nova.by.key === opener.key) && [p.pin?.kind === 'slow' && !go ? 1.6 : 1, p.pin?.zone?.go && !near ? `Để ${opener.who} mở giao tranh bằng ${opener.key} trước, bạn dùng ${p.pin.zone.go} ${p.pin.zone.hex ? 'lao tới người đã đánh dấu' : 'bước vào vùng'} ngay sau đó.` : `Để ${opener.who} mở giao tranh bằng ${opener.key}, sau đó bạn mới vào.`], saver && [saver.kind === 'save' ? 0.95 : 0.8, SAVES[saver.kind](saver)],
  ]);
  // Còn khống chế nào phải đợi thêm sau chiêu đã nêu, để câu ở phần cuối trận nói đúng đội địch này.
  const bare = brief(say(n, act), say(one, act), ...zone ? [say(n, short), say(n, hint[2])] : [], say(one, short), ...zone ? [say(one, hint[2])] : []), head = bare.split(', sau đó')[0], held = wait.filter(x => x !== net && head.includes(x.who)), open = p.locks.filter(x => !held.some(h => h.who === x.who)), next = open.find(x => x.who !== t) ?? open[0];
  return {
    lines: [first, ...more], bare, kind: p.tough || p.lasts ? 'brawl' : 'burst', once: p.rewind?.key ?? (p.reap?.away ? p.reap.key : null), lead: opener && [first, ...more].some(l => l.includes(`Để ${opener.who} mở giao tranh`)) ? opener.who : null, openBy: opener?.key ?? null, lasts: p.tough ? STANDS(p) : (p.lasts ? bareTeam ? ALONE(next) : LASTS(next, held) : p.rewind && !near ? RETURNS(t, p.rewind.key, p.second) : p.lurk && !near ? LURKS(t, p.second) : p.burst && !near && LEAVES(t, open.find(x => x.who !== t), p.second)),
    task: near ? {title: 'Hạ tướng địch đứng gần nhất', why: `${upper(reason)}.`} : {title: `Kết liễu ${t}`, why: why.length ? `${upper(because(why))}.` : null},
  };
}

/** Ngắt chiêu của ai bằng chiêu nào, nói gọn cho mục Dành chiêu cho ai: đúng việc mà phần giao tranh đã giao. */
const stopLine = ({halt, go}) => go?.again && halt.by === go.key ? HOLDS.halt(halt) : halt.bow ? HOLDS.bow(halt) : halt.kind && halt.by === 'R' ? HOLDS.recast(halt) : `Giữ ${keep({key: halt.by, prime: halt.prime}, halt.key)} để ngắt ${halt.key} của ${halt.who}.`;
/** Chiêu đã có việc trong giao tranh, kèm những tướng địch mà việc đó nhắm tới: chiêu dùng để vào hay để dồn sát thương thì không giữ cho ai. */
function heldKeys(p, {keys = [], once = null, spent = null}) {
  const rush = p.divers.slice(0, 2).map(d => d.who), busy = [['open', 'enter'].includes(p.job) ? p.go?.key : null, p.cage?.key, p.reel?.key, p.reel?.then?.key, p.hush?.key, ...[once, spent].flat()], all = [p.pin?.key, p.pin?.prime, ...keys];
  return Object.fromEntries([...all.map(k => [k, ['guard', 'stay'].includes(p.job) || p.crowd ? rush : []]), ...busy.map(k => [k, []])].filter(([k]) => k));
}
/** Câu giao tranh theo kết luận của Lab. Trả về cùng khuôn với phần của Master Yi, thêm nhiệm vụ và loại việc. */
function clashLines(data, draft, covered, said) {
  const plan = data.core && !rideLines(data, draft) ? clashPlan(coreOf(data), draft) : null, p = plan && {...plan};
  if (!p) return null;
  // Câu dặn lúc bạn đang mạnh đã nói chiêu lướt hồi lại thì không nhắc lần nữa.
  if (/hồi lại ngay/.test([covered].flat().join(' '))) p.renew = null;
  // Câu về tướng đang mạnh đã bảo dùng khống chế chính lên người đó thì không dặn giữ cho người khác, cũng không dặn dùng lên mục tiêu khác. Khống chế là việc chính (ở lại giữ đồng đội, mở giao tranh) hoặc là chính cú lướt để vào thì vẫn phải nói.
  if (p.pin && p.job !== 'stay' && (p.near || p.job === 'enter' && p.pin.key !== p.go?.key) && draft.live && [covered].flat().join(' ').split(/(?<=\.) /).some(l => !l.includes(p.target) && new RegExp(`(?:dùng|nối) ${p.pin.key}(?![\\p{L}'])(?! của \\p{Lu})`, 'u').test(l.replace(/\p{Lu}[\p{L}'.]*(?: đã)? dùng [QWER]/gu, '')))) p.spoken = true;
  const heard = heardIn(covered, said), front = p.front || Object.values(draft.allies).some(n => data.champions[n].tags.includes('front')), o = ['shoot', 'cast'].includes(p.job) ? farLines(p, heard, draft.live, draft.weak) : p.job === 'guard' ? (p.freeze ? freezeLines : guardLines)(p, heard, draft.me, draft.weak) : closeLines(p, heard, front, draft.me, draft.weak);
  const {near, thin} = p;
  return {held: heldKeys(p, o), stop: p.halt && {who: p.halt.who, by: p.halt.by, text: stopLine(p)}, near, nova: Boolean(p.nova), lance: Boolean(p.lance), cage: p.cage && thin && !near ? p.cage : null, walls: p.walls, soft: thin, thin: thin && !near, target: near ? p.walls[0] ?? p.target : p.target, why: near ? null : because(p.why) || null, job: p.job, opener: p.opener?.who ?? null, given: p.opener ? [`${p.opener.who} ${p.opener.key}`] : [], ward: null, guard: null, beside: p.helper ?? p.ward, lone: p.blasts.length < 2, ...o, lines: o.lines.slice(0, 3)};
}

/** Cách đánh giao tranh của tướng đang chơi, do Lab tính. Chưa biết địch là ai thì trả về null. */
export const fightLines = (data, draft, covered = '', said = covered) => own(data, draft, covered) ?? clashLines(data, draft, covered, said);
