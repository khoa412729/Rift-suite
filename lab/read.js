// Đọc ký hiệu của Core thành dữ kiện Lab dùng được. Ký hiệu được mô tả trong core/README.md.
export const UNIT = 'bad|ad|ap|max|cur|miss|own|bhp|ar|bar|mr|bmr|mana|bmana|base|crit|(?:ad|bad|ap)(?:max|cur|miss|own)|(?:bar|bmr)max';
const NUM = '-?[\\d.]+(?:~[\\d.]+)?';
const TERM = new RegExp(`^(L?)(${NUM})(?:/(${NUM}))?(${UNIT})?$`), DAMAGE = /^([pmtax])(L?-?[\d.].*?)(?:\*([\d.]+))?(\?)?$/, WORD = /^([A-Za-z]+?)(?:(L?-?\d(?:max|[^x%?])*?)(%?)(?:x([\d.~]+))?)?(\?)?$/;
const WHEN = /^(?:[naso2-6ubck]|low|perm|full):/, REACH = [0, 300, 650, 900, 1300];

/** "20~140" là từ bậc đầu tới bậc cuối; một số duy nhất là không đổi. */
export const span = s => { const [a, b] = s.split('~').map(Number); return [a, b ?? a]; };
function termsOf(s) {
  const out = s.split('+').map(p => p.match(TERM));
  return out.every(Boolean) ? out.map(([, l, v, far, unit = '']) => {
    // Giữ đơn vị máu để cả chiêu và trang bị vẫn nhận diện được sát thương theo máu.
    // Trong “1.5apcur”, mỗi 100 sức mạnh phép thuật thêm 1,5 điểm phần trăm máu hiện tại.
    const t = {level: l === 'L', v: span(v), far: far ? span(far) : null, unit};
    const scaled = unit.match(/^(ad|bad|ap|bar|bmr)(max|cur|miss|own)$/);
    if (scaled) { t.scale = scaled[1]; t.unit = scaled[2]; }
    return t;
  }) : null;
}

/** Một chiêu, trang bị, ngọc hay phép: sát thương, hiệu ứng, hồi chiêu, tầm. `unknown` là phần không đọc được. */
export function read(text) {
  const f = {damage: [], effects: {}, has: new Set(), cd: null, charges: 1, range: null, guessRange: false, over: 0, unknown: []};
  for (const token of text.split(' ').filter(Boolean)) {
    const when = [];
    let t = token, m;
    while (m = t.match(WHEN)) { when.push(m[0].slice(0, -1)); t = t.slice(m[0].length); }
    if (m = t.match(/^cd([\d.~]+)\??$/)) f.cd = span(m[1]);
    else if (m = t.match(/^ch(\d)$/)) f.charges = Number(m[1]);
    else if (m = t.match(/^over([\d.]+)$/)) f.over = Number(m[1]);
    else if (m = t.match(/^r(\d+)$/)) f.range = Number(m[1]);
    else if (m = t.match(/^@([1-4])$/)) { f.range = REACH[m[1]]; f.guessRange = true; }
    else if ((m = t.match(DAMAGE)) && termsOf(m[2])) f.damage.push({when, type: m[1], terms: termsOf(m[2]), times: Number(m[3] ?? 1), guess: Boolean(m[4])});
    else if ((m = t.match(WORD)) && (!m[2] || termsOf(m[2]))) {
      f.has.add(m[1]);
      (f.effects[m[1]] ??= []).push({when, terms: m[2] ? termsOf(m[2]) : [], percent: m[3] === '%', for: m[4] ? span(m[4]) : null, guess: Boolean(m[5])});
    } else f.unknown.push(token);
  }
  // Ảnh trong game không nói phần chuẩn là bao nhiêu, nên tính một nửa.
  if (f.has.has('truehalf')) f.damage = f.damage.flatMap(d => d.type === 't' ? [d] : [{...d, times: d.times / 2}, {...d, type: 't', times: d.times / 2}]);
  return f;
}

/** Chỉ số gốc: [cấp 1, cấp 15]. Tướng đổi tầm đánh theo cấp hay theo dạng thì `range` có hai số. */
export function baseOf(text) {
  const p = text.split(' '), [hp, ad, armor, mr, as] = p.slice(0, 5).map(span), plain = s => s.replace('?', '');
  return {hp, ad, armor, mr, as, ms: Number(p[5]), range: span(plain(p[6])), ratio: Number(plain(p[7])), guess: /\?/.test(p[6] + p[7])};
}

/** Năng lượng: lượng tối đa và mức hồi mỗi 5 giây, cấp 1 tới 15. Tướng không dùng năng lượng thì trả null. */
export function manaOf(text) {
  if (!text) return null;
  const [pool, regen] = text.replaceAll('?', '').split(' ').map(span);
  return {pool, regen, guess: text.includes('?')};
}
