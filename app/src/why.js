// Viết kết luận của Lab thành lý do chọn và cấm. Câu nào cũng ứng với một kết luận của lab/meet.js hoặc lab/team.js; không tự thêm lời khuyên.
import {BOT, facing, join} from './base.js';
import {cast, coreOf} from './tell.js';
import {pair} from '../../lab/pair.js';

const label = s => s === 'P' ? 'nội tại' : s, slots = l => join(l.map(label)), upper = s => s ? s[0].toUpperCase() + s.slice(1) : '';
const DENIED = {dodge: 'vô hiệu hóa', blind: 'vô hiệu hóa', guard: 'chặn', thorns: 'phản lại', weaken: 'làm yếu', drattack: 'giảm'}, KIND = {p: 'vật lý', m: 'phép'};
const named = foes => join(foes.slice(0, 3).map(f => f.name));
/** Nêu đúng chiêu của từng địch khi còn gọn, không thì chỉ nêu tên. */
function exact(foes, general) {
  const s = foes.length < 3 && foes.every(f => f.vs.length) ? foes.map(f => `${slots(f.vs)} của ${f.name}`).join(' và ') : null;
  return s && s.split(' ').length < 9 ? s : `${general} của ${named(foes)}`;
}

/** Loại sát thương hạ được tướng bền. */
export const DEEP = {share: 'sát thương theo máu', true: 'sát thương chuẩn'};
/** Điều tướng này làm được trước địch. */
const CAN = {
  shrug: (by, l, how) => how === 'guard' ? `${by} chặn được ${exact(l, 'khống chế')}.` : how === 'immune' ? `${by} miễn khống chế của ${named(l)}.` : `${by} giải được khống chế của ${named(l)}.`,
  evade: (by, l) => `${by} né được ${exact(l, 'khống chế')}.`, ground: (by, l) => `${by} chặn được ${exact(l, 'chiêu lướt')}.`, deny: (by, l, how) => `${by} ${DENIED[how]} đòn đánh của ${named(l)}.`,
  stop: (by, l) => `${by} ngắt được ${exact(l, 'chiêu')}.`, wall: (by, l, how) => how === 'far' ? `${by} chặn sát thương tầm xa của ${named(l)}.` : `${by} chặn được ${exact(l, 'đạn')}.`, steal: (by, l) => `Đánh cắp được R của ${named(l)}.`,
  silence: (by, l) => `${by} gây câm lặng, hạn chế ${named(l)} dùng chiêu.`, outrange: (by, l) => `Tầm đánh xa hơn ${named(l)}.`, tank: (by, l) => `Sát thương hiệu quả lên tướng bền như ${named(l)}.`, mshield: (by, l) => `${by} giảm sát thương phép của ${named(l)}.`,
  suits: (by, l, how) => `Sát thương ${KIND[how]} hiệu quả lên ${named(l)}.`, repel: (by, l) => `${by} ngăn được ${named(l)} áp sát.`, grab: (by, l) => `${by} giữ chân được ${named(l)}.`, dive: (by, l) => `${by} áp sát được ${named(l)}.`,
};
/** Địch thiếu thứ mà tướng này trị được nên chiêu đó kém giá trị. */
const WASTED = {
  shrug: by => `Địch ít khống chế, ${by} kém giá trị.`, evade: by => `Địch ít khống chế, ${by} kém giá trị.`, ground: by => `Địch ít chiêu lướt, ${by} kém giá trị.`, deny: by => `Địch ít tướng đánh thường, ${by} kém giá trị.`, stop: by => `Địch ít chiêu cần vận để ${by} ngắt.`,
  wall: by => `Địch ít chiêu tầm xa, ${by} kém giá trị.`, steal: () => 'Địch ít R đáng đánh cắp.', silence: by => `Địch ít dựa vào chiêu, ${by} kém giá trị.`, outrange: (by, none) => `${none ? 'Không' : 'Ít'} có lợi thế về tầm đánh.`, tank: (by, none, how) => `Địch ít tướng bền, ${DEEP[how]} kém giá trị.`,
  mshield: by => `Địch ít sát thương phép, ${by} kém giá trị.`, repel: by => `Địch ít tướng áp sát, ${by} kém giá trị.`, grab: by => `Khó giữ chân địch bằng ${by}.`, dive: () => 'Khó áp sát tuyến sau của địch.',
};
/** Điều địch làm được trước tướng này. `vs` là chiêu của tướng này bị khắc. */
const SUFFERS = {
  shrug: (mine, who, l, how) => how === 'guard' ? `${mine} bị ${who} chặn.` : how === 'immune' ? `Khống chế kém hiệu quả trước ${named(l)}.` : `Khống chế bị ${who} giải.`, evade: (mine, who) => `${mine} dễ bị ${who} né.`, ground: (mine, who) => `${mine} bị ${who} chặn.`,
  deny: (mine, who, l, how) => `Đòn đánh bị ${who} ${l.length === 1 ? DENIED[how] : 'hạn chế'}.`, stop: (mine, who, l) => `${mine} dễ bị ${named(l)} ngắt.`, wall: (mine, who, l, how) => how === 'far' || !mine ? `Sát thương tầm xa bị ${who} chặn.` : `${mine} bị ${who} chặn.`, steal: (mine, who, l) => `R dễ bị ${named(l)} đánh cắp.`,
  silence: (mine, who) => `Dễ bị ${who} câm lặng.`, outrange: (mine, who, l) => `Tầm đánh ngắn hơn ${named(l)}.`, tank: (mine, who, l, how) => `Độ bền kém tác dụng trước ${DEEP[how]} của ${named(l)}.`, mshield: (mine, who) => `Sát thương phép bị ${who} giảm.`,
  suits: (mine, who, l, how) => `${how === 'p' ? 'Giáp' : 'Kháng phép'} thấp trước ${named(l)}.`, repel: (mine, who) => `Khó áp sát do ${who}.`, grab: (mine, who) => `Dễ bị ${who} giữ chân.`, dive: (mine, who, l) => `Dễ bị ${named(l)} áp sát.`,
};
/** Địch thiếu thứ thường gây khó cho tướng này. */
const SPARED = {
  shrug: l => `Địch ít chiêu chặn khống chế${l && ` từ ${l}`}.`, evade: l => `Địch ít chiêu né được ${l || 'khống chế'}.`, ground: l => `Địch ít chiêu chặn được ${l || 'chiêu lướt'}.`, deny: () => 'Địch ít chiêu hạn chế đòn đánh.', stop: l => `Địch ít chiêu ngắt được ${l || 'chiêu cần vận'}.`, wall: l => `Địch ít chiêu chặn được ${l || 'đạn'}.`,
  steal: (l, none) => none ? 'Địch không đánh cắp được R.' : 'Địch khó đánh cắp R.', silence: (l, none) => `Địch ${none ? 'không có' : 'ít'} câm lặng.`, outrange: (l, none) => `Địch ${none ? 'không có' : 'ít'} tướng đánh xa hơn.`, tank: () => 'Địch ít sát thương theo máu, dễ đỡ đòn.', mshield: () => 'Địch ít chiêu giảm sát thương phép.', repel: () => 'Địch ít chiêu cản được áp sát.', grab: () => 'Địch ít khống chế tầm xa.', dive: () => 'Địch ít tướng áp sát được tuyến sau.',
};
/** Một kết luận của `against` thành lý do. */
export function faceText({id, mine, w, foes, how, by, high, none, partial}) {
  // Điểm tính cả nhóm, nhưng chỉ kể những người cùng cơ chế và cùng chiêu với ví dụ mạnh nhất.
  const first = foes[0];
  if (first) {
    const key = mine ? 'by' : 'vs';
    foes = foes.filter(f => f.how === how && f[key].join() === first[key].join());
  }
  const me = upper(slots(mine && foes[0]?.by.length ? foes[0].by : by));
  // Loại sát thương: bên nào cũng có thể hợp hoặc không hợp.
  if (id === 'suits') return mine ? w > 0 ? CAN.suits(me, foes, how) : `Sát thương ${KIND[how]} kém hiệu quả lên ${named(foes)}.` : w < 0 ? SUFFERS.suits(null, null, foes, how) : high ? `${how === 'p' ? 'Giáp' : 'Kháng phép'} ${high === 'firm' ? 'cao, chịu được' : 'khá cao trước'} ${named(foes)}.` : `Ít sợ sát thương ${KIND[how]} của ${named(foes)}.`;
  if (!foes.length) {
    const line = (mine ? WASTED : SPARED)[id](slots(by), none, how);
    return partial ? `Đến lượt này, ${line[0].toLowerCase()}${line.slice(1)}` : line;
  }
  if (mine) return CAN[id](me, foes, how);
  const who = foes.length === 1 && foes[0].by.length ? `${slots(foes[0].by)} của ${foes[0].name}` : named(foes);
  return SUFFERS[id](upper(slots([...new Set(foes.flatMap(f => f.vs))].slice(0, 2))), who, foes, how);
}

const WAY = {reach: 'áp sát', far: 'cấu rỉa từ xa', clash: 'giao tranh tổng', protect: 'bảo vệ chủ lực', line: 'giao tranh chính diện'};
const ANSWER = {reach: 'Cản được lối áp sát của địch.', far: 'Áp sát được đội hình cấu rỉa của địch.', clash: 'Bảo vệ tốt đồng đội khi địch giao tranh tổng.', spread: 'Cấu rỉa từ xa trước khi địch kịp giao tranh tổng.', protect: 'Phá được thế bảo vệ chủ lực của địch.', line: 'Hạ được tuyến trước của địch.'};
/** Một kết luận của `joins` thành lý do. `kind` để màn hình xếp vào đúng nhóm. */
export const joinText = {
  guard: x => ['plus', `Bảo vệ được ${x.whom} trước ${join(x.who.slice(0, 3))}.`], style: x => ['style', `Phù hợp lối ${WAY[x.way]} của đội.`], answer: x => ['answer', ANSWER[x.way]],
  frontopen: () => ['need', 'Bổ sung tướng đỡ đòn và mở giao tranh cho đội.'], front: () => ['need', 'Bổ sung tướng đỡ đòn cho đội.'], open: () => ['need', 'Bổ sung tướng mở giao tranh cho đội.'], nofront: () => ['minus', 'Đội vẫn chưa có tướng đỡ đòn.'],
  magic: () => ['need', 'Bổ sung sát thương phép cho đội.'], physical: () => ['need', 'Bổ sung sát thương vật lý cho đội.'], surplus: x => ['minus', `Đội ${x.lean > 0.15 ? 'đã' : x.lean > 0.03 ? 'hơi' : 'sẽ'} thiên về sát thương ${x.type === 'physical' ? 'vật lý' : 'phép'}, địch dễ chống đỡ.`],
  melee: () => ['minus', 'Đội nhiều tướng đánh gần, dễ bị địch giữ khoảng cách.'],
  steady: () => ['need', 'Bổ sung sát thương liên tục để hạ tướng đỡ đòn.'], frail: () => ['minus', 'Đội đã nhiều tướng mỏng, kém cơ động.'], lock: () => ['need', 'Bổ sung khống chế cho đội.'],
  melt: x => ['plus', `Hạ được tướng đỡ đòn: ${join(x.who.slice(0, 3))}.`], blunt: () => ['minus', 'Địch nhiều tướng đỡ đòn, khó hạ gục.'],
  kite: () => ['answer', 'Giữ được khoảng cách với đội hình đánh gần.'], brittle: () => ['minus', 'Phải áp sát nhiều tướng bền.'], weak: () => ['answer', 'Địch ít sát thương, ít rủi ro khi áp sát.'], sturdy: () => ['answer', 'Đủ bền trước đội hình dồn sát thương.'],
  escape: () => ['answer', 'Tự thoát thân được khi địch áp sát.'], 'open field': () => ['answer', 'Chưa thấy tướng đỡ đòn bên địch cản đường.'], onetype: x => ['answer', `Địch thiên hẳn về sát thương ${x.type === 'physical' ? 'vật lý, ưu tiên giáp' : 'phép, ưu tiên kháng phép'}.`],
};

/** Hai tướng cùng đội phối hợp thế nào; `a` tạo điều kiện, `b` hưởng lợi. */
const WITH = {
  air: ({by, how}, a, b) => how === 'airborne' ? `${a} dùng ${by} trúng địch, ${b} nối R.` : `${a} ${how === 'knockup' ? 'hất tung' : 'đẩy văng địch'} bằng ${by}, ${b} nối R.`, mark: ({by, to}, a, b) => `${a} khống chế bằng ${by} để tạo dấu, ${b} dùng ${to} bay tới.`, ball: (x, a, b) => `${b} đặt quả cầu lên ${a}, dùng R khi ${a} áp sát.`,
  follow: ({by, how}, a, b) => how === 'cage' ? `${a} giam địch bằng R, ${b} nối R.` : how === 'pull' ? `${a} kéo địch vào một chỗ bằng ${by}, ${b} nối R.` : how === 'slow' ? `${a} làm chậm mạnh cả nhóm bằng ${by}, ${b} nối R.` : `${a} khống chế cả nhóm bằng ${by}, ${b} nối R.`, escort: ({how}, a, b) => how === 'save' ? `${b} dùng R bảo vệ ${a} khi áp sát.` : `${a} áp sát trước, ${b} dùng R bay theo.`,
  chain: ({by, to, how, still, hook, long}, a, b) => hook ? `${a} kéo bằng ${hook}${by ? ` rồi nối ${by}` : ''}, ${b} ${how === 'trap' ? `đặt bẫy ${to}` : `dùng ${to} trói`} tiếp.` : still ? how === 'trap' ? `${b} đặt bẫy ${to} dưới chân địch đang ngưng đọng vì ${by} của ${a}.` : `${b} chờ hết ngưng đọng từ ${by} của ${a} rồi dùng ${to} trói ngay.` : how === 'trap' ? `${a} khống chế bằng ${label(by)}, ${b} đặt bẫy ${to} nối tiếp${long ? ' rồi đánh thường: đòn này bắn xa gấp đôi' : ''}.` : `${a} khống chế bằng ${label(by)}, ${b} dùng ${to} trói nối tiếp.`,
  deepen: ({by, to, how}, a, b) => how === 'stun' ? `${a} trói địch bằng ${label(by)}, ${b} nối ${to} để làm choáng.` : `${a} làm chậm địch bằng ${label(by)}, ${b} nối ${to} để trói.`,
  empower: ({by}, a, b) => `${a} dùng ${by} tăng sát thương đòn đánh cho ${b}.`, expose: ({by}, a, b) => `${a} đánh thường trước: sát thương phép của ${b} lên mục tiêu đó mạnh hơn.`,
  speed: ({by}, a, b) => by === 'P' ? `Nội tại của ${a} chia tốc độ đánh cho ${b}.` : `${a} dùng ${by} tăng tốc độ đánh cho ${b}.`, reach: ({by}, a, b) => `${a} dùng ${by} tăng tầm bắn cho ${b}.`, proc: ({to}, a, b) => to ? `${a} trúng ${to} trước, ${b} đánh nhanh nên đủ đòn làm choáng rất sớm.` : `${b} đánh nhanh, kích hoạt choáng từ nội tại của ${a}.`,
  cover: ({by, how}, a, b) => how === 'guard' ? `${a} dùng ${by} để ${b} áp sát mà không bị khống chế.` : `${a} dùng ${by} giải khống chế để ${b} áp sát.`, save: ({by}, a, b) => `${a} giữ ${by} để cứu ${b} giữa giao tranh.`,
  ferry: ({by}, a, b) => `${a} dùng ${by} đưa ${b} vào giữa đội hình địch.`, fetch: ({by}, a, b) => `${a} dùng ${by} đưa ${b} về vị trí an toàn.`,
  peel: ({by, how}, a, b) => how === 'wall' ? `${a} dùng ${by} chắn đạn cho ${b}.` : how ? `${a} bảo vệ ${b} bằng ${by}.` : `${a} ngăn địch áp sát ${b}.`, hold: ({by, how, hook}, a, b) => `${a} ${hook ? `kéo địch bằng ${hook}${by ? ` rồi nối ${by}` : ''}` : `giữ chân địch bằng ${by}`} để ${b} ${how === 'reach' ? 'áp sát' : 'dồn sát thương'}.`,
};
/** Chiêu kéo đồng đội đã kết ước về rồi đưa vào địch: người đi cùng đường chính là người bị kéo và hất tung địch, không phải người dùng chiêu. */
const thrown = ({id, by, to, how}, a, b) => `${a} dùng ${by} ${b === 'bạn' ? 'kéo bạn về rồi đưa bạn' : `đưa ${b}`} vào hất tung địch${id === 'hold' ? ` để ${b} dồn sát thương` : id === 'chain' && how === 'trap' ? `, ${b} đặt bẫy ${to} nối tiếp` : `, ${b} nối ${to}`}.`;
/** Chiêu cần đồng đội đã kết ước (`oath`) thì người dùng phải đi đường Rồng hay hỗ trợ, đi đường khác thì không có ai để dùng. `seats`: đường của `a` và `b`. */
const sworn = (x, a, seats) => !x.oath || !seats || (l => !l || BOT.includes(l))(seats[x.who[0] === a ? 0 : 1]);
/** Những cách phối hợp của hai tướng, tốt nhất đứng trước. `you`: tướng của người chơi, được gọi là "bạn". `near`: hai người đi cùng đường, hoặc [đường của `a`, đường của `b`]; khác đường thì bỏ cách chỉ có giữa hai người cùng đường. */
/** `alone`: cùng câu đó khi khống chế tầm gần của người có chiêu móc đã để dành cho người khác, nên sau khi kéo chỉ còn đồng đội nối tiếp. */
export const combos = (data, a, b, you = null, near = true) => { const seats = Array.isArray(near) ? near : null, close = seats ? Boolean(seats[0]) && facing(...seats) : near; return data.core ? pair(coreOf(data), a, b).filter(x => close || !x.bound && sworn(x, a, seats)).map(x => { const flung = close && x.oath && !x.bound, say = y => upper((flung ? thrown : WITH[x.id])(y.prime && y.by ? {...y, by: cast({key: y.by, prime: y.prime})} : y, ...x.who.map(n => n === you ? 'bạn' : n))); return {id: x.id, w: x.w, who: x.who, by: x.by, how: flung ? 'thrown' : x.how, text: say(x), ...x.far && !x.hook && !x.still && {long: say({...x, long: true})}, ...x.hook && {alone: say({...x, by: null})}}; }) : []; };
/** `long`: câu đầy đủ hơn, chỉ dùng ở phần giao tranh, nói thêm trúng bẫy rồi thì được gì. */
/** Câu phối hợp có mình (`me`), khi đã biết việc của từng chiêu trong giao tranh: chiêu có việc riêng (`once`) thì không nối theo đồng đội nữa, trả về null; khống chế tầm gần đang giữ cho người áp sát (`kept`) thì không nối sau chiêu móc; người phải đứng vận chiêu (`stream`) thì tận dụng lúc đồng đội khống chế cả nhóm. */
export function bond({id, who, by, how, text, alone, long}, me, {once = null, stream = null, kept = false} = {}) {
  if (kept && alone && who[0] === me) return alone;
  // Sát thương đánh thức mục tiêu đang ngủ; đẩy lùi thì địch ra khỏi tầm.
  if (stream && id === 'follow' && who[1] === me) return ['sleep', 'push'].includes(how) ? null : how === 'thrown' ? `Duy trì ${stream} ngay khi ${who[0]} dùng ${by} đưa bạn vào hất tung địch: lúc đó địch khó ngắt được chiêu.` : how === 'cage' ? `Duy trì ${stream} ngay khi ${who[0]} giam địch bằng ${by}: lúc đó địch khó ra khỏi tầm.` : ['root', 'pull', 'slow'].includes(how) ? `Duy trì ${stream} ngay khi ${who[0]} ${how === 'root' ? 'trói cả nhóm' : how === 'slow' ? 'làm chậm mạnh cả nhóm' : 'kéo địch vào một chỗ'} bằng ${by}: lúc đó địch khó ra khỏi tầm.` : `Duy trì ${stream} ngay khi ${who[0]} khống chế cả nhóm bằng ${by}: lúc đó địch khó ngắt được chiêu.`;
  const word = w => new RegExp(`(?<![\\p{L}'])${w}(?![\\p{L}'])`, 'u'), mine = text.split(', ').filter(s => /bạn/i.test(s) || word(me).test(s)).join(' ');
  return who.includes(me) && [once].flat().some(k => k && word(k).test(mine)) ? null : long ?? text;
}
